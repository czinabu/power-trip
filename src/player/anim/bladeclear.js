// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST WORD ON CLEARANCE — anim/saber.js keepClear keeps the pose's own blade out of the hero, but a few things
// turn the hilt after the pose has been solved: the at-ease stand blending the arms (anim/ease.js), the ignite and
// retract spin, the hilt sliding between belt and hand (anim/handoff.js), the captured chest twist. So once the whole
// pose is done (animation.js), each lit blade in a hand (the saber, the staff's far end with it, Jar'Kai's second, the
// Darksaber) is checked against the same body column, and any blade that has sunk into it is turned out about the fist,
// just far enough to clear it. It reads the blade meshes themselves, so whatever length the blade is at (running up,
// going in) is what's tested, and the blade that's seen is the one that cuts and the one a co-op partner sees.

import * as THREE from 'three';
import { player, isGunner } from '../../state.js';
import { bodyDepth, cutWay, secondHand } from './saber.js';
import { inertiaNote } from './inertia.js';
import { inPose, poseNow } from './ik.js';

const NEAR = 0.14;   // the part of the blade this close to the fist is left alone (the hand itself can sit by the body)
const _inv = new THREE.Matrix4(), _pc = new THREE.Vector3(), _q = new THREE.Vector3(), _n = new THREE.Vector3();
const _wp = new THREE.Vector3(), _wn = new THREE.Vector3(), _ax = new THREE.Vector3(), _rq = new THREE.Quaternion();

// the long blade meshes under a hilt (the saber's cylinders, both of the staff's, the Darksaber's edge and glow), found once
function cores(node){
  if (node.userData._cores) return node.userData._cores;
  const out = [];
  node.traverse(m => { if (m.isMesh && m.geometry && /^(Cylinder|Box)Geometry$/.test(m.geometry.type) && (m.geometry.parameters.height || 0) >= 1) out.push(m); });
  return (node.userData._cores = out);
}
const shown = (m, top) => { for (let o = m; o && o !== top.parent; o = o.parent) if (!o.visible) return false; return true; };
const inHand = n => n && n.parent && n.userData.hand ? n.parent === n.userData.hand : !!(n && n.parent);

// turn `node` about its own origin (the fist) by `ang` about the world-space axis `axW`. The rig is mirrored (a negative
// scale up the chain), so this goes by matrices, and a mirrored frame turns the other way
export function turnWorld(node, axW, ang){
  const P = node.parent.matrixWorld;
  _ax.copy(axW).transformDirection(_inv.copy(P).invert());
  node.quaternion.premultiply(_rq.setFromAxisAngle(_ax, Math.sign(P.determinant()) * ang));
  node.updateWorldMatrix(false, true);
}
// how deep the deepest blade point is (0 = clear), with it and its way out in _wp / _wn (chest space) and the fist in _pc
function deepest(node, list, chest){
  chest.updateWorldMatrix(true, false); node.updateWorldMatrix(true, true);
  _inv.copy(chest.matrixWorld).invert();
  node.getWorldPosition(_pc).applyMatrix4(_inv);
  let worst = 0;
  for (const m of list){
    const h = m.geometry.parameters.height;
    for (let s = -0.5; s <= 0.5001; s += 0.05){
      _q.set(0, s * h, 0).applyMatrix4(m.matrixWorld).applyMatrix4(_inv);   // (up to date: the line above. localToWorld would work the whole arm out again for each point)
      if (_q.distanceTo(_pc) < NEAR) continue;
      const d = bodyDepth(_q, _n);
      if (d > worst){ worst = d; _wp.copy(_q); _wn.copy(_n); }
    }
  }
  return worst;
}
const _b = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3();
function clear(node, chest, staff){
  const list = cores(node).filter(m => shown(m, node));
  if (!list.length) return;
  for (let it = 0; it < 6; it++){
    const worst = deepest(node, list, chest);
    if (worst < 0.004) return;
    // the saber staff, still in after a couple of turns: it has a blade each way out of the fist, so turning one end out
    // tips the other in. Lay it along the body instead, square to the line from the body's middle to the fist, so both
    // blades pass beside the hero
    if (staff && it >= 2){
      // (a fist at the middle of the body, at the belt: it lies across the front of the hero)
      _u.set(_pc.x, 0, _pc.z);
      if (_u.lengthSq() < 0.15 * 0.15) _u.set(0, 0, 1);
      _u.normalize().transformDirection(chest.matrixWorld);
      _b.set(0, 1, 0).transformDirection(list[0].matrixWorld);   // (the main blade's line)
      _t.copy(_b).addScaledVector(_u, -_b.dot(_u));
      if (_t.lengthSq() < 1e-6) return;
      _t.normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, _b.dot(_t))));
      if (ang < 1e-3) return;
      turnWorld(node, _ax.crossVectors(_b, _t).normalize().clone(), ang);
      return;
    }
    // turn the blade about the fist so its deepest point moves straight out of the body (a little past the edge)
    const L = _wp.distanceTo(_pc);
    if (L < NEAR) return;
    _wp.applyMatrix4(chest.matrixWorld); _pc.applyMatrix4(chest.matrixWorld); _wn.transformDirection(chest.matrixWorld);
    const ax = _t.crossVectors(_wp.sub(_pc), _wn);
    if (ax.lengthSq() < 1e-10) return;
    turnWorld(node, ax.normalize(), (worst + 0.01) / L);
  }
}

