// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A STRONGER FORCE, DRAWN (what comes in at which level: data/force-grand.js). Laid over each power's own effect:
     stones   one instanced mesh, thrown, dragged to the hand or lifted
     fronts   a low wall of air running out over the ground (or back in), in an arc or all the way round
     cracks   the floor split open and lit, one long split down a push or a star of them under a blast
   Everything is built once and reused. Called with the caster's level, so a co-op partner's look like theirs. */

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { V3, rand } from '../utils.js';
import { groundAt } from '../world/collision.js';
import { GRAND, grandOf, pieceAt } from '../data/force-grand.js';
import { sparks, motes, groundRing } from './ink.js';
import { flashLight } from './lights.js';
import { SWEEP } from './particles.js';

const mix = (r, k) => r[0] + (r[1] - r[0]) * k;
const TAU = Math.PI * 2;

/* ---------------- STONES ---------------- */
const STONES = 64, GRAV = 17;
const stoneMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x978c7e, emissive: 0x3b352d }), STONES);
stoneMesh.frustumCulled = false; stoneMesh.visible = false; stoneMesh.name = 'grandStones';
const stones = Array.from({ length: STONES }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), rx: 0, rz: 0, wx: 0, wz: 0, s: 0, t: 0, life: 1, wait: 0, floor: 0, grav: GRAV }));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _c = new THREE.Color(1, 1, 1), GREY = stoneMesh.material.color;
for (let i = 0; i < STONES; i++){ stoneMesh.setMatrixAt(i, ZERO); stoneMesh.setColorAt(i, _c); }
scene.add(stoneMesh);
let stoneHead = 0;
// (soil: the colour of the floor it came off, {r, g, b}; plain grey without)
export function stone(x, floor, z, vx, vy, vz, size, life, wait = 0, grav = GRAV, soil = null){
  const b = stones[stoneHead]; stoneMesh.setColorAt(stoneHead, soil ? _c.setRGB(soil.r / GREY.r, soil.g / GREY.g, soil.b / GREY.b) : _c.setRGB(1, 1, 1)); stoneMesh.instanceColor.needsUpdate = true;
  stoneHead = (stoneHead + 1) % STONES;
  b.on = true; b.p.set(x, floor + 0.05, z); b.v.set(vx, vy, vz); b.floor = floor; b.s = size; b.life = life; b.t = 0; b.wait = wait; b.grav = grav;
  b.rx = rand(0, 6); b.rz = rand(0, 6); b.wx = rand(-9, 9); b.wz = rand(-9, 9);
}
const size = (lv) => rand(0.045, 0.1 + 0.09 * grandOf(lv));
function stepStones(dt){
  let any = false;
  for (let i = 0; i < STONES; i++){
    const b = stones[i]; if (!b.on) continue;
    any = true;
    if ((b.wait -= dt) > 0) continue;
    b.t += dt;
    if (b.t >= b.life){ b.on = false; stoneMesh.setMatrixAt(i, ZERO); continue; }
    b.v.y -= b.grav * dt; b.p.addScaledVector(b.v, dt); if (SWEEP.v) b.p.z -= SWEEP.v * dt;
    if (b.p.y < b.floor + b.s * 0.5 && b.v.y < 0){ b.p.y = b.floor + b.s * 0.5; b.v.y *= -0.35; b.v.x *= 0.6; b.v.z *= 0.6; b.wx *= 0.5; b.wz *= 0.5; }
    b.rx += b.wx * dt; b.rz += b.wz * dt;
    const s = b.s * Math.min(1, b.t * 14, (b.life - b.t) * 5);
    stoneMesh.setMatrixAt(i, _m.compose(b.p, _q.setFromEuler(_e.set(b.rx, 0, b.rz)), _s.set(s, s * 0.75, s * 1.15)));
  }
  stoneMesh.visible = any;
  if (any) stoneMesh.instanceMatrix.needsUpdate = true;
}

