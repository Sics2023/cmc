import { defineMiddleware } from 'astro:middleware';
import { doc, use } from './lib/content';
import bridge from './admin/bridge.js?raw';

/** One page at a time: the content is shared, and a preview must never mix with the live website. */
let line: Promise<unknown> = Promise.resolve();
const alone = <T>(job: () => Promise<T>): Promise<T> => { const p = line.then(job); line = p.catch(() => {}); return p; };
/** pictures the design chose itself and the dashboard replaced, per page */
const swap = (html: string, path: string) => {
  const list = doc('pics')?.[path]; if (!list) return html;
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1]; const to = src && list[src.replace(/-s(\.\w+)$/, '$1')]; if (!to?.u) return tag;
    return tag.replace(/\s(src|srcset|width|height|alt)(="[^"]*")?(?=[\s>/])/g, '').replace('<img', `<img src="${to.u}" width="${+to.w}" height="${+to.h}" alt="${String(to.alt ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`);
  });
};

/** Gives every section its ground: black (dim) or white (lit), turn by turn. Sections that belong together share one. */
const VOID = /^(area|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
export const onRequest = defineMiddleware((ctx, next) => {
  const cms = (globalThis as any).__cmc; // only there when the site runs on its server
  if (!cms || ctx.url.pathname.startsWith('/admin')) return page(ctx.url.pathname, next);
  const id = ctx.request.headers.get('x-cmc-preview'), draft = id && cms.previews.get(id);
  return alone(async () => { use(draft ? draft.docs : cms.live); return page(ctx.url.pathname, next, !!draft); });
});
async function page(path: string, next: () => Promise<Response>, draft = false) {
  const res = await next(); if (!res.headers.get('content-type')?.includes('text/html')) return res;
  let html = swap(await res.text(), path); if (draft) html = html.replace('<head>', `<head><script>${bridge}</script>`);
  const a = html.indexOf('<main'), z = html.lastIndexOf('</main>'); const init = { status: res.status, headers: res.headers };
  if (a < 0 || z < 0) return new Response(html, init);
  const kids: { at: number; cls: string }[] = []; let depth = -1;
  for (const m of html.slice(a, z).matchAll(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) {
    if (!m[3]) continue; if (m[2]) { depth--; continue; }
    if (depth === 0 && /^(section|article|div)$/.test(m[3])) { const c = m[4].match(/\bclass="([^"]*)"/); if (c && !/\bbot-rail\b/.test(c[1])) kids.push({ at: a + m.index! + m[0].indexOf('class="') + 7, cls: ` ${c[1]} ` }); }
    if (!VOID.test(m[3]) && !m[4].endsWith('/')) depth++;
  }
  const has = (k: { cls: string }, c: string) => k.cls.includes(` ${c} `); let lit = false, out = '', from = 0;
  kids.forEach((k, i) => {
    const p = kids[i - 1];
    const joined = !p || has(k, 'trustbar') || (has(p, 'burn2') && has(k, 'exp')) || (has(p, 'state') && !has(p, 'band') && has(k, 'sec') && !has(k, 'state') && !has(k, 'cta-sec'));
    if (!joined) lit = !lit;
    if (has(k, 'art-post')) lit = true; // articles are for reading: black on white
    out += html.slice(from, k.at) + (lit ? 'lit ' : 'dim '); from = k.at;
  });
  return new Response(out + html.slice(from), init);
}
