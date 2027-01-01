// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Render styles for the hero models. The geometry kit is shared; a style decides how the chiseled planes are
// shaded (flat facets, cel bands + ink outline, or creased hard-surface with reflections).

import * as THREE from 'three';
import { LOOK_BAND, LOOK_INK, LOOK_INK_COLOR, LOOK_PARS } from '../../engine/render-look.js';
import { weld, weldNear, smoothNormals, creased } from '../../engine/weld.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer, hemi, darkFill } from '../../engine/renderer.js';

export const STYLE_DEFS = {
  // SHARD — every plane is its own flat facet; a soft top-to-bottom value ramp keeps it from reading as raw low-poly
  shard:  { label: 'Shard',  flat: true,  gradient: [0.68, 1.06], jitter: 0.14, crease: 0,    env: 0,    outline: 0,     toon: false },
  // INK (the game's look) — cel-shaded bands with a dark ink outline: comic-book silhouettes that read in a crowd
  ink:    { label: 'Ink',    flat: false, gradient: null,          crease: 0.55, env: 0,    outline: 0.014, toon: true },
  // FORGED — crisp creased hard-surface with real reflections on metal
  forged: { label: 'Forged', flat: false, gradient: [0.8, 1.04],   crease: 0.55, env: 1,    outline: 0,     toon: false },
};

/* surface properties per material name: c default colour, r roughness, m metalness, e emissive.
   The look's palette (appearance.js) overrides c, so recolouring never touches this table. */
export const MATERIALS = {
  // Jedi (Mace Windu)
  robe:    { c: 0x3b2a1e, r: 0.9 },
  tunic:   { c: 0x9c7d58, r: 0.85 },
  tabard:  { c: 0x6b4f37, r: 0.88 },
  leather: { c: 0x23170f, r: 0.65 },
  skin:    { c: 0x5c3826, r: 0.55 },
  hair:    { c: 0x140e0a, r: 0.8 },
  stubble: { c: 0x2a1a12, r: 0.9, o: 0.38, noRim: true },   // a few days' growth: see-through, over the skin (the new body's, Blender's)
  eyes:    { c: 0x2a1a10, r: 0.3 },
  tattoo:  { c: 0x1b2226, r: 0.7, noRim: true },   // a Mirialan's marks, a Zabrak's
  horn:    { c: 0xb9a583, r: 0.6 },
  clonewar: { c: 0xa9a294, r: 0.5, m: 0 },   // the Republic plate a Jedi general wore over his tunic
  cwmark:  { c: 0xa9a294, r: 0.5, m: 0 },   // the legion's paint on it (none picked: the plate's own colour, index.js)
  sclera:  { c: 0xe6ddd0, r: 0.5, noRim: true },   // the white of an eye, and its highlight
  boot:    { c: 0x1a120c, r: 0.6 },
  trim:    { c: 0xb08a4a, r: 0.4, m: 0.7 },
  // Mandalorian
  beskar:  { c: 0x9aa7b5, r: 0.12, m: 0.96 },
  beskar2: { c: 0x667381, r: 0.18, m: 0.94 },
  suit:    { c: 0x2e343d, r: 0.75, m: 0.15 },
  accent:  { c: 0xb84327, r: 0.5,  m: 0.35 },
  visor:   { c: 0x07090c, r: 0.15, m: 0.8, e: 0x0c2630, ei: 0.6 },
  cloth:   { c: 0x7b6b52, r: 0.96, side: THREE.DoubleSide },
  strap:   { c: 0x3a2e22, r: 0.8 },
  fur:     { c: 0x7c6a56, r: 0.98, noRim: true },   // a pelt or a fur collar: its tufts are painted dark at the root and pale at the tip (tools/blender/prizes_mando.py)
  // Clone trooper (its own style: model/trooper.js)
  plate:   { c: 0xd3d5d3, r: 0.38, m: 0.45 },    // plastoid: a satin white shell (PLASTOID below)
  grey:    { c: 0x26282c, r: 0.5,  m: 0.4 },
  mark:    { c: 0x2f7fd6, r: 0.4,  m: 0.45 },
  glow:    { c: 0x2a9ae8, r: 0.2,  m: 0.1, e: 0x3ab8ff, ei: 1.5, noRim: true },   // the Commando's lit visor and wrist readout
  // weapons
  gunDark: { c: 0x16191e, r: 0.4, m: 0.6 },
  gunMetal:{ c: 0x8a929c, r: 0.3, m: 0.85 },
  hilt:    { c: 0x9aa4b0, r: 0.3, m: 0.85 },
};

let _env = null;
function envMap(){
  if (_env) return _env;
  const pm = new THREE.PMREMGenerator(renderer);
  _env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return _env;
}

let _ramp = null;
function toonRamp(){
  if (_ramp) return _ramp;
  _ramp = new THREE.DataTexture(new Uint8Array([70, 150, 235, 255]), 4, 1, THREE.RedFormat);
  _ramp.minFilter = _ramp.magFilter = THREE.NearestFilter;
  _ramp.needsUpdate = true;
  return _ramp;
}

