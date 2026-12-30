// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A FOE'S CUT, DRAWN — the keys of data/cut-keys.js played on its arm (or on its staff): drawn back to the side it comes from through
   the wind-up, through whoever it is for as the blow lands, and out the far side. It goes over whatever the AI has the arm doing, once
   the chest is set (enemies/upper.js), and comes off again before anything eases from it (enemies/flow.js flowReset), like a held
   guard (foestance.js layHold). enemies/cut-reach.js says how far along the stroke is, off where the weapon really is.
   The host's foes and a co-op guest's puppets both draw it here: a guest is told which cut it is and how far along (cutWord). */

import * as THREE from 'three';
import { CUT_KEYS, PLAIN_CUT, CUT_LAY } from '../data/cut-keys.js';
import { FOE_STANCE } from '../data/foe-stances.js';
import { reachPose, REST_TILT } from './mesh.js';
import { clearArm, twistOf, memory } from './arm-clear.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const DOWN = v().set(0, -1, 0), UP = v().set(0, 1, 0), X = v().set(1, 0, 0), FWD = v().set(0, 0, 1), OVER = v().set(0.6, 0.8, 0);
const H = v(), D = v(), P = v(), W = v(), A0 = v(), A1 = v(), Zx = v(), Yx = v(), Xx = v();
const Q = q(), I = q(), C = q(), R = q(), M = new THREE.Matrix4(), out = { b: 0 };
const Q0 = [];

/* which keys: by what it holds and how. null: nothing here can draw it (no wrist to turn the weapon by) and the plain angles stand */
function keysOf(e, id){
  const u = e.group.userData;
  if (u.staff) return CUT_KEYS.staff[id] || null;
  if (!u.weaponArm || !u['fore:weaponArm']) return null;
  const S = u.saber && e.ff && FOE_STANCE[e.ff];
  if (!u.saber && !u.wrist && CUT_KEYS.fore[id]) return CUT_KEYS.fore[id];
  return (S && S.grip === 'reverse' && CUT_KEYS.reverse[id]) || CUT_KEYS.blade[id] || null;
}
const plainId = e => e.t.ranged || e.t.beast ? null : PLAIN_CUT[e.t.weapon || 'maul'] || null;
export function cutKeys(e){
  const id = e.plan ? e.plan.cut : plainId(e);
  return id ? keysOf(e, id) : null;
}
const whole = u => {
  const n = u.staff || u.weaponArm;
  if (!n || n.userData.cut || n.parent !== u.chest) return false;
  return !!u.staff || u['fore:weaponArm'].parent === n && (!u.saber || u.saber.visible && under(u.saber, n));
};
const under = (n, top) => { for (let p = n.parent; p; p = p.parent) if (p === top) return true; return false; };

// the joints it moves: [shoulder, elbow, wrist] or [staff, its two grips]
const joints = u => u.staff ? [u.staff, u.gripR, u.gripL].filter(Boolean) : [u.weaponArm, u['fore:weaponArm'], u.saber || u.wrist].filter(Boolean);   // (no wrist: a blade on the forearm)
const lay = e => e.cutLay || (e.cutLay = { key: '', n: 0, k: 0, x: 0, on: false, laid: false, j: null, under: [], from: [], shown: [], put: q(), keys: null });
function grab(L){
  L.j.forEach((n, i) => { const s = L.under[i] || (L.under[i] = { r: new THREE.Euler(), q: q(), p: v() }); s.r.copy(n.rotation); s.q.copy(n.quaternion); s.p.copy(n.position); });
  L.laid = true;
}
const keep = (L, to) => L.j.forEach((n, i) => { const s = to[i] || (to[i] = { q: q(), p: v() }); s.q.copy(n.quaternion); s.p.copy(n.position); });
/* off again, the AI's own angles back under it. A clash that has moved the weapon since: it leaves from where that put it */
export function liftCut(e){
  const L = e.cutLay; if (!L || !L.laid) return;
  L.laid = false;
  // (what was on the screen, not where the AI has just tried the arm along its stroke to pace it)
  if (L.seen) keep(L, L.shown);
  if (L.seen && !L.key && Math.abs(L.put.dot(L.j[0].quaternion)) < 0.99999) L.end = copy(L.shown);
  L.seen = false;
  L.j.forEach((n, i) => { n.rotation.copy(L.under[i].r); n.position.copy(L.under[i].p); });
}
// drawn back `k` of the way on a side a scene calls, this frame (game/twists/threecuts.js, game/her-run.js)
const CALLED = { L: 'flatL', R: 'flatR', H: 'overhead' };
export function callCut(e, side, k){ if (CALLED[side]) e.blow = { id: CALLED[side], coil: k, once: true }; }

