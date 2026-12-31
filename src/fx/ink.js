// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VFX kit: pooled flare sprites (stars, discs, rings, smoke and fire) with a hot core that falls away into its colour.

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { rand } from '../utils.js';
import { emit, SPARK, EMBER, SWEEP } from './particles.js';
import { scorchGround } from './scorch.js';
import { gust } from './wind.js';
import { G, player } from '../state.js';
import { flashLight } from './lights.js';
import { stance } from '../player/helpers.js';
import { HIT } from '../data/saber-hits.js';
import { SWING } from './swing-way.js';
import { woodOn } from '../game/wood.js';

/* ============================================================
   INK SPRITES — one shader draws every shape:
     a white-hot core (over 1.0 so it blooms) falling away into the effect's colour. Nothing here has a drawn rim: the ink
     belongs to solid things, and light with an outline round it reads as a sticker.
   Shapes: 0 disc · 1 star (n spikes) · 2 ring (shock fronts) · 3 puff (a billow of smoke, dust or fire) · 4 cut (a line of
   light, thickest in the middle, that burns away along its own length from where the blade went in).
   A fixed pool (no runtime allocation): every sprite owns its mesh + material, built once at startup.
   ============================================================ */
const INK = 0x07060a;
const VERT = /* glsl */`
  uniform float uBill, uRot, uPull;
  varying vec2 vUv;
  void main(){
    vUv = uv;
    if (uBill > 0.5){
      vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec2 sc = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
      float c = cos(uRot), s = sin(uRot);
      vec2 p = position.xy * sc;
      mv.xyz *= 1.0 - min(0.5, uPull / max(0.1, length(mv.xyz)));   // drawn a little nearer, clear of the body it is on
      mv.xy += vec2(c*p.x - s*p.y, s*p.x + c*p.y);
      gl_Position = projectionMatrix * mv;
    } else {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  }`;
const FRAG = /* glsl */`
  uniform vec3 uColor, uCore;
  uniform float uOpacity, uShape, uPoints, uSharp, uInner, uCoreW, uArc, uShade, uDissolve, uSeed, uFire, uTail;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main(){
    vec2 p = vUv * 2.0 - 1.0;
    if (uShape > 3.5){
      float x = vUv.x;
      float w = pow(max(0.0, 1.0 - p.x * p.x), 1.3);              // a blade of light: full in the middle, a point at each end
      float e = abs(p.y) / max(w, 1e-3);
      float left = smoothstep(uTail - 0.16, uTail + 0.06, x);     // gone behind the tail
      float g = exp(-e * e * 5.0) * left * (1.0 - smoothstep(0.7, 1.0, abs(p.y)));
      float c = exp(-e * e * 34.0) * left;
      gl_FragColor = vec4(mix(uColor * 1.8, uCore * 1.3, c), clamp(g + c * 0.4, 0.0, 1.0) * uOpacity);
      return;
    }
    float r = length(p);
    float a = atan(p.y, p.x);
    float R = 1.0;
    if (uShape > 0.5 && uShape < 1.5) R = mix(uSharp, 1.0, pow(abs(cos(a * uPoints * 0.5)), 8.0));
    else if (uShape > 2.5) R = 0.9 + 0.05 * sin(a * 5.0 + uSeed) + 0.05 * sin(a * 3.0 - uSeed * 2.0);
    float d = r / R;
    if (d > 1.0) discard;
    if (uArc < 3.1 && abs(atan(p.x, p.y)) > uArc) discard;          // crescent: keep an arc centred on +y
    if (uDissolve > 0.0 && vnoise(p * 3.5 + uSeed * 7.0) < uDissolve) discard;   // cel break-up as a puff dies
    vec3 col; float alpha;
    if (uShape > 2.5){
      // smoke and fire: a billow lit from above that frays at its edge; a colour hot enough to burn is lit from inside
      float n = vnoise(p * 2.3 + uSeed * 5.0) * 0.6 + vnoise(p * 5.1 - uSeed * 3.0) * 0.28 + vnoise(p * 11.0 + uSeed) * 0.12;
      float lit = 0.55 + 0.45 * (p.y * 0.7 - p.x * 0.35) + (n - 0.5) * 0.9;
      float burn = clamp((max(uColor.r, uColor.g) - 0.45) * 2.0, 0.0, 1.0) * step(uColor.b * 1.6, uColor.r) * uFire;
      vec3 fire = uColor * uColor * mix(vec3(1.0, 0.5, 0.25), vec3(1.0, 0.95, 0.9), smoothstep(0.45, 0.75, n * (1.35 - r * 0.8))) * (0.55 + 3.2 * n * n * (1.2 - r));
      col = mix(uColor * clamp(1.25 - uShade * 2.0 + lit * uShade * 2.0, 0.2, 1.35), fire, burn);
      alpha = (1.0 - smoothstep(0.35, 0.98, r + (n - 0.5) * 0.75)) * mix(0.62, 0.95, burn);
    } else if (uShape > 1.5){
      float t = (d - uInner) / (1.0 - uInner);                      // 0 at the inner edge → 1 at the shock front
      if (t < 0.0) discard;
      float e = exp(-pow((t - 0.66) / 0.2, 2.0));                  // the front itself, hot, with its wake falling away behind it
      col = mix(uColor * 1.25, uCore, e * e * 0.6);
      alpha = 0.5 * e + 0.5 * smoothstep(0.0, 0.3, t) * (1.0 - smoothstep(0.86, 1.0, t));
    } else {
      // a flare: white heat falling away into its own colour, with no drawn rim
      float g = exp(-d * d * mix(9.0, 5.0, clamp(uCoreW / 0.75, 0.0, 1.0)));
      col = mix(uColor * 1.7, uCore * 1.3, smoothstep(0.25, 0.85, g));
      alpha = clamp(g * 1.25 + pow(max(1.0 - r, 0.0), 2.5) * 0.35, 0.0, 1.0) * (1.0 - smoothstep(0.75, 1.0, d));
    }
    gl_FragColor = vec4(col, alpha * uOpacity);
  }`;
