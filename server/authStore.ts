import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredAccount {
  id: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: number;
  lastLoginAt: number;
  workspace?: unknown;
  workspaceUpdatedAt?: number;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

interface AuthDatabase {
  version: 1;
  accounts: StoredAccount[];
  sessions: StoredSession[];
}

export interface PublicAccountUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: number;
  lastLoginAt: number;
  hasSyncedWorkspace: boolean;
  workspaceUpdatedAt: number | null;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SCRYPT_KEYLEN = 64;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_WORKSPACE_BYTES = 2 * 1024 * 1024;

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function hashPassword(password: string, saltHex: string): string {
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), SCRYPT_KEYLEN, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return derived.toString('hex');
}

function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  const candidateHex = hashPassword(password, saltHex);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 40);
}

function toPublicUser(acc: StoredAccount): PublicAccountUser {
  return {
    id: acc.id,
    email: acc.email,
    displayName: acc.displayName,
    createdAt: acc.createdAt,
    lastLoginAt: acc.lastLoginAt,
    hasSyncedWorkspace: acc.workspace !== undefined && acc.workspace !== null,
    workspaceUpdatedAt: acc.workspaceUpdatedAt ?? null,
  };
}

export class MahigoAuthStore {
  private readonly dataDir: string;
  private readonly dbPath: string;

  constructor(baseDir?: string) {
    const resolvedBase = path.resolve(baseDir ?? path.join(process.cwd(), '.data'));
    this.dataDir = resolvedBase;
    const candidate = path.resolve(this.dataDir, 'mahigo-accounts.json');
    if (!candidate.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid auth database path.');
    }
    this.dbPath = candidate;
    this.ensureDir();
  }

