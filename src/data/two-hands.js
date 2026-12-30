// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A CUT WITH BOTH HANDS ON THE HILT — [chamber, follow-through] of each of data/poses.js SABER_SWINGS' cuts as two hands make it; the
   strike between them is that cut's own. With both fists on it a hilt never leaves the space in front of the chest: the chest and the hips
   carry it round (twist: more of it than one hand needs), the elbows stay bent, and the wrists take the blade on past the hip or
   the shoulder. Hands in chest space (+x the weapon side, +y up, +z ahead), as the chest stands once it has turned. */
export const TWO_HANDS = {
  left:      [{ hand: [0.2, 0.3, 0.32],     blade: [0.58, 0.43, -0.69],  twist: 0.75 },  { hand: [-0.19, -0.12, 0.52], blade: [-0.98, -0.09, -0.12], twist: -0.85 }],
  right:     [{ hand: [-0.14, 0.26, 0.4],   blade: [-0.77, 0.44, -0.46], twist: -0.75 }, { hand: [0.21, -0.12, 0.46],  blade: [0.98, -0.06, -0.12],  twist: 0.85 }],
  forward:   [{ hand: [0.06, 0.72, 0.18],   blade: [0.04, 0.34, -0.94],  twist: 0.12 },  { hand: [0.05, -0.24, 0.44],  blade: [0.03, -0.28, 0.96],   twist: -0.05 }],
  diagL:     [{ hand: [0.21, 0.54, 0.34],   blade: [0.52, 0.5, -0.69],   twist: 0.7 },   { hand: [-0.04, -0.28, 0.44], blade: [-0.88, -0.44, -0.08], twist: -0.75 }],
  diagR:     [{ hand: [-0.09, 0.44, 0.36],  blade: [-0.61, 0.52, -0.59], twist: -0.65 }, { hand: [0.2, -0.23, 0.39],   blade: [0.88, -0.45, -0.1],   twist: 0.75 }],
  leftHigh:  [{ hand: [0.23, 0.54, 0.33],   blade: [0.62, 0.36, -0.7],   twist: 0.75 },  { hand: [-0.16, 0.24, 0.56],  blade: [-0.99, 0.12, -0.1],   twist: -0.85 }],
  rightHigh: [{ hand: [-0.08, 0.46, 0.36],  blade: [-0.83, 0.4, -0.38],  twist: -0.7 },  { hand: [0.2, 0.16, 0.56],    blade: [0.97, 0.17, -0.15],   twist: 0.85 }],
  leftLow:   [{ hand: [0.28, -0.06, 0.2],   blade: [0.55, -0.2, -0.81],  twist: 0.7 },   { hand: [-0.06, -0.27, 0.44], blade: [-0.9, -0.38, -0.18],  twist: -0.8 }],
  rightLow:  [{ hand: [-0.09, -0.04, 0.32], blade: [-0.68, -0.4, -0.61], twist: -0.7 },  { hand: [0.21, -0.22, 0.39],  blade: [0.95, -0.28, -0.1],   twist: 0.8 }],
  riseL:     [{ hand: [0.24, -0.2, 0.24],   blade: [0.51, -0.77, -0.38], twist: 0.7 },   { hand: [-0.2, 0.37, 0.52],   blade: [-0.64, 0.69, -0.33],  twist: -0.75 }],
  riseR:     [{ hand: [-0.07, -0.18, 0.35], blade: [-0.46, -0.83, -0.3], twist: -0.65 }, { hand: [0.17, 0.35, 0.56],   blade: [0.65, 0.62, -0.44],   twist: 0.75 }],
};
