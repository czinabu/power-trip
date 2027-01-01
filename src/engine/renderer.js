// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Renderer, scene, camera, post-processing (antialiasing, ambient occlusion, light shafts, bloom, colour grade), base lights,
// resize handling.

import * as THREE from 'three';
import { LOOK, LOOK_U, lookFrame, lookStand } from './render-look.js';   // before any material is made (engine/render-look.js)
import './one-pass.js';   // ...and this (engine/one-pass.js)
import { PICTURE } from '../data/render-look.js';
import { ReflectPass } from './reflections.js';
import './still-matrix.js';   // an object's matrix is rebuilt only when it has moved (engine/still-matrix.js)
import './skinned-bounds.js';   // a body's size, for whether it is in view, from its bones (engine/skinned-bounds.js)
import './bone-numbers.js';   // a body's bone numbers, in a form Windows takes as it is (engine/bone-numbers.js)
import { watchLinks } from './links.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/* ============================================================
   ENGINE SETUP
   ============================================================ */
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;   // moodier, more filmic contrast
document.body.appendChild(renderer.domElement);
/* a shipped build doesn't read back every shader's compile log (a stall per program, on top of the compile itself).
   The dev server keeps it, so a shader typo still shows in the console */
if (import.meta.env && import.meta.env.PROD) renderer.debug.checkShaderErrors = false;

export const scene = new THREE.Scene();
/* far: the backdrop stands up to a kilometre or two out (world/backdrop.js). near: depth precision scales with it, and
   with the far land that far out a 0.1 m near plane left too few depth steps out there (far walls and their windows
   flickered through each other). 0.2 doubles it everywhere; the follow camera keeps 0.35 m off any prop (world/camblock.js),
   so nothing it frames ever comes that close */
export const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, 0.2, 4000);
export const MARKS = 5;   // (the layer friends' tags are drawn on: off while a cutscene has the lens, game/cutscene.js)
camera.layers.enable(MARKS);

/* post-processing: scene → ambient occlusion → bloom (sabers, bolts and embers glow) → tone map → colour grade.
   ANTIALIASING: the canvas's own antialias does nothing once the scene is drawn into the composer's buffers, so the
   buffers are multisampled themselves (setMSAA, per quality preset in engine/quality.js). */
export const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
export function setMSAA(n){
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== n){ rt.samples = n; rt.dispose(); }
}
export const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

/* AMBIENT OCCLUSION — soft contact shadow in corners, under props and where a body meets the floor, so nothing
   floats. HIGH quality only (it draws the scene a second time for depth and normals). Only solid surfaces take part:
   glows, blades, particles, sprites, see-through props and the ink hulls (back faces) are left out, so a saber or a
   muzzle flash never darkens the floor around it. It runs at half resolution (below) and fades out with distance, so
   the fogged backdrop isn't smudged. */
export const aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight);
aoPass.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.5, thickness: 1.2, scale: 1.25, samples: 12 });
aoPass.updatePdMaterial({ samples: 12, radius: 6 });
aoPass.blendIntensity = 0.85;
const _aoHidden = [];
function noAO(o){
  if (o.isPoints || o.isLine || o.isSprite || o.userData.noAO) return true;
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  return !!m && (m.transparent || m.side === THREE.BackSide || m.toneMapped === false || m.blending === THREE.AdditiveBlending);
}
/* ...and nothing past where the AO has faded out (aoFade.far): its depth and normals would be drawn for no shade at all
   (a hub's far halls, a battle map's far side, the backdrop). Kept when the light shafts are on: they read this pass's
   depth for where the sky is */
const _aoSph = new THREE.Sphere();
function beyondAO(o){
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || shaftPass.enabled) return false;   // (a mesh with others hung on it: they may stand elsewhere)
  const bs = o.geometry && o.geometry.boundingSphere;
  if (!bs) return false;
  _aoSph.copy(bs).applyMatrix4(o.matrixWorld);
  return _aoSph.center.distanceTo(camera.position) - _aoSph.radius > aoFade.far + 4;
}
aoPass.overrideVisibility = function(){ this.scene.traverseVisible(o => { if (noAO(o) || beyondAO(o)){ o.visible = false; _aoHidden.push(o); } }); };
aoPass.restoreVisibility = function(){ for (const o of _aoHidden) o.visible = true; _aoHidden.length = 0; };
/* HALF RESOLUTION: the composer hands each pass its size in device pixels. The AO is soft and denoised, so it's worked
   out at half the CSS-pixel resolution (or of the device's, when the resolution scale has it under one pixel per CSS
   pixel): a quarter of the pixels, the blend spreads it back over the full frame */