const quad = (a, b, c, x, to) => {   // one curve through the three keys
  const i = 2 * (x - 0.5) * (x - 1), j = 4 * x * (1 - x), k = 2 * x * (x - 0.5);
  return to.set(a[0] * i + b[0] * j + c[0] * k, a[1] * i + b[1] * j + c[1] * k, a[2] * i + b[2] * j + c[2] * k);
};
// where the fist is, where its weapon points and where its elbow is, as the joints stand (the wind-up sets off from there)
function stand(e, L){
  const u = e.group.userData; L.at = null; if (u.staff) return;
  const [arm, el, n] = L.j;
  square(e); C.invert();
  const S = L.at = { hand: v(), blade: v(), pole: v() };
  S.pole.set(0, -0.41, 0).applyQuaternion(arm.quaternion);
  S.hand.set(0, -0.38, 0).applyQuaternion(el.quaternion).applyQuaternion(arm.quaternion).add(S.pole);
  P.copy(S.hand).normalize(); S.pole.addScaledVector(P, -S.pole.dot(P)).normalize();
  if (!n) return;
  I.copy(n.quaternion); for (let p = n.parent; p && p !== arm.parent; p = p.parent) I.premultiply(p.quaternion);
  S.blade.copy(along(u)).applyQuaternion(I).applyQuaternion(C);
}
// (which way it points is square to whoever it faces: the chest's turn and the body's lean undone)
const square = e => C.setFromAxisAngle(X, e.group.rotation.x).multiply(e.group.userData.chest.quaternion).invert();
const along = u => { W.copy(DOWN); return u.saber ? W : W.applyAxisAngle(X, (REST_TILT[u.held || 'maul'] || [0])[0]); };
// the joints put on the keys, `x` of the way through them. `coil`: how far back it is drawn yet, from where it stood
function pose(e, L, x, coil = 1){
  const u = e.group.userData, [a, b, c] = L.keys, j = L.j;
  square(e);
  if (u.staff){
    const one = CUT_LAY.oneEnd[e.t.weapon], end = one != null ? 1 : b.end;
    const sl = (2 * (x - 0.5) * (x - 1) * a.slide + 4 * x * (1 - x) * b.slide + 2 * x * (x - 0.5) * c.slide) * (one ?? 1);
    const sh = u.offArmR || u.offArm;
    const axis = (y, to) => quad(a.dir, b.dir, c.dir, y, to).normalize();
    // turned the short way from key to key, so the hands never roll round it
    axis(0, A0).multiplyScalar(end); Yx.copy(A0); Zx.copy(FWD).addScaledVector(Yx, -FWD.dot(Yx)).normalize(); Xx.crossVectors(Yx, Zx);
    Q.setFromRotationMatrix(M.makeBasis(Xx, Yx, Zx));
    const mid = Math.min(x, 0.5); axis(mid, A1).multiplyScalar(end); Q.premultiply(R.setFromUnitVectors(A0, A1));
    if (x > 0.5){ axis(x, A0).multiplyScalar(end); Q.premultiply(R.setFromUnitVectors(A1, A0)); }
    j[0].quaternion.copy(Q.premultiply(C));
    axis(x, D).applyQuaternion(C);
    quad(a.mid, b.mid, c.mid, x, H); H.y += sh ? sh.position.y : 1.74;
    j[0].position.copy(H).addScaledVector(D, sl);
    for (let i = 1; i < j.length; i++) j[i].position.y = L.under[i].p.y - end * sl;
    return;
  }
  const arm = j[0], el = j[1], n = j[2], sp = arm.position, S = e.ff && FOE_STANCE[e.ff], w = S && S.wind, F = coil < 1 && L.at;
  const tall = Math.min(1.2, Math.max(0, (e.group.scale.x - 1.2) / 0.35)) * Math.min(1, 2 * x);   // (somebody much taller than you strikes down at you)
  quad(a.hand, b.hand, c.hand, x, H); H.x *= Math.min(1.5, Math.max(1, Math.abs(sp.x) / 0.3));
  if (w){ const k = Math.max(0, 1 - 2 * x); H.y -= w[0] * 0.25 * k; H.z -= Math.abs(w[1]) * 0.3 * k; }   // (its form's own chamber: Djem So hauls back higher)
  if (S && S.off === 'hilt'){ const k = Math.max(0, 2 * x - 1); H.x -= CUT_LAY.both[0] * k; H.z += CUT_LAY.both[1] * k; }   // (both hands on it: it ends nearer the middle and further out, where the other arm gets to it round the front)
  H.y -= 0.22 * tall; H.y += sp.y; H.z += sp.z;
  // a blade on the forearm has no wrist to turn: the arm itself is laid along the line, reaching further down it
  if (!n){ quad(a.blade, b.blade, c.blade, x, D).normalize(); D.applyQuaternion(C); H.addScaledVector(D, CUT_LAY.fore); }
  if (F){ W.copy(F.hand).add(sp); W.z += 0.14 * Math.sin(Math.PI * coil); H.lerpVectors(W, H, coil); }
  // the elbow points along its pole
  quad(a.pole, b.pole, c.pole, x, W); if (F) W.lerpVectors(F.pole, W.normalize(), coil); if (!n) W.multiplyScalar(0.3).sub(D);
  if (n) clearArm(sp, H, W, false, L.clear || (L.clear = memory()));   // (out round its own chest, never through it. A blade on the forearm is the arm: that lies on the cut's line)
  reachPose(sp, H, twistOf(sp, H, W), out, arm.quaternion);
  el.rotation.set(-out.b, 0, 0);
  if (!n) return;
  // the wrist, until what it holds points down the line
  quad(a.blade, b.blade, c.blade, x, D); D.y -= 0.32 * tall; D.normalize();
  if (F){   // (swung round the front, never back through its own body)
    I.setFromUnitVectors(F.blade, D); const wide = F.blade.dot(D);
    if (wide < -0.5){ const m = 1 - coil, o = D.z < -0.5 ? OVER : FWD; D.multiplyScalar(coil * coil).addScaledVector(F.blade, m * m).addScaledVector(o, 3 * coil * m).normalize(); } else D.copy(F.blade).applyQuaternion(R.identity().slerp(I, coil));
  }
  D.applyQuaternion(C);
  I.identity(); for (let p = n.parent; p && p !== arm.parent; p = p.parent) I.premultiply(p.quaternion);
  n.quaternion.setFromUnitVectors(along(u), D.applyQuaternion(I.invert()));
}
/* `a` turned `k` of the way to `b`, the same way round from frame to frame: two poses half a turn apart (a staff end for end) would
   otherwise change their mind about which way is shorter as either of them moves. `T[i]`: the turn it took last */
