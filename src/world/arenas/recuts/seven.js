// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SEVEN's own plan (data/recuts.js CUT_SPOTS.seven), chapter 4 of CROSSED OUT: the inside of Vexis's academy, at night.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { spot } from '../../spots.js';
import { solidsChanged } from '../../collision.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';
import { archFrame, roundBlock } from '../../shapes.js';

/* TWO ROOMS (half-size 36), north to south.
     · the HALL (z −24…12), 34 m wide and high, an open floor to fight on: a circle worn into it, fire running under grates down both
       sides, and one great window north onto the mountain;
     · the LONG ROOM (z 12…32), 18 m wide and low: thirteen beds down its two walls, and at the far end the small window the ash road can
       see, with a bench under it and the lamp on its sill.
   What the mission moves is handed over as shared.seven: { lamp, blankets: [mesh …] } (one to a bed, in CUT_SPOTS.seven.beds' order). */
const W1 = 17, W2 = 9, Z0 = -24, Z1 = 12, Z2 = 32, HIGH = 12.5, LOW = 6.2, T = 0.6;
export function buildSeven(L){
  const S = CUT_SPOTS.seven, { K, R } = recutKit(L, 77), PI = Math.PI;
  const stone = mat(0x7a6c80, 0.94), stoneD = mat(0x5c5068, 0.95), rib = mat(0x473d54, 0.9, 0.1), slab = mat(0x67596e, 0.85), black = mat(0x1c1622, 0.6, 0.3), iron = mat(0x3a3644, 0.55, 0.5), roof = mat(0x4a4054, 1);
  const wood = mat(0x5e4232, 0.86), woodD = mat(0x432e26, 0.9), sheet = mat(0xb8aca0, 0.95), wool = mat(0x7a3436, 0.98), woolD = mat(0x54404e, 0.98), brass = mat(0xb08a48, 0.45, 0.6);
  const fire = glow(0xff7a22, { fog: false }), lampM = glow(0xffd890, { fog: false });
  shared.anchors = { done: true };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), pic = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => picture(K.deco(geo, m, x, y, z, rx, ry, rz)), blind = (m) => { m.userData.noWindows = true; return m; };
  const wallX = (x0, x1, z, h) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; blind(K.box(c, z, w, T, h, stone)); pic(B(w * 2, 0.7, T * 2 + 0.4), stoneD, c, 0.35, z); };
  const wallZ = (z0, z1, x, h, step) => { const c = (z0 + z1) / 2, w = (z1 - z0) / 2; blind(K.box(x, c, T, w, h, stone)); pic(B(T * 2 + 0.4, 0.7, w * 2), stoneD, x, 0.35, c);
    for (let z = z0 + step / 2; z < z1; z += step){ pic(B(T * 2 + 0.9, h, 0.9), rib, x, h / 2, z); pic(B(1.6, 0.9, 1.0), rib, x - Math.sign(x) * 1.0, h - 0.45, z, 0, 0, Math.sign(x) * 0.5); } };
  const lid = (x0, x1, z0, z1, y, step) => { pic(new THREE.PlaneGeometry(x1 - x0, z1 - z0), roof, (x0 + x1) / 2, y, (z0 + z1) / 2, PI / 2); for (let z = z0 + step / 2; z < z1; z += step) pic(B(x1 - x0, 0.7, 0.8), rib, (x0 + x1) / 2, y - 0.3, z); };

  // what is left of the wall over a round head: hw half its width, h to the top of it
  const over = (hw, h, z, d, m) => { const q = new THREE.Shape(); q.moveTo(-hw - 0.1, h - hw); q.lineTo(-hw - 0.1, h + 0.3); q.lineTo(hw + 0.1, h + 0.3); q.lineTo(hw + 0.1, h - hw); q.lineTo(hw, h - hw); q.absarc(0, h - hw, hw, 0, PI, false); q.closePath(); pic(new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false, curveSegments: 18 }), m, 0, 0, z - d / 2); };

  // ---- the HALL ----
  { const w = S.window, z = Z0 - T;   // the great window: a hole in the north wall with a step up into it, and nobody goes out of it
    wallX(-W1, -w, z, HIGH); wallX(w, W1, z, HIGH); K.slab(0, z, w + 0.1, T, 9.4, HIGH + 1); pic(B(w * 2 + 0.2, HIGH - 9.4, T * 2), stone, 0, (HIGH + 9.4) / 2, z);
    K.box(0, z - 0.3, w, 1.0, 0.8, slab); solids.push({ x: 0, z: z - 0.9, hx: w, hz: 0.3, h: 12, box: true });
    over(w, 9.2, z, T * 1.9, stone); for (const q of [z + T + 0.05, z - T]) pic(archFrame(w * 2, 9.2, 0.7, 0.4, 14), rib, 0, 0, q);
    for (const x of [-w / 2, 0, w / 2]) pic(B(0.16, 8.8, 0.2), black, x, 5, z - 0.5); for (const y of [3.6, 6.4]) pic(B(w * 2, 0.14, 0.18), black, 0, y, z - 0.5);
    // outside it: the fire under the cliff, and the rock it runs between
    pic(new THREE.PlaneGeometry(26, 6), fire, 0, 0.04, z - 6.5, -PI / 2); for (const [x, d, h] of [[-9, 5, 3.4], [-5.6, 8.2, 1.5], [6.4, 7.6, 1.9], [9.6, 5, 4.2], [1.6, 9.4, 1.1]]) pic(new THREE.CylinderGeometry(h * 0.35, h * 0.62, h, 6), stoneD, x, h / 2, z - d, 0, h, 0);
    spot('lava', 0, 0.6, z - 5); }
  wallZ(Z0, Z1, -W1 - T, HIGH, 7.2); wallZ(Z0, Z1, W1 + T, HIGH, 7.2); lid(-W1, W1, Z0, Z1, HIGH, 7.2);
  { const d = 2.3, h = 4.7; wallX(-W1, -d, Z1 + T, HIGH); wallX(d, W1, Z1 + T, HIGH); pic(B(d * 2 + 0.2, HIGH - h, T * 2), stone, 0, (HIGH + h) / 2, Z1 + T); K.slab(0, Z1 + T, d + 0.1, T, h, HIGH + 1); over(d, h, Z1 + T, T * 1.9, stone); for (const s of [-1, 1]) pic(archFrame(d * 2, h, 0.6, 0.4, 12), rib, 0, 0, Z1 + T + s * (T + 0.05)); }
  // fire in a gutter down either side, under iron: light, and nothing that burns you
  for (const s of [-1, 1]){ const x = s * (W1 - 2.2), z = (Z0 + Z1) / 2, l = Z1 - Z0 - 4; pic(new THREE.PlaneGeometry(1.5, l), fire, x, 0.03, z, -PI / 2); for (const o of [-0.8, 0.8]) pic(B(0.16, 0.12, l), iron, x + o, 0.06, z);
    for (let k = 0; k < l / 0.62; k++) pic(B(1.6, 0.08, 0.2), iron, x, 0.09, z - l / 2 + 0.3 + k * 0.62); spot('lava', x, 0.3, z - 8); spot('lava', x, 0.3, z + 8); }
  // the circle, worn pale in the middle by everybody who has stood in it
  { const [x, z] = S.duel; pic(new THREE.RingGeometry(7.6, 7.95, 56), black, x, 0.03, z, -PI / 2); pic(new THREE.RingGeometry(3.1, 3.25, 40), black, x, 0.03, z, -PI / 2); for (let i = 0; i < 7; i++){ const a = i / 7 * PI * 2 + PI / 2; pic(B(0.24, 0.03, 1.0), i === 6 ? fire : black, x + Math.cos(a) * 7.1, 0.03, z - Math.sin(a) * 7.1, 0, a - PI / 2, 0); } }
  // posts to hit, and the marks on them; racks; the pillars
  for (const [x, z] of S.posts){ K.column(x, z, 0.34, 2.5, woodD, { wallKick: false, seg: 10, taper: 0.95 }); for (let k = 0; k < 7; k++) pic(B(0.5, 0.05, 0.06), k % 3 ? black : glow(0xff5a20), x + (R() - 0.5) * 0.1, 1.05 + R() * 1.1, z + 0.31, 0, 0, (R() - 0.5) * 1.6); pic(new THREE.CylinderGeometry(0.62, 0.7, 0.24, 10), rib, x, 0.12, z); }
  for (const s of [-1, 1]) for (const z of [-19, -10, 1]){ K.column(s * 12.2, z, 0.95, HIGH, stoneD, { seg: 6, taper: 0.9 }); pic(new THREE.CylinderGeometry(1.35, 1.5, 0.6, 6), rib, s * 12.2, 0.3, z); }
  for (const s of [-1, 1]){ K.box(s * 8, Z1 - 0.7, 1.8, 0.35, 1.1, woodD); for (let k = 0; k < 6; k++) pic(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), iron, s * 8 - 1.4 + k * 0.56, 1.3, Z1 - 0.75, 0.2); }

  // ---- the LONG ROOM ----
  wallZ(Z1 + T * 2, Z2, -W2 - T, LOW, 5); wallZ(Z1 + T * 2, Z2, W2 + T, LOW, 5); lid(-W2, W2, Z1 + T * 2, Z2, LOW, 5);
  const lampAt = [0, S.sill, Z2 + 0.25];
  { const hw = 0.85, y0 = S.sill - 0.05, y1 = 3.3, z = Z2 + T; wallX(-W2, -hw, z, LOW); wallX(hw, W2, z, LOW); pic(B(hw * 2, y0, T * 2), stone, 0, y0 / 2, z); pic(B(hw * 2, LOW - y1, T * 2), stone, 0, (LOW + y1) / 2, z); solids.push({ x: 0, z, hx: hw, hz: T, h: LOW, box: true });
    pic(B(hw * 2 + 0.5, 0.12, 1.4), slab, 0, y0, z); for (const s of [-1, 1]) pic(B(0.2, y1 - y0, 0.3), rib, s * (hw + 0.05), (y0 + y1) / 2, Z2 - 0.05); pic(B(hw * 2 + 0.7, 0.24, 0.3), rib, 0, y1 + 0.05, Z2 - 0.05);
    pic(B(0.07, y1 - y0, 0.07), black, 0, (y0 + y1) / 2, z + 0.35); pic(B(hw * 2, 0.07, 0.07), black, 0, 2.3, z + 0.35);
    pic(B(4.0, S.bench, 0.8), wood, 0, S.bench / 2, Z2 - 0.42);   // (no wall to walk into: somebody sits down on it)
    pic(B(4.2, 0.08, 0.95), woodD, 0, S.bench, Z2 - 0.44);
    const g = new THREE.Group(); for (const [geo, m, y, tall] of [[[0.15, 0.18, 0.07, 10], brass, 0.035], [[0.03, 0.03, 0.26, 6], brass, 0.17], [[0.09, 0.12, 0.09, 10], brass, 0.33], [null, lampM, 0.46, 1.35], [[0.04, 0.1, 0.07, 10], brass, 0.62]]){
      const q = new THREE.Mesh(geo ? new THREE.CylinderGeometry(...geo) : new THREE.SphereGeometry(0.1, 10, 8), m); q.position.y = y; if (tall) q.scale.y = tall; q.userData.passThrough = q.userData.noBake = true; g.add(q); }
    g.position.set(...lampAt); shared.arenaGroup.add(g); }
  // thirteen beds. The blanket is a mesh of its own: one of them has been kicked off
  const blankets = S.beds.map(([x, z], i) => {
    const s = Math.sign(x); K.box(x, z, 1.15, 0.62, 0.5, wood, { climbable: true }).visible = false;
    pic(B(2.3, 0.22, 1.24), wood, x, 0.36, z); for (const a of [-1, 1]) for (const b of [-1, 1]) pic(B(0.12, 0.5, 0.12), woodD, x + a * 1.05, 0.25, z + b * 0.55); pic(B(0.12, 0.95, 1.28), woodD, x + s * 1.16, 0.5, z);
    pic(B(2.16, 0.14, 1.12), sheet, x, 0.52, z); pic(B(0.46, 0.13, 0.82), sheet, x + s * 0.82, 0.64, z, 0, 0, s * 0.12);
    const q = new THREE.Mesh(roundBlock(0.72, i < 9 ? 0.36 : 0.12, 0.61, { r: 0.1, batter: i < 9 ? 0.09 : 0.02, lip: 0, seg: 2 }).translate(0, i < 9 ? -0.18 : -0.06, 0), i % 2 ? woolD : wool); q.position.set(x - s * 0.36, i < 9 ? 0.72 : 0.63, z); q.castShadow = q.receiveShadow = true; q.userData.noBake = q.userData.passThrough = true; shared.arenaGroup.add(q);
    pic(B(0.7, 0.44, 0.5), woodD, x - s * 1.55, 0.22, z + 0.2);   // (a box at the foot of it, for whatever they came with)
    return q;
  });
  // two iron leaves in the doorway, back in the wall until somebody fights in the hall (game/seven.js): solid only while they are shut
  const leaves = [-1, 1].map(s => { const q = new THREE.Group(); q.userData.noBake = true; q.add(new THREE.Mesh(B(2.3, 4.7, 0.24), black)); for (const y of [-1.7, -0.5, 0.7]) { const r = new THREE.Mesh(B(2.3, 0.16, 0.34), iron); r.position.y = y; q.add(r); } { const r = new THREE.Mesh(B(0.14, 4.7, 0.36), iron); r.position.x = -s * 1.08; q.add(r); }
    q.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); q.position.set(s * 3.5, 2.35, Z1 + T); q.userData.s = s; q.visible = false; shared.arenaGroup.add(q); return q; });
  const n = solids.length, bar = K.box(0, Z1 + T, 2.3, 0.3, 4.7, black); bar.visible = false; bar.userData.noBake = true;
  shared.seven = { lamp: { at: lampAt }, blankets, door: { leaves, solids: solids.splice(n), k: 0, shut: false } }; solidsChanged();
}
