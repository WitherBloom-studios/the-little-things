/* Full screen everywhere, and the extra manners an Xbox needs: Edge there drives a mouse
   pointer until the player picks "Use game controls", and B means "leave the page".
   Add ?xbox to the address to see the Xbox version on a computer. */
(function (T) {
  'use strict';
  const D = document, E = D.documentElement, S = T.screen = { xbox: /xbox/i.test(navigator.userAgent) || /[?&]xbox\b/.test(location.search), tried: false };
  const el = () => D.fullscreenElement || D.webkitFullscreenElement || null, ask = E.requestFullscreen || E.webkitRequestFullscreen;
  S.app = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !el() || navigator.standalone === true;
  S.can = () => !!ask && (D.fullscreenEnabled || D.webkitFullscreenEnabled) && !S.app();
  S.ios = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !S.app();
  S.on = () => !!el(); S.word = () => S.on() ? 'Leave full screen' : 'Full screen';
  S.enter = async () => { if (!S.can() || S.on()) return S.on(); try { await ask.call(E, { navigationUI: 'hide' }); return true; } catch (e) { return false; } };
  S.toggle = async () => { S.tried = true; if (S.on()) { try { await (D.exitFullscreen || D.webkitExitFullscreen).call(D); } catch (e) { /* already out */ } } else if (!(await S.enter())) T.ui.toast('Full screen did not open', S.xbox ? 'Press the View button on the controller instead' : 'Try the browser\u2019s own menu'); S.sync(); };
  S.sync = () => { for (const b of D.querySelectorAll('[data-fs]')) { b.hidden = !S.can(); b.textContent = S.word(); } };
  // on a console the whole television is the point, so the very first press asks once
  S.first = () => { if (!S.xbox || S.tried) return; S.tried = true; S.enter().then(ok => { if (!ok) S.tried = false; S.sync(); }); };
  // everything is read from a sofa when a controller is in hand
  S.size = () => { const tv = (S.xbox || T.input.pad.on) && innerWidth > innerHeight && innerHeight >= 640, z = tv ? T.clamp(innerHeight / (S.xbox ? 660 : 760), 1, 2.4) : 1; D.body.classList.toggle('tv', z > 1.01); D.body.style.setProperty('--z', z.toFixed(3)); };
  S.init = function () {
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(n, () => { S.sync(); S.size(); }); addEventListener('resize', S.size); S.size(); S.sync();
    addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !T.input.pad.on) S.toggle(); });
    if (!S.xbox) return; D.body.classList.add('xbox'); try { navigator.gamepadInputEmulation = 'gamepad'; } catch (e) { /* not this version */ }
    for (const n of ['pointerup', 'keydown']) addEventListener(n, S.first, true);
    const tip = T.ui.el('div', '', '<b>Playing on Xbox?</b><span>Hold the <b>Menu</b> button <i>&#9776;</i>, pick <b>Use game controls</b>, then press <b>A</b></span>'); tip.id = 'xbox-tip'; tip.setAttribute('role', 'status'); D.body.append(tip); setInterval(() => tip.classList.toggle('on', !T.input.pad.on), 400);
    const hold = () => { try { history.pushState({ pip: 1 }, ''); } catch (e) { /* embedded */ } }; hold();
    addEventListener('popstate', () => { hold(); if (T.input.pad.on || T.ui.dlg || T.game.cut) return; T.game.action('pause'); });
    addEventListener('beforeunload', e => { if (T.game.on) { T.game.autosave(); e.preventDefault(); e.returnValue = ''; } });
  };
})(window.TLT);
