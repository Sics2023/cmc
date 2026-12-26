import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { trivision } from './trivision.js';
import { footviz } from './footviz.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hover = matchMedia('(hover: hover)').matches;
const wide = matchMedia('(min-width: 861px)');

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: .11, anchors: { offset: -100 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const lock = (on) => (on ? lenis?.stop() : lenis?.start());

/* ---------- page change: slats ---------- */
const curtain = $('.curtain'), slats = $$('.curtain i');
gsap.set(slats, { transformPerspective: 900 });
const idle = () => { sessionStorage.removeItem('cmc-slats'); root.classList.remove('arriving'); curtain.classList.remove('on'); };
if (root.classList.contains('arriving')) {
  sessionStorage.removeItem('cmc-slats');
  gsap.fromTo(slats, { rotateY: 0 }, { rotateY: -90, duration: .7, stagger: .035, ease: 'power3.inOut', onComplete: idle });
}
addEventListener('pageshow', (e) => { if (e.persisted) idle(); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || reduced || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || a.target === '_blank' || a.hasAttribute('data-zoom')) return;
  const u = new URL(a.href);
  if (u.origin !== location.origin || u.protocol !== location.protocol || (u.pathname === location.pathname && u.hash)) return;
  e.preventDefault();
  sessionStorage.setItem('cmc-slats', '1'); curtain.classList.add('on');
  gsap.fromTo(slats, { rotateY: 90 }, { rotateY: 0, duration: .55, stagger: .028, ease: 'power3.inOut', onComplete: () => { location.href = a.href; } });
});

/* ---------- navigation ---------- */
const nav = $('[data-nav]');
{
  const links = $('.nav-links'), marble = $('.nav-marble'), chev = $('.nav-chev'), sub = $('.nav-links .sub'), cap = $('.nav-cap');
  const items = $$('.nav-links a'), here = items.find((a) => a.getAttribute('aria-current')) || null;
  const pos = { x: 0 };
  const roll = (a, fast) => {
    if (!a) return;
    const x = a.offsetLeft + a.parentElement.offsetLeft * (a.offsetParent === links ? 0 : 1) + a.offsetWidth / 2 - 7;
    gsap.to(pos, { x, duration: fast ? 0 : .8, ease: 'power3.out', overwrite: true, onUpdate: () => { marble.style.transform = `translateX(${pos.x}px) rotate(${pos.x * 8.2}deg)`; } });
  };
  const park = here || items[0];
  const dim = () => { marble.style.opacity = here ? '1' : '0'; }; dim(); marble.style.transition = 'opacity .3s';
  document.fonts.ready.then(() => roll(park, true));
  addEventListener('resize', () => roll(park, true));
  items.forEach((a) => { ['pointerenter', 'focus'].forEach((ev) => a.addEventListener(ev, () => { marble.style.opacity = '1'; roll(a); })); });
  links.addEventListener('pointerleave', () => { roll(park); dim(); });

  const mega = (on) => { nav.classList.toggle('open', on); chev.setAttribute('aria-expanded', String(on)); $('#mega').inert = !on; };
  $('#mega').inert = true;
  let t;
  if (hover) {
    sub.addEventListener('pointerenter', () => { clearTimeout(t); mega(true); });
    items.forEach((a) => { if (!sub.contains(a)) a.addEventListener('pointerenter', () => { t = setTimeout(() => mega(false), 120); }); });
    cap.addEventListener('pointerleave', () => { t = setTimeout(() => mega(false), 220); });
    cap.addEventListener('pointerenter', () => clearTimeout(t));
  }
  chev.addEventListener('click', () => mega(!nav.classList.contains('open')));
  nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) mega(false); });

  const ball = $('.nav-ball'), sheet = $('#sheet');
  const toggle = (on) => { sheet.classList.toggle('on', on); sheet.inert = !on; ball.setAttribute('aria-expanded', String(on)); lock(on); document.body.style.overflow = on ? 'hidden' : ''; };
  ball.addEventListener('click', () => toggle(!sheet.classList.contains('on')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { mega(false); if (sheet.classList.contains('on')) { toggle(false); ball.focus(); } } });

  let last = 0;
  addEventListener('scroll', () => {
    const y = scrollY; if (Math.abs(y - last) < 6) return;
    nav.classList.toggle('slim', y > 260 && y > last); nav.style.setProperty('--roll', `${y * .35}deg`); last = y;
  }, { passive: true });
}

