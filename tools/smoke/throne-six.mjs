// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, for whoever walked away: THRONE OF EXEGOL (src/data/throne-six.js, src/game/throne-six.js, src/game/crossed.js), on the BUILT game
// stepped by hand with the drawing off:
//   guard    gone on with from a save of it: his guard, then Vael at the foot of the steps
//   ended    Darth Vexis himself, his words for Six, on his knees, and the blow
//   vael     ...or F held: he lives, and the answer is in the save
//   past     SKIP OBJECTIVE out of each part, and nothing of it left in another mission
// ONLY=ended runs just that.   npm run build && npm run smoke:throne-six
import { runPlays } from '../six-page.mjs';

runPlays('THRONE OF EXEGOL, AS SIX', ['guard', 'ended', 'vael', 'past'], () => {
  const { G, player, shared } = GAME, { step, until, need, note, put } = T, { H, at, i, seen, well, sceneOn, resume, onward, heard } = K, N = () => GAME.crossed.state();
  const skipTo = (n) => { at(0); while (i() < n){ const w = i(); at(w); step(40, well); GAME.skipObjective(); need(until(() => i() !== w, 400), w + ' can\'t be skipped'); } at(n); };
  const fight = (key) => {
    resume('throne-six', 16, { wall: 'away', blade: 'red' }); skipTo(2); need(until(() => shared.finale, 3000, well), 'he never comes'); const e = shared.finale; T.tough = true;
    const L = () => GAME.lastBlowState() || {}; need(until(() => L().stage === 'wait' && L().armed, 60 * 200, () => { well(); if (!e.beaten && G.gt % 0.5 < 0.02) T.hit(e, 99999); }), 'he never goes down: ' + [e.hp, e.maxHp, e.state, L().stage]); note('phase ' + e.fin.phase);
    need(L().fate === 'vexis', 'nothing is asked over him: ' + JSON.stringify([L().id, L().fate, G.chapter, G.storyHero, G.who, G.story, G.mission])); step(200, well); const g = e.group.position; put(g.x, g.z + 2.4); step(100, well); GAME.lastBlow(key === 'vael' ? 'spare' : 'strike');
    need(until(() => G.story.vexis, 900, well), 'never settled'); need(G.story.vexis === key, 'the answer: ' + G.story.vexis);
  };
  window.PLAYS = {
    guard(){ resume('throne-six', 16, { wall: 'away', blade: 'red' }); at(0); T.tough = true; need(until(() => i() === 1, 60 * 200, () => { well(); put(0, -4); if (G.gt % 1.2 < 0.02) T.clear(); }), 'it can\'t be held'); at(1); need(until(() => sceneOn('thronefoot'), 1800, () => { well(); put(0, -2.5); }), 'he says nothing'); seen('thronefoot', H().P.beats); at(2); },
    ended(){ fight('ended'); need(heard.some(h => /came for you/i.test(h)), 'not in his words for Six: ' + heard.slice(-8).join(' / ')); onward(17, 'other-side'); },
    vael(){ fight('vael'); onward(17, 'thirty-nights'); },
    past(){ for (const n of [0, 1]){ T.start('throne-six', n); at(n); step(40, well); GAME.skipObjective(); need(until(() => i() === n + 1, 400), n + ' can\'t be skipped'); } T.start('refuge', 0); step(60, well); need(!N().on && !player.touch && !shared.finale, 'left over'); },
  };
});
