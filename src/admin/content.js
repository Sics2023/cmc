/** The content screens: home, pages, blog, categories, menu & footer. */
import { useContext, useEffect, useState } from 'preact/hooks';
import { NOTE_DEFAULTS } from '../lib/extra';
import { SEO } from '../lib/seo';
import { allPages, allPosts, drop, edit, get, isNew, live, pathOf, S, set, useStore } from './state.js';
import { Aim, Field, Form, Img, Stack } from './fields.js';
import { BLOCKS, blockTitle, HOME_PARTS, PRESETS, sectionName, SITE_PARTS } from './schema.js';
import { Split } from './preview.js';
import { SeoPanel } from './seo.js';
import { pickImage } from './media.js';
import { ask, confirm, copy, cx, go, html, Icon, IconB, key, move, short, slugify, toast, words } from './util.js';

const Head = ({ title, sub, back, children }) => html`<div class="fh">${back && html`<a class="back" href=${`#/${back[1]}`}><${Icon} n="left" s=${15} /> ${back[0]}</a>`}<div class="fhr"><h1>${title}</h1><div class="row">${children}</div></div>${sub && html`<p class="soft">${sub}</p>`}</div>`;
const Undo = ({ k }) => html`${k in S.drafts && html`<button type="button" class="b s" onClick=${() => drop(k)}>Undo my changes</button>`}${!isNew(k) && k in live() && html`<button type="button" class="b s" onClick=${async () => { if (await confirm('Go back to the original?', 'Everything changed here in the dashboard goes back to how the website was built. It goes live when you save.', 'Use the original')) set(k, null); }}>Original</button>`}`;
const AddSection = ({ close }) => html`<h2>Add a section</h2><div class="presets">${PRESETS.map(([n, d, make]) => html`<button type="button" onClick=${() => close(make())}><b>${n}</b><small>${d}</small></button>`)}</div><div class="end"><button class="b" onClick=${() => close()}>Cancel</button></div>`;
const AddBlock = ({ close }) => html`<h2>Add to this section</h2><div class="presets">${Object.entries(BLOCKS).filter(([, b]) => b.start).map(([, b]) => html`<button type="button" onClick=${() => close(copy(b.start))}><b><${Icon} n=${b.icon} s=${16} /> ${b.name}</b></button>`)}</div><div class="end"><button class="b" onClick=${() => close()}>Cancel</button></div>`;

/** opens the part the preview was clicked on */
const useAim = (at, set) => { const aim = useContext(Aim); useEffect(() => { if (aim) { const i = at(aim); if (i !== undefined && i !== null) set(i); } }, [aim]); };

/* ---------- one section: a list of blocks ---------- */
export function Blocks({ value, onChange, path }) {
  const list = value.map((b, i) => ({ b, i })).filter((x) => x.b.k !== 'off'), only = list.length === 1, [open, setOpen] = useState(only ? list[0].i : null);
  useAim((a) => (a.startsWith(`${path}.`) ? +a.slice(path.length + 1).split('.')[0] : null), setOpen);
  const at = (i, v) => onChange(value.map((x, k) => (k === i ? v : x)));
  return html`<${Stack} list=${list} open=${open} setOpen=${setOpen} onMove=${(a, b) => onChange(move(value, list[a].i, list[b].i))}
    head=${({ b, i }) => ({ id: i, off: b.off, icon: BLOCKS[b.k]?.icon, name: BLOCKS[b.k]?.name ?? 'Block', sub: short(blockTitle(b), 60), pic: b.imgs?.[0]?.u ?? b.img?.u })}
    tools=${({ b, i }, n) => html`<${IconB} n="up" label="Move up" disabled=${!n} onClick=${() => { setOpen(null); onChange(move(value, i, list[n - 1].i)); }} /><${IconB} n="down" label="Move down" disabled=${n === list.length - 1} onClick=${() => { setOpen(null); onChange(move(value, i, list[n + 1].i)); }} /><${IconB} n="copy" label="Duplicate" onClick=${() => onChange([...value.slice(0, i + 1), copy(b), ...value.slice(i + 1)])} /><${IconB} n=${b.off ? 'off' : 'eye'} label=${b.off ? 'Show on the page' : 'Hide from the page'} onClick=${() => { const c = { ...b }; if (c.off) delete c.off; else c.off = true; at(i, c); }} /><${IconB} n="bin" label="Delete" onClick=${() => { setOpen(null); onChange(value.filter((_, k) => k !== i)); }} />`}>
    ${({ b, i }) => html`<${Form} of=${BLOCKS[b.k]?.of ?? []} value=${b} path=${`${path}.${i}`} onChange=${(v) => at(i, v)} />${!BLOCKS[b.k]?.of.length && html`<p class="note">Nothing to edit here.</p>`}`}<//>
    <button type="button" class="add" onClick=${async () => { const b = await ask(AddBlock); if (b) { onChange([...value, b]); setOpen(value.length); } }}><${Icon} n="plus" s=${15} /> Add to this section</button>`;
}

