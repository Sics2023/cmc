import { abs, SEO } from '../lib/seo';
import { POSTS, SITE } from '../lib/data';
const posts = new Set(POSTS.map((p) => `/${p.slug}/`)); const all = Object.entries(SEO.pages).filter(([p, s]) => !s.noindex && !p.startsWith('/category/'));
const line = ([p, s]: [string, any]) => `- [${s.title}](${abs(p)}): ${s.description}`;
export const GET = () => new Response(`# ${SITE.name}\n\n> ${SEO.pages['/'].description}\n\n## Pages\n${all.filter(([p]) => !posts.has(p) && !/-in-/.test(p)).map(line).join('\n')}\n\n## Cities\n${all.filter(([p]) => !posts.has(p) && /-in-/.test(p)).map(line).join('\n')}\n\n## Blog\n${all.filter(([p]) => posts.has(p)).map(line).join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
