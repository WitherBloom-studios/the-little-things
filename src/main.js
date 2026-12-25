/* Boot: check the browser, warm things up, open the book. */
(function (T) {
  'use strict';
  T.onError = e => { if (T.errs) T.errs.push(String(e && e.stack || e)); };
  addEventListener('error', e => T.onError(e.error || e.message)); addEventListener('unhandledrejection', e => T.onError(e.reason));
  async function boot() {
    const bar = document.querySelector('#boot i'), say = document.querySelector('#boot p'), step = async (k, t) => { bar.style.width = k + '%'; say.textContent = t; await new Promise(r => setTimeout(r, 16)); };
    try {
      await step(8, 'Warming the clay'); if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 20px Mali'), document.fonts.load('500 20px Mali'), document.fonts.load('40px "Chelsea Market"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
      const small = Math.min(screen.width, screen.height) < 820 && matchMedia('(pointer: coarse)').matches; T.gfx.quality = T.opt.quality != null ? T.opt.quality : small || T.screen.xbox ? 1 : 2;
      T.gfx.init(document.getElementById('view')); T.gfx.setQuality(T.gfx.quality); await step(34, 'Pressing thumbprints'); T.ui.init(); T.input.init(); T.screen.init();
      const L = T.game.lamps = []; for (let i = 0; i < T.Area.LIGHTS; i++) { const l = new THREE.PointLight(0xffffff, 0, 8, 1.6); T.gfx.scene.add(l); L.push(l); }
      await step(56, 'Waking Pip'); T.player = new T.Player(); T.gfx.scene.add(T.player.c.g); await step(74, 'Putting the village on the table');
      const m = document.getElementById('menu'); T.ui.bind(m, { cont: () => T.game.cont(T.save.last()), new: () => T.ui.books('new'), load: () => T.ui.books('load'), set: () => T.ui.settings(T.ui.closePanel), full: T.screen.toggle, cred: T.ui.creditsPanel });
      T.gfx.comp.uniforms.fade.value = 1; T.guard(T.game.menu()); await step(100, 'Ready'); T.game.ready = true; document.getElementById('boot').classList.add('off'); requestAnimationFrame(T.game.frame);
      const cv = document.getElementById('view'); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); T.ui.error('The picture was lost for a moment. Your story is saved. Please reload the page.'); });
    } catch (e) { console.error(e); T.onError(e); document.getElementById('boot').classList.add('off'); T.ui.error('This browser could not open the storybook. It needs WebGL 2, which is on by default in current versions of Chrome, Edge, Firefox and Safari.'); }
  }
  T.boot = boot; if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})(window.TLT);
