// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE RED WALLS OF KESH: the canyons' rock, one land raised from the lines in data/zone-kesh.js instead of a hundred cliffs set side by side.
   rockIn(x, z) says how deep into the rock a spot is, and everything here is read off it, so they can never disagree:
     · THE MESH: up in three cliffs with a ledge between each, the way sandstone goes, to a rim that rises and falls over the land. Its corners
       are drawn onto the foot and lip of every cliff, so an edge runs clean along the canyon and not in steps across the grid;
     · THE COLLISION: rounds of rock laid along the foot from inside, touching it, and plain boxes behind them. Too tall for anyone to climb;
     · THE LENS: a box behind each round, that the camera will neither sit in nor look through (world/camblock.js `wall`).
   Worked out once a visit to the page and kept. */

import * as THREE from 'three';
import { shared } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { bakeArena } from '../ink.js';
import { registerProp } from '../camblock.js';
import { SIZE, noise, rockIn } from '../../data/zone-kesh.js';

const HALF = SIZE / 2, SHELF = [0, 1.3, 4.6, 6.6, 11, 13.4], RISE = [0, 0.38, 0.43, 0.72, 0.78, 1];
/* the rim's height over (x, z): high round the garrison, lower by the sea */
export function rimAt(x, z){ return (30 + noise(x / 64 + 9, z / 64 + 4, 11) * 34) * Math.min(1, 0.62 + Math.max(0, z + 214) / 150) + (noise(x / 13, z / 13, 13) - 0.5) * 7; }
/* the rock's top at (x, z), d metres in */
export function rockY(x, z, d = rockIn(x, z)){
  if (d <= 0) return 0; let i = 1; while (i < SHELF.length && d > SHELF[i]) i++;
  const k = i >= SHELF.length ? 1 + Math.min(0.08, (d - 13.4) * 0.002) : RISE[i - 1] + (RISE[i] - RISE[i - 1]) * (d - SHELF[i - 1]) / (SHELF[i] - SHELF[i - 1]);
  return rimAt(x, z) * k;
}
const slope = (x, z, e = 0.6) => { const a = rockIn(x + e, z) - rockIn(x - e, z), b = rockIn(x, z + e) - rockIn(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; };

// a round's reach, drawn in until it stands no more than a hand's breadth out over open sand (rockIn is no true distance in a corner)
const inside = (x, z, r) => { for (let t = 0; t < 10; t++){ let out = 0; for (let a = 0; a < 12; a++) out = Math.min(out, rockIn(x + Math.cos(a * Math.PI / 6) * r, z + Math.sin(a * Math.PI / 6) * r)); if (out > -OUTCROP) break; r -= Math.max(0.1, (-out - OUTCROP) * 0.6); } return r; };

/* ---------------- the collision ---------------- */
let laid = null;
const OUTCROP = 0.7, NOTCH = 0.5;   // m into the rock: a spot this deep that nothing covers is a hole in the wall
export function keshSolids(){
  if (laid) return laid;
  const step = 1.5, n = Math.round(SIZE / step) + 1, D = new Float32Array(n * n), at = i => -HALF + i * step, rounds = [], boxes = [], T = 200;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) D[j * n + i] = rockIn(at(i), at(j));
  const done = new Uint8Array(n * n), mark = (x, z, r) => { const a = Math.max(0, Math.ceil((x - r + HALF) / step)), b = Math.min(n - 1, Math.floor((x + r + HALF) / step)), c = Math.max(0, Math.ceil((z - r + HALF) / step)), d = Math.min(n - 1, Math.floor((z + r + HALF) / step));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if ((at(i) - x) ** 2 + (at(j) - z) ** 2 <= r * r) done[j * n + i] = 1; };
  // along the foot: from a spot just inside the rock, back into it until it stops getting deeper, and a round that just reaches the foot
  for (const [lo, hi] of [[0.35, 1.3], [1.3, 3]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){
    const k = j * n + i; if (done[k] || D[k] < lo || D[k] > hi) continue;
    let x = at(i), z = at(j), d = D[k]; const [fx, fz] = slope(x, z);
    for (let s = 0; s < 18 && d < 13; s++){ const [gx, gz] = slope(x, z, 1.2), m = d < 4 ? 0.7 : 1.4, nx = x + gx * m, nz = z + gz * m, nd = rockIn(nx, nz); if (nd < d + m * 0.35) break; x = nx; z = nz; d = nd; }
    const r = Math.max(0.5, inside(x, z, d)); rounds.push({ x, z, r, h: T, fx, fz, px: at(i) - fx * D[k], pz: at(j) - fz * D[k] }); mark(x, z, r + 0.25);
  }
  // behind them: whatever is still open, in boxes as wide and as long as they will go
  const c = 2, m = Math.floor((n - 1) / c), full = (i, j) => { let any = false; for (let b = 0; b <= c; b++) for (let a = 0; a <= c; a++){ const k = (j * c + b) * n + i * c + a; if (D[k] < 0.3) return false; if (!done[k]) any = true; } return any ? 2 : 1; }, F = new Uint8Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) F[j * m + i] = +full(i, j);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) if (F[j * m + i] === 2){
    let w = 1, h = 1; while (i + w < m && F[j * m + i + w]) w++;
    for (; j + h < m; h++){ let ok = true; for (let a = 0; a < w && ok; a++) ok = !!F[(j + h) * m + i + a]; if (!ok) break; }
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (F[(j + b) * m + i + a] === 2) F[(j + b) * m + i + a] = 1;
    const s = step * c; boxes.push({ x: -HALF + (i + w / 2) * s, z: -HALF + (j + h / 2) * s, hx: w * s / 2, hz: h * s / 2, h: T, box: true });
  }
  // what they leave between them: a notch a body fits into, looked for on a finer grid and stopped, the deepest first
  const fills = [], f = 0.5, cell = 8, near = new Map(), slot = (i, j) => i * 4096 + j;
  const add = (s, hx, hz) => { for (let i = Math.floor((s.x - hx) / cell); i <= Math.floor((s.x + hx) / cell); i++) for (let j = Math.floor((s.z - hz) / cell); j <= Math.floor((s.z + hz) / cell); j++){ const k = slot(i, j), l = near.get(k); if (l) l.push(s); else near.set(k, [s]); } };
  const held = (x, z) => { const l = near.get(slot(Math.floor(x / cell), Math.floor(z / cell))); return !!l && l.some(s => s.box ? Math.abs(x - s.x) <= s.hx && Math.abs(z - s.z) <= s.hz : (x - s.x) ** 2 + (z - s.z) ** 2 <= s.r * s.r); };
  for (const s of rounds) add(s, s.r, s.r);
  for (const s of boxes) add(s, s.hx, s.hz);
  const notch = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++){
    const k = j * n + i, a = D[k], b = D[k + 1], c2 = D[k + n], e = D[k + n + 1]; if (Math.max(a, b, c2, e) < NOTCH || Math.min(a, b, c2, e) > 5) continue;
    for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++){ const fu = u / 3, fv = v / 3, d = (a * (1 - fu) + b * fu) * (1 - fv) + (c2 * (1 - fu) + e * fu) * fv; if (d < NOTCH) continue; const x = at(i) + u * f, z = at(j) + v * f; if (!held(x, z)) notch.push([d, x, z]); }
  }
  notch.sort((a, b) => b[0] - a[0]);
  for (const [, x, z] of notch){
    if (held(x, z)) continue;
    let px = x, pz = z, r = rockIn(x, z); if (r < NOTCH) continue;
    // (deeper in, a bigger round does the work of several, as long as it still holds this spot)
    for (let i = 0; i < 6; i++){ const [gx, gz] = slope(px, pz, 1.2), nx = px + gx * 0.7, nz = pz + gz * 0.7, d = rockIn(nx, nz); if (d < r + 0.3 || Math.hypot(nx - x, nz - z) > d - 0.4) break; px = nx; pz = nz; r = d; }
    r = Math.max(NOTCH, inside(px, pz, r)); if ((px - x) ** 2 + (pz - z) ** 2 > r * r){ px = x; pz = z; r = Math.max(NOTCH, inside(x, z, rockIn(x, z))); }
    const s = { x: px, z: pz, r, h: T }; fills.push(s); add(s, r, r);
  }
  return laid = { rounds, solids: [...rounds.map(({ x, z, r, h }) => ({ x, z, r, h })), ...boxes, ...fills] };
}