// vertical value ramp baked into vertex colours (darker at the bottom of each part)
function bakeGradient(g, [lo, hi]){
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, p = g.attributes.position, h = Math.max(1e-4, max.y - min.y);
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++){
    const k = lo + (hi - lo) * ((p.getY(i) - min.y) / h);
    col[i*3] = col[i*3+1] = col[i*3+2] = k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/* SURFACE for the Ink look: cel bands alone make beskar and cloth read the same. Metal gets a stylised chrome
   reflection (the arena's sky above a dark horizon line, mirrored in the plate, from the ambient light's own
   colours so every arena tints it), a hard sun glint and a bright fresnel rim; rougher metal blurs the horizon.
   Cloth and leather stay matte with only a faint soft rim, so the two materials separate at a glance. */
const SKY = { value: hemi.color }, GROUND = { value: hemi.groundColor };
/* INK RIM: a thin stepped band of light just inside the ink outline, brightest on upward-facing edges (the sky
   catching the shoulders, the crown, the top of each arm). With the black hull outside it, every character keeps a
   light-then-dark edge that lifts it off a dark arena or a busy backdrop. One knob for the whole cast (heroes,
   squadmates, enemies, bosses all draw through this surface). */
export const inkRim = { value: 0.34 };
/* HERO RIM: the hero's own materials (not the npc: ones) take this much more of the rim, plus a little more headroom
   under the bloom cap, so the character you play stays readable on any ground: brown robes on brown rock, grey armour
   on grey ash. The menu stand and the benches draw their own lighting and set it back to 1 while they draw. */
export const heroRim = { value: 1.9 };
const ONE = { value: 1 };
/* CAST FOG: characters (heroes, squads, enemies, bosses) take only this share of the arena's fog through the middle
   distance, easing back to the full fog at its far end. The arena still recedes into the haze, but a trooper 30 m off
   keeps his shape and colour instead of melting into it: what you fight reads before the walls around it do. */
export const castFog = { value: 0.55 };
const CAST_FOG_GLSL = `
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    fogFactor *= mix(uCastFog, 1.0, smoothstep(0.7, 1.0, fogFactor));
    gl_FragColor.rgb = lookFog(gl_FragColor.rgb, fogColor, fogFactor, vFogDepth, uCastFog);
  #endif`;
/* SURFACE DETAIL (a procedural normal map: the models have no UVs, so the bumps come from noise on the part's own
   rest-pose position and tilt the shading normal the way a bump map would). Plates get a faint hammered, pressed
   texture, cloth a woven grain with long vertical folds, leather a fine pebble. It only bends the light, so the cel
   bands break up a little along the surface instead of sliding across it like plastic; silhouettes don't change. */
export const DETAIL_KIND = { hard: 1, cloth: 2, grain: 3, beskar: 4, plastoid: 5 };
const PLASTOID = new Set(['plate','grey','mark']);   // the playable trooper's (an npc: trooper keeps the pressed plate)
const BESKAR = new Set(['beskar','beskar2']);
const HARD = new Set(['accent','trim','plate','grey','mark','armor','armor2','shield','metal','gun','gunDark','gunMetal','hilt']);
const CLOTH = new Set(['robe','tunic','tabard','cloth','suit']);
const GRAIN = new Set(['leather','strap','boot']);
const BARE = new Set(['skin','lip','socket']);
export function detailKind(key){
  if (PLASTOID.has(key)) return 5;
  const k = String(key).replace(/^npc:/, '');
  if (BARE.has(k) || key === 'npc:glove') return -1;   // (no detail, and its hue kept: inkSurface. An npc's bare hands are its gloves, in skin)
  return BESKAR.has(k) ? 4 : HARD.has(k) ? 1 : CLOTH.has(k) ? 2 : GRAIN.has(k) ? 3 : 0;
}
export const surfaceDetail = { value: 1 };   // one knob for the whole cast (0 = smooth plastic, as before)
/* BESKAR, as the show has it: bare plates are polished to a mirror, one clean silver with no hammer marks, and nothing
   scratches them. So instead of the shared pressed-plate noise they get only a long, shallow forged swell that bends the
   reflection, and beskarEnv draws a drawn-chrome mirror: a deep sky paling to the horizon, a hard dark skyline, then
   the ground coming up from dark. The skyline is uneven round the compass, so it slides over the plates as he turns.
   beskarGrain is the ingots' folded, wavy grain: very faint, and only up close (it fades before it could shimmer).
   beskarBare: 1 for a silver, grey or black plate, 0 for a coat of paint (told by how strong its colour is) */
/* PLASTOID, the clones' armour: a moulded white composite under a satin coat, not metal. So no hammer marks and no chrome:
   clean cel bands, shadows that fall cool instead of beige, and over them a thin clear coat, a crisp soft-white sheen
   where a plate faces the open sky and a small hard sun glint (inkSurface below). wear.js scuffs it its own way:
   plastoidScuff is 0..1, scrapes in a few patches and rubbed plate edges, and none at all when fresh */
/* (safeUnit: normalize, but a direction of no length keeps the one it had. A sliver of a triangle seen edge-on has no
   screen derivatives to speak of, and normalize(0) is NaN) */
const DETAIL_GLSL = `
  vec3 safeUnit(vec3 v, vec3 was){ float l = dot(v, v); return l > 1e-30 ? v * inversesqrt(l) : was; }
  #define BESKAR_FORGED(q) (dNoise((q) * vec3(7.0, 5.0, 7.0)) * 0.0022)
  float beskarBare(vec3 c){ float hi = max(c.r, max(c.g, c.b)); return 1.0 - smoothstep(0.42, 0.6, (hi - min(c.r, min(c.g, c.b))) / max(hi, 1e-3)); }
  float dHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float dNoise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
    return mix(mix(mix(dHash(i), dHash(i + vec3(1,0,0)), f.x), mix(dHash(i + vec3(0,1,0)), dHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(dHash(i + vec3(0,0,1)), dHash(i + vec3(1,0,1)), f.x), mix(dHash(i + vec3(0,1,1)), dHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float plastoidScuff(vec3 q, float wear, float px, float bend){
    float seen = step(0.01, wear) * (1.0 - smoothstep(0.012, 0.03, px));
    // scrapes, on a slant, in the few patches where he has been knocked
    float patchy = smoothstep(0.7 - 0.2 * wear, 0.73 - 0.2 * wear, dNoise(q * 5.5 + 3.0));
    vec3 d = vec3(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6, q.z);
    float at = dNoise(vec3(d.x * 20.0, d.y * 230.0, d.z * 20.0)), aa = clamp(px * 60.0, 0.015, 0.25), cut = 0.83 - 0.09 * wear;
    float scrape = patchy * smoothstep(cut - aa, cut + aa, at);
    // and the plates' lips rubbed through to the dark: bend is how tightly the surface turns, per metre
    float lip = smoothstep(55.0, 80.0, bend) * smoothstep(0.66 - 0.2 * wear, 0.69 - 0.2 * wear, dNoise(q * 38.0)) * (1.0 - smoothstep(0.004, 0.01, px));
    return max(scrape, lip) * seen;
  }
  vec3 beskarEnv(vec3 r, vec3 sky, vec3 ground, float px){
    float a = atan(r.x, r.z);
    float y = r.y - 0.05 * sin(a * 3.0 + 0.6) - 0.03 * sin(a * 7.0);
    float sl = dot(sky, vec3(0.333)), gl = dot(ground, vec3(0.333));
    vec3 s = mix(vec3(sl), sky, 0.55), g = mix(vec3(gl), ground, 0.7);
    float w = 0.02 + px;
    vec3 up = s * mix(1.5, 0.5, smoothstep(0.02, 0.6, y));
    up = mix(up, s * 1.2, smoothstep(0.86 - w, 0.86 + w, y));                       // the light straight overhead
    vec3 dn = mix(g * 0.25 + s * 0.05, g * 0.9 + s * 0.3, smoothstep(-0.05, -0.8, y));
    return mix(dn, up, smoothstep(-w, w, y));
  }
  float beskarGrain(vec3 q, float px){
    float v = q.y * 46.0 + dNoise(q * 9.0) * 9.0 + dNoise(q * 23.0) * 3.0;
    return (sin(v * 6.2832) * 0.5) * (1.0 - smoothstep(0.12, 0.4, px * 110.0));
  }`;
const DETAIL_FRAG = `
  #if DETAIL_KIND > 0
  {
    vec3 q = vDetP;
    #if DETAIL_KIND == 1
      float h = (dNoise(q * 16.0) * 0.65 + dNoise(q * 42.0) * 0.35) * 0.004;   // hammered, pressed plate
    #elif DETAIL_KIND == 2
      float h = (dNoise(vec3(q.x * 9.0, q.y * 2.6, q.z * 9.0)) * 0.6 * 0.012                             // long folds
               + dNoise(vec3(q.x * 60.0, q.y * 160.0, q.z * 60.0)) * 0.0012);                          // the weave
    #elif DETAIL_KIND == 4
      float h = BESKAR_FORGED(q);
    #elif DETAIL_KIND == 5
      float h = 0.0;   // (moulded smooth)
    #else
      float h = dNoise(q * 80.0) * 0.0011;                                                                // pebbled leather
    #endif
    h *= uDetail;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    normal = safeUnit(abs(det) * normal - grad, normal);
  }
  #endif`;
/* the same detail in a MERGED surface (inkMergedMaterial): the kind comes per vertex, so it's picked at run time. The
   bump is worked out for every pixel (0 where a part has none) and its derivatives taken outside any branch, so two
   parts of different kinds side by side in one draw still shade as they did as separate meshes */
const DETAIL_FRAG_MERGED = `
  {
    vec3 q = vDetP;
    float kd = vInkS.w, h = 0.0;
    if (kd > 4.5) h = 0.0;
    else if (kd > 3.5) h = BESKAR_FORGED(q);
    else if (kd > 2.5) h = dNoise(q * 80.0) * 0.0011;
    else if (kd > 1.5) h = dNoise(vec3(q.x * 9.0, q.y * 2.6, q.z * 9.0)) * 0.6 * 0.012 + dNoise(vec3(q.x * 60.0, q.y * 160.0, q.z * 60.0)) * 0.0012;
    else if (kd > 0.5) h = (dNoise(q * 16.0) * 0.65 + dNoise(q * 42.0) * 0.35) * 0.004;
    h *= uDetail;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    if (kd > 0.5) normal = safeUnit(abs(det) * normal - grad, normal);
  }`;
/* THE HEROES' CEL BANDS, in place of the stock ramp lookup (gradientmap_pars_fragment). The same four steps, but:
   - cut by the CLEAN normal, taken before the surface detail bends it: noise in a hard step is a ragged, speckled edge
   - each step's edge is smoothed over a pixel, which a nearest-filtered ramp can't be
   - a Blender piece's painted SHADOW BIAS (inkBias, 0.5 none) moves a point into shadow sooner or keeps it lit, so a
     fold's valley or the hollow under a collar holds its shadow whichever way he turns
   - the shadow steps are tinted, warm on skin and cool on cloth, instead of falling to grey */
const HERO_BANDS = `${LOOK_BAND}
  vec3 gBandN; float gBias; vec3 gTint;
  vec3 getGradientIrradiance(vec3 n, vec3 l){
    float x = dot(gBandN, l) * 0.5 + 0.5 + gBias, w = max(fwidth(x) * 0.75, 0.002);
    float b = 0.275 + 0.313 * smoothstep(0.25 - w, 0.25 + w, x) + 0.334 * smoothstep(0.5 - w, 0.5 + w, x) + 0.078 * smoothstep(0.75 - w, 0.75 + w, x);
    b = lookBand((x - 0.5) * 2.0, b);
    return b * mix(vec3(1.0), gTint, 1.0 - b);
  }`;
/* ...and their darks lifted: near-black wool, leather and skin come up a little (and a touch less saturated, which the
   screen's own contrast puts back), so folds and faces painted on them can be read. Light colours are left alone.
   The colour is held at 0 first: with multisampling, a pixel a triangle only clips reads its painted colour from beyond
   the triangle's edge, where it can run below zero, and exp() of that is astronomically large: one such pixel, spread
   by the bloom, was a black box flashing round the hero */
const heroLift = kind => `
  { diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0)); float hl = dot(diffuseColor.rgb, vec3(0.3333)), sk = 1.0 - step(0.5, ${kind}); diffuseColor.rgb = mix(vec3(hl), diffuseColor.rgb, 0.86 - 0.08 * sk) * (1.0 + (0.95 + 0.55 * sk) * exp(-hl * 13.0)); }`;
const heroBandSetup = (metal, kind, bias) => `
  gBandN = normal; gBias = ${bias};
  gTint = ${metal} > 0.0 ? vec3(1.0) : ${kind} < 0.5 ? vec3(1.14, 0.93, 0.86) : vec3(0.94, 0.97, 1.16);
`;
/* merged: the MERGED variant (inkMergedMaterial below): metal, roughness, rim and detail kind come per vertex
   (inkSurf), and so does the colour (inkCol), except where inkSel picks the material's own colour (1: diffuse, the part
   the game tints and flashes) or the second plate colour (2: uPlate). Everything else is the same surface. */
/* THE SIDE HE LEANS TO (game/lean-aura.js sets it, for each figure): colour and strength (0: nothing drawn), and how it is worn:
   0 light, from the head down · 1 dark, from the feet up (both along the edges and the ink line) · 2 a gleam crossing metal */
const AURAS = new WeakMap();
const auraNew = m => { const u = { value: new THREE.Vector4(0, 0, 0, 0), mode: { value: 0 } }; AURAS.set(m, u); return u; };
export const AURA_T = { value: 0 };
export const auraOf = m => AURAS.get(m);
const AURA_PARS = 'uniform vec4 uAura;\nuniform float uAuraD;\nvarying float vAuraY;\n';
const AURA_Y = '#include <project_vertex>\n  vAuraY = (modelMatrix * vec4(transformed, 1.0)).y - modelMatrix[3].y;';
function inkSurface(m, metal, rough, rimK = 1, kind = 0, hero = false, merged = null){
  m.userData.inkSurf = { metal, rough, rimK, kind, hero };
  const aura = hero ? auraNew(m) : null;
  m.onBeforeCompile = sh => {
    if (aura){ sh.uniforms.uAura = aura; sh.uniforms.uAuraD = aura.mode; }
    Object.assign(sh.uniforms, { uSky: SKY, uGround: GROUND, uFill: darkFill, uRim: inkRim, uDetail: surfaceDetail,
      uHero: hero && !(merged && merged.npc) ? heroRim : ONE, uCastFog: castFog });
    if (merged) Object.assign(sh.uniforms, { uPlate: { value: merged.plate }, uGlow: { value: merged.glow } });
    else Object.assign(sh.uniforms, { uMetal: { value: metal }, uRough: { value: rough }, uRimK: { value: rimK } });
    sh.vertexShader = 'varying vec3 vDetP;\n' + (merged ? 'attribute vec3 inkCol;\nattribute vec4 inkSurf;\nattribute float inkSel;\nvarying vec3 vInkCol;\nvarying vec4 vInkS;\nvarying float vInkSel;\n' + (hero ? 'attribute float inkBias;\nvarying float vInkBias;\n' : '') : '')
      + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDetP = position;' + (merged ? ' vInkCol = inkCol; vInkS = inkSurf; vInkSel = inkSel;' + (hero ? ' vInkBias = inkBias;' : '') : ''));
    // (in the source, not m.defines: a unit's own armour material is a clone(), and clone() drops defines)
    sh.fragmentShader = '#define LOOK_CAST\n' + (merged ? '#define INK_MERGED\n' : `#define DETAIL_KIND ${kind}\n`) + sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSky, uGround;\nuniform float uFill, uRim, uDetail, uHero, uCastFog;\nvarying vec3 vDetP;'
        + (merged ? '\n#define uBeskar vInkS.w' : '\n#define uBeskar float(DETAIL_KIND)') + (merged ? '\nuniform vec3 uPlate, uGlow;\nvarying vec3 vInkCol;\nvarying vec4 vInkS;\nvarying float vInkSel;\n' + (hero ? 'varying float vInkBias;\n' : '') + '#define uMetal vInkS.x\n#define uRough vInkS.y\n#define uRimK vInkS.z\n'
                  : '\nuniform float uMetal, uRough, uRimK;') + DETAIL_GLSL)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (hero ? heroBandSetup('uMetal', merged ? 'vInkS.w' : 'float(DETAIL_KIND)', merged ? '(vInkBias - 0.5) * 0.8' : '0.0') : '') + (merged ? DETAIL_FRAG_MERGED : DETAIL_FRAG))
      .replace('#include <gradientmap_pars_fragment>', hero ? HERO_BANDS : '#include <gradientmap_pars_fragment>')
      .replace('#include <fog_fragment>', CAST_FOG_GLSL)
      // (merged: the part's own colour, before the stock colour step, so the armour wear that follows it sees it)
      .replace('#include <color_fragment>', (merged ? 'diffuseColor.rgb = vInkSel < 0.5 ? vInkCol : (vInkSel < 1.5 ? diffuse : uPlate) * vInkCol;\n#include <color_fragment>' : '#include <color_fragment>') + (hero ? heroLift(merged ? 'vInkS.w' : 'float(DETAIL_KIND)') : ''))
      // (merged: the material's emissive, the hit flash and the wind-up glow, lights only the parts that take its colour; its glow, all of it)
      .replace('#include <emissivemap_fragment>', merged ? 'totalEmissiveRadiance *= step(0.5, vInkSel) * step(vInkSel, 1.5); totalEmissiveRadiance += uGlow;\n#include <emissivemap_fragment>' : '#include <emissivemap_fragment>')
      .replace('#include <opaque_fragment>', `
        vec3 vv = normalize(vViewPosition);   // towards the camera
        vec3 nn = normalize(normal);
        float lit = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3);
        float rim = pow(1.0 - clamp(dot(nn, vv), 0.0, 1.0), 3.0);
        vec3 surf = vec3(0.0);
        float nnPx = 1.5 * length(fwidth(nn)), detPx = length(fwidth(vDetP));   // (out here: a derivative inside a per-pixel branch is undefined)
        if (uMetal > 0.0){
          vec3 r = inverseTransformDirection(reflect(-vv, nn), viewMatrix);   // world-space reflection
          float w = mix(0.015, 0.2, uRough);
          float sky = smoothstep(-w, w, r.y);
          float horizon = 1.0 - smoothstep(0.0, w * 1.5 + 0.03, abs(r.y));   // the dark line where sky meets ground
          vec3 env = mix(uGround * 0.5, uSky * (0.75 + 0.6 * smoothstep(0.35, 0.9, r.y)), sky) * (1.0 - 0.55 * horizon);
          vec3 metalLit = outgoingLight * 0.45 + env * diffuseColor.rgb * 1.5;
          bool plastoid = uBeskar > 4.5;
          if (plastoid){
            // painted white stays white: most of a warm sun's colour is taken out of the light (it turned the plates to skin),
            // and the shadow side cools
            const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
            vec3 lamp = outgoingLight / max(diffuseColor.rgb, vec3(0.01));
            lamp = mix(vec3(dot(lamp, LUM)), lamp, 0.18) * mix(vec3(0.76, 0.88, 1.14), vec3(1.0), smoothstep(0.3, 0.7, lit));
            metalLit = diffuseColor.rgb * lamp;
            // bright, never glowing: a long roll-off under the bloom threshold, so the bands stay apart in full sun
            float pl = dot(metalLit, LUM);
            if (pl > 0.28) metalLit *= (0.28 + 0.38 * (1.0 - exp(-(pl - 0.28) / 0.38))) / pl;
            // the clear coat: a sheen with a drawn edge where the plate mirrors the open sky, stronger edge-on
            float cw = 0.03 + nnPx, sheen = smoothstep(0.55 - cw, 0.55 + cw, r.y) * 0.5 + smoothstep(0.86 - cw, 0.86 + cw, r.y) * 0.5;
            metalLit += (0.08 + 0.12 * rim) * sheen * min(1.0, 1.6 * dot(uSky, LUM));
          } else if (uBeskar > 3.5){
            float bare = beskarBare(diffuseColor.rgb);
            vec3 silver = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.45 * bare);
            // bare metal is nearly all reflection; a coat of paint keeps its colour under a glossy one
            metalLit = mix(outgoingLight * 0.7, outgoingLight * 0.22, bare) + beskarEnv(r, uSky, uGround, nnPx) * silver * mix(0.8, 1.7, bare);
            metalLit *= 1.0 + 0.07 * bare * beskarGrain(vDetP, detPx);
            // polished, never glowing: the brightest band rolls off under the bloom threshold, and only the sun's glint passes it
            float ml = dot(metalLit, vec3(0.2126, 0.7152, 0.0722));
            if (ml > 0.42) metalLit *= (0.42 + 0.2 * (1.0 - exp(-(ml - 0.42) / 0.3))) / ml;
          }
          outgoingLight = mix(outgoingLight, metalLit, plastoid ? 1.0 : uMetal);
          #if NUM_DIR_LIGHTS > 0
            float glint = pow(max(dot(nn, normalize(directionalLights[0].direction + vv)), 0.0), plastoid ? 70.0 : mix(90.0, 18.0, uRough));
            surf += directionalLights[0].color * smoothstep(0.45, 0.6, glint) * step(0.6, lit) * uMetal * (plastoid ? 0.35 : 0.7);
          #endif
          surf += uSky * smoothstep(0.45, 0.55, rim) * uMetal * (plastoid ? 0.3 : uBeskar > 3.5 ? 0.18 : 0.45);
        } else {
          surf += uSky * rim * (1.0 - uRough) * 0.35 * diffuseColor.rgb;   // leather catches a little; wool almost none
          // dark cloth in the arena: an albedo-independent sky fill plus a cool rim so black robes keep their folds and edges
          float dark = 1.0 - smoothstep(0.004, 0.03, dot(diffuseColor.rgb, vec3(0.333)));   // black cloth and hair only, never skin
          vec3 fill = mix(vec3(dot(uSky, vec3(0.333))), uSky, 0.25);                       // near-neutral so black stays black
          surf += fill * (0.035 + 0.3 * rim) * dark * uFill;
        }
        {
          float upw = clamp(inverseTransformDirection(nn, viewMatrix).y, 0.0, 1.0);
          float band = smoothstep(0.42, 0.52, ${hero ? 'pow(1.0 - clamp(dot(normalize(gBandN), vv), 0.0, 1.0), 3.0)' : 'rim'});   // stepped, like the cel bands: an edge, not a glow
          // where the surface turns edge-on within a pixel or two (a hem, a strap, a plate's lip) the band is thinner than
          // a pixel and breaks up into white specks along the ink: it goes there, and stays on broad curves
          band *= 1.0 - smoothstep(0.18, 0.5, fwidth(rim));${hero ? ' // (a hero: off the clean normal, as his shadows are, or the weave speckles its edge)' : ''}
          vec3 rimC = mix(uSky, vec3(1.0), 0.45) * (0.45 + 0.55 * upw);
          // cloth, leather and skin light up in their own colour, not white (metal and white plate still catch the sky)
          float dl = dot(diffuseColor.rgb, vec3(0.333));
          rimC *= mix(min(diffuseColor.rgb / max(dl, 0.02), vec3(1.6)) * (0.35 + 0.65 * smoothstep(0.02, 0.5, dl)), vec3(1.0), uMetal);
          vec3 rimAdd = rimC * band * uRim * uRimK * uHero * (1.0 - 0.6 * uMetal);
          /* an edge, never a glow: pale cloth and skin already sit near the bloom threshold, so the rim only gets
             the headroom left under it (a light tunic keeps its edge light but never blooms like a saber) */
          float room = clamp((0.55 + 0.07 * (uHero - 1.0) - dot(outgoingLight + surf, vec3(0.2126, 0.7152, 0.0722))) / max(dot(rimAdd, vec3(0.2126, 0.7152, 0.0722)), 1e-3), 0.0, 1.0);
          surf += rimAdd * room;
        }
        outgoingLight += surf;
        if (uMetal <= 0.0){
          /* cloth, skin and leather never bloom: a saber's point light close to pale cloth, or a sunlit white tunic, can
             push the lit surface past the bloom threshold and the whole sleeve flares like a blade. Soft-cap the
             luminance just under it; only blades, bolts and FX (unlit, emissive) glow */
          float ol = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));   // the bloom's own luminance weights (green counts most)
          ${hero ? `/* (a hero, who carries the blade: rolled off sooner and over a longer range, so a pale face or a cream tunic beside
             it keeps its drawn shadows, and drawn back toward its own colour as it goes, not bleached to the blade's white) */
          /* and a coloured light (his own blade close by) tints him, never dyes him: brown skin went ghostly blue, or magenta */
          float own = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.02);
          outgoingLight = mix(outgoingLight, diffuseColor.rgb * (ol / own), 0.65 * smoothstep(0.0, 0.12, ol));
          // (skin holds its own hue closer still, and less of it as it falls dark: a sunset and the colour grade over it turned brown skin to brick red)
          if (${merged ? 'vInkS.w' : 'float(DETAIL_KIND)'} < -0.5 && ol > 0.0){
            vec3 hue = diffuseColor.rgb / own; hue = mix(vec3(1.14, 0.96, 0.82), hue, mix(0.7, 1.0, smoothstep(0.02, 0.22, ol)));
            outgoingLight = mix(outgoingLight, hue * ol, 0.75);
          }
          if (ol > 0.4){
            float over = 1.0 - exp(-(ol - 0.4) / 0.4), dl = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.02);
            outgoingLight = mix(outgoingLight / ol, diffuseColor.rgb / dl, 0.55 * over * over) * (0.4 + 0.24 * over);
          }` : 'if (ol > 0.6) outgoingLight *= (0.6 + 0.12 * (1.0 - exp(-(ol - 0.6) / 0.12))) / ol;'}
        }
        ${hero ? `if (uAura.w > 0.0){
          float aN = 1.0 - clamp(dot(normalize(gBandN), vv), 0.0, 1.0), aUp = inverseTransformDirection(nn, viewMatrix).y;
          if (uAuraD > 1.5){
            if (uMetal > 0.0) outgoingLight += uAura.rgb * uAura.w * (0.3 * aN * aN + 0.75 * smoothstep(0.035, 0.0, abs(fract((vAuraY + vDetP.x * 0.6) * 0.28 - uAuraT * 0.14) - 0.5)));
          } else {
            float aFl = 0.55 + 0.45 * sin(vAuraY * 5.0 - uAuraT * 2.2 + sin(vDetP.x * 9.0 + uAuraT) * 1.5);
            float aW = (uAuraD < 0.5 ? 0.25 + 0.75 * smoothstep(-0.2, 0.8, aUp) : 0.12 + 0.88 * smoothstep(1.7, 0.1, vAuraY)) * aFl;
            if (uAuraD > 0.5) outgoingLight *= 1.0 - min(0.5, uAura.w * 1.6) * (0.75 + 0.25 * aFl);   // (the dark: they are a shadow themselves)
            outgoingLight += uAura.rgb * uAura.w * aW * (uAuraD < 0.5 ? 0.18 + 0.3 * aN : 0.5 * aN * aN + 0.25 * aN);   // (the light comes from all of them, not from their edges)
          }
        }` : ''}
        outgoingLight = clamp(outgoingLight, 0.0, 64.0);   // (whatever a pixel came to, a colour the bloom can spread)
        #include <opaque_fragment>`);
  };
  if (hero){ const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.uniforms.uAuraT = AURA_T; sh.vertexShader = 'varying float vAuraY;\n' + sh.vertexShader.replace('#include <project_vertex>', AURA_Y); sh.fragmentShader = 'uniform float uAuraT;\n' + AURA_PARS + sh.fragmentShader; }; }
  m.customProgramCacheKey = () => merged ? 'ink-surface-merged' + (hero ? 'h' : '') : 'ink-surface-' + (metal > 0 ? 'm' : 'c') + kind + (hero ? 'h' : '');
  return m;
}