const turns = (L, key) => { const M = L.turn || (L.turn = {}); return M[key] || (M[key] = []); };
function toward(a, b, k, T, i){
  R.copy(b).multiply(I.copy(a).invert());
  const was = T[i]; if (was ? was.dot(R) < 0 : R.w < 0) R.set(-R.x, -R.y, -R.z, -R.w);
  (was || (T[i] = q())).copy(R);
  const h = Math.acos(Math.min(1, Math.max(-1, R.w))), s = Math.sin(h);
  if (s < 1e-4) return a.slerp(b, k);
  const m = Math.sin(h * k) / s; R.set(R.x * m, R.y * m, R.z * m, Math.cos(h * k));
  return a.premultiply(R);
}
// what the AI has the joints doing (`L.under`), `k` of the way over to where they are now
function blend(L, k, from = L.under){
  const T = turns(L, from === L.under ? 'meet' : 'in');
  L.j.forEach((n, i) => { Q.copy(n.quaternion); toward(n.quaternion.copy(from[i].q), Q, k, T, i); n.position.lerpVectors(from[i].p, n.position, k); });
}

// how far its own cut has the arm (0 not at all): full through the blow, easing off as it comes home
export const cutOn = e => { const k = e.cutLay ? e.cutLay.k : 0; return k * k * (3 - 2 * k); };
/* the weapon at `x` of its stroke, now (enemies/cut-reach.js looks for its mark with it) */
export function putCut(e, x){
  const L = lay(e); if (!L.keys) return;
  if (!L.laid) grab(L);
  L.x = x; pose(e, L, x);
}
// is there a stroke to put it on? (once a frame, before the first putCut)
export function strokeOn(e){
  const u = e.group.userData, keys = cutKeys(e);
  if (!keys || !u.chest || !whole(u)) return false;
  const L = lay(e); L.j = L.j || joints(u); L.keys = keys;
  return true;
}
/* over the frame's pose (enemies/upper.js). `e.blow`: a scripted move's own cut, { id, coil } as it draws back and { id, x } as it
   comes through (boss/marshal.js, boss/vexis.js); `once`: for this frame only (a scene that says it again each frame) */