/* ---------------- what is drawn ---------------- */
const EDGE = [0, 4.6, 6.6, 11, 13.4];
function land(step, x0, z0, x1, z1, V){   // one square of it: two lists of loose triangles, the cliffs and what lies flat enough to hold sand
  const cliff = [], ledge = [], ni = Math.round((x1 - x0) / step), nj = Math.round((z1 - z0) / step);
  const tri = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-4) return; (ny / l > 0.8 ? ledge : cliff).push(...a, ...b, ...c); };
  for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++){
    const a = V(x0 + i * step, z0 + j * step), b = V(x0 + (i + 1) * step, z0 + j * step), c = V(x0 + i * step, z0 + (j + 1) * step), d = V(x0 + (i + 1) * step, z0 + (j + 1) * step);
    if (Math.max(a[1], b[1], c[1], d[1]) <= 0) continue;
    if (Math.abs(a[1] - d[1]) < Math.abs(b[1] - c[1])){ tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); }
  }
  return [cliff, ledge];
}
const geo = P => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
let drawn = null, drawnAt = 0;
export function buildKeshWalls(G, pal, ink){
  const step = qualityLevel() === 'low' ? 3.75 : 2.5, OUT = HALF + 60, tile = 75;
  if (!drawn || drawnAt !== step){
    const seen = new Map(), V = (x, z) => {
      const id = Math.round((x + 999) * 8) * 20000 + Math.round((z + 999) * 8); let v = seen.get(id); if (v) return v;
      let d = rockIn(x, z), px = x, pz = z;
      const e = EDGE.find(q => Math.abs(d - q) < step * 0.5);
      if (e !== undefined && d < 15){ const [gx, gz] = slope(x, z), m = Math.max(-step * 0.48, Math.min(step * 0.48, e - d)); px += gx * m; pz += gz * m; d = e; }
      const y = d < 0 ? -1.5 : d === 0 ? -0.05 : rockY(px, pz, Math.max(d, 1.3)); seen.set(id, v = [px, y, pz]); return v; };
    drawn = []; drawnAt = step;
    for (let z = -OUT; z < OUT; z += tile) for (let x = -OUT; x < OUT; x += tile) drawn.push(land(step, x, z, x + tile, z + tile, V));
  }
  const root = new THREE.Group(); root.name = 'kesh-walls'; root.userData.noBake = true; G.add(root);
  const mats = [new THREE.MeshStandardMaterial({ color: pal.rock }), new THREE.MeshStandardMaterial({ color: pal.ledge })];
  for (const t of drawn){
    const g = new THREE.Group(); t.forEach((P, i) => { if (!P.length) return; const m = new THREE.Mesh(geo(P), mats[i]); m.castShadow = m.receiveShadow = true; Object.assign(m.userData, { noLens: true, noSolid: true, dressed: true, noDetail: true }); g.add(m); });
    if (g.children.length){ bakeArena(g, ink); root.add(g); }
  }
  // the lens
  const q = new THREE.BoxGeometry(1, 1, 1), M = new THREE.MeshBasicMaterial();
  for (const s of keshSolids().rounds){
    if (s.r < 1) continue; const b = new THREE.Mesh(q, M), deep = s.r * 1.5, w = Math.min(s.r * 1.9, Math.sqrt(s.r) * 2.9);
    b.position.set(s.px + s.fx * (deep / 2 + 0.25), 30, s.pz + s.fz * (deep / 2 + 0.25)); b.rotation.y = Math.atan2(s.fx, s.fz); b.scale.set(w, 60, deep); b.userData.lensWall = true; b.updateMatrixWorld(true); registerProp(b);
  }
}
