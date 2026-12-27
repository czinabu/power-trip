// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VX-7 WHEN IT IS NOT HERE FOR YOU: the Magistrate's hunter droid as somebody the story moves (its duels are foes like any
// other: data/missions.js). It crosses a yard in one leap. Its head goes all the way round, so it can keep both eyes on you
// with its back turned. And it carries what it came for over one shoulder, facing you.
//
//   hunterAt(x, z, yaw, y)   it is there · hunterLeap([x, z, y], { dur, h, yaw }) it goes there, over whatever is between
//   hunterStand(y)           the height it stands at (a wall's top, a ramp: every frame it is on one; null: the ground)
//   hunterEyes(at)           what its head is on, wherever its body faces · hunterFace(yaw) its body turns
//   hunterReach(at)          its free hand goes out for something · hunterCarry(k) Rook over its shoulder (0: not yet, 1: there)
//   hunterStaff(how)         'rest' · 'guard' (round and round, turning shots) · 'raise' · 'cut'
//   hunterFell(k, sit, seat) it is on its back, and that is that (its head still turns, while k > 0: how much of it is left).
//                            It can get itself up to sit at `seat` { x, z, yaw }, `sit` of the way there (0 to 1)
//
// It runs on every screen from the same few numbers (game/snatch.js), and nothing here decides anything.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { V3, clamp } from '../utils.js';
import { makeFigure, dropFigure } from './cast.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { reachPose } from '../enemies/mesh.js';
import { groundAt } from '../world/collision.js';
import { rookPos, rookHeld } from './rook.js';
import { puff, sparks, groundRing } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';

export const HUNTER = 'VX-7', SIZE = 1.272;   // (as big as it stands in its duels: enemies/index.js duelist × data/missions.js scale)
const FRESH = () => ({ F: null, leap: null, stand: null, want: null, eyes: null, head: 0, reach: null, reachK: 0, carry: 0, from: null, staff: 'rest', st: 0, sp: 0, crouch: 0, holds: null, home: null, fell: null, sit: 0, seat: null, lay: null });
const H = FRESH();
export const hunter = () => H.F ? H : null;
export const hunterPos = () => H.F ? H.F.g.position : null;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (a, b, dt, r) => a + (b - a) * (1 - Math.exp(-r * dt));
const HEAD_TURN = 9;   // rad/s: a droid's head doesn't look round, it snaps

export function hunterAt(x, z, yaw = 0, y = null){
  if (!H.F){
    const F = makeFigure(HUNTER, x, z, yaw); if (!F) return;
    F.idle = false; Object.assign(H, FRESH(), { F }); F.g.userData.noBake = true; F.g.scale.setScalar(F.scale = SIZE);
    const u = F.g.userData; H.holds = u.holds; if (u.staff) H.home = { p: u.staff.position.clone(), r: u.staff.rotation.clone() };
  }
  Object.assign(H, { leap: null, want: null, stand: y });
  H.F.g.position.set(x, y ?? groundAt(x, z, 3.2), z); H.F.g.rotation.set(0, yaw, 0); H.F.legs = null;
}
export function hunterLeap([x, z, y], o = {}){
  if (!H.F) return;
  const p = H.F.g.position, y1 = y ?? groundAt(x, z, 3), d = Math.hypot(x - p.x, z - p.z);
  H.leap = { x0: p.x, y0: p.y, z0: p.z, x, y: y1, z, t: 0, dur: o.dur ?? clamp(d / 22, 0.7, 1.4), h: o.h ?? 2.4 + d * 0.16, yaw: Math.atan2(x - p.x, z - p.z), end: o.yaw ?? null, stand: y ?? null };
  H.crouch = 0; H.want = null;
  SFX.jetIgnite && SFX.jetIgnite(); SFX.dash(); groundRing(V3(p.x, p.y + 0.05, p.z), 0xe0b090, 3.4, 0.45); for (let i = 0; i < 6; i++){ const a = i * 1.05; puff(V3(p.x, p.y + 0.2, p.z), 0xc09a80, 1.3, 0.6, V3(Math.cos(a) * 4, 0.6, Math.sin(a) * 4)); }
}
export const hunterUp = () => !!(H.F && H.leap);
export function hunterCrouch(k){ H.crouch = k; }
export function hunterStand(y){ H.stand = y; }
export function hunterFace(yaw){ H.want = yaw; }
export function hunterEyes(at){ H.eyes = at; }
export function hunterReach(at){ H.reach = at; }
export function hunterCarry(k){ if (k > 0 && !(H.carry > 0) && rookPos()) H.from = null; H.carry = k; }
export function hunterStaff(how){ if (H.staff !== how){ H.staff = how; H.st = 0; } }
export function hunterFell(k, sit = 0, seat = null){ if (H.fell == null && H.F){ const g = H.F.g; H.lay = { x: g.position.x, z: g.position.z, yaw: g.rotation.y }; } Object.assign(H, { fell: k, sit, seat }); }

