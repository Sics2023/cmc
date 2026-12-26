import { createContext } from 'preact';
import { useContext, useRef, useState } from 'preact/hooks';
import { allPosts } from './state.js';
import { Doc, Rich } from './rich.js';
import { LinkInput, pickImage } from './media.js';
import { copy, cx, html, Icon, IconB, move, short, words } from './util.js';

/** tells the preview what is being edited */
export const Spot = createContext(() => {});
/** the field the preview was clicked on: every list on the way to it opens */
export const Aim = createContext(null);
export const pick = (o, path) => (path ? path.split('.').reduce((x, k) => x?.[k], o) : o);
export const put = (o, path, v) => { if (!path) return v; const c = copy(o) ?? {}; const ks = path.split('.'); let x = c; for (const k of ks.slice(0, -1)) x = x[k] ??= {}; x[ks.at(-1)] = v; return c; };

export function Form({ of, value, onChange, path = '' }) {
  return of.filter(([, , , o]) => !o?.when || o.when(value)).map(([n, label, type, o = {}]) => html`<${Field} key=${n + label} label=${label} type=${type} o=${o} value=${pick(value, n)} path=${[path, n].filter(Boolean).join('.')} onChange=${(v) => onChange(put(value, n, v))} />`);
}
const simple = (type) => ({ value, onChange, path }) => { const spot = useContext(Spot); return html`<input type=${type} value=${value ?? ''} data-path=${path} onFocus=${() => type === 'text' && spot({ text: value })} onInput=${(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)} />`; };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const rich = (multi) => ({ value, onChange, path }) => { const spot = useContext(Spot); return html`<${Rich} multi=${multi} value=${value ?? ''} path=${path} onChange=${onChange} onFocus=${(v) => spot({ text: words(v) })} />`; };
const TYPES = {
  str: simple('text'), num: simple('number'), time: simple('time'), date: simple('date'), line: rich(false), text: rich(true),
  area: ({ value, onChange, path }) => html`<textarea rows="3" data-path=${path} onInput=${(e) => onChange(e.target.value)}>${value ?? ''}</textarea>`,
  doc: ({ value, onChange, path }) => { const spot = useContext(Spot); return html`<${Doc} value=${value ?? []} path=${path} onChange=${onChange} onFocus=${(v) => spot({ text: words(v) })} />`; },
  link: ({ value, onChange, path }) => html`<${LinkInput} value=${value ?? ''} path=${path} onChange=${onChange} />`,
  select: ({ value, onChange, o, path }) => html`<select value=${String(value ?? '')} data-path=${path} onChange=${(e) => onChange(o.options.find(([v]) => String(v) === e.target.value)[0])}>${!o.options.some(([v]) => v === value) && html`<option value=${String(value ?? '')}>${value ?? '—'}</option>`}${o.options.map(([v, l]) => html`<option value=${String(v)}>${l}</option>`)}</select>`,
  days: ({ value = [], onChange }) => html`<div class="days">${DAYS.map((d) => html`<button type="button" class=${cx(value.includes(d) && 'on')} aria-pressed=${value.includes(d)} onClick=${() => onChange(DAYS.filter((x) => (x === d ? !value.includes(d) : value.includes(x))))}>${d.slice(0, 3)}</button>`)}</div>`,
  img: Img, imgs: Imgs, list: List, table: Table, atoms: Atoms, posts: Posts,
  lines: (p) => html`<${Strings} ...${p} Type=${TYPES.text} />`, strs: (p) => html`<${Strings} ...${p} Type=${TYPES.str} />`,
  pairs: ({ value = [], onChange, path }) => html`<${List} path=${path} value=${value.map(([t, h]) => ({ t, h }))} onChange=${(v) => onChange(v.map((x) => [x.t, x.h]))} o=${{ of: [['t', 'Text', 'str'], ['h', 'Opens', 'link']], start: { t: 'New link', h: '/' }, name: (x) => x.t, add: 'Add a link' }} />`,
  note: ({ o }) => html`<p class="note">${o.text} ${o.links?.map(([t, to]) => html`<a href=${`#/${to}`}>${t}</a> `)}</p>`,
};
export function Field({ label, type, o = {}, value, onChange, path }) {
  if (type === 'bool') return html`<label class="check"><input type="checkbox" checked=${!!value} data-path=${path} onChange=${(e) => onChange(e.target.checked)} /><span>${label}</span></label>`;
  const T = TYPES[type], Box = /^(str|num|time|area|link|select)$/.test(type) ? 'label' : 'div';
  return html`<${Box} class="f">${label && html`<span>${label}</span>`}<${T} value=${value} onChange=${onChange} o=${o} path=${path} />${o.tip && html`<small class="soft">${o.tip}</small>`}<//>`;
}

