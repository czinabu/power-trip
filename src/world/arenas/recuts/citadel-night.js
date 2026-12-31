// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CITADEL AT NIGHT (data/twenty-seven.js): the amphitheatre of world/arenas/sith.js with nobody in it. No cult on the stands, no storm down
   its rods, nothing across the middle of the floor. What is added: a WALL standing by itself on the east side, with chalk on it before the night
   is out; a DOOR under the south stands, and nine children asleep behind it; and a lamp on the floor.
   Handed over as shared.nights: { lamp, chalk, at: where each is, leaf: the two halves of the door } */
import * as THREE from 'three';
import { shared } from '../../../state.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { buildSithArena } from '../sith.js';
import { chalkWall, oilLamp } from '../farmhouse.js';
import { arenaKit } from '../kit.js';

export function buildCitadelNight(L){
  buildSithArena({ ...L, night: true });
  const S = CUT_SPOTS.nights, pal = L.pal || {}, K = arenaKit(), M = (c, r = 0.9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), B = (w, h, d) => new THREE.BoxGeometry(w, h, d), PI = Math.PI;
  const stone = M(pal.stone ?? 0x747e8a), stoneD = M(pal.stoneD ?? 0x505a6c, 0.95), dark = M(pal.dark ?? 0x343850, 0.7, 0.3), wood = M(0x4a3c38, 0.85), iron = M(0x3a3e4c, 0.55, 0.55);
  const live = (m) => { m.traverse(o => { o.userData.noBake = o.userData.passThrough = o.userData.noOutline = true; }); shared.arenaGroup.add(m); return m; }, pic = (...a) => { const m = K.deco(...a); m.userData.passThrough = true; return m; };
  // the wall: what is left of something older than the floor
  const [wx, wz, hx, hz, h] = S.wall; const w = K.box(wx, wz, hx, hz, h, stone); w.userData.noWindows = w.userData.noLens = true;
  pic(B(hx * 2 + 0.7, 0.45, hz * 2 + 0.7), stoneD, wx, 0.22, wz); pic(B(hx * 2 + 0.3, 0.3, hz * 2 + 0.3), stoneD, wx, h, wz); for (const s of [-1, 1]) pic(B(0.7, h + 0.7, hz * 2 + 0.5), stoneD, wx + s * hx, (h + 0.7) / 2, wz);
  pic(B(1.3, 0.8, 0.9), stoneD, wx + hx + 1.1, 0.35, wz + 0.2, 0.1, 0.5, 0.2);
  const chalk = chalkWall(); chalk.mesh.scale.setScalar(1.12); chalk.mesh.position.set(wx, 2.35, wz - hz - 0.02); chalk.mesh.rotation.y = PI; live(chalk.mesh); chalk.mesh.userData.noDetail = chalk.mesh.userData.noLens = true;
  // the door, in a porch of its own under the stands
  const [dx, dz] = S.door, d = 0.9; K.box(dx, dz + d, 3.6, d, 5.6, stoneD).userData.noWindows = true; pic(B(8, 0.6, 2.4), stone, dx, 5.8, dz + d); for (const s of [-1, 1]) pic(B(0.9, 5.6, 0.7), stone, dx + s * 2.5, 2.8, dz - 0.15);
  pic(B(4.3, 0.8, 0.7), stone, dx, 4.9, dz - 0.15); pic(B(4.2, 4.6, 0.1), dark, dx, 2.3, dz - 0.02);
  const leaf = [-1, 1].map(s => { const g = new THREE.Group(); const p = new THREE.Mesh(B(1.96, 4.4, 0.16), wood); g.add(p); for (const y of [-1.5, 0, 1.5]){ const r = new THREE.Mesh(B(1.96, 0.18, 0.22), iron); r.position.y = y; g.add(r); } const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 14), iron); ring.position.set(-s * 0.72, -0.5, -0.16); g.add(ring); g.position.set(dx + s * 1.0, 2.25, dz - 0.14); return live(g); });
  const lamp = oilLamp(iron, dark); lamp.g.scale.setScalar(1.25); lamp.g.position.set(S.lamp[0], 0.02, S.lamp[1]); live(lamp.g);
  shared.nights = { lamp, chalk, leaf, at: { lamp: S.lamp, wall: [wx, wz - hz], door: S.door } };
}
