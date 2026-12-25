// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK ON THE FIELD: the boy the Mandalorian's story is about, wherever a mission has him beside you (his words and numbers:
// data/rook.js; what a mission asks of him: game/finding.js). His body is the cast's (game/cast.js, data/cast.js), but he
// moves the way he is: he runs flat out and waits for you, looks up at you to talk, kicks his legs when he sits, bangs on
// whatever is nearest to make a point.
//
//   rookAt(x, z, yaw, { y, pose })   he is there now · rookGo(x, z, …) he gets himself there (up onto something at y, too)
//   rookPose(pose)     stand · still · sit · tall · proud   ·   rookPoint(at) his arm out at something   ·   rookCheer()
//   rookLook(at)       his eyes on that, and not on you   ·   rookReach({ L, R, lean, nod, up }) his hands to points of their
//                      own, and how far he leans, nods and gets up on his toes to do it (every frame it moves; null: his again)
//   rookWear(on)       the bucket goes on (he puts it on himself), or comes off · rookWear(true, true, 'helm') the
//                      Magistrate's: a helmet he was given and never asked for (world/small-helm.js)
//   rookHeld({ x, y, z, yaw, pitch })   somebody has him: his hips are there, tipped over by pitch, kicking (every frame,
//                      while they do; null puts him down)   ·   rookGrip(at) both his hands on something there: a line
//   knock(on, pos)     THREE KNOCKS, on a 'hull', a 'tin' bucket or a 'helm'   ·   rookBang() he does it, beside him ·
//                      rookRap() he does it, on what he has on his head · rookGlad(k) how glad he looks (0..1)
//   rookUnseen(on)     nobody sees him: the lens is where his eyes are
//   rookSays(on)       he is the one talking (a scene's words don't come over the comms: he moves for those by himself)
//   arrowMark(size)    the arrow he draws on everything: on his bucket, and over whoever he is calling
//   tallyMark(size)    three strokes of chalk, that light with his three knocks
//
// It all runs on every screen. The host moves him; a co-op guest is sent where he is and what he is doing (rookSnap).

import * as THREE from 'three';
import { scene, camera, MARKS } from '../engine/renderer.js';
import { G } from '../state.js';
import { V3, clamp } from '../utils.js';
import { nearHero } from './objectives.js';
import { makeFigure, dropFigure } from './cast.js';
import { MIRROR } from '../player/model/rig.js';
import { stepCloth } from '../player/model/cloth.js';
import { solveArm } from '../player/anim/ik.js';
import { blink, express, gripHands } from '../player/model/life.js';
import { navRoute } from '../enemies/nav.js';
import { groundAt } from '../world/collision.js';
import { toonUnique, inkify } from '../world/ink.js';
import { smallHelm } from '../world/small-helm.js';
import { puff } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';
import { knockSound } from '../audio/knock.js';
import { commsSpeaker } from './story.js';
import { hear } from './hear.js';
import { stepActing, actOff, actOn, restAs } from '../player/anim/acting.js';
import { ROOK, KNOCK, ROOK_MOVE as MOVE, CALL } from '../data/rook.js';

const FRESH = () => ({ F: null, x: 0, z: 0, y: 0, yaw: 0, want: null, route: null, end: null, hop: null, gait: 0, v: 0, pose: 'stand', w: { stand: 1 }, arm: {}, t: 0, ph: 0, point: null, cheer: 0, cheers: 0, hops: [], up: null, hold: false,
                       bang: null, bangs: 0, rap: null, rapK: 0, rapL: false, glad: 0, says: false, wear: false, hatIs: 'bucket', hat: null, hatT: 0, net: null, hipY: 0, head: [0, 0], held: null, grip: null, hands: null, eye: null, reach: null, reachK: 0, unseen: false });
const R = FRESH(), POSES = ['stand', 'sit', 'tall', 'proud', 'held', 'still'];
export const rook = () => R.F ? R : null;
export const rookPos = () => R.F ? R.F.g.position : null;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- THREE KNOCKS ---------- */
const ripples = [], RING = new THREE.RingGeometry(0.9, 1, 40);
let set = null;   // the set of three being knocked: { on, pos, k, n, t, show, size }
// show: rings spread from it that can be seen through the wall it is behind (for whoever has the sound off)
export function knock(on, pos, opts = {}){ set = { on, pos: { x: pos.x, y: pos.y, z: pos.z }, k: opts.k ?? 1, n: 0, t: 0, show: opts.show !== false, size: opts.size || (on === 'hull' ? 1.2 : 0.7) }; }
/* THE HAND THAT KNOCKS, on whoever's arm: how far the knuckles are off what they are knocking on (0: on it) t s after they
   start. The first of the three lands at LAND, which is when to call knock(); the last at TAPS */
export const LAND = 0.17, TAPS = LAND + KNOCK.gap * (KNOCK.n - 1);
export function knuckles(t){ if (t < LAND) return 1 - t / LAND; if (t > TAPS) return 0; const u = (t - LAND) / KNOCK.gap % 1; return Math.sin(u * Math.PI) ** 0.8; }
// one ring spreading from a sound, seen through whatever is in front of it
export function ripple(pos, size, k = 1){
  const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: KNOCK.color, transparent: true, opacity: 0.9 * k, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide }));
  m.position.set(pos.x, pos.y, pos.z); m.renderOrder = 996; m.userData.noBake = true; m.scale.setScalar(0.1);
  scene.add(m); ripples.push({ m, t: 0, big: size, k });
}
export function stepKnocks(dt){
  if (set && (set.t -= dt) <= 0){
    knockSound(set.on, V3(set.pos.x, set.pos.y, set.pos.z), set.k, set.n);
    if (set.show) ripple(set.pos, set.size);
    set.t = KNOCK.gap; if (++set.n >= KNOCK.n) set = null;
  }
  for (let i = ripples.length - 1; i >= 0; i--){
    const q = ripples[i]; q.t += dt; const u = Math.min(1, q.t / 0.7);
    q.m.scale.setScalar(0.12 * Math.min(1, q.big) + q.big * (1 - (1 - u) ** 2)); q.m.material.opacity = 0.9 * q.k * (1 - u); q.m.quaternion.copy(camera.quaternion);
    if (u >= 1){ scene.remove(q.m); q.m.material.dispose(); ripples.splice(i, 1); }
  }
}
export function clearKnocks(){ for (const q of ripples){ scene.remove(q.m); q.m.material.dispose(); } ripples.length = 0; set = null; }

