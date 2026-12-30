// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The Mando's body behind each gadget (and the trooper's behind what his masters teach): the left arm (the vambrace) and the lean and turn of the chest, laid over whatever
// the arms were doing (the guns: anim/guns.js). Timings: data/mando.js MANDO.gadget; the gadgets call gadgetPose().
//
// Everything is in chest space (+x his right, +y up, +z ahead), solved on IK like the beskar guard (player/animation.js).

import * as THREE from 'three';
import { G, player, isMando } from '../../state.js';
import { clamp } from '../../utils.js';
import { MANDO } from '../../data/mando.js';
import { DIM } from '../model/rig.js';
import { solveArm } from './ik.js';
import { aimFrom } from './guns.js';

const smooth01 = k => k * k * (3 - 2 * k);
export function gadgetPose(kind){ player.gadget = { kind, t: 0 }; }
const onLine = () => !!(player.ride && player.ride.line);   // his hand is on the cable, or the winch's line (player/ride.js)
const active = () => onLine() ? 'line' : player.flaming ? player.sweep != null ? 'scorch' : 'flame' : player.leash ? 'leash' : player.gadget ? player.gadget.kind : player.march && !gunBusy() ? 'march' : null;
const gunBusy = () => player.firing || player.zoom || player.blockHeld || player.aiming > 0 || G.gt - (player.lastShotT ?? -9) < 0.5;   // (BRISK's shield goes up on the arm that isn't shooting)
// the gun waits, lowered, while the left arm works (a shot, a scope or RMB still brings it up)
export function gunTucked(){
  if (onLine()) return false;
  if (player.flaming) return true;
  return !player.flowSig && !!(player.gadget || player.leash) && !player.firing && !player.zoom && !player.blockHeld && G.gt - (player.lastShotT ?? -9) > 0.4;
}

const DOWN = new THREE.Vector3(-0.55, -0.85, 0).normalize(), OUT = new THREE.Vector3(-1, -0.12, -0.1).normalize(), BACK = new THREE.Vector3(-0.75, 0.1, -0.7).normalize();
const _aim = new THREE.Vector3(), _hand = new THREE.Vector3(), _pole = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), IDQ = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4();
// a pose worked out each frame: the fist (chest space), the elbow's pole, the lean (torso x, + forward), the chest's
// turn (+ brings the left shoulder ahead) and how far the hips sink
const P = { hand: _hand, pole: _pole, lean: 0, turn: 0, sink: 0 };
const kick = (t, at, fade) => t < at ? 0 : Math.exp(-(t - at) / fade);
// keys: [time, x, y, z], eased between
function path(keys, t, out){
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const A = keys[i], B = keys[i + 1], k = smooth01(clamp((t - A[0]) / (B[0] - A[0]), 0, 1));
  return out.copy(_a.set(A[1], A[2], A[3])).lerp(_b.set(B[1], B[2], B[3]), k);
}
const track = (keys, t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const A = keys[i], B = keys[i + 1]; return A[1] + (B[1] - A[1]) * smooth01(clamp((t - A[0]) / (B[0] - A[0]), 0, 1)); };
const OVER = [[0, -0.3, 0.2, 0.1], [0.13, -0.36, 0.62, -0.26], [0.2, -0.24, 0.8, 0.3], [0.29, -0.08, 0.3, 0.56], [0.4, 0.06, -0.08, 0.36], [0.7, -0.05, -0.2, 0.25]];
const STIM = [[0, -0.3, -0.32, 0.12], [0.15, -0.16, -0.02, 0.42], [0.27, 0.13, 0.19, 0.2], [0.47, 0.12, 0.17, 0.19], [0.68, -0.26, -0.24, 0.2]];
const UNDER = [[0, -0.3, -0.2, 0.15], [0.12, -0.38, -0.22, -0.34], [0.2, -0.3, -0.06, 0.42], [0.3, -0.22, 0.42, 0.52], [0.55, -0.25, 0.1, 0.35]];

