// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT JAKKU'S JOBS AND ENDING ARE MADE OF (game/jakku-torch.js moves it; data/jakku-quests.js says where):
     · the bombs, the sled with its sail and the poles it goes between, the horn in the shade, the four desks and four thousand pairs of eyes;
     · THE FIRE: a small blue flame in each of her engines, and then a column of it as high again as she is, the hole that it makes in the clouds and
       the ring of sand that runs out from under her;
     · her windows, lit, once there is somebody in her. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { halos, picture, plain } from './thane-sets.js';
import { herAt } from './jakku-sets.js';
import { BELLS, HER, OPEN, midX } from '../../data/zone-jakku.js';
import { DESKS, FEEDS, HORN_AT, SLED, TORCH } from '../../data/jakku-quests.js';

const PI = Math.PI, M = {}, B = (hx, h, hz, x, y, z) => new THREE.BoxGeometry(hx * 2, h, hz * 2).translate(x, y + h / 2, z), Cy = (r0, r1, h, x, y, z, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z);
const mats = () => M.grey ? M : Object.assign(M, Object.fromEntries(Object.entries({ grey: [0x8a8c8e, 0.5], dark: [0x3a3438, 0.3], wood: [0x9a7850, 0], woodD: [0x6a5038, 0], brass: [0xd0a050, 0.6], red: [0xb0442f, 0.2], drum: [0x9a4638, 0.4] }).map(([k, [c, m]]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, metalness: m })])), { sail: new THREE.MeshStandardMaterial({ color: 0xd8c49c, roughness: 1, side: THREE.DoubleSide }), flag: new THREE.MeshStandardMaterial({ color: 0xc83a28, roughness: 1, side: THREE.DoubleSide }) });
const glow = (hex) => new THREE.MeshBasicMaterial({ color: hex, toneMapped: false });
const one = (g, list, mat) => { const m = new THREE.Mesh(mergeGeometries(list.map(plain)), mat); m.castShadow = true; m.userData.noBake = m.userData.passThrough = m.userData.noLens = true; g.add(m); return m; };

/* a grey box with a red light on it, as big as a child */
export function bombMesh(){
  const m = mats(), g = new THREE.Group(); one(g, [B(0.34, 0.86, 0.2, 0, -0.43, 0), B(0.1, 0.94, 0.24, -0.2, -0.47, 0), B(0.1, 0.94, 0.24, 0.2, -0.47, 0)], m.grey); one(g, [B(0.24, 0.24, 0.23, 0, -0.32, 0), bar([-0.2, 0.42, 0], [0.2, 0.42, 0], 0.06)], m.dark);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8).translate(0, 0.16, 0.22), glow(0xff3020)); lamp.userData.noBake = true; g.add(lamp); halos(g, [[0, 0.16, 0.26, 1]], 0xff4030, 1.5, 0.8); return { g, lamp, halo: g.children[3] };
}