/* ---------- WHAT HE DRAWS: one crooked arrow, always the same one ---------- */
// pointing down, a unit high, drawn in one go by somebody in a hurry
export const ARROW_LINE = [[-0.09, 0.98], [0.13, 1.0], [0.1, 0.62], [0.12, 0.42], [0.4, 0.5], [0.3, 0.3], [0.03, 0], [-0.24, 0.34], [-0.36, 0.52], [-0.11, 0.42], [-0.14, 0.7]];
const ARROW = new THREE.ShapeGeometry(new THREE.Shape(ARROW_LINE.map(p => new THREE.Vector2(...p))));
// (for cutting it into something: grow is a rim round it, in shares of its height)
export const arrowShape = (grow = 0) => grow ? ARROW.clone().translate(0, -0.5, 0).scale(1 + grow * 1.6, 1 + grow, 1).translate(0, 0.5, 0) : ARROW.clone();
const ARROW_INK = ARROW.clone().translate(0, -0.5, 0).scale(1.3, 1.14, 1).translate(0, 0.5, -0.004);
// the arrow over somebody's head: seen through everything, never quite still
export function arrowMark(size = 1){
  const m = new THREE.Mesh(ARROW, new THREE.MeshBasicMaterial({ color: CALL.color, toneMapped: false, depthTest: false, transparent: true, side: THREE.DoubleSide })), rim = new THREE.Mesh(ARROW_INK, new THREE.MeshBasicMaterial({ color: 0x120c08, depthTest: false, transparent: true, side: THREE.DoubleSide }));
  rim.renderOrder = 997; m.renderOrder = 998; m.add(rim); m.scale.setScalar(size); m.userData.noBake = true; m.userData.size = size;
  m.layers.set(MARKS); rim.layers.set(MARKS);
  return m;
}
export function stepArrow(m, x, y, z, k = 1){
  const t = G.gt, j = Math.floor(t * 7);   // (redrawn a few times a second, a little differently each time)
  m.position.set(x, y + Math.abs(Math.sin(t * 5)) * 0.22, z); m.quaternion.copy(camera.quaternion); m.rotateZ(Math.sin(j * 12.9) * 0.09);
  m.scale.setScalar(m.userData.size * k * (1 + Math.sin(j * 7.7) * 0.05));
}

// THREE STROKES of the same chalk, over somebody's head: one lights at each of his knocks, and after the third comes the arrow
// (so a player with the sound off, or their back to him, counts along with him). They stand in for the arrow, the same height up
const STROKES = [[[-0.07, 0.02], [0.05, 0], [0.09, 0.86], [-0.02, 0.92]], [[-0.05, -0.04], [0.07, 0.01], [0.04, 0.9], [-0.08, 0.87]], [[-0.08, 0.03], [0.04, -0.03], [0.1, 0.9], [0.0, 0.95]]]
  .map(q => new THREE.ShapeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(...p)))));
export function tallyMark(size = 1){
  const g = new THREE.Group(), mat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, toneMapped: false, depthTest: false, transparent: true, side: THREE.DoubleSide });
  STROKES.forEach((geo, i) => {
    const q = new THREE.Group(), rim = new THREE.Mesh(geo.clone().translate(0, -0.45, 0).scale(2.0, 1.16, 1).translate(0, 0.45, -0.004), mat(0x120c08, 0.85)), m = new THREE.Mesh(geo, mat(CALL.color));
    rim.renderOrder = 997; m.renderOrder = 998; q.add(rim, m); q.position.x = (i - 1) * 0.46; q.userData.m = m; g.add(q);
  });
  g.traverse(o => { o.layers.set(MARKS); o.userData.noBake = true; }); g.userData.size = size; g.scale.setScalar(size);
  return g;
}
// n: how many have been knocked (the last of them still landing: at, 0..1) · k: how much of it is there
export function stepTally(g, x, y, z, n, at, k = 1){
  const j = Math.floor(G.gt * 7);
  g.position.set(x, y, z); g.quaternion.copy(camera.quaternion); g.scale.setScalar(g.userData.size * k);
  g.children.forEach((q, i) => { const on = i < n, new_ = on && i === n - 1 ? 1 - clamp(at, 0, 1) : 0; q.userData.m.visible = on; q.rotation.z = -0.06 + Math.sin((j + i * 3) * 12.9) * 0.05; q.scale.setScalar(1 + new_ * 0.9); });
}

