// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT A SECOND BLADE IS FOR IN A GUARD (how it plays and looks: docs/saber-cuts.md, "Two blades on guard").

   BACK_GUARD, the saber staff: RMB held covers your back too. The staff is laid back over the shoulder on the side the blow comes
   from, its near blade still out in front, and the far one takes it. Blows only: a bolt, a thrust and a blast from behind land.
   SPLIT_GUARD, Jar'Kai: with two or more around you, LMB while RMB is held cuts with one saber while the other stays up between
   you and the next one. (With one foe or none it is the saber throw, as ever.) */
export const BACK_GUARD = {
  arc: 0.1,        // the guard's own front (player/damage.js): anything past this is the far blade's
  range: 4.6,      // m: how near a foe behind you is watched
  lead: 0.42,      // s before the blow lands that the staff sets off
  meet: 0.2,       // s before it lands: from here on the staff leans to meet the weapon where it really is
  time: 0.24,      // s it takes to come round
  keep: 0.45,      // s it stays there after a blow, for the next one
  stam: 1.5,       // × what the same blow costs in front
  give: { t: 0.32, hand: 0.1, turn: 0.32 },   // a blow on it: how long it gives, how far the fist does (m), and the staff (rad)
  look: 1.15,      // rad: the furthest the head turns to see
};
export const SPLIT_GUARD = {
  range: 4.5,      // m: who counts as around you
  arc: -0.25,      // how far round to the side the saber on guard holds (dot with your facing)
  stam: 1.3,       // × what a blow costs on both blades
  heavy: 1.7,      // × again for a heavy one: one arm behind it
  cost: 0.6,       // × the stamina of the cut: one saber's
  dmg: 1.3,        // × its damage: the second beat it goes without, in part
  cuts: [45, 315], // the cuts it answers with when no way is asked for, on the clock as data/stances.js CUT_ANGLE has them: down across, then up
  lunge: 0.55,     // × the form's step into the cut: you don't leave the one you are holding
  turn: 0.5,       // × the body's turn behind the cut
  up: 0.13,        // s for the saber on guard to get where it is needed
  meet: 0.08,      // s before a blow lands: from here on it leans out to meet the weapon itself...
  far: 0.2, tip: 0.6,   // ...by this much of the arm (m) and the wrist (rad) at most
  aim: 1.2,        // rad: the furthest it is turned toward the one it holds
  arm: 0.6,        // ...the arm's own share of that turn
  out: 0.3,        // rad: and how far the blade is leaned out over them
  back: 0.85,      // how much of the chest's turn in the cut it is kept out of
  home: 0.6,       // how much of the way home the saber on guard has gone by the end of the cut, if no more blows come
  give: { t: 0.3, hand: 0.09, turn: 0.3 },
};
