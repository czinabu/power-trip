// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Ink look for the arenas: the same cel bands + dark ink outline as the heroes and enemies, applied to every static
// arena prop, then BAKED into one mesh per material (plus one outline hull per material) so a whole arena costs a
// couple of dozen draw calls instead of hundreds.

import * as THREE from 'three';
import { LOOK_INK, LOOK_INK_COLOR, LOOK_PARS } from '../engine/render-look.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { registerProp, fadeTex, FADE_W } from './camblock.js';
import { DETAIL } from '../data/depth.js';
import { dressArenaSteps } from './dress.js';
import { staticHullSteps } from './ink-hull.js';
import { weldNear, smoothNormals } from '../engine/weld.js';
import { surfaceFor, surfaceUniforms, SURF_PARS, surfGlsl, surfLite, SHADE_GLSL, shadeOf } from './surface.js';

export const INK = 0x07060a;   // the model outline colour

let _ramp = null;
// the heroes' toon ramp (player/model/styles.js): three lit bands and a shadow band, hard steps
function ramp(){
  if (_ramp) return _ramp;
  _ramp = new THREE.DataTexture(new Uint8Array([70, 150, 235, 255]), 4, 1, THREE.RedFormat);
  _ramp.minFilter = _ramp.magFilter = THREE.NearestFilter;
  _ramp.needsUpdate = true;
  return _ramp;
}

const toonCache = new Map();
let surfId = 0;
/* a cel-shaded material for an arena surface (cached per colour/side/emissive, shared across rebuilds) */
export function toon(color, o = {}){
  const id = color + '|' + (o.side || 0) + '|' + (o.emissive || 0) + '|' + (o.ei || 0) + '|' + (o.map ? o.map.uuid : '') + (o.decal ? '|d' : '') + (o.surf ? '|' + o.surf.kind + (o.surf.S.id ||= ++surfId) : '');
  if (toonCache.has(id)) return toonCache.get(id);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp() });
  if (o.side) m.side = o.side;
  if (o.emissive){ m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.map) m.map = o.map;
  // a decal (a far window sitting a few centimetres proud of its wall: world/backdrop.js) keeps its polygon offset
  if (o.decal){ m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; }
  if (o.surf) m.userData.surf = o.surf;   // (a painted surface, laid on when it's baked: world/surface.js)
  toonCache.set(id, m);
  return m;
}

/* the arena GROUND: the same cel bands, plus two things that stop a 9 m painted tile from reading as wallpaper:
   broad light/dark patches tied to world position (tens of metres across), and, on organic ground (sand, snow,
   grass…, o.mix), a second copy of the tile, turned and rescaled, that takes over in patches so the repeat breaks
   up. Laid-out floors (flagstones, deck plates, boards) keep their grid and only get the patches. */