/* ---------- pictures ---------- */
export function Img({ value, onChange, o = {}, path }) {
  const spot = useContext(Spot), change = async () => { const i = await pickImage(); if (i) onChange({ ...value, ...i, alt: value?.alt || i.alt }); };
  return html`<div class="imgf" data-path=${path} tabindex="-1"><button type="button" class="pic" onClick=${change} title="Change the picture">${value?.u ? html`<img src=${value.u} alt="" loading="lazy" />` : html`<${Icon} n="image" />`}</button>
    <div><div class="row"><button type="button" class="b s" onClick=${change}>${value?.u ? 'Change' : 'Choose a picture'}</button>${value?.u && html`<button type="button" class="b s" onClick=${() => spot({ img: value.u })}>Show</button>`}${value?.u && o.optional && html`<button type="button" class="b s" onClick=${() => onChange(undefined)}>Remove</button>`}</div>
      ${value?.u && html`<input value=${value.alt ?? ''} placeholder="Describe the picture (alt text)" aria-label="Alt text" onInput=${(e) => onChange({ ...value, alt: e.target.value })} />`}</div></div>`;
}
function Imgs({ value, onChange, path }) {
  const list = value ?? [], set = (i, v) => onChange(list.map((x, k) => (k === i ? v : x)));
  return html`<div class="imgs">${list.map((x, i) => html`<div class="gi" key=${x.u + i} data-path=${`${path}.${i}`} tabindex="-1"><button type="button" class="pic" title="Change the picture" onClick=${async () => { const n = await pickImage(); if (n) set(i, { ...x, ...n, alt: x.alt || n.alt }); }}><img src=${x.u} alt="" loading="lazy" /></button>
      <input value=${x.alt ?? ''} placeholder="Alt text" aria-label="Alt text" onInput=${(e) => set(i, { ...x, alt: e.target.value })} />
      <div class="row"><${IconB} n="left" label="Move back" disabled=${!i} onClick=${() => onChange(move(list, i, i - 1))} /><${IconB} n="right" label="Move on" disabled=${i === list.length - 1} onClick=${() => onChange(move(list, i, i + 1))} /><${IconB} n="bin" label="Remove" onClick=${() => onChange(list.filter((_, k) => k !== i))} /></div></div>`)}
    <button type="button" class="gi addp" onClick=${async () => { const n = await pickImage(); if (n) onChange([...list, n]); }}><${Icon} n="plus" /> Add a picture</button></div>`;
}

