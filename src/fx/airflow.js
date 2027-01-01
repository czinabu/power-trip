// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE AIR, where something heavy or the Force moves it: streaks bent round a body, the trails a gliding Jedi's hands leave, and
   the picture itself pushed out of shape by a front of pressed air. The streaks are one instanced mesh and the trails another,
   so all of it is two draw calls, and nothing is made while it runs.

     airLine(a, b, c, d, o)   a streak that runs head first along the curve a b c d, then is gone
     airRound(at, dir, o)     streaks that split under a body and close again behind it. dir: the way the body is going
     trailHands(k, color)     this frame the hands leave trails, k how strong (0-1). Not called, what is left of them fades. A hand held
                              in front of the body leaves none: its trail would run through him
     pressAir(at, o)          a front of pressed air running out from `at`, seen as the picture bent (engine/renderer.js AIR_BEND)
     smearPast(k, v)          this frame the world tears past him at v (m/s): smeared, as film would be (engine/renderer.js SMEAR), and he stays sharp */

import * as THREE from 'three';
import { scene, camera, beforeDraw, AIR_BEND, SMEAR } from '../engine/renderer.js';
import { rand } from '../utils.js';
import { G, player } from '../state.js';
import { camStyle, stillEye } from '../data/camera-style.js';
import { palmPoints } from './palms.js';
import { SWEEP } from './particles.js';

const COVER = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const place = (m, name) => { Object.assign(m, { frustumCulled: false, visible: false, renderOrder: 3, name }); Object.assign(m.userData, { noAO: true, noBake: true, passThrough: true }); scene.add(m); return m; };
const NOISE = /* glsl */`
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }`;

/* ---------------- STREAKS ---------------- */
const MAX = 84, SEG = 14;
const lines = Array.from({ length: MAX }, () => ({ on: false, p: new Float32Array(12), v: new THREE.Vector3(), t: 0, life: 1, wait: 0, w: 0.02, len: 0.5, op: 1, r: 1, g: 1, b: 1 }));
let head = 0, live = 0;
const geo = new THREE.InstancedBufferGeometry();
{
  const pos = [], idx = [];
  for (let i = 0; i <= SEG; i++){ pos.push(-1, i / SEG, 0, 1, i / SEG, 0); if (i){ const v = i * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); } }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
}
const attr = (name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
const AT = [attr('aA'), attr('aB'), attr('aC'), attr('aD'), attr('aE')];   // the curve's four points, with how wide · how far its head has got · its tail · how solid. Then its colour
geo.instanceCount = 0;
export const airMesh = place(new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...COVER,
  vertexShader: /* glsl */`
    attribute vec4 aA, aB, aC, aD, aE;
    varying float vX, vA; varying vec3 vCol;
    vec3 at(float t){ float u = 1.0 - t; return aA.xyz * u * u * u + 3.0 * aB.xyz * u * u * t + 3.0 * aC.xyz * u * t * t + aD.xyz * t * t * t; }
    void main(){
      float y = position.y, t = clamp(mix(aC.w, aB.w, y), 0.0, 1.0);
      vec4 mv = viewMatrix * vec4(at(t), 1.0);
      vec3 way = (viewMatrix * vec4(at(min(1.0, t + 0.03)) - at(max(0.0, t - 0.03)), 0.0)).xyz, side = cross(way, mv.xyz);
      float l = length(side), w = aA.w * (0.12 + 0.88 * sin(3.1416 * pow(y, 0.62))), least = -mv.z * 0.0010;   // never thinner than a pixel: fainter instead
      vX = position.x; vCol = aE.rgb;
      vA = aD.w * min(1.0, w / least) * y * smoothstep(0.0, 0.5, y) * (1.0 - smoothstep(0.86, 1.0, y)) * smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.84, 1.0, t)) * smoothstep(0.7, 2.6, -mv.z);
      if (l > 1e-5) mv.xyz += side / l * position.x * max(w, least);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    varying float vX, vA; varying vec3 vCol;
    void main(){ float g = exp(-vX * vX * 3.2) * (1.0 - vX * vX) * vA; if (g < 0.004) discard; gl_FragColor = vec4(vCol * g, g * 0.62); }`,
})), 'airLines');
const _c = new THREE.Color();
export function airLine(a, b, c, d, o){
  const L = lines[head], p = L.p; head = (head + 1) % MAX;
  p[0] = a.x; p[1] = a.y; p[2] = a.z; p[3] = b.x; p[4] = b.y; p[5] = b.z; p[6] = c.x; p[7] = c.y; p[8] = c.z; p[9] = d.x; p[10] = d.y; p[11] = d.z;
  L.on = true; L.t = 0; L.life = o.life || 0.3; L.wait = o.delay || 0; L.w = o.w || 0.02; L.len = o.len || 0.55; L.op = o.op ?? 0.6;
  if (o.vel) L.v.copy(o.vel); else L.v.set(0, 0, 0);
  _c.setHex(o.color); L.r = _c.r; L.g = _c.g; L.b = _c.b;
}
function stepLines(dt){
  let k = 0;
  for (const L of lines){
    if (!L.on) continue;
    if (L.wait > 0){ L.wait -= dt; continue; }
    L.t += dt; const q = L.t / L.life; if (q >= 1){ L.on = false; continue; }
    const p = L.p, x = L.v.x * dt, y = L.v.y * dt, z = (L.v.z - SWEEP.v) * dt;
    for (let i = 0; i < 12; i += 3){ p[i] += x; p[i + 1] += y; p[i + 2] += z; }
    const to = (1 - Math.pow(1 - q, 1.6)) * (1 + L.len), o = k * 4;
    for (let i = 0; i < 4; i++){ const A = AT[i].array; A[o] = p[i * 3]; A[o + 1] = p[i * 3 + 1]; A[o + 2] = p[i * 3 + 2]; }
    AT[0].array[o + 3] = L.w; AT[1].array[o + 3] = to; AT[2].array[o + 3] = to - L.len; AT[3].array[o + 3] = L.op * (q > 0.6 ? (1 - q) / 0.4 : 1);
    const C = AT[4].array; C[o] = L.r; C[o + 1] = L.g; C[o + 2] = L.b; k++;
  }
  live = k; geo.instanceCount = k; airMesh.visible = k > 0;
  if (k) for (const a of AT){ a.clearUpdateRanges(); a.addUpdateRange(0, k * 4); a.needsUpdate = true; }
}
/* what flows round a body: each splits off under it, is pushed out as far as `r` and closes again behind. dir: the way the body goes (a
   unit vector) · n how many · wide: r [least, most] · back m it runs on past him · vel: his velocity, so it stays round him */