/* ---------- text reveals ---------- */
const splitWords = (el, cls = 'w') => {
  const out = [];
  const walk = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.data.split(/(\s+)/).forEach((p) => {
          if (!p) return; if (/^\s+$/.test(p)) return f.append(' ');
          const w = document.createElement('span'); w.className = cls;
          if (cls === 'w') { const i = document.createElement('span'); i.textContent = p; w.append(i); out.push(i); } else { w.textContent = p; out.push(w); }
          f.append(w);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
    }
  };
  walk(el); return out;
};
if (!reduced) {
  $$('[data-words], [data-chars], [data-hero-title]').forEach((el) => {
    const hero = !el.hasAttribute('data-words');
    const w = splitWords(el); el.classList.add('in');
    gsap.from(w, { yPercent: 118, rotate: hero ? 6 : 4, transformOrigin: '0 100%', duration: hero ? 1.25 : 1, stagger: { amount: Math.min(.55, w.length * .05) }, ease: 'power4.out', delay: hero ? .25 : 0, scrollTrigger: hero ? undefined : { trigger: el, start: 'top 90%' }, onComplete: () => gsap.set(w, { clearProps: 'willChange' }) });
  });
  $$('[data-fill]').forEach((el) => {
    const w = splitWords(el, 'fw');
    gsap.fromTo(w, { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: .5 } });
  });
  $$('.lede, .copy, .run > li, .chips li, .btn, .info > div').forEach((el) => {
    if (el.closest('.phero, .hero, .pop, .slides, .quotes, .burn-in, .sheet, .art-body, .legal, .steps, .cmp, .tcards')) return;
    gsap.from(el, { y: 34, autoAlpha: 0, duration: .9, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: el, start: 'top 93%' } });
  });
  $$('.phero-c > *:not(h1), .phero-form, .phero-strip').forEach((el, i) => gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, delay: .55 + i * .08, ease: 'power3.out', clearProps: 'all' }));
}

/* ---------- parallax sets + slat image reveals ---------- */
if (!reduced) {
  $$('[data-parallax] img').forEach((im) => gsap.fromTo(im, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: im.closest('section') || im, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('[data-phero] .stage').forEach((st) => {
    gsap.from(st, { scale: .86, rotate: -4, autoAlpha: 0, duration: 1.4, delay: .3, ease: 'power3.out', clearProps: 'opacity,visibility' });
    gsap.to(st, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: st.closest('section'), start: 'top top', end: 'bottom top', scrub: true } });
    if (st.dataset.stage === 'tilt' && hover) {
      const f = $('.stage-frame', st), hero = st.closest('section');
      hero.addEventListener('pointermove', (e) => { const r = st.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; f.style.transform = `perspective(900px) rotateY(${x * 16}deg) rotateX(${-y * 12}deg)`; });
      hero.addEventListener('pointerleave', () => { f.style.transform = ''; });
    }
  });
  $$('[data-slats]').forEach((el) => {
    const n = el.clientWidth > 700 ? 10 : 6; const f = document.createDocumentFragment(); const bars = [];
    for (let i = 0; i < n; i++) { const b = document.createElement('i'); b.className = 'slat'; b.style.left = `${(100 / n) * i}%`; b.style.width = `calc(${100 / n}% + 1px)`; f.append(b); bars.push(b); }
    el.append(f);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 84%' }, onComplete: () => bars.forEach((b) => b.remove()) });
    tl.to(bars, { scaleX: 0, duration: .9, stagger: .06, ease: 'power3.inOut' });
    const im = $('img', el); if (im) tl.from(im, { scale: 1.22, duration: 1.6, ease: 'power3.out', clearProps: 'transform' }, .1);
  });
  $$('[data-roll]').forEach((b) => gsap.fromTo(b, { rotate: -160, x: 0 }, { rotate: 420, x: () => b.parentElement.clientWidth - b.clientWidth, ease: 'none', scrollTrigger: { trigger: b.closest('section'), start: 'top 70%', end: 'bottom 60%', scrub: .6 } }));
}