/* ONE MATERIAL FOR A WHOLE CHARACTER — every opaque part of a model drawn in one draw call instead of one per material.
   The parts' own colours and surfaces ride on the merged geometry (inkAttrs); this material's own colour, emissive and
   opacity are the ones the game changes at run time (an NPC's armour: its tint, hit flash and wind-up glow), and apply
   only to the parts marked for them (inkSel 1). plate: the colour inkSel 2 parts take (a second, darker plate colour
   the game can also retint), held by reference so changing it shows at once. */
export function inkMergedMaterial(o = {}){
  const plate = o.plate || new THREE.Color(1, 1, 1);
  const glow = new THREE.Color(0, 0, 0);
  const m = inkSurface(new THREE.MeshToonMaterial({ color: o.color != null ? o.color : 0xffffff, gradientMap: toonRamp() }), 0, 0.8, 1, 0, !!o.hero, { plate, glow, npc: !!o.npc });
  m.userData.plate = plate; m.userData.glow = glow;
  return m;
}
/* the per-vertex surface of one part for a merged model: its material's colour (or which tintable colour it takes), its
   metal, roughness, rim and detail kind. Added to a NON-INDEXED geometry in place. A Blender piece's painted light and
   shadow (userData.shade, one a vertex) multiplies whichever colour the part takes */
