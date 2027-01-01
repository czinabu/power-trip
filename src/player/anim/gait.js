// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Planted-foot gait: the stride clock advances by distance travelled, each foot follows the hero's own stride
// (data/strides.js, worked out in anim/stride.js), whose ground contact moves back at exactly the body's speed, and
// two-bone leg IK puts the ankle on that path. So feet plant and push instead of skating, steps lengthen and quicken with
// speed, walking has both feet down for a moment and running has a flight phase. Going sideways the hips turn to the way he
// is going; going backwards the same stride runs in reverse, toes first. Also tracks acceleration (animation.js poseBody).

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player, shared } from '../../state.js';
import { GAIT } from '../../data/movement.js';
import { DIM } from '../model/rig.js';
import { groundAt, STEP_UP } from '../../world/collision.js';
import { strideAt, strideFoot, strideBody } from './stride.js';
import { strideName } from './runs.js';
import { footDust } from '../../fx/footdust.js';
import { strideOn } from './cut-stride.js';

const TAU = Math.PI * 2, LEG = DIM.thigh + DIM.shin;
const _inv = new THREE.Matrix4(), _hinv = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _h = new THREE.Vector3();
const SCALE = 1.18;                                   // hero model scale (model/index.js): world metres → rig units
export const ANK = DIM.hipY - 0.06 - DIM.thigh - DIM.shin;   // ankle height above the floor with the legs straight
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* The ankle's resting height (world y) for a foot planted at (x, z): on whatever it stands on there, a step up at most
   STEP_UP above the body's support and at most GAIT.reachDown below it (a foot off an edge hangs, toes down). Also
   records how far the lowest foot sits below the support this frame, so the hips can sink to reach it. */
export function floorAt(x, z, i){
  const base = player.group.position.y;
  const d = shared.riding ? 0 : clamp(groundAt(x, z, base + STEP_UP) - base, -GAIT.reachDown, STEP_UP);   // (in a ship's hatch he stands on the ship, however far down the ground is)
  (player._footDrop || (player._footDrop = [0, 0]))[i] = d;
  return base + d + ANK * SCALE;
}

/* Advance the stride clock and acceleration estimate. `speed` is ground speed (m/s). Returns the gait state the
   pose needs this frame; player.runPhase follows the clock so the arm pump and run twist stay in step. `cut` = a Jedi's cut
   thrown on the run (anim/cut-stride.js runningCut): then a foot comes down as the blade lands. */
export function advanceGait(dt, speed, style, cut = null){
  const g = player._gait || (player._gait = { cyc: 0, step: GAIT.step[0], ax: 0, az: 0, pvx: 0, pvz: 0, inT: 0 });
  // acceleration of the steering velocity (impulses like dashes are excluded: the flips own those)
  if (dt > 0){
    const k = 1 - Math.exp(-GAIT.accelSmooth * dt);
    g.ax += ((player.moveVel.x - g.pvx) / dt - g.ax) * k;
    g.az += ((player.moveVel.z - g.pvz) / dt - g.az) * k;
  }
  g.pvx = player.moveVel.x; g.pvz = player.moveVel.z;
  // SETTING OFF — the stride picks up from the feet he is standing on: the one behind is the one that swings first
  if (speed > GAIT.blendFrom && !(g.w > 0) && player.rig){
    const along = L => { _p.setFromMatrixPosition(L.ank.matrixWorld); return _p.x * player.moveVel.x + _p.z * player.moveVel.z; };
    const d = strideAt(strideName(), speed, player.walking).duty;
    g.cyc = Math.floor(g.cyc) + (along(player.rig.legL) < along(player.rig.legR) ? d[0] : d[1] + 0.5);
  }
  // (its shape follows the speed a beat behind: a hard stop crosses from a sprint's stride to a walk's in four frames, and a
  // foot mid-swing jumped through the difference)
  g.shape = g.w > 0 && speed < g.shape ? g.shape + (speed - g.shape) * Math.min(1, dt * GAIT.shapeRate) : speed;
  const mc = strideAt(strideName(), g.shape, player.walking), W = player._weight, rev = W ? W.rev : 0;
  // (going backwards or crossing over sideways the steps are shorter and quicker)
  const stepWant = mc.stride / 2 * (style.amp || 1) * (1 - GAIT.backStep * rev) * (1 - GAIT.sideStep * (g.side || 0));
  g.step += (stepWant - g.step) * Math.min(1, dt * (cut ? 20 : 6));   // eased, so a speed change doesn't jolt the foot targets, and the first steps off the mark are short
  g.step = Math.max(g.step, speed / GAIT.cadence);       // ...but never a blur of feet
  g.cyc += cut ? strideOn(g, cut, speed, dt) : speed * dt / (2 * g.step);                   // one cycle = two steps
  g.dt = dt;
  g.mc = mc;
  g.dutyF = mc.duty;
  g.body = strideBody(mc, g.cyc % 1, g.body || {});   // the pelvis, chest and arms for this moment of the stride
  g.lift = style.lift || 1;
  g.amp = style.amp || 1;
  g.mcLift = style.mcLift ?? 1;   // (a guard walk keeps the feet lower: animation.js)
  // (a hard start is at full speed in two frames and a hard stop at none in four: the legs take a beat to fall into the
  // stride, and to come out of it)
  g.w = clamp(smooth(GAIT.blendFrom, GAIT.blendTo, speed), (g.w || 0) - dt * (GAIT.blendOut + (W ? W.b * GAIT.brakeOut : 0)), (g.w || 0) + dt * GAIT.blendIn);
  // (stopping, a foot kicked up behind him stays up there for the stand to take over: it isn't let down as the stride fades)
  g.up = Math.max(g.w, (g.up || 0) - dt * GAIT.liftOut);
  player.runPhase = g.cyc * TAU - Math.PI / 2;
  return g;
}

