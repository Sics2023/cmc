/**
 * Everything search engines and social apps read. The values live in src/data/seo.json:
 *   site      verification codes, tracking ids
 *   business  address, phone, hours, profiles (used in the schema on every page)
 *   pages     title, description, share image, dates, and "noindex": true to keep a page out of search
 *   redirects old address -> new address
 * The dashboard's changes go on top: seo/<path>, seosite, business, redirects.
 */
import data from '../data/seo.json';
import { BASE_PAGES, BASE_POSTS, CATS, PAGES, POSTS, SITE } from './data';
import { derive, doc, keys, over } from './content';
import { strip } from './art';
import { buildSchemas } from './schemas';

export const ORIGIN = 'https://cmcpros.in', ORG = `${ORIGIN}/#organization`, WEB = `${ORIGIN}/#website`;
export const abs = (u: string) => new URL(u, ORIGIN).href;
let organization: any, website: any;
export type PageSeo = { title: string; description: string; image?: string; published?: string; modified?: string; noindex?: boolean; canonical?: string;
  /** set in the dashboard */
  nofollow?: boolean; nositemap?: boolean; keywords?: string; ogTitle?: string; ogDescription?: string; tags?: { by: 'name' | 'property'; name: string; content: string }[]; schema?: string; schemas?: Record<string, any>[] };
