// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DARKROOM: the passes laid into the game's own composer while photo mode is up (ui/photo-mode.js) or a scene wears its
// film look (engine/film-look.js): how far off each pixel is, the background blur made from it, and the filter, dark edges and
// grain at the very end. They are built the first time either wants them and stand switched off in play, which pays nothing.
//   passes: scene → [distance] → ambient occlusion → light shafts → [blur] → bloom → tone map → the place's grade → [filter]
// The blur goes in before the bloom and the tone map, on the scene's real light, so a lamp out of focus opens into a bright disc.

import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { composer, camera, renderer, scene, bloomPass } from './renderer.js';
import { PHOTO_BLUR } from '../data/photo.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const shader = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
const val = (v) => ({ value: v });

/* A BLADE IN FOCUS KEEPS ITS GLOW. A lightsaber's glow is light with no depth of its own, so the blur took it for part of the soft
   wall behind and smeared the colour off a sharp blade. The glows of the blades in focus wait on a layer of their own (ui/photo-mode.js
   puts them there for the draw): they are drawn here against the same depth, and laid back over the blurred picture */
export const GLOWS = 6;
const sheets = new Map();   // the composer's buffer → a sheet for the glows, sharing its depth (which of its two buffers has the scene changes)
function glowsOver(r, read){
  let rt = sheets.get(read);
  if (!rt || rt.depthTexture !== read.depthTexture || rt.width !== read.width || rt.height !== read.height){
    if (rt){ rt.depthTexture = null; rt.dispose(); }
    sheets.set(read, rt = new THREE.WebGLRenderTarget(read.width, read.height, { type: THREE.HalfFloatType, depthTexture: read.depthTexture }));
  }
  const mask = camera.layers.mask, bg = scene.background, auto = r.autoClear, sh = r.shadowMap.autoUpdate, col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha();
  camera.layers.set(GLOWS); scene.background = null; r.autoClear = false; r.shadowMap.autoUpdate = false;
  try { r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(true, false, false); r.render(scene, camera); }
  finally { camera.layers.mask = mask; scene.background = bg; r.autoClear = auto; r.shadowMap.autoUpdate = sh; r.setClearColor(col, al); }
  return rt.texture;
}
function dropSheets(){ for (const rt of sheets.values()){ rt.depthTexture = null; rt.dispose(); } sheets.clear(); }

/* HOW FAR: metres to what each pixel shows (r), and how far out of focus that is, 0 to 1 (g). Copied off the scene's own depth
   as soon as it is drawn: the passes after it swap the two buffers and write over them */
class FarPass extends Pass {
  constructor(){
    super(); this.needsSwap = false; this.enabled = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.fsq = new FullScreenQuad(shader({ tDepth: val(null), near: val(0.2), far: val(4000), focus: val(5), span: val(0), deep: val(PHOTO_BLUR.deep), gain: val(PHOTO_BLUR.gain) }, `
      uniform sampler2D tDepth; uniform float near, far, focus, span, deep, gain; varying vec2 vUv;
      void main(){
        float z = texture2D(tDepth, vUv).x, d = near * far / (far - (far - near) * z);
        gl_FragColor = vec4(d, clamp(max(0.0, max(focus - d, d - focus - span) - deep) / d * gain, 0.0, 1.0), 0.0, 1.0);
      }`));
  }
  setSize(w, h){ this.rt.setSize(w, h); }
  render(r, write, read){
    const u = this.fsq.material.uniforms;
    if (!read.depthTexture) return;
    u.tDepth.value = read.depthTexture; u.near.value = camera.near; u.far.value = camera.far;
    r.setRenderTarget(this.rt); this.fsq.render(r);
    this.glow = blur.enabled ? glowsOver(r, read) : null;
  }
}

/* THE BLUR: a disc of taps on a sunflower spiral. A tap counts where its own blur reaches this pixel, so a sharp hero never
   smears into the soft wall behind them, and a soft crate up close does spread over what is behind it. A second, small round
   of taps closes the gaps between the first ones */
