// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, for whoever walked away: RETURN TO JEDHA from the other side (src/game/jedha-six.js, src/data/jedha-six.js, the duel's lamps in
// src/game/twists/ninelamps.js), on the BUILT game stepped by hand with the drawing off:
//   steps   gone on with from a save of it: Ilsa, then the seals, with her and the Knight waiting on the steps
//   dais    held until the gate opens
//   lamps   left alone, the echo puts them out and shrugs a blow off · each lights again · stand at the one it reaches for and it is wide open
//   window  the light on the other side, and the last page there is
//   past    SKIP OBJECTIVE out of each part, and nothing of it left in another mission
// ONLY=lamps runs just that.   npm run build && npm run smoke:jedha-six
import { runPlays } from '../six-page.mjs';

runPlays('RETURN TO JEDHA, AS SIX', ['steps', 'dais', 'lamps', 'window', 'past'], () => {
  const { G, player } = GAME, { step, until, need, note, put, live } = T, { H, at, i, seen, well, sceneOn, resume, onward } = K, N = () => GAME.jedhaSix.state(), S = T.S;
  const names = () => GAME.squad.allies.map(a => a.def.name), from = (n) => { T.start('jedha-six', n); at(n); }, count = () => { let n = 0; for (let k = 0; k < 9; k++) n += S().on >> k & 1; return n; };
  window.PLAYS = {
    steps(){
      resume('jedha-six', 13, { wall: 'away' }); at(0); step(60, well); need(N().her, 'nobody on the steps'); need(G.story.side === 'light', 'the trade isn\'t made by now'); need(!live().length, 'the garrison is out already');
      need(until(() => sceneOn('jedhaagain'), 1500, () => { well(); put(0, 21.5); }), 'she says nothing'); seen('jedhaagain', H().P.beats); at(1); step(200, well); need(['ILSA VENN', 'THE KNIGHT'].every(n => names().includes(n)), 'beside you: ' + names()); need(until(() => (T.M().s.guards || live()).length > 2, 900, well), 'no garrison: ' + [live().length, GAME.enemies && GAME.enemies.length, Object.keys(T.M().s)]);
    },
    dais(){ from(2); T.tough = true; need(until(() => i() === 3, 60 * 200, () => { well(); put(0, 5.4); if (G.gt % 1.2 < 0.02) T.clear(); }), 'the gate never opens'); },
    lamps(){
      from(3); need(until(() => T.kind() === 'ninelamps' && S().lamps, 1500, well), 'no lamps'); need(count() === 9, count() + ' lit'); const e = () => S().foe;
      need(until(() => S().p === 1, 60 * 40, () => { well(); }), 'it never reaches for one: ' + JSON.stringify([S().t, S().p, count(), T.foe() && T.foe().state, T.foe() && T.foe().openUntil, G.gt, i()])); const k = S().at; need(until(() => S().p === 0, 60 * 8, () => { well(); put(0, 4); }), 'it never lets go'); need(count() === 8 && !(S().on >> k & 1), 'it is still lit'); step(4, well); need(e().ward < 1 && e().ward > 0.5, 'its guard: ' + e().ward);
      const L = S().lamps[k]; need(until(() => count() === 9, 240, () => { well(); put(L.x, L.z + 0.8); }), 'it won\'t light again');
      need(until(() => S().p === 1, 60 * 60, () => { well(); put(0, 4); }), 'it reaches for no more'); const M = S().lamps[S().at]; need(until(() => S().saved === 1, 60 * 4, () => { well(); put(M.x, M.z + 0.8); }), 'standing at it does nothing'); need(e().openUntil > G.gt && e().state === 'stagger' && count() === 9, 'it isn\'t open: ' + e().state);
      T.tough = false; need(until(() => i() === 4, 60 * 30, () => { well(); if (e() && !e().dead) T.hit(e(), 99999); }), 'it can\'t be beaten'); step(240, well); need(T.kind() !== 'ninelamps', 'the lamps go on after it');
    },
    window(){
      resume('jedha-six', 13, { wall: 'away' }); at(0); while (i() < 4){ const w = i(); at(w); step(40, well); GAME.skipObjective(); need(until(() => i() !== w, 400), w + ' can\'t be skipped'); } at(4);
      need(until(() => sceneOn('jedhawindow'), 1500, () => { well(); put(0, 10.4); }), 'nobody at the gate'); const B = H().P.beats; let lit = false; need(until(() => !sceneOn('jedhawindow'), 60 * 200, () => { K.hear(); lit = lit || !!N().light; }), 'it never ends'); K.said(B, 'the window'); need(lit, 'no light'); onward(14, 'spearhead-six');
    },
    past(){ for (const n of [0, 1, 2, 3]){ from(n); GAME.skipObjective(); need(until(() => i() === n + 1, 400), n + ' can\'t be skipped'); } T.start('refuge', 0); step(60, well); need(!N().on && !N().her && !N().light && !player.touch, 'left over'); },
  };
});
