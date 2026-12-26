// `npm run dev`: the dashboard's server inside Astro's dev server, so http://localhost:4321/admin/ works like on the hosting.
import { loadEnv } from 'vite';
import { readFileSync } from 'node:fs';
export default () => ({ name: 'cmc-dev-admin', hooks: { 'astro:server:setup': async ({ server }) => {
  for (const [k, v] of Object.entries(loadEnv('', server.config.root, ''))) if (/^(GOOGLE_CLIENT_ID|ADMIN_|DB_|SMTP_|CMS_)/.test(k)) process.env[k] ??= v;
  const { dev } = await import('../server/config.mjs'); dev.on = true;
  const { api } = await import('../server/api.mjs'), { serve } = await import('../server/media.mjs'), { ready, seed, state } = await import('../server/content.mjs'), { enquiry, lost } = await import('../server/visitors.mjs'), { who } = await import('../server/auth.mjs'), { redirectFor } = await import('../server/redirects.mjs');
  const base = JSON.parse(readFileSync(new URL('../src/data/seo.json', import.meta.url), 'utf8')).redirects;
  const pass = async (res, r) => { const h = Object.fromEntries(r.headers), c = r.headers.getSetCookie(); if (c.length) h['set-cookie'] = c; res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer())); };
  const handle = async (req, res, next) => {
    try {
      delete req.headers['x-cmc-preview'];
      const url = new URL(req.url, 'http://localhost'), path = url.pathname;
      if (path.startsWith('/api/admin/')) {
        const parts = []; for await (const c of req) parts.push(c);
        return await pass(res, await api(new Request(new URL(req.url, `http://${req.headers.host}`), { method: req.method, headers: req.headers, body: /^(GET|HEAD)$/.test(req.method) ? undefined : Buffer.concat(parts) }), { secure: false, ip: req.socket.remoteAddress ?? '' }));
      }
      if (path === '/api/enquiry' && req.method === 'POST') { const parts = []; for await (const c of req) parts.push(c); return await pass(res, await enquiry(new Request('http://x/', { method: 'POST', headers: req.headers, body: Buffer.concat(parts) }), req.socket.remoteAddress ?? '', () => state.live.site?.formEmails ?? [])); }
      if (path.startsWith('/uploads/')) return await pass(res, await serve(path.slice(9)));
      if (path === '/admin') { res.writeHead(302, { location: '/admin/' }); return res.end(); }
      if (/(\/|\.xml|\.txt)$/.test(path) && !/^\/(@|src\/|node_modules\/)/.test(path)) {
        await ready(); const to = redirectFor(path, base, state.live); if (to && to !== path) { res.writeHead(302, { location: to }); return res.end(); }
        const p = state.previews.get(url.searchParams.get('preview')), u = p && who(req.headers.cookie ?? ''); if (u && p.who === u.e) req.headers['x-cmc-preview'] = url.searchParams.get('preview'); else if (path.endsWith('/')) res.once('finish', () => res.statusCode === 404 && lost(path, req.headers));
      }
      next();
    } catch (e) { next(e); }
  };
  // before everything else: Astro's own check for a slash at the end would refuse /api/admin/…
  server.httpServer.once('listening', () => { server.middlewares.stack.unshift({ route: '', handle }); server.ssrLoadModule('/src/lib/originals.ts').then((m) => seed(m.originals())).catch((e) => console.error('[mysql]', e.message)); });
} } });