const _aoSize = aoPass.setSize.bind(aoPass);
aoPass.setSize = (w, h) => { const k = 0.5 / Math.max(1, renderer.getPixelRatio()); _aoSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); };
// the stock blend multiplies the AO in everywhere: this one fades it out from aoFade.near to aoFade.far metres
export const aoFade = { near: 18, far: 46 };
Object.assign(aoPass.blendMaterial.uniforms, { tDepth: { value: aoPass.depthTexture }, cameraNear: { value: 0.1 }, cameraFar: { value: 400 },
  fadeNear: { value: aoFade.near }, fadeFar: { value: aoFade.far } });
aoPass.blendMaterial.fragmentShader = `
  uniform float intensity, cameraNear, cameraFar, fadeNear, fadeFar;
  uniform sampler2D tDiffuse, tDepth;
  varying vec2 vUv;
  void main(){
    float d = texture2D(tDepth, vUv).x;
    float z = cameraNear * cameraFar / ((cameraFar - cameraNear) * d - cameraFar);   // view-space z (negative)
    float k = intensity * (1.0 - smoothstep(fadeNear, fadeFar, -z));
    vec4 texel = texture2D(tDiffuse, vUv);
    gl_FragColor = vec4(mix(vec3(1.0), texel.rgb, k), texel.a);
  }`;
aoPass.blendMaterial.needsUpdate = true;
/* ITS DEPTH AND NORMALS, FROM THE PICTURE'S OWN LIST: three.js would walk the whole scene once more for them, look again for what is in view and sort it
   again, all just done for the picture. So the main loop's draw of the world notes what it draws (renderBufferDirect below), and before it ends (three.js
   lets a scene draw more there, with its lights and matrices still in hand) whatever of that takes part is drawn with the one normal material, a kind at a
   time. Any other draw of the world (the warm-ups) notes nothing, and the pass walks the scene itself, as it came */
const _noted = { on: false, done: false, kinds: [[], [], [], []], n: [0, 0, 0, 0] }, _aoClear = new THREE.Color();   // kinds: as variantView's
function noteDraw(kind, geo, obj, group){ const L = _noted.kinds[kind], n = _noted.n[kind]; L[n] = geo; L[n + 1] = obj; L[n + 2] = group; _noted.n[kind] = n + 3; }
// (left out with whatever it is part of, too: a blade's holder, a whole group of glows)
function outOfAO(o){
  if (noAO(o) || beyondAO(o)) return true;
  for (let p = o.parent; p !== null && p !== scene; p = p.parent) if (p.userData.noAO || (p.material && noAO(p))) return true;
  return false;
}
scene.onAfterRender = () => {
  if (!_noted.on) return;
  _noted.on = false; _noted.done = true;
  const to = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), m = aoPass.normalMaterial;
  renderer.getClearColor(_aoClear);
  renderer.setRenderTarget(aoPass.normalRenderTarget); renderer.setClearColor(0x7777ff, 1); renderer.clear();
  _noted.kinds.forEach((L, kind) => {
    for (let i = 0; i < _noted.n[kind]; i += 3){
      const geo = L[i], obj = L[i + 1], group = L[i + 2];
      if (outOfAO(obj)) continue;
      obj.onBeforeRender(renderer, scene, camera, geo, m, group);
      renderer.renderBufferDirect(camera, scene, geo, m, obj, group);
      obj.onAfterRender(renderer, scene, camera, geo, m, group);
    }
    L.length = _noted.n[kind]; _noted.n[kind] = 0;
  });
  renderer.setRenderTarget(to); renderer.setClearColor(_aoClear, alpha);
};
const _aoRender = aoPass.render.bind(aoPass);
aoPass.render = (...a) => {
  aoPass._renderGBuffer = !_noted.done; _noted.done = false;
  const u = aoPass.blendMaterial.uniforms;
  u.cameraNear.value = camera.near; u.cameraFar.value = camera.far; u.fadeNear.value = aoFade.near; u.fadeFar.value = aoFade.far;
  // its depth/normal draw is a second render of the scene, and three.js would redraw the sun's shadow map for it too
  // (every caster, again, each frame). The normals don't take shadows: keep the map the scene pass just drew
  const sm = renderer.shadowMap, auto = sm.autoUpdate;
  sm.autoUpdate = false;
  try { _aoRender(...a); } finally { sm.autoUpdate = auto; }
};
composer.addPass(aoPass);

