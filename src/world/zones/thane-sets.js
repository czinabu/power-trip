// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT THANE PUTS DOWN WHOLE (world/zone-stream.js SETS): once, with the arena, never dropped.
     · THE CEDARS: every trunk in the zone is one mesh and every crown another, and the forest past the edge is two more;
     · THE HIGH ROAD (data/zone-thane.js, laid out in zones/thane-kit.js): the decks, the rope bridges, the stairs, the hoists, the long
       ropes and the huts, with their lanterns;
     · THE HOLLOW GIANT; THE CLIFF, the fall over it and the cave behind it;
     · the bars of sun between the trunks, the ferns, and what glows under the dark roots. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { twin } from '../../engine/send.js';
import { farHaze, toonUnique } from '../ink.js';
import { registerProp } from '../camblock.js';
import { agave, cedar, rng, turned } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { BRIDGE, CUT, DECKS, FALL, HOLLOW, ROPE, SIZE } from '../../data/zone-thane.js';
import { bridgeLay, gapsOf, highSolids, hoistLay, hutLay, ropeLay, stairLay } from './thane-kit.js';

const PI = Math.PI, HALF = SIZE / 2;
export const picture = m => { Object.assign(m.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); return m; };
const uT = { value: 0 }, tick = m => { m.onBeforeRender = () => { uT.value = performance.now() / 1000 % 3600; }; return m; };
export const plain = g => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); return q; };
/* everything of one colour as one mesh, painted and inked with the arena (world/ink.js bakeArena) */
const mats = new Map();
export function mass(G, list, hex, o = {}){
  if (!list.length) return null; const id = hex + (o.two ? 'd' : ''); if (!mats.has(id)) mats.set(id, new THREE.MeshStandardMaterial({ color: hex, side: o.two ? THREE.DoubleSide : THREE.FrontSide }));
  const m = new THREE.Mesh(mergeGeometries(list.map(plain)), mats.get(id)); m.castShadow = !o.flat; m.receiveShadow = true; Object.assign(m.userData, { noLens: true, noSolid: true, dressed: true, noDetail: true, passThrough: true, noOutline: !!o.flat }); G.add(m); return m;
}
export const lens = (x, y, z, hx, hy, hz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), new THREE.MeshBasicMaterial()); b.position.set(x, y, z); b.userData.lensWall = true; b.updateMatrixWorld(true); registerProp(b); };