const groundCache = new Map();
export function toonGround(color, o = {}){
  const id = color + '|' + (o.map ? o.map.uuid : '') + '|' + (o.mix ? 1 : 0) + '|' + (o.macro ?? 0.08) + (o.surf ? '|' + (o.surf.id ||= ++surfId) : '') + (o.plan ? '|p'+(o.plan.key||'') : '') + (o.land ? '|l' : '') + (o.chunk ? '|c' : '') + (o.terrain ? '|terrain' : '');
  if (groundCache.has(id)) return groundCache.get(id);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp() });
  if (o.map) m.map = o.map;
  const macro = (o.macro ?? 0.08).toFixed(3), mix = o.mix && o.map;
  // a world with painted surfaces (o.surf): its shadows take the same lean on the ground, and o.plan ({ value: texture }, size)
  // lays the arena's painted plan over the tile (world/groundplan.js)
  const S = o.surf, plan = o.plan, land = o.land, terrain = o.terrain;   // (o.land: the country past the edge, world/beyond.js)
  // o.chunk ({ value: the floor's size }): the same ground on a piece torn out of it (world/chunks.js), wherever that has got to:
  // its top is drawn as the patch it came from (aHome: where that was, and how it's turned), its sides in their own colours
  // (aSkin), with the Force's light on them (aLit)
  const chunk = o.chunk;
  // Terrain is opt-in: one coherent sampled rock face/grass shader, without a texture or mesh pass on existing worlds.
  m.onBeforeCompile = sh => {
    if (S) sh.uniforms.uShade = shadeOf(S);
    if (chunk) sh.uniforms.uFloor = chunk;
    if (plan){ sh.uniforms.uPlan = plan.tex; sh.uniforms.uPlanSize = plan.size; sh.uniforms.uPlanOrigin = plan.origin || {value:new THREE.Vector2()}; }
    if (land) Object.assign(sh.uniforms, land.U);
    if (terrain) {
      sh.uniforms.uGroundRock = {value:new THREE.Color(terrain.rock)};
      sh.uniforms.uGroundBed = {value:new THREE.Color(terrain.bed)};
      sh.uniforms.uGroundMoss = {value:new THREE.Color(terrain.moss)};
    }
    sh.vertexShader = 'varying vec3 vGWorld;\n' + (terrain ? 'varying float vGroundUp;\n' : '') + sh.vertexShader
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vGWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;' + (terrain ? '\n  vGroundUp = normalize(mat3(modelMatrix) * normal).y;' : ''));
    if (chunk) sh.vertexShader = 'attribute vec4 aSkin;\nattribute vec4 aHome;\nattribute vec3 aLit;\nuniform vec2 uFloor;\nvarying vec4 vSkin;\nvarying vec3 vLit;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
  vec2 gHome = aHome.xy + vec2(aHome.z * position.x + aHome.w * position.z, aHome.z * position.z - aHome.w * position.x);
  vSkin = aSkin; vLit = aLit;
  #ifdef USE_MAP
    vMapUv = (mapTransform * vec3(gHome.x / uFloor.x + 0.5, 0.5 - gHome.y / uFloor.y, 1.0)).xy;
  #endif`)
      .replace('vGWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;', 'vGWorld = vec3(gHome.x, 0.0, gHome.y);');
    sh.fragmentShader = `varying vec3 vGWorld;${chunk ? '\nvarying vec4 vSkin;\nvarying vec3 vLit;' : ''}
      ${S ? 'uniform vec3 uShade; const float vHatch = 0.0, uHatch = 0.0;' : ''}
      ${plan ? 'uniform sampler2D uPlan; uniform vec2 uPlanSize; uniform vec2 uPlanOrigin;' : ''}
      ${terrain ? 'varying float vGroundUp; uniform vec3 uGroundRock, uGroundBed, uGroundMoss;' : ''}
      float gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gNoise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
        return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      ${land ? land.PARS : ''}
      ` + sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 gUv = ${land ? land.UV : 'vMapUv'};
        vec4 gTex = texture2D(map, gUv);
        ${mix ? `
        vec2 gUvB = mat2(0.8, -0.6, 0.6, 0.8) * gUv * 0.73 + vec2(0.37, 0.71);
        float gSel = smoothstep(0.46, 0.54, gNoise(vGWorld.xz * 0.06 + 3.1));
        gTex = mix(gTex, texture2D(map, gUvB), gSel);` : ''}
        diffuseColor *= gTex;
      #endif
      float gMac = gNoise(vGWorld.xz * 0.025) * 0.65 + gNoise(vGWorld.xz * 0.08 + 7.0) * 0.35;
      diffuseColor.rgb *= 1.0 + (gMac - 0.5) * 2.0 * ${macro};
      ${terrain ? `
      // Horizontal weathering and sloping sediment occur in world metres,
      // only on real steep hillside faces. Gentle slopes and walking pads
      // keep the ordinary painted grass. The ground plan is still overlaid
      // at the same original coordinates so route navigation stays clear.
      float rise = 1.0 - clamp(vGroundUp, 0.0, 1.0);
      float exposure = smoothstep(0.10,0.43,rise);
      if(exposure > 0.0){
        vec3 wp = vGWorld;
        float roll = gNoise(wp.xz*0.054 + vec2(wp.y*0.021,0.0));
        float broken = gNoise(wp.xz*0.13 + vec2(wp.y*0.10,-wp.y*0.04));
        float beds = 0.5+0.5*sin(wp.y*0.92 + roll*4.9 + sin(wp.x*0.065+wp.z*0.021)*2.0);
        float cuts = 0.5+0.5*sin(wp.y*2.3+roll*4.0+broken*1.8);
        vec3 slate = mix(uGroundBed,uGroundRock,smoothstep(0.13,0.88,0.64*beds+0.36*broken));
        slate *= 0.92+0.15*roll-0.13*smoothstep(0.72,0.97,cuts);
        // Lichen tints the shallow shelf shoulders, not the vertical rock.
        float ledge = (1.0-smoothstep(0.28,0.55,rise))*smoothstep(0.46,0.80,roll+0.13*broken);
        diffuseColor.rgb = mix(diffuseColor.rgb,mix(slate,uGroundMoss,ledge*0.70),exposure);
      }` : ''}${plan ? `
      { vec4 gp = texture2D(uPlan, vec2((vGWorld.x-uPlanOrigin.x) / uPlanSize.x + 0.5, 0.5 - (vGWorld.z-uPlanOrigin.y) / uPlanSize.y));${land ? '\n        gp.a *= smoothstep(0.0, 5.0, uLandHalf.x - abs(vGWorld.x)) * smoothstep(0.0, 5.0, uLandHalf.y - abs(vGWorld.z));' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, gp.rgb * (0.75 + 0.25 * diffuseColor.rgb / max(diffuse, 1e-3)), gp.a); }` : ''}
      ${land ? land.BODY : ''}${chunk ? `
      bool gTop = vSkin.a > 0.95;
      if (!gTop) diffuseColor.rgb = vSkin.rgb;` : ''}`);
    if (chunk) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (!gTop) totalEmissiveRadiance += vSkin.rgb * 0.26;   // (its own colour holds in the blue of a painted shadow: earth stays brown)
      totalEmissiveRadiance += vLit * (gTop ? smoothstep(1.55, 1.9, vSkin.a) * 0.3 : vSkin.a);`);
    if (S) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + SHADE_GLSL);
  };
  m.customProgramCacheKey = () => 'toon-ground' + (mix ? 'm' : '') + macro + (S ? 's' : '') + (plan ? 'p' : '') + (land ? 'l' : '') + (chunk ? 'c' : '') + (terrain ? 't' : '');
  groundCache.set(id, m);
  return m;
}

