// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT STANDS ON THE FRONT (game/front.js puts them there): the enemy's gun nest, the wall of light one of theirs holds up in
// front of his row, and your army's colours. Only the drawing, and what a shot meets: enemies/bolts.js asks lightStops of every
// bolt of yours.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../engine/renderer.js';
import { toon, inkify, INK } from '../world/ink.js';
import { solids } from '../state.js';
import { solidsChanged } from '../world/collision.js';
import { patchNav } from '../enemies/nav.js';
import { sparks } from './ink.js';
import { S } from '../audio/sfx.js';
import { V3, clamp } from '../utils.js';

/* geometry pieces, placed and merged into one: [geometry, x, y, z, rx, ry, rz] */
const _e = new THREE.Euler(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
function put(list){
  const gs = list.map(([g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
    const n = g.index ? g.toNonIndexed() : g.clone(); g.dispose();
    n.applyMatrix4(_m.compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), ONE));
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    return n;
  });
  const g = mergeGeometries(gs, false);
  for (const n of gs) n.dispose();
  return g;
}
const part = (list, color, ink = 0.03) => { const m = inkify(new THREE.Mesh(put(list), toon(color)), ink); m.castShadow = true; m.receiveShadow = true; m.userData.noBake = true; return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (r, l, n = 8) => new THREE.CylinderGeometry(r, r, l, n);

/* ---------- THE GUN NEST: a heavy repeater on its mount, in half a ring of bags ---------- */
const BAGS = { r: 2.15, span: 1.36, h: 1.02 };
// facing: the way it points. { group, turn(yaw), kick(), step(dt), drop() (knocked over, out of action), remove() }
export function makeNest(x, z, facing, y = 0){
  const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = facing; group.userData.noBake = true;
  const bags = [];
  for (let c = 0; c < 3; c++){
    const n = c % 2 ? 8 : 9;
    for (let i = 0; i < n; i++){
      const a = -BAGS.span + (i + 0.5) * (2 * BAGS.span / n), r = BAGS.r - c * 0.05;
      bags.push([new THREE.CapsuleGeometry(0.19, 0.42, 3, 7), Math.sin(a) * r, 0.18 + c * 0.32, Math.cos(a) * r, 0, a, Math.PI / 2 + ((i * 7 + c * 5) % 5 - 2) * 0.03]);
    }
  }
  group.add(part(bags, 0x8f7f5e, 0.035));
  const gun = new THREE.Group(); gun.position.set(0, 0, 0.62);
  // the mount stands still, the gun turns on it
  group.add(part([[rod(0.05, 1.25), 0.28, 0.58, 0.9, 0.42, 0, -0.42], [rod(0.05, 1.25), -0.28, 0.58, 0.9, 0.42, 0, 0.42], [rod(0.05, 1.2), 0, 0.58, 0.36, -0.42, 0, 0], [rod(0.09, 0.3), 0, 1.14, 0.62]], 0x3b3e46));
  const head = new THREE.Group(); head.position.set(0, 1.42, 0);
  head.add(part([[box(0.3, 0.3, 0.86), 0, 0, 0.05], [box(0.16, 0.2, 0.36), 0, 0.03, -0.5], [rod(0.055, 1.25), 0.085, 0.03, 1.02, Math.PI / 2], [rod(0.055, 1.25), -0.085, 0.03, 1.02, Math.PI / 2],
    [rod(0.085, 0.22), 0.085, 0.03, 1.62, Math.PI / 2], [rod(0.085, 0.22), -0.085, 0.03, 1.62, Math.PI / 2], [rod(0.24, 0.22, 14), 0.3, -0.04, 0, 0, 0, Math.PI / 2]], 0x4a4e58));
  // the plate: two leaves with a slot between them to sight through
  head.add(part([[box(0.62, 0.86, 0.07), 0.45, 0.0, 0.42, 0, 0.34], [box(0.62, 0.86, 0.07), -0.45, 0.0, 0.42, 0, -0.34], [box(0.36, 0.26, 0.07), 0, -0.36, 0.52]], 0x8a8f99));
  const lamp = new THREE.Mesh(box(0.1, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: 0xff5a3a, toneMapped: false })); lamp.position.set(0, 0.2, 0.5); head.add(lamp);
  gun.add(head); group.add(gun);
  scene.add(group);
  const mine = [];
  for (let i = 0; i < 5; i++){
    const a = facing - BAGS.span * 0.86 + i * BAGS.span * 0.43;
    const s = { x: x + Math.sin(a) * BAGS.r, z: z + Math.cos(a) * BAGS.r, r: 0.4, h: y + BAGS.h };
    solids.push(s); mine.push(s);
  }
  solidsChanged(); patchNav(x, z, 4);
  const N = { group, x, z, up: true, k: 0, t: 0,
    turn(yaw){ if (N.up) gun.rotation.y = yaw - facing; },
    kick(){ N.k = 1; },
    settle(on){ lamp.material.color.setHex(on ? 0xffffff : 0xff5a3a); lamp.scale.setScalar(on ? 1.6 : 1); },
    step(dt){
      N.k = Math.max(0, N.k - dt * 14); head.position.z = -0.12 * N.k;
      if (!N.up && N.t < 1){ N.t = Math.min(1, N.t + dt * 2.6); head.rotation.x = 0.62 * N.t * N.t; head.rotation.z = 0.24 * N.t; }
    },
    drop(){ N.up = false; lamp.visible = false; },
    remove(){
      scene.remove(group); group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      for (const s of mine){ const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); }
      solidsChanged(); patchNav(x, z, 4);
    } };
  return N;
}

