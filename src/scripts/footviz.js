/**
 * Footer visual: a live marketing chart along the bottom of the footer.
 * Bars rise and fall on their own and lift towards the pointer; a trend line rides the bar tops;
 * social reactions (likes, comments, shares, stars) float up like live notifications, more where you point.
 */
import { svg } from '../lib/icons';

export function footviz(root) {
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const layer = root.querySelector('.fv-react');
  let W = 0, H = 0, dpr = 1, px = -1e4, t0 = performance.now(), on = false, lastSpawn = 0;
  const size = () => { const r = root.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); new ResizeObserver(size).observe(root);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(frame); }).observe(root);
  const foot = root.closest('footer');
  foot.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); px = e.clientX - r.left; const now = performance.now(); if (now - lastSpawn > 260 && e.clientY > r.top - 80) { lastSpawn = now; spawn(px); } });
  foot.addEventListener('pointerleave', () => { px = -1e4; });
  foot.addEventListener('pointerdown', (e) => { const r = root.getBoundingClientRect(); for (let k = 0; k < 3; k++) setTimeout(() => spawn(e.clientX - r.left + (k - 1) * 30), k * 90); });

  const ICONS = ['heart', 'chat', 'star', 'megaphone', 'trend', 'eye'];
  const spawn = (x) => {
    if (!on || layer.childElementCount > 18) return;
    const el = document.createElement('span');
    el.className = 'fv-chip fv-' + (Math.random() * 3 | 0);
    el.innerHTML = svg(ICONS[Math.random() * ICONS.length | 0]) + (Math.random() < .5 ? '<b>+' + (1 + (Math.random() * 9 | 0)) + '</b>' : '');
    el.style.left = Math.max(10, Math.min(W - 60, x - 20)) + 'px';
    el.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px');
    layer.append(el); setTimeout(() => el.remove(), 3200);
  };
  setInterval(() => { if (on && !document.hidden) spawn(Math.random() * W); }, 900);

  const frame = (now) => {
    if (!on) return;
    const t = (now - t0) / 1000, n = Math.max(16, Math.round(W / 30)), gap = W / n, bw = Math.max(6, gap * .5), base = H - 6;
    ctx.clearRect(0, 0, W, H);
    // faint guide lines
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
    for (let k = 1; k <= 3; k++) { const y = base - (H * .8) * k / 3; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const tops = [];
    for (let i = 0; i < n; i++) {
      const x = gap * i + gap / 2;
      let v = .32 + .18 * Math.sin(t * .9 + i * .45) + .1 * Math.sin(t * 1.7 + i * .21) + .22 * (i / n);
      v += .38 * Math.exp(-((x - px) ** 2) / (2 * 110 * 110));
      const h = Math.max(8, Math.min(.92, v) * H * .82), y = base - h;
      const g = ctx.createLinearGradient(0, y, 0, base);
      const hue = i / n; g.addColorStop(0, hue < .5 ? 'rgba(244,114,182,.75)' : 'rgba(167,139,250,.75)'); g.addColorStop(1, 'rgba(56,189,248,.12)');
      ctx.fillStyle = g; const r = Math.min(bw / 2, 8);
      ctx.beginPath(); ctx.moveTo(x - bw / 2, base); ctx.lineTo(x - bw / 2, y + r); ctx.quadraticCurveTo(x - bw / 2, y, x - bw / 2 + r, y); ctx.lineTo(x + bw / 2 - r, y); ctx.quadraticCurveTo(x + bw / 2, y, x + bw / 2, y + r); ctx.lineTo(x + bw / 2, base); ctx.fill();
      tops.push([x, y - 14]);
    }
    // trend line over the bar tops
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); tops.forEach(([x, y], k) => { if (!k) ctx.moveTo(x, y); else { const [px0, py0] = tops[k - 1]; ctx.quadraticCurveTo(px0, py0, (px0 + x) / 2, (py0 + y) / 2); } }); ctx.stroke();
    const [ex, ey] = tops[tops.length - 1];
    const pulse = 6 + 4 * Math.sin(t * 4);
    ctx.fillStyle = 'rgba(244,114,182,.35)'; ctx.beginPath(); ctx.arc(ex, ey, pulse + 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fill();
    requestAnimationFrame(frame);
  };
}