const _ic = new THREE.Color();
export function inkAttrs(g, mat, sel = 0){
  const n = g.attributes.position.count, S = (mat.userData && mat.userData.inkSurf) || { metal: 0, rough: 0.8, rimK: 1, kind: 0 };
  _ic.copy(mat.color || _ic.setRGB(1, 1, 1));
  const col = new Float32Array(n * 3), surf = new Float32Array(n * 4), s = new Float32Array(n), shade = g.userData.shade;
  if (sel) _ic.setRGB(1, 1, 1);   // (the material's own colour, or its plate's: only the shade rides here)
  for (let i = 0; i < n; i++){
    const k = shade ? shade[i] : 1;
    col[i*3] = _ic.r * k; col[i*3+1] = _ic.g * k; col[i*3+2] = _ic.b * k;
    surf[i*4] = S.metal; surf[i*4+1] = S.rough; surf[i*4+2] = S.rimK; surf[i*4+3] = S.kind;
    s[i] = sel;
  }
  g.setAttribute('inkCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('inkSurf', new THREE.BufferAttribute(surf, 4));
  g.setAttribute('inkSel', new THREE.BufferAttribute(s, 1));
  g.setAttribute('inkBias', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1));   // (no painted shadow bias)
  return g;
}
/* a two-sided part (cloth) inside a merged one-sided draw: the part again, every triangle wound the other way with its
   normals flipped, so its back shows as it did with side: DoubleSide. Indexed geometry; returns the copy */
