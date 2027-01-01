// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* DUST, raised off the floor by something heavy or by the Force. Each billow is lit by the world's own sun and sky (by the
   sky alone in the shadow of something) and wears the colour of the ground it came off, so it belongs to any world without a colour
   being picked for it: red on Orvane, white on ice, blue in the shade of a wall there.
   It rolls out low, swells as it slows and goes in rags. One instanced mesh, one draw call however much of it there is.

     billow(pos, vel, o)     one of them. o: size [from, to] m, life s, op, drag, lift (m/s² up), delay, soil (floorSoil), low (0-1: how flat it
                             lies), floor (floorUnder: without one it is up in the air), age (s old it starts: for a blow that stops the game)
     dustRoll(at, o)         a ring of it running out along the floor
     floorUnder(x, y, z)     the floor there as a flat piece, tilted as it is: what a cloud fades out into instead of being cut by it
     lightDust(at, o)        a light in the middle of it for a moment: it glows from inside
     setSoil(T, sound)       a world is built (world/arena.js): what its floor gives
     floorSoil()             that dust: its colour, and `k` how much of it there is to raise (0-1) */

import * as THREE from 'three';
import { scene, sun, hemi } from '../engine/renderer.js';
import { LOOK_U, LOOK_BAND } from '../engine/render-look.js';
import { rand } from '../utils.js';
import { qualityLevel } from '../engine/quality.js';
import { groundAt } from '../world/collision.js';
import { player } from '../state.js';
import { SWEEP } from './particles.js';

const MAX = 150;
const pool = Array.from({ length: MAX }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, life: 1, wait: 0, s0: 1, s1: 1, op: 1, drag: 4, lift: 0, turn: 0, spin: 0, seed: 0, y: 0, gx: 0, gz: 0, low: 0, r: 1, g: 1, b: 1 }));
let head = 0, live = 0;

