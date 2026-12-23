/**
 * Decides each section's layout and which images it needs, in the order the section will use them.
 * The page route and the site-wide image allocator both read this, so every image is reserved before rendering.
 */
import { classify } from './compose';
import { strip } from './art';
export type Want = '3d' | 'photo' | 'mock' | 'icon' | 'comp';

export const tableMode = (t: { head: string[]; rows: string[][] }) => {
  const h = t.head.map(strip);
  const steps = /^(phase|month|step)/i.test(h[0]) || t.rows.every((r) => /^(phase|month|week)/i.test(strip(r[0])));
  return steps ? 'steps' : t.head.length === 2 ? 'compare' : 'cards';
};
/** the site's old round stock thumbnails repeat across services, so they are not used */
export const ownCardImg = (c: any) => c.img && !(c.img.w === 500 && c.img.h === 500);

/** layouts the site owner chose for particular sections, matched by heading */
const CHOSEN: [RegExp, string][] = [
  [/^Social Media Strategy Development$/i, 'collage'],
  [/^Influencer Marketing, UGC, Social Commerce, and Reputation Management$/i, 'ring'],
];
export function plan(s: any[], i: number, last: boolean): { kind: string; variant: string; wants: Want[] } {
  if (!s.length) return { kind: 'empty', variant: '', wants: [] };
  const kind = classify(s);
  const title = strip(s.find((b) => b.k === 'head')?.title || '');
  const chosen = CHOSEN.find(([r]) => r.test(title))?.[1];
  if (kind === 'split' && chosen) {
    const own = s.filter((b) => b.k === 'imgbox' || b.k === 'img').flatMap((b) => b.imgs || [])[0];
    const ownBig = own && own.w > 420;
    if (chosen === 'collage') return { kind, variant: 'collage', wants: ownBig ? ['photo'] : ['photo', 'photo'] };
    if (chosen === 'ring') return { kind, variant: 'ring', wants: ['icon', 'icon', 'icon'] };
  }
  const get = (k: string) => s.filter((b) => b.k === k);
  const imgs = s.filter((b) => b.k === 'imgbox' || b.k === 'img').flatMap((b) => b.imgs || []);
  const ownPic = imgs[0] && imgs[0].w > 420;
  if (kind === 'split') {
    if (get('head').some((h) => /familiar/i.test(h.title || ''))) return { kind, variant: 'problem', wants: ['mock'] };
    const items = get('list').reduce((a, l) => a + l.items.length, 0);
    const numeric = get('list').flatMap((l) => l.items).filter((x: string) => /(?<![A-Za-z\d])\d+(?:[.,]\d+)?\s*(%|x\b|\+|K\b|M\b|-?second|seconds?|hours?|days?|months?)/i.test(strip(x))).length;
    if (!ownPic && items >= 4 && numeric >= 2) return { kind, variant: 'chart', wants: [] };
    if (!ownPic && items >= 5) return { kind, variant: 'presenter', wants: [] };
    if (!ownPic && items >= 3 && i % 2 === 0) return { kind, variant: 'ring', wants: ['icon', 'icon', 'icon'] };
    return { kind, variant: 'collage', wants: ownPic ? ['photo'] : ['photo', 'photo'] };
  }
  if (kind === 'about') {
    const a = get('about')[0];
    return a?.list?.length > 2 ? { kind, variant: 'hub', wants: ['photo'] } : { kind, variant: 'values', wants: ['photo', 'photo'] };
  }
  if (kind === 'slides') return { kind, variant: '', wants: get('slides').flatMap((sl) => sl.items.map(() => 'photo' as Want)) };
  if (kind === 'cards') {
    const c = get('card');
    if (c.length >= 3 && c.length <= 6 && !c.some(ownCardImg) && (c.length > 4 || i % 2 === 0)) return { kind, variant: 'svc', wants: ['photo'] };
    return { kind, variant: '', wants: c.length <= 4 ? c.filter((x) => !ownCardImg(x)).map(() => 'photo' as Want) : [] };
  }
  if (kind === 'textcards') { const n = get('text').length; return n >= 3 && n <= 6 ? { kind, variant: 'svc', wants: ['photo'] } : { kind, variant: '', wants: [] }; }
  if (kind === 'rows') { const n = get('rows').reduce((a, r) => a + r.items.length, 0); const titled = get('rows').every((r) => r.items.every((x: any) => x.t)); return titled && n >= 3 && n <= 6 && i % 2 === 1 ? { kind, variant: 'svc', wants: ['photo'] } : { kind, variant: '', wants: [] }; }
  if (kind === 'table') return { kind, variant: '', wants: get('table').flatMap((t) => (tableMode(t) === 'steps' ? ['photo' as Want] : tableMode(t) === 'cards' ? t.rows.map(() => 'photo' as Want) : [])) };
  if (kind === 'cta') return { kind, variant: '', wants: ['photo'] };
  if (kind === 'statement') return last ? { kind, variant: 'closing', wants: ['photo'] } : i % 2 === 0 ? { kind, variant: 'band', wants: ['photo'] } : { kind, variant: 'plain', wants: [] };
  if (kind === 'prose') {
    const hasHead = s.some((b) => b.k === 'head'), words = s.filter((b) => b.k === 'text').reduce((a, b) => a + b.b.length, 0) + s.filter((b) => b.k === 'list').length;
    if (!hasHead || words === 0) return { kind, variant: '', wants: [] };
    const v = ['pv-left', get('list').length ? 'pv-right' : 'pv-center', 'pv-right'][i % 3];
    return { kind, variant: v, wants: v === 'pv-center' ? ['photo'] : ['photo', 'photo'] };
  }
  return { kind, variant: '', wants: [] };
}
