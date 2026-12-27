// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A PIECE OF THE GROUND: what a Jedi tears out of the floor (game/routes/forcepath.js) is the floor he's standing on. Its
// top is the very patch it came from, drawn by the ground's own shader from where it lay (world/ink.js toonGround `chunk`), and
// under that is whatever such a ground lies on: turf over earth and roots, snow over ice, paving over mortar and rubble,
// boards on joists, a deck's plate on its beams and pipes. Three cuts of each, so no two stones in a row match.
//
// The floor's kind and colours come from the world (data/worlds.js `floor`), so a new map needs nothing here.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hullGeo } from './ink.js';

export const CUTS = 3;
const LAID = { deck: 1, parquet: 1 };   // (cut along their own lines, so turned by quarters only)
const spin = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
/* which cut a stone from (x, z) is, and how it's turned: the same on every screen */
export function cutAt(x, z, kind){
  const a = spin(Math.round(x * 10), Math.round(z * 10)), b = spin(Math.round(z * 10) + 5, Math.round(x * 10));
  return { cut: Math.floor(a * CUTS) % CUTS, yaw: LAID[kind] ? Math.floor(b * 4) * Math.PI / 2 : b * Math.PI * 2 };
}

const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000;
const hex = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/* what's under each kind of ground, from the top down: [depth, how far in, colour] */
function strata(f){
  const b = f.base, dark = (k) => hex(b, k);
  switch (f.kind){
    case 'grass': return [[0.1, 1, mix(f.line || b, 0x4a6420, 0.4)], [0.36, 0.97, mix(0x5e4028, b, 0.12)], [0.72, 0.82, mix(0x432c20, b, 0.08)], [1.06, 0.5, hex(0x4c4744)]];
    case 'sand': return [[0.14, 1, dark(0.8)], [0.36, 0.95, dark(0.58)], [0.72, 0.8, mix(dark(0.42), 0x6a3c2a, 0.35)], [1.04, 0.48, dark(0.3)]];
    case 'snow': return [[0.26, 1, mix(b, 0xdfeaff, 0.45)], [0.46, 0.93, mix(b, 0x5a9cd0, 0.5)], [0.78, 0.8, mix(dark(0.4), 0x33485e, 0.5)], [1.08, 0.48, mix(dark(0.22), 0x2c2a30, 0.5)]];
    case 'ice': return [[0.2, 1, mix(b, 0xc8ecff, 0.4)], [0.5, 0.92, mix(b, 0x4aa0d4, 0.6)], [0.84, 0.72, mix(b, 0x246a9c, 0.7)], [1.14, 0.4, mix(b, 0x123f66, 0.8)]];
    case 'salt': return [[0.16, 1, mix(f.hi || b, 0xffffff, 0.2)], [0.4, 0.95, dark(0.7)], [0.74, 0.8, hex(f.line || b, 0.75)], [1.06, 0.48, hex(f.line || b, 0.45)]];
    case 'ash': case 'basalt': return [[0.16, 1, dark(0.7)], [0.4, 0.96, dark(0.45)], [0.76, 0.82, dark(0.3)], [1.1, 0.5, dark(0.2)]];
    default: return [[0.2, 1, dark(0.74)], [0.28, 0.94, dark(0.3)], [0.68, 0.84, mix(dark(0.36), 0x57483c, 0.5)], [1.02, 0.5, mix(dark(0.24), 0x3c322c, 0.5)]];   // (paving, its mortar, and the rubble it was laid on)
  }
}

