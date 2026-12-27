// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RELIC THIEF's own plan (data/recuts.js; the world is the spaceport at Khel Dar): a market town wound in a spiral.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { mound } from '../../collision.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow } from './kit.js';

/* THE SPIRAL MARKET (half-size 42). The long chase ran in a straight line; this one goes round, and in:
     · the OUTER STREET, once round the town: start yard (southwest), south, east, north, west;
     · the INNER STREET, in from the west and round to the square's north gate;
     · three CORNER YARDS cut the outer street's corners: over the stacked crates and through, and you gain on it;
     · the WELL SQUARE in the middle, one way in, where it runs out of street. */
const CORRIDORS = [
  [-40, 40, -40, -30], [30, 40, -40, 40], [-40, 40, 30, 40], [-40, -30, -19, 40],   // the outer street (its two ends don't meet)
  [-40, 21, -19, -9], [11, 21, -19, 18],                                            // the inner street
  [-14, 12, 9, 18], [-14, 8, -6, 18],                                               // the well square and its gate
  ...CUT_SPOTS.thief.corners,
];

export function buildSpiralMarket(L){
  const pal = L.pal || {};
  const wall = mat(pal.wall ?? 0xc8a67c, 0.95, 0.02), wallD = mat(pal.wallD ?? 0xa8845c, 0.95, 0.02), trim = mat(pal.trim ?? 0x8a6440, 0.9, 0.05), roof = mat(pal.roof ?? 0x7a5236, 0.9, 0.05);
  const metal = mat(pal.metal ?? 0x6a727e, 0.55, 0.7), imp = mat(pal.imperial ?? 0x3a3e46, 0.5, 0.7), stripe = mat(pal.stripe ?? 0xd9a43a, 0.6, 0.4), crate = mat(pal.crate ?? 0x8a7458, 0.85, 0.1), dark = mat(0x2a2220, 0.9, 0.05);
  crate.userData.dressSet = 'cargo';
  const cloth = (pal.cloth || [0xb8402a, 0x2a6a8a, 0xd8a03a]).map(c => mat(c, 0.9, 0, { side: THREE.DoubleSide })), warm = glow(pal.lamp ?? 0xffc070), glass = glow(0x1c2630), water = glow(0x2a6a78);
  const { K, R, H, land } = recutKit(L, 191);
  const at = shared.anchors = { houses: [], wins: [], doors: [], awnings: [], stalls: [], banners: [], towers: [], lamps: [], shrubs: [], spire: null, basin: null, statue: null, head: null, arch: null };
  const open = (x, z) => CORRIDORS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

  // ---- the TOWN: every metre that isn't street is a house ----
  land(open, (x0, x1, z0, z1, f) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = 5.8 + R() * 4.8;
    const house = { m: K.box(cx, cz, w / 2, d / 2, h, R() < 0.5 ? wall : wallD), h, faces: [] }, block = solids[solids.length - 1];
    if (!f) return;
    for (const [k, fx, fz] of [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]]){
      if (!f.includes(k)) continue;
      const len = fx ? d : w, ry = fx ? Math.PI / 2 : 0, px = cx + fx * (w / 2 + 0.04), pz = cz + fz * (d / 2 + 0.04);
      house.faces.push([fx, fz, len]);
      for (let u = -len / 2 + 1.6; u < len / 2 - 1.2; u += 2.6 + R()){
        const wx = px + (fz ? u : 0), wz = pz + (fx ? u : 0);
        if (!open(wx + fx, wz + fz)) continue;
        if (h > 6.5 && R() < 0.7) at.wins.push({ m: K.deco(new THREE.BoxGeometry(0.9, 1.2, 0.1), glass, wx, h - 2.2, wz, 0, ry, 0), fx, fz, of: house.m });
        if (R() < 0.22){
          const lit = R() < 0.5;
          at.doors.push({ m: K.deco(new THREE.BoxGeometry(1.3, 2.3, 0.1), lit ? warm : dark, wx, 1.15, wz, 0, ry, 0), lit, fx, fz, of: house.m });
          if (R() < 0.6){
            at.awnings.push(K.deco(new THREE.BoxGeometry(fx ? 1.3 : 2.2, 0.06, fx ? 2.2 : 1.3), cloth[Math.floor(R() * cloth.length)], wx + fx * 0.65, 2.6, wz + fz * 0.65, fz ? -fz * 0.25 : 0, 0, fx ? fx * 0.25 : 0));
            solids.push({ x: wx + fx * 0.65, z: wz + fz * 0.65, hx: fx ? 0.65 : 1.1, hz: fx ? 1.1 : 0.65, y0: 2.4, h: 2.78, box: true, soft: true });
          }
        }
      }
    }
    at.houses.push(house); house.cap = K.deco(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), trim, cx, h + 0.17, cz); block.h = h + 0.35;
    if (R() < 0.35 && Math.min(w, d) > 3){ const r = Math.min(w, d) * 0.32; house.dome = K.deco(new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), roof, cx, h + 0.3, cz); solids.push(mound(cx, cz, r, r, 0, h + 0.3, h + 0.3 + r)); }
  }, { cell: 1, max: 11 });
  for (let i = 0; i < 26; i++){   // the port's towers over the roofs, past the edge
    const a = i / 26 * Math.PI * 2, d = (H + 9 + R() * 16) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), h = 14 + R() * 24, r = 2.2 + R() * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const t = { m: K.deco(new THREE.CylinderGeometry(r * 0.75, r, h, 8), R() < 0.5 ? wall : wallD, x, h / 2, z), r, h }; at.towers.push(t);
    t.cap = K.deco(new THREE.CylinderGeometry(r * 1.15, r * 0.8, 1.2, 8), trim, x, h + 0.6, z);
    if (R() < 0.5) t.dome = K.deco(new THREE.SphereGeometry(r * 0.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), roof, x, h + 1.2, z);
  }

  // ---- street furniture ----
  const stall = (x, z, alongZ, side, ci) => {   // a counter against a wall, its cloth over it
    K.box(x, z, alongZ ? 0.7 : 1.6, alongZ ? 1.6 : 0.7, 1.0, crate);
    for (const s of [-1, 1]) K.deco(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 4), trim, x + (alongZ ? side * 0.8 : s * 1.5), 1.25, z + (alongZ ? s * 1.5 : side * 0.8));
    at.stalls.push(K.deco(new THREE.BoxGeometry(alongZ ? 2.0 : 3.6, 0.06, alongZ ? 3.6 : 2.0), cloth[ci % cloth.length], x, 2.55, z, 0, 0, alongZ ? -side * 0.18 : 0));
    solids.push({ x, z, hx: alongZ ? 1.0 : 1.8, hz: alongZ ? 1.8 : 1.0, y0: 2.35, h: 2.75, box: true, soft: true });
    spot('flag', x, 2.5, z, 0.8); if (ci % 3 === 0) spot('crowd', x, 1.6, z, 0.8);
  };
  const crates = (x, z, tall) => { K.box(x, z, 0.75, 0.75, 1.1, crate); if (tall) K.box(x + 1.5, z + 0.1, 0.7, 0.7, 2.1, crate); };
  const lamp = (x, z) => { at.lamps.push(K.column(x, z, 0.12, 3.2, metal, { wallKick: false, seg: 6 })); K.deco(new THREE.SphereGeometry(0.22, 8, 6), warm, x, 3.35, z); };
  const across = (x, z, alongZ, half, y, ci) => { const m = K.deco(new THREE.BoxGeometry(alongZ ? 0.04 : half * 2, 0.9, alongZ ? half * 2 : 0.04), cloth[ci % cloth.length], x, y, z); m.userData.passThrough = true; if (!alongZ) at.banners.push(m); spot('flag', x, y, z, 1.2); };
  let ci = 0;
  for (const x of [-22, -11, 9, 19]) stall(x, ci % 2 ? -31.2 : -38.8, false, ci % 2 ? 1 : -1, ci++);
  for (const z of [-20, -9, 8, 17]) stall(ci % 2 ? 31.2 : 38.8, z, true, ci % 2 ? -1 : 1, ci++);
  for (const x of [20, 10, -9, -20]) stall(x, ci % 2 ? 31.2 : 38.8, false, ci % 2 ? -1 : 1, ci++);
  for (const z of [17, 5, -5]) stall(ci % 2 ? -31.2 : -38.8, z, true, ci % 2 ? 1 : -1, ci++);
  for (const x of [-20, -9, 8]) stall(x, ci % 2 ? -10.2 : -17.8, false, ci % 2 ? 1 : -1, ci++);
  // what it jumps and you vault: a barricade across each street, a way round it at one side
  for (const [x, z, alongZ, m] of [[-2.5, -35.8, true, imp], [34.2, -1.5, false, crate], [2.5, 35.8, true, imp], [-0.5, -14.6, true, crate]]){
    K.box(x, z, alongZ ? 0.35 : 2.6, alongZ ? 2.6 : 0.35, 1.15, m); if (m === imp) K.deco(new THREE.BoxGeometry(alongZ ? 0.75 : 5.3, 0.1, alongZ ? 5.3 : 0.75), stripe, x, 1.17, z);
  }
  for (const [x, z, t] of [[-29, -37.5, 1], [27, -26, 0], [24.6, -24.6, 1], [37.4, -12, 0], [26, 25, 0], [24, 27.4, 1], [-26.4, 26, 0], [-24.4, 24, 0], [-37, 25, 1], [18.6, -6, 0], [13, 7, 0]]) crates(x, z, t);
  for (const [x, z] of [[-31, -31], [31, -39], [39, -31], [39, 31], [31, 39], [-39, 39], [-31, -8.6], [20.4, -18.4], [12, 17.4], [-13.4, 17.4], [7.4, -5.4]]) lamp(x, z);
  for (const [x, z, a] of [[-14, -35, 1], [14, -35, 1], [35, -20, 0], [35, 12, 0], [16, 35, 1], [-14, 35, 1], [-35, 12, 0], [-22, -14, 1], [16, 0, 0]]) across(x, z, !!a, 4.8, 5.2, ci++);

  // ---- the WELL SQUARE ----
  at.basin = null; K.column(-8.4, 1, 2.0, 0.9, wallD, { wallKick: false, seg: 16, taper: 1 }); K.deco(new THREE.CircleGeometry(1.6, 16), water, -8.4, 0.92, 1, -Math.PI / 2); spot('drip', -8.4, 0.6, 1);
  K.column(-8.4, 1, 0.35, 3.0, trim, { wallKick: false, seg: 8 }); K.deco(new THREE.SphereGeometry(0.5, 10, 8), warm, -8.4, 3.3, 1);
  stall(-12.6, 11, true, -1, ci++); stall(-4, 17, false, 1, ci++); stall(6.8, 0, true, 1, ci++); crates(4.6, -4.6, 1); crates(-12.4, -4.6, 0);
}