const _x = new THREE.Vector3(), _z = new THREE.Vector3(), P = Array.from({ length: 4 }, () => new THREE.Vector3());
export function airRound(at, dir, o){
  _x.set(dir.y, -dir.z, dir.x).cross(dir).normalize(); _z.crossVectors(dir, _x);
  for (let i = 0; i < o.n; i++){
    const a = (o.turn ?? rand(0, 6.28)) + (i + rand(-0.3, 0.3)) / o.n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), r = rand(...o.wide), back = (o.back || 2.4) * rand(0.75, 1.2), lead = o.lead ?? 0.7;
    const put = (q, out, on) => q.copy(at).addScaledVector(_x, x * out).addScaledVector(_z, z * out).addScaledVector(dir, on);
    put(P[0], r * 0.2, lead); put(P[1], r * 1.05, lead * 0.75); put(P[2], r * 1.25, -back * 0.3); put(P[3], r * (o.close ?? 0.8), -back);
    airLine(P[0], P[1], P[2], P[3], { ...o, life: o.life * rand(0.8, 1.2), w: o.w * rand(0.7, 1.3), op: o.op * rand(0.6, 1), delay: (o.over || 0) * Math.random() });
  }
}

/* ---------------- TRAILS OFF THE HANDS ---------------- */
const N = 40, STEP = 0.2, LAST = 0.55;   // points a hand, m between them, s they last
const HANDS = ['L', 'R'], hands = HANDS.map(() => ({ p: new Float32Array(N * 3), v: new Float32Array(N * 3), age: new Float32Array(N).fill(9), k: new Float32Array(N), s: new Float32Array(N), n: 0 }));
const tPos = new Float32Array(2 * N * 6), tLook = new Float32Array(2 * N * 8), tGeo = new THREE.BufferGeometry();
const aTP = new THREE.BufferAttribute(tPos, 3), aTL = new THREE.BufferAttribute(tLook, 4);   // where · across (-1 to 1), age (0-1), how strong, metres along
for (const a of [aTP, aTL]) a.setUsage(THREE.DynamicDrawUsage);
tGeo.setAttribute('position', aTP); tGeo.setAttribute('aLook', aTL);
{ const idx = []; for (let h = 0; h < 2; h++) for (let i = 1; i < N; i++){ const v = (h * N + i) * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); } tGeo.setIndex(idx); }
const TU = { uCol: { value: new THREE.Color(1, 1, 1) } };
export const trailMesh = place(new THREE.Mesh(tGeo, new THREE.ShaderMaterial({ ...COVER, uniforms: TU,
  vertexShader: 'attribute vec4 aLook; varying vec4 vL; varying float vD; void main(){ vL = aLook; vec4 mv = viewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
  fragmentShader: /* glsl */`
    uniform vec3 uCol; varying vec4 vL; varying float vD; ${NOISE}
    void main(){
      float x = vL.x, k = clamp(vL.y, 0.0, 1.0), f = n(vec2(vL.w * 1.6, x * 1.1 + 3.0)) * 0.6 + n(vec2(vL.w * 4.7, x * 2.6)) * 0.4;
      float a = exp(-x * x * 2.6) * (1.0 - x * x) * smoothstep(k * 1.15 - 0.42, k * 1.15 + 0.06, f) * vL.z * smoothstep(0.0, 0.16, k) * pow(1.0 - k, 1.25) * smoothstep(0.6, 2.4, vD);
      if (a < 0.004) discard;
      gl_FragColor = vec4(uCol * a, a * 0.6);
    }`,
})), 'handTrails');
let wish = 0, strong = 0, idle = true, off = true;
const palms = [], _t = new THREE.Vector3(), _e = new THREE.Vector3(), _was = new THREE.Vector3();
export function trailHands(k, color){ wish = k; _c.setHex(color); TU.uCol.value.copy(_c); }
function stepTrails(dt){
  const on = wish > 0, again = on && off; off = !on;
  if (!on) strong = 0; else strong += (wish - strong) * Math.min(1, dt * 9);
  wish = 0;
  if (!on && idle) return;
  if (on) palmPoints(HANDS, player, palms);
  const at = player.group.position, gx = player.vel.x + player.moveVel.x, gz = player.vel.z + player.moveVel.z, go = Math.hypot(gx, gz);
  let any = false;
  for (let h = 0; h < 2; h++){
    const H = hands[h], p = H.p, v = H.v;
    for (let i = 0; i < H.n; i++){ const o = i * 3; H.age[i] += dt; p[o] += v[o] * dt; p[o + 1] += v[o + 1] * dt; p[o + 2] += (v[o + 2] - SWEEP.v) * dt; }
    while (H.n && H.age[H.n - 1] >= LAST) H.n--;
    if (on && dt > 0){
      const q = palms[h], o = H.n > 1 ? 3 : 0; let far = H.n ? Math.hypot(q.x - p[o], q.y - p[o + 1], q.z - p[o + 2]) : 0;
      if (far > 4){ H.n = 0; far = 0; }   // (a jump cut)
      if (H.n < 2 || far >= STEP || again){   // the point under the hand stays there and a new one goes with it
        if (again && H.n) H.k[0] = 0;   // (a new trail, not joined to the old one)
        if (H.n >= N) H.n = N - 1;
        p.copyWithin(3, 0, H.n * 3); v.copyWithin(3, 0, H.n * 3); H.age.copyWithin(1, 0, H.n); H.k.copyWithin(1, 0, H.n); H.s.copyWithin(1, 0, H.n); H.n++; far = 0;
        const w = (H.n > 1 ? H.s[1] : 0) * 0.8 + h * 2.4; v[0] = Math.sin(w) * 0.3; v[1] = 0.15 + Math.sin(w * 1.37 + 1) * 0.2; v[2] = Math.cos(w * 0.9) * 0.3;   // (it wanders off in long slow bends)
      }
      const ox = q.x - at.x, oz = q.z - at.z, out = go > 2 ? Math.abs(ox * gz - oz * gx) / go : Math.hypot(ox, oz);   // (how far out past the body, across the way he goes)
      p[0] = q.x; p[1] = q.y; p[2] = q.z; H.age[0] = 0; H.k[0] = again ? 0 : strong * Math.min(1, Math.max(0, (out - 0.2) / 0.2)); H.s[0] = H.n > 1 ? H.s[1] + Math.hypot(q.x - p[3], q.y - p[4], q.z - p[5]) : 0;
    }
    for (let i = 0; i < N; i++){
      const j = Math.min(i, H.n - 1), o = (h * N + i) * 6, l = (h * N + i) * 8;
      if (j < 0 || i >= H.n){   // nothing there: folded onto the last point
        const e = Math.max(0, H.n - 1) * 3; for (let s = 0; s < 6; s++) tPos[o + s] = p[e + s % 3]; tLook[l + 2] = tLook[l + 6] = 0; continue; }
      const a = Math.max(0, i - 1) * 3, b = Math.min(H.n - 1, i + 1) * 3, c = i * 3, age = H.age[i] / LAST;
      _t.set(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]).cross(_e.set(p[c] - camera.position.x, p[c + 1] - camera.position.y, p[c + 2] - camera.position.z));
      const m = _t.length(), l0 = Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]) * _e.length() || 1, seen = Math.min(1, Math.max(0, (m / l0 - 0.05) / 0.15));   // (seen end on there is nothing to draw)
      const w = (0.016 + 0.12 * Math.pow(age, 0.85)) / (m || 1) * (i && _t.dot(_was) < 0 ? -1 : 1); _was.copy(_t).multiplyScalar(w < 0 ? -1 : 1);   // (one side stays one side where it doubles back)
      for (let s = 0; s < 2; s++){
        const g = s ? w : -w, u = l + s * 4;
        tPos[o + s * 3] = p[c] + _t.x * g; tPos[o + s * 3 + 1] = p[c + 1] + _t.y * g; tPos[o + s * 3 + 2] = p[c + 2] + _t.z * g;
        tLook[u] = s ? 1 : -1; tLook[u + 1] = age; tLook[u + 2] = H.k[i] * seen * (i === H.n - 1 || (i === 0 && !on) ? 0 : 1); tLook[u + 3] = H.s[i];
      }
      any = true;
    }
  }
  idle = !any; trailMesh.visible = any;
  if (any){ aTP.needsUpdate = true; aTL.needsUpdate = true; }
}

