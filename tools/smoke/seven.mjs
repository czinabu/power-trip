// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 4: SEVEN (src/game/seven.js, src/data/seven.js, src/world/arenas/recuts/seven.js), on the BUILT game stepped by
// hand with the drawing off:
//   night    played through in the campaign, Dov's hands burned: Toma covered, Dov sent to bed, Ilsa's count held, gone straight through and
//            held longer, a hand up, the bench by the lamp, and the last page there is
//   taught   the long room and the lamp again with Bex, who was taught to be angry
//   past     SKIP OBJECTIVE out of each part, a retry from each, and the dojo's own count left as it was
// ONLY=night,past runs just those.   npm run build && npm run smoke:seven
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.seven, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  const heard = [], hear = () => { const e = document.querySelector('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const i = () => M().i, begun = (n) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 1500, () => T.clear()), 'objective ' + n + ' never begins, at ' + i());

  const q = (s) => document.querySelector(s), up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; }, shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };

  const card = () => document.querySelector('#chapcard.open'), go = (sel = '[data-go]') => { const b = card() && card().querySelector(sel); if (b) b.click(); }, sceneOn = (id) => H().id === id;
  const at = (n, x, z) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 2500, () => { T.clear(); if (x != null) T.put(x, z); }), 'objective ' + n + ' never begins, at ' + i());
  const onward = (n, id) => need(until(() => G.chapter === n && !card() && M().def && M().def.id === id && M().o, 60 * 120, () => { tidy(); shut(); go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'chapter ' + n + ' never begins: ' + [G.chapter, shared.levelPhase, (card() || {}).textContent]);
  // the campaign, gone past as far as this chapter (the daybook taken, and Bex: `key`)
  const here = (key) => {
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); GAME.skipObjective(); need(until(() => G.chapter === 1 && !card() && M().o, 60 * 90, () => go()), 'chapter 1');
    for (let k = 0; k < 4; k++){ at(k); GAME.skipObjective(); step(5); }
    onward(2, 'other-door'); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14]]){ at(k, x, z); GAME.skipObjective(); step(5); }
    at(3, 0, -31); need(until(() => T.foe() && T.foe().group, 900), 'the lamplighter'); need(until(() => shared.sceneAsk === 'daybook', 60 * 90, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'the daybook'); step(60); T.press(4); need(until(() => !H().id, 60 * 60), 'the lamplighter goes on');
    at(4, 13, -14); GAME.skipObjective(); onward(3, 'ash-road'); at(0); GAME.skipObjective(); at(1, 2, -15.5); const R = GAME.ashRoad; for (let k = 0; k < 3; k++) R.raise(k, true); step(3); R.state().st = 'scene';
    need(GAME.hand.play('ashbex'), 'the scene on the stone'); need(until(() => shared.sceneAsk === 'bex', 60 * 90), 'nothing is asked of Bex'); step(60); if (key === 'taught') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); f(false); }
    need(until(() => !H().id, 60 * 90), 'the stone never ends'); for (const [k, x, z] of [[2, 0, -39], [3, 0, -38]]){ at(k, x, z); GAME.skipObjective(); step(5); } onward(4, 'seven');
  };
  window.HERE = here;
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-600)); };
  const kid = (id) => N().kids.find(q => q.K.id === id), near = () => { const w = W(); if (w.at) f(true); };
  const beds = (key) => {
    const D = Q.D.WORDS; at(0); step(20); need(N().kids.length === 9 && N().kids.filter(q => q.up).length === 1, 'who is in bed: ' + N().kids.map(q => q.K.id + q.up)); need(kid(Q.D.WHO[key]).up, 'the wrong child is up'); need(N().her, 'nobody at the post');
    need(until(() => N().toma, 60 * 30, () => { hear(); T.walk(-5.4, 23.4, 4, 0.6); near(); }), 'Toma is never covered: ' + [P().x, P().z]); f(false); need(shared.seven.blankets[4].scale.x === 1, 'the blanket is still off');
    need(until(() => i() === 1, 60 * 60, () => { hear(); const c = N().st === 'hall'; T.walk(0, c ? 8 : 14.4, 4, 0.5); }), 'the hall never comes: ' + N().st); said([...D.start, ...D.count, ...D.toma, ...D.cold.took, ...D.up[key]], 'in the long room'); need(N().hit > 5, 'she never hits it');
  };
  // she goes through her count three ways; how long the blade hangs between the second cut and the third, each time
  const duel = () => {
    at(1); need(until(() => T.foe() && T.foe().group, 1500, hear), 'she never turns round'); const e = T.foe(), run = GAME.herRun(), marks = M().o.run.marks, gaps = []; let was = '', w = 0;
    T.tough = true; for (let n = 0; n < 3; n++){
      e.hp = Math.min(e.hp, e.maxHp * marks[n] - 1); w = 0; need(until(() => run.n === n + 1 && run.k === 2 && run.st === 'cut', 60 * 60, () => { hear(); T.walk(e.group.position.x, e.group.position.z, 4, 1.8); if (run.st === 'wait' && run.n === n + 1) w += 1 / 60; }), 'count ' + (n + 1) + ' never comes: ' + [run.st, run.n, run.k, e.state, e.hp / e.maxHp]); gaps.push(+w.toFixed(2)); until(() => run.st === 'idle', 600, hear); step(120, hear); }
    need(shared.seven.door.shut, 'the hall is open to the beds'); T.walk(0, 16, 6, 0.5); need(P().z < 12.2, 'you walked through the door'); need(gaps[1] === 0 && gaps[0] > 0.6 && gaps[2] > gaps[0] * 1.4, 'the count is not as it is told: ' + gaps); for (const b of M().o.run.words) need(heard.some(h => b.before[1].startsWith(h.slice(0, 10))), 'never said: ' + b.before[1] + ' of ' + heard.slice(-14).join(' / '));
    need(until(() => sceneOn('sevenhand'), 60 * 20, () => { hear(); if (!e.dead) e.hp = 1; }), 'she is never beaten'); note('held ' + gaps.join(', ') + ' s');
    need(until(() => !sceneOn('sevenhand'), 60 * 90, () => { hear(); if (W().at) T.press(2); }), 'and never gets up'); said(Q.D.HAND.beats, 'after it'); need(!T.live().some(x => !x.converted), 'she is still fighting');
  };
  const lamp = (key) => {
    const D = Q.D.LAMP; at(2); step(60); need(!shared.seven.door.shut && !shared.seven.door.leaves[0].visible, 'the door never opens'); need(Q.her() && Q.her().g.position.z > 30, 'she is not by the lamp'); need(until(() => sceneOn('sevenlamp'), 60 * 30, () => T.walk(0, 28.5, 5, 0.5)), 'nobody sits down'); let sat = false;
    need(until(() => !sceneOn('sevenlamp'), 60 * 200, () => { hear(); if (W().at) T.press(2); sat = sat || !!player.sit; }), 'it never ends'); need(sat, 'you never sat'); said([...D.open, ...D.mid[key], ...D.close], 'by the lamp'); need(!player.sit && !player.touch, 'still sat there'); need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
  };

  window.PLAYS = {
    night(){
      here('carried'); beds('carried'); duel(); lamp('carried');
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); need(JSON.stringify(S).includes('"bex":"carried"'), 'the answer isn\'t kept'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    taught(){ here('taught'); beds('taught'); need(kid('bex').m.userData.sith, 'Bex\'s eyes'); at(1); GAME.skipObjective(); lamp('taught'); },
    past(){
      for (const k of [1, 2]){ need(T.start('seven', k), 'part ' + k + ', by itself'); step(30); need(N().kids.length === 9 && !N().kids.some(q => q.up), 'somebody is out of bed: ' + k); }
      need(T.start('seven', 0), 'it never begins'); for (const k of [0, 1, 2]){ at(k); step(20); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
      need(T.start('last-lesson', 0), 'the dojo'); need(until(() => T.foe() && T.foe().group, 1500), 'nobody to spar with'); need(M().o.run && !M().o.run.waits && !shared.seven && !N().on, 'something of it is left'); T.press(4); step(4); need(player.atkT > 0, 'the hands aren\'t free');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['night', 'taught', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('SEVEN: all good');
