/** The SEO and reading score of a page: the checks people know from Rank Math and Yoast, worked out from the saved content. */
import { SEO } from '../lib/seo';
import { key, words } from './util.js';

const list = (t) => t.match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu) ?? [], seen = new WeakMap();
/** the same page with nothing changed: its parts are the very same objects */
const alike = (a, b) => a === b || (!!a && !!b && [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => a[k] === b[k]));
/** what is on the page: words, headings, paragraphs, links, pictures */
export function read(item) {
  if (!item) return null; const at = item.b ?? item.secs ?? item.hero ?? item, was = seen.get(at); if (was && alike(was.item, item)) return was.o;
  const o = { text: '', heads: [], paras: [], links: [], imgs: [], blocks: [] }, seenImg = new Set();
  const say = (h) => { const w = words(h); if (w) o.text += ` ${w}`; for (const m of String(h).matchAll(/<a\s[^>]*href="([^"]+)"/g)) o.links.push(m[1]); return w; };
  const walk = (x, k) => {
    if (typeof x === 'string') { if (/^(href|h_|link)$/.test(k)) o.links.push(x); else if (/^(h|title|t|text|q|eyebrow|name|label|small|big|rating|note)$/.test(k) || /^\d+$/.test(k)) say(x); return; }
    if (!x || typeof x !== 'object') return; if (x.k === 'off' || x.off) return;
    if (x.u && typeof x.u === 'string') { if (!seenImg.has(x)) { seenImg.add(x); o.imgs.push(x); } return; }
    if (x.t === 'h' && x.h) { o.heads.push({ l: x.l, t: words(x.h) }); o.blocks.push('h'); } else if (x.k === 'head' && x.title) { o.heads.push({ l: x.l ?? 2, t: words(x.title) }); o.blocks.push('h'); } else if (x.t === 'p' && x.h) { const w = words(x.h); if (w) { o.paras.push(w); o.blocks.push(list(w).length); } }
    if (Array.isArray(x)) { if (x[0]?.k === 'off') return; x.forEach((y, i) => walk(y, String(i))); } else for (const [a, y] of Object.entries(x)) if (!/^(k|slug|c|ty|id|mod|key|desc|metaTitle|iso|author|cats|tags|pic2?)$/.test(a) && !(a === 't' && typeof x.h === 'string')) walk(y, a);
  };
  if (item.b) { say(item.title); if (item.img) walk(item.img, 'img'); walk(item.b, 'b'); o.heads.unshift({ l: 1, t: words(item.title) }); }
  else if (item.home) { walk(Object.fromEntries(Object.entries(item).filter(([k]) => !/^(slug|home|order|news)$/.test(k))), ''); o.heads.unshift({ l: 1, t: words(item.hero?.title) }); }
  else { if (item.note) say(item.note); walk(item.secs, 'secs'); }
  o.text = o.text.trim(); o.words = list(o.text); seen.set(at, { item, o }); return o;
}
const FILL = new Set('a an and are as at be best by for from how in is it its of on or our that the their this to vs we what when why will with you your can do does i not than more most top about into'.split(' '));
/** word pairs of the title that the text uses as well: ideas for the main keyword */
export function ideas(title, item) {
  const r = read(item), w = list(words(title).toLowerCase().replace(/curiousmind consulting|cmcpros\.in/g, ' ')), body = ` ${r?.words.join(' ').toLowerCase()} `, out = new Map();
  for (let n = 4; n > 1; n--) for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n); if (FILL.has(g[0]) || FILL.has(g.at(-1))) continue; const s = g.join(' '), c = body.split(` ${s} `).length - 1; if (c > 1 && ![...out.keys()].some((x) => x.includes(s) && out.get(x) >= c)) out.set(s, c); }
  return [...out].sort((a, b) => b[1] * b[0].split(' ').length - a[1] * a[0].split(' ').length).slice(0, 3).map(([s]) => s);
}
const LINKERS = /\b(because|therefore|however|also|but|so|then|first|second|finally|for example|for instance|in addition|as a result|instead|while|although|since|besides|moreover|furthermore|meanwhile|similarly|in fact|that is why|this means|if|when|once|after|before|until|rather than|not only|in short|above all|likewise|thus|otherwise|even though|due to|at the same time|on the other hand|in other words)\b/i;
const syll = (w) => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g) ?? []).length);
/** where a link leads inside the website; null for other websites, telephone numbers and so on */
export const inside = (h) => { const x = String(h).replace(/^https?:\/\/(www\.)?cmcpros\.in(?=\/|$)/i, '') || '/'; if (!x.startsWith('/') || x.startsWith('//')) return null; const p = x.split(/[?#]/)[0]; return /\/$|\.\w+$/.test(p) ? p : `${p}/`; };

/** every check: {g: group, w: weight, p: 0…1, text}. p 1 = good, 0.5 = could be better, 0 = to do */
function checks(path, s, item) {
  const out = [], add = (g, w, p, text) => out.push({ g, w, p: +p, text }), T = words(s.title), D = words(s.description), kw = words(s.kw).toLowerCase(), r = read(item), K = key(kw), has = (x) => key(x).includes(K), n = r?.words.length ?? 0;
  if (s.noindex) add('basic', 0, .5, 'This page is hidden from Google.');
  if (kw) {
    add('basic', 12, has(T), has(T) ? 'The main keyword is in the title.' : 'Put the main keyword in the title.');
    add('basic', 6, has(D), has(D) ? 'The main keyword is in the description.' : 'Put the main keyword in the description.');
    if (path !== '/') { const u = key(path.replace(/[-/]/g, '')), parts = list(kw).filter((x) => !FILL.has(x)), some = parts.filter((x) => u.includes(x)).length / (parts.length || 1); add('basic', 5, u.includes(K.replace(/-/g, '')) ? 1 : some >= .5 ? .5 : 0, u.includes(K.replace(/-/g, '')) ? 'The main keyword is in the address.' : some >= .5 ? 'Part of the main keyword is in the address.' : 'The main keyword is not in the address. Leave the address of an old page as it is; keep this in mind for new ones.'); }
    if (r) {
      const start = has(r.words.slice(0, Math.max(120, n / 10)).join(' ')), body = key(r.text), c = body.split(K).length - 1, dens = n ? (c * list(kw).length * 100) / n : 0;
      add('basic', 5, start, start ? 'The main keyword is near the start of the page.' : 'Use the main keyword near the start of the page.');
      add('basic', 6, c > 1 ? 1 : c / 2, c > 1 ? `The main keyword is used ${c} times.` : c ? 'The main keyword is used only once on the page.' : 'The main keyword is not in the text.');
      if (c > 1) add('more', 4, dens <= 3 ? 1 : dens <= 4.5 ? .5 : 0, dens <= 3 ? `Keyword density is fine (${dens.toFixed(1)}%).` : `Keyword density is high (${dens.toFixed(1)}%). It can look like spam; use other words too.`);
      const h = r.heads.some((x) => x.l > 1 && has(x.t)); add('more', 4, h, h ? 'The main keyword is in a heading.' : 'Use the main keyword in one of the headings.');
      if (r.imgs.length) { const a = r.imgs.some((x) => has(x.alt ?? '')); add('more', 2, a, a ? 'A picture description has the main keyword.' : 'Use the main keyword in the description (alt text) of one picture.'); }
    }
    const twin = Object.entries(SEO.pages).find(([p, x]) => p !== path && x.kw && key(x.kw) === K); add('more', 3, !twin, twin ? `The page ${twin[0]} has the same main keyword, so the two compete with each other.` : 'No other page uses this main keyword.');
    add('title', 3, key(T).indexOf(K) >= 0 && key(T).indexOf(K) < key(T).length / 2, key(T).indexOf(K) >= 0 && key(T).indexOf(K) < key(T).length / 2 ? 'The title starts with the main keyword, or nearly.' : 'Move the main keyword closer to the start of the title.');
  }
  add('basic', 9, T.length >= 25 && T.length <= 62 ? 1 : T ? .5 : 0, T.length >= 25 && T.length <= 62 ? `Title length is good (${T.length} characters).` : !T ? 'There is no title.' : T.length < 25 ? `The title is short (${T.length} characters). Use 30 to 60.` : `The title is long (${T.length} characters). Google cuts it at about 60.`);
  add('basic', 9, D.length >= 70 && D.length <= 162 ? 1 : D ? .5 : 0, D.length >= 70 && D.length <= 162 ? `Description length is good (${D.length} characters).` : !D ? 'There is no description. Google will pick a sentence itself.' : D.length < 70 ? `The description is short (${D.length} characters). Use 120 to 160.` : `The description is long (${D.length} characters). Google cuts it at about 160.`);
  const twin = Object.entries(SEO.pages).find(([p, x]) => p !== path && !x.noindex && T && words(x.title) === T); add('basic', 6, !twin, twin ? `The page ${twin[0]} has the same title.` : 'No other page has this title.');
  if (r) {
    const post = !!item.b, want = post ? 600 : 250; add('basic', 7, n >= want ? 1 : n >= want / 2 ? .5 : 0, n >= want ? `${n} words: a good length.` : `${n} words. ${post ? 'Articles of 600 or more' : 'Pages of 250 or more'} usually do better.`);
    const inn = r.links.filter((h) => inside(h) && !/^\/(uploads|media)\//.test(inside(h))).length, ext = r.links.filter((h) => /^https?:/.test(h) && !inside(h)).length;
    add('more', 6, inn > 0, inn ? `${inn} link${inn === 1 ? '' : 's'} to other pages of the website.` : 'Add a link to another page of the website.');
    if (post) add('more', 3, ext > 0, ext ? `${ext} link${ext === 1 ? '' : 's'} to other websites.` : 'Add a link to a good source on another website.');
    const miss = r.imgs.filter((x) => !x.alt && !/^\/v2\//.test(x.u)).length; if (r.imgs.length) add('more', 5, miss ? 1 - Math.min(1, miss / r.imgs.length) * .99 : 1, miss ? `${miss} of ${r.imgs.length} pictures ${miss === 1 ? 'has' : 'have'} no description (alt text).` : 'Every picture is described (alt text).');
    if (post && !r.imgs.length) add('more', 4, 0, 'Add a picture.');
    add('title', 1, /\d/.test(T) ? 1 : .5, /\d/.test(T) ? 'There is a number in the title.' : 'A number in the title often brings more clicks.');
    // reading
    const P = r.paras, sent = P.flatMap((p) => p.split(/(?<=[.!?])\s+(?=[\p{Lu}\d“"'])/u)).map((x) => list(x)).filter((x) => x.length > 1);
    if (sent.length > 4) {
      const long = (sent.filter((x) => x.length > 20).length / sent.length) * 100; add('read', 4, long <= 25 ? 1 : long <= 35 ? .5 : 0, long <= 25 ? 'Most sentences are short.' : `${Math.round(long)}% of the sentences have more than 20 words. Make some shorter (up to 25% is fine).`);
      const big = P.filter((p) => list(p).length > 150).length; add('read', 3, !big, big ? `${big} paragraph${big === 1 ? ' is' : 's are'} longer than 150 words. Split ${big === 1 ? 'it' : 'them'}.` : 'Paragraphs are short.');
      let run = 0, most = 0; for (const b of r.blocks) { if (b === 'h') run = 0; else run += b; most = Math.max(most, run); } if (n > 300) add('read', 3, most <= 300 ? 1 : most <= 450 ? .5 : 0, most <= 300 ? 'Headings split the text well.' : `One part has ${most} words without a heading. Add a heading.`);
      const link = (sent.filter((x) => LINKERS.test(x.join(' '))).length / sent.length) * 100; add('read', 2, link >= 25 ? 1 : link >= 15 ? .5 : 0, link >= 25 ? 'Sentences are well connected.' : `Only ${Math.round(link)}% of the sentences have a linking word (because, however, for example). 25% or more reads better.`);
      let same = 0, row = 1; sent.forEach((x, i) => { row = i && x[0].toLowerCase() === sent[i - 1][0].toLowerCase() ? row + 1 : 1; if (row === 3) same++; }); add('read', 2, !same, same ? 'Three sentences in a row start with the same word.' : 'Sentences start in different ways.');
      const W = sent.flat(), f = 206.8 - 1.015 * (W.length / sent.length) - 84.6 * (W.reduce((a, w) => a + syll(w), 0) / W.length), F = Math.max(0, Math.min(100, Math.round(f))); add('read', 3, F >= 50 ? 1 : F >= 30 ? .5 : 0, F >= 50 ? `Easy to read (Flesch score ${F}).` : `${F >= 30 ? 'A bit hard' : 'Hard'} to read (Flesch score ${F}; 50 or more is easy). Use shorter words and sentences.`);
    }
  }
  return out;
}
const kept = new Map();
/** {score 0–100, reading 0–100 or null, list} */
export function score(path, s, item) {
  const k = JSON.stringify([s.title, s.description, s.kw, s.noindex]), old = kept.get(path); if (old && old.k === k && alike(old.item, item) && old.pages === SEO.pages) return old.r;
  const l = checks(path, s, item), sum = (x) => { const w = x.reduce((a, c) => a + c.w, 0); return w ? Math.round((x.reduce((a, c) => a + c.w * c.p, 0) / w) * 100) : null; }, r = { score: sum(l.filter((c) => c.g !== 'read')), reading: sum(l.filter((c) => c.g === 'read')), list: l };
  kept.set(path, { k, item, pages: SEO.pages, r }); return r;
}
export const tone = (n) => (n === null ? 'gray' : n >= 81 ? 'good' : n >= 51 ? 'mid' : 'bad');

/** pages about the same thing that this one does not link to yet */
export function linkIdeas(path, item, all) {
  const r = read(item); if (!r || !item) return []; const have = new Set(r.links.map(inside)), W = new Map(); for (const w of r.words) { const x = w.toLowerCase(); if (x.length > 3 && !FILL.has(x)) W.set(x, (W.get(x) ?? 0) + 1); }
  return all.filter((x) => x.p !== path && !x.s.noindex && !have.has(x.p) && !x.p.startsWith('/category/')).map((x) => { const t = [...new Set(list(words(x.s.kw || x.s.title).toLowerCase()))].filter((w) => w.length > 3 && !FILL.has(w) && !/^(curiousmind|consulting|agency|india|cmcpros)$/.test(w)); return { ...x, n: t.length < 2 ? 0 : t.reduce((a, w) => a + Math.min(3, W.get(w) ?? 0), 0) / t.length }; }).filter((x) => x.n >= 1.5).sort((a, b) => b.n - a.n).slice(0, 5);
}

/** everything the site check looks for */
export function audit(rows, extra) {
  const at = new Map(rows.map((r) => [r.p, r])), into = new Map(), broken = new Map(), old = new Map(), put = (m, k, p) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(p); };
  const look = (from, links) => { for (const h of links) { const p = inside(h); if (!p || p === '/' || /\.\w+$/.test(p) || /^\/(tag|20\d\d|admin|uploads|media)\//.test(p)) continue; if (at.has(p)) { if (p !== from) put(into, p, from); } else if (SEO.redirects[p]) put(old, p, from); else put(broken, p, from); } };
  for (const r of rows) if (r.it) look(r.p, read(r.it).links); look('Menu, footer & pop-ups', extra);
  const on = rows.filter((r) => !r.s.noindex), twins = (f) => { const m = new Map(); for (const r of on) { const v = words(r.s[f]); if (v) m.set(v, [...(m.get(v) ?? []), r.p]); } return [...m].filter(([, l]) => l.length > 1); }, kws = new Map(); for (const r of on) if (r.s.kw) { const x = key(r.s.kw); kws.set(x, [...(kws.get(x) ?? []), r]); }
  return [
    { name: 'Links to pages that do not exist', bad: true, tip: 'Visitors land on “page not found”. Correct the link or add a redirect.', list: [...broken].map(([p, f]) => ({ t: p, d: `On ${[...f].join(', ')}`, from: [...f][0], fix: p })) },
    { name: 'No title or description', bad: true, tip: '', list: on.filter((r) => !words(r.s.title) || !words(r.s.description)).map((r) => ({ t: r.p, d: !words(r.s.title) ? 'No title' : 'No description', to: r.p })) },
    { name: 'The same title on several pages', bad: true, tip: 'Google then does not know which one to show.', list: twins('title').map(([v, l]) => ({ t: v, d: l.join(', '), to: l[1] })) },
    { name: 'The same description on several pages', tip: '', list: twins('description').map(([v, l]) => ({ t: v, d: l.join(', '), to: l[1] })) },
    { name: 'The same main keyword on several pages', tip: 'These pages compete with each other.', list: [...kws.values()].filter((l) => l.length > 1).map((l) => ({ t: l[0].s.kw, d: l.map((r) => r.p).join(', '), to: l[1].p })) },
    { name: 'Titles or descriptions of the wrong length', tip: 'Too short wastes space, too long is cut off.', list: on.filter((r) => r.r.list.some((c) => c.g === 'basic' && c.p === .5 && /^The (title|description) is/.test(c.text))).map((r) => ({ t: r.p, d: r.r.list.filter((c) => /^The (title|description) is/.test(c.text)).map((c) => c.text).join(' '), to: r.p })) },
    { name: 'Links that go through a redirect', tip: 'They work, but a direct link is faster.', list: [...old].map(([p, f]) => ({ t: `${p} → ${SEO.redirects[p]}`, d: `On ${[...f].join(', ')}`, from: [...f][0] })) },
    { name: 'Pages with very little text', tip: 'Under 150 words.', list: on.filter((r) => r.it && r.p !== '/contact/' && r.p !== '/blog/' && read(r.it).words.length < 150).map((r) => ({ t: r.p, d: `${read(r.it).words.length} words`, to: r.p })) },
    { name: 'Pages nothing links to', tip: 'Google finds them only through the sitemap. Link to them from a page about the same subject.', list: on.filter((r) => r.kind === 'page' && r.p !== '/' && !into.has(r.p)).map((r) => ({ t: r.p, d: words(r.s.title), to: r.p })) },
  ];
}