/* ---------- THE BUCKET: a fire bucket with two holes in it ---------- */
// built round his head joint (its mouth down, its holes to the front), so it sits on him, on a hero's belt or on the ground
export function bucketMesh(){
  const g = new THREE.Group(), red = toonUnique(0xa2442f), old = toonUnique(0x7c3222), dark = new THREE.MeshBasicMaterial({ color: 0x14080a, side: THREE.DoubleSide }), chalk = new THREE.MeshBasicMaterial({ color: 0xf2e9d6, side: THREE.DoubleSide }), wire = toonUnique(0x8b9098);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.215, 0.36, 20, 1, true), red), lid = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.02, 20), red), inside = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.208, 0.352, 20, 1, true), dark);
  lid.position.y = 0.18; inside.material.side = THREE.BackSide; g.add(wall, lid, inside);
  // its rims (bare metal where the paint has gone from them), the lugs its wire runs through, and what the years did to it
  for (const [y, r, m] of [[-0.172, 0.219, wire], [-0.06, 0.204, red], [0.168, 0.172, wire]]){ const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 6, 24).rotateX(Math.PI / 2), m); t.position.y = y; g.add(t); }
  for (const s of [-1, 1]){ const q = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.05, 0.052), wire); q.position.set(s * 0.216, -0.138, 0); g.add(q); }
  for (const [a, y, w, h, t] of [[0.62, -0.115, 0.05, 0.011, 0.5], [0.74, -0.1, 0.03, 0.008, 0.62], [-0.78, 0.07, 0.044, 0.01, -0.34], [2.3, 0.02, 0.07, 0.03, 0.2], [-2.1, -0.11, 0.09, 0.034, -0.1], [3.4, 0.11, 0.05, 0.022, 0.4], [-1.35, -0.02, 0.03, 0.05, 0.3]]){
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), Math.abs(a) < 1 ? wire : old), R0 = 0.1938 - y * 0.139; q.position.set(Math.sin(a) * R0, y, Math.cos(a) * R0); q.rotation.set(-0.138, a, t, 'YXZ'); g.add(q);
  }
  // the two holes, not level and not the same size
  for (const [x, y, r] of [[-0.066, -0.02, 0.036], [0.066, -0.006, 0.031]]){ const q = new THREE.Mesh(new THREE.CircleGeometry(r, 14), new THREE.MeshBasicMaterial({ color: 0x0a0608 })), a = Math.asin(x / 0.19), R0 = 0.1935 - y * 0.139;
    q.position.set(Math.sin(a) * R0, y, Math.cos(a) * R0); q.rotation.set(-0.138, a, 0, 'YXZ'); g.add(q); }
  // his arrow on the brow, in chalk, and the handle for a strap
  const a = new THREE.Mesh(ARROW, chalk); a.scale.set(0.12, 0.115, 1); a.position.set(-0.012, 0.028, 0.1941); a.rotation.set(-0.138, 0, 0.12); g.add(a);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.0075, 5, 22, Math.PI), wire); h.rotation.set(0.35, 0, Math.PI); h.position.y = -0.165; g.add(h);
  inkify(wall, 0.012);
  g.traverse(o => { if (o.isMesh){ o.castShadow = true; o.userData.noBake = true; } });
  return g;
}

/* ---------- HIS OWN: the helmet he gets in the end ---------- */
export function ownHelm(){
  const g = smallHelm({ color: 0xa2442f, trim: 0xb9c6d2 }), a = new THREE.Mesh(ARROW, new THREE.MeshBasicMaterial({ color: 0xf2e9d6, side: THREE.DoubleSide }));
  a.scale.set(0.115, 0.11, 1); a.position.set(-0.01, 0.088, 0.211); a.rotation.set(-0.26, 0, 0.12); a.userData.noBake = true; g.add(a); return g;
}

/* ---------- his body ----------
   A pose is how far each joint turns (radians, and `y`: his hips up or down, m). The rig's signs: an arm goes forward and a
   leg lifts as its x goes below 0, a knee bends above it, and z takes a left arm or leg out from him below 0, a right one above */
