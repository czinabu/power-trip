// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT A FIGHT IN SPACE IS DRAWN WITH (flight/fight.js): the shots, and fire, sparks and smoke. Three draws in all, however much is going on.
   The shots are one instanced mesh. The fire is one cloud of points that the graphics card moves by itself: each is written
   once, when it is thrown, with where it starts, how it flies and how long it lives. */

import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _d = new THREE.Vector3(), _c = new THREE.Color(), Z = new THREE.Vector3(0, 0, -1), GONE = new THREE.Matrix4().makeScale(0, 0, 0);
const MAX = 160, N = 1800, R = () => Math.random() * 2 - 1;

export function makeFx(){
  const g = new THREE.Group();
  /* ---- shots: a white-hot core in a soft sleeve of its colour ---- */
  const mat = (k, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const rod = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8).rotateX(Math.PI / 2), core = new THREE.InstancedMesh(rod(0.2, 11), mat(1, 1), MAX), glow = new THREE.InstancedMesh(rod(0.62, 13), mat(1.5, 0.75), MAX);
  for (const m of [core, glow]){ m.frustumCulled = false; for (let i = 0; i < MAX; i++){ m.setMatrixAt(i, GONE); m.setColorAt(i, _c.set(0xffffff)); } g.add(m); }
  const shots = Array.from({ length: MAX }, (_, i) => ({ i, on: false, mine: false, pos: new THREE.Vector3(), was: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, dmg: 1, near: false })); let next = 0;
  /* ---- fire, sparks, smoke ---- */
  const geo = new THREE.BufferGeometry(), at = (n) => new THREE.BufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage), A = { position: at(3), vel: at(3), tint: at(3), born: at(4), kind: at(2) };
  for (const k in A) geo.setAttribute(k, A[k]); A.born.array.fill(-99);
  const U = { now: { value: 0 }, px: { value: 600 } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    // born: [when, how long, size at first, size at last] · kind: [0 a spark · 1 fire · 2 smoke · 3 a flash, how soon it is slowed]
    vertexShader: `attribute vec3 vel, tint; attribute vec4 born; attribute vec2 kind; uniform float now, px; varying vec3 vC; varying float vK, vT, vS;
      void main(){ float t = (now - born.x) / born.y; vT = t; vK = kind.x; vS = fract(born.x * 7.31 + position.x); vC = tint;
        float a = max(0.0, now - born.x), d = kind.y; vec3 p = position + vel * (d > 0.0 ? (1.0 - exp(-d * a)) / d : a); vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q;
        gl_PointSize = t < 0.0 || t > 1.0 ? 0.0 : clamp(mix(born.z, born.w, 1.0 - (1.0 - t) * (1.0 - t)) * px / max(1.0, -q.z), 1.5, 700.0); if (t < 0.0 || t > 1.0) gl_Position = vec4(0.0, 0.0, 9.0, 1.0); }`,
    fragmentShader: `varying vec3 vC; varying float vK, vT, vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 u = gl_PointCoord * 2.0 - 1.0; float r = length(u); if (r > 1.0) discard; float soft = 1.0 - r; 
        if (vK < 0.5){ float a = smoothstep(0.0, 0.7, soft) * (1.0 - vT); gl_FragColor = vec4(mix(vC, vec3(1.3), soft * soft * (1.0 - vT)) * a * 1.5, 0.0); return; }
        if (vK > 2.5){ float a = pow(soft, 2.2) * (1.0 - vT) * (1.0 - vT); gl_FragColor = vec4(vC * a * 2.0, 0.0); return; }
        float c = n(u * 2.3 + vS * 40.0) * 0.62 + n(u * 5.1 + vS * 90.0 + vT) * 0.38, body = smoothstep(0.05 + vT * 0.5, 0.45 + vT * 0.5, soft * 1.1 + (c - 0.5) * 0.9 - 0.05);
        if (vK > 1.5){ float a = body * 0.5 * (1.0 - vT); gl_FragColor = vec4(vC * (0.6 + c * 0.6) * a, a); return; }
        float heat = clamp((1.0 - vT * 1.25) * (0.55 + c * 0.8), 0.0, 1.0); vec3 f = mix(vec3(0.05, 0.035, 0.035), vec3(1.0, 0.22, 0.04), smoothstep(0.05, 0.4, heat)); f = mix(f, vec3(1.5, 0.85, 0.35), smoothstep(0.4, 0.75, heat)); f = mix(f, vec3(1.9, 1.75, 1.45), smoothstep(0.75, 1.0, heat));
        float a = body * (1.0 - vT * vT); gl_FragColor = vec4(f * a, a * 0.85); }` }));
  pts.frustumCulled = false; pts.renderOrder = 3; g.add(pts);
  let p = 0, t = 0, dirty = false;
  const put = (kind, pos, vx, vy, vz, col, life, s0, s1, slow) => { const i = p; p = (p + 1) % N; _c.set(col); dirty = true;
    A.position.setXYZ(i, pos.x, pos.y, pos.z); A.vel.setXYZ(i, vx, vy, vz); A.tint.setXYZ(i, _c.r, _c.g, _c.b); A.born.setXYZW(i, t, life, s0, s1); A.kind.setXY(i, kind, slow); };
  const draw = (S) => { _q.setFromUnitVectors(Z, _d.copy(S.vel).normalize()); _m.compose(S.pos, _q, _s); core.setMatrixAt(S.i, _m); glow.setMatrixAt(S.i, _m); };
  const fx = { g, shots,
    fire(pos, dir, speed, life, col, mine, dmg){ const S = shots[next]; next = (next + 1) % MAX; S.on = true; S.mine = mine; S.dmg = dmg; S.life = life; S.near = false; S.pos.copy(pos); S.was.copy(pos); S.vel.copy(dir).multiplyScalar(speed);
      glow.setColorAt(S.i, _c.set(col)); core.setColorAt(S.i, _c.set(col).lerp(WHITE, 0.72)); glow.instanceColor.needsUpdate = core.instanceColor.needsUpdate = true; return S; },
    end(S){ S.on = false; core.setMatrixAt(S.i, GONE); glow.setMatrixAt(S.i, GONE); },
    spark(pos, col, n = 8, v = 40, by = null){ for (let i = 0; i < n; i++) put(0, pos, R() * v + (by ? by.x : 0), R() * v + (by ? by.y : 0), R() * v + (by ? by.z : 0), col, 0.25 + Math.random() * 0.4, 0.9, 0.3, 1.5); },
    flash(pos, col, size, life = 0.12, by = null){ put(3, pos, by ? by.x : 0, by ? by.y : 0, by ? by.z : 0, col, life, size, size * 1.3, 0); },
    puff(pos, vel, size = 2.5, life = 1.1, hot = false){ put(hot ? 1 : 2, pos, vel.x + R() * 3, vel.y + R() * 3, vel.z + R() * 3, 0x3a3a40, life * (0.7 + Math.random() * 0.6), size * 0.5, size * 1.8, 0.6); },
    wake(pos, col, size){ put(0, pos, 0, 0, 0, col, 0.85, size, size * 0.3, 0); },
    /* a ship going up: a flash, fire that swells and dies, smoke behind it, and hot bits thrown a long way. k: how big */
    blast(pos, by, k = 1){
      const b = { x: by.x * 0.35, y: by.y * 0.35, z: by.z * 0.35 };
      fx.flash(pos, 0xffe2b0, 62 * k, 0.3, b); fx.flash(pos, 0xff7a30, 110 * k, 0.5, b);
      for (let i = 0; i < 10; i++) put(2, pos, b.x + R() * 16 * k, b.y + R() * 16 * k, b.z + R() * 16 * k, 0x34323a, 1.7 + Math.random(), 7 * k, 26 * k, 1.1);
      for (let i = 0; i < 22; i++) put(1, pos, b.x + R() * 30 * k, b.y + R() * 30 * k, b.z + R() * 30 * k, 0xffffff, 0.55 + Math.random() * 0.75, 6 * k, 21 * k, 2.6);
      for (let i = 0; i < 46; i++){ const v = (40 + Math.random() * 110) * k; _d.set(R(), R(), R()).normalize(); put(0, pos, b.x + _d.x * v, b.y + _d.y * v, b.z + _d.z * v, 0xffa040, 0.5 + Math.random() * 1.1, 1.5, 0.5, 0.9); }
    },
    step(dt, px){ t += dt; U.now.value = t; U.px.value = px; for (const S of shots) if (S.on) draw(S); core.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; if (dirty){ dirty = false; for (const k in A) A[k].needsUpdate = true; } },
    clear(){ for (const S of shots) if (S.on) fx.end(S); A.born.array.fill(-99); dirty = true; },
    drop(){ g.removeFromParent(); for (const m of [core, glow, pts]){ m.geometry.dispose(); m.material.dispose(); } core.dispose(); glow.dispose(); } };
  return fx;
}
const WHITE = new THREE.Color(1, 1, 1);