/* a toon material of its own (not cached): for things the game recolours or flashes per object (barrels) */
export function toonUnique(color, o = {}){
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp() });
  if (o.emissive){ m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  return m;
}

const inkCache = new Map();
/* the outline hull material: back faces pushed out along the normal, drawn in ink. grow (metres): past this distance
   from the lens the outline thickens with it, so a mountain hundreds of metres out keeps a visible line */
export function inkHull(width, grow = 0){
  const k = width.toFixed(3), g = grow.toFixed(1), id = k + '|' + g;
  if (inkCache.has(id)) return inkCache.get(id);
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const push = grow > 0 ? `${k} * max(1.0, distance((modelMatrix * vec4(position, 1.0)).xyz, cameraPosition) / ${g})` : k;
  // the hull is dropped right at the lens: if the camera grazes (or briefly clips into) a prop, the hull's back faces
  // would otherwise fill the view solid black instead of letting you see through
  m.onBeforeCompile = sh => {
    sh.vertexShader = LOOK_INK + '\nvarying float vInkDepth;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${push}
    * lookInk(normalize((modelMatrix * vec4(normal, 0.0)).xyz)) * lookInkFar(distance((modelMatrix * vec4(position, 1.0)).xyz, cameraPosition));`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vInkDepth = -mvPosition.z;');
    sh.fragmentShader = LOOK_PARS + '\nvarying float vInkDepth;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n  ' + LOOK_INK_COLOR)
      .replace('void main() {', 'void main() {\n  if (vInkDepth < 0.6) discard;');
  };
  m.customProgramCacheKey = () => 'inkhull' + id;
  inkCache.set(id, m);
  return m;
}

/* SEE-THROUGH — a baked prop standing between the lens and the hero turns slightly see-through, whole and in its own
   shape, so the hero (and the fight) stay in view instead of the camera diving in past it. Each merged vertex carries
   its prop's id (aProp); world/camblock.js decides per frame which props are in the way and eases their entry in a
   small fade texture, which the vertex shader reads. The fade itself is a fine screen-door dither (no transparency
   sorting against the merged arena meshes); shadows are drawn with a separate depth material and stay whole. */
export const SEE = {
  tex: { value: fadeTex },
  amt: { value: 1 },        // × every prop's own fade, which is already the share of its pixels dropped (camblock.js FADE_TO)
};
const seeCache = new Map();
/* the see-through variant of a baked arena material (cached per source material, shared across rebuilds).
   shade: a SURFACE (not an outline hull) also takes the arena's form shading (PROP_SHADE below) */
export function seeThrough(src, shade = false){
  const surf = shade && src.userData.surf, lite = surf && surfLite();   // (a change of quality gets its own version at the next build)
  const id = src.uuid + (shade ? '|s' : '') + (lite ? 'l' : '');
  if (seeCache.has(id)) return seeCache.get(id);
  const m = src.clone();
  const prev = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.userData = {};   // (clone() copies it through JSON; nothing reads it past here)
  m.onBeforeCompile = (sh, r) => {
    prev.call(src, sh, r);
    if (surf) surfaceUniforms(sh, surf);
    sh.uniforms.uSeeTex = SEE.tex; sh.uniforms.uSeeAmt = SEE.amt;
    if (shade){ sh.uniforms.uLamp = SCALE_U.lamp; sh.uniforms.uLit = SCALE_U.lit; }
    sh.vertexShader = `attribute float aProp;\nuniform sampler2D uSeeTex;\nvarying float vSee;\n${shade ? 'varying float vPropK;\nvarying float vPropY;\nattribute vec2 aDet;\nvarying vec2 vDet;\nvarying vec3 vDetW;\nvarying vec3 vDetN;\nattribute vec3 aEdgeP;\nattribute vec3 aEdgeH;\nvarying vec3 vEdgeP;\nvarying vec3 vEdgeH;\n' : ''}` + sh.vertexShader
      .replace('#include <project_vertex>', `#include <project_vertex>
  int sid = int(floor(aProp + 0.5));
  vSee = sid == -2 ? 0.94 * (1.0 - smoothstep(1.6, 4.4, -mvPosition.z)) : sid < 0 ? 0.0 : texelFetch(uSeeTex, ivec2(sid % ${FADE_W}, sid / ${FADE_W}), 0).r;${shade ? `
  vPropK = fract(sin(float(sid) * 12.9898 + 4.1) * 43758.5453);
  vPropY = (modelMatrix * vec4(transformed, 1.0)).y;
  vDet = aDet; vDetW = (modelMatrix * vec4(transformed, 1.0)).xyz; vDetN = normalize(mat3(modelMatrix) * objectNormal);
  vEdgeP = aEdgeP; vEdgeH = aEdgeH;` : ''}`);
    sh.fragmentShader = `varying float vSee;\nuniform float uSeeAmt;\n${shade ? 'varying float vPropK;\nvarying float vPropY;\nvarying vec2 vDet;\nvarying vec3 vDetW;\nvarying vec3 vDetN;\nvarying vec3 vEdgeP;\nvarying vec3 vEdgeH;\nuniform vec3 uLamp;\nuniform float uLit;\nfloat vWin = 0.0;\n' : ''}${surf ? SURF_PARS : ''}` + sh.fragmentShader
      .replace('void main() {', `void main() {
  if (vSee > 0.0 && vSee * uSeeAmt > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;`);
    if (shade) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= (1.0 + (vPropK - 0.5) * ${PROP_SHADE.jitter.toFixed(3)})
    * mix(${PROP_SHADE.foot.toFixed(3)}, 1.0, smoothstep(0.0, ${PROP_SHADE.footH.toFixed(2)}, vPropY))
    * (1.0 + ${PROP_SHADE.crown.toFixed(3)} * smoothstep(${PROP_SHADE.crownY[0].toFixed(1)}, ${PROP_SHADE.crownY[1].toFixed(1)}, vPropY));
${SCALE_GLSL}
${EDGE_GLSL}${surf ? surfGlsl(lite) : ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += uLamp * vWin;`);
    if (surf) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + SHADE_GLSL);
  };
  m.customProgramCacheKey = () => key + '|see' + (shade ? 's' : '') + (surf ? lite ? 'pl' : 'p' : '');
  seeCache.set(id, m);
  return m;
}

