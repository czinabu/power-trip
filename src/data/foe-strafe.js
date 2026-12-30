// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW EACH ENEMY STRAFES — in attack range nobody stands still, and no two kinds move alike (enemies/strafe.js). A rhythm of
   its own: a sidestep one way round you, a stop, and on, or back the other way. (A duellist's feet between its strikes are
   data/duel-ground.js FEET, by its form; the row here is how it circles while it waits its turn.)
     go      s of one sidestep [least, most] · `stop` s stood between two ([0, 0]: it never stops)
     turn    chance the next one goes back the other way
     step    chance that one is a true sidestep: slow and square to you, the feet never passing (the rest: it walks round you, hips turned)
     pace    × its run while it walks round
   shooters (`pace` between shots)
     aim     × `pace` while it takes aim; its feet are planted `plant` s before the shot
     after   × `pace` once it has fired · `back` how much of that is a step away from you (1: as much as sideways)
     wander  m it may stray from its place in the firing line
   blades (`pace` while it waits its turn)
     after   × `pace` once it has swung and is no longer open, `back` as above
     curve   how far round it swings on its way in, once it has its turn (0: straight at you) · `sway` how much it shifts to
             and fro where a pack has given it an angle to hold */
export const FOE_STRAFE = {
  // shooters
  blaster:   { go: [0.9, 1.9], stop: [0.1, 0.4], turn: 0.5, step: 0.3, pace: 0.6,  aim: 0.5, plant: 0.12, after: 0.9, back: 0,    wander: 2.4 },   // the line trooper: always on the move, slower as it aims
  sniper:    { go: [0.9, 1.4], stop: [1.4, 2.4], turn: 0.5, step: 0.35, pace: 0.75, aim: 0,   plant: 0,    after: 1.2, back: 0.35, wander: 3.2 },   // stands dead still over the shot, then is somewhere else
  officer:   { go: [1.4, 2.4], stop: [0.8, 1.6], turn: 0.7, step: 0.4, pace: 0.45, aim: 0,   plant: 0,    after: 1, back: 0.3,  wander: 1.8 },   // paces up and down behind his men
  grenadier: { go: [0.8, 1.5], stop: [0.4, 0.9], turn: 0.5, step: 0.4, pace: 0.5,  aim: 0,   plant: 0,    after: 1.1, back: 1,    wander: 2.4 },   // plants to throw, then backs off and round
  flyer:     { go: [1.6, 3.0], stop: [0, 0],     turn: 0.75, step: 0, pace: 1,    aim: 0.4, plant: 0.1,  after: 0.7, back: 0,    wander: 0 },     // wide, quick arcs in the air that never quite stop
  // blades
  grunt:     { go: [0.4, 0.9], stop: [0.15, 0.5], turn: 0.65, step: 0.45, pace: 0.72, after: 0.9, back: 0.4, curve: 0.45, sway: 0.6 },   // quick darts, this way and that
  brute:     { go: [2.2, 3.8], stop: [0.3, 0.7],  turn: 0.3, step: 0.35, pace: 0.5,  after: 0.8, back: 0, curve: 0, sway: 0.25 },  // slow and heavy, and then straight at you
  phalanx:   { go: [0.8, 1.6], stop: [0.6, 1.2],  turn: 0.5, step: 0.5, pace: 0.42, after: 0.8, back: 0.8, curve: 0.15, sway: 0.3 },   // short steps behind the shield
  lancer:    { go: [1.4, 2.6], stop: [0, 0.2],    turn: 0.35, step: 0.3, pace: 0.85, after: 1, back: 0.3, curve: 0.7,  sway: 0.7 },   // runs round you, looking for its line
  duelist:   { go: [0.8, 1.8], stop: [0.1, 0.4],  turn: 0.4, step: 0.35, pace: 0.65, curve: 0,    sway: 0.5 },
  acolyte:   { go: [1.2, 2.6], stop: [0.2, 0.6],  turn: 0.35, step: 0.4, pace: 0.55, curve: 0,    sway: 0.45 },
};
// anything else (beasts, a boss's own): as they always did
export const PLAIN_STRAFE = {
  gun:   { go: [1.0, 2.4], stop: [0, 0], turn: 1, pace: 0.6,  aim: 0, plant: 0, after: 0, back: 0, wander: 1.1 },
  blade: { go: [1.4, 3.2], stop: [0, 0], turn: 1, pace: 0.55, curve: 0, sway: 0 },
};
export const STRAFE_FEEL = {
  accel: 16,       // m/s²: how fast the feet get going and stop
  look: 0.15,      // s between looks at the floor ahead · `ahead` m · `room` m clear of walls · `crowd` m from the next foe
  ahead: 0.9, room: 0.85, crowd: 1.7,
  shut: 0.5,       // s it stands when it is shut in on both sides, before it looks again
  arc: 1.1,        // radians a flyer may swing round from where it came in: never behind you
  side: 1.3,       // m/s of a true sidestep (the legs: SIDE in enemies/gait.js, which take it from the speed) · `short` × `go`
  short: 0.7,
  run: 3.6,        // m/s from which a strafe is run, not walked
};
