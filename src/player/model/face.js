// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FACE'S OWN MUSCLES. Blender's Jedi head (tools/blender/jedi_head.py) comes with a jaw, two brows and two upper lids.
// This adds the rest of what a face says things with, as joints of the same kind, worked out from where each point of the
// skin is as the model loads (so the file needs no new export): the corners of the mouth, the two lips, the cheeks, the lower
// lids and the eyes. Whatever lies on the skin (a beard, stubble, scars, tattoos) takes the same share and goes with it.
//   faceWeights   shares a point out to them (model/body.js, as it reads the file)
//   MUSCLES       where each one stands (jedi.js faceJoints makes them)
//   poseFace      puts an expression and a mouth shape on them (model/life.js express)

const EYE = [0.0405, 0.0975, 0.1115];
/* name: [the joint it hangs from, where, in the head's frame (Blender's: x out, y up, z ahead)] ; L is -x */
export const MUSCLES = {};
for (const [s, x] of [['R', 1], ['L', -1]]) Object.assign(MUSCLES, {
  ['eye' + s]: ['head', [EYE[0] * x, EYE[1], EYE[2]]],
  ['low' + s]: ['head', [EYE[0] * x, EYE[1], EYE[2]]],
  ['cor' + s]: ['head', [0.034 * x, 0.004, 0.125]],
  ['chk' + s]: ['head', [0.05 * x, 0.045, 0.12]],
});
MUSCLES.lipU = ['head', [0, 0.013, 0.148]];
MUSCLES.lipD = ['jaw', [0, -0.008, 0.145]];
export const FACE_BONES = ['jaw', 'browL', 'browR', 'lidL', 'lidR', ...Object.keys(MUSCLES)];
export const isFace = n => FACE_BONES.includes(n);

const near = (x, y, z, c, r) => { const d = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return d < 1 ? (1 - d * d) ** 2 : 0; };
const SEAM = 0.0045;   // where the lips meet

/* w: Map of joint name → weight at a point (x, y, z from the head joint), changed in place. piece: the part it is on */
export function faceWeights(piece, x, y, z, w){
  if (/^(iris|glint)[LR]$/.test(piece)){ const s = piece.slice(-1); w.clear(); w.set('eye' + s, 1); return; }
  if (/^(eye|lid|brow)[LR]$/.test(piece) || z < 0.02 || y < -0.09 || y > 0.17) return;
  let skull = w.get('head') || 0, jaw = w.get('jaw') || 0;
  if (skull + jaw < 0.3) return;
  const X = Math.abs(x), s = x >= 0 ? 'R' : 'L';
  /* the parting of the lips closes toward the corners: Blender's jaw carried the whole lower lip down square, so an open
     mouth was a letterbox */
  if (jaw > 0 && y < SEAM && z > 0.09 && X < 0.06){
    const lip = Math.max(0, 1 - ((SEAM - y) / 0.03) ** 2), part = Math.sqrt(Math.max(0, 1 - (X / 0.036) ** 2));
    const keep = 1 - lip * (1 - Math.max(0.42, part));
    skull += jaw * (1 - keep); jaw *= keep;
  } else if (y >= SEAM && z > 0.09 && X < 0.05 && X > 0.018){   // (and the upper lip's end comes down to meet it)
    const k = 0.42 * Math.max(0, Math.min(1, (X - 0.022) / 0.014)) * Math.max(0, 1 - ((y - SEAM) / 0.02) ** 2) * Math.max(0, Math.min(1, (0.05 - X) / 0.012));
    if (k * skull > jaw){ const all = skull + jaw; jaw = k * skull; skull = all - jaw; }
  }
  const take = (n, k, lower) => { if (k < 0.004) return; const a = skull * k, b = jaw * k * (lower ? 1 : 0.999); skull -= a; jaw -= b; w.set(n, (w.get(n) || 0) + a + b); };
  take('cor' + s, 0.9 * near(X, y, z, [0.035, 0.004, 0.125], [0.027, 0.024, 0.05]));
  if (y >= SEAM) take('lipU', 0.85 * near(X, y, z, [0, 0.011, 0.15], [0.034, 0.021, 0.04]));
  else if (jaw > 0) { const k = 0.85 * near(X, y, z, [0, -0.007, 0.148], [0.034, 0.02, 0.04]); const b = jaw * k; jaw -= b; if (b > 0.004) w.set('lipD', b); }
  take('chk' + s, 0.8 * near(X, y, z, [0.052, 0.047, 0.115], [0.036, 0.03, 0.05]));
  if (y < EYE[1] - 0.0015) take('low' + s, near(X, y, z, [EYE[0], EYE[1] - 0.007, 0.13], [0.03, 0.017, 0.035]));
  if (y > EYE[1] + 0.014) take('brow' + s, 0.75 * near(X, y, z, [0.04, 0.128, 0.13], [0.045, 0.026, 0.05]));   // (the skin the brow is on goes with it)
  w.set('head', skull); w.set('jaw', jaw);
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* put it on: U the head's own joints (userData of the hero's head root: jedi.js faceJoints), E the expression
   (data/feelings.js FACE names), m the mouth [open, wide, round, press, bite], gaze { x, y } where the eyes are turned,
   shut 0..1 a blink. Everything is laid from the joint's rest, so nothing builds up */