/* ---------------- FRONTS ---------------- */
const wallGeo = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0);
const WALL_VERT = /* glsl */`
  varying vec2 vUv; varying float vD;
  void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const WALL_FRAG = /* glsl */`
  uniform vec3 uColor; uniform float uOp, uArc, uT, uStorm, uR;
  varying vec2 vUv; varying float vD;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main(){
    float a = vUv.x * 6.2831853; if (a > 3.1415927) a -= 6.2831853;
    float side = uArc > 3.1 ? 1.0 : 1.0 - smoothstep(uArc * 0.55, uArc, abs(a));
    if (side <= 0.0) discard;
    float w = a * max(uR, 3.5);                                       // metres along the wall, so the streaks keep their size as it grows
    float tear = n2(vec2(w * 1.7, vUv.y * 1.2 - uT * 5.0)) * 0.65 + n2(vec2(w * 5.0, vUv.y * 2.0 - uT * 9.0)) * 0.35;
    float top = 0.35 + 0.65 * n2(vec2(w * 0.8, uT * 3.0));  // a ragged crest
    float body = pow(max(0.0, 1.0 - vUv.y / top), 1.5) * smoothstep(0.2, 0.75, tear);
    float lip = exp(-vUv.y * 16.0);
    float arc = 0.0;
    if (uStorm > 0.0){                                      // fine bright threads running through it
      float y = 0.42 + 0.34 * (n2(vec2(w * 1.3, floor(uT * 22.0))) - 0.5) + 0.34 * (n2(vec2(w * 4.0, floor(uT * 22.0) + 7.0)) - 0.5) + 0.16 * (n2(vec2(w * 11.0, floor(uT * 22.0) + 5.0)) - 0.5);
      arc = smoothstep(0.035, 0.0, abs(vUv.y - y)) * step(0.35, n2(vec2(w * 0.5, floor(uT * 22.0) + 3.0))) * uStorm;
    }
    float al = clamp(body * 0.95 + lip * 0.8 + arc, 0.0, 1.0) * uOp * side * smoothstep(1.2, 4.5, vD);
    gl_FragColor = vec4(mix(uColor * 1.3, vec3(1.7), clamp(lip * 0.45 + arc, 0.0, 1.0)), al);
  }`;
const walls = Array.from({ length: 4 }, () => {
  const m = new THREE.Mesh(wallGeo, new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uOp: { value: 0 }, uArc: { value: 4 }, uT: { value: 0 }, uStorm: { value: 0 }, uR: { value: 1 } },
    vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false; m.frustumCulled = false; m.renderOrder = 2;
  m.name = 'grandWall'; m.userData = { on: false, t: 0 };
  scene.add(m); return m;
});
let wallHead = 0;
/* from radius r0 to r1 round `at`. dir and arc: the way it faces and how far to each side (none: all the way round) · out: how
   hard it slows (1: steady) */
function wall(at, color, r0, r1, h, life, op, o = {}){
  const m = walls[wallHead]; wallHead = (wallHead + 1) % walls.length;
  const U = m.material.uniforms;
  m.position.set(at.x, at.y + 0.04, at.z);
  m.rotation.set(o.dir ? -Math.asin(Math.max(-1, Math.min(1, o.dir.y))) : 0, o.dir ? Math.atan2(o.dir.x, o.dir.z) : rand(0, TAU), 0, 'YXZ');
  U.uColor.value.setHex(color); U.uArc.value = o.arc || 4; U.uStorm.value = o.storm || 0; U.uT.value = rand(0, 9);
  Object.assign(m.userData, { on: true, t: -(o.delay || 0), life, r0, r1, h, op, out: o.out || 2.2 });
  m.visible = false;
}
function stepWalls(dt){
  for (const m of walls){
    const u = m.userData; if (!u.on) continue;
    u.t += dt; if (u.t < 0) continue;
    const k = u.t / u.life; if (k >= 1){ u.on = false; m.visible = false; continue; }
    const U = m.material.uniforms, r = u.r0 + (u.r1 - u.r0) * (1 - Math.pow(1 - k, u.out));
    m.visible = true; m.scale.set(r, u.h * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.1))), r);
    if (SWEEP.v) m.position.z -= SWEEP.v * dt;
    U.uR.value = r; U.uT.value += dt; U.uOp.value = u.op * (k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65);
  }
}

/* ---------------- CRACKS ---------------- */
// flat ribbons with a jagged line: `arms` of points, each widest where it starts. `along` is how far out (0-1), for the split to run
function crackGeo(arms){
  const pos = [], side = [], across = [], along = [], idx = [];
  for (const { pts, w } of arms){
    const base = pos.length / 3;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      const ww = w * (1 - 0.85 * i / (pts.length - 1));
      for (const s of [-1, 1]){ pos.push(p[0], 0, p[1]); side.push(-dz / l * ww * s, 0, dx / l * ww * s); across.push(s); along.push(Math.hypot(p[0], p[1])); }
      if (i){ const v = base + i * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('side', new THREE.Float32BufferAttribute(side, 3));   // (its width is in metres however far the split runs: uLen takes the mesh's scale back out)
  g.setAttribute('across', new THREE.Float32BufferAttribute(across, 1));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  g.setIndex(idx); return g;
}
function jag(x, z, a, len, n, bend){
  const pts = [[x, z]];
  for (let i = 0; i < n; i++){ const h = a + (i % 2 ? 1 : -1) * rand(0.2, bend), l = len / n * rand(0.8, 1.2); x += Math.sin(h) * l; z += Math.cos(h) * l; pts.push([x, z]); }
  return pts;
}
function starArms(){
  const arms = [];
  for (let i = 0; i < 9; i++){
    const a = i / 9 * TAU + rand(-0.2, 0.2), pts = jag(Math.sin(a) * 0.05, Math.cos(a) * 0.05, a, rand(0.6, 0.95), 12, 0.75);
    arms.push({ pts, w: 0.17 });
    for (const at of [3, 6, 8]) arms.push({ pts: jag(pts[at][0], pts[at][1], a + (at !== 6 ? 0.8 : -0.8) * (i % 2 ? 1 : -1), rand(0.12, 0.26), 4, 0.7), w: 0.09 });
  }
  return arms;
}
function laneArms(){
  const pts = jag(0, 0.08, 0, 0.9, 16, 0.65), arms = [{ pts, w: 0.17 }];
  for (let i = 1; i < 15; i++) arms.push({ pts: jag(pts[i][0], pts[i][1], (i % 2 ? 1 : -1) * rand(0.6, 1), rand(0.08, 0.2), 4, 0.7), w: 0.09 });
  return arms;
}
const CRACK_VERT = /* glsl */`
  attribute float across, along; attribute vec3 side; uniform float uLen; varying float vA, vL;
  void main(){ vA = across; vL = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + side / uLen, 1.0); }`;
const CRACK_FRAG = /* glsl */`
  uniform vec3 uColor; uniform float uK, uRun; varying float vA, vL;
  void main(){
    if (vL > uRun) discard;
    float a = abs(vA), heat = clamp(1.0 - uK * 2.4 + (1.0 - vL) * 0.25, 0.0, 1.0);   // it cools from the far end back
    float split = 1.0 - smoothstep(0.28, 0.42, a), glow = exp(-a * a * 5.0) * (1.0 - smoothstep(0.75, 1.0, a));
    vec3 lit = mix(uColor * 1.2, vec3(1.6), split * 0.6);
    vec3 col = mix(vec3(0.03, 0.028, 0.03), lit, heat);
    float al = max(split, glow * heat) * (1.0 - smoothstep(0.7, 1.0, uK));
    gl_FragColor = vec4(col, al * 0.92);
  }`;
const crack = (geo) => {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color() }, uK: { value: 0 }, uRun: { value: 0 }, uLen: { value: 1 } },
    vertexShader: CRACK_VERT, fragmentShader: CRACK_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.visible = false; m.frustumCulled = false; m.renderOrder = 1; m.name = 'grandCrack'; m.userData = { on: false, t: 0, life: 1 };
  scene.add(m); return m;
};
const starGeo = crackGeo(starArms()), laneGeo = crackGeo(laneArms());
const CRACKS = { star: [crack(starGeo), crack(starGeo)], lane: [crack(laneGeo), crack(laneGeo)] };
const crackHead = { star: 0, lane: 0 };
// split the floor. Only where it is level: over an edge or a slope there is nothing for it to lie on
function split(kind, at, color, len, life, yaw){
  for (let i = 0; i < 6; i++){
    const a = kind === 'lane' ? yaw : i / 6 * TAU, d = kind === 'lane' ? len * (i + 1) / 6.5 : len * 0.7;
    if (Math.abs(groundAt(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, at.y + 0.6) - at.y) > 0.12) return false;
  }
  const L = CRACKS[kind], m = L[crackHead[kind]++ % L.length];
  m.position.set(at.x, at.y + 0.05, at.z); m.rotation.y = yaw; m.scale.setScalar(len);
  m.material.uniforms.uLen.value = Math.max(len, 6);   // (a short split is a fine one)
  m.material.uniforms.uColor.value.setHex(color); m.userData.on = true; m.userData.t = 0; m.userData.life = life;
  return true;
}
function stepCracks(dt){
  for (const k in CRACKS) for (const m of CRACKS[k]){
    const u = m.userData; if (!u.on) continue;
    u.t += dt; if (SWEEP.v) m.position.z -= SWEEP.v * dt;
    const q = u.t / u.life; if (q >= 1){ u.on = false; m.visible = false; continue; }
    m.visible = true; m.material.uniforms.uK.value = q; m.material.uniforms.uRun.value = Math.min(1.2, u.t / 0.16);
  }
}

export function updateGrand(dt){ if (dt > 0){ stepStones(dt); stepWalls(dt); stepCracks(dt); } }
export const grandProbes = () => [stoneMesh, walls[0], CRACKS.star[0], CRACKS.lane[0]];   // (engine/prewarm.js: compiled before the first cast)

/* ---------------- EACH POWER'S SHARE ---------------- */
// the floor under a caster; null when he is too high over it for his power to touch it
function floorUnder(pos){ const y = groundAt(pos.x, pos.z, pos.y + 0.5); return pos.y - y > 1.2 ? null : V3(pos.x, y, pos.z); }

/* PUSH: out along `dir` to `range`, `angle` to each side. `lance`: GENERAL KAST's Spear, narrower, harder and always splitting the floor */
export function grandPush(pos, dir, color, range, angle, lv, lance){
  const g = grandOf(lv); if (!g && !lance) return;
  const flat = V3(dir.x, 0, dir.z), level = Math.abs(dir.y) < 0.45, yaw = Math.atan2(dir.x, dir.z), at = level ? floorUnder(pos) : null; flat.normalize();
  const st = pieceAt('stones', lv), fr = pieceAt('front', lv), cr = pieceAt('cracks', lv), storm = pieceAt('storm', lv);
  if (st != null && at) for (let i = Math.round(mix(GRAND.stones.n, st)); i > 0; i--){
    const d = rand(0.8, range * 0.75), a = yaw + rand(-1, 1) * (lance ? 0.12 : angle * 0.7), s = rand(9, 15) * (0.8 + 0.5 * g), x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d;
    stone(x, groundAt(x, z, at.y + 0.6), z, Math.sin(a) * s, rand(2, 5.5), Math.cos(a) * s, size(lv), rand(0.6, 0.95), 0.05 + d / 42);
  }
  if (fr != null){
    const base = at || V3(pos.x, pos.y + (level ? 0 : 0.7), pos.z), h = mix(GRAND.front.h, fr), op = mix(GRAND.front.op, fr);
    wall(base, color, 0.9, range, h, 0.42, op, { dir, arc: lance ? 0.3 : angle, storm: storm || 0, delay: 0.05 });
    if (storm != null) wall(base, color, 0.9, range * 0.75, h * 0.75, 0.42, op * 0.7, { dir, arc: angle * 0.8, delay: 0.14 });
  }
  if ((cr != null || lance) && at) split('lane', at, color, range * (lance ? 1 : 0.7 + 0.3 * cr), mix(GRAND.cracks.life, cr || 0), yaw);
  flashLight(color, 1.2 + 3 * g, 5 + 6 * g, V3(pos.x + flat.x * 1.6, pos.y + 1.4, pos.z + flat.z * 1.6), 0.2 + 0.12 * g);
}
/* PULL: the same air and stones, coming in */
export function grandPull(pos, dir, color, range, angle, lv){
  const g = grandOf(lv); if (!g) return;
  const level = Math.abs(dir.y) < 0.45, yaw = Math.atan2(dir.x, dir.z), at = level ? floorUnder(pos) : null;
  const st = pieceAt('stones', lv), fr = pieceAt('front', lv), cr = pieceAt('cracks', lv), storm = pieceAt('storm', lv), far = Math.min(range, 14);
  if (st != null && at) for (let i = Math.round(mix(GRAND.stones.n, st)); i > 0; i--){
    const d = rand(3, far * 0.8), a = yaw + rand(-1, 1) * angle * 0.7, life = rand(0.45, 0.6), s = (d - 1.2) / life, x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d;
    stone(x, groundAt(x, z, at.y + 0.6), z, -Math.sin(a) * s, rand(2.5, 4.5), -Math.cos(a) * s, size(lv), life, rand(0, 0.08), 9);
  }
  if (fr != null) for (let i = 0; i < (storm != null ? 2 : 1); i++)
    wall(at || pos, color, far * (1 - i * 0.25), 0.8, mix(GRAND.front.h, fr) * 0.85, 0.36, mix(GRAND.front.op, fr) * (1 - i * 0.3), { dir, arc: angle, out: 1.4, delay: 0.03 + i * 0.1, storm: i ? 0 : storm || 0 });
  if (cr != null && at) split('lane', at, color, far * (0.5 + 0.25 * cr), 0.8, yaw);
  // long streaks out of the far air into the hand
  for (let i = Math.round(3 + 9 * g); i > 0; i--){
    const a = yaw + rand(-1, 1) * angle * 0.6, d = rand(0.5, 0.95) * far, from = V3(pos.x + Math.sin(a) * d, pos.y + rand(0.4, 2.2), pos.z + Math.cos(a) * d), to = V3(pos.x - from.x, pos.y + 1.4 - from.y, pos.z - from.z).normalize();
    sparks(from, color, 1, d / 0.24, { dir: to, cone: 0.02, life: 0.24, grav: 0, stretch: 7, size: 0.34 });
  }
  flashLight(color, 1 + 2 * g, 5 + 4 * g, V3(pos.x, pos.y + 1.4, pos.z), 0.35);
}
/* A BLAST all round, out to `r`: Repulse, the landing of a Jump Attack. `at`: his feet · big: its greater form */
export function grandBlast(at, color, r, lv, big){
  const g = grandOf(lv); if (!g) return;
  const st = pieceAt('stones', lv), fr = pieceAt('front', lv), cr = pieceAt('cracks', lv), storm = pieceAt('storm', lv), low = floorUnder(at);
  if (st != null && low) for (let i = Math.round(mix(GRAND.stones.n, st) * (big ? 1.4 : 1.15)); i > 0; i--){
    const a = rand(0, TAU), d = rand(0.7, r * 0.55), s = rand(6, 12) * (0.8 + 0.4 * g), x = low.x + Math.sin(a) * d, z = low.z + Math.cos(a) * d;
    stone(x, groundAt(x, z, low.y + 0.6), z, Math.sin(a) * s, rand(4, 9), Math.cos(a) * s, size(lv) * 1.15, rand(0.8, 1.2), d / 40);
  }
  if (fr != null){
    const h = mix(GRAND.front.h, fr) * (big ? 1.3 : 1.1), op = mix(GRAND.front.op, fr);
    wall(low || at, color, 1, r, h, 0.5, op, { storm: storm || 0 });
    if (storm != null || big) wall(low || at, color, 0.8, r * 0.7, h * 1.25, 0.5, op * 0.6, { delay: 0.12 });
  }
  if (cr != null && low) split('star', low, color, r * (0.7 + 0.25 * cr), mix(GRAND.cracks.life, cr) * (big ? 1.25 : 1), rand(0, TAU));
  flashLight(color, 2 + 5 * g, r * (0.9 + 0.7 * g), V3(at.x, at.y + 1.2, at.z), 0.3 + 0.15 * g);
}
/* only its cracks, for a blow that draws the rest itself (fx/leap-fx.js diveFx) */
export function grandSplit(at, color, r, lv){
  const cr = pieceAt('cracks', lv), low = cr != null && floorUnder(at);
  if (low) split('star', low, color, r * (0.7 + 0.25 * cr), mix(GRAND.cracks.life, cr), rand(0, TAU));
}
/* A GATHERING, before a blast or while he mends: what is loose round him lifts off the floor. `r` how far out · t how long */
export function grandGather(at, lv, r, t, share = 0.5){
  const st = pieceAt('stones', lv), low = st != null && floorUnder(at); if (!low) return;
  for (let i = Math.round(mix(GRAND.stones.n, st) * share); i > 0; i--){
    const a = rand(0, TAU), d = rand(0.9, r), x = low.x + Math.sin(a) * d, z = low.z + Math.cos(a) * d;
    stone(x, groundAt(x, z, low.y + 0.6), z, 0, rand(1.2, 2.6), 0, size(lv) * 0.8, t + rand(0.1, 0.35), rand(0, t * 0.4), 2.2);
  }
}
/* MENDED: it opens out of him, soft and slow (nothing breaks) */
export function grandMend(at, color, lv){
  const g = grandOf(lv), fr = pieceAt('front', lv), storm = pieceAt('storm', lv); if (!g) return;
  groundRing(at, color, 3 + 3.5 * g, 0.8, 0.35 + 0.2 * g, { delay: 0.08, inner: 0.92 });
  motes(at, color, Math.round(10 * g), 0.9 + 0.8 * g, { h: 2.6, delay: 0.4 });
  if (fr != null) wall(at, color, 0.7, 2.2 + 1.6 * fr, mix(GRAND.front.h, fr) * 0.9, 0.9, mix(GRAND.front.op, fr) * 0.6, { out: 2.6 });
  if (storm != null) sparks(V3(at.x, at.y + 0.2, at.z), 0xe6fff0, 22, 9, { dir: V3(0, 1, 0), cone: 0.28, life: 0.7, grav: -3, stretch: 5, size: 0.32 });
  flashLight(color, 1.5 + 3 * g, 5 + 5 * g, V3(at.x, at.y + 1.3, at.z), 0.5);
}
/* BARRIER RAISED: a low front runs out as his hand comes up */
export function grandWard(at, color, r, lv){
  const g = grandOf(lv), fr = pieceAt('front', lv), cr = pieceAt('cracks', lv), low = floorUnder(at); if (!g) return;
  if (fr != null) wall(low || at, color, 0.8, r + 0.6, mix(GRAND.front.h, fr) * 0.35, 0.5, mix(GRAND.front.op, fr) * 0.8, { storm: pieceAt('storm', lv) || 0 });
  if (cr != null && low) split('star', low, color, r * 0.7, 0.9, rand(0, TAU));
}
/* THE THROWN SABER'S WAKE, by time (`e`: whatever carries this blade's clock): the floor under it is stripped as it passes */
export function grandWake(e, dt, p, dir, color, lv){
  const st = pieceAt('stones', lv), g = grandOf(lv);
  if (!g || (e.wakeT = (e.wakeT || 0) - dt) > 0) return;
  e.wakeT = 0.06 - 0.025 * g;
  sparks(p, color, 1 + Math.round(2 * g), 7 + 5 * g, { dir: V3(-dir.x, 0.12, -dir.z), cone: 0.5, life: 0.2 + 0.12 * g, grav: 0, stretch: 5, size: 0.34 });
  if (st == null) return;
  const y = groundAt(p.x, p.z, p.y); if (p.y - y > 2.2) return;
  const side = Math.random() < 0.5 ? -1 : 1, s = rand(2, 4.5);
  stone(p.x, y, p.z, dir.z * side * s + dir.x * 3, rand(2.5, 5), -dir.x * side * s + dir.z * 3, size(lv) * 0.7, rand(0.45, 0.7));
}
/* HELD IN THE GRASP: the floor under a held foe lifts toward it, a stone at a time */
export function grandHold(p, lv){
  if (pieceAt('stones', lv) == null) return;
  const y = groundAt(p.x, p.z, p.y + 0.3), a = rand(0, TAU), d = rand(0.3, 1.1); if (p.y - y > 3.5) return;
  stone(p.x + Math.sin(a) * d, y, p.z + Math.cos(a) * d, -Math.sin(a) * 0.4, rand(2.4, 3.6), -Math.cos(a) * 0.4, size(lv) * 0.7, rand(0.7, 1), 0, 2.5);
}