const geo = new THREE.InstancedBufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
geo.setIndex([0, 1, 2, 0, 2, 3]);
const attr = (name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
const aPos = attr('aPos'), aLook = attr('aLook'), aCol = attr('aCol'), aTilt = attr('aTilt');   // where + half its width · turned, seed, age 0-1, how solid · its colour + how high the floor is under it · how that floor climbs, to x and to z, how flat it lies
const ALL = [aPos, aLook, aCol, aTilt];
geo.instanceCount = 0;
const U = { uSunV: { value: new THREE.Vector3(0, 1, 0) }, uSun: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGlow: { value: new THREE.Vector4(0, 0, 0, 1) }, uGlowCol: { value: new THREE.Color(0, 0, 0) }, uBody: { value: new THREE.Vector3(0, -99, 0) },
  uShade: { value: null }, uShadeM: { value: sun.shadow.matrix }, uShaded: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uLook: LOOK_U };   // (the sun's own shadow map, and what this world's shade leans to)
const mat = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false,
  vertexShader: /* glsl */`
    attribute vec4 aPos, aLook, aCol, aTilt;
    uniform vec4 uGlow; uniform vec3 uGlowCol, uBody; uniform sampler2D uShade; uniform mat4 uShadeM; uniform float uShaded;
    varying vec2 vP; varying vec4 vLook; varying vec3 vCol, vGlow, vTo, vBody; varying float vH, vD, vSun;
    #include <packing>
    ${LOOK_BAND}
    float sunAt(vec3 w){ vec3 q = (uShadeM * vec4(w, 1.0)).xyz; return max(q.x, max(q.y, q.z)) > 1.0 || min(q.x, q.y) < 0.0 ? 1.0 : step(q.z - 0.003, unpackRGBAToDepth(texture2D(uShade, q.xy))); }
    void main(){
      vP = position.xy; vLook = aLook; vCol = aCol.rgb;
      vec3 to = uGlow.xyz - aPos.xyz; vGlow = uGlowCol / (1.0 + dot(to, to) * uGlow.w); vTo = normalize((viewMatrix * vec4(to, 0.0)).xyz + vec3(0.0, 0.0, 1e-4));
      vec3 off = vec3(position.xy * aPos.w * vec2(1.0 + 0.25 * aTilt.z, 1.0 - 0.5 * aTilt.z), 0.0);
      vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
      vD = -mv.z; mv.xyz += off;
      vH = (aPos.y - aCol.a + dot(off, viewMatrix[1].xyz - viewMatrix[0].xyz * aTilt.x - viewMatrix[2].xyz * aTilt.y)) / max(aPos.w, 0.2);   // how far over the floor, against its size
      vSun = 1.0;
      if (uShaded > 0.0){   // how much of the sun gets to this side of it: looked for all over it, so a shadow comes over it softly
        vec3 R = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x) * aPos.w, F = vec3(-R.z, 0.0, R.x); vSun = 0.0;
        for (int i = 0; i < 9; i++){ float a = float(i) * 2.4, r = sqrt((float(i) + 0.5) / 9.0) * 0.75; vec3 d = R * (position.x * 0.4 + r * cos(a)) + F * (position.y * 0.4 + r * sin(a)); d.y = 0.3 + dot(aTilt.xy, d.xz); vSun += sunAt(aPos.xyz + d); }
        vSun /= 9.0;
      }
      if (uLook[27] > 0.0){ vec2 c = (aPos.xz - aPos.y * vec2(uLook[8], uLook[10]) / max(uLook[9], 0.2) + vec2(uLook[24], uLook[25])) * uLook[26]; vSun *= 1.0 - uLook[27] * smoothstep(0.55, 0.66, lookNoise(c) * 0.72 + lookNoise(c * 3.1 + 7.0) * 0.28); }   // (nor under a cloud: engine/render-look.js)
      gl_Position = projectionMatrix * mv;
      /* judged a little nearer than it is, so uneven ground doesn't cut it (it fades out into the floor by itself). Not close round the hero: there it would lie over his legs from behind */
      vec4 near = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.4, min(0.7, aPos.w * 0.8) * smoothstep(0.5, 1.7, distance(aPos.xz, uBody.xz)) / vD)), 1.0); gl_Position.z = near.z / near.w * gl_Position.w;
      vBody = mv.xyz - (viewMatrix * vec4(uBody, 1.0)).xyz;
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uSunV, uSun, uSky, uLow, uTint;
    varying vec2 vP; varying vec4 vLook; varying vec3 vCol, vGlow, vTo, vBody; varying float vH, vD, vSun;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
    void main(){
      float r = length(vP); if (r > 1.0) discard;
      float k = vLook.z, s = vLook.y * 31.0, c = cos(vLook.x), q = sin(vLook.x);
      vec2 p = vec2(c * vP.x - q * vP.y, q * vP.x + c * vP.y);
      float big = n(p * 1.3 + s), mid = n(p * 2.7 + s * 1.7 + big * 1.2), f = big * 0.52 + mid * 0.34 + n(p * 5.9 - s + mid) * 0.14;
      float body = 1.0 - smoothstep(0.22, 0.9, r + (0.5 - f) * 0.72);
      float al = body * mix(1.0, smoothstep(k * 1.15 - 0.6, k * 1.15 + 0.06, f), smoothstep(0.1, 0.6, k)) * vLook.w;   // (it thins, and goes in rags)
      al *= smoothstep(-0.02, 0.5, vH) * smoothstep(0.7, 2.6, vD);                                                    // soft where it meets the floor, and never a sheet across the lens
      al *= 1.0 - (1.0 - (vBody.z > 0.0 ? 0.45 : 1.0) * smoothstep(0.12, 0.6, abs(vBody.z))) * (1.0 - smoothstep(0.2, 0.75, abs(vBody.x))) * (1.0 - smoothstep(0.8, 1.5, abs(vBody.y)));   // nor cut along his legs where it goes through them, and thinner in front of him: he is never lost in it
      if (al < 0.008) discard;
      /* lit like a cloud: a ball with its own lumps standing out, bright on the sunny side, never black on the other (light goes on
         through it), and glowing where it is thin, most with the sun behind it */
      vec2 g = vec2(dFdx(f) / max(dFdx(vP.x), 1e-5), dFdy(f) / max(dFdy(vP.y), 1e-5));
      vec3 N = normalize(vec3(vP * 0.85 - g * 0.3, 0.3 + 0.7 * sqrt(max(0.0, 1.0 - r * r))));
      float on = 0.5 + 0.5 * dot(N, uSunV), back = max(0.0, -uSunV.z);
      vec3 light = uSun * vSun * (0.4 + 0.95 * on * on + (0.2 + 0.85 * back) * (1.0 - body * vLook.w)) + mix(uLow, uSky, 0.5 + 0.5 * dot(N, viewMatrix[1].xyz)) * mix(uTint * 2.0, vec3(1.15), vSun);
      gl_FragColor = vec4(vCol * light + mix(vCol, vec3(0.5), 0.7) * vGlow * (0.3 + 0.7 * max(0.0, dot(N, vTo))), al);
    }`,
});
export const billowMesh = new THREE.Mesh(geo, mat);   // (engine/prewarm.js compiles it before the first of them)
Object.assign(billowMesh, { frustumCulled: false, visible: false, renderOrder: 2, name: 'billows' });
Object.assign(billowMesh.userData, { noAO: true, noBake: true, passThrough: true });
scene.add(billowMesh);

