// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S AURORA: the side they lean to, as light that hangs in the air round them (numbers: data/lean-aura.js `aurora`; when and
   how much: player/model/lean-look.js). One mesh a figure, one draw, all of it placed in the vertex shader:
     · three CURTAINS, one outside the other, folding and drifting round the body: rays of light, bright low down and fading as they rise
     · a soft HALO behind the body, a card that turns about its own upright to face the lens
     · the light they throw on the FLOOR
     · WISPS, faint threads that wind up round the body and die away
     · MOTES, a few soft points that lift off, drift and go out. They live in the shader alone: nothing is moved from here, and a weaker lean
       shows fewer of them.
   For light all of it is a pale haze you see through. For dark it is a SHADOW: it hides what is behind it and gives off next to nothing.
   It stands upright whatever the body does (a roll, a leap), and trails behind it as it moves. What hangs between the lens and the
   body is thinned out, so the hero and the foe in front of them stay clear */
import * as THREE from 'three';
import { LEAN_AURA } from '../data/lean-aura.js';
import { AURA_T } from '../player/model/styles.js';

const A = LEAN_AURA.aurora, f = n => Number(n).toFixed(4);

let geo = null;
function shape(){   // position: x along (0..1), y up (0..1), z which piece (0 1 2 curtains, 3 halo, 4 floor, 5.. wisps, 10.. motes)
  if (geo) return geo;
  const at = [], ix = [], sheet = (nx, ny, k) => {
    const o = at.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push(i / nx, j / ny, k);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ const a = o + j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  sheet(1, 1, 4); sheet(1, 1, 3); for (let k = 2; k >= 0; k--) sheet(72, 5, k);
  for (let i = 0; i < A.wisps.n; i++) sheet(40, 1, 5 + i);
  for (let i = 0; i < A.motes.n; i++) sheet(1, 1, 10 + i);
  geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setIndex(ix);
  return geo;
}

const VERT = `uniform float uT, uF, uDark, uK; uniform vec3 uLag;
float h1(float x){ return fract(sin(x * 91.345) * 47453.5453); }
vec3 wind(float i, float u, float t, float big){   // where along its way round the body a wisp is
  float dir = mod(i, 2.0) < 0.5 ? 1.0 : -1.0, a = dir * (t * 1.15 + u * 2.6) + i * 2.1;
  float y = 1.15 + 0.85 * sin(t * 0.47 + i * 2.4 + u * 1.1) + 0.12 * sin(u * 6.0 + t), R = (0.62 + 0.14 * sin(t * 0.7 + u * 2.0 + i)) * big;
  return vec3(cos(a) * R, y, sin(a) * R);
}
varying vec3 vP; varying vec2 vC; varying float vThin;
void main(){
  vec3 at = modelMatrix[3].xyz, to = cameraPosition - at, p; float k = position.z; vP = position; vC = vec2(0.0); vThin = 1.0;
  vec2 face = to.xz / max(length(to.xz), 1e-3); float big = 1.0 + ${f(A.swell)} * uF;
  if (k < 2.5){
    float a = position.x * 6.2831853, t = uT * mix(1.0, 0.8, uDark), v = position.y;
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
  } else if (k > 9.5){
    float i = k - 10.0, s1 = h1(i + 1.0), s2 = h1(i + 31.7), s3 = h1(i + 77.1), life = mix(2.2, 4.0, s1) * mix(1.0, 1.15, uDark);
    float turn = uT / life + s2 * 9.0, u = fract(turn), n = floor(turn), a = 6.2831853 * h1(i * 3.1 + n * 1.7), t = uT;
    float R = mix(0.3, ${f(A.motes.reach)}, h1(i + n * 5.3)) * (big + 0.5 * uF * u);
    vec3 c = vec3(cos(a) * R, mix(0.05, 1.5, h1(i * 1.9 + n)) + u * mix(0.7, 0.9, uDark) * mix(0.6, 1.2, s3), sin(a) * R);
    c.xz += vec2(sin(t * 1.1 + s1 * 40.0 + u * 4.0), cos(t * 0.9 + s2 * 40.0 + u * 5.0)) * mix(0.10, 0.17, uDark) * u;
    c += at + uLag * (0.3 + 2.2 * u);                                 // (the older it is, the further behind they leave it)
    float d = distance(cameraPosition, c), soft = step(0.86, s3);     // a few are big and dim, out of focus
    float size = mix(${f(A.motes.size[0])}, ${f(A.motes.size[1])}, s2 * s2) * (1.0 - 0.45 * u) * mix(1.0, 2.2, soft);
    size = max(size, d * 0.0045);                                     // never smaller than a few pixels
    vC = position.xy * 2.0 - 1.0;
    vec3 fw = normalize(cameraPosition - c), sd = normalize(vec3(fw.z, 0.0, -fw.x)), upw = cross(fw, sd);
    p = c + (sd * vC.x + upw * vC.y) * size * 3.0;                    // (three times: the glow round the point)
    vThin = smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.55, u) * (0.8 + 0.2 * sin(t * mix(1.3, 2.4, uDark) + s1 * 60.0)) * mix(1.0, 0.28, soft)
      * step(s1 * 0.9, uK * 0.8 + uF) * ${f(A.motes.glow)};
    vP.y = u;
  } else if (k > 4.5){
    float i = k - 5.0, u = position.x, t = uT * mix(1.0, 0.7, uDark); vC = vec2(u, position.y * 2.0 - 1.0);
    vec3 c = wind(i, u, t, big), e = wind(i, u + 0.02, t, big) - c; c += at + uLag * (0.4 + 0.9 * (1.0 - u));
    vec3 sd = normalize(cross(e, cameraPosition - c)); float d = distance(cameraPosition, c);
    p = c + sd * vC.y * max(${f(A.wisps.wide)}, d * 0.006) * (0.25 + 0.75 * u);
    vThin = mix(1.0, ${f(A.wisps.front)}, smoothstep(-0.2, 0.5, dot(normalize(c.xz - at.xz), face))) * u * u * smoothstep(1.0, 0.96, u) * smoothstep(0.1 + i * 0.12, 0.5 + i * 0.12, uK + uF) * ${f(A.wisps.glow)};
  } else {
    vC = position.xy * 2.0 - 1.0;
    p = at + vec3(vC.x, 0.0, vC.y) * ${f(A.floor[0])} * big + vec3(0.0, 0.04, 0.0);
  }
  vThin *= smoothstep(0.5, 2.0, distance(cameraPosition, p));       // (never a sheet of light across the lens)
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = `uniform float uT, uK, uF, uDark, uGround, uCover; uniform vec3 uLow, uTop;
varying vec3 vP; varying vec2 vC; varying float vThin;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(h(i), h(i + vec2(1, 0)), q.x), mix(h(i + vec2(0, 1)), h(i + 1.0), q.x), q.y); }
void main(){
  if (vP.z > 4.5){   // light itself, soft all the way in (a hard white heart sparkles): nothing behind it is hidden, but for the dark's, which are flecks and threads of shadow
    float r = vP.z > 9.5 ? length(vC) : abs(vC.y), c = max(0.0, 1.0 - r), a = (0.4 * c * c + 0.6 * c * c * c * c) * vThin;
    if (a < 0.003) discard;
    vec3 col = mix(uLow, uTop, vP.z > 9.5 ? vP.y * 0.7 : 0.35 * (1.0 - vC.x));
    gl_FragColor = vec4(mix(col, vec3(1.0), 0.25 * c * c * (1.0 - uDark)) * a, a * uDark * (vP.z > 9.5 ? 0.35 : 1.6)); return;
  }
  float t = uT * mix(1.0, 0.8, uDark), g, up;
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
  if (uDark > 0.5) c += uTop * 1.6 * pow(1.0 - min(1.0, g * 1.4), 2.0);   // a dull red where the shadow thins out, so it still shows in a dark place
  c = mix(c, vec3(max(c.r, max(c.g, c.b))), 0.25 * smoothstep(0.5, 1.1, g) * (1.0 - 0.6 * uDark));
  gl_FragColor = vec4(c * g, 0.82 * (1.0 - exp(-g * uCover * 1.2)));  // (it takes a little of what is behind it, so it reads on snow and sand too)
}`;

function make(){
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: AURA_T, uK: { value: 0 }, uF: { value: 0 }, uDark: { value: 0 }, uGround: { value: 1 }, uCover: { value: 0 }, uLag: { value: new THREE.Vector3() }, uLow: { value: new THREE.Color() }, uTop: { value: new THREE.Color() } } });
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
  o.visible = true; U.uK.value = w; U.uF.value = F; U.uDark.value = dark ? 1 : 0; U.uCover.value = S.cover;
  U.uLow.value.setRGB(...S.low); U.uTop.value.setRGB(...S.top);
  const air = T.grounded === false ? 0 : 1; U.uGround.value += (air - U.uGround.value) * Math.min(1, Math.max(0, dt) * 8);
}
