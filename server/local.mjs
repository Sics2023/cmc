// The same storage as mysql.mjs, in the folder .cms/ on this computer. Used while developing, without a database.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Problem, ROOT } from './config.mjs';
const DIR = process.env.CMS_DIR || join(ROOT, '.cms'), MEDIA = join(DIR, 'media'), PAST = join(DIR, 'history');
const load = (f, none) => (existsSync(join(DIR, f)) ? JSON.parse(readFileSync(join(DIR, f), 'utf8')) : none), store = (f, v) => { mkdirSync(DIR, { recursive: true }); writeFileSync(join(DIR, f), JSON.stringify(v, null, 1)); };
const docsNow = () => load('content.json', { docs: {} }).docs, tagNow = () => (existsSync(join(DIR, 'content.json')) ? String(statSync(join(DIR, 'content.json')).mtimeMs) : 'none');
export const seed = async () => 0;
export async function read(tag) { const t = tagNow(); return t === tag ? 'same' : { docs: docsNow(), tag: t }; }
export async function change(job, message, by) {
  const docs = docsNow(), changes = job({ ...docs }); for (const [k, v] of Object.entries(changes)) if (v) docs[k] = v; else delete docs[k];
  store('content.json', { v: 1, docs }); mkdirSync(PAST, { recursive: true }); writeFileSync(join(PAST, `${Date.now()}.json`), JSON.stringify({ message, by, date: new Date().toISOString(), docs }));
  return { docs, tag: tagNow() };
}
export async function history() { return existsSync(PAST) ? readdirSync(PAST).sort().reverse().slice(0, 100).map((f) => { const { message, by, date } = JSON.parse(readFileSync(join(PAST, f), 'utf8')); return { id: f.slice(0, -5), message, by, date }; }) : []; }
export async function version(id) { const f = join(PAST, `${id}.json`); if (!/^\d+$/.test(id) || !existsSync(f)) throw new Problem('There is no such version.', 404); return JSON.parse(readFileSync(f, 'utf8')).docs; }
export async function writeMedia(name, data) { mkdirSync(MEDIA, { recursive: true }); writeFileSync(join(MEDIA, name), data); }
export async function readMedia(name) { const p = join(MEDIA, name); return existsSync(p) ? readFileSync(p) : null; }
export async function listMedia() { return existsSync(MEDIA) ? readdirSync(MEDIA).map((name) => ({ name, size: statSync(join(MEDIA, name)).size, at: statSync(join(MEDIA, name)).mtimeMs })).sort((a, b) => a.at - b.at) : []; }
export async function deleteMedia(files) { for (const f of files) rmSync(join(MEDIA, f.name), { force: true }); }
const E = 'enquiries.json', M = 'not-found.json';
export async function addEnquiry(e) { const l = load(E, []); store(E, [{ id: (l[0]?.id ?? 0) + 1, date: new Date().toISOString(), done: false, ...e }, ...l]); }
export async function enquiries() { return load(E, []); }
export async function markEnquiry(id, done) { store(E, load(E, []).map((x) => (x.id === Number(id) ? { ...x, done } : x))); }
export async function removeEnquiry(id) { store(E, load(E, []).filter((x) => x.id !== Number(id))); }
export async function addMissing(list) { const m = new Map(load(M, []).map((x) => [x.path, x])); for (const x of list) { const o = m.get(x.path); m.set(x.path, { ...x, hits: x.hits + (o?.hits ?? 0), from: x.from || o?.from || '' }); } store(M, [...m.values()]); }
export async function missing() { return load(M, []).sort((a, b) => b.hits - a.hits); }
export async function clearMissing(path) { store(M, path ? load(M, []).filter((x) => x.path !== path) : []); }
export async function health() { return { message: 'Test mode: changes are saved on this computer only, in the folder .cms/.', test: true }; }