  private ensureDir(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true, mode: 0o700 });
    }
  }

  private readDb(): AuthDatabase {
    this.ensureDir();
    if (!fs.existsSync(this.dbPath)) {
      return { version: 1, accounts: [], sessions: [] };
    }
    try {
      const raw = fs.readFileSync(this.dbPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AuthDatabase>;
      return {
        version: 1,
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      };
    } catch {
      return { version: 1, accounts: [], sessions: [] };
    }
  }

  private writeDb(db: AuthDatabase): void {
    this.ensureDir();
    const now = Date.now();
    // Prune expired sessions automatically on write
    const pruned: AuthDatabase = {
      version: 1,
      accounts: db.accounts,
      sessions: db.sessions.filter((s) => s.expiresAt > now),
    };
    const tmpPath = path.resolve(this.dataDir, `mahigo-accounts.${crypto.randomUUID()}.tmp`);
    if (!tmpPath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid temp file path.');
    }
    fs.writeFileSync(tmpPath, JSON.stringify(pruned, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.dbPath);
  }

  register(input: { email: unknown; password: unknown; displayName: unknown }): { token: string; user: PublicAccountUser } {
    const email = normalizeEmail(input.email);
    const displayName = sanitizeDisplayName(input.displayName);
    const password = typeof input.password === 'string' ? input.password : '';

    if (!EMAIL_REGEX.test(email) || email.length > 120) {
      throw new Error('Please enter a valid email address.');
    }
    if (displayName.length < 2) {
      throw new Error('Display name must be at least 2 characters.');
    }
    if (password.length < 8 || password.length > 128) {
      throw new Error('Password must be between 8 and 128 characters.');
    }

    const db = this.readDb();
    if (db.accounts.some((a) => a.email === email)) {
      const err = new Error('An account with this email already exists.');
      (err as Error & { status?: number }).status = 409;
      throw err;
    }

    const now = Date.now();
    const salt = crypto.randomBytes(16).toString('hex');
    const account: StoredAccount = {
      id: `mhg_${crypto.randomUUID()}`,
      email,
      displayName,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
      createdAt: now,
      lastLoginAt: now,
    };

    const rawToken = crypto.randomBytes(32).toString('base64url');
    db.accounts.push(account);
    db.sessions.push({
      tokenHash: hashToken(rawToken),
      userId: account.id,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });
    this.writeDb(db);

    return { token: rawToken, user: toPublicUser(account) };
  }

  login(input: { email: unknown; password: unknown }): { token: string; user: PublicAccountUser } {
    const email = normalizeEmail(input.email);
    const password = typeof input.password === 'string' ? input.password : '';
    const invalidErr = () => {
      const err = new Error('Invalid email or password.');
      (err as Error & { status?: number }).status = 401;
      return err;
    };

    if (!EMAIL_REGEX.test(email) || password.length < 1 || password.length > 128) {
      throw invalidErr();
    }

    const db = this.readDb();
    const account = db.accounts.find((a) => a.email === email);
    if (!account) {
      // Run dummy scrypt work to keep timing comparable
      hashPassword(password, '00000000000000000000000000000000');
      throw invalidErr();
    }

    if (!verifyPassword(password, account.passwordSalt, account.passwordHash)) {
      throw invalidErr();
    }

    const now = Date.now();
    account.lastLoginAt = now;
    const rawToken = crypto.randomBytes(32).toString('base64url');
    db.sessions.push({
      tokenHash: hashToken(rawToken),
      userId: account.id,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });
    this.writeDb(db);

    return { token: rawToken, user: toPublicUser(account) };
  }

  authenticateToken(rawToken: string | null | undefined): PublicAccountUser | null {
    if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 20) return null;
    const db = this.readDb();
    const digest = hashToken(rawToken);
    const now = Date.now();
    const session = db.sessions.find((s) => s.tokenHash === digest && s.expiresAt > now);
    if (!session) return null;
    const account = db.accounts.find((a) => a.id === session.userId);
    return account ? toPublicUser(account) : null;
  }

  logout(rawToken: string | null | undefined): void {
    if (!rawToken || typeof rawToken !== 'string') return;
    const db = this.readDb();
    const digest = hashToken(rawToken);
    const nextSessions = db.sessions.filter((s) => s.tokenHash !== digest);
    if (nextSessions.length !== db.sessions.length) {
      db.sessions = nextSessions;
      this.writeDb(db);
    }
  }

  getWorkspace(userId: string): { workspace: unknown; updatedAt: number | null } | null {
    const db = this.readDb();
    const account = db.accounts.find((a) => a.id === userId);
    if (!account) return null;
    return {
      workspace: account.workspace ?? null,
      updatedAt: account.workspaceUpdatedAt ?? null,
    };
  }

  saveWorkspace(userId: string, workspace: unknown): { updatedAt: number } {
    const serialized = JSON.stringify(workspace);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_WORKSPACE_BYTES) {
      const err = new Error('Workspace backup exceeds the 2 MB server limit.');
      (err as Error & { status?: number }).status = 413;
      throw err;
    }

    const db = this.readDb();
    const account = db.accounts.find((a) => a.id === userId);
    if (!account) {
      const err = new Error('Account not found.');
      (err as Error & { status?: number }).status = 404;
      throw err;
    }

    const now = Date.now();
    account.workspace = JSON.parse(serialized);
    account.workspaceUpdatedAt = now;
    this.writeDb(db);
    return { updatedAt: now };
  }

  deleteAccount(userId: string, password: string): void {
    const db = this.readDb();
    const account = db.accounts.find((a) => a.id === userId);
    if (!account) {
      const err = new Error('Account not found.');
      (err as Error & { status?: number }).status = 404;
      throw err;
    }
    if (!password || !verifyPassword(password, account.passwordSalt, account.passwordHash)) {
      const err = new Error('Password confirmation did not match.');
      (err as Error & { status?: number }).status = 401;
      throw err;
    }
    db.accounts = db.accounts.filter((a) => a.id !== userId);
    db.sessions = db.sessions.filter((s) => s.userId !== userId);
    this.writeDb(db);
  }
}