/* ---------- home ---------- */
const hero = $('[data-hero]'); if (hero) trivision(hero, reduced);

const count = (el) => {
  const m = el.textContent.match(/[\d.]+/); if (!m || reduced) return;
  const end = parseFloat(m[0]), dec = (m[0].split('.')[1] || '').length, full = el.innerHTML, o = { v: 0 };
  gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { el.innerHTML = full.replace(m[0], o.v.toFixed(dec)); }, onComplete: () => { el.innerHTML = full; } });
};
$$('[data-count]').forEach(count);

const graph = $('[data-graph]');
if (graph) {
  const p = $(':scope > path', graph), done = $('clipPath rect', graph), ball = $('.t-ball'), L = p.getTotalLength(), box = graph.parentElement, o = { v: 1 };
  const put = () => {
    const pt = p.getPointAtLength(L * o.v), s = graph.getBoundingClientRect(), b = box.getBoundingClientRect();
    const x = s.left - b.left + (pt.x / 600) * s.width, y = s.top - b.top + (pt.y / 260) * s.height;
    done.setAttribute('width', String(pt.x));
    ball.style.transform = `translate(${Math.min(x, s.width - 34) - 22}px, ${y - 45}px) rotate(${x * 1.6}deg)`;
  };
  if (reduced) put();
  else { gsap.fromTo(o, { v: 0 }, { v: 1, ease: 'none', onUpdate: put, scrollTrigger: { trigger: box, start: 'top 75%', end: 'bottom 70%', scrub: .7 } }); o.v = 0; put(); }
  addEventListener('resize', put);
}
if (!reduced) {
  const rise = $('[data-rise]'); if (rise) gsap.from(rise, { yPercent: 26, ease: 'none', scrollTrigger: { trigger: rise.parentElement, start: 'top bottom', end: 'center center', scrub: .5 } });
  const grow = $('[data-grow]');
  if (grow) {
    gsap.fromTo(grow, { clipPath: 'inset(12% 9% 12% 9% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: grow, start: 'top 90%', end: 'top 8%', scrub: true } });
    gsap.fromTo($(':scope > img', grow), { scale: 1.25, yPercent: -8 }, { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: grow, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.from($$('.burn-in li', grow), { x: () => innerWidth * .5, autoAlpha: 0, stagger: .14, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: $('.burn-in ul', grow), start: 'top 92%' } });
    gsap.from($$('.burn-in li img', grow), { rotate: 900, stagger: .14, duration: 1.5, ease: 'power3.out', scrollTrigger: { trigger: $('.burn-in ul', grow), start: 'top 92%' } });
  }
}

/* expertise: cards slide sideways as the page scrolls; the marble rolls along the track beneath */
const exp = $('[data-exp]');
if (exp) {
  const rail = $('.exp-rail', exp), row = $('.exp-row', exp), cards = $$('.exp-p', exp), ball = $('.exp-ball', exp), svg = $('.exp-track', exp), [bg, fg] = $$('path', svg), done = $('clipPath rect', svg), count = $('.exp-count b', exp);
  let W = 1, pts = [];
  const build = () => {
    W = row.scrollWidth; svg.setAttribute('viewBox', `0 0 ${W} 110`);
    let d = 'M0 60'; const step = W / cards.length, S = 60; pts = [{ x: 0, y: 60 }];
    cards.forEach((_, i) => {
      const x = i * step, y1 = i % 2 ? 20 : 96, y2 = i % 2 ? 96 : 20;
      for (let k = 1; k <= S; k++) { const t = k / S, u = 1 - t; pts.push({ x: x + step * (.9 * u * u * t + 2.1 * u * t * t + t * t * t), y: 60 * u * u * u + 3 * u * u * t * y1 + 3 * u * t * t * y2 + 60 * t * t * t }); } // the same curve, worked out instead of measured
      d += ` C ${x + step * .3} ${i % 2 ? 20 : 96}, ${x + step * .7} ${i % 2 ? 96 : 20}, ${x + step} 60`;
    });
    bg.setAttribute('d', d); fg.setAttribute('d', d);
  };
  const place = (p) => {
    const sr = svg.getBoundingClientRect(), rr = rail.getBoundingClientRect(), r = ball.offsetWidth;
    const sx = rr.width * (.12 + .76 * p); const target = ((sx - (sr.left - rr.left)) / sr.width) * W;
    let i = pts.findIndex((q) => q.x >= target); if (i < 0) i = pts.length - 1;
    const y = sr.top - rr.top + (pts[i]?.y || 60) * (sr.height / 110);
    ball.style.transform = `translate(${sx - r / 2}px, ${y - r + 4}px) rotate(${target * .9}deg)`;
    done.setAttribute('width', String(target));
    if (count) count.textContent = String(Math.min(cards.length, 1 + Math.floor(p * cards.length * .999))).padStart(2, '0');
  };
  build();
  const mm2 = gsap.matchMedia();
  mm2.add('(min-width: 801px) and (prefers-reduced-motion: no-preference)', () => {
    const dist = () => Math.max(0, row.scrollWidth - innerWidth);
    const st = gsap.to(row, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: exp, start: 'top top', end: () => '+=' + dist() * 1.1, pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1, onRefresh: (self) => { build(); place(self.progress); } }, onUpdate() { place(this.progress()); } });
    place(0);
    gsap.from(cards, { y: 80, autoAlpha: 0, rotate: (i) => (i % 2 ? 3 : -3), stagger: .08, duration: 1, ease: 'power3.out', clearProps: 'opacity,visibility,rotate', scrollTrigger: { trigger: exp, start: 'top 70%' } });
    cards.forEach((c) => gsap.fromTo($('.exp-img img', c), { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: st, start: 'left right', end: 'right left', scrub: true } }));
    return () => { row.style.transform = ''; };
  });
  addEventListener('resize', build);
}

