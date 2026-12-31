// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BODY'S SHAPE, for whatever must not sink into it: one set of rounded solids over the whole figure (head, neck, chest, ribs,
   waist, hips, and each upper arm, forearm, hand, thigh, shin and foot), measured off the very meshes he is drawn with, build
   and outfit included. So a new outfit or a reshaped body needs no numbers here.

   A limb is a cone from joint to joint, rounded at both ends. The trunk is a stack of rounded bars lying across it, as wide
   and as deep as he is at that height. Everything is [jointA, jointB, radius at A, radius at B], which is what cloth.js
   and hair.js push things out of. A pouch or a holster on one side doesn't swell the limb: the radius is the middle
   one of those found round it. */

import * as THREE from 'three';
import { BODY } from './body.js';

const RINGS = 4, WAYS = 8, SLICES = 5;   // stretches along a limb, directions round it; the trunk's bars, hips to shoulders
const plain = n => n.replace(/[.\s]/g, '');
// the joints that carry each part, the helpers among them (body.js HELPERS)
const partOf = name => {
  const m = /^(arm|leg)([LR])(.*)$/.exec(plain(name));
  if (!m) return /^(hips|torso|chest)$/.test(plain(name)) ? 'trunk' : 'head';
  const j = m[3];
  if (m[1] === 'arm') return (/^(sh|up\d|shm)$/.test(j) ? 'upper' : /^(el|elm|tw\d)$/.test(j) ? 'fore' : 'hand') + m[2];
  return (/^(hip|hpm)$/.test(j) ? 'thigh' : /^(knee|knm)$/.test(j) ? 'shin' : 'foot') + m[2];
};
const SPAN = { upper: ['arm', 'sh', 'el'], fore: ['arm', 'el', 'wr'], thigh: ['leg', 'hip', 'knee'], shin: ['leg', 'knee', 'ank'] };
const LIMBS = Object.keys(SPAN).flatMap(p => ['L', 'R'].map(s => p + s));
const span = part => { const [k, a, b] = SPAN[part.slice(0, -1)], s = part.slice(-1); return [k + s, a, b]; };

// what one mesh says of each part: the furthest it stands out in each cell, once per fitted mesh (body.js keeps those)
const READ = new WeakMap();
export function read(geo, weigh){
  if (READ.has(geo)) return READ.get(geo);
  const { joints, rest } = BODY.data, parts = joints.map(partOf), at = n => rest[joints.findIndex(j => plain(j) === n)];
  const lines = Object.fromEntries(LIMBS.map(p => { const [k, a, b] = span(p), A = at(k + a), B = at(k + b), d = B.clone().sub(A), len = d.length(); return [p, { A, d: d.divideScalar(len), len }]; }));
  const lo = at('hips').y, hi = at('armLsh').y, cells = Object.fromEntries(LIMBS.map(p => [p, new Float32Array(RINGS * WAYS)]));
  const trunk = Array.from({ length: SLICES }, () => ({ x: 0, front: 0, back: 0 })), P = geo.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(), share = {};
  for (let i = 0; i < P.count; i++){
    v.fromBufferAttribute(P, i);
    for (const k in share) share[k] = 0;
    for (const [j, w] of weigh(v.x, v.y, v.z)) share[parts[j]] = (share[parts[j]] || 0) + w;
    let part = null; for (const k in share) if (share[k] > 0.6) part = k;
    if (!part) continue;
    if (part === 'trunk'){
      const s = Math.round((v.y - lo) / (hi - lo) * (SLICES - 1)); if (s < 0 || s >= SLICES) continue;
      const T = trunk[s]; T.x = Math.max(T.x, Math.abs(v.x));
      if (Math.abs(v.x) < 0.09){ T.front = Math.max(T.front, v.z); T.back = Math.max(T.back, -v.z); }
    } else if (cells[part]){
      const L = lines[part], t = q.copy(v).sub(L.A).dot(L.d), ring = Math.floor(t / L.len * RINGS); if (ring < 0 || ring >= RINGS) continue;
      q.addScaledVector(L.d, -t);
      const c = ring * WAYS + Math.floor((Math.atan2(q.x, q.z) / Math.PI + 1) / 2 * WAYS) % WAYS; cells[part][c] = Math.max(cells[part][c], q.length());
    }
  }
  const out = { cells, trunk, lo, hi }; READ.set(geo, out); return out;
}

/* R: the rig. meshes: [{ geo, weigh, hung }] he is drawn with (body.js fitBody; hung: belt gear, which doesn't widen the trunk). group(parent, at): makes a joint to measure from.
   Returns { name: [jointA, jointB, rA, rB] } */