export function layCut(e, u, dt, on){
  if (!e.t) return;
  drawCut(e, u, dt, on);
  if (e.cutLay) e.cutLay.seen = e.cutLay.laid;
}
function drawCut(e, u, dt, on){
  let L = e.cutLay;
  const st = e.state, W = on ? now(e) : null, held = !W && on && e.held && L && L.k > 0 && L.again;
  if (!W && (!L || !(L.k > 0))) return;
  if (!whole(u) || !on || st === 'lock'){ if (L){ L.k = 0; L.key = ''; } return; }
  const keys = W && keysOf(e, W.id);
  if (keys){
    L = lay(e); L.j = L.j || joints(u);
    if (W.back && L.was === 'on') L.n++;
    L.was = W.back ? 'back' : 'on';
    const pl = e.plan, key = W.id + (pl ? pl.n + (pl.feinted ? 'f' : '') : '') + '/' + L.n;
    if (key !== L.key || !(L.k > 0)){   // a new one: from wherever the weapon was
      L.key = key; L.id = W.id; L.keys = keys; L.t = 0; L.coil = 0; L.x = 0; L.ngAt = null; L.turn = null;
      if (L.k > 0) L.from = copy(L.shown); else { L.from = []; keep(L, L.from); }
      L.k = 1; L.j.forEach((n, i) => { Q0[i] = n.quaternion.clone(); n.quaternion.copy(L.from[i].q); }); stand(e, L); L.j.forEach((n, i) => n.quaternion.copy(Q0[i]));
    }
    if (L.st !== st){ L.st = st; L.t = 0; } L.t += dt;
    if (e.net) follow(e, L, W, dt); else if (W.back){ L.coil = Math.min(W.coil, ease(L.t / CUT_LAY.off)); L.again = null; }   // (never there at a stroke: a new draw, or a feint's other side, sets off from where the weapon is)
    else if (W.x != null) L.x = W.x;
    if (!L.laid) grab(L);
    if (W.back){ const c = Math.min(1, L.coil); pose(e, L, 0, c); blend(L, u.staff ? c : Math.min(1, c * 4), L.from); }
    else if (L.again && !e.net && !e.blow) L.again(e); else pose(e, L, L.x);
    if (e.meet && e.meet.k > 0) blend(L, 1 - e.meet.k);   // (it has left its own cut to beat yours aside: enemies/meet.js)
    return;
  }
  if (!L || !(L.k > 0)) return;
  if (held){ grab(L); pose(e, L, L.x); L.again(e); return; }   // (caught on your blade: it stays there while the blow holds)
  // the blow is over: from the end of its follow-through back into whatever it does next
  if (L.key){ L.key = ''; L.end = copy(L.shown); L.turn = null; }
  L.was = '';
  L.k = Math.max(0, L.k - dt / CUT_LAY.back); if (!(L.k > 0)) return;
  grab(L);
  const k = L.k * L.k * (3 - 2 * L.k), m = e.meet ? 1 - e.meet.k : 1, last = L.end;
  const T = turns(L, 'out');
  L.j.forEach((n, i) => { toward(n.quaternion, last[i].q, k * m, T, i); n.position.lerp(last[i].p, k * m); });
  L.put.copy(L.j[0].quaternion);
}
const ease = t => t < 1 ? t * t * (3 - 2 * t) : 1;
const copy = a => a.map(s => ({ q: s.q.clone(), p: s.p.clone() }));
// the cut it is making this frame: { id, back: drawing back, coil or x }, null for none
function now(e){
  const st = e.state;
  if (e.net){ if (e.cw) return { id: IDS[e.cw[0]], back: e.cw[1] < 0 }; if (e.cw === 0 || st !== 'windup' && st !== 'strike') return null; }
  const b = e.blow; if (b){ if (b.once) e.blow = null; return { id: b.id, back: b.x == null, coil: b.coil, x: b.x }; }
  if (st !== 'windup' && st !== 'strike') return null;
  const id = e.plan ? e.plan.cut : plainId(e);
  return id ? { id, back: st === 'windup', coil: e.coil || 0 } : null;
}
/* A CO-OP GUEST'S (net/foes.js, a word on each foe in the snapshot): which cut, and how far along: -100 .. -1 drawing back, 0 .. 100
   through the stroke. It carries on between two words of it; an older host sends none, and the blow keeps its own clock */