/* achievements: three frames turning in depth */
const wins = $('[data-wins]');
if (wins) {
  const f = $$('figure', wins); let i = 0;
  const show = (k) => { i = (k + f.length) % f.length; f.forEach((x, j) => { x.classList.toggle('on', j === i); x.classList.toggle('prev', j === (i + f.length - 1) % f.length); }); };
  $('[data-prev]', wins).addEventListener('click', () => show(i - 1)); $('[data-next]', wins).addEventListener('click', () => show(i + 1)); show(0);
  if (!reduced) { let t; new IntersectionObserver(([e]) => { clearInterval(t); if (e.isIntersecting) t = setInterval(() => { if (!wins.matches(':hover, :focus-within')) show(i + 1); }, 4500); }).observe(wins); }
}

/* case studies: cards on an arc, dragged like a drum */
const arcBox = $('[data-arc]');
/* with reduced motion the cards lie flat in a row you can scroll, so none is ever parked behind the curve */
if (arcBox && reduced) {
  const arc = $('.arc', arcBox); arc.classList.add('flat');
  const by = (d) => { const c = $('.case', arc); arc.scrollBy({ left: d * (c.offsetWidth + 22), behavior: 'auto' }); };
  $('[data-prev]', arcBox).addEventListener('click', () => by(-1)); $('[data-next]', arcBox).addEventListener('click', () => by(1));
  arc.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); } });
}
if (arcBox && !reduced) {
  const arc = $('.arc', arcBox), cards = $$('.case', arc), n = cards.length; const s = { x: 0, to: 0 }; let drag = null, on = false;
  const draw = () => {
    const w = cards[0].offsetWidth + 22;
    cards.forEach((c, i) => {
      let d = ((i - s.x) % n + n) % n; if (d > n / 2) d -= n; const a = Math.abs(d);
      c.style.transform = `translate3d(${d * w * (1 - a * .035)}px, ${a * a * 9}px, ${-a * a * 46}px) rotateY(${d * -13}deg) rotateZ(${d * 1.6}deg)`;
      c.style.visibility = a > 3.2 ? 'hidden' : 'visible'; c.style.zIndex = String(20 - Math.round(a));
    });
  };
  draw(); addEventListener('resize', draw);
  gsap.ticker.add(() => { if (!on || Math.abs(s.to - s.x) < .0004) return; s.x += (s.to - s.x) * (reduced ? 1 : .1); draw(); });
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(arc);
  const step = (d) => { s.to = Math.round(s.to) + d; };
  arc.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, s: s.to, t: performance.now() }; });
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6 && !arc.hasPointerCapture?.(e.pointerId)) { try { arc.setPointerCapture(e.pointerId); } catch {} } s.to = drag.s - (dx / cards[0].offsetWidth) * 1.1; });
  const up = (e) => { if (!drag) return; const v = (e.clientX - drag.x) / Math.max(60, performance.now() - drag.t); s.to = Math.round(s.to - v * .9); drag = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('[data-prev]', arcBox).addEventListener('click', () => step(-1)); $('[data-next]', arcBox).addEventListener('click', () => step(1));
  arc.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  if (!reduced) setInterval(() => { if (on && !drag && !document.hidden && !arcBox.matches(':hover, :focus-within')) step(1); }, 3600);
  if (!reduced) gsap.from(s, { x: -2.4, duration: 1.8, ease: 'power3.out', onUpdate: draw, scrollTrigger: { trigger: arc, start: 'top 80%' } });
}