const REST = { y: 0, lean: 0.02, twist: 0, roll: 0, chest: 0, nod: 0, aL: 0.04, aLy: 0.05, aLz: -0.07, eL: -0.3, aR: 0.02, aRy: -0.06, aRz: 0.07, eR: -0.32, lL: 0.03, lLz: -0.06, kL: 0.07, fL: 0, lR: -0.02, lRz: 0.08, kR: 0.07, fR: 0 };
const BODY = {
  // he can't stand still: his weight goes from foot to foot, and now and then he is up on his toes
  stand(t){ const s = Math.sin(t * 1.1), up = clamp((Math.sin(t * 0.61) - 0.8) / 0.2, 0, 1), b = Math.abs(Math.sin(t * 8.5)) * up;
    return { y: b * 0.06, roll: s * 0.05, chest: Math.sin(t * 2) * 0.02, aL: 0.05 + s * 0.1, aLz: -0.08 - up * 0.3, eL: -0.35 - up * 0.3, aR: 0.02 - s * 0.1, aRz: 0.08 + up * 0.3, eR: -0.35 - up * 0.3, kL: 0.07 + Math.max(0, s) * 0.16, kR: 0.07 + Math.max(0, -s) * 0.16, fL: b * 0.4, fR: b * 0.4 }; },
  walk(t, ph){ const a = Math.sin(ph), c = Math.cos(ph); return { y: Math.abs(c) * 0.03 - 0.015, lean: 0.06, twist: a * 0.08, aL: a * 0.42, aR: -a * 0.42, eL: -0.4, eR: -0.4, lL: -a * 0.52, lR: a * 0.52, kL: 0.12 + Math.max(0, c) * 0.75, kR: 0.12 + Math.max(0, -c) * 0.75 }; },
  // flat out: all elbows
  run(t, ph){ const a = Math.sin(ph), c = Math.cos(ph); return { y: Math.abs(c) * 0.09 - 0.05, lean: 0.27, twist: a * 0.2, chest: 0.04, nod: -0.2, aL: a * 1.05 - 0.15, aLz: -0.3, eL: -1.55, aR: -a * 1.05 - 0.15, aRz: 0.3, eR: -1.55, lL: -a * 1.0 - 0.15, lR: a * 1.0 - 0.15, kL: 0.3 + Math.max(0, c) * 1.35, kR: 0.3 + Math.max(0, -c) * 1.35 }; },
  // through the air, or scrambling up onto something
  air(t){ const a = Math.sin(t * 15); return { lean: 0.12, aL: -2.1 + a * 0.35, aLz: -0.25, eL: -0.6, aR: -2.1 - a * 0.35, aRz: 0.25, eR: -0.6, lL: -0.8 - a * 0.4, lR: -0.8 + a * 0.4, kL: 1.1, kR: 1.1 }; },
  // on an edge, his legs over it and going
  sit(t){ const a = Math.sin(t * 3.3), b = Math.sin(t * 3.3 + 2.4); return { lean: 0.05, chest: 0.05 + Math.sin(t * 2) * 0.015, roll: Math.sin(t * 0.9) * 0.03, aL: 0.51, aLy: 0.42, aLz: -0.33, eL: -1.06, aR: 0.51, aRy: -0.42, aRz: 0.33, eR: -1.06, lL: -1.46, lLz: -0.1, kL: 1.32 + a * 0.34, lR: -1.46, lRz: 0.12, kR: 1.32 + b * 0.34, fL: 0.2, fR: 0.2 }; },
  // against his plate, as tall as he goes
  tall(t){ return { y: 0.045, lean: -0.05, chest: -0.1 + Math.sin(t * 2) * 0.01, nod: -0.1, aL: 0.03, aLz: -0.03, eL: -0.04, aR: 0.03, aRz: 0.03, eR: -0.04, lL: 0, lLz: -0.02, kL: 0, lR: 0, lRz: 0.02, kR: 0, fL: 0.4, fR: 0.4 }; },
  // over somebody's shoulder, face down, and having none of it: his back arched to see where you are, both arms out for you
  held(t){ const a = Math.sin(t * 9.5), b = Math.sin(t * 9.5 + 2.2), c = Math.sin(t * 5.1); return { lean: -0.3, twist: c * 0.12, chest: -0.32, nod: -0.62, aL: -2.35 + b * 0.22, aLy: 0.1, aLz: 0.16 + a * 0.12, eL: -0.3 - Math.max(0, a) * 0.4, aR: -2.5 - a * 0.22, aRy: -0.1, aRz: -0.16 - b * 0.12, eR: -0.25 - Math.max(0, b) * 0.4, lL: -1.05 + a * 0.3, lLz: -0.08, kL: 0.95 - a * 0.55, lR: -1.05 + b * 0.3, lRz: 0.08, kR: 0.95 - b * 0.55, fL: 0.4, fR: 0.4 }; },
  // the loudest boy in the galaxy, not moving
  still(t){ return { chest: Math.sin(t * 1.7) * 0.014, nod: 0.03, aL: 0.02, aLz: -0.05, eL: -0.14, aR: 0.02, aRz: 0.05, eR: -0.14, lL: 0, lLz: -0.05, kL: 0.02, lR: 0, lRz: 0.05, kR: 0.02 }; },
  // his hands on his hips, his chin up, and whatever is on his head on it
  proud(t){ return { lean: -0.04, chest: -0.09 + Math.sin(t * 2) * 0.012, nod: -0.05, aL: 0.81, aLy: 0.75, aLz: -0.5, eL: -1.48, aR: 0.81, aRy: -0.75, aRz: 0.5, eR: -1.48, lL: 0.02, lLz: -0.17, kL: 0.03, lR: 0.02, lRz: 0.17, kR: 0.03 }; },
};
const ARMS = {
  point: () => ({ aR: -1.5, aRy: 0, aRz: -0.05, eR: -0.06, chest: 0.08, lean: 0.12 }),
  bang: (k) => ({ aR: 0.75 - k * 1.5, aRy: -0.1, aRz: 0.42, eR: -1.5 + k * 0.5 }),   // k: 1, the fist is up · 0, it lands
  cheer: (k, t) => ({ aL: -2.75 + Math.sin(t * 13) * 0.2, aLz: -0.42, eL: -0.35, aR: -2.75 - Math.sin(t * 13) * 0.2, aRz: 0.42, eR: -0.35, chest: -0.12 }),   // (an arm over his head splays the other way round)
  hat: (k) => ({ aL: -0.5 - 2.0 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) + clamp((k - 0.78) / 0.22, 0, 1) * 1.5, aLy: 0.5, aLz: 0.1, eL: -1.5 + 0.35 * k, aR: -0.5 - 2.0 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) + clamp((k - 0.78) / 0.22, 0, 1) * 1.5, aRy: -0.5, aRz: -0.1, eR: -1.5 + 0.35 * k }),
};
const HAT = 1.5;   // s it takes him to put it on
const V = {};
function pose(dt, talk){
  const T = R.F.target, J = T.rig; actOff(J);
  const t = (R.t += dt), fast = clamp((R.v - 1.2) / 4, 0, 1), moving = R.v > 0.4;
  R.ph += dt * (4.5 + R.v * 1.25);
  const base = R.held ? 'held' : R.hop ? 'air' : moving ? (fast > 0.5 ? 'run' : 'walk') : R.pose;
  let sum = 0;
  for (const k in BODY){ const w = R.w[k] || 0, to = k === base ? 1 : 0; R.w[k] = w + (to - w) * Math.min(1, dt * (R.hop || R.held ? 16 : 9)); if (R.w[k] < 0.004) R.w[k] = 0; sum += R.w[k]; }
  for (const j in REST) V[j] = 0;
  for (const k in BODY) if (R.w[k]){ const P = BODY[k](t, R.ph), w = R.w[k] / sum; for (const j in REST) V[j] += (P[j] ?? REST[j]) * w; }
  // his arms, over the top of it
  const on = { point: R.point ? 1 : 0, bang: R.bang ? 1 : 0, cheer: R.cheer > 0 ? 1 : 0, hat: R.hatT > 0 ? 1 : 0 };
  const how = { point: 0, bang: R.bang ? R.bang.k : 0, cheer: 0, hat: 1 - R.hatT / HAT };
  for (const k in ARMS){ const w = R.arm[k] = (R.arm[k] || 0) + (on[k] - (R.arm[k] || 0)) * Math.min(1, dt * 14); if (w < 0.01) continue; const P = ARMS[k](how[k], t); for (const j in P) V[j] += (P[j] - V[j]) * w; }
  if (R.cheer > 0 && base !== 'sit') V.y += Math.abs(Math.sin(t * 9)) * 0.2;
  if (talk && !R.point && !R.bang && !R.reach && base !== 'tall' && base !== 'still' && !R.held){ const b = Math.sin(t * 6.3); V.aR += -0.35 + b * 0.22; V.eR -= 0.5 - b * 0.2; V.nod += Math.sin(t * 7) * 0.05; }   // (he talks with his hands)
  // his eyes: up at you, or on what he is pointing at. The head goes first, his shoulders after it
  const p = R.F.g.position, to = R.point || R.eye || nearHero(p.x, p.z).pos, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), off = d < 0.4 ? 0 : wrap(Math.atan2(dx, dz) - R.yaw);
  const see = Math.abs(off) < 2.2 && !(moving && fast > 0.5) ? clamp(off, -1.35, 1.35) : 0, up = d < 0.4 || R.held ? 0 : clamp(Math.atan2((to.y || 0) + (R.point ? 1.3 : R.eye ? 0 : 2.35) - (p.y + 1.45), Math.max(R.eye ? 0.4 : 1.2, d)), -0.7, 0.75);
  R.head[0] += (see - R.head[0]) * Math.min(1, dt * 7); R.head[1] += ((see ? up : 0) - R.head[1]) * Math.min(1, dt * 7);
  const rk = R.reachK = clamp(R.reachK + (R.reach ? dt * 5 : -dt * 4), 0, 1), RQ = R.reach || R.lastReach; if (rk > 0 && RQ){ R.lastReach = RQ; const s = rk * rk * (3 - 2 * rk); V.lean += (RQ.lean || 0) * s; V.nod += (RQ.nod || 0) * s; V.y += (RQ.up || 0) * s; V.fL += (RQ.up || 0) * 5 * s; V.fR += (RQ.up || 0) * 5 * s; }
  J.hips.position.y = R.hipY + V.y; J.hips.rotation.z = V.roll * 0.6;
  J.torso.rotation.set(V.lean, V.twist + R.head[0] * (R.point && base === 'sit' ? 0.6 : 0.22), -V.roll);
  J.chest.rotation.set(V.chest, 0, 0);
  J.head.rotation.set(V.nod - R.head[1] * 0.75, R.head[0] * 0.66 * MIRROR, Math.sin(t * 0.8) * 0.05);
  J.armL.sh.rotation.set(V.aL, V.aLy, V.aLz); J.armL.el.rotation.set(V.eL, 0, 0); J.armR.sh.rotation.set(V.aR, V.aRy, V.aRz); J.armR.el.rotation.set(V.eR, 0, 0);
  J.legL.hip.rotation.set(V.lL, 0, V.lLz); J.legL.knee.rotation.set(V.kL, 0, 0); J.legR.hip.rotation.set(V.lR, 0, V.lRz); J.legR.knee.rotation.set(V.kR, 0, 0);
  if (J.legL.ank) J.legL.ank.rotation.x = V.fL; if (J.legR.ank) J.legR.ank.rotation.x = V.fR;
  // the line that is up, said or heard, on his face and in how he holds his head (his own arms do his talking)
  hear(T, ROOK); restAs(T, R.held ? 'afraid' : R.glad ? 'warm' : null, R.held ? 1 : R.glad);
  if (T.acting){ stepActing(T, dt); actOn(J, T, { helmet: R.wear, held: R.held || R.grip || R.reach ? 1 : 0 }); }
  R.rapK = clamp(R.rapK + (R.rap ? dt * 8 : -dt * 5), 0, 1); if (R.rapK > 0) rap(J, R.rapK);
  const g = R.gripK = clamp((R.gripK || 0) + (R.grip ? dt * 9 : -dt * 7), 0, 1), gr = R.gripR = clamp((R.gripR || 0) + (R.grip && !R.grip.one ? dt * 9 : -dt * 5), 0, 1); if (g > 0) grip(J, g, gr);
  if (rk > 0 && RQ) reach(J, RQ, rk * rk * (3 - 2 * rk));
  blink(T, dt); express(T, dt, { talk, effort: R.held ? (R.grip ? 1 : 0.8) : R.bang || R.cheer > 0 ? 0.7 : 0, hurt: R.glad * 0.5 });   // (his brows up)
  if (R.reach && R.reach.open) gripHands(T, dt, { L: R.reach.open, R: R.reach.open }); else gripHands(T, dt, { L: g > 0.5 || R.rapL && R.rapK > 0.3 ? 1 : R.held ? 0.05 : R.pose === 'proud' || on.hat ? 0.6 : 0.3, R: gr > 0.5 || R.bang || !R.rapL && R.rapK > 0.3 ? 1 : R.held ? 0.05 : R.point ? 0.15 : 0.35 });
  stepCloth(T, dt, p.y + 0.02, camera);
}

