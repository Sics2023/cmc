import pages from '../data/pages.json';
import posts from '../data/posts.json';
import tax from '../data/taxonomy.json';
export type Img = { u: string; w: number; h: number; alt?: string };
import { derive, doc, keys, over } from './content';
export type Post = any; export type Cat = { slug: string; name: string; path: string }; export type Tag = { slug: string; name: string };
/** the content built into the code; the dashboard's changes go on top */
export const BASE_PAGES = pages as any[], BASE_POSTS = posts as any[], BASE_TAX = tax as { cats: Cat[]; tags: Tag[] };
export let PAGES: any[], POSTS: any[], CATS: Cat[], TAGS: Tag[], months: string[];

/** sections and blocks that are switched off stay in the dashboard but never reach the page */
const shown = (p: any) => ({ ...p, secs: p.secs.filter((s: any[]) => s[0]?.k !== 'off').map((s: any[]) => s.filter((b) => !b.off)).filter((s: any[]) => s.length) });
const day = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
/** `key` is the address something had when it was made; it stays the same when the address changes */
const merged = (base: any[], start: string) => {
  const known = new Set(base.map((x) => start + x.slug));
  return [...base.map((x) => { const d = doc(start + x.slug); return d ? { ...d, key: x.slug } : x; }), ...keys(start).filter((k) => !known.has(k)).map((k) => ({ ...doc(k), key: k.slice(start.length), added: true }))].filter((x) => !x.gone && !x.hide);
};
derive(() => {
  PAGES = merged(BASE_PAGES, 'page/').map((p) => (p.key ? shown(p) : p));
  POSTS = merged(BASE_POSTS, 'post/').map((p) => (p.key ? { ...p, date: day(p.iso) } : p));
  if (keys('post/').length) POSTS.sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0));
  ({ cats: CATS, tags: TAGS } = doc('tax') ?? BASE_TAX);
  months = [...new Set(POSTS.map((p) => p.iso.slice(0, 7)).filter(Boolean))] as string[];
});
export const page = (slug: string) => PAGES.find((p) => (p.key ?? p.slug) === slug);
export const monthName = (m: string) => new Date(m + '-15').toLocaleString('en-US', { month: 'long', year: 'numeric' });

/** menu, footer, pop-ups and contact links; the dashboard's "site" document goes on top */
export const BASE_SITE = {
  name: 'Curiousmind Consulting',
  whatsapp: 'https://wa.link/c6zus2',
  email: 'dipeeka@cmcpros.in',
  nav: [
    { t: 'Home', h: '/' },
    { t: 'About Us', h: '/about-best-digital-marketing-agency-in-assam/' },
    { t: 'Services | CMC', h: '/services-cmc/', sub: true },
    { t: 'Blog', h: '/blog/' },
    { t: 'Contact', h: '/contact/' },
    { t: 'Podcast', h: 'https://podcast.cmcpros.in/' },
  ],
  services: [
    { t: 'Web Development Agency', h: '/web-development-agency/', a: 'web' },
    { t: 'Branding Agency', h: '/branding-agency/', a: 'branding' },
    { t: 'SEO Agency', h: '/seo-agency/', a: 'seo' },
    { t: 'Performance Marketing Agency', h: '/performance-marketing-agency/', a: 'performance' },
    { t: 'Social Media Marketing Agency', h: '/social-media-marketing-agency/', a: 'social' },
  ],
  /** everyone here gets the enquiry when a form opens the visitor's email app */
  formEmails: ['dipeeka@cmcpros.in', 'curiousmind18@gmail.com'],
  talk: 'Talk With Us',
  popup: { title: 'Google Ads Agency?', text: 'REGISTER for your first<br>FREE Online Consultancy with us!', button: 'Register for FREE!' },
  wait: { title: 'Wait!', text: 'If your monthly marketing budgets exceed INR 50K, don’t leave this high-value no obligation Consulting Call with our Full Funnel Strategist with over 15 yrs of serving brands like yours!', button: 'YES! GO AHEAD BOOK A CALL WITH DIPEEKA' },
  lost: { title: 'This page has <span class="tone">moved or no longer exists</span>', text: 'Try one of these instead:' },
  footer: {
    title: 'Questions? Reach us<br>Monday – Saturday from 9:30 am to 6:30 pm',
    address: 'House No. 2, Bylane 2, GS Rd, Ananda Nagar, Guwahati, Assam 781005',
    phone: '+91-96783 98869, +91-6003922482', phoneLink: 'tel:+919678398869',
    socialTitle: 'Connect With Us', companyTitle: 'Company', servicesTitle: 'Services',
    copyright: '© Copyright 2023, cmcrpos.in. All Rights Reserved.',
    company: [
      ['About Agency', '/about-best-digital-marketing-agency-in-assam/'], ['Blog', '/blog/'], ['Contact', '/contact/'],
      ['Podcast', 'https://podcast.cmcpros.in/'], ['Privacy Policy', '/privacy-policy/'], ['Terms & Conditions', '/terms-and-conditions/'],
    ],
    services: [
      ['Digital Marketing Agency', '/digital-marketing-agency/'], ['Web Development Agency', '/web-development-agency/'],
      ['Performance Marketing Agency', '/performance-marketing-agency/'], ['Paid Ads Agency', '/paid-ads-agency/'],
      ['SEO Agency', '/seo-agency/'], ['Social Media Marketing Agency', '/social-media-marketing-agency/'],
    ],
    social: [
      ['Facebook', 'https://www.facebook.com/cmcpros'], ['Instagram', 'https://www.instagram.com/cmcpros/'],
      ['Youtube', 'https://www.youtube.com/@cmcpros'], ['Linkedin', 'https://www.linkedin.com/company/cmcpros/'],
    ],
  },
};
type Link = { t: string; h: string; sub?: boolean; a?: string };
export type Site = Omit<typeof BASE_SITE, 'nav' | 'services'> & { nav: Link[]; services: Link[] };
export let SITE: Site;
derive(() => { const d = doc('site'); SITE = over(BASE_SITE as Site, d && { ...d, footer: over(BASE_SITE.footer, d.footer) }); });