/* testimonials */
$$('[data-quotes]').forEach((q) => {
  const b = $$('.quotes-n button', q), t = $$('blockquote', q);
  let cur = 0;
  const show = (i) => { cur = i; b.forEach((y, j) => y.setAttribute('aria-pressed', String(i === j))); t.forEach((y, j) => y.classList.toggle('on', i === j)); };
  b.forEach((x, i) => x.addEventListener('click', () => show(i)));
  let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(q);
  if (!reduced) setInterval(() => { if (seen && !document.hidden && !q.matches(':hover, :focus-within')) show((cur + 1) % b.length); }, 6500);
});

/* logo rows lean into the scroll direction */
if (!reduced) $$('[data-mq]').forEach((m) => {
  const dir = +m.dataset.mq; let x = 0, v = 0, on = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(m);
  gsap.ticker.add((_, dt) => { if (!on) return; const w = m.firstElementChild.offsetWidth; v += ((lenis?.velocity || 0) - v) * .08; x += dir * (dt * .05 + Math.abs(v) * .22) * (v < -.5 ? -1 : 1); x = ((x % w) - w) % w; m.style.transform = `translate3d(${x}px,0,0)`; });
});

/* ---------- inner pages ---------- */
const mm = gsap.matchMedia();
if (!reduced) {
  mm.add('(min-width: 861px)', () => {
    $$('[data-hscroll]').forEach((s) => {
      const row = $('[data-row]', s), pin = $('.slides-pin', s); const dist = () => Math.max(0, row.scrollWidth - innerWidth);
      if (dist() < 40) return;
      gsap.to(row, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: () => (pin.offsetHeight > innerHeight ? 'bottom bottom' : 'center center'), end: () => '+=' + dist(), pin: s, scrub: .5, invalidateOnRefresh: true, anticipatePin: 1 } });
    });
  });
  $$('.chat li').forEach((l) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: l, start: 'top 84%' } });
    tl.from($('.ask', l), { scale: .5, autoAlpha: 0, rotate: -5, duration: .7, ease: 'back.out(1.5)' }).from($('.ans', l), { scale: .6, autoAlpha: 0, rotate: 4, duration: .75, ease: 'back.out(1.3)' }, .4);
  });
  // grids marked data-cards are revealed by v3.js; animating them here too kept their cards hidden for seconds
  $$('.cards-grid:not([data-cards])').forEach((g) => $$('.card', g).forEach((c, i) => gsap.from(c, { y: 90, rotateX: -16, autoAlpha: 0, transformPerspective: 1200, transformOrigin: '50% 0', duration: 1, delay: (i % 3) * .08, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: c, start: 'top 94%' } })));
  $$('.rows li, .cities li').forEach((r) => gsap.from(r, { y: 40, autoAlpha: 0, duration: .8, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: r, start: 'top 95%' } }));
  $$('.gal-row').forEach((g) => gsap.from(g.children, { x: 220, rotate: 5, autoAlpha: 0, stagger: { amount: .5 }, duration: 1.1, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: g, start: 'top 88%' } }));
}

