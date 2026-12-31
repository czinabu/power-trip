// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 11: THE THIRTIETH NIGHT (src/game/thirtieth-night.js, src/data/thirtieth-night.js), on the BUILT game stepped by hand
// with the drawing off:
//   back   played through in the campaign, after the Night Vael Came: the cell, what he tells you, the soldiers in the dark, the farmhouse,
//          the marks counted, GO BACK, and the last page there is
//   away   the last part again, F held: WALK AWAY, and it is kept
//   past   each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission (nor in The Lamp's own house)
// ONLY=away runs just that.   npm run build && npm run smoke:thirtieth-night
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.thirtieth, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  const cell = () => { at(0); for (let k = 0; k < D.WATCH.length; k++){ const q = D.WATCH[k]; let n = 0; need(until(() => N().k > k || sceneOn('vaeltells'), 60 * 60, () => { hear(); put(...q.at); f(++n % 170 < 160); }), 'the cell, step ' + k + ': ' + N().st); f(false); } need(sceneOn('vaeltells'), 'nobody sits down'); step(30); need(player.sit, 'and nobody is sat down'); seen('vaeltells', D.TELLS.beats, 300); };
  const guard = () => { at(1); need(!N().power, 'the lights are on'); let k = 0; const from = []; need(until(() => N().st === 'after', 60 * 150, () => { well(); hear(); put(0, -16.3); if (N().wave > from.length) from.push(1); if (++k % 240 === 0) T.clear(); }), 'they never stop coming: ' + N().wave); for (const w of D.GUARD.waves) need(heard.some(h => h.startsWith(w.call.slice(0, 10))), 'he never says: ' + w.call); need(until(() => i() === 2, 60 * 60, hear), 'never past the cell'); };
  const house = () => { at(2); const go2 = (st, [x, z], what) => { let n = 0; need(until(() => N().st === st, 60 * 30, () => { hear(); if (N().st !== 'black') put(x, z); f(++n % 170 < 160); }), what + ': ' + N().st); f(false); };
    go2('lamp', D.STEPS.road.door, 'the door'); go2('wall', D.STEPS.lamp.at, 'the lamp on the table'); go2('told', D.STEPS.wall.at, 'the wall inside'); need(shared.farm.chalk.n === 30, 'inside: ' + shared.farm.chalk.n); need(until(() => i() === 3, 60 * 40, hear), 'never out of the house'); };
  const count = () => { at(3); need(shared.farm.marks.n === 27, 'outside: ' + shared.farm.marks.n); put(...D.STEPS.round); need(until(() => N().st === 'count', 300), 'round the back, and nothing'); let n = 0; need(until(() => sceneOn('farmask'), 60 * 90, () => { hear(); const C = D.STEPS.counts[N().k]; if (C) put(C.x, D.MARKS[2] - D.STEPS.off); f(++n % 200 < 190); }), 'never counted: ' + N().k); f(false); need(N().counted === 27, 'counted ' + N().counted); };
  const asked = (key) => { need(until(() => shared.sceneAsk === 'wall', 60 * 90, hear), 'nothing is asked'); step(60); if (key === 'back') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); f(false); } const l = D.WALL.then[key]; need(until(() => !H().id, 60 * 120, hear), 'it never ends'); said(l, key); need(G.story.wall === key, 'kept as ' + G.story.wall); };

  window.PLAYS = {
    back(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(9, 'empires-count'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(10, 'night-vael-came'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(11, 'thirtieth-night');
      cell(); guard(); house(); count(); asked('back');
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    away(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(9, 'empires-count'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(10, 'night-vael-came'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(11, 'thirtieth-night');
      for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } count(); asked('away');
    },
    past(){
      for (const k of [1, 2, 3]){ need(T.start('thirtieth-night', k), 'part ' + k + ', by itself'); step(60); }
      need(T.start('thirtieth-night', 0), 'it never begins'); for (let k = 0; k < 4; k++){ at(k); step(60); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().vael && !shared.room && !document.querySelector('#homeplace'), 'something of it is left');
      need(T.start('the-lamp', 0), 'The Lamp'); step(60); need(shared.farm && !shared.farm.marks && !shared.farm.cell && shared.room, 'the child\'s house has the other wall in it');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['back', 'away', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE THIRTIETH NIGHT: all good');
