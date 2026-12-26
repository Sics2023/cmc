/** Pictures the home page shows itself, so the site-wide allocator (pool.ts) leaves them alone. */
import type { ArtKey } from './art';
/** 3D scenes the home page shows itself (billboard, burn section, expertise cards) */
export const HOME_3D: ArtKey[] = ['google', 'search', 'branding', 'funnel', 'track', 'performance', 'seo', 'paid', 'curious', 'web', 'social'];
/** the blog index opens on this one */
export const BLOG_3D: ArtKey = 'blog';
/** 3D icons the home page shows itself */
export const HOME_ICONS = ['rocket-violet-b', 'chart-sky-b', 'chat-violet-d', 'bulb-pink-d',
  'megaphone-pink-c', 'coin-sky-c', 'search-violet-c', 'cursor-pink-c', 'bulb-fuchsia-c', 'star-sky-c', 'target-rose-c', 'chart-violet-c'];
/** stock photos for the home expertise cards, in card order: performance, SEO, paid ads, digital marketing, web, social */
export const HOME_PHOTOS = ['a29da56619', '53828222b7', 'c64077879d', '5e89d564eb', 'b937d1860e', '66de44b2a6'];
/** the two photos in the home 'burn your competition' section */
export const HOME_BURN = ['5e6907b827', '97882914b7'];
/** people cut out for the four home hero slides (Google Ads, Search & Display, Branding, Digital Marketing) */
export const HOME_CUTS = [{ id: 'ecb66f5384', w: 617, h: 883 }, { id: '3168b62fd8', w: 804, h: 932 }, { id: 'fdfea2fc1c', w: 705, h: 857 }, { id: 'f594afd6ee', w: 566, h: 740 }];
