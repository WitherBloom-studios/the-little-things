/* The game itself: loop, places, scenes, and what the special objects do. */
(function (T) {
  'use strict';
  const G = T.game = { area: null, on: false, cut: 0, paused: false, fps: 60 };
  G.build = function (id, o) { if (G.area) { if (G.area.def.leave) { G.area.def.leave(G.area); G.area.def.leave = null; } if (G.area.gone) G.area.gone(); G.area.g.remove(T.player.c.g); G.area.dispose(); } const A = new T.Area(id, o); G.area = A; T.clay.u.uFade.value = 0; const d = A.def; d.build(A); A.finish(); T.gfx.scene.add(A.g); const v = f => typeof f === 'function' ? f(A) : f; T.gfx.mood(v(d.mood) || 'noon'); T.audio.music(v(d.music) || 'none'); T.audio.ambience(v(d.amb) || 'none'); T.audio.near = 0; T.cam.base = Object.assign({ yaw: T.PI / 4, pitch: 0.66, dist: 21 }, v(d.cam) || {}); T.cam.lim = v(d.lim) || null; T.cam.shadow = v(d.shadow) || 19; return A; };
  // move Pip to another place
  G.go = async function (id, at, o = {}) {
    const P = T.player; if (G.moving) return; G.moving = true; P.lock++; P.carry = null; T.ui.prompt(null); if (o.sound !== 0) T.audio.sfx(o.sound || 'door'); await T.ui.fade(1, o.out == null ? 0.45 : o.out, o.col || '#0b0808');
    document.getElementById('loading').classList.add('on'); await G.breath(); const A = G.build(id, o); A.g.add(P.c.g); const s = at || A.def.spawn || [0, 0, 0]; P.place(s[0], s[1], s[2] == null ? 0.7 : s[2], A.height ? A.height(s[0], s[1]) : 0); T.cam.target = P.p; T.cam.follow(0); T.cam.snap(); T.S.area = id; if (o.before) await o.before(A); document.getElementById('loading').classList.remove('on');
    T.ui.hudOn(o.hud !== false); T.ui.hud(); G.autosave(); G.moving = false; P.lock--; const e = A.def.enter ? A.def.enter(A, o) : null; if (o.hold) await e; else T.guard(e); if (!o.dark) await T.ui.fade(0, 0.6); T.guard(A.def.after && A.def.after(A, o)); return A;
  };
  G.breath = () => T.auto ? Promise.resolve() : new Promise(r => requestAnimationFrame(() => setTimeout(r, 20)));
  G.cutscene = async function (fn, o = {}) { G.cut++; T.player.lock++; T.ui.prompt(null); if (o.bars !== false) T.ui.bars(true); try { await fn(); } catch (e) { console.error(e); T.onError(e); } finally { G.cut--; T.player.lock--; if (!G.cut) { T.clock.speed = 1; T.ui.bars(false); if (T.cam.mode === 'cine' && !o.keepCam) T.cam.follow(0.9); G.autosave(); } } };
  G.skip = function () { if (G.cut) T.clock.speed = 14; };
  G.autosave = function () { if (G.on && !G.noSave && T.S.area !== 'memory' && T.S.area !== 'toyroom') T.save.write(); };
  G.reach = async function (x, z) { T.player.c.face(x, z); T.guard(T.player.c.do('pick', 0.6)); await T.wait(0.3); };
  G.action = function (a) {
    const U = T.ui; if (!G.ready) return; if (U.modal) { if (a === 'pause' && U.back) U.back(); return; } if (U.menuOn) return; if (U.rollSkip) { if (a === 'ok' || a === 'pause' || a === 'use') U.rollSkip(); return; }
    if (U.insp) { if (['ok', 'use', 'pause', 'inv'].includes(a) && U.insp.t > 0.25) U.insp.close(); return; } if (U.book) { if (a === 'pause' || (a === 'inv' && U.book === 'inv') || (a === 'journal' && U.book === 'jour')) U.close(); else if (a === 'journal') U.journal(); else if (a === 'inv') U.inventory(); return; }
    if (U.choice) return; if (U.dlg) { if (a === 'ok' || a === 'use') U.dlg.next(); else if (a === 'pause') G.skip(); return; } if (G.cut) { if (a === 'pause') G.skip(); return; } if (!G.on || G.moving) return;
    if (a === 'pause' || a === 'blur') return a === 'blur' && T.player.locked ? undefined : U.pause(); if (T.player.locked) return; if (a === 'use' || a === 'ok') T.guard(T.interact.use()); if (a === 'inv' && T.S.f.bag) U.inventory(); if (a === 'journal' && T.S.f.bag) U.journal(); if (a === 'item' && T.S.equip) T.guard(T.inv.use(T.S.equip));
  };
  G.step = function (dt) { // one slice of game time
    T.clock.step(dt); T.ui.step(dt); if (!G.area) return; T.player.update(dt); G.area.update(dt); T.cam.update(dt); if (G.on) T.S.time += dt;
  };
  let last = 0, acc = 0, slow = 0, frames = 0;
  G.frame = function (ms) {
    requestAnimationFrame(G.frame); let dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms; T.input.poll(); if (T.hold) return; const pause = !!(T.ui.book || T.ui.modal && !T.ui.menuOn || T.ui.insp);
    if (!pause) { const sp = T.clock.speed, n = Math.max(1, Math.ceil(dt * sp / 0.05)); for (let i = 0; i < n; i++) G.step(dt * sp / n); T.interact.update(); } T.gfx.render(dt); T.audio.update();
    // if the machine struggles, quietly step the picture down once
    if (T.opt.quality == null && G.on && !T.TEST) { frames++; acc += dt; if (acc > 4) { const f = frames / acc; if (f < 27 && T.gfx.quality > 0) { if (++slow > 1) { slow = 0; T.gfx.setQuality(T.gfx.quality - 1); } } else slow = 0; frames = acc = 0; } }
  };
  /* ---------- the red button: remember what was here ---------- */
  G.pulse = async function () {
    const A = G.area; if (A.remember > 0) return; T.guard(T.player.c.do('hug', 1.2)); T.audio.sfx('heart'); await T.wait(0.35); T.audio.sfx('mem'); const u = T.clay.u.uFade, f0 = A.fade || 0, c = T.gfx.comp.uniforms, D = A.rememberFor || 7; A.remember = D; if (!T.S.f.pulsed) { T.S.f.pulsed = 1; }
    if (T.opt.shake) T.guard(T.tween(0.7, k => { c.warp.value = Math.sin(k * T.PI) * 0.5; })); const gs = A.ghosts || []; for (const g of gs) { g.g.visible = true; if (g.on) g.on(); }
    T.guard((async () => { await T.tween(0.8, k => { u.value = T.lerp(f0, f0 * 0.12, k); c.mem.value = k * 0.6; for (const g of gs) g.set(1 - k * 0.94); }); await T.wait(D - 2.3); await T.tween(1.5, k => { u.value = T.lerp(f0 * 0.12, f0, k); c.mem.value = 0.6 * (1 - k); for (const g of gs) g.set(0.06 + k * 0.94); }); for (const g of gs) { g.g.visible = false; if (g.off) g.off(); } A.remember = 0; if (A.onForget) A.onForget(); })()); if (!gs.length && !f0) await T.narrate('The colours jump up brighter for a moment. Everything here is still here.');
  };
  // something that exists only while it is remembered
  T.Area.prototype.ghost = function (fn, o = {}) { const mat = T.clay.material({}), u = mat.userData.u; u.uGhost.value = 1; u.uFadeK.value = 0; const b = new T.clay.Builder(o.seed || 5); fn(b); const g = b.build({ clay: mat, ground: mat, glow: T.clay.mats.glow }, { cast: false }); g.visible = false; this.g.add(g); const e = { g, set: v => { u.uGhost.value = v; }, ...o }; (this.ghosts = this.ghosts || []).push(e); return e; };
  G.ring = async function () { const A = G.area; T.guard(T.player.c.do('wave', 1.1)); await T.wait(0.25); T.audio.sfx('bell'); if (T.opt.shake) T.guard(T.tween(0.9, k => { T.gfx.comp.uniforms.warp.value = Math.sin(k * T.PI) * 0.22; })); if (A.onRing) await A.onRing(); else await T.narrate('Nobody else hears it. Nothing here is hiding.'); };
  const near = (l, r = 2.1) => (l || []).find(s => !s.done && Math.hypot(s.x - T.player.p.x, s.z - T.player.p.z) < (s.r || r));
  G.door = async function () { const s = near(G.area.doorSpots); if (!s) { T.guard(T.player.c.do('shrug')); return T.narrate('The little door wants a bare patch of wall that somebody has already drawn on.'); } s.done = 1; T.player.c.face(s.x, s.z); await G.reach(s.x, s.z); await s.fn(); };
  G.shade = async function () { const s = near(G.area.shadeSpots, 2.4); if (!s) { T.guard(T.player.c.do('shrug')); return T.narrate('The shadow presses itself against the glass. There is no lamp here for it to stand in front of.'); } T.player.c.face(s.x, s.z); await s.fn(); };
  /* ---------- the figure at the end of the street ---------- */
  T.Area.prototype.watcher = function (x, z, yaw, o = {}) { const c = T.puppet('forgetter'); c.at(x, z, yaw, o.y || 0); this.g.add(c.g); this.npcs.push(c); c.near = false; c.key2 = 'forgetter'; const u = c.mat.userData.u; const fade = async (to, d) => { const a = u.uGhost.value; await T.tween(d, k => { u.uGhost.value = T.lerp(a, to, k); }); if (to >= 1) { this.g.remove(c.g); this.npcs = this.npcs.filter(n => n !== c); c.gone = 1; } }; c.vanish = (d = 1.4) => fade(1, d); c.appear = (d = 1) => { u.uGhost.value = 1; return fade(0, d); }; c.g.traverse(m => { m.castShadow = o.shadow !== false; }); if (o.flee) this.upd.push(() => { if (c.gone || c.going) return; const d = Math.hypot(T.player.p.x - c.p.x, T.player.p.z - c.p.z); if (d < o.flee) { c.going = 1; T.audio.sfx('forget'); T.guard(c.vanish(0.9)); T.S.people.forgetter = 1; if (o.on) o.on(); } }); return c; };

  /* ---------- starting, continuing, the title ---------- */
  G.fresh = async function (slot) { T.save.slot = slot; T.S = T.save.fresh(); T.S.ch = 1; G.leaveMenu(); T.save.write(); await G.go('home', null, { sound: 0, out: 0.8, dark: true, fresh: true }); };
  G.cont = async function (slot) { if (!T.save.load(slot)) return; G.leaveMenu(); const S = T.S; await G.go(T.areas[S.area] ? S.area : 'square', [S.x, S.z, S.yaw], { sound: 0, out: 0.6, resume: true }); };
  G.leaveMenu = function () { document.getElementById('menu').classList.remove('on'); T.ui.menuOn = false; G.on = true; T.clock.speed = 1; T.clock.clear(); G.cut = 0; T.player.lock = 0; G.moving = false; T.ui.dlg = null; T.ui.choice = null; T.gfx.comp.uniforms.warp.value = 0; T.gfx.comp.uniforms.mem.value = 0; document.getElementById('dlg').classList.remove('on'); T.ui.bars(false); };
  G.toMenu = async function () { G.on = false; T.clock.clear(); G.cut = 0; T.clock.speed = 1; T.ui.hudOn(false); T.ui.prompt(null); T.ui.bars(false); G.moving = false; T.ui.dlg = null; document.getElementById('dlg').classList.remove('on'); await T.ui.fade(1, 0.5); G.menu(); };
  G.menu = async function () { const keep = T.S; T.S = T.save.fresh(); T.S.ch = 0; T.ui.menuOn = true; T.ui.hudOn(false); const A = G.build('menu'); A.g.add(T.player.c.g); T.player.lock = 1; T.player.carry = null; T.cam.target = null; T.S = keep; const c = T.save.last(), m = document.getElementById('menu'); m.classList.add('on'); const bc = m.querySelector('[data-b=cont]'); bc.hidden = c < 0; m.querySelector('[data-b=load]').hidden = c < 0; const e = T.save.ending(); m.querySelector('.ends').textContent = e.length ? `Endings found: ${e.length} of 3` : ''; T.guard(A.def.show(A)); await T.ui.fade(0, 1.2); };
})(window.TLT);
