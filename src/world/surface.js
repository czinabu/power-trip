// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* PAINTED SURFACES. The Ink look fills each prop with one flat colour; a world that lists `surf` in data/worlds.js gets a
   painted surface over that colour instead: trowelled plaster with brick showing through, banded rock, planks, worn
   metal, striped cloth, chipped stone. It is laid on in world metres by the baked arena shader (world/ink.js), so no prop
   needs texture coordinates and nothing about the layout changes.

     surf: {
       kinds: { plaster: [colour or palette key, …], rock: […], wood, metal, cloth, stone, bark, leaf },   // which colours get which paint
       stain: { plaster: 0xb5683f, … },   // the second colour a kind shows (the brick, the rust, the cloth's stripe)
       dust: 0xd9b98c, dustAmt: 0.5,      // sand settled on ledges and along the foot of walls
       shade: 0x8f9ce0,                   // what the shadow side leans toward
       hatch: 0.3,                        // ink hatching in the shadow
       tileSize / valueScale / ink: { [kind]: number }, // optional local paint tuning
     }

   Matching by colour means a builder, a landmark or the backdrop picks its paint up from the palette it already uses. All
   the kinds share one texture array and one shader program; a material only carries its own few numbers.

   Tile channels: R the value (0.5 leaves the colour alone), G the stain, B ink lines, A hatching. */

import * as THREE from 'three';
import { qualityLevel } from '../engine/quality.js';

const N = 512;
export const SURF_KINDS = ['plaster', 'rock', 'wood', 'metal', 'cloth', 'stone', 'bark', 'leaf'];
// metres one tile covers, how strongly its value shows, how much dust it takes
const SPEC = {
  plaster: { m: 6,   k: 0.75, dust: 1 },
  rock:    { m: 56,  k: 1.0,  dust: 0.8 },
  wood:    { m: 2.4, k: 0.8,  dust: 0.5 },
  metal:   { m: 3.2, k: 0.7,  dust: 0.5 },
  cloth:   { m: 2.0, k: 0.6,  dust: 0.15 },
  stone:   { m: 3.0, k: 0.8,  dust: 0.9 },
  bark:    { m: 5.0, k: 0.8,  dust: 0.5 },
  leaf:    { m: 5.0, k: 0.75, dust: 0 },
};

/* ---------- the tiles ---------- */
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
const step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// a tile of soft noise that repeats seamlessly, stretched to span 0..1
function noiseTile(oct, cells, seed){
  const out = new Float32Array(N * N); let lo = 9, hi = -9;
  for (let o = 0, amp = 1, c = cells; o < oct; o++, amp *= 0.5, c *= 2){
    const g = new Float32Array(c * c); for (let i = 0; i < c * c; i++) g[i] = hash(i % c, i / c | 0, seed + o);
    for (let y = 0; y < N; y++){
      const fy = y * c / N, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = y0 * c, r1 = (y0 + 1) % c * c;
      for (let x = 0; x < N; x++){
        const fx = x * c / N, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c;
        const a = g[r0 + x0], b = g[r0 + x1], d = g[r1 + x0], e = g[r1 + x1];
        out[y * N + x] += amp * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy);
      }
    }
  }
  for (const v of out){ if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}
