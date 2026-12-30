// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Footing at a standstill and at walking pace: each foot stays locked where it is on the floor, and when the body
// turns or shifts so far that a foot is out of place (stopping out of a run, turning on the spot, sinking into a
// guard, stepping into a cut) that foot takes a quick step to where the stance wants it, one foot at a time. The
// gait (gait.js) takes over as speed builds; animation.js blends the two by speed.

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player, isGunner } from '../../state.js';
import { FOOTING } from '../../data/movement.js';
import { DIM } from '../model/rig.js';
import { STRIDE_FEEL } from '../../data/strides.js';
import { hipsCarry } from './hips-turn.js';
import { solveLeg, ANK, floorAt } from './gait.js';

const SCALE = 1.18, BALL = 0.13, HEEL = 0.95, LEG = (DIM.thigh + DIM.shin) * SCALE * 0.975;   // (rig units from the ankle to the ball of the foot; how far the heel can come up, rad; what a leg reaches short of locking, m)
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler();
const _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _t = new THREE.Vector3();

/* Where the stance would put a foot (vis frame): forward kinematics of the stance's joint angles, dropped onto the
   floor. h = hip pitch, k = knee bend, r = hip roll, side = -1 left / +1 right. */
export function restLocal(h, k, r, side, out){
  const a = DIM.thigh, b = DIM.shin;
  const down = a * Math.cos(h) + b * Math.cos(h + k);
  return out.set(DIM.hipX * side + Math.sin(r) * down, ANK, -(a * Math.sin(h) + b * Math.sin(h + k)));
}

/* Forget the locks (the gait or the air owns the legs); the next idle frame re-plants from where the feet are. */
export function releaseFooting(){ player._footing = null; }

/* Leg angles for the idle/slow footing. `still` = the stance's [Lhip, Lknee, Rhip, Rknee], `splay` = [Lroll, Rroll].
   Returns [hip pitch, knee bend, hip roll, ankle pitch, ankle yaw] per leg. */
