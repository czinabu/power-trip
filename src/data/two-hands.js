// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A CUT WITH BOTH HANDS ON THE HILT — [chamber, strike, follow-through] of each of data/poses.js SABER_SWINGS' cuts as two hands make
   it. The one-handed ones swing the hilt wide of the body on a long arm; a second hand can't follow it there, and either let go or
   dragged the wrists round past what they do. With both fists on it a hilt never leaves the space in front of the chest:
     · the chest and the hips carry it round (twist: more of it than one hand needs) and the elbows stay bent;
     · it is loaded beside the head or the hip with the blade straight back, as a batter's is;
     · it swings right through and up over the far shoulder, as a bat or a golf club does: a falling cut goes down past the hip first (`via`: the
       side the blade leaves by). Both forearms roll on over the whole way. Low behind him, or stuck straight out to the side, no pair
       of hands holds a blade, so nothing ends there.
   Every hold here is one both arms carry with ease (anim/wrist.js gives the cost of it, tools/character-lab/stances finds them).
   Hands in chest space (+x the weapon side, +y up, +z ahead), as the chest stands once it has turned. */
export const TWO_HANDS = {
  left:      [{ hand: [0.2, 0.36, 0.24],    blade: [0.3, 0.2, -0.93],    twist: 0.75 },  { hand: [0.1, 0.05, 0.58], blade: [-0.24, 0.09, 0.97], twist: -0.05 }, { hand: [-0.28, 0.24, 0.5], blade: [-0.7, 0.62, -0.37], twist: -0.85 }],
  right:     [{ hand: [-0.11, 0.4, 0.3],    blade: [-0.42, 0.22, -0.88], twist: -0.75 }, { hand: [0, -0.07, 0.7], blade: [0.19, 0.2, 0.96], twist: 0.05 },  { hand: [0.28, 0.24, 0.46], blade: [0.72, 0.64, -0.26], twist: 0.85 }],
  forward:   [{ hand: [0.05, 0.8, 0.15],    blade: [0.02, 0.05, -1],     twist: 0.12 },  { hand: [0.11, 0.08, 0.6], blade: [-0.05, 0.66, 0.75], twist: 0 },     { hand: [0.02, -0.24, 0.48], blade: [0.2, 0.27, 0.94], twist: -0.05 }],
  diagL:     [{ hand: [0.2, 0.52, 0.2],     blade: [0.2, 0.25, -0.95],   twist: 0.7 },   { hand: [0.14, 0.13, 0.64], blade: [-0.48, 0.46, 0.75], twist: 0 },     { hand: [-0.28, 0.28, 0.48], blade: [-0.71, 0.5, -0.5], via: [-0.97, -0.17, 0.17], twist: -0.75 }],
  diagR:     [{ hand: [-0.11, 0.55, 0.26],  blade: [-0.35, 0.25, -0.9],  twist: -0.65 }, { hand: [0.08, 0.03, 0.64], blade: [0.28, 0.55, 0.79], twist: 0 },     { hand: [0.28, 0.3, 0.4], blade: [0.75, 0.5, -0.43], via: [0.97, -0.17, 0.17], twist: 0.75 }],
  leftHigh:  [{ hand: [0.2, 0.52, 0.2],     blade: [0.25, 0.15, -0.95],  twist: 0.75 },  { hand: [0.06, 0.2, 0.6],     blade: [-0.12, 0.3, 0.95],  twist: -0.05 }, { hand: [-0.25, 0.4, 0.5], blade: [-0.64, 0.71, -0.3], twist: -0.85 }],
  rightHigh: [{ hand: [-0.11, 0.55, 0.26],  blade: [-0.4, 0.2, -0.9],    twist: -0.7 },  { hand: [0.04, 0.2, 0.62],    blade: [0.14, 0.3, 0.94],   twist: 0.05 },  { hand: [0.25, 0.38, 0.44], blade: [0.66, 0.71, -0.24], twist: 0.85 }],
  leftLow:   [{ hand: [0.21, -0.07, 0.24],  blade: [0.36, -0.28, -0.89], twist: 0.7 },   { hand: [0.04, -0.26, 0.49],  blade: [-0.08, -0.19, 0.98], twist: -0.05 }, { hand: [-0.28, 0.14, 0.5], blade: [-0.82, 0.37, -0.44], via: [-0.89, -0.41, 0.19], twist: -0.8 }],
  rightLow:  [{ hand: [-0.1, -0.1, 0.36],   blade: [-0.53, -0.3, -0.79], twist: -0.7 },  { hand: [0.05, -0.28, 0.46],  blade: [0.12, -0.17, 0.98], twist: 0.05 },  { hand: [0.28, 0.2, 0.42], blade: [0.84, 0.42, -0.34], via: [0.89, -0.41, 0.19], twist: 0.8 }],
  riseL:     [{ hand: [0.3, -0.3, 0.28], blade: [0.18, -0.29, -0.94], twist: 0.7 },   { hand: [0.04, -0.06, 0.6],   blade: [-0.26, 0.38, 0.89], twist: 0 },     { hand: [-0.1, 0.48, 0.48], blade: [0.09, 0.85, -0.52], twist: -0.75 }],
  riseR:     [{ hand: [-0.1, -0.1, 0.43], blade: [-0.57, -0.2, -0.79], twist: -0.65 }, { hand: [0.13, -0.12, 0.6], blade: [0.21, 0.42, 0.88], twist: 0 },     { hand: [0.16, 0.45, 0.49], blade: [0.41, 0.76, -0.5], twist: 0.75 }],
  thrust:    [{ hand: [0.18, -0.12, 0.3],   blade: [0.06, 0.12, 0.99],   twist: 0.5 },   { hand: [0.05, -0.05, 0.64],  blade: [0.02, 0.13, 0.99],  twist: -0.15 }, { hand: [0.05, -0.04, 0.66],  blade: [0.01, 0.1, 1],       twist: -0.2 }],
};
