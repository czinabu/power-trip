// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT KHEL DAR PUTS DOWN WHOLE (world/zone-stream.js SETS): once, with the arena, never dropped, and each in a draw or two.
     · THE CITY: every tower in the zone and seven hundred more past its edge, one draw: boxes whose windows, floors and wet edges are worked out
       in the shader, so a street away and two miles away are the same building;
     · THE SIGNS and their light in the wet street (kheldar-signs.js);
     · THE SHIP over the market, lit from under by the city, with her lamps on and her lift down;
     · THE GOVERNOR'S TOWER; THE GOVERNOR, forty metres of light turning over the market;
     · THE RAIN, everywhere but under her;
     · THE LINE and its trains; the skylanes; the lanterns; the water in the low town and the canal.
   stepKheldar(t) moves what moves (game/kheldar.js). */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { farHaze, toonUnique } from '../ink.js';
import { registerProp } from '../camblock.js';
import { destroyer, portGeo } from '../craft/capital.js';
import { trafficGeo } from '../craft/index.js';
import { seeded } from '../arenas/kit.js';
import { rng } from '../shapes.js';
import { buildEnemyMesh } from '../../enemies/mesh.js';
import { CANAL, LINE, MARKET, SHIP, TOWER, WATER } from '../../data/zone-kheldar.js';
import { ZONES } from '../../data/zones.js';
import { lineAt, lineLen, planKheldar } from './kheldar-plan.js';
import { layNeon, neonClock, signsOf } from './kheldar-signs.js';

const PI = Math.PI, HALF = 240;
const picture = m => { Object.assign(m.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); return m; };
const uT = { value: 0 };
const S = { train: null, holo: null, ship: null, shaft: null, cone: null, flood: null, pod: null, engines: null }, uDry = { value: 1 };

