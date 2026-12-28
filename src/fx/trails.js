// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TRAILS: what a speeder leaves across soft ground, for as long as anybody is there. (fx/tracks.js is the footprints and scrapes, which
   fade in a minute.) On Orvane the salt is a crust, and a speeder at any pace cuts through it to the red.

     layTrail(who, x, y, z, k)    call it every frame for whoever rides: it lays a piece each time they have gone far enough.
                                  k: how deep, 0..1. y: how high they are off the ground (up in the air they leave none)
     breakTrail(who)              they got off, or were set down somewhere else: the next piece starts afresh
     trailPoints(who)             [[x, z], …] where they have been, oldest first
     wipeTrail(who, x, z, r)      brushed out, within r of there: how many pieces went

   One ribbon mesh holds every piece of everybody's, the oldest given up first; laying one writes four corners. */

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { TRAIL } from '../data/free-ride.js';

let mesh = null, on = false, head = 0, max = 0;
const last = new Map(), points = new Map();
const TOP = TRAIL.max.high;
function make(){
  const g = new THREE.BufferGeometry(), I = new Uint16Array(TOP * 6);
  for (let i = 0; i < TOP; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  g.setIndex(new THREE.BufferAttribute(I, 1));
  for (const [n, s] of [['position', 3], ['aCut', 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(TOP * 4 * s), s).setUsage(THREE.DynamicDrawUsage));   // aCut: across (−1..1), metres along, how deep
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 aCut;\nvarying vec3 vCut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCut = aCut;');
    // two ruts and the churned salt between them, broken along their length so it never reads as a painted stripe
    sh.fragmentShader = 'varying vec3 vCut;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float al = vCut.y, ac = vCut.x + 0.07 * sin(al * 1.9) + 0.05 * sin(al * 4.7 + 1.3);
  float rut = 1.0 - smoothstep(0.13, 0.3, abs(abs(ac) - 0.5));
  float mid = (1.0 - smoothstep(0.35, 0.95, abs(ac))) * (0.3 + 0.16 * sin(al * 2.3 + ac * 5.0) + 0.1 * sin(al * 7.1 - ac * 3.0));
  diffuseColor.a *= clamp(max(rut * (0.82 + 0.18 * sin(al * 3.1)), mid), 0.0, 1.0) * vCut.z; if (diffuseColor.a < 0.02) discard;`);
  };
  m.customProgramCacheKey = () => 'trails';
  mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noAO = true; mesh.userData.keepGeo = true;
}
/* a new place: nobody has ridden here. t: the land's tracks (data/lands.js), or nothing for ground that takes none */
export function setTrails(t){
  last.clear(); points.clear(); head = 0; on = !!t;
  if (mesh){ scene.remove(mesh); mesh.geometry.setDrawRange(0, 0); }
  if (!on) return;
  if (!mesh) make();
  max = TRAIL.max[qualityLevel()] || TOP;
  mesh.geometry.setDrawRange(0, 0); mesh.material.color.set(t.color).lerp(new THREE.Color(0xb4705a), 0.45); mesh.material.opacity = 0.85; scene.add(mesh);
}
export const breakTrail = (who) => { last.delete(who); };
export const trailPoints = (who) => points.get(who) || [];
export function wipeTrail(who, x, z, r){
  let n = 0; for (const p of points.get(who) || []){
    if (p[2] < 0 || Math.abs(p[0] - x) > r || Math.abs(p[1] - z) > r || Math.hypot(p[0] - x, p[1] - z) > r) continue;
    if (head - p[2] <= max){ const i = (p[2] % max) * 4, C = mesh.geometry.attributes.aCut; for (let k = 0; k < 4; k++) C.array[(i + k) * 3 + 2] = 0; C.addUpdateRange(i * 3, 12); C.needsUpdate = true; }
    p[2] = -1; n++;
  }
  return n;
}
export function wipeAll(x, z, r){ for (const who of points.keys()) wipeTrail(who, x, z, r); }
export const trailCount = () => Math.min(head, max);
export function layTrail(who, x, y, z, k = 1){
  if (!on) return;
  const g = groundAt(x, z, y + 0.3), was = last.get(who);
  if (y - g > 0.5){ if (was) last.delete(who); return; }
  if (!was){ last.set(who, { x, y: g, z, s: 0, k: 0, l: null }); return; }
  const dx = x - was.x, dz = z - was.z, d = Math.hypot(dx, dz);
  if (d < 0.05 || d < TRAIL.every && who !== 'me') return;
  if (d > 14 || Math.abs(g - was.y) > d * 0.6){ last.set(who, { x, y: g, z, s: 0, k: 0, l: null }); return; }   // (set down somewhere else, or up onto a deck: not one line)
  const w = TRAIL.wide, nx = dz / d * w, nz = -dx / d * w, now = [x + nx, g + 0.02, z + nz, x - nx, g + 0.02, z - nz];
  const from = was.l || [was.x + nx, was.y + 0.02, was.z + nz, was.x - nx, was.y + 0.02, was.z - nz], s = was.s + d, i = (head % max) * 4, P = mesh.geometry.attributes.position, C = mesh.geometry.attributes.aCut;
  P.array.set(from, i * 3); P.array.set(now, i * 3 + 6);
  C.array.set([1, was.s, was.k, -1, was.s, was.k, 1, s, k, -1, s, k], i * 3);
  for (const a of [P, C]){ a.addUpdateRange(i * 3, 12); a.needsUpdate = true; }
  mesh.geometry.setDrawRange(0, Math.min(head + 1, max) * 6);
  if (d < TRAIL.every){ return; }   // (the piece still being cut runs right up to the speeder: written again each frame till it is long enough)
  head++;
  last.set(who, { x, y: g, z, s: s > 4000 ? 0 : s, k, l: now });
  if (!points.has(who)) points.set(who, []);
  const q = points.get(who); q.push([x, z, head - 1]); if (q.length > max) q.shift();
}