export function poseFace(U, E, m, gaze, jawBy){
  const M = U.muscles;
  if (!M) return;
  const at = (n, x, y, z) => { const g = M[n], r = g.userData.rest; g.position.set(r.x + x, r.y + y, r.z + z); };
  const [open, wide, round, press, bite] = m, talk = Math.max(open, press, round), jaw = jawBy;
  const pr = Math.max(press, (E.press || 0) * (1 - Math.min(1, talk * 1.5)));
  for (const [s, x] of [['R', 1], ['L', -1]]){
    const smile = (E.smile || 0) * (1 + (E.side || 0) * x * 0.75), up = smile * (smile > 0 ? 0.0125 : 0.0115);
    const out = 0.004 * wide + 0.003 * (E.wide || 0) + 0.0035 * Math.max(0, smile) - 0.0115 * round;
    at('cor' + s, x * out, up - 0.001 * open, 0.006 * round - 0.0025 * Math.max(0, smile));
    at('chk' + s, x * 0.001, 0.0075 * Math.max(0, smile), 0.0035 * Math.max(0, smile));
    M['low' + s].rotation.x = -0.19 * clamp(Math.max(E.low || 0, Math.max(0, smile) * 0.5), 0, 1) + 0.05 * Math.max(0, E.lid || 0);
    M['eye' + s].rotation.set(gaze.y, gaze.x, 0);
  }
  at('lipU', 0, 0.0025 * open - 0.0012 * pr + 0.0015 * Math.max(0, E.smile || 0), 0.0065 * round - 0.002 * pr);
  at('lipD', 0, 0.0035 * bite + 0.0012 * pr + jaw * 0.02 * Math.max(bite, pr), 0.0065 * round - 0.004 * bite - 0.002 * pr);
}

/* THE BLOOD UNDER THE SKIN: how the colour of his face shifts from place to place, as shares of the skin tone he was given, so every
   tone keeps its own (his paint is light and dark alone). The lips redder, the cheeks, the nose and the ears a little warm, the jaw and the hollows of the
   eyes a little cool. (x, y, z) from the head joint, as Blender had it */
const cap = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function flush(x, y, z, out){
  const X = Math.abs(x); let warm = 0, cool = 0, lip = 0;
  if (z > 0.09 && X < 0.036 && y > -0.02 && y < 0.03){   // (the lips' own outline: jedi_head.py face_paint)
    const top = 0.0178 - 0.0016 * (1 - cap(X, 0, 0.005)) - 0.0125 * cap(X, 0.007, 0.033), low = -0.0128 + 0.0165 * cap(X, 0.008, 0.033) ** 1.4;
    lip = (1 - cap(y, top - 0.0006, top + 0.001)) * cap(y, low - 0.001, low + 0.0006) * (1 - cap(X, 0.03, 0.035));
  }
  if (z > 0) warm = Math.max(near(X, y, z, [0.058, 0.05, 0.11], [0.036, 0.034, 0.06]), 0.8 * near(X, y, z, [0, 0.05, 0.165], [0.024, 0.024, 0.04]));
  warm = Math.max(warm, 0.8 * near(X, y, z, [0.105, 0.08, 0], [0.022, 0.05, 0.05]));
  cool = Math.max(0.8 * near(X, y, z, [0.036, 0.082, 0.12], [0.026, 0.014, 0.04]), 0.6 * near(X, y, z, [0.03, -0.035, 0.1], [0.075, 0.032, 0.09]));
  out[0] = 1 + 0.06 * warm - 0.03 * cool + 0.02 * lip; out[1] = 1 - 0.07 * warm - 0.005 * cool - 0.23 * lip; out[2] = 1 - 0.06 * warm + 0.03 * cool - 0.19 * lip;
  return out;
}