const DISC = `
  uniform sampler2D tDiffuse, tFar, tGlow; uniform vec2 px; uniform float reach; uniform int taps; varying vec2 vUv;
  void main(){
    vec2 here = texture2D(tFar, vUv).xy; vec3 sum = min(texture2D(tDiffuse, vUv).rgb, vec3(24.0)); float n = 1.0;
    float turn = SPIN, over = 0.0;
    for (int i = 0; i < 256; i++){
      if (i >= taps) break;
      float r = sqrt((float(i) + 0.5) / float(taps)) * RADIUS, a = float(i) * 2.39996323 + turn;
      vec2 at = vUv + vec2(cos(a), sin(a)) * r * px, f = texture2D(tFar, at).xy;
      float own = f.x > here.x * 1.04 ? min(f.y, here.y) : f.y;
      vec3 c = min(texture2D(tDiffuse, at).rgb, vec3(24.0));
      float w = clamp(own * reach - r + 0.5, 0.0, 1.0);
      sum += mix(sum / n, c, w); n += 1.0; over += w;
    }
    gl_FragColor = vec4(sum / n LAST, over / float(taps));
  }`;
/* A SCENE'S BLUR is drawn at half size, with fewer taps, and laid back over the sharp picture: it has to keep up with a film going by
   (about a fifth of the photo's work). Where a pixel is soft itself, or something soft in front spreads over it (the alpha), it shows */
const LAY = `
  uniform sampler2D tDiffuse, tSoft, tFar, tGlow; uniform vec2 px; uniform float reach, gap; varying vec2 vUv;
  void main(){
    float own = texture2D(tFar, vUv).y; vec4 mid = texture2D(tSoft, vUv), sum = mid * 0.001; float n = 0.001;
    float near = min(gap, max(own, mid.a) * reach);
    for (int i = 0; i < 8; i++){
      float r = sqrt((float(i) + 0.5) / 8.0) * near, a = float(i) * 2.39996323;
      vec2 at = vUv + vec2(cos(a), sin(a)) * r * px;
      float w = step(own * 0.6, texture2D(tFar, at).y);   // (none of a sharp figure's colour in the soft wall beside it)
      sum += texture2D(tSoft, at) * w; n += w;
    }
    vec4 soft = sum / n;
    float k = max(smoothstep(0.4, 2.2, own * reach), smoothstep(0.03, 0.4, mid.a));
    gl_FragColor = vec4(mix(texture2D(tDiffuse, vUv).rgb, soft.rgb, k) + texture2D(tGlow, vUv).rgb, 1.0);
  }`;