const SHAPE = { disc: 0, star: 1, ring: 2, puff: 3, cut: 4 };
const POOL = 260;
const quad = new THREE.PlaneGeometry(1, 1);
const sprites = [];
let head = 0;
for (let i = 0; i < POOL; i++){
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color() }, uCore: { value: new THREE.Color() },
      uOpacity: { value: 1 }, uShape: { value: 0 }, uPoints: { value: 4 }, uSharp: { value: 0.2 }, uInner: { value: 0.7 },
      uCoreW: { value: 0.3 }, uFire: { value: 0 }, uArc: { value: 4 }, uShade: { value: 0 }, uDissolve: { value: 0 },
      uSeed: { value: 0 }, uBill: { value: 1 }, uRot: { value: 0 }, uPull: { value: 0 }, uTail: { value: 0 },
    },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(quad, mat);
  m.visible = false; m.frustumCulled = false; m.renderOrder = 2;
  m.userData = { active: false, vel: new THREE.Vector3(), o: null, age: 0 };
  scene.add(m);
  sprites.push(m);
}
export const inkProbe = sprites[0];   // a pooled sprite, for engine/prewarm.js to compile the sprite shader before the first one fires
const _z = new THREE.Vector3(0, 0, 1), _hot = new THREE.Color(), _to = new THREE.Color();
// a colour pushed past 1.0 so the bloom pass catches it (the composer renders in half-float)
function hot(hex, k){ return _hot.setHex(hex).multiplyScalar(k); }

/* spawn one ink sprite. o:
   pos, vel, grav, drag · life, delay · size: [from, to], ease (power of the ease-out) · color, core (hex), coreHot,
   shape ('disc'|'star'|'ring'|'puff'), points, sharp, inner, coreW, arc, shade · dissolve: [from, to]
   rot, spin · normal (flat sprite facing this way, turned by rot; billboards when absent) · op, fadeAt · ramp: [[k, hex], …]
   (colour over life: fire cooling to smoke) · follow (Object3D to ride) · aspect (its height against its width) · pull (m nearer
   the camera, so a flare on a body isn't half inside it) · burn (a 'cut': the share of its life before it starts to burn away) */
