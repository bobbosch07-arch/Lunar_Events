// Der 3D-Eiswürfel aus der Flyer-Vorlage, reines WebGL2 ohne Paket. Typen in
// wuerfel.d.ts. Wird erst im Browser geladen (Eisbuehne, TicketBuehne) und
// muss mit destroy() wieder weg: Es darf immer nur ein Würfel leben.
import { QUAD, BAKE, ICE, FXAA, SHARD_V, SHARD_F } from './wuerfel.glsl.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

// Drehung Ry * Rx * Rz, zeilenweise
function rot(yaw, pitch, roll) {
  const [a, b, c, d, e, f] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const mul = (m, n) => m.map((_, i) => [0, 1, 2].reduce((s, k) => s + m[((i / 3) | 0) * 3 + k] * n[k * 3 + (i % 3)], 0));
  return mul([a, 0, b, 0, 1, 0, -b, 0, a], mul([1, 0, 0, 0, c, -d, 0, d, c], [e, -f, 0, f, e, 0, 0, 0, 1]));
}
const col3 = (m) => new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);

// Kachelbares Rauschen als Fliesskomma-Textur, damit die Eisflächen glatt bleiben
function noise(size = 256) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = new Float32Array(size * size * 4);
  for (let ch = 0; ch < 4; ch++) {
    let amp = 0.5, sum = 0;
    for (let per = 8; per <= 64; per *= 2, amp *= 0.5) {
      const g = Float32Array.from({ length: per * per }, rnd);
      sum += amp;
      for (let y = 0; y < size; y++) {
        const fy = (y / size) * per, y0 = fy | 0, ty = smooth(fy - y0), y1 = (y0 + 1) % per;
        for (let x = 0; x < size; x++) {
          const fx = (x / size) * per, x0 = fx | 0, tx = smooth(fx - x0), x1 = (x0 + 1) % per;
          out[(y * size + x) * 4 + ch] += amp * mix(mix(g[y0 * per + x0], g[y0 * per + x1], tx), mix(g[y1 * per + x0], g[y1 * per + x1], tx), ty);
        }
      }
    }
    for (let i = ch; i < out.length; i += 4) out[i] = clamp((out[i] / sum - 0.5) * 1.35 + 0.5, 0, 1);
  }
  return out;
}

