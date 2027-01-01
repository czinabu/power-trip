// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 12: WHOEVER STAYS (src/game/whoever-stays.js, src/data/whoever-stays.js), on the BUILT game stepped by hand with the
// drawing off:
//   stays   played through in the campaign, after GO BACK: what One asks of three of them, the list, One beaten, the ship gone, the lamp, and
//           on to The Black Ships
//   duel    the duel by itself: One goes to whoever is farthest, stood by and not
//   other   again with Tove gone, the clerk at his desk and Bex taught
//   past    each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission (nor in Seven, the same rooms)
//   knight  the same for a Knight who went to Vexis (src/data/knight-stays.js): their own words in all four scenes, Six in each of them, and a Sith's four
//           in hand for the Jedi's (src/data/knight-road.js). And the Jedi's own road is as it was without it
// ONLY=duel runs just that.   npm run build && npm run smoke:whoever-stays
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.stays, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  let PICK = 'lothal'; let hear6 = () => {}; const heard = [], hear = () => { hear6(); const e = document.querySelector('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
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

  let D = Q.D; const P0 = Q.P, C = P0.ring;
  const trials = () => {
    at(0); need(N().kids.length === 9, 'not nine: ' + N().kids.length); need(until(() => sceneOn('staymeet'), 60 * 30, () => { hear(); put(C[0] + 1.2, C[1] + 4); }), 'One never comes: ' + N().st); seen('staymeet', [...D.MEET.open, ...D.MEET.bex[GAME.G.story.bex || 'carried'], ...D.MEET.close], 260);
    // the stone: lifted only while One's back is turned, and it never falls
    need(until(() => N().st === 'stone', 900, hear), 'no stone'); let low = 1; need(until(() => N().st !== 'stone', 60 * 60, () => { hear(); put(C[0] + 1.5, C[1] + 3); f(N().one.mode === 'walk' && N().h < 0.97); low = Math.min(low, N().h); }), 'the stone is never up for long enough: ' + N().up); f(false); need(low > 0.05 && !N().hands, 'it fell, or One saw: ' + low + ' ' + N().hands);
    // the blade: round the circle with Sefa
    need(until(() => N().st === 'see', 60 * 30, hear), 'no blade'); need(until(() => N().st !== 'see', 60 * 60, () => { hear(); put(C[0] + Math.sin(N().yaw) * 5, C[1] + Math.cos(N().yaw) * 5); }), 'Sefa never holds still: ' + N().up);
    // the third swing
    need(until(() => N().st === 'nod', 60 * 30, hear), 'no swings'); let k = 0; need(until(() => sceneOn('staylist'), 60 * 90, () => { hear(); put(C[0] + 1.5, C[1] + 3); const S = N().swing; f(!!S && S.n === 3 && !S.end && ++k % 8 < 4); }), 'Dov never moves: ' + [N().st, N().good, N().tries]); f(false); need(N().good === 3 && N().tries === 3, 'nodded ' + N().good + ' of ' + N().tries);
    seen('staylist', [...D.LIST.open, ...(GAME.stays.clerk() ? D.LIST.clerk : []), ...(GAME.stays.home() ? D.LIST.tove : []), ...D.LIST.close], 300);
  };
  const beaten = () => { at(1); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no One'); const e = T.foe(); need(until(() => sceneOn('staytold'), 60 * 40, () => { well(); if (e && !e.dead){ e.ward = null; e.hp = 1; } }), 'beaten, and nothing comes of it'); seen('staytold', [...D.TOLD.open, ...(GAME.stays.home() ? D.TOLD.tovesays : []), ...D.TOLD.close], 400); need(!Object.keys(N().who).length, 'somebody missed the ship: ' + Object.keys(N().who)); };
  const night = () => {
    at(2); need(!N().lit, 'the lamp is lit already'); let n = 0; need(until(() => N().st === 'lamp', 60 * 30, () => { hear(); if (N().st === 'chalk') put(-2.6, 29.2); f(++n % 60 < 30); }), 'Rua never asks: ' + N().st); f(false);
    need(until(() => N().st === 'sit', 60 * 60, () => { hear(); put(0, 29.8); if (W().at) f(++n % 170 < 160); else f(false); }), 'the lamp never lights: ' + N().st); f(false); need(N().lit, 'and it is dark'); need(until(() => sceneOn('staynight'), 60 * 30, () => { hear(); put(0, 29.8); f(++n % 60 < 30); }), 'nobody sits down: ' + N().st); f(false); step(30); need(player.sit, 'and nobody is sat down');
    seen('staynight', [...D.NIGHT.open, ...D.NIGHT.bex[GAME.G.story.bex || 'carried'], ...(GAME.stays.home() ? D.NIGHT.tovesays : []), ...D.NIGHT.close], 260);
  };

  window.PLAYS = {
    stays(){
      here(); at(0, 0, 30); GAME.skipObjective(); at(1, 0, -11); GAME.skipObjective(); at(2, 0, -20.5); GAME.skipObjective(); onward(7, 'quiet-house'); for (let k = 0; k < 5; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(8, 'keeper'); for (let k = 0; k < 3; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(9, 'empires-count'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(10, 'night-vael-came'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(11, 'thirtieth-night'); for (let k = 0; k < 4; k++){ at(k); step(20); GAME.skipObjective(); step(5); } onward(12, 'whoever-stays');
      trials(); beaten(); night();
      onward(13, 'black-ships');
    },
    // the duel by itself: whoever One goes to, stood by and not; and One's own blade is red
    duel(){
      need(T.start('whoever-stays', 1), 'it never begins'); at(1); need(until(() => T.foe() && T.foe().state !== 'spawn', 900), 'no One'); const e = T.foe(), S = GAME.twistState().s, KIDS = P0.four; step(30, well);
      need(e.group.userData.bladeGlow.material.color.r > 0.8 && e.group.userData.bladeGlow.material.color.b < 0.2, 'the wrong blade: ' + e.group.userData.bladeGlow.material.color.getHexString());
      need(until(() => S.p === 1, 60 * 20, () => { well(); put(0, -3); }), 'One never goes to them'); const far = KIDS.reduce((a, b) => Math.hypot(b[0], b[1] + 3) > Math.hypot(a[0], a[1] + 3) ? b : a); need(KIDS[S.k] === far, 'not the farthest: ' + S.k); need(until(() => S.p === 0, 60 * 12, () => { well(); put(0, -3); }), 'and never gets there'); need(S.down.length === 1 && N().kids.filter(q => q.cower > 0.5).length === 1, 'nobody sits down: ' + S.down);
      need(until(() => S.p === 1, 60 * 20, () => { well(); put(0, -3); }), 'One never goes again'); const [x, z] = KIDS[S.k]; need(until(() => S.p === 0, 60 * 12, () => { well(); put(x * 0.85, z); }), 'stood in the way, and nothing'); need(e.state === 'stagger', 'and One is not open: ' + e.state); need(S.down.length === 1, 'and another sat down');
    },
    // the same with Tove gone, the clerk at his desk and Bex taught: nobody who isn't there says anything
    other(){
      for (const k of [0, 1, 2]){ need(T.start('whoever-stays', k), 'part ' + k); Object.assign(GAME.G.story ||= {}, { tove: 'run', clerk: 'left', bex: 'taught' }); heard.length = 0; if (k === 0){ GAME.stays.place(0); trials(); need(!heard.some(h => /crusts|neat about it/.test(h)), 'somebody is there who isn\'t'); } if (k === 1) beaten(); if (k === 2){ GAME.stays.place(2); night(); } }
    },
    knight(){
      GAME.startCampaign(); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = {}; const ids = () => GAME.chapters().map(c => c.id); need(ids().includes('open-door') && !ids().includes('knight-stays'), 'the Jedi\'s own road: ' + ids());
      G.story = { cross: 'went' }; need(!ids().includes('open-door'), 'two roads at once'); const n = ids().indexOf('knight-stays'); need(ids()[n - 1] === 'chase', 'after ' + ids()[n - 1]);
      Object.assign(G.unlocked, { barrier: true, mend: true }); GAME.startChapter(n); need(until(() => M().def && M().def.id === 'knight-stays' && M().o && !card(), 60 * 60, () => go()), 'it never begins'); step(60);
      need(G.story.side === 'dark' && G.unlocked.dread && G.unlocked.drain && !G.unlocked.barrier && !G.unlocked.mend, 'the trade: ' + JSON.stringify(G.unlocked)); D = Q.words(); need(D.MEET !== Q.D.MEET, 'Six\'s words');
      const with6 = (fn) => { let seen6 = false; const was = hear6; hear6 = () => { if (N().who.six && N().who.six.g.parent) seen6 = true; }; fn(); hear6 = was; need(seen6, 'Six isn\'t there'); }; with6(trials); with6(beaten); with6(night);
      need(!heard.some(h => /Hands, Six|house, Six/.test(h)), 'somebody calls the Knight Six');
    },
    past(){
      for (const k of [1, 2]){ need(T.start('whoever-stays', k), 'part ' + k + ', by itself'); step(60); }
      need(T.start('whoever-stays', 0), 'it never begins'); for (let k = 0; k < 3; k++){ at(k); step(60); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().kids.length && !N().ring && !shared.stays, 'something of it is left');
      need(T.start('seven', 0), 'Seven'); step(60); need(!N().on && shared.seven.lamp.flame.visible, 'the lamp is out in Seven');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
const jobs = ['stays', 'knight', 'other', 'past', 'duel'].filter(n => !only.length || only.includes(n));   // (two pages at a time, the long ones first)
await Promise.all([0, 1].map(async () => { while (jobs.length){
  const name = jobs.shift();
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
} }));
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('WHOEVER STAYS: all good');