/* ---------- lists ---------- */
function Strings({ value, onChange, o = {}, path, Type }) {
  const list = value ?? [];
  return html`<div class="strs">${list.map((x, i) => html`<div class="sr" key=${i}><${Type} value=${x} path=${`${path}.${i}`} onChange=${(v) => onChange(list.map((y, k) => (k === i ? v : y)))} />
    <${IconB} n="up" label="Move up" disabled=${!i} onClick=${() => onChange(move(list, i, i - 1))} /><${IconB} n="down" label="Move down" disabled=${i === list.length - 1} onClick=${() => onChange(move(list, i, i + 1))} /><${IconB} n="bin" label="Remove" onClick=${() => onChange(list.filter((_, k) => k !== i))} /></div>`)}
    <button type="button" class="add" onClick=${() => onChange([...list, ''])}><${Icon} n="plus" s=${15} /> ${o.add ?? 'Add'}</button></div>`;
}
/** a stack of cards that open one at a time; drag by the handle or use the arrows */
export function Stack({ list, onMove, open, setOpen, head, tools, children, fixed = () => false }) {
  const from = useRef(null), [over, setOver] = useState(null);
  return html`<div class="stack">${list.map((x, i) => { const h = head(x, i), id = h.id ?? i, is = open === id;
    return html`<div key=${h.key ?? id} class=${cx('card', is && 'open', h.off && 'isoff', over === i && 'over')} onDragOver=${(e) => { if (from.current !== null && !fixed(x)) { e.preventDefault(); setOver(i); } }} onDragLeave=${() => setOver(null)} onDrop=${(e) => { e.preventDefault(); setOver(null); if (from.current !== null && from.current !== i) { setOpen(null); onMove(from.current, i); } from.current = null; }}>
      <div class="ch">${!fixed(x) && onMove ? html`<span class="grip" draggable="true" title="Drag to move" onDragStart=${(e) => { from.current = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); }} onDragEnd=${() => { from.current = null; setOver(null); }}><${Icon} n="grip" s=${16} /></span>` : html`<span class="grip none"></span>`}
        <button type="button" class="cn" aria-expanded=${is} onClick=${() => setOpen(is ? null : id)}>${h.pic ? html`<img src=${h.pic} alt="" loading="lazy" />` : h.icon && html`<span class="ci"><${Icon} n=${h.icon} /></span>`}<span><b>${h.name}</b>${h.sub && html`<small>${h.sub}</small>`}</span></button>
        <div class="ct">${tools(x, i)}</div></div>
      ${is && html`<div class="cb">${children(x, i)}</div>`}</div>`; })}</div>`;
}
export function List({ value, onChange, o, path }) {
  const list = value ?? [], [open, setOpen] = useState(null), aim = useContext(Aim);
  const hit = aim && path && aim.startsWith(`${path}.`) ? +aim.slice(path.length + 1).split('.')[0] : null, seen = useRef(null);
  if (hit !== null && seen.current !== aim) { seen.current = aim; if (open !== hit) setOpen(hit); }
  return html`<${Stack} list=${list} open=${open} setOpen=${setOpen} onMove=${(a, b) => onChange(move(list, a, b))} head=${(x, i) => ({ name: short(o.name?.(x) || `${i + 1}`, 60), pic: o.pic?.(x) })}
    tools=${(x, i) => html`<${IconB} n="up" label="Move up" disabled=${!i} onClick=${() => { setOpen(null); onChange(move(list, i, i - 1)); }} /><${IconB} n="down" label="Move down" disabled=${i === list.length - 1} onClick=${() => { setOpen(null); onChange(move(list, i, i + 1)); }} /><${IconB} n="copy" label="Duplicate" disabled=${list.length >= (o.max ?? 99)} onClick=${() => onChange([...list.slice(0, i + 1), copy(x), ...list.slice(i + 1)])} /><${IconB} n="bin" label="Remove" disabled=${list.length <= (o.min ?? 0)} onClick=${() => { setOpen(null); onChange(list.filter((_, k) => k !== i)); }} />`}>
    ${(x, i) => html`<${Form} of=${o.of} value=${x} path=${`${path}.${i}`} onChange=${(v) => onChange(list.map((y, k) => (k === i ? v : y)))} />`}<//>
    ${list.length < (o.max ?? 99) && html`<button type="button" class="add" onClick=${() => { onChange([...list, copy(o.start)]); setOpen(list.length); }}><${Icon} n="plus" s=${15} /> ${o.add ?? 'Add'}</button>`}`;
}
function Table({ value, onChange, path }) {
  const { head, rows } = value, set = (h, r) => onChange({ ...value, head: h, rows: r });
  return html`<div class="tblw"><table class="tble"><thead><tr>${head.map((c, i) => html`<th key=${i}><${Rich} multi value=${c} path=${`${path ? `${path}.` : ''}head.${i}`} onChange=${(v) => set(head.map((x, k) => (k === i ? v : x)), rows)} /><${IconB} n="bin" label="Remove this column" disabled=${head.length < 2} onClick=${() => set(head.filter((_, k) => k !== i), rows.map((r) => r.filter((_, k) => k !== i)))} /></th>`)}<th></th></tr></thead>
    <tbody>${rows.map((r, j) => html`<tr key=${j}>${r.map((c, i) => html`<td key=${i}><${Rich} multi value=${c} path=${`${path ? `${path}.` : ''}rows.${j}.${i}`} onChange=${(v) => set(head, rows.map((x, k) => (k === j ? x.map((y, m) => (m === i ? v : y)) : x)))} /></td>`)}<td class="tt"><${IconB} n="up" label="Move up" disabled=${!j} onClick=${() => set(head, move(rows, j, j - 1))} /><${IconB} n="bin" label="Remove this row" disabled=${rows.length < 2} onClick=${() => set(head, rows.filter((_, k) => k !== j))} /></td></tr>`)}</tbody></table>
    <div class="row"><button type="button" class="add" onClick=${() => set(head, [...rows, head.map(() => '')])}><${Icon} n="plus" s=${15} /> Add a row</button><button type="button" class="add" onClick=${() => set([...head, ''], rows.map((r) => [...r, '']))}><${Icon} n="plus" s=${15} /> Add a column</button></div></div>`;
}
/** the four older landing pages: one long list of parts */
const ATOM = { h: ['Heading', 'text'], p: ['Text', 'text'], x: ['Text', 'text'], q: ['Question', 'text'], label: ['Form label', 'line'], quote: ['Quote', 'text'], ul: ['List', 'items'], a: ['Button', 'a'], img: ['Picture', 'img'], field: ['Form field', 'field'], table: ['Table', ''] };
function Atoms({ value = [], onChange, path }) {
  const set = (i, v) => onChange(value.map((x, k) => (k === i ? v : x)));
  return html`<div class="atoms">${value.map((x, i) => { const [n, ty] = ATOM[x.t] ?? [x.t, '']; const p = `${path}.${i}`; return html`<div class=${cx('atom', x.t === 'h' && 'ah')} key=${i}><div class="ah0"><small>${n}${x.t === 'h' ? ` ${x.l}` : ''}</small><span><${IconB} n="up" label="Move up" disabled=${!i} onClick=${() => onChange(move(value, i, i - 1))} /><${IconB} n="down" label="Move down" disabled=${i === value.length - 1} onClick=${() => onChange(move(value, i, i + 1))} /><${IconB} n="copy" label="Duplicate" onClick=${() => onChange([...value.slice(0, i + 1), copy(x), ...value.slice(i + 1)])} /><${IconB} n="bin" label="Remove" onClick=${() => onChange(value.filter((_, k) => k !== i))} /></span></div>
    ${ty === 'text' || ty === 'line' ? html`<${Field} type=${ty} value=${x.h} path=${`${p}.h`} onChange=${(h) => set(i, { ...x, h })} />` : ty === 'items' ? html`<${Field} type="lines" value=${x.items} path=${`${p}.items`} onChange=${(items) => set(i, { ...x, items })} />` : ty === 'a' ? html`<${Form} of=${[['h', 'Text', 'line'], ['href', 'Opens', 'link']]} value=${x} path=${p} onChange=${(v) => set(i, v)} />`
      : ty === 'img' ? html`<${Img} value=${x} path=${p} onChange=${(v) => set(i, { ...x, ...v })} />` : ty === 'field' ? html`<${Form} of=${[['ph', 'Hint in the field', 'str'], ['req', 'Must be filled in', 'bool'], ['opts', 'Choices', 'strs', { when: (y) => y.ty === 'select' }]]} value=${x} path=${p} onChange=${(v) => set(i, v)} />` : null}</div>`; })}</div>`;
}
function Posts({ value = [], onChange, o }) {
  const all = allPosts().filter((p) => !p.hide);
  return html`<label class="check"><input type="checkbox" checked=${!value.length} onChange=${(e) => onChange(e.target.checked ? [] : all.slice(0, o.max).map((p) => p.key))} /><span>Always the newest posts</span></label>
    ${value.length > 0 && html`<div class="strs">${value.map((s, i) => html`<select key=${i} value=${s} onChange=${(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))}>${all.map((p) => html`<option value=${p.key}>${words(p.title)}</option>`)}</select>`)}</div>`}`;
}
