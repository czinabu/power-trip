// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, for whoever walked away: SPEARHEAD from the other side (src/data/spearhead-six.js, src/game/spearhead-six.js, and the part it
// shares with the chapters after it, src/game/crossed.js), on the BUILT game stepped by hand with the drawing off:
//   list   gone on with from a save of it: Kast before the battle, then the line, with the Knight and Ilsa beside you
//   rise   the hold on the hill has its own words when you go down
//   red    left as it is: the blade burns the same, and the answer is in the save
//   white  let go of: no colour at all, still so after a load, and red again in anything that isn't this story
//   past   SKIP OBJECTIVE out of each part, and nothing of it left in another mission
// ONLY=red runs just that.   npm run build && npm run smoke:spearhead-six
import { runPlays } from '../six-page.mjs';

runPlays('SPEARHEAD, AS SIX', ['list', 'rise', 'red', 'white', 'past'], () => {
  const { G, player } = GAME, { step, until, need, note, put } = T, { H, at, i, seen, well, sceneOn, resume, onward } = K, N = () => GAME.crossed.state();
  const from = (n) => { T.start('spearhead-six', n); at(n); }, names = () => GAME.squad.allies.map(a => a.def.name), hue = () => player.blade.glow.material.color.getHexString();
  const ask = (key) => {
    resume('spearhead-six', 14, { wall: 'away' }); at(0); while (i() < 4){ const w = i(); at(w); step(40, well); GAME.skipObjective(); need(until(() => i() !== w, 400), w + ' can\'t be skipped'); } at(4); const was = hue(); need(until(() => sceneOn('spearblade'), 1800, () => { well(); put(-2, -29); }), 'she says nothing');
    need(until(() => GAME.shared.sceneAsk === 'blade', 6000, well), 'never asked'); need(until(() => document.getElementById('lastblowp').classList.contains('on'), 1200, well), 'no prompt'); until(() => !GAME.G.cardUp, 600, () => { well(); K.tidy(); }); if (key === 'white'){ step(170, well); T.press(4); step(4, well); need(!GAME.shared.sceneAsk, 'a press answers nothing'); } else { K.f(true); need(until(() => !GAME.shared.sceneAsk, 600), 'F held answers nothing'); K.f(false); } need(until(() => !sceneOn('spearblade'), 9000, well), 'it never ends: ' + H().t); step(60, well); need(G.story.blade === key, 'the answer: ' + G.story.blade); return was;
  };
  window.PLAYS = {
    list(){
      resume('spearhead-six', 14, { wall: 'away' }); at(0); step(60, well); need(G.story.side === 'light', 'the trade isn\'t made by now');
      need(until(() => sceneOn('spearlist'), 1800, () => { well(); put(0, 47); }), 'he says nothing'); seen('spearlist', H().P.beats); at(1); step(240, well); need(['ILSA VENN', 'THE KNIGHT'].every(n => names().includes(n)), 'beside you: ' + names()); need(GAME.front.state(), 'no line');
    },
    rise(){ from(3); const w = T.M().o.twist; need(w && w.words === 'crossed' && w.kind === 'getup', 'the wrong words'); step(200, well); },
    red(){ const was = ask('red'); onward(15, 'chains-six'); need(hue() === was, 'it changed: ' + was + ' ' + hue()); note(was); },
    white(){ const was = ask('white'); need(hue() !== was && hue() === 'e8f0ff', 'still ' + hue()); note(was + ' to ' + hue()); T.start('refuge', 0); G.storyHero = null; GAME.G.story = null; T.start('refuge', 0); step(30, well); need(hue() !== 'e8f0ff', 'white outside the story'); },
    past(){ resume('spearhead-six', 14, { wall: 'away' }); at(0); for (let k = 0; k < 5; k++){ at(k); step(40, well); GAME.skipObjective(); until(() => i() !== k || GAME.shared.levelPhase !== 'mission', 400); } T.start('refuge', 0); step(60, well); need(!N().on && !player.touch, 'left over'); },
  };
});
