// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 7: THE QUIET HOUSE (src/game/quiet-house.js, src/data/quiet-house.js, src/world/arenas/recuts/quiet-house.js), on the
// BUILT game stepped by hand with the drawing off:
//   day      played through in the campaign, after Tove: the blade left on the shelf, the bowl run with (it spills) and walked with (it
//            doesn't), sitting still, the shutters, the village, two waves by hand, the blade called, the gate, and the last page there is
//   past     each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission: the blade is back
// ONLY=past runs just that.   npm run build && npm run smoke:quiet-house
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.quietHouse, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  const top = Q.D && 2.75, put = (x, z, y) => T.put(x, z, y ?? (z < 4 ? top : 0));
  const well = () => { player.hp = player.maxHp; hear(); };

  const arrive = () => { at(0); step(90, hear); put(0, -5.4); need(until(() => sceneOn('quietgate'), 600, hear), 'nobody at the gate'); seen('quietgate', Q.D.ARRIVE.beats); need(N().away && player.holstered && !player.saberHand.visible && shared.house.hilt.visible, 'the blade isn\'t on the shelf'); };
  const day = () => {
    const D = Q.D, S = Q.spots; at(1); const none = player.holstered; T.key('z', 'KeyZ'); step(20); need(none && player.holstered, 'Z draws a blade that isn\'t there');
    put(S.spring[0], S.spring[1] + 2.4); work('the bowl never fills', () => N().st === 'carry'); for (let k = 0; k < 90 && N().st === 'carry'; k++){ T.P().x -= 0.16; step(1, hear); } need(N().full < 0.8, 'run with it, and nothing spills: ' + N().full); N().full = 0.1; step(3); need(N().st === 'fill' && !player.touch, 'an empty bowl is still carried');
    step(30); put(S.spring[0], S.spring[1] + 2.4); work('no second bowl', () => N().st === 'carry'); const full = N().full; put(-2, -20); step(5); N().last = null; N().v = 0; N().full = full; step(120); need(N().full > 0.95, 'stood still, and it spills: ' + N().full); put(S.seat[0], S.seat[1] + 1.8); step(2); N().full = 1;
    work('it isn\'t set down', () => N().st === 'sit'); work('nobody sits', () => sceneOn('quietsit')); let moved = false; need(until(() => N().still > 3, 60 * 60, hear), 'no stillness'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true })); step(10); moved = N().still < 1; document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true })); need(moved, 'moving is as good as not moving'); seen('quietsit', D.RING.beats);
    need(until(() => N().st === 'knock', 200), 'no knocking'); step(200, hear); put(S.gallery.at[0], S.gallery.at[1], top + S.gallery.up); step(10); need(T.P().y > 6.5, 'nothing to stand on up there: ' + T.P().y); work('the shutters', () => sceneOn('quietview')); seen('quietview', D.VIEW.beats); need(N().shut === 1 && N().hurdle === 1, 'the hedge stays shut');
  };
  const valley = () => { at(2, 0, 9); const S = Q.spots; S.signs.forEach(([x, z], k) => { put(x, z); work('sign ' + k, () => N().seen.includes(k)); }); need(until(() => N().st === 'hatch', 60 * 40, hear), 'never past the signs'); put(5, 26); need(until(() => i() === 3, 60 * 60, hear), 'nobody comes out'); said([...Q.D.WORDS.all, ...Q.D.WORDS.hatch], 'in the village'); };
  const fight = () => {
    at(3, 3, 25); need(N().away, 'armed'); let k = 0; need(until(() => N().sent === 3, 60 * 120, () => { well(); if (++k % 240 === 0) T.clear(); }), 'the third wave: ' + N().sent); need(player.holstered && N().away, 'a blade before it is called');
    step(150, well); work('it never comes', () => N().called); need(until(() => !N().away, 200, well), 'it never lands'); need(!player.holstered && player.saberHand.visible && !shared.house.hilt.visible, 'the blade isn\'t in the hand'); need(until(() => i() === 4, 60 * 90, () => { well(); if (++k % 240 === 0) T.clear(); }), 'it never ends');
  };
  const knock = () => { at(4); put(0, 8); need(until(() => N().d[2] > 18, 60 * 20), 'they stay down there: ' + N().d); put(0, -5.4); need(until(() => sceneOn('quietknock'), 60 * 30), 'nobody knocks'); seen('quietknock', Q.D.KNOCKING.beats, 260); need(N().gate === 1, 'the gate is whole'); };

  window.PLAYS = {
    day(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); arrive(); day(); valley(); fight(); knock();
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    past(){
      for (const k of [1, 2, 3, 4]){ need(T.start('quiet-house', k), 'part ' + k + ', by itself'); step(60); need(!!shared.noBlade === (k < 4) && player.holstered === (k < 4), 'the blade, in part ' + k); }
      need(T.start('quiet-house', 0), 'it never begins'); need(!shared.noBlade && !player.holstered, 'no blade at the start'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
      need(T.start('quiet-house', 1), 'and again'); step(30); need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.house && !shared.noBlade && !N().on && player.saberHand.visible && !player.holstered, 'something of it is left'); T.press(4); step(4); need(player.atkT > 0, 'the hands aren\'t free');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['day', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('QUIET HOUSE: all good');
