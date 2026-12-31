// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A CUT WITH ONE HAND ON THE HILT, forward grip — [chamber, strike, follow-through] of each of data/poses.js SABER_SWINGS' cuts, as
   data/two-hands.js has them for two. All of Makashi, and the leaps, spins, lunges and finishers other forms let a hand go for.
   The arm does the reaching here, so the hilt goes wider than two hands take it, but the wrist still has to carry the blade:
     · loaded by the shoulder or the hip with the elbow hanging and the blade laid back over it;
     · it lands with the arm out, the fist a little below the line and the blade rising to the mark;
     · it goes on round the hip it falls to, or stops level with the point still up;
     · low on the weapon side the blade stays out beside him, palm up, never trailed behind: to get it there and back the forearm would have to turn
       right over, further than one does.
   Every hold is one the arm carries with ease (anim/wrist.js gives the cost of it, tools/character-lab/stances finds them). */
export const ONE_HAND = {
  left:      [{ hand: [0.42, 0.24, 0.06], blade: [0.42, 0.42, -0.8], twist: 0.5 },   { hand: [0.14, 0, 0.57],      blade: [-0.15, 0.13, 0.98], twist: -0.05 }, { hand: [-0.25, -0.09, 0.4], blade: [-0.66, 0.45, -0.6], twist: -0.6 }],
  right:     [{ hand: [-0.15, 0.1, 0.36], blade: [-0.32, 0.47, -0.82], twist: -0.55 }, { hand: [0.1, 0.03, 0.6],     blade: [0.1, 0.12, 0.99],   twist: 0.05 },  { hand: [0.65, -0.11, 0.06], blade: [0.8, 0.6, 0.02], twist: 0.6 }],
  forward:   [{ hand: [0.2, 0.65, 0.17], blade: [0.07, 0.04, -1], twist: 0.12 },  { hand: [0.1, 0.12, 0.58],    blade: [-0.05, 0.65, 0.76], twist: 0 },     { hand: [0.1, -0.32, 0.4], blade: [0.05, 0.3, 0.95], twist: -0.05 }],
  diagL:     [{ hand: [0.38, 0.53, 0.17], blade: [0.15, 0.16, -0.98], twist: 0.45 },  { hand: [0.15, 0.09, 0.57],   blade: [-0.31, 0.48, 0.82], twist: 0 },     { hand: [-0.18, -0.24, 0.35], blade: [-0.6, -0.02, -0.8], twist: -0.55 }],
  diagR:     [{ hand: [-0.18, 0.42, 0.29], blade: [-0.3, 0.29, -0.91], twist: -0.5 },  { hand: [0.05, 0.06, 0.6],    blade: [0.32, 0.54, 0.78],  twist: 0 },     { hand: [0.61, -0.28, 0.32], blade: [0.96, 0.18, 0.21], twist: 0.55 }],
  back:      [{ hand: [0.32, -0.21, 0.3],    blade: [-0.05, -0.34, 0.94],  twist: -0.1 },  { hand: [0.39, 0.08, 0.02],   blade: [0.28, 0.25, -0.93], twist: 0.55 },  { hand: [0.39, 0.43, 0.16],   blade: [0.1, 0.48, -0.87],   twist: 0.75 }],
  leftHigh:  [{ hand: [0.43, 0.48, 0.06],    blade: [0.29, 0.22, -0.93],   twist: 0.5 },   { hand: [0.14, 0.3, 0.55],    blade: [-0.15, 0.18, 0.97], twist: -0.05 }, { hand: [-0.18, 0.28, 0.44],  blade: [-0.84, 0.28, -0.46], twist: -0.6 }],
  rightHigh: [{ hand: [-0.12, 0.46, 0.28],   blade: [-0.39, 0.2, -0.9],    twist: -0.55 }, { hand: [0.08, 0.3, 0.56],    blade: [0.11, 0.18, 0.98],  twist: 0.05 },  { hand: [0.6, 0.15, -0.02], blade: [0.87, 0.47, -0.12], twist: 0.6 }],
  leftLow:   [{ hand: [0.41, -0.1, 0.05],    blade: [0.38, -0.18, -0.91],  twist: 0.45 },  { hand: [0.16, -0.19, 0.49],  blade: [-0.14, -0.24, 0.96], twist: -0.05 }, { hand: [-0.2, -0.24, 0.33],  blade: [-0.7, -0.24, -0.67], twist: -0.55 }],
  rightLow:  [{ hand: [-0.16, -0.1, 0.33],   blade: [-0.58, -0.24, -0.78], twist: -0.5 },  { hand: [0.06, -0.23, 0.51],  blade: [0.12, -0.21, 0.97], twist: 0.05 },  { hand: [0.56, -0.31, -0.1], blade: [0.45, -0.26, -0.85], twist: 0.55 }],
  riseL:     [{ hand: [0.52, -0.36, 0.22], blade: [0.99, 0.05, -0.09], twist: 0.45 },  { hand: [0.13, -0.06, 0.55],  blade: [-0.27, 0.36, 0.89], twist: 0 },     { hand: [-0.18, 0.4, 0.46], blade: [-0.31, 0.55, -0.77], twist: -0.5 }],
  riseR:     [{ hand: [-0.14, -0.26, 0.36], blade: [-0.6, -0.15, -0.78], twist: -0.5 },  { hand: [0.09, -0.09, 0.59],  blade: [0.24, 0.4, 0.88],   twist: 0 },     { hand: [0.57, 0.24, 0.14], blade: [0.35, 0.9, -0.26], twist: 0.5 }],
  thrust:    [{ hand: [0.38, -0.16, 0],      blade: [-0.2, 0.25, 0.95],   twist: 0.45 },  { hand: [0.2, -0.05, 0.71],   blade: [-0.1, 0.19, 0.98],  twist: -0.15 }, { hand: [0.17, -0.08, 0.66],  blade: [0.04, 0.4, 0.92],    twist: -0.2 }],
};
