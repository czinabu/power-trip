// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TRACKS of a bounty hunt (game/bounty.js): boot prints along a way through the streets, lit the way this hero sees them
// (warm in the Mandalorian's visor, an echo in the Force, tagged by the trooper's scanner). Only the stretch round the hero
// shows, fading out ahead, so the way on is always there to read and never the whole of it. One instanced mesh, moved along
// with the hero: a trail costs one draw however long it is.

import * as THREE from 'three';
import { shared } from '../state.js';
import { groundAt } from '../world/collision.js';
import { lineAt, lineNear } from './bounty-deal.js';

const T = { back: 5, ahead: 24, gap: 0.82, wide: 0.17, on: 13 };   // m shown behind you and ahead · between prints · either side of the line · how near it you must be to be on it
const N = Math.ceil((T.back + T.ahead) / T.gap) + 2;
const S = { P: null, mesh: null, d: 0, far: 0, off: 0, at: -1, lostT: 0, to: Infinity, t: 0 };
const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), K = new THREE.Vector3(), out = {};

// a boot, flat on the ground, toe along +z: a sole and a heel
function bootGeo(){
  const sole = new THREE.Shape(), heel = new THREE.Shape();
  sole.absellipse(0, 0.09, 0.085, 0.15, 0, Math.PI * 2); heel.absellipse(0, -0.15, 0.062, 0.072, 0, Math.PI * 2);
  return new THREE.ShapeGeometry([sole, heel], 10).rotateX(-Math.PI / 2).rotateY(Math.PI);
}
export function layTrail(P, tint){
  clearTrail();
  if (!P) return;
  S.P = P; S.d = 0; S.far = 0; S.off = 0; S.at = -1; S.lostT = 0; S.to = P.len;
  S.mesh = new THREE.InstancedMesh(bootGeo(), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
  S.mesh.frustumCulled = false; S.mesh.renderOrder = 2; S.mesh.count = 0;
  S.mesh.userData.noBake = true;
  shared.arenaGroup.add(S.mesh);
}
export function clearTrail(){
  if (S.mesh){ if (S.mesh.parent) S.mesh.parent.remove(S.mesh); S.mesh.geometry.dispose(); S.mesh.material.dispose(); S.mesh.dispose(); }
  S.mesh = null; S.P = null;
}
// only this far along it so far (somebody still running lays it as they go)
export const trailTo = (d) => { S.to = d; };
export const trailOn = () => !!S.P;
export const trailInfo = () => S.P ? { d: S.d, far: S.far, len: S.P.len, off: S.off, lost: S.lostT, count: S.mesh.count } : null;
// where it was last seen: the furthest point of it this hero has walked to
export function trailMark(){ const p = lineAt(S.P, Math.min(S.to, S.far + 4), {}); return { x: p.x, z: p.z }; }

export function stepTrail(me, dt){
  if (!S.P) return;
  S.t += dt;
  const n = lineNear(S.P, me.x, me.z);
  S.off = n.off;
  if (n.off < T.on){ S.d = n.d; S.far = Math.max(S.far, n.d); S.lostT = 0; } else S.lostT += dt;
  S.mesh.material.opacity = 0.8 + Math.sin(S.t * 3) * 0.15;
  if (Math.abs(S.d - S.at) < 0.2 && S.shownTo === S.to) return;
  S.at = S.d; S.shownTo = S.to;
  // prints stand at fixed steps of the line, so they stay put as the window slides over them
  const a = Math.max(0, Math.ceil((S.d - T.back) / T.gap)), b = Math.min(Math.floor(S.to / T.gap), Math.floor((S.d + T.ahead) / T.gap));
  let c = 0;
  for (let i = a; i <= b && c < N; i++){
    const d = i * T.gap, p = lineAt(S.P, d, out), s = i % 2 ? 1 : -1;
    const fade = Math.min(1, (S.d + T.ahead - d) / 9, (d - S.d + T.back) / 3 + 0.15);
    const x = p.x + Math.cos(p.yaw) * T.wide * s, z = p.z - Math.sin(p.yaw) * T.wide * s;
    V.set(x, groundAt(x, z, 2.2) + 0.035, z); Qn.setFromAxisAngle(UP, p.yaw + s * -0.12); K.setScalar(Math.max(0.01, 1.25 * fade));
    S.mesh.setMatrixAt(c++, M.compose(V, Qn, K));
  }
  S.mesh.count = c; S.mesh.instanceMatrix.needsUpdate = true;
}
