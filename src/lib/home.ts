/** Everything on the home page, in the shape the dashboard edits. Without saved changes: cmcpros.in's words and the design's pictures. */
import { BASE_PAGES } from './data';
import { derive, doc, over } from './content';
import { HOME_BURN, HOME_CUTS, HOME_ICONS, HOME_PHOTOS } from './home-pics';
import type { Img } from './data';

export type Part = { id: string; on: boolean; blocks?: any[] };
const get = (s: any[], k: string) => s.find((b) => b.k === k);
const stock = (id: string): Img => ({ u: `/v2/s/${id}.webp`, w: 1200, h: 800, alt: '' });
const icon = (id: string): Img => ({ u: `/v2/i/${id}.webp`, w: 360, h: 360, alt: '' });
const HREF = ['/performance-marketing-agency/', '/seo-agency/', '/paid-ads-agency/', '/digital-marketing-agency/', '/web-development-agency/', '/social-media-marketing-agency/'];
const heading = (s: any[]) => get(s, 'head')?.title ?? '';

export function homeDefaults() {
  const [s0, s1, s2, s3, s4, s5, s6] = BASE_PAGES.find((p) => p.slug === 'index').secs as any[][];
  const t = get(s1, 'trusted').b.map((x: any) => x.h), burn = get(s1, 'head'), wins = get(s3, 'slides').items, first = wins[0].b, logos = get(s5, 'logos').imgs;
  return {
    hero: { title: s0[0].title as string, slides: (s0[0].b[0].h as string).split('<br>').map((x, i) => ({ t: x.trim(), img: { u: `/v2/c/${HOME_CUTS[i].id}.webp`, w: HOME_CUTS[i].w, h: HOME_CUTS[i].h, alt: '' } as Img, a: icon(HOME_ICONS[4 + i * 2]), b: icon(HOME_ICONS[5 + i * 2]) })) },
    badges: [
      { u: '/media/0f01dd8-gads-partner.webp', w: 598, h: 571, alt: 'Google Partner' }, { u: '/media/6897611-meta-business-partner.webp', w: 1040, h: 647, alt: 'Meta Business Partner' },
      { u: '/media/ff59adf-facebook.webp', w: 147, h: 143, alt: 'Facebook Blueprint Certification' }, { u: '/media/14f5f8f-verified-agency-v1.webp', w: 300, h: 78, alt: 'Verified Agency, DesignRush.com' },
    ] as Img[],
    trust: { small: t[0], big: t[1], faces: [0, 9, 7, 20, 23].map((k) => logos[k]).filter(Boolean) as Img[], photo: { u: '/media/hero/person.webp', w: 420, h: 601, alt: '' } as Img, rating: t[2], traffic: t[3], number: t[4], label: t[5] },
    burn: { eyebrow: burn.eyebrow, title: burn.title, text: burn.b[0].h, points: get(s1, 'imgbox').b.map((x: any) => x.h) as string[], img1: stock(HOME_BURN[0]), img2: stock(HOME_BURN[1]), badge: '10+', badgeText: 'years' },
    exp: { title: heading(s2), items: s2.filter((b) => b.k === 'card').map((c, i) => ({ title: c.title, text: c.b[0].h, href: HREF[i], img: stock(HOME_PHOTOS[i]) })) },
    wins: { title: first.find((x: any) => x.t === 'h').h, text: first.filter((x: any) => x.t === 'p').flatMap((x: any) => x.h.split(/(?:<br>\s*)+/)) as string[], imgs: wins.map((w: any) => w.img) as Img[] },
    cases: { title: heading(s4), items: get(s4, 'slides').items.map((c: any) => ({ name: c.b.find((x: any) => x.t === 'h').h, text: c.b.find((x: any) => x.t !== 'h').h, img: c.img })) },
    quotes: { title: s5[0].title, items: get(s5, 'quotes').items as { text: string; name: string; co?: string }[] },
    logos: { title: s5.filter((b) => b.k === 'head')[1].title, imgs: logos as Img[] },
    /** no slugs = always the three newest posts */
    news: { title: heading(s6), slugs: [] as string[] },
    order: ['trust', 'burn', 'exp', 'wins', 'cases', 'quotes', 'logos', 'news'].map((id) => ({ id, on: true })) as Part[],
  };
}
export type Home = ReturnType<typeof homeDefaults>;
export let HOME: Home;
const BASE = homeDefaults();
derive(() => { HOME = over(BASE, doc('home')); });
