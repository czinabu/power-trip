// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Pooled particle bursts: sparks, embers and chips, all drawn in one call.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { rand, clamp } from '../utils.js';

/* ============================================================
   PARTICLES — a fixed POOL (ring buffer) drawn as ONE instanced mesh, so a fight full of sparks costs a single draw call
   and a burst allocates nothing. Each one is a quad turned to the camera, in one of three kinds:
     SPARK  a needle of light: a white-hot head and a tail along its flight that thins to nothing
     EMBER  a small round glow, drawn out a little by its speed, that burns down through its own colour
     CHIP   a small matte splinter of stone, metal or dust: the only one that isn't light
   ============================================================ */
const MAX = 420;
export const SPARK = 0, EMBER = 1, CHIP = 2;
const pool = [];
for (let i = 0; i < MAX; i++) pool.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), r: 1, g: 1, b: 1, kind: CHIP, life: 0, life0: 1, size: 1, streak: 0, grav: 14, drag: 0, seed: 0 });
let head = 0, live = 0;   // ring cursor: wraps and recycles the oldest when full

const geo = new THREE.InstancedBufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
geo.setIndex([0, 1, 2, 0, 2, 3]);
const attr = (name, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
const aPos = attr('aPos', 4), aVel = attr('aVel', 4), aCol = attr('aCol', 4);   // where + how big · how far its tail reaches + kind · colour + life left (1 to 0)
geo.instanceCount = 0;
const mat = new THREE.ShaderMaterial({
  vertexShader: /* glsl */`
    attribute vec4 aPos, aVel, aCol;
    varying vec2 vP; varying vec4 vCol; varying float vKind;
    void main(){
      vP = position.xy; vCol = aCol; vKind = floor(aVel.w);
      float seed = fract(aVel.w) * 6.2832;
      vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
      if (vKind < 1.5){
        // along its flight as the camera sees it, never thinner than about a pixel far off
        vec3 tail = (viewMatrix * vec4(aVel.xyz, 0.0)).xyz;
        vec2 d = tail.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.0, 1.0);
        float w = max(aPos.w, -mv.z * 0.0011);
        mv.xyz -= tail * (0.5 - 0.5 * position.y);
        mv.xy += (vec2(d.y, -d.x) * position.x + d * position.y) * w;
      } else {
        float a = seed + aCol.a * 9.0, c = cos(a), s = sin(a);   // a splinter, tumbling
        vec2 p = position.xy * aPos.w * vec2(1.0, 0.35 + 0.65 * abs(cos(seed * 3.0 + aCol.a * 13.0)));
        mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      }
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vP; varying vec4 vCol; varying float vKind;
    void main(){
      float k = vCol.a, fade = clamp(k * 2.5, 0.0, 1.0);
      if (vKind > 1.5){   // a chip: four uneven sides, one face lit
        if (abs(vP.x) * 0.8 + abs(vP.y + vP.x * 0.25) > 0.9) discard;
        gl_FragColor = vec4(vCol.rgb * (vP.x + vP.y > 0.1 ? 0.85 : 0.5) * fade, fade);
        return;
      }
      // light: laid over what is behind it (so it still reads on snow and sun) and added to it
      float g, hot;
      if (vKind < 0.5){
        float along = 0.5 + 0.5 * vP.y;                       // 0 the end of the tail, 1 the head
        float w = mix(0.12, 1.0, along * along);
        g = exp(-pow(vP.x / w, 2.0) * 3.5) * smoothstep(0.0, 0.55, along) * (1.0 - smoothstep(0.86, 1.0, along));
        hot = g * g * along * (0.35 + 0.65 * k);
      } else {
        g = exp(-dot(vP, vP) * 4.0) * (1.0 - smoothstep(0.7, 1.0, length(vP)));
        hot = smoothstep(0.55, 1.0, g) * k;
      }
      vec3 c = mix(vCol.rgb * mix(0.75, 1.7, k), vec3(2.6, 2.4, 2.1), hot * 0.8);
      gl_FragColor = vec4(c * g * fade, g * fade * 0.55);
    }`,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
});
export const particleMesh = new THREE.Mesh(geo, mat);   // (engine/prewarm.js compiles it before the first spark)
particleMesh.frustumCulled = false; particleMesh.visible = false; particleMesh.renderOrder = 3;
particleMesh.userData.noAO = true; particleMesh.userData.noBake = true; particleMesh.userData.passThrough = true;
scene.add(particleMesh);

const _c = new THREE.Color();
// hand out the next one, reset to sane defaults: the caller sets vel, life, size (metres across) and the rest
export function emit(kind, pos, hex){
  const p = pool[head]; head = (head + 1) % MAX;
  p.active = true; p.kind = kind; p.pos.copy(pos); p.streak = 0; p.grav = 14; p.drag = 0; p.life = p.life0 = 0; p.seed = Math.random() * 0.99;
  _c.setHex(hex); p.r = _c.r; p.g = _c.g; p.b = _c.b;
  return p;
}
// a colour bright enough to be light flies as embers; anything duller is a bit of what was hit
const glows = hex => Math.max(hex >> 16 & 255, hex >> 8 & 255, hex & 255) >= 242;
export function burst(pos, color, count, speed, up, size){
  const kind = glows(color) ? EMBER : CHIP;
  for (let i=0;i<count;i++){
    const p = emit(kind, pos, color), s = size || rand(0.7,1.6);
    p.size = kind === EMBER ? 0.032 * s * rand(0.7, 1.3) : 0.055 * s * rand(0.6, 1.2);
    p.streak = kind === EMBER ? 0.018 : 0;
    const a = Math.random()*Math.PI*2, e = rand(-0.4,1);
    p.vel.set(Math.cos(a)*speed*rand(.3,1), (up||4)*rand(.2,1)+e, Math.sin(a)*speed*rand(.3,1));
    p.life = rand(0.3,0.7);
  }
}
export const SWEEP = { v: 0, ground: 0 };   // the road running back under everybody (speeder/drive.js), m/s: what comes off a rider is left behind (v), and what lies on the road goes with it (ground)
export const particlesLive = () => live;   // for tests
export function updateParticles(dt){
  const back = SWEEP.v * dt, P = aPos.array, V = aVel.array, C = aCol.array;
  let n = 0;
  for (let i=0;i<MAX;i++){
    const p = pool[i];
    if (!p.active) continue;
    if (!p.life0) p.life0 = p.life || 0.01;   // (its whole life, noted the first time it's seen)
    p.life -= dt;
    if (p.life <= 0){ p.active = false; continue; }
    p.vel.y -= p.grav*dt;
    if (p.drag) p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
    p.pos.addScaledVector(p.vel, dt); if (back) p.pos.z -= back;
    if (p.pos.y < 0.05){ p.pos.y = 0.05; p.vel.y *= -0.4; p.vel.x *= 0.7; p.vel.z *= 0.7; }
    const o = n * 4, k = p.life / p.life0, sp = p.vel.length();
    // the tail: how far it flew in the last `streak` seconds, half a metre at most
    const t = p.streak && sp > 0.01 ? Math.min(p.streak, 0.5 / sp) : 0;
    P[o] = p.pos.x; P[o+1] = p.pos.y; P[o+2] = p.pos.z; P[o+3] = p.size;
    V[o] = p.vel.x * t; V[o+1] = p.vel.y * t; V[o+2] = p.vel.z * t; V[o+3] = p.kind + p.seed;
    C[o] = p.r; C[o+1] = p.g; C[o+2] = p.b; C[o+3] = clamp(k, 0, 1);
    n++;
  }
  live = n; geo.instanceCount = n; particleMesh.visible = n > 0;
  if (n) for (const a of [aPos, aVel, aCol]){ a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
}