/* roadmap: the marble rolls down as each step is reached */
$$('[data-steps]').forEach((ol) => {
  const wrap = ol.parentElement, ball = $('.steps-ball', wrap), items = $$('li', ol);
  if (reduced) { ol.style.setProperty('--run', '1'); ball.hidden = true; items.forEach((l) => l.classList.add('on')); return; }
  ol.style.setProperty('--run', '0');
  const go = (p) => {
    const h = ol.offsetHeight - 30; const y = 8 + p * h;
    ball.style.transform = `translate(0, ${y - 17}px) rotate(${p * 900}deg)`; ol.style.setProperty('--run', String(p));
    items.forEach((l) => l.classList.toggle('on', l.offsetTop + 26 <= y + 4));
  };
  go(0);
  ScrollTrigger.create({ trigger: ol, start: 'top 70%', end: 'bottom 60%', scrub: .6, onUpdate: (s) => go(s.progress) });
  items.forEach((l) => gsap.from($('.steps-card', l), { x: 70, autoAlpha: 0, duration: .9, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: l, start: 'top 88%' } }));
  gsap.fromTo($('.road-img img', ol.closest('.road')), { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: ol, start: 'top bottom', end: 'bottom top', scrub: true } });
});

if (!reduced) {
  /* compare rows: claim slides in, the link draws, the reason answers */
  $$('.cmp li').forEach((l) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: l, start: 'top 90%' } });
    tl.from($('.cmp-a', l), { x: -60, autoAlpha: 0, duration: .7, ease: 'power3.out', clearProps: 'all' })
      .from($('.cmp-a img', l), { rotate: -90, scale: .4, duration: .8, ease: 'back.out(1.6)', clearProps: 'all' }, 0)
      .from($('.cmp-link', l), { scaleX: 0, duration: .5, ease: 'power2.out', clearProps: 'all' }, .3)
      .from($(':scope > p', l), { x: 50, autoAlpha: 0, duration: .7, ease: 'power3.out', clearProps: 'all' }, .45);
  });
  /* table cards: dealt onto the page like playing cards */
  $$('[data-deal]').forEach((g) => gsap.from($$(':scope > article', g), { y: 140, rotate: (i) => (i % 2 ? 7 : -7), scale: .86, autoAlpha: 0, duration: 1, stagger: .09, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: g, start: 'top 85%' } }));
  /* doubts: bubbles pop up around the person, one after another */
  $$('[data-bubbles]').forEach((r) => {
    gsap.from($('.talk-img', r), { clipPath: 'inset(50% 50% 50% 50% round 999px)', duration: 1.2, ease: 'power3.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: r, start: 'top 80%' } });
    gsap.from($$('.doubts li', r), { scale: 0, autoAlpha: 0, duration: .75, stagger: .32, delay: .5, ease: 'back.out(1.8)', clearProps: 'all', scrollTrigger: { trigger: r, start: 'top 80%' } });
  });
  /* definition hub: the photo opens, then each point arrives from its side */
  $$('[data-hub]').forEach((h) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 75%' } });
    tl.from($('.hub-img', h), { scale: .5, rotate: -20, autoAlpha: 0, duration: 1, ease: 'back.out(1.4)', clearProps: 'all' });
    $$('li', h).forEach((l, k) => {
      const col = getComputedStyle(l).gridColumnStart, side = col === '1' ? -1 : col === '3' ? 1 : 0;
      tl.from(l, { x: side * 90, y: side ? 0 : (k ? 60 : -60), scale: .8, autoAlpha: 0, duration: .7, ease: 'back.out(1.5)', clearProps: 'all' }, .55 + k * .28);
    });
  });
  /* statement thumbnails and about photos drift gently */
  $$('.state .thumb img, .about .thumb img, .phero-card img').forEach((im) => gsap.fromTo(im, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: im.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } }));
}