/* Hip height offset for the gait: a runner's legs never straighten under him, and the hips dip as each foot takes his
   weight and rise as he leaves the ground (`style.bob`: how much of that a form shows; a longer stride sits lower). */
export function gaitHipOffset(g, style){
  if (!g || !(g.w > 0) || !g.mc) return 0;
  return (g.body.y * Math.sqrt((style.bob || 0.4) / 0.4) - (1 - g.mc.hipH) * LEG - Math.max(0, g.amp - 1) * 0.14) * g.w;
}

/* Leg angles for both feet on their gait paths. `fwd`/`right` is the direction of travel in the body's frame (unit).
   The path is followed in the body's frame (lean-compensated, so the feet stay on the floor under a leaning body),
   but a foot in its stance is LOCKED where it touched down in the world: the path alone would drag it when the
   speed or the stride shape changes under it (a hard stop, a turn). Its swing then starts from wherever the lock
   left it and blends back onto the path. `base` ([[x, z], [x, z]] per foot, rig units, body frame) moves each foot's
   track off the plain hip line: a guard walk (data/poses.js FOOTWORK walk) keeps the stance's width and stagger in
   the stride. `hipYaw` is how far the hips are turned toward the way he is going and `rev` how much of him is going
   backwards (anim/stride.js turnHips). Returns [hip pitch, knee bend, hip roll, ankle] for the left leg, then the right. */