/* ---------------- the cedars ---------------- */
/* a TRUNK r wide and h tall, its foot in folds like a skirt */
function trunk(r, h, seed, rows = null, n = 16){
  const R = rng(seed), ph = R() * 6, folds = 5 + (seed % 3), P = [], I = [], prof = rows || [[-0.4, 1.95, 0.32], [r * 0.5, 1.5, 0.24], [r * 1.3, 1.2, 0.15], [r * 2.8, 1.05, 0.07], [h * 0.28, 1, 0.05], [h * 0.55, 0.84, 0.04], [h * 0.8, 0.56, 0.02], [h, 0.2, 0]];
  prof.forEach(([y, k, f], j) => { for (let i = 0; i < n; i++){ const a = i / n * PI * 2, q = r * k * (1 + f * (Math.abs(Math.sin(a * folds / 2 + ph)) * 2 - 1)); P.push(Math.sin(a) * q, y, Math.cos(a) * q); if (j < prof.length - 1){ const b = j * n + i, c = j * n + (i + 1) % n; I.push(b, c, b + n, c, c + n, b + n); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const crownAt = (r, h) => [Math.min(h * 0.62, 5 + r * 3.6), h * 0.4];   // [how wide, where it starts]
const D = new THREE.Object3D(), Cc = new THREE.Color();
/* leaves that take the light from above: dark underneath, gold at the tips of the boughs the sun is on */
function crownMat(sun){
  const M = toonUnique(0xffffff); const was = M.onBeforeCompile, key = M.customProgramCacheKey();
  M.onBeforeCompile = (sh, r) => { was.call(M, sh, r); sh.uniforms.uSun = { value: sun }; sh.vertexShader = 'varying vec3 vLf;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLf = position;'); sh.fragmentShader = 'uniform vec3 uSun; varying vec3 vLf;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float e = length(vLf.xz) / max(0.12, 1.0 - vLf.y * 0.78); diffuseColor.rgb *= 0.62 + 0.5 * smoothstep(0.25, 1.0, e) + 0.12 * vLf.y; diffuseColor.rgb += vec3(0.24, 0.2, 0.04) * smoothstep(0.2, 1.0, dot(normalize(vLf + vec3(0.0, 0.001, 0.0)), uSun)) * smoothstep(0.6, 1.0, e); }'); };
  M.customProgramCacheKey = () => key + 'thane-crown'; return farHaze(M);
}
function forest(G, plan, pal, sun){
  const all = [...DECKS.map((d, i) => ({ x: d.x, z: d.z, r: d.r, h: d.r > 6 ? 150 : 104 + (i * 37 % 26), s: 100 + i * 7 })), ...plan.trees], R = rng(31), low = qualityLevel() === 'low';
  const half = [[], []]; all.forEach((t, i) => half[i % 3 ? 0 : 1].push(trunk(t.r, t.h, t.s, null, t.r > 3.6 ? 20 : 13).translate(t.x, 0, t.z))); mass(G, half[0], pal.bark); mass(G, half[1], pal.barkD);
  for (const t of all){ solids.push({ x: t.x, z: t.z, r: t.r * 1.5, h: t.r * 0.62, matter: 'wood' }, { x: t.x, z: t.z, r: t.r * 1.07, h: t.h * 0.8, matter: 'wood' }); if (!shared.auditBuild) lens(t.x, 40, t.z, t.r * 0.86, 40, t.r * 0.86); }
  if (shared.auditBuild) return;
  // …and past the edge it goes on, out to where the haze has it. North, where the machine has been, it does not
  const far = [], stumps = []; for (let i = 0; i < 6000 && far.length < (low ? 260 : 430); i++){ const a = R() * PI * 2, d = HALF + 8 + R() ** 1.5 * 430, x = Math.sin(a) * d * 1.25, z = Math.cos(a) * d * 1.25; if (Math.max(Math.abs(x), Math.abs(z)) < HALF + 6 || (x > 222 && z > FALL.z0 - 6 && z < FALL.z1 + 6)) continue; const r = 1.6 + R() * 2.6; if (z < -200 && Math.abs(x) < 150 + (-z - 240) * 0.25){ if (stumps.length < 220 && z < -HALF) stumps.push([x, z, r]); continue; } if (far.some(t => Math.hypot(t.x - x, t.z - z) < 11)) continue; far.push({ x, z, r, h: 70 + R() * 50, s: R() * 999 | 0 }); }
  const bk = farHaze(toonUnique(pal.barkD)), m = picture(new THREE.Mesh(mergeGeometries(far.map(t => trunk(t.r, t.h, t.s, [[0, 1.6, 0.2], [t.r * 2, 1.06, 0], [t.h * 0.9, 0.4, 0]], 7).translate(t.x, 0, t.z))), bk)); m.name = 'thane-far'; G.add(m);
  const st = picture(new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.25, 1, 9).translate(0, 0.5, 0), farHaze(toonUnique(pal.heartD)), stumps.length)); stumps.forEach(([x, z, r], i) => { D.position.set(x, 0, z); D.rotation.set(0, 0, 0); D.scale.set(r, 1.4, r); D.updateMatrix(); st.setMatrixAt(i, D.matrix); }); st.frustumCulled = false; G.add(st);
  { const w = (z) => 130 + (-z - HALF) * 0.3, P = []; for (let z = -HALF; z > -760; z -= 40) P.push(-w(z), 0, z, w(z), 0, z, -w(z - 40), 0, z - 40, w(z), 0, z, w(z - 40), 0, z - 40, -w(z - 40), 0, z - 40); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const e = picture(new THREE.Mesh(g, farHaze(toonUnique(pal.bank)))); e.position.y = 0.06; e.name = 'thane-road'; G.add(e); }   // the road the machine has made: bare earth, as far as you can see
  const M = crownMat(sun), tone = [pal.leaf, pal.leafD, pal.leafL, pal.leaf]; [[all, low ? 5 : 8, 3], [far, 4, 5]].forEach(([l, tiers, seed], k) => { for (let v = 0; v < 2; v++){ const mine = l.filter((_, i) => i % 2 === v), I = picture(new THREE.InstancedMesh(plain(cedar(1, 1, seed + v * 8, tiers)), M, mine.length)); mine.forEach((t, i) => { const [w, y0] = crownAt(t.r, t.h); D.position.set(t.x, y0, t.z); D.rotation.set(0, t.s, 0); D.scale.set(w, t.h * 1.06 - y0, w); D.updateMatrix(); I.setMatrixAt(i, D.matrix); I.setColorAt(i, Cc.setHex(tone[t.s % 4]).multiplyScalar(0.9 + (t.s % 7) * 0.03)); }); I.frustumCulled = false; I.name = 'thane-crowns' + k; G.add(I); } });
}

/* ---------------- the high road ---------------- */
function highRoad(G, pal){
  const wood = [], dark = [], rope = [], thatch = [], glow = [], lamps = [], B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cord = (a, b, w = 0.07) => rope.push(bar(a, b, w)), near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const lamp = (x, y, z, k = 1) => { glow.push(turned([[0.02, 0.44], [0.2, 0.3], [0.24, 0.1], [0.16, -0.1], [0.02, -0.14]], 7).scale(k, k, k).translate(x, y, z)); lamps.push([x, y + 0.1, z, k]); };
  for (const d of DECKS){
    const gaps = gapsOf(d), at = (a, r, y) => [d.x + Math.sin(a) * r, y, d.z + Math.cos(a) * r], turn = (d.x * 13 + d.z * 7) % 3, n = Math.round(d.R * 2 / 0.86);
    for (let i = 0; i < n; i++){ const u = -d.R + (i + 0.5) * 2 * d.R / n, l = Math.sqrt(Math.max(0, d.R * d.R - u * u)) - 0.05; if (l > 0.4) (i % 5 ? wood : dark).push(B(l * 2, 0.16, 2 * d.R / n - 0.05, 0, -0.1 - (i % 3) * 0.012, u).rotateY(turn).translate(d.x, d.y, d.z)); }
    const ribs = Math.round(d.R); for (let i = 0; i < ribs; i++){ const a = i / ribs * PI * 2 + 0.2; dark.push(bar(at(a, d.r * 0.9, d.y - 0.35), at(a, d.R - 0.1, d.y - 0.35), 0.34), bar(at(a, d.r * 0.96, d.y - 1.4 - d.R * 0.42), at(a, d.R * 0.82, d.y - 0.5), 0.4)); }
    for (const [y, r] of [[d.y - 1.5 - d.R * 0.42, d.r * 1.03], [d.y + 0.4, d.r * 1.02], [d.y + 4.4, d.r * 1.01]]) rope.push(new THREE.TorusGeometry(r, 0.16, 5, 26).rotateX(PI / 2).translate(d.x, y, d.z));   // (it is all tied on: there is not a nail in her)
    const posts = Math.round(d.R * 2 * PI / 2.3); let was = null; for (let i = 0; i <= posts; i++){ const a = i / posts * PI * 2, r = d.R - 0.16, open = gaps.some(([g, w]) => near(g, a) < w); if (open){ was = null; continue; } const p = at(a, r, d.y); if (i < posts) dark.push(B(0.14, 1.2, 0.14, p[0], p[1] + 0.55, p[2])); if (was) for (const y of [0.52, 1.08]){ const q = [(was[0] + p[0]) / 2, d.y + y - 0.09, (was[2] + p[2]) / 2]; cord([was[0], d.y + y, was[2]], q); cord(q, [p[0], d.y + y, p[2]]); } was = p; }
    for (const [g, w] of gaps) for (const s of [-1, 1]){ const p = at(g + s * (w + 0.02), d.R - 0.2, d.y); dark.push(B(0.24, 2.7, 0.24, p[0], p[1] + 1.35, p[2])); if (s > 0) lamp(p[0], p[1] + 2.75, p[2]); }
  }
  for (const b of bridgeLay){
    const n = b.slabs.length, yaw = Math.atan2(b.ux, b.uz), sx = b.uz, sz = -b.ux, w = BRIDGE.w * 0.92, side = (i, s, y) => { const [x, h, z] = b.slabs[i]; return [x + sx * s * w, h + y, z + sz * s * w]; };
    b.slabs.forEach(([x, y, z], i) => { const q = b.slabs[Math.min(n - 1, i + 1)], p = b.slabs[Math.max(0, i - 1)], tilt = Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])); (i % 4 ? wood : dark).push(new THREE.BoxGeometry(w * 2.06, 0.11, BRIDGE.step * 0.78).rotateX(-tilt).rotateZ(Math.sin(i * 2.7) * 0.02).rotateY(yaw).translate(x, y - 0.06, z)); });
    for (const s of [-1, 1]) for (let i = 2; i < n; i += 2){ const a = i - 2; cord(side(a, s, 1.12), side(i, s, 1.12), 0.09); cord(side(a, s, -0.1), side(i, s, -0.1), 0.1); cord(side(i, s, -0.1), side(i, s, 1.12), 0.045); if (i % 4 === 0) cord(side(a, s, -0.1), side(i, s, 1.12), 0.04); if (i % 12 === 0 && s === (i % 24 ? 1 : -1)) lamp(...side(i, s, 0.72), 0.8); }
  }
  for (const { d, steps } of stairLay) steps.forEach(([x, y, z, a, r], i) => { wood.push(B(2.3, 0.13, 1.16, 0, 0, 0).rotateY(a + PI / 2 - PI / 2).translate(x, y - 0.07, z)); const s = Math.sin(a), c = Math.cos(a); if (i % 2 === 0){ dark.push(bar([d.x + s * d.r * (y < d.r * 2 ? 1.05 : 0.95), y - 0.25, d.z + c * d.r * (y < d.r * 2 ? 1.05 : 0.95)], [x + s * 0.9, y - 0.22, z + c * 0.9], 0.2)); if (r > d.r * 2) dark.push(bar([d.x + s * d.r * 0.95, y - 2.8, d.z + c * d.r * 0.95], [x, y - 0.3, z], 0.16)); }
    if (i % 3 === 0){ dark.push(B(0.12, 1.2, 0.12, x + s * 1.1, y + 0.55, z + c * 1.1)); const q = steps[i + 3]; if (q) cord([x + s * 1.1, y + 1.1, z + c * 1.1], [q[0] + Math.sin(q[3]) * 1.1, q[1] + 1.1, q[2] + Math.cos(q[3]) * 1.1], 0.08); } if (i % 14 === 6) lamp(x + s * 1.1, y + 1.3, z + c * 1.1, 0.8); });
  for (const h of hoistLay){ const { d, a, foot: [x, z] } = h, s = Math.sin(a), c = Math.cos(a), px = d.x + s * (d.R - 0.9), pz = d.z + c * (d.R - 0.9), t = d.y + 3.5; for (const k of [-1, 1]) dark.push(bar([px + c * k, d.y, pz - s * k], [px + c * k * 0.3, t, pz - s * k * 0.3], 0.2)); dark.push(bar([px - s * 0.6, t - 0.1, pz - c * 0.6], [x + s * 0.5, t, z + c * 0.5], 0.26)); cord([x, t, z], [x, 0.95, z], 0.1); rope.push(new THREE.TorusGeometry(0.3, 0.06, 5, 12).translate(x, 0.68, z)); dark.push(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 10).rotateZ(PI / 2).rotateY(-a).translate(x, t - 0.2, z)); dark.push(new THREE.DodecahedronGeometry(0.62, 0).translate(px + s * 1.2 + c * 0.9, d.y + 1.2, pz + c * 1.2 - s * 0.9)); cord([px + s * 1.2 + c * 0.9, d.y + 1.7, pz + c * 1.2 - s * 0.9], [px + s * 1.2 + c * 0.6, t, pz + c * 1.2 - s * 0.6], 0.08); lamp(x, 1.5, z, 0.8); }
  const v = new THREE.Vector3(), w = new THREE.Vector3(); for (const r of ropeLay){ const n = Math.round(r.len / 4); for (let i = 0; i < n; i++){ r.at(i / n, v); r.at((i + 1) / n, w); cord(v.toArray(), w.toArray(), 0.12); } for (const [p, d, k] of [[r.A, r.a, 1], [r.B, r.b, -1]]){ for (const s of [-1, 1]) dark.push(bar([p[0] + r.uz * s * 0.9 - r.ux * k * 0.4, d.y, p[2] - r.ux * s * 0.9 - r.uz * k * 0.4], [p[0], d.y + ROPE.over + 0.4, p[2]], 0.24)); lamp(p[0] - r.ux * k * 0.2, d.y + ROPE.over + 0.5, p[2] - r.uz * k * 0.2, 0.9); } }
  for (const h of hutLay){ const { r, d } = h, y = d.y, T = g => g.rotateY(h.a + PI).translate(h.x, y, h.z); wood.push(T(turned([[r * 0.96, 0], [r, h.h * 0.5], [r * 0.94, h.h]], 12))); thatch.push(T(turned([[r * 0.9, h.h + 0.02], [r * 1.2, h.h - 0.12], [r * 1.18, h.h + 0.14], [r * 0.7, h.h + r * 0.62], [r * 0.16, h.h + r * 1.15], [0, h.h + r * 1.3]], 12))); for (let i = 0; i < 8; i++) dark.push(T(B(0.16, h.h, 0.16, Math.sin(i * PI / 4 + 0.4) * r, h.h / 2, Math.cos(i * PI / 4 + 0.4) * r))); dark.push(T(B(1.2, 1.95, 0.18, 0, 0.97, r * 0.97))); for (const s of [-1, 1]) glow.push(T(B(0.6, 0.6, 0.1, 0, 0, r * 0.985).rotateY(s * 0.95).translate(0, h.h * 0.62, 0))); lamps.push([h.x + Math.sin(h.a + PI) * (r + 0.3), y + 1.5, h.z + Math.cos(h.a + PI) * (r + 0.3), 1.6]); }
  mass(G, wood, pal.wood); mass(G, dark, pal.woodD); mass(G, rope, pal.rope, { flat: true }); mass(G, thatch, pal.thatch);
  if (shared.auditBuild) return; for (const h of hutLay){ lens(h.x, h.d.y + h.h + 0.5, h.z, h.r * 1.2, 0.66, h.r * 1.2); lens(h.x, h.d.y + h.h * 0.8, h.z, h.r * 0.98, h.h * 0.8, h.r * 0.98); }
  const lit = picture(new THREE.Mesh(mergeGeometries(glow.map(plain)), farHaze(new THREE.MeshBasicMaterial({ color: 0xffcf80, toneMapped: false })))); lit.name = 'thane-lamps'; G.add(lit); halos(G, lamps, 0xffb050, 1.5, 0.5);
}
/* soft rounds of light that always face you: [x, y, z, size] */
/* more: { uniforms, head, k }: something else each one's brightness hangs on, by where it is (aAt) */
export function halos(G, list, hex, size, amt, more = {}){
  const at = new Float32Array(list.length * 4); list.forEach((l, i) => at.set(l, i * 4)); const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); q.instanceCount = list.length;
  const m = picture(new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uC: { value: new THREE.Color(hex) }, uS: { value: size }, uA: { value: amt }, ...more.uniforms }, vertexShader: (more.head || '') + 'uniform float uS; attribute vec4 aAt; varying vec2 vP; varying float vK; void main(){ vP = position.xy; vec4 c = modelViewMatrix * vec4(aAt.xyz, 1.0); vK = smoothstep(1.5, 7.0, -c.z) * (1.0 - smoothstep(160.0, 300.0, -c.z))' + (more.k ? ' * ' + more.k : '') + '; c.xy += position.xy * uS * aAt.w * (1.0 - c.z * 0.006); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vP; varying float vK; void main(){ float r = 1.0 - min(1.0, length(vP)); gl_FragColor = vec4(uC * (r * r * uA + pow(r, 8.0) * uA) * vK, 1.0); }' }))); m.frustumCulled = false; m.renderOrder = 4; G.add(m); return m;
}