class BlurPass extends Pass {
  constructor(){
    super(); this.enabled = false; this.amount = 0; this.taps = PHOTO_BLUR.taps; this.w = this.h = 4; this.film = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = () => ({ tDiffuse: val(null), tFar: val(null), tGlow: val(null), px: val(new THREE.Vector2()), reach: val(0), taps: val(1) });
    this.wide = new FullScreenQuad(shader(u(), DISC.replace('SPIN', 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 0.6').replace('RADIUS', 'reach').replace('LAST', '')));
    this.fill = new FullScreenQuad(shader({ ...u(), gap: val(2) }, DISC.replace('uniform float reach;', 'uniform float reach, gap;').replace('SPIN', '0.0').replace('RADIUS', 'min(gap, here.y * reach)').replace('LAST', '+ texture2D(tGlow, vUv).rgb')));
    this.lay = new FullScreenQuad(shader({ tDiffuse: val(null), tSoft: val(null), tFar: val(null), tGlow: val(null), px: val(new THREE.Vector2()), reach: val(0), gap: val(2) }, LAY));
  }
  setSize(w, h){ this.w = w; this.h = h; this.fit(); for (const q of [this.wide, this.fill, this.lay]) q.material.uniforms.px.value.set(1 / w, 1 / h); }
  fit(){ const k = this.film ? 2 : 1; this.rt.setSize(Math.ceil(this.w / k), Math.ceil(this.h / k)); }
  render(r, write, read){
    if (this.film) return this.scene(r, write, read);
    const reach = this.amount * PHOTO_BLUR.reach * this.h;
    for (const q of [this.wide, this.fill]){ const u = q.material.uniforms; u.tFar.value = far.rt.texture; u.reach.value = reach; }
    const a = this.wide.material.uniforms, b = this.fill.material.uniforms;
    a.tDiffuse.value = read.texture; a.taps.value = this.taps;
    b.tDiffuse.value = this.rt.texture; b.tGlow.value = far.glow; b.taps.value = 14; b.gap.value = reach / Math.sqrt(this.taps) * 1.7;
    r.setRenderTarget(this.rt); this.wide.render(r);
    r.setRenderTarget(this.renderToScreen ? null : write); this.fill.render(r);
  }
  scene(r, write, read){
    const reach = this.amount * PHOTO_BLUR.reach * this.h, a = this.wide.material.uniforms, b = this.lay.material.uniforms;
    a.tFar.value = b.tFar.value = far.rt.texture; a.reach.value = b.reach.value = reach;
    a.tDiffuse.value = b.tDiffuse.value = read.texture; a.taps.value = PHOTO_BLUR.scene;
    b.tSoft.value = this.rt.texture; b.tGlow.value = far.glow; b.gap.value = Math.max(1.5, reach / Math.sqrt(PHOTO_BLUR.scene) * 1.4);
    r.setRenderTarget(this.rt); this.wide.render(r);
    r.setRenderTarget(this.renderToScreen ? null : write); this.lay.render(r);
  }
}

/* THE FILTER, the dark edges and the grain: last of all, on the picture as the screen shows it. The edges follow the frame
   the picture is cut to, and the grain is sized by the picture's height, so a saved file looks as the screen did */
class LookPass extends Pass {
  constructor(){
    super(); this.enabled = false;
    this.fsq = new FullScreenQuad(shader({ tDiffuse: val(null), much: val(0), sat: val(1), con: val(1), lift: val(0), gain: val(1), lines: val(0), low: val(new THREE.Vector3(1, 1, 1)),
      high: val(new THREE.Vector3(1, 1, 1)), edges: val(0), grain: val(0), seed: val(0), half2: val(new THREE.Vector2(0.5, 0.5)), size: val(new THREE.Vector2(1, 1)) }, `
      uniform sampler2D tDiffuse; uniform float much, sat, con, lift, gain, lines, edges, grain, seed; uniform vec3 low, high; uniform vec2 half2, size; varying vec2 vUv;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec3 src = texture2D(tDiffuse, vUv).rgb; const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
        float l = dot(src, LUM);
        vec3 c = (mix(vec3(l), src, sat) - 0.5) * con + 0.5;
        vec3 tint = mix(mix(low, high, smoothstep(0.05, 0.8, l)), vec3(1.0), smoothstep(0.62, 0.95, l) * 0.85 * min(sat, 1.0));   // (what burns nearly white, a blade above all, keeps its own colour)
        c = max(c, 0.0) * tint * gain;
        c = lift + c * (1.0 - lift);
        c *= 1.0 - lines * (0.5 + 0.5 * sin(vUv.y * 1500.0));
        c = mix(src, c, much);
        vec2 p = (vUv - 0.5) / half2;
        c *= 1.0 - edges * smoothstep(0.35, 1.5, length(p)) * 0.95;
        vec2 cell = floor(vUv * size) + seed;
        float n = hash(cell) + hash(cell + 91.7) - 1.0;
        c += n * grain * 0.2 * (1.0 - 0.55 * dot(c, LUM));
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`));
  }
  render(r, write, read){ this.fsq.material.uniforms.tDiffuse.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); this.fsq.render(r); }
}

let far = null, blur = null, look = null;
function build(){
  if (far) return;
  far = new FarPass(); blur = new BlurPass(); look = new LookPass();
  composer.insertPass(far, 1);
  composer.insertPass(blur, composer.passes.indexOf(bloomPass));
  composer.addPass(look);
}

/* the scene's depth, kept as a picture the passes can read. Only while the blur or a click on the focus needs it */
const bufs = () => [composer.renderTarget1, composer.renderTarget2];
function depth(on){
  if (on === !!composer.renderTarget1.depthTexture) return;
  dropSheets();
  for (const rt of bufs()){
    rt.dispose();
    if (on){ rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType); }
    else { rt.depthTexture.dispose(); rt.depthTexture = null; }
  }
}

let wants = { blur: 0 }, asked = null;
/* what the picture wears now. o: { blur 0..1, focus m (and `span` m on from there: everybody in it is sharp), filter (data/photo.js), much 0..1, edges 0..1, grain 0..1, frame (w/h, 0 whole),
   film: a scene's (engine/film-look.js): the quick blur, `seed` the grain's, `hold` the depth is kept between two soft shots } */
export function wearLook(o){
  build(); wants = o;
  far.fsq.material.uniforms.focus.value = o.focus; far.fsq.material.uniforms.span.value = o.span || 0;
  if (blur.film !== !!o.film){ blur.film = !!o.film; blur.fit(); }
  blur.amount = o.blur; blur.enabled = o.blur > 0; settle();
  const u = look.fsq.material.uniforms, f = o.filter;
  u.much.value = f.low ? o.much : 0;
  if (f.low){ u.sat.value = f.sat; u.con.value = f.con; u.lift.value = f.lift; u.gain.value = f.gain; u.lines.value = f.lines || 0; u.low.value.fromArray(f.low); u.high.value.fromArray(f.high); }
  u.edges.value = o.edges; u.grain.value = o.grain; u.seed.value = o.seed || 0;
  const a = innerWidth / innerHeight, s = share(o.frame);
  u.half2.value.set(s.w / 2, s.h / 2); u.size.value.set(900 * a, 900);
  look.enabled = u.much.value > 0 || o.edges > 0 || o.grain > 0;
}
function settle(){ const on = wants.blur > 0 || !!asked; far.enabled = on; depth(on || !!wants.hold); }
export function dropLook(){
  if (!far) return;
  asked = null; wants = { blur: 0 };
  blur.enabled = look.enabled = false; settle();
  for (const rt of [far.rt, blur.rt]) rt.dispose();   // (their memory goes back; they are made again at the next draw that needs them)
}
/* how much of the screen a frame keeps: { w, h } as shares of it */
export function share(k){ const a = innerWidth / innerHeight; return !k ? { w: 1, h: 1 } : k > a ? { w: 1, h: a / k } : { w: k / a, h: 1 }; }

// how far off is what stands at this spot of the screen (0..1 from the top left)? Answered at the next draw
export function askFar(x, y, then){ asked = { x, y, then }; settle(); }
export function answerFar(){
  if (!asked || !far.enabled) return;
  const a = asked, w = far.rt.width, h = far.rt.height, out = new Uint16Array(4); asked = null;
  renderer.readRenderTargetPixels(far.rt, Math.min(w - 1, Math.floor(a.x * w)), Math.min(h - 1, Math.floor((1 - a.y) * h)), 1, 1, out);
  settle();
  a.then(THREE.DataUtils.fromHalfFloat(out[0]));
}
// the saved picture is drawn with more taps than the live one
export function fine(on){ if (blur) blur.taps = on ? PHOTO_BLUR.saved : PHOTO_BLUR.taps; }
// how far out of focus something this far off is, 0..1
export const softAt = (m) => clamp01(Math.max(0, Math.max(wants.focus - m, m - wants.focus - (wants.span || 0)) - PHOTO_BLUR.deep) / m * PHOTO_BLUR.gain);
// the passes' own programs, built ahead of the first scene that wears them (engine/prewarm.js)
export function warmLook(){
  if (far) return;
  build();
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }), was = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); for (const q of [far.fsq, blur.wide, blur.lay]) q.render(renderer);
  renderer.setRenderTarget(null); look.fsq.render(renderer);   // (the last pass draws to the screen, which has a program of its own)
  renderer.setRenderTarget(was); rt.dispose();
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const lookPasses = () => ({ far: !!far && far.enabled, blur: !!blur && blur.enabled, look: !!look && look.enabled, depth: !!composer.renderTarget1.depthTexture });   // (for tests)
