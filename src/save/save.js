/* Story state and saving: three storybooks kept in the browser. */
(function (T) {
  'use strict';
  const KEY = 'the-little-things.v1.', SV = T.save = { slot: 0 };
  let mem = {}; const get = k => { try { return localStorage.getItem(KEY + k); } catch (e) { return mem[k] || null; } }, put = (k, v) => { mem[k] = v; try { localStorage.setItem(KEY + k, v); return true; } catch (e) { return false; } }, del = k => { delete mem[k]; try { localStorage.removeItem(KEY + k); } catch (e) { /* private window */ } };
  SV.fresh = () => ({ v: 1, ch: 0, step: 'start', f: {}, inv: [], seen: {}, area: 'home', x: 0, z: 0, yaw: 0, side: {}, mem: {}, ev: [], clues: [], people: {}, buttons: {}, equip: null, time: 0, when: 0, endings: [] });
  T.S = SV.fresh();
  SV.write = function (slot = SV.slot) { const S = T.S; if (T.player && T.game.area) { S.area = T.game.area.id; S.x = +T.player.p.x.toFixed(2); S.z = +T.player.p.z.toFixed(2); S.yaw = +T.player.c.yaw.toFixed(2); } S.when = Date.now(); const ok = put('slot' + slot, JSON.stringify(S)); put('last', String(slot)); return ok; };
  SV.peek = slot => { try { const s = JSON.parse(get('slot' + slot)); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
  SV.load = function (slot) { const s = SV.peek(slot); if (!s) return false; T.S = Object.assign(SV.fresh(), s); SV.slot = slot; return true; };
  SV.last = () => { const l = get('last'); if (l != null && SV.peek(+l)) return +l; for (let i = 0; i < 3; i++) if (SV.peek(i)) return i; return -1; };
  SV.erase = slot => del('slot' + slot);
  const DEF = { music: 0.7, sfx: 0.8, voice: 0.7, quality: null, shake: true, text: 1 };
  T.opt = Object.assign({}, DEF); try { Object.assign(T.opt, JSON.parse(get('options') || '{}')); } catch (e) { /* defaults */ }
  SV.options = () => put('options', JSON.stringify(T.opt));
  // endings are remembered across every storybook
  SV.ending = e => { let a = []; try { a = JSON.parse(get('endings') || '[]'); } catch (x) { /* none */ } if (e && !a.includes(e)) { a.push(e); put('endings', JSON.stringify(a)); } return a; };
})(window.TLT);