/* THE ARMS AND LEGS — a deep step or a low cut can bring a thigh or a shin up into the blade, and a blade that crosses the
   chest or is laid back over a shoulder runs through the upper arm beside it, which the body column above doesn't know
   about. Each is a line with a thickness at either end
   (measured off the Jedi's body: a shoulder is twice an elbow, and a little for the blade's own width), and the blade is turned about the fist until it passes beside it. The forearm of the
   hand that holds it is left out: a reversed blade lies along that one. */
const THIGH = [0.14, 0.13], SHIN = [0.105, 0.085], UPPER = [0.155, 0.095], FORE = [0.1, 0.07];
const _j = Array.from({ length: 12 }, () => new THREE.Vector3()), JOINTS = R => [R.legL.hip, R.legL.knee, R.legL.ank, R.legR.hip, R.legR.knee, R.legR.ank, R.armL.sh, R.armL.el, R.armL.wr, R.armR.sh, R.armR.el, R.armR.wr];
const LEGS = [[0, THIGH], [1, SHIN], [3, THIGH], [4, SHIN]], ARM_L = [6, UPPER], FORE_L = [7, FORE], ARM_R = [9, UPPER], FORE_R = [10, FORE];
const RIGHT = [...LEGS, ARM_L, FORE_L, ARM_R], LEFT = [...LEGS, ARM_R, FORE_R, ARM_L];   // (by the hand that holds the blade)
// The arms count in a cut only, their thickness coming in as it starts and going out after it (ARMS, per second): carried at rest
// or on the run the blade moves with them, and there it would only hop from one side of an arm to the other
const ARMS = { in: 14, out: 5 }; let armK = 0, armAt = 0;
function armsIn(){
  const now = poseNow(), dt = Math.min(0.1, Math.max(0, (now - armAt) / 1000)), on = player.atkT > 0 && player.swing; armAt = now;
  armK = Math.max(0, Math.min(1, armK + dt * (on ? ARMS.in : -ARMS.out)));
}
const HANDS = 0.17;   // the blade this close to either wrist is the hilt's business: a second hand closes on it there
const _a = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
function clearLimbs(node, R, limbs){
  const list = cores(node).filter(m => shown(m, node));
  if (!list.length) return;
  for (const [i, j] of JOINTS(R).entries()) j.getWorldPosition(_j[i]);   // (turning the blade doesn't move them)
  for (let it = 0; it < 4; it++){
    node.updateWorldMatrix(true, true);
    node.getWorldPosition(_pc);
    let worst = 0;
    for (const [i, [R0, R1]] of limbs){
      const k = i > 5 ? armK : 1;
      if (!k) continue;
      _a.copy(_j[i]); _d.copy(_j[i + 1]).sub(_a);
      const len = _d.lengthSq();
      if (len < 1e-6) continue;
      for (const m of list){
        const h = m.geometry.parameters.height;
        for (let s = -0.5; s <= 0.5001; s += 0.05){
          _q.set(0, s * h, 0).applyMatrix4(m.matrixWorld);
          if (_q.distanceTo(_pc) < NEAR || (i > 5 && (_q.distanceTo(_j[8]) < HANDS || _q.distanceTo(_j[11]) < HANDS))) continue;
          const u = Math.max(0, Math.min(1, _t.subVectors(_q, _a).dot(_d) / len)), r = (R0 + (R1 - R0) * u) * k;
          _c.copy(_a).addScaledVector(_d, u);
          const gap = _q.distanceTo(_c);
          if (r - gap > worst && gap > 1e-4){ worst = r - gap; _wp.copy(_q); _wn.subVectors(_q, _c).normalize(); }
        }
      }
    }
    if (worst < 0.004) return it > 0;
    const L = _wp.distanceTo(_pc), ax = _t.crossVectors(_wp.sub(_pc), _wn);
    if (ax.lengthSq() < 1e-10) return it > 0;
    turnWorld(node, ax.normalize(), (worst + 0.01) / L);
  }
  return true;
}
// out of the body, then the limbs; and round again while a limb turns it (the body has the last word)
function clearAll(node, R, limbs, staff){ clear(node, R.chest, staff); for (let i = 0; i < 3 && clearLimbs(node, R, limbs); i++) clear(node, R.chest, staff); }