/* card rows on phones: swipe or let them play */
if (!reduced) $$('[data-row]').forEach((row) => {
  let vis = false; new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(row);
  setInterval(() => {
    if (wide.matches || !vis || document.hidden || row.matches(':hover, :focus-within')) return;
    const w = row.firstElementChild.offsetWidth + 18;
    row.scrollTo({ left: row.scrollLeft + w >= row.scrollWidth - row.clientWidth + 4 ? 0 : row.scrollLeft + w, behavior: 'smooth' });
  }, 3800);
});

/* home: the guide robot walks down its rail in step with the scroll and points at headings level with it.
   Every value eases continuously (position, leg swing, arm), so nothing snaps or restarts. */
{
  const rail = $('[data-bot]');
  if (rail && !reduced && matchMedia('(min-width: 1100px)').matches) {
    const bot = $('.bot', rail), q = (c) => $(c, bot);
    const legL = q('.bot-leg-l'), legR = q('.bot-leg-r'), arm = q('.bot-arm-point'), back = q('.bot-arm-back'), torso = q('.bot-torso'), head = q('.bot-head');
    const marks = $$('main section h2, main .trustbar').filter((h) => !h.closest('.hero'));
    const H = () => bot.offsetHeight || 140;
    let y = null, phase = 0, swing = 0, point = 0;
    const tick = () => {
      const top = 96, bottom = innerHeight - H() - 96;
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const target = top + (bottom - top) * Math.min(1, Math.max(0, scrollY / max));
      if (y === null) y = target;
      const dy = (target - y) * .1; y += dy;
      const speed = Math.min(1, Math.abs(dy) / 2.5);
      swing += (speed - swing) * .12;
      phase += Math.min(.35, Math.abs(dy) * .12);
      const s = Math.sin(phase) * 26 * swing;
      legL.style.transform = `rotate(${s}deg)`; legR.style.transform = `rotate(${-s}deg)`;
      torso.style.transform = `translateY(${-Math.abs(Math.cos(phase)) * 3 * swing}px)`;
      const cy = y + H() * .4; let near = false;
      if (swing < .3) for (const h of marks) { const r = h.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && Math.abs(r.top + r.height / 2 - cy) < 150) { near = true; break; } }
      point += ((near ? 1 : 0) - point) * .07;
      arm.style.transform = `rotate(${point * 118 + s * .7 * (1 - point)}deg)`;
      back.style.transform = `rotate(${-s * .7}deg)`;
      head.style.transform = `rotate(${-8 * point}deg)`;
      bot.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    };
    gsap.ticker.add(tick);
    setTimeout(() => bot.classList.add('on'), 600);
  }
}

/* code-drawn mockups: settle in and draw their data when they arrive */
{
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
  $$('[data-mk]').forEach((m) => (reduced ? m.classList.add('in') : io.observe(m)));
}

