/** Text editing: one-line and multi-line fields, and the article editor. The saved form is the same small set of
 *  blocks the website has always used (paragraph, heading, list, quote, table, picture, button). */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ask, cx, html, Icon, words } from './util.js';
import { LinkInput, pickImage } from './media.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), att = (s = '') => esc(String(s)).replace(/"/g, '&quot;');
const TAG = { B: 'strong', STRONG: 'strong', I: 'em', EM: 'em' };
/** only bold, italic, links and line breaks survive; everything else keeps its words */
export function inline(node) {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) { out += esc(n.data.replace(/\u00a0/g, ' ')); continue; } if (n.nodeType !== 1) continue;
    if (n.tagName === 'BR') { out += '<br>'; continue; }
    const inner = inline(n), t = TAG[n.tagName];
    if (t) out += inner.trim() ? `<${t}>${inner}</${t}>` : inner;
    else if (n.tagName === 'A' && n.getAttribute('href')) out += `<a href="${att(n.getAttribute('href'))}"${n.target ? ` target="${att(n.target)}"` : ''}${n.rel ? ` rel="${att(n.rel)}"` : ''}>${inner}</a>`;
    else out += (/^(DIV|P)$/.test(n.tagName) && out && inner ? '<br>' : '') + inner;
  }
  return out;
}
const tidy = (h) => h.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '');

