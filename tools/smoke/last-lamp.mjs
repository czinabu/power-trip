// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, how it ends: THE LAST LAMP (src/game/last-lamp.js, src/data/last-lamp.js), on the BUILT game stepped by hand with the drawing off:
//   sat    the Citadel: the lamp, the door, two who saw it, and the last page
//   broke  the farmhouse: the lamp in the window, sat down, the knock, the door, and the last page
//   past   SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=broke runs just that.   npm run build && npm run smoke:last-lamp
import { runPlays } from '../six-page.mjs';

runPlays('THE LAST LAMP', ['sat', 'broke', 'past'], () => {
  const { shared } = GAME, { step, until, need } = T, { f, heard, hear, at, seen, said, sceneOn, resume, lastPage, ends } = K, Q = GAME.last, D = Q.D, N = () => Q.state(), LIT = /The lamp is lit/;
  const jobs = (key) => { const L = D.LAST[key]; at(0); let n = 0; need(until(() => sceneOn('lastlamp'), 60 * 120, () => { hear(); const q = N().markAt; if (q) T.put(q[0], q[1], 0); f(!!q && ++n % 170 < 160); }), 'the jobs never end: ' + N().k); f(false); need(N().want === 1 && N().kids.length === 9, 'not lit, or not nine'); said(L.start, 'the start'); said(L.jobs[0].say, 'the lamp'); return L; };
  window.PLAYS = {
    sat(){
      resume('lamp-citadel', 17, { chair: 'sat' }); const L = jobs('sat'); said(L.jobs[1].say, 'the door'); need(N().open, 'the door is shut'); need(until(() => N().who.one && N().kids.length === 11, 60 * 30, hear), 'nobody comes'); seen('lastlamp', L.beats, 200); lastPage(LIT);
    },
    broke(){
      resume('lamp-road', 17, { chair: 'broke' }); const L = jobs('broke'); need(!N().open, 'open already'); step(30); need(GAME.player.sit, 'not sat down'); need(until(() => N().who.one, 60 * 90, hear), 'nobody comes'); need(N().open && !GAME.player.sit, 'and the door is shut'); seen('lastlamp', L.beats, 200); lastPage(LIT);
    },
    past(){
      for (const id of Object.values(D.LAST_IDS)){ need(T.start(id, 0), id + ' never begins'); at(0); step(60); GAME.skipObjective(); step(5); ends(); }
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().kids.length && !shared.room, 'something of it is left');
    },
  };
});