/* FORM SHADING for the baked arena surfaces, so a courtyard of same-coloured blocks doesn't read as one flat mass:
   jitter  each prop's value is nudged by up to ±half this (seeded by its id: the same every run), so neighbouring
           walls, crates and columns separate
   foot    every prop darkens toward the ground (to this share of its colour over footH metres): it sits ON the
           floor instead of floating, even on tiers without ambient occlusion
   crown   tall things lighten a little toward the sky between crownY metres: skylines lift off the walls below */
const f3 = v => v.toFixed(3);
export const PROP_SHADE = { jitter: 0.16, foot: 0.68, footH: 1.6, crown: 0.1, crownY: [5, 26] };

/* PAINTED EDGES — every baked box (cover, crates, walls, steps, plinths) gets a lighter chamfer line along its edges and
   a little wear toward its corners, the way a painted cel prop catches light on its bevel. Without it a block of cover
   was one flat colour bounded by an outline: it read as an untextured placeholder next to the detailed cast. Works in
   the box's own frame (aEdgeP: the point, aEdgeH: the half size, both in metres; zero for anything not a box), so a
   turned crate keeps its lines on its own edges. The band keeps at least a pixel or so, and fades out where the edge
   is far enough away to just shimmer.
   width  the chamfer band (metres)   lift  how much lighter it is   top  extra on the top edges (they face the sky)
   wear   darkening toward the corners, broken up by noise */
export const EDGE = { width: 0.07, lift: 0.26, top: 0.14, wear: 0.12 };
const EDGE_GLSL = `
  if (vEdgeH.x > 0.0){
    vec3 a = vEdgeH - abs(vEdgeP);                         // metres to each pair of faces
    // the face this pixel is on is the axis nearest zero: the edge is the nearer of the other two
    float d1 = min(a.x, min(a.y, a.z));
    float d2 = a.x + a.y + a.z - d1 - max(a.x, max(a.y, a.z));
    float px = max(fwidth(d2), 1e-4);
    float far = 1.0 - smoothstep(0.35, 0.9, px / ${f3(EDGE.width)});
    float band = (1.0 - smoothstep(${f3(EDGE.width)}, ${f3(EDGE.width)} + px * 1.5, d2)) * far;
    // a top edge: the pixel sits near the box's top face
    float topE = 1.0 - smoothstep(${f3(EDGE.width)}, ${f3(EDGE.width)} * 2.5, vEdgeH.y - vEdgeP.y);
    diffuseColor.rgb *= 1.0 + band * (${f3(EDGE.lift)} + ${f3(EDGE.top)} * topE);
    // grime toward the corners and the edges (not on the chamfer line itself)
    float nearE = 1.0 - smoothstep(0.0, 0.5, d2);
    float n = fract(sin(dot(floor(vEdgeP * 6.0), vec3(12.99, 78.23, 37.71))) * 43758.55);
    diffuseColor.rgb *= 1.0 - ${f3(EDGE.wear)} * nearE * (1.0 - band) * (0.4 + 0.6 * n) * far;
  }`;

/* SCALE DETAIL (data/depth.js DETAIL): the big man-made blocks' panel seams, storey courses and, at night, a few lit
   window slots, drawn in world metres on their upright faces. bakeArena marks which props take it (aDet.x: 0 none,
   1 seams, 2 seams and windows at night, 3 windows by day too (dark slots, a few lit after dark: userData.windows); aDet.y: the prop's foot, so courses count up from its base). Seams fade out where a
   panel shrinks to a few pixels, so the far skyline never shimmers. SCALE_U is set per arena (world/atmosphere.js) */
