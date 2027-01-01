// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 14: TWENTY-SEVEN NIGHTS (src/game/twenty-seven.js, src/data/twenty-seven.js, the duel's twist in
// src/game/twists/nights.js), on the BUILT game stepped by hand with the drawing off:
//   nights  gone on with from a save of it: the lamp, the chalk, the asking, the duel with him found three times over, what comes after, and
//           the next chapter
//   knight  the same for a Knight who went to Vexis (src/data/knight-nights.js), with Six by the door
//   stays   stood by the lamp in the dark: he comes in by himself on the thirtieth night, and it hurts
//   past    each part by itself, SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=stays runs just that.   npm run build && npm run smoke:twenty-seven
import { runPlays } from '../six-page.mjs';

runPlays('TWENTY-SEVEN NIGHTS', ['nights', 'knight', 'stays', 'past'], () => {
  let D = GAME.nights.D; const { G, player, shared, enemies } = GAME, { M, step, until, need } = T, { f, W, heard, hear, at, seen, work, well, said, sceneOn, resume, onward, ends } = K, Q = GAME.nights, N = () => Q.state(), foe = () => enemies.find(e => !e.dead), dark = () => !!foe() && !foe().group.visible;
  const night = () => {
    at(0); const L = shared.nights.at.lamp; work('the lamp never lights', () => N().st === 'chalk', 900, () => T.put(L[0], L[1] - 1.4, 0)); need(N().want === 1, 'it is out');
    work('the wall is never full', () => sceneOn('nightsask'), 60 * 90, () => T.put(D.CHALK.at[0], D.CHALK.at[1], 0)); need(N().n === 27, 'marks: ' + N().n); for (const l of D.WORDS.marks) said(l, 'the marks'); seen('nightsask', D.ASK.beats);
  };
  const duel = () => {
    at(1); need(until(() => foe() && foe().state === 'chase', 900, well), 'he never begins'); const tw = M().o.twist, L = tw.lamp;
    tw.marks.forEach((m, k) => {
      need(until(dark, 60 * 40, () => { well(); foe().hp = Math.min(foe().hp, foe().maxHp * (m - 0.02)); }), 'he never leaves the light: ' + k); const p = foe().group.position, d = Math.hypot(p.x - L[0], p.z - L[1]); need(d > tw.r + tw.near, 'he stands in the light: ' + d.toFixed(1));
      step(90, well); need(dark(), 'he comes back by himself'); T.put(p.x + (p.x > 0 ? -2 : 2), p.z, 0); need(until(() => !dark(), 90, well), 'he is stood next to, and not found'); need(until(() => D.ASKED.found[k].every(b => heard.some(h => h.startsWith(b.say.slice(0, 12)))), 60 * 30, well), 'never answered: ' + k + ' of ' + heard.slice(-6).join(' / '));
    });
    need(until(() => sceneOn('nightsend'), 60 * 60, () => { well(); if (foe()) foe().hp = 1; }), 'he never yields'); step(60); const [x0, z0] = [player.group.position.x, player.group.position.z]; need(until(() => N().who.one, 60 * 120, hear), 'One never comes in'); need(Math.hypot(player.group.position.x - x0, player.group.position.z - z0) < 0.1, 'something of the duel goes on into the scene'); seen('nightsend', D.AFTER.beats, 260);
  };
  window.PLAYS = {
    nights(){ resume('twenty-seven-nights', 14); night(); duel(); onward(15, 'middle-road'); },
    knight(){ const n = K.knight('knight-nights'); D = { ...D, ...Q.words() }; need(D.ASK.six && N().who.six, 'Six isn\'t there'); night(); at(1); need(N().who.six && N().who.six.g.position.z > 20, 'Six isn\'t at the door'); duel(); if (GAME.chapters()[n + 1]) onward(n + 1, GAME.chapters()[n + 1].id); },
    stays(){
      need(T.start('twenty-seven-nights', 1), 'it never begins'); at(1); need(until(() => foe() && foe().state === 'chase', 900, well), 'he never begins'); foe().hp = foe().maxHp * 0.7; need(until(dark, 60 * 40, well), 'he never leaves the light'); const L = shared.nights.at.lamp; T.tough = false; let hp = 100;
      need(until(() => !dark(), 60 * 60, () => { K.hear(); if (!dark()) return; T.put(L[0], L[1] + 1, 0); hp = player.hp = 100; }), 'he never comes in'); step(4); need(player.hp < hp, 'and it doesn\'t hurt'); T.tough = true; need(until(() => { K.hear(); return heard.some(h => h.startsWith(D.ASKED.missed[0].say.slice(0, 12))); }, 900, well), 'he says nothing');
    },
    past(){
      need(T.start('twenty-seven-nights', 0), 'it never begins'); for (let k = 0; k < 2; k++){ at(k); step(60); GAME.skipObjective(); step(5); if (sceneOn('nightsend')) seen('nightsend', null, 260); } ends();
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !Object.keys(N().who).length, 'something of it is left');
    },
  };
});
