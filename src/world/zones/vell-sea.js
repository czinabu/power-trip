// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE STORM SEA (data/zone-vell.js SWELLS, TOLL, LEE): the same sum as seaY, worked out on the graphics card, so what lifts a boat is what you see.
     · one round net of water that travels with the camera, fine at your feet and wide at the horizon; a swell too short for the net out there is
       left to the shading, so nothing shimmers;
     · a second net, long and narrow, that travels with the Tollman, so he is the same wave from a kilometre away as from the foot of him;
     · lee and shore come from one small picture of the whole sea (leeMaps): how still it lies, and how far off the land is.
   SEA_U is what turns it. World/zones/vell-sets.js puts it down; stepSea moves it on. */

import * as THREE from 'three';
import { qualityLevel } from '../../engine/quality.js';
import { farHaze } from '../ink.js';
import { rng } from '../shapes.js';
import { picture } from './thane-sets.js';
import { CLOCK, LEE, MID, SEA, SHELTER, SUN, SWELLS, TOLL, leeMaps, tollZ } from '../../data/zone-vell.js';

const f = (n) => (+n).toFixed(6), FAR = 2600, ROWS = [-88, 66], CUT = [-82, 60];
export const SEA_U = { uSt: { value: 0 }, uZt: { value: 1e5 }, uPh: { value: new THREE.Vector4() }, uLee: { value: null }, uRip: { value: null }, uSun: { value: new THREE.Vector3(0, 0.3, -1) },
  uDeep: { value: new THREE.Color() }, uBody: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() }, uGold: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() } };

/* the sum itself. `lt`: lee and shore; `r`: how far off (short swells leave the net out there); g: which way it leans; hn: how near a crest, 0 to 1 */
const PEAK = SWELLS.reduce((n, s) => n + s.a * 2 * (1 - MID), 0);
export const SEA_GLSL = `
uniform float uSt, uZt; uniform vec4 uPh; uniform sampler2D uLee, uRip;
vec2 leeShore(vec2 p){ vec4 c = texture2D(uLee, ((p + ${f(LEE.half)}) / ${f(LEE.cell)} + 0.5) / ${f(LEE.n)}); return vec2(c.r, c.g * 64.0); }
float tollLine(float x){ return sin(x * 0.0085 + 0.6) * ${f(TOLL.bow)}; }
float tollOff(vec2 p){ return p.y - uZt - tollLine(p.x); }
float tollY(float d, out float lean){ float s = d > 0.0 ? ${f(TOLL.face)} : ${f(TOLL.back)}, q = d / s, h = (d - ${f(TOLL.ahead)}) / 24.0, a = ${f(TOLL.tall)} * exp(-q * q), b = ${f(TOLL.hollow)} * exp(-h * h); lean = -2.0 * q / s * a + 2.0 * h / 24.0 * b; return a - b; }
float seaH(vec2 p, vec2 lt, float r, out vec2 g, out float hn){
  float h = 0.0, e, k; g = vec2(0.0); hn = 0.0;
${SWELLS.map((s, i) => `  k = 1.0 - smoothstep(${f(s.L * 3)}, ${f(s.L * 6)}, r); e = exp(sin(dot(p, vec2(${f(s.kx)}, ${f(s.kz)})) + uPh[${i}]) - 1.0); h += ${f(s.a * 2)} * (e - ${f(MID)}) * k; g += vec2(${f(s.kx)}, ${f(s.kz)}) * (${f(s.a * 2)} * e * cos(dot(p, vec2(${f(s.kx)}, ${f(s.kz)})) + uPh[${i}]) * k);`).join('\n')}
  hn = h * ${f(1 / PEAK)}; float s = 1.0 - 0.88 * lt.x; h *= s; g *= s; hn *= s;
  float d = tollOff(p); if (d < 140.0 && d > -190.0){ float l, t = tollY(d, l); s = 1.0 - ${f(SHELTER)} * lt.x; h += t * s; l *= s; g += vec2(-l * cos(p.x * 0.0085 + 0.6) * ${f(0.0085 * TOLL.bow)}, l); }
  return h + ${f(SEA)};
}
`;