/* LIGHT SHAFTS — god rays from the painted sun: each pixel marches toward the sun's spot on screen through the AO
   pass's depth buffer, and every step that lands on open sky adds a little of the sun's colour, so the light
   streams between pillars, spires and wrecks. Uses that depth, so it runs with the AO (HIGH); world/air.js aims it
   and sets its strength per world. Added before the bloom, so the brightest rays glow. */
export const shaftPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tDepth: { value: aoPass.depthTexture }, sunUv: { value: new THREE.Vector2(0.5, 0.5) },
    strength: { value: 0 }, color: { value: new THREE.Color(1, 0.95, 0.85) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth; uniform vec2 sunUv; uniform float strength; uniform vec3 color;
    varying vec2 vUv;
    #define N 24
    void main(){
      vec4 src = texture2D(tDiffuse, vUv);
      vec2 dstep = (sunUv - vUv) / float(N) * 0.9;
      float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      vec2 uv = vUv + dstep * jitter;
      float lit = 0.0, w = 1.0, wsum = 0.0;
      for (int i = 0; i < N; i++){
        vec2 c = clamp(uv, 0.001, 0.999);
        lit += step(0.99999, texture2D(tDepth, c).x) * w;
        wsum += w; w *= 0.94; uv += dstep;
      }
      lit /= wsum;
      float fall = 1.0 - smoothstep(0.0, 0.85, length((vUv - sunUv) * vec2(1.6, 1.0)));   // strongest near the sun
      // only where the view itself isn't open sky: the rays fall across the arena, the sky keeps its painted look
      float onSky = step(0.99999, texture2D(tDepth, vUv).x);
      gl_FragColor = vec4(src.rgb + color * lit * fall * strength * (1.0 - 0.75 * onSky), src.a);
    }`,
});
shaftPass.enabled = false;
composer.addPass(shaftPass);
/* SHINING FLOORS (engine/reflections.js): with the AO, whose depth it reads, and only in a world whose floor shines */
export const reflectPass = new ReflectPass(aoPass, camera);
composer.addPass(reflectPass);
export function setGloss(k){ reflectPass.gloss = LOOK[23] = k; }
setGloss(0);
export const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.82, PICTURE.spread, 0.78);
/* the bloom's own chain starts at half the size it's given: given CSS pixels rather than device pixels, a high-DPI screen
   blurs a quarter of the pixels (the glow is a blur, it looks the same), and a 1x screen keeps the look it was tuned on */
{ const _bloomSize = bloomPass.setSize.bind(bloomPass);
  bloomPass.setSize = (w, h) => { const k = 1 / Math.max(1, renderer.getPixelRatio()); _bloomSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))); }; }
/* ONE BAD PIXEL STAYS ONE PIXEL: a surface shader that divides by nothing on some sliver of a triangle leaves a pixel that
   is no number (or an infinite one), and the bloom's wide blur spreads it into a black box that flashes on and off. The
   bloom reads the frame through this: such a pixel gives it no light */
{ const m = bloomPass.materialHighPassFilter, was = 'vec4 texel = texture2D( tDiffuse, vUv );';
  if (m.fragmentShader.includes(was)) m.fragmentShader = m.fragmentShader.replace(was, was + `
      bool sound = texel.r >= 0.0 && texel.g >= 0.0 && texel.b >= 0.0 && texel.r + texel.g + texel.b < 60000.0;
      if (!sound) texel = vec4(0.0, 0.0, 0.0, 1.0);`);
  else console.warn('bloom: the high-pass shader changed, bad pixels are not screened out'); }
composer.addPass(bloomPass);
/* SCENE GLOW — the bloom and the blade lights are tuned for a dark arena. In a bright one (pale stone, ice, snow) the
   sunlit floor already sits near the bloom threshold, so the bloom hazes the whole view, and a blade's light lifts a
   pale wall or floor right next to it past white into a blown-out halo. setSceneGlow eases both off as the arena
   gets brighter: b 0 (dark, the tuned look) → 1 (bright). The blade core plus its additive glow sits well over the
   raised threshold, so sabers keep their bloom. world/atmosphere.js sets it per arena; the menu stand (ui/showcase.js)
   swaps in its own threshold for its frame and puts this one back. */
export const glow = { b: 0, light: 1 };   // light: multiplier for the blade PointLights (player/model/weapons.js, boss)
export function setSceneGlow(b){
  glow.b = b;
  bloomPass.threshold = 0.78 + 0.16 * b;
  bloomPass.strength = (0.82 - 0.24 * b) * PICTURE.bloom;
  glow.light = 1 - 0.55 * b;
}
composer.addPass(new OutputPass());

/* COLOUR GRADE — after tone mapping, on the display image: a little more colour and contrast, and a split tone (the
   shadows lean toward the arena's sky fill, the highlights toward its sun) so each world has its own cast. Brightness
   is kept: the tint is normalised to its own luminance. world/atmosphere.js sets it per arena (setGrade); the menu
   stand switches it off for its frame (ui/showcase.js).
   It also bends the picture where a front of pressed air crosses it (AIR_BEND, set by fx/airflow.js pressAir). Each: a, the
   middle and the radius on the picture (heights of it) and how far it pushes, 0 none · b, the picture's shape and how flat the front lies.
   And it smears it, as film is when the lens is carried fast past things (SMEAR, set by fx/airflow.js smearPast). v: how far the lens goes, as
   it sees it, while the shutter is open (m), and how much of that shows, 0 none · up: the world's up as it sees it, and one over how high it is ·
   at: whoever it goes along with, who stays sharp, and one over his half size (on the picture) · eye: the tangent of half the view */
export const AIR_BEND = [0, 1].map(() => ({ a: new THREE.Vector4(), b: new THREE.Vector2(1, 1) }));
export const SMEAR = { v: new THREE.Vector4(), up: new THREE.Vector4(0, 1, 0, 1), at: new THREE.Vector4(0.5, 0.5, 5, 3), eye: new THREE.Vector2(1, 1) };
export const gradePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 1 }, sat: { value: 1.1 }, contrast: { value: 1.08 },
    shadow: { value: new THREE.Color(0.93, 0.97, 1.06) }, high: { value: new THREE.Color(1.05, 1.0, 0.93) }, uLook: LOOK_U,
    cool: { value: new THREE.Vector3(...PICTURE.cool) }, warm: { value: new THREE.Vector3(...PICTURE.warm) },
    uAir: { value: AIR_BEND.map(q => q.a) }, uAirB: { value: AIR_BEND.map(q => q.b) },
    uGo: { value: SMEAR.v }, uGoUp: { value: SMEAR.up }, uGoAt: { value: SMEAR.at }, uGoEye: { value: SMEAR.eye } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float amount, sat, contrast; uniform vec3 shadow, high, cool, warm; uniform float uLook[24]; uniform vec4 uAir[2], uGo, uGoUp, uGoAt; uniform vec2 uAirB[2], uGoEye;
    varying vec2 vUv;
    vec2 pressed(vec2 uv, vec4 a, vec2 b){   // pushed outward on the front, most just inside its edge
      if (a.w <= 0.0) return uv;
      vec2 q = (vUv - a.xy) * vec2(b.x, b.y); float r = length(q), t = (r - a.z) / (0.06 + a.z * 0.24);
      return uv - q / max(r, 1e-4) / vec2(b.x, b.y) * exp(-t * t * (t > 0.0 ? 5.0 : 1.4)) * a.w * a.z;
    }
    vec2 run(vec2 uv){   // how far this bit of the picture runs while the shutter is open: the floor by how near it is, the rest as if walls stood six metres off to either side
      vec3 ray = vec3((uv * 2.0 - 1.0) * uGoEye, -1.0);
      vec2 s = -(uGo.xy + ray.xy * uGo.z) * max(max(-dot(ray, uGoUp.xyz) * uGoUp.w, abs(ray.x) * 0.16), 0.01);
      return s / (1.0 + length(s) * 11.0) * uGo.w * smoothstep(0.8, 2.2, length((uv - uGoAt.xy) * uGoAt.zw)) / (2.0 * uGoEye);
    }
    const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
    void main(){
      vec2 at = amount > 0.5 ? pressed(pressed(vUv, uAir[0], uAirB[0]), uAir[1], uAirB[1]) : vUv;
      vec4 src = texture2D(tDiffuse, at);
      if (uGo.w > 0.0 && amount > 0.5){
        vec2 s = run(vUv); float j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); vec3 all = vec3(0.0);
        for (int i = 0; i < 8; i++) all += texture2D(tDiffuse, at + s * ((float(i) + j) / 8.0 - 0.5)).rgb;
        src.rgb = all / 8.0;
      }
      vec3 c = src.rgb;
      float l = dot(c, LUM);
      c = mix(vec3(l), c, sat);
      c = (c - 0.5) * contrast + 0.5;
      vec3 tint = mix(shadow, high, smoothstep(0.12, 0.75, l));
      c *= tint / max(dot(tint, LUM), 1e-3);
      if (uLook[0] > 0.5){
        // the picture's own print (data/render-look.js PICTURE): deeper darks, cool shadows against warm light, quieter corners
        c *= ${PICTURE.exposure.toFixed(3)}; l = max(dot(c, LUM), 0.0);
        c = (mix(vec3(l), c, ${PICTURE.sat.toFixed(3)}) - 0.45) * ${PICTURE.contrast.toFixed(3)} + 0.45;
        c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), ${(PICTURE.toe * 0.55).toFixed(3)});
        tint = mix(cool, warm, smoothstep(0.1, 0.7, dot(c, LUM))); c *= mix(vec3(1.0), tint / dot(tint, LUM), ${PICTURE.split.toFixed(3)});
        vec2 q = vUv - 0.5; c *= 1.0 - ${PICTURE.edges.toFixed(3)} * smoothstep(0.18, 0.62, dot(q, q) * 1.7);
      }
      gl_FragColor = vec4(mix(src.rgb, clamp(c, 0.0, 1.0), amount), src.a);
    }`,
});
composer.addPass(gradePass);
export const GRADE_DEFAULT = { sat: 1.1, contrast: 1.08, shadow: 0xedf7ff, high: 0xfff4e6 };
export function setGrade(g = GRADE_DEFAULT){
  const u = gradePass.uniforms;
  u.sat.value = g.sat ?? GRADE_DEFAULT.sat; u.contrast.value = g.contrast ?? GRADE_DEFAULT.contrast;
  if (g.shadow instanceof THREE.Color) u.shadow.value.copy(g.shadow); else u.shadow.value.setHex(g.shadow ?? GRADE_DEFAULT.shadow, THREE.LinearSRGBColorSpace);
  if (g.high instanceof THREE.Color) u.high.value.copy(g.high); else u.high.value.setHex(g.high ?? GRADE_DEFAULT.high, THREE.LinearSRGBColorSpace);
}
setGrade();