export function inkSprite(o){
  const m = sprites[head]; head = (head + 1) % POOL;
  const u = m.userData, U = m.material.uniforms;
  u.active = true; u.o = o; u.age = 0; u.delay = o.delay || 0;
  m.position.copy(o.pos);
  u.vel.copy(o.vel || _zero);
  U.uShape.value = SHAPE[o.shape || 'disc'];
  U.uPoints.value = o.points || 4;
  U.uSharp.value = o.sharp != null ? o.sharp : 0.18;
  U.uInner.value = o.inner != null ? o.inner : 0.72;
  U.uCoreW.value = o.coreW != null ? o.coreW : 0.32;
  U.uFire.value = o.ramp ? 1 : 0;   // (only what cools through a ramp is fire: warm dust is dust)
  U.uArc.value = o.arc || 4;
  U.uShade.value = o.shade || 0;
  U.uSeed.value = Math.random() * 10;
  U.uPull.value = o.pull || 0; U.uTail.value = -0.2;
  U.uColor.value.setHex(o.color != null ? o.color : 0xffffff);
  U.uCore.value.copy(hot(o.core != null ? o.core : 0xffffff, o.coreHot != null ? o.coreHot : (o.shape === 'ring' ? 1.35 : 2)));
  U.uDissolve.value = o.dissolve ? o.dissolve[0] : 0;
  U.uRot.value = o.rot != null ? o.rot : rand(0, Math.PI * 2);
  if (o.normal){ U.uBill.value = 0; m.quaternion.setFromUnitVectors(_z, o.normal); if (o.rot != null) m.rotateZ(o.rot); }
  else { U.uBill.value = 1; m.quaternion.identity(); }
  apply(m, 0);
  m.visible = u.delay <= 0;
  return m;
}
const _zero = new THREE.Vector3();
function apply(m, k){
  const u = m.userData, o = u.o, U = m.material.uniforms;
  const s0 = o.size[0], s1 = o.size[1];
  const e = 1 - Math.pow(1 - k, o.ease || 2);
  const s = s0 + (s1 - s0) * e;
  m.scale.set(s, s * (o.aspect || 1), s);
  if (o.shape === 'cut'){ const b = o.burn ?? 0.3; U.uTail.value = k <= b ? -0.2 : -0.2 + 1.3 * (k - b) / (1 - b); }
  // hold full strength, then let go
  const fa = o.fadeAt != null ? o.fadeAt : 0.4, f = k < fa ? 1 : 1 - (k - fa) / (1 - fa);
  U.uOpacity.value = (o.op != null ? o.op : 1) * f;
  if (o.ramp){
    let a = 0; while (a + 1 < o.ramp.length && k >= o.ramp[a + 1][0]) a++;
    const from = o.ramp[a], to = o.ramp[a + 1] || from;
    U.uColor.value.setHex(from[1]).lerp(_to.setHex(to[1]), to === from ? 0 : (k - from[0]) / (to[0] - from[0]));
    if (o.rampCore) U.uCore.value.copy(U.uColor.value).multiplyScalar(o.rampCore);
  }
  if (o.dissolve) U.uDissolve.value = o.dissolve[0] + (o.dissolve[1] - o.dissolve[0]) * k * k;
}
export function updateInk(dt){
  for (let i = 0; i < POOL; i++){
    const m = sprites[i], u = m.userData;
    if (!u.active) continue;
    if (u.delay > 0){ u.delay -= dt; if (u.delay > 0) continue; m.visible = true; }
    const o = u.o;
    u.age += dt;
    const k = u.age / o.life;
    if (k >= 1){ u.active = false; m.visible = false; u.o = null; continue; }
    if (o.follow){ o.follow.getWorldPosition(m.position); if (o.offset) m.position.add(o.offset); }
    else {
      if (o.grav) u.vel.y -= o.grav * dt;
      if (o.drag) u.vel.multiplyScalar(Math.max(0, 1 - o.drag * dt));
      m.position.addScaledVector(u.vel, dt); if (SWEEP.v) m.position.z -= SWEEP.v * dt;
    }
    if (o.spin) m.material.uniforms.uRot.value += o.spin * dt;
    apply(m, k);
  }
}

/* ---------- streak sparks: needles of light along their own flight (fx/particles.js) ---------- */
export function sparks(pos, color, count, speed, o = {}){
  for (let i = 0; i < count; i++){
    const p = emit(SPARK, pos, color);
    if (o.dir){
      const c = o.cone != null ? o.cone : 0.5;
      p.vel.set(o.dir.x + rand(-c, c), o.dir.y + rand(-c, c), o.dir.z + rand(-c, c)).normalize().multiplyScalar(speed * rand(0.5, 1));
    } else {
      const a = Math.random() * Math.PI * 2, e = rand(-0.5, 1);
      p.vel.set(Math.cos(a) * Math.cos(e), Math.sin(e) + (o.up || 0.3), Math.sin(a) * Math.cos(e)).multiplyScalar(speed * rand(0.45, 1));
    }
    p.life = rand(o.life ? o.life * 0.6 : 0.16, o.life || 0.34);
    p.streak = 0.011 * (o.stretch || 3.2);
    p.grav = o.grav != null ? o.grav : 14;
    p.size = 0.062 * (o.size || 0.55) * rand(0.7, 1.1);
  }
}

