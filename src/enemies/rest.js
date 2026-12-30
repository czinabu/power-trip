// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AT REST WITH A WEAPON, on the troopers' body (data/idles.js RESTS): a rifle low across the body or on the shoulder, a sword
// stood on its point under both hands, a pike's butt on the ground, a shield stood on its foot. On while there is nobody to
// fight (enemies/idle.js atEase), or in a scene; let go of the moment there is (enemies/ready.js takes over).
// It goes on over the frame's finished pose (layRest, from enemies/upper.js) and comes off again before anything eases from
// that pose (liftRest, first thing in enemies/flow.js flowReset and the next frame's stepRest), so nothing else knows of it.
// Looks only. The host's foes, a guest's puppets, the squad and a scene's stand-ins all run it.

import * as THREE from 'three';
import { RESTS, REST_EASE } from '../data/idles.js';
import { reachPose, REST_TILT } from './mesh.js';

const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
const ease = (dt, r) => 1 - Math.exp(-r * dt), rand = ([a, b]) => a + Math.random() * (b - a);
const SHOULDER = 1.74, CHEST = 1.06;   // (enemies/mesh.js: the shoulders, and the waist the chest turns on)

function listOf(u){
  if (u.civ || u.beast) return null;
  if (u.rifle) return u.palmR && u.palmL && u.onGripR && u.onGripL && u['arm:L'] && u['arm:R'] ? RESTS[u.model === 'scout' ? 'long' : 'gun'] : null;
  if (u.staff) return u.model === 'magna' && u.holds ? RESTS.staff : null;
  if (!u.weaponArm || !u['fore:weaponArm']) return null;
  return u.saber ? RESTS.saber : u.wrist && u.heldBone ? RESTS[u.held || 'maul'] || null : null;
}
/* once a frame, from enemies/idle.js stepIdle, before the chest is set. sp: how fast it is going (m/s) */
export function stepRest(I, o, u, dt, on, calm, sp){
  const T = I.T || (I.T = { list: listOf(u), k: 0, sk: 0, calmT: 0, laid: false, p: null, next: 0, hand: V(), dir: V(), up: V(), off: V(), offOn: 0, tw: 0, slide: 0, chest: [0, 0, 0], head: [0, 0, 0], feet: 0 });
  if (!T.list) return T;
  liftRest(o);
  const scene = o.own && o.state === undefined;   // (a scene's stand-in, whoever it is looking at)
  const free = on && o.idle !== false && !o.held && !(o.level > 0) && !o.draw && !(o.stk > 0.02) && !(o.hold && o.hold.k > 0) && !(o.kneelOne > 0.02) && !(o.raise || o.limp || o.slack || o.stoop) && !(u.wayPose && u.wayPose.on);
  const at = free && (calm || scene);
  T.calmT = at ? T.calmT + dt : 0;
  const moving = sp > REST_EASE.walk, fast = sp > REST_EASE.run;
  // which one: its own, or on the move one that can be walked (or run) with
  if (at){
    if (!T.own || (T.next -= dt) <= 0){ const L = T.list; T.own = L.length > 1 && T.own ? L[(L.indexOf(T.own) + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length] : L[Math.floor(Math.random() * L.length)]; T.next = rand(REST_EASE.every); }
  }
  let p = T.own;
  if (p && p.plant && moving) p = T.list.find(q => q.id === p.walk) || p;
  if (p && fast && !p.run) p = T.list.find(q => q.run) || null;
  const go = at && p && (scene || T.calmT > REST_EASE.after);
  if (p){
    const first = T.k < 0.02, r = first ? 1 : ease(dt, REST_EASE.move), O = p.off, onIt = O ? O.on != null : !!u.rifle || !!u.staff;
    T.hand.lerp(_a.fromArray(p.hand), r); T.dir.lerp(_a.fromArray(p.dir).normalize(), r); if (p.up) T.up.lerp(_a.fromArray(p.up), r);
    T.p = p; T.slide += ((p.slide || 0) - T.slide) * r; T.offOn += ((onIt ? 1 : 0) - T.offOn) * r;
    T.offK = (T.offK ?? 0) + ((O || onIt ? 1 : 0) - (T.offK ?? 0)) * r;
    if (O && O.at) if (T.offOn > 0.98 && !first || first) T.off.fromArray(O.at); else T.off.lerp(_a.fromArray(O.at), r);
    if (O && O.on != null) T.along = O.on;
    T.tw += (((O && O.tw) || 0) - T.tw) * r; T.feet += ((p.feet || 0) - T.feet) * r;
    for (let i = 0; i < 3; i++){ T.chest[i] += ((p.chest ? p.chest[i] : 0) - T.chest[i]) * r; T.head[i] += ((p.head ? p.head[i] : 0) - T.head[i]) * r; }
  }
  T.k = scene && go && !T.met ? 1 : T.k + ((go ? 1 : 0) - T.k) * ease(dt, go ? REST_EASE.in : REST_EASE.out);
  T.met = true; if (!go && T.k < 0.004) T.k = 0;
  // the shield goes down only while they stand
  T.sk += ((go && u.shield && u.shield.visible && !moving ? 1 : 0) - T.sk) * ease(dt, go && !moving ? REST_EASE.in : REST_EASE.out); if (T.sk < 0.004) T.sk = 0;
  return T;
}
const smooth = (k) => k * k * (3 - 2 * k);
/* the trunk's part in it, with the rest of the chest's pose */
export function restBody(I, ch, hd){
  const T = I.T; if (!T || !(T.k > 0)) return;
  const k = smooth(T.k), c = T.chest, h = T.head;
  ch.rotation.x += c[0] * k; ch.rotation.y += c[1] * k; ch.rotation.z += c[2] * k;
  if (hd){ hd.rotation.x += (h[0] - c[0] * 0.6) * k; hd.rotation.y += (h[1] - c[1]) * k; hd.rotation.z += h[2] * k; }
}

const _a = V(), _b = V(), _c = V(), _d = V(), _h = V(), _off = V(), _x = V(), _y = V(), _z = V(), _q = Qn(), _r = Qn(), _s = Qn(), _i = Qn(), _w = Qn(), _m = new THREE.Matrix4(), out = { b: 0 };
const _dl = V(), DOWN = V().set(0, -1, 0), FREE_PALM = Qn().setFromAxisAngle(V().set(1, 0, 0), Math.PI / 2);
const whole = (a, f) => a && f && f.parent === a && !a.userData.cut && !f.userData.cut;
// a spot and a line in the body's space, in the chest's (the arms hang on it). planted: where the ground has them, however the chest leans
function inChest(v, y, ch, plant){
  const F = ch.userData.frame;   // (a brute's: his chest stands higher, and he is drawn smaller: enemies/mesh.js GIANT)
  if (plant){ if (F) v.y = v.y / F.size - F.lift; v.y -= CHEST; v.applyQuaternion(_i.copy(ch.quaternion).invert()); v.y += y + CHEST - SHOULDER; }
  else v.y += y - SHOULDER;
  return v;
}
const line = (d, ch, plant) => plant ? d.applyQuaternion(_i.copy(ch.quaternion).invert()) : d;

const keep = (T, n, pos) => { for (let i = 0; i < T.was.length; i += 4) if (T.was[i] === n) return; T.was.push(n, pos ? n.position.clone() : null, n.quaternion.clone(), null); };
/* over the frame's pose (enemies/upper.js), before the live holds and the fist are solved on it */
export function layRest(o, u, I){
  const T = I.T; if (!T || !T.list || T.laid || !(T.k > 0) || !T.p || !u.chest) return;
  const k = smooth(T.k), ch = u.chest; T.laid = true; T.was = []; I.o = o;
  if (u.rifle) layRifle(T, u, I, k, ch); else if (u.staff) layStaff(T, u, k, ch); else layArm(T, u, I, k, ch);
  if (T.sk > 0) layShield(T, u, ch);
  for (let i = 0; i < T.was.length; i += 4) T.was[i + 3] = T.was[i].quaternion.clone();
}
// let go of it altogether (game/duel-draw.js: the blade goes to the belt)
export function dropRest(o){ liftRest(o); const T = o.idling && o.idling.T; if (T) T.k = T.sk = 0; }
function reach(T, a, f, at, tw, k){
  keep(T, a); keep(T, f);
  reachPose(a.position, at, tw, out, _r); a.quaternion.slerp(_r, k);
  f.rotation.x += (-out.b - f.rotation.x) * k;
}
function layArm(T, u, I, k, ch){
  const a = u.weaponArm, f = u['fore:weaponArm'], n = u.saber || u.wrist, pl = T.p.plant;
  if (!whole(a, f) || !u.saber && (!n || n.parent !== f)) return;
  if (u.saber && !u.saber.visible) return;
  _h.copy(T.hand); inChest(_h, a.position.y, ch, pl); _d.copy(T.dir).normalize(); line(_d, ch, pl);
  reach(T, a, f, _h, -0.5, k);
  // the wrist, turned the short way until what it holds points along the line
  keep(T, n);
  _q.identity(); for (let p = n.parent; p && p !== a.parent; p = p.parent) _q.premultiply(p.quaternion);
  const tilt = u.saber ? 0 : (REST_TILT[u.held || 'maul'] || [0])[0];
  _dl.copy(DOWN); if (tilt) _dl.applyAxisAngle(_x.set(1, 0, 0), tilt);
  _dl.applyQuaternion(u.saber ? _w.identity() : n.quaternion);
  n.quaternion.slerp(_s.setFromUnitVectors(_dl, _c.copy(_d).applyQuaternion(_i.copy(_q).invert())), k);
  const hb = u.heldBone; if (hb && T.slide > 1e-3){ keep(T, hb, true); hb.position.addScaledVector(_b.set(0, -1, 0).applyAxisAngle(_x.set(1, 0, 0), tilt), T.slide * k); }
  if (u.shield && u.shield.visible) return;
  freeHand(T, u.offArm, u['fore:offArm'] || u.elbowOff, I, k, ch, a.position.y);
}
// the free hand: on the weapon, or where it rests. _h and _d: the fist and the line, in the chest's space
function freeHand(T, a, f, I, k, ch, y){
  if (!whole(a, f)) return;
  const P = I.P;
  _off.copy(T.off); inChest(_off, y, ch, false);
  if (T.offOn > 0) _off.lerp(_b.copy(_h).addScaledVector(_d, T.along || 0), T.offOn);
  if (P.L.k > 1e-3){ _b.fromArray(P.L.at); inChest(_b, y, ch, false); _off.lerp(_b, P.L.k); }
  const kk = k * Math.max(T.offK || 0, P.L.k);
  if (kk > 1e-3) reach(T, a, f, _off, T.tw, kk);
}
// a rifle goes where it rests and both hands go with it, or one lets go
function layRifle(T, u, I, k, ch){
  const g = u.rifle, R = u['arm:R'], L = u['arm:L'], fR = u['fore:arm:R'], fL = u['fore:arm:L'];
  if (g.userData.cut || !whole(R, fR) || g.parent !== R.parent) return;
  const y = R.position.y;
  keep(T, g, true);
  _h.copy(T.hand); inChest(_h, y, ch, false);
  _z.copy(T.dir).normalize(); _y.copy(T.up).addScaledVector(_z, -T.up.dot(_z)).normalize(); _x.crossVectors(_y, _z);
  g.position.lerp(_h, k); g.quaternion.slerp(_q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)), k);
  hold(T, g, u.onGripR, R, fR, u.palmR, 0.3);
  if (!whole(L, fL)) return;
  const on = 1 - k * (1 - T.offOn), P = I.P;
  hold(T, g, u.onGripL, L, fL, u.palmL, -0.3);
  const away = Math.max(1 - on, k * P.L.k);
  if (away > 1e-3){
    _off.copy(T.off); inChest(_off, y, ch, false);
    if (P.L.k > 1e-3){ _b.fromArray(P.L.at); inChest(_b, y, ch, false); _off.lerp(_b, 1 - on > 0.5 ? P.L.k : 1); }
    reachPose(L.position, _off, T.tw || -0.9, out, _r); L.quaternion.slerp(_r, away); fL.rotation.x += (-out.b - fL.rotation.x) * away;
    u.palmL.quaternion.slerp(FREE_PALM, away);
  }
}
// a hand kept on its grip (as enemies/holds.js solveHolds, within the one parent the arms and the rifle share)
function hold(T, g, grip, a, f, palm, tw){
  keep(T, a); keep(T, f); keep(T, palm);
  _a.copy(grip.position).multiply(g.scale).applyQuaternion(g.quaternion).add(g.position); _q.copy(g.quaternion).multiply(grip.quaternion);
  reachPose(a.position, _a, tw, out, a.quaternion); f.rotation.set(-out.b, 0, 0);
  palm.quaternion.copy(_s.copy(a.quaternion).multiply(f.quaternion).invert().multiply(_q));
}
function layStaff(T, u, k, ch){
  const s = u.staff; if (s.userData.cut || s.parent !== (u.offArmR && u.offArmR.parent)) return;
  keep(T, s, true);
  _h.copy(T.hand); inChest(_h, u.offArmR.position.y, ch, false);
  s.position.lerp(_h, k); s.quaternion.slerp(_q.setFromUnitVectors(_a.set(0, 1, 0), _d.copy(T.dir).normalize()), k);
}
function layShield(T, u, ch){
  const s = u.shield, a = u.offArm, f = u['fore:offArm'], S = RESTS.shield, k = smooth(T.sk);
  if (s.userData.cut || !whole(a, f) || s.parent !== a.parent) return;
  keep(T, s, true);
  _h.fromArray(S.at); inChest(_h, a.position.y, ch, true); s.position.lerp(_h, k); s.quaternion.slerp(_i.copy(ch.quaternion).invert(), k);
  _off.fromArray(S.hand); inChest(_off, a.position.y, ch, true); reach(T, a, f, _off, S.tw, k);
}
/* off again: every joint back as the frame's own pose had it, but for one something else has moved since: that has it now */
export function liftRest(o){
  const T = o.idling && o.idling.T; if (!T || !T.laid) return;
  T.laid = false;
  for (let i = T.was.length - 4; i >= 0; i -= 4){ const n = T.was[i]; if (Math.abs(n.quaternion.dot(T.was[i + 3])) < 0.9999999) continue; if (T.was[i + 1]) n.position.copy(T.was[i + 1]); n.quaternion.copy(T.was[i + 2]); }
  T.was.length = 0;
}
