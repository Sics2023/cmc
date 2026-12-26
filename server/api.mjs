// /api/admin/… — everything the dashboard asks the server. Request in, Response out; used by server.mjs and by the dev server.
import { randomBytes } from 'node:crypto';
import { config, dev, Problem, storeKind } from './config.mjs';
import * as auth from './auth.mjs';
import * as content from './content.mjs';
import * as media from './media.mjs';
import { announce, flush } from './visitors.mjs';

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const isLocal = (host) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
/** dev server only, on this computer only, and only until Google sign-in is set up */
const canTest = (req, ip) => dev.on && !config.clientId && isLocal(req.headers.get('host') ?? '') && /^(::1|(::ffff:)?127\.)/.test(ip);

const PREVIEWS = 6;
export function preview(docs, who) {
  const id = randomBytes(12).toString('hex'), all = content.state.previews;
  all.set(id, { docs, who }); const mine = [...all].filter(([, p]) => p.who === who); for (const [k] of mine.slice(0, -PREVIEWS)) all.delete(k);
  return id;
}

const routes = {
  'POST login': async (req, { secure }) => { const { credential } = await req.json(); const u = await auth.google(credential); return json({ email: u.email }, 200, { 'set-cookie': auth.session(u.email, secure) }); },
  'POST test-login': async (req, { secure, ip }) => { if (!canTest(req, ip)) throw new Problem('Not available here.', 404); return json({ email: 'test' }, 200, { 'set-cookie': auth.session('this computer', secure, { local: true }) }); },
  'POST logout': async (_, { secure }) => json({}, 200, { 'set-cookie': auth.signOut(secure) }),
  'GET content': async () => { await content.ready(); return json({ docs: content.state.live, revs: content.revs(content.state.live) }); },
  'POST save': async (req, { user }) => { const { docs, was, message } = await req.json(); await content.save(docs, was ?? {}, String(message || 'Change').slice(0, 200), user.e); announce(Object.keys(docs), (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').toLowerCase()).catch((e) => console.error('[indexnow]', e.message)); return json({ docs: content.state.live, revs: content.revs(content.state.live) }); },
  'POST preview': async (req, { user }) => { const { docs } = await req.json(); content.check(docs); const all = { ...content.state.live }; for (const [k, v] of Object.entries(docs)) if (v === null) delete all[k]; else all[k] = v; return json({ id: preview(all, user.e) }); },
  'GET media': async () => json({ uploads: storeKind() === 'none' ? [] : (await content.store().listMedia()).map(({ name, size }) => ({ name, size })), ...media.builtIn() }),
  'PUT media': async (req, { url }) => { const name = url.searchParams.get('name') ?? ''; await media.upload(name, Buffer.from(await req.arrayBuffer())); return json({ u: `/uploads/${name}` }); },
  'POST media-delete': async (req) => { const { names } = await req.json(); await media.remove((names ?? []).filter((n) => media.NAME.test(n))); return json({}); },
  'GET history': async () => json({ list: storeKind() === 'none' ? [] : await content.store().history() }),
  'GET enquiries': async () => json({ list: storeKind() === 'none' ? [] : await content.store().enquiries() }),
  'POST enquiry-done': async (req) => { const { id, done } = await req.json(); await content.store().markEnquiry(Number(id), !!done); return json({}); },
  'POST enquiry-delete': async (req) => { const { id } = await req.json(); await content.store().removeEnquiry(Number(id)); return json({}); },
  'GET not-found': async () => { if (storeKind() === 'none') return json({ list: [] }); await flush(); return json({ list: await content.store().missing() }); },
  'POST not-found-clear': async (req) => { const { path } = await req.json(); await content.store().clearMissing(path ? String(path) : undefined); return json({}); },
  'POST restore': async (req, { user }) => { const { id, label } = await req.json(); await content.restore(String(id), String(label).slice(0, 60), user.e); return json({ docs: content.state.live, revs: content.revs(content.state.live) }); },
  'GET setup': async () => {
    let store; try { store = storeKind() === 'none' ? { ok: false, message: 'The database is not connected: DB_NAME, DB_USER and DB_PASSWORD are missing. Until they are there, nothing can be saved.' } : { ok: true, ...(await content.store().health()) }; } catch (e) { store = { ok: false, message: e.message }; }
    return json({ store, google: { ok: !!config.clientId, id: config.clientId }, emails: config.emails, mail: !!(config.mail.user && config.mail.pass), test: dev.on });
  },
};

export async function api(req, { secure = false, ip = '' } = {}) {
  const url = new URL(req.url), name = url.pathname.replace(/^\/api\/admin\/|\/$/g, '');
  try {
    const user = auth.who(req.headers.get('cookie') ?? '');
    if (req.method === 'GET' && name === 'session') return json(user ? { user: user.e, test: !!user.local, store: storeKind() } : { clientId: config.clientId, ready: !!(config.clientId && config.emails.length), nonce: auth.nonce(), canTest: canTest(req, ip) });
    const go = routes[`${req.method} ${name}`]; if (!go) throw new Problem('Not found.', 404);
    // changes must come from the dashboard itself: other websites cannot add this header
    if (req.method !== 'GET' && (req.headers.get('x-site-admin') !== '1' || /^(cross-site|same-site)$/.test(req.headers.get('sec-fetch-site') ?? ''))) throw new Problem('Not allowed.', 403);
    if (!user && !/^(login|test-login|logout)$/.test(name)) throw new Problem('Please sign in again.', 401);
    return await go(req, { url, user, secure, ip });
  } catch (e) {
    if (!(e instanceof Problem)) console.error('[admin]', e);
    return json({ error: e instanceof Problem ? e.message : 'Something went wrong on the server. Please try again.', ...e.more }, e.status ?? 500);
  }
}
