/** Where the run ends: marbles drop into the footer, settle in a pile and scatter from the pointer. */
export function marbles(canvas) {
  const ctx = canvas.getContext('2d'), box = canvas.parentElement;
  const sprite = new Image(); sprite.src = '/art/ball.webp';
  const TINTS = [null, null, '#ffffff', '#fbcfe8', '#c084fc', null, '#f9a8d4'];
  let W = 0, H = 0, floor = 0, d = 1, balls = [], tinted = [], live = false, started = false, raf = 0;
  const mouse = { x: -999, y: -999, vx: 0, vy: 0 };

  const tint = (c) => {
    const o = document.createElement('canvas'); o.width = o.height = 200; const x = o.getContext('2d');
    if (c) { x.filter = 'grayscale(1) brightness(1.25)'; }
    x.drawImage(sprite, 0, 0, 200, 200); x.filter = 'none';
    if (c) { x.globalCompositeOperation = 'multiply'; x.fillStyle = c; x.fillRect(0, 0, 200, 200); x.globalCompositeOperation = 'destination-in'; x.drawImage(sprite, 0, 0, 200, 200); }
    return o;
  };
  const size = () => { d = Math.min(devicePixelRatio || 1, 1.5); W = box.clientWidth; H = box.clientHeight; floor = H - 72; canvas.width = W * d; canvas.height = H * d; };
  const fill = () => {
    const n = W < 700 ? 20 : 38;
    balls = Array.from({ length: n }, (_, i) => { const r = (W < 700 ? 13 : 20) + Math.random() ** 2 * (W < 700 ? 24 : 46); return { x: r + Math.random() * (W - 2 * r), y: -r - i * 46 - Math.random() * 90, vx: (Math.random() - .5) * 2, vy: 0, r, a: Math.random() * 6, k: i % TINTS.length }; });
  };
  const step = () => {
    for (const b of balls) {
      b.vy += .42; b.x += b.vx; b.y += b.vy; b.vx *= .992;
      const dx = b.x - mouse.x, dy = b.y - mouse.y, m = Math.hypot(dx, dy), R = b.r + 46;
      if (m < R && m > 0) { const f = (R - m) / R; b.vx += (dx / m) * f * 3 + mouse.vx * .05; b.vy += (dy / m) * f * 3 + mouse.vy * .05; }
      if (b.x < b.r) { b.x = b.r; b.vx *= -.45; } if (b.x > W - b.r) { b.x = W - b.r; b.vx *= -.45; }
      if (b.y > floor - b.r) { b.y = floor - b.r; b.vy *= -.34; b.vx *= .965; if (Math.abs(b.vy) < .7) b.vy = 0; }
      b.a += b.vx / b.r;
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r; if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const q = Math.hypot(dx, dy) || .01; if (q >= min) continue;
      const nx = dx / q, ny = dy / q, o = (min - q) / 2, ma = a.r * a.r, mb = b.r * b.r, t = ma + mb;
      a.x -= nx * o * 2 * mb / t; a.y -= ny * o * 2 * mb / t; b.x += nx * o * 2 * ma / t; b.y += ny * o * 2 * ma / t;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv > 0) continue; const im = -1.25 * rv / t;
      a.vx -= im * mb * nx; a.vy -= im * mb * ny; b.vx += im * ma * nx; b.vy += im * ma * ny;
    }
  };
  const draw = () => {
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    for (const b of balls) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.a) * .35); ctx.drawImage(tinted[b.k], -b.r, -b.r, b.r * 2, b.r * 2); ctx.restore(); }
  };
  const loop = () => { if (!live) return; step(); draw(); mouse.vx *= .8; mouse.vy *= .8; raf = requestAnimationFrame(loop); };

  sprite.decode().then(() => {
    tinted = TINTS.map(tint); size();
    addEventListener('resize', () => { const w = W; size(); if (Math.abs(w - W) > 80 && started) fill(); });
    box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; mouse.vx = x - mouse.x; mouse.vy = y - mouse.y; if (Math.abs(mouse.vx) > 200) mouse.vx = 0; if (Math.abs(mouse.vy) > 200) mouse.vy = 0; mouse.x = x; mouse.y = y; });
    box.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !started) { started = true; size(); fill(); } if (on && !live) { live = true; cancelAnimationFrame(raf); loop(); } else if (!on) live = false; }, { threshold: .15 }).observe(box);
  }).catch(() => {});
}
