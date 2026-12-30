// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* AN ENEMY'S TRUNK, for its own arms to keep out of (enemies/arm-clear.js): measured off the dressed models, robes, belts and
   breastplates included. A build with its shoulders further apart is wider by as much, and deeper by `deep` of that */
export const TRUNK = {
  // [height over the waist joint, half its width, how far its front stands out] m
  at: [[-0.35, 0.2, 0.16], [-0.2, 0.22, 0.2], [-0.08, 0.21, 0.19], [0.05, 0.25, 0.235], [0.2, 0.22, 0.21], [0.42, 0.24, 0.23], [0.56, 0.22, 0.215], [0.7, 0.17, 0.15], [0.8, 0.11, 0.13], [0.95, 0.11, 0.15], [1.2, 0.1, 0.14]],
  shoulder: 0.28,   // m from its middle to the shoulder, of the build it was measured on
  deep: 0.9,
  square: 2.4,      // how square it is seen from above (2: an ellipse)
  arm: 0.07,        // m of arm and sleeve round the bone
  from: 0.45,       // the upper arm counts from here down: over that it is the shoulder's own round
  graze: 0.004,     // m in that is let be
  elbow: [0.45, -0.25, 1],   // where an elbow goes to get out of the way: forward, and a little out and down [its own side, up, forward]
  rate: [16, 5],              // how fast an elbow goes all the way round to the front (/s), and a hand out (m/s)
  onset: 14,                 // how fast all this comes on as a fight starts, and off after it (/s)
  letGo: [0.03, 0.06],       // m through its body a second hand would have to pass to the hilt: it won't take hold, it lets go
  reach: 0.1,       // m at most a hand is held further out in front when the elbow alone won't do it
};
