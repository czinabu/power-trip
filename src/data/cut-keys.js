// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SHAPE OF THEIR CUTS — an enemy's blow is drawn the way the hero's own are (data/poses.js SABER_SWINGS): three keys, the
   weapon drawn back to the side it will come from, on you as the blow lands, and out the far side. enemies/cut-lay.js plays them
   over the arm's plain angles (data/duel.js FOE_CUTS, which keep the line, the step, the lean and the clock). Looks only.
   Where the hero's chamber lays the blade back over the shoulder, theirs stands it OUT on that side, clear of the body and nearly
   square to you: the drawn-back weapon is your warning, and it has to say which way to block from across the ring.
     hand   the sword fist, from the point midway between the shoulders [weapon side + (your right as it faces you), up, forward] m
     blade  which way the weapon points, in the same axes but square to whoever it faces, however its chest is turned
     pole   where the elbow points
   A staff: `mid` between the two hands · `dir` the way the end that strikes points · `end` which end that is (1 the left hand's, -1 the
   right's: a cut from its right leads with the right hand's end, as with any quarterstaff) · `slide` how far (m) the hands have slid
   back from its middle, so the striking end is the long one */
const V = (hand, blade, pole = [0.7, -0.7, -0.15]) => ({ hand, blade, pole });
export const CUT_KEYS = {
  blade: {
    flatR:    [V([0.5, 0.0, 0.1], [0.97, 0.16, 0.05]),        V([0.1, 0.04, 0.58], [0, 0.0, 1]),         V([-0.32, -0.08, 0.34], [-0.9, -0.1, 0.35])],
    flatL:    [V([-0.24, 0.0, 0.42], [-0.97, 0.16, 0.05]),    V([0.08, 0.04, 0.58], [0, 0.0, 1]),        V([0.5, -0.04, 0.24], [0.92, -0.08, 0.25])],
    diagR:    [V([0.42, 0.46, 0.12], [0.62, 0.77, -0.05]),    V([0.1, 0.16, 0.57], [-0.05, 0.1, 1]),     V([-0.24, -0.34, 0.38], [-0.62, -0.5, 0.6])],
    diagL:    [V([-0.12, 0.44, 0.34], [-0.66, 0.74, -0.05]),  V([0.08, 0.16, 0.57], [0.05, 0.1, 1]),     V([0.44, -0.34, 0.28], [0.62, -0.5, 0.6])],
    overhead: [V([0.06, 0.6, 0.26], [-0.03, 0.97, -0.2], [0.95, -0.1, 0.25]), V([0.04, 0.3, 0.55], [0, 0.1, 1], [0.8, -0.6, 0]), V([0.04, -0.3, 0.48], [0, -0.5, 0.86])],
    riseR:    [V([0.48, -0.36, 0.2], [0.74, -0.66, 0.12]),    V([0.1, -0.06, 0.57], [0, 0.02, 1]),       V([-0.22, 0.36, 0.36], [-0.6, 0.75, 0.25])],
    riseL:    [V([-0.16, -0.36, 0.4], [-0.74, -0.66, 0.12]),  V([0.08, -0.06, 0.57], [0, 0.02, 1]),      V([0.46, 0.34, 0.2], [0.62, 0.74, 0.2])],
    sweepLo:  [V([0.24, -0.5, 0.36], [0.66, -0.55, 0.5]),     V([0.1, -0.46, 0.5], [0, -0.32, 0.95]),    V([-0.26, -0.42, 0.42], [-0.86, -0.3, 0.42])],
    thrust:   [V([0.46, -0.02, -0.06], [-0.26, 0.1, 0.95], [0.8, -0.2, -0.6]), V([-0.02, 0.06, 0.6], [-0.03, 0.0, 1]), V([-0.02, 0.06, 0.66], [-0.03, -0.02, 1])],
    spin:     [V([0.54, -0.04, -0.34], [0.08, 0.06, -1], [0.5, -0.8, -0.2]), V([0.72, 0.02, 0.2], [0.98, 0.0, 0.12], [0.3, -0.9, -0.3]), V([0.4, -0.05, 0.5], [0.5, -0.1, 0.86])],
    slam:     [V([0.04, 0.68, 0.2], [0, 0.93, -0.36], [0.95, -0.1, 0.25]), V([0.04, 0.3, 0.55], [0, 0.1, 1], [0.8, -0.6, 0]), V([0.04, -0.42, 0.46], [0, -0.62, 0.78])],
    // a maul: hauled up over the head in the middle, and down on you
    maul:     [V([0.12, 0.62, 0.24], [0, 0.96, -0.28], [0.95, -0.1, 0.25]), V([0.1, 0.24, 0.44], [-0.05, -0.1, 1], [0.8, -0.6, 0]), V([0.08, -0.16, 0.38], [-0.06, -0.7, 0.7])],
  },
  /* THE REVERSE GRIP: the blade leaves the other side of the fist, so the fist is carried across and the blade stands out past the elbow */
  reverse: {
    flatR:    [V([0.34, 0.12, 0.36], [0.98, 0.12, 0.0]),      V([0.04, 0.26, 0.44], [0, 0.0, 1]),        V([-0.24, 0.2, 0.42], [-0.93, -0.05, 0.3])],
    flatL:    [V([-0.2, 0.16, 0.42], [-0.98, 0.12, 0.0]),     V([0.04, 0.26, 0.44], [0, 0.0, 1]),        V([0.46, 0.1, 0.3], [0.9, -0.1, 0.3])],
    diagR:    [V([0.38, 0.5, 0.2], [0.62, 0.77, -0.05]),      V([0.06, 0.32, 0.46], [-0.05, 0.05, 1]),   V([-0.2, -0.06, 0.44], [-0.62, -0.5, 0.6])],
    diagL:    [V([-0.12, 0.46, 0.36], [-0.66, 0.74, -0.05]),  V([0.06, 0.32, 0.46], [0.05, 0.05, 1]),    V([0.4, -0.06, 0.36], [0.62, -0.5, 0.6])],
    riseR:    [V([0.48, -0.1, 0.26], [0.74, -0.66, 0.12]),    V([0.06, 0.16, 0.46], [0, 0.0, 1]),        V([-0.16, 0.46, 0.38], [-0.6, 0.75, 0.25])],
    riseL:    [V([-0.16, -0.1, 0.44], [-0.74, -0.66, 0.12]),  V([0.06, 0.16, 0.46], [0, 0.0, 1]),        V([0.42, 0.46, 0.24], [0.62, 0.74, 0.2])],
  },
  /* A BLADE ON THE FOREARM (a Mandalorian's vambrace): the plain keys, but a turning cut that is folded up over the other shoulder */
  fore: {
    spin:     [V([0.16, 0.34, -0.02], [-0.35, 0.5, -0.8]),      V([0.72, 0.02, 0.2], [0.98, 0.0, 0.12]),   V([0.4, -0.05, 0.5], [0.5, -0.1, 0.86])],
  },
  staff: {
    flatR:    [S([0.16, -0.16, 0.44], [0.98, 0.14, 0.1], -1, 0.3),    S([0.2, -0.1, 0.5], [-0.08, 0.0, 1], -1, 0.52),   S([-0.06, -0.22, 0.46], [-0.92, -0.1, 0.38], -1, 0.3)],
    flatL:    [S([-0.16, -0.16, 0.44], [-0.98, 0.14, 0.1], 1, 0.3),   S([-0.2, -0.1, 0.5], [0.08, 0.0, 1], 1, 0.52),    S([0.06, -0.22, 0.46], [0.92, -0.1, 0.38], 1, 0.3)],
    diagR:    [S([0.16, 0.06, 0.42], [0.66, 0.75, 0.0], -1, 0.3),     S([0.2, 0.0, 0.5], [-0.08, 0.05, 1], -1, 0.52),   S([-0.04, -0.28, 0.46], [-0.66, -0.45, 0.6], -1, 0.3)],
    diagL:    [S([-0.16, 0.06, 0.42], [-0.66, 0.75, 0.0], 1, 0.3),    S([-0.2, 0.0, 0.5], [0.08, 0.05, 1], 1, 0.52),    S([0.04, -0.28, 0.46], [0.66, -0.45, 0.6], 1, 0.3)],
    overhead: [S([0.0, 0.26, 0.42], [0, 0.99, -0.1], 1, 0.42),        S([0.0, 0.08, 0.54], [0, 0.12, 1], 1, 0.52),      S([0.0, -0.26, 0.5], [0, -0.45, 0.9], 1, 0.4)],
    riseR:    [S([0.16, -0.36, 0.42], [0.76, -0.62, 0.15], -1, 0.3),  S([0.2, -0.16, 0.5], [-0.08, 0.0, 1], -1, 0.52),  S([-0.04, 0.04, 0.46], [-0.62, 0.72, 0.3], -1, 0.3)],
    riseL:    [S([-0.16, -0.36, 0.42], [-0.76, -0.62, 0.15], 1, 0.3), S([-0.2, -0.16, 0.5], [0.08, 0.0, 1], 1, 0.52),   S([0.04, 0.04, 0.46], [0.62, 0.72, 0.3], 1, 0.3)],
    sweepLo:  [S([0.12, -0.46, 0.42], [0.74, -0.42, 0.5], -1, 0.3),   S([0.16, -0.42, 0.48], [-0.06, -0.34, 0.94], -1, 0.5), S([-0.06, -0.44, 0.46], [-0.86, -0.3, 0.42], -1, 0.3)],
    thrust:   [S([0.22, -0.2, 0.2], [-0.12, 0.05, 1], 1, 0.1),        S([0.14, -0.08, 0.52], [-0.03, 0.02, 1], 1, 0.45), S([0.12, -0.08, 0.56], [-0.03, 0.0, 1], 1, 0.45)],
    spin:     [S([0.26, -0.08, 0.26], [0.42, 0.12, -0.9], -1, 0.55),       S([0.2, -0.14, 0.4], [0.98, 0.0, 0.12], -1, 0.5), S([0.1, -0.16, 0.46], [0.5, -0.08, 0.86], -1, 0.4)],
    slam:     [S([0.0, 0.32, 0.4], [0, 0.95, -0.3], 1, 0.45),         S([0.0, 0.08, 0.54], [0, 0.12, 1], 1, 0.52),      S([0.0, -0.36, 0.48], [0, -0.55, 0.83], 1, 0.4)],
  },
};
function S(mid, dir, end, slide){ return { mid, dir, end, slide }; }
/* a blow with no named cut (a brute's maul, a lancer's pike, a trooper turned to your side), by what it is struck with */
export const PLAIN_CUT = { maul: 'maul', pike: 'diagR', spear: 'diagR', commander: 'diagR', sword: 'diagR', greatsword: 'diagR', saber: 'diagR', staff: 'overhead', disruptor: 'overhead', warspear: 'overhead' };
export const CUT_LAY = {
  back: 0.24,        // s the weapon takes to leave the follow-through for its guard
  off: 0.2,          // s at the least from one side to the other as it is drawn back
  both: [0.14, 0.12],   // m further in and further forward a two-handed cut ends
  meet: 0.5,         // where in the three keys the weapon points straight at whoever it is for
  fore: 0.26,        // m further out the fist goes when the blade is on the forearm
  oneEnd: { disruptor: 0, warspear: 0.5 },   // two-handed arms that strike with one end only, and the share of the slide their grips allow
};
