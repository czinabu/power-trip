// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE PLACE YOU FLY IN: the space round one world, a scene of its own (flight/flight.js draws it in place of the hub). The
   ship sits near the middle of it and everything else is put round her: the stars, the nebula, the world, the sun, and
   what is out there (rocks, freighters on their lanes, a Star Destroyer on station, a wreck). Also what hyperspace looks
   like: the stars drawn out into lines (stretch), and the tunnel. */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { FROM_SPACE, SPACE } from '../data/flight.js';
import { GALAXY } from '../data/hero-ships.js';
import { qualityLevel } from '../engine/quality.js';
import { flyingShip } from '../world/flight.js';
import { craftMesh, flameMat, nearMat } from '../world/craft/index.js';
import { destroyer, cruiser, portGeo } from '../world/craft/capital.js';
import { toonUnique } from '../world/ink.js';
import { buildSky, buildWorld, seedOf } from './worlds.js';

export const space = new THREE.Scene();
export const lens = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.5, 60000);
const sunL = new THREE.DirectionalLight(0xfff2e0, 2.5), fill = new THREE.HemisphereLight(0x8fa6e0, 0x2a2436, 0.75), back = new THREE.DirectionalLight(0x8fb4ff, 0.7);
space.add(sunL, sunL.target, back, back.target, fill);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V();
const dice = (seed) => { let s = Math.floor(seed * 1e4) || 1; return () => { s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0; return (s % 100000) / 100000; }; };

/* ---------- the stars: points, and the lines they are drawn out into. They stay round the lens wherever it goes ---------- */
const stars = new THREE.Group(); space.add(stars);
const starU = { fwd: { value: V(0, 0, -1) }, s: { value: 0 }, k: { value: 1 } };
{
  const R = dice(4.2), n = 3400, p = [], c = [], lp = [], lc = [], end = [], ix = [], tint = new THREE.Color();
  for (let i = 0; i < n; i++){
    const u = R() * 2 - 1, a = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), d = [q * Math.cos(a), u, q * Math.sin(a)], b = 0.25 + Math.pow(R(), 5) * 1.6;
    tint.setHSL(R() < 0.6 ? 0.6 : 0.09, 0.55 * R(), 0.8).multiplyScalar(b); p.push(...d); c.push(tint.r, tint.g, tint.b);
    if (i % 2){ const v = lp.length / 3; for (const e of [[0, -1], [0, 1], [1, -1], [1, 1]]){ lp.push(...d); lc.push(tint.r, tint.g, tint.b); end.push(...e); } ix.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { ...starU, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 color; varying vec3 vC; uniform float px; void main(){ vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 20000.0, 1.0); gl_PointSize = px * (1.3 + 1.7 * min(1.0, max(color.r, color.b))); }',
    fragmentShader: 'varying vec3 vC; uniform float k; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * k * smoothstep(1.0, 0.2, r) * 1.5, 1.0); }' }));
  pts.frustumCulled = false; pts.renderOrder = -9; stars.add(pts); stars.userData.px = pts.material.uniforms.px;
  // each star slides away from where she is heading, a ribbon from where it was to where it has got to
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lg.setAttribute('end', new THREE.Float32BufferAttribute(end, 2)); lg.setIndex(ix);
  const lines = new THREE.Mesh(lg, new THREE.ShaderMaterial({ uniforms: starU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 color; attribute vec2 end; varying vec3 vC; varying float vS; uniform vec3 fwd; uniform float s; void main(){ vec3 d = normalize(position - fwd * s * end.x); d = normalize(d + normalize(cross(position, fwd)) * end.y * (0.0011 + 0.0016 * min(1.0, s))); vS = end.y; vC = mix(color + vec3(0.1, 0.16, 0.3), vec3(0.7, 0.85, 1.2), end.x * 0.6) * min(1.0, s * 3.0) * (0.35 + 0.65 * end.x); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * 20000.0, 1.0); }',
    fragmentShader: 'varying vec3 vC; varying float vS; uniform float k; void main(){ gl_FragColor = vec4(vC * k * 1.9 * (1.0 - vS * vS), 1.0); }' }));
  lines.frustumCulled = false; lines.renderOrder = -8; stars.add(lines); stars.userData.lines = lines;
}
/* s: how far they are drawn out (0: points of light), k: how bright · fwd: the way she is going */
export function stretch(s, k, fwd){ starU.s.value = s; starU.k.value = k; if (fwd) starU.fwd.value.copy(fwd); stars.userData.lines.visible = s > 0.002; }