/* ============================================================
   COMPOSED EFFECTS — built from the sprites above
   ============================================================ */
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _ang = new THREE.Vector3();
// the on-screen angle of a world direction, so flat spikes can point the way something travels
export function screenAngle(dir){
  _ang.copy(dir).transformDirection(camera.matrixWorldInverse);
  return Math.atan2(_ang.y, _ang.x);
}
const UP = new THREE.Vector3(0, 1, 0);

/* MUZZLE FLASH — a two-frame cel flash: a four-point star, a spike thrown down the barrel line and a puff of sparks */
export function muzzleFlash(pos, dir, color, size = 1){
  const ang = screenAngle(dir);
  inkSprite({ pos, shape: 'star', points: 4, sharp: 0.22, color, size: [0.55 * size, 0.85 * size], life: 0.07, fadeAt: 0.5,
              rot: ang + Math.PI / 4 + rand(-0.3, 0.3), coreW: 0.42 });
  inkSprite({ pos: _v.copy(pos).addScaledVector(dir, 0.22 * size), shape: 'star', points: 2, sharp: 0.08, color, size: [0.9 * size, 1.25 * size],
              life: 0.06, fadeAt: 0.5, rot: ang, coreW: 0.38 });
  sparks(pos, color, 3, 9 * size, { dir, cone: 0.35, life: 0.14, grav: 0, size: 0.4 });
}

/* CONTACT (numbers: data/saber-hits.js). Everything here stays on the point of contact and is over in a blink: light first,
   at full size on the very frame of the blow (the hit's freeze holds on it), then a few needles of molten metal that fall.
   Nothing here covers the fighters. Far from the camera it thins out, and one frame can only throw so many sparks. */
let spent = 0, spentAt = -1;
const near = pos => { const d = camera.position.distanceTo(pos); return d < HIT.lod.full ? 1 : d < HIT.lod.far ? 0.5 : 0; };
function budget(pos, n){
  if (spentAt !== G.gt){ spentAt = G.gt; spent = 0; }
  n = Math.min(Math.round(n * near(pos)), HIT.lod.perFrame - spent);
  spent += Math.max(0, n);
  return Math.max(0, n);
}
// the form's own colour asked for: what the hero's blade is really burning (a crystal picked at the bench keeps its own)
const hue = c => c === stance().blade && player.weapon !== 'darksaber' && player.blade ? player.blade.glow.material.color.getHex() : c;
const glow = (pos, color, size, life, op, core) => inkSprite({ pos, shape: 'disc', color, size: [size, size * 1.25], life, fadeAt: 0.2, coreW: core, coreHot: 1.25, op, pull: HIT.pull });
const halo = (pos, color, size, life, op, delay) => inkSprite({ pos, shape: 'disc', color, core: color, coreHot: 1.2, size: [size, size * 1.2], life, fadeAt: 0.15, coreW: 0, op, pull: HIT.pull, delay });   // colour alone, no white in it
const line = (pos, color, len, aspect, life, rot, o) => inkSprite({ pos, shape: 'cut', color, size: [len, len * 1.12], aspect, life, fadeAt: 0.55, rot, pull: HIT.pull, ...o });

/* THE CUT: a lightsaber going through a body. cut: the way the blade's tip was going (when the blow doesn't say, the streak of the blade that is there does: SWING), kd: the blow's
   direction, o.kill: it ended them, o.metal: a droid. A line of light where the blade went, white-hot in its colour and cooling
   to molten orange as it burns away after the blade, and the melt thrown off along it. */
