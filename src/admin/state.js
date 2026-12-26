/** What is saved, what is changed but not saved yet, and the built-in content underneath. */
import { useEffect, useState } from 'preact/hooks';
import { use } from '../lib/content';
import { BASE_PAGES, BASE_POSTS, BASE_SITE, BASE_TAX, PAGES, POSTS } from '../lib/data';
import { ARCHIVE_NOTES } from '../lib/extra';
import { homeDefaults } from '../lib/home';
import { BASE_SEO } from '../lib/seo';
import { api, ask, copy, html, same, toast, words } from './util.js';

const HOME = homeDefaults(), KEEP = 'cmc-admin-draft';
export const S = { saved: {}, revs: {}, drafts: {}, was: {}, user: '', test: false, store: 'none', saving: false };
const subs = new Set();
export const useStore = () => { const [, f] = useState(); useEffect(() => { subs.add(f); return () => subs.delete(f); }, []); return S; };
const tell = () => { use(live()); subs.forEach((f) => f({})); };
/** saved + unsaved together: what the website will have after saving */
export const live = () => { const d = { ...S.saved }; for (const [k, v] of Object.entries(S.drafts)) if (v === null) delete d[k]; else d[k] = v; return d; };

const find = (list, slug) => list.find((x) => x.slug === slug);
/** the built-in version; undefined for things made in the dashboard */
export const base = (k) => k === 'home' ? HOME : k === 'site' ? { ...BASE_SITE, archive: ARCHIVE_NOTES } : k === 'tax' ? BASE_TAX : k === 'seosite' ? BASE_SEO.site : k === 'business' ? BASE_SEO.business
  : k.startsWith('page/') ? find(BASE_PAGES, k.slice(5)) : k.startsWith('post/') ? find(BASE_POSTS, k.slice(5)) : /^(seo\/|redirects$|pics$)/.test(k) ? {} : undefined;
const over = (k, d) => (/^(home|site|seosite|business)$/.test(k) && d ? { ...base(k), ...d, ...(k === 'site' ? { footer: { ...BASE_SITE.footer, ...d.footer }, archive: { ...ARCHIVE_NOTES, ...d.archive } } : {}) } : d);
export const get = (k) => { const d = S.drafts[k]; return d === null ? base(k) : over(k, d ?? S.saved[k]) ?? base(k); };
export const isNew = (k) => base(k) === undefined;
const bare = (x) => { if (!x || typeof x !== 'object' || Array.isArray(x)) return x; const { mod, key, added, ...r } = x; return r; };

export function set(k, v) {
  const b = base(k), empty = v && !Array.isArray(v) && typeof v === 'object' && !Object.keys(bare(v)).length;
  const original = v === null || (b !== undefined && same(bare(v), bare(b))) || empty;
  if (!(k in S.was)) S.was[k] = S.revs[k] ?? null;
  if (original ? !(k in S.saved) : k in S.saved && same(bare(v), bare(over(k, S.saved[k])))) { delete S.drafts[k]; delete S.was[k]; } else S.drafts[k] = original ? null : v;
  remember(); tell();
}
/** forget unsaved changes: one thing, or everything */
export const drop = (k) => { if (k) { delete S.drafts[k]; delete S.was[k]; } else { S.drafts = {}; S.was = {}; } remember(); tell(); };
let t; const remember = () => { clearTimeout(t); t = setTimeout(() => { try { Object.keys(S.drafts).length ? localStorage.setItem(KEEP, JSON.stringify({ d: S.drafts, w: S.was })) : localStorage.removeItem(KEEP); } catch { /* storage full: the changes stay on screen */ } }, 300); };
export const take = (r) => { S.saved = r.docs; S.revs = r.revs; };

export async function load() {
  take(await api('content'));
  try { const k = JSON.parse(localStorage.getItem(KEEP)); if (k && Object.keys(k.d).length) { S.drafts = k.d; S.was = k.w; toast('Your unsaved changes from last time are back.'); } } catch { /* nothing kept */ }
  tell();
}
/** everything on the website, also what is switched off */
export const allPages = () => list('page/', BASE_PAGES, PAGES), allPosts = () => list('post/', BASE_POSTS, POSTS).sort((a, b) => (a.iso < b.iso ? 1 : -1));
function list(start, from) { const d = live(), ks = [...new Set([...from.map((x) => start + x.slug), ...Object.keys(d).filter((k) => k.startsWith(start))])]; return ks.map((k) => ({ ...(d[k] ?? base(k)), key: k.slice(start.length), edited: k in d, added: isNew(k), draft: k in S.drafts })).filter((x) => !x.gone); }
export const pathOf = (x) => (x.slug === 'index' ? '/' : `/${x.slug}/`);

const NAMES = { home: 'Home page', site: 'Menu, footer & pop-ups', tax: 'Categories & tags', seosite: 'SEO settings', business: 'Business details', redirects: 'Redirects', pics: 'Design pictures' };
export const nameOf = (k) => NAMES[k] ?? (k.startsWith('seo/') ? `SEO of ${k.slice(3)}` : k.startsWith('post/') ? `Post: ${get(k)?.title?.replace(/<[^>]+>/g, '') ?? k.slice(5)}` : `Page: /${k.slice(5)}/`);

export async function save() {
  const docs = S.drafts, keys = Object.keys(docs); if (!keys.length || S.saving) return false;
  S.saving = true; tell();
  try {
    take(await api('save', { docs, was: S.was, message: `${keys.slice(0, 4).map((k) => words(nameOf(k))).join(', ')}${keys.length > 4 ? ` and ${keys.length - 4} more` : ''}` }));
    // what was typed while saving stays a draft
    for (const k of keys) if (S.drafts[k] === docs[k]) delete S.drafts[k];
    S.was = Object.fromEntries(Object.keys(S.drafts).map((k) => [k, S.revs[k] ?? null])); toast('Saved. The website is up to date.'); return true;
  } catch (e) {
    if (e.status !== 409) { toast(e.message, { bad: true }); return false; }
    const { clash } = e.data; take(e.data);
    const mine = await ask(({ close }) => html`<h2>Someone else saved this too</h2><p class="soft">While you were editing, this was changed by someone else: <b>${clash.map(nameOf).join(', ')}</b>.</p><div class="end"><button class="b" onClick=${() => close(false)}>Use their version</button><button class="b gold" onClick=${() => close(true)}>Keep mine</button></div>`);
    if (mine === undefined) return false;
    for (const k of clash) if (mine) S.was[k] = S.revs[k] ?? null; else { delete S.drafts[k]; delete S.was[k]; }
    if (mine) setTimeout(save); return false;
  } finally { S.saving = false; remember(); tell(); }
}
addEventListener('beforeunload', (e) => { if (Object.keys(S.drafts).length) e.preventDefault(); });
export const edit = (k, change) => { const v = copy(get(k)); set(k, change(v) ?? v); };
