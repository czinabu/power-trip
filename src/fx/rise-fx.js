// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE RISE LOOKS LIKE (game/rise.js), put up for the scene and taken down with it. Everything is round one point, in the world:
//   the ground   light running out through the cracks in it, and the ring that crosses it when it all lets go (one shader, one plane)
//   grit         powder lifting off the snow in slow streams (points, moved on the graphics card), and a few broken lumps of the crust
//   the wall     soft banks of powder driven outward, thrown up as they go
//   shots        bolts hung in the air, shivering
//   the room     the edges of the picture going dark, and one frame of light

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { cloud } from './haze.js';
import { rand, clamp } from '../utils.js';

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

const GROUND = { v: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  f: `varying vec2 vP; uniform float uK, uT, uWave, uFade, uHot; uniform vec3 uC;
  vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i).x, h2(i + vec2(1, 0)).x, f.x), mix(h2(i + vec2(0, 1)).x, h2(i + vec2(1, 1)).x, f.x), f.y); }
  float edge(vec2 x){ vec2 n = floor(x), f = fract(x), mr; float md = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j), r = g + h2(n + g) - f; float d = dot(r, r); if (d < md){ md = d; mr = r; } }
    float e = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j), r = g + h2(n + g) - f; if (dot(mr - r, mr - r) > 0.0001) e = min(e, dot(0.5 * (mr + r), normalize(r - mr))); } return e; }
  void main(){
    float r = length(vP), a = atan(vP.y, vP.x); vec2 q = vP * 0.85 + (vec2(n1(vP * 2.3), n1(vP * 2.3 + 9.0)) - 0.5) * 0.5;
    float e = edge(q), reach = uK * (3.4 + 1.6 * n1(vec2(a * 1.6, 3.0))), in_ = smoothstep(reach, reach - 1.3, r);
    float line = smoothstep(0.035, 0.0, e) + 0.32 * smoothstep(0.2, 0.0, e) * (0.6 + 0.4 * sin(r * 3.0 - uT * 5.0));
    float crack = line * in_ * smoothstep(0.1, 0.7, r);
    float w = uWave * 15.0, ragged = w + (n1(vec2(a * 5.0, uT)) - 0.5) * 0.9, d = r - ragged;
    float ring = uWave > 0.0 && uWave < 1.0 ? (smoothstep(0.25, 0.0, d) * smoothstep(-2.8, 0.0, d)) * pow(1.0 - uWave, 1.4) : 0.0;
    float glow = exp(-r * r * 0.35) * uK * 0.28;
    float A = clamp(crack * (0.75 + uHot) + ring * 0.75 + glow, 0.0, 1.0) * uFade; if (A < 0.004) discard;
    gl_FragColor = vec4(mix(uC, vec3(1.0), clamp(line * in_ * 0.5 + ring * 0.6, 0.0, 0.85)) * (1.0 + uHot), A); }` };
const GRIT = { v: `attribute vec4 aS; attribute float aZ; uniform float uK, uT, uOut, uPx; varying float vA;
  void main(){ float w = fract(aS.x * 7.13), k = smoothstep(aS.w * 0.6, aS.w * 0.6 + 0.4, uK), sp = 0.10 + 0.22 * fract(aS.x * 3.7), c = fract(uT * sp + aS.x);
    float r = aS.y * (1.0 - 0.22 * c), a = aS.z + uT * (0.10 + 0.35 * k) * (0.6 + w) + c * 0.9, y = c * (0.5 + 2.9 * k * (0.35 + w));
    vec3 p = vec3(cos(a) * r, y, sin(a) * r); float o = 1.0 - pow(1.0 - clamp(uOut, 0.0, 1.0), 3.0); vec3 d = normalize(vec3(p.x, 0.0, p.z) + 0.0001); p += d * o * (6.0 + 9.0 * w); p.y += o * (1.6 * w + 0.4) - uOut * uOut * 1.2;
    vec4 mv = viewMatrix * vec4(p + vec3(modelMatrix[3]), 1.0); gl_Position = projectionMatrix * mv; float near = smoothstep(0.7, 1.6, -mv.z);
    gl_PointSize = min(9.0, uPx * aZ / -mv.z); vA = k * smoothstep(0.0, 0.12, c) * smoothstep(1.0, 0.65, c) * near * (1.0 - smoothstep(0.45, 1.0, uOut)); }`,
  f: `varying float vA; uniform vec3 uC; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5 || vA < 0.01) discard; gl_FragColor = vec4(mix(uC, vec3(1.0), 0.62), vA * smoothstep(0.5, 0.12, d) * 0.9); }` };

