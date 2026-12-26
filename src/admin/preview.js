/** The real page beside the form. It follows every change, on a computer or phone screen; a click on it opens the right field. */
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { S, get, useStore, allPosts } from './state.js';
import { Aim, Spot } from './fields.js';
import { api, cx, go, html, Icon, IconB, key, toast, words } from './util.js';

const big = (u = '') => u.replace(/-s(\.\w+)$/, '$1');
/** where in a document the clicked words or picture come from */
export function locate(doc, { texts, img }) {
  const leaves = []; const walk = (v, p) => { if (typeof v === 'string') leaves.push([p, v]); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k); };
  walk(doc, '');
  if (img) return leaves.find(([p, v]) => /(^|\.)u$/.test(p) && big(v) === big(img))?.[0].replace(/\.?u$/, '');
  const T = leaves.filter(([p]) => !/(^|\.)(u|k|c|ty|slug|href|w|h_)$/.test(p) || /\.h$/.test(p)).map(([p, v]) => [p, key(words(v))]).filter(([, v]) => v.length > 1);
  for (const t of texts.map(key)) { const m = T.find(([, v]) => v === t); if (m) return m[0]; }
  for (const t of texts.map(key)) { const m = T.filter(([, v]) => v.length > 7 && (t.includes(v) || (t.length > 7 && v.includes(t)))).sort((a, b) => b[1].length - a[1].length)[0]; if (m) return m[0]; }
}