/* ---------------- the city ---------------- */
const SKIN = [0x5a5048, 0x4c5054, 0x6a5244, 0x46545a, 0x5e4c50, 0x54584c];
function city(G, plan, lens = true){
  const list = [], R = seeded(3301);   // [x, y0, z, hx, h, hz, tone, seed, share of windows lit]
  for (const p of plan.pieces) if (p.t === 'block'){ list.push([p.x, 0, p.z, p.hx, p.h, p.hz, p.tone, p.s % 997, 0.36]); if (p.up){ const u = p.up; list.push([p.x, p.h, p.z, u.hx, u.h - p.h, u.hz, (p.tone + 1) % 6, p.s % 991, 0.3]); if (p.s % 3) list.push([p.x + u.hx * 0.3, u.h, p.z, u.hx * 0.35, 3 + p.s % 5, u.hz * 0.4, p.tone, 7, 0]); list.push([p.x - u.hx * 0.4, u.h, p.z - u.hz * 0.4, 0.16, 7 + p.s % 9, 0.16, 1, 7, 0]); } else if (p.s % 2) list.push([p.x + p.hx * 0.35, p.h, p.z - p.hz * 0.3, Math.min(1.6, p.hx * 0.3), 1.8 + p.s % 3 * 0.6, Math.min(1.6, p.hz * 0.3), (p.tone + 2) % 6, 7, 0]); }
  const inside = list.length;
  // …and it goes on: streets of it to the end of sight, the towers taller and further apart the further out they stand
  const far = qualityLevel() === 'low' ? 420 : 760;
  for (let i = 0; i < 9000 && list.length < inside + far; i++){ const k = R(), d = HALF + 7 + k * k * 1150, a = R() * PI * 2, x = Math.sin(a) * d * 1.18, z = Math.cos(a) * d * 1.18, q = Math.max(Math.abs(x), Math.abs(z)), w = 7 + R() * 9 + k * 22; if (q < HALF + w + 2 || q > 1500) continue; if (list.slice(inside).some(b => Math.abs(b[0] - x) < b[3] + w + 1.5 && Math.abs(b[2] - z) < b[5] + w + 1.5)) continue;
    const tall = R() < 0.22, h = (16 + R() * 34 + k * 60) * (tall ? 2.4 : 1); list.push([x, 0, z, w, h, w * (0.7 + R() * 0.6), R() * 6 | 0, R() * 997 | 0, 0.34]); if (tall) list.push([x, h, z, w * 0.55, h * 0.4, w * 0.5, R() * 6 | 0, R() * 997 | 0, 0.3]); }
  const n = list.length, at = new Float32Array(n * 4), sz = new Float32Array(n * 4), col = new Float32Array(n * 4), C = new THREE.Color();
  list.forEach(([x, y, z, hx, h, hz, tone, seed, lit], i) => { at.set([x, y, z, seed], i * 4); sz.set([hx * 2, h, hz * 2, lit], i * 4); C.setHex(SKIN[tone]); col.set([C.r, C.g, C.b, i < inside ? 0 : 1], i * 4); });
  const src = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, src.attributes[k]); g.instanceCount = n;
  for (const [k, v] of [['aAt', at], ['aSize', sz], ['aSkin', col]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(v, 4));
  const M = new THREE.MeshBasicMaterial({ color: 0xffffff });
  M.onBeforeCompile = sh => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'attribute vec4 aAt, aSize, aSkin; varying vec3 vL; flat varying vec3 vNn; flat varying vec4 vSz, vSk; flat varying float vSeed, vY0;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position * aSize.xyz + aAt.xyz; vL = position * aSize.xyz; vNn = normal; vSz = aSize; vSk = aSkin; vSeed = aAt.w; vY0 = aAt.y;');
    sh.fragmentShader = `uniform float uT; varying vec3 vL; flat varying vec3 vNn; flat varying vec4 vSz, vSk; flat varying float vSeed, vY0;
float kh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)) + vSeed * 0.713) * 43758.5453); }\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 n = vNn; float up = vL.y + vY0; bool top = n.y > 0.5; vec2 f = abs(n.x) > 0.5 ? vec2(vL.z + vSz.z * 0.5, vL.y) : vec2(vL.x + vSz.x * 0.5, vL.y); float W = abs(n.x) > 0.5 ? vSz.z : vSz.x, H = vSz.y;
    float face = top ? 0.5 : n.z > 0.5 ? 0.86 : n.z < -0.5 ? 0.62 : n.x > 0.5 ? 0.74 : 0.98; vec3 c = vSk.rgb * face * 0.62;
    // the street's own light climbs the first few floors: amber low down, sea green above it
    float gl = exp(-up / 13.0); c += vSk.rgb * (vec3(1.0, 0.52, 0.26) * gl * 0.95 + vec3(0.16, 0.5, 0.5) * exp(-abs(up - 24.0) / 22.0) * 0.28);
    if (!top){
      float px = max(fwidth(f.x), fwidth(f.y)); vec2 cell = vec2(1.9 + fract(vSeed * 0.37) * 1.3, 3.05), id = floor(f / cell), q = fract(f / cell); float strip = step(0.72, fract(vSeed * 0.173));   // (some have long windows)
      float col1 = kh(vec2(id.x, 3.0)), r = kh(id), r2 = kh(id + 17.0), hall = step(0.93, kh(vec2(7.0, id.y)));
      vec2 lo = mix(vec2(0.2, 0.26), vec2(0.03, 0.34), strip), hi = mix(vec2(0.8, 0.8), vec2(0.97, 0.74), strip); vec2 aa = vec2(px) / cell; vec2 b = smoothstep(lo - aa, lo + aa, q) * (1.0 - smoothstep(hi - aa, hi + aa, q)); float win = b.x * b.y * step(4.2, up) * step(f.y, H - 1.0) * step(0.9, W - 1.0) * step(0.01, vSz.w);
      float on = step(1.0 - vSz.w, r) * step(col1, 0.86) + hall * step(0.3, r2); on = min(on, 1.0); vec3 glow = r2 < 0.56 ? vec3(1.0, 0.63, 0.28) : r2 < 0.8 ? vec3(1.0, 0.84, 0.6) : r2 < 0.92 ? vec3(0.36, 0.86, 0.84) : vec3(1.0, 0.36, 0.3);
      glow *= 0.55 + 0.6 * kh(id + 5.0) + 0.25 * q.y; float busy = smoothstep(0.5, 1.6, px); win = mix(win, 0.3, busy * step(0.01, vSz.w) * step(4.2, up)); on = mix(on, vSz.w, smoothstep(0.7, 2.2, px));
      c = mix(c, mix(c * 0.4, glow, on), win);
      c *= 1.0 - 0.34 * (1.0 - smoothstep(0.0, 0.14 + px, abs(q.y - 0.02) * cell.y)) * (1.0 - busy);                       // a floor's edge
      float e = min(f.x, W - f.x); c *= 1.0 - 0.75 * (1.0 - smoothstep(0.1, 0.1 + px * 1.2 + 0.04, e)); c += vec3(0.22, 0.34, 0.36) * smoothstep(0.36 + px, 0.2, e) * smoothstep(0.1, 0.2, e) * 0.35;   // the inked corner, and wet beside it
      c *= 1.0 - 0.7 * smoothstep(H - 0.34 - px, H - 0.2, f.y); float run = kh(vec2(floor(f.x * 2.2), 1.0)); c *= 1.0 - 0.16 * step(0.62, run) * smoothstep(0.0, 14.0, H - f.y + run * 9.0);   // (rain has run down it for years)
    } else { float e = min(min(vL.x + vSz.x * 0.5, vSz.x * 0.5 - vL.x), min(vL.z + vSz.z * 0.5, vSz.z * 0.5 - vL.z)); c *= 1.0 - 0.6 * (1.0 - smoothstep(0.2, 0.34, e)); }
    diffuseColor.rgb = c; }`); };
  M.customProgramCacheKey = () => 'kheldar-city';
  const m = picture(new THREE.Mesh(g, farHaze(M))); m.frustumCulled = false; m.name = 'kheldar-city'; G.add(m);
  // the lens stays out of them (world/camblock.js): too big to turn see-through
  const q = new THREE.BoxGeometry(1, 1, 1), BM = new THREE.MeshBasicMaterial(); if (lens) for (const [x, y, z, hx, h, hz] of list.slice(0, inside)){ if (y > 3 || hx < 1) continue; const b = new THREE.Mesh(q, BM); b.position.set(x, 30, z); b.scale.set(hx * 2 + 0.3, 60, hz * 2 + 0.3); b.userData.lensWall = true; b.updateMatrixWorld(true); registerProp(b); }
}