/* ---------- dust: motes close by, that stream past and say how fast she goes ---------- */
const BOX = 260, dustU = { at: { value: V() }, run: { value: V() }, k: { value: 0.4 } };
{
  const R = dice(1.7), p = [], e = []; for (let i = 0; i < 460; i++){ const q = [R() * BOX, R() * BOX, R() * BOX]; p.push(...q, ...q); e.push(0, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('end', new THREE.Float32BufferAttribute(e, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float end; uniform vec3 at, run; varying float vA; void main(){ vec3 q = mod(position - at, ${BOX}.0) - ${BOX / 2}.0; vA = smoothstep(${BOX / 2}.0, ${BOX / 4}.0, length(q)) * smoothstep(4.0, 26.0, length(q)) * (1.0 - end * 0.85); gl_Position = projectionMatrix * viewMatrix * vec4(at + q - run * end, 1.0); }`,
    fragmentShader: 'uniform float k; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.72, 0.84, 1.0) * vA * k, 1.0); }' }));
  m.frustumCulled = false; space.add(m); space.userData.dust = m;
}
export function dust(at, vel, speed){ dustU.at.value.copy(at); dustU.run.value.copy(vel).multiplyScalar(0.05).addScalar(0.12); dustU.k.value = 0.22 + 0.6 * Math.min(1.4, speed); }

/* ---------- the tunnel: everything in it comes out of the light ahead and goes past her (d: how far ahead, so d + t is on its way to you) ---------- */
const tunU = { t: { value: 0 }, k: { value: 0 } };
const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 5200, 64, 1, true).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: tunU, side: THREE.BackSide, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; varying float vZ; uniform float t, k;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p, float w){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float x0 = mod(i.x, w), x1 = mod(i.x + 1.0, w); return mix(mix(h(vec2(x0, i.y)), h(vec2(x1, i.y)), f.x), mix(h(vec2(x0, i.y + 1.0)), h(vec2(x1, i.y + 1.0)), f.x), f.y); }
    void main(){
      float z = vZ / 520.0, a = vUv.x + z * 0.05 - t * 0.03, d = -z;
      float cloud = n(vec2(a * 14.0, d * 1.6 + t * 5.0), 14.0) * 0.6 + n(vec2(a * 42.0, d * 2.6 + t * 9.0), 42.0) * 0.4;
      vec3 c = mix(vec3(0.004, 0.014, 0.07), vec3(0.02, 0.09, 0.36), smoothstep(0.3, 0.85, cloud));
      for (int i = 0; i < 3; i++){ float w = 70.0 + float(i) * 83.0, id = floor(fract(a) * w), r = h(vec2(id, float(i) + 3.0)), f = fract(d * (0.35 + r * 0.5) + t * (2.2 + r * 3.0) + r * 9.0), x = abs(fract(fract(a) * w) - 0.5) * 2.0;
        c += mix(vec3(0.12, 0.3, 0.9), vec3(0.6, 0.78, 1.1), r) * step(0.5, r) * smoothstep(0.0, 0.08, f) * smoothstep(0.75, 0.1, f) * smoothstep(1.0, 0.0, x) * 0.6; }
      float far = smoothstep(-300.0, -2300.0, vZ); c = mix(c, vec3(0.8, 0.92, 1.25), far * far * far);
      gl_FragColor = vec4(c * k, 1.0); }` }));
{ const end = new THREE.Mesh(new THREE.CircleGeometry(122, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.92, 1.25), fog: false })); end.position.z = -2595; end.frustumCulled = false; tunnel.add(end); }   // (the light at the end of it)
tunnel.frustumCulled = false; tunnel.renderOrder = -7; tunnel.visible = false; space.add(tunnel);
/* the tunnel round the lens, down the way she is going; k: how bright (0: put away) */
export function tunnelOn(k, t, at, q){ tunnel.visible = k > 0; tunU.k.value = k; tunU.t.value = t; if (at){ tunnel.position.copy(at); tunnel.quaternion.copy(q); } }

