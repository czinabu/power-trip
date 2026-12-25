// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ROOM CHANGES WITH DARTH VEXIS (phase II: boss/vexis-room.js) — the numbers of his great pillars: how his lightning breaks
// them, how they come down, and what is left of them. His own bar, blows and moves are data/bosses.js VEXIS.

/* THE DARK (phase III: boss/vexis-dark.js; the mood itself is data/bosses.js VEXIS.mood) */
export const DARK = {
  // how the lights go: [s, how far down they are]. Two last flickers, then out
  gutter: [[0, 0], [0.16, 0.72], [0.36, 0.3], [0.58, 0.9], [0.8, 0.55], [1.15, 1]],
  blade: { light: 9, reach: 9 },      // his blade's own light, and how far it carries (m)
  arc: { light: 30, reach: 34, out: 1.6 },   // ...and his lightning's, `out` m past his hand
  flash: 0.6, pops: 2.5,              // how far his lightning lights the place (0..1) · the most flashes a second the storm adds to that
  torch: { light: 2.2, reach: 7 },    // the lamp of a partner who fights with a gun
  read: 7,                            // m past which his guard can't be read: no badge or bar over his head
};

/* THE TURNS OF THE FIGHT (boss/vexis-turns.js): what he does to the room while he is on his knee, s after the blow that put him there. He
   gets up at data/bosses.js VEXIS.beat.kneel, with the picture back to play by then */
export const TURNS = {
  // into II: the cut to it · his lightning goes into the pillar, and stops · it gives · how far his free arm comes out, and up over his
  // head (boss/vexis.js offArmOut) · how thick the lightning is
  breaks: { cut: 0.25, pour: 0.42, off: 0.95, fall: 0.55, arm: [0, 2.35], width: 0.6,
            // the lens: m off him on the far side from the pillar, creeping `in` · its height · rad round him (either way), so he stands to
            // one side · how far apart the two of them like to be in the picture (rad) · how far out the stone comes down (m), to keep
            // it in the frame · how far it drifts round · how far up it looks (rad) · its angle of view · how far (rad) it
            // may look aside to take in your hero · how far out (m) a saber held at rest reaches, and how wide of him its tip should show
            view: { back: [6.8, 5.8, 7.8, 8.8], in: 0.5, up: [0.7, 1.2, 1.8], off: [0.35, 1.6], apart: 0.66, falls: 8, arc: 0.08, tilt: 0.28, fov: 56, pan: 0.36, blade: 2.3, beside: 1.1 } },
  // into III: the cut to the two of them · his blade goes out · the lamps go · his blade is lit again, and his sword arm brings it up (rad)
  darkens: { cut: 0.2, out: 0.35, lamps: 0.42, lit: 1.62, arm: -1.25 },
};

export const PILLARS = {
  // his lightning on one: s of it that break it · how fast it cools again (a share of a second a second)
  burn: 0.8, cool: 0.4,
  // a pour of it that has broken nothing ends on one: its last s swing to a pillar no further than `range` m from the hero
  whip: { t: 0.75, range: 15 },
  keep: 1,              // so many are always left standing
  // it cracks, then it comes down (s): the amber band lies on the floor from the first crack
  crack: 0.35, tip: 1.05,
  band: 1.55,           // m to either side of its line that it comes down on
  dmg: 18, throw: 2.4,  // what it does to a hero under it, and how far it throws them out from under it
  foe: 60,              // ...and to a foe
  // where its two lengths come to rest (m from its middle; the far one a little past the reach of a short pillar), how much
  // floor each needs, and how far off the hero's direction it may fall for that (rad)
  rest: [4.6, 8.6], past: 0.4, room: 0.35, aim: 1.05,
  // ONE FOR SHOW, as phase II opens (boss/vexis-turns.js): m from him it may stand, the distance he likes best, and how far clear
  // of every hero it comes down
  show: { near: 6, far: 28, like: 11, clear: 2.4 },
  // HIS OWN: with no great pillars where he is fought (the training floor, a battle map) he raises these as phase II opens
  raise: { n: 4, ring: 11, r: 1.05, h: [8, 9.4], clear: 2.4, hero: 4.5, edge: 3.5, time: 1.5, sink: 2.2, gap: 0.12 },
  lens: [2.5, 6],       // m of the lens where none of its dust comes up: in play · in a staged shot
};
