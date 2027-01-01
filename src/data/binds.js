// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BOTH BLADES IN A SABER LOCK: how whoever fights with two sabers (Jar'Kai) closes both of them on the other's blade, for the
// hero in each of the three ways the two hilts can be held, and for a foe. One blade bound on one is data/duel.js lockKinds as
// ever. enemies/bind.js reads it: which hold, and where the blades meet; the arms go there every frame of the struggle
// (enemies/foestance.js, player/anim/bind.js).

/* A HOLD is one fighter's half of a bind:
     main, off    the blade in the weapon hand and the one in the other (off: only with two): where the fist is, and where its elbow
                    points. The blade runs from there through the point where they meet
     free         one blade in one hand: where the other hand is, and its elbow (both hands on the hilt: not used)
     twist, lean  the chest's turn (+ draws the weapon shoulder back) and pitch over the front foot
     at           where the blades meet
   All from the fighter's own feet, in its body's own metres: [ toward the weapon side, up, toward the other ]. Both fighters' weapon hands are
   on the same side of the pair, as in a mirror (enemies/form-poses.js). */
const OUT = [[-0.6, 0.98, -0.26], [-0.3, -0.1, -0.95]];   // (out to its side and a little back, for balance)
const two = (main, off, twist = 0, lean = 0) => ({ main, off, twist, lean });
const one = (at, main, twist = 0, lean = 0, free = OUT) => ({ at, main, off: null, twist, lean, free });
const kinds = (mid, high = mid, low = mid, body = mid) => ({ mid, high, low, body });

/* how far apart they stand, by the kind of bind (data/duel.js lockKinds) */
export const BIND_DIST = { mid: 2.2, high: 2.2, low: 2.2, body: 1.8 };

/* THE SCISSORS — two blades closed on one. The lead blade comes down on it from the shoulder and the other up under it from the
   belt, so the one between them can go neither way. */
export const BIND_PAIR = {
  foe: {
    mid:  two([[0.42, 1.74, 0.6], [0.35, -0.95, 0.1]], [[-0.26, 1.24, 0.62], [-0.45, -0.85, -0.2]], 0.12, 0.04),
    high: two([[0.36, 2.25, 0.6], [0.4, -0.9, 0.2]], [[-0.32, 1.58, 0.56], [-0.45, -0.85, -0.2]], 0.1, 0),
    low:  two([[0.4, 1.53, 0.52], [0.3, -0.95, 0.1]], [[-0.35, 1.15, 0.39], [-0.5, -0.8, -0.2]], 0.12, 0.1),
    body: two([[0.46, 1.85, 0.35], [0.4, -0.9, 0.1]], [[-0.36, 1.43, 0.38], [-0.5, -0.85, -0.2]], 0.12, -0.02),
  },
  'regular/regular': {
    mid:  two([[0.42, 1.86, 0.5], [0.35, -0.95, 0.1]], [[-0.24, 1.27, 0.55], [-0.45, -0.85, -0.2]], 0.12, 0.08),
    high: two([[0.5, 2.25, 0.5], [0.4, -0.9, 0.2]], [[-0.32, 1.7, 0.45], [-0.45, -0.85, -0.2]], 0.1, 0),
    low:  two([[0.4, 1.5, 0.5], [0.3, -0.95, 0.1]], [[-0.45, 1.15, 0.42], [-0.5, -0.8, -0.2]], 0.12, 0.1),
    body: two([[0.5, 1.88, 0.36], [0.4, -0.9, 0.1]], [[-0.42, 1.4, 0.48], [-0.5, -0.85, -0.2]], 0.12, 0.05),
  },
  'regular/reverse': {
    mid:  two([[0.22, 1.35, 0.54], [0.45, -0.85, -0.2]], [[-0.34, 1.9, 0.52], [-0.3, -0.95, 0.2]], 0, 0.06),
    high: two([[0.22, 1.62, 0.52], [0.45, -0.85, -0.2]], [[-0.36, 2.12, 0.46], [-0.3, -0.95, 0.2]], 0, 0),
    low:  two([[0.32, 1.17, 0.42], [0.45, -0.85, -0.3]], [[-0.3, 1.62, 0.52], [-0.3, -0.95, 0.2]], 0, 0.1),
    body: two([[0.28, 1.42, 0.45], [0.45, -0.85, -0.2]], [[-0.4, 1.95, 0.42], [-0.3, -0.95, 0.2]], 0, 0.05),
  },
  'reverse/reverse': {
    mid:  two([[0.26, 1.98, 0.5], [0.3, -0.95, 0.2]], [[-0.4, 1.74, 0.48], [-0.3, -0.95, 0.2]], 0, 0.06),
    high: two([[0.28, 2.18, 0.42], [0.3, -0.95, 0.2]], [[-0.42, 1.98, 0.46], [-0.3, -0.95, 0.2]], 0, 0),
    low:  two([[0.26, 1.66, 0.5], [0.3, -0.95, 0.2]], [[-0.4, 1.58, 0.5], [-0.3, -0.95, 0.1]], 0, 0.1),
    body: two([[0.28, 1.98, 0.42], [0.3, -0.95, 0.2]], [[-0.4, 1.92, 0.42], [-0.3, -0.95, 0.2]], 0, 0.05),
  },
};

