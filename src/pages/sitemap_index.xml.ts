import { abs, latest, urlsOf, xml, type Kind } from '../lib/seo';
import { POSTS } from '../lib/data';
export const GET = () => { const posts = new Set(POSTS.map((p) => p.slug)); return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${(['post', 'page', 'category'] as Kind[]).map((k) => `<sitemap><loc>${abs(`/${k}-sitemap.xml`)}</loc><lastmod>${latest(urlsOf(k, posts))}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`); };
