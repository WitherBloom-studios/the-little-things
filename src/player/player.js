/* Pip under the player's control: camera-relative steering, momentum, collision, carrying. */
(function (T) {
  'use strict';
  class Player {
    constructor() { this.c = T.puppet('pip'); this.p = this.c.p; this.lock = 0; this.carry = null; this.step = 0; this.still = 0; this.r = 0.3; }
    place(x, z, yaw, y = 0) { this.p.vx = this.p.vz = 0; this.c.stop(); this.c.at(x, z, yaw, y); this.c.speed = 0; }
    get locked() { return this.lock > 0; }
    update(dt) {
      const c = this.c, p = this.p, I = T.input, A = T.game.area; c.mats.clay.userData.u.uOwnFade.value = 0; c.bag.visible = !!T.S.f.bag;
      if (this.locked) { p.vx = p.vz = 0; if (!c.goal) c.speed = 0; }
      else {
        c.goal = null; const cy = T.cam.base.yaw, mag = Math.hypot(I.x, I.y), top = (I.run ? 5.7 : 3.3) * (this.carry ? 0.78 : 1) * (A.slow || 1), wx = (Math.cos(cy) * I.x + Math.sin(cy) * I.y) * top, wz = (-Math.sin(cy) * I.x + Math.cos(cy) * I.y) * top;
        const k = 1 - Math.exp(-(mag > 0.05 ? 11 : 15) * dt); p.vx += (wx - p.vx) * k; p.vz += (wz - p.vz) * k; if (Math.hypot(p.vx, p.vz) < 0.04) p.vx = p.vz = 0;
        const n = Math.ceil(Math.hypot(p.vx, p.vz) * dt / 0.12) || 1, ox = p.x, oz = p.z; for (let i = 0; i < n; i++) { p.x += p.vx * dt / n; p.z += p.vz * dt / n; A.collide(p, this.r); }
        const rs = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4); c.speed = mag > 0.05 ? Math.min(rs, 6) : Math.hypot(p.vx, p.vz) > 0.6 ? rs : 0;
        if (mag > 0.08) { c.wantYaw = Math.atan2(wx, wz); this.still = 0; if (c.act && c.act !== 'pick') c.act = null; } else this.still += dt;
        if (this.still > 7 && !c.act && !this.carry) { this.still = 0; c.do(['look', 'tilt', 'hop', 'think'][Math.random() * 4 | 0]); }
      }
      const h = A.height ? A.height(p.x, p.z) : 0; if (!this.fixY) p.y = T.damp(p.y, h, 14, dt);
      c.hold = !!this.carry; c.update(dt); if (c.speed > 0.4) { this.step += c.speed * dt; if (this.step > (c.speed > 4 ? 1.25 : 0.85)) { this.step = 0; T.audio.step(A.ground || 'grass', c.speed > 4); if (A.onStep) A.onStep(p); } }
      if (this.carry) { const o = this.carry.g; o.position.set(p.x, p.y + 1.18 * c.scale + c.pose.y + (this.carry.lift || 0), p.z); o.rotation.set(0, c.yaw + (this.carry.ry || 0), c.pose.rz * 0.7); }
    }
  }
  T.Player = Player;
})(window.TLT);
