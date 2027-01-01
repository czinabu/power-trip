// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 16: THE EMPTY CHAIR (src/game/empty-chair.js, src/data/empty-chair.js, src/game/twists/chair.js), on the BUILT game
// stepped by hand with the drawing off:
//   hall   gone on with from a save of it: the floor, the sleepers, One, the duel, the chair broken, and on to how it ends
//   sat    the other answer, F held: Six in the chair, everybody down on one knee, and Sefa on the comm
//   rings  a sleeper who gets there: rings go out, they hurt who stands in them and miss who jumps · pulled off, that ends
//   duel   One caught on the way · One sat and pulled off · One left sitting there
//   past   SKIP OBJECTIVE out of each part, and nothing of it left in another mission
// ONLY=duel runs just that.   npm run build && npm run smoke:empty-chair
import { runPlays } from '../six-page.mjs';

runPlays('THE EMPTY CHAIR', ['hall', 'knight', 'knightsat', 'sat', 'rings', 'duel', 'past'], () => {
  let D = GAME.chair.D; const { G, player, shared } = GAME, { step, until, need, note } = T, { f, W, heard, hear, at, seen, work, well, said, sceneOn, resume, onward } = K, Q = GAME.chair, N = () => Q.state(), P = D.MEET.at, S = () => T.S(), full = D.WAKE.waves.flat().length;
  const floor = () => {
    at(0); for (const k of [0, 1]) work('look ' + k + ' is never done', () => N().k > k, 60 * 40, () => { if (N().k === k && N().markAt) T.put(N().markAt[0], N().markAt[1], 0); });
    need(until(() => K.i() === 1, 60 * 40, hear), 'the hall never ends'); said(D.WORDS.chains, 'the chains'); said(D.WORDS.floor, 'the floor'); said(D.WORDS.hush, 'the voice');
  };
  const wake = () => {
    at(1); let n = 0; need(until(() => sceneOn('chairmeet'), 60 * 260, () => { well(); const q = N().folk.filter(q => q.mode === 'held' || q.mode === 'asleep').sort((a, b) => (b.mode === 'held') - (a.mode === 'held') || a.m.position.z - b.m.position.z)[0]; if (q) T.put(q.m.position.x + 0.8, q.m.position.z, 0); f(++n % 110 < 100 && n % 8 < 7 || !!q && q.mode === 'held'); }), 'they are never all awake: ' + [N().woken, N().wave, N().folk.map(q => q.mode)]);
    f(false); need(N().woken === full, 'woken ' + N().woken); note('got there ' + N().lost); for (const l of D.WORDS.voice) said(l, 'the voice'); said(D.WORDS.oil, 'the oil'); seen('chairmeet', D.MEET.beats, 300); at(2);
  };
  const One = () => { need(until(() => T.foe() && T.foe().state === 'chase', 1500, well), 'One never comes'); return T.foe(); };
  const beaten = () => { need(until(() => sceneOn('chairask'), 2400, () => { well(); if (T.foe() && !S().p) T.foe().hp = 1; }), 'One is never beaten'); need(!N().who.sat, 'One is sat there as well'); };
  const asked = (key) => {
    need(until(() => shared.sceneAsk === 'chair', 60 * 120, hear), 'nothing is asked'); until(() => !G.cardUp, 600, () => { hear(); K.tidy(); }); step(60); if (key === 'broke') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); f(false); }
    let sat = 0, knelt = 0; need(until(() => { if (player.sit) sat++; if (N().folk.some(q => q.mode === 'kneel' && q.k > 0.9)) knelt++; return !sceneOn('chairask'); }, 60 * 300, hear), 'the end of it never ends'); said(D.ASK.beats, 'One'); said(D.ASK.then[key], key);
    need(G.story.chair === key, 'the answer: ' + G.story.chair); need(!player.sit && !player.touch, 'still posed'); if (key === 'sat') need(sat > 300 && knelt > 200, 'nobody sits, or nobody kneels ' + [sat, knelt]); else need(!sat && !knelt && N().apart === 1 && N().mask, 'the chair is not broken');
  };
  window.PLAYS = {
    knight(){ K.knight('knight-chair'); D = { ...D, ...Q.words() }; floor(); wake(); One(); beaten(); asked('broke'); },
    knightsat(){ K.knight('knight-chair'); D = { ...D, ...Q.words() }; for (const k of [0, 1]){ at(k); step(60); GAME.skipObjective(); step(5); } at(2); One(); beaten(); asked('sat'); },
    hall(){ resume('empty-chair', 16); floor(); wake(); One(); beaten(); asked('broke'); onward(17, 'lamp-road'); },
    sat(){ resume('empty-chair', 16); for (const k of [0, 1]){ at(k); step(60); GAME.skipObjective(); step(5); } at(2); One(); beaten(); asked('sat'); onward(17, 'lamp-citadel'); },
    rings(){
      need(T.start('empty-chair', 1), 'it never begins'); at(1); need(until(() => N().folk.some(q => q.mode === 'held'), 60 * 60, () => { well(); T.put(0, 0, 0); }), 'nobody ever gets there'); const q = N().folk.find(q => q.mode === 'held');
      T.put(0, -14, 0); let hurt = 0; need(until(() => { if (player.hp < 100) hurt++; return hurt; }, 60 * 8, hear), 'the rings hurt nobody');
      // over them: high enough each time that one goes by
      let hits = 0; player.hp = 100; for (let k = 0; k < 420; k++){ player.group.position.y = 1.6; player.vel && (player.vel.y = 0); step(1); if (player.hp < 100){ hits++; player.hp = 100; } } need(!hits, 'they hurt somebody over them ' + hits);
      const n = N().woken; work('it won\'t let go', () => q.mode === 'awake', 60 * 20, () => { well(); T.put(q.m.position.x + 0.9, q.m.position.z, 0); }); need(N().woken === n + 1, 'not counted');
    },
    duel(){
      need(T.start('empty-chair', 2), 'it never begins'); at(2); const e = One(), tw = T.M().o.twist, ready = (share) => { e.hp = e.maxHp * share; need(until(() => S().p === 1, 60 * 30, () => { well(); e.hp = Math.max(e.hp, e.maxHp * (share - 0.02)); if (S().p === 0) T.put(0, tw.foot + 6, 0); }), 'One never goes for it at ' + share); };
      ready(0.77); need(until(() => S().p !== 1, 240, () => { well(); T.put(e.group.position.x, e.group.position.z - 1.4, 0); }) && S().caught === 1, 'being in the way stops nobody ' + JSON.stringify([S().p, S().caught]));
      ready(0.53); T.put(12, 0, 0); need(until(() => S().p === 2, 600, () => { well(); T.put(12, 0, 0); }), 'One never sits'); need(N().who.sat && !e.group.visible, 'nobody is seen there'); const hp = e.hp; step(60); need(e.hp >= hp, 'hurt in it');
      need(until(() => S().p === 0, 200, () => { well(); T.put(0, tw.foot - 3, 1.2); }), 'nobody pulls One off'); need(e.group.visible && !N().who.sat && S().n === 2, 'One is still up there'); need(until(() => heard.some(h => /safe/.test(h)), 200, hear), 'nothing is said');
      ready(0.27); const was = e.hp; need(until(() => S().p === 0, 60 * 40, () => { well(); T.put(20, 6, 0); }), 'One never gets up'); need(e.hp > was, 'and is no better for it');
    },
    past(){
      need(T.start('empty-chair', 0), 'it never begins'); for (let k = 0; k < 2; k++){ at(k); step(60); GAME.skipObjective(); step(5); } at(2); need(N().folk.length, 'nobody is stood there'); step(60);
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().folk.length && !(shared.chair && shared.chair.sit), 'something of it is left');
    },
  };
});