/* NEVER IN ONE FRAME: a blade swept past the body is turned out to one side of him and then, the hand a little further on,
   to the other: up to half a turn on a single frame, in the middle of a cut. In a cut the blade as it is SEEN may only pick
   up so much speed from one frame to the next (`gain` times its last speed, and `step` on top): a jump is carried round over
   three or four frames and eased in at the end, and a real stroke, which gathers speed, goes through untouched. The wind-up
   and the first of the stroke (DRAW) are held to less than the cut itself (CUT): its whip into contact is what makes a strike flow. */
const DRAW = { gain: 1.6, step: 20 }, CUT = { gain: 3, step: 62 }, EASE = 0.65;   // all per 60th of a second. step: rad/s. EASE: how much of what's left is made up, once behind
const _dir = new THREE.Vector3(), _to = new THREE.Vector3(), _wa = new THREE.Vector3(), _wz = new THREE.Vector3();
// the way a stroke went between two frames (anim/saber.js cutWay), from `a` to `z`: how far round it is; or with `most`, the direction (in _wa) that far along it
function along(a, way, z, most = Infinity){
  let sum = 0; _wa.copy(a);
  for (let i = 0; i <= way.length; i++){
    if (i < way.length) _wz.copy(way[i].d).normalize(); else _wz.copy(z);
    const g = _wa.angleTo(_wz);
    if (sum + g > most){ _to.crossVectors(_wa, _wz); if (_to.lengthSq() > 1e-10) _wa.applyAxisAngle(_to.normalize(), most - sum); return most; }
    sum += g; _wa.copy(_wz);
  }
  return sum;
}
function seen(node, root, out, way = null){
  const now = poseNow(), M = node.userData._seen || (node.userData._seen = { from: new THREE.Vector3(), at: new THREE.Vector3(), step: 0, last: 0, t: -1e9, dt: 0, late: false, was: false });
  if (M.t !== now){ M.dt = (now - M.t) / 1000; M.from.copy(M.at); M.last = M.step; M.was = M.late; M.t = now; }   // (a new frame: where the blade was at the end of the last)
  node.updateWorldMatrix(true, true);
  _dir.set(0, 1, 0).transformDirection(root.matrixWorld);
  const round = way && way.length > 0;   // (a stroke that went by between the two frames: it is held back along the way it went, not over the top)
  const gap = M.dt > 0 && M.dt < 0.1 ? round ? along(M.from, way, _dir) : _dir.angleTo(M.from) : 0;
  M.step = gap > 0 ? gap / M.dt : 0; M.late = false;
  if (player.atkT > 0 && player.swing){
    const sw = player.swing, { gain, step } = !round && sw.anim && sw.t < (sw.anim.wind * 0.9 + sw.anim.ts * 0.1) * sw.dur ? DRAW : CUT;
    const n = M.dt * 60;   // (the same at any frame rate)
    let most = (M.last * Math.pow(gain, n) + step * n) * M.dt;
    if (M.was) most = Math.min(most, Math.max(gap * (1 - Math.pow(1 - EASE, n)), step * M.dt));
    let back = gap - most;
    if (round && back > 1e-3){ along(M.from, way, _dir, most); back = _dir.angleTo(_wa); _to.crossVectors(_dir, _wa); }
    else _to.crossVectors(_dir, M.from);
    if (back > 1e-3 && _to.lengthSq() > 1e-8){ turnWorld(node, _to.normalize(), back); M.late = true;   // (back toward where it was, by as much as it went too far)
      // …which can be back INTO him, when the turn it was held from was the one out of his body. It is turned out again from
      // there: close to where it was a frame ago, so by the same side as then, and it goes round him instead of through
      out();
      _dir.set(0, 1, 0).transformDirection(root.matrixWorld); M.step = Math.max(most, _dir.angleTo(M.from)) / M.dt;
    }
  }
  M.at.set(0, 1, 0).transformDirection(root.matrixWorld);
}

/* CARRIED THROUGH A STEP, A DASH OR A FLIP, and for a moment (`after`, s) out of one, the arms go from one hold to the next past the
   body, and the way out of it is suddenly the other side: the staff turned 64 degrees in a frame, a blade let down off the shoulder 90.
   Last of all, on the pose as it is shown, a lit blade is held to what it can pick up from one frame to the next (as above; against his
   body, so a somersault doesn't count) and closes on the pose's own line over the few after it. `carryOff` hands the pose its own hilt
   back, early in the next. A cut goes by the rule above, and a guard brought up is there at once. */