/* ---------- THE WALL OF LIGHT: a curved sheet no bolt of yours goes through. Bodies and blades do ---------- */
const lights = [];
const LIGHT_VS = `varying vec2 vP; uniform vec2 uSize; void main(){ vP = uv * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LIGHT_FS = `varying vec2 vP; uniform vec2 uSize; uniform vec3 uColor, uCore, uInk; uniform float uTime, uUp, uFade; uniform vec3 uHit[4];
float hex(vec2 p){ p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(mod(p, 1.0) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
void main(){
  float top = uSize.y * uUp - vP.y;
  if (top < 0.0) discard;
  float e = min(min(vP.x, uSize.x - vP.x), top);
  float line = 1.0 - smoothstep(0.05, 0.11, hex(vP * 1.35));
  float band = step(0.93, fract(vP.y * 0.42 - uTime * 0.32));
  vec3 col = uColor; float a = 0.17 + line * 0.3 + band * 0.2;
  float hit = 0.0;
  for (int i = 0; i < 4; i++){ float d = distance(vP, uHit[i].xy), r = uHit[i].z * 3.4; hit = max(hit, (1.0 - uHit[i].z) * (1.0 - smoothstep(0.0, 0.34, abs(d - r)))); hit = max(hit, (1.0 - uHit[i].z) * step(d, 1.5) * (0.35 + line)); }
  col = mix(col, uCore, clamp(hit, 0.0, 1.0)); a = max(a, hit * 0.92);
  if (e < 0.22){ col = uCore; a = 0.95; }
  if (e < 0.1){ col = uInk; a = 0.95; }
  gl_FragColor = vec4(col, a * uFade);
}`;
// facing: which way it is held against. K: data/front.js FRONT.shield (ahead, wide, high, bend)
export function makeLight(x, z, facing, K, y = 0, color = 0xff6a3c){
  const R = K.wide / (2 * K.bend), NX = 44, geo = new THREE.PlaneGeometry(1, 1, NX, 1), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++){ const a = pos.getX(i) * 2 * K.bend; pos.setXYZ(i, Math.sin(a) * R, (pos.getY(i) + 0.5) * K.high, Math.cos(a) * R - R); }
  geo.computeBoundingSphere();
  const c = new THREE.Color(color);
  const mat = new THREE.ShaderMaterial({ vertexShader: LIGHT_VS, fragmentShader: LIGHT_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uSize: { value: new THREE.Vector2(K.wide, K.high) }, uColor: { value: c }, uCore: { value: c.clone().lerp(new THREE.Color(0xffffff), 0.6).multiplyScalar(1.7) }, uInk: { value: new THREE.Color(INK) },
      uTime: { value: 0 }, uUp: { value: 0 }, uFade: { value: 1 }, uHit: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -99, 1)) } } });
  const group = new THREE.Group(); group.rotation.y = facing;
  const sheet = new THREE.Mesh(geo, mat); sheet.userData.noAO = true; sheet.renderOrder = 3;
  // a stake at each end that it is strung from
  const ends = [];
  for (const s of [-1, 1]){ const a = s * K.bend, ex = Math.sin(a) * R, ez = Math.cos(a) * R - R; ends.push([rod(0.09, 1.5), ex, 0.75, ez], [box(0.3, 0.2, 0.3), ex, 0.1, ez, 0, a], [box(0.2, 0.26, 0.2), ex, 1.6, ez, 0, a]); }
  group.add(sheet, part(ends, 0x3b3e46)); group.userData.noBake = true;
  scene.add(group);
  const L = { group, sheet, on: true, up: 0, n: 0, y, K, R,
    at(px, pz){ L.x = px; L.z = pz; group.position.set(px + Math.sin(facing) * K.ahead, y, pz + Math.cos(facing) * K.ahead); L.cx = group.position.x - Math.sin(facing) * R; L.cz = group.position.z - Math.cos(facing) * R; },
    hit(ang, h){ const u = mat.uniforms.uHit.value[L.n++ % 4]; u.set((ang / (2 * K.bend) + 0.5) * K.wide, h, 0); },
    drop(){ L.on = false; },
    remove(){ scene.remove(group); geo.dispose(); mat.dispose(); const i = lights.indexOf(L); if (i >= 0) lights.splice(i, 1); } };
  L.facing = facing; L.at(x, z);
  lights.push(L);
  return L;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* the first of them a step a → b crosses: { L, t, ang, h }, or null */
export function lightAcross(a, b){
  let best = null;
  for (const L of lights){
    if (L.up < 0.6) continue;
    const ax = a.x - L.cx, az = a.z - L.cz, dx = b.x - a.x, dz = b.z - a.z, A = dx * dx + dz * dz, B = ax * dx + az * dz, C = ax * ax + az * az - L.R * L.R, q = B * B - A * C;
    if (A < 1e-9 || q <= 0) continue;
    for (const t of [(-B - Math.sqrt(q)) / A, (-B + Math.sqrt(q)) / A]){
      if (t < 0 || t > 1 || (best && t >= best.t)) continue;
      const ang = wrap(Math.atan2(ax + dx * t, az + dz * t) - L.facing), h = a.y + (b.y - a.y) * t - L.y;
      if (Math.abs(ang) < L.K.bend && h > -0.2 && h < L.K.high * L.up) best = { L, t, ang, h };
    }
  }
  return best;
}
// a bolt of yours that has just flown a → b (enemies/bolts.js): true when a wall of light had it, and b is moved to where
export function lightStops(a, b){
  if (!lights.length) return false;
  const c = lightAcross(a, b);
  if (!c) return false;
  b.lerpVectors(a, b, c.t);
  c.L.hit(c.ang, c.h); sparks(b, 0xffb08a, 4, 5, { life: 0.2 }); S.shieldHit(b);
  return true;
}
function stepLights(dt){
  for (let i = lights.length - 1; i >= 0; i--){
    const L = lights[i], U = L.sheet.material.uniforms;
    U.uTime.value += dt;
    L.up = clamp(L.up + (L.on ? dt * 1.6 : -dt * 3.2), 0, 1);
    U.uUp.value = L.on ? 1 - Math.pow(1 - L.up, 2) : L.up; U.uFade.value = L.on ? 1 : 0.4 + 0.6 * L.up;
    L.sheet.visible = L.up > 0.01;
    for (const h of U.uHit.value) if (h.z < 1) h.z = Math.min(1, h.z + dt * 3.2);
  }
}

/* ---------- YOUR COLOURS: carried at the head of each stretch, so where the line has got to shows from anywhere ---------- */
const flagTex = new Map(), FLAG_T = { value: 0 };
function flagMap(color, mark, key){
  const id = key === 'door' ? key + color + ':' + mark : key;
  if (flagTex.has(id)) return flagTex.get(id);
  const c = document.createElement('canvas'); c.width = 192; c.height = 120;
  const g = c.getContext('2d'), hex = (n) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = '#07060a'; g.fillRect(0, 0, 192, 120);
  g.fillStyle = hex(color); g.fillRect(6, 6, 180, 108);
  g.fillStyle = hex(mark); g.fillRect(6, 6, 26, 108);
  g.strokeStyle = '#07060a'; g.lineWidth = 5; g.beginPath(); g.moveTo(34, 6); g.lineTo(34, 114); g.stroke();
  g.fillStyle = hex(mark); g.lineWidth = 6;
  if (key === 'mando'){   // the clan's: a helm's visor, cut out of a shield
    g.beginPath(); g.moveTo(80, 28); g.lineTo(140, 28); g.lineTo(140, 66); g.lineTo(110, 98); g.lineTo(80, 66); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = hex(color); g.fillRect(88, 46, 44, 9); g.fillRect(105, 46, 10, 34);
  } else if (key === 'door'){   // the Doorkeepers': a door left ajar, and the light down its edge
    g.fillStyle = '#07060a'; g.fillRect(82, 20, 56, 82); g.fillStyle = hex(color); g.fillRect(88, 26, 34, 76); g.fillStyle = hex(mark); g.fillRect(122, 26, 9, 76); g.beginPath(); g.arc(114, 66, 3.4, 0, 7); g.fill();
  } else {                // the legion's: three chevrons over one another
    for (let i = 0; i < 3; i++){ const y = 34 + i * 24; g.beginPath(); g.moveTo(76, y); g.lineTo(110, y - 16); g.lineTo(144, y); g.lineTo(144, y + 12); g.lineTo(110, y - 4); g.lineTo(76, y + 12); g.closePath(); g.stroke(); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  flagTex.set(id, t);
  return t;
}
export function makeFlag(color, mark, key){
  const group = new THREE.Group(); group.userData.noBake = true;
  group.add(part([[rod(0.045, 4.1), 0, 2.05, 0], [new THREE.ConeGeometry(0.1, 0.26, 6), 0, 4.2, 0]], 0x6a5c48, 0.022));
  const mat = new THREE.MeshToonMaterial({ map: flagMap(color, mark, key), side: THREE.DoubleSide, gradientMap: toon(0xffffff).gradientMap, emissive: new THREE.Color(color), emissiveIntensity: 0.22 });
  const W = 2.0, H = 1.25, geo = new THREE.PlaneGeometry(W, H, 14, 3); geo.translate(W / 2 + 0.04, 0, 0);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = FLAG_T;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float f = position.x / ${W.toFixed(2)}; transformed.z += (sin(f * 6.6 - uT * 7.5 + position.y * 0.8) * 0.2 + sin(f * 3.1 - uT * 4.1) * 0.12) * f; transformed.y -= f * f * 0.12; }`);
  };
  mat.customProgramCacheKey = () => 'front-flag';
  const cloth = new THREE.Mesh(geo, mat); cloth.position.y = 3.42; cloth.castShadow = true; cloth.userData.noAO = true;
  group.add(cloth); scene.add(group);
  return { group, remove(){ scene.remove(group); geo.dispose(); mat.dispose(); } };
}

export function updateFrontProps(dt){ FLAG_T.value += dt; stepLights(dt); }
export const lightsUp = () => lights.filter(L => L.on).length;
