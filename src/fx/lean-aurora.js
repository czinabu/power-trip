// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S AURORA: the side they lean to, as light that hangs in the air round them (numbers: data/lean-aura.js `aurora`; when and
   how much: player/model/lean-look.js). One mesh a figure, one draw, all of it placed in the vertex shader:
     · three CURTAINS, one outside the other, folding and drifting round the body: rays of light, bright low down and fading as they rise
     · a soft HALO behind the body, a card that turns about its own upright to face the lens
     · the light they throw on the FLOOR.
   It stands upright whatever the body does (a roll, a leap), and trails behind it as it moves. What hangs between the lens and the
   body is thinned out, so the hero and the foe in front of them stay clear */
import * as THREE from 'three';
import { LEAN_AURA } from '../data/lean-aura.js';
import { AURA_T } from '../player/model/styles.js';

const A = LEAN_AURA.aurora, f = n => Number(n).toFixed(4);

let geo = null;
function shape(){   // position: x along (0..1), y up (0..1), z which piece (0 1 2 curtains, 3 halo, 4 floor)
  if (geo) return geo;
  const at = [], ix = [], sheet = (nx, ny, k) => {
    const o = at.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push(i / nx, j / ny, k);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ const a = o + j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  sheet(1, 1, 4); sheet(1, 1, 3); for (let k = 2; k >= 0; k--) sheet(72, 5, k);
  geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setIndex(ix);
  return geo;
}

const VERT = `uniform float uT, uF, uDark; uniform vec3 uLag;
varying vec3 vP; varying vec2 vC; varying float vThin;
void main(){
  vec3 at = modelMatrix[3].xyz, to = cameraPosition - at, p; float k = position.z; vP = position; vC = vec2(0.0); vThin = 1.0;
  vec2 face = to.xz / max(length(to.xz), 1e-3); float big = 1.0 + ${f(A.swell)} * uF;
  if (k < 2.5){
    float a = position.x * 6.2831853, t = uT * mix(1.0, 1.7, uDark), v = position.y;
    vC = vec2(cos(a), sin(a));
    float r = ${f(A.near)} + k * ${f(A.gap)} + 0.10 * sin(a * 3.0 + t * 0.55 + k * 2.1) + 0.06 * sin(a * 7.0 - t * 0.8 + k * 4.0);
    a += 0.22 * sin(a * 2.0 - t * 0.4 + k) + v * 0.25 * sin(t * 0.5 + k * 2.0);
    float low = 0.10 + 0.12 * sin(a * 2.0 + t * 0.6 + k * 1.7), high = ${f(A.high)} * (0.82 + 0.18 * sin(a * 3.0 + t * 0.35 + k * 2.6)) * big;
    r *= big * mix(1.0 + 0.18 * v, 1.0 - 0.28 * v, uDark);          // light opens as it rises, dark draws in
    p = at + vec3(cos(a) * r, low + high * v, sin(a) * r) + uLag * (0.25 + 0.95 * v) * (0.7 + 0.3 * k);
    p += vec3(face.y, 0.0, -face.x) * v * (0.20 * sin(v * 3.6 - t * 0.9 + k * 2.2 + a) + 0.09 * sin(v * 8.0 - t * 1.4 + a * 2.0 + k)) * (0.6 + 0.4 * v);   // it waves as it rises
    vThin = mix(1.0, ${f(A.front)}, smoothstep(-0.35, 0.45, dot(vec2(cos(a), sin(a)), face)));
    vThin *= smoothstep(0.02, 0.75, abs(dot(vec2(cos(a), sin(a)), face)));   // (seen edge on it would stand there as a hard line)
  } else if (k < 3.5){
    vC = vec2(position.x * 2.0 - 1.0, position.y);
    p = at + vec3(face.y, 0.0, -face.x) * vC.x * ${f(A.halo[0])} * big + vec3(0.0, -0.25 + vC.y * ${f(A.halo[1])} * big, 0.0) - vec3(face.x, 0.0, face.y) * 0.4 + uLag * 0.5 * vC.y;
  } else {
    vC = position.xy * 2.0 - 1.0;
    p = at + vec3(vC.x, 0.0, vC.y) * ${f(A.floor[0])} * big + vec3(0.0, 0.04, 0.0);
  }
  vThin *= smoothstep(0.5, 2.0, distance(cameraPosition, p));       // (never a sheet of light across the lens)
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = `uniform float uT, uK, uF, uDark, uGround; uniform vec3 uLow, uTop;
varying vec3 vP; varying vec2 vC; varying float vThin;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(h(i), h(i + vec2(1, 0)), q.x), mix(h(i + vec2(0, 1)), h(i + 1.0), q.x), q.y); }
void main(){
  float t = uT * mix(1.0, 1.7, uDark), g, up;
  if (vP.z < 2.5){
    float v = vP.y; vec2 q = vC * 2.6 + vP.z * 7.3;
    q += (vec2(n(q * 1.3 + t * 0.22), n(q * 1.3 + 17.0 - t * 0.19)) - 0.5) * (1.1 + uDark * v * 1.4);
    float broad = smoothstep(0.2, 0.85, n(q)), ray = n(q * 2.8 + vec2(t * 0.25, v * 0.8)) * 0.8 + n(q * 6.0 - vec2(v * 1.2, t * 0.35)) * 0.2;
    float tall = 0.62 + 0.45 * ray + 0.15 * uF;                      // each ray reaches its own height
    float s = clamp(v / tall, 0.0, 1.0);
    g = broad * (0.45 + 0.75 * smoothstep(0.2, 0.9, ray)) * (0.35 * smoothstep(0.0, 0.2, v) + 0.65 * smoothstep(0.1, 0.55, v)) * pow(1.0 - s, 1.3) * ${f(A.curtain)} * vThin; up = v + (broad - 0.5) * 0.35;
  } else if (vP.z < 3.5){
    vec2 q = vec2(vC.x, vC.y); float y = q.y;
    q.x += (n(vec2(q.x * 1.4 + 3.0, y * 3.0 - t * 0.55)) - 0.5) * 0.7 * smoothstep(0.15, 0.9, y);   // tongues of it lean and curl as they climb
    float body = 1.0 - smoothstep(0.0, 1.0, length(vec2(q.x * (0.85 + 0.35 * y), (y - 0.54) * 1.9)));
    float wisp = n(vec2(q.x * 2.2, y * 2.0 - t * 0.35)) * 0.65 + n(vec2(q.x * 4.6 + 5.0, y * 4.2 - t * 0.55)) * 0.35;
    body = smoothstep(0.0, 0.85, body);   // (even, not brightest at the body: that reads as an outline)
    g = body * (0.22 + 1.25 * smoothstep(0.3, 0.8, wisp)) * ${f(A.halo[2])} * smoothstep(0.02, 0.2, y) * smoothstep(1.0, 0.75, abs(vC.x)) * smoothstep(1.0, 0.8, y) * vThin; up = y + (wisp - 0.5) * 0.3;
  } else {
    float r = length(vC), c = max(0.0, 1.0 - r);
    g = c * c * (0.6 + 0.8 * n(vC * 2.4 + vec2(t * 0.2, -t * 0.16))) * ${f(A.floor[1])} * uGround * vThin; up = 0.0;
  }
  g *= uK; g = g / (1.0 + 0.55 * g); if (g < 0.002) discard;
  vec3 c = mix(uLow, uTop, smoothstep(0.25, 0.85, up));
  c = mix(c, vec3(max(c.r, max(c.g, c.b))), 0.25 * smoothstep(0.5, 1.1, g) * (1.0 - 0.6 * uDark));
  gl_FragColor = vec4(c * g, min(0.85, g * ${f(A.cover)}));  // (it takes a little of what is behind it, so it reads on snow and sand too)
}`;

function make(){
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: AURA_T, uK: { value: 0 }, uF: { value: 0 }, uDark: { value: 0 }, uGround: { value: 1 }, uLag: { value: new THREE.Vector3() }, uLow: { value: new THREE.Color() }, uTop: { value: new THREE.Color() } } });
  const o = new THREE.Mesh(shape(), m);
  o.name = 'aurora'; o.frustumCulled = false; o.renderOrder = 3; o.raycast = () => {}; o.castShadow = o.receiveShadow = false;
  o.userData.noAO = o.userData.noBake = o.userData.passThrough = o.userData.ownLight = true;   // (ownLight: world/charfade.js leaves it as it is)
  return Object.assign(o, { was: new THREE.Vector3(), at: -1 });
}

const _p = new THREE.Vector3();
/* lay it round one figure (T.group: feet at its origin). w: how strong, 0 for none · F: how far into a flare */
export function layAurora(T, S, w, F, dark){
  let o = T.aurora;
  if (!w){ if (o) o.visible = false; return; }
  if (!T.group) return;
  if (!o) o = T.aurora = make();
  if (o.parent !== T.group) T.group.add(o);
  const U = o.material.uniforms, t = AURA_T.value;
  T.group.getWorldPosition(_p);
  const dt = t - o.at;
  if (!o.visible || dt < 0 || dt > 0.25 || o.was.distanceToSquared(_p) > 9){ U.uLag.value.set(0, 0, 0); o.was.copy(_p); o.at = t; }   // (just put here: nothing to trail)
  else if (dt > 0){
    _p.sub(o.was); o.was.add(_p); _p.multiplyScalar(-A.trail / dt); if (_p.length() > A.trailMax) _p.setLength(A.trailMax);
    U.uLag.value.lerp(_p, 1 - Math.exp(-dt * 5)); o.at = t;
  }
  o.visible = true; U.uK.value = w; U.uF.value = F; U.uDark.value = dark ? 1 : 0;
  U.uLow.value.setRGB(...S.low); U.uTop.value.setRGB(...S.top);
  const air = T.grounded === false ? 0 : 1; U.uGround.value += (air - U.uGround.value) * Math.min(1, Math.max(0, dt) * 8);
}
