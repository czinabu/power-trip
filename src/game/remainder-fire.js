// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EIGHT HUNDRED THOUSAND FILES, ON FIRE (game/remainder.js): a wall of flame that comes up the hall behind you, and what is left of the hall burning
// behind that. One shader and two draws; the stacks that go over in it are world/zones/remainder-sets.js.

import * as THREE from 'three';
import { V3, rand } from '../utils.js';
import { puff, motes } from '../fx/ink.js';
import { SFX3 } from './remainder-sound.js';
import { playerPos } from '../player/helpers.js';
import { qualityLevel } from '../engine/quality.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { OFFICE, READING, WIDE } from '../data/remainder.js';

/* flames at [x, y, z, how big]: flat pictures that turn to the lens. One in front of another covers it more than it adds to it, or a hall of them is one white light. uZ moves all of them along together */
export function flames(list, { wide = 0.6, amt = 1 } = {}){
  const at = new Float32Array(list.length * 4); list.forEach((l, i) => at.set(l, i * 4)); const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); q.instanceCount = list.length;
  const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uZ: { value: 0 }, uA: { value: amt }, uW: { value: wide }, uMin: { value: -1e4 } },
    vertexShader: 'uniform float uZ, uW, uMin, uT; attribute vec4 aAt; varying vec2 vP; varying float vS, vO; void main(){ vP = position.xy; vS = fract(aAt.x * 0.377 + aAt.z * 0.713); vec3 p = aAt.xyz; p.z += uZ; vO = smoothstep(uMin - 6.0, uMin + 2.0, p.z); float h = aAt.w * (0.85 + 0.25 * sin(uT * 5.0 + vS * 40.0)); vec4 c = modelViewMatrix * vec4(p, 1.0); vec4 u = modelViewMatrix * vec4(p + vec3(0.0, h * position.y, 0.0), 1.0); c.xyz = u.xyz; c.x += position.x * uW * aAt.w; gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform float uT, uA; varying vec2 vP; varying float vS, vO; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ float y = vP.y, t = uT * (1.6 + vS) + vS * 50.0; float w = n(vec2(vP.x * 2.2 + vS * 9.0, y * 2.6 - t)) * 0.6 + n(vec2(vP.x * 5.0, y * 6.0 - t * 1.8)) * 0.4; float e = 1.0 - abs(vP.x + (w - 0.5) * 0.7 * y); float b = e * (1.0 - y) * 1.9 + w * 0.8 - 0.62 - y * 0.5; float a = smoothstep(0.0, 0.5, b) * smoothstep(0.0, 0.08, y + 0.02); vec3 c = mix(vec3(0.75, 0.1, 0.02), vec3(1.0, 0.52, 0.1), smoothstep(0.1, 0.7, b)); c = mix(c, vec3(1.0, 0.92, 0.6), smoothstep(0.75, 1.3, b)); a *= uA * vO; gl_FragColor = vec4(c * a, a * 0.8); }' }));
  m.frustumCulled = false; m.renderOrder = 5; m.userData.noBake = true; m.name = 'flames'; return m;
}
const F = { wall: null, deep: null, light: null, t: 0, puffT: 0 };
const spread = (n, z0, z1, h0, h1) => Array.from({ length: n }, (_, i) => { const x = -WIDE + 1 + (i + Math.random()) * (WIDE * 2 - 2) / n; return [x, 0, z0 + Math.random() * (z1 - z0), h0 + Math.random() * (h1 - h0)]; });
export function startFire(root){
  const low = qualityLevel() === 'low'; stopFire(); F.wall = flames(spread(low ? 26 : 46, -7, 0, 6, 13), { amt: 0.7 }); F.deep = flames([...spread(low ? 14 : 30, -32, -8, 9, 20), ...spread(low ? 10 : 22, -90, -32, 10, 26)], { wide: 0.7, amt: 0.55 }); F.deep.material.uniforms.uMin.value = F.wall.material.uniforms.uMin.value = READING.z0; root.add(F.deep, F.wall); F.light = holdPoolLight(0xff8a30, 0, 70); F.t = 0;
}
export function stopFire(){ if (F.wall){ F.wall.removeFromParent(); F.deep.removeFromParent(); F.wall = F.deep = null; } if (F.light){ releasePoolLight(F.light); F.light = null; } }
export function stepFire(dt, z){
  if (!F.wall) return; F.t += dt; for (const m of [F.wall, F.deep]){ m.material.uniforms.uT.value = F.t; m.material.uniforms.uZ.value = z; } const me = playerPos(), d = me.z - z;
  if (F.light){ F.light.position.set(me.x * 0.4, 7, z + 2); F.light.intensity = 60 + Math.sin(F.t * 17) * 12 + Math.sin(F.t * 7.3) * 14; } SFX3.roar(dt, d);
  if ((F.puffT -= dt) < 0 && z > OFFICE.z1){ F.puffT = 0.12; const x = rand(-WIDE + 3, WIDE - 3); puff(V3(x, rand(8, 14), z - rand(0, 6)), 0x2a201c, 6, 2.6, V3(rand(-1, 1), rand(4, 7), rand(1, 4)), { drag: 0.6, grow0: 0.4, op: 0.5 }); motes(V3(me.x + rand(-14, 14), rand(3, 10), z + rand(0, 14)), 0xffa040, 3, 2.4); }
}
