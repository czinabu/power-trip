// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WAKES: the white water a boat leaves behind it on the storm sea (data/zone-vell.js), lying on the swells wherever they carry it and gone in a few
   seconds. One mesh holds everybody's.
     layWake(who, x, z, yaw, v, wide)   every frame, for whatever is under way
     stepWakes(dt)                      once a frame: they spread, fade and ride the sea (game/vell.js)
     clearWakes(group)                  a new place: no wakes yet, and where the mesh is to hang */

import * as THREE from 'three';
import { seaY } from '../data/zone-vell.js';

const BOATS = 9, ROWS = 20, EVERY = 1.9, LIFE = 3.4, ACROSS = [-1, 0, 1], N = ACROSS.length;
let mesh = null; const all = new Map();
function make(){
  const g = new THREE.BufferGeometry(), I = []; for (let b = 0; b < BOATS; b++) for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < N - 1; c++){ const a = (b * ROWS + r) * N + c; I.push(a, a + 1, a + N, a + N, a + 1, a + N + 1); }
  g.setIndex(I); for (const n of ['position', 'aCut']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(BOATS * ROWS * N * 3), 3).setUsage(THREE.DynamicDrawUsage));   // aCut: across (−1..1), metres along, how fresh
  const m = new THREE.MeshBasicMaterial({ color: 0xe8f0ee, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 aCut;\nvarying vec3 vCut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCut = aCut;');
    // the two arms of it, and the churned water down the middle, which goes first
    sh.fragmentShader = 'varying vec3 vCut;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float al = vCut.y, ac = vCut.x + 0.05 * sin(al * 0.61) + 0.03 * sin(al * 2.7 + 1.3), f = vCut.z, br = 0.55 + 0.22 * sin(al * 0.83 + ac * 7.0) + 0.2 * sin(al * 2.3 - ac * 13.0) + 0.16 * sin(al * 5.1 + ac * 23.0);
  float arm = 1.0 - smoothstep(0.05, 0.2 + 0.1 * (1.0 - f), abs(abs(ac) - 0.76)), mid = (1.0 - smoothstep(0.12, 0.62, abs(ac))) * smoothstep(0.35, 1.0, f);
  diffuseColor.a *= clamp(arm * br * 0.9 + mid * (0.35 + br * 0.6), 0.0, 1.0) * smoothstep(0.0, 0.6, f) * 0.85; if (diffuseColor.a < 0.02) discard;`);
  };
  m.customProgramCacheKey = () => 'wakes';
  mesh = new THREE.Mesh(g, m); mesh.name = 'wakes'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.noAO = true; mesh.userData.keepGeo = true; mesh.userData.noBake = true;
}
export function clearWakes(group){ all.clear(); if (mesh) mesh.removeFromParent(); if (!group) return; if (!mesh) make(); mesh.visible = false; group.add(mesh); }
export function layWake(who, x, z, yaw, v, wide = 1){
  if (!mesh || !mesh.parent) return; let K = all.get(who); if (!K){ if (all.size >= BOATS || v < 4) return; all.set(who, K = { p: [], s: 0, x, z }); }
  const d = Math.hypot(x - K.x, z - K.z); if (d > 16) K.p = []; K.s += Math.min(d, 16); K.x = x; K.z = z; K.live = true;
  const head = { x, z, nx: Math.cos(yaw), nz: -Math.sin(yaw), s: K.s, w: wide, t: 0, k: Math.min(1, v / 16) }; if (K.p.length && K.s - K.at < EVERY) K.p[0] = head; else { K.p.unshift(head); K.at = K.s; if (K.p.length > ROWS) K.p.pop(); }
}
export function stepWakes(dt){
  if (!mesh || !mesh.parent) return; mesh.visible = all.size > 0; if (!all.size) return; const P = mesh.geometry.attributes.position, C = mesh.geometry.attributes.aCut; let b = 0;
  for (const [who, K] of all){
    for (const q of K.p) q.t += dt; while (K.p.length && K.p[K.p.length - 1].t > LIFE) K.p.pop(); if (!K.p.length){ all.delete(who); continue; }
    for (let r = 0; r < ROWS; r++){ const q = K.p[Math.min(r, K.p.length - 1)], w = q.w * (0.75 + q.t * 1.15), f = r >= K.p.length - 1 ? 0 : q.k * (1 - q.t / LIFE); for (let c = 0; c < N; c++){ const i = ((b * ROWS + r) * N + c) * 3, x = q.x + q.nx * ACROSS[c] * w, z = q.z + q.nz * ACROSS[c] * w; P.array[i] = x; P.array[i + 1] = seaY(x, z) + 0.05; P.array[i + 2] = z; C.array[i] = ACROSS[c]; C.array[i + 1] = q.s; C.array[i + 2] = f; } }
    b++;
  }
  mesh.geometry.setDrawRange(0, b * (ROWS - 1) * (N - 1) * 6); P.needsUpdate = C.needsUpdate = true;
}
