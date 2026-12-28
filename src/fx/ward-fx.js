// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE FORCE BARRIER LOOKS LIKE (player/jedi/ward.js). No shell round him: grit lifts off the floor and hangs in the
// air, slow ripples run out from his open palm, and whatever he has stopped trembles where it stopped. One of these per
// Jedi on screen (this browser's own, and one per co-op partner: net/partner-fx.js).

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G } from '../state.js';
import { V3, rand } from '../utils.js';
import { inkSprite, sparks } from './ink.js';
import { spawnGroundShock } from './vfx.js';
import { gust } from './wind.js';

export const WARD_BLUE = 0x9fdcff;
const GRIT = 22, MORE = 26, RISE = 0.34, geo = new THREE.DodecahedronGeometry(1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
let mat = null;

export function makeWardFx(){
  mat = mat || new THREE.MeshLambertMaterial({ color: 0x978c7e, emissive: 0x3b352d });
  const mesh = new THREE.InstancedMesh(geo, mat, GRIT + MORE);   // (MORE: what a stronger Force lifts besides)
  mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'wardGrit';
  for (let i = 0; i < GRIT + MORE; i++) mesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
  scene.add(mesh);
  // spread evenly round him, nothing close enough to cross his face
  const bits = Array.from({ length: GRIT + MORE }, (_, i) => ({ more: i < GRIT ? 0 : (i - GRIT + 1) / MORE, a: i * 2.4 + rand(-0.3, 0.3), r: rand(1.1, 2.7), h: rand(0.15, 1.9), s: rand(0.025, 0.07), w: rand(0, 6), v: rand(-1.5, 1.5) }));
  return { mesh, bits, wide: 1, grand: 0, t: 0, end: 0, dir: null, up: false, beat: 0 };
}
// it goes up: a ripple off the palm(s), the dust pressed away from his feet
export function wardRaise(pos, palms, dir, r, grand = 0){
  spawnGroundShock(V3(pos.x, pos.y + 0.1, pos.z), WARD_BLUE, r, 0.4, 0.45);
  gust(pos, r, 12, 0.4);
  for (const at of palms){
    for (let i = 0; i < 3; i++) ripple(at, dir, (0.5 + i * 0.55) * (1 + 0.7 * grand), 0.3 + i * 0.05, i * 0.05, 0.6 - i * 0.12, WARD_BLUE);
    sparks(at, WARD_BLUE, 5, 8, { dir, cone: 0.7, life: 0.22, grav: 0, stretch: 3, size: 0.32 });
  }
}
function ripple(at, dir, size, life, delay, op, color){
  inkSprite({ pos: V3(at.x + dir.x * 0.15, at.y + dir.y * 0.15, at.z + dir.z * 0.15), normal: dir, shape: 'ring', inner: 0.88, color, size: [0.1, size],
              vel: V3(dir.x * 1.6, dir.y * 1.6, dir.z * 1.6), life, delay, op, steps: 4, coreW: 0.05, inkW: 0.03 });
}
// something stopped dead at `at` on its way along `dir`: the air dents round it
export function wardStop(at, dir, color = WARD_BLUE){
  const n = V3(-dir.x, -dir.y, -dir.z);
  inkSprite({ pos: at, normal: n, shape: 'ring', inner: 0.8, color, size: [0.15, 1.15], life: 0.26, op: 0.75, steps: 3, coreW: 0.08, inkW: 0.05 });
  inkSprite({ pos: at, normal: n, shape: 'ring', inner: 0.86, color, size: [0.1, 0.65], life: 0.3, delay: 0.05, op: 0.55, steps: 3, coreW: 0.08, inkW: 0.05 });
}
// let go: `dir` sends the grit that way with the bolts; none, and it drops where it hangs
export function wardDrop(W, dir){ if (W.up){ W.up = false; W.end = G.gt; W.dir = dir ? dir.clone() : null; } }

// every frame. up: is it raised · pos: his feet · palms, dir: the hand(s) out and where they face · color: gold for Held Breath (and W.wide: how far out its grit hangs · W.grand: 0-1, how far his Force has grown)
export function updateWardFx(W, dt, up, pos, palms, dir, color = WARD_BLUE){
  if (up && !W.up){ W.up = true; W.t = 0; W.beat = 0.3; W.mesh.visible = true; W.mesh.position.copy(pos); }
  else if (!up && W.up) wardDrop(W, null);
  if (!W.mesh.visible) return;
  W.t += dt;
  const gone = W.up ? 0 : G.gt - W.end;
  if (gone > 0.45){ W.mesh.visible = false; return; }
  if (W.up){
    W.mesh.position.lerp(pos, 1 - Math.exp(-dt * 9));   // (it comes along a beat behind him: it has weight)
    if ((W.beat -= dt) <= 0){ W.beat = 0.36; for (const at of palms) ripple(at, dir, 1.15 * (1 + 0.6 * W.grand), 0.5, 0, 0.34, color); }
  }
  const k = Math.min(1, W.t / RISE), lift = 1 - Math.pow(1 - k, 3);
  W.bits.forEach((b, i) => {
    const a = b.a + W.t * 0.16;
    _p.set(Math.cos(a) * b.r * W.wide, 0.03 + b.h * lift + Math.sin(W.t * 2.4 + b.w) * 0.035 * k, Math.sin(a) * b.r * W.wide);
    if (gone){
      if (W.dir) _p.addScaledVector(W.dir, gone * 15); else _p.y = Math.max(0.02, _p.y - 9 * gone * gone);
    }
    const s = b.more > W.grand ? 0 : b.s * (1 + 0.8 * W.grand) * Math.min(1, W.t * 8) * (gone ? 1 - gone / 0.45 : 1);
    _m.compose(_p, _q.setFromEuler(_e.set(b.w + W.t * b.v, b.w * 2 + W.t * b.v * 0.7, 0)), _s.set(s, s * 0.8, s * 1.15));
    W.mesh.setMatrixAt(i, _m);
  });
  W.mesh.instanceMatrix.needsUpdate = true;
}
