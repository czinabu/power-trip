// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NIGHT THEY WALK OUT (data/kesh-quests.js NIGHT; the quest's `leave` step, game/zone-quests.js). The muster sounds and the men get up from
// their fires, a few at a time, and make for the road; along it, two by two, a column goes up over the pass and down to the landing, and
// gunships lift out over your head with the last of the old war in them. Once they are gone their fires burn on with a helmet at every seat.
//
// It is all to look at: the fight in the pass is the quest's. Each screen plays its own, from the moment its quest gets to the step.

import * as THREE from 'three';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { navRoute } from '../enemies/nav.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { craftMesh } from '../world/craft/index.js';
import { toon, inkify } from '../world/ink.js';
import { landY } from '../data/zone-kesh.js';
import { NIGHT as D } from '../data/kesh-quests.js';

const N = { on: false, root: null, t: 0, end: null, C: [], ships: [], risen: 0, helms: null, body: null, cell: null };
export const nightNow = () => ({ on: N.on, t: N.t, end: N.end, risen: N.risen, helmets: !!(N.helms && N.helms.visible), ships: N.ships.filter(s => s.g.visible).length });   // (tests)
const L = []; let LONG = 0; for (let i = 1; i < D.road.length; i++){ const [ax, az] = D.road[i - 1], [bx, bz] = D.road[i], l = Math.hypot(bx - ax, bz - az); L.push([ax, az, (bx - ax) / l, (bz - az) / l, l, LONG]); LONG += l; }
const PAIRS = Math.ceil(LONG / D.gap), ROUND = PAIRS * D.gap;
const along = (s) => { const q = L.find(q => s <= q[5] + q[4]) || L[L.length - 1], d = s - q[5]; return [q[0] + q[2] * d, q[1] + q[3] * d, q[2], q[3]]; };

export function startNight(root, body, cell){ Object.assign(N, { on: false, root, t: 0, end: null, C: [], ships: [], risen: 0, helms: null, body, cell }); }
export function nightBegins(){ if (N.on) return; N.on = true; N.t = 0; N.end = null; N.risen = 0; }
export function nightEnds(){ if (N.on && N.end == null) N.end = N.t; }

/* the seats: whether a man has got up from his yet, and where he is on his way to the road. null: sat where he was · false: gone */
export function risen(s, i, n){
  if (!N.on) return null; const t = N.t - 1.5 - i / n * 26; if (t < 0) return null; if (t < 1.2) return { x: s.x, z: s.z, yaw: s.yaw, clip: 'stand', ph: 0 };
  if (!s.way){ s.way = navRoute(s.x, s.z, 0, 14, 0, 9000) || [[s.x, s.z]]; s.far = 0; let x = s.x, z = s.z; s.way = s.way.map(([a, b]) => { const l = Math.hypot(a - x, b - z), q = [x, z, a, b, l, s.far]; s.far += l; x = a; z = b; return q; }); }
  const d = (t - 1.2) * D.pace * 1.15; if (d >= s.far) return false; const q = s.way.find(q => d <= q[5] + q[4]), k = q[4] ? (d - q[5]) / q[4] : 0;
  return { x: q[0] + (q[2] - q[0]) * k, z: q[1] + (q[3] - q[1]) * k, yaw: Math.atan2(q[2] - q[0], q[3] - q[1]), clip: 'walk', d };
}
export function seatsAsWere(rows){ for (const r of rows) for (const s of r.at) s.way = null; }

