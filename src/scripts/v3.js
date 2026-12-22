/* v3 interactions: reveals, staggered cards, the scroll presenter, parallax collages, hero composition. */
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const once = (els, fn, opts = { threshold: .2 }) => {
  if (reduced || !('IntersectionObserver' in window)) { els.forEach(fn); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), opts);
  els.forEach((el) => io.observe(el));
};

/* pictures wipe or rise in; panels lift in */
/* (a fully clipped element never counts as visible, so each picture is watched through its container) */
{
  const els = $$('[data-reveal], [data-panel]');
  const box = new Map(els.map((el) => [el.parentElement, el]));
  once([...box.keys()], (p) => els.filter((el) => el.parentElement === p).forEach((el) => el.classList.add('in')), { threshold: .12 });
}

/* cards arrive one after another, by their position in the row */
$$('[data-cards]').forEach((g) => {
  const kids = [...g.children];
  once(kids, (el) => {
    const row = kids.filter((k) => Math.abs(k.offsetTop - el.offsetTop) < 8);
    el.style.setProperty('--d', String(row.indexOf(el)));
    el.classList.add('in');
    setTimeout(() => el.style.removeProperty('--d'), 1600);
  }, { threshold: .12 });
});

/* presenter: he steps in, each point pops up in a speech bubble as it scrolls in,
   and his arm aims at whichever revealed bubble is nearest the middle of the screen */
$$('[data-presenter]').forEach((sec) => {
  const guide = sec.querySelector('.pres-guide');
  const svg = guide.querySelector('svg');
  const bubbles = $$('.pres-bubbles li', sec);
  once([guide], () => guide.classList.add('on'), { threshold: .05 });
  if (reduced) { bubbles.forEach((b) => b.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -28% 0px', threshold: .4 });
  bubbles.forEach((b) => io.observe(b));
  let raf = 0, hovered = null;
  bubbles.forEach((b) => { b.addEventListener('pointerenter', () => { hovered = b; aim(); }); b.addEventListener('pointerleave', () => { hovered = null; aim(); }); });
  const aim = () => {
    raf = 0;
    const g = svg.getBoundingClientRect(); if (g.bottom < 0 || g.top > innerHeight) return;
    const mid = innerHeight / 2; let best = hovered, bd = 1e9;
    if (!best) for (const b of bubbles) { if (!b.classList.contains('in')) continue; const r = b.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = b; } }
    if (!best) return;
    const r = best.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
    const left = bx < g.left + g.width / 2;
    const sx = g.left + (left ? 75 : 145) / 220 * g.width, sy = g.top + 166 / 400 * g.height;
    const tx = left ? r.right : r.left;
    let deg = Math.atan2(-(tx - sx), by - sy) * 180 / Math.PI;
    deg = left ? Math.min(160, Math.max(35, deg)) : Math.max(-160, Math.min(-35, deg));
    guide.dataset.point = left ? 'l' : 'r'; guide.style.setProperty('--aim', deg.toFixed(1) + 'deg');
    bubbles.forEach((b) => b.classList.toggle('focus', b === best));
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(aim); }, { passive: true });
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(aim); });
});

/* ring: the PNGs pop in the middle, then the points pop round them one after another */
once($$('[data-ring]'), (el) => el.classList.add('in'), { threshold: .25 });

