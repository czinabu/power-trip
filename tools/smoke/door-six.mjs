// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, for whoever walked away: THE OPEN DOOR from the other side (src/game/door-six.js, src/data/door-six.js, over src/game/open-door.js),
// on the BUILT game stepped by hand with the drawing off:
//   road   gone on with from a save of it: a lit blade is shot over, General Kast, and then the line with the Knight beside you
//   hold   two stretches held · tone: all of it in your hands, in Six's words
//   charge the line goes the whole way, and the walker comes
//   fire   the campfire: every power of the one side handed in for the other's, same keys, kept in the save · and on to the next chapter
//   past   SKIP OBJECTIVE out of each part, the trade made anyway, and nothing of it left in another mission
//   jedi   the Jedi's own chapter begins as it always did
// ONLY=fire runs just that.   npm run build && npm run smoke:door-six
import { runPlays } from '../six-page.mjs';

runPlays('THE OPEN DOOR, AS SIX', ['road', 'hold', 'charge', 'fire', 'past', 'jedi'], () => {
  const { G, player, shared } = GAME, { step, until, need, note, put, hit, live } = T, { f, W, H, heard, at, i, seen, well, sceneOn, resume, onward, ends } = K, N = () => GAME.doorSix.state(), F = () => GAME.front.state(), OD = GAME.openDoor;
  const from = (n) => { T.start('open-door-six', n); at(n); }, skip = () => { const w = i(); at(w); step(40, well); GAME.skipObjective(); need(until(() => i() !== w || GAME.shared.levelPhase !== 'mission', 400), w + ' can\'t be skipped'); };
  const names = () => GAME.squad.allies.map(a => a.def.name);
  // whoever holds a line: to the stretch that is hit, and cuts down who has taken one
  let spot = null, since = 0, swung = 0;
  const fight = (z) => {
    const w = F(), p = w.sec.find(s => s.push) || w.sec.find(s => s.k < 1) || spot; if (!spot || G.gt < since){ since = G.gt; spot = spot || w.sec[1]; } if (p && p !== spot && G.gt - since > 6){ spot = p; since = G.gt; }
    const x = (spot.x[0] + spot.x[1]) / 2, q = spot.push && live().filter(e => !(e.line && e.line.post === 'back') && Math.abs(e.group.position.x - x) < 22).sort((a, b) => b.group.position.z - a.group.position.z)[0];
    if (spot.k < 1){ const b = spot.backs[spot.k]; put(x, 14); if (b && b.st === 'up' && b.e && G.gt - since > 4) hit(b.e, 99999); } else if (q) put(q.group.position.x, Math.max(q.group.position.z + 1.5, 4)); else put(x, z);
    if (G.gt - swung > 1.1 || G.gt < swung){ swung = G.gt; const e = live().filter(e => T.dist(e.group.position) < 4)[0]; if (e) hit(e, 99999); }
  };
  const DARK = ['dread', 'drain', 'lightning'], LIGHT = ['barrier', 'mend', 'judge'];
  window.PLAYS = {
    road(){
      resume('open-door-six', 12, { wall: 'away' }); need(T.M().def.id === 'open-door-six', 'another mission'); at(0); need(N().men.length > 3, 'nobody on the dyke'); need(!live().length, 'they are fighting already'); step(80, well);
      player.unlit = false; T.press(5); step(20); const lit = N().litT; T.key('5', 'Digit5'); step(60, well); note('lit ' + lit.toFixed(1) + ' ' + N().litT.toFixed(1));
      need(until(() => sceneOn('doorkast'), 60 * 60, () => { well(); player.unlit = true; const p = player.group.position; if (p.z < 7) put(0, p.z + 0.07, 0); }), 'nobody stops you: ' + [N().st, N().litT, player.group.position.z]); seen('doorkast', H().P.beats); at(1); step(60, well);
      need(F() && F().map === 'longwaterHold', 'no line to hold'); need(until(() => names().includes('THE KNIGHT'), 900, well), 'the Knight never comes: ' + names()); note('beside you ' + names());
    },
    hold(){
      from(1); T.tough = true; need(until(() => i() === 2, 60 * 260, () => { well(); fight(24); }), 'it can\'t be held'); step(150, well);
      need(until(() => sceneOn('thetone'), 900, () => { well(); const a = OD.openDoorSpot({ kind: 'tone' }); put(a[0], a[1] + 6.4); }), 'nobody waits for you'); const B = H().P.beats; seen('thetone', null); need(heard.some(h => /not a Jedi/i.test(h)), 'not in Six\'s words: ' + heard.slice(-12).join(' / ')); at(3); note(B.length + ' beats');
    },
    charge(){
      from(3); const w = F(); need(w.map === 'longwaterCharge', w.map); step(120, well);
      need(until(() => i() === 4, 60 * 220, () => { well(); const p = w.sec.find(q => q.k < 2) || w.sec[1], b = p.backs[p.k]; put((p.x[0] + p.x[1]) / 2, -20); if (b && b.st === 'up' && b.e && G.gt % 3 < 0.02) hit(b.e, 99999); if (G.gt % 0.5 < 0.02) T.clear(e => e.line && e.line.post === 'back'); }), 'it never goes all the way: ' + w.sec.map(s => s.k + s.ph)); need(until(() => GAME.walker.state(), 900, well), 'no walker');
    },
    fire(){
      resume('open-door-six', 12, { wall: 'away' }); at(0); Object.assign(G.unlocked, { dread: true, drain: true, lightning: true, throw: false, slam: false, repulse: false }); player.up.choke = true; player.up.lightningUp = true;
      while (i() < 5) skip(); at(5); need(DARK.every(k => G.unlocked[k]), 'gone before the fire'); need(N().fire, 'no fire');
      need(until(() => sceneOn('doorfire'), 900, () => { well(); put(0, 31.6, 0); }), 'nobody at the fire'); seen('doorfire', H().P.beats);
      const has = (l, on) => l.every(k => !!G.unlocked[k] === on); need(has(LIGHT, true) && has(DARK, false), 'the trade: ' + JSON.stringify(G.unlocked)); need(player.up.graspMulti && !player.up.choke && player.up.judgeUp && !player.up.lightningUp, 'the upgrades'); need(G.story.side === 'light', 'not kept');
      onward(13, 'jedha-six'); const run = GAME.six.saved(); need(run.story.side === 'light', 'not in the save');
    },
    past(){
      resume('open-door-six', 12, { wall: 'away' }); at(0); Object.assign(G.unlocked, { throw: true, dread: false, drain: true }); while (i() < 5) skip(); at(5); GAME.skipObjective(); step(30, well); need(G.story.side === 'light' && G.unlocked.mend && !G.unlocked.barrier && G.unlocked.throw, 'the trade, passed by: ' + JSON.stringify(G.unlocked));
      T.start('refuge', 0); step(60, well); need(!N().on && !N().fire && !N().men.length && !player.touch, 'left over');
    },
    jedi(){
      GAME.G.storyHero = null; T.start('open-door', 0); step(60, well); need(F() && F().map === 'longwaterHold' && !N().on, 'the Jedi\'s own'); need(!names().includes('THE KNIGHT'), 'the Knight beside the Knight');
      T.start('open-door', 1); step(150, well); need(until(() => sceneOn('thetone'), 900, () => { well(); const a = OD.openDoorSpot({ kind: 'tone' }); put(a[0], a[1] + 6.4); }), 'he isn\'t there');
    },
  };
});
