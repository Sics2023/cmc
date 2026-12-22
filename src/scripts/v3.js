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

/* presenter: he steps in, then each point pops up in a speech bubble as it scrolls in, and he points at it */
$$('[data-presenter]').forEach((sec) => {
  const guide = sec.querySelector('.pres-guide');
  const bubbles = $$('.pres-bubbles li', sec);
  const narrow = matchMedia('(max-width: 820px)');
  once([guide], () => guide.classList.add('on'), { threshold: .05 });
  const point = (li) => { guide.dataset.point = narrow.matches ? 'r' : li.classList.contains('l') ? 'l' : 'r'; };
  if (reduced) { bubbles.forEach((b) => b.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); point(e.target); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -28% 0px', threshold: .4 });
  bubbles.forEach((b) => { io.observe(b); b.addEventListener('pointerenter', () => point(b)); });
});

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
