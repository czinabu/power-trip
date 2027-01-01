// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TAKING OFF AND LANDING (flight/flight.js `lift`, `land`): the world under her, a scene of its own. It is the place you know from walking there:
   the same painted sky, ground and horizon (data/worlds.js), with her on a pad in the middle of it. The engines wake, she
   comes off the pad in her own dust, draws her legs up, puts her nose to the sky and goes into the cloud; what comes after
   the cloud is flight/space.js. Which place it is for each world, and every time and height: data/flight.js STANDS, LIFT. */

import * as THREE from 'three';
import { STANDS, LIFT, LAND, FROM_SPACE } from '../data/flight.js';
import { LIGHT } from '../data/render-look.js';
import { themeFor } from '../data/worlds.js';
import { paintsOf, outskirtsStyle } from '../world/arena.js';
import { buildBackdrop } from '../world/backdrop.js';
import { giants } from '../world/giants.js';
import { layLand } from '../world/beyond.js';
import { toonGround, toonUnique, farHaze, bakeArena, HAZE, SCALE_U } from '../world/ink.js';
import { brightness, gradeFor, themeUp } from '../world/atmosphere.js';
import { cityRound } from '../world/zones/kheldar-sets.js';
import { setGrade } from '../engine/renderer.js';
import { qualityLevel } from '../engine/quality.js';

export const ground = new THREE.Scene();
const sun = new THREE.DirectionalLight(0xffffff, 1.6), rim = new THREE.DirectionalLight(0x5a7fd8, 0.5), hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 0.6);
ground.add(hemi, sun, sun.target, rim, rim.target);   // (as many lights as the arena has, so its materials are ready as they are)
sun.castShadow = true; { const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.far = 200; sun.shadow.bias = -0.0004; sun.shadow.radius = 3.5; }
const REST = 0.42;   // the pad's height
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _p = V(), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);