function shape(kind, t, d, sh, far){
  const reach = DIM.upper + DIM.fore, T = MANDO.gadget;
  P.pole.copy(DOWN); P.lean = 0; P.turn = 0; P.sink = 0;
  if (kind === 'line'){
    // hung from it: the fist on the grip (or as far up the line as the arm goes), the elbow out, the whole body under it
    P.hand.copy(sh).addScaledVector(d, Math.min(reach * 0.99, Math.max(0.3, far - 0.07))); P.pole.copy(OUT);
  } else if (kind === 'leash'){
    // hauling back on a cord with somebody on the end of it (boss/magistrate-sky.js): the arm dragged out down it, then
    // clawed in to the hip as he sits back against the weight
    const u = player.leash ? player.leash.k : 0, j = Math.sin(G.gt * 39) * 0.012 * u;
    P.hand.copy(sh).addScaledVector(d, reach * (0.95 - 0.42 * u)); P.hand.y += j - 0.06 * u; P.hand.x += j;
    P.pole.lerp(BACK, 0.6 * u).normalize(); P.lean = 0.14 - 0.44 * u; P.turn = 0.45 - 0.3 * u; P.sink = 0.05 + 0.09 * u;
  } else if (kind === 'flame'){
    // the arm thrust out down the stream, the body leaning in behind it; the roar trembles through the fist
    const j = Math.sin(G.gt * 47) * 0.006 + Math.sin(G.gt * 31) * 0.005;
    P.hand.copy(sh).addScaledVector(d, reach * 0.95); P.hand.y += j; P.hand.x += j * 0.6;
    P.lean = 0.28; P.turn = 0.5; P.sink = 0.07;
  } else if (kind === 'scorch'){
    // KAEL VARR's: down low over bent knees, the arm swung from side to side across the ground ahead of him, the hips
    // and shoulders going with it like a man with a scythe
    const s = player.sweep || 0;
    P.hand.copy(sh).addScaledVector(d, reach * 0.8); P.hand.y -= 0.3; P.hand.x += 0.12 + s * 0.36; P.hand.z -= Math.abs(s) * 0.06;
    P.pole.copy(OUT); P.lean = 0.5; P.turn = 0.25 + s * 0.75; P.sink = 0.2;
  } else if (kind === 'watch'){
    // BRAKKA's: from level, the arm goes straight up over his head and draws a slow ring in the air for them to fly
    const up = smooth01(clamp(t / 0.2, 0, 1)), a = t * 13, r = 0.17 * smooth01(clamp((t - 0.12) / 0.15, 0, 1));
    P.hand.copy(sh).addScaledVector(d, reach * 0.68);
    P.hand.lerp(_a.set(sh.x + 0.06 + Math.cos(a) * r, sh.y + reach * 0.9, sh.z + 0.08 + Math.sin(a) * r), up);
    P.pole.copy(OUT); P.lean = -0.1 * up; P.turn = 0.34 * (1 - up) + 0.1; P.sink = 0.03;
  } else if (kind === 'fly'){
    // SKYE's: laid right back on the line, both boots going first (the legs: anim/boots.js)
    P.hand.copy(sh).addScaledVector(d, reach * 0.93); P.hand.y += 0.06; P.lean = -0.5; P.turn = 0.3;
  } else if (kind === 'stomp'){
    // ...the kick goes in: the arm thrown out wide and back for balance, then he folds up over his knees off them
    const f = smooth01(clamp((t - 0.12) / 0.25, 0, 1));
    P.hand.set(sh.x - reach * (0.8 - 0.3 * f), sh.y + 0.12 - 0.3 * f, sh.z - 0.2 + 0.4 * f); P.pole.copy(BACK);
    P.lean = -0.62 + 0.95 * f; P.turn = -0.25 * (1 - f);
  } else if (kind === 'order'){
    // SGT. VANT's: the fist drawn back by the jaw, then the whole arm thrown out at the one he is naming, and held there
    const out = smooth01(clamp((t - 0.13) / 0.08, 0, 1)), j = kick(t, 0.2, 0.07);
    P.hand.set(sh.x + 0.1, sh.y + 0.1, sh.z + 0.12).lerp(_a.copy(sh).addScaledVector(d, reach * (0.98 - 0.05 * j)), out);
    P.pole.copy(out < 0.5 ? BACK : DOWN); P.lean = -0.1 + 0.26 * out; P.turn = -0.35 + 0.95 * out; P.sink = 0.06 * out;
  } else if (kind === 'march'){
    // BRISK's: the emitter carried high on the forearm, over and ahead of the helmet, the head down under it
    P.hand.set(sh.x + 0.16, sh.y + 0.42, sh.z + 0.26); P.hand.y += Math.sin(G.gt * 9) * 0.008; P.pole.set(-0.8, -0.2, 0.5).normalize();
    P.lean = 0.16; P.turn = 0.3; P.sink = 0.06;
  } else if (kind === 'callin'){
    // HAMMER's: two fingers to the helmet to call it, the fist lifted high, then brought down like a hammer
    const lift = smooth01(clamp((t - 0.34) / 0.16, 0, 1)), fall = smooth01(clamp((t - 0.58) / 0.09, 0, 1));
    P.hand.set(sh.x + 0.05, sh.y + 0.24, sh.z + 0.12).lerp(_a.set(sh.x - 0.06, sh.y + reach * 0.92, sh.z - 0.02), lift).lerp(_b.set(sh.x + 0.16, sh.y - 0.22, sh.z + reach * 0.62), fall);
    P.pole.copy(OUT); P.lean = 0.08 - 0.24 * lift + 0.52 * fall; P.turn = 0.1 - 0.4 * lift + 0.7 * fall; P.sink = 0.13 * fall;
  } else if (kind === 'rocket'){
    // braced: the arm locked out, then the launch kicks back through the elbow and the shoulder
    const c = kick(t, T.rocket.at, 0.1);
    P.hand.copy(sh).addScaledVector(d, reach * (0.97 - 0.34 * c)); P.hand.y += 0.13 * c;
    P.lean = 0.16 - 0.36 * c; P.turn = 0.46 - 0.62 * c; P.sink = 0.07;
  } else if (kind === 'birds'){
    // the wrist comes up level before him, elbow out, and holds dead still; the flock lifts off it with a small bob
    const c = kick(t, T.birds.at, 0.09);
    P.hand.copy(sh).addScaledVector(d, reach * 0.68); P.hand.x += 0.1; P.hand.y += 0.03 - 0.07 * c;
    P.pole.copy(OUT); P.lean = 0.05 - 0.07 * c; P.turn = 0.34;
  } else if (kind === 'stim'){
    // the injector off his belt, driven in under the right pauldron and held while it empties
    path(STIM, t, P.hand); P.pole.copy(OUT).lerp(DOWN, 0.5).normalize();
    P.turn = track([[0, 0], [0.15, 0.1], [0.27, 0.36], [0.47, 0.32], [0.68, 0]], t); P.lean = track([[0, 0], [0.2, 0.05], [0.29, 0.2], [0.47, 0.12], [0.68, 0]], t); P.sink = 0.03;
  } else if (kind === 'deto'){
    path(OVER, t, P.hand); P.pole.copy(t < 0.2 ? BACK : DOWN);
    P.turn = track([[0, 0], [0.12, -0.5], [0.27, 0.6], [0.45, 0.5], [0.7, 0]], t);
    P.lean = track([[0, 0], [0.12, -0.16], [0.28, 0.3], [0.45, 0.22], [0.7, 0]], t); P.sink = 0.05;
  } else if (kind === 'lob'){
    path(UNDER, t, P.hand);
    P.turn = track([[0, 0], [0.12, -0.4], [0.28, 0.45], [0.55, 0]], t);
    P.lean = track([[0, 0.05], [0.12, 0.2], [0.3, 0], [0.55, 0]], t); P.sink = 0.09;
  } else {
    // the grapple: the wrist snaps out down the line; a foe is then hauled in hand to hip with the whole turn of the
    // hips, a wall drags the arm (and him after it)
    const at = player.grappleActive ? player.grappleActive.t : 1, pull = kind === 'yank' ? smooth01(clamp(at / 0.16, 0, 1)) : 0;
    const out = smooth01(clamp(t / 0.07, 0, 1));
    P.hand.copy(sh).addScaledVector(d, reach * (0.6 + 0.37 * out)); P.hand.y += 0.1 * (1 - out);
    P.lean = 0.1 * out; P.turn = 0.45 * out;
    if (pull > 0){
      P.hand.lerp(_a.set(-0.34, -0.2, 0.02), pull); P.pole.lerp(BACK, pull).normalize();
      P.lean = 0.1 - 0.24 * pull; P.turn = 0.45 - 1.05 * pull; P.sink = 0.1 * pull;
    } else if (kind === 'reel') P.lean = 0.22 * out;
  }
}