/* drag to scroll + lightbox */
$$('[data-drag]').forEach((g) => {
  let d = null, moved = false;
  g.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; d = { x: e.clientX, l: g.scrollLeft }; moved = false; });
  addEventListener('pointermove', (e) => { if (!d) return; const x = e.clientX - d.x; if (Math.abs(x) > 5) moved = true; g.scrollLeft = d.l - x; });
  addEventListener('pointerup', () => { d = null; });
  g.addEventListener('dragstart', (e) => e.preventDefault());
  if (!reduced && g.scrollWidth > g.clientWidth + 40) {
    const kids = [...g.children]; kids.forEach((k) => { const c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; g.append(c); });
    let vis = false, acc = 0; new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(g);
    const half = () => g.scrollWidth / 2;
    gsap.ticker.add((_, dt) => {
      if (!vis || d || document.hidden || g.matches(':hover, :focus-within')) return;
      acc += dt * .045; const px = Math.floor(acc); acc -= px; g.scrollLeft += px;
      if (g.scrollLeft >= half()) g.scrollLeft -= half();
    });
  }
  g.addEventListener('click', (e) => {
    const a = e.target.closest('[data-zoom]'); if (!a) return; e.preventDefault(); if (moved) return;
    const z = document.createElement('div'); z.className = 'zoom'; z.tabIndex = -1; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true');
    const im = new Image(); im.src = a.href; im.alt = $('img', a).alt; z.append(im); document.body.append(z); z.focus(); lock(true);
    const close = () => { z.remove(); lock(false); a.focus(); removeEventListener('keydown', key); }; const key = (k) => { if (k.key === 'Escape') close(); };
    z.addEventListener('click', close); addEventListener('keydown', key);
  });
});

/* blog search */
const find = $('.find input');
if (find) find.addEventListener('input', () => { const q = find.value.trim().toLowerCase(); $$('.blog .post').forEach((p) => { p.hidden = !!q && !p.dataset.search.includes(q); }); ScrollTrigger.refresh(); });
const asked = new URLSearchParams(location.search).get('s'); if (find && asked) { find.value = asked; find.dispatchEvent(new Event('input')); }

/* ---------- popups ---------- */
const show = (id) => { const d = document.getElementById(id); if (d && !d.open) { d.showModal(); lock(true); } };
$$('dialog.pop').forEach((d) => { d.addEventListener('close', () => lock(false)); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.pop-x')) d.close(); }); });
$$('[data-pop]').forEach((b) => b.addEventListener('click', () => show(b.dataset.pop)));
if (hover) document.addEventListener('mouseout', (e) => { if (e.relatedTarget || e.clientY > 0 || sessionStorage.getItem('cmc-wait') || performance.now() < 15000) return; sessionStorage.setItem('cmc-wait', '1'); show('wait'); });

/* ---------- forms ---------- */
$$('[data-form]').forEach((f) => f.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('.form-msg', f), data = Object.fromEntries(new FormData(f)), url = f.dataset.endpoint;
  // the website's own server keeps the enquiry for the dashboard; on hosting without it, the form works as below
  const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: data, page: location.pathname, ms: Math.round(performance.now()) }) }).catch(() => null);
  const own = r?.headers.get('content-type')?.includes('json') ? await r.json().catch(() => null) : null;
  if (own?.ok && !url) { msg.textContent = 'Thank you! Your message has been sent.'; f.reset(); return; }
  if (r?.status === 429 || (r?.status === 400 && own)) { msg.textContent = own.error; return; }
  if (url) {
    msg.textContent = 'Sending…';
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...data, page: location.pathname }) });
      if (!r.ok) throw new Error(String(r.status));
      msg.textContent = 'Thank you! Your message has been sent.'; f.reset();
    } catch { msg.textContent = 'That did not send. Please try again, or use Talk With Us.'; }
    return;
  }
  const body = Object.entries(data).filter(([, v]) => v).map(([k, v]) => `${k.replace(/&amp;/g, '&')}: ${v}`).join('\n');
  location.href = `mailto:${f.dataset.to}?subject=${encodeURIComponent('Website enquiry')}&body=${encodeURIComponent(body)}`;
  msg.textContent = 'Your email app is opening with your message ready to send.';
}));

/* ---------- footer ---------- */
const foot = $('.foot-viz'); if (foot && !reduced) footviz(foot);

document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
wide.addEventListener('change', () => ScrollTrigger.refresh());
