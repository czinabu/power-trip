// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 9: THE EMPIRE'S COUNT (src/game/empires-count.js, src/data/empires-count.js, src/game/twists/hercount.js), on the BUILT
// game stepped by hand with the drawing off:
//   day    played through in the campaign, after the Keeper: every three where they are safe, the round walked on foot and nobody seen, her
//          mask, the duel won, nine names, and the last page there is
//   wrong  every three where they are not: they give themselves away and are hushed or found, Vexis covers, a guard dies of it, and he says so
//   duel   one, two, wait, three; too soon is nothing, and his guard comes back
//   past   each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=wrong runs just that.   npm run build && npm run smoke:empires-count
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.count, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  const hideAll = (where) => { at(0); step(90, hear); D.THREES.forEach((t, g) => { put(t.at[0] + 1, t.at[1]); work('group ' + g + ' never comes along', () => N().taken === g); put(...Q.P.hides[where[g]]); work('group ' + g + ' isn\'t hidden', () => N().taken < 0 && N().hid[where[g]] === g); }); need(until(() => i() === 1, 60 * 60, hear), 'the house is never away: ' + JSON.stringify(N().hid)); need(N().kids.every(q => !q.m.visible), 'somebody is standing about'); };
  // on foot, at a run, to whatever wants doing, and out of their way after it: nobody has to be seen
  const go2 = (x, z) => { const h = player.group.position; if (Math.hypot(h.x - x, h.z - z) > 0.7) T.walk(x, z, 6, 0.5); };
  const masked = () => {   // (nothing to do: out of the hall, where they are)
    need(until(() => N().masked, 60 * 90, () => { hear(); if (W().at){ f(true); return; } f(false); go2(...(Q.spot() || [6, 22])); }), 'her mask is still on its peg, ' + N().k + ' ' + JSON.stringify(N().slip)); f(false); };
  const called = () => { need(until(() => sceneOn('countcalled'), 60 * 120, () => { hear(); put(0.5, -2); }), 'nobody calls Seven: ' + N().k); seen('countcalled', D.CALLED.beats, 260); };
  const swing = (e) => { T.put(e.group.position.x, e.group.position.z + 2.2, 0); G.yaw = Math.PI; GAME.tryAttack(); };
  const duel = () => {
    at(2); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no Examiner'); need(N().masked, 'and without her mask'); const e = T.foe(), say = () => GAME.shared.twist && GAME.shared.twist.status; step(60, well); need(e.ward < 0.5, 'nothing guards him: ' + e.ward);
    const S = GAME.twistState().s, cut = (n, what) => { let k = 0; need(until(() => S.n === n || S.open > 0, 240, () => { well(); if (S.n < n && k++ % 24 === 0) swing(e); }), what + ': ' + S.n); };
    cut(2, 'one, two'); need(S.t < S.need, 'no breath to wait'); let j = 0; need(until(() => S.n < 2, Math.floor(S.need * 60) - 4, () => { well(); if (j++ % 5 === 0) swing(e); }), 'too soon, and it counts'); need(!(S.open > 0), 'too soon, and he is open');
    // (a blow of his can be on its way already and spoil it, as it would for a player: three goes)
    let go3 = 0; while (!(S.open > 0) && go3++ < 3){ cut(2, 'one, two again'); need(until(() => S.n !== 2 || S.t >= S.need + 0.05, 200, well), 'the breath never ends'); let k = 0; until(() => S.open > 0 || S.n !== 2, 110, () => { well(); if (k++ % 12 === 0) swing(e); }); }
    need(S.open > 0, 'she waits, and he is no worse for it'); note('open after ' + go3 + ' of 3'); need(e.ward == null || e.ward > 0.9, 'open, and guarded: ' + e.ward);
    need(until(() => S.open <= 0 && e.ward != null && e.ward < 0.5, 600, well), 'his guard never comes back');
  };
  const beaten = () => {
    at(2); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no Examiner'); const e = T.foe();
    need(until(() => sceneOn('counttold'), 60 * 40, () => { well(); if (e && !e.dead){ e.ward = null; e.hp = 1; } }), 'beaten, and nothing comes of it'); seen('counttold', D.TOLD.beats, 260); need(!N().masked, 'her mask is still on');
  };
  const names = (paid) => {
    at(3); for (const k of Object.keys(Q.P.hides)){ put(...Q.P.hides[k]); work('nobody comes out from ' + k, () => N().called.includes(k)); step(150, hear); } need(N().kids.filter(q => q.m.visible).length === 8, 'eight are out');
    put(...Q.P.under); work('Rua', () => N().called.includes('rua')); need(until(() => sceneOn('countafter'), 60 * 60, hear), 'nobody comes to the lamp'); seen('countafter', [...D.AFTER.open, ...(paid ? D.AFTER.paid : []), ...D.AFTER.close], 260); if (!paid) need(!heard.some(h => h.startsWith('And one of their guards')), 'a guard is dead who isn\'t');
  };

  window.PLAYS = {
    day(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(9, 'empires-count');
      hideAll(['irons', 'cloth', 'beds']); at(1); masked(); need(N().covers === 0, 'seen ' + N().covers + ' times, going straight to it'); need(N().slip.cups === 'done' && N().slip.shoes === 'done', 'cups and shoes: ' + JSON.stringify(N().slip)); note('masked at stop ' + N().k); called(); beaten(); names(false);
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    wrong(){
      need(T.start('empires-count', 0), 'it never begins'); hideAll(['beds', 'irons', 'cloth']); at(1); const K = N();
      for (const k of ['cups', 'irons']){ need(until(() => K.slip[k] === 'on', 60 * 60, () => { hear(); put(0, 28); }), k + ' never gives anything away'); need(until(() => K.slip[k] === 'late', 60 * 60, () => { hear(); put(0, 28); }), k + ' is never found'); }
      need(K.covers === 2 && K.dead && K.who.g1.down, 'he covers twice, and the guard is ' + K.dead + ' ' + K.covers);
      need(until(() => K.slip.cloth === 'on', 60 * 60, () => { hear(); put(0, 28); }), 'behind the cloth is quiet'); put(...Q.P.hides.cloth); work('nobody hushes them', () => K.slip.cloth === 'done'); need(K.covers <= 3, 'covered ' + K.covers); const c = K.covers;
      // the red light: stand in it, and he has to cover again
      need(until(() => K.covers > c, 60 * 40, () => { hear(); const g = K.eye.g.position, a = K.eye.yaw; put(g.x + Math.sin(a) * 4, g.z + Math.cos(a) * 4); }), 'you can stand in the light all day'); put(...Q.P.mask); need(until(() => K.k >= 6, 60 * 90, () => put(0, 30)), 'the party stops at ' + K.k); put(...Q.P.mask); work('her mask', () => K.masked); called(); at(2); GAME.skipObjective(); names(true);
    },
    duel(){ need(T.start('empires-count', 2), 'it never begins'); duel(); },
    past(){
      for (const k of [1, 2, 3]){ need(T.start('empires-count', k), 'part ' + k + ', by itself'); step(60); need(GAME.shared.count, 'none of it is there'); }
      need(T.start('empires-count', 0), 'it never begins'); for (let k = 0; k < 4; k++){ at(k); step(60); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.count && !N().on, 'something of it is left');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['day', 'duel', 'wrong', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE EMPIRE\'S COUNT: all good');
