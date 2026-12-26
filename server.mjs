// The website's server: `npm run build`, then `npm start`.
//   dist/          the ready-made website; served as it is while nothing has been changed in the dashboard
//   dist-server/   the same pages as code; used as soon as the dashboard has saved something
// If a page cannot be made for any reason, the ready-made one is sent instead, so the website stays up.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT } from './server/config.mjs';
if (existsSync(join(ROOT, '.env'))) process.loadEnvFile(join(ROOT, '.env'));
const { api } = await import('./server/api.mjs');
const { MAX, serve } = await import('./server/media.mjs');
const { ready, seed, state } = await import('./server/content.mjs');
const { enquiry, flush, indexKey, lost } = await import('./server/visitors.mjs');
const { who } = await import('./server/auth.mjs');
const { redirectFor } = await import('./server/redirects.mjs');

const ORIGIN = 'https://cmcpros.in', HOME = 'cmcpros.in';
const DIRS = [join(ROOT, 'dist'), join(ROOT, 'dist-server', 'client')];
const site = await import('./dist-server/server/entry.mjs').catch((e) => { console.error('[site] only the ready-made pages are available:', e.message); return null; });
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
const TEXT = /^(text\/|application\/(json|xml|javascript|rss)|image\/svg)/;
const etagOf = (b) => `"${createHash('sha1').update(b).digest('base64url').slice(0, 20)}"`;