/* the old gunner's sled: two runners off a fighter's skids, a deck, four drums, and a sail that was a parachute */
export function sledMesh(){
  const m = mats(), g = new THREE.Group(), run = []; for (const s of [-1, 1]) run.push(bar([s * 1.25, 0.14, -2.5], [s * 1.25, 0.14, 2.2], 0.2, 0.16), bar([s * 1.25, 0.14, 2.2], [s * 1.2, 0.8, 3.1], 0.2, 0.14), bar([s * 1.25, 0.2, -1.6], [s * 1.1, 0.56, -1.6], 0.12), bar([s * 1.25, 0.2, 1.4], [s * 1.1, 0.56, 1.4], 0.12)); one(g, run, m.dark);
  const deck = []; for (let i = 0; i < 9; i++) deck.push(B(1.32, 0.09, 0.24, 0, 0.56, -2.2 + i * 0.52)); deck.push(bar([-0.5, 0.64, -2.4], [-0.5, 1.5, -2.7], 0.07), bar([0.5, 0.64, -2.4], [0.5, 1.5, -2.7], 0.07), bar([-0.62, 1.5, -2.7], [0.62, 1.5, -2.7], 0.08)); one(g, deck, m.wood);
  one(g, [Cy(0.1, 0.07, 5.8, 0, 0.6, 1), bar([-2.1, 5.7, 1], [2.1, 5.7, 1], 0.12), bar([-1.8, 1.7, 1], [1.8, 1.7, 1], 0.1)], m.woodD);
  const drums = [[-0.62, -0.5], [0.62, -0.5], [-0.62, -1.35], [0.62, -1.35]].map(([x, z]) => one(g, [Cy(0.38, 0.38, 1, x, 0.64, z, 14), Cy(0.41, 0.41, 0.07, x, 0.9, z, 14), Cy(0.41, 0.41, 0.07, x, 1.3, z, 14)], m.drum));
  const geo = new THREE.PlaneGeometry(1, 1, 10, 8), at = geo.attributes.position, rest = Array.from({ length: at.count }, (_, i) => [at.getX(i) * 2, at.getY(i) + 0.5]), sail = new THREE.Mesh(geo, m.sail); sail.castShadow = true; sail.userData.noBake = sail.userData.passThrough = sail.userData.noLens = true; g.add(sail);
  /* up: 0 furled on the yard, 1 all the way down · wind: how full */
  return { g, drums, set(up, wind, t){ rest.forEach(([u, v], i) => { const h = 1.75 + (5.65 - 1.75) * (1 - (1 - v) * Math.max(0.05, up)), w = 1.75 + 0.3 * v, belly = (1 - u * u) * Math.sin(v * PI) * up, flap = Math.sin(t * 9 + v * 5 + u * 3) * (0.05 + 0.1 * (1 - wind)) * up; at.setXYZ(i, u * w, h, 1 + 0.12 + belly * wind * 1.7 + flap * (0.4 + Math.sin(v * PI))); }); at.needsUpdate = true; geo.computeVertexNormals(); } };
}
/* the poles, two and two, and an open pair at the end */
export function poles(){
  const m = mats(), g = new THREE.Group(), post = [], cloth = []; SLED.lane.slice(1).forEach(([x, z], i) => { const [a, b] = SLED.lane[i], l = Math.hypot(x - a, z - b), nx = (z - b) / l, nz = -(x - a) / l; for (const s of [-1, 1]){ const px = x + nx * s * SLED.half, pz = z + nz * s * SLED.half; post.push(Cy(0.1, 0.07, 11, px, -1, pz, 6)); for (let k = 0; k < 3; k++) cloth.push(new THREE.PlaneGeometry(1.8, 0.7, 4, 1).translate(0.95, 0, 0).rotateY(0.12 * k).translate(px, 9.5 - k * 1.1, pz)); } });
  one(g, post, m.woodD); one(g, cloth, m.flag); g.visible = false; return g;
}
/* the horn in the shade, on its frame */
export function hornMesh(){
  const m = mats(), g = new THREE.Group(), prof = [[0.1, 0], [0.13, 1.4], [0.26, 2.3], [0.6, 2.9], [1.05, 3.2]].map(([r, h]) => new THREE.Vector2(r, h)), bell = new THREE.LatheGeometry(prof, 20).rotateX(PI / 2).translate(0, 1.7, -1.2), brass = new THREE.Mesh(bell, m.brass.clone()); brass.material.side = THREE.DoubleSide; brass.castShadow = true; brass.userData.noBake = true; g.add(brass);
  one(g, [bar([-0.7, 0, 0.6], [0, 1.9, 0.6], 0.13), bar([0.7, 0, 0.6], [0, 1.9, 0.6], 0.13), bar([-0.5, 0, -0.9], [0, 1.8, -0.9], 0.11), bar([0.5, 0, -0.9], [0, 1.8, -0.9], 0.11)], m.woodD); g.position.set(HORN_AT.x, 0, HORN_AT.z); g.rotation.y = -0.6; return g;
}
/* the four desks in the core */
export function deskMeshes(){
  const m = mats(); return DESKS.map(d => { const g = new THREE.Group(); one(g, [B(0.8, 0.9, 0.34, 0, 0, 0), B(0.86, 0.1, 0.44, 0, 0.9, -0.04)], m.grey); one(g, [B(0.66, 0.6, 0.06, 0, 1, 0.3).rotateX(-0.12), bar([-0.5, 0, 0.3], [-0.5, 1.2, 0.3], 0.08)], m.dark); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42).rotateX(-0.12).rotateY(PI).translate(0, 1.32, 0.18), glow(0xff5030)); scr.userData.noBake = true; g.add(scr); halos(g, [[0, 1.3, -0.1, 1.6]], 0xffffff, 1.3, 0.4); g.position.set(d.x, d.y, d.z); g.rotation.y = d.a; return { g, scr, halo: g.children[3] }; });   // (you stand on the side towards the middle)
}

