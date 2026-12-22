import 'dotenv/config';
import express, { type Request, type Response as ExpressResponse, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MahigoAuthStore, type PublicAccountUser } from './server/authStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_WIKI_LANGS = new Set(['en', 'bn', 'es', 'fr', 'de', 'hi', 'ja', 'ko', 'zh', 'ar', 'pt']);

const authStore = new MahigoAuthStore(path.resolve(__dirname, '.data'));

// Simple in-memory sliding-window rate limiter for auth routes (no external dependency)
const authAttempts = new Map<string, number[]>();
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 20;

function checkAuthRateLimit(req: Request, res: ExpressResponse, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (authAttempts.get(ip) ?? []).filter((ts) => now - ts < AUTH_WINDOW_MS);
  if (recent.length >= AUTH_MAX_ATTEMPTS) {
    res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
    return;
  }
  recent.push(now);
  authAttempts.set(ip, recent);
  next();
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

interface AuthedRequest extends Request {
  mahigoUser?: PublicAccountUser;
  mahigoToken?: string;
}

function requireAuth(req: AuthedRequest, res: ExpressResponse, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = authStore.authenticateToken(token);
  if (!user || !token) {
    res.status(401).json({ error: 'Please sign in to your Mahigo Account first.' });
    return;
  }
  req.mahigoUser = user;
  req.mahigoToken = token;
  next();
}

interface SearchResultPayload {
  title: string;
  summary: string;
  url: string;
  sourceName: string;
  relatedTopics?: Array<{ title: string; snippet: string; url: string }>;
}

function cleanQuery(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^(?:what is|who is|where is|when was|when did|tell me about|explain|define|search for|look up|can you tell me about|do you know)\s+/i, '')
    .replace(/[?!.]+$/, '')
    .replace(/\b(?:a|an|the)\s+/i, (match, offset) => (offset === 0 ? '' : match))
    .trim()
    .slice(0, 140);
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MahigoSpark/1.0 (https://mahigo.spark; educational local assistant)',
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function queryWikipedia(query: string, lang: string): Promise<SearchResultPayload | null> {
  const safeLang = ALLOWED_WIKI_LANGS.has(lang) ? lang : 'en';
  const wikiHost = `https://${safeLang}.wikipedia.org`;

  const searchUrl = `${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=3&utf8=1&format=json`;
  const searchRes = await fetchWithTimeout(searchUrl);
  if (!searchRes.ok) return null;

  const searchJson = (await searchRes.json()) as {
    query?: { search?: Array<{ title?: string; snippet?: string }> };
  };
  const hits = searchJson?.query?.search ?? [];
  const topTitle = hits[0]?.title;
  if (!topTitle) return null;

  const summaryUrl = `${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`;
  const sumRes = await fetchWithTimeout(summaryUrl);
  if (!sumRes.ok) return null;

  const sumJson = (await sumRes.json()) as {
    title?: string;
    extract?: string;
    type?: string;
    content_urls?: { desktop?: { page?: string } };
  };

  const extract = (sumJson.extract || '').trim();
  if (!extract || sumJson.type === 'disambiguation') {
    if (hits[1]?.title) {
      const nextUrl = `${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(hits[1].title)}`;
      const nextRes = await fetchWithTimeout(nextUrl);
      if (nextRes.ok) {
        const nextJson = (await nextRes.json()) as {
          title?: string;
          extract?: string;
          content_urls?: { desktop?: { page?: string } };
        };
        if (nextJson.extract?.trim()) {
          return {
            title: nextJson.title || hits[1].title,
            summary: nextJson.extract.trim(),
            url: nextJson.content_urls?.desktop?.page || `${wikiHost}/wiki/${encodeURIComponent(hits[1].title)}`,
            sourceName: `Wikipedia (${safeLang.toUpperCase()})`,
          };
        }
      }
    }
    if (!extract) return null;
  }

  const relatedTopics = hits
    .slice(1)
    .map((h) => ({
      title: h.title || '',
      snippet: (h.snippet || '').replace(/<[^>]+>/g, ''),
      url: `${wikiHost}/wiki/${encodeURIComponent(h.title || '')}`,
    }))
    .filter((t) => Boolean(t.title));

  return {
    title: sumJson.title || topTitle,
    summary: extract,
    url: sumJson.content_urls?.desktop?.page || `${wikiHost}/wiki/${encodeURIComponent(topTitle)}`,
    sourceName: `Wikipedia (${safeLang.toUpperCase()})`,
    relatedTopics,
  };
}

async function queryDuckDuckGo(query: string): Promise<SearchResultPayload | null> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return null;

  const data = (await res.json()) as {
    Heading?: string;
    AbstractText?: string;
    AbstractURL?: string;
    AbstractSource?: string;
    RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
  };

  if (data.AbstractText?.trim()) {
    const related = (data.RelatedTopics ?? [])
      .filter((r) => typeof r.Text === 'string' && typeof r.FirstURL === 'string' && r.FirstURL.startsWith('http'))
      .slice(0, 3)
      .map((r) => ({
        title: (r.Text || '').split(' - ')[0].slice(0, 60),
        snippet: (r.Text || '').slice(0, 140),
        url: r.FirstURL as string,
      }));
    return {
      title: data.Heading || query,
      summary: data.AbstractText.trim(),
      url: data.AbstractURL && data.AbstractURL.startsWith('http') ? data.AbstractURL : 'https://duckduckgo.com',
      sourceName: data.AbstractSource || 'DuckDuckGo',
      relatedTopics: related,
    };
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'Mahigo Spark 1 Native',
      externalLlm: false,
      authServer: true,
    });
  });

  // --- Mahigo Account Server Authentication Routes ---
  app.post('/api/auth/register', checkAuthRateLimit, (req, res) => {
    try {
      const { email, password, displayName } = req.body ?? {};
      const result = authStore.register({ email, password, displayName });
      res.status(201).json(result);
    } catch (err) {
      const e = err as Error & { status?: number };
      res.status(e.status || 400).json({ error: e.message || 'Could not create account.' });
    }
  });

  app.post('/api/auth/login', checkAuthRateLimit, (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const result = authStore.login({ email, password });
      res.json(result);
    } catch (err) {
      const e = err as Error & { status?: number };
      res.status(e.status || 401).json({ error: e.message || 'Invalid email or password.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    authStore.logout(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.mahigoUser });
  });

  app.get('/api/account/sync', requireAuth, (req: AuthedRequest, res) => {
    const data = authStore.getWorkspace(req.mahigoUser!.id);
    if (!data) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json(data);
  });

  app.put('/api/account/sync', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { workspace } = req.body ?? {};
      if (!workspace || typeof workspace !== 'object') {
        res.status(400).json({ error: 'Invalid workspace payload.' });
        return;
      }
      const saved = authStore.saveWorkspace(req.mahigoUser!.id, workspace);
      res.json({ ok: true, updatedAt: saved.updatedAt });
    } catch (err) {
      const e = err as Error & { status?: number };
      res.status(e.status || 400).json({ error: e.message || 'Failed to save workspace.' });
    }
  });

  app.delete('/api/account', requireAuth, (req: AuthedRequest, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      authStore.deleteAccount(req.mahigoUser!.id, password);
      res.json({ ok: true });
    } catch (err) {
      const e = err as Error & { status?: number };
      res.status(e.status || 400).json({ error: e.message || 'Could not delete account.' });
    }
  });

  // --- Live Public Search (Zero LLM APIs) ---
  app.get('/api/search', async (req, res) => {
    const rawQuery = req.query.q;
    const rawLang = typeof req.query.lang === 'string' ? req.query.lang.toLowerCase() : 'en';
    const lang = ALLOWED_WIKI_LANGS.has(rawLang) ? rawLang : 'en';
    const query = cleanQuery(rawQuery);

    if (!query || query.length < 2) {
      res.status(400).json({ error: 'Search query is too short.' });
      return;
    }

    try {
      const [wiki, ddg] = await Promise.allSettled([
        queryWikipedia(query, lang),
        queryDuckDuckGo(query),
      ]);

      const results: SearchResultPayload[] = [];
      if (wiki.status === 'fulfilled' && wiki.value) results.push(wiki.value);
      if (ddg.status === 'fulfilled' && ddg.value) {
        const dup = results.some((r) => r.url === ddg.value?.url);
        if (!dup) results.push(ddg.value);
      }

      if (results.length === 0 && lang !== 'en') {
        const fallbackWiki = await queryWikipedia(query, 'en');
        if (fallbackWiki) results.push(fallbackWiki);
      }

      res.json({
        query,
        results,
      });
    } catch {
      res.status(502).json({
        query,
        results: [],
        error: 'Live web knowledge search could not be reached right now.',
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mahigo Spark 1 server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Mahigo Spark 1 server:', err);
  process.exit(1);
});
