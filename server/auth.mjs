// Sign-in with Google. The browser gets an ID token from Google; here its signature, audience, age and e-mail address are
// checked, and only the addresses in ADMIN_EMAILS get in. No passwords anywhere.
import { createHmac, createPublicKey, randomBytes, timingSafeEqual, verify } from 'node:crypto';
import { config, dev, Problem, secret } from './config.mjs';
const COOKIE = 'cmc_admin', DAYS = 7;
const b64 = (x) => Buffer.from(x).toString('base64url');
const sign = (t) => createHmac('sha256', secret()).update(t).digest('base64url');
const seal = (o) => { const p = b64(JSON.stringify(o)); return `${p}.${sign(p)}`; };
const unseal = (t = '') => {
  const [p, s] = t.split('.'); if (!p || !s) return null;
  const a = Buffer.from(s), b = Buffer.from(sign(p)); if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { const o = JSON.parse(Buffer.from(p, 'base64url').toString()); return o.x > Date.now() ? o : null; } catch { return null; }
};
const cookies = (h = '') => Object.fromEntries(h.split(/;\s*/).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const set = (name, value, age, secure) => `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;

/** who is signed in; an address taken off the list is out at once */
export const who = (cookie) => { const s = unseal(cookies(cookie)[COOKIE]); return s?.k === 's' && (s.local ? dev.on : config.emails.includes(s.e)) ? s : null; };
export const session = (email, secure, extra = {}) => set(COOKIE, seal({ k: 's', e: email, x: Date.now() + DAYS * 864e5, ...extra }), DAYS * 86400, secure);
export const signOut = (secure) => set(COOKIE, '', 0, secure);
/** a one-time word that must come back inside Google's token */
export const nonce = () => seal({ k: 'n', r: randomBytes(12).toString('hex'), x: Date.now() + 36e5 });

let keys = null, until = 0;
async function googleKey(kid) {
  if (!keys || Date.now() > until || !keys.some((k) => k.kid === kid)) {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/certs', { signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (!res?.ok) throw new Problem('Google could not be reached. Please try again in a minute.', 503);
    keys = (await res.json()).keys; until = Date.now() + Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600) * 1000;
  }
  return keys.find((k) => k.kid === kid);
}
const used = new Map();
export async function google(token, find = googleKey) {
  const no = () => new Problem('Google sign-in did not work. Please try again.', 401);
  if (!config.clientId || !config.emails.length) throw new Problem('Google sign-in is not set up yet.', 503);
  const [h, p, s] = String(token).split('.'); if (!h || !p || !s) throw no();
  let head, body; try { head = JSON.parse(Buffer.from(h, 'base64url')); body = JSON.parse(Buffer.from(p, 'base64url')); } catch { throw no(); }
  if (head.alg !== 'RS256' || !head.kid) throw no();
  const jwk = await find(head.kid); if (!jwk) throw no();
  if (!verify('RSA-SHA256', Buffer.from(`${h}.${p}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(s, 'base64url'))) throw no();
  const now = Date.now() / 1000;
  if (body.aud !== config.clientId || !['https://accounts.google.com', 'accounts.google.com'].includes(body.iss) || !(body.exp > now - 30) || !(body.iat < now + 300)) throw no();
  const n = unseal(body.nonce); if (n?.k !== 'n' || used.has(n.r)) throw no();
  for (const [r, x] of used) if (x < Date.now()) used.delete(r); used.set(n.r, n.x);
  const email = String(body.email ?? '').toLowerCase();
  if (body.email_verified !== true || !config.emails.includes(email)) throw new Problem(`${email || 'This account'} is not allowed in. Ask the site owner to add it to ADMIN_EMAILS.`, 403);
  return { email, name: body.name };
}