export const SCALE_U = { lamp: { value: new THREE.Color(0xffc070) }, lit: { value: 0 } };
const SCALE_GLSL = `
  if (vDet.x > 0.5 && abs(vDetN.y) < 0.35){
    float du = abs(vDetN.x) > abs(vDetN.z) ? vDetW.z : vDetW.x;
    vec2 q = vec2(du, vDetW.y - vDet.y);
    vec2 cs = vec2(${f3(DETAIL.panel)}, ${f3(DETAIL.storey)});
    vec2 cell = q / cs, fc = fract(cell), id = floor(cell);
    vec2 dm = (0.5 - abs(fc - 0.5)) * cs;   // metres to the nearest seam, each way
    vec2 px = max(fwidth(q), vec2(1e-4));
    vec2 ln = 1.0 - smoothstep(vec2(${f3(DETAIL.line)}), vec2(${f3(DETAIL.line)}) + px, dm);
    float fade = 1.0 - smoothstep(0.08, 0.35, max(px.x / cs.x, px.y / cs.y) * 4.0);
    float seam = max(ln.x, ln.y) * fade;
    // each panel's own dice. Not the usual fract(sin(x) * 43758): with the panel's index in world metres x runs into the
    // thousands, where sin() has too few bits left and the result changed from pixel to pixel, so the lit windows
    // of the far city sparkled on and off as the view moved. A sin-free hash of whole numbers holds steady
    vec3 h3 = fract(vec3(id.xyx + vec3(0.0, 0.0, floor(vPropK * 251.0 + 0.5))) * vec3(0.1031, 0.1030, 0.0973));
    h3 += dot(h3, h3.yzx + 33.33);
    float h = fract((h3.x + h3.y) * h3.z);
    diffuseColor.rgb *= (1.0 - seam * ${f3(DETAIL.seam)}) * (1.0 + (h - 0.5) * ${f3(DETAIL.jitter)} * fade);
    if (vDet.x > 1.5 && id.y >= 1.0 && (uLit > 0.0 || vDet.x > 2.5)){   // (3: the outskirts' buildings, windows by day too)
      float h2 = fract(h * 17.31 + 0.13);
      vec2 w = abs(fc - vec2(0.5, 0.55));
      float inWin = (1.0 - smoothstep(0.2, 0.2 + px.x / cs.x, w.x)) * (1.0 - smoothstep(0.13, 0.13 + px.y / cs.y, w.y));
      // far off a window shrinks under a pixel and sparkles on and off as the view moves: there it eases into its
      // average over the panel (its share of the cell, 0.4 × 0.26), so a distant lit tower glows steadily instead
      inWin = mix(inWin, 0.104, smoothstep(0.1, 0.3, max(px.x / cs.x, px.y / cs.y)));
      vWin = step(h2, uLit) * inWin;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35, inWin * (1.0 - step(h2, uLit)) * 0.6);
    }
  }`;

/* FAR HAZE — the backdrop stands hundreds of metres out, far past where the arena's fog goes solid. Its materials swap
   the scene fog for aerial perspective: from the fog's near distance the haze builds toward `max` over `len` metres
   (an exponential, so near hills tint a little and the far range a lot) but never swallows a silhouette. The colour
   is still the scene fog's, so the mood beats and lightning tint the horizon with everything else. Set per world
   by applyAtmosphere (world/atmosphere.js). */
export const HAZE = { len: { value: 150 }, max: { value: 0.8 } };
const hazeCache = new Map();
export function farHaze(src){
  if (hazeCache.has(src.uuid)) return hazeCache.get(src.uuid);
  const m = src.clone();
  const prev = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(src, sh, r);
    sh.uniforms.uHazeLen = HAZE.len; sh.uniforms.uHazeMax = HAZE.max;
    sh.fragmentShader = 'uniform float uHazeLen;\nuniform float uHazeMax;\n' + sh.fragmentShader
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
  float fogFactor = uHazeMax * (1.0 - exp(-max(vFogDepth - fogNear, 0.0) / uHazeLen));
  gl_FragColor.rgb = lookFog(gl_FragColor.rgb, fogColor, fogFactor, vFogDepth, 0.0);
#endif`);
  };
  m.customProgramCacheKey = () => key + '|haze';
  hazeCache.set(src.uuid, m);
  return m;
}

/* an outline hull for any geometry: position-only, welded so the normals average across corners */
export function hullGeo(geo){
  const c = new THREE.BufferGeometry();
  c.setAttribute('position', geo.attributes.position);
  if (geo.attributes.aProp) c.setAttribute('aProp', geo.attributes.aProp);   // baked: each prop's outline fades with it
  if (geo.index) c.setIndex(geo.index);
  return smoothNormals(weldNear(c, 1e-3));
}

/* give one live (not baked) mesh the Ink look: hazards, barrels, anything the game moves or recolours */
export function inkify(mesh, width = 0.04){
  const hull = new THREE.Mesh(hullGeo(mesh.geometry), inkHull(width));
  hull.castShadow = false; hull.userData.noBake = true;
  mesh.add(hull);
  return mesh;
}

