import { defineMiddleware } from 'astro:middleware';
/** Gives every section its ground: black (dim) or white (lit), turn by turn. Sections that belong together share one. */
const VOID = /^(area|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
export const onRequest = defineMiddleware(async (_, next) => {
  const res = await next(); if (!res.headers.get('content-type')?.includes('text/html')) return res;
  const html = await res.text(), a = html.indexOf('<main'), z = html.lastIndexOf('</main>'); const init = { status: res.status, headers: res.headers };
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
});
