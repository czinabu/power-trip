// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CAPTAIN VORN AT THE MARSHAL'S GATE (data/returns.js warcamp; the engine: game/returns.js). He came out of the foundry in the back of
// your gunship, and he built this gate: he turns the guns on its towers round on the company coming at you, every twelve seconds. Or
// you left him to the fire, and partway through the stand he is one of the ones coming.

import * as THREE from 'three';
import { enemies } from '../../state.js';
import { scene } from '../../engine/renderer.js';
import { V3 } from '../../utils.js';
import { event } from '../../audio/events.js';
import { dispose } from '../twists/kit.js';
import { castBody, stepBody, dropBody, turnBody, unarm, visor, VISOR } from '../bodies.js';
import { reachFor } from '../shoulder.js';
import { commsSpeaker } from '../story.js';
import { beamGun } from './beam.js';

const _p = new THREE.Vector3();
// a gun on its post: its two barrels look along +z
function turret([x, y, z]){
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6, metalness: 0.5 }), lit = new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }), head = new THREE.Group();
  const add = (to, geo, m, px, py, pz, rx = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.rotation.x = rx; q.castShadow = true; to.add(q); return q; };
  add(g, new THREE.CylinderGeometry(0.34, 0.5, 0.7, 10), dark, 0, 0.35, 0); add(head, new THREE.BoxGeometry(0.9, 0.62, 1.1), dark, 0, 0, 0); add(head, new THREE.BoxGeometry(1.3, 0.9, 0.12), dark, 0, 0.05, 0.52);
  for (const s of [-1, 1]) add(head, new THREE.CylinderGeometry(0.08, 0.1, 1.7, 8), dark, s * 0.27, 0.02, 1.25, Math.PI / 2);
  add(head, new THREE.BoxGeometry(0.5, 0.1, 0.06), lit, 0, 0.38, 0.6); head.position.y = 1.0; g.add(head); g.position.set(x, y, z); g.userData.noBake = true; scene.add(g);
  return { g, head, lit, yaw: Math.PI, kick: 0 };   // (they looked out over the approach, at you)
}
export const GUNS = {
  begin(A){ const [x, z, yaw] = A.W.at; A.T = A.W.guns.map(turret); A.guns = A.W.guns.map(() => beamGun(A.W, 0xffb060)); A.F = castBody(A.W.who, x, z, yaw); if (A.F){ unarm(A.F); A.F.g.userData.noBake = true; } for (const T of A.T) T.head.rotation.y = T.yaw; },
  step(A, dt, host){
    const W = A.W, c = Math.max(0, A.t - 2.4) % (W.burst + W.rest), live = A.on && A.t > 2.4 && c < W.burst, F = A.F;
    if (A.t > 1.2 && !A.lit){ A.lit = true; for (const T of A.T) T.lit.color.setHex(0x5ab8ff); event('klaxon', V3(0, 5, -10), { n: 2 }); }
    if (A.t > 2.4 && Math.floor((A.t - 2.4) / (W.burst + W.rest)) !== A.turn && A.on){ A.turn = Math.floor((A.t - 2.4) / (W.burst + W.rest)); if (A.turn === 1) A.close(); }
    A.T.forEach((T, i) => {
      const at = V3(...W.guns[i]).setY(W.guns[i][1] + 1.02), e = A.lit ? A.guns[i].aim(at) : null; A.guns[i].step(dt);
      const p = e ? e.group.position : { x: at.x, y: 0, z: A.lit ? 40 : -40 }, want = Math.atan2(p.x - at.x, p.z - at.z), d = Math.atan2(Math.sin(want - T.head.rotation.y), Math.cos(want - T.head.rotation.y));
      T.head.rotation.y += Math.sign(d) * Math.min(Math.abs(d), dt * 2.4); T.head.rotation.x = e ? Math.min(0.5, Math.atan2(at.y - 1, Math.hypot(p.x - at.x, p.z - at.z))) : 0.05;
      if (live && e && Math.abs(d) < 0.25){ T.head.updateMatrixWorld(true); A.guns[i].fire(dt, T.head.localToWorld(_p.set((A.t * 9 | 0) % 2 ? 0.27 : -0.27, 0.02, 2.1)).clone(), e, host); }
    });
    if (F){
      const [x, z, yaw] = W.at, k = Math.min(1, Math.max(0, A.t - 0.6)); turnBody(F.g, yaw, dt, 5); stepBody(F, dt, { face: yaw, talk: commsSpeaker() === W.who, bow: 0.1 }); visor(F.g, 1, VISOR.blue);
      for (const s of [-1, 1]) reachFor(F.g, s, F.g.localToWorld(_p.set(0.2 * s + Math.sin(A.t * 5 + s) * 0.05, 1.16 + Math.sin(A.t * 7 + s * 2) * 0.03, 0.55)), k);
    }
  },
  end(A){ for (const T of A.T){ scene.remove(T.g); dispose(T.g); } for (const g of A.guns) g.end(); if (A.F){ for (const s of [-1, 1]) reachFor(A.F.g, s, null, 0); dropBody(A.F); } },
};

/* ---------- or one of them ---------- */
export const FOE = {
  begin(A, host){ if (host) A.e = A.API.named({ ...A.W.foe, at: A.W.at }, A.W.at); },
  step(A, dt, host){ if (!host || !A.e) return; if (A.e.dead || !enemies.includes(A.e)){ A.close(); return false; } if (A.on && A.API.goal() && !A.e.goal) A.e.goal = A.API.goal(); },
};
