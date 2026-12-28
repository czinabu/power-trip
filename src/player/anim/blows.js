// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THROWING A BLOW — the Mandalorian's punches, knee, blade and bash, drawn from data/blows.js. The striking fist follows a
   path in space and the arm is solved onto it (two-bone IK), so it comes off the guard, snaps out and lands with the arm
   straight on the very frame the blow hits, whatever the trunk is doing. The path starts at the hand's own place when the
   blow is thrown, so nothing has to be blended in after (anim/inertia.js leaves these joints alone: its catching up is
   what used to land a punch half bent). */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player } from '../../state.js';
import { DIM } from '../model/rig.js';
import { BLOWS } from '../../data/blows.js';
import { solveArm } from './ik.js';
import { inertiaShown } from './inertia.js';

const V = () => new THREE.Vector3(), _q = new THREE.Quaternion(), _o = V(), _p = V(), _e = V(), _t = V(), _u = V(), _u2 = V(), _u3 = V(), _u4 = new THREE.Quaternion(), _id = new THREE.Quaternion();
// the blow being drawn, and where the body was when it was thrown (kept on the hero: a stand-in is drawn by the same code)
const stateOf = () => player._blow || (player._blow = { kind: '', age: 0, gt: -9, L: { p: V(), e: V() }, R: { p: V(), e: V() }, yaw: 0, lean: 0, roll: 0, z: 0, dip: 0 });
const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, vec = (a, out) => out.set(a[0], a[1], a[2]);

export const isBlow = kind => !!BLOWS.kinds[kind];

// chest space ⇄ the frame the paths are written in (off the chest's rest place, square to the hips)
function frame(R){
  _q.copy(R.torso.quaternion).multiply(R.chest.quaternion);
  _o.copy(R.chest.position).applyQuaternion(R.torso.quaternion).add(R.torso.position);
  _o.y -= DIM.torsoY + DIM.chestY;
}
const toChest = v => { v.sub(_o).applyQuaternion(_u4.copy(_q).invert()); return v; };

function begin(from, R, vis){
  inertiaShown();
  frame(R);
  for (const [k, A] of [['L', R.armL], ['R', R.armR]]){
    const F = from[k];
    _e.copy(A.el.position).applyQuaternion(A.sh.quaternion).add(A.sh.position);
    F.p.copy(A.wr.position).applyQuaternion(A.el.quaternion).applyQuaternion(A.sh.quaternion).add(_e);
    F.e.copy(_e).sub(_t.copy(A.sh.position).add(F.p).multiplyScalar(0.5)).applyQuaternion(_q).normalize();   // the way its elbow points now
    F.p.applyQuaternion(_q).add(_o);
  }
  from.yaw = R.torso.rotation.y; from.lean = R.torso.rotation.x; from.roll = R.torso.rotation.z; from.z = R.torso.position.z; from.dip = -vis.position.y;
}

/* the blow's clock: 0 → 1 to the load, 1 → 2 out to the hit (fastest as it lands), 2 → 3 the carry on, 3 → 4 home */
function clock(age, c, dur){
  const w = c * WIND, h = Math.min(BLOWS.hold, (dur - c) * 0.35);
  if (age < w) return ease(age / w);
  if (age < c){ const t = (age - w) / (c - w); return 1 + t * t * 0.35 + t * 0.65; }
  if (age < c + h) { const t = (age - c) / h; return 2 + t * t * (1.6 - 0.6 * t); }   // (it hangs on the hit, then goes)
  return 3 + ease(clamp((age - c - h) / Math.max(0.05, dur - c - h), 0, 1));
}
// a value through the blow: where it was, loaded, at the hit (and through the carry), home
function through(u, a, load, hit, home){
  return u < 1 ? mix(a, load, u) : u < 2 ? mix(load, hit, u - 1) : u < 3 ? hit : mix(hit, home, u - 3);
}