/* a burner hanging from the roof under each of her engines, with a wheel to turn; and a wheel on a post at each of the three feeds */
export function burners(){
  const m = mats(), g = new THREE.Group(), iron = [], red = [], wheel = (x, y, z) => { red.push(new THREE.TorusGeometry(0.34, 0.055, 6, 18).translate(x, y, z), bar([x - 0.32, y, z], [x + 0.32, y, z], 0.05), bar([x, y - 0.32, z], [x, y + 0.32, z], 0.05)); };
  for (const p of TORCH.pilots){ iron.push(Cy(0.5, 0.5, 14.6, p.x, p.y + 4.8, p.z, 12), Cy(0.74, 0.5, 1.2, p.x, p.y + 3.8, p.z, 12), Cy(0.74, 0.74, 0.3, p.x, p.y + 9, p.z, 12), bar([p.x + 0.5, p.y + 5.4, p.z], [p.x + 1.3, p.y + 5.4, p.z], 0.16), bar([p.x + 1.3, p.y + 5.4, p.z], [p.x + 1.3, p.y + 1.5, p.z], 0.12)); wheel(p.x + 1.3, p.y + 1.35, p.z + 0.1); }
  for (const s of FEEDS){ iron.push(Cy(0.3, 0.24, 1.1, s.x, s.y, s.z, 10), Cy(0.42, 0.42, 0.12, s.x, s.y, s.z, 10), bar([s.x, s.y + 0.9, s.z - 0.1], [s.x, s.y + 0.9, s.z - 0.5], 0.2)); wheel(s.x, s.y + 1.15, s.z + 0.3); }
  one(g, iron, m.grey); one(g, red, m.red); const lit = TORCH.pilots.map(p => { const f = flame(p.x, p.y + 3.9, p.z, 0.42, 1.7, 0.25); f.m.rotation.x = PI; g.add(f.m); halos(g, [[p.x, p.y + 3, p.z, 2.6]], 0x7ac8ff, 1.4, 0.6); const h = g.children[g.children.length - 1]; h.visible = false; return { set(on){ f.set(on ? 1 : 0, 1); h.visible = on; } }; });
  return { g, lit };
}

/* ---------------- their eyes ---------------- */
/* two small lights in every head, with a little glow round them, and never smaller on the screen than you could see */
export function eyesMesh(droids){
  const q = new THREE.PlaneGeometry(2, 2).translate(0, 0, 0), u = { uC: { value: new THREE.Color(0) }, uH: { value: 720 } };
  const m = picture(new THREE.InstancedMesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: u, vertexShader: 'varying vec2 vP; void main(){ vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 1.25, 0.5, 1.0); float s = max(0.24, -c.z * 0.02); vP = position.xy; c.xy += position.xy * vec2(s, s * 0.7); c.xyz *= 1.0 - 0.5 / max(1.0, -c.z); gl_Position = projectionMatrix * c; }', fragmentShader: 'uniform vec3 uC; varying vec2 vP; void main(){ vec2 p = vec2(abs(vP.x) - 0.3, vP.y * 0.7); float d = length(p), g = max(0.0, 1.0 - length(vP)); float k = (1.0 - smoothstep(0.1, 0.24, d)) * 2.4 + g * g * 0.5; gl_FragColor = vec4(uC * k, 1.0); }' }), droids.count));
  m.instanceMatrix = droids.instanceMatrix; m.frustumCulled = false; m.name = 'jakku-eyes'; m.visible = false; m.renderOrder = 4; m.userData.tint = u.uC.value; return m;
}

