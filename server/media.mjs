// Pictures and files uploaded in the dashboard, served from /uploads/<name> and kept on this server after the first request.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config, Problem, ROOT, storeKind } from './config.mjs';
import { inLine, store } from './content.mjs';
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
export const NAME = /^[a-z0-9][a-z0-9-]{0,90}\.(webp|jpg|png|pdf)$/;
export const MAX = 12_000_000;
const dir = () => join(tmpdir(), `cmc-media-${createHash('sha1').update(`${ROOT}#${config.db.database}#${storeKind()}#${process.env.CMS_DIR ?? ''}`).digest('hex').slice(0, 10)}`);
const looksRight = (ext, b) => ({ webp: b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP', jpg: b[0] === 0xff && b[1] === 0xd8, png: b.readUInt32BE(0) === 0x89504e47, pdf: b.subarray(0, 5).toString('latin1') === '%PDF-' })[ext] ?? false;
const keep = (name, data) => { try { mkdirSync(dir(), { recursive: true }); writeFileSync(join(dir(), name), data); } catch { /* only a copy */ } };
const missing = new Map();

export async function serve(name) {
  const none = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  if (!NAME.test(name) || storeKind() === 'none') return none();
  let data; const kept = join(dir(), name);
  if (existsSync(kept)) data = readFileSync(kept);
  else {
    // names that don't exist are remembered for a minute, so nobody can keep the database busy with them
    if ((missing.get(name) ?? 0) > Date.now()) return none();
    try { data = await store().readMedia(name); } catch { return new Response('Try again', { status: 503, headers: { 'cache-control': 'no-store', 'retry-after': '10' } }); }
    if (!data) { if (missing.size > 2000) missing.clear(); missing.set(name, Date.now() + 60000); return none(); }
    keep(name, data);
  }
  return new Response(data, { headers: { 'content-type': TYPES[name.split('.').pop()], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}
export async function upload(name, data) {
  if (!NAME.test(name)) throw new Problem('This type of file cannot be uploaded.');
  if (data.length < 12) throw new Problem('The file is empty.');
  if (data.length > MAX) throw new Problem('The file is too large (12 MB at most).', 413);
  if (!looksRight(name.split('.').pop(), data)) throw new Problem('This file is damaged or not the type its name says.');
  if (storeKind() === 'none') throw new Problem('Uploading is not set up yet: the database is missing (see "Setup").', 503);
  await inLine(() => store().writeMedia(name, data)); missing.delete(name); keep(name, data);
}
export async function remove(names) {
  const files = (await store().listMedia()).filter((f) => names.includes(f.name));
  await inLine(() => store().deleteMedia(files)); for (const f of files) rmSync(join(dir(), f.name), { force: true });
}
/** the pictures that came with the design, for the picture chooser */
export function builtIn() {
  const pub = existsSync(join(ROOT, 'public')) ? 'public' : 'dist';
  const list = (d) => { try { return readdirSync(join(ROOT, pub, d)).filter((f) => /\.(webp|jpg|png)$/.test(f) && !/-s\.\w+$/.test(f)).map((f) => `/${d}/${f}`); } catch { return []; } };
  return { site: [...list('media/hero'), ...list('media')], photos: list('v2/s'), people: list('v2/c'), icons: list('v2/i'), scenes: [...list('v2'), ...list('v2/k')], share: list('og') };
}