/* a helmet left at every seat */
export function helmets(rows, show){
  if (!show){ if (N.helms) N.helms.visible = false; return; }
  if (!N.helms){
    const at = rows.flatMap(r => r.at), g = N.helms = new THREE.Group(), O = new THREE.Object3D(); g.name = 'kesh-helmets';
    const dome = new THREE.SphereGeometry(0.17, 12, 9).scale(0.92, 1.08, 1.05), visor = new THREE.BoxGeometry(0.25, 0.045, 0.06), nose = new THREE.BoxGeometry(0.05, 0.13, 0.06), jaw = new THREE.CylinderGeometry(0.16, 0.13, 0.12, 12);
    for (const [geo, col, y, z] of [[dome, 0xd2cec4, 0.2, 0], [jaw, 0xb8b2a4, 0.09, 0], [visor, 0x1a1c22, 0.2, 0.15], [nose, 0x1a1c22, 0.13, 0.15], [new THREE.BoxGeometry(0.05, 0.05, 0.33), 0xa8742a, 0.375, -0.02]]){
      const m = new THREE.InstancedMesh(geo, toon(col), at.length); m.castShadow = true; m.frustumCulled = false; m.userData.noBake = true;
      at.forEach((s, i) => { O.position.set(s.x, groundAt(s.x, s.z, 1) + (s.up ? 0 : 0.42), s.z); O.rotation.set(0, s.yaw + (i % 5 - 2) * 0.12, 0); O.updateMatrix(); O.translateY(y); O.translateZ(z); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); g.add(m);
    }
    N.root.add(g);
  }
  N.helms.visible = true;
}

/* once a frame (game/kesh.js) */
export function updateNight(dt){
  if (!N.on) return; N.t += dt; const me = playerPos(), T = N.t - 6;   // (the first of them are on the road a while after the muster)
  if (N.C.length < 2){ const i = N.C.length; const C = crowdOf(null, PAIRS, { body: N.body(!!i), id: 'kesh' + !!i, clips: FOLK_CLIPS, cell: N.cell }); N.C.push(C); N.root.add(C.group); }
  let left = 0;
  N.C.forEach((C, side) => { C.step(dt);
    for (let i = 0; i < PAIRS; i++){
      const run = T * D.pace - i * D.gap, s = ((run % ROUND) + ROUND) % ROUND, born = T - s / D.pace;   // (born: when this one set foot on the road)
      if (run < 0 || s > LONG || (N.end != null && born > N.end - 6)){ C.hide(i); continue; }
      const [x, z, dx, dz] = along(s), w = (side ? 1 : -1) * (D.side + Math.sin(i * 7.3 + side) * 0.18); left++;
      const px = x + dz * w, pz = z - dx * w; C.set(i, px, landY(px, pz), pz, Math.atan2(dx, dz), Math.hypot(px - me.x, pz - me.z) < 5 && i % 3 === 0 ? 'walk' : 'walk', s / C.look.strides.walk + i * 0.37);
    } C.flush(); });
  N.risen = left;
  // the gunships, out over the pass
  if (!N.ships.length) for (let i = 0; i < 2; i++){ const g = craftMesh('gunship', { color: 0xc8c0b0, color2: 0x8a3a2a }, true); g.scale.setScalar(0.64); g.name = 'kesh-gunship'; g.traverse(o => { Object.assign(o.userData, { noBake: true, noSolid: true, passThrough: true }); }); g.visible = false; N.ships.push({ g }); N.root.add(g); }
  const S = D.ships; N.ships.forEach((s, i) => {
    const t = N.t - S.first - i * S.every, cyc = Math.floor(t / (S.every * 2)), u = (t - cyc * S.every * 2) / S.climb, went = N.t - u * S.climb;
    s.g.visible = t >= 0 && u <= 1 && !(N.end != null && went > N.end + 24); if (!s.g.visible) return;
    const x = (i ? 13 : -9) * (1 - u), z = 196 - 430 * u * u, y = 3 + 74 * Math.pow(u, 1.25); s.g.position.set(x, y, z); s.g.rotation.set(-0.16 * Math.sin(u * Math.PI), Math.PI, Math.sin(N.t * 0.8 + i) * 0.04);
  });
  if (N.end != null && !left && N.t > N.end + 60){ N.on = false; for (const C of N.C) C.group.visible = false; for (const s of N.ships) s.g.visible = false; }
}
