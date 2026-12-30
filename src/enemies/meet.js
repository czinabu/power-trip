// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BLADES MEET (tuning: data/duel.js DUEL.meet) — a duellist who means to turn your cut brings its weapon to YOUR BLADE, wherever that is
   this frame, instead of to a set pose on roughly the right side. Whether it gets there is what decides the cut:
   player/jedi/clash.js meetBlades turns a cut only where the two blades cross, and one that reaches the body without
   having met a blade lands (enemies/duel.js duelDefend `unmet`).
   `meets` (duel.js) says whether it is trying and how quick it is. While your blade is still in its chamber the weapon goes out
   to the side the cut will come in on (its form's block: BLOCK_POSE), and once the cut is loose it is turned onto the nearest
   part of your blade it can reach. Both go over the pose the AI set: laid on after enemies/flow.js flowPose and lifted
   off again by its flowReset, so nothing that eases from the pose drifts. The host's foes and a co-op guest's puppets
   both run it, each against the cuts made on their own screen. */

import * as THREE from 'three';
import { DUEL } from '../data/duel.js';
import { G, player } from '../state.js';
import { foeBlade } from '../player/jedi/clash.js';
import { bladeSegment, farBladeSegment, offBladeSegment } from '../player/jedi/bladehit.js';
import { meets, blockArm, cutDir } from './duel.js';
import { holdBlock, heldAt } from './foestance.js';

const v = () => new THREE.Vector3();
const HB = v(), HT = v(), FB = v(), FT = v(), PV = v(), C = v(), A = v(), B = v(), BEST = v(), D = v();
const Q = new THREE.Quaternion(), PQ = new THREE.Quaternion(), I = new THREE.Quaternion(), E1 = new THREE.Euler();
const SEGS = [bladeSegment, farBladeSegment, offBladeSegment];
const N = 8;

/* the point on your blades to go to: the nearest to its chest that its weapon can touch, `r0` to `r1` from what it turns on */
function goal(chest, pivot, r0, r1){
  let best = Infinity;
  const sw = player.swing, near = sw && sw.anim && sw.t / sw.dur < sw.anim.ts;   // (up to the strike it is the staff's near blade that cuts: jedi/bladehit.js)
  for (const seg of SEGS){
    if ((near && seg === farBladeSegment) || !seg(HB, HT)) continue;
    for (let i = 1; i <= N; i++){
      A.lerpVectors(HB, HT, i / N);
      const d = A.distanceTo(pivot), miss = Math.max(0, r0 - d, d - r1);
      const s = A.distanceTo(chest) + miss * 4;
      if (s < best){ best = s; BEST.copy(A); }
    }
  }
  return best < Infinity;
}

export function meetCut(e, dt){
  if (!e.dp || e.dead) return;
  const sw = player.swing, want = sw ? meets(e, sw) : null;
  let M = e.meet;
  if (!want && !M) return;
  if (!M) M = e.meet = { sw: null, t: 0, k: 0, h: 0, on: new THREE.Quaternion(), q: new THREE.Quaternion() };
  if (want){
    if (M.sw !== sw){ M.sw = sw; M.t = 0; M.h = 0; M.dir = e.blockDir = cutDir(sw); }   // (the block for the way it is coming)
    e.blockDirAt = G.gt;
    M.t += dt;
    if (M.t > want.wait) M.k = Math.min(1, M.k + dt / want.time);
    if (sw.t / sw.dur >= ((sw.anim && sw.anim.tc) || 0.25) * 0.9) M.h = Math.min(1, M.h + dt / DUEL.meet.home);   // loose
  } else if ((M.k -= dt / DUEL.meet.back) <= 0){ e.meet = null; return; }
  const F = e.flow, t = F && F.arm, u = e.group.userData, node = u.staff || u.weaponArm;
  if (!(M.k > 0) || !t || !t.has || t.node !== node || node.userData.cut) return;
  // a form's own block is on already, in the hero's shape (enemies/foestance.js): only the last of the way to your blade is left
  const own = holdBlock(e);
  if (want && own) M.on.identity();
  else if (want){
    const p = blockArm(e, want.line);
    if (u.staff) E1.set(p[1], node.rotation.y, p[0]); else E1.set(p[0], 0, p[1]);
    M.on.setFromEuler(E1).multiply(I.copy(node.quaternion).invert());
  }
  if (want && !(M.h > 0)) M.q.copy(M.on);
  if (want && M.h > 0 && foeBlade(e, FB, FT)){
    const g = e.group.position, s = e.group.scale.x || 1;
    node.getWorldPosition(PV); C.set(g.x, g.y + 1.35 * s, g.z);
    // how far from what it turns on the weapon runs: a staff through its own middle, a blade on out from the shoulder
    const r1 = Math.max(FB.distanceTo(PV), FT.distanceTo(PV)) * 0.96;
    const r0 = u.staff ? 0.1 : Math.min(r1, FB.distanceTo(PV) * 1.05);
    if (goal(C, PV, r0, r1)){
      const d = BEST.distanceTo(PV);
      // the point on its weapon that far out
      if (u.staff){ A.copy(FT); if (D.subVectors(FB, PV).dot(B.subVectors(BEST, PV)) > D.subVectors(FT, PV).dot(B)) A.copy(FB); A.sub(PV); }
      else {
        let near = Infinity;
        for (let i = 0; i <= N; i++){ D.lerpVectors(FB, FT, i / N); const m = Math.abs(D.distanceTo(PV) - d); if (m < near){ near = m; A.copy(D); } }
        A.sub(PV);
      }
      B.subVectors(BEST, PV);
      if (A.lengthSq() > 1e-4 && B.lengthSq() > 1e-4){
        Q.setFromUnitVectors(A.normalize(), B.normalize());   // (in the world: into its parent's frame, as clash.js seatFoeBlade)
        node.parent.getWorldQuaternion(PQ);
        M.q.copy(M.on).slerp(I.copy(PQ).invert().multiply(Q).multiply(PQ), M.h);
      }
    }
  }
  const k = M.k * M.k * (3 - 2 * M.k);
  node.quaternion.premultiply(Q.identity().slerp(M.q, k));
  if (own) heldAt(e); else t.out.copy(node.quaternion);
  node.updateWorldMatrix(false, true);
}
/* a clash has moved the weapon by hand (clash.js): it stays where it was put and the AI eases it home from there. Its angles
   are written the way nearest the pose it left, so easing them never takes it the long way round. */
const E2 = new THREE.Euler();
export function meetDone(e){
  const t = e.flow && e.flow.arm;
  e.meet = null;
  if (!t || !t.node) return;
  const r = t.node.rotation, h = t.euler, P = Math.PI, near = (a, b) => a - Math.round((a - b) / (2 * P)) * 2 * P;
  const x1 = near(r.x, h.x), y1 = near(r.y, h.y), z1 = near(r.z, h.z), x2 = near(r.x + P, h.x), y2 = near(P - r.y, h.y), z2 = near(r.z + P, h.z);
  const far = (x, y, z) => Math.abs(x - h.x) + Math.abs(y - h.y) + Math.abs(z - h.z);
  E2.set(x1, y1, z1);
  if (far(x2, y2, z2) < far(x1, y1, z1)) E2.set(x2, y2, z2);
  r.copy(E2);
}
