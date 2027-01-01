// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 15: THE MIDDLE OF THE ROAD (src/game/middle-road.js, src/data/middle-road.js), on the BUILT game stepped by hand with
// the drawing off:
//   road   gone on with from a save of it: the wrecks, the last of it with the lamp, General Kast, the ship, and on to The Empty Chair
//   alone  nobody between them and the shooting: they go down, and then they run back · a plate holds a side by itself
//   blade  the blade lit again on the open ground: it is shot at, and putting it out ends that
//   past   each part by itself (Tove gone, the clerk at his desk), SKIP OBJECTIVE out of each, and nothing of it left in another mission
// ONLY=alone runs just that.   npm run build && npm run smoke:middle-road
import { runPlays } from '../six-page.mjs';

runPlays('THE MIDDLE OF THE ROAD', ['road', 'knight', 'alone', 'blade', 'past'], () => {
  let D = GAME.road.D; const { G, player, shared } = GAME, { step, until, need, note } = T, { f, W, heard, hear, at, seen, work, well, said, sceneOn, resume, onward, ends } = K, Q = GAME.road, N = () => Q.state(), P = GAME.road.D.MEET.at;
  const side = () => { const n = N(), s = n.V.side || (player.group.position.x > 0 ? 1 : -1); T.put(s * 1.9, n.lead - 1.2, 0); };
  const across = () => {
    at(0); let n = 0, last = -1; const legs = D.FIRE.legs.length;
    need(until(() => K.i() === 1, 60 * 400, () => {
      const s = N(); well(); if (s.leg !== last){ last = s.leg; n = 0; }
      if (s.st === 'wait' && s.spot){ T.put(s.spot[0] + 0.5, s.spot[1], 0); f(++n % 40 < 20); } else if (s.st === 'walk'){ side(); f(s.V.side === 0 && s.V.p === 'warn' && ++n % 20 < 10); } else { f(false); if (s.st === 'fight') T.clear(); }
    }), 'they never get across: ' + [N().st, N().leg, N().lead, N().nerve]); f(false); need(!N().falls, 'and they ran back ' + N().falls); note('down ' + N().fell + ' times'); for (const k of [0, 1, 2, 3]) said(D.WORDS.at[k].slice(0, 1), 'at a wreck'); need(heard.some(h => /both of them/.test(h)), 'never from both sides');
  };
  const lamp = () => {
    at(1); const s = N(); work('the blade is never put out', () => N().st === 'light', 60 * 30, () => { if (N().spot) T.put(0, N().spot[1], 0); }); need(until(() => N().st === 'lamp', 60 * 20, well), 'no lamp'); need(until(() => sceneOn('roadkast'), 60 * 60, () => { well(); T.put(0, (N().z || 0) + 0.4, 0); }), 'nobody stops them: ' + [N().st, N().z]); need(N().up > 0.9, 'and they are still shooting: ' + N().up);
    said(D.WORDS.one, 'One'); seen('roadkast', D.MEET.beats, 260);
  };
  const field = () => { at(2); need(until(() => sceneOn('roadend'), 60 * 60, () => { well(); if (heard.some(h => /could have given/.test(h))) T.put(D.END.at.x, D.END.at.z, 0); }), 'nothing by the ship'); need(!shared.stormStill, 'the storm has stopped already'); seen('roadend', D.END.beats, 260); };
  window.PLAYS = {
    knight(){ const n = K.knight('knight-middle'); D = { ...D, ...Q.words() }; need(D.MEET.six && N().who.six, 'Six isn\'t there'); across(); lamp(); field(); onward(n + 1, 'knight-chair'); },
    road(){ resume('middle-road', 15); across(); lamp(); field(); onward(16, 'empty-chair'); },
    alone(){
      need(T.start('middle-road', 0), 'it never begins'); at(0); need(until(() => N().st === 'wait', 60 * 40, well), 'never ready'); let n = 0; need(until(() => N().st === 'walk', 600, () => { well(); T.put(N().spot[0], N().spot[1], 0); f(++n % 40 < 20); }), 'they never go'); f(false);
      const away = () => { well(); const s = N(); T.put(-(s.V.side || 1) * 2, s.lead - 1, 0); }; need(until(() => N().lie > 0, 60 * 30, away), 'they never go down'); need(until(() => N().st === 'back', 60 * 60, () => { away(); if (N().st === 'walk') N().lead = Math.min(N().lead, -36); }), 'they never run back'); need(until(() => N().st === 'wait' && N().leg === 0, 60 * 20, well), 'nor get there');
      const s = N(); s.leg = 2; s.lead = -8; s.st = 'walk'; s.nerve = 0; s.fell = 0; s.V = { p: 'rest', t: 1, side: 1, n: 0, shotT: 0, hit: 0, last: 0 }; need(until(() => N().V.p === 'warn', 300, side), 'nothing'); need(N().V.side === 0, 'the first of them is not from both'); n = 0; need(until(() => N().plateT > 0, 60, () => { side(); f(++n % 12 < 6); }), 'no plate'); f(false); until(() => N().V.p === 'rest', 300, side); need(!N().fell, 'the plate doesn\'t hold');
    },
    blade(){
      need(T.start('middle-road', 1), 'it never begins'); at(1); work('the blade is never put out', () => N().st === 'light', 60 * 30, () => { if (N().spot) T.put(0, N().spot[1], 0); }); need(until(() => N().st === 'lamp' && N().z > 24, 60 * 30, () => { well(); T.put(0, (N().z || 22) + 0.4, 0); }), 'no walk'); player.unlit = false; player.stowed = false; need(until(() => N().lie > 0, 60 * 5, well), 'a lit blade, and nobody minds'); const z = N().z; step(60, well); need(N().z === z, 'and they walk on'); work('it can\'t be put out', () => !N().lie && N().litT === 0, 60 * 10); need(until(() => N().z > z + 0.5, 600, () => { well(); T.put(0, N().z + 0.4, 0); }), 'they never go on');
    },
    past(){
      need(T.start('middle-road', 0), 'it never begins'); Object.assign(G.story ||= {}, { tove: 'run', clerk: 'left', bex: 'taught' }); Q.place(0); need(!N().who.tove && !N().who.clerk, 'somebody is there who isn\'t'); for (let k = 0; k < 3; k++){ at(k); step(60); GAME.skipObjective(); step(5); } ends();
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().on && !N().kids.length && !N().lines && !shared.stormStill, 'something of it is left');
    },
  };
});