export function createIce(canvas, { reduced = false, glyphe, onVerlust } = {}) {
  const ende = new AbortController(), { signal } = ende;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const link = (vs, fs) => {
    const p = gl.createProgram();
    const parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => {
      const s = gl.createShader(t);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(parts.map((s) => gl.getShaderInfoLog(s)).join('\n')); return null; }
    const loc = {};
    return { p, u: (n) => (loc[n] ??= gl.getUniformLocation(p, n)) };
  };
  const bake = link(QUAD, BAKE), main = link(QUAD, ICE), post = link(QUAD, FXAA), shard = link(SHARD_V, SHARD_F);
  if (!bake || !main || !post || !shard) return null;

  const U = { noise: 0, cells: 1, glyph: 2, frame: 3, shot: 4, back: 5 };
  const tex = {};
  const bind = (n) => { gl.activeTexture(gl.TEXTURE0 + U[n]); gl.bindTexture(gl.TEXTURE_2D, tex[n]); };
  for (const n in U) {
    tex[n] = gl.createTexture();
    bind(n);
    const wrap = n === 'noise' || n === 'cells' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  bind('noise');
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 256, 0, gl.RGBA, gl.FLOAT, noise());

  const quad = gl.createVertexArray(), mesh = gl.createVertexArray(), buf = gl.createBuffer(), fbo = gl.createFramebuffer();
  const into = (n) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[n], 0); };

  // Rissmuster backen
  gl.bindVertexArray(quad);
  bind('cells');
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  into('cells');
  gl.viewport(0, 0, 1024, 1024);
  gl.useProgram(bake.p);
  gl.uniform1i(bake.u('uNoise'), U.noise);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  bind('cells');
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  for (const [prog, map] of [[main, { uNoise: 'noise', uCells: 'cells', uGlyph: 'glyph', uBack: 'back' }], [post, { uTex: 'frame' }], [shard, { uShot: 'shot' }]]) {
    gl.useProgram(prog.p);
    for (const k in map) gl.uniform1i(prog.u(k), U[map[k]]);
  }
  {                                                      // der Buchstabe, der im Würfel steckt (auf dem Flyer das C)
    const c = document.createElement('canvas'), x = c.getContext('2d'), [w, d] = glyphe;
    c.width = c.height = 512;
    const voll = Math.min(492, 492 * Math.max(0.34, w / 1336));   // schmale Buchstaben nicht breit ziehen
    x.translate((512 - voll) / 2, 10); x.scale(voll / w, 0.492); x.fill(new Path2D(d));
    bind('glyph');
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  const at = (n) => gl.getAttribLocation(shard.p, n);
  gl.bindVertexArray(mesh);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  [['aPos', 2, 0], ['aCen', 2, 8], ['aRnd', 4, 16]].forEach(([n, c, off]) => { gl.enableVertexAttribArray(at(n)); gl.vertexAttribPointer(at(n), c, gl.FLOAT, false, 32, off); });
  gl.bindVertexArray(quad);

  const S = { ice: 1, iceTo: 1, crack: 0, crackTo: 0, flash: 0, spin: 0, drop: 0, shardT: 9, shards: 0, px: 0, py: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  const touch = matchMedia('(pointer: coarse)').matches;
  let quality = clamp(devicePixelRatio, 1.25, touch ? 2 : 1.75);
  let stage = null, paint = null, pose = null, flip = null, running = false, visible = true, last = 0, raf = 0, slow = 0.016, frames = 0, fw = 0, fh = 0;

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || r.width > innerWidth * 1.5) return;
    const w = Math.round(r.width * quality), h = Math.round(r.height * quality);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    repaint(r);
  }
  // Was hinter dem Würfel liegt, als Bild für die Lichtbrechung
  const back = document.createElement('canvas'), bx = back.getContext('2d');
  function repaint(r = canvas.getBoundingClientRect()) {
    if (!paint || !r.width) return;
    const k = Math.min(1, 1400 / Math.max(r.width, r.height));
    back.width = Math.round(r.width * k); back.height = Math.round(r.height * k);
    bx.setTransform(k, 0, 0, k, -r.left * k, -r.top * k);
    paint(bx, r);
    bind('back');
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, back);
  }

  function step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) {
      S.vx += ((S.tx - S.px) * 40 - S.vx * 9) * h; S.px += S.vx * h;
      S.vy += ((S.ty - S.py) * 40 - S.vy * 9) * h; S.py += S.vy * h;
    }
    S.crack += (S.crackTo - S.crack) * Math.min(1, dt * 22);
    S.flash *= Math.exp(-dt * 6.5);
    S.spin *= Math.exp(-dt * 3.2);
    if (S.iceTo && S.ice < 1) S.ice = Math.min(1, S.ice + dt / 0.9);
    if (S.shards) { S.shardT += dt; if (S.shardT > 1.1) S.shards = 0; }
  }

  function layout(now) {
    const c = canvas.getBoundingClientRect(), s = stage.getBoundingClientRect();
    if (!s.width || !c.width) return null;
    let cx = s.left + s.width / 2, cy = s.top + s.height / 2, scale = s.width / 1.96;
    {
      if (flip && !reduced) {
        const t = clamp((now - flip.t0) / 560, 0, 1), e = 1 - Math.pow(1 - t, 4);
        cx = mix(flip.cx, cx, e); cy = mix(flip.cy, cy, e); scale = mix(flip.scale, scale, e);
        if (t === 1) flip = null;
      }
      pose = { cx, cy, scale };
    }
    const k = canvas.width / c.width;
    return { x: (cx - c.left) * k, y: canvas.height - (cy - c.top) * k, scale: scale * k };
  }

  let view = null;
  const turn = (idle = 0) => rot(-0.20 + S.px * 0.55 + idle + S.spin, 0.13 + S.py * 0.4, 0.26 + S.px * 0.05);
  function draw(now) {
    const v = layout(now);
    if (!v) return;
    view = v;
    if (fw !== canvas.width || fh !== canvas.height) {
      fw = canvas.width; fh = canvas.height;
      bind('frame');
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    const t = now / 1000, idle = reduced ? 0 : Math.sin(t * 0.55) * 0.09, u = main.u;
    gl.bindVertexArray(quad);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    into('frame');
    gl.viewport(0, 0, fw, fh);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Nur den Bereich um den Würfel rechnen, der Rest bleibt durchsichtig
    const m = v.scale * 1.42, x0 = Math.max(0, Math.floor(v.x - m)), y0 = Math.max(0, Math.floor(v.y - m));
    const sw = Math.min(fw, Math.ceil(v.x + m)) - x0, sh = Math.min(fh, Math.ceil(v.y + m)) - y0, seen = sw > 0 && sh > 0 && S.ice > 0;
    if (seen) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, y0, sw, sh);
      gl.useProgram(main.p);
      gl.uniform2f(u('uRes'), fw, fh);
      gl.uniform2f(u('uCenter'), v.x, v.y);
      gl.uniform1f(u('uScale'), v.scale);
      gl.uniform1f(u('uTime'), reduced ? 3 : t % 1000);
      gl.uniform1f(u('uIce'), S.ice);
      gl.uniform1f(u('uCrack'), S.crack);
      gl.uniform1f(u('uFlash'), S.flash);
      gl.uniformMatrix3fv(u('uRot'), false, col3(turn(idle)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (seen) {
      gl.enable(gl.SCISSOR_TEST);
      gl.useProgram(post.p);
      gl.uniform2f(post.u('uPx'), 1 / fw, 1 / fh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
    }

    if (S.shards) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shard.p);
      gl.bindVertexArray(mesh);
      gl.uniform2f(shard.u('uRes'), fw, fh);
      gl.uniform2f(shard.u('uMid'), v.x, v.y);
      gl.uniform1f(shard.u('uScale'), v.scale);
      gl.uniform1f(shard.u('uT'), S.shardT);
      gl.drawArrays(gl.TRIANGLES, 0, S.shards);
      gl.bindVertexArray(quad);
    }
  }

  // Umriss des Blocks in Pixeln, darin liegen die Scherben
  function hull() {
    const R = turn(), pts = [];
    for (const x of [-0.8, 0.8]) for (const y of [-0.8, 0.8]) for (const z of [-0.6, 0.6]) {
      const w = [0, 3, 6].map((i) => R[i] * x + R[i + 1] * y + R[i + 2] * z), k = 9 / (9 - w[2]);
      pts.push([view.x + w[0] * k * view.scale, view.y + w[1] * k * view.scale]);
    }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (l) => l.reduce((h, p) => { while (h.length > 1 && cr(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); return h; }, []);
    const h = [...half(pts).slice(0, -1), ...half([...pts].reverse()).slice(0, -1)];
    return { h, inside: (p) => h.every((a, i) => cr(a, h[(i + 1) % h.length], p) >= 0) };
  }
  function buildShards() {
    bind('shot');
    into('frame');
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, fw, fh, 0);
    const { h, inside } = hull(), data = [], r = Math.random;
    const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), nx = 8, ny = 12;
    const grid = Array.from({ length: (nx + 1) * (ny + 1) }, (_, i) => [
      mix(x0, x1, ((i % (nx + 1)) + (r() - 0.5) * 0.8) / nx), mix(y0, y1, (((i / (nx + 1)) | 0) + (r() - 0.5) * 0.8) / ny)]);
    const tri = (...p) => {
      const c = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
      if (!inside(c)) return;
      const q = [r(), r(), r(), r()];
      p.forEach((v) => data.push(...v, ...c, ...q));
    };
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = y * (nx + 1) + x, a = grid[i], b = grid[i + 1], c = grid[i + nx + 1], d = grid[i + nx + 2];
      if (r() < 0.5) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); }
    }
    for (let i = 0; i < 190; i++) {                      // feiner Eisstaub
      const c = [mix(x0, x1, r()), mix(y0, y1, r())], s = view.scale * (0.015 + 0.045 * r());
      tri([c[0] - s, c[1] - s * r()], [c[0] + s * r(), c[1] - s], [c[0] + s * r(), c[1] + s]);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STREAM_DRAW);
    S.shards = data.length / 8;
    S.shardT = 0;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    frames++;
    if (frames > 12 && raw < 0.25) {                     // Schärfe an die Grafikkarte anpassen
      slow = slow * 0.9 + raw * 0.1;
      if (slow > 0.0215 && quality > 0.6 && !S.shards) { quality = Math.max(0.6, quality * 0.85); slow = 0.016; frames = 0; resize(); }
    }
    step(clamp(raw, 0, 0.05));
    draw(now);
  }
  const still = () => { if (reduced && stage) draw(0); };
  const sync = () => {
    const want = visible && !document.hidden && stage && !reduced;
    if (want && !running) { running = true; last = performance.now(); frames = 0; slow = 0.016; raf = requestAnimationFrame(frame); }
    if (!want && running) { running = false; cancelAnimationFrame(raf); }
  };
  canvas.addEventListener('webglcontextlost', () => { stage = null; sync(); onVerlust?.(); }, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  const sicht = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
  const mass = new ResizeObserver(() => { resize(); still(); });
  sicht.observe(canvas); mass.observe(canvas);

  // Drehen: Finger ziehen, Handy neigen oder Maus bewegen
  let grab = null;
  const grabbable = (el) => el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !grab) grab = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, { signal });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { S.tx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1); S.ty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1); return; }
    if (grab?.id !== e.pointerId) return;
    S.tx = clamp((e.clientX - grab.x) / 100, -1.8, 1.8);
    S.ty = clamp((e.clientY - grab.y) / 160, -1, 1);
  }, { passive: true, signal });
  const release = (e) => { if (grab?.id === e.pointerId) { grab = null; S.tx = S.ty = 0; } };
  addEventListener('pointerup', release, { signal });
  addEventListener('pointercancel', release, { signal });
  if (touch) addEventListener('deviceorientation', (e) => { if (e.gamma != null && !grab) { S.tx = clamp(e.gamma / 28, -1, 1); S.ty = clamp((e.beta - 50) / 45, -0.8, 0.8); } }, { signal });

  const known = new WeakSet();
  const api = {
    get level() { return S.crackTo; },
    get frozen() { return S.iceTo === 1; },
    repaint() { repaint(); still(); },
    attach(el, painter) {
      if (pose && pose.cy > -200) flip = { ...pose, t0: performance.now() };
      stage = el; paint = painter;
      if (!known.has(el)) { known.add(el); grabbable(el); }
      resize(); sync(); still();
    },
    crack(to = Math.min(1, S.crackTo + 0.36)) { S.crackTo = to; S.flash = reduced ? 0 : 1; if (reduced) S.crack = to; else S.vx += 1.6; still(); return to; },
    shatter() {
      if (!S.iceTo) return;
      if (!reduced && view) buildShards();
      S.iceTo = S.ice = 0; S.flash = 0;
      still();
    },
    freeze() { S.iceTo = 1; S.crackTo = S.crack = 0; S.ice = reduced ? 1 : Math.max(S.ice, 0.005); still(); },
    release() { S.iceTo = S.ice = 0; still(); },
    destroy() {
      ende.abort();
      sicht.disconnect(); mass.disconnect();
      stage = null; paint = null;
      sync();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
  return api;
}
