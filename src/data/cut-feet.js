// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S FEET IN A CUT (player/anim/cut-feet.js plans the steps, player/anim/jedi-feet.js takes them).
   A cut that carries him forward is one passing step: the back foot goes through and lands in front as the blade lands,
   the other stays where it is and rolls up onto its ball. It is the foot on the side the blade comes from, so the hip
   behind the blade goes in with it and the front leg is never where the blade ends. A cut that hardly moves him, or one
   from the front foot's own side, is a lunge: the front foot goes in and the back one is drawn up after it.
   Shares are of the swing's clock up to the strike; distances are metres in the world. */
export const CUT_FEET = {
  off: 0.06,        // the stepping foot leaves the floor at this share of the way to the strike...
  down: 1.0,        // ...and is down at this one
  spare: 0.15,      // a foot passes when the body will come this far past the one it passes; less than that is a lunge
  least: 0.1,       // a foot nearer its place than this stays where it is
  gather: 0.17,     // s: the back foot drawn up after a lunge
  far: 0.4,         // after the strike a foot further than this from its place in the stance is brought there, once
  lift: { pass: 0.13, lunge: 0.07, settle: 0.07 },   // how high a foot comes up
  toes: 0.34,       // rad: how far the toes are up as the heel comes down
  heel: 0.62,       // rad: how far a heel rolls up behind him before the hips have to come down instead
  sink: 0.3,        // the most the hips come down for a foot to reach
  rise: 8,          // ...and how quickly they come back up (per second)
  out: 0.45,        // rad: the back foot is put down turned out at least this far
  drift: 0.06,      // s of a tapped key's drift a step is aimed ahead by
  turn: 12,         // rad/s: how quickly a foot turns on its ball
  pivot: 0.7,       // the share of the hips' turn the back foot goes with, on its ball
  wait: 0.07,       // s after the last cut before the feet go back to the guard
  settle: 0.23,     // s a step back into the guard takes
  // a cut the body spins through: he turns on the ball of one foot, the other tucked by that knee until he is `round` (share of the turn's time)
  tuck: [0.1, 0.04, 0.3], ball: 0.4, round: 0.8,   // (tuck: out to its side, ahead, up)
  leap: 0.2,        // m: a cut's hop higher than this is a leap, feet and all; a lower one is him rising onto his toes in the wind-up and coming down with the blow
  // how the body is carried (locomotion.js): the drive starts this long before the strike and is done this long after it (shares of the swing)
  drive: { before: 0.26, after: 0.1, spin: 0.2 },
  // a cut struck from a stand keeps this footwork: begun with the stride below `share` of the legs, until a key has carried him
  // faster than `speed` (m/s) for `held` s
  own: { share: 0.5, speed: 2.6, held: 0.13 },
  // the forms that never pass: the fencer's sword foot leads every time
  lunges: { makashi: true },
};
