// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A CHILD'S HEAD, out of the grown one (a look's build.child: data/cast.js ROOK). A child is not a small man: against the
   body the head is a good quarter bigger, and in it the eyes are wide, the nose is a button, the cheeks are full and the
   jaw and chin have hardly started. childHead() carries any point of the head Blender modelled (in the head joint's frame,
   the rig at rest) to where a child has it, so the skin, the eyes, the lids and the hair all go together and keep their fit:
   model/body.js fitBody (the hero's body) and enemies/civilian.js (the people a mission saves) both send theirs through it. */

export const CHILD_HEAD = 1.3;   // the whole head, about the neck
export const CHILD_SHOULDERS = 0.84;   // how far out his shoulder joints stand, against a grown one's
const SINK = 0.036;   // ...and how far the head sits down on them (a short neck)
const EYE = [0.0395, 0.0935, 0.1115], CUT = 0.068;   // an eye's middle · the height the lower face shortens from (under the eyes)
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (x, mid, half) => 1 - smooth(half * 0.35, half, Math.abs(x - mid));   // 1 in the middle, nothing past `half`

// v: { x, y, z } in the head joint's frame, moved in place · size: the whole head's scale · sink: how far it sits down ·
// thin: how much narrower the neck is
export function childHead(v, size = CHILD_HEAD, sink = SINK, thin = 0.36){
  let { x, y, z } = v;
  const s = x < 0 ? -1 : 1, front = smooth(0.03, 0.09, z);
  // the nose: half as proud of the face, narrower, its tip up
  const n = bump(x, 0, 0.034) * smooth(0.022, 0.044, y) * (1 - smooth(0.085, 0.112, y)) * smooth(0.112, 0.124, z);
  z -= (z - 0.12) * 0.52 * n; x *= 1 - 0.1 * n; y += 0.005 * n * (1 - smooth(0.05, 0.09, y));
  // the brow: no ridge yet
  z -= 0.007 * front * bump(y, 0.124, 0.03) * (1 - smooth(0.07, 0.1, Math.abs(x)));
  // the eyes: a good quarter bigger, lids and all
  const ex = EYE[0] * s, e = 1 - smooth(0.02, 0.046, Math.hypot(x - ex, (y - EYE[1]) * 1.15, (z - EYE[2]) * 0.4)), big = 1 + 0.3 * e * front;
  x = ex + (x - ex) * big; y = EYE[1] + (y - EYE[1]) * big; z = EYE[2] + (z - EYE[2]) * (1 + 0.2 * e * front);
  // the lower face: shorter, the cheeks out, the jaw in and the chin back
  const low = smooth(CUT, -0.045, y), short = (Math.max(-0.045, Math.min(CUT, y)) - CUT) * -0.17;
  y += short * (1 - smooth(-0.05, -0.1, y));
  x *= 1 + 0.09 * bump(y, 0.05, 0.05) * smooth(0.0, 0.05, z) - 0.13 * low * smooth(-0.02, 0.06, z);
  z += 0.004 * bump(y, 0.045, 0.04) * bump(Math.abs(x), 0.055, 0.04) * front - 0.009 * low * front;
  // the corners of the mouth, up: he starts from nearly smiling
  y += 0.006 * smooth(0.004, 0.028, Math.abs(x)) * (1 - smooth(0.032, 0.062, Math.abs(x))) * bump(y, 0.0142, 0.038) * smooth(0.08, 0.11, z);
  // the skull over it: rounder, a bit more of it
  const top = smooth(0.1, 0.2, y);
  y += (y - 0.1) * 0.05 * top; x *= 1 + 0.045 * top; z *= 1 + 0.03 * top;
  // the neck: thin
  const neck = smooth(-0.02, -0.06, y) * (1 - smooth(0.05, 0.09, z)); x *= 1 - thin * neck; z = -0.015 + (z + 0.015) * (1 - thin * neck);
  v.x = x * size; v.y = (y + 0.04) * size - 0.04 - sink * smooth(-0.09, -0.03, y); v.z = z * size;
  return v;
}

/* and his skin: round cheeks with no line in them yet. Turns a normal (n) on his face, at v in the head joint's frame as
   childHead left it, toward the way a ball would face there, all round the mouth but not on it */
export function childSkin(v, n){
  const x = Math.abs(v.x) / CHILD_HEAD, y = (v.y + SINK + 0.04) / CHILD_HEAD - 0.04, z = v.z / CHILD_HEAD;
  const k = 0.8 * smooth(0.026, 0.04, x) * smooth(0.03, 0.07, z) * (1 - smooth(0.055, 0.075, y)) * smooth(-0.06, -0.035, y);
  if (k <= 0) return n;
  const a = v.x / CHILD_HEAD, b = y - 0.045, c = z - 0.03, l = Math.hypot(a, b, c) || 1;
  n.x += (a / l - n.x) * k; n.y += (b / l - n.y) * k; n.z += (c / l - n.z) * k;
  return n.normalize();
}

/* the same for the people a mission saves (enemies/outfit.js): their head is this one modelled again, its middle CIV_UP over
   and CIV_BACK behind this one's, and their kind sizes it (enemies/civilian.js). The neck stays: it has a seam to meet */
const CIV_UP = 0.0495, CIV_BACK = 0.0055;
export function childFace(v){ v.y -= CIV_UP; v.z += CIV_BACK; childHead(v, 1, 0, 0); v.y += CIV_UP; v.z -= CIV_BACK; return v; }
