/**
 * Site-wide image allocation: every picture on the site is used once, on one page, in one spot.
 * Three kinds: pink/sky 3D scenes (13), live code-drawn mockups (13 kinds) and CC0 stock photos (src/data/photos.json).
 * Pages are walked in priority order (main pages, landing pages, city pages, thank-you pages);
 * each spot gets an unused image of the kind it asks for, preferring photos whose topic suits the page.
 * When a kind runs out the spot falls back to another kind, and finally to no image (the layouts cope).
 */
import { PAGES } from './data';
import { parts } from './page';
import { plan, type Want } from './layout';
import type { ArtKey } from './art';
import PHOTOS from '../data/photos.json';
import CUTS from '../data/cutouts.json';
import ICONS3D from '../data/icons3d.json';

export type Visual = { type: 'img'; src: string; small: string; w: number; h: number; kind: '3d' | 'photo' } | { type: 'mock'; kind: ArtKey };

/** 3D scenes the home page shows itself (billboard, burn section, expertise cards) */
export const HOME_3D: ArtKey[] = ['google', 'search', 'branding', 'funnel', 'track', 'performance', 'seo', 'paid', 'curious', 'web', 'social'];
/** the blog index opens on this one */
export const BLOG_3D: ArtKey = 'blog';
/** 3D icons the home page shows itself */
export const HOME_ICONS = ['rocket-violet-b', 'chart-sky-b'];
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
const prio = (slug: string) => (/thank/.test(slug) ? 4 : /-in-/.test(slug) ? 3 : /(^|-)lp|landing|seo-services|real-estate/.test(slug) ? 2 : 1);

const used = new Set<string>([...HOME_3D.map((k) => '3d:' + k), '3d:' + BLOG_3D, ...HOME_ICONS.map((k) => 'i:' + k)]);
const photos = PHOTOS as { id: string; topic: string; w: number; h: number }[];
const img3d = (k: ArtKey): Visual => ({ type: 'img', src: `/v2/${k}.webp`, small: `/v2/${k}-s.webp`, w: 1600, h: 900, kind: '3d' });
const imgPhoto = (p: { id: string; w: number; h: number }): Visual => ({ type: 'img', src: `/v2/s/${p.id}.webp`, small: `/v2/s/${p.id}-s.webp`, w: p.w, h: p.h, kind: 'photo' });

function pick(want: Want, art: ArtKey): Visual | null {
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
export type Hero = { variant: 'mock' | 'comp' | 'stack' | 'full'; main: Visual | null; back: Visual | null; cut: Cut | null; icons: string[] };
const ICON_FIT: Record<ArtKey, string[]> = {
  contact: ['phone', 'pin', 'chat', 'mail', 'headset'], web: ['code', 'cursor', 'phone', 'gear'], seo: ['search', 'chart', 'target', 'star'],
  search: ['search', 'cursor', 'chart'], performance: ['chart', 'target', 'rocket', 'coin'], paid: ['megaphone', 'coin', 'cursor', 'target'],
  google: ['search', 'megaphone', 'coin'], social: ['heart', 'chat', 'play', 'star'], branding: ['bulb', 'star', 'heart', 'cursor'],
  funnel: ['target', 'gear', 'chart', 'rocket'], curious: ['bulb', 'rocket', 'star', 'chat'], track: ['chart', 'gear', 'calendar'], blog: ['chat', 'bulb', 'calendar'],
};
const icons3d = ICONS3D as { id: string; shape: string }[];
const cuts = CUTS as { id: string; w: number; h: number; tag: string }[];
function pickIcons(art: ArtKey, n: number): string[] {
  const out: string[] = [], shapes = new Set<string>();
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
const order = PAGES.filter((p: any) => p.slug !== 'index' && p.slug !== 'blog').map((p: any, k: number) => ({ p, k })).sort((a, b) => prio(a.p.slug) - prio(b.p.slug) || a.k - b.k);
for (const { p } of order) {
  const { S, art, lastText, stage } = parts(p);
  const hero = stage ? pickHero(p.slug, art) : null;
  const secs = S.map((s, i) => plan(s, i, i === lastText).wants.map((w) => pick(w, art)));
  ALLOC.set(p.slug, { hero, secs });
}

export const allocFor = (slug: string): Alloc => ALLOC.get(slug) ?? { hero: null, secs: [] };
/** hands out a section's reserved images in the order its layout asks for them */
export const taker = (list: (Visual | null)[] = []) => { let c = 0; return () => list[c++] ?? null; };
export const stats = () => ({ used: used.size, photos: photos.length, photosUsed: [...used].filter((x) => x.startsWith('p:')).length });