/* the menu stand draws its own little stage through this same composer: no AO (it would sample the game scene) and
   no arena grade */
let _standAO = false, _standShafts = false;
/* 1 in the arena, 0 on the menu stand (which is already lit bright, so black robes should stay black there) */
export const darkFill = { value: 1 };
export function standPost(on){
  darkFill.value = on ? 0 : 1; lookStand(on);
  if (on){ _standAO = aoPass.enabled; _standShafts = shaftPass.enabled; aoPass.enabled = shaftPass.enabled = reflectPass.enabled = false; gradePass.uniforms.amount.value = 0; }
  else { aoPass.enabled = _standAO; shaftPass.enabled = _standShafts; gradePass.uniforms.amount.value = 1; }
}

/* ONE SCENE WALK A FRAME — every renderer.render of the scene (the scene pass, the ambient-occlusion pass's own draw)
   walks the whole scene graph again to refresh its matrices, and the scene's onBeforeRender (fx/lights.js) counts its
   lights again. Nothing moves between the passes of one frame, so the main loop's draw refreshes the matrices once and
   the passes after it skip that walk (frameOnce.on: fx/lights.js settles its light count once too). */
export const frameOnce = { on: false, lights: false };
/* BONES ONCE A FRAME — three.js (r160) refreshes a skinned body's bones, and re-uploads its bone texture to the GPU,
   once per "render frame", but it counts a new one halfway through each render (between the scene walk and the shadow
   map) and again for every pass: each body's bones went up two or three times a frame. Inside the main draw the bones
   can't move between passes, so a skeleton refreshed once this draw keeps that. (Outside it: portraits, the codex, the
   showcase, every call refreshes as before.) */
