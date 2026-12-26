import { ROBOTS, SEO, abs } from '../lib/seo';

export const GET = () => new Response(`${(SEO.site.robots || ROBOTS).trim()}\n\nSitemap: ${abs('/sitemap_index.xml')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
