import { sitemap, urlsOf } from '../lib/seo';
import { POSTS } from '../lib/data';
export const GET = () => sitemap(urlsOf('post', new Set(POSTS.map((p) => p.slug))));
