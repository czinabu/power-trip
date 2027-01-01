// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHOSE POWER IS IT? Most of the Force belongs to nobody: Push, Pull, the Grasp, the leaps, the Force path, a thrown saber, the Jump
   Attack, Repulse and every saber form are the same in any hand. Four are not. Each is half of a PAIR: the same key, the same place in the
   climb and the same rank of mastery, done by letting go (a Jedi's) or by holding on (a Sith's). Two styles, never two strengths.

     V       BARRIER          stops what is thrown at you        DREAD       breaks the nerve of whoever would throw it
     X       MEND             gives, and closes a wound          DRAIN       takes it out of somebody else
     R       JUDGEMENT        a storm that is let go             LIGHTNING   one that is held, and burns the hand that holds it
     HOLD C  three in the air                                    CHOKE       one, by the throat, for the rest to look at

   For now a Sith's four are only handed out in the sandbox (data/sandbox.js), until there is a Sith's story to earn them in. What they do:
   player/jedi/sith.js, the Choke in player/jedi/grasp.js. Numbers: data/config.js abilities. smoke:sith-powers. */

import { CFG } from './config.js';
import { G } from '../state.js';

export const PAIRS = [   // [the Jedi's, the Sith's], as data/mastery.js names them
  ['barrier', 'dread'], ['mend', 'drain'], ['judge', 'lightning'], ['graspMulti', 'choke'],
];
export const SITH_POWERS = PAIRS.map(p => p[1]);
const JEDI_OF = Object.fromEntries(PAIRS.map(([j, s]) => [s, j]));
// a power's mastery is kept under the Jedi's name for the pair, so it goes with whoever changes sides
export const masteryKey = (id) => id === 'choke' ? 'pull' : JEDI_OF[id] || id;

// the two halves of a pair are one thing to have chosen (game/progression.js keptSide)
export const pairOf = (id) => id === 'lightningUp' ? 'judgeUp' : JEDI_OF[id] || id;
// SIX, IN A STORY THEY CROSSED OVER IN: 'light' once the trade is made (game/side-trade.js), for the rest of that story
export const crossedOver = () => G.chapter >= 0 && !G.storyLed && G.storyHero === 'six' && !!G.story && G.story.side === 'light';

// ...AND THE KNIGHT, in one where they went to Vexis (data/knight-road.js): 'dark', and it is the Sith's half of each pair that they are handed
export const wentDark = () => G.chapter >= 0 && !G.coopGuest && !G.storyLed && G.hero === 'jedi' && (!G.storyHero || G.storyHero === 'jedi') && !!G.story && G.story.side === 'dark';
// EVERYWHERE ELSE, either set is anybody's who has been on both sides (game/side-pick.js; Act IV counts as everywhere else). A run that has one
// half of a pair in hand goes on with that side, whatever has been picked since
let picked = () => null;
export const bindSide = (fn) => { picked = fn; };   // (six) → 'light', 'dark' or null for their own
// (nor is a story somebody else is hosting this hero's own: a guest keeps the side they came with)
const ownTale = () => G.chapter >= 0 && !G.storyLed && G.storyHero !== 'gate';
const inHand = () => { const U = G.unlocked || {}; return U.dread || U.drain || U.lightning ? 'dark' : U.barrier || U.mend || U.judge ? 'light' : null; };
// is it a Sith's four that are handed out here? (game/progression.js storeSet)
export const sithStore = (six) => ownTale() ? six ? !crossedOver() : wentDark() : (inHand() || picked(six) || (six ? 'dark' : 'light')) === 'dark';

// the red a Sith's Force is drawn in
export const SITH_RED = 0xff2a3c;

// mastery (data/mastery.js): each rank is worth what its other half's is
export const MASTERY_SITH = [
  { id: 'dread', nm: 'DREAD', base: () => CFG.abilities.dread, owned: () => !!G.unlocked.dread,
    ranks: [ { ds: 'Lasts +1.5s · reaches 15% further', add: { dur: 1.5 }, mul: { radius: 1.15 } },
             { ds: 'They run for longer · −35% cooldown', add: { run: 1 }, mul: { cd: 0.65 } } ] },
  { id: 'drain', nm: 'DRAIN', base: () => CFG.abilities.drain, owned: () => !!G.unlocked.drain,
    ranks: [ { ds: 'Takes 42% vitality (was 30%)', add: { heal: 0.12 } },
             { ds: '−25% cooldown · −25% Force cost', mul: { cd: 0.75, cost: 0.75 } } ] },
  { id: 'lightning', nm: 'FORCE LIGHTNING', base: () => CFG.abilities.lightning, owned: () => !!G.unlocked.lightning,
    ranks: [ { ds: '+25% damage · 25% longer before it burns you', mul: { dmg: 1.25, safe: 1.25, time: 1.25 } },
             { ds: '−35% cooldown · +20% reach', mul: { cd: 0.65, range: 1.2 } } ] },
];
// how they grow with the Force Level (data/force-level.js POWER_GROWTH): at their other half's rates
export const SITH_GROWTH = {
  dread:     { nm: 'DREAD', arrive: 4, mul: { dur: 0.04, radius: 0.03 }, show: ['dur', 'duration'] },
  drain:     { nm: 'DRAIN', arrive: 5, mul: { dmg: 0.06 }, add: { heal: 0.015 }, show: ['heal', 'heal'] },
  lightning: { nm: 'FORCE LIGHTNING', arrive: 7, mul: { dmg: 0.12, time: 0.04, safe: 0.04, range: 0.03 }, show: ['dmg', 'damage'] },
  choke:     { nm: 'CHOKE', arrive: 5, mul: { dps: 0.12 }, show: ['dps', 'damage'] },
};
