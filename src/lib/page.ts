/** Splits a page into its opening (hero) and the sections below. Shared by the page route and the image allocator. */
import { sections, classify } from './compose';
import { artFor, type ArtKey } from './art';

export function parts(p: any) {
  let S: any[][] = [], hero: any[] = [], top: any[] = [], legal: any[] | null = null, title: string | undefined;
  const art: ArtKey = artFor(p.slug);
  S = sections(p);
  if (/^(privacy|terms)/.test(p.slug)) { legal = p.secs.flat().filter((b: any) => b.k === 'text').flatMap((b: any) => b.b); title = p.slug.startsWith('privacy') ? 'Privacy Policy' : 'Terms & Conditions'; S = []; }
  else {
    // landing pages: a slim partner strip sits above the section that holds the form
    if (S[1]?.some((b) => b.k === 'form') && !S[0].some((b) => b.k === 'form') && /lp|seo-services|real-estate|best-digital/.test(p.slug)) top = S.shift()!;
    hero = S.shift()!;
    // contact: the title opens the page; the form, map and details follow as their own section
    if (hero.some((b) => b.k === 'info')) { S.unshift(hero.slice(1)); hero = [hero[0]]; }
    if (!hero.some((b) => b.k === 'head')) { top = [...top, ...hero]; hero = S.shift()!; }
    if (!hero.some((b) => b.k === 'head')) {
      const t = hero.find((b) => b.k === 'text' && b.b.some((x: any) => x.t === 'h')); const x = t?.b.find((x: any) => x.t === 'h');
      if (x) hero = [{ k: 'head', title: x.h, eyebrow: t.b.slice(0, t.b.indexOf(x)).map((y: any) => y.h).join(' ') || undefined, b: t.b.slice(t.b.indexOf(x) + 1) }, ...hero.filter((b) => b !== t)];
    } else {
      // a line that leads into the main title ("Are you looking for a…") reads as its eyebrow
      const m = hero.findIndex((b) => b.k === 'head' && b.l === 1);
      if (m > 0) { const lead = hero.slice(0, m); const l = lead.filter((b) => b.k === 'head'); hero = [{ ...hero[m], eyebrow: l.map((b) => b.title).join(' ') || undefined }, ...lead.filter((b) => b.k !== 'head'), ...hero.slice(m + 1)]; }
      const f = hero.find((b) => b.k === 'head'); if (f && !f.title && f.b?.length) { f.title = f.b[0].h; f.b = f.b.slice(1); }
    }
    // anything the opening set does not show itself moves to its own section directly below
    const rest = hero.filter((b) => !['head', 'text', 'list', 'btn', 'form', 'img', 'gallery', 'imgbox'].includes(b.k) && !(p.slug.startsWith('about') && b.k === 'logos'));
    if (rest.length) { hero = hero.filter((b) => !rest.includes(b)); S.unshift(rest); }
  }
  S = S.map((s) => [...s]);
  const headless = (s: any[]) => s.length > 0 && !s.some((b) => b.k === 'head');
  for (let k = 1; k < S.length; k++) {
    let j = k - 1; while (j > 0 && !S[j].length) j--;
    const prev = S[j], cur = S[k]; if (!prev.length || !headless(cur)) continue;
    const kind = classify(cur), pk = classify(prev);
    // a lone heading, then the list, text or picture it introduces
    if (prev.every((b) => b.k === 'head' || b.k === 'btn') && prev[0].k === 'head' && ['prose', 'pairs', 'split', 'textcards'].includes(kind) && !cur.every((b) => b.k === 'btn')) { S[k] = [...prev.filter((b) => b.k === 'head'), ...cur, ...prev.filter((b) => b.k === 'btn')]; S[j] = []; continue; }
    // text that simply carries on
    if (kind === 'prose' && pk === 'prose') { S[j] = [...prev, ...cur]; S[k] = []; continue; }
    // a button on its own
    if (cur.every((b) => b.k === 'btn') && ['table', 'cards', 'textcards', 'objections', 'rows', 'faq', 'split', 'statement'].includes(pk)) { S[j] = [...prev, ...cur]; S[k] = []; }
  }
  const lastText = S.map((s, k) => (!s.length || s.some((b) => b.k === 'cities') ? -1 : k)).filter((k) => k >= 0).at(-1);
  /** the hero shows an animated stage unless it is a legal page or carries a form */
  const stage = !legal && !hero.some((b) => b.k === 'form');
  return { S, hero, top, legal, title, art, lastText, stage };
}
