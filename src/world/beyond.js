// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GROUND PAST THE EDGE, for a world with a `land` (data/lands.js). The arena's floor used to stop at a line, with one flat
   colour past it. Here the same tile runs on from the same corner, so there is no seam to find, and turns with distance into
   the country round it: broken in great plates, stained where the earth shows through, crossed by the roads out of town.
   The last few metres inside the edge
   take it too, so a road runs straight across. All of it is worked out in the ground's own shader (world/ink.js toonGround, o.land), so it costs no draw and it holds at
   any size of map. Its numbers are shared by every build and set here. */
import * as THREE from 'three';
import { shared } from '../state.js';

const MAX = 6, WEB = 1024, WEB_R = 16;   // (WEB: the road map's pixels a side, WEB_R: how far from a road it still counts, m)
const U = {
  uLandHalf: { value: new THREE.Vector2(1, 1) }, uLandReach: { value: new THREE.Vector2(6, 110) },
  uLandFar: { value: new THREE.Color() }, uLandCrust: { value: new THREE.Color() }, uLandBleed: { value: new THREE.Color() },
  uLandWear: { value: new THREE.Color() }, uLandRut: { value: new THREE.Color() },
  uLandK: { value: new THREE.Vector4(15, 0.5, 0.5, 0) },   // a plate's size, how strong the crust and the stain are, how many roads
  uLandA: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uLandW: { value: new Float32Array(MAX) },
  uLandWeb: { value: null }, uLandWebSize: { value: 0 },   // a whole country's roads (`road.web`), as how far every spot is from the nearest
};

const PARS = `uniform vec2 uLandHalf, uLandReach; uniform vec3 uLandFar, uLandCrust, uLandBleed, uLandWear, uLandRut;
uniform vec4 uLandK, uLandA[${MAX}]; uniform float uLandW[${MAX}]; uniform sampler2D uLandWeb; uniform float uLandWebSize;
vec2 landHash(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
// how far this spot is from the crack between two plates (in plates)
float landCrack(vec2 p){
  vec2 n = floor(p), f = fract(p), mg = vec2(0.0), mr = vec2(0.0); float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    vec2 g = vec2(float(i), float(j)), r = g + 0.15 + 0.7 * landHash(n + g) - f; float d = dot(r, r);
    if (d < md){ md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    vec2 g = mg + vec2(float(i), float(j)), r = g + 0.15 + 0.7 * landHash(n + g) - f;
    if (dot(mr - r, mr - r) > 1e-4) md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return md;
}`;
// the tile, laid from the arena's own corner
const UV = '(vec2(vGWorld.x + uLandHalf.x, uLandHalf.y - vGWorld.z) / 9.0)';
const BODY = `float lOut = max(abs(vGWorld.x) - uLandHalf.x, abs(vGWorld.z) - uLandHalf.y);
if (lOut > -7.0){
  vec2 lp = vGWorld.xz;
  float lPix = length(fwidth(lp));
  float lN = gNoise(lp * 0.045 + 5.0), lN2 = gNoise(lp * 0.4);
  float lFar = smoothstep(uLandReach.x, uLandReach.y, lOut + (lN - 0.5) * 46.0);
  vec3 lBase = diffuseColor.rgb;
  diffuseColor.rgb = mix(lBase, uLandFar * mix(0.86, 1.06, clamp(dot(lBase, vec3(0.6)), 0.0, 1.0)), lFar);
  // the stain: where the crust is thin
  float lS = smoothstep(0.6, 0.78, gNoise(lp * 0.021 + 11.0) + (lN2 - 0.5) * 0.16) * smoothstep(2.0, 26.0, lOut);
  diffuseColor.rgb = mix(diffuseColor.rgb, uLandBleed, lS * uLandK.z);
  // the plates: a crack, and the pale lip pushed up on both sides of it
  float lC = landCrack((lp + (vec2(lN2, gNoise(lp * 0.4 + 9.0)) - 0.5) * 2.2) / uLandK.x) * uLandK.x;
  float lIn = smoothstep(3.0, 24.0, lOut) * (1.0 - smoothstep(0.6, 3.0, lPix));
  diffuseColor.rgb *= 1.0 + 0.1 * lIn * (1.0 - smoothstep(0.35, 1.5 + lPix, lC));
  diffuseColor.rgb = mix(diffuseColor.rgb, uLandCrust, lIn * uLandK.y * (1.0 - smoothstep(0.1, 0.32 + lPix, lC)) * min(1.0, 0.45 / (0.3 + lPix)));
  // the roads
  for (int i = 0; i < ${MAX}; i++){
    if (float(i) >= uLandK.w) break;
    vec4 a = uLandA[i]; float w = uLandW[i], t = dot(lp - a.xy, a.zw);
    if (t < -7.0) continue;
    float s = (lp.x - a.x) * a.w - (lp.y - a.y) * a.z;
    s += sin(t * 0.021 + float(i) * 1.7) * 11.0 * smoothstep(40.0, 190.0, t);
    float q = abs(s) + (lN2 - 0.5) * 2.2 + (gNoise(lp * 1.7) - 0.5) * 0.7, m = (0.72 * (1.0 - smoothstep(w * 0.4, w * 0.47 + lPix, q)) + 0.28 * (1.0 - smoothstep(w * 0.5, w * 0.62 + lPix, q))) * mix(0.8, 0.45, smoothstep(0.0, 320.0, t)) * smoothstep(-7.0, -0.5, t);
    diffuseColor.rgb = mix(diffuseColor.rgb, uLandWear, m);
    float r = min(abs(abs(s + sin(t * 0.35) * 0.18) - 0.9), abs(abs(s - sin(t * 0.21) * 0.2) - 1.5));
    diffuseColor.rgb = mix(diffuseColor.rgb, uLandRut, 0.4 * (1.0 - smoothstep(0.05, 0.13 + lPix, r)) * step(0.38, gNoise(vec2(t * 0.16, s * 0.5 + float(i) * 7.0))) * (1.0 - smoothstep(0.05, 0.4, lPix)) * smoothstep(-7.0, -0.5, t));
  }
  if (uLandWebSize > 0.0){
    float s = texture2D(uLandWeb, lp / uLandWebSize + 0.5).r * ${WEB_R}.0;
    if (s < 14.0){
      float q = s + (lN2 - 0.5) * 2.2 + (gNoise(lp * 1.7) - 0.5) * 0.7, m = (0.72 * (1.0 - smoothstep(2.4, 2.9 + lPix, q)) + 0.28 * (1.0 - smoothstep(3.0, 3.8 + lPix, q))) * 0.74 * smoothstep(-7.0, -1.0, lOut);
      diffuseColor.rgb = mix(diffuseColor.rgb, uLandWear, m);
      float r = min(abs(s - 0.9 - (lN - 0.5) * 0.3), abs(s - 1.6 - (gNoise(lp * 0.2) - 0.5) * 0.4));
      diffuseColor.rgb = mix(diffuseColor.rgb, uLandRut, 0.4 * (1.0 - smoothstep(0.05, 0.15 + lPix, r)) * step(0.38, gNoise(lp * vec2(0.3, 0.27) + 3.0)) * (1.0 - smoothstep(0.05, 0.4, lPix)) * smoothstep(-7.0, -0.5, lOut));
    }
  }
}`;
export const LAND_GROUND = { U, PARS, UV, BODY };