const _f = {}, _r = {};
export function gaitLegs(g, fwd, right, R, vis, base = null, hipYaw = 0, rev = 0){
  const out = [], ch = Math.cos(hipYaw), sh = Math.sin(hipYaw);
  // the legs are solved in the pelvis' frame: the captured stride tips and turns the pelvis under the body
  R.hips.updateMatrix();
  _hinv.copy(R.hips.matrix).invert();
  const lean = vis.rotation.x, cl = Math.cos(-lean), sl = Math.sin(-lean);
  // the body leans about its feet, so a lean carries the hips out ahead (a bank, out to the side): the strides run under
  // the HIPS, or a runner leaning into it never gets a foot out in front of him and both legs trail behind
  const hy = R.hips.position.y - 0.06 + vis.position.y / SCALE;
  const cr = Math.cos(vis.rotation.z), sr = Math.sin(vis.rotation.z), hipZ = -sl * hy * GAIT.underHip, hipXo = sr * hy * GAIT.underHip;
  vis.updateWorldMatrix(true, false);
  _inv.copy(vis.matrixWorld).invert();
  const floor = player.group.position.y + ANK * SCALE;
  const locks = g.locks || (g.locks = [null, null]), offs = g.offs || (g.offs = [[0, 0], [0, 0]]);
  // back onto his feet at a run (out of a jump, a slide, a flip): each foot goes on from where the move left it, so the one
  // that comes down stays where it came down and the other eases onto the stride
  const fresh = !g.carry && g.w > 0.5; if (fresh) g.inT = 1;
  const carry = g.carry || (g.carry = [new THREE.Vector3(), new THREE.Vector3()]), paths = g.paths || (g.paths = [null, null]);
  const goes = g.goes || (g.goes = [new THREE.Vector3(), new THREE.Vector3()]), dt = g.dt || 0, ce = Math.exp(-GAIT.carryRate * dt);   // (the carry is let go softly, not at its quickest in the first frame)
  const last = g.last || (g.last = [0, 1].map(() => ({ p: -1, at: new THREE.Vector3() })));   // where in its cycle each foot was a frame ago, and in the world
  [0, 0.5].forEach((off, i) => {                // left foot, then right half a cycle later
    const side = i === 0 ? -1 : 1;
    const p = (g.cyc + off) % 1, d = g.dutyF[i], swing = p >= d, u = swing ? (p - d) / (1 - d) : p / d, SR = 2 * g.step / SCALE;
    // the foot's path: down on it, rolling up over the ball, the heel kicking up, the knee driving through and the reach.
    // Backwards it is the same path run the other way in time: toes down first behind him, rolling back onto the heel
    const f = strideFoot(g.mc, i, p, SR, _f);
    let s = f.s, lift = f.h, toe = f.toe, roll = f.roll;
    if (rev > 0.001){ const b = strideFoot(g.mc, i, (d - p + 1) % 1, SR, _r); s = lerp(s, -b.s, rev); lift = lerp(lift, b.h, rev); toe = lerp(toe, b.toe, rev); roll = lerp(roll, b.roll, rev); }
    if (swing) lift *= 1 + (g.lift - 1) * 0.6 * Math.sin(Math.PI * u);   // (a form's own knee lift)
    lift *= g.up * g.mcLift; toe *= 0.4 + 0.6 * g.mcLift; roll *= g.up * g.mcLift;
    // the path point in the hero group's frame, then into the (leaning) body's frame. The feet run on their own tracks either
    // side of the hips, which turn with them
    const lat = DIM.hipX * side + f.x * (1 - (g.side || 0) * 0.6);
    const gz = s * fwd - lat * sh + hipZ + (base ? base[i][1] : 0), gx = lat * ch + s * right + hipXo + (base ? base[i][0] : 0), gy = ANK + lift - vis.position.y / SCALE;
    const ty = gy * cl - gz * sl;
    _p.set(gx * cr - ty * sr, gx * sr + ty * cr, gy * sl + gz * cl);
    // thrown the other way in a frame (a heavy gun's kick on the run, a knockback), the path jumps: the foot carries over
    // from where it was and eases onto the new stride (setting off, the blend from standing does that already)
    const c = carry[i], was = paths[i];
    _q.copy(goes[i]).addScaledVector(c, GAIT.carryRate).multiplyScalar(dt); c.add(_q).multiplyScalar(ce); goes[i].addScaledVector(_q, -GAIT.carryRate).multiplyScalar(ce);
    if (fresh){ goes[i].set(0, 0, 0); const A = (i ? R.legR : R.legL).ank; A.updateWorldMatrix(true, false); c.setFromMatrixPosition(A.matrixWorld).applyMatrix4(_inv).sub(_p); }
    else if (was && g.w > 0.6 && was.distanceTo(_p) > GAIT.pathJump) c.add(was).sub(_p);
    (was || (paths[i] = new THREE.Vector3())).copy(_p);
    _p.add(c);
    if (!swing){
      // touch down: lock this spot in the world and hold it for the whole stance
      // (slowing down a foot has more of each stride on the floor: one only just off it is put back where it was)
      if (!locks[i] && last[i].p >= 0 && p >= last[i].p){ locks[i] = last[i].at.clone(); locks[i].y = floorAt(locks[i].x, locks[i].z, i); }
      if (!locks[i]){ locks[i] = _p.clone().applyMatrix4(vis.matrixWorld); locks[i].y = floorAt(locks[i].x, locks[i].z, i); const sp = Math.hypot(player.moveVel.x, player.moveVel.z); footDust(locks[i], G.gt - (player.leapDown ?? -9) < 0.8 ? Math.min(sp, 2) : sp, 1, Math.atan2(player.moveVel.x, player.moveVel.z)); }   // a puff of the floor's dust (fx/footdust.js); in the cloud of a Force landing (fx/leap-fx.js) only the print
      else floorAt(locks[i].x, locks[i].z, i);
      // (the body whipped round over a planted foot: past what the leg can reach the foot gives, rather than the hip turning out)
      _q.copy(locks[i]).applyMatrix4(_inv);
      const ox = _q.x - _p.x, oz = _q.z - _p.z, far = Math.hypot(ox, oz);
      offs[i][0] = ox * Math.min(1, GAIT.lockSlip / (far || 1)); offs[i][1] = oz * Math.min(1, GAIT.lockSlip / (far || 1));   // how far the lock is off the path, for the lift-off
      const off = g.off || (g.off = [0, 0]);   // (dragged off its spot it comes up and steps there, not skids)
      off[i] += ((far > GAIT.lockSlip ? 1 : 0) - off[i]) * Math.min(1, (g.dt || 0) * GAIT.unstick);
      if (far > GAIT.lockSlip){
        const k = GAIT.lockSlip / far, y = locks[i].y;
        _q.x = _p.x + ox * k; _q.z = _p.z + oz * k;
        locks[i].copy(_q).applyMatrix4(vis.matrixWorld); locks[i].y = y;
      }
      _p.copy(locks[i]).applyMatrix4(_inv);
      _p.y += lift + off[i] * GAIT.unstickLift; _p.z += roll * ch; _p.x += roll * sh;   // the heel comes up over the planted ball of the foot
    } else {
      // lift off from where the lock actually was beside the path (`offs`, measured while it stood), then ease back onto the path
      // through the swing. (Measured on the first frame in the air instead, the foot hung back a frame's run and flicked the knee straight.)
      locks[i] = null;
      const fade = 1 - u * u * (3 - 2 * u);
      _p.x += offs[i][0] * fade; _p.z += offs[i][1] * fade;
      // over a step or an edge the swing rides the ground under it
      _q.copy(_p).applyMatrix4(vis.matrixWorld);
      _p.y += (floorAt(_q.x, _q.z, i) - floor) / SCALE;
    }
    last[i].p = p; last[i].at.copy(_p).applyMatrix4(vis.matrixWorld);
    _h.copy(_p).applyMatrix4(_hinv);   // into the pelvis' frame, from its hip joint
    out.push(solveLeg(_h.z, _h.y + 0.06, _h.x - DIM.hipX * side, toe - lean - R.hips.rotation.x));
  });
  return out;
}

