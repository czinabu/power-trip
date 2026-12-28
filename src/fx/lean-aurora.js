// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S AURA: the side they lean to, coming off their own body (numbers: data/lean-aura.js `aurora`; when and how much:
   player/model/lean-look.js). It has no shape of its own: just before each drawing the figure's bones are laid flat on the lens, and the
   shader works out how far every pixel is from the nearest one. So it follows each arm and leg through every pose. One mesh, one draw:
     · the FIELD, a card behind the body, thickest at the bones and gone a little way out
         light: the Jedi is a BEACON, soft rays that flow outward from the chest
         dark:  the Jedi is a SHADOW, darkness that clings to the limbs and pulls off them in tongues, upward and behind as they move
     · a thin VEIL of the same in front, so the body stands in it and not before it (a glow that stops at the body's edge is an outline)
     · what they throw on the FLOOR
     · MOTES, a few soft points that come off the body itself and go out. They live in the shader alone
   Light is a pale haze you see through. Dark hides what is behind it and gives off next to nothing */
import * as THREE from 'three';
import { LEAN_AURA } from '../data/lean-aura.js';
import { AURA_T } from '../player/model/styles.js';

const A = LEAN_AURA.aurora, f = n => Number(n).toFixed(4);

// the body as lines from bone to bone: [from, to, how thick, m]. The first is the trunk, which the light flows out from
const PTS = [r => r.chest, r => r.hips, r => r.head, r => r.armL.sh, r => r.armL.el, r => r.armL.wr, r => r.armR.sh, r => r.armR.el, r => r.armR.wr,
  r => r.legL.hip, r => r.legL.knee, r => r.legL.ank, r => r.legR.hip, r => r.legR.knee, r => r.legR.ank];
const UP = PTS.map((p, i) => i === 0 ? 0.18 : i === 2 ? 0.12 : 0);   // the chest's and the head's middles sit over their joints
const SEG = [[0, 1, 0.17], [2, 0, 0.1], [3, 4, 0.07], [4, 5, 0.05], [6, 7, 0.07], [7, 8, 0.05], [9, 10, 0.1], [10, 11, 0.06], [12, 13, 0.1], [13, 14, 0.06]];
const N = PTS.length, M = SEG.length;

let geo = null;
function shape(){   // position: x along (0..1), y up (0..1), z which piece (0 field, 1 veil, 4 floor, 10.. motes)
  if (geo) return geo;
  const at = [], ix = [];
  for (const k of [4, 0, ...Array.from({ length: A.motes.n }, (_, i) => 10 + i), 1]){
    const o = at.length / 3; at.push(0, 0, k, 1, 0, k, 0, 1, k, 1, 1, k); ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setIndex(ix);
  return geo;
}

const VERT = `uniform float uT, uF, uDark, uK, uDist; uniform vec3 uLag, uFwd, uRight, uUp, uMid, uJ[${N}];
float h1(float x){ return fract(sin(x * 91.345) * 47453.5453); }
varying vec3 vP; varying vec2 vC; varying float vThin, vHigh;
void main(){
  vec3 at = modelMatrix[3].xyz, p; float k = position.z; vP = position; vC = position.xy * 2.0 - 1.0; vThin = 1.0; float big = 1.0 + ${f(A.swell)} * uF;
  if (k < 1.5){   // a card square to the lens; vC: metres from the chest, across and up, at the body's own distance
    vC *= vec2(${f(A.card[0])}, ${f(A.card[1])}) * big; vC.y -= 0.25;
    float deep = k < 0.5 ? ${f(A.behind)} : -min(${f(A.behind)}, uDist * 0.3);
    p = cameraPosition + (uFwd * uDist + uRight * (vC.x + uMid.x) + uUp * (vC.y + uMid.y)) * (1.0 + deep / uDist);
  } else if (k > 9.5){
    float i = k - 10.0, s1 = h1(i + 1.0), s2 = h1(i + 31.7), s3 = h1(i + 77.1), life = mix(1.8, 3.2, s1);
    float turn = uT / life + s2 * 9.0, u = fract(turn), n = floor(turn), t = uT;
    vec3 from = uJ[int(floor(h1(i * 3.1 + n * 1.7) * ${f(N - 0.01)}))], mid = uJ[0], out3 = from - mid; out3.y *= 0.4;
    float a = 6.2831853 * h1(i * 1.9 + n); out3 = normalize(out3 + vec3(cos(a), 0.3, sin(a)) * 0.35);
    vec3 c = from + out3 * (0.08 + ${f(A.motes.reach)} * u * mix(0.5, 1.0, s3) * (big + 0.4 * uF)) + vec3(0.0, mix(0.15, 0.45, uDark) * u * u, 0.0);
    c.xz += vec2(sin(t * 1.1 + s1 * 40.0), cos(t * 0.9 + s2 * 40.0)) * 0.08 * u; c += uLag * 1.6 * u;
    float d = distance(cameraPosition, c), size = mix(${f(A.motes.size[0])}, ${f(A.motes.size[1])}, s2 * s2) * (1.0 - 0.45 * u);
    size = max(size, d * 0.0045);                                     // never smaller than a few pixels
    vec3 fw = normalize(cameraPosition - c), sd = normalize(vec3(fw.z, 0.0, -fw.x)), upw = cross(fw, sd);
    p = c + (sd * vC.x + upw * vC.y) * size * 3.0;                    // (three times: the glow round the point)
    vThin = smoothstep(0.0, 0.2, u) * smoothstep(1.0, 0.45, u) * step(s1 * 0.9, uK * 0.8 + uF) * ${f(A.motes.glow)};
    vP.y = u;
  } else p = at + vec3(vC.x, 0.0, vC.y) * ${f(A.floor[0])} * big + vec3(0.0, 0.04, 0.0);
  vHigh = p.y - at.y;
  vThin *= smoothstep(0.5, 2.0, distance(cameraPosition, p));       // (never a sheet of light across the lens)
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = `uniform float uT, uK, uF, uDark, uGround, uCover; uniform vec3 uLow, uTop; uniform vec4 uSeg[${M}]; uniform float uFat[${M}]; uniform vec2 uLag2;
varying vec3 vP; varying vec2 vC; varying float vThin, vHigh;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(h(i), h(i + vec2(1, 0)), q.x), mix(h(i + vec2(0, 1)), h(i + 1.0), q.x), q.y); }
float off(vec2 p){   // how far from the body, m: every limb counts, melted together
  float s = 0.0;
  for (int i = 0; i < ${M}; i++){ vec2 a = uSeg[i].xy, b = uSeg[i].zw - a, q = p - a; s += exp(-9.0 * max(0.0, length(q - b * clamp(dot(q, b) / max(dot(b, b), 1e-4), 0.0, 1.0)) - uFat[i])); }
  return max(0.0, -log(max(s, 1e-7)) / 9.0);
}
float flow(vec2 p, float t){   // noise that keeps running outward from the chest
  float a = fract(t), b = fract(t + 0.5);
  return mix(n(p * (1.5 - 0.8 * a) + floor(t) * 7.3), n(p * (1.5 - 0.8 * b) + floor(t + 0.5) * 7.3 + 31.0), abs(1.0 - 2.0 * a));
}
void main(){
  if (vP.z > 4.5){   // soft all the way in: a hard white heart sparkles
    float r = length(vC), c = max(0.0, 1.0 - r), a = (0.4 * c * c + 0.6 * c * c * c * c) * vThin;
    if (a < 0.003) discard;
    gl_FragColor = vec4(mix(uLow, uTop, vP.y * 0.7) * a, a * uDark * 0.5); return;
  }
  float g, up;
  if (vP.z < 1.5){
    vec2 p = vC, dir = p / max(length(p), 0.05);
    if (uDark < 0.5){
      float d = off(p - uLag2 * 0.5 * smoothstep(0.0, 0.8, length(p)));
      float ray = 0.6 * n(dir * 3.2 + vec2(uT * 0.13, -uT * 0.09)) + 0.4 * n(dir * 7.5 - vec2(uT * 0.1, uT * 0.16));   // the same all along its way out
      float reach = ${f(A.reach[0])} * (0.55 + 0.95 * smoothstep(0.25, 0.75, ray)) * (1.0 + ${f(A.swell)} * uF);
      g = exp(-d / reach) * (0.7 + 0.6 * flow(p * 2.0, uT * 0.35)) * ${f(A.field[0])};
      up = 0.2 + d * 0.9;
    } else {
      float t = uT * 0.7, w1 = n(p * 3.2 + vec2(0.0, -t * 1.3)), w2 = n(p * 7.0 + vec2(5.0 + t * 0.3, -t * 2.1));
      float lick = smoothstep(0.35, 0.8, w1 * 0.65 + w2 * 0.35);
      vec2 q = p + (vec2(w2, w1) - 0.5) * 0.16 - vec2(0.0, ${f(A.lick)} * lick * (1.0 + uF)) - uLag2 * (0.25 + 0.9 * lick);   // (looked up lower and further on: so it stretches up and behind)
      float d = off(q), d0 = off(p);
      g = max(exp(-d / ${f(A.reach[1])}) * (0.45 + 0.75 * w1), 0.8 * exp(-d0 / ${f(A.reach[1])})) * ${f(A.field[1])};
      up = 0.1 + d0 * 1.4;
    }
    g *= smoothstep(1.0, 0.7, abs(vP.x * 2.0 - 1.0)) * smoothstep(1.0, 0.7, abs(vP.y * 2.0 - 1.0)) * smoothstep(0.0, 0.35, vHigh) * vThin;
    if (vP.z > 0.5) g *= mix(${f(A.veil[0])}, ${f(A.veil[1])}, uDark);
  } else {
    float r = length(vC), c = max(0.0, 1.0 - r);
    g = c * c * (0.6 + 0.8 * n(vC * 2.4 + vec2(uT * 0.2, -uT * 0.16))) * mix(${f(A.floor[1])}, ${f(A.floor[2])}, uDark) * uGround * vThin; up = 0.0;
  }
  g *= uK; g = g / (1.0 + 0.55 * g); if (g < 0.002) discard;
  vec3 c = mix(uLow, uTop, smoothstep(0.15, 0.85, up));
  if (uDark > 0.5) c += uTop * 1.6 * pow(1.0 - min(1.0, g * 1.4), 2.0);   // a dull red where the shadow thins out, so it still shows in a dark place
  gl_FragColor = vec4(c * g, 0.82 * (1.0 - exp(-g * uCover * 1.2)));  // (it takes a little of what is behind it, so it reads on snow and sand too)
}`;

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Vector3(), XY = PTS.map(() => new THREE.Vector2());
/* the bones as this lens sees them, taken just before it is drawn: the pose is final by then, and it holds for any camera */
function flat(renderer, scene, cam){
  const U = this.material.uniforms, rig = this.rig, J = U.uJ.value;
  if (!rig) return;
  const e = cam.matrixWorld.elements; _e.set(e[12], e[13], e[14]); _r.set(e[0], e[1], e[2]).normalize(); _u.set(e[4], e[5], e[6]).normalize(); _f.set(-e[8], -e[9], -e[10]).normalize();
  for (let i = 0; i < N; i++){ const m = PTS[i](rig).matrixWorld.elements; J[i].set(m[12] + m[4] * UP[i], m[13] + m[5] * UP[i], m[14] + m[6] * UP[i]); }
  const D = Math.max(0.6, _q.copy(J[0]).sub(_e).dot(_f));
  for (let i = 0; i < N; i++){ _q.copy(J[i]).sub(_e); const k = D / Math.max(0.3, _q.dot(_f)); XY[i].set(_q.dot(_r) * k, _q.dot(_u) * k); }
  U.uMid.value.set(XY[0].x, XY[0].y, 0); U.uDist.value = D; U.uFwd.value.copy(_f); U.uRight.value.copy(_r); U.uUp.value.copy(_u);
  U.uLag2.value.set(U.uLag.value.dot(_r), U.uLag.value.dot(_u));
  const c = XY[0];
  for (let i = 0; i < M; i++){ const a = XY[SEG[i][0]], b = XY[SEG[i][1]]; U.uSeg.value[i].set(a.x - c.x, a.y - c.y, b.x - c.x, b.y - c.y); }
  this.material.uniformsNeedUpdate = true;
}

function make(){
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: AURA_T, uK: { value: 0 }, uF: { value: 0 }, uDark: { value: 0 }, uGround: { value: 1 }, uCover: { value: 0 }, uDist: { value: 5 }, uFwd: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() },
      uJ: { value: PTS.map(() => new THREE.Vector3()) }, uSeg: { value: SEG.map(() => new THREE.Vector4()) }, uFat: { value: SEG.map(s => s[2]) }, uLag2: { value: new THREE.Vector2() }, uLag: { value: new THREE.Vector3() }, uLow: { value: new THREE.Color() }, uTop: { value: new THREE.Color() } } });
  const o = new THREE.Mesh(shape(), m);
  o.name = 'aurora'; o.frustumCulled = false; o.renderOrder = 3; o.raycast = () => {}; o.castShadow = o.receiveShadow = false;
  o.userData.noAO = o.userData.noBake = o.userData.passThrough = o.userData.ownLight = true;   // (ownLight: world/charfade.js leaves it as it is)
  o.onBeforeRender = flat;
  return Object.assign(o, { rig: null, was: new THREE.Vector3(), at: -1 });
}

const _p = new THREE.Vector3();
/* lay it round one figure (T.group: feet at its origin). w: how strong, 0 for none · F: how far into a flare */
export function layAurora(T, S, w, F, dark){
  let o = T.aurora;
  if (!w){ if (o) o.visible = false; return; }
  if (!T.group || !T.rig) return;
  if (!o) o = T.aurora = make();
  o.rig = T.rig;
  if (o.parent !== T.group) T.group.add(o);
  const U = o.material.uniforms, t = AURA_T.value;
  T.group.getWorldPosition(_p);
  const dt = t - o.at;
  if (!o.visible || dt < 0 || dt > 0.25 || o.was.distanceToSquared(_p) > 9){ U.uLag.value.set(0, 0, 0); o.was.copy(_p); o.at = t; }   // (just put here: nothing to trail)
  else if (dt > 0){
    _p.sub(o.was); o.was.add(_p); _p.multiplyScalar(-A.trail / dt); if (_p.length() > A.trailMax) _p.setLength(A.trailMax);
    U.uLag.value.lerp(_p, 1 - Math.exp(-dt * 5)); o.at = t;
  }
  o.visible = true; U.uK.value = w; U.uF.value = F; U.uDark.value = dark ? 1 : 0; U.uCover.value = S.cover;
  U.uLow.value.setRGB(...S.low); U.uTop.value.setRGB(...S.top);
  const air = T.grounded === false ? 0 : 1; U.uGround.value += (air - U.uGround.value) * Math.min(1, Math.max(0, dt) * 8);
}