/* ---------- the staff ----------
   In its right hand alone while the other has him: low and back along its side, whirled in front of it, up over its
   shoulder, and round behind it in one cut (its arm goes the way no arm goes) */
const STAFF = {
  rest:  { p: [0.5, 1.12, -0.06], r: [1.05, 0.1, 0.22] },
  guard: { p: [0.42, 1.45, -0.5], r: [0, 0, 0], spin: 19 },
  raise: { p: [0.46, 2.1, -0.18], r: [0.7, 0, 0.75] },
  cut:   { p: [0.12, 1.5, -0.62], r: [1.75, 0, 2.5] },
};
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _h = new THREE.Euler(0, 0, 0, 'YXZ');
function staff(u, dt){
  const st = u.staff; if (!st) return;
  const K = STAFF[H.staff] || STAFF.rest, k = 1 - Math.exp(-(H.staff === 'cut' ? 26 : 11) * dt); H.st += dt;
  st.position.lerp(_p.set(...K.p), k);
  if (K.spin){ H.sp += dt * K.spin; st.quaternion.slerp(_q.setFromEuler(_e.set(0, 0, H.sp)), clamp(H.st * 6, 0, 1)); }
  else st.quaternion.slerp(_q.setFromEuler(_e.set(...K.r)), k);
}

/* ---------- the arm he is under ---------- */
const _t = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _out = { b: 0 }, _hq = new THREE.Quaternion();
const HOLD = [-0.2, 1.78, 0.36];   // its left hand, over the backs of his knees and in to its chest (in its own body's space)
function freeArm(g, u, dt){
  const sh = u.offArm, el = u.elbowL, hand = u.handL; if (!sh || !el) return;
  H.reachK = ease(H.reachK, H.reach ? 1 : 0, dt, H.reach ? 16 : 9);
  sh.parent.updateWorldMatrix(true, false);
  const ch = u.chest; ch.updateWorldMatrix(true, false); u.vis.updateWorldMatrix(true, false);
  // hanging, or round him…
  const c = H.carry; _t.set(-0.46 + (HOLD[0] + 0.46) * c, 1.02 + (HOLD[1] - 1.02) * c, 0.12 + (HOLD[2] - 0.12) * c); u.vis.localToWorld(_t);
  // …or out for him
  if (H.reachK > 0.01 && H.reach) _t.lerp(_w.set(H.reach.x, H.reach.y, H.reach.z), H.reachK);
  sh.parent.worldToLocal(_t); reachPose(sh.position, _t, -0.2 - 0.7 * c, _out, sh.quaternion); el.rotation.set(-_out.b, 0, 0); if (hand) hand.quaternion.identity();
}

/* ---------- him ----------
   His hips on top of its left shoulder, his head hanging down its back and his legs down its front */
const _sh = new THREE.Vector3();
function carried(g, u){
  if (!(H.carry > 0) || !rookPos()) return;
  u.offArm.getWorldPosition(_sh); const s = g.scale.x, y = g.rotation.y, k = H.carry;
  const x = _sh.x - Math.cos(y) * -0.02, z = _sh.z, top = _sh.y + 0.2 * s, q = { x, y: top, z, yaw: y + Math.PI, pitch: 1.28 };
  if (k < 1){   // swung up there from wherever he was
    if (!H.from){ const p = rookPos(); H.from = { x: p.x, y: p.y + 0.95, z: p.z, yaw: H.fromYaw ?? y + Math.PI }; }
    const f = H.from, e = k * k * (3 - 2 * k);
    q.x = f.x + (x - f.x) * e; q.z = f.z + (z - f.z) * e; q.y = f.y + (top - f.y) * e + Math.sin(e * Math.PI) * 0.45; q.yaw = f.yaw + wrap(q.yaw - f.yaw) * e; q.pitch *= e;
  }
  rookHeld(q);
}
export function hunterFrom(yaw){ H.fromYaw = yaw; }   // the way he was facing when it took hold of him

