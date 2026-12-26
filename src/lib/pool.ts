/**
 * Site-wide image allocation: every picture on the site is used once, on one page, in one spot.
 * Three kinds: pink/sky 3D scenes (13), live code-drawn mockups (13 kinds) and CC0 stock photos (src/data/photos.json).
 * Pages are walked in priority order (main pages, landing pages, city pages, thank-you pages);
 * each spot gets an unused image of the kind it asks for, preferring photos whose topic suits the page.
 * When a kind runs out the spot falls back to another kind, and finally to no image (the layouts cope).
 */
import { BASE_PAGES, PAGES } from './data';
import { derive, keys } from './content';
import { parts } from './page';
import { plan, type Want } from './layout';
import { strip, type ArtKey } from './art';
import { smallOf } from './img';
import PHOTOS from '../data/photos.json';
import CUTS from '../data/cutouts.json';
import ICONS3D from '../data/icons3d.json';
import COMPS from '../data/comps.json';
import { CATS, TAGS, months } from './data';

export type Visual = { type: 'img'; src: string; small: string; w: number; h: number; kind: '3d' | 'photo' } | { type: 'mock'; kind: ArtKey };

import { HOME_3D, BLOG_3D, HOME_ICONS, HOME_PHOTOS, HOME_BURN } from './home-pics';

const ALL_3D: ArtKey[] = ['google', 'search', 'branding', 'funnel', 'performance', 'seo', 'paid', 'web', 'social', 'curious', 'contact', 'blog', 'track'];
const MOCKS: ArtKey[] = ['performance', 'seo', 'paid', 'web', 'social', 'branding', 'funnel', 'google', 'search', 'curious', 'track', 'contact', 'blog'];
const FIT: Record<ArtKey, string[]> = {
  web: ['laptop', 'coding', 'developer', 'computer', 'designer', 'typing', 'desk', 'workspace'],
  seo: ['analytics', 'chart', 'computer', 'typing', 'laptop', 'notebook', 'desk'],
  search: ['analytics', 'chart', 'computer', 'laptop', 'typing', 'notebook'],
  performance: ['analytics', 'chart', 'meeting', 'presentation', 'whiteboard', 'conference', 'laptop'],
  paid: ['smartphone', 'shopping', 'ecommerce', 'credit card', 'store', 'retail', 'analytics'],
  google: ['smartphone', 'shopping', 'ecommerce', 'credit card', 'analytics', 'computer'],
  social: ['smartphone', 'social media', 'instagram', 'selfie', 'influencer', 'friends', 'camera', 'phone', 'photographer'],
  branding: ['designer', 'design', 'creative', 'brand', 'product', 'packaging', 'fashion', 'studio', 'printing'],
  funnel: ['planning', 'whiteboard', 'brainstorm', 'sticky notes', 'meeting', 'team', 'workshop'],
  curious: ['team', 'office', 'coworking', 'colleagues', 'meeting', 'discussion', 'teamwork', 'group'],
  contact: ['handshake', 'coffee laptop', 'cafe', 'phone', 'business', 'smiling', 'interview'],
  track: ['analytics', 'chart', 'notebook', 'planning', 'computer'],
  blog: ['writing', 'reading', 'notebook', 'coffee laptop', 'headphones'],
};
const prio = (slug: string) => (/^about/.test(slug) ? 1 : /thank/.test(slug) ? 4 : /-in-/.test(slug) ? 3 : /(^|-)lp|landing|seo-services|real-estate/.test(slug) ? 2 : 1);

let used = new Set<string>([...HOME_3D.map((k) => '3d:' + k), '3d:' + BLOG_3D, ...HOME_ICONS.map((k) => 'i:' + k), ...HOME_PHOTOS.map((k) => 'p:' + k), ...HOME_BURN.map((k) => 'p:' + k)]);
const photos = PHOTOS as { id: string; topic: string; w: number; h: number }[];
const img3d = (k: ArtKey): Visual => ({ type: 'img', src: `/v2/${k}.webp`, small: `/v2/${k}-s.webp`, w: 1600, h: 900, kind: '3d' });
const imgPhoto = (p: { id: string; w: number; h: number }): Visual => ({ type: 'img', src: `/v2/s/${p.id}.webp`, small: `/v2/s/${p.id}-s.webp`, w: p.w, h: p.h, kind: 'photo' });