/* ---------- pictures the design put on the page ---------- */
function DesignPics({ path, imgs }) {
  const mine = get('pics')[path] ?? {}, norm = (u) => u.replace(/-s(\.\w+)$/, '$1'), back = Object.fromEntries(Object.entries(mine).map(([o, i]) => [norm(i.u), o]));
  const list = [...new Set(imgs.map(norm).map((u) => back[u] ?? u).filter((u) => /^\/v2\//.test(u) && !/\/(ball|logo)\./.test(u)))];
  if (!list.length) return null;
  return html`<details class="card dp"><summary><span class="ci"><${Icon} n="image" /></span><span><b>Pictures chosen by the design</b><small>${list.length} on this page. Click one to use your own.</small></span></summary><div class="cb thumbs">${list.map((u) => html`<div class="th" key=${u}><button type="button" title="Change the picture" onClick=${() => swapPic(path, u)}><img src=${mine[u]?.u ?? u} loading="lazy" alt="" /></button>${mine[u] && html`<button type="button" class="b s" onClick=${() => swapPic(path, u, null)}>Original</button>`}</div>`)}</div></details>`;
}
export async function swapPic(path, u, to) {
  const mine = get('pics')[path] ?? {}, orig = Object.entries(mine).find(([, i]) => i.u === u)?.[0] ?? u;
  const i = to === null ? null : await pickImage(); if (i === undefined) return;
  edit('pics', (d) => { const p = { ...d[path] }; if (i) p[orig] = { u: i.u, w: i.w, h: i.h, alt: i.alt ?? '' }; else delete p[orig]; if (Object.keys(p).length) d[path] = p; else delete d[path]; });
}

/* ---------- home ---------- */
export function HomeScreen() {
  useStore(); const v = get('home'), [open, setOpen] = useState('hero'), [imgs, setImgs] = useState([]), [tab, setTab] = useState('content');
  const parts = [{ id: 'hero', on: true }, { id: 'badges', on: true }, ...v.order], info = (p) => p.blocks ? sectionName(p.blocks) : HOME_PARTS[p.id];
  const order = (o) => set('home', { ...v, order: o });
  return html`<${Split} k="home" path="/" onImgs=${setImgs} onDesign=${(u) => swapPic('/', u)} head=${html`<${Head} title="Home page" sub="Click a part to edit it, here or in the preview. Drag to change the order, use the eye to hide."><${Undo} k="home" /><//>
      <div class="tabs"><button class=${cx(tab === 'content' && 'on')} onClick=${() => setTab('content')}>Content</button><button class=${cx(tab === 'seo' && 'on')} onClick=${() => setTab('seo')}>SEO</button></div>`}>
    ${tab === 'seo' ? html`<div class="panel"><${SeoPanel} path="/" item=${{ ...v, slug: 'index', home: true }} /></div>` : html`<${HomeParts} parts=${parts} v=${v} open=${open} setOpen=${setOpen} order=${order} info=${info} />
      <button type="button" class="add big" onClick=${async () => { const b = await ask(AddSection); if (b) { const id = `own-${Date.now().toString(36)}`; order([...v.order, { id, on: true, blocks: b }]); setOpen(id); } }}><${Icon} n="plus" /> Add a section</button><${DesignPics} path="/" imgs=${imgs} />`}<//>`;
}
function HomeParts({ parts, v, open, setOpen, order, info }) {
  useAim((a) => { const [x, i] = a.split('.'); return x === 'order' ? v.order[+i]?.id : x; }, setOpen);
  const fixed = (p) => p.id === 'hero' || p.id === 'badges', at = (p) => v.order.findIndex((x) => x.id === p.id), title = (p) => { const x = v[p.id]; return p.blocks ? info(p).title : short(words(x.title ?? x.big ?? `${x.length} badges`), 70); };
  return html`<${Stack} list=${parts} open=${open} setOpen=${setOpen} fixed=${fixed} onMove=${(a, b) => order(move(v.order, a - 2, Math.max(0, b - 2)))} head=${(p) => ({ id: p.id, off: !p.on, icon: info(p).icon, name: info(p).name, sub: title(p) })}
    tools=${(p) => !fixed(p) && html`<${IconB} n="up" label="Move up" disabled=${!at(p)} onClick=${() => order(move(v.order, at(p), at(p) - 1))} /><${IconB} n="down" label="Move down" disabled=${at(p) === v.order.length - 1} onClick=${() => order(move(v.order, at(p), at(p) + 1))} /><${IconB} n=${p.on ? 'eye' : 'off'} label=${p.on ? 'Hide from the page' : 'Show on the page'} onClick=${() => order(v.order.map((x) => (x.id === p.id ? { ...x, on: !x.on } : x)))} />${p.blocks && html`<${IconB} n="bin" label="Delete" onClick=${() => { setOpen(null); order(v.order.filter((x) => x.id !== p.id)); }} />`}`}>
    ${(p) => (p.blocks ? html`<${Blocks} value=${p.blocks} path=${`order.${at(p)}.blocks`} onChange=${(b) => order(v.order.map((x) => (x.id === p.id ? { ...x, blocks: b } : x)))} />` : html`<${Form} of=${HOME_PARTS[p.id].of} value=${v[p.id]} path=${p.id} onChange=${(x) => set('home', { ...v, [p.id]: x })} />`)}<//>`;
}

/* ---------- pages ---------- */
const group = (s) => (/thank/.test(s) ? 'Thank-you pages' : /-in-/.test(s) && !/^(about|best)/.test(s) ? 'City pages' : /(^|-)lp|landing|seo-services|real-estate|^best-/.test(s) ? 'Landing pages' : 'Main pages');
export function PagesScreen() {
  useStore(); const [q, setQ] = useState(''), all = allPages().filter((p) => p.key !== 'index' && p.key !== 'blog'), list = all.filter((p) => key(heading(p) + p.title + p.slug).includes(key(q)));
  const add = async () => { const r = await ask(NewThing, { what: 'page', bad: (s) => all.some((p) => p.slug === s || p.key === s) || `page/${s}` in live() }); if (!r) return; set(`page/${r.slug}`, { slug: r.slug, title: `${r.title} - Curiousmind Consulting`, desc: '', secs: [[{ k: 'head', title: r.title, l: 1, b: [{ t: 'p', h: 'A short introduction.' }] }, { k: 'btn', h: 'Contact Us', href: '/contact/' }], PRESETS[0][2]()] }); go(`page/${r.slug}`); };
  return html`<div class="page"><div class="fhr"><h1>Pages</h1><button class="b gold" onClick=${add}><${Icon} n="plus" /> New page</button></div><div class="bar"><input type="search" class="grow" placeholder="Search ${all.length} pages" value=${q} onInput=${(e) => setQ(e.target.value)} /></div>
    ${!q && html`<div class="rows"><a class="rw" href="#/home"><span class="ci"><${Icon} n="home" /></span><span class="rt"><b>Home page</b><small>/</small></span><${Icon} n="right" /></a><a class="rw" href="#/page/blog"><span class="ci"><${Icon} n="pen" /></span><span class="rt"><b>Blog (list page)</b><small>/blog/</small></span><${Icon} n="right" /></a></div>`}
    ${['Main pages', 'Landing pages', 'City pages', 'Thank-you pages'].map((g) => { const l = list.filter((p) => group(p.slug) === g); return l.length > 0 && html`<h3>${g} <small class="soft">${l.length}</small></h3><div class="rows">${l.map((p) => html`<a class="rw" key=${p.key} href=${`#/page/${p.key}`}><span class="rt"><b>${words(heading(p))}</b><small>${pathOf(p)}</small></span><span class="tagz">${p.hide && html`<i>Hidden</i>`}${p.draft ? html`<i class="u">Not saved</i>` : p.edited && html`<i class="g">Changed</i>`}</span><${Icon} n="right" /></a>`)}</div>`; })}
    ${!list.length && html`<p class="empty">Nothing found.</p>`}</div>`;
}
/** what a person would call the page: its main title, else its title in Google */
const h1 = (o) => { if (!o || typeof o !== 'object') return; if ((o.k === 'head' && o.l === 1 && o.title)) return o.title; if (o.t === 'h' && o.l === 1) return o.h; for (const x of Object.values(o)) { const r = h1(x); if (r) return r; } };
export const heading = (p) => words(p.slug === 'blog' ? p.heading ?? 'Blog' : h1(p.secs) ?? (SEO.pages?.[pathOf(p)]?.title ?? p.title).split(/ [-|–] /)[0]) || p.slug;
const NewThing = ({ close, what, bad }) => { const [t, setT] = useState(''), [s, setS] = useState(''), slug = s || slugify(t), taken = slug && (bad(slug) || /^(admin|api|uploads|media|v2|og|category|tag|blog|contact)$/.test(slug)); return html`<form onSubmit=${(e) => { e.preventDefault(); if (slug && !taken) close({ title: t.trim(), slug }); }}><h2>New ${what}</h2><label class="f"><span>Title</span><input required autofocus value=${t} onInput=${(e) => setT(e.target.value)} /></label><label class="f"><span>Address</span><input value=${slug} onInput=${(e) => setS(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'))} /><small class=${taken ? 'warnt' : 'soft'}>${taken ? 'This address is already used.' : `cmcpros.in/${slug}/`}</small></label><div class="end"><button type="button" class="b" onClick=${() => close()}>Cancel</button><button class="b gold" disabled=${!slug || taken}>Create</button></div></form>`; };

/** address, visibility, delete: the same for pages and posts */
function Settings({ k, v, what, list }) {
  const [slug, setSlug] = useState(v.slug), s = slugify(slug.replace(/\//g, '-slash-')).replace(/-slash-/g, '/'), old = pathOf(v), taken = s !== v.slug && [...allPages(), ...allPosts()].some((x) => x.slug === s || x.key === s), fixed = v.slug === 'blog' || v.slug === 'contact';
  const rename = async () => {
    if (!(await confirm('Change the address?', `The ${what} moves from ${old} to /${s}/. Visitors and Google who use the old address are sent to the new one by themselves.`, 'Change it'))) return;
    const own = live()[`seo${old}`]; set(k, { ...v, slug: s }); if (own) { set(`seo/${s}/`, own); set(`seo${old}`, null); } const p = get('pics')[old]; if (p) edit('pics', (d) => { d[`/${s}/`] = p; delete d[old]; }); toast('Address changed. It goes live when you save.');
  };
  return html`<div class="panel">${!fixed && html`<div class="f"><span>Address</span><div class="row"><input class="grow" value=${slug} onInput=${(e) => setSlug(e.target.value)} /><button type="button" class="b s" disabled=${s === v.slug || !s || taken} onClick=${rename}>Change</button></div><small class=${taken ? 'warnt' : 'soft'}>${taken ? 'This address is already used.' : `cmcpros.in/${s}/`}</small></div>`}
    ${v.slug !== 'blog' && html`<label class="check"><input type="checkbox" checked=${!v.hide} onChange=${(e) => { const x = { ...v }; if (e.target.checked) delete x.hide; else x.hide = true; set(k, x); }} /><span>Show this ${what} on the website</span></label>
    <h3>Delete</h3><p class="soft">Takes the ${what} off the website. You can bring it back under History.</p><button type="button" class="b red" onClick=${async () => { if (!(await confirm(`Delete this ${what}?`, 'It disappears from the website when you save. Its address then shows “page not found”, unless you add a redirect under SEO.', 'Delete', true))) return; go(list); set(k, isNew(k) ? null : { slug: v.slug, gone: true }); }}><${Icon} n="bin" /> Delete this ${what}</button>`}</div>`;
}
export function PageScreen({ id }) {
  useStore(); const k = `page/${id}`, v = get(k), [tab, setTab] = useState('content'), [open, setOpen] = useState(null), [imgs, setImgs] = useState([]);
  if (!v || v.gone) return html`<div class="page"><p class="empty">This page does not exist. <a href="#/pages">All pages</a></p></div>`;
  const path = pathOf(v), secs = (s) => set(k, { ...v, secs: s }), blog = id === 'blog', legal = /^(privacy|terms)/.test(id);
  return html`<${Split} k=${k} path=${path} onImgs=${setImgs} onDesign=${(u) => swapPic(path, u)} head=${html`<${Head} title=${words(heading(v))} sub=${path} back=${['Pages', 'pages']}><${Undo} k=${k} /><//>
      <div class="tabs">${[['content', 'Content'], ['seo', 'SEO'], ['set', 'Settings']].map(([t, l]) => html`<button class=${cx(tab === t && 'on')} onClick=${() => setTab(t)}>${l}</button>`)}</div>`}>
    ${tab === 'seo' ? html`<div class="panel"><${SeoPanel} path=${path} item=${v} /></div>` : tab === 'set' ? html`<${Settings} key=${v.slug} k=${k} v=${v} what="page" list="pages" />` : html`
      ${!legal && html`<div class="panel tight">${blog && html`<${Field} label="Title of the page" type="str" value=${v.heading ?? 'Blog'} path="heading" onChange=${(x) => { const y = { ...v, heading: x }; if (x === 'Blog') delete y.heading; set(k, y); }} />`}<${Field} label="Line under the main title" type="area" value=${v.note ?? NOTE_DEFAULTS[v.slug] ?? ''} path="note" onChange=${(x) => { const y = { ...v, note: x }; if (x === (NOTE_DEFAULTS[id] ?? '')) delete y.note; set(k, y); }} />
        ${!blog && html`<div class="f"><span>Main picture at the top</span>${v.pic ? html`<${Img} value=${v.pic} path="pic" o=${{ optional: true }} onChange=${(x) => { const y = { ...v, pic: x }; if (!x) delete y.pic; set(k, y); }} />` : html`<button type="button" class="b s" onClick=${async () => { const i = await pickImage(); if (i) set(k, { ...v, pic: i }); }}>Use my own picture</button>`}<small class="soft">Without your own picture the design picks one. Pages with a form at the top show the form instead.</small></div>`}</div>`}
      ${blog ? html`<p class="note">The list of posts looks after itself. <a href="#/blog">Edit the posts</a></p>` : html`<${Sections} v=${v} secs=${secs} open=${open} setOpen=${setOpen} />
      <button type="button" class="add big" onClick=${async () => { const s = await ask(AddSection); if (s) { secs([...v.secs, s]); setOpen(v.secs.length); } }}><${Icon} n="plus" /> Add a section</button>`}<${DesignPics} path=${path} imgs=${imgs} />`}<//>`;
}
function Sections({ v, secs, open, setOpen }) {
  useAim((a) => (a.startsWith('secs.') ? +a.split('.')[1] : null), setOpen); const isOff = (s) => s[0]?.k === 'off', L = v.secs;
  return html`<${Stack} list=${L} open=${open} setOpen=${setOpen} onMove=${(a, b) => secs(move(L, a, b))} head=${(s) => { const n = sectionName(s); return { off: isOff(s), icon: n.icon, name: n.title || n.name, sub: n.title ? n.name : '' }; }}
    tools=${(s, i) => html`<${IconB} n="up" label="Move up" disabled=${!i} onClick=${() => { setOpen(null); secs(move(L, i, i - 1)); }} /><${IconB} n="down" label="Move down" disabled=${i === L.length - 1} onClick=${() => { setOpen(null); secs(move(L, i, i + 1)); }} /><${IconB} n="copy" label="Duplicate" onClick=${() => { setOpen(null); secs([...L.slice(0, i + 1), copy(s), ...L.slice(i + 1)]); }} /><${IconB} n=${isOff(s) ? 'off' : 'eye'} label=${isOff(s) ? 'Show on the page' : 'Hide from the page'} onClick=${() => { setOpen(null); secs(L.map((x, j) => (j === i ? (isOff(x) ? x.slice(1) : [{ k: 'off' }, ...x]) : x))); }} /><${IconB} n="bin" label="Delete" disabled=${L.length < 2} onClick=${async () => { if (await confirm('Delete this section?', 'It disappears from the page when you save. To keep it for later, hide it with the eye instead.', 'Delete', true)) { setOpen(null); secs(L.filter((_, j) => j !== i)); } }} />`}>
    ${(s, i) => html`<${Blocks} value=${s} path=${`secs.${i}`} onChange=${(b) => secs(L.map((x, j) => (j === i ? b : x)))} />`}<//>`;
}

/* ---------- blog ---------- */
const now = () => { const d = new Date(Date.now() + 5.5 * 36e5); return d.toISOString().slice(0, 19); };
const date = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export function BlogScreen() {
  useStore(); const [q, setQ] = useState(''), [c, setC] = useState(''), [n, setN] = useState(40), all = allPosts(), tax = get('tax'), list = all.filter((p) => key(words(p.title) + p.slug + p.author).includes(key(q)) && (!c || (c === '-' ? p.hide : p.cats.includes(c))));
  const add = async () => { const r = await ask(NewThing, { what: 'post', bad: (s) => [...all, ...allPages()].some((p) => p.slug === s || p.key === s) || `post/${s}` in live() }); if (!r) return; set(`post/${r.slug}`, { slug: r.slug, title: r.title.replace(/&/g, '&amp;'), iso: now(), cats: ['blog'], tags: [], author: all[0]?.author ?? '', desc: '', img: null, b: [{ t: 'p', h: 'Start writing here.' }] }); go(`post/${r.slug}`); };
  return html`<div class="page"><div class="fhr"><h1>Blog posts</h1><div class="row"><a class="b" href="#/tax"><${Icon} n="tag" /> Categories & tags</a><button class="b gold" onClick=${add}><${Icon} n="plus" /> New post</button></div></div>
    <div class="bar"><input type="search" class="grow" placeholder="Search ${all.length} posts" value=${q} onInput=${(e) => setQ(e.target.value)} /><select value=${c} aria-label="Category" onChange=${(e) => setC(e.target.value)}><option value="">All categories</option><option value="-">Drafts</option>${tax.cats.map((x) => html`<option value=${x.slug}>${words(x.name)}</option>`)}</select></div>
    <div class="rows">${list.slice(0, n).map((p) => html`<a class="rw" key=${p.key} href=${`#/post/${p.key}`}>${p.img ? html`<img class="rp" src=${p.img.u} alt="" loading="lazy" />` : html`<span class="rp"></span>`}<span class="rt"><b>${words(p.title)}</b><small>${date(p.iso)}${p.author && ` · ${p.author}`}</small></span><span class="tagz">${p.hide && html`<i>Draft</i>`}${p.draft ? html`<i class="u">Not saved</i>` : p.edited && html`<i class="g">${p.added ? 'New' : 'Changed'}</i>`}</span><${Icon} n="right" /></a>`)}</div>${!list.length && html`<p class="empty">Nothing found.</p>`}${list.length > n && html`<button class="b more" onClick=${() => setN(n + 40)}>Show more (${list.length - n})</button>`}</div>`;
}
export function PostScreen({ id }) {
  useStore(); const k = `post/${id}`, v = get(k), [tab, setTab] = useState('content'), [t, setT] = useState(''); if (!v || v.gone) return html`<div class="page"><p class="empty">This post does not exist. <a href="#/blog">All posts</a></p></div>`;
  const path = pathOf(v), put = (x) => set(k, { ...v, ...x }), tax = get('tax'), authors = [...new Set(allPosts().map((p) => p.author).filter(Boolean))], tagName = (s) => words(tax.tags.find((x) => x.slug === s)?.name ?? s);
  const addTag = () => { const n = t.trim(), s = slugify(n); setT(''); if (!s || v.tags.includes(s)) return; if (!tax.tags.some((x) => x.slug === s)) edit('tax', (d) => { d.tags.push({ slug: s, name: n.replace(/&/g, '&amp;') }); }); put({ tags: [...v.tags, s] }); };
  return html`<${Split} k=${k} path=${path} onDesign=${(u) => swapPic(path, u)} head=${html`<${Head} title=${short(words(v.title), 70)} sub=${path} back=${['Blog posts', 'blog']}><span class=${cx('pill', v.hide ? '' : 'on')}>${v.hide ? 'Draft: not on the website' : 'On the website'}</span><${Undo} k=${k} /><//>
      <div class="tabs">${[['content', 'Article'], ['info', 'Date, author & categories'], ['seo', 'SEO'], ['set', 'Settings']].map(([x, l]) => html`<button class=${cx(tab === x && 'on')} onClick=${() => setTab(x)}>${l}</button>`)}</div>`}>
    ${tab === 'seo' ? html`<div class="panel"><${SeoPanel} path=${path} item=${v} /></div>` : tab === 'set' ? html`<${Settings} key=${v.slug} k=${k} v=${v} what="post" list="blog" />` : tab === 'info' ? html`<div class="panel">
        <label class="f"><span>Date</span><input type="datetime-local" value=${v.iso.slice(0, 16)} onInput=${(e) => e.target.value && put({ iso: `${e.target.value}:00` })} /></label>
        <label class="f"><span>Author</span><input list="authors" value=${v.author} onInput=${(e) => put({ author: e.target.value })} /><datalist id="authors">${authors.map((a) => html`<option value=${a} />`)}</datalist></label>
        <div class="f"><span>Categories</span><div class="days wrapd">${tax.cats.map((c) => html`<button type="button" aria-pressed=${v.cats.includes(c.slug)} class=${cx(v.cats.includes(c.slug) && 'on')} onClick=${() => put({ cats: v.cats.includes(c.slug) ? v.cats.filter((x) => x !== c.slug) : [...v.cats, c.slug] })}>${words(c.name)}</button>`)}</div>${!v.cats.length && html`<small class="warnt">Choose at least one category.</small>`}</div>
        <div class="f"><span>Tags</span><div class="days wrapd">${v.tags.map((s) => html`<button type="button" class="on" title="Remove" onClick=${() => put({ tags: v.tags.filter((x) => x !== s) })}>${tagName(s)} ×</button>`)}</div><form class="row" onSubmit=${(e) => { e.preventDefault(); addTag(); }}><input class="grow" list="tags" value=${t} placeholder="Add a tag" onInput=${(e) => setT(e.target.value)} /><button class="b s">Add</button><datalist id="tags">${tax.tags.map((x) => html`<option value=${words(x.name)} />`)}</datalist></form></div></div>`
      : html`<div class="panel"><${Field} label="Title" type="line" value=${v.title} path="title" onChange=${(x) => put({ title: x })} /><${Field} label="Main picture" type="img" o=${{ optional: true }} value=${v.img} path="img" onChange=${(x) => put({ img: x ?? null })} /><${Field} label="Article" type="doc" value=${v.b} path="b" onChange=${(x) => put({ b: x })} /></div>`}<//>`;
}

/* ---------- categories and tags ---------- */
export function TaxScreen() {
  useStore(); const v = get('tax'), posts = allPosts(), [q, setQ] = useState(''), used = (f, s) => posts.filter((p) => p[f].includes(s)).length, put = (f, l) => set('tax', { ...v, [f]: l });
  const add = async (f) => { const r = await ask(NewThing, { what: f === 'cats' ? 'category' : 'tag', bad: (s) => v[f].some((x) => x.slug === s) }); if (r) put(f, [...v[f], { slug: r.slug, name: r.title.replace(/&/g, '&amp;'), ...(f === 'cats' ? { path: `/category/${r.slug}/` } : {}) }]); };
  const Row = (f, x) => html`<div class="rw" key=${x.slug}><input class="grow" aria-label="Name" value=${words(x.name)} onInput=${(e) => put(f, v[f].map((y) => (y.slug === x.slug ? { ...y, name: e.target.value.replace(/&/g, '&amp;').replace(/</g, '&lt;') } : y)))} /><small class="soft">${used(f, x.slug)} post${used(f, x.slug) === 1 ? '' : 's'}</small>${f === 'cats' && html`<a class="ib" title="SEO" href=${`#/seo/page${x.path}`}><${Icon} n="search" s=${16} /></a>`}<${IconB} n="bin" label="Delete" disabled=${x.slug === 'blog' && f === 'cats'} onClick=${async () => { if (await confirm(`Delete “${words(x.name)}”?`, `${used(f, x.slug)} posts use it. They stay on the website, without it. Its page disappears; add a redirect under SEO if Google knows it.`, 'Delete', true)) { put(f, v[f].filter((y) => y.slug !== x.slug)); } }} /></div>`;
  return html`<div class="page narrow"><a class="back" href="#/blog"><${Icon} n="left" s=${15} /> Blog posts</a><div class="fhr"><h1>Categories & tags</h1><div class="row"><${Undo} k="tax" /></div></div>
    <div class="fhr"><h3>Categories</h3><button class="b s" onClick=${() => add('cats')}>New category</button></div><div class="rows">${v.cats.map((x) => Row('cats', x))}</div>
    <div class="fhr"><h3>Tags</h3><button class="b s" onClick=${() => add('tags')}>New tag</button></div><input type="search" placeholder="Search ${v.tags.length} tags" value=${q} onInput=${(e) => setQ(e.target.value)} /><div class="rows">${v.tags.filter((x) => key(x.name).includes(key(q))).slice(0, 60).map((x) => Row('tags', x))}</div></div>`;
}

/* ---------- menu, footer, pop-ups ---------- */
export function SiteScreen({ part }) {
  useStore(); const v = get('site'), [open, setOpen] = useState(part || 'menu');
  return html`<${Split} k="site" path=${open === 'other' ? '/404/' : '/'} head=${html`<${Head} title="Menu, footer & pop-ups" sub="These appear on every page."><${Undo} k="site" /><//>`}><${SiteParts} v=${v} open=${open} setOpen=${setOpen} /><//>`;
}
function SiteParts({ v, open, setOpen }) {
  useAim((a) => SITE_PARTS.find(([, , , of]) => of.some(([n]) => n && (a === n || a.startsWith(`${n}.`))))?.[0], setOpen);
  return html`<${Stack} list=${SITE_PARTS} fixed=${() => true} open=${open} setOpen=${setOpen} head=${([id, name, icon]) => ({ id, name, icon })} tools=${() => null}>${([, , , of]) => html`<${Form} of=${of} value=${v} onChange=${(x) => set('site', x)} />`}<//>`;
}