let TEX = null;
export const surfLite = () => qualityLevel() === 'low';
const sharp = () => surfLite() ? 1 : 4;   // (every painted pixel reads it: on Low one plain read, not four)
const blend = () => surfLite() ? THREE.LinearMipmapNearestFilter : THREE.LinearMipmapLinearFilter;   // (and from one size of the tile, not two)
export function surfaceTexture(){
  if (TEX) return TEX;
  const big = noiseTile(4, 4, 3), fine = noiseTile(3, 32, 9), M = N - 1;
  const at = (t, x, y) => t[((y | 0) & M) * N + ((x | 0) & M)];
  const data = new Uint8Array(N * N * 4 * SURF_KINDS.length);
  // flat steps with a soft edge: what makes noise read as laid-on paint
  const flat = (v, n) => { const s = v * n, i = Math.floor(s); return (i + step(0.8, 1, s - i)) / n; };
  const paint = {
    plaster(x, y, o){
      const a = at(big, x, y), b = at(big, y + 190, x + 77), f = at(fine, x, y * 2);
      o[0] = 0.5 + (flat(a, 5) - 0.45) * 0.42 + (f - 0.5) * 0.1;
      const gap = b + (f - 0.5) * 0.07, open = step(0.765, 0.775, gap);            // where the render has fallen off the brick
      const row = Math.floor(y / 16), bx = (x + (row & 1) * 16) & 31, by = y & 15;
      if (open > 0){ o[1] = open * 0.85; o[0] = 0.42 + hash(((x + (row & 1) * 16) & M) >> 5, row, 5) * 0.22; if (bx < 2 || by < 2) o[2] = 0.45 * open; }
      o[2] = Math.max(o[2], 0.7 * (1 - step(0.003, 0.009, Math.abs(gap - 0.765))));    // the broken edge, inked
      if (at(big, x + 300, y + 40) > 0.5) o[2] = Math.max(o[2], 0.5 * (1 - step(0.001, 0.006, Math.abs(at(big, x + 60, y + 333) - 0.5))));   // hairline cracks
    },
    rock(x, y, o){
      const w = at(big, x, y * 0.5) * 34, yy = y + w + Math.sin(y / N * Math.PI * 4) * 22, band = Math.floor(yy / 32) & 15, t = (yy / 32) % 1;
      const h = hash(band, 7, 1), thin = hash(Math.floor(yy / 8) & 63, 3, 2);
      o[0] = 0.5 + (h - 0.5) * 0.3 + (thin - 0.5) * 0.12 + (at(fine, x, y) - 0.5) * 0.08;
      o[1] = h > 0.76 ? 0.4 : 0;                                                   // paler beds
      o[2] = 0.55 * (1 - step(0.02, 0.07, t)) * step(0.3, 0.5, at(fine, x * 0.5, y));
      const v = at(big, x * 2, y * 0.25 + 90); o[2] = Math.max(o[2], 0.5 * (1 - step(0.004, 0.014, Math.abs(v - 0.55))));   // fissures down the face
    },
    wood(x, y, o){
      const p = x >> 7, e = x & 127, g = at(fine, x * 1.5 + p * 71, y * 0.12 + p * 40);
      o[0] = 0.5 + (hash(p, 1, 4) - 0.5) * 0.26 + (flat(g, 4) - 0.45) * 0.34;
      o[2] = e < 4 ? 0.85 : 0.4 * step(0.8, 0.86, g);
    },
    metal(x, y, o){
      const a = at(big, x + 120, y), px = x & 255, py = y & 255;
      o[0] = 0.5 + (flat(a, 4) - 0.45) * 0.26;
      const drip = at(fine, x, 9) * (1 - py / 256); o[1] = step(0.56, 0.7, drip + (a - 0.5) * 0.5) * 0.8;
      if (px < 4 || py < 4) o[2] = 0.7;
      if (at(fine, x + y * 0.5, (y - x) * 0.05 + 200) > 0.86) o[0] += 0.14;        // scratches
    },
    cloth(x, y, o){
      const s = x & 127; o[1] = s < 56 ? 0.95 : 0;                                  // the stripe
      o[0] = 0.5 + Math.sin(x / N * Math.PI * 12 + at(big, x, y) * 5) * 0.08 + (at(fine, x, y) - 0.5) * 0.16;
      if (s < 2 || (s > 55 && s < 58)) o[2] = 0.25;
    },
    stone(x, y, o){
      const a = at(big, x + 55, y + 210), f = at(fine, x, y);
      o[0] = 0.5 + (flat(a, 5) - 0.45) * 0.42 + (f - 0.5) * 0.12;
      o[2] = f < 0.14 ? 0.5 : 0.4 * (1 - step(0.002, 0.008, Math.abs(at(big, x + 400, y + 10) - 0.52)));
    },
    bark(x, y, o){
      const w = Math.sin(y / N * Math.PI * 6) * 10 + (at(big, x, y) - 0.5) * 40, u = ((x + w) & M) / 32, e = u % 1, id = Math.floor(u), g = at(fine, x + w, y * 0.15 + id * 60);
      o[0] = 0.5 + (hash(id, 3, 8) - 0.5) * 0.3 + (flat(g, 4) - 0.45) * 0.3; if (g > 0.78) o[1] = 0.5;              // plates, and moss in a few of them
      o[2] = (e < 0.1 ? 0.8 : 0) * step(0.25, 0.4, at(fine, id * 40, y * 0.25));
    },
    leaf(x, y, o){
      const r = y >> 5, cx = ((x + (r & 1) * 24 + (at(big, x, y) - 0.5) * 40) & 47) / 24 - 1, cy = (y & 31) / 31, tip = cy - cx * cx * 0.8;   // overlapping sprays
      o[0] = 0.5 + (flat(at(big, x, y), 4) - 0.45) * 0.4 + (cy - 0.5) * 0.22; if (at(fine, x, y) > 0.66) o[1] = 0.4;
      o[2] = 0.45 * (1 - step(0.04, 0.12, Math.abs(tip - 0.12))) * step(0.35, 0.6, at(big, x + 200, y));
    },
  };
  const o = [0, 0, 0];
  SURF_KINDS.forEach((kind, l) => {
    const fn = paint[kind]; let i = l * N * N * 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4){
      o[0] = 0.5; o[1] = o[2] = 0; fn(x, y, o);
      const h = (x + y + (at(fine, x, y) - 0.5) * 14) & 31;                         // pen strokes, leaning, broken here and there
      data[i] = sat(o[0]) * 255; data[i + 1] = sat(o[1]) * 255; data[i + 2] = sat(o[2]) * 255;
      data[i + 3] = (h < 8 ? 255 : 0) * step(0.35, 0.5, at(big, x * 2, y * 2));
    }
  });
  TEX = new THREE.DataArrayTexture(data, N, N, SURF_KINDS.length);
  TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping;
  TEX.magFilter = THREE.LinearFilter;
  TEX.generateMipmaps = true; TEX.minFilter = blend(); TEX.anisotropy = sharp(); TEX.needsUpdate = true;
  return TEX;
}