const _cut = new THREE.Vector3(), _kd = new THREE.Vector3(), _at = new THREE.Vector3();
export function saberCut(pos, cut, kd, color, power = 1, o = {}){   // o.wear: what it went through (enemies/armor.js); o.took: 'glance' or 'stop', the plates did
  if (woodOn()) return woodThwack(pos, kd, power, o.kill);
  const C = HIT.cut, K = o.kill ? C.kill : 1, n = near(pos);
  color = hue(color);
  _kd.copy(kd || _zero).setY(0); if (_kd.lengthSq() > 1e-6) _kd.normalize();
  if (cut && cut.lengthSq() > 1e-6) _cut.copy(cut).normalize();
  else if (!SWING.way || !SWING.way(pos, _kd, _cut)) _cut.set(-_kd.z, rand(0.5, 1) * (Math.random() < 0.5 ? 1 : -1), _kd.x).normalize();
  // how much of the line the camera sees: a thrust or a chop going straight away is drawn short, never as a dot
  _at.copy(_cut).transformDirection(camera.matrixWorldInverse);
  const seen = Math.max(0.4, Math.hypot(_at.x, _at.y)), len = (C.len + C.perPower * power) * K * seen;
  line(pos, color, len, C.aspect, C.life * (o.kill ? 1.5 : 1), screenAngle(_cut), { ramp: [[0, color], [0.35, color], [0.7, C.molten]], burn: 0.25 });
  const W = C.wear[o.wear] || C.wear.soft;
  if (W.edge && !o.metal) line(pos, C.molten, len * (o.took ? 1 : 0.8), C.aspect * 0.7, W.edge, screenAngle(_cut), { delay: 0.05 });   // the edges of the plate, still glowing after the blade
  if (!n) return;
  halo(pos, color, C.glow * (0.8 + 0.3 * power) * K, 0.1, C.glowOp);
  const m = budget(pos, (C.sparks + C.sparksPerPower * power) * (o.kill ? 1.4 : 1) * (o.metal ? 1.6 : W.sparks));
  _at.copy(_cut).multiplyScalar(0.9).addScaledVector(_kd, o.took ? -0.7 : 0.55); _at.y += 0.15;   // (off a plate that held, they come back at you)
  sparks(pos, o.metal ? 0xbfe4ff : C.hot, Math.ceil(m * 0.65), C.speed + 2 * power, { dir: _at, cone: C.cone, life: C.sparkLife, size: 0.42, grav: 18 });
  sparks(pos, color, Math.floor(m * 0.35), C.speed * 0.8, { dir: _at, cone: C.cone * 1.5, life: C.sparkLife * 0.7, size: 0.36 });
  if (o.kill && n === 1){
    embers(pos, C.molten, C.embers, 2.6);
    puff(pos, 0x3a3432, 0.5, 0.7, _d.set(_kd.x * 0.4, 1.1, _kd.z * 0.4), { op: 0.4, grow0: 0.3, delay: 0.06, shade: 0.2 });   // the wound smokes
  }
  flashLight(color, C.light * K, 2.8, pos, 0.12);
}
// drops of melt that arc over, bounce and go out
export function embers(pos, color, n, speed, dir){
  if (woodOn()) return;
  n = budget(pos, n);
  for (let i = 0; i < n; i++){
    const p = emit(EMBER, pos, color), a = Math.random() * Math.PI * 2;
    p.vel.set(Math.cos(a), rand(0.4, 1.5), Math.sin(a)).multiplyScalar(speed * rand(0.4, 1)); if (dir) p.vel.addScaledVector(dir, speed);
    p.size = rand(0.018, 0.034); p.streak = 0.02; p.grav = 11; p.life = rand(0.45, 0.9);
  }
}

/* WOODEN SABERS (game/wood.js): no light and no heat, only what two sticks knock loose. A few chips that fall, a breath of dust, and
   on a block or a parry a soft bloom in that moment's own colour, so what it says still reads */
