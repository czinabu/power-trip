// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NAME IN THE LEDGER's own plan (data/recuts.js; the world is the pens on Tessaril): in by a zigzag, and out by it.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { hazardZones, solids, shared } from '../../../state.js';
import { spawnBarrel } from '../../hazards.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THE THREE YARDS (half-size 36). Two prison walls cut the yard in three, and the gates stand at opposite ends, so the only
   way in is a zigzag past everyone:
     · the FRONT YARD (z 14…36): the pad, rocks and crates to go between;
     · WALL ONE (z 14): its gate in the east (x 20…30), and a slit in the west (x −14…−10) one body wide;
     · the ROW (z −8…14): a straight walk between two rows of low empty pens; the row's LOCK at its west end;
     · WALL TWO (z −8): its gate in the west (x −30…−20), and a slit in the east (x 8…12);
     · the CELL YARD (z −36…−8): four towers of cells along the back, Tavi's the third. */
export function buildLedgerYards(L){
  const pal = L.pal || {}, S = CUT_SPOTS.ledger;
  const rock = mat(pal.rock ?? 0x3a3c44, 0.9, 0.05, { flatShading: true }), rockD = mat(pal.rockD ?? 0x2a2c34, 0.9, 0.05, { flatShading: true });
  const wall = mat(pal.wall ?? 0x4a4e58, 0.7, 0.35), wallD = mat(pal.wallD ?? 0x2e3138, 0.75, 0.35), stripe = mat(pal.stripe ?? 0xb83a2a, 0.6), crate = mat(pal.crate ?? 0x5a5448);
  crate.userData.dressSet = 'cargo';
  const red = glow(pal.red ?? 0xff3a2a), lamp = glow(pal.lamp ?? 0xffe0b0), guide = glow(pal.guide ?? 0x7ad8ff), cell = glow(pal.cell ?? 0xffc890);
  const { K, R, F, group } = recutKit(L, 173), kids = group.children;
  const at = shared.anchors = { crags: [], walls: [], towers: [], posts: [], lintel: null, stacks: [], poles: [], pylons: [], way: S.out };
  const WH = 11, [W1, W2] = S.walls;

  // ---- the two WALLS, a gate in each at opposite ends, and a slit ----
  const run = (x0, x1, z) => {
    const cx = (x0 + x1) / 2, hx = (x1 - x0) / 2, n0 = kids.length;
    K.box(cx, z, hx, 0.9, WH, wall); K.deco(new THREE.BoxGeometry(hx * 2, 0.6, 2.4), wallD, cx, WH + 0.3, z);
    solids.push({ x: cx, z, hx, hz: 1.2, y0: WH, h: WH + 0.6, box: true });
    at.walls.push({ x: cx, z, hx, h: WH, parts: kids.slice(n0) });
  };
  run(-37.5, -14, W1); run(-10, 20, W1); run(30, 37.5, W1);
  run(-37.5, -30, W2); run(-20, 8, W2); run(12, 37.5, W2);
  for (const [x0, x1, z, name] of [[20, 30, W1, 'YARD TWO'], [-30, -20, W2, 'CELLS']]){
    for (const x of [x0 - 0.2, x1 + 0.2]) at.posts.push(K.box(x, z, 0.8, 1.4, WH + 3.5, wallD));
    const cx = (x0 + x1) / 2, hx = (x1 - x0) / 2 + 1;
    K.deco(new THREE.BoxGeometry(hx * 2, 1.8, 2.4), wallD, cx, WH - 0.1, z); K.slab(cx, z, hx, 1.2, WH - 1, WH + 0.8);
    K.sign(name, cx, WH - 2.1, z + 1.3, 0, { ink: '#ff9a8a', edge: 'rgba(255,90,70,.85)', w: 5 });
  }
  for (const [x, z] of [[-26, W1], [5, W1], [-9, W2], [26, W2]]){ at.towers.push(K.box(x, z + 1.3, 0.9, 0.5, WH + 4, wallD)); K.deco(new THREE.BoxGeometry(0.7, 0.16, 0.06), red, x, 6, z + 1.84); }

  // ---- the PAD ----
  { const [x, z] = S.pad;
    picture(K.deco(new THREE.CylinderGeometry(6.4, 6.6, 0.12, 32), wallD, x, 0.06, z)); picture(K.deco(new THREE.RingGeometry(5.0, 5.3, 40), glow(0xd9a43a, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), x, 0.14, z, -Math.PI / 2));
    for (let k = 0; k < 10; k++){ const a = k / 10 * Math.PI * 2; picture(K.deco(new THREE.BoxGeometry(0.4, 0.1, 0.4), guide, x + Math.cos(a) * 6, 0.16, z + Math.sin(a) * 6)); } }

  // ---- the FRONT YARD: rocks and freight between the pad and the gate ----
  const boulder = (x, z, r, h, m = rock) => { K.deco(new THREE.DodecahedronGeometry(1, 0), m, x, h * 0.42, z, R() * 3, R() * 3, R() * 3).scale.set(r, h * 0.62, r); solids.push({ x, z, r: r * 0.92, h: h * 0.9 }); };
  const crag = (x, z, r, h) => { const n0 = kids.length; K.deco(new THREE.ConeGeometry(r, h, 5), rock, x, h / 2, z); solids.push({ x, z, r: r * 1.05, h }); at.crags.push({ x, z, r, h, parts: kids.slice(n0) }); };
  for (const [x, z, r, h] of [[-37, 31, 4.6, 22], [-22, 38, 4.2, 18], [38, 36, 4.2, 20], [39, -34, 3.4, 17], [-39, -20, 3.6, 24], [40, 8, 4.0, 26], [-40, 8, 4.2, 28], [2, 41, 4.4, 21]]) crag(x, z, r, h);
  for (const [x, z, r, h] of [[-26, 25, 2.2, 3.4], [-15, 29, 1.4, 2.0], [2, 32, 1.8, 2.6], [29, 22, 1.3, 1.9], [-31, 19, 1.4, 2.0]]) boulder(x, z, r, h, R() < 0.5 ? rock : rockD);
  for (const [x, z, hx, hz, h] of [[-19, 20, 2.4, 1.1, 1.6], [-5, 24, 1.1, 2.4, 1.6], [6, 20, 2.4, 1.1, 1.6], [-10, 32, 2.4, 1.1, 2.6]]) K.box(x, z, hx, hz, h, crate);

  // ---- the ROW: low empty pens either side of the walk, open to it ----
  for (const x of [-18, -10, -2, 6, 14]) K.box(x, -5.1, 0.3, 2.0, 1.6, wallD);
  for (const x of [-20, -6, 2, 10]) K.box(x, 10.4, 0.3, 2.7, 1.6, wallD);
  for (const [x, z, hx] of [[-8, 7.2, 1.7], [6, 7.2, 1.7], [-14, -2.6, 1.7], [10, -2.6, 1.7], [22, -2.6, 2.2]]){ K.box(x, z, hx, 0.3, 1.6, wallD); K.deco(new THREE.BoxGeometry(hx * 2, 0.12, 0.7), stripe, x, 1.62, z).userData.passThrough = true; }
  F.crates(16, 10.5, crate, crate, 1); F.crates(-33, 10, crate, crate, 1);

  // ---- the CELL YARD ----
  for (const [x, z] of S.stacks){
    const h = 17 + R() * 5, hx = 5, hz = 3.6;
    at.stacks.push({ x, z, hx, hz, h, body: K.box(x, z, hx, hz, h, wall) }); spot('field', x, 2, z + hz, 0.8);
    K.deco(new THREE.BoxGeometry(hx * 2 + 0.6, 0.5, hz * 2 + 0.6), wallD, x, h + 0.25, z);
    for (let y = 5.5; y < h - 1.5; y += 2.6) for (let c = -2; c <= 2; c++) if (R() < 0.8) picture(K.deco(new THREE.BoxGeometry(0.9, 1.1, 0.08), cell, x + c * 1.9, y, z + hz + 0.02));
    K.deco(new THREE.BoxGeometry(3.0, 4.2, 0.16), wallD, x, 2.1, z + hz + 0.06).userData.passThrough = true;
    picture(K.deco(new THREE.BoxGeometry(2.6, 0.14, 0.1), Math.abs(x - S.cell[0]) < 1 ? guide : red, x, 4.4, z + hz + 0.1));
    if (Math.abs(x - S.cell[0]) < 1) K.sign('TAVI', x, 5.0, z + hz + 0.3, 0, { w: 2.2 });
  }
  for (const [x, z, hx, hz, h] of [[-3, -14, 2.6, 0.4, 1.6], [22, -14, 0.4, 2.4, 1.6], [-15, -14.5, 0.4, 2.2, 1.6], [17, -22, 2.4, 1.1, 1.6], [-1, -21, 1.1, 1.1, 2.4], [30, -21, 1.1, 2.4, 1.6], [-33, -24, 1.1, 2.0, 1.6]]) K.box(x, z, hx, hz, h, h > 2 || hx > 1 && hz > 1 ? crate : wallD);
  // the shock pylons: they arc on a slow cycle, well told
  for (const [x, z, t] of [[4.5, -17.5, 0], [28, -14.5, 3], [-22, 27.5, 5]]){
    K.column(x, z, 0.35, 3.4, wallD, { wallKick: false, seg: 8 }); picture(K.deco(new THREE.SphereGeometry(0.4, 10, 8), glow(pal.shock ?? 0x9a7aff), x, 3.6, z)); at.pylons.push([x, z]); spot('field', x, 3.4, z, 0.8);
    hazardZones.push({ kind: 'point', snd: 'shock', cx: x, cz: z, r: 2.8, period: 8, warnDur: 1.6, activeDur: 1.2, dmg: 14, color: pal.shock ?? 0x9a7aff, flash: true, t });
  }
  for (const [x, z] of [[18, 17.5], [-30, 28], [33, 3], [-28, -12], [15, -28]]){ at.poles.push([x, z]); K.column(x, z, 0.2, 8.4, wallD, { wallKick: false, seg: 8, taper: 0.8 }); picture(K.deco(new THREE.BoxGeometry(1.2, 0.4, 0.5), lamp, x, 8.5, z)); }
  for (const [x, z] of [[10, 17], [-24, -28], [33, -9.8], [-7, 11.5]]) spawnBarrel(V3(x, 0, z));
  // the way out, marked on the floor
  for (let i = 0; i < S.out.length - 1; i++){
    const [x0, z0] = S.out[i], [x1, z1] = S.out[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(l / 4.5);
    for (let k = 1; k < n; k++) for (const s of [-1, 1]) picture(K.deco(new THREE.BoxGeometry(0.22, 0.1, 0.22), guide, x0 + (x1 - x0) * k / n - s * (z1 - z0) / l * 2.2, 0.05, z0 + (z1 - z0) * k / n + s * (x1 - x0) / l * 2.2));
  }
}
