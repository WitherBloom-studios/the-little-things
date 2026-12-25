/* Finds the nearest thing worth touching, shows its prompt, and runs it. */
(function (T) {
  'use strict';
  const X = T.interact = { cur: null };
  X.find = function () {
    const P = T.player, A = T.game.area; if (!A || P.locked || T.game.cut || T.ui.busy()) return null;
    if (P.carry) { const s = A.nearSocket(); return { put: true, label: s ? (s.label || 'Place ' + P.carry.label) : 'Set down ' + P.carry.label, x: s ? s.x : P.p.x, z: s ? s.z : P.p.z, y: P.p.y + 2.35, key: s ? 'sock' : 'down' }; }
    let best = null, bd = 1e9; const f = P.c.yaw; for (const h of A.hots) { if (h.dead) continue; const dx = h.x - P.p.x, dz = h.z - P.p.z, d = Math.hypot(dx, dz); if (d > h.r) continue; if (h.when && !h.when()) continue; const s = d + Math.abs(T.angDiff(f, Math.atan2(dx, dz))) * 0.35 - (h.pri || 0); if (s < bd) { bd = s; best = h; } }
    return best && { hot: best, label: typeof best.label === 'function' ? best.label() : best.label, x: best.x, z: best.z, y: (best.high || 1.5), key: best };
  };
  X.use = async function () { const c = X.find(); if (!c) return false; const P = T.player; if (c.put) { await T.game.area.putDown(); return true; } P.lock++; try { if (c.hot.npc) { P.c.face(c.x, c.z); c.hot.npc.stop(); c.hot.npc.face(P.p.x, P.p.z); } else if (c.hot.turn !== false) P.c.face(c.x, c.z); T.audio.sfx('tap'); await c.hot.act(c.hot); } finally { P.lock--; } return true; };
  const v = new THREE.Vector3();
  X.update = function () { const c = X.cur = X.find(); if (!c) return T.ui.prompt(null); v.set(c.x, c.y, c.z).project(T.gfx.cam); T.ui.prompt(c.label, (v.x * 0.5 + 0.5) * T.gfx.w, (0.5 - v.y * 0.5) * T.gfx.h); };
})(window.TLT);