const CHIP = [0xe0bd8a, 0xb98952, 0xf0dab4];
function chips(pos, n, speed, dir){
  n = budget(pos, n);
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, v = new THREE.Vector3(Math.cos(a), rand(0.3, 1.5), Math.sin(a)).multiplyScalar(speed * rand(0.4, 1));
    if (dir) v.addScaledVector(dir, speed * 0.6);
    puff(pos, CHIP[i % 3], rand(0.045, 0.09), rand(0.35, 0.6), v, { grow0: 0.9, grav: 10, drag: 0.8, shade: 0.5 });
  }
}
function woodThwack(pos, kd, power, kill){
  _kd.copy(kd || _zero).setY(0); if (_kd.lengthSq() > 1e-6) _kd.normalize();
  if (!near(pos)) return;
  puff(pos, 0xd8cbb4, 0.34 + 0.16 * power + (kill ? 0.15 : 0), 0.34, _d.set(_kd.x * 1.4, 0.5, _kd.z * 1.4), { op: 0.5, grow0: 0.35, shade: 0.15 });
  chips(pos, 2 + power, 2.6, _kd);
}
function woodKnock(pos, color, big){
  halo(pos, hue(color), big ? 0.62 : 0.38, 0.1, big ? 0.5 : 0.32);
  if (!near(pos)) return;
  puff(pos, 0xe6dac2, big ? 0.42 : 0.26, 0.26, _d.set(0, 0.6, 0), { op: 0.5, grow0: 0.3, shade: 0.12 });
  chips(pos, big ? 6 : 3, big ? 3.6 : 2.6);
}

/* HIT SPARK — anything else that lands (a fist, a bolt on cover): a soft flash, a thin star and a few short needles */
export function hitSpark(pos, color, power = 1){
  color = hue(color);
  glow(pos, color, 0.26 + 0.12 * power, 0.09, 0.75, 0.45);
  if (near(pos)) inkSprite({ pos, shape: 'star', points: 4, sharp: 0.07, color, size: [0.34 + 0.16 * power, 0.4 + 0.2 * power], life: 0.08, fadeAt: 0.3, coreW: 0.4, pull: HIT.pull });
  sparks(pos, color, budget(pos, 3 + 1.5 * power), 6 + 2 * power, { life: 0.22, grav: 14, size: 0.36 });
}

/* BOLT IMPACT — a small splash of heat where a blaster bolt lands, a few sparks kicked back off the surface */
export function boltImpact(pos, color, dir){
  glow(pos, color, 0.3, 0.09, 0.85, 0.5);
  sparks(pos, color, budget(pos, 4), 7, { dir: dir ? _d.copy(dir).negate() : null, cone: 0.9, life: 0.2, size: 0.34 });
}

/* BLOCK / PARRY / DEFLECT — the clash: two blades grinding on each other. A white-hot point in a soft glow of the blade's colour,
   thin flares thrown off it, a second flicker as they bite, and a fall of hot metal. big: a parry, a bind or a guard break */
export function clashFlash(pos, color, big = true){   // ('air': met in a glide, where the lens is further off)
  if (woodOn()) return woodKnock(pos, color, big === true);
  const C = big === 'air' ? HIT.clash.air : big ? HIT.clash.big : HIT.clash.small, a = rand(0, Math.PI);
  color = hue(color);
  halo(pos, color, C.halo, C.life, C.haloOp);
  glow(pos, 0xffffff, C.core, C.life * 0.7, 1, 0.75);
  if (!near(pos)) return;
  for (let i = 0; i < C.flares; i++) line(pos, color, C.len * (i ? rand(0.55, 0.8) : 1), C.aspect, C.life * rand(0.8, 1.1), a + (i * Math.PI) / C.flares + rand(-0.25, 0.25), { burn: 0.5 });
  if (big) halo(pos, color, C.halo * 0.7, 0.07, C.haloOp, C.life * 0.85);   // the second flicker
  sparks(pos, HIT.clash.hot, budget(pos, C.sparks), C.speed, { life: C.sparkLife, size: 0.4, grav: 17, up: 0.55 });
  flashLight(color, C.light, 3.6, pos, C.life);
}
// the spit off two blades meeting, on top of the flash: a capped handful
export function clashSparks(pos, color, n = 4, o = {}){
  if (woodOn()) return chips(pos, Math.min(n, 3), 2.4, o.dir);
  sparks(pos, color, budget(pos, Math.min(n, 6)), o.speed || 7, { life: 0.26, size: 0.36, grav: 16, dir: o.dir, cone: o.cone });
}

/* GROUND SHOCK — a flat ink ring racing outward along the floor */
export function groundRing(pos, color, maxR, dur, op = 1, o = {}){
  inkSprite({ pos: _v.set(pos.x, (pos.y || 0) + 0.12 + rand(0, 0.02), pos.z), normal: UP, shape: 'ring', inner: o.inner || 0.86,
              color, size: [o.r0 || 1.1, maxR * 2], ease: 3, life: dur, op: Math.min(1, op * 1.3), fadeAt: 0.3, coreW: 0.1, coreHot: 1.1,
              delay: o.delay });
}