/* collages drift apart a little as they pass (desktop pointers only) */
if (!reduced && matchMedia('(min-width: 861px)').matches) {
  const cs = $$('[data-collage]');
  let raf = 0;
  const draw = () => {
    raf = 0;
    cs.forEach((c) => {
      const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      const b = c.querySelector('.c-b.in'); if (b) b.style.transform = `translateY(${(p * 40).toFixed(1)}px)`;
      const chip = c.querySelector('.c-chip'); if (chip) chip.style.translate = `0 ${(p * -60).toFixed(1)}px`;
    });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
}

/* hero composition: layers follow the pointer at different depths */
if (!reduced && matchMedia('(hover: hover)').matches) {
  $$('[data-comp]').forEach((comp) => {
    const layers = $$('[data-depth]', comp);
    comp.closest('section')?.addEventListener('pointermove', (e) => {
      const r = comp.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      layers.forEach((l) => { const d = +l.dataset.depth; l.style.translate = `${(x * d).toFixed(1)}px ${(y * d).toFixed(1)}px`; });
    });
  });
}

/* home hero: the four slide labels arrive one at a time in a card that zooms in and types the words out,
   holds while its slide shows, then fades for the next. The tab buttons stay (as slim progress pills) for control. */
import { iconFor, svg } from '../lib/icons';
{
  const tabs = $$('.hero-tabs [data-go]');
  if (tabs.length) {
    const box = document.createElement('div');
    box.className = 'hero-type'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<span class="ht-ic"></span><span class="ht-t"><b></b><i class="ht-caret"></i></span><span class="ht-n"></span>';
    tabs[0].parentElement.before(box);
    const ic = box.querySelector('.ht-ic'), out = box.querySelector('.ht-t b'), num = box.querySelector('.ht-n');
    let timer = 0, shown = -1;
    const label = (t) => t.querySelector('span').textContent.trim();
    const show = (i) => {
      if (i === shown) return; shown = i; clearTimeout(timer);
      box.classList.remove('in'); box.classList.add('out');
      timer = setTimeout(() => {
        const txt = label(tabs[i]);
        ic.innerHTML = svg(iconFor(txt, 'spark')); num.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(tabs.length).padStart(2, '0');
        out.textContent = ''; box.classList.remove('out'); void box.offsetWidth; box.classList.add('in', 'typing');
        if (reduced) { out.textContent = txt; box.classList.remove('typing'); return; }
        let k = 0;
        const step = () => { out.textContent = txt.slice(0, ++k); if (k < txt.length) timer = setTimeout(step, 55 + Math.random() * 45); else box.classList.remove('typing'); };
        timer = setTimeout(step, 380);
      }, shown === i && box.classList.contains('in') ? 0 : 420);
    };
    const current = () => tabs.findIndex((t) => t.getAttribute('aria-pressed') === 'true');
    new MutationObserver(() => show(Math.max(0, current()))).observe(tabs[0].parentElement, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
    show(Math.max(0, current()));
  }
}

/* home burn section: the points slide in one after another */
once($$('.burn-copy'), (el) => el.classList.add('in'), { threshold: .3 });


/* table cards on touch screens: a tap turns the pages, another tap turns them back */
if (matchMedia('(hover: none)').matches) $$('.tcards article.flip').forEach((a) => a.addEventListener('click', () => a.classList.toggle('open')));


/* topic scenes: loop only while on screen */
{
  const live = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? live.add(e.target) : live.delete(e.target))), { threshold: .2 });
  $$('[data-scene]').forEach((el) => io.observe(el));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  $$('[data-scene="serp"]').forEach(async (el) => {
    const q = el.dataset.q || '', out = el.querySelector('.sb-q');
    if (reduced) { out.textContent = q; el.classList.add('loaded', 'climb'); return; }
    for (;;) {
      if (!live.has(el)) { await wait(500); continue; }
      el.classList.remove('loaded', 'climb'); out.textContent = '';
      await wait(500);
      for (let k = 1; k <= q.length; k++) { out.textContent = q.slice(0, k); await wait(70 + Math.random() * 60); }
      await wait(350); el.classList.add('loaded');
      await wait(1100); el.classList.add('climb');
      await wait(3600);
    }
  });
  const jiggle = () => $$('[data-scene] .scn-bars i, [data-scene] .ch-plot > i').forEach((b) => { if (live.has(b.closest('[data-scene]'))) b.style.setProperty('--h', Math.round(30 + Math.random() * 68) + '%'); });
  if (!reduced) setInterval(jiggle, 1300);
}


/* hero badge chips: each pops in, then its words type out, one chip after another */
{
  const chips = $$('.phero .chips li');
  if (chips.length && !reduced) {
    const parts = chips.map((li) => { const t = li.querySelector('span:last-child'); return { li, t, html: t.innerHTML, text: t.textContent }; });
    parts.forEach((p) => { p.li.style.minWidth = p.li.offsetWidth + 'px'; p.li.classList.add('chip-wait'); p.t.textContent = ''; });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      await wait(900);
      for (const p of parts) {
        p.li.classList.remove('chip-wait'); p.li.classList.add('chip-in', 'chip-typing');
        await wait(220);
        for (let k = 1; k <= p.text.length; k++) { p.t.textContent = p.text.slice(0, k); await wait(32 + Math.random() * 30); }
        p.t.innerHTML = p.html; p.li.classList.remove('chip-typing'); p.li.style.minWidth = '';
        await wait(120);
      }
    })();
  }
}


/* bar diagrams grow when they scroll in */
once($$('[data-hbars]'), (el) => el.classList.add('in'), { threshold: .2 });
