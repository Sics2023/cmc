/**
 * Trivision hero: the rotating-prism billboard, rebuilt in WebGL.
 * The picture is cut into upright square prisms. Each prism carries one strip of every slide on its
 * four faces, so four slides fit exactly, and turning the prisms changes the picture.
 */
import gsap from 'gsap';

const VERT = `#version 300 es
in vec2 aP; in float aF;
uniform float uX, uW, uAng, uS, uAsp, uU, uN, uLift;
uniform vec4 uCov; // cover-fit scale.xy, offset.xy
out vec2 vUv; out vec3 vN; flat out int vF; out float vEdge;
void main(){
  float a = aF * 1.5707963 - uAng, c = cos(a), s = sin(a);
  float x = c * aP.x + s * .5, z = -s * aP.x + c * .5;
  float X = uX + x * uW * uS, Z = (z * uS - .5) * uW - uLift, D = 3.2;
  vN = vec3(s, 0., c);
  float y = aP.y * 1.3;
  vUv = vec2((uU + aP.x + .5) / uN, .5 - y * .5) * uCov.xy + uCov.zw;
  vF = int(aF); vEdge = aP.x;
  gl_Position = vec4(X / uAsp, y, -Z * .2, (D - Z) / D);
}`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uT0, uT1, uT2, uT3; uniform float uTurn; uniform vec3 uB[4];
in vec2 vUv; in vec3 vN; flat in int vF; in float vEdge; out vec4 o;
void main(){
  vec2 uv = clamp(vUv, .002, .998);
  vec3 c = vF == 0 ? texture(uT0, uv).rgb : vF == 1 ? texture(uT1, uv).rgb : vF == 2 ? texture(uT2, uv).rgb : texture(uT3, uv).rgb;
  c = mix(uB[vF], c, smoothstep(-.02, .11, vUv.y));                             // backdrop colour above the set on tall screens
  float f = clamp(vN.z, 0., 1.);
  c *= mix(.34, 1., smoothstep(0., .96, f));
  c += pow(max(0., dot(vN, normalize(vec3(.42, 0., 1.)))), 70.) * .3 * uTurn;   // sheen while turning
  c *= 1. - smoothstep(.47, .5, abs(vEdge)) * (.05 + .3 * uTurn);               // hairline between prisms
  o = vec4(c, 1.);
}`;

export function trivision(root, reduced) {
  const slides = JSON.parse(root.dataset.slides);
  const canvas = root.querySelector('canvas');
  const tabs = [...root.querySelectorAll('[data-go]')];
  const pause = root.querySelector('.hero-pause'), counter = root.querySelector('.hero-count b');
  const fallback = root.querySelector('.hero-fallback');
  const count = slides.length;
  const DUR = 6;
  let turn = 0, visible = true, held = false, progress = { v: 0 }, clock;

  const paint = (i) => {
    root.style.setProperty('--h-fg', slides[i].fg); if (counter) counter.textContent = String(i + 1).padStart(2, '0');
    root.querySelectorAll('.ha-slide').forEach((el, k) => el.classList.toggle('on', k === i));
    tabs.forEach((t, k) => { t.setAttribute('aria-pressed', String(k === i)); t.style.setProperty('--p', k === i ? progress.v : 0); });
  };

  const gl = reduced || !canvas ? null : canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  let api = null;
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    const U = (n) => gl.getUniformLocation(pr, n);
    const u = Object.fromEntries(['uX', 'uW', 'uAng', 'uS', 'uAsp', 'uU', 'uN', 'uCov', 'uTurn', 'uLift'].map((n) => [n, U(n)]));
    const v = [];
    for (let f = 0; f < 4; f++) for (const [x, y] of [[-.5, -1], [.5, -1], [.5, 1], [-.5, -1], [.5, 1], [-.5, 1]]) v.push(x, y, f);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(pr, 'aP'), aF = gl.getAttribLocation(pr, 'aF');
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 12, 0);
    gl.enableVertexAttribArray(aF); gl.vertexAttribPointer(aF, 1, gl.FLOAT, false, 12, 8);
    gl.enable(gl.DEPTH_TEST);

    let N = 0, slats = [], asp = 1.6;
    const resize = () => {
      const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
      asp = r.width / r.height;
      const n = r.width < 700 ? 8 : r.width < 1100 ? 14 : 20;
      if (n !== N) { N = n; slats = Array.from({ length: N }, () => ({ rot: turn, wob: 0, vel: 0 })); }
      const ia = 16 / 9, focus = r.width < 800 ? .73 : .62;
      const z = asp < .8 ? 1.5 : 1;                                       // portrait: the set sits low, copy above it
      const sx = (asp < ia ? asp / ia : 1) * z, sy = (asp > ia ? ia / asp : 1) * z;
      gl.uniform4f(u.uCov, sx, sy, Math.min(1 - sx, Math.max(0, focus - sx / 2)), z > 1 ? 1 - sy - .02 : (1 - sy) / 2);
    };
    const tex = slides.map((s, i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      const c = parseInt(s.bg.slice(1), 16);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([c >> 16, (c >> 8) & 255, c & 255, 255]));
      gl.uniform1i(U('uT' + i), i);
      gl.uniform3f(U(`uB[${i}]`), (c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
      const im = new Image();
      const ready = new Promise((res) => {
        im.onload = () => {
          gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          res();
        };
        im.onerror = res; im.src = `/v2/${s.a}.webp`;
      });
      return ready;
    });
    resize(); new ResizeObserver(resize).observe(root);

    let mx = -9, lastX = 0, scroll = 0;
    if (matchMedia('(hover: hover)').matches) {
      root.addEventListener('pointermove', (e) => { const x = e.clientX / innerWidth; const dv = x - lastX; lastX = x; mx = x; slats.forEach((s, i) => { const d = Math.abs((i + .5) / N - x); if (d < .16) s.vel += dv * 9 * (1 - d / .16); }); });
      root.addEventListener('pointerleave', () => { mx = -9; });
    }
    const bg = [0, 0, 0];
    const frame = () => {
      if (!visible) return;
      const cur = slides[((Math.round(turn) % count) + count) % count];
      const c = parseInt(cur.bg.slice(1), 16);
      [c >> 16, (c >> 8) & 255, c & 255].forEach((q, i) => { bg[i] += (q / 255 * .28 - bg[i]) * .08; });
      gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uN, N);
      const w = 2 * asp / N; gl.uniform1f(u.uW, w);
      scroll += (Math.min(1, Math.max(0, scrollY / innerHeight)) - scroll) * .14;
      slats.forEach((s, i) => {
        s.vel += -s.wob * .055; s.vel *= .9; s.wob += s.vel * .2;
        const fan = scroll * (.5 + .5 * Math.sin(i * .9)) * .62;           // prisms fan open as the page leaves
        const ang = s.rot * Math.PI / 2 + Math.max(-.6, Math.min(.6, s.wob)) + fan;
        const off = Math.abs(Math.sin(2 * ang));
        gl.uniform1f(u.uX, -asp + w * (i + .5)); gl.uniform1f(u.uU, i); gl.uniform1f(u.uAng, ang);
        gl.uniform1f(u.uS, 1 / (Math.abs(Math.cos(ang)) + Math.abs(Math.sin(ang)))); // never touch a neighbour
        gl.uniform1f(u.uTurn, off); gl.uniform1f(u.uLift, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 24);
      });
    };
    api = {
      ready: tex[0], frame,
      turnTo(to, from) { slats.forEach((s, i) => gsap.to(s, { rot: to, duration: 1.35, delay: Math.abs(i / (N - 1) - from) * .62, ease: 'power3.inOut', overwrite: true })); },
      intro() { slats.forEach((s, i) => { s.rot = turn - 1; gsap.to(s, { rot: turn, duration: 1.5, delay: .1 + i * .035, ease: 'power3.inOut' }); }); },
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('gl'); api = null; });
    api.ready.then(() => { if (!api) return; root.classList.add('gl'); api.intro(); gsap.ticker.add(() => api && api.frame()); });
  }

  const now = () => ((turn % count) + count) % count;
  const go = (i, from = 0) => {
    let d = i - now(); if (d > count / 2) d -= count; if (d < -count / 2) d += count;
    if (!d) return;
    turn += d; progress.v = 0; paint(i);
    if (api) api.turnTo(turn, from); else if (fallback) fallback.src = `/v2/${slides[i].a}.webp`;
    start();
  };
  const start = () => {
    clock?.kill(); if (held || reduced) return;
    progress.v = 0;
    clock = gsap.to(progress, { v: 1, duration: DUR, ease: 'none', onUpdate: () => tabs[now()].style.setProperty('--p', progress.v), onComplete: () => go((now() + 1) % count, 0) });
    if (!visible) clock.pause();
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => go(i, (i + .5) / count)));
  root.querySelector('.hero-next')?.addEventListener('click', () => go((now() + 1) % count, 0));
  root.querySelector('.hero-prev')?.addEventListener('click', () => go((now() + count - 1) % count, 1));
  pause.addEventListener('click', () => { held = !held; pause.setAttribute('aria-pressed', String(held)); pause.setAttribute('aria-label', held ? 'Play slides' : 'Pause slides'); held ? clock?.pause() : (clock ? clock.resume() : start()); });
  if (reduced) { held = true; pause.hidden = true; }

  // swipe
  let sx = null;
  root.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', (e) => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 50) go((now() + (d < 0 ? 1 : count - 1)) % count, d < 0 ? 1 : 0); }, { passive: true });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!held) visible ? clock?.resume() : clock?.pause(); }).observe(root);
  paint(0); start();
}