export function backFaces(g){
  const c = g.clone(), I = c.index.array, nrm = c.attributes.normal;
  for (let t = 0; t + 2 < I.length; t += 3){ const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; }
  if (nrm) for (let i = 0; i < nrm.array.length; i++) nrm.array[i] = -nrm.array[i];
  return c;
}

/* STYLED-SHAPE CACHE — the crease pass (prep) and the ink hull (outlineGeo) are most of what building a model costs, and
   models are built from fresh geometry every time (a design's parts are made on the spot), with most parts repeating
   across a model's looks, across models and across rebuilds. A finished shape is kept by its CONTENT (every attribute
   and the index, hashed), so an identical part never runs the pass twice. The results are shared: nothing changes a
   styled geometry in place (the NPC bake merges copies: enemies/kit.js strip; a hero's meshes draw it as it is). */
const STYLED = new Map(), HULLS = new Map();
function hashArray(a, h1, h2){
  const v = a.BYTES_PER_ELEMENT === 4 ? new Uint32Array(a.buffer, a.byteOffset, a.length) : a;   // (floats by their bits)
  for (let i = 0; i < v.length; i++){ const x = v[i]; h1 = Math.imul(h1 ^ x, 0x01000193); h2 = Math.imul(h2 + x, 0x5bd1e995) ^ (h2 >>> 15); }
  return [h1, h2];
}
function geoKey(g, posOnly = false){
  let h = [0x811c9dc5, 0x9747b28c];
  const names = posOnly ? ['position'] : Object.keys(g.attributes).sort();
  let sig = '';
  for (const n of names){
    const at = g.attributes[n];
    if (!at || at.isInterleavedBufferAttribute) return 'u' + g.uuid;   // (not hashable as a plain array: never shared)
    sig += n + at.itemSize + (at.normalized ? 'n' : '') + at.count + ',';
    h = hashArray(at.array, h[0], h[1]);
  }
  if (g.index){ sig += 'i' + g.index.count; h = hashArray(g.index.array, h[0], h[1]); }
  if (!posOnly) for (const gr of g.groups) sig += 'g' + gr.start + '.' + gr.count + '.' + gr.materialIndex;
  return sig + ':' + (h[0] >>> 0).toString(36) + (h[1] >>> 0).toString(36);
}