let _drawN = 0;
const _skelUpdate = THREE.Skeleton.prototype.update;
THREE.Skeleton.prototype.update = function(){
  if (frameOnce.on){ if (this._drawN === _drawN) return; this._drawN = _drawN; }
  _skelUpdate.call(this);
};
/* what has to be gathered once the frame's matrices are settled (enemies/lamps.js): each returns nothing, or what puts it back */
export const beforeDraw = [];
export function drawFrame(){
  scene.updateMatrixWorld();
  const after = beforeDraw.map(f => f());
  lookFrame(renderer, camera, sun); reflectPass.enabled = aoPass.enabled && reflectPass.gloss > 0;
  scene.matrixWorldAutoUpdate = false;
  frameOnce.on = true; frameOnce.lights = false; _drawN++; _links.begin(); _noted.on = aoPass.enabled; _noted.done = false;
  try { composer.render(); }
  finally { scene.matrixWorldAutoUpdate = true; frameOnce.on = _noted.on = false; for (const f of after) if (f) f(); }
}

/* SHADER VARIANTS, NOT RE-RESOLVED — one material on both skinned and rigid meshes (a character's cloth on its skinned
   body and on its rigid kit, the ambient-occlusion pass's normal material on everything, the sun's shadow-depth material
   on every caster) needs two programs, and three.js keeps one program per material: it re-resolved which (a costly lookup
   that makes garbage) every time consecutive draws switched between them, a dozen and more times a frame in a fight.
   The same goes for instanced meshes (a crowd of grass, rubble, the battle's tracers) against plain ones: the AO pass's
   one material switched between them every frame.
   So a skinned or instanced mesh draws through a VIEW of its material, one per kind: an object whose prototype is the
   material itself, so every setting, colour, map, uniform and version is read live from the original (a hit flash, a
   fade, needsUpdate all show at once), but with an id of its own, which three.js keys its program and uniform state on. The original keeps
   the plain program, each view its own, and none of them ever switches. A material's own shader hooks
   (onBeforeCompile) run for the view too: every hook in the game hands the shader shared uniform objects (never keeps
   the shader it was given), so both programs read the same live values. A new hook must do the same. */
