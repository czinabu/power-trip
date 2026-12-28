// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI UNARMED (drawn by player/anim/palms.js) — with the saber on his belt every blow is a whole-body move: it starts
   in the back foot, the hips turn it, and the arm is only the end of it. Shown only: damage, reach and when a blow lands
   are CFG.holster's (data/config.js) and jedi/palm.js's.

   A move is a few keys from wherever his body and hands are. Its clock `u` runs 0 → 1 up to the moment the blow lands and
   1 → 2 through the rest of it, so the key at 1 is always the frame that hits. The last key is where the follow-through
   ends: the next blow of a string is thrown out of it, or the guard takes him back.
     A / O  the striking hand and the other one, each { h, e, wr }:
       h    where the hand is, from its own shoulder in arm's lengths: [out to its own side, up, ahead]. 1 is a straight arm
       e    which way the elbow points, the same axes · wr the wrist (rad: − = the palm turned up to face the foe)
     yaw    the trunk turned (rad: + brings the LEFT shoulder forward) · lean (+ forward) · roll (+ over to his left) · head: nod (+ down)
     sink   the hips below standing tall (m) · z / x the hips carried ahead / to his right (m) · turn the whole body, in turns to his left
     fl fr  the left and right foot: [to his right, ahead (m), turned out to his right (rad), heel up (rad)]
     kick   the right leg off the floor instead: [thigh (− up ahead), out to the side, knee, ankle] (rad)
     go     how it gets there: 'snap' fast off the mark, 'drive' fastest as it lands, 'lin' even, else eased
     arc    the striking hand swings round its shoulder to get there, instead of straight across
   A channel left out keeps the last value given. `arm`: the hand the keys are written for; struck with the other, the
   whole move is mirrored. `grip`: how closed the striking hand and the other are (0 open, 1 a fist).
   `own`: he commits his legs to it even on the run (else a blow on the run leaves them their stride). */
const DOWN = [0.45, -0.9, 0], BACK = [0.4, -0.4, -0.85], OUT = [0.95, -0.15, -0.25];

