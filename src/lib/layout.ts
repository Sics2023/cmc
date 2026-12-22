/**
 * Decides each section's layout and which images it needs, in the order the section will use them.
 * The page route and the site-wide image allocator both read this, so every image is reserved before rendering.
 */
import { classify } from './compose';
import { strip } from './art';
export type Want = '3d' | 'photo' | 'mock';

export const tableMode = (t: { head: string[]; rows: string[][] }) => {
  const h = t.head.map(strip);
  const steps = /^(phase|month|step)/i.test(h[0]) || t.rows.every((r) => /^(phase|month|week)/i.test(strip(r[0])));
  return steps ? 'steps' : t.head.length === 2 ? 'compare' : 'cards';
};
/** the site's old round stock thumbnails repeat across services, so they are not used */
export const ownCardImg = (c: any) => c.img && !(c.img.w === 500 && c.img.h === 500);

export function plan(s: any[], i: number, last: boolean): { kind: string; variant: string; wants: Want[] } {
  const kind = classify(s);
  const get = (k: string) => s.filter((b) => b.k === k);
  const imgs = s.filter((b) => b.k === 'imgbox' || b.k === 'img').flatMap((b) => b.imgs || []);
  const ownPic = imgs[0] && imgs[0].w > 420;
  if (kind === 'split') {
    if (get('head').some((h) => /familiar/i.test(h.title || ''))) return { kind, variant: 'problem', wants: ['mock'] };
    const items = get('list').reduce((a, l) => a + l.items.length, 0);
    if (!ownPic && items >= 5) return { kind, variant: 'presenter', wants: [] };
    if (!ownPic && items >= 3 && i % 2 === 0) return { kind, variant: 'orbit', wants: ['photo'] };
    return { kind, variant: 'collage', wants: ownPic ? ['photo'] : ['photo', 'photo'] };
  }
  if (kind === 'about') {
    const a = get('about')[0];
    return a?.list?.length > 2 ? { kind, variant: 'hub', wants: ['photo'] } : { kind, variant: 'values', wants: ['photo', 'photo'] };
  }
  if (kind === 'slides') return { kind, variant: '', wants: get('slides').flatMap((sl) => sl.items.map(() => 'photo' as Want)) };
  if (kind === 'cards') { const c = get('card'); return { kind, variant: '', wants: c.length <= 4 ? c.filter((x) => !ownCardImg(x)).map(() => 'photo' as Want) : [] }; }
  if (kind === 'table') return { kind, variant: '', wants: get('table').filter((t) => tableMode(t) === 'steps').map(() => 'photo' as Want) };
  if (kind === 'cta') return { kind, variant: '', wants: ['photo'] };
  if (kind === 'statement') return { kind, variant: last ? 'closing' : i % 2 === 0 ? 'band' : 'plain', wants: last || i % 2 === 0 ? ['photo'] : [] };
  return { kind, variant: '', wants: [] };
}
