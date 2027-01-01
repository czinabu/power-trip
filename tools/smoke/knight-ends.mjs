// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW IT ENDS FOR A KNIGHT WHO WENT TO VEXIS (src/game/knight-ends.js, src/data/knight-ends.js), on the BUILT game stepped by hand with the drawing off:
//   hall    sat in the chair: the Citadel, Vael at the open door, and the last card of the campaign
//   steps   broke it: the temple steps, Tarn, and the last card
//   struck  the same two in a save where Tarn is dead by your hand: nobody called Tarn is in either, and General Kast is on the steps
//   past    SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=steps runs just that.   npm run build && npm run smoke:knight-ends
import { runPlays } from '../six-page.mjs';

runPlays('HOW IT ENDS FOR A KNIGHT WHO WENT', ['hall', 'steps', 'struck', 'past'], () => {
  const { G, player, shared } = GAME, { step, until, need } = T, { at, seen, well, sceneOn, ends } = K, P = GAME.crossed.parts;
  const end = (id, kind, chair, title, tarn) => {
    K.knight(id, { chair, ...(tarn ? { tarn } : {}) }); at(0); const D = P.get(kind).hooks.told(P.get(kind).D); if (tarn) need(!D.beats.some(b => b.who === 'TARN ODO') && !Object.values(D.who).some(w => w[0] === 'TARN ODO'), 'Tarn is in it'); need(until(() => sceneOn(kind), 60 * 60, () => { well(); T.put(D.at.x, D.at.z, 0); }), 'nobody says anything'); step(20, well); seen(kind, D.beats, 300);
    need(until(() => { const c = document.querySelector('#chapcard.open'); return c && /EPILOGUE/.test(c.textContent); }, 60 * 60, () => { well(); K.tidy(); const c = document.querySelector('#chapcard.open'); need(!c || !/DARTH VEXIS/.test(c.textContent) || /EPILOGUE/.test(c.textContent), 'somebody is asked about Vexis'); }), 'no last card: ' + [G.mode, shared.levelPhase, G.chapter]);
    need(document.querySelector('#chapcard').textContent.includes(title), 'it is another card: ' + document.querySelector('#chapcard').textContent.slice(0, 200)); need(!/HIS GENERAL|THIRTY-ONE/.test(document.querySelector('#chapcard').textContent), 'it recaps what was never asked');
  };
  window.PLAYS = {
    hall(){ end('knight-hall', 'knighthall', 'sat', 'ENOUGH HANDS'); },
    steps(){ end('knight-steps', 'knightsteps', 'broke', 'THE THIRD STEP'); },
    struck(){ end('knight-hall', 'knighthall', 'sat', 'ENOUGH HANDS', 'struck'); end('knight-steps', 'knightsteps', 'broke', 'Kast has stopped asking why', 'struck'); },
    past(){ for (const id of ['knight-hall', 'knight-steps']){ need(T.start(id, 0), id + ' never begins'); at(0); step(60, well); GAME.skipObjective(); ends(); } T.start('refuge', 0); step(60, well); need(!GAME.crossed.state().on && !player.touch, 'something of it is left'); },
  };
});
