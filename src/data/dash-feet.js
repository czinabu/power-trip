// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BOOTS AND THE WEIGHT of a step, a dash or a flip along the ground (player/anim/dash-feet.js, player/anim/dash-weight.js).
   Shown only: how far he goes, how long it takes and when he is safe are data/config.js and data/mobility.js. Times are
   seconds, lengths metres of the game, angles radians. */

export const DASH_FEET = {
  // A STEP (SHIFT in a fight): the foot on that side reaches out, the other drives, and is drawn in after him
  step: { lead: [0.12, 0.6], last: 0.74, trail: 0.09, swing: 9, lift: 0.1, liftTrail: 0.07, give: 0.2 },   // when the leading foot lands: no sooner than (s), no later than (share of the step), or `last` if the place is out of reach till then · how much later the other one, and no quicker than a leg swings (m/s) · how high each is carried · how far the hips come down so that the push lasts a moment longer
  stamp: { from: 0.3, speed: 9 },              // begun with the pushing boot off the floor (in a stride): from no higher than this it is put down for the push, this quickly (m/s)
  // RIGHT ROUND ON HIS FEET: he turns on the ball of one, the other is carried round with him
  spin: { post: 0.3, ahead: 0.34, land: 0.74, twist: 0.75, gather: 0.12 },     // when the post lands, how far ahead of him, when the free foot is down (shares of the move) · how far the hips turn over the post before it turns with them · the last small step
  // A DASH, A LEAP OR A FLIP: off the floor in the shape the move gives his legs, and down where he will be
  leap: { over: 0.2, leave: 0.09, pull: 8, come: 0.13, rollCome: 0.035, turnCome: 0.16, swing: 14, hop: 0.13, clear: 0.07, lead: 0.72, trail: 0.05, run: 0.135, ahead: 0.42, up: 0.14 },   // the boot he drives off with stays until he is this far past it (m) · s from the floor into that shape, or as long as it needs at so many m/s · s before he lands that the foot starts for its spot (rollCome: up out of a roll, where the roll itself brings it; turnCome: turning over in the air) · how quickly a leg is brought through past the other (m/s, against his hips) · the least the boots clear the floor by, and how near it a boot must come to be lifted over it by itself · when he lands (share), for a move whose keys never leave the floor · how much later the other foot · s to the next stride if he runs on, how far ahead that foot lands, and s until he is up at the height he runs at
  skid: { ahead: 0.24, most: 0.78, grip: 3.2 },   // coming to a stop his boots slide with him, braced this far ahead (and no further from him than `most`), and bite below this speed (m/s)
  // the push: the heel rolls up over the toes, the leg goes long behind him, and only then does the foot leave
  heel: 1.05, long: 1.17, give: 0.05,           // how far the heel comes up · the longest a leg goes from the hip joint (its bones: 1.23) · how far the hips come down to keep the push a moment longer
  sink: 0.36, least: 0.7, down: 7, up: 2.6,     // the most the hips come down for a boot, and how low the hip joints may be for one, and how quickly down and up again (m/s)
  rise: 5, fall: 3,                             // ...and never faster than this for anything else the keys do, but a leap they lift him into (m/s)
  land: { give: 0.07, per: 0.0035, time: 0.055 },    // his knees taking the weight: how far, how much more for every m/s, and when it is deepest (s)
  toes: [0.26, 0.42],                           // toes up going down on the heel, heel up going down on the ball
  go: 2.6,                                      // m/s of the stick's own speed: he is running on, not stopping
  settle: 0.35,                                 // ...and s in which his body may still be coming up out of the move over the boots of his stride
};

export const DASH_WEIGHT = {
  hang: 0.62, step: 0.062, dash: 0.05, most: 0.6,   // how much of the way he has gone he is shown behind at the start, how quickly that is made up (s, a step and a dash), and never more than this (m)
  spring: { hang: 0.8, time: 0.07, dip: [0.06, 0.08] },   // sprung off the floor (a flip): the same for how high he has gone, and how far his knees give first (m) and for how long (s)
  // the trunk against the push: how far it swings for it, the spring that brings it home, the most it leans (rad), and how much of that the neck takes out again
  swing: 0.2, stiff: 460, damp: 26, smooth: 60, lean: 0.17, level: 0.7,
};
