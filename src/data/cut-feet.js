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
  wait: 0.14,       // s after the last cut before the feet go back to the guard
  settle: 0.23,     // s a step back into the guard takes
  // a cut the body turns right round in: one foot is the post, put down first and turned on up on its ball; the other is carried
  // round with him, tucked in by the post's knee, and lands where he comes out of it. A turn before the strike has the post
  // down at `post` of the way there and the free foot leaving at `free`; one through the strike lands the post with the
  // blade and the free foot at `round` of the turn
  whirl: { post: 0.38, free: 0.34, under: 0.5, stay: 0.3, round: 0.82, tuck: [0.1, 0.04, 0.3], ball: 0.4 },   // (stay: m, a post nearer its place than this only turns; under: how much of the stance's width and depth it keeps, so he turns over it; tuck: out to its side, ahead, up)
  // a hop higher than `over` is a leap: he is in the air as long as that height takes to fall (`fall`, m/s²) and comes down with the
  // blow, or as he comes out of a turn; both feet leave the floor and are tucked up under him (tuck: the front one and the back one,
  // out to its side, ahead, up). A lower hop is him rising onto his toes in the wind-up and coming down with the blow
  leap: { over: 0.2, fall: 24, tuck: [[0.1, 0.34, 0.5], [0.1, -0.06, 0.36]], dip: 0.1 },
  // how the body is carried (locomotion.js): the drive starts this long before the strike and is done this long after it (shares
  // of the swing); a turn before the strike travels all the way through it
  drive: { before: 0.26, after: 0.1, spin: [0, 0.08] },
  // a cut struck from a stand keeps this footwork: begun with the stride below `share` of the legs, until a key has carried him
  // faster than `speed` (m/s) for `held` s
  own: { share: 0.5, speed: 2.6, held: 0.13 },
  // a cut thrown on the run (player/anim/cut-stride.js): he runs on under it, one foot coming down as the blade lands and the
  // other as the follow-through ends (`second`, a share of the swing), if his legs can go that fast: `quick`, cycles a second. A
  // planted foot leaves the floor once it is `behind` m from under him; `low`: how much of a run's heel kick there is in it, taken
  // on over `ease` s; `twist` and `toe` (rad) are how far the hips turn over a planted foot, and a foot off them toward the way he goes;
  // `late`: taken over (out of a step or a dash) this far through its cycle, a foot comes down nearly where it is: `put`, m/s
  run: { quick: 3.4, second: 0.94, next: 2.3, behind: 0.86, low: 0.55, ease: 0.12, twist: 0.7, toe: 0.5, late: 0.8, put: 8 },
  // the forms that never pass: the fencer's sword foot leads every time
  lunges: { makashi: true },
};

/* the span of a cut's clock its travel is laid over, `at` = where it strikes */
export function driveSpan(sw, at){
  const D = CUT_FEET.drive;
  if (sw.spin && sw.spin.turns) return [D.spin[0], at + D.spin[1]];
  const from = Math.max(0, at - D.before), air = sw.anim && leaps(sw.anim) ? leapSpan(sw)[1] : 1;
  return [from, Math.max(from + D.before, Math.min(at + D.after, air))];   // (a leap's is done as he lands)
}
export const leaps = A => A.hop > CUT_FEET.leap.over;
/* the span of a cut's clock he is off the floor for in a leap (a finisher's beat is laid out as one leap: data/finishers.js) */
export function leapSpan(sw){
  if (sw.finBeat) return [0, 1];
  const A = sw.anim, T = 2 * Math.sqrt(2 * A.hop / CUT_FEET.leap.fall) / sw.dur, to = Math.min(0.97, Math.max(T, A.spin ? A.tc + (A.tf - A.tc) * CUT_FEET.whirl.round : A.ts + 0.02));
  return [Math.max(0, to - T), to];
}
