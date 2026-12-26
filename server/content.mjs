// The saved documents, kept in memory. Pages read them through globalThis.__cmc (src/middleware.ts).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config, Problem, ROOT, storeKind } from './config.mjs';
import * as local from './local.mjs';
import * as mysql from './mysql.mjs';

const EMPTY = {};
export const state = (globalThis.__cmc ??= { root: ROOT, live: EMPTY, version: 0, previews: new Map() });
export const store = () => (storeKind() === 'local' ? local : mysql);
const hash = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 16);
export const revs = (docs) => Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, hash(v)]));

/** a copy on this server, for a start while the database cannot be reached */
const COPY = join(tmpdir(), 'cmc-content', `${createHash('sha1').update(`${ROOT}#${config.db.database}`).digest('hex').slice(0, 10)}.json`);
let tag, checked = 0, loading = null;
function show(r) {
  tag = r.tag; if (hash(r.docs) === hash(state.live)) return;
  state.live = Object.keys(r.docs).length ? r.docs : EMPTY; state.version++;
  if (storeKind() === 'mysql') try { mkdirSync(join(tmpdir(), 'cmc-content'), { recursive: true }); writeFileSync(COPY, JSON.stringify(r.docs), { mode: 0o600 }); } catch { /* only a copy */ }
}
async function fetchNow() { const r = await store().read(tag); checked = Date.now(); if (r !== 'same') show(r); }
/** the first call waits for the content; later ones look for news in the background, at most every 20 seconds */
export async function ready() {
  if (storeKind() === 'none') return;
  if (!checked) {
    loading ??= fetchNow().catch((e) => { console.error('[content]', e.message); checked = Date.now(); try { show({ docs: JSON.parse(readFileSync(COPY, 'utf8')) }); } catch { /* nothing kept */ } }).finally(() => { loading = null; });
    return loading;
  }
  if (Date.now() - checked > 20000 && !loading) loading = fetchNow().catch((e) => { checked = Date.now(); console.error('[content]', e.message); }).finally(() => { loading = null; });
}

/** one save at a time */
let line = Promise.resolve();
export const inLine = (job) => { const p = line.then(job); line = p.catch(() => {}); return p; };

const KEY = /^(home|site|tax|seosite|business|redirects|pics|page\/[a-z0-9][a-z0-9/-]*|post\/[a-z0-9][a-z0-9-]*|seo\/[a-z0-9/-]*)$/;
const BAD = /<\s*(script|iframe|object|embed|style)\b|<[^>]*\son[a-z]+\s*=|javascript:/i;
const clean = (v, k) => {
  if (typeof v === 'string') { if (k !== 'schema' && BAD.test(v)) throw new Problem('Scripts and embedded frames cannot be saved in the text. Use Tag Manager for scripts.'); }
  else if (Array.isArray(v)) v.forEach((x) => clean(x, k));
  else if (v && typeof v === 'object') for (const [a, x] of Object.entries(v)) clean(x, a);
};
export function check(docs) {
  if (!docs || typeof docs !== 'object' || Array.isArray(docs)) throw new Problem('Nothing to save.');
  for (const [k, v] of Object.entries(docs)) { if (!KEY.test(k)) throw new Problem(`"${k}" cannot be saved.`); if (v !== null && typeof v !== 'object') throw new Problem(`"${k}" is not complete.`); clean(v); }
}

/** `was`: the version of each document the person started from (null = not there), so nobody overwrites someone else's work */
export function save(changes, was, message, who) {
  check(changes);
  if (storeKind() === 'none') throw new Problem('Saving is not set up yet: the database is missing (see "Setup").', 503);
  return inLine(async () => show(await store().change((docs) => {
    const now = revs(docs), clash = Object.keys(changes).filter((k) => (now[k] ?? null) !== (was[k] ?? null));
    if (clash.length) throw new Problem('Someone else changed the same thing while you were editing.', 409, { clash, docs, revs: now });
    const at = new Date().toISOString();
    return Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v && /^(page|post)\//.test(k) ? { ...v, mod: at } : v]));
  }, message, who)));
}
export async function restore(id, label, who) {
  const then = await store().version(id); check(then);
  return inLine(async () => show(await store().change((docs) => Object.fromEntries([...new Set([...Object.keys(docs), ...Object.keys(then)])].filter((k) => hash(docs[k] ?? null) !== hash(then[k] ?? null)).map((k) => [k, then[k] ?? null])), `Back to the version of ${label}`, who)));
}
/** the texts the website was built with go into the database, so they can be seen there too */
export const seed = (docs) => (storeKind() === 'mysql' ? inLine(() => store().seed(docs)).then((n) => { if (n) console.log(`[mysql] ${n} original texts written`); }, (e) => console.error('[mysql]', e.message)) : undefined);