let veil = null;
function veilEl(){
  if (veil) return veil;
  veil = document.createElement('div'); veil.id = 'riseveil'; veil.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0';
  veil.dark = document.createElement('div'); veil.dark.style.cssText = 'position:absolute;inset:0';
  veil.lit = document.createElement('div'); veil.lit.style.cssText = 'position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 50% 52%,#fff 0%,#dff0ff 30%,rgba(190,220,255,.0) 85%)';
  veil.append(veil.dark, veil.lit); const hud = document.getElementById('hud'); if (hud) hud.before(veil); else document.body.append(veil); return veil;
}
function lump(){
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, seen = {};
  for (let i = 0; i < p.count; i++){ const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), s = seen[k] ||= 0.62 + Math.random() * 0.6; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.62, p.getZ(i) * s * 0.85); }
  g.computeVertexNormals(); return g;
}
export function makeRiseFx({ x, y, z, color, shots = 0, cracks = true, stop = [1.5, 2.9] }){
  const at = new THREE.Vector3(x, y, z), C = new THREE.Color(color), list = [];
  const gm = new THREE.ShaderMaterial({ vertexShader: GROUND.v, fragmentShader: GROUND.f, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false,
    uniforms: { uK: { value: 0 }, uT: { value: 0 }, uWave: { value: 0 }, uFade: { value: 1 }, uHot: { value: 0 }, uC: { value: C } } });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), gm); ground.rotation.x = -Math.PI / 2; ground.position.set(x, y + 0.035, z); ground.renderOrder = 2; list.push(ground);
  const N = 620, pg = new THREE.BufferGeometry(), a4 = new Float32Array(N * 4), az = new Float32Array(N);
  for (let i = 0; i < N; i++){ a4.set([Math.random(), 0.6 + 4.6 * Math.sqrt(Math.random()), rand(0, 6.283), Math.random()], i * 4); az[i] = rand(0.35, 1) ** 2 * 26; }
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(a4, 4)); pg.setAttribute('aZ', new THREE.BufferAttribute(az, 1));
  const pm = new THREE.ShaderMaterial({ vertexShader: GRIT.v, fragmentShader: GRIT.f, transparent: true, depthWrite: false, toneMapped: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uOut: { value: 0 }, uPx: { value: innerHeight / 540 }, uC: { value: C } } });
  const grit = new THREE.Points(pg, pm); grit.frustumCulled = false; grit.position.copy(at); list.push(grit);
  const M = 46, lm = new THREE.InstancedMesh(lump(), new THREE.MeshLambertMaterial({ color: 0xeaf2fa, emissive: 0x7f93ab, emissiveIntensity: 0.55, flatShading: true }), M); lm.frustumCulled = false; lm.castShadow = true; list.push(lm);
  const L = Array.from({ length: M }, () => { const a = rand(0, 6.283), r = rand(0.9, 4.4); return { x: Math.cos(a) * r, y: -0.2, z: Math.sin(a) * r, s: rand(0.02, 0.085) * (Math.random() < 0.12 ? 1.6 : 1), h: rand(0.35, 2.3), d: rand(0, 0.6), w: rand(0, 6), r: rand(-1.2, 1.2), v: new THREE.Vector3() }; });
  const banks = Array.from({ length: 40 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloud(), color: i % 4 === 0 ? 0xb8cbe0 : 0xeef4fa, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.visible = false; m.renderOrder = 5; list.push(m);
    return { m, a: i / 40 * 6.283 + rand(-0.1, 0.1), v: rand(0.75, 1.15), s: rand(1.6, 3), t: rand(0, 6.28), up: rand(0.3, 1.1) }; });
  const breaths = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloud(), color: 0xc4d2e2, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.visible = false; m.renderOrder = 5; list.push(m); return { m, t: 9, v: new THREE.Vector3() }; });
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.45, 1.35), toneMapped: false }), hot = new THREE.MeshBasicMaterial({ color: 0xff2408, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false });
  const cg = new THREE.CapsuleGeometry(0.014, 0.5, 3, 8).rotateX(Math.PI / 2), hg = new THREE.CapsuleGeometry(0.034, 0.55, 4, 10).rotateX(Math.PI / 2);
  const B = Array.from({ length: shots }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(cg, core), new THREE.Mesh(hg, hot)); g.visible = false; list.push(g); return { g, on: 0, r: 0, a: 0, y: 1, stop: rand(...stop), w: rand(0, 6) }; });
  const bg = new THREE.CapsuleGeometry(0.022, 0.7, 3, 6).rotateX(Math.PI / 2), birdM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.9, 2.3), toneMapped: false }), flying = [];
  list.forEach(o => scene.add(o)); let out = -1, t = 0, bi = 0, flash = 0;
  const V = veilEl(); V.dark.style.background = 'radial-gradient(ellipse 66% 82% at 50% 48%,rgba(8,12,30,0) 34%,rgba(8,12,30,.42) 72%,rgba(5,7,20,.86) 100%)';
  return {
    group: list,
    // one more shot on its way to him, from bearing a (rad, the world's)
    shoot(a, h){ const b = B.find(q => !q.on); if (!b) return null; Object.assign(b, { on: 1, r: 8, a, y: h }); b.g.visible = true; return b; },
    breathe(p, dir, k = 1){ const b = breaths[bi++ % breaths.length]; b.t = 0; b.k = k; b.m.visible = true; b.m.position.copy(p); b.v.copy(dir).multiplyScalar(0.55); },
    // k: how far it has got · dim: how dark the edges · dt: the world's
    step(dt, raw, camera, k, dim, held){
      t += dt; if (out >= 0) out += dt; const o = out < 0 ? 0 : out;
      gm.uniforms.uK.value = cracks ? k : 0; gm.uniforms.uT.value = t; gm.uniforms.uWave.value = out < 0 ? 0 : clamp(1 - Math.pow(1 - clamp(o / 0.9, 0, 1), 2.2), 0, 1); gm.uniforms.uHot.value = out < 0 ? k * 0.5 : Math.max(0, 1.6 - o * 2); gm.uniforms.uFade.value = out < 0 ? 1 : 1 - ss(0.35, 1.5, o);
      pm.uniforms.uK.value = k; pm.uniforms.uT.value = t; pm.uniforms.uOut.value = o / 1.3;
      L.forEach((l, i) => {
        if (out < 0){ const u = ss(l.d, l.d + 0.4, k); l.y = -0.12 + u * l.h + Math.sin(t * 1.7 + l.w) * 0.06 * u; l.g = u; } else { l.v.y -= 8 * dt; l.x += l.v.x * dt; l.y += l.v.y * dt; l.z += l.v.z * dt; l.g = Math.min(l.g, 1) * (l.y > -0.2 ? 1 : 0); }
        _p.set(x + l.x, y + l.y, z + l.z); const c = _p.distanceTo(camera.position); _e.set(t * l.r + l.w, t * l.r * 0.7, l.w);
        lm.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s.setScalar(l.g > 0.02 ? l.s * Math.min(1, l.g * 3) * ss(1, 1.9, c) : 0)));
      }); lm.instanceMatrix.needsUpdate = true;
      for (const b of banks){ if (out < 0) break; const u = clamp(o / (1.5 * b.v + 0.5), 0, 1); b.m.visible = u < 1; if (!b.m.visible) continue;
        const r = 1.9 + 10.5 * b.v * (1 - Math.pow(1 - u, 2.6)), s = b.s * (0.7 + 1.9 * u); b.m.position.set(x + Math.sin(b.a) * r, y + s * 0.3 + b.up * u, z + Math.cos(b.a) * r); b.m.scale.set(s * 1.5, s, 1); b.m.quaternion.copy(camera.quaternion); b.m.rotateZ(Math.sin(b.t) * 0.3);
        b.m.material.opacity = 0.62 * ss(0, 0.1, u) * (1 - ss(0.3, 1, u)) * ss(2.4, 6, b.m.position.distanceTo(camera.position)); }
      for (const b of breaths){ if (!b.m.visible) continue; b.t += raw; const u = b.t / 1.1; if (u >= 1){ b.m.visible = false; continue; } b.m.position.addScaledVector(b.v, raw * (1 - u)); b.m.position.y += raw * 0.1; const s = 0.12 + 0.42 * Math.sqrt(u); b.m.scale.set(s * 1.2, s, 1); b.m.quaternion.copy(camera.quaternion); b.m.material.opacity = 0.26 * b.k * ss(0, 0.12, u) * (1 - u); }
      for (const b of B){ if (!b.on) continue;
        if (out >= 0){ b.v = (b.v || 4) + 90 * dt; b.r += b.v * dt; if (b.r > 40){ b.on = 0; b.g.visible = false; continue; } }
        else if (b.r > b.stop){ const near = b.r - b.stop; b.r = Math.max(b.stop, b.r - Math.min(30, 2 + near * 14) * raw); if (b.r <= b.stop + 0.02 && !b.hung){ b.hung = 1; b.r = b.stop; if (held) held(b.g.position); } }
        const sh = b.hung && out < 0 ? 0.008 : 0; b.g.position.set(x + Math.sin(b.a) * b.r + rand(-sh, sh), y + b.y + rand(-sh, sh), z + Math.cos(b.a) * b.r); b.g.rotation.y = b.a;
        const c = b.g.position.distanceTo(camera.position); b.g.scale.setScalar(ss(1.2, 2.2, c) * (out >= 0 ? ss(3, 5, c) : 1)); }
      for (const f of flying){ if (!f.g.visible) continue; f.t += dt; const u = Math.min(1, f.t / f.T), at_ = (k, o) => o.copy(f.a).multiplyScalar((1 - k) * (1 - k)).addScaledVector(f.m, 2 * k * (1 - k)).addScaledVector(f.b, k * k); at_(u, f.g.position); at_(Math.min(1.05, u + 0.05), _s); f.g.lookAt(_s); if (u >= 1){ f.g.visible = false; f.hit(f.b); } }
      flash = Math.max(0, flash - raw * 5.5); V.style.opacity = dim > 0.002 || flash > 0 ? '1' : '0'; V.dark.style.opacity = dim.toFixed(3); V.lit.style.opacity = (flash * flash * 0.55).toFixed(3);
    },
    flash(){ flash = 1; },
    // a little bright thing out of his wrist: up, over, and into somebody, `T` s of the world's time later
    bird(from, to, T, hit){ const g = new THREE.Mesh(bg, birdM); g.frustumCulled = false; scene.add(g); list.push(g); flying.push({ g, a: from.clone(), b: to.clone(), m: from.clone().lerp(to, 0.35).add(new THREE.Vector3(rand(-1.4, 1.4), rand(1.6, 3.4), rand(-1.4, 1.4))), t: 0, T, hit }); },
    go(){ out = 0; flash = 1; for (const l of L){ const r = Math.hypot(l.x, l.z) || 1, p = rand(7, 15); l.v.set(l.x / r * p, rand(1.5, 6), l.z / r * p); } },
    dispose(){ V.style.opacity = '0'; V.lit.style.opacity = '0'; for (const o of list){ scene.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material !== core && m.material !== hot) m.material.dispose(); }); } core.dispose(); hot.dispose(); },
  };
}
