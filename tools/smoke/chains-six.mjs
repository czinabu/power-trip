// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, for whoever walked away: VAEL'S CHAINS from the other side (src/data/chains-six.js, src/game/chains-six.js, src/game/crossed.js), on
// the BUILT game stepped by hand with the drawing off:
//   freed    gone on with from a save of it, past the chains: Vael, and nothing left standing about after him
//   out      the children are walked out, with him behind them
//   red      the nine at the gate have seen the blade from the window; all nine are there and gone again, and the last page there is
//   white    ...or it is the wrong colour
//   past     SKIP OBJECTIVE out of each part, and nothing of it left in another mission
// ONLY=freed runs just that.   npm run build && npm run smoke:chains-six
import { runPlays } from '../six-page.mjs';

runPlays('VAEL\'S CHAINS, AS SIX', ['freed', 'out', 'red', 'white', 'past'], () => {
  const { G, player } = GAME, { step, until, need, note, put } = T, { H, at, i, seen, well, sceneOn, resume, onward, heard } = K, N = () => GAME.crossed.state();
  const names = () => GAME.squad.allies.map(a => a.def.name), skipTo = (n) => { at(0); while (i() < n){ const w = i(); at(w); step(40, well); GAME.skipObjective(); need(until(() => i() !== w, 400), w + ' can\'t be skipped'); } at(n); };
  const gate = (blade) => { resume('chains-six', 15, { wall: 'away', blade }); skipTo(4); need(until(() => sceneOn('chainscounted'), 1800, () => { well(); put(0, 9.5); }), 'nobody at the gate'); seen('chainscounted', H().P.beats); };
  window.PLAYS = {
    freed(){
      resume('chains-six', 15, { wall: 'away', blade: 'red' }); step(120, well); need(['ILSA VENN', 'THE KNIGHT'].every(n => names().includes(n)), 'beside you: ' + names()); skipTo(1);
      need(until(() => sceneOn('chainsfreed'), 1800, () => { well(); put(0, -11.5); }), 'he says nothing'); seen('chainsfreed', H().P.beats); at(2);
    },
    out(){ T.start('chains-six', 2); at(2); T.tough = true; need(until(() => i() === 3, 60 * 200, () => { well(); put(0, -4); if (G.gt % 1.2 < 0.02) T.clear(); }), 'they never get out'); },
    red(){ gate('red'); need(heard.some(h => /We saw it from the window/.test(h)), 'not seen'); onward(16, 'throne-six'); },
    white(){ gate('white'); need(heard.some(h => /wrong colour/.test(h)), 'not seen'); need(player.blade.glow.material.color.getHexString() === 'e8f0ff', 'it is red again'); },
    past(){ for (const n of [0, 1, 2, 3]){ T.start('chains-six', n); at(n); step(40, well); GAME.skipObjective(); need(until(() => i() === n + 1, 400), n + ' can\'t be skipped'); } T.start('refuge', 0); step(60, well); need(!N().on && !player.touch, 'left over'); },
  };
});