export type SeoData = { site: Record<string, any>; business: any; pages: Record<string, PageSeo>; redirects: Record<string, string> };
/** patterns for titles and descriptions of new posts, pages and categories; %words% are filled in for each page */
export const PATTERNS: Record<string, string> = { postTitle: '%title%', postText: '%excerpt%', pageTitle: '%title% %sep% %sitename%', pageText: '%excerpt%', categoryTitle: '%title% %sep% %sitename%', categoryText: '' };
const excerpt = (o: any): string => { let out = ''; const walk = (x: any) => { if (out.length > 160 || !x || typeof x !== 'object') return; if (x.t === 'p' && x.h) out += ` ${plain(x.h)}`; else Object.values(x).forEach(walk); }; walk(o); out = out.trim(); return out.length > 158 ? `${out.slice(0, 157).replace(/\s+\S*$/, '')}…` : out; };
const fill = (s: string, title: string, item?: any) => (!s?.includes('%') ? s : s.replace(/%(title|sitename|sep|year|month|excerpt)%/g, (_, k) => ({ title, sitename: SITE.name, sep: '-', year: String(new Date().getFullYear()), month: new Date().toLocaleString('en-US', { month: 'long' }), excerpt: excerpt(item?.b ?? item?.secs) } as any)[k]).replace(/\s+/g, ' ').trim());
export const BASE_SEO = data as unknown as SeoData;
export let SEO: SeoData;
derive(() => {
  const list = { ...BASE_SEO.pages }, moved: Record<string, string> = {};
  const pat = { ...PATTERNS, ...doc('seosite')?.patterns }, name: Record<string, [string, any]> = {};
  const live = new Map([...PAGES, ...POSTS].map((x) => [x.key ?? x.slug, x]));
  const at = (slug: string) => (slug === 'index' ? '/' : `/${slug}/`);
  // something deleted or switched off leaves the sitemap; something that moved takes its entry along
  for (const x of [...BASE_PAGES, ...BASE_POSTS]) { const now = live.get(x.slug); if (!now) delete list[at(x.slug)]; else if (now.slug !== x.slug) { list[at(now.slug)] = list[at(x.slug)]; delete list[at(x.slug)]; moved[at(x.slug)] = at(now.slug); } }
  for (const x of live.values()) if (x.key) {
    const path = at(x.slug), own = list[path], post = !!x.iso;
    name[path] = [post ? plain(x.title) : x.title.split(' - ')[0], x];
    list[path] = { ...(own ?? { title: x.metaTitle || pat[post ? 'postTitle' : 'pageTitle'], description: x.desc || pat[post ? 'postText' : 'pageText'], ...(post ? { published: `${x.iso}+05:30` } : {}), ...(post && x.img ? { image: x.img.u } : {}) }), ...(x.mod ? { modified: x.mod } : {}) };
  }
  for (const p of Object.keys(list)) if (p.startsWith('/category/') && !CATS.some((c) => c.path === p)) delete list[p];
  for (const c of CATS) { name[c.path] = [plain(c.name), null]; list[c.path] ??= { title: pat.categoryTitle, description: pat.categoryText }; }
  for (const k of keys('seo/')) { const p = k.slice(3); if (list[p]) list[p] = { ...list[p], ...doc(k) }; else if (/^\/(tag|20\d\d)\//.test(p)) list[p] = { ...doc(k), nositemap: true }; }
  for (const [p, s] of Object.entries(list)) if (s.title?.includes('%') || s.description?.includes('%')) { const n = name[p] ?? [(BASE_SEO.pages[p]?.title ?? '').split(' - ')[0], live.get(p.slice(1, -1))]; list[p] = { ...s, title: fill(s.title, plain(n[0]), n[1]), description: fill(s.description, plain(n[0]), n[1]) }; }
  SEO = { site: over(BASE_SEO.site, doc('seosite')), business: over(BASE_SEO.business, doc('business')), pages: list, redirects: { ...BASE_SEO.redirects, ...moved, ...doc('redirects') } };
  organization = org(); website = web();
});
export const seoFor = (path: string): Partial<PageSeo> => SEO.pages[path] ?? {};
/** plain text: tags out, entities decoded */
export function plain(h = '') { return strip(h.replace(/<br\s*\/?>/gi, ' ')).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim(); }

function org() { const B = SEO.business; return {
  '@type': ['Organization', 'ProfessionalService'], '@id': ORG, name: SITE.name, url: `${ORIGIN}/`,
  logo: { '@type': 'ImageObject', '@id': `${ORIGIN}/#logo`, url: abs('/logo.png'), contentUrl: abs('/logo.png'), width: 600, height: 153, caption: SITE.name },
  image: abs(SEO.site.defaultImage), email: B.email, telephone: B.telephone, priceRange: B.priceRange, address: B.address, geo: B.geo,
  openingHoursSpecification: B.openingHoursSpecification, areaServed: B.areaServed, sameAs: B.sameAs,
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Digital Marketing Services', itemListElement: B.services.map((name: string) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })) },
}; }
function web() { return {
  '@type': 'WebSite', '@id': WEB, url: `${ORIGIN}/`, name: SITE.name, publisher: { '@id': ORG }, inLanguage: 'en-US',
  potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}/blog/?s={search_term_string}` }, 'query-input': 'required name=search_term_string' },
}; }

/** service pages: /<service>-agency/ and /<service>-agency-in-<city>/ */
const SERVICES: Record<string, string> = {
  'digital-marketing-agency': 'Digital Marketing', 'paid-ads-agency': 'Paid Advertising', 'performance-marketing-agency': 'Performance Marketing', 'seo-agency': 'Search Engine Optimization',
  'social-media-marketing-agency': 'Social Media Marketing', 'web-development-agency': 'Web Development', 'branding-agency': 'Branding and Design', 'best-digital-marketing-agency': 'Digital Marketing',
  'google-ads-agency-lp': 'Google Ads Management', 'seo-services': 'Search Engine Optimization', 'branding-lp-cmc': 'Logo Design and Branding', 'lp-dm-md': 'Digital Marketing', 'real-estate-performance': 'Real Estate Lead Generation',
};
const cityName = (s: string) => s.replace(/-assam$/, '').split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const service = (path: string) => {
  const m = path.match(/^\/([a-z-]+?)(?:-in-([a-z-]+))?\/$/); if (!m || !SERVICES[m[1]]) return null;
  return { base: m[1], type: SERVICES[m[1]], city: m[2] ? cityName(m[2]) : null };
};

type Trail = [string, string][];
export type SeoExtra = { faq?: { q: string; a: any[] }[]; post?: any; posts?: { slug: string; title: string }[]; trail?: Trail; section?: string; tags?: string[] };

const answer = (a: any[] = []) => a.map((x) => (x.items ? x.items.map((i: any) => plain(typeof i === 'string' ? i : i.h)).join(' ') : plain(x.h))).filter(Boolean).join(' ');

export const json = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c');
/** the schema.org graph for one page */
export function schema(path: string, s: { title: string; description: string; image: string; canonical: string } & Partial<PageSeo>, x: SeoExtra = {}) {
  const url = s.canonical, page = `${url}#webpage`; const svc = service(path); const out: any[] = [organization, website];
  const type = path === '/contact/' ? 'ContactPage' : path.startsWith('/about') ? 'AboutPage' : x.posts ? 'CollectionPage' : 'WebPage';
  const img = { '@type': 'ImageObject', '@id': `${url}#primaryimage`, url: abs(s.image), contentUrl: abs(s.image), ...(s.image.startsWith('/og/') ? { width: 1200, height: 630 } : {}) };
  const dates = { ...(s.published ? { datePublished: s.published } : {}), ...(s.modified ? { dateModified: s.modified } : {}) };
  const trail: Trail = path === '/' ? [] : [['Home', '/'], ...(x.trail ?? (svc?.city && SEO.pages[`/${svc.base}/`] ? [[SEO.pages[`/${svc.base}/`].title.split(' - ')[0], `/${svc.base}/`]] as Trail : svc ? [['Services', '/services-cmc/']] as Trail : [])), [x.post ? plain(x.post.title) : s.title.split(' - ')[0].split(' | ')[0], path]];
  out.push({ '@type': type, '@id': page, url, name: s.title, description: s.description, isPartOf: { '@id': WEB }, about: { '@id': ORG }, primaryImageOfPage: { '@id': img['@id'] }, ...(trail.length ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}), ...dates, inLanguage: 'en-US' }, img);
  if (trail.length) out.push({ '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: trail.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(href) })) });
  if (svc && !s.noindex) out.push({ '@type': 'Service', '@id': `${url}#service`, name: s.title.split(' - ')[0], serviceType: svc.type, description: s.description, url, provider: { '@id': ORG }, areaServed: svc.city ? { '@type': 'City', name: svc.city } : { '@type': 'Country', name: 'India' } });
  if (x.faq?.length) out.push({ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: x.faq.map((f) => ({ '@type': 'Question', name: plain(f.q), acceptedAnswer: { '@type': 'Answer', text: answer(f.a) } })).filter((f) => f.acceptedAnswer.text) });
  if (x.posts?.length) out.push({ '@type': 'ItemList', '@id': `${url}#posts`, itemListElement: x.posts.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/${p.slug}/`), name: plain(p.title) })) });
  if (x.post) out.push({
    '@type': 'BlogPosting', '@id': `${url}#article`, headline: plain(x.post.title).slice(0, 110), description: s.description, image: { '@id': img['@id'] }, ...dates,
    author: x.post.author ? { '@type': 'Person', name: x.post.author, worksFor: { '@id': ORG } } : { '@id': ORG }, publisher: { '@id': ORG }, mainEntityOfPage: { '@id': page }, isPartOf: { '@id': page },
    ...(x.section ? { articleSection: x.section } : {}), ...(x.tags?.length ? { keywords: x.tags.join(', ') } : {}), inLanguage: 'en-US',
  });
  out.push(...buildSchemas(s.schemas, url));
  return json({ '@context': 'https://schema.org', '@graph': out });
}

/* ---------- sitemaps: same addresses the old site gave Google ---------- */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const xml = (body: string, type = 'application/xml') => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { 'Content-Type': `${type}; charset=utf-8` } });
export type Kind = 'post' | 'page' | 'category';
export const urlsOf = (kind: Kind, postSlugs: Set<string>) => Object.entries(SEO.pages)
  .filter(([p, s]) => !s.noindex && !s.nositemap && kind === (p.startsWith('/category/') ? 'category' : postSlugs.has(p.slice(1, -1)) ? 'post' : 'page'));
export const latest = (list: [string, PageSeo][]) => list.map(([, s]) => s.modified ?? s.published ?? '').filter(Boolean).sort((a, b) => +new Date(a) - +new Date(b)).at(-1);
export const sitemap = (list: [string, PageSeo][]) => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${list.map(([p, s]) => { const d = s.modified ?? s.published; return `<url><loc>${abs(p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${s.image ? `<image:image><image:loc>${esc(abs(s.image))}</image:loc></image:image>` : ''}</url>`; }).join('\n')}\n</urlset>\n`);
export { esc };

export const ROBOTS = 'User-agent: *\nAllow: /\nDisallow: /*?s=\nDisallow: /admin/\n';
