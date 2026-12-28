// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT KESH PUTS DOWN WHOLE (world/zone-stream.js SETS): once, with the arena, never dropped.
     · THE ROCK (kesh-walls.js) and THE SEA past the beach;
     · THE SPIRE: the Marshal's, a hundred and twenty eight metres of it, every light out. The same tower as the relay's (arenas/relay-look.js),
       at the size it was always meant to be, a fin gone and one of its rings come down round its foot;
     · THE THOUSAND FIRES: one draw for the flames and one for their glow, down among the tents and up every ledge round the bowl;
     · the old gunships in the motor pool, which are too good a model to draw twice (world/craft). */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { waterM } from '../arenas/hub-kit.js';
import { craftMesh } from '../craft/index.js';
import { turned, rng } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { BOWL, SPIRE, rockIn } from '../../data/zone-kesh.js';
import { buildKeshWalls, keshSolids, rockY } from './kesh-walls.js';

const PI = Math.PI;
const picture = m => { Object.assign(m.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); return m; };
const tick = m => { m.onBeforeRender = () => { (m.material.userData.water || m.material.userData.fire).uT.value = performance.now() / 1000 % 3600; }; return m; };

/* where they all burn: [x, y, z, size], the ones you can sit at first */
let fires = null;
export function keshFires(pieces){
  if (fires) return fires;
  const R = rng(5011), out = pieces.filter(p => p.t === 'campfire' && !p.cold).map(p => [p.x, 0.18, p.z, 1]);
  // up the ledges, thick round the bowl and thinner the further down the canyons
  for (let i = 0; i < 90000 && out.length < 1000; i++){
    const x = (R() * 2 - 1) * 200, z = -190 + R() * 340, d = rockIn(x, z); if (!((d > 2.2 && d < 4) || (d > 7.4 && d < 10.2) || (d > 14.5 && d < 19))) continue;
    const q = Math.hypot((x - BOWL.x) / BOWL.a, (z - BOWL.z) / BOWL.b); if (R() > (q < 1.5 ? 1 : 0.1) || (x > 118 && z > -60 && z < 36)) continue;   // (the cliff houses keep their own ledges)
    if (out.some(([a, , b]) => (a - x) ** 2 + (b - z) ** 2 < 7)) continue; out.push([x, rockY(x, z) + 0.12, z, 0.8 + R() * 0.5]);
  }
  return fires = out;
}
const FIRE = `uniform float uT; attribute vec4 aFire;\nfloat flick(float s){ return 1.0 + sin(uT * (7.0 + fract(s * 7.31) * 5.0) + s * 40.0) * 0.12 + sin(uT * 19.0 + s * 90.0) * 0.07; }\n`;
function fireMats(){
  const uT = { value: 0 }, F = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false, fog: false }); F.userData.fire = { uT };
  F.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = FIRE + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  { float k = flick(aFire.w), up = max(0.0, position.y); transformed.y *= k; transformed.x += sin(uT * 5.0 + aFire.w * 60.0 + up * 3.0) * up * up * 0.16; }'); };
  F.customProgramCacheKey = () => 'kesh-fire';
  // the glow: a soft round that always faces you, never smaller than a couple of pixels, so the far ones are still there
  const H = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT },
    vertexShader: FIRE + 'varying vec2 vP; varying float vK; void main(){ vP = position.xy; vec4 c = viewMatrix * vec4(aFire.xyz + vec3(0.0, 0.55, 0.0), 1.0); float d = -c.z; vK = flick(aFire.w) * smoothstep(2.0, 9.0, d); c.xy += position.xy * (1.5 + d * 0.008); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'varying vec2 vP; varying float vK; void main(){ float r = 1.0 - min(1.0, length(vP)); gl_FragColor = vec4(vec3(1.0, 0.46, 0.14) * (r * r * 0.5 + pow(r, 9.0) * 1.2) * vK, 1.0); }' }); H.userData.fire = { uT };
  return [F, H];
}
// a flame of few faces: there are a thousand of them, and most are a spark on a far ledge
const ember = (r, h, n) => new THREE.LatheGeometry([[0, 0], [0.8, 0.12], [1, 0.3], [0.62, 0.58], [0.24, 0.82], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), n);
function layFires(G, list){
  const n = list.length, D = new THREE.Object3D(), geo = mergeGeometries([ember(0.34, 1.25, 7), ember(0.18, 0.72, 5).rotateY(1).translate(0.16, 0, 0.1)]), at = new Float32Array(n * 4), [F, H] = fireMats(), R = rng(3);
  list.forEach(([x, y, z], i) => at.set([x, y, z, R()], i * 4)); geo.setAttribute('aFire', new THREE.InstancedBufferAttribute(at, 4));
  const m = tick(picture(new THREE.InstancedMesh(geo, F, n))); list.forEach(([x, y, z, k], i) => { D.position.set(x, y, z); D.rotation.y = i * 2.4; D.scale.setScalar(k); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.frustumCulled = false; m.name = 'kesh-fires'; G.add(m);
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aFire', new THREE.InstancedBufferAttribute(at, 4)); q.instanceCount = n;
  const g = tick(picture(new THREE.Mesh(q, H))); g.frustumCulled = false; g.renderOrder = 3; g.name = 'kesh-glow'; G.add(g);
  // on the floor their light is painted into the ground (world/remodel.js reads shared.groundPools); on the ledges it falls on the tents beside them
  const pools = shared.groundPools = shared.groundPools || []; for (const [x, y, z] of list) if (y < 1) pools.push({ x, z, r: 6.2, color: 0xff8a3a, a: 0.42 });
  // the tents up there: one shape, one draw
  const T = 1.5, tent = new THREE.BufferGeometry(), v = [[-T, 0, -2], [T, 0, -2], [0, 2.1, -2], [-T, 0, 2], [T, 0, 2], [0, 2.1, 2]], tri = [[0, 2, 1], [3, 4, 5], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4]]; tent.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap(t => t.flatMap(i => v[i])), 3)); tent.computeVertexNormals();
  const up = list.filter(f => f[1] > 1), low = qualityLevel() === 'low', every = low ? 3 : 1, spots = []; up.forEach(([x, , z], i) => { if (i % every) return; const a = R() * 6.28; for (let k = 0; k < 8; k++){ const b = a + k * 0.8, tx = x + Math.sin(b) * 2.9, tz = z + Math.cos(b) * 2.9, d = rockIn(tx, tz); if ((d > 2 && d < 4.2) || (d > 7.6 && d < 10.2) || d > 14.6){ spots.push([tx, rockY(tx, tz) - 0.1, tz, b + PI]); break; } } });
  const c = new THREE.Color(), t = picture(new THREE.InstancedMesh(tent, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x4a2c20 }), spots.length)); spots.forEach(([x, y, z, a], i) => { D.position.set(x, y, z); D.rotation.y = a; D.scale.setScalar(0.92); D.updateMatrix(); t.setMatrixAt(i, D.matrix); t.setColorAt(i, c.setHex(i % 3 ? 0xb8a68c : 0x9a8468)); }); t.frustumCulled = false; t.name = 'kesh-ledge-tents'; G.add(t);
}