/* ---------------- PRESSED AIR ---------------- */
const fronts = AIR_BEND.map(() => ({ on: false, p: new THREE.Vector3(), t: 0, life: 1, r0: 0, r1: 1, push: 0, flat: 0 })), _s = new THREE.Vector3();
let nextFront = 0;
/* r [from, to] m, life s, push: how far the picture is bent at its strongest (share of the front's own size) · flat: 1 it lies along the floor, 0 a ball of it */
export function pressAir(at, o){
  const f = fronts[nextFront]; nextFront = (nextFront + 1) % fronts.length;
  f.on = true; f.p.copy(at); f.t = 0; f.life = o.life; f.r0 = o.r[0]; f.r1 = o.r[1]; f.push = o.push; f.flat = o.flat ?? 1;
}
beforeDraw.push(() => {
  for (let i = 0; i < fronts.length; i++){
    const f = fronts[i], U = AIR_BEND[i]; U.a.w = 0;
    if (!f.on) continue;
    const k = f.t / f.life, share = stillEye() ? 0 : camStyle().leap, r = f.r0 + (f.r1 - f.r0) * (1 - Math.pow(1 - k, 2.2));
    _s.copy(f.p).applyMatrix4(camera.matrixWorldInverse); const deep = -_s.z; if (deep < 1 || !share) continue;
    const tilt = Math.abs(camera.position.y - f.p.y) / Math.max(1, camera.position.distanceTo(f.p)); _s.applyMatrix4(camera.projectionMatrix);
    U.a.set(_s.x * 0.5 + 0.5, _s.y * 0.5 + 0.5, r * camera.projectionMatrix.elements[5] / deep * 0.5, f.push * share * Math.pow(1 - k, 1.3));
    U.b.set(camera.aspect, 1 / Math.max(0.3, 1 - f.flat * (1 - tilt)));
  }
});