/* one cut. H: half the stone's square (data/routes.js PATH.half) */
function cutGeo(f, H, seed){
  const R = rng(seed * 7919 + 13), pos = [], skin = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const n = V(), u = V(), v = V(), mid = V(0, -0.5, 0);
  // a face, turned to look out from `c`. w: 1 and over it's the ground itself, under that it's in colour; what's past 1 (or past 0) is how much of the Force's light it takes
  const tri = (a, b, d, col, w, c = mid) => {
    n.crossVectors(u.subVectors(b, a), v.subVectors(d, a));
    const flip = n.dot(u.copy(a).add(b).add(d).multiplyScalar(1 / 3).sub(c)) < 0, ws = Array.isArray(w) ? w : [w, w, w];
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]){ const q = [a, b, d][i]; pos.push(q.x, q.y, q.z); skin.push(col ? col.r : 0, col ? col.g : 0, col ? col.b : 0, ws[i]); }
  };
  const tint = (col, by = 0.22) => col.clone().multiplyScalar(1 - by / 2 + R() * by);
  // a block: a box of half sizes (a, b, d) at (x, y, z), turned
  const block = (x, y, z, a, b, d, col, turn = 0, w = 0.06, tilt = 0) => {
    const g = new THREE.BoxGeometry(a * 2, b * 2, d * 2).toNonIndexed().rotateX(tilt).rotateY(turn).translate(x, y, z), p = g.attributes.position, c = V(x, y, z);
    for (let i = 0; i < p.count; i += 6){ const t = tint(col, 0.16); for (const k of [0, 3]) tri(V().fromBufferAttribute(p, i + k), V().fromBufferAttribute(p, i + k + 1), V().fromBufferAttribute(p, i + k + 2), t, w, c); }
  };
  const lump = (x, y, z, r, col, w = 0.12) => { const g = new THREE.OctahedronGeometry(r, 0).toNonIndexed().rotateX(x * 3).rotateZ(z * 2), p = g.attributes.position, c = V(x, y, z); for (let i = 0; i < p.count; i += 3) tri(V().fromBufferAttribute(p, i).add(c), V().fromBufferAttribute(p, i + 1).add(c), V().fromBufferAttribute(p, i + 2).add(c), tint(col), w, c); };
  // something that hangs: a root, a cable
  const strand = (x, y, z, len, r, col) => { let a = V(x, y, z), k = R() * 6; for (let i = 0; i < 3; i++){ const b = V(a.x + Math.cos(k) * 0.09, a.y - len / 3, a.z + Math.sin(k) * 0.09), s = r * (1 - i * 0.28); for (const [dx, dz] of [[s, 0], [0, s]]){ const p = V(a.x - dx, a.y, a.z - dz), q = V(a.x + dx, a.y, a.z + dz); for (const o of [-1, 1]) tri(p, q, b, col, 0.1, V((a.x + b.x) / 2 + dz * o * 9, b.y, (a.z + b.z) / 2 + dx * o * 9)); } a = b; k += R() * 2; } };
  let edge = [], inked = 0;   // the outline, for the hole it leaves · how much of it takes an ink line (0: all of it)

  if (f.kind === 'deck'){
    const plate = hex(f.base, 0.72), beam = hex(f.base, 0.4), dark = hex(f.base, 0.24), bright = hex(f.stripe || 0x8a9098, 0.8);
    // torn along two sides, cut clean along the other two
    const side = [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]], torn = [seed % 4, (seed + 1 + seed % 2) % 4];
    side.forEach(([x, z, dx, dz], s) => { for (let i = 0; i < 5; i++){ const t = i / 5 * 2 * H * 1.06, bite = torn.includes(s) && i ? (i % 2 ? 0.05 + R() * 0.12 : -0.06 - R() * 0.12) : 0; edge.push(V(x * H * 1.06 + dx * t + dz * -bite, torn.includes(s) && i ? -R() * 0.1 : 0, z * H * 1.06 + dz * t + dx * bite)); } });
    const N = edge.length, inn = edge.map(p => V(p.x * 0.86, 0, p.z * 0.86));
    for (let i = 0; i < N; i++){
      const j = (i + 1) % N, a = edge[i], b = edge[j], la = a.clone().setY(a.y - 0.13), lb = b.clone().setY(b.y - 0.13);
      tri(V(), inn[i], inn[j], null, 1); tri(inn[i], edge[i], edge[j], null, [1, 1.9, 1.9]); tri(inn[i], edge[j], inn[j], null, [1, 1.9, 1]);
      const c = tint(plate); tri(a, b, la, c, 0.12); tri(b, lb, la, c, 0.12); tri(la, lb, V(0, -0.13, 0), dark, 0.05, V(0, 1, 0));
    }
    for (const x of [-0.6, 0.6]){ const l = H * (0.9 + R() * 0.16), o = (R() - 0.5) * 0.2; block(x * H, -0.33, o, 0.05, 0.2, l, beam, 0, 0.12); block(x * H, -0.54, o, 0.15, 0.035, l, beam, 0, 0.2); }
    for (const z of [-0.62, 0.05, 0.66]) block((R() - 0.5) * 0.2, -0.27, z * H, H * (0.82 + R() * 0.24), 0.11, 0.06, beam, 0, 0.1);
    block(0.12 * H, -0.44, 0.1, 0.11, 0.11, H * (1.02 + R() * 0.2), bright, 0, 0.1); block(-0.2 * H, -0.42, -0.12, 0.07, 0.07, H * (0.9 + R() * 0.2), plate, 0, 0.1, 0.05);
    block(-0.05, -0.62, (R() - 0.5) * 0.7, 0.3, 0.12, 0.22, dark, 0, 0.12);
    for (let i = 0; i < 5; i++) strand((R() - 0.5) * H * 1.3, -0.45, (R() - 0.5) * H * 1.5, 0.5 + R() * 0.6, 0.035, i % 2 ? dark : bright);
  } else if (f.kind === 'parquet'){
    const wood = hex(f.base, 0.8), joist = hex(f.base, 0.42), W = H * 2.08 / 7, far = [], near = [];
    for (let i = 0; i < 7; i++){
      const z0 = -H * 1.04 + i * W, z1 = z0 + W, a = -H * (0.88 + R() * 0.34), b = H * (0.88 + R() * 0.34), j = R() * 0.05, y = -R() * 0.03, c = tint(wood), at = V((a + b) / 2, y - 0.05, (z0 + z1) / 2);
      const top = [V(a, y, z0), V(a - j, y, z1), V(b + j, y, z1), V(b, y, z0)], low = top.map(p => p.clone().setY(y - 0.1));
      tri(top[0], top[1], top[2], null, [1.8, 1.8, 1.8].map(k => i % 6 ? 1 : k), at); tri(top[0], top[2], top[3], null, i % 6 ? 1 : 1.5, at);
      for (let k = 0; k < 4; k++){ const q = (k + 1) % 4, w = k % 2 ? 0.03 : 0.14; tri(top[k], top[q], low[k], c, w, at); tri(top[q], low[q], low[k], c, w, at); }
      tri(low[0], low[1], low[2], joist, 0.05, at); tri(low[0], low[2], low[3], joist, 0.05, at);
      near.push(V(a, 0, z0), V(a, 0, z1)); far.push(V(b, 0, z0), V(b, 0, z1));
    }
    edge = [...near.reverse(), ...far];
    for (const x of [-0.62, 0.02, 0.64]) block(x * H, -0.24, (R() - 0.5) * 0.16, 0.09, 0.14, H * (0.92 + R() * 0.2), joist, 0, 0.14);
    const earth = mix(hex(f.base, 0.3), 0x4a4440, 0.5);
    for (let i = 0; i < 9; i++) lump((R() - 0.5) * H * 1.2, -0.42 - R() * 0.4, (R() - 0.5) * H * 1.2, 0.16 + R() * 0.2, earth);
  } else {
    const laid = f.kind === 'flagstone' || !strataKinds.has(f.kind), L = strata(f), N = laid ? 10 : 14;
    const ang = Array.from({ length: N }, (_, i) => (i + (R() - 0.5) * 0.55) / N * Math.PI * 2), rad = ang.map(() => H * (laid ? 1.08 + R() * 0.24 : 1.04 + R() * 0.28));
    const ring = (y, k, jy, jr) => ang.map((a, i) => { const r = rad[i] * k * (1 + (R() - 0.5) * jr); return V(Math.cos(a) * r, y + (R() - 0.5) * jy, Math.sin(a) * r); });
    edge = ang.map((a, i) => V(Math.cos(a) * rad[i], -(laid ? 0.015 : 0.03) - (R() < 0.3 ? 0.07 : 0) * (laid ? 1.3 : 1), Math.sin(a) * rad[i]));   // (a corner or two gone from the rim)
    const inn = edge.map(p => V(p.x * (laid ? 0.93 : 0.85), 0, p.z * (laid ? 0.93 : 0.85)));
    const down = [edge, ...L.map(([d, k], i) => ring(-d, k * (i > 1 ? 1.08 : 1), [0.05, 0.16, 0.3, 0.42][i], [0.05, 0.2, 0.42, 0.7][i]))], tip = V((R() - 0.5) * 0.4, -L[3][0] - 0.22, (R() - 0.5) * 0.4), glow = [0, 0.05, 0.02, 0];
    for (let i = 0; i < N; i++){
      const j = (i + 1) % N;
      tri(V(), inn[i], inn[j], null, 1); tri(inn[i], edge[i], edge[j], null, [1, 1.9, 1.9]); tri(inn[i], edge[j], inn[j], null, [1, 1.9, 1]);
      for (let q = 0; q < 4; q++){
        const A = down[q], B = down[q + 1], c = tint(L[q][2]), lit = f.glow && q >= 2 && R() < 0.3, d = lit ? hex(f.glow, 2.4) : tint(L[q][2]);
        tri(A[i], A[j], B[i], c, glow[q]); tri(A[j], B[j], B[i], d, glow[q]);
      }
      tri(down[4][i], down[4][j], tip, tint(L[3][2]), 0.06);
    }
    const bits = laid ? L[0][2] : f.kind === 'grass' ? hex(0x7a746c) : L[3][2];
    // what's stuck in the side of it, and what's coming away underneath
    for (let i = 0; i < 10; i++){ const a = (i + R()) * 0.628, r = H * (0.7 + R() * 0.2), y = -0.45 - R() * 0.32; if (laid) block(Math.cos(a) * r, y, Math.sin(a) * r, 0.13 + R() * 0.1, 0.08 + R() * 0.05, 0.12 + R() * 0.08, hex('#' + bits.getHexString(), 0.8), a + R(), 0.16, R() * 0.6 - 0.3); else lump(Math.cos(a) * r, y, Math.sin(a) * r, 0.11 + R() * 0.15, bits, 0.05); }
    for (let i = 0; i < 4; i++) lump((R() - 0.5) * 1.3, -1.25 - R() * 0.5, (R() - 0.5) * 1.3, 0.08 + R() * 0.1, L[2][2]);
    if (f.kind === 'grass'){
      for (let i = 0; i < 9; i++){ const a = R() * 6.28, r = H * (0.5 + R() * 0.36); strand(Math.cos(a) * r, -0.6, Math.sin(a) * r, 0.4 + R() * 0.7, 0.028, hex(0x8a6a48)); }
      inked = pos.length;
      for (let i = 0; i < 26; i++){   // the turf along its rim (too fine for one)
        const k = Math.floor(R() * N), t = R(), a = edge[k], b = edge[(k + 1) % N], x = (a.x + (b.x - a.x) * t) * 0.95, z = (a.z + (b.z - a.z) * t) * 0.95, h = 0.1 + R() * 0.16, q = Math.atan2(z, x), c = tint(hex(R() < 0.5 ? f.base : f.hi || f.base), 0.3);
        const p0 = V(x - Math.sin(q) * 0.05, -0.05, z + Math.cos(q) * 0.05), p1 = V(x + Math.sin(q) * 0.05, -0.05, z - Math.cos(q) * 0.05), tp = V(x + Math.cos(q) * 0.1, h, z + Math.sin(q) * 0.1);
        for (const o of [-1, 1]) tri(p0, p1, tp, c, 0, V(x + Math.cos(q) * o * 3, 0, z + Math.sin(q) * o * 3));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(skin, 4));
  g.computeVertexNormals();
  let line = g;
  if (inked){ line = new THREE.BufferGeometry(); line.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(0, inked), 3)); }
  return { body: g, hull: hullGeo(line), edge: edge.map(p => [p.x, p.z]) };
}
const strataKinds = new Set(['grass', 'sand', 'snow', 'ice', 'salt', 'ash', 'basalt']);

