/* Puppets. Bodies move smoothly, but poses only change on a 12-a-second beat, faces swap
   replacement mouths, and the clay surface shifts whenever a "hand" has touched it. */
(function (T) {
  'use strict';
  const K = T.pal, PI = T.PI;
  const P0 = () => ({ y: 0, rx: 0, rz: 0, ry: 0, sq: 0, hx: 0, hy: 0, hz: 0, alx: 0, alz: 0, arx: 0, arz: 0, ll: 0, lr: 0, lid: 0, bl: 0, br: 0, by: 0, px: 0, py: 0 });
  class Puppet {
    constructor(def, o = {}) {
      this.def = def; this.name = def.name; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.mat = T.clay.material({ scale: def.texScale || 0.62, bump: def.bump || 0.5, fadeK: def.fadeK == null ? 0.3 : def.fadeK, noCut: 1 }); this.mats = { clay: this.mat, glow: T.clay.mats.glow };
      this.p = { x: 0, y: 0, z: 0, vx: 0, vz: 0 }; this.yaw = 0; this.wantYaw = null; this.pose = P0(); this.tick = 0; this.beat = 0; this.t = Math.random() * 20; this.mood = 'calm'; this.act = null; this.actT = 0; this.blink = 2; this.blinkT = 0; this.look = null; this.talk = 0; this.speed = 0; this.phase = 0; this.scale = def.scale || 1; this.held = null; this.hold = false; this.sit = 0;
      this.j = {}; def.build(this, o); if (this.head && this.head.parent !== this.body && !this.head.parent) this.body.add(this.head); this.setMouth('flat'); this.g.scale.setScalar(this.scale); this.key = 0; this.applyPose();
    }
    part(name, parent, pos, fn, seed = 1) { const g = T.clay.sculpt(seed + (this.def.seed || 0) * 13, fn, this.mats); if (pos) g.position.set(...pos); (parent || this.body).add(g); if (name) this.j[name] = g; return g; }
    joint(name, parent, pos) { const g = new THREE.Group(); g.position.set(...pos); (parent || this.body).add(g); this.j[name] = g; return g; }
    // eyes: big clay balls with a rim, a movable pupil and an eyelid of body colour
    eyes(parent, o) {
      this.eyeL = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * o.x, o.y, o.z); g.rotation.set(0, s * (o.out || 0.12), 0); parent.add(g); const R = o.r;
        this.part(null, g, null, b => { b.ball(0, 0, 0, R * 2, o.white || '#f3e4cb', { seg: 16, lump: 0.02, shade: 0 }); if (o.rim) b.ring(0, 0, -R * 0.05, R * 1.02, R * 0.21, o.rim, { r: [PI / 2, 0, 0], n: 20, seg: 7, lump: 0.02 }); }, 3 + s);
        const pu = new THREE.Group(); g.add(pu); this.part(null, pu, null, b => { b.ball(0, 0, R * 0.93, [R * (o.pu || 0.42), R * (o.pu || 0.42), R * 0.2], o.pc || '#231b1c', { seg: 10, lump: 0, shade: 0, v: 0 }); b.ball(R * 0.07, R * 0.08, R * 1.03, R * 0.1, '#ffffff', { seg: 5, lump: 0, shade: 0, v: 0 }); });
        const lid = this.part(null, g, null, b => { b.put(T.clay.lathe([[0.0, 0.5], [0.0, 0.5]], 3), { s: 0, lump: 0 }); b.ball(0, 0, 0, R * 2.13, o.lid, { seg: 14, lump: 0.01, d: v => { if (v.y < 0) v.y *= 0.06; } }); }); lid.rotation.x = -1.5; this.eyeL.push({ g, pu, lid, s, R });
        if (o.brow) { const b2 = this.part(null, g, [0, R * (o.browY || 1.42), R * 0.25], b => b.coil([[-R * 0.62, -R * 0.12, 0], [0, R * 0.08, 0.02], [R * 0.62, -R * 0.12, 0]], [R * 0.11, R * 0.13], o.brow, { n: 5, seg: 6 }), 9); this.eyeL[this.eyeL.length - 1].brow = b2; b2.userData.y = b2.position.y; b2.userData.t = o.tilt || 0.14; } }
    }
    mouths(parent, pos, w, o = {}) { const c = o.c || '#3a201c', M = this.M = {}; const mk = (k, fn) => { M[k] = this.part(null, parent, pos, fn, 5); M[k].visible = false; }; const r = o.r || 0.014;
      mk('flat', b => b.coil([[-w, 0.005, 0], [0, -0.005, 0.02], [w, 0.012, 0]], r, c, { n: 6, seg: 5, lump: 0, shade: 0 })); mk('smile', b => b.coil([[-w, 0.045, 0], [-w * 0.5, -0.015, 0.018], [w * 0.5, -0.015, 0.018], [w, 0.045, 0]], r * 1.1, c, { n: 9, seg: 5, lump: 0, shade: 0 })); mk('sad', b => b.coil([[-w * 0.8, -0.035, 0], [0, 0.02, 0.02], [w * 0.8, -0.035, 0]], r * 1.1, c, { n: 7, seg: 5, lump: 0, shade: 0 }));
      mk('open', b => { b.ball(0, -0.01, 0, [w * 1.25, w * 1.0, 0.05], c, { seg: 10, lump: 0, shade: 0 }); b.ball(0, -w * 0.28, 0.014, [w * 0.7, w * 0.36, 0.04], '#c9605a', { seg: 8, lump: 0, shade: 0 }); }); mk('o', b => b.ball(0, 0, 0, [w * 0.62, w * 0.78, 0.05], c, { seg: 9, lump: 0, shade: 0 })); mk('grin', b => { b.ball(0, 0, 0, [w * 1.7, w * 0.9, 0.05], c, { seg: 11, lump: 0, shade: 0, d: v => { if (v.y > 0.1) v.y = 0.1 + (v.y - 0.1) * 0.1; } }); b.ball(0, 0.004, 0.012, [w * 1.35, w * 0.22, 0.04], '#f6eddc', { seg: 8, lump: 0, shade: 0 }); }); }
    setMouth(m) { if (!this.M || this.mouth === m) return; for (const k in this.M) this.M[k].visible = k === m; this.mouth = m; }
    at(x, z, yaw, y = 0) { this.p.x = x; this.p.z = z; this.p.y = y; if (yaw != null) { this.yaw = yaw; this.wantYaw = yaw; } this.g.position.set(x, y, z); this.g.rotation.y = this.yaw; return this; }
    face(x, z) { this.wantYaw = Math.atan2(x - this.p.x, z - this.p.z); }
    do(a, dur) { this.act = a; this.actT = 0; this.actD = dur || ACT[a] && ACT[a].d || 1; return T.wait(this.actD); }
    say(on) { this.talk = on ? 1 : 0; if (!on) this.setMouth(this.restMouth()); }
    restMouth() { return { calm: 'flat', happy: 'smile', sad: 'sad', scared: 'o', worried: 'sad', blank: 'flat', angry: 'flat' }[this.mood] || 'flat'; }
    setMood(m) { this.mood = m; if (!this.talk) this.setMouth(this.restMouth()); return this; }
    // walk along points; returns when there
    async walk(pts, sp = 1.7) { const id = this.wid = (this.wid || 0) + 1; for (const q of pts) { this.goal = q; this.gs = sp; await T.until(() => this.wid !== id || !this.goal); if (this.wid !== id) return; } this.speed = 0; }
    stop() { this.wid = (this.wid || 0) + 1; this.goal = null; this.speed = 0; }
    update(dt) {
      this.t += dt; if (this.goal) { const dx = this.goal[0] - this.p.x, dz = this.goal[1] - this.p.z, d = Math.hypot(dx, dz), s = this.gs * dt; if (d < Math.max(0.06, s)) { this.goal = null; this.speed = 0; } else { this.p.x += dx / d * s; this.p.z += dz / d * s; this.wantYaw = Math.atan2(dx, dz); this.speed = this.gs; } }
      if (this.wantYaw != null) { const d = T.angDiff(this.yaw, this.wantYaw), k = 1 - Math.exp(-(this.turn || 11) * dt); this.yaw += d * k; }
      this.phase += this.speed * dt * (this.def.stride || 3.4) / this.scale; this.actT += dt; if (this.act && this.actT > this.actD) this.act = null;
      this.g.position.set(this.p.x, this.p.y, this.p.z); this.g.rotation.y = this.yaw; this.tick += dt; const F = 1 / 12; if (this.tick >= F) { this.tick = this.tick % F; this.beat++; this.poseStep(); if (this.beat % 4 === 0) { this.key++; T.clay.boil(this.mat, this.key % 9); } }
    }
    poseStep() {
      const t = this.t, w = P0(), sp = this.speed, run = T.clamp(sp / 5), ph = this.phase, D = this.def, idle = sp < 0.15;
      if (!idle) { const a = T.lerp(0.55, 1.0, run); w.ll = Math.sin(ph) * a; w.lr = -Math.sin(ph) * a; w.y = Math.abs(Math.cos(ph)) * (0.05 + run * 0.09); w.rz = Math.sin(ph) * 0.07; w.rx = 0.05 + run * 0.17; w.alx = -Math.sin(ph) * a; w.arx = Math.sin(ph) * a; w.alz = 0.25 + run * 0.3; w.arz = 0.25 + run * 0.3; w.sq = -Math.abs(Math.sin(ph)) * 0.04 * (1 + run); w.hz = -Math.sin(ph) * 0.04; }
      else { w.sq = Math.sin(t * 2.1) * 0.014; w.alz = 0.12 + Math.sin(t * 2.1) * 0.03; w.arz = w.alz; const g = Math.floor(t / 2.7) * 13.7; w.hy = T.noise(g, 1, 0) * 0.5; w.px = T.noise(g, 1, 0) * 0.9; w.py = T.noise(g, 5, 0) * 0.4; w.hz = T.noise(g, 9, 0) * 0.08; }
      const m = this.mood; if (m === 'happy') { w.by = 0.12; } if (m === 'sad') { w.hx += 0.2; w.lid = 0.38; w.bl = 0.42; w.br = 0.42; w.rx += 0.06; } if (m === 'worried') { w.bl = 0.4; w.br = 0.4; w.by = 0.06; } if (m === 'scared') { w.by = 0.2; w.bl = 0.35; w.br = 0.35; w.sq -= 0.05; w.rz += this.beat % 2 ? 0.025 : -0.025; } if (m === 'blank') { w.lid = 0.3; w.px = 0; w.py = 0; w.hy *= 0.3; w.by = -0.04; } if (m === 'angry') { w.bl = -0.35; w.br = -0.35; w.by = -0.08; }
      if (this.look) { const L = this.look, dx = L.x - this.p.x, dz = L.z - this.p.z, a = T.angDiff(this.yaw, Math.atan2(dx, dz)), e = Math.atan2((L.y == null ? 0.8 : L.y) - (this.p.y + (D.eyeY || 1) * this.scale), Math.hypot(dx, dz)); w.hy = T.clamp(a, -0.85, 0.85); w.px = T.clamp(a * 1.6, -1, 1); w.hx += T.clamp(-e, -0.5, 0.45); w.py = T.clamp(e * 1.6, -1, 1); }
      if (this.hold) { w.alx = w.arx = -2.75; w.alz = w.arz = 0.12; }
      if (this.sit) { w.ll = w.lr = -1.45; }
      if (this.act && ACT[this.act]) ACT[this.act].f(w, this.actT / this.actD, this.actT, this);
      if (D.pose) D.pose(w, this);
      if (this.talk) { const c = ['open', 'flat', 'o', 'open', 'smile', 'o']; if (this.beat % 2 === 0) this.setMouth(c[(Math.random() * c.length) | 0]); w.hx += Math.sin(t * 9) * 0.035; w.arx += this.hold ? 0 : -0.3 - Math.sin(t * 5) * 0.2; w.arz += this.hold ? 0 : 0.14; }
      if (this.blinkT > 0) { this.blinkT--; w.lid = 1; } else if ((this.blink -= 1 / 12) < 0) { this.blink = 1.5 + Math.random() * 3.4; this.blinkT = 2; }
      const q = this.pose; for (const k in q) q[k] += (w[k] - q[k]) * (k === 'lid' ? 0.8 : k === 'll' || k === 'lr' || k === 'y' ? 0.75 : 0.45); this.applyPose();
    }
    applyPose() {
      const q = this.pose, j = this.j, B = this.body; B.position.y = q.y - (this.sit || 0); B.rotation.set(q.rx, q.ry, q.rz); B.scale.set(1 - q.sq * 0.6, 1 + q.sq, 1 - q.sq * 0.6);
      if (j.head) j.head.rotation.set(q.hx, q.hy, q.hz); if (j.armL) j.armL.rotation.set(q.alx, 0, -q.alz); if (j.armR) j.armR.rotation.set(q.arx, 0, q.arz); if (j.legL) j.legL.rotation.x = q.ll; if (j.legR) j.legR.rotation.x = q.lr;
      if (this.eyeL) for (const e of this.eyeL) { e.pu.rotation.set(-q.py * 0.42, q.px * 0.48 - e.g.rotation.y * 0.6, 0); e.lid.rotation.x = T.lerp(-1.25, 0.62, q.lid); e.lid.visible = q.lid > 0.12; if (e.brow) { e.brow.position.y = e.brow.userData.y + q.by * e.R; e.brow.rotation.z = e.s * -(e.s < 0 ? q.bl : q.br) + e.s * -e.brow.userData.t; } }
      if (this.def.after) this.def.after(this, q);
    }
    dispose() { T.clay.dispose(this.g); this.mat.dispose(); }
  }
  const S = Math.sin; const env = k => S(T.clamp(k) * PI);
  const ACT = Puppet.ACT = {
    pick: { d: 0.7, f(w, k) { const e = env(k); w.rx = e * 0.75; w.alx = w.arx = -e * 1.5; w.y = -e * 0.06; w.lid = e * 0.3; } },
    nod: { d: 0.9, f(w, k) { w.hx = Math.abs(S(k * PI * 2)) * 0.5; w.rx = Math.abs(S(k * PI * 2)) * 0.16; w.py = -0.5; } },
    shake: { d: 1.0, f(w, k) { w.hy = S(k * PI * 4) * 0.7 * (1 - k * 0.4); w.ry = S(k * PI * 4) * 0.35; w.px = 0; } },
    tilt: { d: 1.3, f(w, k) { const e = env(k); w.hz = e * 0.42; w.rz = e * 0.16; w.bl = e * 0.5; w.br = -e * 0.4; w.by = 0.18 * e; } },
    wave: { d: 1.5, f(w, k, t) { const e = T.smooth(0, 0.15, k) * T.smooth(1, 0.85, k); w.arx = -2.7 * e; w.arz = (0.35 + S(t * 13) * 0.4) * e; w.y = Math.abs(S(t * 7)) * 0.06; w.by = 0.18; } },
    hop: { d: 0.8, f(w, k) { w.y = env(k) * 0.55; w.sq = k < 0.12 || k > 0.9 ? -0.2 : 0.1; w.alz = w.arz = env(k) * 1.8; w.by = 0.25; } },
    cheer: { d: 1.6, f(w, k, t) { w.y = Math.abs(S(t * 8)) * 0.24; w.alx = w.arx = -2.7; w.alz = w.arz = 0.3 + S(t * 16) * 0.16; w.by = 0.24; } },
    startle: { d: 1.0, f(w, k) { const e = 1 - T.smooth(0.3, 1, k); w.y = env(k * 3) * (k < 0.33 ? 0.3 : 0); w.rx = -0.3 * e; w.alz = w.arz = 1.6 * e; w.by = 0.34 * e; w.sq = 0.12 * e; } },
    shrug: { d: 1.2, f(w, k) { const e = env(k); w.alz = w.arz = 0.9 * e; w.alx = w.arx = -0.9 * e; w.hz = 0.2 * e; w.by = 0.2 * e; } },
    think: { d: 2.0, f(w, k, t) { w.arx = -2.1; w.arz = -0.15; w.hz = 0.16; w.py = 0.7; w.px = 0.5; w.bl = 0.35; w.br = -0.3; w.hx = -0.1; } },
    look: { d: 1.8, f(w, k) { w.hy = S(k * PI * 2) * 0.85; w.px = S(k * PI * 2); } },
    offer: { d: 1.6, f(w, k) { const e = T.smooth(0, 0.3, k); w.alx = w.arx = -1.45 * e; w.alz = w.arz = -0.1; w.by = 0.16; w.py = 0.4; } },
    push: { d: 1.0, f(w, k, t) { w.rx = 0.36; w.alx = w.arx = -1.5; w.ll = S(t * 9) * 0.5; w.lr = -w.ll; } },
    point: { d: 3.2, f(w, k) { const e = T.smooth(0, 0.35, k); w.arx = -1.5 * e; w.arz = 0.1; } },
    sleep: { d: 999, f(w, k, t) { w.lid = 1; w.sq = S(t * 1.5) * 0.04; w.hx = 0.1; w.alz = w.arz = 0; } },
    hug: { d: 2.4, f(w, k) { const e = env(k); w.alx = w.arx = -1.35 * e; w.alz = w.arz = -0.45 * e; w.lid = e; w.rx = 0.12 * e; } },
    wipe: { d: 1.6, f(w, k, t) { const e = env(k); w.arx = -2.3 * e; w.arz = -0.3 * e; w.hx = 0.25 * e; w.hz = S(t * 9) * 0.06; w.lid = e; } },
    work: { d: 2.2, f(w, k, t) { w.arx = -1.1 + S(t * 10) * 0.45; w.alx = -0.9; w.hx = 0.3; w.rx = 0.12; } }
  };
  T.Puppet = Puppet;
})(window.TLT);