export function poseBlow(dt, R, vis, kind, age, c, dur){
  const B = BLOWS.kinds[kind];
  const from = stateOf();
  if (from.kind !== kind || age < from.age || G.gt - from.gt > 0.1) begin(from, R, vis);
  from.kind = kind; from.age = age; from.gt = G.gt;
  // (a quick blow has two or three frames to load in: the hand goes as far toward it as a hand can in that time, and strikes from there)
  const far = LOAD * c * WIND;
  const u = clock(age, c, dur), HOME = BLOWS.guard, fists = player.weapon === 'fists';
  R.torso.rotation.set(through(u, from.lean, B.lean[0], B.lean[1], fists ? 0.1 : 0), through(u, from.yaw, B.yaw[0], B.yaw[1], fists ? 0.32 : 0),
    through(u, from.roll, B.roll ? B.roll[0] : 0, B.roll ? B.roll[1] : 0, 0));
  R.torso.position.z = through(u, from.z, B.z[0], B.z[1], 0);
  vis.position.y = -through(u, from.dip, B.dip[0], B.dip[1], fists ? 0.03 : 0);
  R.chest.rotation.y += -R.chest.rotation.y * Math.min(1, dt * 20);
  // the visor stays on the foe while the shoulders turn under it
  R.head.rotation.y += (clamp(-R.torso.rotation.y * 0.85, -0.8, 0.8) - R.head.rotation.y) * Math.min(1, dt * 30);
  frame(R);
  for (const k of ['L', 'R']){
    const A = k === 'L' ? R.armL : R.armR, F = from[k], strikes = B.arm === k || B.arm === 'both', sx = B.arm === 'both' && k === 'L' ? -1 : 1;
    const home = vec(HOME[k], _u);
    if (strikes){
      const at = (P, out) => { vec(P, out); out.x *= sx; if (P === B.load){ const d = out.distanceTo(F.p); if (d > far) out.sub(F.p).multiplyScalar(far / d).add(F.p); } return out; };
      if (u < 1) _p.copy(F.p).lerp(at(B.load, _t), u);
      else if (u < 2){
        const t = u - 1;
        at(B.load, _p); at(B.hit, _t); reachOf(A, _t, B.reach);
        if (B.via){ at(B.via, _e); _p.multiplyScalar((1 - t) * (1 - t)).addScaledVector(_e, 2 * t * (1 - t)).addScaledVector(_t, t * t); }
        else _p.lerp(_t, t);
      }
      else if (u < 3){ at(B.hit, _p); reachOf(A, _p, B.reach); at(B.on, _t); reachOf(A, _t); 
        // round the shoulder, not straight across: the arm stays long as it carries through
        _u3.copy(A.sh.position).applyQuaternion(_q).add(_o);
        const far = mix(_p.distanceTo(_u3), _t.distanceTo(_u3), u - 2);
        _p.lerp(_t, u - 2).sub(_u3).setLength(far).add(_u3);
      }
      else { at(B.on, _p); reachOf(A, _p); _p.lerp(home, u - 3); }
      const e0 = at(B.elbow[0], _t), g = k === 'L' ? HOME.elbowL : HOME.elbowR;
      if (u < 1) _e.copy(F.e).lerp(e0, u); else if (u < 2) _e.copy(e0).lerp(at(B.elbow[1], _t), u - 1);
      else { at(B.elbow[1], _e); if (u > 3) _e.lerp(vec(g, _t), u - 3); }
    } else {
      const t = B.keep ? 0 : Math.min(1, u);   // the free hand up to its guard as the blow is loaded, and it stays there
      _p.copy(F.p).lerp(home, t); _e.copy(F.e).lerp(vec(k === 'L' ? HOME.elbowL : HOME.elbowR, _t), t);
    }
    clearOf(A, _p);
    solveArm(A, toChest(_p), _e.applyQuaternion(_u4.copy(_q).invert()));
    A.wr.quaternion.slerp(_id, Math.min(1, dt * 30));
  }
  player._blowPose = !(player.meleeSkip > 0);   // (one that picks up AT the impact, out of a charge, is still blended into)
}
// a hand never folds right up against its own shoulder (as the trunk turns behind a still guard): it is held off ahead of it
const FOLD = 0.27, LOAD = 11, WIND = 0.36;   // LOAD: m/s, the quickest a fist is drawn back; WIND: share of the time to the hit spent drawing it back, the rest is the fist on its way
function clearOf(A, v){
  _u2.copy(A.sh.position).applyQuaternion(_q).add(_o);
  _u3.subVectors(v, _u2); const flat = _u3.x * _u3.x + _u3.y * _u3.y, z = Math.sqrt(Math.max(0, FOLD * FOLD - flat));
  if (_u3.lengthSq() < FOLD * FOLD) v.z = _u2.z + z;
}
// a point past the arm's reach is brought in to it; with `far` it is an aim, and the hand goes that much of the arm toward it
function reachOf(A, v, far){
  _u2.copy(A.sh.position).applyQuaternion(_q).add(_o);
  const d = v.distanceTo(_u2), most = (DIM.upper + DIM.fore) * (far || 0.99);
  if (far || d > most) v.sub(_u2).multiplyScalar(most / Math.max(d, 1e-3)).add(_u2);
  return v;
}
