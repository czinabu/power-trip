// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 10: THE NIGHT VAEL CAME (src/game/vaels-night.js, src/data/vaels-night.js, src/game/twists/thedoor.js), on the BUILT
// game stepped by hand with the drawing off:
//   night  played through in the campaign, after the Empire's Count: three cells, the crane, the scene at the door, Vael won, and the last page
//   duel   his guard, his back, the wheel: stopped on the way he reels, left alone the door moves and he gets some of it back
//   past   each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=duel runs just that.   npm run build && npm run smoke:vaels-night
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.vaelsNight, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  let PICK = 'lothal'; const heard = [], hear = () => { const e = document.querySelector('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const i = () => M().i, begun = (n) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 1500, () => T.clear()), 'objective ' + n + ' never begins, at ' + i());

  const q = (s) => document.querySelector(s), up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; }, shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };

  const card = () => document.querySelector('#chapcard.open'), go = (sel = '[data-go]') => { const b = card() && (card().querySelector('.cc-pick [data-go="' + PICK + '"]') || card().querySelector(sel)); if (b) b.click(); }, sceneOn = (id) => H().id === id;
  const at = (n, x, z) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 2500, () => { T.clear(); if (x != null) T.put(x, z); }), 'objective ' + n + ' never begins, at ' + i());
  const onward = (n, id) => need(until(() => G.chapter === n && !card() && M().def && M().def.id === id && M().o, 60 * 120, () => { tidy(); shut(); go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'chapter ' + n + ' never begins: ' + [G.chapter, shared.levelPhase, (card() || {}).textContent]);
  // the campaign, gone past as far as this chapter (the daybook taken, and Bex: `key`)
  const here = (first = 'lothal') => {
    const key = 'carried';
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); GAME.skipObjective(); need(until(() => G.chapter === 1 && !card() && M().o, 60 * 90, () => { tidy(); go(); }), 'chapter 1');
    for (let k = 0; k < 4; k++){ at(k); GAME.skipObjective(); step(5); }
    onward(2, 'other-door'); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14]]){ at(k, x, z); GAME.skipObjective(); step(5); }
    at(3, 0, -31); need(until(() => T.foe() && T.foe().group, 900), 'the lamplighter'); need(until(() => shared.sceneAsk === 'daybook', 60 * 90, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'the daybook'); step(60); T.press(4); need(until(() => !H().id, 60 * 60), 'the lamplighter goes on');
    at(4, 13, -14); GAME.skipObjective(); onward(3, 'ash-road'); at(0); GAME.skipObjective(); at(1, 2, -15.5); const R = GAME.ashRoad; for (let k = 0; k < 3; k++) R.raise(k, true); step(3); R.state().st = 'scene';
    need(GAME.hand.play('ashbex'), 'the scene on the stone'); need(until(() => shared.sceneAsk === 'bex', 60 * 90), 'nothing is asked of Bex'); step(60); if (key === 'taught') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); f(false); }
    need(until(() => !H().id, 60 * 90), 'the stone never ends'); for (const [k, x, z] of [[2, 0, -39], [3, 0, -38]]){ at(k, x, z); GAME.skipObjective(); step(5); } onward(4, 'seven'); at(0); GAME.skipObjective(); at(1); GAME.skipObjective(); at(2, 0, 20); GAME.skipObjective();
    PICK = first; if (first === 'hoth') return onward(5, 'tove'); onward(5, 'wardens-clerk'); for (const [k, x, z] of [[0], [1, 0, 12], [2, 0, 5], [3, 0, -4]]){ at(k, x, z); GAME.skipObjective(); step(5); } onward(6, 'tove');
  };
  window.HERE = here;
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-600)); };
  const seen = (id, l, max = 200) => { let n = 0; need(until(() => !sceneOn(id), 60 * max, () => { hear(); if (W().at) f(++n % 170 < 160); else { f(false); n = 0; } }), id + ' never ends'); f(false); if (l) said(l, id); need(!player.touch && !player.sit, 'still in ' + id); };
  const work = (what, ok, max = 900) => { let n = 0; need(until(ok, max, () => { hear(); if (W().at) f(++n % 170 < 160); else f(false); }), what); f(false); step(3); };
  const put = (x, z) => T.put(x, z, 0);
  const well = () => { player.hp = player.maxHp; player.stam = player.maxStam || 100; hear(); };

  const D = Q.D;
  const cells = () => {
    at(0); need(N().cells.length === 3, 'cells: ' + N().cells.length); for (const C of D.CELLS){ const p = Q.doorOf(C, 2.4); let k = 0; need(until(() => N().sent[C.id], 120, () => { well(); put(...p); }), 'nobody guards ' + C.id);
      need(until(() => { const w = W().at; return w && !N().talked[C.id] && k > 40; }, 60 * 30, () => { well(); put(...p); if (++k % 20 === 0) T.clear(); }), C.id + ': never gets to the bars'); work(C.id + ' says nothing', () => N().talked[C.id]); work(C.id + ': its lock', () => N().cut[C.id]); }
    need(until(() => i() === 1, 60 * 40, hear), 'never past the cells');
  };
  const crane = () => {
    at(1); const K = N(), [x, z] = D.CRANE.spot; put(x, z); let k = 0; need(until(() => K.up, 60 * 60, () => { well(); put(x, z); f(++k % 170 < 160); if (k % 200 === 0) T.clear(); }), 'the crane never goes up: ' + [K.w, K.st, K.waves, i(), JSON.stringify(W().at && W().at.id), G.mode]); f(false); need(K.waves === D.CRANE.waves.length, 'nobody came for you: ' + K.waves); note('up after ' + (k / 60).toFixed(0) + ' s');
    need(until(() => i() === 2, 60 * 60, () => { well(); if (++k % 60 === 0) T.clear(); }), 'nobody gets through: ' + K.go + ' ' + K.stopped); need(heard.some(h => h.startsWith('Is somebody there')), 'Vael never asks');
  };
  const fell = () => { at(2); put(...D.GO.at); need(until(() => sceneOn('vaelfell'), 600, hear), 'nothing happens at the door'); seen('vaelfell', D.FELL.beats, 260); };
  const beaten = () => { at(3); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no Vael'); const e = T.foe(); need(until(() => sceneOn('vaelknees'), 60 * 40, () => { well(); if (e && !e.dead){ e.ward = null; e.hp = 1; } }), 'beaten, and nothing comes of it'); seen('vaelknees', [...D.KNEES.open, ...D.KNEES.took, ...D.KNEES.close], 260); };

  window.PLAYS = {
    night(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(9, 'empires-count'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(10, 'night-vael-came');
      cells(); crane(); fell(); beaten();
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    duel(){
      need(T.start('night-vael-came', 3), 'it never begins'); at(3); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no Vael'); const e = T.foe(); step(30, well); const S = GAME.twistState().s; need(e.ward < 0.3, 'nothing guards him: ' + e.ward);
      need(until(() => S.p === 1, 60 * 20, well), 'he never turns his back'); need(e.ward > 0.9, 'his back is guarded: ' + e.ward); GAME.damageEnemy(e, e.maxHp * 0.08); need(until(() => S.p === 3, 30, well), 'hit in the back, and he walks on'); need(e.state === 'stagger', 'and doesn\'t reel: ' + e.state);
      need(until(() => S.p === 1, 60 * 20, well), 'he never goes again'); const h = e.hp; need(until(() => S.p === 2, 60 * 20, () => { well(); T.put(4.5, 22, 0); }), 'he never gets to the wheel'); need(until(() => S.p === 0, 60 * 9, () => { well(); T.put(4.5, 22, 0); }), 'the door never moves'); need(e.hp > h, 'and it does nothing for him'); need(e.state !== 'sig', 'he is still at it');
    },
    past(){
      for (const k of [1, 2, 3]){ need(T.start('night-vael-came', k), 'part ' + k + ', by itself'); step(60); }
      need(T.start('night-vael-came', 0), 'it never begins'); for (let k = 0; k < 4; k++){ at(k); step(60); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().cells.length && !N().crane, 'something of it is left');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['night', 'duel', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE NIGHT VAEL CAME: all good');