const puff = (() => {   // one soft puff of cloud or dust: a heap of round blobs
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++){ const a = R() * 6.28, d = R() * 30, r = 14 + R() * 18, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d * 0.8, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

let P = null;
export const standsOn = (id) => !!STANDS[id];
export const groundNow = () => P;

export function buildGround(id, ship){
  dropGround();
  const [layout, deg, o = {}] = STANDS[id], W = o.w || 90, T = themeFor({ layout, arena: W }), F = FROM_SPACE[id], tx = paintsOf(T), lt = T.light, low = qualityLevel() === 'low';
  const G = new THREE.Group(), junk = []; ground.add(G);
  const own = (geo, mat) => { const m = new THREE.Mesh(geo, mat); junk.push(geo); G.add(m); return m; };
  P = { id, G, T, ship, junk, yaw: -deg * Math.PI / 180, t: 0, pos: V(0, REST + 1, 0), q: new THREE.Quaternion(), nose: 0, legs: 1, power: 0, speed: 0, burst: 0, puff: 1 };

  // the light, the air and the look of it, as the arena would set them (world/atmosphere.js)
  const b = brightness(T), d = lt.dir || [30, 50, 20], fog = new THREE.Color(T.fog); if (T.sky.horizon != null && T.aerial !== false) fog.lerp(new THREE.Color(T.sky.horizon), 0.35);
  sun.color.setHex(lt.sun); sun.intensity = lt.sunI * mix(...LIGHT.sun, b); sun.position.set(...d).setLength(80); hemi.color.setHex(lt.hemiSky); hemi.groundColor.setHex(lt.hemiGround); hemi.intensity = lt.fill * mix(...LIGHT.fill, b);
  rim.color.setHex(lt.rim ?? 0x5a7fd8); rim.intensity = lt.rimI ?? 0.5; rim.position.set(-d[0], 18, -d[2]);
  const size = low ? 512 : 1024; if (sun.shadow.mapSize.x !== size){ sun.shadow.mapSize.set(size, size); if (sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map = null; } }
  ground.fog = new THREE.Fog(fog.getHex(), W * 0.9, W * 5); P.fog = fog;
  P.haze = [T.haze?.len ?? W * 3, T.haze?.max ?? 0.8]; const hsl = {}; new THREE.Color(T.fog).getHSL(hsl); P.lit = hsl.l < 0.2 ? 1 : 0; P.lamp = (T.pal && (T.pal.lamp ?? T.pal.windows)) ?? 0xffc070;

  // what stands round it, out to the horizon. (Nothing here is solid or fades, and the giants stay off the hub's list)
  const os = T.outskirts !== false && !o.bare ? outskirtsStyle({ layout, arena: W }, T) : 'none', n0 = giants().length;
  const back = buildBackdrop(os !== 'none' ? [...(T.backdrop || []), { kind: 'outskirts', style: os, T }] : T.backdrop, W / 2, T.seed || 1); giants().length = n0;
  back.traverse(o => { if (o.isMesh) o.userData.noLens = true; });
  bakeArena(back, T.inkFar ?? 0.16, true, !!T.surf); back.traverse(o => { if (o.isMesh || o.isPoints){ o.material = farHaze(o.material); o.castShadow = false; } }); G.add(back); P.back = back; if (o.city) back.add(cityRound(o.city));
  const box = new THREE.Box3().setFromObject(back), far = Math.max(900, box.isEmpty() ? 0 : Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z) * 1.15) * 2.2;
  P.sky = own(new THREE.SphereGeometry(far * 1.05, 40, 20), new THREE.MeshBasicMaterial({ map: tx.sky, side: THREE.BackSide, fog: false, depthWrite: false })); junk.push(P.sky.material); P.sky.renderOrder = -10; P.sky.frustumCulled = false;
  tx.floor.repeat.set(W / 9, W / 9);
  const flat = { map: tx.floor, mix: true, surf: T.surf }; if (T.land) layLand(T, W, W);
  const floor = own(new THREE.PlaneGeometry(W, W), toonGround(0xffffff, flat)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const outer = own(new THREE.RingGeometry(W * 0.5, far, 64, 6), farHaze(toonGround(T.outer ?? T.floor.base, { macro: 0.1, surf: T.surf }))); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.05;

  // the pad: a low plate of the place's own stone or metal, a ring painted on it, a lamp at each corner
  const pal = T.pal || {}, body = new THREE.Color(pal.metal ?? pal.stone ?? pal.rock ?? T.floor.base).lerp(new THREE.Color(0x6a707a), 0.4).getHex();
  const plate = toonUnique(body), rimM = toonUnique(new THREE.Color(body).multiplyScalar(0.6).getHex()), line = toonUnique(0xe8e0cc), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.lamp ?? 0xffd090).multiplyScalar(1.6), fog: false }); junk.push(plate, rimM, line, lamp);
  const cyl = (r, h, y, m) => { const o = own(new THREE.CylinderGeometry(r, r + 0.5, h, 8).rotateY(Math.PI / 8), m); o.position.y = y; o.receiveShadow = true; return o; };
  cyl(15.5, REST - 0.1, (REST - 0.1) / 2, rimM); cyl(14.6, 0.12, REST - 0.06, plate);
  const ring = own(new THREE.RingGeometry(10.6, 11.2, 64), line); ring.rotation.x = -Math.PI / 2; ring.position.y = REST + 0.02; ring.receiveShadow = true;
  for (let i = 0; i < 8; i++){ const a = (i + 0.5) / 8 * Math.PI * 2, o = own(new THREE.CylinderGeometry(0.22, 0.3, 0.3, 8), lamp); o.position.set(Math.cos(a) * 14, REST + 0.1, Math.sin(a) * 14); }

  // her legs: a strut and a foot each, drawn up into the belly as she goes
  const S = ship.stand, h = S.belly + 0.5, strut = new THREE.CylinderGeometry(0.13, 0.17, h, 8).translate(0, -h / 2, 0), foot = new THREE.CylinderGeometry(0.36, 0.55, 0.16, 10).translate(0, -h + 0.08, 0), steel = toonUnique(0x565c66); junk.push(strut, foot, steel);
  P.gear = S.feet.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, S.belly - ship.mid + 0.5, z); for (const q of [strut, foot]){ const m = new THREE.Mesh(q, steel); m.castShadow = true; g.add(m); } ship.body.add(g); return g; });
  P.rest = REST + ship.mid; P.pos.set(0, P.rest, 0);
  ship.body.traverse(o => { if (o.isMesh && o.material && !o.material.transparent && !o.material.isShaderMaterial) o.castShadow = true; });

  // the dust she throws out, and the cloud she goes into: puffs that face the lens
  const cloudC = new THREE.Color(F.cloud[0]).lerp(fog, 0.35), dustC = new THREE.Color(T.surf?.dust ?? T.outer ?? T.floor.base).lerp(new THREE.Color(0xffffff), 0.25);
  const puffs = (n, col, k) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puff, color: col, transparent: true, opacity: k, depthWrite: false, fog: false }), n); m.frustumCulled = false; m.renderOrder = 4; junk.push(m.geometry, m.material, m); G.add(m); return m; };
  P.dust = puffs(low ? 40 : 72, dustC, 0.5); P.cloud = puffs(low ? 50 : 90, cloudC, 0.85); P.cloudC = cloudC;
  // (she will go into it here: the way is worked out once, ahead of time)
  const at = { pos: V(0, P.rest + LIFT.hover, 0), nose: 0, speed: 0 }; let hit = null; P.track = [at.pos.clone()]; for (let t = 0; t < LIFT.climb; t += 1 / 60){ climb(at, t / LIFT.climb, 1 / 60); P.track.push(at.pos.clone()); if (!hit && at.pos.y > LIFT.cloud[0]) hit = at.pos.clone(); }
  P.end = at.pos.clone(); const mid = (hit || P.end).clone().lerp(P.end, 0.6); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  P.heaps = Array.from({ length: P.cloud.count }, (_, i) => { const a = R() * 6.28, r = i < 18 ? 20 + R() * 60 : 90 + Math.sqrt(R()) * 900; return { p: V(mid.x + Math.cos(a) * r, mix(...LIFT.cloud, 0.35 + R() * 0.6), mid.z + Math.sin(a) * r), s: 90 + R() * 130 + r * 0.12, a: R() * 6.28 }; });
  return P;
}
export function dropGround(){
  if (!P) return; const Q = P; P = null;
  for (const g of Q.gear) g.removeFromParent();
  Q.G.removeFromParent(); Q.back.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const j of Q.junk) j.dispose();
}