/* ONE MATERIAL FOR MANY COLOURS: every material change costs the processor a full upload of the lights and uniforms, in the
   colour pass and again for the shadows and the occlusion, and a world is painted in dozens of plain colours. So a plain
   baked surface carries its colour in its vertices, and every colour of the same kind (side, glow, painted surface) shares
   one white material. Materials with a texture, vertex colours or a shader of their own keep to themselves. */
const plainCache = new Map();
const PLAIN = new THREE.Material();   // (what an untouched material's hooks look like)
function plain(m){
  if (m.map || m.vertexColors || m.transparent || m.opacity !== 1 || m.alphaTest || m.wireframe || !m.depthWrite || !m.depthTest || !m.colorWrite || !m.visible
    || m.lightMap || m.aoMap || m.emissiveMap || m.bumpMap || m.normalMap || m.displacementMap || m.alphaMap || m.envMap || m.specularMap
    || m.stencilWrite || m.clippingPlanes || m.blending !== THREE.NormalBlending || m.depthFunc !== THREE.LessEqualDepth
    || m.onBeforeCompile !== PLAIN.onBeforeCompile || m.customProgramCacheKey !== PLAIN.customProgramCacheKey) return null;
  const lit = m.isMeshToonMaterial, surf = lit && m.userData.surf;
  const id = [m.type, m.side, m.shadowSide, m.fog, m.toneMapped, m.dithering, m.polygonOffset ? m.polygonOffsetFactor + ',' + m.polygonOffsetUnits : '',
    lit ? [m.gradientMap ? m.gradientMap.uuid : '', m.emissive.getHex() && m.emissiveIntensity ? m.emissive.toArray() + 'x' + m.emissiveIntensity : '', surf ? surf.kind + (surf.S.id ||= ++surfId) : ''] : ''].join('|');
  if (!plainCache.has(id)){
    const w = m.clone();
    w.color.setRGB(1, 1, 1); w.vertexColors = true;
    w.userData = surf ? { surf } : {};   // (clone() copies it through JSON)
    plainCache.set(id, w);
  }
  return plainCache.get(id);
}
function tint(g, c){
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < a.length; i += 3){ a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

/* a merged glow still follows its own materials: the game warms a lamp or cools a hangar light by its colour, which now
   lives in the vertices. A few number compares a frame, and a rewrite only of the part that changed */
function followGlow(mesh, parts){
  const seen = parts.map(p => p.mat.color.clone()), at = mesh.geometry.attributes.color;
  mesh.onBeforeRender = () => {
    for (let i = 0; i < parts.length; i++){
      const c = parts[i].mat.color; if (c.equals(seen[i])) continue;
      seen[i].copy(c);
      const a = at.array, end = (parts[i].from + parts[i].n) * 3;
      for (let j = parts[i].from * 3; j < end; j += 3){ a[j] = c.r; a[j + 1] = c.g; a[j + 2] = c.b; }
      at.needsUpdate = true;
    }
  };
}

/* BAKE an arena: every MeshStandardMaterial / MeshToonMaterial mesh under `group` is converted to the toon look,
   merged per kind of material (plain colours share one, see ONE MATERIAL above), and given one outline hull per material. Unlit glows (MeshBasicMaterial: lava, braziers,
   beacons, the sky), points, lines and anything flagged userData.noBake stay live and untouched.
   oneInk: every outline in one mesh (they all share the ink material), so a world with many colours pays one draw for its ink.
   width: outline thickness in world units. far: a backdrop (outlines grow with distance, see inkHull). */
export const ARENA_INK_GROW = 16;
export function bakeArena(group, width = 0.045, far = false, oneInk = false){
  const it = bakeArenaSteps(group,width,far,oneInk,false); let r;
  do { r = it.next(); } while (!r.done);
  return r.value;
}
export function* bakeArenaSteps(group, width = 0.045, far = false, oneInk = false, incrementalOutline = true){
  if (!far) yield* dressArenaSteps(group);   // chamfered edges and the Blender-modelled dressing first (world/dress.js)
  group.updateMatrixWorld(true);
  yield 'prepare';
  const buckets = new Map();
  const baked = [];
  // each prop's see-through id. A building's trim (userData.propOf: the wall it hangs on) goes with its building, so they
  // fade together; what's strung overhead (userData.noLens) neither fades nor turns the camera aside, and a line you hang
  // from (userData.nearFade: the high line's cable) thins out only where it runs right past the lens
  const ids = new Map();
  const propId = o => {
    if (o.userData.nearFade) return -2;
    if (o.userData.noLens) return -1;
    const host = o.userData.propOf || o;
    if (!ids.has(host)) ids.set(host, registerProp(host));
    return ids.get(host);
  };
  /* static GLOWS (window panes, lamps, beacons, molten channels: plain unlit colour) aren't inked, but a city's worth of
     them is hundreds of draw calls, paid again in the shadow and ambient-occlusion passes. They merge per material
     too, untouched otherwise: same material, same shadows, no outline */
  const glows = new Map();
  const glow = o => {
    const g = new THREE.BufferGeometry(), sg = o.geometry;
    g.setAttribute('position', sg.attributes.position.clone());
    g.setAttribute('normal', sg.attributes.normal.clone());   // the ambient-occlusion pass draws normals
    g.setIndex(sg.index ? sg.index.clone()
      : new THREE.BufferAttribute(Uint32Array.from({ length: sg.attributes.position.count }, (_, i) => i), 1));
    g.applyMatrix4(o.matrixWorld);
    const one = plain(o.material);
    if (one) tint(g, o.material.color);
    const key = (one || o.material).uuid + (o.castShadow ? 's' : '') + (o.receiveShadow ? 'r' : '');
    if (!glows.has(key)) glows.set(key, { mat: one || o.material, geos: [], parts: one ? [] : null, cast: o.castShadow, receive: o.receiveShadow });
    const b = glows.get(key), n = g.attributes.position.count, last = b.parts && b.parts[b.parts.length - 1];
    if (b.parts){ if (last && last.mat === o.material) last.n += n; else b.parts.push({ mat: o.material, from: last ? last.from + last.n : 0, n }); }
    b.geos.push(g);
    baked.push(o);
  };
  // Gather first so yielding while processing cannot mutate traversal order.
  const candidates = [];
  group.traverse(o => {
    if (!o.isMesh || o.userData.noBake || o.userData.baked) return;
    for (let p = o.parent; p && p !== group; p = p.parent) if (p.userData.noBake) return;
    candidates.push(o);
  });
  for (const o of candidates){
    const src = o.material;
    if (src && src.isMeshBasicMaterial && staticGlow(o, group)){ glow(o); yield 'glow'; continue; }
    if (!src || Array.isArray(src) || !(src.isMeshStandardMaterial || src.isMeshToonMaterial)) continue;
    const mat = src.isMeshToonMaterial ? src
      : toon(src.color.getHex(), { side: src.side, emissive: src.emissive && src.emissive.getHex(), ei: src.emissiveIntensity, decal: src.polygonOffset, surf: surfaceFor(src) });
    const g = new THREE.BufferGeometry();
    const sg = o.geometry;
    g.setAttribute('position', sg.attributes.position.clone());
    g.setAttribute('normal', sg.attributes.normal.clone());
    if (mat.map && sg.attributes.uv) g.setAttribute('uv', sg.attributes.uv.clone());
    g.setIndex(sg.index ? sg.index.clone()
      : new THREE.BufferAttribute(Uint32Array.from({ length: sg.attributes.position.count }, (_, i) => i), 1));
    g.applyMatrix4(o.matrixWorld);
    g.setAttribute('aProp', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(propId(o)), 1));
    g.setAttribute('aDet', detailOf(o, g));
    edgeOf(o, sg, g);
    const one = plain(mat);
    if (one) tint(g, mat.color);
    const key = (one || mat).uuid + (o.castShadow ? 's' : '') + (o.userData.noOutline || src.side === THREE.DoubleSide ? 'n' : '');
    if (!buckets.has(key)) buckets.set(key, { mat: one || mat, geos: [], shadow: o.castShadow, outline: !key.endsWith('n') });
    buckets.get(key).geos.push(g);
    baked.push(o);
    yield 'mesh';
  }
  // lift anything that is NOT being baked out from under a baked parent, then drop the baked meshes
  const bakedSet = new Set(baked);
  for (const o of baked){
    for (const ch of [...o.children]) if (!bakedSet.has(ch)) group.attach(ch);
    yield 'lift';
  }
  for (const o of baked){ if (o.parent) o.parent.remove(o); o.geometry.dispose(); yield 'retire'; }
  let calls = 0;
  const inks = [];
  const ink = geo => {
    const hull = new THREE.Mesh(geo, seeThrough(inkHull(width, far ? 40 : ARENA_INK_GROW)));
    hull.userData.baked = true; hull.matrixAutoUpdate = false;
    group.add(hull); calls++;
  };
  for (const b of buckets.values()){
    const merged = mergeGeometries(b.geos, false);
    for (const g of b.geos) g.dispose();
    if (!merged) continue;
    const m = new THREE.Mesh(merged, seeThrough(b.mat, true));
    m.castShadow = b.shadow; m.receiveShadow = true;
    m.userData.baked = true; m.matrixAutoUpdate = false;   // (merged in place: it never moves, so its matrix is never rebuilt)
    group.add(m); calls++;
    yield 'merge';
    if (b.outline && width > 0){
      /* (in the arena the line also thickens past ARENA_INK_GROW metres: the 4-5 cm a prop's outline is near the lens was
         under a pixel by mid-field, so cover and walls out there lost their ink and read as flat grey shapes) */
      const hull=incrementalOutline?yield* staticHullSteps(merged):hullGeo(merged);
      if (oneInk) inks.push(hull); else ink(hull);
      yield 'outline';
    }
  }
  if (inks.length){ ink(mergeGeometries(inks, false)); for (const g of inks) g.dispose(); yield 'joinOutlines'; }
  for (const b of glows.values()){
    const merged = mergeGeometries(b.geos, false);
    for (const g of b.geos) g.dispose();
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat);
    if (b.parts){ followGlow(m, b.parts); m.userData.glowParts = b.parts; }
    m.castShadow = b.cast; m.receiveShadow = b.receive;
    if (b.mat.transparent) m.renderOrder = -1;   // (marks on the ground, under everything else that is see-through)
    m.userData.baked = true; m.matrixAutoUpdate = false;   // (merged in place: it never moves, so its matrix is never rebuilt)
    group.add(m); calls++;
    yield 'mergeGlow';
  }
  return { meshes: baked.length, calls };
}

