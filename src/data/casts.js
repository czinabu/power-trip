// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW THE JEDI'S BODY THROWS THE FORCE (drawn by player/anim/cast.js) — every power is its own whole-body move, so you can
   tell a Push from a Pull from a Barrier by his outline alone. Shown only: what a power hits, and when, is jedi/force.js.

   A power is a few keys on its own clock (`u`, 0..1 of the gesture's length), from wherever the hand and body are:
     h      the free hand, from its own shoulder in arm's lengths: [out to its side, up, ahead]. 1 is a straight arm
     e      which way the elbow points, the same axes · wr the wrist (rad: − = palm turned up to face the target)
     yaw    the trunk turned (rad: + brings the free shoulder forward) · lean (+ forward) · roll (+ over the free side) · head: nod (+ down)
     sink   the hips down (m) · z the weight carried forward (m) · step the feet spread into a lunge (rad of thigh)
     go     how it gets there: 'snap' fast off the mark, 'drive' fastest as it lands, else eased
     arc    the hand swings round its shoulder to get there, instead of straight across
   A channel left out holds its last value. After the last key all of it goes home.
   `aim`: the hand follows the crosshair up and down. `blade`: the guard the saber hand takes from one u to another
   (an AIR_GUARDS key, data/agility.js; 'run' carries it clear of the casting arm). With the saber holstered both hands do it, unless `one`.
   `grip`: how closed the fingers are (0 open, 1 a fist), or [before, u, after].
   HELD powers (`hold`) get to `to` in `t` seconds and stay, `shake` (m) being the strain in the arm.
   On the run the legs keep the stride: `run` is the share of the hips' part that is left. */
const OUT = [0.5, -0.85, -0.1], LOW = [0.35, -0.9, -0.3];
export const CASTS = {
  run: 0.25,
  kinds: {
    // PUSH: the palm drawn in to the ribs, then driven out off the back foot, the whole shoulder behind it
    push: { grip: 0, aim: true, blade: [['run', 0, 0.55]], keys: [
      { u: 0.09, h: [0.05, -0.34, 0.42], e: OUT, wr: -0.7, yaw: -0.16, lean: 0.02, sink: 0.05, z: -0.05, go: 'snap' },
      { u: 0.24, h: [-0.16, 0.03, 0.97], e: OUT, wr: -1.0, yaw: 0.52, lean: 0.17, sink: 0.13, z: 0.12, go: 'drive' },
      { u: 0.5,  h: [-0.18, 0.05, 0.99], yaw: 0.58, lean: 0.2, sink: 0.14, z: 0.14 } ] },
    // THE SPEAR (General Kast's Push): side on and as long as he goes, the arm run out over a deep front knee like a lance
    spear: { grip: 0.1, aim: true, blade: [['run', 0, 0.62]], one: true, keys: [
      { u: 0.1,  h: [0.1, -0.22, 0.2], e: [0.4, -0.5, -0.8], wr: -0.3, yaw: -0.42, lean: -0.04, sink: 0.08, z: -0.12, go: 'snap' },
      { u: 0.24, h: [-0.3, 0.02, 0.96], e: OUT, wr: -0.25, yaw: 0.85, lean: 0.24, sink: 0.24, z: 0.2, step: 0.42, go: 'drive' },
      { u: 0.6,  h: [-0.32, 0.03, 0.98], yaw: 0.9, lean: 0.26, sink: 0.25, z: 0.21, step: 0.44 } ] },
    // PULL: a long reach out over the front foot, the fist closes, and he hauls it back to his hip with his whole back
    pull: { grip: [0.1, 0.28, 0.95], aim: true, blade: [['run', 0, 0.7]], keys: [
      { u: 0.16, h: [-0.1, 0.05, 0.98], e: OUT, wr: -0.5, yaw: 0.45, lean: 0.18, sink: 0.04, z: 0.1, go: 'snap' },
      { u: 0.3,  h: [-0.12, 0.06, 0.96], yaw: 0.48, lean: 0.2, z: 0.11 },
      { u: 0.52, h: [0.2, -0.62, 0.02], e: [0.35, -0.3, -0.9], wr: 0.1, yaw: -0.42, lean: -0.16, sink: 0.17, z: -0.14, go: 'drive' },
      { u: 0.7,  h: [0.22, -0.64, -0.04], yaw: -0.46, lean: -0.17, sink: 0.17, z: -0.15 } ] },
    // GRASP, reaching for them and then holding them up: a claw out at arm's length, side on, sat down into the weight of it
    reach: { grip: 0.3, hold: true, aim: true, blade: 'run', t: 0.2, shake: 0.006, to: { h: [-0.08, 0.06, 0.93], e: OUT, wr: -0.55, yaw: 0.4, lean: 0.12, sink: 0.06, z: 0.06, step: 0.1 } },
    hold:  { grip: 0.55, hold: true, aim: true, t: 0.22, shake: 0.013, sway: true, blade: 'run', to: { h: [0.04, 0.14, 0.9], e: OUT, wr: -0.35, yaw: 0.5, lean: -0.08, sink: 0.15, z: -0.07, step: 0.2 } },
    // HURL: whatever he holds is swept up past his ear and flung, the arm coming right over the top
    hurl: { grip: 0.15, aim: true, blade: [['run', 0, 0.6]], keys: [
      { u: 0.16, h: [0.22, 0.6, 0.3], e: [0.8, -0.3, -0.4], wr: -0.7, yaw: -0.3, lean: -0.14, sink: 0.02, z: -0.09 },
      { u: 0.34, arc: true, h: [-0.2, 0.12, 0.96], e: OUT, wr: -0.6, yaw: 0.68, lean: 0.3, sink: 0.16, z: 0.16, go: 'drive' },
      { u: 0.55, h: [-0.45, -0.42, 0.75], wr: 0, yaw: 0.8, lean: 0.36, roll: -0.08, sink: 0.18, z: 0.17 } ] },
    // REPULSE: he folds down round it, blade and hand crossed in, everything pulled tight; then it all goes, arms flung
    // wide, chest thrown open. `hit`: the blast itself goes off as he opens (jedi/force.js)
    repulse: { grip: [0.8, 0.2, 0], hit: 0.27, blade: [['tuck', 0, 0.17], ['layout', 0.17, 0.72]], keys: [
      { u: 0.17, h: [-0.42, -0.3, 0.36], e: OUT, wr: 0.2, yaw: 0, lean: 0.42, head: 0.3, sink: 0.36, z: -0.02, step: 0.12, go: 'snap' },
      { u: 0.28, arc: true, h: [0.86, 0.22, 0.36], e: [0.2, -0.95, -0.2], wr: -0.9, yaw: 0, lean: -0.2, head: -0.22, sink: 0.08, z: 0, step: 0.22 },
      { u: 0.62, h: [0.9, 0.26, 0.24], lean: -0.24, head: -0.25, sink: 0.11, step: 0.22 } ] },
    // HELD BREATH (Tarn Odo's Barrier) taken: no STOP in it. He draws himself up tall, the arm sweeping out and over as he
    // breathes in, then the palm pressed slowly down on the air as if to quiet a room
    hush: { grip: 0.05, blade: [['run', 0, 1.01]], keys: [
      { u: 0.34, arc: true, h: [0.6, 0.62, 0.4], e: [0.6, -0.7, -0.3], wr: -0.3, yaw: -0.12, lean: -0.14, head: -0.16, sink: -0.02, z: -0.03, go: 'snap' },
      { u: 0.8,  h: [0.3, -0.12, 0.86], e: [0.7, -0.6, -0.2], wr: -0.5, yaw: 0.16, lean: 0.02, head: 0.1, sink: 0.1, z: 0, step: 0.16 },
      { u: 1,    h: [0.3, -0.22, 0.86], yaw: 0.16, lean: 0.01, head: 0.12, sink: 0.11, step: 0.16 } ] },
    // ...and held: dead still, chin down, the flat of the hand resting on the quiet he has made (nothing shakes)
    still: { grip: 0.05, hold: true, t: 0.12, bob: 0.008, blade: 'run', to: { h: [0.3, -0.24, 0.85], e: [0.7, -0.6, -0.2], wr: -0.5, yaw: 0.16, lean: 0.01, head: 0.12, sink: 0.11, z: 0, step: 0.16 } },
    // ...and let go: what he has been holding thrown off him at once, chest and arms flung open
    letgo: { grip: 0, blade: [['layout', 0, 0.6]], keys: [
      { u: 0.18, h: [0.84, 0.2, 0.42], e: [0.2, -0.95, -0.2], wr: -0.9, yaw: 0, lean: -0.2, head: -0.22, sink: 0.12, step: 0.22, go: 'snap' },
      { u: 0.55, h: [0.9, 0.24, 0.26], lean: -0.24, head: -0.25, sink: 0.13 } ] },
    // BARRIER going up: the hand snaps out flat at them, STOP, the weight dropped back behind it
    barrier: { grip: 0, aim: true, blade: [['run', 0, 1.01]], keys: [
      { u: 0.22, h: [0.08, -0.1, 0.45], e: OUT, wr: -0.9, yaw: 0.05, lean: 0.06, sink: 0.05, go: 'snap' },
      { u: 0.6,  h: [-0.1, 0.24, 0.95], e: OUT, wr: -1.2, yaw: 0.42, lean: -0.05, sink: 0.15, z: -0.06, step: 0.2, go: 'drive' },
      { u: 1,    h: [-0.08, 0.24, 0.92], yaw: 0.4, lean: -0.06, sink: 0.16, z: -0.08, step: 0.22 } ] },
    // ...and up: the arm stays out, shaking with what it is holding
    ward: { grip: 0.12, hold: true, aim: true, t: 0.1, shake: 0.012, blade: 'run', to: { h: [-0.06, 0.24, 0.9], e: OUT, wr: -1.2, yaw: 0.4, lean: -0.06, sink: 0.16, z: -0.08, step: 0.22 } },
    // ...and what it stopped thrown back: the hand turns over, gathers it in, and flings it down the line
    sendback: { grip: [0.7, 0.24, 0], aim: true, blade: [['run', 0, 0.6]], keys: [
      { u: 0.16, h: [0.2, 0.12, 0.5], e: OUT, wr: -0.4, yaw: -0.05, lean: -0.1, sink: 0.18, z: -0.12, step: 0.2, go: 'snap' },
      { u: 0.36, h: [-0.2, 0.06, 0.97], e: OUT, wr: -0.9, yaw: 0.62, lean: 0.24, sink: 0.16, z: 0.15, step: 0.26, go: 'drive' },
      { u: 0.62, h: [-0.28, 0.0, 0.95], yaw: 0.7, lean: 0.26, sink: 0.16, z: 0.16, step: 0.26 } ] },
    // THE SABER THROWN: wound back over the weapon shoulder and let go sidearm. This is the free hand's half of it, thrown
    // out ahead and pulled in as the weapon arm comes through (`arm` below)
    throw: { grip: 0.2, weapon: { keys: [
        { u: 0.12, h: [0.72, 0.16, -0.45], e: [0.5, -0.6, -0.6], wr: 0 },
        { u: 0.26, h: [-0.22, 0.02, 0.96], e: OUT, wr: 0, go: 'drive', arc: true },
        { u: 0.6,  h: [-0.62, -0.2, 0.7], wr: 0 } ] }, keys: [
      { u: 0.12, h: [-0.05, 0.0, 0.85], e: OUT, wr: -0.4, yaw: 0.42, lean: -0.05, sink: 0.05, z: -0.08, go: 'snap' },
      { u: 0.26, h: [0.36, -0.5, -0.1], e: [0.4, -0.3, -0.9], wr: 0, yaw: -0.62, lean: 0.2, sink: 0.14, z: 0.14, go: 'drive' },
      { u: 0.6,  h: [0.4, -0.5, -0.2], yaw: -0.74, lean: 0.24, sink: 0.14, z: 0.15 } ] },
    // ...Jar'Kai's left blade: the same throw off the other hand
    throwOff: { grip: [1, 0.2, 0.1], keys: [
      { u: 0.12, h: [0.72, 0.16, -0.45], e: [0.5, -0.6, -0.6], wr: 0, yaw: -0.4, lean: -0.05, z: -0.06 },
      { u: 0.26, arc: true, h: [-0.22, 0.02, 0.96], e: OUT, yaw: 0.6, lean: 0.2, sink: 0.13, z: 0.13, go: 'drive' },
      { u: 0.6,  h: [-0.62, -0.2, 0.7], yaw: 0.72, lean: 0.24, sink: 0.13, z: 0.14 } ] },
    // JUDGEMENT: braced behind it like a man on a fire hose, the arm locked out and shaking
    storm: { grip: 0.5, hold: true, aim: true, t: 0.12, shake: 0.03, kick: 0.05, to: { h: [-0.12, 0.02, 0.97], e: OUT, wr: -0.55, yaw: 0.5, lean: 0.2, sink: 0.2, z: 0.05, step: 0.32 } },
    // A SITH'S. DREAD: nothing thrown. He lets his head go down, and the hand comes up slowly in front of him, open, as if to show them
    dread: { grip: [0.7, 0.5, 0.35], blade: [['run', 0, 1.01]], keys: [
      { u: 0.3,  h: [0.1, -0.62, 0.3], e: [0.6, -0.4, -0.7], wr: 0.3, yaw: 0.1, lean: 0.2, head: 0.34, sink: 0.12, z: 0, step: 0.1, go: 'snap' },
      { u: 0.62, h: [0.16, 0.12, 0.78], e: [0.75, -0.6, -0.2], wr: 0.35, yaw: 0.2, lean: 0.02, head: 0.2, sink: 0.06, z: 0.04, step: 0.24, go: 'drive' },
      { u: 1,    h: [0.18, 0.18, 0.8], yaw: 0.22, lean: 0, head: 0.18, sink: 0.07, z: 0.05, step: 0.25 } ] },
    // DRAIN: the arm out crooked, palm up and clawed, his weight dropped back as it comes
    drain: { grip: 0.6, hold: true, aim: true, t: 0.2, shake: 0.018, blade: 'run', to: { h: [0.02, -0.02, 0.82], e: [0.7, -0.7, -0.1], wr: 0.35, yaw: 0.42, lean: -0.12, head: -0.08, sink: 0.14, z: -0.1, step: 0.24 } },
    // CHOKE: upright and in no hurry, one hand out at throat height, closing
    choke: { grip: 0.8, hold: true, aim: true, t: 0.25, shake: 0.008, blade: 'run', to: { h: [-0.02, 0.16, 0.94], e: OUT, wr: -0.1, yaw: 0.5, lean: 0, head: 0.06, sink: 0.03, z: 0.02, step: 0.1 } },
    // MEND: down on a knee with the hand pressed over the heart, then up and open as it closes
    mend: { grip: 0.2, hold: true, t: 0.28, blade: 'run', to: { h: [-0.36, -0.34, 0.34], e: [0.5, -0.8, -0.1], wr: 0.1, yaw: 0, lean: 0.26, head: 0.34, sink: 0.4, step: 0.16, z: 0 } },
    mended: { grip: 0.1, keys: [
      { u: 0.35, h: [0.62, -0.3, 0.55], e: LOW, wr: 0.4, yaw: 0, lean: -0.16, head: -0.28, sink: 0, go: 'snap' },
      { u: 0.6,  h: [0.66, -0.26, 0.52], lean: -0.17, head: -0.28 } ] },
    // the Force path's stone torn up out of the floor: dug for, low, and heaved up over his head
    raise: { grip: [0.6, 0.3, 0.1], keys: [
      { u: 0.18, h: [-0.05, -0.75, 0.5], e: OUT, wr: 0.3, yaw: 0.2, lean: 0.34, head: 0.1, sink: 0.26, go: 'snap' },
      { u: 0.55, h: [0.02, 0.85, 0.45], e: OUT, wr: -0.7, yaw: 0.3, lean: -0.16, head: -0.2, sink: 0.06, go: 'drive' },
      { u: 0.75, h: [0.04, 0.88, 0.4], lean: -0.18 } ] },
    // THE FORCE LEAP: the ground thrown away from him with the flat of his hand, that arm reaching on up the climb, and out
    // on the air to steady him as he floats down
    leap:  { grip: 0, hold: true, t: 0.1, to: { h: [0.42, -0.86, -0.12], e: [0.5, -0.2, -0.8], wr: -1.0, yaw: -0.1, lean: -0.08, head: -0.2 } },
    soar:  { grip: 0.15, hold: true, t: 0.34, bob: 0.02, to: { h: [0.3, 0.5, 0.72], e: [0.5, -0.8, 0], wr: -0.4, yaw: 0.2, lean: 0.1, head: -0.16 } },
    drift: { grip: 0.15, hold: true, t: 0.4, bob: 0.05, to: { h: [0.8, -0.18, 0.3], e: [0.2, -0.95, -0.2], wr: -0.5, yaw: 0, lean: 0.05, head: 0.12 } },
  },
  // the weapon hand while its saber is away: held out, open, for the blade to come home to; and the give in it as it lands.
  // `rest`: the other hand, with no hilt to hold, down at his side
  await: { t: 0.18, rest: { h: [0.34, -0.8, 0.12], e: [0.5, -0.2, -0.8] }, h: [0.26, -0.16, 0.88], e: [0.5, -0.85, -0.1], wr: -0.35, yaw: -0.22, catch: { time: 0.22, back: 0.4, yaw: 0.3 } },
  // ...and while it circles him (Sera Quill's: player/teachings/jedi.js), the hand that threw it held right out, palm up and
  // open, keeping it turning. `turn`: the forearm rolled over (rad) · `follow` how far the hand drifts after the blade
  // round him, `bob` how it rides (arm's lengths) · on the run the other arm keeps the stride
  guide: { h: [0.2, -0.2, 0.92], e: [0.35, -0.9, -0.15], wr: 0.1, turn: 1.95, follow: 0.06, bob: 0.015 },
};