const comps = COMPS as { id: string; art: string }[];
function pickPhoto(art: ArtKey): Visual | null {
  const fit = FIT[art];
  const p = photos.find((x) => !used.has('p:' + x.id) && fit.includes(x.topic)) ?? photos.find((x) => !used.has('p:' + x.id));
  if (!p) return null; used.add('p:' + p.id); return imgPhoto(p);
}
function pickComp(art: ArtKey): Visual | null {
  const c = comps.find((x) => x.art === art && !used.has('k:' + x.id)) ?? comps.find((x) => !used.has('k:' + x.id));
  if (!c) return null; used.add('k:' + c.id); return { type: 'img', src: `/v2/k/${c.id}.webp`, small: `/v2/k/${c.id}-s.webp`, w: 900, h: 900, kind: '3d' };
}
function pick(want: Want, art: ArtKey, avoidShapes: string[] = []): Visual | null {
  if (want === 'comp') return pickComp(art) ?? pick('icon', art, avoidShapes);
  if (want === 'icon') { const [src] = pickIcons(art, 1, avoidShapes); return src ? { type: 'img', src, small: src, w: 360, h: 360, kind: '3d' } : null; }
  if (want === 'photo') { const v = pickPhoto(art); if (v) return v; return pick('3d', art) ?? pickComp(art); }
  const order: Want[] = want === 'mock' ? ['mock', '3d', 'photo'] : want === '3d' ? ['3d', 'photo'] : ['photo', '3d'];
  for (const w of order) {
    if (w === 'mock') { const k = [art, ...MOCKS].find((x) => !used.has('m:' + x)); if (k) { used.add('m:' + k); return { type: 'mock', kind: k }; } }
    if (w === '3d') { const k = [art, ...ALL_3D].find((x) => !used.has('3d:' + x)); if (k) { used.add('3d:' + k); return img3d(k); } }
    if (w === 'photo') {
      const fit = FIT[art];
      const p = photos.find((x) => !used.has('p:' + x.id) && fit.includes(x.topic)) ?? photos.find((x) => !used.has('p:' + x.id));
      if (p) { used.add('p:' + p.id); return imgPhoto(p); }
    }
  }
  return null;
}