/* a piece of ground baked in several shares (world/zone-stream.js) ends up with several meshes of every material, each a draw
   in the colour pass, the occlusion and the shadows. JOIN them: one mesh per material again. Returns the joins still to do,
   each a small job of its own, so a frame can take as many as it has time for */
export function joinBaked(root){
  const sets = new Map();
  root.traverse(o => {
    if (!o.isMesh || !o.userData.baked) return;
    const id = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, Object.keys(o.geometry.attributes).sort()].join('|');
    if (!sets.has(id)) sets.set(id, []);
    sets.get(id).push(o);
  });
  return [...sets.values()].filter(l => l.length > 1).map(l => () => {
    const g = mergeGeometries(l.map(o => o.geometry), false); if (!g) return;
    const a = l[0], m = new THREE.Mesh(g, a.material);
    m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder;
    m.userData.baked = true; m.matrixAutoUpdate = false;
    if (a.userData.glowParts){
      let from = 0; const parts = [];
      for (const o of l){ for (const p of o.userData.glowParts) parts.push({ ...p, from: p.from + from }); from += o.geometry.attributes.position.count; }
      followGlow(m, parts); m.userData.glowParts = parts;
    }
    for (const o of l){ o.parent.remove(o); o.geometry.dispose(); }
    root.add(m);
  });
}

