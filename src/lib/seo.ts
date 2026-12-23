/**
 * Everything search engines and social apps read. The values live in src/data/seo.json:
 *   site      verification codes, tracking ids
 *   business  address, phone, hours, profiles (used in the schema on every page)
 *   pages     title, description, share image, dates, and "noindex": true to keep a page out of search
 *   redirects old address -> new address
 */
import data from '../data/seo.json';
import { SITE } from './data';
import { strip } from './art';

export type PageSeo = { title: string; description: string; image?: string; published?: string; modified?: string; noindex?: boolean; canonical?: string };
export const SEO = data as unknown as { site: Record<string, string>; business: any; pages: Record<string, PageSeo>; redirects: Record<string, string> };
export const ORIGIN = 'https://cmcpros.in';
export const abs = (u: string) => new URL(u, ORIGIN).href;
export const seoFor = (path: string): Partial<PageSeo> => SEO.pages[path] ?? {};
/** plain text: tags out, entities decoded */
export const plain = (h = '') => strip(h.replace(/<br\s*\/?>/gi, ' ')).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

const ORG = `${ORIGIN}/#organization`, WEB = `${ORIGIN}/#website`;
const B = SEO.business;
const organization = {
  '@type': ['Organization', 'ProfessionalService'], '@id': ORG, name: SITE.name, url: `${ORIGIN}/`,
  logo: { '@type': 'ImageObject', '@id': `${ORIGIN}/#logo`, url: abs('/logo.png'), contentUrl: abs('/logo.png'), width: 600, height: 153, caption: SITE.name },
  image: abs(SEO.site.defaultImage), email: B.email, telephone: B.telephone, priceRange: B.priceRange, address: B.address, geo: B.geo,
  openingHoursSpecification: B.openingHoursSpecification, areaServed: B.areaServed, sameAs: B.sameAs,
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Digital Marketing Services', itemListElement: B.services.map((name: string) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })) },
};
const website = {
  '@type': 'WebSite', '@id': WEB, url: `${ORIGIN}/`, name: SITE.name, publisher: { '@id': ORG }, inLanguage: 'en-US',
  potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}/blog/?s={search_term_string}` }, 'query-input': 'required name=search_term_string' },
};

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
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': out }).replace(/</g, '\\u003c');
}

/* ---------- sitemaps: same addresses the old site gave Google ---------- */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const xml = (body: string, type = 'application/xml') => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { 'Content-Type': `${type}; charset=utf-8` } });
export type Kind = 'post' | 'page' | 'category';
export const urlsOf = (kind: Kind, postSlugs: Set<string>) => Object.entries(SEO.pages)
  .filter(([p, s]) => !s.noindex && kind === (p.startsWith('/category/') ? 'category' : postSlugs.has(p.slice(1, -1)) ? 'post' : 'page'));
export const latest = (list: [string, PageSeo][]) => list.map(([, s]) => s.modified ?? s.published ?? '').filter(Boolean).sort((a, b) => +new Date(a) - +new Date(b)).at(-1);
export const sitemap = (list: [string, PageSeo][]) => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${list.map(([p, s]) => { const d = s.modified ?? s.published; return `<url><loc>${abs(p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${s.image ? `<image:image><image:loc>${esc(abs(s.image))}</image:loc></image:image>` : ''}</url>`; }).join('\n')}\n</urlset>\n`);
export { esc };