/* SMOKE / DUST PUFF — a lumpy cel ball with a shadow crescent that breaks up as it fades */
export function puff(pos, color, size, life, vel, o = {}){
  return inkSprite({ pos, vel, shape: 'puff', color, core: color, coreHot: 1, coreW: 0, shade: o.shade != null ? o.shade : 0.38,
                     size: [size * (o.grow0 || 0.5), size], ease: 2, life, fadeAt: 0.55, dissolve: [0, 0.85],
                     drag: o.drag != null ? o.drag : 2.5, grav: o.grav || 0, delay: o.delay,
                     ramp: o.ramp, rampCore: o.ramp ? 1 : 0, op: o.op });
}

/* EXPLOSION — the anime fireball: white flash → a cluster of toon fire puffs that cool in hard steps
   (white, yellow, orange, ember) into ink-rimmed smoke, a ground shock and a spray of debris streaks */
const FIRE = [[0, 0xffe08a], [0.07, 0xffd34a], [0.3, 0xff8a2a], [0.5, 0xc2401c], [0.66, 0x4a3a34]];
export function explosion(pos, radius, big = false){
  const R = radius * (big ? 0.45 : 0.42);
  inkSprite({ pos, shape: 'star', points: 8, sharp: 0.18, color: 0xffd34a, size: [R * 1.2, R * 3], life: 0.14, fadeAt: 0.25, coreW: 0.4, coreHot: 1.5 });
  inkSprite({ pos, shape: 'disc', color: 0xffe9a0, size: [R * 1.4, R * 2], life: 0.06, coreW: 0.6, coreHot: 1.3 });
  const n = big ? 11 : 7;
  for (let i = 0; i < n; i++){
    const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3), out = rand(0.25, 0.8) * R;
    _d.set(Math.cos(a) * out, rand(0.1, 0.9) * R, Math.sin(a) * out);
    puff(_v.copy(pos).add(_d), FIRE[0][1], R * rand(0.9, 1.3), rand(0.55, 0.85) * (big ? 1.25 : 1),
         _d.clone().multiplyScalar(rand(2.5, 4)).setY(rand(1.5, 3.5)), { ramp: FIRE, drag: 3.2, grav: -1.5, delay: rand(0, 0.05) });
  }
  puff(_v.copy(pos).setY(pos.y + R * 0.4), FIRE[0][1], R * 1.6, big ? 0.9 : 0.7, _d.set(0, 2.5, 0), { ramp: FIRE, drag: 2, grav: -2 });
  groundRing(pos, 0xffb04a, radius + 1.5, 0.36 * (big ? 1.4 : 1), 1);
  groundRing(pos, 0xff7a2a, radius + 4, 0.55 * (big ? 1.4 : 1), 0.7, { delay: 0.04 });
  sparks(pos, 0xffd06a, big ? 22 : 14, big ? 22 : 17, { life: 0.5, up: 0.6, size: 0.7 });
  sparks(pos, 0xff8a2a, big ? 12 : 8, 12, { life: 0.4, up: 0.5, size: 0.6 });
  scorchGround(pos, radius * (big ? 1.25 : 1.1));   // the burn it leaves (fx/scorch.js)
  gust(pos, radius * 2 + 3, big ? 34 : 26, 0.45);   // ...and the air it throws at every cape near it (fx/wind.js)
}

/* RISING MOTES — a column of small glints drifting up (healing, channelling) */
export function motes(pos, color, n, spread, o = {}){
  for (let i = 0; i < n; i++){
    inkSprite({ pos: _v.set(pos.x + rand(-spread, spread), pos.y + rand(0.1, o.h || 1.6), pos.z + rand(-spread, spread)),
                vel: _d.set(0, rand(1.5, 3.5), 0), shape: 'star', points: 4, sharp: 0.2, color, size: [0.35, 0.18], life: rand(0.45, 0.8),
                fadeAt: 0.5, delay: rand(0, o.delay || 0.2), rot: 0, coreW: 0.45 });
  }
}

/* JETPACK — cel thruster flames: a short flickering spike from each nozzle, licks of flame shed down the exhaust line
   and a thin trail of smoke. power ~0.4 (hover) … 1.4 (boost); `back` tilts the plume against a boost direction. */