/* ---------------- the fire ---------------- */
const uT = { value: 0 };
const NOISE = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }';
/* one flame, r at its foot and h high (set through .set(k high, k bright)): white in the middle, blue round that, and orange where it is coming apart */
function flame(x, y, z, r, h, wide = 1.5){
  const u = { uT, uH: { value: h }, uR: { value: r }, uA: { value: 1 }, uW: { value: wide }, uG: { value: 1 } }, g = new THREE.CylinderGeometry(1, 1, 1, 28, 40, true).translate(0, 0.5, 0);
  const m = picture(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.FrontSide, uniforms: u, vertexShader: NOISE + `uniform float uT, uH, uR, uW; varying float vY, vF; varying vec2 vQ; void main(){ vY = position.y; float a = atan(position.x, position.z), y = vY, L = uH / uR; float r = mix(1.0, 0.7, smoothstep(0.0, 0.05, y)) * mix(1.0, uW, smoothstep(0.1, 1.0, y)); r *= 1.0 + 0.1 * sin(y * L * 0.9 - uT * 9.0) * (1.0 - y) + 0.34 * y * (ns(vec2(a * 1.6, y * L * 0.26 - uT * 3.2)) - 0.5);
    vec3 p = vec3(position.x * r * uR, y * uH, position.z * r * uR); p.x += sin(uT * 1.3 + y * 5.0) * y * y * uR * 0.5; vQ = vec2(a, y * L); vec4 w = modelMatrix * vec4(p, 1.0); vec3 n = normalize(vec3(position.x, 0.0, position.z)), v = cameraPosition - w.xyz; v.y *= 0.25; vF = dot(n, normalize(v)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NOISE + `uniform float uT, uA, uG; varying float vY, vF; varying vec2 vQ; void main(){ float n = ns(vec2(vQ.x * 2.0, vQ.y * 0.5 - uT * 6.0)) * 0.6 + ns(vec2(vQ.x * 5.0, vQ.y * 1.3 - uT * 11.0)) * 0.4; float f = clamp(vF, 0.0, 1.0), k = f - vY * 0.42 + (n - 0.5) * (0.4 + vY * 0.8); vec3 c = mix(vec3(1.0, 0.3, 0.06), vec3(0.1, 0.4, 1.0), smoothstep(0.04, 0.3, k)); c = mix(c, vec3(0.34, 0.72, 1.0), smoothstep(0.28, 0.6, k)); c = mix(c, vec3(0.94, 0.98, 1.0), smoothstep(0.62, 0.98, k + 0.1 * (1.0 - vY))); float a = smoothstep(-0.06, 0.26, k) * (1.0 - smoothstep(0.5, 1.0, vY + (n - 0.5) * 0.3)) * uA; if (a < 0.01) discard; gl_FragColor = vec4(c * uG, a); }` })));
  m.position.set(x, y, z); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; return { m, set(high, bright = 1){ m.visible = high > 0.004 && bright > 0.01; u.uH.value = Math.max(0.1, h * high); u.uA.value = bright; }, gain(v){ u.uG.value = v; } };
}
/* a ring of soft round clouds that can be opened: out of the sky over her, or of sand along the ground */
function ring(n, hex, seed, soft){
  const R = rng(seed), at = new Float32Array(n * 4), q = new THREE.InstancedBufferGeometry(), u = { uT, uR: { value: 0 }, uS: { value: 1 }, uA: { value: 0 }, uC: { value: new THREE.Color(hex) }, uL: { value: new THREE.Color(0xffffff) }, uK: { value: 0 } }; for (let i = 0; i < n; i++) at.set([(i + R()) / n * PI * 2, R(), R(), 0.6 + R() * 0.8], i * 4);
  q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); q.instanceCount = n;
  const m = picture(new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: u, vertexShader: `uniform float uR, uS, uT; attribute vec4 aAt; varying vec2 vP; varying float vN; void main(){ vP = position.xy; vN = aAt.z; float a = aAt.x + uT * 0.01, r = uR * (1.0 + ${soft}); vec3 c = vec3(sin(a) * r, aAt.z * uS * 0.5, cos(a) * r); vec4 v = modelViewMatrix * vec4(c, 1.0); v.xy += position.xy * uS * aAt.w; gl_Position = projectionMatrix * v; }`,
    fragmentShader: NOISE + 'uniform vec3 uC, uL; uniform float uA, uK; varying vec2 vP; varying float vN; void main(){ float d = length(vP) + (ns(vP * 3.0 + vN * 9.0) - 0.5) * 0.5; float a = smoothstep(1.0, 0.2, d) * uA; if (a < 0.01) discard; vec3 c = uC * (0.82 + 0.26 * vP.y); gl_FragColor = vec4(mix(c, uL, uK * (0.5 + 0.5 * vP.y)), a); }' })));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; return { m, set(r, s, a, k = 0){ m.visible = a > 0.01; u.uR.value = r; u.uS.value = s; u.uA.value = a; u.uK.value = k; } };
}
export const SKY = 330;   // m: how high the clouds are that it goes through
export function fire(G){
  const x = midX(HER.top), F = { big: [], small: [], sky: ring(150, 0xf4e8dc, 5, 'aAt.y * 1.1'), sand: ring(90, 0xd8b080, 6, '(aAt.y - 0.5) * 0.2'), lick: ring(44, 0xe8c8a0, 8, '(aAt.y - 0.5) * 0.5') };
  for (const [u, v, r, h] of BELLS){ const b = flame(x + u, HER.top + h * 0.8, HER.z + v, r * 0.92, 430, 2.6), s = flame(x + u, HER.top + h * 0.34, HER.z + v, r * 0.36, h * 1.25, 0.5); F.big.push(b); F.small.push(s); G.add(b.m, s.m); }
  F.sky.m.position.set(x, SKY, HER.z); F.sand.m.position.set(HER.x, 1, HER.z); F.lick.m.position.set(x, HER.top + 14, HER.z); G.add(F.sky.m, F.sand.m, F.lick.m); F.halo = halos(G, BELLS.map(([u, v, r, h]) => [x + u, HER.top + h, HER.z + v, 5]), 0x9ad8ff, r_(BELLS), 0.5); F.halo.visible = false; F.time = (t) => { uT.value = t % 600; }; return F;
}
const r_ = (b) => Math.max(...b.map(q => q[2])) * 0.5;

/* ---------------- lamps in her windows ---------------- */
const SIDE = ['e', 'e', 'e', 'n', 'w', 'w', 'w', 's'];
export function windows(){
  const R = rng(4107), P = [], push = (...v) => P.push(...v); for (let y = 12; y < 166; y += 3.5) for (let i = 0; i < 8; i++) for (let q = 0; q < (i === 3 || i === 7 ? 6 : 2); q++){
    if (R() < 0.55) continue; const t = 0.04 + R() * 0.92, a = herAt(y, i, t), b = herAt(y, i, Math.min(1, t + (i === 3 || i === 7 ? 0.018 : 0.07))), c = herAt(y + 0.75, i, t), s = SIDE[i], al = s === 's' || s === 'n', k = al ? a[0] - midX(y) : a[2] - HER.z; if (OPEN.some(o => o[0] === s && y > o[1] - 1.4 && y < o[2] + 1 && k > o[3] - 2.4 && k < o[4] + 1)) continue; if (i === 7 && Math.abs(k) < 13 && y > 40 && y < 122) continue;
    const ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz), nx = -uz / l * -0.16, nz = ux / l * -0.16, d = [b[0] + c[0] - a[0], c[1], b[2] + c[2] - a[2]], o = ([X, Y, Z]) => [X - nx, Y, Z - nz], O = ([X, Y, Z]) => [X + nx, Y, Z + nz]; for (const f of [o, O]) push(...f(a), ...f(b), ...f(c), ...f(b), ...f(d), ...f(c)); }   // (both ways off the plate: one of them is outside it)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const mat = glow(0xffc46a); mat.side = THREE.DoubleSide; const m = picture(new THREE.Mesh(g, mat)); m.name = 'jakku-windows'; m.visible = false; return m;
}
