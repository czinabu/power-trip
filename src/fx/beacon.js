// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A BEACON'S TWO PIECES (makeBeacon in game/objectives.js puts them up; every number is in data/beacon-look.js):
     · the RING, flat on the floor: a thin line with a soft glow inside it, and a light going slowly round it;
     · the LIGHT over it, a card that turns about its own upright to face the camera: a low glow that is gone by head height
       and steps aside as you walk in, and a thread of light that only shows from far off.
   Both have a `color` and an `opacity` like any plain material, so whoever recolours or dims a marker sets those (1 is the
   look as designed). Fog doesn't take them: a beacon is there to be found. */
import * as THREE from 'three';
import { BEACON_LOOK } from '../data/beacon-look.js';

const { ring: R, glow: G, thread: T } = BEACON_LOOK;
const f = (n) => Number(n).toFixed(4);

function beaconMat(color, opts){
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...opts });
  m.color = new THREE.Color(color);
  m.uniforms.uColor = { value: m.color };
  m.uniforms.uOpacity = { get value(){ return m.opacity; } };
  return m;
}

const RING_V = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_F = `uniform vec3 uColor; uniform float uOpacity; uniform float uR; varying vec2 vP;
void main(){
  float r = length(vP), d = r - uR, px = max(fwidth(r), 1e-4);
  float w = max(${f(R.line)}, px * ${f(R.px)});
  float line = 1.0 - smoothstep(w * 0.5, w * 0.5 + max(px, w * 0.7), abs(d));
  line *= 1.0 - ${f(R.sweep)} * (0.5 - 0.5 * cos(2.0 * atan(vP.y, vP.x + 1e-5)));
  float in_ = d < 0.0 ? clamp(1.0 + d / min(${f(R.inner)}, uR * 0.8), 0.0, 1.0) : 0.0;
  float glow = in_ * in_ * ${f(R.glow)};
  float dark = d > 0.0 ? (1.0 - smoothstep(w, w * 3.5, d)) * ${f(R.edge)} : 0.0;
  float lit = max(line, glow), a = lit + dark * (1.0 - lit);
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor * mix(0.12, 1.0, lit / a), a * uOpacity);
  #include <colorspace_fragment>
}`;
export function beaconRing(radius, color){
  const inner = Math.max(0, radius - R.inner - 0.05);
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, radius + 0.35, Math.max(48, Math.round(radius * 20)), 1), beaconMat(color, { uniforms: { uR: { value: radius } }, vertexShader: RING_V, fragmentShader: RING_F }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.06;
  return m;
}

// the card: x −1..1 across, y 0..1 up; how wide and high it stands is worked out from how far off the camera is
const CARD = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
const LIGHT_V = `varying float vX; varying float vY; varying float vD; varying float vPx;
void main(){
  vec3 at = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, to = cameraPosition - at;
  vD = length(to); float flat_ = max(length(to.xz), 1e-3);
  vPx = vD * 2.0 / (projectionMatrix[1][1] * 1080.0);
  float w = max(${f(G.wide)}, vPx * ${f(T.px[1] * 6)}), h = mix(${f(T.high[0])}, ${f(T.high[1])}, smoothstep(${f(T.over[0])}, ${f(T.over[1])}, vD));
  vX = position.x * w; vY = position.y * h;
  vec3 side = vec3(to.z, 0.0, -to.x) / flat_;
  gl_Position = projectionMatrix * viewMatrix * vec4(at + side * vX + vec3(0.0, vY, 0.0), 1.0);
}`;
const LIGHT_F = `uniform vec2 uFrom; uniform vec3 uColor; uniform float uOpacity; varying float vX; varying float vY; varying float vD; varying float vPx;
void main(){
  float u = clamp(1.0 - vX * vX / ${f(G.wide * G.wide)}, 0.0, 1.0), k = clamp(1.0 - vY / ${f(G.high)}, 0.0, 1.0);
  float glow = u * u * k * k * smoothstep(0.0, 0.3, vY) * ${f(G.level)} * smoothstep(${f(G.near[0])}, ${f(G.near[1])}, vD);
  float away = smoothstep(${f(T.over[0])}, ${f(T.over[1])}, vD), top = mix(${f(T.high[0])}, ${f(T.high[1])}, away);
  float w = max(${f(T.wide)}, max(vPx, fwidth(vX)) * mix(${f(T.px[0])}, ${f(T.px[1])}, away));
  float t = clamp(1.0 - vY / top, 0.0, 1.0);
  float show = t * smoothstep(uFrom.x, uFrom.y, vD), thread = exp(-vX * vX / (w * w)) * ${f(T.level)} * show;
  float dark = exp(-vX * vX / (w * w * 5.0)) * ${f(T.edge)} * away * show;
  float lit = clamp(glow + thread * (1.0 - glow), 0.0, 1.0), a = lit + dark * (1.0 - lit);
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor * mix(0.12, 1.0, lit / a), clamp(a * uOpacity, 0.0, 1.0));
  #include <colorspace_fragment>
}`;
export function beaconLight(color, alone){
  const m = new THREE.Mesh(CARD.clone(), beaconMat(color, { uniforms: { uFrom: { value: new THREE.Vector2(...(alone ? T.alone : T.from)) } }, vertexShader: LIGHT_V, fragmentShader: LIGHT_F }));
  m.frustumCulled = false;   // (it stands taller than its card says)
  return m;
}