/* ---------- every frame, every screen ---------- */
export function updateHunter(dt){
  const F = H.F; if (!F || !(dt > 0)) return;
  if (H.fell != null){ fallen(F, dt); return; }
  const g = F.g, u = g.userData, p = g.position;
  let mode = 'ground';
  if (H.leap){
    const L = H.leap; L.t += dt; const k = Math.min(1, L.t / L.dur), air = 4 * k * (1 - k);
    p.set(L.x0 + (L.x - L.x0) * k, L.y0 + (L.y - L.y0) * k + L.h * air, L.z0 + (L.z - L.z0) * k);
    g.rotation.y += wrap(L.yaw - g.rotation.y) * Math.min(1, dt * 13); g.rotation.x = Math.sin(k * Math.PI * 2) * 0.3 + 0.12 * air; mode = 'air';
    if (Math.random() < dt * 60) puff(V3(p.x, p.y + 0.3, p.z), 0xffc890, 0.8, 0.3, V3(0, -5, 0));
    if (Math.random() < dt * 30) sparks(V3(p.x, p.y + 0.2, p.z), 0xffb060, 2, 5);
    if (k >= 1){
      g.rotation.x = 0; H.stand = L.stand; if (L.end != null) H.want = L.end; H.leap = null; H.land = 0.32; mode = 'ground'; F.legs = null;
      SFX.land(0.9); sfx(90, 0.25, 'square', 0.08, 48); groundRing(V3(p.x, p.y + 0.05, p.z), 0xe0b090, 3, 0.4); for (let i = 0; i < 5; i++){ const a = i * 1.26; puff(V3(p.x, p.y + 0.15, p.z), 0xc09a80, 1.2, 0.5, V3(Math.cos(a) * 3.4, 0.5, Math.sin(a) * 3.4)); }
    }
  } else {
    if (H.want != null){ const o = wrap(H.want - g.rotation.y); g.rotation.y += o * Math.min(1, dt * 8); if (Math.abs(o) < 0.01) H.want = null; }
    const y = H.stand ?? groundAt(p.x, p.z, p.y + 0.6); p.y += (y - p.y) * Math.min(1, dt * (H.stand != null ? 60 : 14));
  }
  H.land = Math.max(0, (H.land || 0) - dt);
  if (H.stand != null) mode = mode === 'air' ? mode : 'deck';   // (on a wall's top or a ramp the ground under its feet isn't where the floor is: they go with the body)
  F.deck = mode === 'deck'; F.stanceDrop = 0.34 * Math.max(H.crouch, Math.sin(Math.min(1, H.land / 0.32) * Math.PI) * 0.9) * g.scale.x;
  // both hands on the staff, or the one that isn't his
  u.holds = H.carry > 0 || H.reach || H.reachK > 0.02 ? (H.one || (H.one = H.holds.filter(h => h.slot === 'offArmR'))) : H.holds;
  if (H.carry > 0 || H.staff !== 'rest' || H.reach) staff(u, dt); else if (H.home && u.staff){ const k = 1 - Math.exp(-8 * dt); u.staff.position.lerp(H.home.p, k); u.staff.quaternion.slerp(_q.setFromEuler(H.home.r), k); }
  updateLegs(F, g, dt, mode === 'air' ? 'air' : 'ground');
  updateUpper(F, g, dt, null);
  if (u.holds !== H.holds) freeArm(g, u, dt);
  // its head, whichever way that is
  if (u.head){
    const at = H.eyes, o = at ? wrap(Math.atan2(at.x - p.x, at.z - p.z) - g.rotation.y - u.chest.rotation.y) : 0;
    const by = wrap(o - H.head); H.head = wrap(H.head + clamp(by, -HEAD_TURN * dt, HEAD_TURN * dt));
    const d = at ? Math.hypot(at.x - p.x, at.z - p.z) : 9; u.head.quaternion.setFromEuler(_h.set(at ? clamp(Math.atan2(p.y + 2.2 - (at.y + 1.6), Math.max(1.5, d)), -0.5, 0.75) : 0, H.head, at ? 0.1 : 0));
  }
  g.updateMatrixWorld(true); carried(g, u);
}
export function clearHunter(){ if (H.dropped) scene.remove(H.dropped); H.dropped = null; if (H.eyeC && H.F) H.F.g.userData.eyeMat.color.copy(H.eyeC); if (H.F) dropFigure(H.F); Object.assign(H, FRESH()); H.eyeC = null; }

/* ---------- on its back, where it fell, or sat up again ----------
   The way a body goes down (enemies/gait.js, upper.js: one knee up, its arms out), its staff beside it. What is left of it
   is in the head: it turns to whoever is over it, in jerks, and its eye comes and goes. Sat up, its legs are out in front of
   it and one hand holds it there */