/* which baked props take the scale detail (SCALE_GLSL): box shapes at least DETAIL.minH tall (walls, towers, pillars,
   hulls). Round things (rocks, trunks, domes), low cover and anything flagged userData.noDetail stay plain */
function detailOf(o, g){
  const n = g.attributes.position.count, a = new Float32Array(n * 2);
  let k = 0, foot = 0;
  if ((o.geometry.type === 'BoxGeometry' || o.geometry.userData.boxLike) && !o.userData.noDetail){
    g.computeBoundingBox();
    const b = g.boundingBox, h = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    if (h >= DETAIL.minH && w >= DETAIL.panel * 0.6){ k = !o.userData.noWindows && h >= DETAIL.litH && w >= DETAIL.panel * 1.5 ? (o.userData.windows ? 3 : 2) : 1; foot = b.min.y; }
  }
  for (let i = 0; i < n; i++){ a[i * 2] = k; a[i * 2 + 1] = foot; }
  return new THREE.BufferAttribute(a, 2);
}

/* the painted-edge frame (EDGE_GLSL): for a box, each vertex's place in the box and the box's half size, in metres
   (the box's own axes, its object scale applied); zero for anything else, which leaves it plain */
const _es = new THREE.Vector3(), _ec = new THREE.Vector3(), _eh = new THREE.Vector3();
function edgeOf(o, sg, g){
  const n = g.attributes.position.count, P = new Float32Array(n * 3), H = new Float32Array(n * 3);
  if ((sg.type === 'BoxGeometry' || sg.userData.boxLike) && !o.userData.noEdge){
    if (!sg.boundingBox) sg.computeBoundingBox();
    o.getWorldScale(_es); _es.set(Math.abs(_es.x), Math.abs(_es.y), Math.abs(_es.z));
    sg.boundingBox.getCenter(_ec); sg.boundingBox.getSize(_eh).multiplyScalar(0.5).multiply(_es);
    const sp = sg.attributes.position;
    for (let i = 0; i < n; i++){
      P[i*3] = (sp.getX(i) - _ec.x) * _es.x; P[i*3+1] = (sp.getY(i) - _ec.y) * _es.y; P[i*3+2] = (sp.getZ(i) - _ec.z) * _es.z;
      H[i*3] = _eh.x; H[i*3+1] = _eh.y; H[i*3+2] = _eh.z;
    }
  }
  g.setAttribute('aEdgeP', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aEdgeH', new THREE.BufferAttribute(H, 3));
}

/* a glow that can merge: opaque plain colour on an ordinary, visible mesh nobody moves or draws specially (anything the
   game animates is flagged userData.noBake, as for the inked props) */
function staticGlow(o, group){
  const m = o.material, g = o.geometry;
  if ((m.transparent && !o.userData.groundMark) || m.map || m.alphaMap || m.envMap || m.vertexColors || m.wireframe) return false;
  if (o.isSkinnedMesh || o.isInstancedMesh || o.morphTargetInfluences || o.renderOrder || !o.frustumCulled) return false;
  if (!g.attributes.position || !g.attributes.normal || g.morphAttributes.position) return false;
  for (let p = o; p && p !== group; p = p.parent) if (!p.visible) return false;
  return true;
}