/* ---------------- THE WORLD TEARING PAST ---------------- */
const SHUTTER = 0.018, past = { k: 0, wish: 0, v: new THREE.Vector3() }, _back = new THREE.Quaternion();   // s it is open: a film camera's
export function smearPast(k, v){ past.wish = k; past.v.copy(v); }
beforeDraw.push(() => {
  const V = SMEAR.v, k = past.k * (G.paused || stillEye() ? 0 : camStyle().leap); V.w = 0;
  if (k < 0.02 || !player.group) return;
  _back.copy(camera.quaternion).invert(); const at = player.group.position, up = Math.tan(camera.fov * Math.PI / 360), wide = up * camera.aspect;
  _s.copy(at).setY(at.y + 1.05).applyMatrix4(camera.matrixWorldInverse); const deep = -_s.z; if (deep < 1) return;
  SMEAR.eye.set(wide, up); SMEAR.at.set(_s.x / (deep * wide) * 0.5 + 0.5, _s.y / (deep * up) * 0.5 + 0.5, 2 * deep * wide / 0.95, 2 * deep * up / 1.35);
  _s.set(0, 1, 0).applyQuaternion(_back); SMEAR.up.set(_s.x, _s.y, _s.z, 1 / Math.max(0.6, camera.position.y - Math.min(player.groundY || 0, at.y)));
  _s.copy(past.v).multiplyScalar(SHUTTER).applyQuaternion(_back); V.set(_s.x, _s.y, _s.z, k);
});

export function updateAir(dt){
  past.k += (past.wish - past.k) * Math.min(1, dt * (past.wish > past.k ? 22 : 9)); past.wish = dt > 0 ? 0 : past.wish;
  if (dt > 0 && SWEEP.v) for (const f of fronts) f.p.z -= SWEEP.v * dt;
  for (const f of fronts) if (f.on && (f.t += dt) >= f.life) f.on = false;
  stepLines(dt); stepTrails(dt);
}
export const airLive = () => ({ lines: live, trails: trailMesh.visible, fronts: fronts.filter(f => f.on).length });   // for tests