const CARRY = { gain: 1.25, step: 9, after: 0.4 };
const carried = () => [player.saberHand, player.offSaber && player.offSaber.node];
export function carryOff(){
  for (const n of carried()){ const C = n && n.userData._carry; if (C && C.on){ C.on = false; if (Math.abs(n.quaternion.dot(C.out)) > 0.999999) n.quaternion.copy(C.raw); } }
}
function carry(node, root, dt, own){
  const C = node.userData._carry || (node.userData._carry = { at: new THREE.Vector3(), raw: new THREE.Quaternion(), out: new THREE.Quaternion(), step: 0, left: 0, seen: false, late: false, on: false });
  C.left = player.flip ? CARRY.after : Math.max(0, C.left - dt);
  if (!own && C.left <= 0 && !C.late){ C.seen = false; return; }
  const V = player.vis.matrixWorld;
  node.updateWorldMatrix(true, true);
  _dir.set(0, 1, 0).transformDirection(root.matrixWorld);
  if (C.seen && !own){
    _wa.copy(C.at).transformDirection(V);
    const n = dt * 60, gap = _dir.angleTo(_wa);
    let most = (C.step * Math.pow(CARRY.gain, n) + CARRY.step * n) * dt;
    if (C.late) most = Math.min(most, Math.max(gap * (1 - Math.pow(1 - EASE, n)), CARRY.step * dt));
    C.late = false;
    if (gap - most > 1e-3 && _to.crossVectors(_dir, _wa).lengthSq() > 1e-8){
      C.raw.copy(node.quaternion); turnWorld(node, _to.normalize(), gap - most); C.out.copy(node.quaternion); C.on = C.late = true;
      _dir.set(0, 1, 0).transformDirection(root.matrixWorld);
    }
    if (dt > 0) C.step = Math.min(gap, most) / dt;
  } else { C.step = 0; C.late = false; }
  C.at.copy(_dir).transformDirection(_inv.copy(V).invert()); C.seen = true;
}
function carryOn(dt){
  if (isGunner() || player.holstered) return;
  const own = player.atkT > 0 || player.blockHeld && !(player.flip && player.flip.evade), O = player.offSaber;   // (the flip out of a guard is made with the blade, the button held or not)
  if (inHand(player.saberHand)) carry(player.saberHand, player.saberBladeRoot || player.saberHand, dt, own);
  if (O && O.node.visible && !player.offAway && O.node.parent === player.rig.sockets.handL) carry(O.node, O.root || O.node, dt, own);
}

// after the whole pose (animatePlayer), every lit blade in a hand of the hero you play; and the second hand back on the hilt it turned
export function clearHeldBlades(R){
  if (!R || !R.chest) return;
  inPose(() => { clearBlades(R); holdOn(R); }, false);   // (the same moment as the pose it follows)
}
// ...and once more when the whole figure stands as it will be drawn (player/update.js, stand-in.js): the last word on where a blade is
export function lastBlades(R, dt){
  clearHeldBlades(R);
  if (R && R.chest) inPose(() => { carryOn(dt); holdOn(R); }, false);
}
export function holdOn(R){
  const held = isGunner() ? player.weapon === 'darksaber' && player.darksaberMesh && { node: player.darksaberMesh, root: null } : player.saberHand && !player.holstered && { node: player.saberHand, root: player.saberBladeRoot };
  if (held && secondHand(R, held)){ inertiaNote(R.armL); inertiaNote(R.armR); }
}
function clearBlades(R){
  armsIn();
  if (isGunner()){
    if (player.weapon === 'darksaber' && inHand(player.darksaberMesh)){ const out = () => clearAll(player.darksaberMesh, R, RIGHT); out(); seen(player.darksaberMesh, player.darksaberMesh, out); }
    return;
  }
  if (player.holstered) return;
  if (inHand(player.saberHand)){
    const staff = !!(player.saberBladeRoot && player.saberBladeRoot.userData.staff), out = () => clearAll(player.saberHand, R, RIGHT, staff);
    out(); seen(player.saberHand, player.saberBladeRoot || player.saberHand, out);
  }
  const O = player.offSaber;
  if (O && O.node.visible && !player.offAway && O.node.parent === R.sockets.handL){ const out = () => clearAll(O.node, R, LEFT); out(); seen(O.node, O.root || O.node, out, cutWay.sw === player.swing ? cutWay.off : null); }   // (Jar'Kai's second, in the off hand)
}
