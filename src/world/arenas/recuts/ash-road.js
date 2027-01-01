// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ASH ROAD's own plan (data/recuts.js; the world is Mustafar): one black road through the fire, and a gate at the end of it.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { spot } from '../../spots.js';
import { rockArch } from '../../shapes.js';
import { solidsChanged } from '../../collision.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, toLine, mat, glow, picture, RISER } from './kit.js';

/* THE ROAD (half-size 56). You come in from the south and it winds, so you see the next stretch of it across the fire
   before you walk it:
     · two LAKES of lava between the legs of the road (z 22 to 32, and -1 to 8), and rock 8 to 14 m high everywhere else;
     · the RIVER straight across it at z -20 to -32, with no bridge: three stones lie under it, and come up when they are asked to
       (shared.ash.stones; game/ash-road.js);
     · the YARD on the far bank, open to the east, and the ACADEMY's landing over it: a gate, and one window with nothing lit in it. */
export function buildAshRoad(L){
  const pal = L.pal || {}, S = CUT_SPOTS.ash, C = pal.molten ?? 0xff7a1e;
  const basalt = mat(pal.basalt ?? 0x78688a), dark = mat(pal.basaltD ?? 0x5c5070), crust = mat(0x584a5e), stone = mat(0x6e6480, 0.85), slab = mat(0x5a5066, 0.8), trim = mat(pal.metalD ?? 0x545870, 0.6, 0.6), black = glow(0x0a070c), molten = glow(C, { fog: false });
  const { K, R, land, burn } = recutKit(L, 331), box = K.box; K.box = (...a) => { const m = box(...a); m.userData.noWindows = true; return m; };   // (nobody lives in the rock, and nothing is lit up at the gate)
  shared.anchors = { done: true };
  const [r0, r1] = S.river, inLake = (x, z, m = 0) => S.lakes.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const river = (x, z) => z < r0 && z > r1 && Math.abs(x) < 40, yard = (x, z) => z < r1 + 0.1 && z > -47 && x > -16 && x < (z < -36 ? 46 : 18), landing = (x, z) => z <= -45 && z > -55 && Math.abs(x) < 10;
  const open = (x, z) => toLine(S.road, x, z) < S.half || inLake(x, z) || river(x, z) || yard(x, z) || landing(x, z);

  // ---- the ROCK: columns of cooled basalt, stepped back from the road ----
  land(open, (x0, x1, z0, z1, f) => {
    const h = (f ? 7 : 11) + R() * 4, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, cx = x0 + hx, cz = z0 + hz;
    K.box(cx, cz, hx, hz, h, R() < 0.5 ? basalt : dark).castShadow = !!f;
    const face = (a, b, fixed, ax, out) => { for (let t = a + 0.6; t < b; t += 1.15 + R() * 0.5){
      const s = h * (0.45 + R() * 0.75), r = 0.75 + R() * 0.35, m = picture(K.deco(new THREE.CylinderGeometry(r * 0.94, r, s, 6), R() < 0.55 ? basalt : R() < 0.6 ? dark : crust, ax ? t : fixed + out * 0.12, s / 2, ax ? fixed + out * 0.12 : t, 0, R(), 0)); m.castShadow = true;
      if (R() < 0.3){ const d = picture(K.deco(new THREE.DodecahedronGeometry(0.34 + R() * 0.35, 0), crust, ax ? t : fixed + out * 1.0, 0.1, ax ? fixed + out * 1.0 : t, R() * 3, R() * 3, 0)); d.castShadow = true; } } };
    if (f.includes('n')) face(x0, x1, z0, true, -1); if (f.includes('s')) face(x0, x1, z1, true, 1); if (f.includes('w')) face(z0, z1, x0, false, -1); if (f.includes('e')) face(z0, z1, x1, false, 1);
  }, { max: 10 });
  // needles and arches over the road, to walk under
  for (const [x, z, ry] of [[-14, 40, 0.15], [-29, 29, 1.45], [27, 9, 1.3]]) picture(K.deco(rockArch(17, 9, 2.4, 7 + Math.round(z)), dark, x, 0, z, 0, ry + Math.PI / 2, 0)).castShadow = true;

  // ---- the FIRE ----
  const fire = (x0, x1, z0, z1) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    picture(K.deco(new THREE.PlaneGeometry(w, d), molten, cx, 0.05, cz, -Math.PI / 2));
    for (const [ax, len, fix] of [[1, w, z0], [1, w, z1], [0, d, x0], [0, d, x1]]) for (let t = 0.4; t < len; t += 0.95 + R() * 0.5){   // a rim of broken crust
      const m = picture(K.deco(new THREE.DodecahedronGeometry(1, 0), R() < 0.6 ? crust : dark, ax ? x0 + t : fix, 0.02, ax ? fix : z0 + t, R() * 3, R() * 3, R() * 3)); m.scale.set(0.55 + R() * 0.45, 0.3 + R() * 0.2, 0.5 + R() * 0.4);
    }
    for (let k = 0; k < w * d / 7; k++) picture(K.deco(new THREE.CylinderGeometry(0.4 + R() * 0.75, 0.5 + R() * 0.75, 0.06, 5 + (R() * 3 | 0)), crust, x0 + 1 + R() * (w - 2), 0.08, z0 + 1 + R() * (d - 2), 0, R() * 3, 0));   // skin adrift on it
    burn(x0, cz, x1, cz, d / 2 - 0.35, C, 16); spot('lava', cx - w * 0.28, 0.1, cz); spot('lava', cx + w * 0.28, 0.1, cz);
  };
  for (const [a, b, c, d] of S.lakes) fire(a, b, c, d);
  fire(-40, 40, r1, r0);

  // ---- the three STONES under the river, cooled by nothing but whoever holds them up. Solid only while they are up ----
  const stones = S.stones.map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, -1.6, z); g.userData.noBake = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.05, 0.7, 7), slab); top.scale.z = 0.82; top.rotation.y = i * 0.7; top.position.y = 0.1; top.receiveShadow = true; g.add(top);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.4, 0.12, 7), glow(0xff5a18, { fog: false })); rim.scale.z = 0.84; rim.rotation.y = i * 0.7; rim.position.y = -0.28; g.add(rim);
    g.traverse(m => { m.userData.passThrough = true; m.userData.noBake = true; }); shared.arenaGroup.add(g);
    // (its floor is made by the kit, so everything that reads a floor reads it, and taken out again until it is up)
    const n = solids.length, seat = K.box(x, z, 2.1, 2.05, RISER, slab, { climbable: true, step: true }); seat.visible = false; seat.userData.noBake = true;
    return { g, x, z, solids: solids.splice(n) };
  });
  solidsChanged();

  // ---- the ACADEMY: a landing, a gate, and one window ----
  const top = RISER * 2, [gx, gz] = S.gate;
  K.box(0, -50, 9, 4.4, top, slab, { climbable: true, step: true });
  K.box(0, -45.05, 5, 0.65, RISER, stone, { climbable: true, step: true });
  for (const s of [-1, 1]){
    K.box(s * 6.6, gz - 1.9, 4.4, 1.5, 13, stone);                       // the wall either side of the way in
    const t = K.box(s * 12.5, gz - 1.5, 2.6, 2.6, 19, dark); t.castShadow = true;
    for (let k = 0; k < 5; k++) picture(K.deco(new THREE.BoxGeometry(0.5, 16 - k * 2.4, 0.7), k % 2 ? stone : slab, s * (3.1 + k * 1.75), (16 - k * 2.4) / 2, gz - 0.28)).castShadow = true;   // ribs, down from the gate
    K.box(s * 8.4, -46.1, 0.5, 0.5, top + 1.5, stone); picture(K.deco(new THREE.OctahedronGeometry(0.42), trim, s * 8.4, top + 2.0, -46.1));
  }
  K.box(0, gz - 3, 2.6, 0.5, 13, stone); picture(K.deco(new THREE.BoxGeometry(4.4, 5.6, 0.1), black, gx, top + 2.8, gz - 2.45));   // (the dark inside)
  picture(K.deco(new THREE.BoxGeometry(5.4, 7.6, 1.6), stone, 0, top + 9.6, gz - 1.7));
  for (const s of [-1, 1]) picture(K.deco(new THREE.BoxGeometry(0.9, 3.4, 1.7), slab, s * 1.55, top + 5.6, gz - 1.6, 0, 0, s * 0.62));   // its pointed head
  spot('gate', gx, top + 2, gz - 1);
  // the window: dark until somebody lights it
  const wx = -4.3, wy = top + 3.1, wz = gz - 0.36;
  picture(K.deco(new THREE.BoxGeometry(1.25, 1.7, 0.14), slab, wx, wy, wz)); picture(K.deco(new THREE.BoxGeometry(0.92, 1.36, 0.1), black, wx, wy, wz + 0.05));
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.3, 0.05), glow(0xffc070, { fog: false })); pane.position.set(wx, wy, wz + 0.12); pane.visible = false; pane.userData.noBake = pane.userData.passThrough = true; shared.arenaGroup.add(pane);
  for (const [w, h] of [[0.07, 1.36], [0.92, 0.07]]) picture(K.deco(new THREE.BoxGeometry(w, h, 0.08), slab, wx, wy, wz + 0.17));

  // what is left of whoever came this way before: cairns by the road
  for (const [x, z] of [[-6.4, 43.6], [-34, 31], [-12, 11.8], [19.6, 11.6], [12, -9.4]]) for (let k = 0; k < 4; k++){ const m = picture(K.deco(new THREE.DodecahedronGeometry(0.42 - k * 0.08, 0), k % 2 ? slab : crust, x + (R() - 0.5) * 0.1, 0.24 + k * 0.42, z, R() * 3, R() * 3, 0)); m.scale.y = 0.6; m.castShadow = true; }
  // the YARD: broken rock to fight round
  for (const [x, z, r, h] of [[-10, -37, 1.1, 1.5], [9.5, -43, 1.2, 1.6], [20, -38.5, 1.1, 1.5], [28, -44, 1.3, 2.0]]) K.column(x, z, r, h, basalt, { wallKick: false, seg: 6, taper: 0.9 });
  shared.ash = { stones, lamp: { pane, at: [wx, wy, wz + 0.7] }, top };
}
