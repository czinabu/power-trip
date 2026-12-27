// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FORGE REKINDLED's own plan (data/recuts.js; the world is the Mustafar forge): three banks and two rivers of fire.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared } from '../../../state.js';
import { spawnBarrel, spawnVent } from '../../hazards.js';
import { skin } from '../../dress.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THE LAVA BANKS (half-size 36). Whoever lit the forge again let it run over. The floor is cut by fire that never stops:
     · two RIVERS straight across (z −11 and 11), 5 m wide, and a third from the smelter to both, splitting the middle;
     · eight iron BRIDGES: three over each river, never in line, and two over the middle one. Jump it if you can;
     · the NORTH BANK (+z) is yours, the two MIDDLE BANKS have a feed each, and the SOUTH BANK has the third;
     · machines on every bank to fight from. What you push into the fire burns, and so do you. */
export function buildLavaIslands(L){
  const pal = L.pal || {}, S = CUT_SPOTS.forge;
  const metal = mat(pal.metal ?? 0x3c424b, 0.55, 0.75), metalD = mat(pal.metalD ?? 0x24282e, 0.6, 0.7), rust = mat(pal.rust ?? 0x6b4a32, 0.85, 0.4), stripe = mat(pal.stripe ?? 0xc9a23a, 0.6, 0.5), basalt = mat(pal.basalt ?? 0x2a2426, 0.95);
  const C = pal.molten ?? 0xff7a1e, molten = glow(C, { fog: false });
  const { K, R, H, burn } = recutKit(L, 227);
  const at = shared.anchors = { stack: null, girders: [], blocks: [], channels: [], decks: [], bastions: [] };
  const HW = 2.5;

  // ---- the RIVERS: molten rock between banks of cooled basalt ----
  const river = (x0, z0, x1, z1, hw) => {
    const ax = z0 === z1, len = ax ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    picture(K.deco(new THREE.PlaneGeometry(ax ? len : hw * 2, ax ? hw * 2 : len), molten, cx, 0.05, cz, -Math.PI / 2));
    for (let t = -len / 2 + 0.6; t < len / 2; t += 1.0 + R() * 0.5) for (const s of [-1, 1]){
      const x = cx + (ax ? t : s * (hw + 0.1)), z = cz + (ax ? s * (hw + 0.1) : t);
      if (!ax && Math.abs(Math.abs(z) - 11) < HW + 0.3) continue;
      const m = picture(K.deco(new THREE.DodecahedronGeometry(1, 0), basalt, x, 0.02, z, R() * 3, R() * 3, R() * 3)); m.scale.setScalar(0.32 + R() * 0.26);
    }
    for (let k = 0; k < len / 5; k++){ const u = (R() - 0.5) * len, v = (R() - 0.5) * hw; picture(K.deco(new THREE.CylinderGeometry(0.5 + R() * 0.5, 0.6 + R() * 0.5, 0.05, 6), basalt, cx + (ax ? u : v), 0.08, cz + (ax ? v : u))); }   // crust adrift on it
    burn(x0, z0, x1, z1, hw - 0.15, C, 18); spot('lava', cx + (ax ? len * 0.28 : 0), 0.1, cz); spot('lava', cx - (ax ? len * 0.28 : 0), 0.1, cz);
  };
  for (const z of S.rivers) river(-H - 1, z, H + 1, z, HW);
  river(0, -11, 0, 11, 1.8);

  // ---- the SMELTER, where the middle river comes from ----
  K.box(0, 0, 2.8, 2.8, 1.2, metalD);
  at.stack = K.column(0, 0, 2.0, 6, metal, { wallKick: false }); K.deco(new THREE.CylinderGeometry(1.32, 1.32, 1.5, 12), molten, 0, 1.95, 0);
  for (const y of [4.2, 5.0]) K.deco(new THREE.TorusGeometry(2.05, 0.12, 8, 16), stripe, 0, y, 0, Math.PI / 2);
  spot('forge', 0, 2, 0);

  // ---- the BRIDGES ----
  const bridge = (x, z, ax, half, hw) => {
    K.box(x, z, ax ? half : hw, ax ? hw : half, 0.45, metal, { climbable: true, step: true });
    for (const s of [-1, 1]) picture(K.deco(new THREE.BoxGeometry(ax ? half * 2 : 0.16, 0.12, ax ? 0.16 : half * 2), stripe, x + (ax ? 0 : s * (hw - 0.1)), 0.5, z + (ax ? s * (hw - 0.1) : 0)));
    for (const s of [-1, 1]) for (const t of [-1, 1]) K.column(x + (ax ? t * (half - 0.2) : s * (hw + 0.2)), z + (ax ? s * (hw + 0.2) : t * (half - 0.2)), 0.16, 1.5, metalD, { wallKick: false, seg: 6, taper: 1 });
  };
  for (const x of [-27, -9, 16]) bridge(x, -11, false, 3.5, 1.9);
  for (const x of [-16, 9, 27]) bridge(x, 11, false, 3.5, 1.9);
  for (const z of [-5.6, 5.6]) bridge(0, z, true, 2.9, 1.5);

  // ---- MACHINES on the banks ----
  const machine = (x, z, hx, hz, h) => { const m = K.box(x, z, hx, hz, h, R() < 0.35 ? rust : metal); at.blocks.push({ m, x, z, hx, hz, h }); skin(m, 'set-machine'); };
  for (const [x, z, hx, hz, h] of [
    [-14, 26, 1.5, 1.1, 1.5], [8, 22, 1.5, 1.1, 1.5], [18, 28, 1.6, 1.2, 2.8], [-25, 20, 1.5, 1.2, 2.8], [-5, 17.5, 1.5, 1.1, 1.5], [22, 18, 1.4, 1.1, 1.5],
    [-12, -3.5, 1.1, 1.5, 1.5], [-28, -4.5, 1.6, 1.1, 2.8], [-17, 5.8, 1.5, 1.0, 1.5], [-31, 5, 1.1, 1.5, 1.5], [10.5, 4.8, 1.1, 1.5, 1.5], [28, 4.5, 1.6, 1.1, 2.8], [15, -5.2, 1.5, 1.0, 1.5], [31, -5, 1.1, 1.5, 1.5],
    [-8, -19, 1.5, 1.1, 1.5], [8, -20, 1.5, 1.1, 1.5], [-19, -26, 1.6, 1.2, 2.8], [19, -24, 1.6, 1.2, 2.8], [-26, -17.5, 1.5, 1.1, 1.5], [27, -18, 1.5, 1.1, 1.5], [6.5, -31, 1.5, 1.1, 1.5], [-7, -30.5, 1.5, 1.1, 2.8]]) machine(x, z, hx, hz, h);
  for (const [x, z] of [[-21.5, -21], [22, -28.5], [-24, -7.4], [24.5, 7.2], [-29, 24]]) spawnBarrel(V3(x, 0, z));
  for (const [x, z] of [[-13.5, -29], [14, -17.8]]) spawnVent(V3(x, 0, z));
  for (let i = 0; i < 8; i++){
    const a = (i + 0.5) / 8 * Math.PI * 2, x = Math.cos(a) * 26.5, z = Math.sin(a) * 26.5 * (Math.abs(Math.sin(a)) > 0.8 ? 0.62 : 0.8), h = 10 + R() * 3;
    const zz = Math.abs(Math.abs(z) - 11) < 3.6 ? Math.sign(z) * 7.4 : z, m = K.column(x, zz, 0.7, h, metalD, { seg: 6, taper: 1 }); at.girders.push({ m, x, z: zz, h }); skin(m, 'set-girder');
  }
  { const c = H - 6.2; for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) at.bastions.push(K.bastion(sx * c, sz * c, sx, sz, { a: metalD, b: rust })); }
}
