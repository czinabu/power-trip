// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A RUNNER'S BODY OVER HIS LEGS: how the hips, the trunk and the arms of real people move through one stride, averaged from
// recorded runners (the CMU motion capture library, mocap.cs.cmu.edu) and written down as a few waves. How far each of
// them goes is the stride's own (data/strides.js); this is only the shape and the timing, which plain back-and-forth
// swings get wrong: a runner's arm snaps forward, hangs there a moment and is drawn back slowly, and his hips turn against
// what they do in a walk.
//
// Every wave runs over the left foot's cycle, 0 as it comes down, and goes from -1 to 1: [cos, sin] of once a stride, twice,
// three times. player/anim/stride.js reads them.

export const RUNNER = {
  hips: {
    yaw:   [-0.905, -0.387],                          // + the left side forward: furthest back just after the left foot lands, forward as its knee drives through
    roll:  [-0.442, 0.965, 0, 0, -0.322, 0.071],      // + the left side up: the free side drops as the foot takes the weight, and stays down till the other lands
    tip:   [0, 0, -0.434, -0.903],                    // + tipped forward: as he leaves the ground
    sway:  [-0.311, 0.842, 0, 0, -0.383, 0.034],      // + to the left, over the standing foot
    surge: [0, 0, 0.96, -0.297],                      // + ahead of his own even pace: each landing holds him back a little and each push catches him up
  },
  chest: {
    yaw:   [-1.076, 0.078, 0, 0, 0.085],              // + the left side forward: with the left arm, against the left leg
    nod:   [0, 0, -0.524, 0.853],                     // + folding forward, over the landed foot
  },
  // the right arm (the left does the same half a stride later)
  arm: {
    swing: [0.633, -0.793, -0.145, -0.038, 0.086, 0.116],   // + forward from the shoulder
    fold:  [0.318, -0.655, 0.027, -0.465, 0.008, -0.026],   // + the elbow closing: closed with the hand up in front, open as it is drawn down past the ribs, and half closed again behind
    out:   [0.694, -0.474, -0.128, -0.075, 0.184, -0.087],  // + the elbow away from his side: out in front, in behind
  },
};
