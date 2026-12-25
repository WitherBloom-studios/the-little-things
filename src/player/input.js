/* Keyboard, controller and touch, folded into one small set of actions. */
(function (T) {
  'use strict';
  const I = T.input = { x: 0, y: 0, run: false, keys: {}, touch: false, stick: { x: 0, y: 0 }, q: [] };
  const MAP = { KeyE: 'use', Enter: 'ok', Space: 'ok', Tab: 'inv', KeyI: 'inv', KeyJ: 'journal', Escape: 'pause', KeyQ: 'item' };
  I.press = a => { T.audio.wake(); T.game.action(a); };
  I.init = function () {
    P.init();
    addEventListener('keydown', e => { if (performance.now() - P.at < 600) { e.preventDefault(); return; } P.set(false); if (e.code === 'Tab' || (e.code === 'Space' && e.target === document.body) || e.code.startsWith('Arrow')) { if (!T.ui.menuOpen() || e.code !== 'Tab' || T.ui.book) e.preventDefault(); } if (e.repeat) return; I.keys[e.code] = true; const a = MAP[e.code]; if (a) { if (a === 'ok' && e.target.tagName === 'BUTTON') return; I.press(a); } });
    addEventListener('keyup', e => { I.keys[e.code] = false; }); addEventListener('blur', () => { I.keys = {}; I.stick.x = I.stick.y = 0; if (T.game.on && !T.game.cut && !T.TEST) T.game.action('blur'); });
    const nub = document.getElementById('nub'), pad = document.getElementById('stick'); let id = null, ox = 0, oy = 0;
    const seen = () => { if (!I.touch) { I.touch = true; document.body.classList.add('touch'); } };
    const zone = document.getElementById('touchzone');
    zone.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; seen(); T.audio.wake(); if (id !== null) return; id = e.pointerId; ox = e.clientX; oy = e.clientY; pad.style.left = ox + 'px'; pad.style.top = oy + 'px'; pad.classList.add('on'); try { zone.setPointerCapture(id); } catch (x) { /* synthetic */ } });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; I.stick.x = dx / m; I.stick.y = dy / m; });
    const up = e => { if (e.pointerId !== id) return; id = null; I.stick.x = I.stick.y = 0; nub.style.transform = ''; pad.classList.remove('on'); }; zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    addEventListener('touchstart', seen, { once: true, passive: true });
    for (const b of document.querySelectorAll('[data-act]')) b.addEventListener('click', e => { e.preventDefault(); b.blur(); I.press(b.dataset.act); });
  };
  /* ---------- controllers: buttons become the same actions as keys; on any page of the storybook they move a highlight and press it ---------- */
  const $ = q => document.querySelector(q), shown = e => e.getClientRects().length && !e.disabled;
  const NAMES = { xb: ['A', 'B', 'X', 'Y', 'View', 'Menu', 'RT', 'LB', 'RB'], ps: ['Cross', 'Circle', 'Square', 'Triangle', 'Share', 'Options', 'R2', 'L1', 'R1'], nt: ['B', 'A', 'Y', 'X', '-', '+', 'ZR', 'L', 'R'] };
  const P = I.pad = {
    on: false, i: -1, was: [], calm: [], at: -1e9, last: 0, el: null, key: '', page: '', since: 0, dir: '', next: 0, n: {},
    init() {
      this.brand(''); this.bar = document.createElement('div'); this.bar.id = 'padbar'; document.body.append(this.bar);
      for (const t of ['mousedown', 'touchstart']) addEventListener(t, () => this.set(false), { capture: true, passive: true }); addEventListener('pointerup', () => T.audio.wake(), true); addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === this.i) this.lost(); });
    },
    brand(id) { const a = NAMES[/054c|playstation|dualshock|dualsense|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|joy-?con|switch/i.test(id) ? 'nt' : 'xb']; ['a', 'b', 'x', 'y', 'view', 'menu', 'rt', 'lb', 'rb'].forEach((k, i) => { this.n[k] = a[i]; }); },
    set(v) { if (this.on === v) return; this.on = v; document.body.classList.toggle('pad', v); T.screen.size(); if (!v) { this.focus(null); this.page = ''; this.hint(''); } $('#skip').textContent = v ? `Skip scene (${this.n.menu})` : 'Skip scene'; if (T.game.on) T.ui.hud(); },
    lost() { const w = this.on; this.i = -1; this.was = []; this.calm = []; this.set(false); if (w && T.game.on && !T.game.cut && !T.ui.busy()) T.game.action('blur'); },
    hint(t) { if (this.bar.textContent !== t) this.bar.textContent = t; },
    // which page is on top, if any
    top() { const U = T.ui; for (const [q, f] of [['#err', () => !$('#err').hidden], ['#modal', () => $('#modal').classList.contains('on')], ['#book', () => U.book], ['#insp', () => U.insp], ['#puzzle', () => $('#puzzle').classList.contains('on')], ['#dlg-c', () => U.choice], ['#menu', () => U.menuOn && $('#menu').classList.contains('on')]]) if (f()) return $(q); return null; },
    name(e) { return e ? ['b', 'k', 's', 'a', 'o', 't', 'p'].map(k => e.dataset[k] == null ? '' : k + e.dataset[k]).join('') : ''; },
    focus(e, still) { if (this.el) this.el.classList.remove('gf'); this.el = e; this.key = this.name(e); if (e) { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); e.classList.add('gf'); if (!still) e.scrollIntoView({ block: 'nearest' }); } },
    poll() {
      let g = null; try { const L = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected && p.buttons.length > 9 && p.axes.length > 1); g = L.find(p => p.index !== this.i && p.buttons.some(b => b.pressed)) || L.find(p => p.index === this.i) || L[0]; } catch (x) { /* not allowed here */ }
      if (!g) { if (this.i >= 0) this.lost(); return null; } if (g.index !== this.i) { this.i = g.index; this.was = []; this.calm = []; this.brand(g.id); }
      const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
      // an axis counts once it has been seen at rest, so triggers reported as axes cannot drag Pip about
      const ax = [0, 1, 2, 3].map(i => { const v = g.axes[i] || 0; if (Math.abs(v) < 0.3) this.calm[i] = 1; return this.calm[i] ? v : 0; }), st = (x, y) => Math.hypot(x, y) > 0.22 ? [x, y] : [0, 0], l = st(ax[0], ax[1]), r = st(ax[2], ax[3]);
      const b = g.buttons.map(q => q.pressed || q.value > 0.45), was = this.was, hit = i => b[i] && !was[i], any = b.some((v, i) => v && !was[i]); this.was = b; if (any || Math.hypot(l[0], l[1]) > 0.4 || Math.hypot(r[0], r[1]) > 0.4 || (this.on && b.some(Boolean))) { this.at = now; this.set(true); } if (!this.on) return null; if (any) { T.audio.wake(); T.screen.first(); }
      const top = this.top(); if (top) { this.read(top, now, dt, hit, b, l, r); return null; } if (this.page) { this.page = ''; this.focus(null); this.hint(''); }
      if (T.ui.dlg || T.ui.rollSkip) { if (hit(0) || hit(1) || hit(2)) I.press('use'); else if (hit(9)) I.press('pause'); return null; }
      for (const [i, a] of [[0, 'use'], [2, 'item'], [3, 'inv'], [8, 'journal'], [4, 'journal'], [9, 'pause']]) if (hit(i)) { I.press(a); break; }
      return { x: l[0], y: l[1], run: b[7] || b[1] };
    },
    read(top, now, dt, hit, b, l, r) {
      const U = T.ui, n = this.n, page = top.id + (top.id === 'modal' || top.id === 'puzzle' ? U.modal : top.id === 'book' ? U.book : ''), fresh = page !== this.page, list = () => [...top.querySelectorAll('button:not(.x),input')].filter(shown); if (fresh) { this.page = page; this.since = now; this.focus(null, 1); this.key = ''; }
      let L = list(); if (!L.includes(this.el)) { const k = this.key; this.focus((k && L.find(e => this.name(e) === k)) || L.find(e => e.matches('.slot.sel,nav .on')) || (page === 'modalask' && L.find(e => e.dataset.b === 'n')) || L[0] || null, 1); }
      const e = this.el, back = () => { if (U.modal) { if (U.back) { T.audio.sfx('tap'); U.back(); } } else if (U.book) U.close(); };
      if (top.id === 'insp') { this.hint(''); if (U.insp && (r[0] || r[1] || l[0] || l[1])) { U.insp.ry += (r[0] || l[0]) * dt * 2.6; U.insp.rx = T.clamp(U.insp.rx + (r[1] || l[1]) * dt * 2, -1.2, 1.2); U.insp.held = 1; } if (hit(0) || hit(1) || hit(2) || hit(9)) I.press('pause'); return; }
      if (r[1]) for (const p of top.querySelectorAll('.pg,.card')) p.scrollTop += r[1] * dt * 650;
      this.hint(top.id === 'dlg-c' || top.id === 'puzzle' || top.id === 'err' ? '' : top.id === 'menu' ? `${n.a}: choose` : e && e.type === 'range' ? `Left and right: change    ${n.b}: back` : `${n.a}: choose    ${n.b}: ${top.id === 'book' ? 'close' : 'back'}${U.book === 'jour' ? `    ${n.lb} / ${n.rb}: turn the page` : ''}`);
      let x = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = (b[13] ? 1 : 0) - (b[12] ? 1 : 0); if (!x && !y && Math.hypot(l[0], l[1]) > 0.5) { if (Math.abs(l[0]) > Math.abs(l[1])) x = Math.sign(l[0]); else y = Math.sign(l[1]); }
      const d = x + ',' + y; let step = false; if (fresh) { this.dir = d; this.next = now + 360; } else if (d !== this.dir) { this.dir = d; this.next = now + 360; step = !!(x || y); } else if ((x || y) && now >= this.next) { this.next = now + 120; step = true; }
      if (step) { if (x && e && e.type === 'range') { const v = e.value; if (x > 0) e.stepUp(); else e.stepDown(); if (e.value !== v) e.dispatchEvent(new Event('input', { bubbles: true })); } else this.step(L, x, y, top); return; }
      if (hit(0)) { if (e && e.tagName === 'BUTTON' && !(top.id === 'dlg-c' && now - this.since < 350)) e.click(); return; }      // hurrying the words along must not answer the question
      if (top.id === 'dlg-c') return; if (hit(1)) return back(); if (hit(9) && !U.menuOn) return I.press('pause');
      if (U.book && top.id === 'book') { if (hit(3)) I.press('inv'); else if (hit(8)) I.press('journal'); else if (U.book === 'jour' && (hit(4) || hit(5))) { const t = [...top.querySelectorAll('[data-t]')], i = t.findIndex(q => q.classList.contains('on')), q = t[(i + (hit(5) ? 1 : t.length - 1)) % t.length]; this.focus(q); q.click(); } }
    },
    step(L, x, y, top) {
      if (!this.el) return; const c = e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, q]; }, [ax, ay, a] = c(this.el); let best = null, bs = 1e9;
      for (const e of L) { if (e === this.el) continue; const [bx, by, q] = c(e), f = (bx - ax) * x + (by - ay) * y; if (f < 6 || (x && (q.bottom <= a.top + 4 || q.top >= a.bottom - 4)) || (y && q.bottom > a.top + 4 && q.top < a.bottom - 4)) continue; const s = f + (x ? Math.abs(by - ay) : Math.abs(bx - ax)) * 0.6; if (s < bs) { bs = s; best = e; } }
      if (!best && x) { const m = L.filter(e => { const q = c(e); return (q[0] - ax) * x > a.width / 2; }).sort((p, q) => Math.hypot(c(p)[0] - ax, c(p)[1] - ay) - Math.hypot(c(q)[0] - ax, c(q)[1] - ay)); best = m[0] || null; }
      if (best) { this.focus(best); T.audio.sfx('tap'); } else if (y) for (const p of top.querySelectorAll('.pg,.card')) p.scrollTop += y * 70;
    }
  };
  I.poll = function () {
    const k = I.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), run = !!(k.ShiftLeft || k.ShiftRight);
    if (I.stick.x || I.stick.y) { x = I.stick.x; y = I.stick.y; run = Math.hypot(x, y) > 0.92; }
    const g = P.poll(); if (g) { if (g.x || g.y) { x = g.x; y = g.y; } run = run || g.run; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.x = x; I.y = y; I.run = run;
  };
})(window.TLT);