/* ---------- hero compositions: a photo or mockup, a cut-out person, floating 3D icons ---------- */
export type Cut = { src: string; w: number; h: number };
export type Hero = { variant: 'mock' | 'comp' | 'stack' | 'full' | 'blog'; main: Visual | null; back: Visual | null; cut: Cut | null; icons: string[]; deco?: string[] };
const ICON_FIT: Record<ArtKey, string[]> = {
  contact: ['phone', 'pin', 'chat', 'mail', 'headset'], web: ['code', 'cursor', 'phone', 'gear'], seo: ['search', 'chart', 'target', 'star'],
  search: ['search', 'cursor', 'chart'], performance: ['chart', 'target', 'rocket', 'coin'], paid: ['megaphone', 'coin', 'cursor', 'target'],
  google: ['search', 'megaphone', 'coin'], social: ['heart', 'chat', 'play', 'star'], branding: ['bulb', 'star', 'heart', 'cursor'],
  funnel: ['target', 'gear', 'chart', 'rocket'], curious: ['bulb', 'rocket', 'star', 'chat'], track: ['chart', 'gear', 'calendar'], blog: ['chat', 'bulb', 'calendar'],
};
const icons3d = ICONS3D as { id: string; shape: string }[];
const cuts = CUTS as { id: string; w: number; h: number; tag: string }[];
function pickIcons(art: ArtKey, n: number, avoid: string[] = []): string[] {
  const out: string[] = [], shapes = new Set<string>(avoid.map((u) => u.split('/').pop()!.split('-')[0]));
  for (let k = 0; k < n; k++) {
    const ok = (x: { id: string; shape: string }) => !used.has('i:' + x.id) && !shapes.has(x.shape);
    const fit = ICON_FIT[art];
    const ic = fit.map((sh) => icons3d.find((x) => x.shape === sh && ok(x))).find(Boolean) ?? icons3d.find(ok);
    if (!ic) break; used.add('i:' + ic.id); shapes.add(ic.shape); out.push(`/v2/i/${ic.id}.webp`);
  }
  return out;
}
function pickCut(tag?: string): Cut | null {
  const c = (tag && cuts.find((x) => x.tag === tag && !used.has('c:' + x.id))) || cuts.find((x) => !used.has('c:' + x.id));
  if (!c) return null; used.add('c:' + c.id); return { src: `/v2/c/${c.id}.webp`, w: c.w, h: c.h };
}
let heroTurn = 0;
function pickHero(slug: string, art: ArtKey): Hero {
  if (prio(slug) === 1 && !/contact/.test(slug)) {
    const m = pick('mock', art);
    if (m?.type === 'mock') return { variant: 'mock', main: m, back: null, cut: null, icons: pickIcons(art, 2) };
    if (m) return { variant: 'stack', main: m, back: pick('photo', art), cut: null, icons: pickIcons(art, 2) };
  }
  const turn = /contact/.test(slug) ? 0 : heroTurn++ % 3;
  if (turn === 0) { const cut = pickCut(/contact/.test(slug) ? 'call' : undefined); if (cut) return { variant: 'comp', main: pick('photo', art), back: null, cut, icons: pickIcons(art, 3) }; }
  if (turn === 2) return { variant: 'full', main: pick('photo', art), back: null, cut: null, icons: pickIcons(art, 2) };
  return { variant: 'stack', main: pick('photo', art), back: pick('photo', art), cut: null, icons: pickIcons(art, 2) };
}

export type Alloc = { hero: Hero | null; secs: (Visual | null)[][] };
const ALLOC = new Map<string, Alloc>();
/** one shared photo for the site-wide enquiry popup */
export const POPUP: Visual | null = pick('photo', 'contact');
const order = BASE_PAGES.filter((p: any) => p.slug !== 'index' && p.slug !== 'blog').map((p: any, k: number) => ({ p, k })).sort((a, b) => prio(a.p.slug) - prio(b.p.slug) || a.k - b.k);
/* pass 1: every page's hero; pass 2..n: the first picture of every section site-wide, then the second, and so on */
const work = order.map(({ p }) => { const pr = parts(p); return { p, ...pr, plans: pr.S.map((s, i) => plan(s, i, i === pr.lastText)) }; });
for (const w of work) {
  let hero = w.stage ? pickHero(w.p.slug, w.art) : null;
  if (hero && hero.variant !== 'mock' && !hero.main) hero = { variant: 'mock', main: { type: 'mock', kind: w.art }, back: null, cut: null, icons: hero.icons };
  if (hero) hero.deco = pickIcons(w.art, 2, hero.icons);
  ALLOC.set(w.p.slug, { hero, secs: w.plans.map((pl) => pl.wants.map(() => null)) });
}
const maxWants = Math.max(0, ...work.flatMap((w) => w.plans.map((pl) => pl.wants.length)));
// main pages fill completely first, so their two-photo layouts are never left with one; then all other pages
for (const group of [work.filter((w) => prio(w.p.slug) === 1), work.filter((w) => prio(w.p.slug) !== 1)]) for (let n = 0; n < maxWants; n++) {
  for (const w of group) {
    const a = ALLOC.get(w.p.slug)!;
    w.plans.forEach((pl, i) => {
      if (n >= pl.wants.length) return;
      const got = a.secs[i].filter((v) => v?.type === 'img' && v.kind === '3d').map((v: any) => v.src);
      a.secs[i][n] = pick(pl.wants[n], w.art, got);
    });
  }
}


