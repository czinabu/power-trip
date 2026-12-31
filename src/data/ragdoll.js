// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BODY GONE LIMP — how a felled foe falls (enemies/ragdoll.js) and how long it is left lying (enemies/fallen.js).
// Metres and seconds, for a trooper of ordinary size (a brute's are scaled up with it).

export const RAG = {
  gravity: 20,        // m/s² (the same pull the old fall had, near enough: a thrown body lands where it always did)
  steps: 1 / 60,      // s: the longest step the body is worked out in
  solve: 7,           // passes over the joints a step
  // THE LAST OF HIS STRENGTH: the legs hold some of the weight for a moment, so the knees go first and he sinks instead of dropping like a sack
  hold: { time: [0.1, 0.24], lift: 0.4, cut: 0.15, beat: 0.5, drop: 1.3, big: 1.15 },   // lift: the share of his weight still carried as it starts · cut: how much of that time is left to a man who has stood through a cut's own beat (data/defeats.js), and beat: the share of that beat he stands · drop: m/s down he starts with after it, as does anyone of more than `big` times a man's size, or in slow motion
  open: { from: 0.35, over: 0.8, pull: 0.03, leg: 0.72, lap: 0.76 },   // a folded heap comes undone as he goes slack: how far a leg, and knee from chest, end up open at the least (share of straight)
  topple: 13,         // m/s² on the chest of a man left kneeling: over he goes
  // how much of the blow each part takes (of the speed the blow gave him): the chest goes first, the feet drag
  blow: { head: 1.7, chest: 1.6, hips: 0.85, knee: 0.4, foot: 0.1, thrownFrom: 6, loose: 0.9 },   // (thrownFrom: from this speed he leaves the ground, all of him · loose: m/s either way to each arm and leg)
  hit: { head: 2.6, chest: 1.5, legs: 2.8 },   // m/s more to the part that was struck
  run: 0.8,           // the share of his own running he keeps
  runMost: 5.5,
  grip: 0.55,         // how much a part's slide on the floor is held each step (0 ice .. 1 stuck)
  bounce: 0.12,
  drag: 0.35,         // the air's hold on the limbs, a second
  // how far a joint turns, radians: the shoulders from the hips, the head over any way and round as he looked, an upper arm and a thigh about their own length
  limits: { trunk: 0.6, neck: 0.75, look: 0.9, arm: 1.4, leg: 0.6, lap: 2.0,
    back: 0.35, reach: 0.7 },   // lap: a thigh up from hanging straight · back, reach: a thigh and an upper arm behind him (share of its length)
  slack: { from: 0.9, drag: 5, more: 6, fall: 15, until: 3.2 },   // down and this long gone: the limbs settle heavily, no squirming (fall: m/s² that straightens a leg whose foot is still up · until: the longest he waits for it to come down)
  // a cape on a limp body: how far (radians) a band swings in toward his legs and out from his back, how high (m) it lies over the ground and over
  // the middle of his limbs and his trunk, and how much of the way there it goes each frame
  cape: { in: -0.7, out: 1.2, floor: 0.05, body: 0.12, back: 0.22, ease: 0.18 },
  spin: 9,            // rad/s, the most he turns
  sleep: { under: 0.16, for: 0.22, most: 4 },   // still (m/s) for this long: he lies there, and nothing more is worked out
  down: 0.42,         // the chest and hips lower than this (m): he is down (what waits on a body falling waits for this)
  // now and then a man shot standing reels back a step or two before he goes
  reel: { odds: 0.4, time: [0.18, 0.3], speed: 1.9, lean: 0.26 },
};

// how far (m) each part keeps off the floor
export const RAG_SIZE = { hips: 0.125, chest: 0.12, head: 0.125, shoulder: 0.1, elbow: 0.055, hand: 0.045, hip: 0.1, knee: 0.07, foot: 0.065 };

/* THE FALLEN: bodies stay where they fell. The oldest go when there are more than `most`, or after `time`: out of sight if they can, else
   they sink away over `sink` s. */
export const FALLEN = {
  most: { low: 4, medium: 8, high: 12 },
  time: 40,
  sink: 2.4,
  far: 45,            // m from the view: nobody sees one go
  toss: 1.5,          // m/s² up, a Force power that catches one (× its own speed)
};
