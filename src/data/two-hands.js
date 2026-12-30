// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A CUT WITH BOTH HANDS ON THE HILT — [chamber, strike, follow-through] of each of data/poses.js SABER_SWINGS' cuts as two hands make
   it. The one-handed ones swing the hilt wide of the body on a long arm; a second hand can't follow it there, and either let go or
   dragged the wrists round past what they do. With both fists on it a hilt never leaves the space in front of the chest:
     · the chest and the hips carry it round (twist: more of it than one hand needs) and the elbows stay bent;
     · it is loaded beside the head or the hip with the blade straight back, as a batter's is;
     · a level cut comes out with the point rising past the far shoulder, a falling one goes all the way round the far hip and trails
       behind him. In between, with the blade stuck straight out to the side, no wrist holds it, so nothing ends there.
   Every hold here is one both arms carry with ease (anim/wrist.js gives the cost of it, tools/character-lab/stances finds them).
   Hands in chest space (+x the weapon side, +y up, +z ahead), as the chest stands once it has turned. */
export const TWO_HANDS = {
  left:      [{ hand: [0.2, 0.36, 0.24],    blade: [0.3, 0.2, -0.93],    twist: 0.75 },  { hand: [0.05, 0, 0.58],      blade: [-0.2, 0.13, 0.97],  twist: -0.05 }, { hand: [-0.2, -0.01, 0.5],   blade: [-0.86, 0.42, 0.28],  twist: -0.85 }],
  right:     [{ hand: [-0.11, 0.4, 0.3],    blade: [-0.42, 0.22, -0.88], twist: -0.75 }, { hand: [0, -0.02, 0.62],     blade: [0.18, 0.14, 0.97],  twist: 0.05 },  { hand: [0.15, -0.07, 0.45],  blade: [0.82, 0.5, 0.26],    twist: 0.85 }],
  forward:   [{ hand: [0.05, 0.8, 0.15],    blade: [0.02, 0.05, -1],     twist: 0.12 },  { hand: [0.07, 0.08, 0.6],    blade: [-0.02, 0.66, 0.75], twist: 0 },     { hand: [0.06, -0.24, 0.45],  blade: [0.12, 0.16, 0.98],   twist: -0.05 }],
  diagL:     [{ hand: [0.2, 0.52, 0.2],     blade: [0.2, 0.25, -0.95],   twist: 0.7 },   { hand: [0.04, 0.13, 0.6],    blade: [-0.4, 0.46, 0.79],  twist: 0 },     { hand: [-0.05, -0.26, 0.39], blade: [-0.57, -0.48, -0.66], twist: -0.75 }],
  diagR:     [{ hand: [-0.11, 0.55, 0.26],  blade: [-0.35, 0.25, -0.9],  twist: -0.65 }, { hand: [0.03, 0.03, 0.64],   blade: [0.32, 0.54, 0.78],  twist: 0 },     { hand: [0.18, -0.23, 0.37],  blade: [0.46, -0.5, -0.73],  twist: 0.75 }],
  leftHigh:  [{ hand: [0.2, 0.52, 0.2],     blade: [0.25, 0.15, -0.95],  twist: 0.75 },  { hand: [0.06, 0.2, 0.6],     blade: [-0.12, 0.3, 0.95],  twist: -0.05 }, { hand: [-0.11, 0.27, 0.59],  blade: [-0.85, 0.48, 0.16],  twist: -0.85 }],
  rightHigh: [{ hand: [-0.11, 0.55, 0.26],  blade: [-0.4, 0.2, -0.9],    twist: -0.7 },  { hand: [0.04, 0.2, 0.62],    blade: [0.14, 0.3, 0.94],   twist: 0.05 },  { hand: [0.17, 0.21, 0.5],    blade: [0.82, 0.52, -0.2],   twist: 0.85 }],
  leftLow:   [{ hand: [0.21, -0.07, 0.24],  blade: [0.36, -0.28, -0.89], twist: 0.7 },   { hand: [0.04, -0.26, 0.49],  blade: [-0.08, -0.19, 0.98], twist: -0.05 }, { hand: [-0.05, -0.27, 0.38], blade: [-0.66, -0.4, -0.63], twist: -0.8 }],
  rightLow:  [{ hand: [-0.1, -0.1, 0.36],   blade: [-0.53, -0.3, -0.79], twist: -0.7 },  { hand: [0.05, -0.28, 0.46],  blade: [0.12, -0.17, 0.98], twist: 0.05 },  { hand: [0.17, -0.26, 0.37],  blade: [0.58, -0.42, -0.69], twist: 0.8 }],
  riseL:     [{ hand: [0.23, -0.23, 0.21],  blade: [0.27, -0.43, -0.86], twist: 0.7 },   { hand: [0.04, -0.06, 0.6],   blade: [-0.26, 0.38, 0.89], twist: 0 },     { hand: [-0.13, 0.45, 0.52],  blade: [-0.4, 0.78, -0.48],  twist: -0.75 }],
  riseR:     [{ hand: [-0.1, -0.24, 0.36],  blade: [-0.46, -0.52, -0.72], twist: -0.65 }, { hand: [0.09, -0.12, 0.6],  blade: [0.24, 0.42, 0.88],  twist: 0 },     { hand: [0.16, 0.42, 0.46],   blade: [0.51, 0.72, -0.47],  twist: 0.75 }],
  thrust:    [{ hand: [0.18, -0.12, 0.3],   blade: [0.06, 0.12, 0.99],   twist: 0.5 },   { hand: [0.05, -0.05, 0.64],  blade: [0.02, 0.13, 0.99],  twist: -0.15 }, { hand: [0.05, -0.04, 0.66],  blade: [0.01, 0.1, 1],       twist: -0.2 }],
};