// both hands closed on something in the world, one behind the other along it (dir: the way it runs, from him)
const _t = new THREE.Vector3(), _pole = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function grip(J, kL, kR){
  const A = R.grip || R.lastGrip; if (!A) return; R.lastGrip = A;
  J.chest.updateWorldMatrix(true, false);
  [[J.armL, 0.16, -1, kL], [J.armR, 0, 1, kR]].forEach(([arm, back, side, k]) => {
    if (!(k > 0)) return;
    _qa.copy(arm.sh.quaternion); _qb.copy(arm.el.quaternion);
    J.chest.worldToLocal(_t.copy(A.at).addScaledVector(A.dir, -back)); solveArm(arm, _t, _pole.set(side * 0.9, -0.5, 0.2));
    arm.sh.quaternion.slerpQuaternions(_qa, arm.sh.quaternion.clone(), k); arm.el.quaternion.slerpQuaternions(_qb, arm.el.quaternion.clone(), k);
  });
}
// each hand to a point of its own
function reach(J, A, k){
  J.chest.updateWorldMatrix(true, false);
  [[J.armL, A.L, -1], [J.armR, A.R, 1]].forEach(([arm, at, side]) => {
    if (!at) return; _qa.copy(arm.sh.quaternion); _qb.copy(arm.el.quaternion);
    solveArm(arm, J.chest.worldToLocal(_t.copy(at)), _pole.set(side * 0.9, A.high ? 0.35 : -0.5, 0.2));
    arm.sh.quaternion.slerpQuaternions(_qa, arm.sh.quaternion.clone(), k); arm.el.quaternion.slerpQuaternions(_qb, arm.el.quaternion.clone(), k);
  });
}
// his fist on the side of his own head: out from it between knocks, on it at each
function rap(J, w){
  const h = J.head, s = h.scale.x, out = R.rap ? R.rap.k : 0.6, side = R.rapL ? -1 : 1, A = R.rapL ? J.armL : J.armR;
  _qa.copy(A.sh.quaternion); _qb.copy(A.el.quaternion);
  solveArm(A, _t.set(h.position.x + side * (0.21 * HATS[R.hatIs].fits + 0.065 + out * 0.19) * s, h.position.y + (0.16 + out * 0.04) * s, h.position.z + 0.06 * s), _pole.set(side * 0.9, -0.25, 0.3));
  A.sh.quaternion.slerpQuaternions(_qa, A.sh.quaternion.clone(), w); A.el.quaternion.slerpQuaternions(_qb, A.el.quaternion.clone(), w);
}
// where his hands are (for whatever they have hold of)
export function rookHands(out){ if (!R.F) return null; const J = R.F.target.rig; J.armR.wr.getWorldPosition(out); return out; }
export function rookGrip(at, dir, one = false){ R.grip = at ? { at, dir, one } : null; }   // (one: only his left has it. The other is out for you)

