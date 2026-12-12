import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 3001);
const CACHE_TTL_MS = 5 * 60 * 1000;

const FEEDS = [
  {
    id: 'habr',
    name: 'Habr',
    category: 'tech',
    type: 'rss',
    url: 'https://habr.com/ru/rss/articles/?fl=ru',
    limit: 6,
  },
  {
    id: 'nplus1',
    name: 'N+1',
    category: 'science',
    type: 'rss',
    url: 'https://nplus1.ru/rss',
    limit: 6,
  },
  {
    id: 'vc',
    name: 'VC.ru',
    category: 'business',
    type: 'rss',
    url: 'https://vc.ru/rss/all',
    limit: 6,
  },
  {
    id: 'lenta',
    name: 'Lenta.ru',
    category: 'world',
    type: 'rss',
    url: 'https://lenta.ru/rss/news',
    limit: 6,
  },
  {
    id: 'verge',
    name: 'The Verge',
    category: 'culture',
    type: 'atom',
    url: 'https://www.theverge.com/rss/index.xml',
    limit: 5,
  },
  {
    id: 'hn',
    name: 'Hacker News',
    category: 'tech',
    type: 'hn',
    url: 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=6',
    limit: 5,
  },
];

let cache = {
  timestamp: 0,
  payload: null,
};

function decodeEntities(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtml(str) {
  return decodeEntities(str)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? match[1].trim() : '';
}

function parseRssItems(xml, feed) {
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const raw of itemMatches.slice(0, feed.limit)) {
    const title = stripHtml(extractTag(raw, 'title'));
    const link = stripHtml(extractTag(raw, 'link')) || stripHtml(extractTag(raw, 'guid'));
    const description = stripHtml(extractTag(raw, 'description'));
    const pubDate = stripHtml(extractTag(raw, 'pubDate'));
    if (!title || !link) continue;

    items.push({
      id: `${feed.id}:${Buffer.from(link).toString('base64url').slice(0, 20)}`,
      title,
      summary: description.slice(0, 180) + (description.length > 180 ? '…' : ''),
      url: link,
      source: feed.name,
      sourceId: feed.id,
      category: feed.category,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
    });
  }
  return items;
}

function parseAtomItems(xml, feed) {
  const items = [];
  const entryMatches = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  for (const raw of entryMatches.slice(0, feed.limit)) {
    const title = stripHtml(extractTag(raw, 'title'));
    const linkMatch = raw.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
    const link = linkMatch ? linkMatch[1] : '';
    const summaryRaw = extractTag(raw, 'summary') || extractTag(raw, 'content');
    const summary = stripHtml(summaryRaw);
    const published = stripHtml(extractTag(raw, 'published') || extractTag(raw, 'updated'));
    if (!title || !link) continue;

    items.push({
      id: `${feed.id}:${Buffer.from(link).toString('base64url').slice(0, 20)}`,
      title,
      summary: summary.slice(0, 180) + (summary.length > 180 ? '…' : ''),
      url: link,
      source: feed.name,
      sourceId: feed.id,
      category: feed.category,
      publishedAt: published ? new Date(published).toISOString() : new Date().toISOString(),
    });
  }
  return items;
}

async function fetchSingleFeed(feed) {
  try {
    const response = await fetch(feed.url, {
      signal: AbortSignal.timeout(6500),
      headers: {
        'User-Agent': 'PersonalPortalPrototype/1.0 (+http://localhost)',
        Accept: 'application/rss+xml, application/atom+xml, application/json, text/xml',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    if (feed.type === 'hn') {
      const json = await response.json();
      const hits = (json.hits || []).slice(0, feed.limit);
      const articles = hits
        .filter((h) => h.title && (h.url || h.objectID))
        .map((h) => ({
          id: `hn:${h.objectID}`,
          title: h.title,
          summary: `Обсуждение на Hacker News (${h.num_comments ?? 0} комментариев, ${h.points ?? 0} баллов).`,
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          source: feed.name,
          sourceId: feed.id,
          category: feed.category,
          publishedAt: h.created_at || new Date().toISOString(),
        }));
      return { ok: true, id: feed.id, name: feed.name, count: articles.length, articles };
    }

    const xml = await response.text();
    const articles = feed.type === 'atom' ? parseAtomItems(xml, feed) : parseRssItems(xml, feed);
    return { ok: true, id: feed.id, name: feed.name, count: articles.length, articles };
  } catch (err) {
    return {
      ok: false,
      id: feed.id,
      name: feed.name,
      count: 0,
      error: err instanceof Error ? err.message : 'Network error',
      articles: [],
    };
  }
}

async function aggregateNews(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cache.payload && now - cache.timestamp < CACHE_TTL_MS) {
    return { ...cache.payload, cached: true };
  }

  const results = await Promise.all(FEEDS.map((feed) => fetchSingleFeed(feed)));
  const articles = results.flatMap((r) => r.articles);
  const sourcesStatus = results.map(({ articles: _a, ...meta }) => meta);

  const payload = {
    articles,
    sourcesStatus,
    fetchedAt: new Date().toISOString(),
    cached: false,
  };

  if (articles.length > 0) {
    cache = { timestamp: now, payload };
  }
  return payload;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, time: new Date().toISOString() }));
    return;
  }

  if (url.pathname === '/api/news') {
    if (url.searchParams.get('simulateError') === '1') {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          error: 'Источники новостей временно недоступны (тестовая имитация сбоя).',
          articles: [],
          sourcesStatus: FEEDS.map((f) => ({ id: f.id, name: f.name, ok: false, error: 'Simulated 503' })),
        })
      );
      return;
    }

    const force = url.searchParams.get('force') === '1';
    const data = await aggregateNews(force);
    const status = data.articles.length > 0 ? 200 : 503;
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify(
        status === 200
          ? data
          : {
              ...data,
              error: 'Не удалось получить ни одной новости от внешних RSS-источников.',
            }
      )
    );
    return;
  }

  // Static file serving for production build
  try {
    const safePath = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = path.join(DIST_DIR, safePath);
    if (!filePath.startsWith(DIST_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    try {
      const indexHtml = await fs.readFile(path.join(DIST_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found. Run "npm run build" for production or "npm run dev" for development.');
    }
  }
});

server.listen(PORT, () => {
  console.log(`News & portal server listening on http://localhost:${PORT}`);
});