export const PALMS = {
  /* ---- HELD: the hands and trunk ease there and stay (`rate` per s). L / R by side */
  holds: {
    // nobody about: stood easy, hands low and open at his sides
    calm:  { rate: 5, grip: 0.24, L: { h: [0.22, -0.9, 0.2], e: BACK, wr: -0.12 }, R: { h: [0.24, -0.93, 0.08], e: BACK, wr: -0.08 }, yaw: 0.08, lean: 0, head: 0 },
    // a fight on: side on, the lead palm out between him and the foe, the rear one waiting before the breastbone
    guard: { rate: 11, grip: 0.12, L: { h: [-0.1, 0.0, 0.78], e: DOWN, wr: -0.85 }, R: { h: [-0.36, -0.26, 0.42], e: [0.7, -0.75, -0.2], wr: -0.75 }, yaw: 0.42, lean: 0.07, head: 0.02 },
    // the WARD: both palms up in a wall, one behind the other, the body set behind them
    ward:  { rate: 20, grip: 0, L: { h: [-0.14, 0.16, 0.86], e: DOWN, wr: -1.1 }, R: { h: [-0.2, 0.0, 0.72], e: DOWN, wr: -1.1 }, yaw: 0.2, lean: 0.1, head: 0.05 },
    // GATHERING a charged palm: sat down side on, the lead palm held out at the foe and the other drawn back by his ribs with
    // the Force building in it, clear of the body so it is seen from behind him. `full`: what it has come to when it is full
    gather: { rate: 11, grip: 0.3, shake: 0.007, L: { h: [0.06, 0.0, 0.9], e: DOWN, wr: -1.0 }, R: { h: [0.38, -0.52, 0.08], e: [0.3, -0.3, -0.9], wr: -0.7 }, yaw: 0.6, lean: 0.08, head: 0.02,
      full: { L: { h: [0.02, 0.04, 0.95] }, R: { h: [0.42, -0.46, -0.1] }, yaw: 0.86, lean: 0.13 } },
    // off the ground: arms out on the air
    air:   { rate: 9, grip: 0.15, L: { h: [0.62, -0.3, 0.36], e: [0.3, -0.9, -0.2], wr: -0.4 }, R: { h: [0.66, -0.34, 0.12], e: [0.3, -0.9, -0.2], wr: -0.4 }, yaw: 0.12, lean: 0.04, head: 0.06 },
    // the STOMP on its way down: arms thrown up behind it, the right boot first
    stomp: { rate: 22, grip: 0.2, L: { h: [0.72, 0.42, 0.1], e: OUT, wr: -0.2 }, R: { h: [0.7, 0.3, -0.14], e: OUT, wr: -0.2 }, yaw: 0.15, lean: 0.16, head: 0.25, legs: [-1.65, 1.95, -0.1, 0.02, 0.06, 0.1] },   // (left thigh, knee, roll, then the right's)
  },
  // a blow turned on the ward: the palm on that side bats it away and the shock goes through him
  bat: { h: [0.36, 0.2, 0.74], yaw: 0.34, lean: -0.13 },

  /* ---- BLOWS (CFG.holster strike, finish, charge, counter, takedown) */
  moves: {
    // the lead palm snapped straight out off the front foot, the shoulder thrown in behind it
    jab: { arm: 'L', grip: [0, 0.3], keys: [
      { u: 0.35, A: { h: [0.0, -0.2, 0.4], e: DOWN, wr: -0.6 }, O: { h: [-0.3, -0.26, 0.36], e: DOWN, wr: -0.6 }, yaw: 0.18, lean: 0.03, sink: 0.15, z: -0.03, fl: [-0.13, 0.28, 0, 0], fr: [0.17, -0.3, 0.7, 0], go: 'snap' },
      { u: 1, A: { h: [-0.22, 0.06, 0.98], wr: -1.15 }, yaw: 0.8, lean: 0.14, sink: 0.19, z: 0.13, fl: [-0.12, 0.42, 0, 0], fr: [0.17, -0.34, 0.8, 0.25], go: 'drive' },
      { u: 1.35 },
      { u: 2, A: { h: [-0.16, 0.0, 0.8], wr: -0.9 }, yaw: 0.68, lean: 0.1, z: 0.06 } ] },
    // the rear fist: the back heel turns over, the hips go, and the whole right side comes through
    cross: { arm: 'R', grip: [1, 0.15], keys: [
      { u: 0.4, A: { h: [0.12, -0.2, 0.02], e: BACK, wr: 0 }, O: { h: [-0.16, 0.02, 0.74], e: DOWN, wr: -0.8 }, yaw: 0.78, lean: 0.04, sink: 0.18, z: -0.05, fl: [-0.13, 0.4, 0, 0], fr: [0.17, -0.34, 0.8, 0.1], go: 'snap' },
      { u: 1, A: { h: [-0.24, 0.06, 0.985], e: DOWN }, O: { h: [-0.2, -0.16, 0.3], wr: -0.7 }, yaw: -0.72, lean: 0.2, sink: 0.22, z: 0.18, fr: [0.17, -0.34, 0.25, 0.6], go: 'drive' },
      { u: 1.4 },
      { u: 2, A: { h: [-0.3, 0.02, 0.76] }, yaw: -0.6, lean: 0.14, z: 0.1 } ] },
    // the hook: wound round to the left, then the arm swung flat across with the hips turning right through it
    hook: { arm: 'L', grip: [1, 0.2], keys: [
      { u: 0.45, A: { h: [0.72, -0.06, 0.18], e: OUT, wr: 0 }, O: { h: [-0.24, 0.0, 0.44], e: DOWN, wr: -0.7 }, yaw: -0.72, lean: 0.08, roll: 0.1, sink: 0.25, z: 0.02, fl: [-0.16, 0.4, 0.1, 0.1], fr: [0.18, -0.32, 0.5, 0.2] },
      { u: 1, arc: true, A: { h: [-0.12, 0.13, 0.86] }, O: { h: [-0.24, -0.16, 0.34] }, yaw: 0.62, lean: 0.14, roll: -0.1, sink: 0.21, z: 0.14, fl: [-0.16, 0.44, 0.6, 0.35], go: 'drive' },
      { u: 1.5, arc: true, A: { h: [-0.72, 0.1, 0.5] }, yaw: 0.95, roll: -0.12, z: 0.1, go: 'snap' },
      { u: 2, A: { h: [-0.74, -0.02, 0.42] }, yaw: 0.85, roll: -0.05 } ] },
    // THE BURST: both palms sunk to the hips, then thrown out together over a long front knee
    burst: { arm: 'R', own: true, grip: [0, 0], keys: [
      { u: 0.55, A: { h: [0.14, -0.56, 0.0], e: BACK, wr: -0.4 }, O: { h: [0.14, -0.56, 0.0], e: BACK, wr: -0.4 }, yaw: 0, lean: 0.02, head: 0.05, sink: 0.3, z: -0.14, fl: [-0.2, 0.34, 0, 0], fr: [0.22, -0.34, 0.7, 0], go: 'snap' },
      { u: 1, A: { h: [-0.2, 0.04, 0.97], e: DOWN, wr: -1.2 }, O: { h: [-0.2, 0.04, 0.97], e: DOWN, wr: -1.2 }, lean: 0.24, head: -0.04, sink: 0.33, z: 0.2, fl: [-0.2, 0.58, 0, 0], fr: [0.22, -0.48, 0.8, 0.2], go: 'drive' },
      { u: 1.6 },
      { u: 2, A: { h: [-0.16, -0.04, 0.82] }, O: { h: [-0.16, -0.04, 0.82] }, lean: 0.14, sink: 0.25, z: 0.08 } ] },
    // the charged palm let go: the same from where the hands were gathered, longer and lower
    charge: { arm: 'R', own: true, grip: [0, 0], keys: [
      { u: 1, A: { h: [-0.24, 0.05, 0.98], e: DOWN, wr: -1.2 }, O: { h: [-0.24, 0.05, 0.98], e: DOWN, wr: -1.2 }, yaw: 0, lean: 0.32, head: -0.08, sink: 0.4, z: 0.26, fl: [-0.2, 0.68, 0, 0], fr: [0.22, -0.58, 0.8, 0.25], go: 'drive' },
      { u: 1.65 },
      { u: 2, A: { h: [-0.18, -0.04, 0.84] }, O: { h: [-0.18, -0.04, 0.84] }, lean: 0.18, sink: 0.28, z: 0.1 } ] },
    // THE DRIVING PALM: he steps right through with the back foot and the palm lands with it, side on and as long as he goes
    lunge: { arm: 'R', own: true, grip: [0, 0.2], keys: [
      { u: 0.45, A: { h: [0.12, -0.46, -0.08], e: BACK, wr: -0.4 }, O: { h: [-0.16, 0.06, 0.86], e: DOWN, wr: -0.6 }, yaw: 0.62, lean: 0.12, sink: 0.24, z: 0.05, fl: [-0.12, 0.2, -0.2, 0], fr: [0.12, -0.1, 0.3, 0.5], go: 'snap' },
      { u: 1, A: { h: [-0.3, 0.06, 0.97], e: DOWN, wr: -1.2 }, O: { h: [0.42, -0.24, -0.66], e: BACK, wr: 0.2 }, yaw: -1.0, lean: 0.3, head: -0.08, sink: 0.4, z: 0.22, fl: [-0.14, -0.56, -0.9, 0.3], fr: [0.12, 0.66, 0, 0], go: 'drive' },
      { u: 1.6 },
      { u: 2, A: { h: [-0.26, 0, 0.8] }, O: { h: [0.36, -0.5, -0.3] }, yaw: -0.8, lean: 0.18, sink: 0.28, z: 0.1 } ] },
    // THE WHIRLING BACKHAND: folded right up across his chest, then opened out like a door, both arms flung apart
    backhand: { arm: 'R', own: true, grip: [0.1, 0.2], keys: [
      { u: 0.5, A: { h: [-0.78, 0.04, 0.42], e: [0.6, -0.5, 0.5], wr: -0.2 }, O: { h: [-0.3, -0.4, 0.34], e: DOWN, wr: -0.3 }, yaw: 0.85, lean: 0.12, roll: 0.06, sink: 0.27, z: 0, fl: [-0.2, 0.28, 0, 0], fr: [0.24, -0.2, 0.5, 0.2], go: 'snap' },
      { u: 1, arc: true, A: { h: [0.2, 0.12, 0.95], e: [0.4, -0.9, 0] }, O: { h: [0.3, -0.35, 0.3] }, yaw: -0.2, lean: 0.1, roll: 0, sink: 0.25, z: 0.08, fr: [0.3, 0.1, 0.4, 0], go: 'drive' },
      { u: 1.5, arc: true, A: { h: [0.94, 0.1, 0.16], wr: -0.7 }, O: { h: [0.82, -0.06, -0.12], e: [0.2, -0.95, -0.2] }, yaw: -0.85, lean: 0.04, roll: -0.1, sink: 0.28, x: 0.06, go: 'snap' },
      { u: 2, A: { h: [0.86, -0.04, 0.24] }, O: { h: [0.66, -0.3, 0.1] }, yaw: -0.7, sink: 0.22, x: 0.02 } ] },
    // THE RISING PALM: right down over his knees, then up through the legs with the palm going on over its head
    upper: { arm: 'R', own: true, grip: [0, 0.2], keys: [
      { u: 0.5, A: { h: [0.08, -0.86, 0.12], e: BACK, wr: -0.5 }, O: { h: [-0.18, -0.02, 0.6], e: DOWN, wr: -0.7 }, yaw: 0.6, lean: 0.36, head: -0.2, sink: 0.46, z: 0, fl: [-0.18, 0.32, 0, 0], fr: [0.2, -0.26, 0.5, 0.35], go: 'snap' },
      { u: 1, arc: true, A: { h: [-0.18, 0.46, 0.82], e: DOWN, wr: -1.1 }, O: { h: [0.1, -0.4, 0.4] }, yaw: -0.5, lean: -0.04, head: -0.18, sink: 0.12, z: 0.14, fr: [0.18, -0.2, 0.3, 0.6], go: 'drive' },
      { u: 1.45, arc: true, A: { h: [-0.12, 0.93, 0.3] }, O: { h: [0.42, -0.72, -0.1], e: BACK, wr: 0 }, yaw: -0.62, lean: -0.2, head: -0.34, sink: 0.02, z: 0.08, go: 'snap' },
      { u: 2, A: { h: [-0.1, 0.6, 0.6] }, yaw: -0.35, lean: -0.08, head: -0.1, sink: 0.08 } ] },
    // THE COUNTER: the left hand carries the blow aside and the right palm goes in down the gap it left
    counter: { arm: 'R', own: true, grip: [0, 0.1], keys: [
      { u: 0.5, A: { h: [0.12, -0.34, -0.06], e: BACK, wr: -0.4 }, O: { h: [0.42, 0.16, 0.76], e: [0.6, -0.7, 0], wr: -0.7 }, yaw: 0.72, lean: 0.02, roll: 0.12, sink: 0.26, x: -0.08, z: 0, fl: [-0.2, 0.34, -0.1, 0], fr: [0.2, -0.32, 0.7, 0.1], go: 'snap' },
      { u: 1, A: { h: [-0.28, 0.06, 0.975], e: DOWN, wr: -1.2 }, O: { h: [0.66, -0.2, -0.05], e: [0.2, -0.95, -0.2], wr: -0.3 }, yaw: -0.92, lean: 0.26, roll: 0, sink: 0.35, x: 0, z: 0.22, fl: [-0.16, 0.6, 0, 0], fr: [0.18, -0.46, 0.3, 0.6], go: 'drive' },
      { u: 1.6 },
      { u: 2, A: { h: [-0.24, 0, 0.78] }, O: { h: [0.4, -0.4, 0.1] }, yaw: -0.65, lean: 0.14, sink: 0.24, z: 0.08 } ] },
    // TAKEDOWN, a reeling foe: a claw closes on it, it is wrenched up off its feet, and both hands throw it at the floor
    takedown: { arm: 'R', own: true, grip: [0.7, 0.5], keys: [
      { u: 0.32, A: { h: [-0.2, 0.12, 0.96], e: DOWN, wr: -0.5 }, O: { h: [-0.2, -0.1, 0.6], e: DOWN, wr: -0.5 }, yaw: -0.6, lean: 0.16, head: 0, sink: 0.22, z: 0.1, fl: [-0.2, 0.42, 0, 0], fr: [0.2, -0.34, 0.5, 0.3], go: 'snap' },
      { u: 0.68, A: { h: [0.05, 0.66, 0.42], wr: -0.2 }, O: { h: [0.02, 0.6, 0.5], wr: -0.2 }, yaw: -0.25, lean: -0.2, head: -0.2, sink: 0.06, z: -0.1, fl: [-0.2, 0.34, 0, 0.1] },
      { u: 1, arc: true, A: { h: [-0.3, -0.6, 0.68], e: DOWN, wr: -0.6 }, O: { h: [-0.3, -0.6, 0.62], e: DOWN, wr: -0.6 }, yaw: 0.05, lean: 0.56, head: 0.05, sink: 0.42, z: 0.12, fl: [-0.22, 0.56, 0, 0], fr: [0.22, -0.42, 0.7, 0.3], go: 'drive' },
      { u: 1.5 },
      { u: 2, A: { h: [-0.16, -0.4, 0.62] }, O: { h: [-0.16, -0.36, 0.7] }, lean: 0.22, sink: 0.24, z: 0.05 } ] },
    // ...and a floored one: the palm raised over his head, then driven down through it as he drops onto the back knee
    takedownLow: { arm: 'R', own: true, grip: [0, 0.1], keys: [
      { u: 0.5, A: { h: [0.1, 0.9, 0.1], e: OUT, wr: -0.6 }, O: { h: [-0.16, -0.12, 0.8], e: DOWN, wr: -0.6 }, yaw: -0.35, lean: -0.12, head: 0.2, sink: 0.08, z: 0, fl: [-0.18, 0.36, 0, 0], fr: [0.16, -0.3, 0.3, 0.5], go: 'snap' },
      { u: 1, arc: true, A: { h: [-0.34, -0.72, 0.58], e: [0.8, -0.2, -0.4], wr: -0.9 }, O: { h: [0.62, 0.1, -0.4], e: [0.3, -0.7, -0.6], wr: 0 }, yaw: -0.5, lean: 0.72, head: 0.02, sink: 0.62, z: 0.1, fl: [-0.2, 0.44, 0, 0], fr: [0.16, -0.36, 0.1, 0.95], go: 'drive' },
      { u: 1.55 },
      { u: 2, A: { h: [-0.2, -0.5, 0.6] }, O: { h: [0.3, -0.4, 0.2] }, yaw: -0.2, lean: 0.34, sink: 0.36, z: 0.04, fr: [0.18, -0.34, 0.4, 0.5] } ] },

    /* ---- KICKS (kickKind; always the right leg) */
    // the front kick: the knee up, the heel driven through, and the leg folded again before it comes down
    front: { arm: 'R', own: true, at: 0.24, grip: [0.4, 0.4], keys: [
      { u: 0.45, A: { h: [-0.06, -0.4, 0.4], e: DOWN, wr: -0.5 }, O: { h: [-0.12, -0.02, 0.6], e: DOWN, wr: -0.7 }, yaw: 0.2, lean: -0.08, sink: 0.07, z: 0, fl: [-0.05, 0.05, -0.4, 0], kick: [-1.55, 0.05, 1.9, 0.1], go: 'snap' },
      { u: 1, A: { h: [0.32, -0.62, -0.1], e: BACK }, O: { h: [0.1, -0.1, 0.62] }, yaw: -0.25, lean: -0.36, head: 0.16, sink: 0.05, z: 0.12, kick: [-1.72, 0.05, 0.06, -0.25], go: 'drive' },
      { u: 1.35 },
      { u: 1.65, A: { h: [0, -0.4, 0.4] }, yaw: 0.1, lean: -0.1, head: 0, z: 0.05, kick: [-1.4, 0.05, 1.6, 0.1] },
      { u: 2, lean: 0.06, sink: 0.12, z: 0.03, kick: [-0.4, 0.06, 0.6, 0] } ] },
    // THE SPIN KICK: right round on the left foot, laid away from it with the leg out level at the end of the turn's whip
    spin: { arm: 'R', own: true, at: 0.4, grip: [0.3, 0.3], keys: [
      { u: 0.45, A: { h: [-0.3, -0.24, 0.42], e: DOWN, wr: -0.3 }, O: { h: [-0.4, -0.16, 0.5], e: DOWN, wr: -0.3 }, yaw: 0.5, lean: 0.1, roll: 0.05, sink: 0.18, x: -0.06, z: 0, turn: 0.12, fl: [-0.06, 0.02, 0, 0.3], kick: [-0.9, 0.5, 1.7, 0.3], go: 'snap' },
      { u: 1, A: { h: [0.76, -0.26, -0.1], e: [0.2, -0.95, -0.2], wr: 0 }, O: { h: [0.3, 0.02, 0.7] }, yaw: -0.1, lean: 0.06, roll: 0.68, head: 0.05, sink: 0.08, turn: 0.42, kick: [-0.22, 1.42, 0.06, 0.45], go: 'lin' },
      { u: 1.4, turn: 0.8, roll: 0.6, kick: [-0.2, 1.36, 0.1, 0.45], go: 'lin' },
      { u: 1.75, A: { h: [0.3, -0.4, 0.4], e: DOWN }, O: { h: [0.05, -0.1, 0.66] }, yaw: 0.2, roll: 0.15, sink: 0.14, turn: 1, kick: [-0.8, 0.5, 1.2, 0.2], go: 'snap' },
      { u: 2, yaw: 0.35, lean: 0.08, roll: 0, sink: 0.16, x: 0, kick: [-0.3, 0.2, 0.6, 0] } ] },
    // THE LOW SWEEP: dropped right down onto the left heel, a hand to the floor, the right leg straight out and wheeling
    sweep: { arm: 'R', own: true, at: 0.45, grip: [0.15, 0], keys: [
      { u: 0.45, A: { h: [0.5, -0.2, 0.3], e: DOWN, wr: -0.2 }, O: { h: [-0.1, -0.7, 0.5], e: DOWN, wr: -0.4 }, yaw: -0.3, lean: 0.34, head: -0.1, roll: 0.05, sink: 0.46, x: -0.08, z: -0.02, turn: -0.06, fl: [-0.1, 0.04, 0, 0.35], kick: [-0.5, 0.75, 1.1, 0.1], go: 'snap' },
      { u: 1, A: { h: [0.66, 0.5, -0.1], e: [0.3, -0.8, -0.4] }, O: { h: [0.24, -0.88, 0.36], wr: -1.1 }, yaw: 0.15, lean: 0.52, roll: 0.34, head: -0.2, sink: 0.62, turn: 0.32, fl: [-0.1, 0.04, 0, 0.6], kick: [-0.1, 1.12, 0.03, -0.1], go: 'lin' },
      { u: 1.5, turn: 0.85, go: 'lin' },
      { u: 2, A: { h: [0.2, -0.3, 0.4], wr: -0.4 }, O: { h: [0, -0.4, 0.6], wr: -0.6 }, yaw: 0.3, lean: 0.2, roll: 0, head: 0, sink: 0.28, x: 0, turn: 1, kick: [-0.4, 0.3, 0.8, 0], go: 'snap' } ] },
    // THE STOMP come down: sat deep over both feet with a palm to the floor, then up out of it
    stompLand: { arm: 'R', at: 0.16, grip: [0, 0.1], keys: [
      { u: 1, A: { h: [-0.2, -0.86, 0.4], e: OUT, wr: -1.0 }, O: { h: [0.8, 0.22, -0.2], e: [0.2, -0.9, -0.3], wr: 0 }, yaw: -0.25, lean: 0.5, head: -0.15, sink: 0.56, z: 0, x: 0, turn: 0, fl: [-0.34, 0.26, -0.5, 0], fr: [0.32, -0.2, 0.5, 0.3], go: 'snap' },
      { u: 1.3 },
      { u: 2, A: { h: [-0.1, -0.4, 0.5], wr: -0.7 }, O: { h: [0, -0.1, 0.7], wr: -0.8 }, yaw: 0.2, lean: 0.14, head: 0, sink: 0.22 } ] },
  },
  stompLand: 0.5,   // s of it
};
