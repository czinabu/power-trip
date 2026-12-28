// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Story arena (the Mandalorian's prologue): THE SALT FLATS OF ORVANE, where a freighter came down. Two dressings of one
// place (data/missions-finding.js): `crashnight`, the night it fell, burning; `saltflats`, five years on, rusted through,
// with Skye's ship down beside it. The solids are the same in both, so the ground you fought over is the ground you walk.

import * as THREE from 'three';
import { V3 } from '../../utils.js';
import { shared, solids } from '../../state.js';
import { toon, inkify } from '../ink.js';
import { flame } from '../shapes.js';
import { spawnBarrel } from '../hazards.js';
import { arenaKit, seeded } from './kit.js';
import { fieldKit } from './field.js';
import { buildGunship } from './outpost.js';

/* THE SALT FLATS (84 across, half 42). The freighter came in from the south (+z), ploughed a furrow north and slewed
   round broadside at the end of it:
     · the FURROW from the south edge to the wreck: scorched ground between low banks of thrown salt, the ship's own
       plates standing in it for cover;
     · the WRECK in the north (z −22…−32), broken in two with a gap in the middle (x −4…4) you can walk right through:
         - the REAR HALF (x 4…23) is a HOLD you walk into: open at the break, a second way in torn through its south
           wall, a hole in its roof, and at the far end the smuggler's LOCKER somebody shut a child in;
         - the FRONT HALF (x −4…−31) is solid: a climb (crates, a wing stub, the back of the hull) to the high ground;
     · an ENGINE torn off its pylon west of the furrow and a WING lying on its own wreckage to the east (walk under it,
       land on it), cargo spilled between them;
     · open salt to the south-east, where a ship can put down, and to the south-west, where Skye's does. */
export const FLATS_SPOTS = {
  start: [0, 37, Math.PI],            // the south edge, facing the wreck
  gap: [0, -25],                      // the break in the hull
  locker: [20.6, -27],                // inside the rear half, at its far end
  door: [22.2, -27],
  pickup: [9, 31],                    // the night: your ship sets down here, ramp to the north
  skye: [-13, 15],                    // the day: Skye's ship, ramp to the north
  wing: [-8.88, 12.95, 4.1],          // where Rook sits, out on her wing's engine: x, z, how high it is there
  wingUp: [[-7.3, 14.9, 1.6], [-8.9, 15.9, 3.12]],   // and how he gets up to it: her cargo, then the wing
  notches: [-9, -3.4],                // the plate he cut his heights into
  hulk: [-9, -27, 4.6],               // the front half's back: x, z, its height
  rim: [[-34, -12], [34, -8], [-34, 24], [34, 20], [0, 39]],   // where scavengers come from
};

const PLATES = [   // the hull's plates, standing where they came down: hard cover [x, z, half-length, h, alongX]
  [-26, 25, 3, 4.2, 1], [17, 17, 3.2, 4.6, 1], [-27, 4, 3, 4.8, 0], [23, 3, 3.2, 4.4, 1], [-9, -4.6, 3, 3.9, 1], [11, -8, 3.2, 4.6, 1], [32, -14, 3, 4.2, 0], [-31, -16, 3, 4.4, 0],
];
const SCRAP = [    // low wreckage: vault it
  [2, 21, 2.6, 1.55, 1], [-4.5, 9, 2.4, 1.55, 1], [6, 4, 2.4, 1.55, 1], [-16, -13, 2.6, 1.55, 1], [2, -13.5, 2.2, 1.55, 1], [20, -14, 2.4, 1.55, 1], [29, 22, 2.4, 1.55, 0], [-33, 14, 2.4, 1.55, 0],
];
const BANKS = [    // the salt it threw up along the furrow: low, walked over [x, z, hx, hz]
  [-7.4, 29, 1.6, 4.4], [6.6, 27, 1.4, 3.6], [-8.2, 16, 1.5, 4], [7.6, 13.4, 1.5, 4], [-7, 1.6, 1.4, 3.4], [6.8, -3.6, 1.4, 3], [-24, 34, 4, 2], [26, 34, 4, 2.2], [35, 2, 2, 4], [-36, -4, 2, 4],
];

