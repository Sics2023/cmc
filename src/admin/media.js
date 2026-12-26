import { useEffect, useState } from 'preact/hooks';
import { SEO } from '../lib/seo';
import { api, ask, confirm, cx, html, Icon, IconB, slugify, toast } from './util.js';

/* ---------- links ---------- */
export function LinkInput({ value = '', onChange, autofocus, path }) {
  const inside = value.startsWith('/') && !/^\/(uploads|media)\//.test(value), clean = value.split(/[?#]/)[0], missing = inside && clean !== '/' && !SEO.pages[clean] && !/^\/(tag|20\d\d|feed|llms)/.test(clean);
  return html`<div class="linkin"><input list="site-links" value=${value} placeholder="/contact/ or https://…" autofocus=${autofocus} data-path=${path} onInput=${(e) => onChange(e.target.value)} onBlur=${(e) => { const v = e.target.value.trim(); if (v !== value) onChange(v); if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(v)) onChange(`https://${v}`); }} />
    ${missing && html`<small class="warnt">There is no page at this address on the website.</small>`}</div>`;
}
export const LinkList = () => html`<datalist id="site-links">${Object.entries(SEO.pages).map(([p, s]) => html`<option value=${p}>${s.title}</option>`)}<option value="tel:+919678398869">Call</option><option value="mailto:dipeeka@cmcpros.in">Email</option></datalist>`;

/* ---------- pictures ---------- */
let lib = null; export const library = async (fresh) => (lib && !fresh ? lib : (lib = await api('media')));
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('This file is not a picture the browser can open.')); i.src = src; });
const blob = (img, max, type) => new Promise((ok) => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); c.toBlob((b) => ok({ b, w: c.width, h: c.height }), type, 0.84); });
const id = () => [...crypto.getRandomValues(new Uint8Array(3))].map((x) => x.toString(16).padStart(2, '0')).join('');
/** pictures are made web-sized here, with a small copy for phones, so nobody has to resize anything */
export async function upload(file) {
  const name = `${slugify(file.name.replace(/\.\w+$/, '')) || 'file'}`.slice(0, 60) + `-${id()}`;
  if (file.type === 'application/pdf') { const r = await api(`media?name=${name}.pdf`, file, { method: 'PUT', raw: true }); lib = null; return { u: r.u, pdf: true }; }
  if (!/^image\//.test(file.type)) throw new Error('Please choose a picture (JPG, PNG, WebP) or a PDF.');
  const url = URL.createObjectURL(file);
  try {
    const img = await load(url); let type = 'image/webp', big = await blob(img, 1920, type);
    if (big.b?.type !== type) { type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'; big = await blob(img, 1920, type); } // browsers that cannot write WebP
    const ext = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[type], phone = await blob(img, 720, type);
    await api(`media?name=${name}-s.${ext}`, phone.b, { method: 'PUT', raw: true }); const r = await api(`media?name=${name}.${ext}`, big.b, { method: 'PUT', raw: true });
    lib = null; return { u: r.u, w: big.w, h: big.h, alt: '' };
  } finally { URL.revokeObjectURL(url); }
}
export const measure = async (u) => { const i = await load(u); return { u, w: i.naturalWidth, h: i.naturalHeight, alt: '' }; };
const small = (u) => (/^\/v2\/(s|k|c)\/|^\/media\/(?!hero)/.test(u) ? u : u.startsWith('/uploads/') ? u.replace(/(\.\w+)$/, '-s$1') : u);
const TABS = [['uploads', 'Your uploads'], ['site', 'Website pictures'], ['photos', 'Stock photos'], ['people', 'People'], ['icons', '3D icons'], ['scenes', '3D scenes'], ['share', 'Share pictures']];

export function Library({ onPick, pdf }) {
  const [all, setAll] = useState(null), [tab, setTab] = useState('uploads'), [q, setQ] = useState(''), [busy, setBusy] = useState(''), [n, setN] = useState(60), [err, setErr] = useState('');
  const get = (f) => library(f).then((l) => { setAll(l); return l; }, (e) => setErr(e.message));
  useEffect(() => { get().then((l) => l && onPick && !l.uploads.length && setTab('site')); }, []);
  const send = async (files) => { let one; for (const f of files) { setBusy(`Uploading ${f.name}…`); try { one = await upload(f); } catch (e) { toast(e.message, { bad: true }); } } setBusy(''); if (one) { await get(true); setTab('uploads'); if (onPick && files.length === 1 && (pdf || !one.pdf)) onPick(one); else toast('Uploaded.'); } };
  const list = !all ? [] : (tab === 'uploads' ? all.uploads.filter((f) => !/-s\.\w+$/.test(f.name)).map((f) => `/uploads/${f.name}`).reverse() : all[tab]).filter((u) => u.toLowerCase().includes(q.toLowerCase().trim().replace(/\s+/g, '-')));
  const size = (u) => { const f = all.uploads.find((x) => `/uploads/${x.name}` === u); return f ? `${Math.max(1, Math.round(f.size / 1024))} KB` : ''; };
  const remove = async (u) => { if (!(await confirm('Delete this file?', 'If a page still shows it, that place will be empty. This cannot be undone.', 'Delete', true))) return; const nm = u.slice(9); try { await api('media-delete', { names: [nm, nm.replace(/(\.\w+)$/, '-s$1')] }); await get(true); } catch (e) { toast(e.message, { bad: true }); } };
  return html`<div class="lib" onDragOver=${(e) => e.preventDefault()} onDrop=${(e) => { e.preventDefault(); if (e.dataTransfer.files.length) send([...e.dataTransfer.files]); }}>
    <div class="libtop"><label class="b gold up"><${Icon} n="upload" /> Upload<input type="file" accept=${pdf || !onPick ? 'image/*,application/pdf' : 'image/*'} multiple=${!onPick} onChange=${(e) => { send([...e.target.files]); e.target.value = ''; }} /></label><input class="grow" type="search" placeholder="Search by file name" value=${q} onInput=${(e) => setQ(e.target.value)} />${busy && html`<span class="soft">${busy}</span>`}</div>
    <div class="tabs">${TABS.map(([k, l]) => html`<button type="button" class=${cx(tab === k && 'on')} onClick=${() => { setTab(k); setN(60); }}>${l}</button>`)}</div>
    ${err && html`<p class="note bad">${err}</p>`}
    ${all && !list.length && html`<p class="empty">${tab === 'uploads' && !q ? 'Nothing uploaded yet. Press Upload or drop pictures here.' : 'Nothing found.'}</p>`}
    <div class="thumbs">${list.slice(0, n).map((u) => html`<div class="th" key=${u}><button type="button" title=${u.split('/').pop()} onClick=${async () => { if (!onPick) return ask(FileBox, { u, size: size(u) }); if (u.endsWith('.pdf')) return pdf ? onPick({ u, pdf: true }) : toast('Please choose a picture.', { bad: true }); try { onPick(await measure(u)); } catch (e) { toast(e.message, { bad: true }); } }}>${u.endsWith('.pdf') ? html`<span class="pdf">PDF</span>` : html`<img src=${small(u)} loading="lazy" alt="" />`}</button>
      ${tab === 'uploads' && !onPick && html`<${IconB} n="bin" label="Delete" onClick=${() => remove(u)} />`}<small>${u.split('/').pop().replace(/^[0-9a-f]{7}-/, '')}</small></div>`)}</div>
    ${list.length > n && html`<button type="button" class="b more" onClick=${() => setN(n + 120)}>Show more (${list.length - n})</button>`}</div>`;
}
const FileBox = ({ close, u, size }) => html`<h2>${u.split('/').pop()}</h2>${u.endsWith('.pdf') ? html`<p><a href=${u} target="_blank">Open the PDF</a></p>` : html`<img class="big" src=${u} alt="" />`}<p class="soft">${size}</p><label class="f"><span>Address (to use in a link)</span><input readonly value=${u} onFocus=${(e) => e.target.select()} /></label><div class="end"><button class="b gold" onClick=${() => close()}>Close</button></div>`;
const Picker = ({ close, pdf }) => html`<h2>Choose a picture</h2><${Library} pdf=${pdf} onPick=${close} />`;
export const pickImage = (o) => ask(Picker, { wide: true, ...o });