/* what a floor gives, by what it's made of (a deck has next to none: what stirs there is only breath) */
const GIVES = { sand: 1, salt: 1, snow: 1, ash: 1, grass: 0.62, basalt: 0.6, flagstone: 0.6, ice: 0.55, parquet: 0.3, deck: 0.3 }, BARE = new Set(['foundry', 'meltworks', 'barge']), WHITE = new Set(['snow', 'ice']);   // (WHITE: powder snow. It throws every colour of light about in it until little is left of a low sun's orange)
const SOIL = { r: 0.27, g: 0.22, b: 0.17, k: 0.7, white: 0 }, _a = new THREE.Color(), _b = new THREE.Color(), PALE = new THREE.Color(0xd8dee2);
export function setSoil(T, sound){
  const F = (T && T.floor) || {}, k = BARE.has(sound) ? 0.3 : GIVES[F.kind] ?? 0.7;
  _a.setHex(F.base ?? 0x8a7f72);
  if (T && T.surf && T.surf.dust != null) _a.lerp(_b.setHex(T.surf.dust), 0.5);
  SOIL.white = WHITE.has(F.kind) ? 0.6 : 0; _a.lerp(PALE, k < 0.5 || SOIL.white ? 0.6 : 0.24);   // (finer than the ground it lay on, so a little lighter)
  SOIL.r = _a.r; SOIL.g = _a.g; SOIL.b = _a.b; SOIL.k = k;
  U.uTint.value.setHex(T && T.surf && T.surf.shade != null ? T.surf.shade : 0xffffff).lerp(_b.setHex(0xffffff), 0.4);
}
export const floorSoil = () => SOIL;