/* THE ONE BETWEEN THEM — a single blade stood up in the scissors: the hero's by its grip (staff: the saber staff), a foe's by its
   form's (data/foe-stances.js grip). */
export const BIND_ONE = {
  foe: {
    mid:  one([0, 1.7, 0.78], [[0.04, 1.25, 0.55], [0.6, -0.75, -0.3]], 0.05, 0.06),
    high: one([0, 1.93, 0.72], [[0.05, 1.5, 0.52], [0.6, -0.75, -0.3]], 0.05, 0),
    low:  one([0, 1.15, 0.76], [[0.2, 1.5, 0.47], [0.85, -0.4, -0.3]], 0.05, 0.1),
    body: one([0, 1.72, 0.68], [[0.03, 1.3, 0.56], [0.6, -0.75, -0.3]], 0.05, 0),
  },
  foeOver: {   // (…brought down from over its shoulder, against a pair that hangs)
    mid:  one([0, 1.6, 0.98], [[0.1, 1.95, 0.62], [0.5, -0.85, 0.1]], 0.05, 0.06),
    high: one([0, 1.8, 0.95], [[0.1, 2.1, 0.55], [0.5, -0.85, 0.2]], 0.05, 0),
    low:  one([0, 1.25, 0.98], [[0.13, 1.62, 0.6], [0.6, -0.75, 0]], 0.05, 0.1),
    body: one([0, 1.56, 0.76], [[0.06, 1.88, 0.54], [0.5, -0.85, 0.1]], 0.05, 0),
  },
  foeRev: {
    mid:  one([0, 1.36, 0.74], [[0.17, 1.78, 0.52], [0.9, -0.2, -0.3]], 0, 0.06),
    high: one([0, 1.65, 0.7], [[0.2, 2.05, 0.5], [0.9, -0.2, -0.3]], 0, 0),
    low:  one([0, 1.1, 0.76], [[0.22, 1.5, 0.5], [0.9, -0.3, -0.3]], 0, 0.1),
    body: one([0, 1.5, 0.64], [[0.15, 1.9, 0.48], [0.9, -0.2, -0.3]], 0, 0),
  },
  regular: {
    mid:  one([0, 1.67, 0.76], [[0.04, 1.27, 0.54], [0.6, -0.75, -0.3]], 0.05, 0.08),
    high: one([0, 1.95, 0.72], [[0.05, 1.53, 0.5], [0.6, -0.75, -0.3]], 0.05, 0),
    low:  one([0.02, 1.14, 0.8], [[0.16, 1.45, 0.52], [0.85, -0.4, -0.3]], 0.05, 0.08),
    body: one([0, 1.74, 0.66], [[0.03, 1.3, 0.54], [0.6, -0.75, -0.3]], 0.05, 0.08),
  },
  reverse: {
    mid:  one([0, 1.28, 0.74], [[0.17, 1.7, 0.54], [0.6, -0.75, -0.3]], 0, 0.08),
    high: one([0, 1.55, 0.7], [[0.2, 1.95, 0.52], [0.6, -0.75, -0.3]], 0, 0),
    low:  one([0, 1.16, 0.76], [[0.2, 1.58, 0.54], [0.6, -0.75, -0.3]], 0, 0.1),
    body: one([0, 1.44, 0.62], [[0.15, 1.84, 0.48], [0.6, -0.75, -0.3]], 0, 0.08),
  },
  staff: {
    mid:  one([0.38, 1.78, 0.74], [[0.08, 1.46, 0.58], [0.7, -0.65, -0.2]], 0.1, 0.08),
    high: one([0.36, 2.0, 0.7], [[0.08, 1.66, 0.54], [0.7, -0.65, -0.2]], 0.1, 0),
    low:  one([0, 1.19, 0.76], [[0.31, 1.57, 0.39], [0.7, -0.65, -0.2]], 0.1, 0.1),
    body: one([0.36, 1.82, 0.66], [[0.08, 1.48, 0.54], [0.7, -0.65, -0.2]], 0.1, 0.08),
  },
};

/* TWO AGAINST TWO — no scissors: each blade has its own to hold. The weapon hands' pair meets high (`at`) and the off hands' low (`off`),
   both from the hero's feet. */
