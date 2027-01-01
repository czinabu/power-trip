// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A HEAVY BLOW ON A GUARD (player/jedi/stagger.js for the hero, enemies/stagger.js for a duellist) — what a guard turns still
   has weight. A light cut on it costs nothing, a heavy one jars the arms for a moment, the last cut of a string struck heavy
   jars them longer, and a kick longest of all. The same holds for the foe: your heavies do it to them, theirs to you.
     staggered     no cut and no kick until it is over. The guard, a parry, a step and the Force are all still there
     then          nothing can stagger you again for `immune` s
     parried       no stagger at all, and whoever struck it is open longer than after a light cut
   A heavy is answered by a parry, by a step, or by a light cut that gets there first (`cutOff`). */
export const STAGGER = {
  hold: { heavy: 0.2, top: 0.35, kick: 0.45 },   // s. top: a string's last cut struck heavy, and a duellist's own finisher
  immune: 1,                                      // s after one ends
  clean: 0.75,                                    // × on a side you sent your guard to yourself (data/duel-guard.js)
  ground: { heavy: 1.35, top: 1.6, kick: 1 },     // × the step back a blocked blow costs (data/duel-ground.js GIVE)
  tire: { heavy: 1.5, top: 1.8 },                 // × how much it tires a guard (data/duel-tire.js)
  // × the time, by the form of whoever strikes it, and by the form of whoever takes it on the guard
  deal: { djemso: 1.35, shien: 1.2, darksaber: 1.25, juyo: 1.1, soresu: 0.9, ataru: 0.85, jarkai: 0.85, makashi: 0.8 },
  take: { makashi: 0.55, soresu: 0.65, djemso: 0.9, niman: 0.9, juyo: 1.15, ataru: 1.1, jarkai: 1.1 },
  // a heavy that is PARRIED: × how long whoever struck it reels
  parried: { heavy: 1.5, top: 2 },
  look: { body: 0.5, hand: [0.07, -0.05], tip: 0.5 },   // the hero: share of a hit's reel · how far the hand is knocked (m) · how far over the blade goes
  /* A DUELLIST'S OWN HEAVY: one big cut instead of a string. `chance` by form × rank; one honest cut (and `follow` if you blocked it), never with a feint or a held
     strike, and not in a crowd of three or more, nor from a final boss, a training partner or an initiate. */
  foe: {
    chance: { djemso: 0.34, shien: 0.28, juyo: 0.24, staff: 0.18, shiicho: 0.2, niman: 0.18, vaapad: 0.16, soresu: 0.12, jarkai: 0.1, ataru: 0.08, makashi: 0.06 },
    rank: { initiate: 0, adept: 0.7, knight: 1, master: 1 },
    diff: { padawan: 0.6, knight: 1, master: 1.1 },
    held: [0.9, 2],  // behind a raised guard longer than this (s): × the chance
    rest: 4,         // s between one and the next
    wind: 1.45,      // × its wind-up: you see it coming
    dmg: 1.6,
    follow: 1,       // light cuts that follow a heavy you only BLOCKED, while your arms still ring (guard, parry or step)
    draw: 0.14,      // rad further back it leans as it draws
    crowd: 3,
  },
  // A CUT INTO ITS WIND-UP: aimed, and there at least `left` s before the blow, it breaks a heavy off. It is caught for `st` s
  cutOff: { left: 0.24, st: 0.45 },
};
export const TIER = ['', 'heavy', 'top', 'kick'];
const mul = (t, form) => t[form] ?? 1;
// s a blow of `tier` (1 heavy, 2 top, 3 a kick) from `by` holds a guard of `on`
export const staggerTime = (tier, by, on) => !TIER[tier] ? 0 : STAGGER.hold[TIER[tier]] * (tier === 3 ? 1 : mul(STAGGER.deal, by)) * mul(STAGGER.take, on);