/* the climb out, a step of it: w 0..1 through it */
function climb(o, w, dt){
  o.nose = mix(4, LIFT.nose, smooth(w / 0.75)) * Math.PI / 180; o.speed = mix(LIFT.speed[0], LIFT.speed[1], Math.pow(w, 1.8)) * smooth(w / 0.12);
  o.pos.y += Math.sin(o.nose) * o.speed * dt; o.pos.addScaledVector(_p.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), Math.cos(o.nose) * o.speed * dt);
}
export const LIFTED = LIFT.start + LIFT.lift + LIFT.climb;
/* where she is, t seconds in; dt since the last step. → how far through each part she is */
export function stepGround(t, dt){
  const wake = smooth(t / LIFT.start), u = Math.max(0, Math.min(1, (t - LIFT.start) / LIFT.lift)), w = Math.max(0, Math.min(1, (t - LIFT.start - LIFT.lift) / LIFT.climb));
  P.t = t;
  if (w <= 0){ P.pos.set(0, P.rest + LIFT.hover * smooth(u), 0); P.nose = 4 * smooth(u) * Math.PI / 180; P.speed = 0; } else climb(P, w, dt);
  const bob = u > 0 && w < 0.3 ? Math.sin(t * 2.3) * 0.016 * u : 0;
  P.q.setFromAxisAngle(UP, P.yaw).multiply(_q.setFromAxisAngle(RIGHT, P.nose)).multiply(_q.setFromAxisAngle(V(0, 0, 1), bob));
  const legs = 1 - smooth((u - 0.45) / 0.5); for (const g of P.gear){ g.scale.y = Math.max(0.02, legs); g.visible = legs > 0.02; }
  P.power = wake * 0.35 + smooth(u * 2.5) * 0.35 + w * 0.6; P.wake = wake; P.u = u; P.w = w;
  return P;
}
/* and coming in: out of the cloud, down the same clear way with her nose the other way round, and onto the pad. The same numbers as
   stepGround, so the dust, the cloud and the camera (flight.js lookOn) are the same too: w runs 1..0, then u, then she rests */