/* ---------- blocks <-> page ---------- */
export const toHtml = (b = []) => b.map((x) => {
  if (x.t === 'h') return `<h${x.l}${x.id ? ` data-id="${att(x.id)}"` : ''}${x.href !== undefined ? ` data-href="${att(x.href)}"` : ''}>${x.h}</h${x.l}>`;
  if (x.t === 'p') return `<p>${x.h || '<br>'}</p>`;
  if (x.t === 'x') return `<p data-t="x"${x.c !== undefined ? ` data-c="${att(x.c)}"` : ''}>${x.h}</p>`;
  if (x.t === 'a') return `<p data-t="a" data-href="${att(x.href)}">${x.h}</p>`;
  if (x.t === 'ul') return `<${x.o ? 'ol' : 'ul'}>${x.items.map((i) => `<li>${i}</li>`).join('')}</${x.o ? 'ol' : 'ul'}>`;
  if (x.t === 'quote') return `<blockquote>${x.h}</blockquote>`;
  if (x.t === 'table') return `<table><tbody>${x.rows.map((r, i) => `<tr>${r.map((c) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
  if (x.t === 'img') return `<figure contenteditable="false" data-img="${att(JSON.stringify(x))}"><img src="${att(x.u)}" alt=""></figure>`;
  return `<div contenteditable="false" class="raw" data-raw="${att(JSON.stringify(x))}">${esc(words(x.h ?? x.label ?? x.ph ?? x.t))}</div>`;
}).join('');
const BLOCK = /^(P|DIV|H[1-6]|UL|OL|BLOCKQUOTE|TABLE|FIGURE)$/;
export function fromHtml(root) {
  const out = []; let loose = '';
  const flush = () => { const h = tidy(loose); loose = ''; if (h) out.push({ t: 'p', h }); };
  for (const n of root.childNodes) {
    if (n.nodeType === 3 || (n.nodeType === 1 && !BLOCK.test(n.tagName))) { const d = document.createElement('i'); d.append(n.cloneNode(true)); loose += inline(d); continue; }
    if (n.nodeType !== 1) continue; flush();
    const d = n.dataset, h = tidy(inline(n));
    if (d.raw) out.push(JSON.parse(d.raw));
    else if (d.img) out.push(JSON.parse(d.img));
    else if (/^H/.test(n.tagName)) { if (h) out.push({ t: 'h', l: +n.tagName[1], ...(d.id ? { id: d.id } : {}), h, ...(d.href !== undefined ? { href: d.href } : {}) }); }
    else if (/^[UO]L$/.test(n.tagName)) { const items = [...n.querySelectorAll('li')].map((li) => { const c = li.cloneNode(true); c.querySelectorAll('ul,ol').forEach((x) => x.remove()); return tidy(inline(c)); }).filter(Boolean); if (items.length) out.push({ t: 'ul', ...(n.tagName === 'OL' ? { o: true } : {}), items }); }
    else if (n.tagName === 'BLOCKQUOTE') { if (h) out.push({ t: 'quote', h }); }
    else if (n.tagName === 'TABLE') out.push({ t: 'table', rows: [...n.rows].map((r) => [...r.cells].map((c) => tidy(inline(c)))) });
    else if ([...n.children].some((c) => BLOCK.test(c.tagName))) out.push(...fromHtml(n));
    else if (d.t === 'a') { if (h) out.push({ t: 'a', h, href: d.href }); }
    else if (h) out.push(d.t === 'x' ? { t: 'x', h, ...(d.c !== undefined ? { c: d.c } : {}) } : { t: 'p', h });
  }
  flush(); return out;
}

/* ---------- tools ---------- */
const run = (cmd, v) => document.execCommand(cmd, false, v);
const at = (sel) => { const n = getSelection().anchorNode; return (n?.nodeType === 1 ? n : n?.parentElement)?.closest(sel); };
const LinkBox = ({ close, href = '' }) => { const [v, set] = useState(href); return html`<form onSubmit=${(e) => { e.preventDefault(); close(v.trim()); }}><h2>Link</h2><${LinkInput} value=${v} onChange=${set} autofocus /><div class="end">${href && html`<button type="button" class="b red" onClick=${() => close('')}>Remove link</button>`}<button type="button" class="b" onClick=${() => close()}>Cancel</button><button class="b gold">Use this link</button></div></form>`; };
async function link(after) {
  const s = getSelection(); if (!s.rangeCount) return; const range = s.getRangeAt(0).cloneRange(), old = at('a'), box = (old ?? range.startContainer.parentElement).closest('[contenteditable=true]');
  const href = await ask(LinkBox, { href: old?.getAttribute('href') }); if (href === undefined || !box) return;
  box.focus(); s.removeAllRanges(); s.addRange(range); if (old) { const r = document.createRange(); r.selectNodeContents(old); s.removeAllRanges(); s.addRange(r); }
  if (!href) run('unlink'); else if (s.isCollapsed) run('insertHTML', `<a href="${att(href)}">${esc(href)}</a>`); else run('createLink', href);
  after();
}
const T = ({ label, on, children, act }) => html`<button type="button" class=${cx('tb', on && 'on')} title=${label} aria-label=${label} onMouseDown=${(e) => { e.preventDefault(); act(); }}>${children}</button>`;
const plainPaste = (e) => { e.preventDefault(); run('insertText', e.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' ')); };

export function Rich({ value = '', onChange, multi, path, onFocus }) {
  const el = useRef(), last = useRef(); const [on, setOn] = useState(false);
  useLayoutEffect(() => { if (value !== last.current) { el.current.innerHTML = value; last.current = value; } }, [value]);
  const read = () => { const v = tidy(inline(el.current)); last.current = v; onChange(v); };
  return html`<div class=${cx('rich', multi && 'multi')}>
    ${on && html`<div class="tools mini"><${T} label="Bold" act=${() => { run('bold'); read(); }}><b>B</b><//><${T} label="Italic" act=${() => { run('italic'); read(); }}><i>I</i><//><${T} label="Link" act=${() => link(read)}><${Icon} n="link" s=${15} /><//><${T} label="New line" act=${() => { run('insertLineBreak'); read(); }}>↵<//></div>`}
    <div class="in" ref=${el} contenteditable="true" role="textbox" data-path=${path} spellcheck onInput=${read} onPaste=${plainPaste} onFocus=${() => { setOn(true); onFocus?.(value); }} onBlur=${() => setOn(false)}
      onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); if (multi) { run('insertLineBreak'); read(); } } }}></div></div>`;
}

const ImgBox = ({ close, x }) => { const [alt, set] = useState(x.alt ?? ''); return html`<form onSubmit=${(e) => { e.preventDefault(); close({ ...x, alt }); }}><h2>Picture</h2><img class="big" src=${x.u} alt="" /><label class="f"><span>What the picture shows (for Google and screen readers)</span><input value=${alt} onInput=${(e) => set(e.target.value)} /></label><div class="end"><button type="button" class="b red" onClick=${() => close(null)}>Remove</button><button type="button" class="b" onClick=${async () => { const i = await pickImage(); if (i) close({ ...x, ...i, alt: alt || i.alt }); }}>Other picture</button><button class="b gold">Done</button></div></form>`; };
const ButtonBox = ({ close, h = '', href = '' }) => { const [t, setT] = useState(h), [l, setL] = useState(href); return html`<form onSubmit=${(e) => { e.preventDefault(); close({ h: t, href: l }); }}><h2>Button</h2><label class="f"><span>Text</span><input value=${t} required onInput=${(e) => setT(e.target.value)} /></label><label class="f"><span>Opens</span><${LinkInput} value=${l} onChange=${setL} /></label><div class="end"><button type="button" class="b" onClick=${() => close()}>Cancel</button><button class="b gold">Done</button></div></form>`; };

export function Doc({ value = [], onChange, path, tall, onFocus }) {
  const el = useRef(), last = useRef(), spot = useRef(); const [now, setNow] = useState('');
  useLayoutEffect(() => { const v = JSON.stringify(value); if (v !== last.current) { el.current.innerHTML = toHtml(value) || '<p><br></p>'; last.current = v; } }, [value]);
  const read = () => { const v = fromHtml(el.current); last.current = JSON.stringify(v); onChange(v); };
  const where = () => { const s = getSelection(); if (s.rangeCount && el.current?.contains(s.anchorNode)) { spot.current = s.getRangeAt(0).cloneRange(); const b = at('h1,h2,h3,h4,h5,h6,blockquote,li,td,th,p'); setNow(b ? b.tagName : 'P'); } };
  const back = () => { el.current.focus(); const s = getSelection(); if (spot.current) { s.removeAllRanges(); s.addRange(spot.current); } };
  const does = (f) => () => { f(); read(); where(); };
  /** after the block the cursor is in */
  const add = (h) => { back(); let b = getSelection().anchorNode; while (b && b.parentNode !== el.current) b = b.parentNode; const d = document.createElement('div'); d.innerHTML = h; const n = [...d.childNodes]; if (b) b.after(...n); else el.current.append(...n); if (n.at(-1).nodeType === 1 && n.at(-1).contentEditable === 'false') n.at(-1).after(Object.assign(document.createElement('p'), { innerHTML: '<br>' })); read(); };
  const table = (what) => { const c = at('td,th'), t = c?.closest('table'); if (!t) return; const i = c.cellIndex, r = c.parentElement.rowIndex;
    if (what === '+r') { const n = t.insertRow(r + 1); for (let k = 0; k < t.rows[0].cells.length; k++) n.insertCell().innerHTML = '<br>'; }
    if (what === '+c') [...t.rows].forEach((x, k) => { const n = document.createElement(k ? 'td' : 'th'); n.innerHTML = '<br>'; x.cells[i].after(n); });
    if (what === '-r' && t.rows.length > 1) t.deleteRow(r); if (what === '-c' && t.rows[0].cells.length > 1) [...t.rows].forEach((x) => x.deleteCell(i)); read(); };
  const click = async (e) => {
    const f = e.target.closest('figure[data-img]'), b = e.target.closest('p[data-t=a]');
    if (f) { const x = await ask(ImgBox, { x: JSON.parse(f.dataset.img) }); if (x === undefined) return; if (x) f.outerHTML = toHtml([x]); else f.remove(); read(); }
    else if (b) { const x = await ask(ButtonBox, { h: words(b.innerHTML), href: b.dataset.href }); if (!x) return; b.dataset.href = x.href; b.textContent = x.h; read(); }
  };
  const paste = (e) => { const h = e.clipboardData.getData('text/html'); e.preventDefault(); if (!h) return run('insertHTML', e.clipboardData.getData('text/plain').split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')); const d = new DOMParser().parseFromString(h, 'text/html'); d.querySelectorAll('style,script,meta,title,img').forEach((x) => x.remove()); d.querySelectorAll('h1').forEach((x) => { const y = d.createElement('h2'); y.append(...x.childNodes); x.replaceWith(y); }); run('insertHTML', toHtml(fromHtml(d.body))); read(); };
  const style = /^H[1-6]$/.test(now) ? now : now === 'BLOCKQUOTE' ? now : 'P';
  return html`<div class=${cx('doc', tall && 'tall')}>
    <div class="tools">
      <select value=${style} aria-label="Style" onChange=${(e) => { back(); run('formatBlock', `<${e.target.value}>`); read(); where(); }}><option value="P">Text</option><option value="H2">Heading 2</option><option value="H3">Heading 3</option><option value="H4">Heading 4</option>${/^H[156]$/.test(style) && html`<option value=${style}>Heading ${style[1]}</option>`}<option value="BLOCKQUOTE">Quote</option></select>
      <${T} label="Bold" act=${does(() => run('bold'))}><b>B</b><//><${T} label="Italic" act=${does(() => run('italic'))}><i>I</i><//><${T} label="Link" act=${() => link(read)}><${Icon} n="link" s=${16} /><//>
      <${T} label="Bullet list" act=${does(() => run('insertUnorderedList'))}>•≡<//><${T} label="Numbered list" act=${does(() => run('insertOrderedList'))}>1≡<//>
      <${T} label="Picture" act=${async () => { where(); const i = await pickImage(); if (i) add(toHtml([{ t: 'img', ...i }])); }}><${Icon} n="image" s=${16} /><//>
      <${T} label="Button" act=${async () => { where(); const x = await ask(ButtonBox); if (x) add(toHtml([{ t: 'a', h: esc(x.h), href: x.href }])); }}>Button<//>
      <${T} label="Table" act=${() => { where(); add(toHtml([{ t: 'table', rows: [['Heading', 'Heading'], ['Text', 'Text'], ['Text', 'Text']] }])); }}><${Icon} n="grid" s=${16} /><//>
      ${/^T[DH]$/.test(now) && html`<span class="tsep"></span><${T} label="Add a row" act=${() => table('+r')}>+ row<//><${T} label="Add a column" act=${() => table('+c')}>+ column<//><${T} label="Remove this row" act=${() => table('-r')}>− row<//><${T} label="Remove this column" act=${() => table('-c')}>− column<//>`}
      <span class="tsep"></span><${T} label="Undo" act=${does(() => run('undo'))}><${Icon} n="undo" s=${16} /><//>
    </div>
    <div class="in prose" ref=${el} contenteditable="true" role="textbox" aria-multiline="true" data-path=${path} spellcheck onInput=${read} onKeyUp=${where} onMouseUp=${where} onClick=${click} onPaste=${paste}
      onFocus=${() => { run('defaultParagraphSeparator', 'p'); const f = value.find((x) => x.h); if (f) onFocus?.(f.h); }}></div></div>`;
}