renderer.setOpaqueSort((a, b) => {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  if (a.material.id !== b.material.id) return a.material.id - b.material.id;
  const sa = a.object.isSkinnedMesh ? 1 : 0, sb = b.object.isSkinnedMesh ? 1 : 0;
  if (sa !== sb) return sa - sb;
  if (a.z !== b.z) return a.z - b.z;
  return a.id - b.id;
});
const _views = [null, new WeakMap(), new WeakMap(), new WeakMap()];   // by variant: 1 skinned · 2 instanced · 3 instanced with colours
let _viewId = 1e9;   // (well clear of three's own material ids, which count up from 0)
function variantView(m, v){
  const map = _views[v];
  let t = map.get(m);
  if (t !== undefined) return t;
  // (a point light's shadow material carries its light in three's own state for it, set per draw: no view of that)
  if (m.isMeshDistanceMaterial){ map.set(m, m); return m; }
  t = Object.create(m);
  Object.defineProperty(t, 'id', { value: _viewId++ });
  t._listeners = {};   // (its own events: three's dispose hook on the view mustn't land on the original's list)
  map.set(m, t);
  m.addEventListener('dispose', () => { t.dispatchEvent({ type: 'dispose' }); map.delete(m); });
  return t;
}
const _rbd = renderer.renderBufferDirect.bind(renderer);
renderer.renderBufferDirect = (cam, sc, geo, mat, obj, group) => {
  const v = obj.isSkinnedMesh ? 1 : obj.isInstancedMesh ? (obj.instanceColor ? 3 : 2) : 0;
  if (_noted.on && sc === scene) noteDraw(v, geo, obj, group);
  _links.draw(_rbd, cam, sc, geo, v ? variantView(mat, v) : mat, obj, group, frameOnce.on && sc === scene);   // (the world, in the main loop: nothing new holds it up)
};

export const hemi = new THREE.HemisphereLight(0x8fb0d6, 0x231a16, 0.62);   // dimmer ambient → more contrast & mood
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff2dd, 1.55);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
sun.shadow.camera.far = 160;
sun.shadow.radius = 3.5;        // softer, more natural shadow edges
sun.shadow.bias = -0.0004;
scene.add(sun);
// cool rim/back light to separate silhouettes from the gloom — key to an "immersive" 3D look
export const rim = new THREE.DirectionalLight(0x5a7fd8, 0.5);
rim.position.set(-26, 18, -30);
scene.add(rim);

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