/* ---------- where he is ---------- */
function make(x, z, yaw){
  const F = makeFigure(ROOK, x, z, yaw);
  if (!F) return;
  Object.assign(R, FRESH(), { F, x, z, yaw, y: F.g.position.y, hipY: F.target.rig.hips.position.y });
  F.g.userData.noBake = true;
}
export function rookAt(x, z, yaw = 0, o = {}){
  if (!R.F) make(x, z, yaw);
  if (!R.F) return;
  Object.assign(R, { x, z, yaw, y: o.y ?? groundAt(x, z, 3), route: null, end: null, hop: null, hops: [], up: o.y != null ? (o.up || []).map(q => q.slice()) : null, v: 0, want: null, pose: o.pose || 'stand' });
  R.w = { [R.pose]: 1 };
  R.F.g.position.set(R.x, sat(R.y), R.z); R.F.g.rotation.y = R.yaw;
}
// he gets himself there. pace: 'walk' (with you) · 'run' · 'haul' · o.pose, o.yaw: once he's there
// o.y: it is up on something, and o.up is how he climbs it: each [x, z, y] he hops to on the way (he comes down the same way)
export function rookGo(x, z, o = {}){
  if (!R.F) return rookAt(x, z, o.yaw, o);
  const climb = o.y != null ? [...(o.up || []), [x, z, o.y]] : null, foot = climb ? climb[0] : [x, z];
  const down = R.up ? R.up.slice().reverse() : [], from = down.at(-1) || [R.x, R.z];
  R.hops = R.up ? [...down, off(from, foot)] : [];   // (down off whatever he was up on)
  R.route = navRoute(from[0], from[1], foot[0], foot[1]) || [[foot[0], foot[1]]];
  R.end = { x, z, foot, climb, yaw: o.yaw ?? null, pose: o.pose || 'stand', pace: o.pace || 'run' };
  R.up = null; R.pose = 'stand'; R.point = null; R.want = null;
}
// off the last of the steps, onto the ground a stride toward where he's going
const off = (q, to) => { const dx = to[0] - q[0], dz = to[1] - q[1], l = Math.hypot(dx, dz) || 1; return [q[0] + dx / l * 1.7, q[1] + dz / l * 1.7, null]; };
function leap([x, z, y], last){ const y1 = y ?? groundAt(x, z, 1.2); R.hop = { x0: R.x, z0: R.z, y0: R.y, x, z, y: y1, last, t: 0, dur: 0.4 + Math.abs(y1 - R.y) * 0.1, h: 0.3 + Math.max(0, y1 - R.y) * 0.1 }; SFX.dash(); }
export const rookThere = () => !!R.F && !R.end && !R.hop;
export function rookLeft(){   // m he still has to go
  if (!R.F || !R.end) return 0;
  let d = 0, x = R.x, z = R.z; for (const [a, b] of R.route || []){ d += Math.hypot(a - x, b - z); x = a; z = b; } return d + Math.hypot(R.end.foot[0] - x, R.end.foot[1] - z);
}
export function rookPose(p){ if (R.F) R.pose = p; }
export function rookPoint(at){ R.point = at || null; }
export function rookLook(at){ R.eye = at || null; }
export function rookReach(q){ R.reach = q || null; }
// what is on his head, where it is and how it sits in the world: { p, q, s }, or null
export function rookHat(out){ if (!R.F || !R.hat || R.hatT > 0) return null; R.hat.updateWorldMatrix(true, false); R.hat.matrixWorld.decompose(out.p, out.q, out.s); return out; }
export function rookCheer(s = 1.3){ R.cheer = s; R.cheers++; }
export function rookFace(yaw){ R.want = yaw; }
export function rookWear(on, now = false, what = 'bucket'){
  if (!R.F || R.wear === on && (!on || R.hatIs === what)) return;
  if (R.hat && (!on || R.hatIs !== what)){ R.hat.removeFromParent(); R.hat = null; R.hatT = 0; }
  R.wear = on; R.hatIs = what;
  if (on){ R.hat = R.hat || HATS[what].make(); R.hatT = now ? 0 : HAT; if (now) wear(); else { scene.add(R.hat); R.hat.visible = true; } }
}
// (three knocks of his own, on whatever is beside him: his fist comes down on each)
export function rookBang(on = 'hull'){ if (!R.F) return; const p = R.F.g.position, s = R.yaw; R.bangs++; R.bang = { t: 0, k: 1 }; knock(on, { x: p.x - Math.cos(s) * 0.4, y: R.y + 0.1, z: p.z + Math.sin(s) * 0.4 }, { show: true }); }
// (the same three, on what he has on his head: from as far off as he is, it has to be steel to be heard. size: how big the rings off it are · left: with his other hand)
export function rookRap(size = 0.7, k = 1, left = false){ if (!R.F) return; const p = R.F.g.position; R.rap = { t: 0, k: 0 }; R.rapL = left; knock(R.wear && R.hatIs === 'bucket' ? 'tin' : 'helm', { x: p.x, y: R.y + 1.75, z: p.z }, { size, k }); }
export function rookSays(on){ R.says = !!on; }
export function rookGlad(k){ R.glad = k || 0; }
// what goes on his head: how big it is on him, how far up his head joint it sits, and how straight he has it
// (`mine`: the one that is his. The red of his bucket, its brow and cheeks the Magistrate's own steel, and his arrow: data/homecoming.js)
const HATS = { mine: { make: () => ownHelm(), fits: 1.16, y: 0.12, tip: [0.02, 0, 0] }, bucket: { make: () => bucketMesh(), fits: 1.2, y: 0.13, tip: [0.05, 0.08, 0.06] }, helm: { make: () => smallHelm(), fits: 1.16, y: 0.12, tip: [0.03, 0, 0] } };
const wear = () => { const h = R.F.target.rig.head, w = HATS[R.hatIs]; h.add(R.hat); R.hat.position.set(0, w.y, 0); R.hat.rotation.set(...w.tip); R.hat.scale.setScalar(w.fits); };
const sat = (y) => R.pose === 'sit' && !R.end && !R.hop ? y - SEAT : y;
const SEAT = 0.6;   // m his feet hang below what he sits on

