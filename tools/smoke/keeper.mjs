// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 8: THE KEEPER (src/game/keeper.js, src/data/keeper.js, src/game/twists/stillness.js), on the BUILT game stepped by
// hand with the drawing off:
//   evening  played through in the campaign, after the Quiet House: the hands on the gate, the ring, the duel (still, and she is open; not,
//            and nothing gets through), the blade lowered, the gate held, their hands up with yours, and the last page there is
//   past     each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=past runs just that.   npm run build && npm run smoke:keeper
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.keeper, HANDS = Q.D.HANDS, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  const top = 2.75, put = (x, z, y) => T.put(x, z, y ?? (z < 4 ? top : 0));
  const well = () => { player.hp = player.maxHp; hear(); };

  const hands = () => { at(0); step(90, hear); HANDS.forEach((h, k) => { put(...h.at); work('hand ' + k, () => N().seen.includes(k)); }); need(until(() => N().st === 'ring', 60 * 30, hear), 'never past the hands'); put(-9, -17.4); need(until(() => sceneOn('keeperterms'), 600, hear), 'she isn\'t in the ring'); seen('keeperterms', Q.D.TERMS.beats); };
  const duel = () => {
    at(1); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no Keeper'); const e = T.foe(); need(Math.abs(e.group.position.y - 2.7) < 0.3, 'she stands at ' + e.group.position.y);
    // still: she stands too, nearly nothing gets through, and then it knocks and she is open
    put(-9, -20); need(until(() => e.state === 'sig', 900, well), 'she never stands still: ' + e.state); const h0 = e.hp; GAME.damageEnemy(e, 50); need(h0 - e.hp < 15, 'her calm lets through ' + (h0 - e.hp)); const t0 = G.gt; put(-9, -20); need(until(() => e.state === 'stagger' && e.ward == null, 900, well), 'it never knocks'); note('knocks after ' + (G.gt - t0).toFixed(1) + ' s');
    const h1 = e.hp; GAME.damageEnemy(e, 20); need(h1 - e.hp > 15, 'open, and only ' + (h1 - e.hp)); need(until(() => e.ward != null && e.state !== 'stagger', 900, well), 'she never gets her calm back');
    need(until(() => sceneOn('keeperknees'), 60 * 40, () => { well(); if (e && !e.dead){ e.ward = null; e.hp = 1; } }), 'beaten, and nothing comes of it'); seen('keeperknees', Q.D.KNEES.beats, 260); need(player.unlit, 'the blade is still up');
  };
  const stand = () => {
    at(2); need(until(() => Q.mine(), 300), 'she isn\'t beside you'); let k = 0; need(until(() => N().sent === 3, 60 * 150, () => { well(); if (++k % 240 === 0) T.clear(); }), 'the third wave: ' + N().sent); need(!N().pushed, 'pushed already');
    need(until(() => N().askT > 0.2, 900, well), 'their hands never go up'); work('nobody pushes', () => N().pushed); need(until(() => sceneOn('keeperafter'), 60 * 90, () => { well(); if (++k % 120 === 0) T.clear(); }), 'it never ends: ' + N().st + ' ' + enemies.length); need(!Q.mine(), 'two of her'); seen('keeperafter', Q.D.AFTER.beats, 260);
  };

  window.PLAYS = {
    evening(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); hands(); duel(); stand();
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    past(){
      for (const k of [1, 2]){ need(T.start('keeper', k), 'part ' + k + ', by itself'); step(60); } need(Q.mine(), 'the gate, and no Keeper');
      need(T.start('keeper', 0), 'it never begins'); need(!Q.mine() && N().who.keeper && shared.house.gate.k === 1, 'the ring and the gate'); at(0); step(20); GAME.skipObjective(); at(1); step(200); GAME.skipObjective(); at(2); step(20); GAME.skipObjective(); need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.house && !N().on && !Q.mine(), 'something of it is left');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['evening', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('KEEPER: all good');