/* renderer.compile, but as the game draws: the scene is drawn into the composer's render target, where three.js builds a
   different shader variant (no tone mapping, linear output) than for the screen. Compiling against the screen, as a bare
   renderer.compile does, builds programs the game never uses and leaves the real ones to compile on first draw. */
const _compileFog = new THREE.Fog(0x000000, 1, 2);
/* PARALLEL SHADER COMPILE (the first launch): where the browser can link shader programs off the main thread
   (KHR_parallel_shader_compile: Chrome, Edge and the desktop app on a real GPU), the boot hands the title stage's and the
   fight's programs to the driver all at once and waits for them together, instead of linking one by one on the main
   thread (most of the time behind the loader). Elsewhere it's false, and the warm-ups below link as they always have. */
export const parallelCompile = !!renderer.extensions.get('KHR_parallel_shader_compile');
const _links = watchLinks(renderer, parallelCompile);   // (engine/links.js)
// compile `sc` for `cam` as a draw into `rt` would (the target decides tone mapping and colour space, so the variants
// match the real draw's), without waiting on the links; resolves when they're all done (or after `ms`, whatever's left
// then just links at its first draw as before)
export function compileAhead(sc, cam, rt, ms = 8000){
  if (!parallelCompile) return Promise.resolve();
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  let left;
  try { left = renderer.compile(sc, cam); } catch(e){ return Promise.resolve(); }
  finally { renderer.setRenderTarget(prev); }
  // (not three's compileAsync: a material thrown away while it waits is an error there, and the wait never ends)
  const until = performance.now() + ms;
  return new Promise(done => { const look = () => {
    for (const m of left){ const p = renderer.properties.get(m).currentProgram; if (!p || p.isReady()) left.delete(m); }
    if (left.size && performance.now() < until) setTimeout(look, 10); else done();
  }; look(); });
}
// the live scene's programs (compileLive below), ahead
export function compileLiveAhead(){
  const fog = scene.fog;
  if (!fog) scene.fog = _compileFog;
  try { scene.onBeforeRender(renderer, scene, camera, composer.readBuffer); return compileAhead(scene, camera, composer.readBuffer); }
  finally { scene.fog = fog; }
}
// one thing's, for what joins the scene later on (allies/hero-ally.js). `wait`: have them ready now, for behind the loader;
// without it they are only asked for, and built beside the game (world/temple-room-stream.js)
export function compileFor(o, wait = true){
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(composer.readBuffer);
  try { renderer.compile(o, camera, scene); if (wait) _links.ask(); } catch(e){} finally { renderer.setRenderTarget(prev); }
}
/* What the start of a run puts in after its arena was warmed up (a mission's front line, its ships), behind the loader still (ui/loading.js): all
   of it asked for together. One at a time at the first draw the load took longer, and left out of that draw (engine/links.js) it came in late */
export function compileRest(){
  if (!parallelCompile) return;
  try { scene.onBeforeRender(renderer, scene, camera, composer.readBuffer); } catch(e){}
  compileFor(scene);
}
export function compileLive(){
  const prev = renderer.getRenderTarget(), fog = scene.fog;
  renderer.setRenderTarget(composer.readBuffer);
  // every arena has a linear fog, and fog is part of a program's variant: a warm-up from the title screen (no arena yet,
  // so no fog) would otherwise build programs no fight ever uses, and the first level would build them all again
  if (!fog) scene.fog = _compileFog;
  try {
    scene.onBeforeRender(renderer, scene, camera, composer.readBuffer);   // the light count is settled there (fx/lights.js): compile at it
    renderer.compile(scene, camera);
    // compile only queues the links; a program's first DRAW is what waits on its link and the driver's first-use work.
    // Draw the live scene once here (into the spare buffer) so that wait is paid now, not on the first spark or ring of a fight
    renderer.render(scene, camera);
    // the AO pass's own programs (its depth/normal override, the AO, denoise and blend shaders) would otherwise
    // compile on the first frame it runs: run it once here into the composer's spare buffer
    if (aoPass.enabled){ aoPass.render(renderer, composer.writeBuffer, composer.readBuffer); reflectPass.render(renderer, composer.writeBuffer, composer.readBuffer); }   // (and the floors' reflections, which read it)
    _links.ask();
  } finally { renderer.setRenderTarget(prev); scene.fog = fog; }
}
