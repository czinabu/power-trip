// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STANDING ALIVE: what each form does with its body while the guard is only being held (player/animation.js, anim/saber.js).
// A guard is a pose somebody is keeping up, so it breathes, its weight moves over the feet and the point is never quite
// still, each form its own way. Gone the moment he moves, cuts or blocks.
//   breath  how deep the ribs fill (1 = a fighter's breath), and `pace` how quickly (breaths a second)
//   shift   the weight moving from foot to foot (1 = 3 cm), every `slow` seconds or so
//   bob     how far the knees give with it (m), `quick` times a second: a spring in the legs
//   turn    the hips and chest turning over the feet (rad)
//   point   the hand and the blade's point wandering (1 = the tip in a circle a hand across)
export const STANCE_LIFE = {
  shiicho:   { breath: 1.0, pace: 0.27, shift: 0.9,  slow: 7,  bob: 0.008, quick: 0.27, turn: 0.03,  point: 0.6 },   // a student keeping his guard up
  makashi:   { breath: 0.6, pace: 0.2,  shift: 0.35, slow: 9,  bob: 0.004, quick: 0.4,  turn: 0.02,  point: 1.0 },   // nothing moves but the point, drawing its small circle at the foe
  soresu:    { breath: 0.8, pace: 0.16, shift: 0.5,  slow: 11, bob: 0.006, quick: 0.16, turn: 0.02,  point: 0.35 },  // long, slow breaths
  ataru:     { breath: 1.0, pace: 0.36, shift: 1.2,  slow: 3.4, bob: 0.022, quick: 0.95, turn: 0.05, point: 0.8 },   // on the balls of his feet, never settled
  niman:     { breath: 0.9, pace: 0.22, shift: 0.8,  slow: 8,  bob: 0.006, quick: 0.22, turn: 0.03,  point: 0.5 },
  djemso:    { breath: 1.35, pace: 0.24, shift: 0.7, slow: 8,  bob: 0.012, quick: 0.24, turn: 0.035, point: 0.4 },   // big breaths under a blow already raised
  shien:     { breath: 1.1, pace: 0.3,  shift: 1.1,  slow: 4.6, bob: 0.014, quick: 0.5, turn: 0.07,  point: 0.7 },   // a cat's weight, rolling over the front paw
  juyo:      { breath: 1.6, pace: 0.42, shift: 1.6,  slow: 3.2, bob: 0.018, quick: 0.62, turn: 0.1,  point: 1.3 },   // held back on a chain
  vaapad:    { breath: 0.5, pace: 0.17, shift: 0.12, slow: 12, bob: 0,     quick: 0.2,  turn: 0,     point: 0.06 },  // utterly still: only the breath
  staff:     { breath: 1.0, pace: 0.26, shift: 1.0,  slow: 5.5, bob: 0.01, quick: 0.36, turn: 0.07,  point: 0.8 },
  jarkai:    { breath: 1.0, pace: 0.32, shift: 1.1,  slow: 4.4, bob: 0.014, quick: 0.6, turn: 0.05,  point: 0 },     // (its hands have their own: `drift` in data/poses.js)
};