/* BOOTS ON THE FLOOR — a pose made of joint angles (a slide, a kneel) knows nothing of the ground, and on longer or shorter
   legs a boot ends up under it. Any ankle lower than a boot's height above the hero's footing is brought up onto it, the
   leg solved again to reach there and the foot keeping its angle. `k01` = how much of the way. */
export function feetClearFloor(R, vis, k01 = 1){
  vis.updateWorldMatrix(true, true);
  const low = player.group.position.y + ANK * SCALE * 0.75;
  _hinv.copy(R.hips.matrixWorld).invert();
  for (const [L, side] of [[R.legL, -1], [R.legR, 1]]){
    _p.setFromMatrixPosition(L.ank.matrixWorld);
    if (_p.y >= low) continue;
    _p.y += (low - _p.y) * k01; _p.applyMatrix4(_hinv);
    const was = L.hip.rotation.x + L.knee.rotation.x, [h, k, r] = solveLeg(_p.z, _p.y + 0.06, _p.x - DIM.hipX * side, 0);
    L.hip.rotation.x = h; L.knee.rotation.x = k; L.hip.rotation.z = r;
    L.ank.rotation.x += was - h - k;
  }
}

/* THE STRIDE UNDER A BODY STILL MOVING OVER IT (anim/inertia.js, out of a dash): the ankles where the stride put them, in the world, and
   the legs solved again to reach them once the body has been shifted. The boots keep the way they are held as they are shown */
export function anklesOf(R, out){ [R.legL, R.legR].forEach((L, i) => { L.ank.updateWorldMatrix(true, false); out[i].setFromMatrixPosition(L.ank.matrixWorld); }); return out; }
const _fq = new THREE.Quaternion(), _fk = new THREE.Quaternion();
export function anklesTo(R, at){ legTo(R, 0, at[0]); legTo(R, 1, at[1]); }
/* ...one leg of them */
export function legTo(R, i, at){
  const L = i ? R.legR : R.legL;
  R.hips.updateWorldMatrix(true, false); _p.copy(at).applyMatrix4(_hinv.copy(R.hips.matrixWorld).invert());
  const [h, k, r] = solveLeg(_p.z, _p.y + 0.06, _p.x - DIM.hipX * (i ? 1 : -1), 0);
  _fq.copy(L.hip.quaternion).multiply(L.knee.quaternion).multiply(L.ank.quaternion);   // (the boot, by the hips)
  L.hip.rotation.set(h, 0, r); L.knee.rotation.set(k, 0, 0);
  L.ank.quaternion.copy(_fk.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert().multiply(_fq));
}