const HIPS = 1.24;   // m: from its feet to its hips, as it lies
const SPREAD = [[[-0.12, 0, -0.75], 0.5, [0.5, 0, -0.34], 0.12], [[-0.12, 0, 0.62], 0.9, [-0.32, 0, 0.2], 0.62]];   // each arm: the shoulder and the elbow, on its back · and sat up (its left behind it on the ground, its right in its lap)
const _l = new THREE.Vector3(), _i = new THREE.Matrix4();
function fallen(F, dt){
  const g = F.g, u = g.userData, s = g.scale.x, k = H.fell, L = H.lay, Q = H.sit > 0 && H.seat || L, up = H.seat ? H.sit * H.sit * (3 - 2 * H.sit) : 0; H.st += dt;
  const yaw = L.yaw + wrap(Q.yaw - L.yaw) * up, b = HIPS * (1 - up), hx = L.x - Math.sin(L.yaw) * HIPS, hz = L.z - Math.cos(L.yaw) * HIPS;   // (its hips are what gets it there: the rest of it folds round them)
  const x = hx + (H.seat ? (Q.x - hx) * up : 0) + Math.sin(yaw) * b, z = hz + (H.seat ? (Q.z - hz) * up : 0) + Math.cos(yaw) * b;
  g.position.set(x, groundAt(x, z, g.position.y + 0.6) + 0.2 * s * (1 - up), z); g.rotation.set(-1.5 + 1.3 * up, yaw, 0);
  F.bend = up > 0 ? { f: 0, s: 0, skid: 0, slump: up, k: 0 } : null;
  updateLegs(F, g, dt, 'off'); u.holds = null; updateUpper(F, g, dt, null);
  if (u.staff && !H.dropped){ H.dropped = u.staff; u.staff.position.set(0.86, 1.0, -0.14); u.staff.rotation.set(0, 0, 0.16); g.updateMatrixWorld(true); scene.attach(u.staff); }   // (it stays where it was dropped)
  [[u.offArm, u.elbowL], [u.offArmR || u.weaponArm, u.elbowR]].forEach(([a, e], i) => { if (!a) return; const [A, ea, B, eb] = SPREAD[i]; a.rotation.set(A[0] + (B[0] - A[0]) * up, 0, A[2] + (B[2] - A[2]) * up); if (e) e.rotation.set(-(ea + (eb - ea) * up), 0, 0); });
  if (u.head){
    const at = H.eyes; let yaw = 0.5, nod = 0.1;
    if (at && k > 0){ u.head.parent.updateWorldMatrix(true, false); _l.set(at.x, at.y, at.z).applyMatrix4(_i.copy(u.head.parent.matrixWorld).invert()).sub(u.head.position); yaw = clamp(Math.atan2(_l.x, _l.z), -1.5, 1.5); nod = clamp(-Math.atan2(_l.y, Math.hypot(_l.x, _l.z)), -0.5, 0.6); }
    const jerk = Math.floor(H.st * 5), way = k > 0 ? yaw + (Math.sin(jerk * 7.3) > 0.55 ? 0.12 : 0) : H.head;   // (it finds you in steps, and doesn't quite hold you)
    H.head += clamp(way - H.head, -2.4 * dt, 2.4 * dt); H.nod = ease(H.nod || 0, k > 0 ? nod : 0.35, dt, k > 0 ? 6 : 3); u.head.quaternion.setFromEuler(_h.set(H.nod, H.head, k > 0 ? 0.12 : 0.24));
  }
  if (u.eyeMat){
    const on = k > 0 && (k >= 1 || Math.sin(H.st * 23) + Math.sin(H.st * 9.7) > -0.9) ? Math.min(1, k * 1.4) : 0; H.eyeC = H.eyeC || u.eyeMat.color.clone();
    u.eyeMat.color.copy(H.eyeC).multiplyScalar(0.06 + 0.94 * on); if (u.eye && u.eyeBase) u.eye.scale.copy(u.eyeBase).multiplyScalar(0.7 + 0.3 * on);
  }
  if (k > 0 && Math.random() < dt * 1.6){ u.chest.getWorldPosition(_l); sparks(V3(_l.x + (Math.random() - 0.5) * 0.5, _l.y + 0.2, _l.z + (Math.random() - 0.5) * 0.5), 0xbfe4ff, 4, 4); sfx(2100 + Math.random() * 700, 0.05, 'sawtooth', 0.01, 900); }
}
// where its head and its chest are (for a hand reaching for one of them)
export function hunterPart(name, out){ const p = H.F && H.F.g.userData[name]; return p ? p.getWorldPosition(out) : null; }