// the ink line is full width where distance × tan(half the lens) passes INK_REF (about the play camera), never under INK_MIN of it
const INK_REF = '2.4', INK_MIN = '0.3';

/* What each vertex of a skinned piece hangs from. Asking (`weigh`) is most of what a figure costs to build, and the answer is
   the same for everybody who wears the piece, so it is asked once for a geometry and shared: nothing writes to it after */
const SKINS = new WeakMap();   // geometry -> weigh -> { idx, wt }
function skinOf(g, weigh){
  let by = SKINS.get(g); if (!by) SKINS.set(g, by = new WeakMap());
  let s = by.get(weigh); if (s) return s;
  const p = g.attributes.position, n = p.count, idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4);
  for (let i = 0; i < n; i++){
    const ws = weigh(p.getX(i), p.getY(i), p.getZ(i));
    for (let j = 0; j < ws.length && j < 4; j++){ idx[i*4+j] = ws[j][0]; wt[i*4+j] = ws[j][1]; }
  }
  by.set(weigh, s = { idx, wt }); return s;
}

export function makeStyle(name = 'ink', colors = {}){
  const cfg = STYLE_DEFS[name] || STYLE_DEFS.forged;
  const mats = new Map();
  let outlineMat = null;

  function mat(key, over = {}){
    const id = key + JSON.stringify(over);
    if (mats.has(id)) return mats.get(id);
    const d = { ...MATERIALS[key], ...(colors[key] != null ? { c: colors[key] } : {}), ...over };
    if (key === 'visor' && colors.visorGlow != null){ d.e = colors.visorGlow; d.ei = 1; }   // (a tinted visor lights in its own hue)
    if (d.shade) d.c = new THREE.Color(d.c).multiplyScalar(d.shade).getHex();
    let m;
    if (cfg.toon){
      // cel bands flatten metal; lift metals a touch so beskar still reads bright against the suit
      const c = new THREE.Color(d.c);
      if (d.m) c.offsetHSL(0, -0.05, 0.08);
      m = inkSurface(new THREE.MeshToonMaterial({ color: c, gradientMap: toonRamp() }), Math.min(1, Math.max(0, ((d.m || 0) - 0.2) / 0.7)), d.r ?? 0.8, d.noRim ? 0 : 1, d.kind ?? detailKind(key), !String(key).startsWith('npc:'));
    } else {
      m = new THREE.MeshStandardMaterial({
        color: d.c, roughness: d.r ?? 0.8, metalness: (d.m || 0) * (cfg.env ? 1 : 0.75), flatShading: cfg.flat,
        vertexColors: !!cfg.gradient,
      });
      if (cfg.env){ m.envMap = envMap(); m.envMapIntensity = d.m ? 0.4 : 0.2; }
    }
    if (d.e){ m.emissive = new THREE.Color(d.e); m.emissiveIntensity = d.ei ?? 1; }
    if (d.side) m.side = d.side;
    if (d.paint) m.vertexColors = true;   // (a Blender piece's painted light and shadow: model/body.js; merge.js bakes it in)
    if (d.o != null){ m.transparent = true; m.opacity = d.o; m.depthWrite = false; }   // see-through parts (light stubble)
    m.userData.ink = { key, over };
    mats.set(id, m);
    return m;
  }
  /* small un-outlined details (eyes, brows, nose, mouth, visor slits) sit at grazing angles on the head, where the rim
     band would draw stray light lines across the face: they get the same material without the rim (heroes only: NPC
     bakes group meshes by material, so their materials stay one per key) */
  const noRim = m => m.userData.ink && cfg.toon && !m.userData.ink.key.startsWith('npc:') ? mat(m.userData.ink.key, { ...m.userData.ink.over, noRim: 1 }) : m;

  function prep(g){
    if (g.userData.styled) return g.userData.styled;
    if (g.userData.ownNormals) return g;   // (shaded as Blender left it)
    // the same part built again (every model builds fresh geometry, and most parts repeat across a model's looks and
    // across models): the crease pass already done for an identical shape is reused (geoKey)
    const key = !cfg.gradient && !cfg.jitter ? cfg.label + ':' + geoKey(g) : null;
    if (key && STYLED.has(key)) return (g.userData.styled = STYLED.get(key));
    let out = g;
    if (cfg.gradient) bakeGradient(out, cfg.gradient);
    if (cfg.jitter){
      // every triangle gets its own small value shift, so facets read like cut stone even under flat light
      out = out.index ? out.toNonIndexed() : out;
      const col = out.attributes.color;
      for (let t = 0; t < col.count; t += 3){
        const k = 1 + (Math.sin(t * 12.9898 + 78.233) * 43758.5453 % 1) * cfg.jitter;
        for (let v = t; v < t + 3; v++) col.setXYZ(v, col.getX(v) * k, col.getY(v) * k, col.getZ(v) * k);
      }
    }
    if (cfg.crease){
      // the crease pass hashes positions to 1cm; work at 100x so small parts (visor slits, finials) keep their edges
      out = creased(out.clone().scale(100, 100, 100), cfg.crease).scale(0.01, 0.01, 0.01);
      // a sliver triangle (the fingers' ridges have a few) comes out with a zero normal; the shader's normalize() of it is
      // NaN, which the bloom blur smears into a black box on GPUs that don't clamp it (seen on Firefox)
      const n = out.attributes.normal;
      for (let i = 0; i < n.count; i++) if (!(n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 > 1e-6)) n.setXYZ(i, 0, 1, 0);
      out = weld(out);   // (the crease pass gives every triangle corners of its own; most come out the same again)
    }
    g.userData.styled = out;
    if (key) STYLED.set(key, out);
    return out;
  }

  function outlineGeo(g){
    if (g.userData.hull) return g.userData.hull;
    // (positions only: the hull keeps nothing else but a Blender piece's own ink widths, baked in by model/merge.js)
    const wide = g.attributes.inkWide, key = geoKey(g, true) + (wide ? ':' + hashArray(wide.array, 0x811c9dc5, 0x9747b28c).join('.') : '');
    if (HULLS.has(key)) return (g.userData.hull = HULLS.get(key));
    const c = g.clone();
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'inkWide') c.deleteAttribute(k);
    const m = smoothNormals(weldNear(c, 1e-4));
    // (where a piece has no ink there is no hull either: in a crease that folds through itself it would show as a black shard)
    const w = m.attributes.inkWide;
    if (w && m.index){ const ix = m.index.array, keep = []; for (let t = 0; t < ix.length; t += 3) if (w.getX(ix[t]) + w.getX(ix[t+1]) + w.getX(ix[t+2]) > 0) keep.push(ix[t], ix[t+1], ix[t+2]); if (keep.length < ix.length) m.setIndex(keep); }
    g.userData.hull = m;
    HULLS.set(key, m);
    return m;
  }

  let wideMat = null;
  // wide: for a part that carries its own ink widths (inkWide)
  function inkMaterial(wide = false){
    if (wide ? wideMat : outlineMat) return wide ? wideMat : outlineMat;
    const m = new THREE.MeshBasicMaterial({ color: 0x07060a, side: THREE.BackSide });
    m.userData.inkOff = cfg.outline;   // (how far it pushes out)
    m.onBeforeCompile = sh => {
      sh.uniforms.uCastFog = castFog;
      /* THE INK LINE'S WIDTH FOLLOWS THE CAMERA: a fixed width in metres that suits a fight is a slab of black in a
         close-up. It is full width from the play camera out, and thins as the lens comes in (or zooms), so the line
         stays a few pixels wide. Pushed out after skinning, along the skinned normal */
      sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
        {
          #ifdef USE_SKINNING
            vec3 inkN = objectNormal;
          #else
            vec3 inkN = normal;
          #endif
          float inkL = length(inkN);
          vec4 inkP = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            inkP = instanceMatrix * inkP;
          #endif
          float inkZ = -(modelViewMatrix * inkP).z / projectionMatrix[1][1];
          if (inkL > 1e-5) transformed += inkN / inkL * ${cfg.outline.toFixed(4)}${wide ? ' * inkWide' : ''} * clamp(inkZ / ${INK_REF}, ${INK_MIN}, 1.0)
            * lookInk(normalize((modelMatrix * vec4(inkN, 0.0)).xyz));   // thin in the sun, heavier in the shade (engine/render-look.js)
        }`);
      sh.vertexShader = LOOK_INK + '\n' + sh.vertexShader;
      if (wide) sh.vertexShader = 'attribute float inkWide;\n' + sh.vertexShader;
      // the outline fades with the body it wraps (CAST FOG)
      sh.fragmentShader = LOOK_PARS + '\nuniform float uCastFog;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  ' + LOOK_INK_COLOR).replace('#include <fog_fragment>', CAST_FOG_GLSL);
    };
    m.customProgramCacheKey = () => (wide ? 'ink-outline-wide2' : 'ink-outline-castfog2') + cfg.outline.toFixed(4);
    if (wide) wideMat = m; else { outlineMat = m; m.userData.wide = () => inkMaterial(true); }   // (merge.js: a merged hull carries every part's own width)
    return m;
  }

  /* place a styled mesh: S.add(geo, 'beskar', parent, [x,y,z], [rx,ry,rz], {shadow, outline, scale}) */
  function add(geo, key, parent, p = [0,0,0], r = [0,0,0], o = {}){
    let material = typeof key === 'string' ? mat(key) : key;
    if (o.outline === false) material = noRim(material);
    const m = new THREE.Mesh(prep(geo), material);
    m.position.set(p[0], p[1], p[2]);
    m.rotation.set(r[0], r[1], r[2]);
    if (o.scale) Array.isArray(o.scale) ? m.scale.set(...o.scale) : m.scale.setScalar(o.scale);
    m.castShadow = o.shadow !== false;
    if (cfg.outline && o.outline !== false){
      const hull = new THREE.Mesh(outlineGeo(geo), inkMaterial());
      hull.castShadow = false;
      m.add(hull);
    }
    parent.add(m);
    return m;
  }

  /* place a SKINNED styled mesh: one continuous surface that bends with the rig instead of a rigid piece per joint.
     geo is built in `frame`'s space (a rig joint, in the rest pose), `bones` are rig joints and
     weigh(x, y, z) → [[boneIndex, weight], …] (up to 4, summing to 1) says how much each joint carries a vertex.
     The mesh hangs off `root` (the model root, vis); its ink hull is a skinned child so hiding the mesh hides both. */
  // (readySkinned: all that takes long in it, a step at a time, for somebody dressed in the middle of play: it is kept, so addSkinned finds it done)
  function* readySkinned(geo, weigh, o = {}){
    const g = prep(geo); yield;
    if (weigh){ skinOf(g, weigh); yield; }
    if (cfg.outline && o.outline !== false){ const h = outlineGeo(geo); yield; if (weigh){ skinOf(h, weigh); yield; } }
  }
  function addSkinned(geo, key, root, frame, bones, weigh, o = {}){
    root.updateWorldMatrix(true, true);   // the rest pose: bind against it
    const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(frame.matrixWorld);
    const still = toRoot.elements.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-9);   // (built in the root's own space: nothing to move)
    const skinned = g => {
      const out = g.clone(), { idx, wt } = skinOf(g, weigh);
      out.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
      out.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
      if (still) return out; out.applyMatrix4(toRoot); if (toRoot.determinant() > 0) return out;
      const ix = Array.from(out.index ? out.index.array : { length: out.attributes.position.count }, (v, i) => v ?? i); for (let t = 0; t < ix.length; t += 3) [ix[t+1], ix[t+2]] = [ix[t+2], ix[t+1]]; out.setIndex(ix); return out;   // (built the other way round: newman/gunner.js)
    };
    const skeleton = new THREE.Skeleton(bones);   // rig groups work as bones: a skeleton only reads their world matrices
    const bind = (m, parent) => {
      m.frustumCulled = false;   // the bounds would be the rest pose's; the hero is always on screen anyway
      parent.add(m); m.updateMatrixWorld(true);
      m.bind(skeleton, m.matrixWorld);
      return m;
    };
    const painted = geo.attributes.color && typeof key === 'string';
    const m = bind(new THREE.SkinnedMesh(skinned(prep(geo)), typeof key === 'string' ? mat(key, painted ? { paint: 1 } : {}) : key), root);
    m.castShadow = o.shadow !== false;
    if (cfg.outline && o.outline !== false){
      const hull = bind(new THREE.SkinnedMesh(skinned(outlineGeo(geo)), inkMaterial(!!geo.attributes.inkWide)), m);
      hull.castShadow = false;
    }
    return m;
  }

  // glowing seam line — a thin unlit strip VFX can pulse later (the look decides whether a hero has them)
  const seamMats = new Map();
  function seam(geo, color, parent, p, r, o = {}){
    if (!seamMats.has(color)) seamMats.set(color, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    const m = new THREE.Mesh(geo, seamMats.get(color));
    m.position.set(...p); if (r) m.rotation.set(...r);
    if (o.scale) m.scale.set(...o.scale);
    parent.add(m);
    return m;
  }

  const outline = () => cfg.outline ? inkMaterial() : null;
  return { name, cfg, mat, add, addSkinned, readySkinned, outline, seam, seamMats };
}