export function footingLegs(dt, R, vis, still, splay){
  vis.updateWorldMatrix(true, false);
  const M = vis.matrixWorld;
  _inv.copy(M).invert();
  const yaw = player.faceYaw + vis.rotation.y;
  let F = player._footing;
  if (!F){
    // plant where the feet are now; a foot still in the air finishes its step down to the stance
    F = player._footing = { feet: [R.legL, R.legR].map((L, i) => {
      L.ank.updateWorldMatrix(true, false);
      const p = new THREE.Vector3().setFromMatrixPosition(L.ank.matrixWorld);
      return { at: p, yaw, step: p.y > floorAt(p.x, p.z, i) + 0.04 ? { from: p.clone(), t: 0, dur: player._weight && player._weight.bw > 0.4 ? STRIDE_FEEL.brake.step : FOOTING.stepTime } : null };
    }), last: 0 };
  }
  // a spinning cut whips the whole body round faster than feet could step: they pivot with it
  // (the hips' own share of a cut or a guard isn't one: they turn over planted feet, anim/hips-turn.js)
  const own = vis.rotation.y - hipsCarry(), spin = Math.atan2(Math.sin(own - (F.visYaw ?? own)), Math.cos(own - (F.visYaw ?? own)));
  F.visYaw = own;
  if (Math.abs(spin) > FOOTING.spinRate * dt){
    const c = Math.cos(spin), sn = Math.sin(spin), o = player.group.position;
    const turn = v => { const x = v.x - o.x, z = v.z - o.z; v.x = o.x + x * c + z * sn; v.z = o.z - x * sn + z * c; };
    for (const f of F.feet){ turn(f.at); if (f.step) turn(f.step.from); f.yaw += spin; }
  }
  // a grounded cut (jedi/combat.js stepIntoCut) steps INTO the strike: the lead foot (the back foot for a back
  // strike) lifts as the cut starts and plants as the blade lands, where the body will finish its drive
  const sw = player.atkT > 0 && player.swing;
  if (sw && sw.travel && F.cut !== sw){
    F.cut = sw;
    const lead = (sw.back ? 1 : 0) ^ ((player._toeOut || 0) < 0 ? 1 : 0), f = F.feet[lead];
    f.step = { from: f.at.clone(), t: 0, dur: Math.max(0.1, sw.dur * FOOTING.cutStrike), cut: sw.travel };
    F.last = lead;
  }
  const legs = [[still[0], still[1], splay[0], -1], [still[2], still[3], splay[1], 1]];
  // STOPPING out of a run: the foot nearest the front is thrown out ahead of him to take his weight, the other left behind, and as he
  // comes up out of it they step in under the stance (anim/stride.js stepWeight)
  const W = player._weight, B = STRIDE_FEEL.brake, brace = W && W.b > 0.02 && !(player.atkT > 0) ? W.b : 0;
  if (brace && W.lead < 0){ const on = i => F.feet[i].at.x * W.dx + F.feet[i].at.z * W.dz; W.lead = on(0) > on(1) ? 0 : 1; }
  // where each foot belongs, in the world, and how far out of place it is
  const want = legs.map(([h, k, r, side], i) => {
    const p = restLocal(h, k, r, side, new THREE.Vector3()).applyMatrix4(M);
    // drifting slowly: aim the step a little ahead so it isn't immediately out of place again
    p.x += player.moveVel.x * FOOTING.lead; p.z += player.moveVel.z * FOOTING.lead;
    if (brace){ const s = (i === W.lead ? B.ahead : -B.behind) * brace; p.x += W.dx * s; p.z += W.dz * s; }
    p.y = floorAt(p.x, p.z, i);   // onto whatever is there: the floor, a step, a crate top
    return p;
  });
  const err = F.feet.map((f, i) => Math.hypot(f.at.x - want[i].x, f.at.z - want[i].z));
  // which way each foot points: ahead, the rear one turned out by the stance (data/poses.js FOOTWORK back; the rig is mirrored)
  const out = player._toeOut || 0, m = vis.scale.x < 0 ? -1 : 1, yaws = [yaw + (out < 0 ? out * m : 0), yaw + (out > 0 ? out * m : 0)];
  const yawErr = F.feet.map((f, i) => Math.abs(Math.atan2(Math.sin(yaws[i] - f.yaw), Math.cos(yaws[i] - f.yaw))));
  // one foot steps at a time: the one most out of place, alternating when they tie
  if (!F.feet[0].step && !F.feet[1].step){
    const score = i => Math.max(err[i] / FOOTING.reach, yawErr[i] / FOOTING.turn);
    let i = score(0) > score(1) + 0.05 ? 0 : score(1) > score(0) + 0.05 ? 1 : 1 - F.last;
    if (score(i) > 1){
      F.feet[i].step = { from: F.feet[i].at.clone(), t: 0, dur: (brace > 0.5 ? B.step : FOOTING.stepTime * (0.8 + 0.4 * clamp(err[i] / 0.5, 0, 1))) };
      F.last = i;
    }
  }
  return F.feet.map((f, i) => {
    let toe = 0;
    if (f.step){
      // the step: lift, carry and set down on the target, which follows the body until the foot lands
      const s = f.step;
      s.t += dt;
      const u = clamp(s.t / s.dur, 0, 1), e = u * u * (3 - 2 * u);
      _t.copy(want[i]);
      if (s.cut){ _t.x += s.cut.x * (1 - s.cut.done); _t.z += s.cut.z * (1 - s.cut.done); }   // where the drive ends
      f.at.lerpVectors(s.from, _t, e);
      f.at.y = Math.max(s.from.y + (want[i].y - s.from.y) * e, Math.min(s.from.y, want[i].y)) + Math.sin(Math.PI * u) * FOOTING.lift;
      f.yaw += Math.atan2(Math.sin(yaws[i] - f.yaw), Math.cos(yaws[i] - f.yaw)) * Math.min(1, dt / Math.max(s.dur - s.t, dt));
      toe = Math.sin(Math.PI * u) * 0.35;
      if (u >= 1){ f.at.y = want[i].y; f.yaw = yaws[i]; f.step = null; }
    }
    else floorAt(f.at.x, f.at.z, i);   // (keeps the hips' reach-down current for a planted foot)
    // carried further than a lunge from its hip (a finisher that runs right past the foe) the foot is dragged after him,
    // or the legs open into the splits
    _t.set(DIM.hipX * (i === 0 ? -1 : 1), R.hips.position.y - 0.06, 0).applyMatrix4(M);
    const fx = f.at.x - _t.x, fz = f.at.z - _t.z, far = Math.hypot(fx, fz);
    // (and no further than the leg reaches with the heel up: past that a foot left behind hung in the air; now its toe drags)
    const tall = _t.y - f.at.y - BALL * Math.sin(HEEL) * SCALE, reach = f.step || isGunner() ? FOOTING.stretch : Math.min(FOOTING.stretch, Math.sqrt(Math.max(0.04, LEG * LEG - tall * tall)) + BALL * (1 - Math.cos(HEEL)) * SCALE);
    if (far > reach){ f.at.x = _t.x + fx / far * reach; f.at.z = _t.z + fz / far * reach; }
    // the planted (or stepping) foot into the body's frame, relative to the hip joint
    _v.copy(f.at); _v.y += Math.max(0, vis.position.y);   // a hop in the cut (Ataru's leap) carries the feet up with it; a dip bends the knees, not the boots into the floor
    _v.applyMatrix4(_inv);
    const side = i === 0 ? -1 : 1;
    const hipY = R.hips.position.y - 0.06;
    // the standing weight shift (player/animation.js IDLE_SHIFT) carries the hips over the planted feet: the foot taken
    // into the shifted, tipped hips' frame, so the legs take it up and the feet stay where they are
    // (and so is what a cut does with the hips: they travel over the feet)
    const ho = !isGunner() && player._hipOff; if (ho){ _v.x -= ho.x; _v.z -= ho.z; }
    const ws = player._idleShift;
    if (ws){
      _v.x -= ws.x;
      const c = Math.cos(-ws.roll), sn = Math.sin(-ws.roll), x = _v.x, y = _v.y - R.hips.position.y;
      _v.x = x * c - y * sn; _v.y = R.hips.position.y + x * sn + y * c;
    }
    // THE HEEL COMES UP: a planted foot the leg can't reach flat rolls up onto its ball, the toes still on the floor
    if (!f.step && !toe && !isGunner()){
      const dx = _v.x - DIM.hipX * side, L = LEG / SCALE;
      if (Math.hypot(dx, _v.y - hipY, _v.z) > L){
        let a = 0, b = HEEL;
        const lift = q => Math.hypot(dx, _v.y + BALL * Math.sin(q) - hipY, _v.z + BALL * (1 - Math.cos(q)));
        for (let n = 0; n < 7; n++){ const m = (a + b) / 2; if (lift(m) > L) a = m; else b = m; }
        toe = b;
      }
      toe = f.heel = (f.heel || 0) + (toe - (f.heel || 0)) * Math.min(1, dt * 40);
      _v.y += BALL * Math.sin(toe); _v.z += BALL * (1 - Math.cos(toe));
    } else f.heel = toe;
    const out = solveLeg(_v.z, _v.y - hipY, _v.x - DIM.hipX * side, toe - vis.rotation.x);
    // a locked foot keeps its heading in the world: it turns at the ankle instead of spinning with the body
    const most = FOOTING.turn + Math.abs(player._toeOut || 0), tw = clamp(Math.atan2(Math.sin(f.yaw - yaw), Math.cos(f.yaw - yaw)), -most, most) * (vis.scale.x < 0 ? -1 : 1);
    if (isGunner()) out.push(tw);
    else {   // ...and it is flat on the floor whichever way it points: the leg's lean out to the side is taken off at the ankle too
      _q.setFromEuler(_e.set(-vis.rotation.x, 0, 0)).multiply(_q2.setFromEuler(_e.set(0, tw, 0))).multiply(_q2.setFromEuler(_e.set(toe, 0, 0)));
      _q2.setFromEuler(_e.set(out[0], 0, out[2])).multiply(_q3.setFromEuler(_e.set(out[1], 0, 0))).invert().multiply(_q);
      _e.setFromQuaternion(_q2); out[3] = _e.x; out.push(_e.y, _e.z);
    }
    return out;
  });
}
