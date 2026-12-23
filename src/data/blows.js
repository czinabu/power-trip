// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE MANDALORIAN'S BLOWS AS POSES (player/anim/blows.js draws them; damage, reach and timing are MANDO_MELEE's,
   data/duel.js). Each one is a PATH for the fist, thrown from wherever the hand was: drawn back to `load`, out past `via`
   to `hit`, on to `on`, and home to the guard. The fist is at `hit`, the arm as good as straight, on the frame the blow
   lands, which is the frame the hit-stop holds.

   Points are [x, y, z] in metres of the model, off the chest where it stands at rest and square to the way he FACES (not to
   the chest, which is turning): + x his right, + y up (his shoulders are at 0.32, a foe's jaw about 0.36), + z ahead. A
   `hit` further off than the arm can reach is a straight arm pointed at it.
     arm    the striking hand · elbow: which way its elbow points, loaded and at the hit
     yaw    the trunk's turn, loaded → at the hit (+ left shoulder forward) · lean: forward · roll: over to a side
     z      how far the body drives in behind it (the hips and legs carry it: anim/drive.js) · dip: the knees giving into it
     keep   the free hand stays where it was (the vambrace holds its guard) instead of coming up to the chin */
export const BLOWS = {
  guard: { L: [-0.12, 0.3, 0.4], R: [0.14, 0.28, 0.27], elbowL: [-0.4, -0.9, 0], elbowR: [0.45, -0.9, 0] },
  hold: 0.1,    // s the arm stays out on the hit before it comes home
  kinds: {
    // straight off the lead shoulder, the shoulder thrown in behind it
    jab: { arm: 'L', load: [-0.18, 0.27, 0.22], hit: [0.02, 0.32, 1.4], on: [0.02, 0.31, 1.4], reach: 0.99, elbow: [[-0.4, -0.9, 0], [-0.5, -0.8, 0]],
      yaw: [0.1, 0.55], lean: [0, 0.08], z: [-0.03, 0.28], dip: [0.02, 0.04] },
    // the rear hand: the shoulder turned away, then the hips and chest whip right round behind it
    cross: { arm: 'R', load: [0.26, 0.24, 0.08], hit: [-0.02, 0.32, 1.5], on: [-0.05, 0.28, 1.5], reach: 0.99, elbow: [[0.5, -0.8, -0.2], [0.5, -0.8, 0]],
      yaw: [0.42, -0.62], lean: [-0.03, 0.14], z: [-0.08, 0.38], dip: [0.03, 0.07] },
    // both hands take its head and haul it down onto the knee
    knee: { arm: 'both', load: [0.12, 0.42, 0.62], hit: [0.12, 0.08, 0.42], on: [0.12, 0.06, 0.4], elbow: [[0.7, -0.6, 0], [0.8, -0.4, -0.2]],
      yaw: [0, -0.12], lean: [-0.12, 0.3], z: [0, 0], dip: [0.06, -0.07] },
    // the wrist blade: from high behind the right shoulder, across and down to the left hip
    blade: { arm: 'R', load: [0.42, 0.72, -0.05], via: [0.62, 0.55, 0.65], hit: [0.02, 0.26, 1.3], on: [-0.55, -0.12, 0.75], reach: 0.99, elbow: [[0.9, 0.1, -0.4], [0.7, -0.6, 0]],
      yaw: [0.5, -0.45], lean: [-0.06, 0.16], z: [-0.05, 0.32], dip: [0.02, 0.08] },
    // the hooks swing out wide and flat, the arm long, and carry on across the front
    hookL: { arm: 'L', load: [-0.52, 0.24, 0.02], via: [-0.75, 0.36, 0.6], hit: [0.06, 0.34, 1.12], on: [0.36, 0.34, 0.86], reach: 0.965, elbow: [[-0.9, -0.3, -0.2], [-0.95, 0.05, -0.1]],
      yaw: [-0.45, 0.72], lean: [0, 0.1], roll: [0, 0.06], z: [-0.05, 0.28], dip: [0.03, 0.06] },
    hookR: { arm: 'R', load: [0.52, 0.24, 0.02], via: [0.75, 0.36, 0.6], hit: [-0.06, 0.34, 1.14], on: [-0.38, 0.34, 0.86], reach: 0.965, elbow: [[0.9, -0.3, -0.2], [0.95, 0.05, -0.1]],
      yaw: [0.5, -0.72], lean: [0, 0.1], roll: [0, -0.06], z: [-0.05, 0.3], dip: [0.03, 0.06] },
    // sunk low, then up through the legs: the fist rises close in and goes on up over its head
    upper: { arm: 'R', load: [0.3, -0.24, 0.12], via: [0.24, -0.06, 0.6], hit: [0.02, 0.6, 0.86], on: [-0.02, 1.0, 0.66], reach: 0.96, elbow: [[0.5, -0.5, -0.7], [0.4, -0.8, 0.2]],
      yaw: [0.34, -0.42], lean: [0.24, -0.1], z: [0, 0.2], dip: [0.13, -0.05] },
    // the whole right side wound far back, then over the top and down through it
    haymaker: { arm: 'R', load: [0.62, 0.42, -0.3], via: [0.72, 0.72, 0.5], hit: [-0.02, 0.36, 1.3], on: [-0.5, 0.02, 0.8], reach: 0.98, elbow: [[0.8, -0.2, -0.5], [0.9, -0.2, 0]],
      yaw: [0.78, -0.72], lean: [-0.12, 0.24], roll: [0.06, -0.08], z: [-0.1, 0.4], dip: [0.02, 0.1] },
    // GUARD AND BLADE: flat cuts carved out from behind the vambrace, which holds its guard: the forehand, then the backhand
    hackA: { arm: 'R', keep: true, load: [0.62, 0.3, 0.02], via: [0.85, 0.3, 0.75], hit: [0.12, 0.26, 1.5], on: [-0.62, 0.2, 0.62], reach: 0.98, elbow: [[0.8, -0.6, -0.2], [0.7, -0.7, 0]],
      yaw: [0.42, -0.3], lean: [0, 0.08], z: [-0.03, 0.22], dip: [0.02, 0.06] },
    hackB: { arm: 'R', keep: true, load: [-0.34, 0.24, 0.42], via: [-0.4, 0.28, 1.0], hit: [0.12, 0.28, 1.5], on: [0.95, 0.26, 0.55], reach: 0.98, elbow: [[0.8, -0.6, 0.2], [0.7, -0.7, 0]],
      yaw: [-0.5, -0.1], lean: [0, 0.08], z: [-0.03, 0.22], dip: [0.02, 0.06] },
    // the vambrace driven flat out ahead of him, the shoulder behind it
    bash: { arm: 'L', keep: true, load: [0.12, 0.3, 0.24], hit: [0.16, 0.36, 0.95], on: [0.2, 0.36, 0.95], elbow: [[-0.9, -0.3, 0.1], [-1, 0.05, 0.1]],
      yaw: [-0.25, 0.5], lean: [0, 0.12], z: [-0.1, 0.42], dip: [0.02, 0.07] },
  },
};
