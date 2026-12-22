import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MahigoAuthStore } from './authStore.ts';

function withTempStore(fn: (store: MahigoAuthStore, dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mahigo-auth-test-'));
  try {
    fn(new MahigoAuthStore(dir), dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('registers accounts with salted scrypt password hashes and never exposes secrets', () => {
  withTempStore((store, dir) => {
    const reg = store.register({
      email: 'Creator@Mahigo.Test',
      displayName: 'Mahigo User',
      password: 'StrongPassword123!',
    });

    assert.equal(reg.user.email, 'creator@mahigo.test');
    assert.equal(reg.user.displayName, 'Mahigo User');
    assert.ok(reg.token.length >= 32);
    assert.equal('passwordHash' in reg.user, false);
    assert.equal('passwordSalt' in reg.user, false);

    // Ensure disk JSON does not contain plaintext password or raw session token
    const rawDisk = fs.readFileSync(path.join(dir, 'mahigo-accounts.json'), 'utf8');
    assert.equal(rawDisk.includes('StrongPassword123!'), false);
    assert.equal(rawDisk.includes(reg.token), false);

    // Duplicate email rejected
    assert.throws(() => {
      store.register({
        email: 'creator@mahigo.test',
        displayName: 'Other User',
        password: 'AnotherPassword123!',
      });
    }, /already exists/i);
  });
});

test('authenticates valid credentials, rejects wrong password, and revokes token on logout', () => {
  withTempStore((store) => {
    store.register({
      email: 'alice@example.com',
      displayName: 'Alice',
      password: 'AlicePassword!99',
    });

    assert.throws(() => {
      store.login({ email: 'alice@example.com', password: 'WrongPassword!' });
    }, /Invalid email or password/i);

    const login = store.login({ email: 'alice@example.com', password: 'AlicePassword!99' });
    const authed = store.authenticateToken(login.token);
    assert.ok(authed);
    assert.equal(authed.email, 'alice@example.com');

    store.logout(login.token);
    assert.equal(store.authenticateToken(login.token), null);
  });
});

test('isolates per-account workspace sync and verifies password before account deletion', () => {
  withTempStore((store) => {
    const a = store.register({ email: 'a@example.com', displayName: 'User A', password: 'PasswordA123!' });
    const b = store.register({ email: 'b@example.com', displayName: 'User B', password: 'PasswordB123!' });

    store.saveWorkspace(a.user.id, { memories: ['alpha'] });
    store.saveWorkspace(b.user.id, { memories: ['beta'] });

    assert.deepEqual(store.getWorkspace(a.user.id)?.workspace, { memories: ['alpha'] });
    assert.deepEqual(store.getWorkspace(b.user.id)?.workspace, { memories: ['beta'] });

    assert.throws(() => store.deleteAccount(a.user.id, 'wrong'), /did not match/i);
    store.deleteAccount(a.user.id, 'PasswordA123!');
    assert.equal(store.authenticateToken(a.token), null);
    assert.ok(store.authenticateToken(b.token));
  });
});