/* ---------- which paint a colour takes, in the world being built ---------- */
let CUR = null;   // { by: Map(colour → kind), S }
export function setSurfaces(T){
  CUR = null;
  if (!T || !T.surf) return;
  if (TEX && TEX.anisotropy !== sharp()){ TEX.anisotropy = sharp(); TEX.minFilter = blend(); TEX.needsUpdate = true; }
  const by = new Map(), pal = T.pal || {};
  for (const kind in T.surf.kinds) for (const c of T.surf.kinds[kind]) for (const v of [].concat(typeof c === 'string' ? pal[c] : c)) if (v != null) by.set(v, kind);
  CUR = { by, S: T.surf };
}
/* the surface for a source material: its own (userData.surf) or its colour's; null leaves it flat */
export function surfaceFor(m){
  if (!CUR) return null;
  const kind = m.userData.surf ?? CUR.by.get(m.color.getHex());
  return SPEC[kind] ? { kind, S: CUR.S } : null;
}
/* the painted shading of the ground and the surfaces alike: the shadow's lean */
export const shadeOf = S => ({ value: new THREE.Color(S.shade ?? 0xffffff) });

export function surfaceUniforms(sh, { kind, S }){
  const p = SPEC[kind];
  Object.assign(sh.uniforms, {
    uSurfTex: { value: surfaceTexture() },
    uSurfA: { value: new THREE.Vector4(SURF_KINDS.indexOf(kind), 1 / (S.tileSize?.[kind] ?? p.m), p.k * (S.valueScale?.[kind] ?? 1), p.dust * (S.dustAmt ?? 0.5)) },
    uStain: { value: new THREE.Color((S.stain && S.stain[kind]) ?? 0x7a4a30) },
    uSurfInk: { value: S.ink?.[kind] ?? .8 },
    uDust: { value: new THREE.Color(S.dust ?? 0xc8a880) },
    uShade: shadeOf(S), uHatch: { value: S.hatch ?? 0.3 },
  });
}
export const SURF_PARS = `
uniform mediump sampler2DArray uSurfTex; uniform vec4 uSurfA; uniform vec3 uStain, uDust, uShade; uniform float uHatch, uSurfInk;
float vHatch = 0.0;
`;
/* the paint: laid on along whichever way the surface faces, with that side's own gradients (so no seam where it turns).
   lite (the Low setting, whose texture takes one plain read anyway): the tile's size is picked from how far the pixel steps,
   without turning the gradients too. It looks the same and gives back about half of what the paint costs a slow machine */