/* ...and no boot goes through the floor on its way there. Coming down into a run his knees give faster than the legs are blended into the
   stride, so an ankle lower than the floor lets it be is brought up; and the toes are held up as far as the ankle's height asks. True if one was */
const TOES = 0.13 * SCALE, SLACK = 0.03, _up = [new THREE.Vector3(), new THREE.Vector3()];
export function bootsUp(R){
  const y0 = player.group.position.y + ANK * SCALE - SLACK, d = player._footDrop; let any = false;
  [R.legL, R.legR].forEach((L, i) => {
    L.ank.updateWorldMatrix(true, false); _up[i].setFromMatrixPosition(L.ank.matrixWorld);
    const low = y0 + (d ? d[i] : 0); if (_up[i].y < low){ _up[i].y = low; any = true; }
  });
  if (any) anklesTo(R, _up);
  [R.legL, R.legR].forEach((L, i) => {
    if (any) L.ank.updateWorldMatrix(true, false);
    const e = L.ank.matrixWorld.elements, q = Math.asin(clamp(-e[9] / Math.hypot(e[8], e[9], e[10]), -1, 1));
    const most = Math.asin(clamp((e[13] - y0 - (d ? d[i] : 0)) / TOES, 0, 1)); if (q > most){ L.ank.rotateX(most - q); any = true; }
  });
  return any;
}

/* A MOVE RUNS ON INTO THE STRIDE (a dash with the key held: anim/dash-feet.js): the clock is set by its feet. Foot `i` came down `t`
   seconds ago, or comes down in `t` if it is still in the air */
export function gaitPhase(i, t, air){
  const g = player._gait; if (!g) return;
  const T = 2 * g.step / Math.max(1, Math.hypot(player.moveVel.x, player.moveVel.z)), p = clamp(t / T, 0, 0.45);
  g.cyc = Math.floor(g.cyc) + 1 + (air ? -p : p) - (i ? 0.5 : 0);
}

/* Drop the stance locks (the gait isn't driving the legs). */
export function releaseGait(g){ if (!g) return; g.locks = g.paths = g.carry = g.goes = g.offs = null; if (g.last) g.last[0].p = g.last[1].p = -1; }

/* SOFT KNEES — a two-bone leg's knee turns infinitely fast as the leg comes straight, so a foot reaching the end of its
   stride snapped the knee locked in one frame and unlocked in the next. The last LEG_SOFT of the reach is eased onto
   instead: the leg nears straight and never locks (the heel gives the centimetre back). */
const LEG_SOFT = 0.045;
export function softReach(d, L){
  const from = L - LEG_SOFT;
  return d <= from ? d : L - LEG_SOFT * Math.exp(-(d - from) / LEG_SOFT);
}

// two-bone IK: thigh then shin, the knee bending forward. dz forward, dy down (negative), dx to the body's right.
// The hip rolls the leg out to the side first (rotation.z, applied before the pitch), so the whole hip→ankle length
// reaches the target: a wide stance's feet land where they're put instead of falling in under the hips.
// Returns [hip pitch, knee bend, hip roll, ankle].
export function solveLeg(dz, dy, dx, toe){
  const a = DIM.thigh, b = DIM.shin;
  const D = softReach(clamp(Math.hypot(dz, dy, dx), 0.2, 9), a + b);
  const bend = Math.PI - Math.acos(clamp((a*a + b*b - D*D) / (2*a*b), -1, 1));
  const alpha = Math.acos(clamp((a*a + D*D - b*b) / (2*a*D), -1, 1));         // thigh ahead of the hip→ankle line
  const down = D * Math.cos(alpha);                                           // the leg's reach down its own line
  const sr = clamp(dx / Math.max(down, 1e-4), -0.85, 0.85), roll = Math.asin(sr);
  const toward = Math.atan2(dz, -dy);                                        // forward of straight down
  const hip = -(toward + Math.atan2(Math.sin(alpha), Math.cos(alpha) * Math.cos(roll)));
  return [hip, bend, roll, -(hip + bend) + toe];
}
