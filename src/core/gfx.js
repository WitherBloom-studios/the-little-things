/* Renderer, miniature-lens post effects, moods (lighting states) and the camera rig. */
(function (T) {
  'use strict';
  const G = T.gfx = { quality: 2, w: 1, h: 1 };
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);

  /* ---------- moods ---------- */
  // sky: [top, middle, horizon]; sun: [colour, strength, yaw, pitch]; hemi: [sky, ground, strength]
  G.moods = {
    morning: { sky: ['#6fb9cf', '#bfe0da', '#f6d9a8'], fog: ['#dfe3c8', 34, 95], sun: ['#ffe3bd', 3.1, 0.35, 0.78], hemi: ['#d9e6fb', '#b39c84', 1.6], exp: 0.98, sat: 0.99, vig: 0.3, tint: '#fff8f0', fill: 0.55 },
    noon: { sky: ['#63aed2', '#a9dbe0', '#f3e3bd'], fog: ['#d6e6d8', 36, 100], sun: ['#ffeed6', 3.1, 0.6, 0.92], hemi: ['#dcebfc', '#b39c84', 1.6], exp: 0.98, sat: 0.99, vig: 0.3, tint: '#fffaf0', fill: 0.5 },
    odd: { sky: ['#7a93b8', '#c4c6cf', '#e8c9b4'], fog: ['#cfc9c4', 28, 80], sun: ['#ffcf9a', 2.7, 0.1, 0.55], hemi: ['#bfcdf0', '#8e7a6a', 1.2], exp: 0.98, sat: 0.95, vig: 0.42, tint: '#f6eefc', fill: 0.4 },
    woods: { sky: ['#4f8f8a', '#8fc0a4', '#e9dba0'], fog: ['#a9c49e', 20, 62], sun: ['#ffe0a0', 3.1, 0.8, 0.8], hemi: ['#b9dccc', '#5f6a3c', 1.1], exp: 0.98, sat: 0.9, vig: 0.46, tint: '#f6fbf0', fill: 0.4 },
    woodsDark: { sky: ['#0f2036', '#1d3a4e', '#38596a'], fog: ['#1d3a49', 13, 46], sun: ['#8fb7e6', 1.5, 0.8, 0.8], hemi: ['#4d6fa0', '#1d2433', 0.8], exp: 1.05, sat: 0.8, vig: 0.66, tint: '#dfe8ff', fill: 0.25 },
    garden: { sky: ['#8d7fb8', '#d7a9b8', '#f2d3a6'], fog: ['#cdb2b4', 26, 74], sun: ['#ffc999', 2.9, 0.2, 0.55], hemi: ['#d2c0f0', '#6c7a48', 1.15], exp: 0.98, sat: 0.92, vig: 0.42, tint: '#fff2f0', fill: 0.45 },
    fading: { sky: ['#4b5872', '#7f8798', '#a69c9c'], fog: ['#8a8d98', 18, 62], sun: ['#dfd6e6', 1.9, -0.1, 0.55], hemi: ['#93a2c8', '#5d5560', 1.05], exp: 1.0, sat: 0.72, vig: 0.56, tint: '#eceafb', fill: 0.3 },
    empty: { sky: ['#1a2036', '#343a55', '#5b566e'], fog: ['#3c4058', 13, 50], sun: ['#aeb9e6', 1.5, -0.3, 0.6], hemi: ['#7482b4', '#3a3646', 1.1], exp: 1.28, sat: 0.62, vig: 0.68, tint: '#e2e4ff', fill: 0.22 },
    night: { sky: ['#0b1530', '#1b2f55', '#40507a'], fog: ['#1f2f50', 18, 60], sun: ['#9db9f2', 1.35, 0.5, 0.85], hemi: ['#5c78b8', '#26263a', 0.85], exp: 1.08, sat: 0.92, vig: 0.6, tint: '#e6ecff', fill: 0.2 },
    cosy: { sky: ['#2a1c18', '#3a281f', '#4a3226'], fog: ['#3a281f', 26, 60], sun: ['#ffd49a', 2.7, 0.62, 0.72], hemi: ['#ffe2c0', '#7a5238', 1.15], exp: 1.0, sat: 0.95, vig: 0.46, tint: '#fff4e6', fill: 0.4 },
    workshop: { sky: ['#1e1612', '#2c2019', '#3c2b20'], fog: ['#2c2019', 26, 60], sun: ['#ffc37d', 2.3, 0.5, 0.8], hemi: ['#ffdcb0', '#5c4334', 1.0], exp: 1.0, sat: 0.92, vig: 0.5, tint: '#fff0da', fill: 0.35 },
    hidden: { sky: ['#0d0c12', '#17141d', '#231d29'], fog: ['#17141d', 18, 44], sun: ['#ffb070', 1.0, 0.4, 0.95], hemi: ['#938fbe', '#352d3a', 0.85], exp: 1.2, sat: 0.9, vig: 0.72, tint: '#f1ecff', fill: 0.2 },
    house: { sky: ['#0f1016', '#191a22', '#25242e'], fog: ['#1b1c25', 22, 50], sun: ['#c9d4ee', 1.5, 0.45, 0.85], hemi: ['#a4aeca', '#4a4046', 1.15], exp: 1.2, sat: 0.82, vig: 0.64, tint: '#eef0ff', fill: 0.28 },
    basement: { sky: ['#07080c', '#0d0f16', '#141620'], fog: ['#0c0e15', 16, 46], sun: ['#8fa3d4', 0.8, 0.7, 0.95], hemi: ['#6a79a8', '#2a2630', 0.85], exp: 1.3, sat: 0.86, vig: 0.78, tint: '#eceeff', fill: 0.12 },
    memory: { sky: ['#5a3a22', '#a8703a', '#f0c078'], fog: ['#e0a868', 30, 90], sun: ['#ffdf9f', 3.4, 0.9, 0.7], hemi: ['#ffe9c4', '#a06a3c', 1.3], exp: 1.0, sat: 0.92, vig: 0.55, tint: '#fff0cf', fill: 0.5 },
    toyroom: { sky: ['#12131c', '#1f2030', '#34303f'], fog: ['#1f2030', 80, 260], sun: ['#ffd2a0', 1.9, 0.9, 0.5], hemi: ['#8e98c8', '#4a3630', 0.8], exp: 1.05, sat: 0.95, vig: 0.62, tint: '#fff2e4', fill: 0.3 },
    toydawn: { sky: ['#7a5a54', '#d99a6c', '#ffd9a0'], fog: ['#d9a070', 90, 300], sun: ['#ffcf90', 3.5, 0.95, 0.42], hemi: ['#ffe2c4', '#7c5640', 1.1], exp: 1.05, sat: 1.05, vig: 0.5, tint: '#fff1dc', fill: 0.4 },
    dark: { sky: ['#020205', '#04050a', '#080910'], fog: ['#05060b', 80, 260], sun: ['#5a6ea8', 0.24, 0.9, 0.6], hemi: ['#3a4878', '#08080c', 0.22], exp: 1.05, sat: 0.8, vig: 0.8, tint: '#e6eaff', fill: 0.05 }
  };
  const cur = {}, C3 = h => new THREE.Color(h);
  const parse = m => ({ s0: C3(m.sky[0]), s1: C3(m.sky[1]), s2: C3(m.sky[2]), fc: C3(m.fog[0]), fn: m.fog[1], ff: m.fog[2], sc: C3(m.sun[0]), si: m.sun[1], sy: m.sun[2], sp: m.sun[3], hs: C3(m.hemi[0]), hg: C3(m.hemi[1]), hi: m.hemi[2], exp: m.exp, sat: m.sat, vig: m.vig, tint: C3(m.tint), fill: m.fill });
  function apply(p) { Object.assign(cur, p); G.scene.fog.color.copy(p.fc); G.scene.fog.near = p.fn; G.scene.fog.far = p.ff; G.sun.color.copy(p.sc); G.sun.intensity = p.si; G.hemi.color.copy(p.hs); G.hemi.groundColor.copy(p.hg); G.hemi.intensity = p.hi; G.fill.intensity = p.fill; const u = G.sky.material.uniforms; u.a.value.copy(p.s0); u.b.value.copy(p.s1); u.c.value.copy(p.s2); const c = G.comp.uniforms; c.exp.value = p.exp; c.sat.value = p.sat; c.vig.value = p.vig; c.tint.value.copy(p.tint); }
  G.mood = function (name, dur = 0) { G.moodName = name; const b = parse(G.moods[name]); if (!dur) { apply(b); return Promise.resolve(); } const a = {}; for (const k in b) a[k] = cur[k] && cur[k].isColor ? cur[k].clone() : cur[k]; const o = {}; for (const k in b) o[k] = b[k].isColor ? new THREE.Color() : 0; return T.tween(dur, k => { if (G.moodName !== name) return; for (const q in b) { if (b[q].isColor) o[q].copy(a[q]).lerp(b[q], k); else o[q] = T.lerp(a[q], b[q], k); } apply(o); }); };

  /* ---------- set-up ---------- */
  G.init = function (canvas) {
    const r = G.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!T.TEST });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; r.autoClear = false;
    T.clay.init();
    const s = G.scene = new THREE.Scene(); s.fog = new THREE.Fog(0xffffff, 30, 90);
    G.cam = new THREE.PerspectiveCamera(26, 1, 0.5, 420);
    G.sun = new THREE.DirectionalLight(0xffffff, 3); G.sun.castShadow = true; const sh = G.sun.shadow; sh.mapSize.set(2048, 2048); sh.bias = -0.0006; sh.normalBias = 0.05; sh.radius = 3.4; const c = sh.camera; c.left = c.bottom = -20; c.right = c.top = 20; c.near = 1; c.far = 120; s.add(G.sun, G.sun.target);
    G.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); s.add(G.hemi);
    G.fill = new THREE.DirectionalLight(0xbcd0ff, 0.4); G.fill.position.set(8, 6, 14); s.add(G.fill, G.fill.target);
    G.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C3(0) }, b: { value: C3(0) }, c: { value: C3(0) }, uClay: T.clay.u.uClay, stars: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec3 d; uniform vec3 a,b,c; uniform sampler2D uClay; uniform float stars; void main(){ vec3 n = normalize(d); float an = atan(n.z,n.x)/6.2832; vec4 t = texture2D(uClay, vec2(an*3., n.y*1.6)); float w = texture2D(uClay, vec2(an*2.+.3, n.y*.8)).a; float h = n.y + (w-.5)*.22; vec3 k = mix(c,b,smoothstep(-.02,.22,h)); k = mix(k,a,smoothstep(.18,.62,h)); float st = smoothstep(.46,.5,fract(h*9.+w*2.))*smoothstep(.62,.5,fract(h*9.+w*2.)); k += st*.035; k *= .92+.16*t.b; gl_FragColor = vec4(k,1.); }' }));
    G.sky.renderOrder = -10; G.sky.frustumCulled = false; s.add(G.sky);
    const mk = f => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f.fs, uniforms: f.u, depthTest: false, depthWrite: false });
    G.blur = mk({ u: { t: { value: null }, d: { value: new THREE.Vector2() } }, fs: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t,vUv).rgb*.2; float w=.2; for(int i=1;i<6;i++){ float k = exp(-float(i*i)*.09)*.2; vec2 o = d*float(i)*1.4; c += (min(texture2D(t,vUv+o).rgb,vec3(6.))+min(texture2D(t,vUv-o).rgb,vec3(6.)))*k; w += 2.*k; } gl_FragColor = vec4(c/w,1.); }' });
    G.comp = mk({ u: { t: { value: null }, b: { value: null }, hasB: { value: 1 }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, exp: { value: 1 }, sat: { value: 1 }, vig: { value: 0.3 }, tint: { value: C3(0xffffff) }, tilt: { value: 1 }, fy: { value: 0.5 }, warp: { value: 0 }, fade: { value: 0 }, flash: { value: 0 }, fcol: { value: C3(0x0b0808) }, grain: { value: 1 }, mem: { value: 0 }, dim: { value: 1 } },
      fs: `varying vec2 vUv; uniform sampler2D t,b; uniform float hasB,time,exp,sat,vig,tilt,fy,warp,fade,flash,grain,mem,dim; uniform vec2 res; uniform vec3 tint,fcol;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 aces(vec3 x){ x *= .72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 u = vUv; float ft = floor(time*12.);
        u += (vec2(h(vec2(ft,1.)),h(vec2(ft,2.)))-.5)*.0011; // the film gate weaves a hair
        if (warp > .001) { float a = warp*.09; vec2 q = u-.5; u = .5 + q*(1.-a*1.4*sin(length(q)*16.-time*9.)) + vec2(sin(u.y*21.+time*11.),cos(u.x*17.-time*8.))*a*.35; }
        vec3 c = texture2D(t,u).rgb; if (warp > .001) { float o = warp*.018; c.r = texture2D(t,u+vec2(o,0.)).r; c.b = texture2D(t,u-vec2(o,0.)).b; }
        if (hasB > .5) { vec3 bl = texture2D(b,u).rgb; float d = abs(vUv.y-fy); float k = smoothstep(.22,.62,d)*tilt*.85; c = mix(c,bl,k); c += max(bl-.75,0.)*.28 + bl*.03; c = mix(c, max(c,bl*1.05), mem*.6); }
        c *= exp; float l = dot(c,vec3(.2126,.7152,.0722)); c = max(mix(vec3(l),c,sat),0.); c *= tint; c = aces(c);
        c = mix(c, c*c*(3.-2.*c), .17);
        vec2 q = (vUv-.5)*vec2(mix(1.,res.x/res.y,.35),1.); c *= 1.-vig*smoothstep(.28,.98,length(q)*1.25);
        c = mix(c, vec3(1.,.93,.78), flash); c *= dim;
        c = pow(c, vec3(1./2.2)); c += (h(gl_FragCoord.xy*.71+ft*13.)-.5)*.035*grain;
        c = mix(c, fcol, fade); gl_FragColor = vec4(c,1.); }` });
    apply(parse(G.moods.morning)); G.resize(); addEventListener('resize', G.resize);
  };
  const rt = (w, h, s) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s, depthBuffer: s >= 0 && s !== 99, generateMipmaps: false });
  G.setQuality = function (q) { G.quality = q; const sz = [1024, 2048, 2048][q]; G.sun.shadow.mapSize.set(sz, sz); if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; } G.r.shadowMap.type = q ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; if (G.w > 1) G.resize(); };
  G.resize = function () {
    const w = innerWidth, h = innerHeight, q = G.quality, pr = Math.min(devicePixelRatio || 1, [1, 1.4, 2][q]); G.w = w; G.h = h; G.r.setPixelRatio(pr); G.r.setSize(w, h, false);
    const W = Math.floor(w * pr), H = Math.floor(h * pr); for (const k of ['rt', 'b1', 'b2']) if (G[k]) G[k].dispose();
    G.rt = rt(W, H, q ? 4 : 0); if (q) { G.b1 = rt(W >> 2 || 1, H >> 2 || 1, 0); G.b2 = rt(W >> 2 || 1, H >> 2 || 1, 0); G.b1.texture.minFilter = G.b2.texture.minFilter = THREE.LinearFilter; } else G.b1 = G.b2 = null;
    G.pw = W; G.ph = H; G.comp.uniforms.res.value.set(W, H); G.cam.aspect = w / h; G.cam.updateProjectionMatrix();
  };
  const v = new THREE.Vector3(), v2 = new THREE.Vector3();
  G.render = function (dt) {
    const r = G.r, u = T.clay.u, c = G.comp.uniforms; r.info.reset(); u.uTime.value = T.clock.t; c.time.value = T.clock.t % 1000;
    const f = Cam.focus; v.set(Math.cos(cur.sy * T.TAU / 4 + 0.9) * Math.cos(cur.sp), Math.sin(cur.sp), Math.sin(cur.sy * T.TAU / 4 + 0.9) * Math.cos(cur.sp));
    const S = Cam.shadow || 20, sc = G.sun.shadow.camera; if (sc.right !== S) { sc.left = sc.bottom = -S; sc.right = sc.top = S; sc.far = 60 + S * 3; sc.updateProjectionMatrix(); }
    const sn = S / 256; G.sun.target.position.set(Math.round(f.x / sn) * sn, 0, Math.round(f.z / sn) * sn); G.sun.position.copy(G.sun.target.position).addScaledVector(v, 30 + S); G.sun.target.updateMatrixWorld(); G.sky.position.copy(G.cam.position);
    r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = G.quality === 2 || (G.fr = (G.fr || 0) + 1) % 2 === 0 || !G.sun.shadow.map; r.setRenderTarget(G.rt); r.clear(); r.render(G.scene, G.cam);
    const pass = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(qs, qc); };
    if (G.b1) { const B = G.blur.uniforms; B.t.value = G.rt.texture; B.d.value.set(1 / G.b1.width, 0); pass(G.blur, G.b1); B.t.value = G.b1.texture; B.d.value.set(0, 1 / G.b1.height); pass(G.blur, G.b2); B.t.value = G.b2.texture; B.d.value.set(0.7 / G.b1.width, 0.7 / G.b1.height); pass(G.blur, G.b1); c.b.value = G.b1.texture; c.hasB.value = 1; } else c.hasB.value = 0;
    c.t.value = G.rt.texture; c.dim.value += ((G.overlay ? 0.3 : 1) - c.dim.value) * Math.min(1, dt * 12); pass(G.comp, null);
    if (G.overlay) G.overlay(r, dt);
    r.setRenderTarget(null);
  };
  // draw an object to a small transparent picture (inventory icons, portraits)
  const ic = {}; G.snapshot = function (obj, size = 176, o = {}) {
    if (!ic.s) { ic.s = new THREE.Scene(); ic.c = new THREE.PerspectiveCamera(24, 1, 0.1, 60); ic.s.add(new THREE.HemisphereLight(0xfff2e0, 0x9c7f66, 1.5)); const k = new THREE.DirectionalLight(0xffe6c0, 3); k.position.set(-3, 5, 5); const f = new THREE.DirectionalLight(0xc0d4ff, 0.8); f.position.set(5, 1, 3); ic.s.add(k, f); }
    const RT = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), U = T.clay.u, fade = U.uFade.value, cut = U.uCut.value.w; U.uFade.value = o.fade || 0; U.uCut.value.w = 0;
    const p = obj.parent; ic.s.add(obj); obj.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(obj), ce = o.at ? new THREE.Vector3(...o.at) : bx.getCenter(new THREE.Vector3()), R = o.r || bx.getSize(new THREE.Vector3()).length() / 2 || 1, d = R / Math.sin(12 * T.PI / 180) * 0.98; ic.c.position.set(ce.x + d * Math.sin(o.yaw == null ? 0.5 : o.yaw), ce.y + d * (o.up == null ? 0.42 : o.up), ce.z + d * Math.cos(o.yaw == null ? 0.5 : o.yaw)); ic.c.lookAt(ce);
    const r = G.r; r.setRenderTarget(RT); r.setClearColor(0, 0); r.clear(); r.render(ic.s, ic.c); const px = new Uint8Array(size * size * 4); r.readRenderTargetPixels(RT, 0, 0, size, size, px); r.setRenderTarget(null); RT.dispose(); ic.s.remove(obj); if (p) p.add(obj); U.uFade.value = fade; U.uCut.value.w = cut;
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), im = g.createImageData(size, size), lut = G.lut || (G.lut = Uint8Array.from({ length: 256 }, (_, i) => Math.min(255, Math.pow(i / 255, 1 / 2.2) * 262)));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = ((size - 1 - y) * size + x) * 4, b = (y * size + x) * 4; im.data[b] = lut[px[a]]; im.data[b + 1] = lut[px[a + 1]]; im.data[b + 2] = lut[px[a + 2]]; im.data[b + 3] = px[a + 3]; } g.putImageData(im, 0, 0); return cv.toDataURL();
  };

  /* ---------- camera ---------- */
  const Cam = T.cam = { focus: new THREE.Vector3(), yaw: T.PI / 4, pitch: 0.66, dist: 21, fov: 26, mode: 'follow', target: null, shake: 0, cur: { p: new THREE.Vector3(), l: new THREE.Vector3() }, shadow: 20, base: { yaw: T.PI / 4, pitch: 0.66, dist: 21 }, lim: null };
  const orbit = (at, yaw, pitch, d) => new THREE.Vector3(at.x + Math.sin(yaw) * Math.cos(pitch) * d, at.y + Math.sin(pitch) * d, at.z + Math.cos(yaw) * Math.cos(pitch) * d);
  Cam.zoom = () => { const a = G.w / G.h; return a < 1 ? T.lerp(1.32, 1, T.clamp((a - 0.45) / 0.55)) : a > 1.9 ? 0.94 : 1; };
  Cam.snap = function () { if (this.target) { this.focus.copy(this.want()); this.follow(0); } };
  Cam.want = function () { const p = this.target; v2.set(p.x + (p.vx || 0) * 0.32, 0.8 + (p.y || 0), p.z + (p.vz || 0) * 0.32); const L = this.lim; if (L) { v2.x = T.clamp(v2.x, L[0], L[1]); v2.z = T.clamp(v2.z, L[2], L[3]); } return v2; };
  // cinematic shot: {at:[x,y,z], yaw, pitch, dist, fov} or {from:[..], at:[..]}
  const shot = o => { const at = new THREE.Vector3(...o.at); return { l: at, p: o.from ? new THREE.Vector3(...o.from) : orbit(at, o.yaw == null ? Cam.yaw : o.yaw, o.pitch == null ? 0.35 : o.pitch, (o.dist || 10) * (o.raw ? 1 : Cam.zoom())), f: o.fov || 26 }; };
  Cam.go = function (o, dur = 0, ease) { const b = shot(o), a = { p: this.cur.p.clone(), l: this.cur.l.clone(), f: this.fov }, id = this.id = (this.id || 0) + 1; this.mode = 'cine'; if (!dur) { this.cur.p.copy(b.p); this.cur.l.copy(b.l); this.fov = b.f; return Promise.resolve(); } return T.tween(dur, k => { if (this.id !== id) return; this.cur.p.lerpVectors(a.p, b.p, k); this.cur.l.lerpVectors(a.l, b.l, k); this.fov = T.lerp(a.f, b.f, k); }, ease); };
  Cam.follow = function (dur = 1.2) { const id = this.id = (this.id || 0) + 1; if (!dur || this.mode === 'follow') { this.mode = 'follow'; return Promise.resolve(); } this.mode = 'back'; const a = { p: this.cur.p.clone(), l: this.cur.l.clone(), f: this.fov }; this.focus.copy(this.want()); return T.tween(dur, k => { if (this.id !== id) return; const l = this.focus, p = orbit(l, this.base.yaw, this.base.pitch, this.base.dist * this.zoom()); this.cur.p.lerpVectors(a.p, p, k); this.cur.l.lerpVectors(a.l, l, k); this.fov = T.lerp(a.f, 26, k); if (k >= 1) this.mode = 'follow'; }); };
  Cam.update = function (dt) {
    if (this.target) { const w = this.want(), k = 1 - Math.exp(-4.2 * dt); if (this.mode !== 'cine') this.focus.lerp(w, k); }
    if (this.mode === 'follow') { this.yaw = this.base.yaw; this.cur.l.copy(this.focus); this.cur.p.copy(orbit(this.focus, this.base.yaw, this.base.pitch, this.base.dist * this.zoom())); this.fov = 26; } else if (this.mode === 'cine') this.focus.copy(this.cur.l);
    const c = G.cam; c.position.copy(this.cur.p); if (this.shake > 0.001) { const t = Math.floor(T.clock.t * 12); c.position.x += T.noise(t * 3.1, 1, 0) * this.shake; c.position.y += T.noise(1, t * 3.7, 0) * this.shake; this.shake *= Math.exp(-2.2 * dt); }
    { const x = Math.max(0, this.cur.p.distanceTo(this.cur.l) - 25), f = G.scene.fog; f.near = cur.fn + x * 1.1; f.far = cur.ff + x * 2.2; }
    c.lookAt(this.cur.l); if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    const U = T.clay.u, p = this.target; if (p && this.mode === 'follow') { v.set(p.x, 0.7 + (p.y || 0), p.z); const d = v.distanceTo(c.position); v.project(c); U.uCut.value.set(d, p.y || 0, 0, 1); U.uCutS.value.set((v.x * 0.5 + 0.5) * G.pw, (v.y * 0.5 + 0.5) * G.ph, G.ph * 1.75 / (2 * d * Math.tan(this.fov * T.PI / 360)) * 1.5); } else U.uCut.value.w = 0;
  };
})(window.TLT);