export const surfGlsl = lite => `
  { vec3 an = abs(vDetN), wp = vDetW, gx = dFdx(vDetW), gy = dFdy(vDetW);
    bool up = an.y > max(an.x, an.z), sx = an.x > an.z;
    vec2 q = up ? wp.xz : sx ? wp.zy : wp.xy;
    q += vec2(vPropK * 37.0, uSurfA.x == 1.0 ? 0.0 : vPropK * 11.0);   // (rock beds line up from butte to butte)
${lite ? `
    vec4 t = textureLod(uSurfTex, vec3(q * uSurfA.y, uSurfA.x), 0.5 * log2(max(dot(gx, gx), dot(gy, gy)) * uSurfA.y * uSurfA.y * ${(N * N).toFixed(1)}));` : `
    vec2 qx = up ? gx.xz : sx ? gx.zy : gx.xy, qy = up ? gy.xz : sx ? gy.zy : gy.xy;
    vec4 t = textureGrad(uSurfTex, vec3(q * uSurfA.y, uSurfA.x), qx * uSurfA.y, qy * uSurfA.y);`}
    if (uSurfA.x == 1.0){   // a cliff far off: its small beds have run together, so the great ones show, six times as thick
      float off = smoothstep(140.0, 460.0, distance(wp, cameraPosition));
      if (off > 0.0) t = mix(t, textureLod(uSurfTex, vec3(q * uSurfA.y * 0.16, uSurfA.x), 1.0 + log2(1.0 + distance(wp, cameraPosition) * 0.0012)) * vec4(1.0, 1.0, 0.8, 1.0), off);
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, uStain * (0.55 + t.r * 0.9), t.g);
    diffuseColor.rgb *= (1.0 + (t.r - 0.5) * 2.0 * uSurfA.z * (1.0 - t.g)) * (1.0 - t.b * uSurfInk);
    float ledge = smoothstep(0.6, 0.95, vDetN.y) * (0.35 + t.r), foot = 1.0 - smoothstep(0.15, 0.5 + t.r * 1.3, vPropY);
    diffuseColor.rgb = mix(diffuseColor.rgb, uDust * (0.8 + t.r * 0.4), clamp(max(ledge, foot * 0.8), 0.0, 1.0) * uSurfA.w);
    vHatch = t.a;
  }`;
/* after the lights: how much of the sun this pixel gets, and the shadow's own colour and pen strokes where it gets none */
export const SHADE_GLSL = `
  { float sunK = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3);
    float dk = 1.0 - smoothstep(0.1, 0.34, sunK);
    reflectedLight.indirectDiffuse *= mix(vec3(1.0), uShade, dk) * (1.0 - vHatch * uHatch * dk);
  }`;
