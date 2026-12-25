/* Keyboard, gamepad and touch, folded into one small set of actions. */
(function (T) {
  'use strict';
  const I = T.input = { x: 0, y: 0, run: false, keys: {}, touch: false, stick: { x: 0, y: 0 }, q: [] };
  const MAP = { KeyE: 'use', Enter: 'ok', Space: 'ok', Tab: 'inv', KeyI: 'inv', KeyJ: 'journal', Escape: 'pause', KeyQ: 'item' };
  I.press = a => { T.audio.wake(); T.game.action(a); };
  I.init = function () {
    addEventListener('keydown', e => { if (e.code === 'Tab' || (e.code === 'Space' && e.target === document.body) || e.code.startsWith('Arrow')) { if (!T.ui.menuOpen() || e.code !== 'Tab' || T.ui.book) e.preventDefault(); } if (e.repeat) return; I.keys[e.code] = true; const a = MAP[e.code]; if (a) { if (a === 'ok' && e.target.tagName === 'BUTTON') return; I.press(a); } });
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
  const was = {};
  I.poll = function () {
    const k = I.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), run = !!(k.ShiftLeft || k.ShiftRight);
    if (I.stick.x || I.stick.y) { x = I.stick.x; y = I.stick.y; run = Math.hypot(x, y) > 0.92; }
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (g) { const ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.hypot(ax, ay) > 0.22) { x = ax; y = ay; } if (g.buttons[7] && g.buttons[7].pressed || g.buttons[1] && g.buttons[1].pressed) run = true; [[0, 'use'], [2, 'item'], [3, 'inv'], [8, 'journal'], [9, 'pause']].forEach(([i, a]) => { const d = g.buttons[i] && g.buttons[i].pressed; if (d && !was[i]) I.press(a); was[i] = d; }); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.x = x; I.y = y; I.run = run;
  };
})(window.TLT);