function travel(dt){
  if (R.hop){
    const H = R.hop; H.t += dt; const u = Math.min(1, H.t / H.dur);
    R.x = H.x0 + (H.x - H.x0) * u; R.z = H.z0 + (H.z - H.z0) * u; R.y = H.y0 + (H.y - H.y0) * u + H.h * 4 * u * (1 - u);
    if (Math.hypot(H.x - H.x0, H.z - H.z0) > 0.2) R.yaw += wrap(Math.atan2(H.x - H.x0, H.z - H.z0) - R.yaw) * Math.min(1, dt * 14);
    if (u >= 1){ R.hop = null; R.y = H.y; SFX.land(0.25); puff(V3(R.x, R.y + 0.1, R.z), 0xd8cfc0, 0.9, 0.4, V3(0, 0.5, 0)); if (H.last) arrive(); }
    R.v = 0; return;
  }
  if (R.hops.length){ const q = R.hops.shift(); leap(q, !R.hops.length && R.end && !R.route); return; }
  if (!R.end){ R.v = 0; if (R.want != null){ const o = wrap(R.want - R.yaw); R.yaw += o * Math.min(1, dt * 8); if (Math.abs(o) < 0.02) R.want = null; } return; }
  if (!R.route) R.route = [];
  while (R.route.length && Math.hypot(R.route[0][0] - R.x, R.route[0][1] - R.z) < 0.5) R.route.shift();
  const q = R.route[0] || R.end.foot, dx = q[0] - R.x, dz = q[1] - R.z, d = Math.hypot(dx, dz), left = Math.hypot(R.end.foot[0] - R.x, R.end.foot[1] - R.z);
  if (R.end.climb && left < 2.2){ R.hops = R.end.climb.slice(); R.route = null; return; }
  if (d < 0.12 && !R.route.length){ arrive(); return; }
  // he slows for nothing but the last step, and for you when you fall behind (R.hold: game/finding.js)
  const to = R.hold ? 0 : Math.min(MOVE[R.end.pace] || MOVE.run, 1.4 + left * 4.5);
  R.v += (to - R.v) * Math.min(1, dt * (to < R.v ? 9 : 6));
  const m = Math.min(d, R.v * dt); if (d > 1e-3){ R.x += dx / d * m; R.z += dz / d * m; if (R.v > 0.5) R.yaw += wrap(Math.atan2(dx, dz) - R.yaw) * Math.min(1, dt * 11); }
  R.y += (groundAt(R.x, R.z, R.y + 0.7) - R.y) * Math.min(1, dt * 14);
}
// in somebody else's hands: his hips where they have them
const _hp = new THREE.Vector3();
export function rookHeld(q){
  if (!R.F) return;
  if (!q){ if (R.held){ const p = R.F.g.position; R.held = null; R.y = p.y; R.grip = null; } return; }
  if (!R.held){ Object.assign(R, { route: null, end: null, hop: null, hops: [], up: null, want: null, v: 0, point: null, bang: null, cheer: 0, hold: false, pose: 'held' }); }
  R.held = q;
}
function carried(){
  const q = R.held, g = R.F.g, hips = R.F.target.rig.hips;
  g.rotation.set(q.pitch, q.yaw, 0); g.updateWorldMatrix(true, false); hips.updateWorldMatrix(true, false);
  hips.getWorldPosition(_hp).sub(g.position); g.position.set(q.x - _hp.x, q.y - _hp.y, q.z - _hp.z);
  R.x = q.x; R.z = q.z; R.y = g.position.y; R.yaw = q.yaw; R.hop = null; R.v = 0;
}
function arrive(){ const E = R.end; R.end = null; R.route = null; R.v = 0; if (!E) return; R.x = E.x; R.z = E.z; R.pose = E.pose; R.up = E.climb ? E.climb.slice(0, -1) : null; if (E.yaw != null) R.want = E.yaw; }
const turnTo = () => {   // (stood still with you well off to one side: he turns round to you)
  if (R.end || R.hop || R.pose !== 'stand' || R.want != null) return;
  const p = R.point || nearHero(R.x, R.z).pos, d = Math.hypot(p.x - R.x, p.z - R.z); if (d < 0.6) return;
  if (Math.abs(wrap(Math.atan2(p.x - R.x, p.z - R.z) - R.yaw)) > 0.7) R.want = Math.atan2(p.x - R.x, p.z - R.z);
};