export function billow(pos, vel, o = {}){
  const b = pool[head], S = o.soil || SOIL; head = (head + 1) % MAX;
  b.on = true; b.p.copy(pos); b.v.copy(vel); b.t = o.age || 0; b.life = o.life || 0.9; b.wait = o.delay || 0;
  b.s0 = o.size ? o.size[0] : 0.5; b.s1 = o.size ? o.size[1] : 1.5; b.op = (o.op ?? 0.8) * (0.35 + 0.65 * S.k); b.drag = o.drag ?? 4; b.lift = o.lift ?? 0.5;
  if (b.t){ const q = Math.exp(-b.drag * b.t); b.p.addScaledVector(vel, (1 - q) / b.drag); b.v.multiplyScalar(q); }
  b.turn = rand(0, 6.28); b.spin = rand(-1.3, 1.3); b.seed = Math.random(); const F = o.floor; b.gx = F ? F.gx : 0; b.gz = F ? F.gz : 0; b.y = F ? F.y + F.gx * (b.p.x - F.x) + F.gz * (b.p.z - F.z) : pos.y - 9; b.low = o.low || 0; b.r = S.r; b.g = S.g; b.b = S.b;
}
const FLOOR = { x: 0, y: 0, z: 0, gx: 0, gz: 0, rough: false }, OWN = { ...FLOOR };
export function floorUnder(x, y, z, out = FLOOR){
  const R = 0.8, up = y + 0.7, at = (a, b) => { const q = groundAt(a, b, up); return Math.abs(q - y) < 1 ? q : y; };   // (past an edge it is taken to go on level)
  out.x = x; out.z = z; out.y = at(x, z); out.gx = (at(x + R, z) - at(x - R, z)) / (2 * R); out.gz = (at(x, z + R) - at(x, z - R)) / (2 * R);
  return out;
}
// is it anything but one flat piece as far out as a cloud runs? (then every part of the cloud looks for its own: dunes, steps)
function rough(F){
  for (let i = 0; i < 6; i++){ const x = Math.cos(i * 1.047) * 2.8, z = Math.sin(i * 1.047) * 2.8; if (Math.abs(groundAt(F.x + x, F.z + z, F.y + 1.2) - (F.y + F.gx * x + F.gz * z)) > 0.06) return true; }
  return false;
}
const _p = new THREE.Vector3(), _v = new THREE.Vector3();
/* n of them on a circle of radius r0, thrown out at `speed`, a third of them slower, so it's a cloud with a rim and not a hoop. up: how fast they rise · carry: what they keep of whoever raised them (his velocity, m/s) */
export function dustRoll(at, o = {}){
  const n = Math.max(4, Math.round((o.n || 14) * (qualityLevel() === 'low' ? 0.6 : 1))), turn = rand(0, 6.28), c = o.carry, F = o.floor || floorUnder(at.x, at.y, at.z), own = rough(F), drag = o.drag ?? 4.6;
  for (let i = 0; i < n; i++){
    const slow = i % 3 === 0, a = turn + (i + rand(-0.35, 0.35)) / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), sp = (o.speed || 8) * (slow ? rand(0.2, 0.55) : rand(0.75, 1.15)), r = (o.r0 ?? 0.5) * (slow ? rand(0.1, 0.6) : rand(0.8, 1.2)), w = rand(0.8, 1.25);
    _v.set(x * sp + (c ? c.x : 0), (o.up ?? 0.7) * rand(0.4, 1.4), z * sp + (c ? c.z : 0));
    const P = own ? floorUnder(at.x + x * r + _v.x * 0.7 / drag, F.y, at.z + z * r + _v.z * 0.7 / drag, OWN) : F;
    _p.set(at.x + x * r, F.y + F.gx * x * r + F.gz * z * r + 0.1 + 0.12 * w, at.z + z * r);
    billow(_p, _v, { size: [(o.size ? o.size[0] : 0.4) * w, (o.size ? o.size[1] : 1.3) * w], life: (o.life || 0.9) * rand(0.75, 1.15), op: o.op, drag, lift: o.lift, floor: P, soil: o.soil, delay: o.delay, age: o.age, low: o.low ?? 0.25 });
  }
}
/* o: color, k how bright, r how far it reaches (m), life s */
const GLOW = { t: 1, life: 1, k: 0, c: new THREE.Color() };
export function lightDust(at, o){ GLOW.t = 0; GLOW.life = o.life; GLOW.k = o.k; GLOW.c.setHex(o.color); U.uGlow.value.set(at.x, at.y, at.z, 6 / (o.r * o.r)); }
const _q = new THREE.Vector3();
export function updateBillows(dt){
  if (GLOW.t < GLOW.life){ GLOW.t += dt; U.uGlowCol.value.copy(GLOW.c).multiplyScalar(GLOW.k * Math.pow(Math.max(0, 1 - GLOW.t / GLOW.life), 1.6)); }
  if (dt > 0 || live){
    const P = aPos.array, L = aLook.array, C = aCol.array, G = aTilt.array; let n = 0;
    for (const b of pool){
      if (!b.on) continue;
      if (b.wait > 0){ b.wait -= dt; continue; }
      b.t += dt; const k = b.t / b.life; if (k >= 1){ b.on = false; continue; }
      b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.v.y += b.lift * dt; b.p.addScaledVector(b.v, dt); b.y += (b.gx * b.v.x + b.gz * b.v.z) * dt; if (SWEEP.v) b.p.z -= SWEEP.v * dt;
      b.turn += b.spin * (1 - 0.6 * k) * dt;
      const s = (b.s0 + (b.s1 - b.s0) * (1 - Math.pow(1 - k, 2.4))) * 0.5, o = n * 4;
      const h = b.y + s * (0.42 - 0.2 * b.low); if (b.p.y < h) b.p.y = h;   // (it swells up off the floor, not into it)
      P[o] = b.p.x; P[o + 1] = b.p.y; P[o + 2] = b.p.z; P[o + 3] = s;
      L[o] = b.turn; L[o + 1] = b.seed; L[o + 2] = k; L[o + 3] = b.op * Math.min(1, b.t / 0.05) * (k < 0.3 ? 1 : 1 - Math.pow((k - 0.3) / 0.7, 1.5));
      C[o] = b.r; C[o + 1] = b.g; C[o + 2] = b.b; C[o + 3] = b.y; G[o] = b.gx; G[o + 1] = b.gz; G[o + 2] = b.low; n++;
    }
    live = n; geo.instanceCount = n; billowMesh.visible = n > 0;
    if (n) for (const a of ALL){ a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
billowMesh.onBeforeRender = (r, s, cam) => {   // the light it stands in, as this lens sees it
  U.uSunV.value.copy(_q.copy(sun.position).sub(sun.target.position).normalize().transformDirection(cam.matrixWorldInverse));
  const L = U.uSun.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); if (SOIL.white) L.lerp(_a.setScalar(L.r * 0.2126 + L.g * 0.7152 + L.b * 0.0722), SOIL.white); U.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI); U.uLow.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / Math.PI);
  U.uShade.value = sun.shadow.map ? sun.shadow.map.texture : null; U.uShaded.value = U.uShade.value ? 1 : 0;
  if (player.group) U.uBody.value.copy(player.group.position).y += 0.9;
  mat.uniformsNeedUpdate = true;
};
export const billowsLive = () => live;   // for tests