/* blog index and archive pages: a hero like the home page, each with its own picture */
export const BLOG_HERO: Hero = { variant: 'blog', main: null, back: null, cut: { src: '/v2/c/c28cacf349.webp', w: 1000, h: 682 }, icons: [`/v2/i/${HOME_ICONS[2]}.webp`, `/v2/i/${HOME_ICONS[3]}.webp`] };
const ARCH = new Map<string, Hero>();
const archives = (into: Map<string, Hero>) => {
  for (const key of [...CATS.map((c) => 'c:' + c.slug), ...TAGS.map((t) => 't:' + t.slug), ...months.map((m) => 'm:' + m)]) {
    if (ARCH.has(key) || into.has(key)) continue;
    const main = pickComp('blog') ?? pick('icon', 'blog');
    into.set(key, { variant: 'blog', main, back: null, cut: null, icons: pickIcons('blog', 2) });
  }
};
archives(ARCH);

/* ---------- pages changed in the dashboard ----------
   The built-in pages above keep their pictures whatever happens. A changed page keeps the pictures of every section it
   still has (found by heading and layout); only new sections take an unused one. */
const settled = { used: new Set(used), heroTurn };
const mark = (s: any[], pl: { kind: string; variant: string }) => `${pl.kind}|${pl.variant}|${strip(s.find((b) => b.k === 'head')?.title ?? s.find((b) => b.title)?.title ?? '')}`;
const own = (i: { u: string; w: number; h: number }): Visual => ({ type: 'img', src: i.u, small: smallOf(i.u), w: i.w, h: i.h, kind: 'photo' });
let CHANGED = new Map<string, Alloc>(), ARCH_NEW = new Map<string, Hero>();
derive(() => {
  used = new Set(settled.used); heroTurn = settled.heroTurn; CHANGED = new Map(); ARCH_NEW = new Map();
  for (const key of keys('page/').sort()) {
    const id = key.slice(5), p = PAGES.find((x) => (x.key ?? x.slug) === id); if (!p || id === 'index' || id === 'blog') continue;
    const pr = parts(p), plans = pr.S.map((s, i) => plan(s, i, i === pr.lastText)), was = ALLOC.get(id), old = work.find((w) => w.p.slug === id);
    const left = new Map<string, (Visual | null)[][]>();
    old?.S.forEach((s, i) => { const m = mark(s, old.plans[i]); left.set(m, [...(left.get(m) ?? []), was!.secs[i]]); });
    // same layout under a new heading: the pictures of a section that is gone from this page
    const mine = pr.S.map((s, i) => left.get(mark(s, plans[i]))?.shift() ?? null);
    const spare = [...left.values()].flat().filter((v) => v.length);
    const secs = plans.map((pl, i) => { const keep = mine[i] ?? (pl.wants.length ? spare.shift() : null) ?? []; return pl.wants.map((w, n) => (keep[n] !== undefined ? keep[n] : pick(w, pr.art))); });
    let hero = pr.stage ? was?.hero ?? pickHero(p.slug, pr.art) : null;
    if (hero && p.pic) hero = { variant: 'stack', main: own(p.pic), back: p.pic2 ? own(p.pic2) : null, cut: null, icons: hero.icons, deco: hero.deco };
    if (hero && !hero.deco) hero.deco = pickIcons(pr.art, 2, hero.icons);
    CHANGED.set(id, { hero, secs });
  }
  archives(ARCH_NEW);
});
export const allocFor = (slug: string): Alloc => CHANGED.get(slug) ?? ALLOC.get(slug) ?? { hero: null, secs: [] };
export const archiveHero = (key: string): Hero | null => ARCH.get(key) ?? ARCH_NEW.get(key) ?? null;
/** hands out a section's reserved images in the order its layout asks for them */
export const taker = (list: (Visual | null)[] = []) => { let c = 0; return () => list[c++] ?? null; };
export const stats = () => ({ used: used.size, photos: photos.length, photosUsed: [...used].filter((x) => x.startsWith('p:')).length });
