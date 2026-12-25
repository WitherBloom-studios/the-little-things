/* The clay system: one procedural surface (fingerprints, dents, tool nicks) projected onto
   every model, and a Builder that sculpts lumpy, hand-shaped geometry and bakes it down. */
(function (T) {
  'use strict';
  const C = T.clay = {};
  const U = C.u = { uClay: { value: null }, uFade: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutS: { value: new THREE.Vector3(0, 0, 0) }, uTime: { value: 0 }, uTint: { value: new THREE.Color(0.60, 0.545, 0.50) } };

  /* ---------- surface texture: rg = slope, b = height, a = broad blotches ---------- */
  C.makeTexture = function (N = 512) {
    const H = new Float32Array(N * N), r = T.rng(5), wrap = v => ((v % N) + N) % N;
    const grid = (f, seed) => { const g = new Float32Array(f * f), q = T.rng(seed); for (let i = 0; i < f * f; i++) g[i] = q() * 2 - 1; return (x, y) => { x = x / N * f; y = y / N * f; const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[(yi % f) * f + xi % f], b = g[(yi % f) * f + (xi + 1) % f], c = g[((yi + 1) % f) * f + xi % f], d = g[((yi + 1) % f) * f + (xi + 1) % f]; return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }; };
    const n1 = grid(6, 1), n2 = grid(17, 2), n3 = grid(48, 3), n4 = grid(128, 4), nb = grid(4, 9), nb2 = grid(11, 10);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = n1(x, y) * 2.4 + n2(x, y) * 1.3 + n3(x, y) * 0.42 + n4(x, y) * 0.2;
    // fingerprints: loops and arches pressed at odd angles, broken up where the clay didn't take
    for (let k = 0; k < 13; k++) {
      const cx = r() * N, cy = r() * N, a = r() * 6.28, rx = r.r(24, 36), ry = rx * 1.45, ca = Math.cos(a), sa = Math.sin(a), off = r.r(26, 60), amp = r.r(0.22, 0.42), sq = r.r(0.35, 0.8), R = Math.ceil(ry);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        const u = i * ca + j * sa, v = -i * sa + j * ca, d = (u * u) / (rx * rx) + (v * v) / (ry * ry); if (d > 1) continue;
        const X = wrap(cx + i), Y = wrap(cy + j), q = Math.sqrt(u * u + (v - off) * (v - off) * sq) + n1(X, Y) * 7 + n2(X, Y) * 5, m = T.smooth(1, 0.4, d) * T.smooth(-0.55, 0.35, n3(X, Y) + n2(X, Y) * 0.7);
        const o = Math.floor(Y) * N + Math.floor(X); H[o] += Math.sin(q * 1.18) * amp * m - 0.7 * (1 - d) * (1 - d);
      }
    }
    // thumb dents and little tool nicks
    for (let k = 0; k < 46; k++) { const cx = r() * N, cy = r() * N, R = r.r(4, 17), dp = r.r(0.3, 1.1); for (let j = -R | 0; j <= R; j++) for (let i = -R | 0; i <= R; i++) { const d = (i * i + j * j) / (R * R); if (d < 1) H[Math.floor(wrap(cy + j)) * N + Math.floor(wrap(cx + i))] -= dp * (1 - d) * (1 - d) * 1.4; } }
    for (let k = 0; k < 34; k++) { let x = r() * N, y = r() * N; const a = r() * 6.28, l = r.r(10, 60), b = r.s(0.02); for (let i = 0; i < l; i++) { x += Math.cos(a + b * i); y += Math.sin(a + b * i); for (let j = -1; j <= 1; j++) H[Math.floor(wrap(y + j)) * N + Math.floor(wrap(x))] -= (j ? 0.24 : 0.6) * Math.sin(i / l * 3.14); } }
    const D = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const o = y * N + x, gx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], gy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
      D[o * 4] = T.clamp(128 + gx * 74, 0, 255); D[o * 4 + 1] = T.clamp(128 + gy * 74, 0, 255); D[o * 4 + 2] = T.clamp(128 + H[o] * 26, 0, 255); D[o * 4 + 3] = T.clamp(128 + (nb(x, y) * 0.65 + nb2(x, y) * 0.35) * 150, 0, 255);
    }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };

  /* ---------- material ---------- */
  C.material = function (o = {}) {
    if (!U.uClay.value) U.uClay.value = C.makeTexture();
    const m = new THREE.MeshStandardMaterial({ vertexColors: o.vc !== false, color: o.color || 0xffffff, roughness: o.rough || 0.8, metalness: 0, transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity, side: o.side || THREE.FrontSide });
    if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei == null ? 1 : o.ei; }
    const own = { uScale: { value: o.scale || 0.34 }, uBump: { value: o.bump || 0.62 }, uBoil: { value: new THREE.Vector3() }, uFadeK: { value: o.fadeK == null ? 1 : o.fadeK }, uOwnFade: { value: 0 }, uGhost: { value: 0 }, uNoCut: { value: o.noCut ? 1 : 0 } };
    m.userData.u = own;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCP; varying vec3 vCN; varying vec3 vWP;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 cs = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vCP = position * cs; vCN = normal; vWP = (modelMatrix * vec4(position, 1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vCP; varying vec3 vCN; varying vec3 vWP; uniform mat3 normalMatrix;
        uniform sampler2D uClay; uniform float uFade, uScale, uBump, uFadeK, uOwnFade, uGhost, uTime, uNoCut; uniform vec3 uBoil, uTint, uCutS; uniform vec4 uCut;
        float clayH; float clayB; vec3 clayG;
        void claySample(){ vec3 an = abs(normalize(vCN)); an *= an; an *= an; an /= (an.x + an.y + an.z);
          vec3 q = vCP * uScale + uBoil; vec4 a = texture2D(uClay, q.zy), b = texture2D(uClay, q.xz), c = texture2D(uClay, q.xy);
          clayG = vec3(0., a.g - .5, a.r - .5) * an.x + vec3(b.r - .5, 0., b.g - .5) * an.y + vec3(c.r - .5, c.g - .5, 0.) * an.z;
          clayH = a.b * an.x + b.b * an.y + c.b * an.z; clayB = a.a * an.x + b.a * an.y + c.a * an.z; }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        { // peel a soft hole through anything standing between the camera and Pip
          float dc = distance(vWP, cameraPosition); vec2 fp = (gl_FragCoord.xy - uCutS.xy) / uCutS.z;
          float bay = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
          if (uNoCut < .5 && uCut.w > .5 && dc < uCut.x - 1.3 && vWP.y > uCut.y + .55) { float k = smoothstep(1., .55, length(fp)); if (bay < k * .93) discard; }
          if (uGhost > .001 && bay < uGhost) discard; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        claySample();
        diffuseColor.rgb *= mix(.80, 1.17, clayH) * mix(.93, 1.07, clayB);
        { float f = clamp(uFade * uFadeK + uOwnFade, 0., 1.); if (f > .001) { float n = texture2D(uClay, vWP.xz * .035 + vWP.y * .06).a * .6 + clayB * .4;
          float k = smoothstep(n - .16, n + .16, f * 1.36 - .18); float l = dot(diffuseColor.rgb, vec3(.3, .55, .15));
          vec3 raw = uTint * (.34 + l * 1.05); vec3 wash = mix(diffuseColor.rgb, vec3(l), f * .55);
          diffuseColor.rgb = mix(wash, raw, k * .88); } }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (clayH - .5) * -.35, .45, 1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 g = normalMatrix * clayG; g -= normal * dot(g, normal); normal = normalize(normal - g * uBump * 2.6); }`)
        .replace('#include <opaque_fragment>', `{ float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * rim * .10; }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'clay2'; return m;
  };

  /* ---------- templates: welded unit shapes (no seams, no UVs needed) ---------- */
  const tc = {};
  // surface of revolution from a profile [[r,y],...]; r=0 at ends closes it
  function lathe(prof, seg) {
    const p = [], ix = [], rows = []; for (const [r, y] of prof) { if (r < 1e-5) { rows.push([p.length / 3]); p.push(0, y, 0); } else { const s = p.length / 3, row = []; for (let i = 0; i < seg; i++) { const a = i / seg * T.TAU; p.push(Math.cos(a) * r, y, Math.sin(a) * r); row.push(s + i); } rows.push(row); } }
    for (let k = 0; k < rows.length - 1; k++) { const A = rows[k], B = rows[k + 1]; for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; if (A.length === 1) ix.push(A[0], B[i], B[j]); else if (B.length === 1) ix.push(A[i], B[0], A[j]); else ix.push(A[i], B[i], B[j], A[i], B[j], A[j]); } }
    return { p: new Float32Array(p), ix };
  }
  const tpl = {
    ball(s) { const k = 'b' + s; if (tc[k]) return tc[k]; const pr = [], n = Math.max(3, Math.round(s * 0.62)); for (let i = 0; i <= n; i++) { const a = i / n * T.PI; pr.push([i === 0 || i === n ? 0 : Math.sin(a) * 0.5, -Math.cos(a) * 0.5]); } return tc[k] = lathe(pr, s); },
    cyl(s, r1, r2, e, hs) { const k = ['c', s, r1.toFixed(2), r2.toFixed(2), e.toFixed(2), hs].join(); if (tc[k]) return tc[k]; const pr = [[0, -0.5]]; pr.push([r1 * (1 - e), -0.5], [r1 * (1 - e * 0.3), -0.5 + e * 0.16]); for (let i = 0; i <= hs; i++) { const t = i / hs; pr.push([T.lerp(r1, r2, t), T.lerp(-0.5 + e * 0.5, 0.5 - e * 0.5, t)]); } if (r2 > 1e-4) pr.push([r2 * (1 - e * 0.3), 0.5 - e * 0.16], [r2 * (1 - e), 0.5]); pr.push([0, 0.5]); return tc[k] = lathe(pr, s); },
    box(s) { const k = 'x' + s; if (tc[k]) return tc[k]; // welded cube shell, s cells per side
      const p = [], ix = [], id = {}; const v = (x, y, z) => { const q = x + ',' + y + ',' + z; if (id[q] === undefined) { id[q] = p.length / 3; p.push(x / s - 0.5, y / s - 0.5, z / s - 0.5); } return id[q]; };
      for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) { const f = (A, B, C2, D) => ix.push(A, B, C2, A, C2, D);
        f(v(a, b, s), v(a + 1, b, s), v(a + 1, b + 1, s), v(a, b + 1, s)); f(v(a + 1, b, 0), v(a, b, 0), v(a, b + 1, 0), v(a + 1, b + 1, 0)); f(v(s, b, a + 1), v(s, b, a), v(s, b + 1, a), v(s, b + 1, a + 1)); f(v(0, b, a), v(0, b, a + 1), v(0, b + 1, a + 1), v(0, b + 1, a)); f(v(a, s, b + 1), v(a + 1, s, b + 1), v(a + 1, s, b), v(a, s, b)); f(v(a, 0, b), v(a + 1, 0, b), v(a + 1, 0, b + 1), v(a, 0, b + 1)); }
      return tc[k] = { p: new Float32Array(p), ix }; }
  };

  /* ---------- Builder ---------- */
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Vp = new THREE.Vector3(), Vs = new THREE.Vector3(), V = new THREE.Vector3(), col = new THREE.Color(), col2 = new THREE.Color();
  class Builder {
    constructor(seed = 1) { this.r = T.rng(seed); this.b = {}; this.stack = [new THREE.Matrix4()]; this.mat = 'clay'; this.lump = 1; this.vary = 0.05; this.solids = []; this.ao = true; }
    get m() { return this.stack[this.stack.length - 1]; }
    // run fn inside a moved / turned / scaled space
    at(x, y, z, ry, fn, s = 1) { const k = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(Array.isArray(ry) ? new THREE.Euler(...ry) : new THREE.Euler(0, ry || 0, 0)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); this.stack.push(this.m.clone().multiply(k)); fn(this); this.stack.pop(); return this; }
    buf(m) { return this.b[m] || (this.b[m] = { p: [], n: [], c: [], ix: [] }); }
    put(t, o) {
      const B = this.buf(o.m || this.mat), base = B.p.length / 3, n = t.p.length / 3, pos = o.p || [0, 0, 0], s = o.s == null ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s], r = o.r || [0, 0, 0];
      M.compose(Vp.set(pos[0], pos[1], pos[2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), Vs.set(s[0], s[1], s[2])).premultiply(this.m);
      const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), ix = t.ix, sc = Math.cbrt(Math.abs(M.determinant())) || 0.1;
      for (let i = 0; i < n; i++) { V.set(t.p[i * 3], t.p[i * 3 + 1], t.p[i * 3 + 2]); if (o.d) o.d(V); V.applyMatrix4(M); P2[i * 3] = V.x; P2[i * 3 + 1] = V.y; P2[i * 3 + 2] = V.z; }
      const flip = M.determinant() < 0;
      const norms = () => { N2.fill(0); for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + (flip ? 2 : 1)] * 3, c = ix[i + (flip ? 1 : 2)] * 3, ux = P2[b] - P2[a], uy = P2[b + 1] - P2[a + 1], uz = P2[b + 2] - P2[a + 2], vx = P2[c] - P2[a], vy = P2[c + 1] - P2[a + 1], vz = P2[c + 2] - P2[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { N2[k] += nx; N2[k + 1] += ny; N2[k + 2] += nz; } } for (let i = 0; i < n; i++) { const l = Math.hypot(N2[i * 3], N2[i * 3 + 1], N2[i * 3 + 2]) || 1; N2[i * 3] /= l; N2[i * 3 + 1] /= l; N2[i * 3 + 2] /= l; } };
      norms();
      const L = (o.lump == null ? 0.045 : o.lump) * this.lump * Math.min(sc, 2.2), f = (o.lf || 2.3) / Math.max(0.12, Math.min(sc, 1.6));
      if (L > 0.0004) { const sd = this.r() * 50; for (let i = 0; i < n; i++) { const x = P2[i * 3], y = P2[i * 3 + 1], z = P2[i * 3 + 2], q = (T.noise(x * f + sd, y * f, z * f) + 0.45 * T.noise(x * f * 2.3, y * f * 2.3 + sd, z * f * 2.3)) * L; P2[i * 3] += N2[i * 3] * q; P2[i * 3 + 1] += N2[i * 3 + 1] * q; P2[i * 3 + 2] += N2[i * 3 + 2] * q; } norms(); }
      col.set(o.c || '#ffffff'); const v = o.v == null ? this.vary : o.v; if (v) col.offsetHSL(this.r.s(v * 0.12), this.r.s(v * 0.5), this.r.s(v * 0.55)); if (o.c2) col2.set(o.c2);
      let y0 = 1e9, y1 = -1e9; if (o.c2 || o.shade !== 0) for (let i = 0; i < n; i++) { const y = P2[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      for (let i = 0; i < n; i++) {
        let R = col.r, G = col.g, Bl = col.b; if (o.cf) { V.set(P2[i * 3], P2[i * 3 + 1], P2[i * 3 + 2]); const q = o.cf(V, i, t.p); if (q) { col2.set(q); R = col2.r; G = col2.g; Bl = col2.b; } }
        else if (o.c2) { const k = T.smooth(0.15, 0.85, (P2[i * 3 + 1] - y0) / (y1 - y0 || 1)); R = T.lerp(R, col2.r, k); G = T.lerp(G, col2.g, k); Bl = T.lerp(Bl, col2.b, k); }
        // hand-made occlusion: undersides and feet of things gather shadow
        const a = (o.shade === 0 || o.m === 'glow' || this.mat === 'glow') ? 1 : (0.80 + 0.20 * T.smooth(-0.9, 0.35, N2[i * 3 + 1])) * (this.ao ? 0.72 + 0.28 * T.smooth(-0.05, 0.75, P2[i * 3 + 1]) : 1);
        B.c.push(R * a, G * a, Bl * a);
      }
      for (let i = 0; i < n * 3; i++) { B.p.push(P2[i]); B.n.push(N2[i]); }
      if (flip) for (let i = 0; i < ix.length; i += 3) B.ix.push(base + ix[i], base + ix[i + 2], base + ix[i + 1]); else for (let i = 0; i < ix.length; i++) B.ix.push(base + ix[i]);
      return this;
    }
    ball(x, y, z, s, c, o = {}) { return this.put(tpl.ball(o.seg || 10), { p: [x, y, z], s, c, ...o }); }
    // cylinder / cone: radius bottom, radius top, height; y is the base
    cyl(x, y, z, r1, r2, h, c, o = {}) { const R = Math.max(r1, r2), g = o.base === 0 ? 0 : h / 2; if (o.r && o.base !== 0) { V.set(0, g, 0).applyEuler(E.set(o.r[0], o.r[1], o.r[2])); return this.put(tpl.cyl(o.seg || 9, r1 / R / 2 * 2, r2 / R, o.e == null ? 0.16 : o.e, o.hs || 2), { c, ...o, p: [x + V.x, y + V.y, z + V.z], s: [R, h, R] }); } return this.put(tpl.cyl(o.seg || 9, r1 / R, r2 / R, o.e == null ? 0.16 : o.e, o.hs || 2), { c, ...o, p: [x, y + g, z], s: [R, h, R] }); }
    // rounded slab; y is the base
    box(x, y, z, w, h, d, c, o = {}) { const k = o.round == null ? 0.12 : o.round, seg = o.seg || 4, mn = Math.min(w, h, d), rr = Math.min(k, mn * 0.48), ud = o.d;
      return this.put(tpl.box(seg), { c, ...o, p: [x, y + h / 2, z], s: [1, 1, 1], d: v => { let X = v.x * w, Y = v.y * h, Z = v.z * d; const ix = T.clamp(X, -w / 2 + rr, w / 2 - rr), iy = T.clamp(Y, -h / 2 + rr, h / 2 - rr), iz = T.clamp(Z, -d / 2 + rr, d / 2 - rr); if (Math.abs(v.x) > 0.499) X = Math.sign(v.x) * w / 2; let ox = X - ix, oy = Y - iy, oz = Z - iz; const l = Math.hypot(ox, oy, oz); if (l > rr) { const q = rr / l; ox *= q; oy *= q; oz *= q; } v.set(ix + ox, iy + oy, iz + oz); if (ud) ud(v); } }); }
    // rolled snake of clay through points
    coil(pts, rad, c, o = {}) {
      const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), !!o.closed), n = o.n || Math.max(3, pts.length * 3), s = o.seg || 6, p = [], ix = [], up = new THREE.Vector3(0.13, 1, 0.07), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3();
      const cl = !!o.closed; if (!cl) { cv.getPointAt(0, q); p.push(q.x, q.y, q.z); }
      for (let i = 0; i <= n - (cl ? 1 : 0); i++) { const k = i / n; cv.getPointAt(k, q); cv.getTangentAt(k, t); a.crossVectors(t, up); if (a.lengthSq() < 0.02) a.crossVectors(t, V.set(1, 0, 0.1)); a.normalize(); b.crossVectors(a, t).normalize(); let R = Array.isArray(rad) ? T.lerp(rad[0], rad[1], k) : rad; if (!cl && (i === 0 || i === n)) R *= 0.62; for (let j = 0; j < s; j++) { const g = j / s * T.TAU, ca = Math.cos(g) * R, sa = Math.sin(g) * R * (o.flat || 1); p.push(q.x + a.x * ca + b.x * sa, q.y + a.y * ca + b.y * sa, q.z + a.z * ca + b.z * sa); } }
      const st = cl ? 0 : 1, rows = cl ? n : n + 1; for (let i = 0; i < (cl ? rows : rows - 1); i++) for (let j = 0; j < s; j++) { const A = st + i * s + j, B2 = st + i * s + (j + 1) % s, C2 = st + ((i + 1) % rows) * s + j, D = st + ((i + 1) % rows) * s + (j + 1) % s; ix.push(A, D, B2, A, C2, D); }
      if (!cl) { cv.getPointAt(1, q); const e = p.length / 3; p.push(q.x, q.y, q.z); for (let j = 0; j < s; j++) { ix.push(0, st + j, st + (j + 1) % s); const L = st + (rows - 1) * s; ix.push(e, L + (j + 1) % s, L + j); } }
      return this.put({ p: new Float32Array(p), ix }, { c, lump: 0.02, ...o });
    }
    ring(x, y, z, R, r, c, o = {}) { const n = o.n || 14, pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * T.TAU; pts.push([Math.cos(a) * R * (o.sx || 1), 0, Math.sin(a) * R * (o.sz || 1)]); } return this.coil(pts, r, c, { closed: true, n, p: [x, y, z], ...o }); }
    // a coil wound into a flat swirl, lying in the xz plane
    swirl(x, y, z, R, c, o = {}) { const turns = o.turns || 2.6, k = o.th || R / (turns * 2.05), pts = [], N = Math.ceil(turns * 9); for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * T.TAU, q = t * (R - k * 0.6); pts.push([Math.cos(a) * q, 0, Math.sin(a) * q]); } return this.coil(pts, k * 1.02, c, { n: Math.ceil(turns * 13), seg: 5, p: [x, y, z], v: 0.06, ...o }); }
    leaf(x, y, z, l, w, c, r, o = {}) { return this.put(tpl.ball(o.seg || 7), { p: [x, y, z], c, r, s: [1, 1, 1], lump: 0.02, ...o, d: v => { const t = v.y + 0.5; v.set(v.x * w * Math.sin(T.PI * Math.min(0.97, t * 0.9 + 0.08)) * 1.25, t * l, v.z * w * 0.28 + (o.bend || 0.2) * t * t * l); } }); }
    count() { let n = 0; for (const k in this.b) n += this.b[k].ix.length / 3; return n; }
    geo(k) { const B = this.b[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(B.c), 3)); g.setIndex(new THREE.BufferAttribute(B.p.length / 3 > 65535 ? new Uint32Array(B.ix) : new Uint16Array(B.ix), 1)); g.computeBoundingSphere(); return g; }
    build(mats, o = {}) { mats = mats || C.mats; const g = new THREE.Group(); for (const k in this.b) { if (!this.b[k].ix.length) continue; const m = new THREE.Mesh(this.geo(k), mats[k] || C.mats[k] || C.mats.clay); m.castShadow = o.cast !== false && k !== 'glow' && k !== 'water' && k !== 'ground'; m.receiveShadow = o.receive !== false && k !== 'glow'; m.name = k; g.add(m); } this.b = {}; return g; }
  }
  C.Builder = Builder;
  C.lathe = lathe;
  C.sculpt = (seed, fn, mats, o) => { const b = new Builder(seed); b.ao = false; fn(b); return b.build(mats, o); };
  C.init = function () {
    C.mats = { clay: C.material(), ground: C.material({ scale: 0.2, bump: 0.8 }), skin: C.material({ scale: 0.62, bump: 0.5, fadeK: 0.35 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }),
      water: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, transparent: true, opacity: 0.93 }) };
    const W = C.mats.water; W.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uClay; uniform float uTime,uFade;').replace('#include <color_fragment>', `#include <color_fragment>
      { float t = floor(uTime * 8.) / 8.; vec2 q = vWP.xz * .11; float a = texture2D(uClay, q + vec2(t * .02, t * .013)).a, b = texture2D(uClay, q * 1.7 - vec2(t * .017, 0.)).a; float s = smoothstep(.02, .0, abs(fract((a + b) * 3.5) - .5) - .16);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .95, .97), s * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.333))) * .8, uFade * .8); }`); };
  };
  // characters and props that get "touched" between frames: shift their surface a little
  C.boil = function (m, k) { const u = m.userData.u; if (u) u.uBoil.value.set((k * 0.37) % 1, (k * 0.61) % 1, (k * 0.23) % 1); };
  C.dispose = o => o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.userData.ownMat && m.material) { if (m.material.map && !m.userData.keepMap) m.material.map.dispose(); m.material.dispose(); } });
})(window.TLT);
