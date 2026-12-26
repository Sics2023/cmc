/** Turns captured page sections into layout-ready ones. Text is only ever grouped, never changed. */
type B = any;
const plain = (h = '') => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/** Landing pages built as one raw HTML block: cut at each major heading and recognise forms, cards and logo walls. */
export function explode(b: B[]): B[][] {
  const chunks: B[][] = [[]];
  let seenHead = false, inForm = false;
  const lastField = b.map((x) => x.t).lastIndexOf('field');
  for (const [i, x] of b.entries()) {
    if (x.t === 'field') inForm = true;
    if (x.t === 'h' && x.l <= 2) { if (seenHead && !(chunks.length === 1 && !inForm)) chunks.push([]); seenHead = true; }
    else if (x.t === 'h' && seenHead && i > lastField && chunks.at(-1)!.some((y) => y.t === 'a')) chunks.push([]);
    chunks.at(-1)!.push(x);
  }
  return chunks.map((c) => {
    const out: B[] = []; const imgs: B[] = []; const fields: B[] = []; let lab: string | null = null, sub = '', card: B | null = null, faq: B | null = null;
    const h3 = c.filter((x) => x.t === 'h' && x.l >= 3).length; const hasForm = c.some((x) => x.t === 'field');
    const cards: B[] = [], qs: B[] = [], text: B[] = []; let head: B | null = null;
    for (const x of c) {
      if (x.t === 'img') { if (!imgs.some((i) => i.u === x.u)) imgs.push(x); continue; }
      if (x.t === 'label') { lab = x.h; continue; }
      if (x.t === 'field') { fields.push({ ty: x.ty, label: lab || x.ph || x.val || x.opts?.[0], ph: x.ph || x.val, req: x.req, opts: x.opts }); lab = null; continue; }
      if (x.t === 'q') { if (hasForm) sub = x.h; else { faq = { q: x.h, a: [] }; qs.push(faq); } continue; }
      if (faq) { faq.a.push(x); continue; }
      if (x.t === 'h' && x.l <= 2 && !head) { head = { k: 'head', title: x.h, l: x.l, b: [] }; continue; }
      if (x.t === 'h' && x.l >= 3 && h3 >= 3) { card = { k: 'card', title: x.h, b: [] }; cards.push(card); continue; }
      if (card && x.t !== 'a') { card.b.push(x); continue; }
      if (x.t === 'x' && hasForm && fields.at(-1)?.ty === 'select' && fields.at(-1).opts?.includes(plain(x.h))) continue;
      text.push(x);
    }
    if (head) out.push(head);
    const links = text.filter((x) => x.t === 'a'); const rest = text.filter((x) => x.t !== 'a');
    if (rest.length) out.push({ k: 'text', b: rest });
    if (fields.length) out.push({ k: 'form', fields, submit: sub || 'Submit' });
    if (cards.length) out.push(...cards);
    if (qs.length) out.push({ k: 'faq', items: qs });
    if (imgs.length > 3) out.push({ k: 'logos', imgs }); else if (imgs.length) out.push({ k: 'img', imgs });
    out.push(...links.map((x) => ({ k: 'btn', h: x.h, href: x.href })));
    return out;
  }).filter((x) => x.length);
}

export function classify(s: B[]): string {
  const ks = s.map((b) => b.k); const has = (k: string) => ks.includes(k); const n = (k: string) => ks.filter((x) => x === k).length;
  if (has('map') || (has('form') && has('info'))) return 'contact';
  if (has('form')) return 'form';
  for (const k of ['takeaways', 'about', 'slides', 'table', 'objections', 'faq', 'cities', 'rows', 'cta', 'quotes', 'gallery']) if (has(k)) return k;
  if (n('card')) return 'cards';
  if (has('logos') && !has('imgbox')) return 'logos';
  if (n('text') >= 3 && s.filter((b) => b.k === 'text' && b.b.some((x: B) => x.t === 'ul')).length >= 2) return 'textcards';
  if (n('img') >= 2 && n('text') + n('head') >= 2) return 'pairs';
  if (n('img') && !n('text') && !n('head') && !n('list') && !n('btn')) return 'images';
  if (has('imgbox') || has('img')) return 'split';
  if (n('head') && !n('text') && !n('list')) return 'statement';
  return 'prose';
}

/** Some landing-page headings were typed as plain text. Give them heading rank; wording and order stay put. */
export function promote(s: B[]): B[] {
  const len = (h = '') => plain(h).length;
  const fh = s.findIndex((b) => b.k === 'head');
  if (fh > 0 && s.slice(0, fh).every((b) => b.k === 'text' && b.b.length === 1 && len(b.b[0].h) < 60) && !s[fh].eyebrow)
    return [{ ...s[fh], eyebrow: s.slice(0, fh).map((b) => b.b[0].h).join(' ') }, ...s.slice(fh + 1)];
  if (fh >= 0) return s;
  const t = s.findIndex((b) => b.k === 'text'); if (t < 0) return s;
  const b = s[t].b, h = b.findIndex((x: B) => x.t === 'h');
  if (h >= 0 && h < 4 && b.slice(0, h).every((x: B) => len(x.h) < 60)) {
    const rest = b.slice(h + 1);
    return [...s.slice(0, t), { k: 'head', title: b[h].h, eyebrow: b.slice(0, h).map((x: B) => x.h).join(' ') || undefined, b: [] }, ...(rest.length ? [{ k: 'text', b: rest }] : []), ...s.slice(t + 1)];
  }
  const one = (x: B) => x?.k === 'text' && x.b.length === 1 && x.b[0].t !== 'ul' && len(x.b[0].h) < 90;
  if (!one(s[t]) || s.filter((x) => x.k === 'text').length > 4) return s;
  const bare = (x: string) => x.replace(/^<strong>([\s\S]*)<\/strong>$/, '$1');
  if (one(s[t + 1]) && len(s[t].b[0].h) < 40) return [...s.slice(0, t), { k: 'head', eyebrow: s[t].b[0].h, title: bare(s[t + 1].b[0].h), b: [] }, ...s.slice(t + 2)];
  return [...s.slice(0, t), { k: 'head', title: bare(s[t].b[0].h), b: [] }, ...s.slice(t + 1)];
}

export function sections(page: any): B[][] {
  // a copy: grouping below adds to these lists, and a page may be laid out many times
  const all: B[][] = (structuredClone(page.secs) as B[][]).flatMap((s: B[]) => {
    const raw = s.find((b) => b.k === 'raw');
    return raw ? explode(raw.b) : [promote(s)];
  });
  // a lone title followed by rows of logos or certificates is one section
  const out: B[][] = [];
  for (const s of all) {
    const prev = out.at(-1); const pics = s.length > 0 && s.every((b) => b.k === 'img');
    const imgs = s.flatMap((b) => b.imgs || []);
    if (pics && prev?.length === 1 && prev[0].k === 'head' && imgs.length >= 3) { prev.push({ k: 'logos', imgs }); continue; }
    if (pics && prev?.at(-1)?.k === 'logos' && imgs.length >= 3) { prev.at(-1)!.imgs.push(...imgs); continue; }
    out.push(s);
  }
  return out;
}