export function bodyShape(R, meshes, group){
  const reads = meshes.map(m => read(m.geo, m.weigh)), shape = {};
  if (!reads.length) return null;
  for (const p of LIMBS){
    // the middle radius of each ring, and the straight taper that fits them best
    const r = Array.from({ length: RINGS }, (_, g) => { const a = Array.from({ length: WAYS }, (_, w) => Math.max(...reads.map(m => m.cells[p][g * WAYS + w]))).filter(x => x > 0).sort((a, b) => a - b); return a.length ? a[a.length >> 1] : 0; });
    const got = r.map((x, g) => [(g + 0.5) / RINGS, x]).filter(([, x]) => x > 0); if (!got.length) continue;
    const mt = got.reduce((s, [t]) => s + t, 0) / got.length, mr = got.reduce((s, [, x]) => s + x, 0) / got.length;
    const k = got.reduce((s, [t, x]) => s + (t - mt) * (x - mr), 0) / (got.reduce((s, [t]) => s + (t - mt) ** 2, 0) || 1);
    const [j, a, b] = span(p); shape[p] = [R[j][a], R[j][b], Math.max(0.03, mr - k * mt), Math.max(0.03, mr + k * (1 - mt))];
  }
  for (const s of ['L', 'R']){
    const wr = R['arm' + s].wr, ank = R['leg' + s].ank;
    shape['hand' + s] = [wr, group(wr, [0, -0.13, 0.01]), 0.045, 0.045];
    shape['foot' + s] = [group(ank, [0, -0.045, -0.03]), group(ank, [0, -0.06, 0.13]), 0.055, 0.05];
  }
  const trunks = reads.filter((_, i) => !meshes[i].hung), { lo, hi } = reads[0], names = ['hips', 'waist', 'ribs', 'chest', 'shoulders'], base = R.hips.position.y;
  names.forEach((n, s) => {
    const T = trunks.reduce((a, m) => { const b = m.trunk[s]; return { x: Math.max(a.x, b.x), front: Math.max(a.front, b.front), back: Math.max(a.back, b.back) }; }, { x: 0, front: 0, back: 0 });
    if (!T.x) return;
    const y = lo + (hi - lo) * s / (SLICES - 1) - base, chestY = R.torso.position.y + R.chest.position.y, onto = y < R.torso.position.y ? [R.hips, 0] : y < chestY ? [R.torso, R.torso.position.y] : [R.chest, chestY];
    const r = (T.front + T.back) / 2, x = Math.max(0.005, T.x - r), z = (T.front - T.back) / 2;
    shape[n] = [group(onto[0], [-x, y - onto[1], z]), group(onto[0], [x, y - onto[1], z]), r, r];
  });
  shape.neck = [R.chest, R.head, 0.06, 0.06]; shape.neck[0] = group(R.chest, [0, R.armL.sh.position.y, 0]);
  shape.head = [group(R.head, [0, 0.09, 0.01]), group(R.head, [0, 0.16, 0]), 0.105, 0.105];
  return shape;
}

/* what a cloth is kept out of: the capsules its own piece was cut to, with his legs never thinner there than they are, then
   whatever of him those leave out (arms, hands, feet, hips). The legs stay first (cloth.js `wrap`), and the arms come
   before the trunk, so a cloth pressed between the two goes to the outside of him.
   A leg cut from a joint of its own says so with a fifth entry, true, and keeps the size it was cut to. arms: false for a narrow strip in front of him, which two hands on a hilt would crumple */
const SKIN = 0.012;
export function offBody(capsules, shape, bare = false, arms = true){
  if (!shape || bare) return capsules;
  const legs = new Map(['thighL', 'thighR', 'shinL', 'shinR'].filter(n => shape[n]).map(n => [shape[n][0], shape[n]]));
  const cut = capsules.map(c => { const S = legs.get(c[0]); return S && c[1] === S[1] ? [c[0], c[1], Math.max(c[2], S[2] + SKIN), Math.max(c[3] ?? c[2], S[3] + SKIN)] : c; });
  let n = 0; while (n < cut.length && (cut[n][4] || legs.has(cut[n][0]))) n++;
  const rest = ['footL', 'footR', 'upperL', 'upperR', 'foreL', 'foreR', 'handL', 'handR', 'hips'].filter(p => shape[p] && (arms || !/^(upper|fore|hand)/.test(p))).map(p => { const [a, b, r, q] = shape[p]; return [a, b, r + SKIN, q + SKIN]; });
  return [...cut.slice(0, n), ...rest, ...cut.slice(n)];
}