/* ---------------- the ship ---------------- */
const vcMat = (o = {}) => { const m = toonUnique(0xffffff, o); m.vertexColors = true; return farHaze(m); };
function ship(G){
  const Y = destroyer(), B = Y.bake({ hull: 0x5c6870, dark: 0x3c464e, deep: 0x2c363c, seam: 0x39434a, trim: 0x7c868c }, 0x9ad8ff), k = SHIP.len / 240, g = new THREE.Group(); g.position.set(SHIP.x, SHIP.y, SHIP.z); g.rotation.y = SHIP.yaw; g.name = 'kheldar-ship'; g.userData.noBake = true;
  // lit from under: the city's glow on her belly, warmest over the market
  const M = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: false }); M.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vW, vNw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw = normalize(mat3(modelMatrix) * normal);'); sh.fragmentShader = 'varying vec3 vW, vNw;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float d = length(vW.xz - vec2(${MARKET.x.toFixed(1)}, ${MARKET.z.toFixed(1)})), dn = max(0.0, -vNw.y), s = max(0.0, 1.0 - abs(vNw.y)); vec3 c = diffuseColor.rgb; float a = exp(-d / 210.0); c = c * (0.13 + 0.3 * s) + c * dn * (vec3(1.0, 0.56, 0.32) * (a * 0.8 + 0.05) + vec3(0.12, 0.4, 0.42) * 0.4);
    float far = smoothstep(300.0, 1700.0, distance(cameraPosition, vW)); diffuseColor.rgb = mix(c, vec3(0.05, 0.115, 0.135), far * 0.72); }`); }; M.customProgramCacheKey = () => 'kheldar-ship';
  const hull = picture(new THREE.Mesh(B.geo, M)); hull.scale.setScalar(k); g.add(hull);
  const lamp = (c, l, r) => { const v = []; for (const [x, y, z] of l) v.push(new THREE.OctahedronGeometry(r, 0).translate(x, y, z)); const m = picture(new THREE.Mesh(mergeGeometries(v), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false }))); g.add(m); return m; };
  g.add(picture(new THREE.Mesh(portGeo(Y.ports, k), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false, fog: false }))));
  // running lamps down both edges of her belly, and the hangar's mouth over the market
  const e = []; for (const s of [-1, 1]) for (let i = 0; i < 22; i++){ const v = 0.08 + i / 22 * 0.9; e.push([s * 57 * v * k * 0.95, -1.6 * k, (119 - 233 * v) * k]); } lamp(0xff5040, e, 1.5);
  // …and her windows, all down the belly: the only stars Khel Dar has
  { const R = rng(12), w = []; for (let i = 0; i < 900; i++){ const v = 0.1 + 0.86 * Math.sqrt(R()), q = Math.round((R() * 2 - 1) * 14) / 14 * 0.94, y = -(1.1 + 11.9 * v * (1 - Math.abs(q))) - 0.35; w.push([q * 57 * v * k, y * k, (119 - 233 * v) * k]); } lamp(0xffd8a0, w.filter((_, i) => i % 4), 0.62); lamp(0x9fe0e8, w.filter((_, i) => !(i % 4)), 0.75); }
  const glow = new THREE.MeshBasicMaterial({ color: 0xa8d4e0, toneMapped: false, fog: false }), mouth = picture(new THREE.Mesh(new THREE.PlaneGeometry(17 * k * 0.9, 26 * k * 0.9).rotateX(PI / 2), glow)); mouth.position.set(0, -9.6 * k, -26 * k); g.add(mouth); G.add(g); S.ship = g;
  // the lift over the market: a round hatch let into her belly, right above the stalls
  g.updateMatrixWorld(true); const at = g.worldToLocal(new THREE.Vector3(MARKET.x, 0, MARKET.z - 20)), v = (119 * k - at.z) / (233 * k), yb = -(1.1 + 11.9 * v * (1 - Math.min(1, Math.abs(at.x) / (57 * v * k)))) * k; const rim = picture(new THREE.Mesh(new THREE.TorusGeometry(17, 2.2, 8, 30).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x2c383e, fog: false }))); rim.position.set(at.x, yb - 0.5, at.z); const hole = picture(new THREE.Mesh(new THREE.CircleGeometry(16, 30).rotateX(PI / 2), glow)); hole.position.set(at.x, yb - 1.2, at.z); g.add(rim, hole);
  const m0 = new THREE.Vector3(MARKET.x, SHIP.y + yb, MARKET.z - 20);
  // the light out of it, all the way to the ground: a shaft you can walk through, and the lift that rides it
  const sh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uT }, vertexShader: 'varying vec2 vU; varying vec3 vN2, vV; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN2 = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float uT; varying vec2 vU; varying vec3 vN2, vV; void main(){ float f = pow(abs(dot(vN2, vV)), 1.6), y = vU.y, r = 0.8 + 0.2 * sin(y * 60.0 - uT * 1.6) * sin(vU.x * 37.0 + uT * 0.4); gl_FragColor = vec4(vec3(0.62, 0.86, 0.9) * f * r * (0.05 + 0.2 * y * y), 1.0); }' });
  const H = m0.y, sx = m0.x, sz = m0.z, shaft = picture(new THREE.Mesh(new THREE.CylinderGeometry(15, 8, H, 28, 1, true), sh)); shaft.position.set(sx, H / 2, sz); shaft.renderOrder = 4; G.add(shaft); S.shaft = shaft; S.lift = { x: sx, z: sz, h: H };
  (shared.groundPools ||= []).push({ x: sx, z: sz, r: 15, color: 0xbfe8f4, a: 0.5 }); shared.kheldarLift = S.lift;
}

/* ---------------- the governor ---------------- */
function tower(G, pal){
  const T = TOWER, M = c => new THREE.MeshStandardMaterial({ color: c }), one = (l, c) => { const m = new THREE.Mesh(mergeGeometries(l.map(g => g.toNonIndexed())), M(c)); m.castShadow = m.receiveShadow = true; Object.assign(m.userData, { noLens: true, noSolid: true, dressed: true, noDetail: true }); m.position.set(T.x, 0, T.z); G.add(m); return m; }, B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const body = [B(T.hx * 2, 12, T.hz * 2)], fins = []; for (const s of [-1, 1]){ body.push(B(13, T.h, T.hz * 1.5, s * 12.5, 0, -2)); fins.push(B(2.2, T.h + 9, T.hz * 1.7, s * 20, 0, -2), B(1.4, T.h - 20, 3, s * 6.2, 0, T.hz * 0.72)); } body.push(B(13, T.h - 26, T.hz * 1.2, 0, 0, -4)); for (let y = 24; y < T.h; y += 18) fins.push(B(40, 0.9, T.hz * 1.56, 0, y, -2)); body.push(B(46, 13, 24, 0, T.h - 8, -2)); fins.push(B(50, 2, 27, 0, T.h + 5, -2), B(48, 1.6, 26, 0, T.h - 9, -2));
  one(body, pal.tower); one(fins, pal.towerD); const door = []; for (const s of [-1, 1]) door.push(B(2, 9, 2, s * 5.4, 0, T.hz + 0.6)); door.push(B(14, 1.6, 2.6, 0, 9, T.hz + 0.6)); one(door, pal.towerD);
  const lit = (l, c) => { const m = picture(new THREE.Mesh(mergeGeometries(l), farHaze(new THREE.MeshBasicMaterial({ color: c, toneMapped: false })))); m.position.set(T.x, 0, T.z); G.add(m); };
  lit([B(0.7, T.h - 34, 0.3, -9, 14, T.hz * 0.75 - 1.8 + 0.4), B(0.7, T.h - 34, 0.3, 9, 14, T.hz * 0.75 - 1.8 + 0.4), B(8.6, 0.4, 0.4, 0, 8.4, T.hz + 0.5)], 0xff4030); lit([B(42, 1.6, 0.3, 0, T.h - 3, 10.2), B(0.3, 1.6, 20, -23.2, T.h - 3, -2), B(0.3, 1.6, 20, 23.2, T.h - 3, -2), B(7.6, 7.4, 0.3, 0, 0, T.hz + 0.12)], 0xd8ecf4);
  solids.push({ x: T.x, z: T.z, hx: T.hx, hz: T.hz, h: T.h + 5, box: true }, { x: T.x, z: T.z - 2, hx: 25, hz: 13.5, h: T.h + 7, y0: T.h - 9, box: true }, { x: T.x, z: T.z + T.hz + 0.6, hx: 7, hz: 1.3, h: 10.6, y0: 9, box: true }); for (const s of [-1, 1]) solids.push({ x: T.x + s * 5.4, z: T.z + T.hz + 0.6, hx: 1, hz: 1, h: 10.6, box: true }, { x: T.x + s * 20, z: T.z - 2, hx: 1.1, hz: 14.45, h: T.h + 9, box: true });
  const b = new THREE.Mesh(new THREE.BoxGeometry(T.hx * 2, 60, T.hz * 2)); b.position.set(T.x, 30, T.z); b.userData.lensWall = true; b.updateMatrixWorld(true); registerProp(b);
}
/* …and the light of her over the market: an officer's body (enemies/mesh.js), stood still and read off once, drawn as scan lines */
function hologram(G){
  const g = buildEnemyMesh({ model: 'officer', color: 0x5a6068, eye: 0x202020, cloth: 0x3a4048, scale: 1, ranged: true, weapon: 'none' }, { seed: 5, wear: 0 }), r = g.userData.rifle; if (r && r.parent) r.parent.remove(r); g.updateMatrixWorld(true);
  const parts = [], v = new THREE.Vector3(), n = new THREE.Vector3(); g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.inkCol) return; const s = o.geometry, P = s.attributes.position, N = s.attributes.normal, c = P.count, p = new Float32Array(c * 3), q = new Float32Array(c * 3);
    for (let i = 0; i < c; i++){ v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i).multiplyScalar(0.01).add(v); if (o.isSkinnedMesh){ o.applyBoneTransform(i, v); o.applyBoneTransform(i, n); } v.applyMatrix4(o.matrixWorld); n.applyMatrix4(o.matrixWorld).sub(v).normalize(); v.toArray(p, i * 3); n.toArray(q, i * 3); }
    let G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.BufferAttribute(p, 3)); G2.setAttribute('normal', new THREE.BufferAttribute(q, 3)); if (s.index) G2.setIndex(s.index); G2 = G2.index ? G2.toNonIndexed() : G2; parts.push(G2); });
  const all = mergeGeometries(parts), pre = new THREE.Mesh(all, new THREE.MeshBasicMaterial({ colorWrite: false })), M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT, uCol: { value: new THREE.Color(0x58d8e8) } },
    vertexShader: 'uniform float uT; varying vec3 vN2, vV; varying float vH, vY; void main(){ vec3 p = position; vH = p.y; float j = step(0.985, fract(sin(floor(uT * 7.0) * 12.9) * 4375.5)); p.x += j * sin(p.y * 40.0) * 0.05; vec4 w = modelMatrix * vec4(p, 1.0); vY = w.y; vN2 = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uT; uniform vec3 uCol; varying vec3 vN2, vV; varying float vH, vY; void main(){ float d = max(0.0, dot(vN2, vV)), f = pow(1.0 - d, 1.7), s = 0.74 + 0.26 * sin(vY * 7.0 - uT * 3.0), l = max(0.0, dot(vN2, normalize(vec3(0.4, 0.5, 0.75)))), a = smoothstep(0.72, 1.12, vH), k = fract(vY * 0.045 - uT * 0.16); gl_FragColor = vec4(uCol * (f * 0.7 + l * l * 0.62 + 0.05) * s * a * (0.85 + 0.5 * smoothstep(0.94, 1.0, k)), 1.0); }' });
  const h = new THREE.Group(); h.name = 'kheldar-holo'; h.userData.noBake = true; const a = picture(new THREE.Mesh(all, M)); pre.renderOrder = 5; a.renderOrder = 6; picture(pre); h.add(pre, a); const k = 21; h.scale.setScalar(k); h.position.set(MARKET.x, 13.5 - 0.95 * k, MARKET.z - 2); G.add(h); S.holo = h;
  // the fan of light she stands in
  const cone = picture(new THREE.Mesh(new THREE.CylinderGeometry(8, 1.6, 14, 24, 1, true).translate(0, 7, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uT }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ gl_FragColor = vec4(vec3(0.3, 0.8, 0.88) * (1.0 - vU.y) * (0.16 + 0.05 * sin(vU.x * 90.0 + uT * 2.0)), 1.0); }' }))); cone.position.set(MARKET.x, 1.1, MARKET.z - 2); cone.renderOrder = 4; G.add(cone); S.cone = cone;
}

/* ---------------- the line, the skylanes ---------------- */
function line(G, pal){
  const n = 132, L = lineLen(), P = [], I = [], lit = [], prof = [[-LINE.w, 0], [-LINE.w, 1.15], [-LINE.w + 0.3, 1.15], [-LINE.w + 0.3, 0.5], [LINE.w - 0.3, 0.5], [LINE.w - 0.3, 1.15], [LINE.w, 1.15], [LINE.w, 0], [LINE.w - 0.7, -0.7], [-LINE.w + 0.7, -0.7]], m = prof.length;
  for (let i = 0; i <= n; i++){ const [x, z, dx, dz] = lineAt(i / n * L); for (const [u, y] of prof) P.push(x + dz * u, LINE.y + y, z - dx * u); if (i < n) for (let k = 0; k < m; k++){ const a = i * m + k, b = i * m + (k + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } if (i < n && i % 2 === 0) for (const s of [-1, 1]) lit.push(new THREE.BoxGeometry(0.16, 0.2, 1.3).rotateY(Math.atan2(dx, dz)).translate(x + dz * s * (LINE.w + 0.06), LINE.y + 0.5, z - dx * s * (LINE.w + 0.06))); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals(); const d = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: pal.metalD, side: THREE.DoubleSide })); d.castShadow = true; Object.assign(d.userData, { noLens: true, noSolid: true, dressed: true, noDetail: true, passThrough: true }); G.add(d);
  G.add(picture(new THREE.Mesh(mergeGeometries(lit), farHaze(new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })))));
  // two trains of six cars, half the city apart
  const car = [], C = new THREE.Color(), add = (geo, hex) => { const q = geo.toNonIndexed(), k = q.attributes.position.count, a = new Float32Array(k * 3); C.setHex(hex); for (let i = 0; i < k; i++) C.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); car.push(q); }, B = (w, h, l, x, y, z) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);
  add(B(3.5, 2.8, 11.2, 0, 2.3, 0), 0x3e484e); add(B(3.1, 0.5, 11, 0, 3.9, 0), 0x2a3238); add(B(3.6, 0.36, 11.3, 0, 1.3, 0), 0xc0483a); const win = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) win.push(B(0.06, 1.05, 1.3, s * 1.78, 2.6, -4.4 + i * 1.76)); win.push(B(2.6, 0.9, 0.06, 0, 2.7, 5.64));
  const N = 12, a = picture(new THREE.InstancedMesh(mergeGeometries(car), vcMat(), N)), b = picture(new THREE.InstancedMesh(mergeGeometries(win), farHaze(new THREE.MeshBasicMaterial({ color: 0xffd898, toneMapped: false })), N)); b.instanceMatrix = a.instanceMatrix; a.instanceMatrix.setUsage(THREE.DynamicDrawUsage); a.frustumCulled = b.frustumCulled = false; a.name = 'kheldar-train'; G.add(a, b); S.train = a; S.trainN = N;
}
const D = new THREE.Object3D();
export const trainAt = (t, i) => { const L = lineLen(); return lineAt(t * LINE.speed + (i / 6 | 0) * L / 2 - (i % 6) * 11.8); };
function lanes(G){
  const n = qualityLevel() === 'low' ? 60 : 130, R = rng(717), src = trafficGeo(), PAINT = [0xc86a4a, 0xd0a850, 0x5c8c98, 0xb8b4a8, 0x8a5a68], geo = new THREE.InstancedBufferGeometry(), from = src.cab; for (const k of Object.keys(from.attributes)) geo.setAttribute(k, from.attributes[k]); geo.index = from.index; geo.instanceCount = n;
  // a lane is a street seen from above: straight, both ways, three heights
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 3), LN = [[0, 1], [-118, 1], [118, 1], [-58, 1], [62, 1], [104, 0], [-112, 0], [-178, 0], [178, 0], [-300, 1], [320, 1], [-290, 0], [300, 0]], C = new THREE.Color(); for (let i = 0; i < n; i++){ const [off, along] = LN[i % LN.length], dir = R() < 0.5 ? 1 : -1; a.set([off + dir * 3.4 + (R() - 0.5) * 1.6, along, dir, 26 + (R() * 4 | 0) * 9 + R() * 3 + (Math.abs(off) < 1 ? 6 : 0)], i * 4); b.set([R() * 1600, 17 + R() * 11, 0.8 + R() * 0.3, R()], i * 4); C.setHex(PAINT[R() * 5 | 0]).toArray(c, i * 3); }
  geo.setAttribute('aLane', new THREE.InstancedBufferAttribute(a, 4)); geo.setAttribute('aRun', new THREE.InstancedBufferAttribute(b, 4)); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(c, 3));
  const MOVE = `attribute vec4 aLane, aRun; uniform float uT; vec3 ride(vec3 p){ float s = mod(aRun.x + uT * aRun.y, 1600.0) - 800.0; p *= aRun.z * 1.15; p.xz *= aLane.z; vec3 q = aLane.y > 0.5 ? vec3(p.x + aLane.x, p.y, p.z + s * aLane.z) : vec3(p.z + s * aLane.z, p.y, -p.x + aLane.x); q.y += aLane.w + sin(uT * 0.6 + aRun.w * 40.0) * 0.4; return q; }\n`;
  const M = toonUnique(0xffffff); M.vertexColors = true; const was = M.onBeforeCompile, key = M.customProgramCacheKey(); M.onBeforeCompile = (sh, r) => { was.call(M, sh, r); sh.uniforms.uT = uT; sh.vertexShader = MOVE + 'attribute vec3 aTint; varying vec3 vTint;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = ride(position); vTint = aTint;'); sh.fragmentShader = 'varying vec3 vTint;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vTint;'); }; M.customProgramCacheKey = () => key + '|kd-lane';
  const m = picture(new THREE.Mesh(geo, farHaze(M))); m.frustumCulled = false; m.name = 'kheldar-lanes'; G.add(m);
  const q = new THREE.InstancedBufferGeometry(), v = [], e = []; for (const [z, k] of [[2.6, 0], [-2.8, 1]]) for (const x of [-0.7, 0.7]){ for (const [px, py] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(x, 0.5, z), e.push(px, py, k); } const idx = []; for (let i = 0; i < 4; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('aEdge', new THREE.Float32BufferAttribute(e, 3)); q.setIndex(idx); q.instanceCount = n; q.setAttribute('aLane', geo.attributes.aLane); q.setAttribute('aRun', geo.attributes.aRun);
  const H = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT }, vertexShader: MOVE + 'attribute vec3 aEdge; varying vec3 vE; void main(){ vE = aEdge; vec4 c = viewMatrix * vec4(ride(position), 1.0); c.xy += aEdge.xy * (0.55 - c.z * 0.0045); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec3 vE; void main(){ float r = 1.0 - min(1.0, length(vE.xy)); gl_FragColor = vec4(mix(vec3(1.0, 0.92, 0.74), vec3(1.0, 0.2, 0.12), vE.z) * (r * r * 0.6 + pow(r, 7.0) * 1.3), 1.0); }' });
  const w = picture(new THREE.Mesh(q, H)); w.frustumCulled = false; w.renderOrder = 3; G.add(w);
}

/* ---------------- lanterns strung over the market and the avenue ---------------- */
function lanterns(G, plan){
  const R = rng(55), cords = [], bulbs = [], masts = plan.pieces.filter(p => p.t === 'lampmast'), hub = new THREE.Vector3(MARKET.x, 12.4, MARKET.z - 2), string = (a, b, sag, step) => { const len = a.distanceTo(b), n = Math.max(6, Math.round(len / step)); let was = a; for (let i = 1; i <= n; i++){ const u = i / n, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); cords.push(was.x, was.y, was.z, p.x, p.y, p.z); if (i < n) bulbs.push([p.x, p.y - 0.34, p.z]); was = p; } };
  const top = masts.map(p => new THREE.Vector3(p.x, p.h - 0.6, p.z)).sort((a, b) => Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z));
  top.forEach((a, i) => { const b = top[(i + 1) % top.length]; string(a, b, 2.4, 1.7); const c = top[(i + 2) % top.length]; string(a, c, 3.2, 2); const h = hub.clone(); h.x += (a.x - hub.x) * 0.2; h.z += (a.z - hub.z) * 0.2; string(a, h, 2.2, 1.8); });
  for (let z = 100; z > 40; z -= 7.5) string(new THREE.Vector3(-10.2, 8.6 + R() * 2.4, z + R() * 4), new THREE.Vector3(10.2, 8.6 + R() * 2.4, z - R() * 4), 1.5, 1.9); for (let z = -60; z > -140; z -= 11) string(new THREE.Vector3(-10.6, 9.6 + R() * 2, z + R() * 4), new THREE.Vector3(10.6, 9.6 + R() * 2, z - R() * 4), 1.5, 2.1);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cords, 3)); G.add(picture(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0x0c1014 }))));
  const n = bulbs.length, geo = new THREE.LatheGeometry([[0.05, -0.3], [0.2, -0.22], [0.3, 0], [0.2, 0.22], [0.05, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 7), at = new Float32Array(n * 4), T = [0xff7a3a, 0xffa848, 0xff5238, 0xffc060], I = new THREE.InstancedMesh(geo, farHaze(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), n), C = new THREE.Color(), tint = new Float32Array(n * 3);
  bulbs.forEach(([x, y, z], i) => { const k = 0.7 + R() * 0.6; D.position.set(x, y, z); D.rotation.set(0, i, 0); D.scale.set(k, k * (0.9 + R() * 0.5), k); D.updateMatrix(); I.setMatrixAt(i, D.matrix); C.setHex(T[R() * 4 | 0]); I.setColorAt(i, C); C.toArray(tint, i * 3); at.set([x, y, z, R()], i * 4); }); picture(I).frustumCulled = false; I.name = 'kheldar-lanterns'; G.add(I);
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); q.setAttribute('aC', new THREE.InstancedBufferAttribute(tint, 3)); q.instanceCount = n;
  const H = picture(new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexShader: 'attribute vec4 aAt; attribute vec3 aC; varying vec2 vP; varying vec3 vC; void main(){ vP = position.xy; vC = aC; vec4 c = viewMatrix * vec4(aAt.xyz, 1.0); c.xy += position.xy * (1.0 - c.z * 0.004); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vP; varying vec3 vC; void main(){ float r = 1.0 - min(1.0, length(vP)); gl_FragColor = vec4(vC * r * r * 0.34, 1.0); }' }))); H.frustumCulled = false; H.renderOrder = 3; G.add(H);
  const pools = shared.groundPools ||= []; for (let i = 0; i < 26; i++){ const a = i / 26 * PI * 2, k = 0.35 + (i % 3) * 0.24; pools.push({ x: MARKET.x + Math.sin(a) * MARKET.a * k, z: MARKET.z + Math.cos(a) * MARKET.b * k, r: 10, color: 0xff9448, a: 0.3 }); } for (let z = 100; z > 40; z -= 10) pools.push({ x: 0, z, r: 9, color: 0xff9448, a: 0.26 });
}

/* ---------------- the water: ankle deep, black, and full of the city's lights ---------------- */
function water(G, pal){
  const rect = (x0, z0, x1, z1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), c = CANAL, flood = rect(WATER.x0 - 160, WATER.z0, WATER.x1, WATER.z1), g = mergeGeometries([rect(-400, c.z - c.w, -18, c.z + c.w), rect(18, c.z - c.w, 400, c.z + c.w)]);
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT, uC: { value: new THREE.Color(pal.sea) }, uS: { value: new THREE.Color(pal.seaL) } }, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform vec3 uC, uS; varying vec3 vP; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float rings(vec2 p){ vec2 c = floor(p), q = fract(p) - 0.5; float t = fract(uT * 0.9 + h2(c)), r = length(q - (vec2(h2(c + 3.0), h2(c + 7.0)) - 0.5) * 0.5); return smoothstep(0.04, 0.0, abs(r - t * 0.34)) * (1.0 - t) * step(0.45, h2(c + 11.0)); }
void main(){ vec3 v = normalize(cameraPosition - vP); float d = distance(cameraPosition, vP), a = ns(vP.xz * 1.1 + uT * 0.22), b = ns(vP.xz * 2.7 - uT * 0.3), f = pow(1.0 - max(v.y, 0.0), 3.0); vec3 c = mix(uC, uS, f * 0.7 + (a - 0.5) * 0.12); c += uS * smoothstep(0.62, 0.75, a * 0.6 + b * 0.4) * 0.2; c += vec3(0.5, 0.62, 0.62) * (rings(vP.xz * 1.9) + rings(vP.xz * 1.7 + 5.3)) * 0.16 * smoothstep(34.0, 8.0, d); gl_FragColor = vec4(c, mix(0.72, 0.96, f)); }` });
  const m = picture(new THREE.Mesh(g, M)); m.position.y = 0.1; m.name = 'kheldar-water'; m.renderOrder = 1; G.add(m);
  const f = S.flood = picture(new THREE.Mesh(flood, M)); f.position.y = 0.1; f.name = 'kheldar-flood'; f.renderOrder = 1; G.add(f);
}