/* ---------------- the hollow giant ---------------- */
function hollowLog(G, pal){
  const { x, z, r, in: q, len } = HOLLOW, n = 22, a0 = -0.42, a1 = PI + 0.42, ring = (k, w, y0 = 0.32) => { const P = []; for (let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; P.push([Math.cos(a) * k * (1 + Math.sin(i * 2.3 + w) * 0.02), Math.sin(a) * k + k * y0]); } return P; };
  const shell = (k0, k1, l, flip) => { const P = [], I = [], m = 7; for (let j = 0; j <= m; j++){ const u = j / m, k = k0 + (k1 - k0) * u; for (const [a, b] of ring(k, j)) P.push(a, b, -l / 2 + l * u); if (j < m) for (let i = 0; i < n; i++){ const s = j * (n + 1) + i; I.push(...(flip ? [s, s + 1, s + n + 1, s + 1, s + n + 2, s + n + 1] : [s, s + n + 1, s + 1, s + 1, s + n + 1, s + n + 2])); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g.translate(x, 0, z); };
  mass(G, [shell(r * 1.04, r, len, true)], pal.bark, { two: true }); mass(G, [shell(q, q * 0.98, len, false)], pal.barkD, { two: true });
  const face = []; for (const s of [-1, 1]){ const o = ring(s < 0 ? r * 1.04 : r, s < 0 ? 0 : 7), i = ring(s < 0 ? q : q * 0.98, s < 0 ? 0 : 7), P = []; for (let k = 0; k < n; k++){ const a = o[k], b = o[k + 1], c = i[k], d = i[k + 1], zz = s * len / 2; P.push(...a, zz, ...b, zz, ...c, zz, ...b, zz, ...d, zz, ...c, zz); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); face.push(g.translate(x, 0, z)); } mass(G, face, pal.heart, { two: true });
  const moss = [], fern = [], R = rng(6); for (let i = 0; i < 9; i++) moss.push(new THREE.SphereGeometry(1, 8, 4, 0, PI * 2, 0, 1.3).scale(1.6 + R() * 2, 0.5, 2 + R() * 3).translate(x + (R() - 0.5) * 6, r * 1.27 + 0.1 - Math.abs(R() - 0.5), z + (R() - 0.5) * len * 0.86)); for (let i = 0; i < 22; i++){ const u = (R() - 0.5) * 7; fern.push(agave(0.9 + R() * 0.6, i + 3, 8).translate(x + u, r * 1.3 - u * u * 0.09, z + (R() - 0.5) * len * 0.94)); } mass(G, moss, pal.moss); mass(G, fern, pal.fern, { flat: true, two: true });
  if (!shared.auditBuild) for (const s of [-1, 1]) lens(x + s * (q + 0.95), 4, z, 0.8, 5, len / 2); if (!shared.auditBuild) lens(x, r * 1.52, z, r * 0.8, 0.9, len / 2);
}

/* ---------------- the cliff, the fall and what is behind it ---------------- */
const cliffH = z => { const e = Math.min(1, Math.min(z - FALL.z0, FALL.z1 - z) / 46); return FALL.h * (0.42 + 0.58 * Math.sqrt(Math.max(0, e))) + Math.sin(z * 0.21) * 2.2 + Math.sin(z * 0.53) * 1.2; };
function cliff(G, pal){
  const F = FALL, c = F.cave, x0 = F.x, P = [], T = [], dz = 2.6, dy = 3.75, wob = (z, y) => { const led = ((y / 15) % 1), f = Math.sin(z * 0.21 + Math.floor(y / 15) * 0.5 + Math.sin(z * 0.07) * 2), n = f * (1.9 + 0.6 * Math.sin(z * 0.13)) + Math.sin(z * 0.9 + y * 0.31) * 0.25; return n * (Math.abs(z - F.z) < 11 ? 0.35 : 1) + Math.floor(y / 15) * 2.2 - (led < 0.24 ? 1.6 : 0); };
  const pt = (z, k) => { const h = cliffH(z), y = Math.min(h, k * dy); return [x0 + wob(z, y), y - (k ? 0 : 0.4), z]; };
  for (let z = F.z0; z < F.z1 - 0.1; z += dz) for (let k = 0; k * dy < Math.max(cliffH(z), cliffH(z + dz)); k++){ if (Math.abs(z + dz / 2 - F.z) < c.hz + 0.2 && (k + 1) * dy <= c.h + 0.6) continue; const a = pt(z, k), b = pt(z + dz, k), d = pt(z, k + 1), e = pt(z + dz, k + 1); P.push(...a, ...b, ...d, ...b, ...e, ...d); }
  for (let z = F.z0; z < F.z1 - 0.1; z += dz){ const a = pt(z, 99), b = pt(z + dz, 99); T.push(...a, ...b, a[0] + 90, a[1] + 6, z, ...b, b[0] + 90, b[1] + 6, z + dz, a[0] + 90, a[1] + 6, z); }
  const tri = l => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); return g; }, B = (hx, h, hz, x, y, z) => new THREE.BoxGeometry(hx * 2, h, hz * 2).translate(x, y + h / 2, z), mid = x0 + c.depth / 2;
  mass(G, [tri(P)], pal.rock, { two: true }); mass(G, [tri(T)], pal.moss, { two: true, flat: true });
  mass(G, [B(c.depth / 2 + 1, c.h + 3, 0.7, mid, -0.2, F.z - c.hz - 0.6), B(c.depth / 2 + 1, c.h + 3, 0.7, mid, -0.2, F.z + c.hz + 0.6), B(0.7, c.h + 3, c.hz + 1.2, x0 + c.depth + 0.7, -0.2, F.z), B(c.depth / 2 + 1, 1.2, c.hz + 1.2, mid, c.h, F.z)], pal.rockD);
  // the drawings on the back wall: every beast there is, biggest first
  const ink = [], X = x0 + c.depth - 0.03, R = rng(4), beast = (z, y, k) => { ink.push(new THREE.CircleGeometry(k, 9).scale(1.5, 0.8, 1).rotateY(-PI / 2).translate(X, y, z)); ink.push(new THREE.CircleGeometry(k * 0.45, 7).rotateY(-PI / 2).translate(X, y + k * 0.55, z + k * 1.6)); for (const o of [-1.1, -0.6, 0.6, 1.1]) ink.push(new THREE.PlaneGeometry(k * 0.2, k * 1.1).rotateY(-PI / 2).translate(X, y - k * 0.9, z + o * k)); for (const o of [0.2, 0.7]) ink.push(new THREE.PlaneGeometry(k * 0.1, k * 0.9).rotateZ(o - 0.4).rotateY(-PI / 2).translate(X, y + k * 1.2, z + k * (1.5 + o * 0.4))); };
  [[-3.4, 4.8, 1.1], [1.4, 5.1, 0.85], [-3.7, 2.4, 0.62], [-0.4, 2.7, 0.5], [2, 2.6, 0.4], [3.8, 2.3, 0.28]].forEach(([dz2, y, k]) => beast(F.z + dz2, y, k)); for (let i = 0; i < 9; i++) ink.push(new THREE.PlaneGeometry(0.05, 0.24 + R() * 0.08).rotateY(-PI / 2).translate(X, 1.4, F.z + 3 + i * 0.22)); mass(G, ink, pal.red, { flat: true });
  for (const [a, b] of [[F.z0, F.z - c.hz], [F.z + c.hz, F.z1]]) solids.push({ x: x0 + 15.2, z: (a + b) / 2, hx: 15, hz: (b - a) / 2, h: 40, box: true, matter: 'stone' }); solids.push({ x: x0 + c.depth + 5, z: F.z, hx: 5, hz: c.hz, h: 40, box: true, matter: 'stone' }, { x: x0 + 8, z: F.z, hx: 8, hz: c.hz + 1, y0: c.h, h: 40, box: true, matter: 'stone' });
  if (shared.auditBuild) return; lens(x0 + 16, 30, (F.z0 + F.z - c.hz) / 2, 14.6, 30, (F.z - c.hz - F.z0) / 2); lens(x0 + 16, 30, (F.z1 + F.z + c.hz) / 2, 14.6, 30, (F.z1 - F.z - c.hz) / 2); lens(x0 + 16, 34, F.z, 14.6, 25, c.hz);
  // the fall: a sheet that comes over the lip, leans out and breaks up on the way down
  const h = cliffH(F.z) + 0.6, n = 26, V = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++){ const u = i / n, k = j / 8 - 0.5; V.push(x0 + 5.2 - 9.4 * Math.sqrt(Math.min(1, u * 1.6)) - 0.6 * Math.cos(k * 9), h * (1 - u * u * 0.15 - u * 0.85), F.z + k * F.w * (1 + u * 0.16)); U.push(j / 8, u); if (i < n && j < 8){ const s = i * 9 + j; I.push(s, s + 9, s + 1, s + 1, s + 9, s + 10); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const NS = 'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }\n';
  const sheet = tick(picture(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: { uT, uA: { value: new THREE.Color(pal.fall) }, uB: { value: new THREE.Color(pal.water) } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT; uniform vec3 uA, uB; varying vec2 vU;\n' + NS + 'void main(){ float s = ns(vec2(vU.x * 26.0, vU.y * 7.0 - uT * 2.1)) * 0.6 + ns(vec2(vU.x * 61.0, vU.y * 15.0 - uT * 3.6)) * 0.4, e = smoothstep(0.0, 0.1, vU.x) * smoothstep(1.0, 0.9, vU.x), a = smoothstep(0.24, 0.62, s + 0.3 * (1.0 - vU.y)) * e; vec3 c = mix(uB, uA, smoothstep(0.3, 0.72, s)); gl_FragColor = vec4(c * 1.04, (0.34 + a * 0.6) * e); }' })))); sheet.name = 'thane-fall'; sheet.renderOrder = 2; G.add(sheet);
  const mist = []; for (let i = 0; i < 26; i++) mist.push([x0 - 5 - R() * 9, 0.5 + R() * R() * 13, F.z + (R() - 0.5) * 22, 2 + R() * 2.4]); halos(G, mist, 0xdcf0ea, 1.3, 0.06);
}

/* ---------------- the light, the low growth ---------------- */
function bars(G, plan, dir){
  const R = rng(91), low = qualityLevel() === 'low', n = low ? 46 : 110, s = dir.clone().normalize(), list = [], pools = shared.groundPools ||= []; for (let i = 0; i < 9000 && list.length < n; i++){ const x = (R() * 2 - 1) * 230, z = (R() * 2 - 1) * 230; if (list.some(l => Math.hypot(l[0] - x, l[2] - z) < 14) || plan.trees.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 3) || DECKS.some(d => Math.hypot(d.x - x, d.z - z) < d.R + 3) || (z < CUT.z1 && Math.abs(x) < 120)) continue; const w = 2 + R() * 4; list.push([x, w, z, R()]); pools.push({ x, z, r: w * 1.7 + 1.4, color: 0xffe08c, a: 0.34 }); }
  const at = new Float32Array(list.length * 4); list.forEach((l, i) => at.set(l, i * 4)); const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); q.instanceCount = list.length;
  const m = tick(picture(new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uT, uS: { value: s }, uC: { value: new THREE.Color(0xffd88c) } }, vertexShader: 'uniform vec3 uS; attribute vec4 aAt; varying vec2 vP; varying float vK, vR; void main(){ vP = position.xy; vR = aAt.w; vec3 f = vec3(aAt.x, 0.0, aAt.z), c = f + uS * position.y * 66.0, side = normalize(cross(uS, cameraPosition - f - uS * 20.0)); vec3 p = c + side * position.x * aAt.y * (1.0 - 0.35 * position.y); float d = distance(cameraPosition.xz, f.xz); vK = smoothstep(5.0, 22.0, d) * (1.0 - smoothstep(120.0, 230.0, d)) * (0.55 + 0.45 * max(0.0, dot(normalize(f + uS * 20.0 - cameraPosition), uS))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vP; varying float vK, vR; void main(){ float e = 1.0 - vP.x * vP.x, st = 0.7 + 0.3 * sin(vP.x * 9.0 + vR * 40.0 + sin(uT * 0.22 + vR * 9.0) * 1.4); gl_FragColor = vec4(uC * e * e * st * (1.0 - vP.y * 0.75) * smoothstep(0.0, 0.06, vP.y) * vK * 0.2, 1.0); }' })))); m.frustumCulled = false; m.name = 'thane-light'; m.renderOrder = 3; G.add(m);
}
function growth(G, plan, pal){
  const low = qualityLevel() === 'low', geo = [agave(1, 5, 9), agave(1, 12, 7)].map(plain), F = toonUnique(0xffffff); F.side = THREE.DoubleSide; const cells = new Map(), col = [pal.fern, pal.leafL, pal.moss, pal.leaf];
  plan.ferns.forEach((f, i) => { if (low && i % 2) return; const k = Math.floor((f[0] + 240) / 120) + '|' + Math.floor((f[1] + 240) / 120); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(f); });
  let n = 0; for (const l of cells.values()){ const I = picture(new THREE.InstancedMesh(twin(geo[n++ % 2]), F, l.length)); l.forEach(([x, z, s, a], i) => { D.position.set(x, 0, z); D.rotation.set(0, a, 0); D.scale.set(s, s * 1.15, s); D.updateMatrix(); I.setMatrixAt(i, D.matrix); I.setColorAt(i, Cc.setHex(col[i % 4]).multiplyScalar(0.8 + (i % 5) * 0.07)); }); I.computeBoundingSphere(); I.receiveShadow = true; I.name = 'thane-ferns'; G.add(I); }
  const cap = plain(mergeGeometries([turned([[0.02, 1], [0.34, 0.86], [0.5, 0.6], [0.44, 0.56], [0.06, 0.62]], 8), new THREE.CylinderGeometry(0.06, 0.1, 0.62, 5).translate(0, 0.31, 0)].map(plain))), I = picture(new THREE.InstancedMesh(cap, new THREE.MeshBasicMaterial({ color: pal.glow, toneMapped: false }), plan.caps.length)); plan.caps.forEach(([x, z, s], i) => { D.position.set(x, 0, z); D.rotation.set(0, i, 0); D.scale.setScalar(s); D.updateMatrix(); I.setMatrixAt(i, D.matrix); I.setColorAt(i, Cc.setHex(0xffffff).multiplyScalar(0.55 + (i % 4) * 0.15)); }); I.computeBoundingSphere(); I.name = 'thane-caps'; G.add(I);
  halos(G, plan.caps.map(([x, z, s]) => [x, s * 0.7, z, s]), pal.glow, 2, 0.3); for (let i = 0; i < plan.caps.length; i += 4) (shared.groundPools ||= []).push({ x: plan.caps[i][0], z: plan.caps[i][1], r: 4.4, color: pal.glow, a: 0.26 });
}

export function buildThaneSets(L, plan){
  const G = shared.arenaGroup, pal = L.pal, dir = new THREE.Vector3(...(L.light ? L.light.dir : [0, 1, 0])); for (const s of highSolids()) solids.push(s);
  mats.clear(); forest(G, plan, pal, dir.clone().normalize()); highRoad(G, pal); hollowLog(G, pal); cliff(G, pal);
  if (shared.auditBuild) return; bars(G, plan, dir); growth(G, plan, pal);
}
