// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 13: THE BLACK SHIPS (src/game/black-ships.js, src/data/black-ships.js), on the BUILT game stepped by hand with the
// drawing off:
//   ships   played through in the campaign, after Whoever Stays: the river, the stones, the gate and the ship, and on to the chapter after it
//   left    the gate left to itself, and the ship's light stood in
//   other   the ship again with Tove gone, the clerk at his desk and Bex taught
//   past    each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission (nor in The Ash Road, the same ground)
//   knight  the same for a Knight who went to Vexis (src/data/knight-ships.js), with Six beside them
// ONLY=left runs just that.   npm run build && npm run smoke:black-ships
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.ships, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  const well = () => { player.hp = 100; player.stam = 100; hear(); };

  let D = Q.D; const EDGE = [0, -34], SPOT = D.FALL.spot, high = (x, z) => T.put(x, z, 1.2);
  const road = () => {
    at(0); need(N().kids.length === 9 && GAME.shared.ash.stones.every(s => s.up), 'the nine, or the stones'); need(until(() => sceneOn('shipsmeet'), 60 * 30, () => { hear(); put(...EDGE); }), 'nobody is on the road: ' + N().st); seen('shipsmeet', D.MEET.beats, 260);
    let n = 0; need(until(() => N().st === 'lamp', 60 * 60, () => { hear(); put(...EDGE); if (W().at) f(++n % 100 < 90); else f(false); }), 'the stones never sink: ' + N().k); f(false); need(GAME.shared.ash.stones.every(s => !s.up), 'and one is still up');
    need(until(() => i() === 1, 60 * 60, () => { hear(); high(-3.6, -47); }), 'Sefa never asks: ' + N().st); said(D.WORDS.lamp, 'the lamp'); need(!N().kids.some(q => q.m.visible), 'somebody is still outside');
  };
  const held = () => {
    at(1); let k = 0, h = 0; need(until(() => i() === 2, 60 * 240, () => { well(); if (N().aid === 'ask'){ high(D.HOLD.gate[0], D.HOLD.gate[1] + 0.6); f(++h % 40 < 20); } else { f(false); put(4, -40); } if (++k % 300 === 0) T.clear(); }), 'they never stop coming: ' + [N().wave, N().aid, N().gate]); f(false);
    need(N().wave === D.HOLD.waves.length, 'waves: ' + N().wave); for (const w of D.HOLD.waves) need(heard.some(h => h.startsWith(w.call.say.slice(0, 12))), 'never called: ' + w.call.say);
  };
  // F held in the dark, and away from the light when it comes; and all nine by the end
  const fell = () => {
    at(2); let most = 0; need(until(() => N().down > 0, 60 * 200, () => { hear(); const m = N().spot.mode, all = N().stage >= 3, run = !all && (m === 'see' || m === 'fire'); most = Math.max(most, N().stage); player.hp = Math.max(player.hp, 60); if (run){ f(false); T.put(SPOT[0] + 9, SPOT[1], 0); } else { T.put(SPOT[0], SPOT[1], 0); f(!!W().at); } }), 'it never comes down: ' + [N().pull, N().stage, N().spot.mode]); f(false);
    need(most === 3 && N().kids.every(q => q.m.visible), 'not all nine: ' + most); need(until(() => sceneOn('shipsafter'), 60 * 20, () => { hear(); }), 'and nothing comes of it'); seen('shipsafter', [...D.AFTER.open, ...D.AFTER.bex[G.story.bex || 'carried'], ...(Q.clerk() ? D.AFTER.clerk : []), ...D.AFTER.close], 420);
  };

  window.PLAYS = {
    ships(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(9, 'empires-count'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(10, 'night-vael-came'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(11, 'thirtieth-night'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(12, 'whoever-stays'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(13, 'black-ships');
      road(); held(); fell();
      onward(14, 'twenty-seven-nights');
    },
    // left alone, the gate goes, and the nine shut it again; stood in its light, it hurts
    left(){
      need(T.start('black-ships', 1), 'it never begins'); at(1); need(until(() => N().cutters.some(c => c.at), 60 * 60, () => { well(); put(14, -40); }), 'nobody goes for the gate'); const g = N().gate; step(120, () => { well(); put(14, -40); }); need(N().gate < g, 'and it does nothing to it'); N().gate = 0.01; need(until(() => N().burst === 1, 600, () => { well(); put(14, -40); }), 'it is cut through, and nothing'); need(N().gate > 0.4 && !N().cutters.length, 'and stays that way');
      need(T.start('black-ships', 2), 'the ship'); at(2); player.hp = 100; T.tough = false; need(until(() => N().spot.mode === 'fire', 60 * 60, () => { put(...SPOT); }), 'it never finds you'); const hp = player.hp; until(() => N().spot.mode === 'blind', 300, () => put(...SPOT)); need(player.hp < hp, 'stood in it, and nothing'); T.tough = true;
    },
    // nobody who isn't there says anything
    other(){ need(T.start('black-ships', 2), 'it never begins'); Object.assign(G.story ||= {}, { tove: 'run', clerk: 'left', bex: 'taught' }); heard.length = 0; GAME.ships.place(2); fell(); need(!heard.some(h => /used to do the lists/.test(h)), 'the clerk is there'); },
    knight(){
      GAME.startCampaign(); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { cross: 'went' }; const n = GAME.chapters().findIndex(c => c.id === 'knight-ships'); need(n > 0, 'not in the story'); GAME.startChapter(n); need(until(() => M().def && M().def.id === 'knight-ships' && M().o && !card(), 60 * 60, () => go()), 'it never begins'); step(60);
      D = { ...D, ...Q.words() }; need(D.MEET.six && GAME.squad.allies.some(a => a.def.name === 'SIX'), 'Six isn\'t beside you'); let was = null; const six = () => { if (H().id) was = N().who.six && GAME.squad.allies.every(a => a.def.name !== 'SIX' || !a.group.visible); };
      at(0); need(until(() => sceneOn('shipsmeet'), 60 * 30, () => { hear(); put(...EDGE); }), 'nobody is on the road'); step(30, six); need(was, 'two of Six, or none'); road(); held(); fell(); need(GAME.squad.allies.every(a => a.group.visible), 'Six never comes back'); need(!heard.some(h => /Put it away, Six/.test(h)), 'somebody calls the Knight Six');
    },
    past(){
      need(T.start('black-ships', 0), 'it never begins'); for (let k = 0; k < 3; k++){ at(k); step(60); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().kids.length && !N().ship && !N().door, 'something of it is left');
      need(T.start('ash-road', 0), 'the ash road'); step(60); need(!shared.ash.stones.some(s => s.up), 'its stones are up already');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
const jobs = ['ships', 'knight', 'left', 'other', 'past'].filter(n => !only.length || only.includes(n));   // (two pages at a time, the long one first)
await Promise.all([0, 1].map(async () => { while (jobs.length){
  const name = jobs.shift();
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
} }));
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE BLACK SHIPS: all good');