export const LANDED = LAND.come + LAND.settle + LAND.rest;
export function stepLanding(t, dt){
  const w = 1 - Math.max(0, Math.min(1, t / LAND.come)), u = 1 - smooth((t - LAND.come) / LAND.settle), rest = Math.max(0, Math.min(1, (t - LAND.come - LAND.settle) / LAND.rest)), last = P.track.length - 1, at = w * last, i = Math.floor(at);
  _p.copy(P.pos); P.pos.copy(P.track[i]).lerp(P.track[Math.min(last, i + 1)], at - i); P.pos.y -= LIFT.hover * (1 - u); P.speed = dt > 0 ? _p.distanceTo(P.pos) / dt : 0;
  P.t = 10 + t; P.u = u; P.w = w; P.wake = 1 - smooth(rest); P.puff = 1 - smooth(rest * 1.3); P.power = (0.35 + 0.35 * Math.min(1, u * 2.5) + 0.3 * w) * P.wake;
  P.nose = (-LAND.dip * smooth((w - 0.25) / 0.5) + LAND.flare * smooth((0.35 - w) / 0.25) * smooth(u / 0.7)) * Math.PI / 180;
  P.q.setFromAxisAngle(UP, P.yaw + Math.PI).multiply(_q.setFromAxisAngle(RIGHT, P.nose)).multiply(_q.setFromAxisAngle(V(0, 0, 1), Math.sin(t * 2.3) * 0.016 * u * (1 - w)));
  const legs = smooth((0.34 - w) / 0.26); for (const g of P.gear){ g.scale.y = Math.max(0.02, legs); g.visible = legs > 0.02; }
  return P;
}
/* all that faces the lens, and what moves with it */
export function dressGround(lens){
  P.sky.position.set(lens.position.x, lens.position.y * 0.9, lens.position.z);
  sun.target.position.set(P.pos.x, 0, P.pos.z); sun.position.copy(sun.target.position).add(_p.set(...(P.T.light.dir || [30, 50, 20])).setLength(80));
  // the dust: rings of it rolling out across the ground, thickest as she lifts, gone once she is well up
  const n = P.dust.count, on = smooth((P.t - LIFT.start * 0.45) / 0.8) * (1 - smooth((P.w - 0.05) / 0.5)) * P.puff; P.dust.visible = on > 0.01; P.dust.material.opacity = 0.42 * on;
  if (P.dust.visible) for (let i = 0; i < n; i++){
    const life = 1.7, k = ((P.t / life + i * 0.618) % 1), a = i * 2.399 + Math.floor(P.t / life + i * 0.618) * 1.3, r = 7 + 40 * Math.sqrt(k) * (0.75 + (i % 5) * 0.12), s = (3 + 15 * k) * Math.sin(Math.PI * Math.min(1, k * 1.02 + 0.03)) + 0.01;
    P.dust.setMatrixAt(i, _m.compose(_p.set(Math.cos(a) * r, 0.8 + s * 0.22 + k * 1.5, Math.sin(a) * r), _q.copy(lens.quaternion), _s.set(s * 1.4, s * 0.85, 1)));
  }
  P.dust.instanceMatrix.needsUpdate = true;
  P.heaps.forEach((h, i) => P.cloud.setMatrixAt(i, _m.compose(h.p, _q.copy(lens.quaternion), _s.set(h.s * 1.5, h.s, 1)))); P.cloud.instanceMatrix.needsUpdate = true;
  P.cloud.visible = P.w > 0; P.cloud.material.opacity = 0.85 * smooth(P.w / 0.35);
}
/* the look this place is drawn with (and back to the cabin's, for space) */
export function groundLook(on){
  const T = on && P ? P.T : themeUp(); if (T) setGrade(gradeFor(T));
}
const was = {};
export function withGround(draw){   // (numbers every arena shares, lent to this one for the length of a picture)
  was.l = HAZE.len.value; was.m = HAZE.max.value; was.i = SCALE_U.lit.value; was.c = SCALE_U.lamp.value.getHex();
  HAZE.len.value = P.haze[0]; HAZE.max.value = P.haze[1]; SCALE_U.lit.value = P.lit; const c = SCALE_U.lamp.value.clone(); SCALE_U.lamp.value.setHex(P.lamp).multiplyScalar(1.6);
  draw();
  HAZE.len.value = was.l; HAZE.max.value = was.m; SCALE_U.lit.value = was.i; SCALE_U.lamp.value.copy(c);
}
/* (for tools: for each way out, 0 to 330 degrees, how near she passes to anything standing round the pad, m) */
export function clearWay(){
  if (!P) return null; const own = P.yaw, ray = new THREE.Raycaster(), out = {}; ray.near = 0;
  const parts = []; P.back.traverse(o => { if (o.isMesh && o.material.side !== THREE.BackSide) parts.push(o); });
  const pts = []; for (const m of parts){ const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) pts.push(_p.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).clone()); }
  for (let deg = 0; deg < 360; deg += 30){
    P.yaw = -deg * Math.PI / 180; const at = { pos: V(0, P.rest + LIFT.hover, 0) }; let best = 999;
    for (let t = 0, k = 0; t < LIFT.climb; t += 1 / 60, k++){ climb(at, t / LIFT.climb, 1 / 60); if (k % 6) continue; for (const q of pts){ const d = q.distanceTo(at.pos); if (d < best) best = d; } }
    out[deg] = Math.round(best);
  }
  P.yaw = own; return out;
}