function spire(G, pal){
  const M = c => new THREE.MeshStandardMaterial({ color: c }), hull = [], dark = [], dead = [], { x, z, h } = SPIRE, u = h / 32, R = rng(77);
  hull.push(turned([[2.3, -0.2], [2.3, 1], [1.9, 1.6], [1.65, 4], [1.4, 10], [1.15, 18], [0.8, 25], [0.42, 30], [0.12, 32]], 14));
  for (let k = 0; k < 4; k++){
    const a = k * PI / 2 + PI / 4, gone = k === 1, s = new THREE.Shape(); s.moveTo(1.4, 0); s.lineTo(3.7, 0); s.lineTo(3.5, 1.6);
    if (gone){ s.lineTo(3.15, 4.4); s.lineTo(2.5, 4.1); s.lineTo(2.3, 5.4); s.lineTo(1.5, 5); } else { s.lineTo(2.3, 9); s.lineTo(1.5, 20); s.lineTo(1.0, 20.4); } s.closePath();
    hull.push(new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: false }).translate(0, 0, -0.22).rotateY(a));
    if (!gone) dark.push(bar([Math.cos(a) * 3.62, 1.2, -Math.sin(a) * 3.62], [Math.cos(a) * 2.34, 9, -Math.sin(a) * 2.34], 0.12), bar([Math.cos(a) * 2.34, 9, -Math.sin(a) * 2.34], [Math.cos(a) * 1.5, 20, -Math.sin(a) * 1.5], 0.1));
  }
  for (const [y, r] of [[7, 2.5], [13, 2.0], [18.4, 1.7]]) dark.push(new THREE.TorusGeometry(r, 0.16, 6, 22).rotateX(PI / 2).translate(0, y, 0));
  for (let y = 2.4; y < 27; y += 1.9) dead.push(new THREE.CylinderGeometry(1.75 - y * 0.038, 1.78 - y * 0.038, 0.16, 14, 1, true).translate(0, y, 0));
  for (let k = 0; k < 8; k++){ const a = k / 8 * PI * 2; dark.push(bar([Math.cos(a) * 0.55, 27.4, Math.sin(a) * 0.55], [Math.cos(a) * 1.6, 29.6 - (k % 3) * 0.7, Math.sin(a) * 1.6], 0.13)); }
  const put = (l, c, k = u, px = x, pz = z) => { const m = new THREE.Mesh(mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); return q; })), M(c)); m.scale.setScalar(k); m.position.set(px, 0, pz); m.castShadow = m.receiveShadow = true; Object.assign(m.userData, { noLens: true, noSolid: true, noDetail: true, dressed: true, passThrough: true }); G.add(m); return m; };
  put(hull, pal.spire); put(dark, pal.spireD); put(dead, pal.recess);
  solids.push({ x, z, r: 2.3 * u, h: h * 0.8 }); for (let k = 0; k < 4; k++){ const a = k * PI / 2 + PI / 4; for (const d of [2.5, 3.2]) solids.push({ x: x + Math.cos(a) * d * u, z: z - Math.sin(a) * d * u, r: 0.42 * u, h: d > 3 ? 6 * u : 4 * u }); }
  // the ring that came down: it lies across the beach on its edge, and you walk through it. And the fin, in two pieces
  const ring = put([new THREE.TorusGeometry(2.2, 0.17, 7, 30)], pal.spireD, u, x - 27, z - 5); ring.position.y = 6.6; ring.rotation.set(0.24, 0.9, 0);
  for (const s of [-1, 1]){ const px = x - 27 + Math.cos(0.9) * s * 3.6, pz = z - 5 - Math.sin(0.9) * s * 3.6; solids.push({ x: px, z: pz, r: 1.2, h: 2.2 }); }
  for (const [dx, dz, l, w, yaw, t] of [[25, 7, 15, 5, 0.6, 0.2], [34, -3, 8, 3.6, 2.1, -0.3]]){ const m = put([new THREE.BoxGeometry(w, 1.7, l)], pal.spire, 1, x + dx, z + dz); m.rotation.set(0, yaw, t); m.position.y = 0.6; for (let i = -1; i <= 1; i++) solids.push({ x: x + dx + Math.sin(yaw) * i * l * 0.32, z: z + dz + Math.cos(yaw) * i * l * 0.32, r: w * 0.5, h: 2 }); }
  for (let i = 0; i < 26; i++){ const a = R() * 6.28, d = 16 + R() * 20, m = put([new THREE.BoxGeometry(0.6 + R() * 2, 0.4 + R(), 0.6 + R() * 1.4)], i % 3 ? pal.spireD : pal.spire, 1, x + Math.cos(a) * d, z + Math.sin(a) * d); m.rotation.set(R() * 0.5, R() * 6, R() * 0.5); }
}