/* laid on after the guns are posed. aim: the world point under the reticle; free: false while another move owns the
   arms (a blow, the slam, a hang), which drops the pose at once. Returns nothing; the lean goes through gadgetLean(). */
let k = 0, kv = 0, kindNow = null, tNow = 0;
export function poseGadget(dt, R, vis, aim, free){
  const g = player.gadget;
  if (g){
    g.t += dt;
    const over = g.t > (MANDO.gadget[g.kind] || MANDO.gadget.reel).time && !((g.kind === 'yank' || g.kind === 'reel' || g.kind === 'fly') && player.grappleActive);
    if (over || !free) player.gadget = null;
  }
  const kind = free ? active() : null;
  if (kind){ kindNow = kind; tNow = player.gadget && kind !== 'leash' && kind !== 'flame' && kind !== 'scorch' ? player.gadget.t : 0; } else tNow += dt;
  // (the arm gathers speed into it and slows out of it, whatever it was doing: a plain ease set off at full speed in a frame)
  if (isMando()){
    const w = kind ? (kind === 'birds' || kind === 'line' ? 24 : 32) : free ? 13 : 60, off = k - (kind ? 1 : 0), e = Math.exp(-w * dt), j = (kv + w * off) * dt;
    k = clamp((kind ? 1 : 0) + (off + j) * e, 0, 1); kv = (kv - j * w) * e;
  } else k += ((kind ? 1 : 0) - k) * Math.min(1, dt * (kind ? (kind === 'birds' || kind === 'line' ? 20 : 32) : free ? 9 : 40));
  if (!kind && k < 0.004){ k = kv = 0; lean = 0; return; }
  const A = R.armL, sh = A.sh.position, at = onLine() ? player.ride.line : aim;
  if (at) aimFrom(R.chest, sh, at, _aim);
  if (kindNow !== 'line' && _aim.z < 0.15){ _aim.z = 0.15; _aim.normalize(); }   // never a hand reaching behind his own back
  shape(kindNow, tNow, _aim, sh, kindNow === 'line' && player.ride && player.ride.line ? _a.copy(player.ride.line).applyMatrix4(_m.copy(R.chest.matrixWorld).invert()).distanceTo(sh) : 1);
  lean = P.lean * k;
  R.chest.rotation.y += (P.turn - R.chest.rotation.y) * Math.min(1, dt * 34) * k;
  vis.position.y -= P.sink * k * Math.min(1, dt * 12);
  _q.copy(A.sh.quaternion); const el = A.el.rotation.x, ely = A.el.rotation.y, elz = A.el.rotation.z;
  solveArm(A, P.hand, P.pole);
  _q2.copy(A.sh.quaternion); A.sh.quaternion.copy(_q).slerp(_q2, k);
  A.el.rotation.set(el + (A.el.rotation.x - el) * k, ely * (1 - k), elz * (1 - k));
  A.wr.quaternion.slerp(IDQ, k);
}
let lean = 0;
export const gadgetLean = () => lean;
