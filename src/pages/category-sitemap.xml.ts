import { sitemap, urlsOf } from '../lib/seo';
import { POSTS } from '../lib/data';
export const GET = () => sitemap(urlsOf('category', new Set(POSTS.map((p) => p.slug))));