/* RIPPLES: a square of small water that repeats: which way it leans (r, g), cloud (b) and the lace that foam makes (a) */
function ripples(){
  const n = 256, R = rng(31), H = new Float32Array(n * n), L = new Float32Array(n * n), out = new Uint8Array(n * n * 4), at = (i, j) => ((j & (n - 1)) * n) + (i & (n - 1));
  for (const [c, a] of [[8, 1], [16, 0.55], [32, 0.3], [64, 0.16]]){ const g = Float32Array.from({ length: c * c }, () => R()), s = n / c, w = (t) => t * t * (3 - 2 * t); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const u = i / s, v = j / s, x = u | 0, y = v | 0, p = w(u - x), q = w(v - y), G = (k, l) => g[(l % c) * c + k % c]; H[j * n + i] += a * ((G(x, y) * (1 - p) + G(x + 1, y) * p) * (1 - q) + (G(x, y + 1) * (1 - p) + G(x + 1, y + 1) * p) * q); } }
  const c = 12, s = n / c, P = Array.from({ length: c * c }, () => [R(), R()]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const u = i / s, v = j / s, x = u | 0, y = v | 0; let a = 9, b = 9; for (let l = -1; l <= 1; l++) for (let k = -1; k <= 1; k++){ const q = P[((y + l + c) % c) * c + (x + k + c) % c], d = Math.hypot(x + k + q[0] - u, y + l + q[1] - v); if (d < a){ b = a; a = d; } else if (d < b) b = d; } L[j * n + i] = 1 - Math.min(1, (b - a) * 2.2); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.set([128 + 420 * (H[at(i + 1, j)] - H[at(i - 1, j)]), 128 + 420 * (H[at(i, j + 1)] - H[at(i, j - 1)]), H[j * n + i] / 2.01 * 255, L[j * n + i] * 255].map(v => Math.max(0, Math.min(255, v))), (j * n + i) * 4);
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const leeBytes = (d) => { const { on, shore, n } = leeMaps(); for (let i = 0; i < n * n; i++){ d[i * 4] = on[i] * 255; d[i * 4 + 1] = Math.min(255, shore[i] * 255 / 64); } return d; };
/* the ship has gone from where she was, and the water knows it */
export function freshLee(){ const t = SEA_U.uLee.value; if (t){ leeBytes(t.image.data); t.needsUpdate = true; } }
function leeTex(){
  const { n } = LEE, d = leeBytes(new Uint8Array(n * n * 4));
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

function material(strip){
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SEA_U);
    sh.vertexShader = 'varying vec3 vSea;\n' + SEA_GLSL + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; { vec2 p = vec2(position.x + cameraPosition.x, ${strip ? 'uZt + tollLine(position.x + cameraPosition.x) + position.z' : 'position.z + cameraPosition.z'}), g; float hn; transformed = vec3(p.x, seaH(p, leeShore(p), distance(p, cameraPosition.xz), g, hn), p.y); vSea = transformed; }`);
    sh.fragmentShader = `varying vec3 vSea; uniform vec3 uSun, uDeep, uBody, uGlow, uFoam, uGold, uLow, uHigh;\n` + SEA_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `
  {
    vec2 p = vSea.xz, g, lt = leeShore(p); float hn, r = distance(cameraPosition, vSea), d = tollOff(p);
    ${strip ? '' : `if (d > ${f(CUT[0])} && d < ${f(CUT[1])}) discard;`}
    float h = seaH(p, lt, r * 0.4, g, hn), calm = 1.0 - 0.75 * lt.x, tall = d > -190.0 && d < 140.0 ? exp(-d * d / (d > 0.0 ? ${f(TOLL.face ** 2)} : ${f(TOLL.back ** 2)})) * (1.0 - ${f(SHELTER)} * lt.x) : 0.0;
    vec4 a = texture2D(uRip, p * 0.041 + uSt * vec2(0.012, 0.034)), b = texture2D(uRip, p * 0.0113 - uSt * vec2(0.006, -0.013)), c = texture2D(uRip, p * 0.17 + uSt * vec2(-0.05, 0.08));
    float near = 1.0 / (1.0 + r * 0.02);
    g += ((a.xy - 0.5) * 0.62 + (b.xy - 0.5) * 0.7) * calm * (0.35 + 0.65 * near) + (c.xy - 0.5) * 0.4 * near * (0.4 + 0.6 * calm);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = (cameraPosition - vSea) / r, q = reflect(-v, n); q.y = abs(q.y);
    float to = max(dot(normalize(q.xz + 1e-4), normalize(uSun.xz)), 0.0), low = 1.0 - smoothstep(0.0, 0.55, q.y);
    vec3 sky = mix(uHigh, uLow, low * (0.35 + 0.65 * to)); sky += uGold * (pow(to, 7.0) * low * 0.55);
    // the water itself: dark in the hollows, and lit through from behind where a hill of it stands up against the sun
    float up = clamp(0.42 + hn * 0.75 + tall * 0.5, 0.0, 1.0), through = pow(max(dot(-v, normalize(vec3(uSun.x, 0.16, uSun.z))), 0.0), 2.0), steep = clamp(length(g) * 1.2, 0.0, 1.0);
    vec3 body = mix(uDeep, uBody, up * up * 0.8 + 0.1); body += uGlow * (smoothstep(0.35, 1.0, up) * (0.16 + 0.84 * through) * (0.3 + 0.7 * steep)) * (0.55 + tall * 0.5);
    body = mix(body, uGlow * 0.72, (1.0 - smoothstep(2.0, 26.0, lt.y)) * 0.42);
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0); fres *= 0.86 / (1.0 + r * 0.0009);
    vec3 col = mix(body, sky, fres); col += uGold * (pow(max(dot(q, uSun), 0.0), 140.0) * 1.5 + pow(max(dot(q, uSun), 0.0), 24.0) * 0.16);
    // foam: on the crests, torn; streaked down the backs of them; round every rock; and all along the top of the Tollman
    float cloud = b.b * 0.6 + a.b * 0.55, lace = max(a.a * 0.8, texture2D(uRip, p * 0.075 + uSt * 0.01).a * 0.75);
    float crest = smoothstep(0.5, 0.92, hn + cloud * 0.72 - 0.34) * (0.4 + 0.6 * lace), veil = smoothstep(0.56, 0.86, cloud) * lace * 0.42 * calm;
    float wash = 1.0 - smoothstep(1.0, 9.0 + sin(uSt * 0.7 + p.x * 0.05) * 2.0, lt.y), ring = wash * (0.45 + 0.55 * lace) * (0.62 + 0.38 * sin(lt.y * 0.9 + uSt * 1.5 + cloud * 5.0));
    vec4 k = texture2D(uRip, vec2(p.x * 0.036, d * 0.0085 - uSt * 0.05)), k2 = texture2D(uRip, vec2(p.x * 0.012, uSt * 0.02));
    float lip = tall * smoothstep(-26.0, -6.0, d) * (1.0 - smoothstep(1.0 + k2.b * 11.0, 5.0 + k2.b * 16.0, d)), run = tall * smoothstep(0.56, 0.82, k.b) * (0.35 + 0.65 * k.a) * (1.0 - smoothstep(10.0, 48.0, d)) * smoothstep(-2.0, 6.0, d), back = tall * smoothstep(0.5, 0.9, a.b * 0.6 + lace * 0.5) * (1.0 - smoothstep(-8.0, 0.0, d)) * 0.8;
    float foam = clamp(max(max(crest * (1.0 - tall), veil), max(ring, max(lip * (0.72 + 0.5 * lace), max(run * 0.8, back)))), 0.0, 1.0);
    vec3 white = uFoam * (0.62 + 0.38 * clamp(dot(n, normalize(uSun + vec3(0.0, 0.7, 0.0))), 0.0, 1.0)); white = mix(white, uGold, 0.16 * through);
    col = mix(col, white, foam * 0.94);
    diffuseColor.rgb = col;
  }`);
  };
  m.customProgramCacheKey = () => 'vell-sea' + (strip ? '-toll' : ''); return farHaze(m);
}
const netGeo = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
function net(){
  const [grow, seg] = { low: [1.085, 104], medium: [1.058, 152], high: [1.046, 192] }[qualityLevel()] || [1.058, 152], P = [0, 0, 0], I = []; let r = 1.1, n = 0;
  for (; r < FAR; r *= grow, n++) for (let i = 0; i < seg; i++){ const a = (i + (n % 2) * 0.5) / seg * Math.PI * 2; P.push(Math.sin(a) * r, 0, Math.cos(a) * r); }
  const at = (k, i) => 1 + k * seg + (i + seg) % seg; for (let i = 0; i < seg; i++) I.push(0, at(0, i), at(0, i + 1));
  for (let k = 0; k + 1 < n; k++) for (let i = 0; i < seg; i++){ const a = at(k, i), b = at(k, i + 1), c = at(k + 1, i), d = at(k + 1, i + 1); if (k % 2) I.push(a, c, d, a, d, b); else I.push(a, c, b, b, c, d); }
  return netGeo(P, I);
}
function strip(){
  const grow = qualityLevel() === 'low' ? 1.075 : 1.05, xs = [0]; for (let x = 1.6; x < FAR; x *= grow){ xs.push(x); xs.unshift(-x); } const zs = []; for (let z = ROWS[0]; z <= ROWS[1]; z += z > -34 && z < 34 ? 2 : 6) zs.push(z); if (zs.at(-1) < ROWS[1]) zs.push(ROWS[1]);
  const P = [], I = []; for (const z of zs) for (const x of xs) P.push(x, 0, z); for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++){ const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, c, b, b, c, d); } return netGeo(P, I);
}

const S = { toll: null };
export function buildSea(G, L){
  const { pal } = L, U = SEA_U; U.uLee.value ||= leeTex(); U.uRip.value ||= ripples(); U.uSun.value.set(...SUN).normalize(); for (const [k, c] of [['uDeep', pal.seaD], ['uBody', pal.sea], ['uGlow', pal.seaG], ['uFoam', pal.foam], ['uGold', pal.gold], ['uLow', pal.skyLow], ['uHigh', pal.skyHigh]]) U[k].value.set(c);
  const put = (geo, on, name) => { const m = picture(new THREE.Mesh(geo, material(on))); m.frustumCulled = false; m.name = name; m.userData.noAO = true; G.add(m); return m; };
  put(net(), false, 'vell-sea'); S.toll = put(strip(), true, 'vell-tollman'); stepSea();
}
/* the sea as it stands at CLOCK.t */
export function stepSea(){
  const t = CLOCK.t, z = tollZ(t); SEA_U.uSt.value = t % 3600; SEA_U.uZt.value = z; SWELLS.forEach((s, i) => SEA_U.uPh.value.setComponent(i, (s.p - s.w * t) % (Math.PI * 2))); if (S.toll) S.toll.visible = z < 9e4;
}