let thrustAcc = 0;
const DOWN = new THREE.Vector3(0, -1, 0), _tdn = new THREE.Vector3();
export function thrust(dt, power, back){
  if (!player.jetGlow) return;
  thrustAcc += dt * 34 * power;
  player.jetGlow[0].getWorldPosition(_v); gust(_v, 1.6, 9 * power, 0.1, back ? _tdn.set(-back.x * 0.7, -1, -back.z * 0.7).normalize() : DOWN);   // the wash beats the cape's hem (fx/wind.js)
  for (; thrustAcc >= 1; thrustAcc--){
    const dn = back ? _tdn.set(-back.x * 0.7, -1, -back.z * 0.7).normalize() : _tdn.copy(DOWN);
    const ang = screenAngle(dn);
    for (const nz of player.jetGlow){
      nz.getWorldPosition(_v);
      inkSprite({ pos: _v, vel: dn.clone().multiplyScalar(rand(6, 9) * power), shape: 'star', points: 2, sharp: 0.3, color: 0x59c6ff,
                  size: [0.5 + 0.35 * power, 0.12], life: rand(0.08, 0.13), rot: ang, coreW: 0.5 });
    }
    if (Math.random() < 0.35){
      player.jetGlow[0].getWorldPosition(_v);
      puff(_v.addScaledVector(dn, 0.5), 0x9fb4c4, 0.45 + 0.2 * power, rand(0.35, 0.5), dn.clone().multiplyScalar(4 * power), { grow0: 0.5, shade: 0.3 });
    }
  }
}
// ignition: a flat blue ring kicked off the ground under the boots and a quick puff of dust
export function jetIgnite(pp){
  groundRing(pp, 0x9ad8ff, 2.2, 0.3, 0.9);
  for (let n = 0; n < 6; n++){
    const a = (n / 6) * Math.PI * 2;
    puff(_v.set(pp.x + Math.cos(a) * 0.5, pp.y + 0.25, pp.z + Math.sin(a) * 0.5), 0xbcc4c8, 0.7, 0.4,
         new THREE.Vector3(Math.cos(a) * 5, 0.4, Math.sin(a) * 5), { drag: 4, grow0: 0.4 });
  }
}

// a ring of cel dust puffs kicked out along the ground from a landing
export function dustRing(pp, radius, color = 0x8a7f72){
  for (let n = 0; n < 9; n++){
    const a = (n / 9) * Math.PI * 2 + rand(-0.25, 0.25), r = rand(0.8, 1.4);
    puff(_v.set(pp.x + Math.cos(a)*r, (pp.y || 0) + 0.4, pp.z + Math.sin(a)*r), color, rand(1.5, 2.1), rand(0.5, 0.75),
         new THREE.Vector3(Math.cos(a) * radius * 1.6, rand(0.5, 1.5), Math.sin(a) * radius * 1.6), { drag: 3.4, grow0: 0.45, shade: 0.3, op: 0.7 });
  }
}

/* FORCE BARRIER bubble — an Ink force field: clear in the middle, cel bands toward the silhouette (colour, then a
   white-hot band, then an ink outline) with faint energy lines climbing the shell. The game fades it by writing
   material.opacity (0.22 = full strength), which this maps onto the bands. */
export function barrierMaterial(color){
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uCore: { value: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.7).multiplyScalar(2) },
                uInk: { value: new THREE.Color(INK) }, uFade: { value: 1 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vN, vV; varying float vY;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor, uCore, uInk; uniform float uFade, uTime;
      varying vec3 vN, vV; varying float vY;
      void main(){
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        vec3 col = uColor; float a = 0.1;
        float lines = step(0.86, fract(vY * 2.6 - uTime * 0.9));
        a += lines * 0.22;
        if (f > 0.55){ col = uColor; a = 0.55; }
        if (f > 0.8){ col = uCore; a = 0.95; }
        if (f > 0.93){ col = uInk; a = 0.9; }
        gl_FragColor = vec4(col, a * uFade);
      }`,
    transparent: true, depthWrite: false,
  });
  return mat;
}
// hook a barrier mesh so its bands follow the game's opacity writes and the energy lines crawl
export function bindBarrier(mesh){
  mesh.onBeforeRender = () => {
    const U = mesh.material.uniforms;
    U.uFade.value = Math.min(1, mesh.material.opacity / 0.22);
    U.uTime.value = G.gt;
  };
}