export const BIND_BOTH = {
  at: {
    mid:  { at: [0.2, 1.74, 0.93], off: [-0.3, 1.19, 0.93] },
    high: { at: [0.2, 1.95, 0.93], off: [-0.3, 1.42, 0.93] },
    low:  { at: [0.28, 1.52, 0.93], off: [-0.34, 0.97, 0.94] },
    body: { at: [0.22, 1.8, 0.76], off: [-0.32, 1.22, 0.76] },
  },
  'regular/regular': {
    mid:  two([[0.22, 1.4, 0.53], [0.45, -0.85, -0.2]], [[-0.18, 1.47, 0.5], [-0.45, -0.85, -0.2]], 0.05, 0.08),
    high: two([[0.22, 1.6, 0.5], [0.45, -0.85, -0.2]], [[-0.2, 1.68, 0.48], [-0.45, -0.85, -0.2]], 0.05, 0),
    low:  two([[0.16, 1.2, 0.5], [0.45, -0.85, -0.3]], [[-0.24, 1.26, 0.5], [-0.45, -0.85, -0.3]], 0.05, 0.12),
    body: two([[0.22, 1.38, 0.48], [0.45, -0.85, -0.2]], [[-0.2, 1.5, 0.45], [-0.45, -0.85, -0.2]], 0.05, 0.08),
  },
  'regular/reverse': {
    mid:  two([[0.22, 1.4, 0.53], [0.45, -0.85, -0.2]], [[-0.18, 1.58, 0.52], [-0.3, -0.95, 0.1]], 0.05, 0.08),
    high: two([[0.22, 1.6, 0.5], [0.45, -0.85, -0.2]], [[-0.2, 1.8, 0.5], [-0.3, -0.95, 0.1]], 0.05, 0),
    low:  two([[0.16, 1.2, 0.5], [0.45, -0.85, -0.3]], [[-0.24, 1.38, 0.52], [-0.3, -0.95, 0.1]], 0.05, 0.12),
    body: two([[0.22, 1.38, 0.48], [0.45, -0.85, -0.2]], [[-0.2, 1.62, 0.46], [-0.3, -0.95, 0.1]], 0.05, 0.08),
  },
  foe: {
    mid:  two([[0.24, 1.36, 0.55], [0.45, -0.85, -0.2]], [[-0.2, 1.46, 0.5], [-0.45, -0.85, -0.2]], 0.05, 0.06),
    high: two([[0.24, 1.58, 0.52], [0.45, -0.85, -0.2]], [[-0.2, 1.68, 0.48], [-0.45, -0.85, -0.2]], 0.05, 0),
    low:  two([[0.18, 1.18, 0.5], [0.45, -0.85, -0.3]], [[-0.26, 1.24, 0.48], [-0.45, -0.85, -0.3]], 0.05, 0.1),
    body: two([[0.24, 1.36, 0.48], [0.45, -0.85, -0.2]], [[-0.22, 1.48, 0.44], [-0.45, -0.85, -0.2]], 0.05, 0),
  },
  // his lead blade hangs too: its own comes down on that one from the shoulder
  atHang: {
    mid:  { at: [0.34, 1.52, 0.93], off: [-0.32, 1.1, 0.93] },
    high: { at: [0.34, 1.74, 0.93], off: [-0.32, 1.32, 0.93] },
    low:  { at: [0.34, 1.34, 0.93], off: [-0.34, 1.07, 0.92] },
    body: { at: [0.36, 1.55, 0.76], off: [-0.34, 1.12, 0.76] },
  },
  'reverse/reverse': {
    mid:  two([[0.22, 1.92, 0.52], [0.3, -0.95, 0.2]], [[-0.2, 1.5, 0.52], [-0.3, -0.95, 0.1]], 0.05, 0.08),
    high: two([[0.22, 2.1, 0.46], [0.3, -0.95, 0.2]], [[-0.2, 1.7, 0.5], [-0.3, -0.95, 0.1]], 0.05, 0),
    low:  two([[0.22, 1.72, 0.52], [0.3, -0.95, 0.2]], [[-0.2, 1.47, 0.5], [-0.3, -0.95, 0.1]], 0.05, 0.1),
    body: two([[0.24, 1.95, 0.44], [0.3, -0.95, 0.2]], [[-0.2, 1.54, 0.46], [-0.3, -0.95, 0.1]], 0.05, 0.08),
  },
  foeHang: {
    mid:  two([[0.3, 1.86, 0.5], [0.35, -0.95, 0.1]], [[-0.22, 1.4, 0.5], [-0.45, -0.85, -0.2]], 0.05, 0.06),
    high: two([[0.3, 2.08, 0.48], [0.4, -0.9, 0.1]], [[-0.22, 1.6, 0.48], [-0.45, -0.85, -0.2]], 0.05, 0),
    low:  two([[0.3, 1.66, 0.5], [0.35, -0.95, 0]], [[-0.24, 1.28, 0.48], [-0.45, -0.85, -0.3]], 0.05, 0.1),
    body: two([[0.3, 1.9, 0.4], [0.4, -0.9, 0.1]], [[-0.24, 1.42, 0.44], [-0.45, -0.85, -0.2]], 0.05, 0),
  },
};

/* THE STRUGGLE — how far the meeting point goes toward whoever is losing (m, on top of DUEL.lock.press3d.slide) and up with your winning; how
   much of that the fists go too; how it trembles (and in a surge); and how fast the arms are there as the blades bind (per second; all the
   way on after `on` s, and let go over `off`). */
export const BIND_MOVE = { slide: 0.05, rise: 0.05, fists: 0.7, shake: 0.007, surge: 0.012, jolt: 0.3, rate: 20, on: 0.3, off: 0.3 };