/* roads that bend, for land you cross: [[points, half width]…] as one texture of distances, a road's width taken out of it */
const webs = new WeakMap();
function webOf(web, size){
  if (webs.has(web)) return webs.get(web);
  const px = new Uint8Array(WEB * WEB).fill(255), k = size / WEB;
  for (const [line, w] of web) for (let n = 1; n < line.length; n++){
    const [ax, az] = line[n - 1], [bx, bz] = line[n], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, R = WEB_R * w / 3, at = v => Math.max(0, Math.min(WEB - 1, Math.floor((v + size / 2) / k)));
    for (let j = at(Math.min(az, bz) - R); j <= at(Math.max(az, bz) + R); j++) for (let i = at(Math.min(ax, bx) - R); i <= at(Math.max(ax, bx) + R); i++){
      const x = (i + 0.5) * k - size / 2, z = (j + 0.5) * k - size / 2, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t) * 3 / w, v = Math.round(d / WEB_R * 255);
      if (v < px[j * WEB + i]) px[j * WEB + i] = v;
    }
  }
  const T = new THREE.DataTexture(px, WEB, WEB, THREE.RedFormat); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; webs.set(web, T); return T;
}

/* set for the arena being built: W × D metres */
export function layLand(T, W, D){
  const L = T.land, C = L.crust || {}, B = L.bleed || {}, R = L.road, hw = W / 2, hd = D / 2;
  U.uLandHalf.value.set(hw, hd); U.uLandReach.value.set(...(L.reach || [6, 110]));
  U.uLandFar.value.set(L.far ?? T.outer); U.uLandCrust.value.set(C.color ?? 0); U.uLandBleed.value.set(B.color ?? 0);
  if (R){ U.uLandWear.value.set(R.wear); U.uLandRut.value.set(R.rut); }
  U.uLandWebSize.value = 0; if (R && R.web){ U.uLandWeb.value = webOf(R.web, shared.arenaHalf * 2); U.uLandWebSize.value = shared.arenaHalf * 2; }
  const roads = !R || R.web ? [] : L.roads || [[0, 1, 0, 1], [0, -1, 0, -1], [1, 0, 1, 0], [-1, 0, -1, 0]];
  roads.slice(0, MAX).forEach(([x, z, dx, dz, w], i) => { const l = Math.hypot(dx, dz); U.uLandA.value[i].set(x * hw, z * hd, dx / l, dz / l); U.uLandW.value[i] = w ?? R.width ?? 6; });
  U.uLandK.value.set(C.cell ?? 15, C.amt ?? 0, B.amt ?? 0, roads.length);
}