/* ---------- the last of a world's air, thinning out to the stars as she climbs out of it ---------- */
const airU = { low: { value: new THREE.Color() }, high: { value: new THREE.Color() }, k: { value: 0 } };
const airDome = new THREE.Mesh(new THREE.SphereGeometry(26000, 32, 24), new THREE.ShaderMaterial({ uniforms: airU, side: THREE.BackSide, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 low, high; uniform float k; varying vec3 vD; void main(){ float y = normalize(vD).y, e = smoothstep(0.55, -0.25, y); gl_FragColor = vec4(mix(high, low, e), smoothstep(0.0, 1.0, k * (1.0 + 0.9 * e) - (1.0 - e) * 0.15)); \n#include <tonemapping_fragment>\n }' }));
airDome.renderOrder = -6; airDome.frustumCulled = false; airDome.visible = false; space.add(airDome);
/* k: how much of it is left (0: none). low, high: its colour at the horizon and overhead */
export function thinAir(k, low, high){ airDome.visible = k > 0.002; airU.k.value = k; if (low != null){ airU.low.value.set(low); airU.high.value.set(high); } airDome.position.copy(lens.position); }

/* ---------- the ship ---------- */
let ship = null;
/* points spread over the ship's skin, one a metre or so, in the hull's frame: where she is on the screen, so that nothing you read lies over her (flight/flight.js) */
function skinOf(hull, body){
  const out = [], seen = new Set(), v = [V(), V(), V()], p = V(), m4 = new THREE.Matrix4(); hull.updateWorldMatrix(true, true); const inv = hull.matrixWorld.clone().invert();
  body.traverse(m => {
    if (!m.isMesh || !m.visible || m.material.transparent) return; const P = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : P.count; m4.multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0; i < n; i += 3){ v.forEach((q, k) => q.fromBufferAttribute(P, ix ? ix.getX(i + k) : i + k).applyMatrix4(m4)); const s = Math.min(24, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[0].distanceTo(v[2])) / 0.9));
      for (let a = 0; a <= s; a++) for (let b = 0; a + b <= s; b++){ p.copy(v[0]).multiplyScalar((s - a - b) / s).addScaledVector(v[1], a / s).addScaledVector(v[2], b / s); const k = Math.round(p.x) + ',' + Math.round(p.y) + ',' + Math.round(p.z); if (!seen.has(k)){ seen.add(k); out.push(p.clone()); } } }
  });
  return out;
}
export function buildShip(){
  if (ship) ship.drop();
  const f = flyingShip(), hold = new THREE.Group(), hull = new THREE.Group(); f.g.rotation.y = Math.PI; hull.add(f.g); hold.add(hull); space.add(hold);   // (built nose along +z; she flies along -z)
  return (ship = { hold, hull, skin: skinOf(hull, f.g), body: f.g, mid: f.mid, stand: f.stand, step: f.step, drop(){ hold.removeFromParent(); f.drop(); ship = null; } });
}

/* ---------- the place itself ---------- */
let place = null;
const sunTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [p, a] of [[0, 1], [0.1, 1], [0.14, 0.5], [0.3, 0.16], [0.6, 0.04], [1, 0]]) g.addColorStop(p, 'rgba(255,240,216,' + a + ')'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const bodies = {};   // (the big ships, built once)
function capital(kind){
  const B = bodies[kind] ||= (() => { const Y = kind === 'destroyer' ? destroyer() : cruiser();
    const s = Y.bake(kind === 'destroyer' ? { hull: 0xa4aab4, dark: 0x5c626c, seam: 0x767c86, deep: 0x2a2e36, trim: 0x7a808a } : { hull: 0x8a8880, dark: 0x54504c, mark: 0x7a5040, seam: 0x605c56, deep: 0x1e1c1c, trim: 0x6a665e }, 0x9ad8ff);
    return { ...s, ports: Y.ports ? portGeo(Y.ports) : null }; })();
  const g = new THREE.Group(); g.add(new THREE.Mesh(B.geo, nearMat));
  if (kind === 'destroyer'){ g.add(new THREE.Mesh(B.eng, flameMat)); if (B.ports) g.add(new THREE.Mesh(B.ports, new THREE.MeshBasicMaterial({ color: 0xffe6b8 }))); }
  return g;
}
const RG = [];
function rockGeo(i){
  return RG[i] ||= (() => { const R = dice(i + 3.3), g = mergeVertices(new THREE.IcosahedronGeometry(1, 5).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, dents = Array.from({ length: 9 }, () => [V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), 0.3 + R() * 0.5, R() < 0.6 ? -1 : 1]), s = [0.75 + R() * 0.5, 0.65 + R() * 0.4, 0.8 + R() * 0.5];
    for (let k = 0; k < p.count; k++){ _a.fromBufferAttribute(p, k).normalize(); let r = 1; for (const [d, w, sg] of dents) r += sg * 0.24 * Math.exp(-_a.distanceToSquared(d) / (w * w * 0.5)); r += Math.abs(Math.sin(_a.x * 7 + i * 2) * Math.sin(_a.y * 9 + i) * Math.sin(_a.z * 8)) * -0.16 + (Math.sin(_a.x * 17 + i) * Math.sin(_a.y * 19) * Math.sin(_a.z * 15)) * 0.06; p.setXYZ(k, _a.x * r * s[0], _a.y * r * s[1], _a.z * r * s[2]); }
    g.computeVertexNormals(); return g; })();
}
/* heading: the way she comes in (a unit vector). Everything is laid round that, so a world always opens in front of her.
   under: she has just left the ground instead, and it is straight below her, this many metres down */
export function buildPlace(id, heading, under = 0){
  if (place) dropPlace();
  const F = FROM_SPACE[id] || FROM_SPACE.deep, W = GALAXY.find(w => w.id === id), low = qualityLevel() === 'low', wide = low ? 1024 : 2048, R = dice(seedOf(id));
  const f = _b.copy(heading).setY(0).normalize().clone(), r = V(-f.z, 0, f.x), up = V(0, 1, 0), at = (a, u, s) => V().addScaledVector(f, a).addScaledVector(r, s).addScaledVector(up, u);
  const P = place = { id, F, group: new THREE.Group(), solids: [], movers: [], spins: [], junk: [], world: null, centre: V(), radius: 0, sun: (under ? at(-0.45, 0.62, -0.62) : at(-0.35, 0.42, -0.85)).normalize() };
  space.add(P.group); sunL.position.copy(P.sun).multiplyScalar(100); back.position.copy(P.sun).multiplyScalar(-100).add(V(0, 60, 0));
  sunL.color.set(0xfff2e0).lerp(new THREE.Color(F.air), 0.12); fill.color.set(F.sky[0]).lerp(new THREE.Color(0xa8b8e8), 0.55);
  P.sky = buildSky(id, F, wide); space.add(P.sky);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, color: new THREE.Color(1.8, 1.65, 1.45), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sun.scale.setScalar(7000); sun.position.copy(P.sun).multiplyScalar(28000); P.sunS = sun; space.add(sun);
  if (F.kind !== 'none'){
    P.radius = SPACE.world * (F.small || 1); if (under) P.centre.set(0, -P.radius - under, 0); else P.centre.copy(at(0.86, -0.36, 0.36).normalize().multiplyScalar(SPACE.away));
    P.world = buildWorld(id, F, P.radius, P.sun, wide, W && W.ring); P.world.g.position.copy(P.centre); P.group.add(P.world.g);
  }
  const solid = (p, rad) => { const s = { p, r: rad }; P.solids.push(s); return s; };
  const N = F.near || {};
  // freighters on their lanes, and a pair of fighters round the destroyer: each goes round a long loop
  const loop = (kind, mid, ra, rb, speed, o, big = 1) => { const g = craftMesh(kind, o || {}, true); g.traverse(m => { m.castShadow = false; }); g.scale.setScalar(big); P.group.add(g); P.movers.push({ kind, g, mid, ra, rb, w: speed / Math.max(ra, rb), a: R() * 6.28, tilt: (R() - 0.5) * 0.2, s: solid(g.position, 20 * big) }); };
  for (let i = 0; i < (N.traffic || 0); i++) loop(i % 2 ? 'lighter' : 'freighter', at(1900 + R() * 900, -80 + R() * 260, 500 + R() * 700), 900 + R() * 900, 500 + R() * 500, 45 + R() * 30, null, 1.2);
  for (let i = 0; i < (N.empire || 0); i++){
    const g = capital('destroyer'), p = at(2700 + i * 900, 260 + i * 330, -1250 + i * 2600); g.scale.setScalar(4.4); g.position.copy(p); g.rotation.y = Math.atan2(f.x, f.z) + 2.0 + i * 0.9; P.group.add(g);
    for (let k = -2; k <= 2; k++) solid(p.clone().add(_a.set(0, 0, k * 200).applyEuler(g.rotation)), 170 - k * 45);
    for (let k = 0; k < 2; k++) loop('tie', p.clone(), 760 + k * 60, 620, 95, null);
  }
  for (let i = 0; i < (N.wreck || 0); i++){
    const g = capital(i ? 'cruiser' : W && W.wreck ? 'cruiser' : 'destroyer'), p = at(1250 + i * 700, -40 - i * 300, 420 + i * 500); if (g.children[1]) g.children[1].visible = false; if (g.children[2]) g.children[2].visible = false;
    g.scale.setScalar(i ? 1.7 : 2.6); g.position.copy(p); g.rotation.set(0.5 + i, 1.1 + i * 2, 0.7); P.group.add(g); P.spins.push(g); solid(p, i ? 130 : 200); if (!P.radius){ P.centre.copy(p); P.radius = 200; }
  }
  // last, clear of the big ships: rocks, a loose belt off to one side, a few near enough to fly between
  const big = P.solids.slice(), n = Math.round((N.rocks || 0) * (low ? 0.5 : 1));
  if (n){
    const mat = toonUnique(new THREE.Color(F.c[1]).lerp(new THREE.Color(0x8a8a94), 0.6).multiplyScalar(0.8).getHex()), mid = at(1500, 60, -900); P.junk.push(mat);
    for (let k = 0; k < 3; k++){
      const c = Math.ceil(n / 3), m = new THREE.InstancedMesh(rockGeo(k), mat, c), M = new THREE.Matrix4(), q = new THREE.Quaternion(); m.frustumCulled = false;
      for (let i = 0; i < c; i++){ const size = 5 + Math.pow(R(), 3) * 74, p = V();
        for (let tries = 0; tries < 8; tries++){ const a = R() * Math.PI * 2, d = 160 + R() * 1300; p.copy(mid).add(at(Math.cos(a) * d * 1.3, (R() - 0.5) * 420, Math.sin(a) * d)); if (p.length() < 260 + size) p.setLength(300 + size); if (!big.some(s => s.p.distanceTo(p) < s.r + size + 90)) break; }
        q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)); m.setMatrixAt(i, M.compose(p, q, _a.set(size, size, size))); solid(p, size * 1.05); }
      P.group.add(m); P.junk.push(m);
    }
  }
  return P;
}
export function dropPlace(){
  const P = place; if (!P) return; place = null;
  P.group.removeFromParent(); if (P.world) P.world.drop(); P.sky.removeFromParent(); P.sky.userData.drop(); P.sunS.removeFromParent(); P.sunS.material.dispose(); for (const j of P.junk) j.dispose();
}
export const placeNow = () => place;
/* the clock of it: the world turns, the ships go round, and what is far off keeps its distance from the lens */
export function stepPlace(dt, px){
  const P = place; if (!P) return;
  stars.userData.px.value = px; P.sky.position.copy(lens.position); P.sunS.position.copy(P.sun).multiplyScalar(28000).add(lens.position);
  if (P.world) P.world.step(dt);
  for (const g of P.spins) g.rotation.y += dt * 0.01;
  for (const m of P.movers){ m.a += m.w * dt; const s = Math.sin(m.a), c = Math.cos(m.a); m.g.position.set(m.mid.x + c * m.ra, m.mid.y + s * m.ra * m.tilt, m.mid.z + s * m.rb); m.g.rotation.set(0, Math.atan2(-s * m.ra, c * m.rb), 0); }
  sunL.target.updateMatrixWorld(); back.target.updateMatrixWorld();
}
export const hidePlace = (off) => { if (place){ place.group.visible = place.sky.visible = place.sunS.visible = !off; } stars.visible = !off; space.userData.dust.visible = !off; };
/* metres of clear space from p along d (a unit vector), as far as `look`; pad: how wide she is */
/* ...with `round`: also the way past whatever that is, straight across d (left alone when nothing is in the way) */
export function clearAhead(p, d, look, pad, round = null){
  let best = look; const P = place; if (!P) return best;
  const hit = (c, r) => { _a.copy(c).sub(p); const b = _a.dot(d), q = _a.lengthSq() - b * b, R = r + pad; if (b <= 0 || q > R * R) return; const at = Math.max(0, b - Math.sqrt(R * R - q)); if (at < best){ best = at; if (round) round.copy(d).multiplyScalar(b).sub(_a); } };
  for (const s of P.solids) hit(s.p, s.r);
  if (P.world) hit(P.centre, P.radius + SPACE.floor);
  return best;
}
