// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARDEN'S CLERK's own plan (data/recuts.js CUT_SPOTS.clerk), chapter 5 of CROSSED OUT: a corner of the pens on Tessaril.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { SHEET } from '../../../data/wardens-clerk.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THREE PLACES IN A ROW (half-size 42), south to north, open to the rain but for the last.
     · the ROW (z 40…11), 12 m wide between two cliffs of cells: five barred cells down each side at the floor, lit slits above them;
     · the YARD (z 11…−16), 54 m wide: three round grates over the drain, stacked crates, and one searchlight from the office roof;
     · the OFFICE (z −16…−30), 18 m wide with a roof on: a desk under a lamp, and a wall of pigeonholes.
   What the mission moves is handed over as shared.clerk: { grates: [group …], cells: [{ n, side, z } …], lamp, page }. */
// what is on the page he is writing: a line for every cell, and the same thing in all of them
function sheet(page){
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const c = cv.getContext('2d'); c.fillStyle = '#e6dcc4'; c.fillRect(0, 0, 512, 384); c.fillStyle = '#2a2430'; c.textBaseline = 'middle';
  for (let n = 1; n <= 10; n++){ c.font = '600 27px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; const y = 22 + (n - 1) * 37; c.fillText('CELL ' + n, 26, y); c.font = 'italic 27px Georgia, serif'; if (n < 10) c.fillText('in, had soup', 190 + (n * 37 % 11), y); c.fillRect(20, y + 17, 472, 1.5); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const q = picture(new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.56), new THREE.MeshBasicMaterial({ map: t }))); q.rotation.set(-Math.PI / 2, 0, Math.PI); q.position.copy(page.position); q.position.y += 0.012; q.userData.noBake = true; shared.arenaGroup.add(q);
}
const ROW0 = 40, ROW1 = 11, YARD = 27, OFF = -16, BACK = -30, W3 = 9, HIGH = 13, LOW = 5.6, T = 0.6;
export function buildWardensClerk(L){
  const S = CUT_SPOTS.clerk, { K, R } = recutKit(L, 911), PI = Math.PI, X = S.row;
  const wall = mat(0x7c88a4, 0.75, 0.3), wallD = mat(0x505a78, 0.8, 0.3), dark = mat(0x2c3150, 0.85, 0.2), iron = mat(0x343a52, 0.5, 0.6), rust = mat(0x84584c, 0.85, 0.25), stripe = mat(0xbc4434, 0.7), crate = mat(0x8c7460, 0.9);
  const wood = mat(0x7a5a44, 0.85), woodD = mat(0x54402f, 0.9), paper = mat(0xe6dcc4, 0.98), plaster = mat(0x8a8698, 0.95), cloth = mat(0x8e92a4, 0.98), wet = mat(0x1c2844, 0.12, 0.6), brass = mat(0xb08a48, 0.45, 0.6);
  const lampM = glow(0xffdca0), cellL = glow(0xffc880), red = glow(0xff4a38), cold = glow(0xcfe0ff);
  shared.anchors = { done: true };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), pic = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => picture(K.deco(geo, m, x, y, z, rx, ry, rz)), blind = (m) => { m.userData.noWindows = true; return m; };
  const block = (x0, x1, z0, z1, h, m, y = 0) => blind(K.box((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, h, m, y ? { y, solid: false } : {}));
  const loose = (o) => { o.traverse(q => { q.userData.passThrough = q.userData.noBake = true; }); return o; };

  // ---- the ROW: cells you can see into, and the ones over them you can't ----
  const DEEP = 3.6, HALF = 1.65, TOP = 3.3, cells = [];
  block(-14, 14, ROW0, ROW0 + 1.4, HIGH, wallD); pic(B(4.4, 4.2, 0.3), iron, 0, 2.1, ROW0 - 0.12); for (const x of [-1.1, 1.1]) pic(B(1.9, 3.9, 0.16), rust, x, 1.98, ROW0 - 0.3); pic(B(0.5, 0.14, 0.12), red, 0, 4.5, ROW0 - 0.2);
  for (const s of [-1, 1]){
    block(s * (X + DEEP), s * 14, ROW1, ROW0, HIGH, wallD);
    block(s * X, s * (X + DEEP), ROW1, ROW0, HIGH - TOP, wall, TOP); K.slab(s * (X + DEEP / 2), (ROW0 + ROW1) / 2, DEEP / 2, (ROW0 - ROW1) / 2, TOP, HIGH);
    const at = S.cells; let z1 = ROW0;
    for (const z of [...at, null]){ const z0 = z == null ? ROW1 : z + HALF; block(s * X, s * (X + DEEP), z0, z1, TOP, wall); if (z != null){ z1 = z - HALF; pic(B(0.36, TOP, 0.4), iron, s * (X + 0.02), TOP / 2, z0); pic(B(0.36, TOP, 0.4), iron, s * (X + 0.02), TOP / 2, z1); } }
    at.forEach((z, i) => {
      const n = i * 2 + (s > 0 ? 2 : 1), xi = (d) => s * (X + d); cells.push({ n, side: s, z });
      solids.push({ x: xi(0.1), z, hx: 0.14, hz: HALF, h: TOP, box: true });   // (the bars: nobody goes through them, either way)
      for (let k = -3; k <= 3; k++) pic(new THREE.CylinderGeometry(0.034, 0.034, TOP, 6), iron, xi(0.1), TOP / 2, z + k * 0.48); for (const y of [0.12, 1.25, 2.55]) pic(B(0.12, 0.12, HALF * 2), iron, xi(0.1), y, z);
      pic(B(0.24, 0.5, HALF * 2 + 0.5), iron, xi(0), TOP + 0.15, z); pic(B(0.06, TOP, HALF * 2), plaster, xi(DEEP - 0.03), TOP / 2, z);
      pic(B(0.9, 0.12, 2.6), woodD, xi(DEEP - 0.5), 0.55, z + 0.3); pic(B(0.8, 0.1, 2.5), cloth, xi(DEEP - 0.5), 0.65, z + 0.3); for (const q of [-0.9, 1.5]) pic(B(0.7, 0.5, 0.12), iron, xi(DEEP - 0.5), 0.25, z + q);
      pic(B(0.5, 0.06, 0.2), cellL, xi(1.5), TOP - 0.05, z); pic(new THREE.CylinderGeometry(0.16, 0.11, 0.1, 12), brass, xi(0.55), 0.06, z - 1.2);
      K.sign(SHEET(n), s * (X - 0.14), TOP + 0.75, z, -s * PI / 2, { w: 2.9, plate: 'rgba(230,220,196,.96)', ink: '#2a2430', edge: 'rgba(90,70,60,.8)', size: 50 });
      if (S.shoes === n) for (const q of [-0.1, 0.1]) pic(B(0.24, 0.1, 0.12), rust, xi(0.75), 0.05, z + 0.5 + q, 0, q, 0);
      for (const y of [5.6, 7.9, 10.2]){ const on = R() < 0.4; pic(B(0.1, 0.36, 1.5), on ? cellL : dark, s * (X - 0.02), y, z); pic(B(0.3, 0.14, 1.9), iron, s * (X - 0.05), y - 0.35, z); }
    });
    for (const y of [4.75, 7.05, 9.35]) pic(B(0.5, 0.22, ROW0 - ROW1), wallD, s * (X - 0.05), y, (ROW0 + ROW1) / 2);
    pic(B(0.3, 0.5, ROW0 - ROW1), dark, s * (X - 0.1), 0.25 - 0.18, (ROW0 + ROW1) / 2);
  }
  for (const z of [30, 21, 12.5]){ pic(B(X * 2, 0.4, 0.5), iron, 0, 9.6, z); pic(B(0.5, 0.2, 0.7), lampM, 0, 9.3, z); }
  pic(B(1.2, 0.05, ROW0 - ROW1 - 2), dark, 0, 0.03, (ROW0 + ROW1) / 2); for (let z = ROW1 + 2; z < ROW0 - 2; z += 0.9) pic(B(1.3, 0.05, 0.16), iron, 0, 0.06, z); spot('stream', 0, 0.2, 20); spot('drip', 0, 1, 33);

  // ---- the YARD ----
  for (const s of [-1, 1]){ block(s * 14, s * (YARD + 1.4), ROW1, ROW1 + 1.4, HIGH, wall); block(s * YARD, s * (YARD + 1.4), OFF, ROW1, HIGH, wall); block(s * W3, s * (YARD + 1.4), OFF - 1.4, OFF, HIGH, wall);
    pic(B(0.5, 0.9, ROW1 - OFF), stripe, s * (YARD - 0.1), 0.45, (ROW1 + OFF) / 2);
    for (const z of [-11, -2.5, 6]){ pic(B(1.0, HIGH, 1.3), wallD, s * (YARD - 0.1), HIGH / 2, z); pic(B(0.3, 0.2, 0.8), cold, s * (YARD - 0.75), 6.4, z); }
    for (const x of [14.5, 21]) { pic(B(1.3, HIGH, 1.0), wallD, s * x, HIGH / 2, OFF + 0.1); pic(B(1.3, HIGH, 1.0), wallD, s * x, HIGH / 2, ROW1 - 0.1); } }
  // the drain: round grates, the channels between them, and the hole in the west wall it all goes out of
  const grates = S.grates.map(([x, z]) => {
    pic(new THREE.CircleGeometry(1.5, 28), glow(0x080b16), x, 0.045, z, -PI / 2); pic(new THREE.TorusGeometry(1.6, 0.17, 6, 28), wallD, x, 0.04, z, PI / 2);
    const g = new THREE.Group(), rim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.09, 6, 26), rust); rim.rotation.x = PI / 2; g.add(rim); for (let k = -3; k <= 3; k++){ const l = 2 * Math.sqrt(1.36 ** 2 - (k * 0.36) ** 2), q = new THREE.Mesh(B(0.09, 0.08, l), rust); q.position.x = k * 0.36; g.add(q); }
    const pivot = new THREE.Group(); g.position.x = 1.36; pivot.add(loose(g)); pivot.position.set(x - 1.36, 0.1, z); shared.arenaGroup.add(pivot); spot('drip', x, 0.2, z); return pivot;
  });
  { const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); pic(new THREE.PlaneGeometry(0.8, l), wet, (x0 + x1) / 2, 0.032, (z0 + z1) / 2, -PI / 2, 0, Math.atan2(x1 - x0, z1 - z0)); }, [a, b, c] = S.grates; run(b[0] - 1.6, b[1], c[0] + 1.6, c[1]); run(c[0] - 1.6, c[1], a[0] + 1.4, a[1] - 1); run(a[0] - 1.6, a[1], -YARD, a[1]);
    pic(new THREE.CircleGeometry(1.7, 24, 0, PI), glow(0x0a0e1c), -YARD + 0.03, 0, a[1], 0, PI / 2); pic(new THREE.TorusGeometry(1.8, 0.24, 6, 20, PI), wallD, -YARD + 0.1, 0, a[1], 0, PI / 2); for (let k = -3; k <= 3; k++) pic(B(0.08, Math.sqrt(1.7 ** 2 - (k * 0.45) ** 2), 0.08), rust, -YARD + 0.12, Math.sqrt(1.7 ** 2 - (k * 0.45) ** 2) / 2, a[1] + k * 0.45); spot('stream', -YARD + 1, 0.4, a[1]); }
  for (const [x, z, a, b, h] of [[-16.2, 0, 0.9, 1.7, 1.5], [-22.5, -3.5, 1.5, 1.0, 1.5], [-21, 8.2, 1.7, 0.9, 1.4], [15.8, -4.4, 1.6, 0.9, 1.5], [22, 3.6, 1.0, 1.7, 1.5], [16.4, 3.4, 0.9, 0.9, 1.4], [4.6, -8.4, 1.7, 0.8, 1.4], [-9.8, -8.2, 0.8, 1.2, 1.4], [8, 7.4, 1.5, 0.9, 1.4], [-7.2, 5.6, 1.5, 0.9, 1.4], [23.6, -13.6, 1.8, 1.2, 1.6]]){ K.box(x, z, a, b, h, crate); pic(B(a * 2 + 0.08, 0.14, b * 2 + 0.08), woodD, x, h - 0.12, z); pic(B(a * 2 + 0.08, 0.14, b * 2 + 0.08), woodD, x, 0.2, z); }
  // the bowls, washed and stacked by the office door: somebody counts them
  K.box(6.2, OFF + 1.0, 1.6, 0.5, 0.95, woodD, { climbable: true }); for (let i = 0; i < 6; i++) for (let k = 0; k < (i === 4 ? 2 : 5); k++) pic(new THREE.CylinderGeometry(0.2, 0.13, 0.12, 12), brass, 4.95 + i * 0.5, 1.01 + k * 0.09, OFF + 1.0);

  // ---- the OFFICE ----
  const D = 1.5, DH = 3.4;
  block(-W3, -D, OFF - 1.4, OFF, HIGH, wall); block(D, W3, OFF - 1.4, OFF, HIGH, wall); block(-D - 0.05, D + 0.05, OFF - 1.4, OFF, HIGH - DH, wall, DH); K.slab(0, OFF - 0.7, D + 0.05, 0.7, DH, HIGH);
  for (const s of [-1, 1]) pic(B(0.4, DH + 0.3, 1.8), iron, s * (D + 0.1), DH / 2, OFF - 0.7); pic(B(D * 2 + 0.7, 0.45, 1.8), iron, 0, DH + 0.15, OFF - 0.7); pic(B(2.2, 0.16, 0.2), lampM, 0, DH + 0.62, OFF + 0.12); K.sign('RECORDS', 0, DH + 1.25, OFF + 0.1, 0, { w: 2.8 });
  for (const x of [-5.4, 5.4]){ pic(B(3.0, 1.5, 0.12), cellL, x, 2.7, OFF + 0.05); for (const q of [-1.5, -0.5, 0.5, 1.5]) pic(B(0.12, 1.7, 0.2), iron, x + q, 2.7, OFF + 0.1); for (const y of [1.9, 3.5]) pic(B(3.3, 0.14, 0.24), iron, x, y, OFF + 0.1); }
  pic(new THREE.CylinderGeometry(0.5, 0.7, 1.4, 8), iron, 0, HIGH + 0.6, OFF - 0.8); pic(new THREE.CylinderGeometry(0.75, 0.55, 1.1, 12), wallD, 0, HIGH + 1.4, OFF - 0.2, 1.1); pic(new THREE.CircleGeometry(0.7, 20), cold, 0, HIGH + 1.14, OFF + 0.32, 0.45);   // (where the searchlight comes from)
  for (const s of [-1, 1]) block(s * W3, s * (W3 + 1.2), BACK, OFF - 1.4, LOW + 1, plaster); block(-W3 - 1.2, W3 + 1.2, BACK - 1.2, BACK, LOW + 1, plaster);
  pic(new THREE.PlaneGeometry(W3 * 2, OFF - 1.4 - BACK), dark, 0, LOW, (OFF - 1.4 + BACK) / 2, PI / 2); for (let z = BACK + 1.6; z < OFF - 2; z += 3) pic(B(W3 * 2, 0.4, 0.4), woodD, 0, LOW - 0.2, z);
  pic(new THREE.PlaneGeometry(W3 * 2, OFF - 1.4 - BACK), woodD, 0, 0.028, (OFF - 1.4 + BACK) / 2, -PI / 2); for (let x = -W3 + 0.9; x < W3; x += 0.9) pic(B(0.05, 0.02, OFF - 1.4 - BACK), dark, x, 0.035, (OFF - 1.4 + BACK) / 2);
  // pigeonholes: the whole back wall, a sheet rolled up in most of them
  { const w = 14, h = 3.9, nx = 20, ny = 6, z = BACK + 0.4; K.box(0, z, w / 2, 0.4, h, wood); for (let i = 0; i <= nx; i++) pic(B(0.07, h, 0.14), woodD, -w / 2 + i * w / nx, h / 2, z + 0.45); for (let j = 0; j <= ny; j++) pic(B(w + 0.1, 0.07, 0.16), woodD, 0, j * h / ny, z + 0.45);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++){ const x = -w / 2 + (i + 0.5) * w / nx, y = (j + 0.4) * h / ny; pic(B(w / nx - 0.08, h / ny - 0.08, 0.04), dark, x, (j + 0.5) * h / ny, z + 0.4); if (R() < 0.78) for (let k = 0; k < 1 + R() * 2; k++) pic(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 8), paper, x - 0.12 + k * 0.17, y, z + 0.44, PI / 2); } }
  for (const s of [-1, 1]){ K.box(s * (W3 - 0.6), -23, 0.55, 2.6, 1.15, wood); for (let k = 0; k < 7; k++){ const h = 0.12 + R() * 0.4; pic(B(0.62, h, 0.44), k % 3 ? paper : rust, s * (W3 - 0.6) + (R() - 0.5) * 0.16, 1.15 + h / 2, -25.2 + k * 0.74, 0, (R() - 0.5) * 0.4, 0); } }
  const [dx, dz] = S.desk; K.box(dx, dz, 1.55, 0.72, 1.02, woodD, { climbable: true }); pic(B(3.3, 0.1, 1.6), wood, dx, 1.03, dz); K.column(dx, dz - 1.12, 0.26, 0.5, woodD, { wallKick: false, seg: 10 });
  const page = pic(B(0.8, 0.015, 0.6), paper, dx, 1.095, dz - 0.36); sheet(page);
  for (let k = 0; k < 5; k++) pic(B(0.62, 0.09, 0.46), k % 2 ? paper : rust, dx - 1.05, 1.12 + k * 0.09, dz + (R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.3, 0); pic(new THREE.CylinderGeometry(0.2, 0.13, 0.13, 14), brass, dx + 0.72, 1.15, dz + 0.28);   // (his own bowl)
  pic(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 12), brass, dx + 1.12, 1.11, dz - 0.3); pic(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 6), brass, dx + 1.12, 1.4, dz - 0.3); pic(new THREE.CylinderGeometry(0.12, 0.32, 0.24, 14, 1, true), rust, dx + 1.0, 1.78, dz - 0.3, 0, 0, 0.18); pic(new THREE.SphereGeometry(0.1, 10, 8), lampM, dx + 1.02, 1.68, dz - 0.3);
  shared.clerk = { grates, cells, page, lamp: { at: [dx + 0.9, 1.6, dz - 0.1] } };
}