export function buildKeshSets(L, plan){
  const G = shared.arenaGroup, pal = L.pal; for (const s of keshSolids().solids) solids.push({ ...s });
  spire(G, pal);
  for (const p of plan.pieces) if (p.t === 'larty'){ const g = craftMesh('gunship', { color: 0xc8c0b0, color2: 0x8a3a2a }, true); g.scale.setScalar(0.64); g.position.set(p.x, 1.95, p.z); g.rotation.y = p.yaw; if (g.userData.fire) g.userData.fire.visible = false; g.traverse(o => { Object.assign(o.userData, { noBake: true, noSolid: true, passThrough: true }); }); G.add(g); }
  if (shared.auditBuild) return;
  buildKeshWalls(G, pal, L.ink ?? 0.045);
  // the sea: a hand deep at the edge, and never deeper than you can stand in as far out as you may go
  const w = new THREE.PlaneGeometry(2400, 900, 1, 60).rotateX(-PI / 2).translate(0, 0, -204 - 450), p = w.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.min(0.3, (-204 - p.getZ(i)) * 0.02));
  const sea = tick(picture(new THREE.Mesh(w, waterM(pal.sea, { deep: pal.seaD, crest: 0xffb890, z: 700, r0: 900, r1: 2600 })))); sea.name = 'kesh-sea'; G.add(sea);
  layFires(G, keshFires(plan.pieces));
}
