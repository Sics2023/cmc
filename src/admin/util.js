import { html } from 'htm/preact';
import { useEffect, useState } from 'preact/hooks';
export { html };
export const cx = (...a) => a.filter(Boolean).join(' ');
export const copy = (x) => (x === undefined ? undefined : structuredClone(x));
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const box = document.createElement('div');
/** words only, for lists and searching */
export const words = (h = '') => { box.innerHTML = String(h).replace(/<br\s*\/?>/gi, ' '); return box.textContent.replace(/\s+/g, ' ').trim(); };
export const key = (s) => String(s ?? '').replace(/\s+/g, '').toLowerCase();
export const slugify = (s) => words(s).normalize('NFKD').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-$/, '');
export const short = (s, n = 60) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
export const move = (list, from, to) => { const l = [...list]; const [x] = l.splice(from, 1); l.splice(to, 0, x); return l; };

/* ---------- server ---------- */
export class ServerError extends Error { constructor(m, status, data) { super(m); this.status = status; this.data = data; } }
export async function api(path, body, { method, raw } = {}) {
  let r; try { r = await fetch(`/api/admin/${path}`, { method: method ?? (body === undefined ? 'GET' : 'POST'), headers: { 'x-site-admin': '1', ...(raw ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) }); }
  catch { throw new ServerError('No connection to the website. Please check the internet and try again.', 0); }
  if (!r.headers.get('content-type')?.includes('json')) throw new ServerError('The dashboard’s server is not running.', 404);
  const j = await r.json(); if (!r.ok) throw new ServerError(j.error ?? 'Something went wrong.', r.status, j); return j;
}

/* ---------- address bar: #/pages, #/page/about … ---------- */
export const go = (to) => { location.hash = `#/${to}`; };
export const useRoute = () => { const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')); const [r, set] = useState(read); useEffect(() => { const f = () => { set(read()); document.querySelector('.main')?.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return r; };

/* ---------- messages and windows ---------- */
const bus = (init) => { let v = init; const subs = new Set(); return { get: () => v, set: (x) => { v = x; subs.forEach((f) => f({})); }, use: () => { const [, f] = useState(); useEffect(() => { subs.add(f); return () => subs.delete(f); }, []); return v; } }; };
export const toasts = bus([]), windows = bus([]);
export const toast = (text, { bad, action, go: run } = {}) => { const id = Math.random(); toasts.set([...toasts.get(), { id, text, bad, action, run }].slice(-3)); setTimeout(() => toasts.set(toasts.get().filter((t) => t.id !== id)), bad ? 9000 : 4500); };
/** opens a window and waits for its answer */
export const ask = (Body, props = {}) => new Promise((done) => { const id = Math.random(); const close = (v) => { windows.set(windows.get().filter((w) => w.id !== id)); done(v); }; windows.set([...windows.get(), { id, Body, props, close }]); });
export const confirm = (title, text, yes = 'Yes', bad) => ask(({ close }) => html`<h2>${title}</h2><p class="soft">${text}</p><div class="end"><button class="b" onClick=${() => close(false)}>Cancel</button><button class=${cx('b', bad ? 'red' : 'gold')} onClick=${() => close(true)}>${yes}</button></div>`);

/* ---------- icons ---------- */
const P = {
  inbox: 'M4 5h16v14H4zM4 14h5l1 2h4l1-2h5', home: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10', page: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', pen: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12l2-1-1-3-2 .3-1.500-1.500.300-2-3-1-1.300 2h-1l-1.300-2-3 1 .300 2L6 7.300 4 7 3 10l2 2-2 2 1 3 2-.300 1.500 1.500-.300 2 3 1 1.300-2h1l1.300 2 3-1-.300-2L18 16.700l2 .300 1-3z',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2', plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', menu: 'M4 7h16M4 12h16M4 17h16', out: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', copy: 'M8 8h12v12H8zM4 16V4h12', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', off: 'M3 3l18 18M10 5.300A10 10 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.700M6 7.500A18 18 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4-.900', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', check: 'M4 12l5 5L20 6', warn: 'M12 4l9 16H3zM12 10v4M12 17h.01', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', desk: 'M3 5h18v11H3zM8 20h8M12 16v4', phone: 'M7 3h10v18H7zM11 18h2', again: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6', undo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3', cursor: 'M5 3l14 8-6 2-2 6z', upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};
export const Icon = ({ n, s = 18 }) => html`<svg viewBox="0 0 24 24" width=${s} height=${s} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[n] ?? P.page} /></svg>`;
export const IconB = ({ n, label, ...p }) => html`<button type="button" class="ib" title=${label} aria-label=${label} ...${p}><${Icon} n=${n} s=${17} /></button>`;

export const when = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const ago = (d) => { const m = Math.round((Date.now() - new Date(d)) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 1440 ? `${Math.round(m / 60)} hour${m < 90 ? '' : 's'} ago` : when(d); };