export function Preview({ path, docKey, onPick, onImgs, api: ref }) {
  useStore(); const box = useRef(), frames = [useRef(), useRef()], y = useRef(0), front = useRef(0), was = useRef(path);
  const [srcs, setSrcs] = useState(['', '']), [top, setTop] = useState(0), [phone, setPhone] = useState(false), [edit, setEdit] = useState(true), [size, setSize] = useState({ w: 0, h: 0 }), [err, setErr] = useState(''), [round, setRound] = useState(0), [id, setId] = useState('');
  const text = JSON.stringify(S.drafts), post = (m, i = front.current) => frames[i].current?.contentWindow?.postMessage({ cms: 1, ...m }, location.origin);
  if (ref) ref.current = { find: (m) => post({ type: 'find', ...m, img: m.img && big(m.img) }) };
  useEffect(() => {
    let off = false; const t = setTimeout(async () => {
      const docs = { ...S.drafts }, d = docKey && (docs[docKey] ?? S.saved[docKey]); if (d?.hide) docs[docKey] = { ...d, hide: undefined }; // drafts can be seen here
      try { const r = await api('preview', { docs }); if (off) return; setErr(''); setId(r.id); const b = 1 - front.current; setSrcs((s) => { const n = [...s]; n[b] = `${path}?preview=${r.id}#${Date.now()}`; return n; }); } catch (e) { if (!off) setErr(e.message); }
    }, srcs[0] || srcs[1] ? 550 : 0);
    return () => { off = true; clearTimeout(t); };
  }, [text, path, round, S.revs]);
  useEffect(() => { const on = (e) => {
    if (e.origin !== location.origin || !e.data?.cms) return; const m = e.data, i = frames.findIndex((f) => f.current?.contentWindow === e.source); if (i < 0) return;
    if (m.type === 'ready') { if (was.current !== m.path) { was.current = m.path; y.current = 0; } post({ type: 'scroll', y: y.current }, i); post({ type: 'mode', edit }, i); setTimeout(() => { front.current = i; setTop(i); onImgs?.(m.imgs); }, 90); }
    if (i !== front.current) return;
    if (m.type === 'scrolled') y.current = m.y; if (m.type === 'pick') onPick?.(m);
  }; addEventListener('message', on); return () => removeEventListener('message', on); });
  useEffect(() => { post({ type: 'mode', edit }); }, [edit, top]);
  useEffect(() => { const ro = new ResizeObserver(() => box.current && setSize({ w: box.current.clientWidth, h: box.current.clientHeight })); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const w = phone ? 390 : 1280, k = Math.min(1, (size.w - (phone ? 24 : 0)) / w) || 1, h = phone ? Math.min(844, (size.h - 24) / k) : size.h / k;
  return html`<div class="pv"><div class="pvt"><button type="button" class=${cx(!phone && 'on')} onClick=${() => setPhone(false)}><${Icon} n="desk" s=${15} /> Computer</button><button type="button" class=${cx(phone && 'on')} onClick=${() => setPhone(true)}><${Icon} n="phone" s=${15} /> Phone</button>
      <button type="button" class=${cx('ce', edit && 'on')} aria-pressed=${edit} title="On: click something on the page to edit it. Off: links work." onClick=${() => setEdit(!edit)}><${Icon} n="cursor" s=${15} /> Click to edit</button><span class="sp"></span>
      <${IconB} n="again" label="Load again" onClick=${() => setRound(round + 1)} />${id && html`<a class="ib" href=${`${path}?preview=${id}`} target="_blank" title="Open in a new tab, with animations" aria-label="Open in a new tab"><${Icon} n="open" s=${17} /></a>`}</div>
    <div class=${cx('pvb', phone && 'ph')} ref=${box}>${err && html`<p class="note bad">${err}</p>`}<div class="pvs" style=${{ width: `${w * k}px`, height: `${h * k}px` }}>${[0, 1].map((i) => html`<iframe key=${i} ref=${frames[i]} title="Preview of the page" src=${srcs[i] || undefined} style=${{ width: `${w}px`, height: `${h}px`, transform: `scale(${k})`, zIndex: top === i ? 2 : 1, opacity: top === i ? 1 : 0 }} />`)}</div></div></div>`;
}

/** form on the left, page on the right */
export function Split({ k, path, children, head, onDesign, onImgs }) {
  const [aim, setAim] = useState(null), [wide, setWide] = useState(false), ref = useRef(), form = useRef();
  const spot = useCallback((m) => ref.current?.find(m), []);
  const land = (p, n = 0) => { const all = [...(form.current?.querySelectorAll('[data-path]') ?? [])], el = all.filter((e) => p === e.dataset.path || p.startsWith(`${e.dataset.path}.`)).sort((a, b) => b.dataset.path.length - a.dataset.path.length)[0];
    const deep = el && (p === el.dataset.path || !/^secs\.\d+$/.test(el.dataset.path)); if (!deep && n < 12) return setTimeout(land, 50, p, n + 1); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 1500); };
  const pick = (m) => {
    setWide(false); const p = locate(get(k), m); if (p) { setAim(null); setTimeout(() => { setAim(p); setTimeout(land, 30, p); }); return; }
    if (m.img) return onDesign && (/^\/v2\//.test(m.img) || get('pics')[path]) ? onDesign(big(m.img)) : toast('This picture belongs to another part of the website.');
    const post = allPosts().find((x) => m.texts.some((t) => key(t) === key(words(x.title)))); if (post) return toast('This is a blog post.', { action: 'Open the post', go: () => go(`post/${post.key}`) });
    if (k !== 'site' && locate({ ...get('site') }, m)) return toast('This is part of the menu, footer or pop-ups.', { action: 'Open', go: () => go('site') });
    toast('This part is drawn by the design and has no text to edit.');
  };
  useEffect(() => setAim(null), [k]);
  return html`<${Spot.Provider} value=${spot}><${Aim.Provider} value=${aim}><div class=${cx('split', wide && 'showpv')}><div class="fm" ref=${form}>${head}${children}</div><${Preview} path=${path} docKey=${k} onPick=${pick} onImgs=${onImgs} api=${ref} /></div>
    <button type="button" class="b gold pvbtn" onClick=${() => setWide(!wide)}><${Icon} n=${wide ? 'pen' : 'eye'} /> ${wide ? 'Edit' : 'Preview'}</button><//><//>`;
}
