/* The Little Things — shared helpers. Everything hangs off one global, TLT. */
window.TLT = window.TLT || {};
(function (T) {
  'use strict';
  T.PI = Math.PI; T.TAU = Math.PI * 2;
  T.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  T.lerp = (a, b, t) => a + (b - a) * t;
  T.smooth = (a, b, v) => { v = T.clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  T.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  T.angDiff = (a, b) => { let d = (b - a) % T.TAU; if (d > T.PI) d -= T.TAU; if (d < -T.PI) d += T.TAU; return d; };
  T.rng = function (seed) { let s = (seed * 2654435761) >>> 0 || 1; const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; f(); f(); f.r = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; f.s = v => (f() * 2 - 1) * v; return f; };

  // 3D value noise, -1..1
  const P = new Float32Array(4096); { const r = T.rng(77); for (let i = 0; i < 4096; i++) P[i] = r() * 2 - 1; }
  const h3 = (x, y, z) => P[((x * 73 + y * 179 + z * 283) ^ (x * 31 + z * 7)) & 4095];
  T.noise = function (x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi), e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g = h3(xi, yi + 1, zi + 1), h = h3(xi + 1, yi + 1, zi + 1);
    const k0 = a + (b - a) * u, k1 = c + (d - c) * u, k2 = e + (f - e) * u, k3 = g + (h - g) * u, m0 = k0 + (k1 - k0) * v, m1 = k2 + (k3 - k2) * v;
    return m0 + (m1 - m0) * w;
  };
  T.segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-6, t = T.clamp(((px - ax) * dx + (pz - az) * dz) / l); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
  T.pathDist = (x, z, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, T.segDist(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])); return d; };

  // Game-time scheduler. Waits and tweens run on game time, so pausing pauses them and
  // skipping a scene simply runs the clock faster: no story step can ever be missed.
  const jobs = [];
  T.clock = {
    t: 0, speed: 1,
    step(dt) { this.t += dt; for (let i = 0; i < jobs.length; i++) { const j = jobs[i]; j.e += dt; const k = j.d ? T.clamp(j.e / j.d) : 1; if (j.f) j.f(j.ease ? j.ease(k) : k); if (k >= 1) { jobs.splice(i--, 1); j.r(); } } },
    clear() { jobs.length = 0; }
  };
  T.ease = { io: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) * (1 - k), in: k => k * k, back: k => { const c = 1.7; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; }, lin: k => k };
  T.wait = s => new Promise(r => jobs.push({ e: 0, d: s, r }));
  T.tween = (d, f, ease = T.ease.io) => new Promise(r => jobs.push({ e: 0, d, f, ease, r }));
  // wait until a condition is true (checked once per game step)
  T.until = c => new Promise(r => { const j = { e: 0, d: 1e9, r, f() { if (c()) { j.d = 0.0001; } } }; jobs.push(j); });
  T.guard = p => Promise.resolve(p).catch(e => { console.error(e); if (T.onError) T.onError(e); });
})(window.TLT);