/* ---------------- the rain, everywhere but under the ship ---------------- */
function rain(G){
  const n = { low: 500, medium: 1100, high: 1700 }[qualityLevel()] || 1100, R = rng(8), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++){ const a = [R() * 56, R() * 26, R() * 56]; p.set([...a, ...a], i * 6); e.set([0, 0.5 + R() * 0.6], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1));
  const m = picture(new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT, uDry }, vertexShader: `attribute float aEnd; uniform float uT, uDry; varying float vA; void main(){ vec3 q = position; q.y -= uT * (19.0 + fract(position.x * 7.0) * 6.0); q.x += uT * 1.6; vec3 o = cameraPosition - vec3(28.0, 11.0, 28.0); q = o + mod(q - o, vec3(56.0, 26.0, 56.0)); q.y += aEnd; q.x -= aEnd * 0.08;
  float dry = length((q.xz - vec2(${MARKET.x.toFixed(1)}, ${MARKET.z.toFixed(1)})) / vec2(${(MARKET.a * 0.94).toFixed(1)}, ${(MARKET.b * 0.94).toFixed(1)})), d = distance(q, cameraPosition); vA = max(1.0 - uDry, smoothstep(0.92, 1.12, dry)) * smoothstep(1.2, 4.0, d) * smoothstep(28.0, 14.0, d) * (aEnd > 0.0 ? 0.08 : 0.42); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`, fragmentShader: 'varying float vA; void main(){ if (vA < 0.01) discard; gl_FragColor = vec4(0.62, 0.8, 0.82, vA); }' }))); m.frustumCulled = false; m.renderOrder = 7; m.name = 'kheldar-rain'; G.add(m);
}

