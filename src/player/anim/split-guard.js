// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* JAR'KAI'S SPLIT GUARD (data/two-blades.js, player/jedi/two-blades.js): through a cut made with one saber the other hand has no share in it. It
   holds a block (data/blocks.js) between him and whoever it is held against, turned toward that one and to the way their blow comes, while the chest
   turns under it with the cut. anim/saber.js cutAt puts it in place of that hand's own keys, so the arms are planned for it like any other. */

import * as THREE from 'three';
import { SPLIT_GUARD } from '../../data/two-blades.js';
import { MIRROR_DIR } from '../../data/blocks.js';
import { blockCover } from './blocks.js';
import { slerpDir, arcLerp } from './ik.js';

const Y = new THREE.Vector3(0, 1, 0), S = SPLIT_GUARD, clamp = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep;
const OWN = { L: 'R', HL: 'H', LL: 'LR', T: 'R' };   // a blow from across is met on the side this saber is on
/* where the saber on guard wants to be: `at` = { hand, blade } as the cover has it, for the lead hand (the off hand's is that turned over) */
export function splitStand(dt, sw, grip, offGrip){
  const s = sw.split, off = s.hand === 'off';   // (s.from: the way the blow comes, s.to: the way to whoever it is held against. jedi/two-blades.js splitWatch)
  const own = s.from && (off ? MIRROR_DIR[s.from] : s.from);
  s.dir = own ? OWN[own] || own : s.dir || 'R';
  const C = blockCover(off ? offGrip : grip, 'jarkai', s.dir);
  // (the way to it from where he faces, + to the saber's own side)
  const to = s.to != null ? s.to * (off ? -1 : 1) : 0.4, yaw = clamp(to, -0.25, S.aim);
  const W = s.want || (s.want = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3() });
  W.hand.copy(C.hand).applyAxisAngle(Y, yaw * S.arm); W.blade.copy(C.blade).applyAxisAngle(Y, yaw);
  _ax.set(Math.cos(to), 0, -Math.sin(to)); W.blade.applyAxisAngle(_ax, S.out);
  W.pole.copy(C.pole).applyAxisAngle(Y, yaw * S.arm * 0.5);
  if (off){ W.hand.x *= -1; W.blade.x *= -1; W.pole.x *= -1; }
  if (!s.at) s.at = { hand: W.hand.clone(), blade: W.blade.clone(), pole: s.pole.clone() };
  else { const k = 1 - Math.exp(-14 * dt); s.at.pole.lerp(W.pole, k * 0.8); arcLerp(s.at.hand, W.hand, k, PIVOT, s.at.hand); slerpDir(s.at.blade, W.blade, k, s.at.blade); }
}
const PIVOT = new THREE.Vector3(0, 0.12, 0.04);
/* ...and where it is `t` seconds into the cut, with the chest turned by `twist`: `from` the hold it had as the cut began */
export function splitAt(sw, T, t, twist, H, B){
  const s = sw.split, from = T.start, u = ss(t, 0, S.up), back = -twist * S.back;
  B.copy(s.at.hand).applyAxisAngle(Y, back); arcLerp(from.hand, B, u, PIVOT, H);
  H.y = Math.max(H.y, -0.6);
  slerpDir(from.blade, _b.copy(s.at.blade).applyAxisAngle(Y, back), u, B);
  // (the blow taken and none on its way: it is already coming home as the cut ends)
  if (s.home > 0.01){ arcLerp(_w.copy(H), T.rest.hand, s.home, PIVOT, H); slerpDir(_w.copy(B), T.rest.blade, s.home, B); }
  // onto the weapon that comes: the arm goes out to it, and the wrist makes up what the arm can't
  if (!(s.near > 0.01)) return;
  const C = s.C, on = clamp(_w.subVectors(C, H).dot(B), 0.35, 0.95);
  _w.copy(C).addScaledVector(B, -on).sub(H).clampLength(0, S.far); H.addScaledVector(_w, s.near);
  _w.subVectors(C, H); if (_w.lengthSq() < 0.04) return;
  const a = B.angleTo(_w.normalize()); if (a > 0.01) slerpDir(B, _w, Math.min(1, S.tip / a) * s.near, B);
}
/* the point their weapon will be met at, in chest space (`local`: how to get there), eased in and out so the arm never snaps to it */
export function splitNear(sw, dt, late, local){
  const s = sw.split, k = 1 - Math.exp(-dt * 22);
  if (s.contact){ const c = local(s.contact, _w); if (s.C) s.C.lerp(c, s.near > 0.2 ? k * 1.4 > 1 ? 1 : k * 1.4 : 1); else s.C = c.clone(); }
  s.home = (s.home || 0) + ((late && !s.contact && !s.due ? S.home : 0) - (s.home || 0)) * (1 - Math.exp(-dt * 9));
  s.near = (s.near || 0) + ((s.contact ? 1 : 0) - (s.near || 0)) * (s.contact ? k : k * 0.5);
}
const _ax = new THREE.Vector3(), _b = new THREE.Vector3(), _w = new THREE.Vector3();
export const splitCuts = sw => !!(sw && sw.split) && (sw.split.hand === 'off' ? 'main' : 'off');   // which saber the cut is made with
