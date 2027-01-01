// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, for whoever walked away: how it ends (src/data/crossed-ends.js, src/game/crossed-ends.js), on the BUILT game stepped by hand with the
// drawing off:
//   vael     he lived: the lamp, the crate, what is said, and the last page there is for it
//   ended    he didn't: Vael at the back of the house, the name written again, and that one's last page
//   past     SKIP OBJECTIVE out of both, and nothing of either left in another mission
// ONLY=vael runs just that.   npm run build && npm run smoke:crossed-ends
import { runPlays } from '../six-page.mjs';

runPlays('HOW IT ENDS FOR SOMEBODY WHO WALKED AWAY', ['vael', 'ended', 'past'], () => {
  const { G, player } = GAME, { step, until, need, put } = T, { H, W, f, at, i, seen, well, sceneOn, resume, lastPage } = K, N = () => GAME.crossedEnds();
  window.PLAYS = {
    vael(){
      resume('thirty-nights', 17, { wall: 'away', vexis: 'vael' }); at(0); step(60, well); need(N().him, 'he isn\'t there'); need(N().lit < 0.05, 'it is lit already');
      for (const [x, z] of [[1.15, -24.2], [1.35, -22.1]]){ const k = N().k; let n = 0; need(until(() => N().k > k, 2400, () => { well(); put(x, z); if (W().at) f(++n % 170 < 160); else f(false); }), 'job ' + k + ' can\'t be done'); f(false); }
      need(N().lit > 0.5, 'no light'); need(until(() => sceneOn('cellnight'), 900, well), 'he says nothing'); seen('cellnight', H().P.beats); lastPage(/He knows which night/i);
    },
    ended(){ resume('other-side', 17, { wall: 'away', vexis: 'ended' }); at(0); need(!N().him, 'he is here'); need(until(() => sceneOn('wallname'), 2400, () => { well(); put(-2.4, -9.6); }), 'he says nothing'); seen('wallname', H().P.beats); lastPage(/It is written down/i); },
    past(){ for (const id of ['thirty-nights', 'other-side']){ T.start(id, 0); at(0); step(40, well); GAME.skipObjective(); need(until(() => T.M().won || T.M().over || GAME.shared.levelPhase !== 'mission', 900, well), id + ' can\'t be skipped'); } T.start('refuge', 0); step(60, well); need(!N().on && !N().him && !player.touch && !player.sit && !GAME.shared.room, 'left over'); },
  };
});