export function buildKheldarSets(L, plan){
  const G = shared.arenaGroup, pal = L.pal; S.train = S.holo = S.ship = S.shaft = S.cone = S.flood = S.pod = null; uDry.value = 1; tower(G, pal); if (shared.auditBuild) return;
  city(G, plan); ship(G); line(G, pal); lanes(G); lanterns(G, plan); water(G, pal); hologram(G); rain(G);
  const list = signsOf(plan); layNeon(G, list, { groundY: 0.115 });
  stepKheldar(0);
}
/* WHAT THE CON CHANGES (game/kheldar-con.js), each by how far along it is: gone 0..1 the ship on her way out, over the towers and into the
   cloud · dark: her light and the governor's picture go out · wet: the rain comes in over the market · drained 0..1: the low town's water ·
   pod: m up the lift is, or null */
export function kheldarTurn({ gone = 0, dark = 0, wet = 0, drained = 0, pod = null }){
  if (S.ship){ const u = gone * gone * (3 - 2 * gone); S.ship.visible = gone < 1; S.ship.position.set(SHIP.x - 160 * u, SHIP.y + 210 * gone * gone, SHIP.z - 2300 * gone * gone * gone - 180 * u); S.ship.rotation.x = -0.05 * Math.sin(Math.min(1, gone * 1.6) * PI / 2); }
  if (S.shaft){ S.shaft.visible = dark < 1; S.shaft.scale.set(1 - dark * 0.96, 1, 1 - dark * 0.96); }
  if (S.holo) S.holo.visible = dark < 0.15 || (dark < 0.6 && Math.sin(dark * 90) > 0); if (S.cone) S.cone.visible = dark < 0.6;
  uDry.value = 1 - wet; if (S.flood){ S.flood.visible = drained < 1; S.flood.position.y = 0.1 - 0.16 * drained; }
  if (pod != null && !S.pod && S.lift){ const g = S.pod = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c }), add = (geo, m, y) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.castShadow = true; Object.assign(q.userData, { noLens: true, noSolid: true }); g.add(q); };
    add(new THREE.CylinderGeometry(5.6, 5, 0.5, 24), M(0x39444c), 0); add(new THREE.TorusGeometry(5.6, 0.16, 6, 32).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xc8f0ff, toneMapped: false }), 0.2); add(new THREE.TorusGeometry(5.4, 0.05, 5, 32).rotateX(PI / 2), M(0x8a969e), 1.3);
    for (let i = 0; i < 8; i++){ const a = (i + 0.5) / 8 * PI * 2, q = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 5), M(0x8a969e)); q.position.set(Math.sin(a) * 5.4, 0.75, Math.cos(a) * 5.4); g.add(q); } g.userData.noBake = true; g.name = 'kheldar-pod'; shared.arenaGroup.add(g); }
  if (S.pod){ S.pod.visible = pod != null; if (pod != null) S.pod.position.set(S.lift.x, pod + 0.02, S.lift.z); }
}
/* the city alone, with the spot [x, z] of it at the middle: what a ship leaves from its docks (flight/ground.js) */
export function cityRound([x, z]){
  const G = new THREE.Group(), plan = planKheldar(ZONES.kheldar); G.position.set(-x, 0, -z); city(G, plan, false); layNeon(G, signsOf(plan), { groundY: 0.115 });
  G.traverse(o => { o.userData.noLens = true; }); return G;
}
/* once a frame: t, seconds, the same on every screen of a party (game/kheldar.js) */
export function stepKheldar(t){
  uT.value = t % 3600; neonClock(uT.value);
  if (S.holo) S.holo.rotation.y = Math.sin(t * 0.11) * 0.9;
  if (S.train && S.train.parent){ for (let i = 0; i < S.trainN; i++){ const [x, z, dx, dz] = trainAt(t, i); D.position.set(x, LINE.y + 0.2, z); D.rotation.set(0, Math.atan2(dx, dz), 0); D.scale.setScalar(1); D.updateMatrix(); S.train.setMatrixAt(i, D.matrix); } S.train.instanceMatrix.needsUpdate = true; }
}
