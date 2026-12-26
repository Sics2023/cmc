// What visitors leave behind: enquiries from the forms, and addresses that do not exist.
import { createHmac } from 'node:crypto';
import { config, secret, storeKind } from './config.mjs';
import { state, store } from './content.mjs';

/* ---------- enquiries ---------- */
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const recent = new Map(); let all = [];
/** at most 5 in 10 minutes from one place and 120 in an hour altogether */
const tooMany = (from) => {
  const now = Date.now(), k = createHmac('sha256', secret()).update(from).digest('base64url').slice(0, 12), mine = (recent.get(k) ?? []).filter((t) => t > now - 6e5); all = all.filter((t) => t > now - 36e5);
  if (mine.length >= 5 || all.length >= 120) return true; mine.push(now); all.push(now); recent.set(k, mine); if (recent.size > 5000) recent.clear(); return false;
};
const line = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
export async function enquiry(req, ip, emails) {
  if (storeKind() === 'none') return json({ error: 'off' }, 404); // the form then works the way it does without a server
  if (/^(cross-site|same-site)$/.test(req.headers.get('sec-fetch-site') ?? '') || !req.headers.get('content-type')?.includes('json')) return json({ error: 'Not allowed.' }, 403);
  let b; try { b = await req.json(); } catch { return json({ error: 'Not complete.' }, 400); }
  const fields = Object.entries(b?.fields && typeof b.fields === 'object' ? b.fields : {}).slice(0, 25).map(([k, v]) => [line(k.replace(/&amp;/g, '&'), 80), line(v, 4000)]).filter(([, v]) => v);
  if (!fields.length) return json({ error: 'Please fill in the form.' }, 400);
  if (!(b.ms > 1500)) return json({ ok: true }); // filled in faster than a person can: a robot
  if (tooMany(ip)) return json({ error: 'Too many messages in a short time. Please try again later.' }, 429);
  const of = (r, n) => line(fields.find(([k]) => r.test(k))?.[1], n), first = of(/first.?name/i, 90), last = of(/last.?name/i, 90);
  const e = { name: first || last ? `${first} ${last}`.trim() : of(/name/i, 180), email: line(fields.find(([, v]) => /^\S+@\S+\.\S+$/.test(v))?.[1], 180), phone: of(/phone|mobile|number|whatsapp/i, 50), page: line(b.page, 250), fields };
  try { await store().addEnquiry(e); } catch (x) { console.error('[enquiry]', x.message); return json({ error: 'Not saved.' }, 503); }
  send(e, emails()).catch((x) => console.error('[mail]', x.message));
  return json({ ok: true });
}
async function send(e, to) {
  const m = config.mail; if (!m.user || !m.pass || !to.length) return;
  const { default: nodemailer } = await import('nodemailer');
  const t = nodemailer.createTransport({ host: m.host, port: m.port, secure: m.port === 465, auth: { user: m.user, pass: m.pass }, connectionTimeout: 10000, socketTimeout: 15000 });
  await t.sendMail({ from: { name: 'Website enquiry', address: m.user }, to, ...(e.email ? { replyTo: { name: e.name.replace(/[\r\n"<>]/g, ''), address: e.email } } : {}), subject: `Website enquiry${e.name ? `: ${e.name.replace(/[\r\n]/g, ' ')}` : ''}`, text: `${e.fields.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nPage: ${e.page}` });
}

/* ---------- 404 log ---------- */
const JUNK = /\.(php\d?|aspx?|env|git|sql|bak|zip|gz|rar|ini|ya?ml|cgi|jsp|log|map)\b|^\/(wp-|\.|cgi-bin|xmlrpc|vendor|phpmyadmin|_next|api\/|admin|uploads\/)/i, BOT = /bot|crawl|spider|slurp|scan|curl|wget|python|go-http|headless/i, SEARCH = /googlebot|bingbot/i;
let found = new Map(), timer;
/** counted here and written once a minute, so a flood of wrong addresses costs nothing */
export function lost(path, headers) {
  if (storeKind() === 'none' || state.live.seosite?.log404 === false || path.length > 180 || JUNK.test(path)) return;
  const ua = String(headers['user-agent'] ?? ''); if (!ua || (BOT.test(ua) && !SEARCH.test(ua))) return;
  let from = ''; try { const u = new URL(headers.referer); from = (u.origin + u.pathname).slice(0, 250); } catch { /* typed in */ }
  const x = found.get(path) ?? { path, hits: 0, from: '' }; if (!found.has(path) && found.size >= 500) return;
  x.hits++; x.at = Date.now(); x.from = from || x.from; found.set(path, x); timer ??= setTimeout(flush, 60000).unref();
}
export async function flush() { clearTimeout(timer); timer = undefined; const l = [...found.values()]; found = new Map(); if (l.length) await store().addMissing(l).catch((e) => console.error('[404]', e.message)); }

/* ---------- tell search engines at once (IndexNow: Bing, Yandex, Seznam, Naver) ---------- */
export const indexKey = () => createHmac('sha256', secret()).update('indexnow').digest('hex').slice(0, 32);
const addressOf = (k, docs) => { if (k === 'home') return '/'; const m = /^(page|post)\/(.+)$/.exec(k); if (m) return `/${docs[k]?.slug ?? m[2]}/`; return k.startsWith('seo/') ? k.slice(3) : null; };
export async function announce(keys, host) {
  if (state.live.seosite?.indexnow !== true || host !== 'cmcpros.in') return;
  const urls = [...new Set(keys.map((k) => addressOf(k, state.live)).filter(Boolean))].map((p) => `https://${host}${p}`); if (!urls.length) return;
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host, key: indexKey(), urlList: urls.slice(0, 1000) }), signal: AbortSignal.timeout(8000) });
  console.log(`[indexnow] ${urls.length} addresses, answer ${r.status}`);
}