export function buildSaltFlatsArena(L){
  const night = L.layout === 'crashnight', pal = L.pal || {};
  const std = (c, r = 0.85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const hull = std(pal.hull ?? 0x8a8e8c, 0.7, 0.4), hullD = std(pal.hullD ?? 0x4e5258, 0.7, 0.5), rust = std(pal.rust ?? 0x8a4a2c), salt = std(pal.salt ?? 0xc8c0b4, 0.95),
    crate = std(pal.crate ?? 0x7a6650), rock = std(pal.rock ?? 0x9a5444, 0.95), inside = std(pal.inside ?? 0x5c5a60, 0.8, 0.3);
  crate.userData.dressSet = 'cargo';   // (its boxes are dressed as crates and containers: world/dress.js)
  const K = arenaKit(), R = seeded(41), F = fieldKit(K, R);
  const at = shared.anchors = { night, field: [], walls: [], roof: [], hulk: [], ribs: [], cargo: [], engine: null, wing: null, locker: null, bulk: null };   // the pieces redrawn once the layout stands (saltflats-look.js)
  shared.wreck = { night, fires: [], flames: [], smoke: [], door: null, ship: null, plate: null };   // what the missions reach into (game/finding.js)

  // ---- the REAR HALF: a hold you walk into. Two walls, a bulkhead at the far end, a roof with a hole in it ----
  { const z = -27, W = (x, zz, hx, hz, h, m = hull) => { const b = K.box(x, zz, hx, hz, h, m); at.walls.push(b); return b; };
    W(13.7, z - 4.7, 9.7, 0.35, 5.6);                                      // the north wall, whole
    W(6.4, z + 4.7, 2.4, 0.35, 5.6); W(17.9, z + 4.7, 5.5, 0.35, 5.6);     // the south wall, torn open between them (x 8.8…12.4)
    at.bulk = W(23.7, z, 0.4, 5.05, 5.6, hullD);                           // the bulkhead
    // the roof, round the hole the fire made (x 9…13.5, z −30…−25.5): slabs, stood on
    for (const [x, zz, hx, hz] of [[6.5, z, 2.5, 5], [18.8, z, 5.3, 5], [11.2, -31, 2.3, 1], [11.2, -23.7, 2.3, 1.8]]){
      at.roof.push(K.deco(new THREE.BoxGeometry(hx * 2, 0.4, hz * 2), hull, x, 5.8, zz)); K.slab(x, zz, hx, hz, 5.6, 6.0); }
    // the engine room past the bulkhead: solid, its bells to the east
    at.stern = K.box(27.2, z, 3.1, 4.6, 5.0, hullD);
    solids.push({ x: 31.2, z, hx: 1.0, hz: 4.0, h: 4.2, box: true });       // (the bells)
    // the LOCKER: a smuggler's cupboard against the bulkhead, its door on a hinge (live: the first mission pries it open)
    at.locker = K.box(FLATS_SPOTS.door[0] + 0.5, z, 0.7, 1.15, 2.2, inside);
    { const d = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 1.9), toon(pal.hullD ?? 0x4e5258)), wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 6, 14), toon(pal.stripe ?? 0xe0a640)), hub = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.44), wheel.material);
      leaf.position.set(0, 1.06, 0.95); leaf.castShadow = true; inkify(leaf, 0.03); wheel.position.set(-0.12, 1.1, 1.5); wheel.rotation.y = Math.PI / 2; hub.position.copy(wheel.position); d.add(leaf, wheel, hub);
      d.position.set(FLATS_SPOTS.door[0] - 0.24, 0, z - 0.95); d.userData.noBake = d.userData.passThrough = true; d.traverse(o => { o.userData.noBake = o.userData.passThrough = true; });
      if (!night) d.rotation.y = -2.0;   // (five years on it hangs open, as he left it)
      shared.arenaGroup.add(d); shared.wreck.door = d; }
    K.box(19.4, -30.2, 1.0, 1.0, 1.5, crate); K.box(16.6, -30.6, 0.8, 0.8, 1.0, crate, { climbable: true }); K.box(20.6, -23.8, 1.1, 0.8, 1.2, crate);
    K.box(7.2, -30.4, 1.0, 1.0, 1.1, crate, { climbable: true });
    // up onto the roof: spilled containers against the south wall
    K.box(21.4, -20.9, 1.3, 1.0, 1.7, crate); K.box(24.2, -20.8, 1.3, 1.1, 3.5, crate); }

  // ---- the FRONT HALF: a solid hulk to climb. Its back is the high ground over the whole field ----
  { const z = -27;
    at.hulk.push(K.box(-14.5, z, 10.5, 4.7, 4.6, hull));
    at.hulk.push(K.box(-27, z, 2.2, 3.6, 3.9, hull));
    solids.push({ x: -30.2, z, r: 2.4, h: 2.9 });
    at.hulk.push(K.deco(new THREE.SphereGeometry(3.0, 16, 10), hull, -29.4, 1.6, z));
    at.hulk.push(K.box(-17, z, 5, 2.1, 6.2, hullD));                       // the spine and the dorsal gun's ring
    K.box(-12.6, -21.2, 1.2, 1.1, 1.6, crate); K.box(-15.4, -21.1, 1.2, 1.2, 3.2, crate);   // the way up
    K.box(-22.5, -20.9, 3.0, 1.4, 1.3, hullD, { climbable: false }); }      // the stub of its wing, in the salt

  // ---- the ENGINE, torn off its pylon and rolled west of the furrow, and the WING lying on its own wreckage to the east ----
  at.engine = K.box(-18.5, -3, 2.1, 4.2, 3.7, hullD);
  K.box(-15.2, 0.4, 1.0, 1.0, 1.7, crate);
  { const x = 25, z = 11.4;
    at.wing = K.deco(new THREE.BoxGeometry(11, 0.45, 5.2), hull, x, 3.1, z); K.slab(x, z, 5.5, 2.6, 2.85, 3.35);
    for (const [dx, dz, r] of [[-4.4, -1.4, 0.55], [4.2, 1.2, 0.7], [4.6, -1.6, 0.5]]) K.column(x + dx, z + dz, r, 2.9, hullD, { wallKick: false, seg: 7 });
    K.box(x - 7.0, z + 1.4, 1.1, 1.1, 1.6, crate); }

  // ---- the FIELD: plates standing where they fell, low scrap to vault, the banks of the furrow, spilled cargo ----
  for (const w of PLATES) F.wall(w, { body: hull, cap: hullD }, { plate: true });
  for (const w of SCRAP) F.wall(w, { body: hullD, cap: rust }, { jag: true });
  for (const [x, z, hx, hz] of BANKS) F.drift(x, z, hx, hz, salt);
  for (const [x, z, f] of [[13, 24.6, 1], [-20, 13.4, -1], [14.5, -1.6, 1], [-25, -8, -1]]) F.crates(x, z, crate, crate, f);
  for (const [x, z, r, h] of [[-37, 32, 1.6, 2.4], [37, 30, 1.8, 2.8], [38, -28, 1.7, 2.6], [-38, -32, 1.9, 3.0], [-36, 6, 1.2, 1.6]]) F.rock(x, z, r, h, rock, rock);

  // ---- drums: fuel cells thrown clear, where whoever comes down the furrow bunches up ----
  for (const [x, z] of [[-11.5, 6.6], [10.6, -12.2], [-3, -17.6], [27.4, -2.6]]) spawnBarrel(V3(x, 0, z));

  const S = shared.wreck;
  if (night){
    // where it burns (game/finding.js keeps them alight): x, y, z, size
    S.fires = [[-18.5, 3.7, -5.4, 1.5], [-17.6, 3.6, -0.6, 1.1], [27.2, 5, -27, 1.9], [25.4, 5, -29.6, 1.2], [-10, 4.6, -29.4, 1.3], [-24.6, 3.9, -26, 1.1], [3.6, 0, -31, 1.2], [-3.4, 0, -21.4, 0.9], [11.4, 0, -33.4, 1.0], [23, 3.4, 9.8, 1.0], [-4.6, 0, 20.4, 0.6], [16, 0, -11, 0.7]];
    S.smoke = [[-18.5, 5, -4], [27, 6.4, -27], [-12, 6, -28]];
    const hot = new THREE.MeshBasicMaterial({ color: pal.ember ?? 0xffc060, toneMapped: false }), fire = new THREE.MeshBasicMaterial({ color: pal.fire ?? 0xff7a2a, toneMapped: false });
    S.fires.forEach(([x, y, z, k], i) => { for (const [m, r, h, dx] of [[fire, 0.75, 2.1, 0], [hot, 0.42, 1.3, 0.3]]){
      const f = K.deco(flame(r * k, h * k, i * 2 + (dx ? 1 : 0)), m, x + dx * k, y + h * k * 0.46, z + dx * k); f.castShadow = f.receiveShadow = false; Object.assign(f.userData, { noBake: true, passThrough: true, noOutline: true, noLens: true, h: h * k, y }); S.flames.push(f); } });
  } else {
    S.fires = []; S.smoke = [];
    S.plate = [FLATS_SPOTS.notches[0] + 0.9, FLATS_SPOTS.notches[1] - 0.61];   // (where his heights are cut: saltflats-look.js `chalk`)
    // Skye's ship, down with a dead engine: her panels off, her tools out
    const [x, z] = FLATS_SPOTS.skye;
    if (L.ship !== false){ S.ship = buildGunship(x, z, { hull: pal.skye ?? 0xb0583a, dark: pal.hullD ?? 0x4e4a4c, stripe: pal.stripe ?? 0xe0b04a });
    S.ship.glow.color.setHex(0x2c3440); }   // (cold. `ship: false`: after she has flown it out, world/zones/orvane-sets.js)
    K.box(x + 5.6, z + 4.6, 0.7, 0.5, 0.9, crate, { climbable: true });
    { const [cx, cz, h] = FLATS_SPOTS.wingUp[0]; K.box(cx, cz, 0.75, 0.75, h, crate); }
    S.smoke = [[x - 3.9, 4.6, z - 1.2]];
  }
}
