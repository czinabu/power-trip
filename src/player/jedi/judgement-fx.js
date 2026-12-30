// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Force Judgement lightning visuals.

import * as THREE from 'three';
import { CFG } from '../../data/config.js';
import { scene, camera, compileLive } from '../../engine/renderer.js';
import { rand } from '../../utils.js';
import { G, player, isGunner } from '../../state.js';
import { inkSprite, sparks } from '../../fx/ink.js';
import { flashLight } from '../../fx/lights.js';
import { groundAt } from '../../world/collision.js';
import { heroAim } from '../aim.js';
import { grandOf, lookLevel } from '../../data/force-grand.js';
import { SITH_RED } from '../../data/force-sides.js';

/* ---------- Force Judgement lightning visuals (pooled ribbons) ----------
   Each arc is a camera-facing ribbon: a white-hot core falling away into green, with a
   side fork. The jagged path re-rolls on a stepped beat (not every frame), so the bolt snaps between shapes like
   hand-drawn lightning instead of fizzing. */
const SEG = 10, FORK = 5;
const MAIN_W = 0.17, FORK_W = 0.1;
const GREEN = 0x38f070, HOT = new THREE.Color(0xd8ffe2).multiplyScalar(1.5), RED_HOT = new THREE.Color(0xffe0d8).multiplyScalar(1.5);   // Electric Judgement burns GREEN; a Sith's lightning red (jedi/sith.js)
let COLOR = GREEN, dark = false;
const mat = new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(COLOR) }, uCore: { value: HOT.clone() }, uOpacity: { value: 1 } },
  vertexShader: /* glsl */`
    attribute float across; varying float vA;
    void main(){ vA = across; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor, uCore; uniform float uOpacity; varying float vA;
    void main(){
      float a = abs(vA);
      float g = exp(-a * a * 7.0);
      gl_FragColor = vec4(mix(uColor, uCore, smoothstep(0.55, 0.95, g)), uOpacity * clamp(g * 1.35, 0.0, 1.0) * (1.0 - smoothstep(0.8, 1.0, a)));
    }`,
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
});
const judgeLines = [], WILD = 4, wild = [];   // wild: the bolts a stronger Force can't keep in hand, stabbing at the floor ahead (data/force-grand.js). Looks only
function makeRibbon(m0 = mat){
  const nv = (SEG + 1 + FORK + 1) * 2;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  const across = new Float32Array(nv);
  for (let i = 0; i < nv; i++) across[i] = i % 2 ? 1 : -1;
  geo.setAttribute('across', new THREE.BufferAttribute(across, 1));
  const idx = [];
  const strip = (start, n) => { for (let i = 0; i < n; i++){ const a = (start + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  strip(0, SEG); strip(SEG + 1, FORK);
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, m0);
  m.frustumCulled = false; m.visible = false; m.renderOrder = 2;
  m.userData = { pts: Array.from({ length: SEG + 1 + FORK + 1 }, () => new THREE.Vector3()), beat: -1 };
  scene.add(m);
  return m;
}
export function ensureJudgeLines(){
  if (judgeLines.length) return;
  for (let i = 0; i < WILD; i++) wild.push(makeRibbon());
  for (let i = 0; i < (CFG.abilities.judge.targets + 3) * 2; i++) judgeLines.push(makeRibbon());   // +3 for the Storm upgrade; x2 for a second hand when holstered
}
// build the ribbons and compile their shader before the first cast (called once from the menu's warm-up)
export function prewarmJudgeFX(){
  ensureJudgeLines();
  drawLife(new THREE.Vector3(), new THREE.Vector3(), 0); drawLife(null);   // (the drain's threads, on the same program)
  const ln = judgeLines[0];
  ln.visible = true;   // all-zero positions: nothing is drawn, but the program is built
  compileLive();
  ln.visible = false;
}
// a jagged path from the hand to `tgt`, with a fork split off part-way along and stabbing out to the side. r: how wildly it strays
function jagged(P, tgt, r){
  for (let s = 0; s <= SEG; s++){
    const k = s / SEG, j = s === 0 || s === SEG ? 0 : r;
    P[s].set(JHAND.x + (tgt.x - JHAND.x)*k + rand(-0.42, 0.42)*j,
             JHAND.y + (tgt.y - JHAND.y)*k + rand(-0.36, 0.36)*j,
             JHAND.z + (tgt.z - JHAND.z)*k + rand(-0.42, 0.42)*j);
  }
  const at = 3 + Math.floor(Math.random() * 4);
  P[SEG + 1].copy(P[at]);
  for (let s = 1; s <= FORK; s++){
    const prev = P[SEG + s];
    P[SEG + 1 + s].set(prev.x + (P[at + 1].x - P[at].x) * 0.7 + rand(-0.35, 0.35)*r, prev.y + rand(-0.3, 0.2)*r,
                       prev.z + (P[at + 1].z - P[at].z) * 0.7 + rand(-0.35, 0.35)*r);
  }
}
function drawBolt(ln, w){
  const pos = ln.geometry.attributes.position, P = ln.userData.pts;
  ribbon(pos, P, 0, SEG, MAIN_W * w);
  ribbon(pos, P, SEG + 1, FORK, FORK_W * w);
  pos.needsUpdate = true;
}
/* A LIFE ON ITS WAY OUT (a Sith's Drain: jedi/sith.js): red threads that leave `from` in a slow curl and close on the hand. from: null puts them away */
const lifeMat = mat.clone(), life = [], LIFE = 3, _lv = new THREE.Vector3();
lifeMat.uniforms.uColor.value.setHex(0xc4101f); lifeMat.uniforms.uCore.value.setRGB(1.5, 0.5, 0.42);
export function drawLife(from, hand, t){
  if (!from){ for (const l of life) l.visible = false; return; }
  while (life.length < LIFE) life.push(makeRibbon(lifeMat));
  _lv.set(from.z - hand.z, 0, hand.x - from.x).normalize();   // (sideways)
  life.forEach((l, i) => {
    const P = l.userData.pts, turn = i / LIFE * Math.PI * 2 + t * 5;
    for (let s = 0; s <= SEG; s++){
      const k = s / SEG, w = Math.sin(k * Math.PI) * (0.5 + 0.12 * Math.sin(t * 9 + i)), a = turn + k * 5;
      P[s].lerpVectors(from, hand, k).addScaledVector(_lv, Math.cos(a) * w); P[s].y += Math.sin(a) * w * 0.7;
    }
    for (let s = SEG + 1; s < P.length; s++) P[s].copy(P[SEG]);   // (no fork)
    l.visible = true; drawBolt(l, 0.75);
  });
}
/* THE STORM GETS AWAY FROM HIM: from Force Level 7 on, loose bolts stab at the floor ahead, one more of them each level.
   They hit nobody, and go wide of the foes he is burning, who stay readable. */
const _hit = new THREE.Vector3();
let wildBeat = -1;
function updateWild(active, beat, lv){
  const n = active ? Math.min(WILD, Math.max(0, lv - 6)) : 0, fresh = beat !== wildBeat;
  if (n && fresh){
    const aim = heroAim(), yaw = Math.atan2(aim.dir.x, aim.dir.z), pp = player.group.position;
    for (let i = 0; i < n; i++){
      if ((beat + i) % 2 && wild[i].visible) continue;   // (each holds its shape for two beats, by turns)
      const a = yaw + (i % 2 ? 1 : -1) * rand(0.35, 0.95), d = rand(2.5, 9), x = pp.x + Math.sin(a) * d, z = pp.z + Math.cos(a) * d, y = groundAt(x, z, pp.y + 0.6);
      if (pp.y - y > 6) { wild[i].visible = false; continue; }
      jagged(wild[i].userData.pts, _hit.set(x, y + 0.05, z), 1.5); wild[i].visible = true;
      inkSprite({ pos: _hit, shape: 'star', points: 6, sharp: 0.14, color: COLOR, size: [0.35, 0.8], life: 0.08, steps: 1, coreW: 0.4 });
      sparks(_hit, COLOR, 2, 6, { up: 0.8, life: 0.25, size: 0.32 });
    }
    if (beat % 3 === 0) flashLight(COLOR, 1.5 + 3 * grandOf(lv), 9, JHAND, 0.16);
  }
  if (fresh) wildBeat = beat;
  wild.forEach((ln, i) => { if (i >= n) ln.visible = false; else if (ln.visible) drawBolt(ln, 0.6); });
}
const JHAND = new THREE.Vector3(), _seg = new THREE.Vector3(), _toCam = new THREE.Vector3(), _side = new THREE.Vector3();
// write a camera-facing ribbon through pts[from .. from+n] into the position buffer
function ribbon(pos, pts, from, n, width){
  for (let i = 0; i <= n; i++){
    const p = pts[from + i];
    const a = pts[from + Math.max(0, i - 1)], b = pts[from + Math.min(n, i + 1)];
    _seg.subVectors(b, a);
    _toCam.subVectors(camera.position, p);
    _side.crossVectors(_seg, _toCam).normalize().multiplyScalar(width * (i === n ? 0.35 : 1));   // tapers to a point
    const v = (from + i) * 2;
    pos.setXYZ(v,     p.x - _side.x, p.y - _side.y, p.z - _side.z);
    pos.setXYZ(v + 1, p.x + _side.x, p.y + _side.y, p.z + _side.z);
  }
}
export function updateJudgeFX(){
  const active = player.judgeT > 0 && G.mode === 'play';
  if (active){ dark = player.judgeKind === 'lightning'; const c = dark ? SITH_RED : GREEN; if (c !== COLOR){ COLOR = c; mat.uniforms.uColor.value.setHex(c); mat.uniforms.uCore.value.copy(dark ? RED_HOT : HOT); } }
  const beat = Math.floor(G.gt / 0.055);   // the stepped re-roll
  const lv = active ? lookLevel() : 1, big = grandOf(lv);   // (thicker the stronger he is)
  for (let i = 0; i < judgeLines.length; i++){
    const ln = judgeLines[i];
    // saber holstered: both palms throw it (line pairs share a target, left then right); otherwise the off-hand alone
    const two = player.holstered && !isGunner(), right = two && (i & 1) === 1;
    const tgt = active ? player.judgeTargets[two ? i >> 1 : i] : null;
    if (!tgt || (!two && i >= judgeLines.length / 2)){ ln.visible = false; continue; }
    ln.visible = true;
    const arm = right ? player.rig.armR : player.rig.armL;
    arm.el.updateWorldMatrix(true, false);
    JHAND.set(0, -0.33, 0);
    arm.el.localToWorld(JHAND);
    const u = ln.userData, P = u.pts;
    if (u.beat !== beat){
      u.beat = beat;
      jagged(P, tgt, dark ? 0.85 : 1);
      // a cel crackle where it bites
      if (!right) inkSprite({ pos: tgt, shape: 'star', points: 5, sharp: 0.12, color: COLOR, size: [0.7, 1.1 + 0.7 * big], life: 0.07, steps: 1, coreW: 0.4 });
      if (i < 2) inkSprite({ pos: JHAND, shape: 'star', points: 6, sharp: 0.15, color: COLOR, size: [0.5, 0.7], life: 0.06, steps: 1, coreW: 0.45 });
    } else P[0].copy(JHAND);   // keep the root in the palm between re-rolls
    drawBolt(ln, (dark ? 1.05 : 1) + 0.25 * big);
  }
  updateWild(active, beat, lv);
}
