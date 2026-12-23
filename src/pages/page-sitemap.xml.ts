import { sitemap, urlsOf } from '../lib/seo';
import { POSTS } from '../lib/data';
export const GET = () => sitemap(urlsOf('page', new Set(POSTS.map((p) => p.slug))));