/* flat on the floor, from an outline: thin wedges running out of it. */
function wedges(edge, seed, out, w = 0.034){
  const R = rng(seed * 331 + 5), pos = [];
  for (let i = 0; i < edge.length; i += 1 + Math.floor(R() * 2)){
    let [x, z] = edge[i], a = Math.atan2(z, x) + (R() - 0.5) * 0.7, k = w * (0.7 + R() * 0.6);
    for (let q = 0; q < 2; q++){ const l = out * (0.35 + R() * 0.5), X = x + Math.cos(a) * l, Z = z + Math.sin(a) * l, s = q ? 0 : k * 0.55, nx = -Math.sin(a), nz = Math.cos(a);
      pos.push(x + nx * k, 0, z + nz * k, X + nx * s, 0, Z + nz * s, x - nx * k, 0, z - nz * k); if (!q) pos.push(X + nx * s, 0, Z + nz * s, X - nx * s, 0, Z - nz * s, x - nx * k, 0, z - nz * k);
      x = X; z = Z; k = s; a += (R() - 0.5) * 1.1; }
  }
  return pos;
}
const flat = (pos) => {   // (every face turned up)
  for (let i = 0; i < pos.length; i += 9) if ((pos[i + 5] - pos[i + 2]) * (pos[i + 6] - pos[i]) - (pos[i + 3] - pos[i]) * (pos[i + 8] - pos[i + 2]) < 0) for (const k of [0, 2]){ const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
};
/* the hole one leaves, and the cracks that ran out from it */
function holeGeo(f, edge, seed){
  const pos = [], col = [], R = rng(seed * 53 + 1), k = edge.map(() => 0.66 + R() * 0.14), wall = strata(f)[1][2];
  const add = (c, ...p) => { pos.push(...p); for (let i = 0; i < p.length / 3; i++) col.push(c * wall.r, c * wall.g, c * wall.b); };
  edge.forEach(([x, z], i) => {   // its wall, going down into the dark
    const j = (i + 1) % edge.length, [X, Z] = edge[j], a = 1.04, c = 0.28 + R() * 0.2;
    add(0.03, 0, 0, 0, x * k[i], 0, z * k[i], X * k[j], 0, Z * k[j]);
    add(c, x * a, 0, z * a, X * a, 0, Z * a, x * k[i], 0, z * k[i]); add(c * 0.8, X * a, 0, Z * a, X * k[j], 0, Z * k[j], x * k[i], 0, z * k[i]);
  });
  add(0.08, ...wedges(edge, seed, 0.5, 0.05));
  const g = flat(pos); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/* ground that's cracked and ready to come: the outline alone, broken here and there, and the cracks */
function crackGeo(edge, seed){
  const R = rng(seed * 97 + 3), pos = [];
  edge.forEach(([x, z], i) => {
    const [X, Z] = edge[(i + 1) % edge.length], a = 1 - 0.02 - R() * 0.035, b = 1 - 0.02 - R() * 0.035;
    pos.push(x, 0, z, X, 0, Z, x * a, 0, z * a, X, 0, Z, X * b, 0, Z * b, x * a, 0, z * a);
  });
  // two or three run in across it as well
  const inner = edge.filter((_, i) => i % 4 === seed % 4).map(([x, z]) => [x, z]);
  for (const [x, z] of inner){ const t = 0.35 + R() * 0.4, k = 0.035, l = Math.hypot(x, z), nx = -z / l * k, nz = x / l * k, mx = x * 0.62 + nx * 3, mz = z * 0.62 + nz * 3; pos.push(x + nx, 0, z + nz, mx, 0, mz, x - nx, 0, z - nz, mx + nx, 0, mz + nz, x * t * 0.5, 0, z * t * 0.5, mx - nx, 0, mz - nz); }
  return flat([...pos, ...wedges(edge, seed, 0.6)]);
}

const cache = new Map();
/* every cut of ground `f` (data/worlds.js floor): [{ body, hull, hole, crack }]. Kept, never thrown away with a map */
export function cutsOf(f, H){
  const id = [f.kind, f.base, f.hi, f.line, f.stripe, f.glow, H].join('|');
  if (!cache.has(id)) cache.set(id, Array.from({ length: CUTS }, (_, i) => { const c = cutGeo(f, H, i + 1); return { body: c.body, hull: c.hull, hole: holeGeo(f, c.edge, i + 1), crack: crackGeo(c.edge, i + 1) }; }));
  return cache.get(id);
}
/* the marks on a map where the ground is ready to come up: one mesh. at: [[x, z], …] */
export function cracksAt(f, H, at){
  const cuts = cutsOf(f, H);
  return mergeGeometries(at.map(([x, z]) => { const c = cutAt(x, z, f.kind); return cuts[c.cut].crack.clone().rotateY(c.yaw).translate(x, 0, z); }));
}
/* the colour of what flies up when it breaks */
export const dustOf = (f) => mix(f.kind === 'grass' ? 0x7a6248 : f.base, 0xb4aca0, 0.3).getHex();