/* ---------- every frame, every screen ---------- */
export function updateRook(dt, guest){
  stepKnocks(dt);
  if (!R.F || !(dt > 0)) return;
  if (R.held) carried(); else if (guest) follow(dt); else { travel(dt); turnTo(); }
  if (R.cheer > 0) R.cheer -= dt;
  for (const how of ['bang', 'rap']){ const B = R[how]; if (!B) continue; B.t += dt; const u = B.t / KNOCK.gap; B.k = Math.abs(Math.sin(u * Math.PI)); if (u >= KNOCK.n - 0.5) R[how] = null; }   // (his fist is down as each one sounds)
  const g = R.F.g, want = sat(R.y); if (!R.held){ g.position.x = R.x; g.position.z = R.z; g.position.y += (want - g.position.y) * (R.hop ? 1 : Math.min(1, dt * 16)); g.rotation.x = 0; g.rotation.y = R.yaw; }
  pose(dt, R.says || commsSpeaker() === ROOK);
  // the bucket, from behind his back to over his head and down
  if (R.hatT > 0){
    R.hatT -= dt;
    if (R.hatT <= 0){ wear(); SFX.land(0.15); }
    else {
      const k = 1 - R.hatT / HAT, J = R.F.target.rig, a = J.armL.wr.getWorldPosition(_a), b = J.armR.wr.getWorldPosition(_b); g.updateMatrixWorld(true);
      J.head.getWorldPosition(_h); _a.add(b).multiplyScalar(0.5); const down = clamp((k - 0.72) / 0.28, 0, 1);
      R.hat.position.copy(_a).lerp(_h.setY(_h.y + 0.13 + 0.5 * (1 - down)), clamp((k - 0.45) / 0.25, 0, 1)); R.hat.rotation.set(0.05 + (1 - k) * 2.2, R.yaw, 0, 'YXZ'); R.hat.scale.setScalar(R.F.scale * HATS[R.hatIs].fits * 1.18);
    }
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _h = new THREE.Vector3();
// main.js, every frame: a scene has a Rook of its own on set, so this one steps out of it
export function rookInScene(on){ if (R.F) R.F.g.visible = !on && !R.unseen; if (R.hat && R.hatT > 0) R.hat.visible = R.F.g.visible; }
// (it is his own eyes the picture is from: game/word.js)
export function rookUnseen(on){ R.unseen = !!on; }
export function clearRook(){
  if (R.hat) R.hat.removeFromParent();
  if (R.F) dropFigure(R.F);
  clearKnocks(); Object.assign(R, FRESH());
}

/* ---------- co-op: where the host has him, and what he is up to ---------- */
const r2 = (n) => Math.round(n * 100) / 100;
export const rookSnap = () => R.F ? [r2(R.x), r2(R.z), r2(R.y), r2(R.yaw), POSES.indexOf(R.pose), r2(R.v), R.hop ? 1 : 0, R.wear ? 1 : 0, R.bangs, R.cheers, R.point ? [r2(R.point.x), r2(R.point.y || 0), r2(R.point.z)] : 0] : undefined;
export function rookSync(w){
  if (!w){ if (R.F) clearRook(); return; }
  if (!R.F){ rookAt(w[0], w[1], w[3], { y: w[2], pose: POSES[w[4]] }); R.bangs = w[8]; R.cheers = w[9]; if (w[7]) rookWear(true, true); }
  R.net = w; if (!R.held) R.pose = POSES[w[4]] || 'stand'; rookWear(!!w[7]);
  if (w[8] !== R.bangs){ rookBang(); R.bangs = w[8]; }
  if (w[9] !== R.cheers){ rookCheer(); R.cheers = w[9]; }
  R.point = w[10] ? { x: w[10][0], y: w[10][1], z: w[10][2] } : null;
}
function follow(dt){
  const w = R.net; if (!w) return;
  if (Math.hypot(w[0] - R.x, w[1] - R.z) > 9){ R.x = w[0]; R.z = w[1]; R.y = w[2]; }
  const k = 1 - Math.exp(-13 * dt); R.x += (w[0] - R.x) * k; R.z += (w[1] - R.z) * k; R.y += (w[2] - R.y) * k; R.yaw += wrap(w[3] - R.yaw) * k; R.v += (w[5] - R.v) * k; R.hop = w[6] ? R.hop || {} : null; R.end = null;
}