/** small in-memory store for zipped text, so nothing is zipped twice */
const files = new Map();
function file(path) {
  const clean = normalize(path); if (clean.includes('..')) return null;
  for (const d of DIRS) {
    const f = join(d, clean); if (!f.startsWith(d + sep) || !existsSync(f)) continue;
    const s = statSync(f); if (!s.isFile()) continue;
    const kept = files.get(f); if (kept?.at === s.mtimeMs) return kept;
    const body = readFileSync(f), type = TYPE[extname(f).toLowerCase()] ?? 'application/octet-stream', text = TEXT.test(type);
    const out = { at: s.mtimeMs, status: 200, body, type, etag: etagOf(body), gz: text && body.length > 900 ? gzipSync(body) : null, cache: clean.startsWith(`${sep}_astro`) ? 'public, max-age=31536000, immutable' : /^(image|font)\//.test(type) ? 'public, max-age=2592000' : 'public, max-age=0, must-revalidate' };
    if (text) files.set(f, out);
    return out;
  }
  return null;
}
const formEmails = () => state.live.site?.formEmails ?? site?.originals().site.formEmails ?? [];
const ready404 = () => { const f = file('/404.html'); return f ? { ...f, status: 404 } : { status: 404, body: Buffer.from('Not found'), type: 'text/plain' }; };
const readyMade = (path) => file(path.endsWith('/') ? `${path}index.html` : path) ?? ready404();

/** pages made since the last save */
let made = new Map(), madeFor = -1; const busy = new Map();
async function render(path, preview) {
  const res = await site.render(new Request(ORIGIN + path, { headers: preview ? { 'x-cmc-preview': preview } : {} }));
  if (res.status >= 500) throw new Error(`page answered ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  return { status: res.status, body, type: res.headers.get('content-type') ?? TYPE['.html'], etag: etagOf(body), cache: preview ? 'no-store' : 'public, max-age=0, must-revalidate' };
}
async function live(path) {
  if (madeFor !== state.version) { made = new Map(); busy.clear(); madeFor = state.version; }
  const now = made; if (now.has(path)) return now.get(path);
  if (!busy.has(path)) busy.set(path, render(path).then((p) => { p.gz = gzipSync(p.body); if (p.status === 200 && now.size < 1500) now.set(path, p); return p; }).finally(() => busy.delete(path)));
  return busy.get(path);
}

const body = (req, max) => new Promise((ok, no) => { const parts = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > max) { no(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); } else parts.push(c); }); req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no); });

async function answer(req, res) {
  const host = (req.headers['x-forwarded-host'] ?? req.headers.host ?? '').toLowerCase(), https = String(req.headers['x-forwarded-proto'] ?? '').startsWith('https');
  const url = new URL(req.url.replace(/^\/{2,}/, '/'), 'http://x'), path = url.pathname, page = /\/$|\.(html|xml|txt)$/.test(path);
  const go = (to) => { res.writeHead(301, { location: to, 'cache-control': 'public, max-age=3600' }); res.end(); };
  const send = (p) => {
    if (p.status === 404 && !url.searchParams.has('preview')) lost(path, req.headers);
    const h = { 'content-type': p.type, 'cache-control': p.cache ?? 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
    if (p.etag) h.etag = p.etag; if (p.gz) h.vary = 'Accept-Encoding';
    if (p.type.startsWith('text/html')) h['x-frame-options'] = 'SAMEORIGIN';
    // the hosting's test address and the dashboard stay out of Google
    if (/hostingersite\.com$/.test(host) || path.startsWith('/admin')) h['x-robots-tag'] = 'noindex, nofollow';
    if (p.etag && p.status === 200 && req.headers['if-none-match'] === p.etag) { res.writeHead(304, h); return res.end(); }
    const gz = p.gz && /\bgzip\b/.test(req.headers['accept-encoding'] ?? ''), out = gz ? p.gz : p.body; if (gz) h['content-encoding'] = 'gzip';
    h['content-length'] = out.length; res.writeHead(p.status, h); res.end(req.method === 'HEAD' ? undefined : out);
  };
  const pass = async (r) => { const h = Object.fromEntries(r.headers); const c = r.headers.getSetCookie(); if (c.length) h['set-cookie'] = c; res.writeHead(r.status, h); res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer())); };

  if (path.startsWith('/api/admin/')) {
    const data = /^(GET|HEAD)$/.test(req.method) ? undefined : await body(req, MAX + 4_000_000);
    return pass(await api(new Request(new URL(req.url, `http://${host || 'x'}`), { method: req.method, headers: req.headers, body: data }), { secure: https || !/^(localhost|127\.0\.0\.1)/.test(host), ip: req.socket.remoteAddress ?? '' }));
  }
  if (path === '/api/enquiry' && req.method === 'POST') return pass(await enquiry(new Request('http://x/', { method: 'POST', headers: req.headers, body: await body(req, 60000) }), String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim() || req.socket.remoteAddress || '', formEmails));
  if (!/^(GET|HEAD)$/.test(req.method)) { res.writeHead(405, { allow: 'GET, HEAD' }); return res.end(); }
  if (host === `www.${HOME}` || (host === HOME && req.headers['x-forwarded-proto'] && !https)) return go(ORIGIN + req.url);
  if (path.startsWith('/uploads/')) return pass(await serve(path.slice(9)));
  await ready();
  if (/^\/[0-9a-f]{32}\.txt$/.test(path) && state.live.seosite?.indexnow === true && path === `/${indexKey()}.txt`) return send({ status: 200, body: Buffer.from(indexKey()), type: 'text/plain' });
  const hit = file(path); if (hit && !page) return send(hit);
  let known; try { known = decodeURI(path); } catch { known = path; }
  const to = redirectFor(known, site?.redirects ?? {}, state.live); if (to && !(hit && !to.startsWith('http') && path === to)) return go(to + (to.includes('?') ? '' : url.search));
  if (!page) return send(site && state.live.home !== undefined ? await live('/404/').catch(ready404) : ready404());
  if (path.startsWith('/admin/')) return send(readyMade(path));
  const id = url.searchParams.get('preview');
  if (id && site) { const p = state.previews.get(id), u = who(req.headers.cookie ?? ''); if (p && u && p.who === u.e) return send(await render(path, id)); }
  if (!site || state.version === 0 || !Object.keys(state.live).length) return send(readyMade(path));
  try { return send(await live(path)); } catch (e) { console.error('[page]', path, e.message); return send(readyMade(path)); }
}
const server = createServer((req, res) => answer(req, res).catch((e) => { if (!e.status) console.error('[server]', req.url, e); if (!res.headersSent) res.writeHead(e.status ?? 500, { 'content-type': 'text/plain' }); res.end(e.status === 413 ? 'Too large' : 'Please try again in a moment.'); }));
const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Website on port ${port}`));
await ready();
if (site) seed(site.originals());
for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => flush().finally(() => process.exit(0)));