const IDS = Object.keys(CUT_KEYS.blade);
export function cutWord(e){
  const L = e.cutLay;
  return !L || !L.key || !(L.k > 0) ? 0 : [IDS.indexOf(L.id), L.was === 'back' ? Math.round(Math.min(1, L.coil || 0) * 99) - 100 : Math.round(L.x * 100)];
}
export function cutHeard(e, w){ e.cw = w; e.cwAt = performance.now() / 1000; }
function follow(e, L, W, dt){
  if (!e.cw){
    if (W.back){ const k = Math.min(1, L.t / (e.t.windup || 0.6) / 0.7); L.coil = 1 - Math.pow(1 - k, 3); }
    else { const k = Math.min(1, L.t / (e.t.swing || 0.16)); L.x = k < 0.5 ? 0.5 * Math.pow(k * 2, 1.7) : 0.5 + (k - 0.5); }
    return;
  }
  if (L.ngAt !== e.cwAt){
    const w = e.cw[1] / 100, gap = e.cwAt - (L.ngAt ?? -9), same = L.ngAt != null && (w < 0) === (L.net < 0);
    L.rate = same && gap < 0.4 ? Math.max(0, w - L.net0) / Math.max(gap, 0.02) : W.back ? 0.5 : 4; L.net = L.net0 = w; L.ngAt = e.cwAt;
  }
  L.net = Math.min(W.back ? -0.01 : 1, L.net + L.rate * dt);
  if (W.back) L.coil += (1 + L.net - L.coil) * (1 - Math.exp(-22 * dt)); else L.x += (L.net - L.x) * (1 - Math.exp(-40 * dt));
}
