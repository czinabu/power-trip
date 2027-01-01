// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The troopers' legs: the hero's locomotion (player/anim/gait.js and footing.js) on the enemy rig. The same
// motion-captured stride is played by distance travelled, sized to the trooper's leg; a foot on the ground is
// locked where it touched down in the world, and two-bone IK puts each ankle on its target. So a trooper walks
// when it prowls and runs when it charges, plants and brakes to a stop, steps round when it turns on the spot,
// strafes and backpedals on the same paths, and stands each foot on what is under it (the hips sink to let the
// lower one reach). The body inside (vis) takes the stride's bob and sway and leans with acceleration.
//
// Driven from the unit's MEASURED motion, so every state that moves it (a chase, a lunge, a fuse run, the pursuit
// quarry on its path) gets real footwork without the AI doing anything for it.

import * as THREE from 'three';
import { clamp } from '../utils.js';
import { GAIT, FOOTING } from '../data/movement.js';
import { groundAt, STEP_UP } from '../world/collision.js';
import { LEG, mocapStride, mocapFoot, mocapBody } from '../player/anim/mocap.js';
import { LEG_E } from './mesh.js';
import { solveEnemyLeg } from './leg-ik.js';
import { fallOf } from './upper.js';
import { idleBody } from './idle.js';
import { footDust } from '../fx/footdust.js';

const THIGH = LEG_E.hipY - LEG_E.kneeY, SHIN = LEG_E.kneeY - LEG_E.ankY, LEG_L = THIGH + SHIN;   // model units
const HERO_SCALE = 1.18, LEG_M = LEG * HERO_SCALE;   // the hero's leg in metres (the clips are sized to it)
const K = LEG_L / LEG;                               // trooper model units per hero rig unit
const _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _d = new THREE.Vector3();
const FIGHTS = { windup: 1, gear: 1.1, strike: 1.25, recover: 0.8, stagger: 0.7, leapwind: 1.2, lungewind: 1.3, lock: 1.2 };   // how wide each state stands (1: STANCE_Z)
const STANCE_Z = [0.17, 0.2], HIPS_OVER = 0.95;   // the front foot's and the rear foot's place off the hips (model units) · how much of a lean the hips give back
/* GOING SIDEWAYS the hips turn toward the way it goes, as anybody's do, and the chest stays on its target: the knees lead, one
   foot passes in front of the other instead of through it. `share` of the way round, `most` radians · `back` past this far round
   it is going backwards, and the hips turn the other way · `lane` how much further apart the feet pass · `short` shorter, quicker steps (not at a run) */
const HIPS = { share: 0.75, most: 1.05, back: 1.95, lane: 0.5, short: 0.25, rate: 9, from: 0.35 };
/* A SIDESTEP — slower than that, sideways, the hips stay square and the feet never pass: the near foot reaches out, the other
   closes up to it. `under`/`over` m/s it takes over at and lets go at · `stride` m the body goes for the pair of steps ÷ 2 (hero's leg) ·
   `half` how far each foot stands off the middle (model units) · `close` how much sooner the second foot follows · `full` m/s of a whole step */
const SIDE = { under: 1.5, over: 1.75, stride: 0.29, half: 0.25, close: 0.1, full: 0.7, rate: 10 };
const CUT_STEP = 0.13;                  // s a foot takes to step in with a cut
const FOOT_JUMP = 0.1, FOOT_EASE = 16;  // a foot's target breaking by this far in a frame (m) is eased to at this rate
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (cur, want, dt, rate) => cur + (want - cur) * (1 - Math.exp(-rate * dt));

/* Pose a unit's legs for this frame, after it has moved. `o` holds the gait state (an enemy, the quarry), `g` is
   its group (enemies/mesh.js). mode: 'ground' (run), 'walk' (the prowl: held to the captured walk at any pace),
   'air' (jet troopers, a leap: the legs hang) or 'off' (a state that owns the whole body: they relax straight). */
export function updateLegs(o, g, dt, mode = 'ground'){
  const u = g.userData, vis = u.vis;
  if (!u.thighL || !vis || !(dt > 0)) return;
  const L = o.legs || (o.legs = { cyc: 0, step: 0.5, vx: 0, vz: 0, ax: 0, az: 0, px: g.position.x, pz: g.position.z,
                                  locks: [null, null], offs: [[0, 0], [0, 0]], foot: null, ank: [null, null], drop: [0, 0], carry: [0, 1].map(() => ({ off: new THREE.Vector3(), v: new THREE.Vector3() })),
                                  lean: 0, bank: 0, bob: 0, sway: 0 });
  // gs: the group's world scale; ls: how much bigger this rig's legs are inside it (the bosses' 1.4x body, mesh.js legScale; a brute's longer legs on an ordinary body, u.frame: mesh.js GIANT);
  // sc: both, for lengths in metres. A heavy unit (u.gait, the bosses) softens the stride's bob and lean and thuds.
  const gs = g.scale.x, F0 = u.frame, thigh = F0 ? F0.thigh : THIGH, shin = F0 ? F0.shin : SHIN, ls = (u.legScale || 1) * (F0 ? F0.long : 1), li = ls / (F0 ? F0.size : 1), sc = gs * ls, T = u.gait || null, Kl = K * ls;
  // stood on something that moves (o.deck: a truck's bed, game/twists/convoy.js): the feet ride with it, and it isn't walking
  if (o.deck){
    const cx = g.position.x - L.px, cy = g.position.y - (L.py ?? g.position.y), cz = g.position.z - L.pz;
    for (const p of [...L.locks, ...L.ank, ...L.carry.map(c => c.raw), ...(L.foot ? L.foot.feet.flatMap(f => [f.at, f.step && f.step.from]) : [])]) if (p){ p.x += cx; p.y += cy; p.z += cz; }
    L.px = g.position.x; L.pz = g.position.z;
  }
  L.py = g.position.y;
  // measured ground velocity, smoothed; a jump in place (a teleport, a respawn) re-plants instead of striding
  let rx = (g.position.x - L.px) / dt, rz = (g.position.z - L.pz) / dt;
  L.px = g.position.x; L.pz = g.position.z;
  if (rx * rx + rz * rz > 900){ rx = rz = 0; L.vx = L.vz = 0; L.locks = [null, null]; L.foot = null; }
  const pvx = L.vx, pvz = L.vz;
  L.vx = ease(L.vx, rx, dt, 14); L.vz = ease(L.vz, rz, dt, 14);
  const ka = 1 - Math.exp(-GAIT.accelSmooth * dt);
  L.ax += ((L.vx - pvx) / dt - L.ax) * ka; L.az += ((L.vz - pvz) / dt - L.az) * ka;
  const legs = [[u.thighL, u.shinL, u.footL], [u.thighR, u.shinR, u.footR]];
  const hipAt = L.hipAt || (L.hipAt = legs.map(([th]) => { th.rotation.order = 'YXZ'; return [th.position.x, th.position.z]; }));
  // the hips turned by `a`: each leg's root goes round with them
  const turnHips = a => { L.hip = Math.abs(a) < 1e-3 ? 0 : a; const c = Math.cos(L.hip), s = Math.sin(L.hip); legs.forEach(([th], i) => { const [x, z] = hipAt[i]; th.position.x = x * c + z * s; th.position.z = z * c - x * s; }); };

  const B = o.bend, slump = B ? B.slump : 0, skid = B ? B.skid : 0;   // moved by the Force (enemies/flung.js)
  if (mode === 'off' || mode === 'air'){
    // nothing to stand on: the feet let go, the legs hang (a little bent in the air) and the body settles.
    // FALLING (a death, a knockdown): the knees give as the body tips, one more than the other, so it folds as it goes
    // down instead of falling like a plank. KNEELING (o.kneel 0 → 1, a boss's death): the knees buckle under it and
    // the body sinks onto them. ON BOTH KNEES (o.knees 0 → 1, on top of it: a boss beaten for good, boss/last-blow.js): both
    // are down on the floor, the shins flat behind, and it has sat back on its heels
    L.locks = [null, null]; L.foot = null; L.ank = [null, null];
    if (L.hip) turnHips(ease(L.hip, 0, dt, 10));
    const f = mode === 'off' ? fallOf(g) : 0, kn = mode === 'off' ? clamp(o.kneel || 0, 0, 1) : 0, both = kn * clamp(o.knees || 0, 0, 1);
    const one = mode === 'off' ? clamp(o.kneelOne || 0, 0, 1) * (1 - f) : 0;   // ON ONE KNEE (enemies/ways/): the left foot flat ahead, the right knee down
    const fwd = g.rotation.x > 0;   // face-down: the hips fold more, on its back the knees lift
    const hip = mode === 'air' ? -0.18 : 0, knee = mode === 'air' ? 0.4 : 0;
    const want = [0, 1].map(i => {
      const fh = f * (fwd ? -0.55 : -0.35) * (i ? 0.55 : 1), fk = f * (fwd ? 0.75 : 1.05) * (i ? 0.45 : 1);
      let h = hip * (i ? 0.6 : 1.2) + fh - kn * (i ? 0.25 : 0.55), k = knee + fk + kn * (i ? 1.75 : 1.55);
      if (both){ h = lerp(h, i ? -1.28 : -1.4, both); k = lerp(k, i ? 2.72 : 2.84, both); }
      if (one){ h = lerp(h, i ? 0.12 : -1.45, one); k = lerp(k, i ? 1.68 : 1.45, one); }
      if (B && B.f){ const t = Math.abs(B.f); h = lerp(h, B.f < 0 ? (i ? -0.95 : -0.6) : (i ? 0.35 : 0.7), t); k = lerp(k, B.f < 0 ? (i ? 0.35 : 0.8) : (i ? 0.5 : 0.9), t); }   // thrown: the legs trail where it came from
      if (skid){ h = lerp(h, i ? -0.72 : -0.28, skid); k = lerp(k, i ? 0.42 : 0.62, skid); }   // heels dug in ahead of it
      if (slump){ h = lerp(h, i ? -1.55 : -1.42, slump); k = lerp(k, i ? 0.12 : 0.38, slump) + slump * (1 - slump) * 2.4; }   // sat down the wall, legs out
      return [h, k];
    });
    legs.forEach(([th, sh, ft], i) => {
      th.rotation.x = ease(th.rotation.x, want[i][0], dt, 10); th.rotation.z = ease(th.rotation.z, 0, dt, 10); th.rotation.y = L.hip || 0;
      sh.rotation.x = ease(sh.rotation.x, want[i][1], dt, 10); ft.rotation.x = ease(ft.rotation.x, lerp(lerp(0.2 * want[i][1] - (kn ? kn * 0.6 : 0), 1.15, both), i ? -0.55 : 0, one), dt, 10);
    });
    // kneeling, the body comes down so the lower of each knee and foot meets the floor
    let drop = 0;
    if (kn > 0 || slump > 0 || skid > 0 || one > 0){
      let low = 0;
      legs.forEach(([th, sh]) => {
        const h = th.rotation.x, k = sh.rotation.x, kneeY = -thigh * Math.cos(h), ankY = kneeY - shin * Math.cos(h + k);
        low = Math.min(low, kneeY - 0.06, ankY);
      });
      drop = Math.max(0, LEG_L + low + slump * 0.1) * ls;   // how much shorter the folded legs stand (sat down: on its seat)
    }
    vis.position.set(0, -drop, 0); vis.rotation.set(0, 0, 0);
    L.lean = L.bank = L.bob = L.sway = 0;
    return;
  }

  // the body's frame: +z forward along its heading, +x to its side
  const yaw = g.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const toWorld = (lx, lz, out) => out.set(g.position.x + (lx * cy + lz * sy) * gs, 0, g.position.z + (-lx * sy + lz * cy) * gs);
  const speed = Math.hypot(L.vx, L.vz);
  const vf = L.vx * sy + L.vz * cy, vr = L.vx * cy - L.vz * sy;
  const base = g.position.y;
  // where an ankle rests at (x, z): on what it stands on, a step up at most STEP_UP, at most reachDown below
  const W = o.worldOrigin;   // (somebody in a room of the linked temple stands by the room's own middle: world/arenas/tython-folk.js)
  const floorAt = (x, z, i) => {
    const d = o.deck || o.flat ? 0 : clamp(groundAt(x + (W ? W.x : 0), z + (W ? W.z : 0), base + STEP_UP) - base, -GAIT.reachDown * sc, STEP_UP);
    L.drop[i] = d;
    return base + d + (F0 ? F0.ank * gs : LEG_E.ankY * sc);
  };
  /* A CUT'S STEP (enemies/duel.js cutStep, a trooper's lunge) carries the body a metre in a tenth of a second. That is one
     long step, not a stride run at a sprint: through the strike the feet are placed, not cycled, and step quicker */
  const lunging = o.state === 'strike';
  L.siding = speed > 0.3 && Math.abs(vr) > Math.abs(vf) * (L.siding ? 1 : 1.3) && speed < (L.siding ? SIDE.over : SIDE.under);
  const sh = L.sh = ease(L.sh || 0, L.siding ? 1 : 0, dt, SIDE.rate);
  L.w = ease(L.w ?? 0, lunging ? 0 : smooth(GAIT.blendFrom, lerp(GAIT.blendTo, SIDE.full, sh), speed), dt, lunging ? 30 : 18);
  const w = L.w < 0.02 ? 0 : L.w > 0.98 ? 1 : L.w;
  const want = [null, null];
  // which way the hips go: with the travel, or away from it when it is more backwards than sideways
  let hipWant = 0;
  if (speed > HIPS.from){
    const way = Math.atan2(vr, vf), far = Math.abs(way);
    if (far < HIPS.back - 0.2) L.rev = false; else if (far > HIPS.back + 0.2) L.rev = true;
    hipWant = clamp((L.rev ? way - Math.sign(way) * Math.PI : way) * HIPS.share, -HIPS.most, HIPS.most) * w * (1 - sh);
  }
  turnHips(ease(L.hip || 0, hipWant, dt, HIPS.rate));
  const hc = Math.cos(L.hip), hs = Math.sin(L.hip), wide = 1 + HIPS.lane * Math.abs(hs);
  const offMid = i => lerp(hipAt[i][0] * wide, Math.sign(hipAt[i][0]) * Math.max(SIDE.half, Math.abs(hipAt[i][0])), sh);
  const hipX = i => offMid(i) * hc, hipZ = i => -offMid(i) * hs;

  // FIGHTING STANCE — swinging, aiming or on guard, it stands with its weapon side back and its feet apart, front to back,
  // so a coil loads the rear foot and a cut comes off it onto the front one
  L.stance = ease(L.stance ?? 0, Math.max(FIGHTS[o.state] || 0, o.stanceFeet ?? (o.stk || 0) * 0.8, o.readyStance || 0), dt, 9);

  // GAIT — the captured stride for this speed, in the hero's measure, then sized to this leg
  let mc = null;
  if (w > 0){
    const vH = speed * LEG_M / (LEG_L * sc);
    mc = mocapStride(vH, mode === 'walk');
    const long = mc.stride / 2 * (mode === 'walk' ? GAIT.walkStride : 1) * (1 - HIPS.short * (1 - smooth(2.5, 4.5, speed)) * Math.abs(vr) / Math.max(speed, 0.3));
    L.step += (lerp(long, SIDE.stride, sh) - L.step) * Math.min(1, dt * 6);
    L.cyc += vH * dt / (2 * L.step);
    const fr = speed > 0.05 ? vr / speed : 0, ff = speed > 0.05 ? vf / speed : 1;
    const lead = vr * hipAt[0][0] > 0 ? 1 : -1;   // (1: the left foot is the near one)
    L.close = ease(L.close || 0, lead * sh * SIDE.close, dt, SIDE.rate);
    [0, 0.5 + L.close].forEach((off, i) => {
      const p = (L.cyc + off) % 1, d = mc.duty[i], swing = p >= d;
      const f = mocapFoot(mc, i, p, 2 * L.step / HERO_SCALE);
      const s = f.s * Kl, fx = f.x * Kl * (1 - sh), lift = f.h * K * w * sc;
      const P = toWorld(hipX(i) + s * fr + fx * hc, hipZ(i) + s * ff - fx * hs, new THREE.Vector3());
      if (!swing){
        // touch down: lock this spot in the world and hold it for the whole stance (the heel rises off it)
        if (!L.locks[i]){
          L.locks[i] = P.clone(); L.locks[i].y = floorAt(P.x, P.z, i);
          if (T && T.step && speed > 1.5) T.step(o, L.locks[i], speed);   // a heavy footfall
          footDust(L.locks[i], speed, (T && T.step ? 1.5 : 0.7) * ls, g.rotation.y);   // a puff of the floor's dust (fx/footdust.js)
        }
        else floorAt(L.locks[i].x, L.locks[i].z, i);
        want[i] = L.locks[i].clone(); want[i].y += lift;
      } else {
        // lift off from where the lock actually is, then ease back onto the path through the swing
        if (L.locks[i]){ L.offs[i][0] = L.locks[i].x - P.x; L.offs[i][1] = L.locks[i].z - P.z; L.locks[i] = null; }
        const uu = (p - d) / (1 - d), fade = 1 - uu * uu * (3 - 2 * uu);
        P.x += L.offs[i][0] * fade; P.z += L.offs[i][1] * fade;
        P.y = floorAt(P.x, P.z, i) + lift;
        want[i] = P;
      }
    });
  } else L.locks = [null, null];

  // FOOTING — standing and slow: each foot stays put, and steps when the body has moved or turned off it
  if (w < 1){
    let F = L.foot;
    if (!F){
      F = L.foot = { feet: [0, 1].map(i => {
        const at = L.ank[i] ? L.ank[i].clone() : toWorld(hipX(i), hipZ(i), new THREE.Vector3());
        if (!L.ank[i]) at.y = floorAt(at.x, at.z, i);
        return { at, yaw, step: null };
      }), last: 0 };
    }
    const ahead = Math.min(FOOTING.lead, 0.25 * sc / Math.max(speed, 1e-3));   // (a lunge's burst of speed doesn't throw the foot past it)
    const rest = [0, 1].map(i => {
      const p = toWorld(hipX(i), hipZ(i) + L.stance * (i ? -STANCE_Z[1] : STANCE_Z[0]) * ls * hc, new THREE.Vector3());
      p.x += L.vx * ahead; p.z += L.vz * ahead;
      p.y = floorAt(p.x, p.z, i);
      return p;
    });
    const angle = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    const score = i => Math.max(Math.hypot(F.feet[i].at.x - rest[i].x, F.feet[i].at.z - rest[i].z) / (FOOTING.reach * sc),
                                angle(yaw - F.feet[i].yaw) / FOOTING.turn);
    // one foot steps at a time: the one most out of place, alternating when they tie
    if (!F.feet[0].step && !F.feet[1].step){
      const s0 = score(0), s1 = score(1);
      const i = s0 > s1 + 0.05 ? 0 : s1 > s0 + 0.05 ? 1 : 1 - F.last;
      if (score(i) > 1){ F.feet[i].step = { from: F.feet[i].at.clone(), t: 0, dur: lunging ? CUT_STEP : FOOTING.stepTime }; F.last = i; }
    }
    F.feet.forEach((f, i) => {
      if (f.step){
        const st = f.step;
        st.t += dt;
        const k = clamp(st.t / st.dur, 0, 1), e = k * k * (3 - 2 * k);
        f.at.lerpVectors(st.from, rest[i], e);
        f.at.y += Math.sin(Math.PI * k) * FOOTING.lift * sc;
        if (k >= 1){ f.at.copy(rest[i]); f.yaw = yaw; f.step = null; }
      } else floorAt(f.at.x, f.at.z, i);
      want[i] = want[i] ? want[i].lerp(f.at, 1 - w) : f.at.clone();
    });
  }
  if (w >= 1) L.foot = null;
  /* a foot that is suddenly wanted somewhere else (a stride broken off, a new step) is carried there over a beat. The break is
     read off the TARGET's own path, never off how far the foot still is from it: a foot that is catching up would read as
     broken off again every frame, run on past its mark and snap back (the slower the frame rate, the worse) */
  const jump = FOOT_JUMP * sc * Math.max(1, dt * 60);
  for (let i = 0; i < 2; i++){
    const A = L.carry[i], P = want[i];
    if (L.ank[i] && A.raw){
      const broke = A.rv && _d.copy(A.raw).addScaledVector(A.rv, dt).distanceTo(P) > jump;
      if (A.rv) A.rv.subVectors(P, A.raw).multiplyScalar(1 / dt); else A.rv = new THREE.Vector3().subVectors(P, A.raw).multiplyScalar(1 / dt);
      A.raw.copy(P);
      if (broke){ A.off.copy(L.ank[i]).addScaledVector(A.v, dt).sub(P); A.rv = null; if (A.off.length() > 1.5 * sc) A.off.set(0, 0, 0); }   // (its new path's speed is known a frame on)
      else A.off.multiplyScalar(Math.exp(-FOOT_EASE * dt));
      P.add(A.off);
      A.v.subVectors(P, L.ank[i]).multiplyScalar(1 / dt).clampLength(0, 12);
    } else { A.off.set(0, 0, 0); A.v.set(0, 0, 0); A.raw = P.clone(); A.rv = null; }
  }

  // the BODY: the stride's bob and sway, the hips sinking to the lower foot, a lean into the speed and with the
  // acceleration (a push to start, a sit-back to stop, a bank into a turn)
  const body = mc ? mocapBody(mc, L.cyc % 1) : null;
  const bob = body ? (body.y - (1 - mc.hipH) * LEG) * Kl * w * (T ? T.bob : 1) : 0;
  const sink = Math.min(0, L.drop[0], L.drop[1]) * GAIT.hipSink / gs;
  L.bob = ease(L.bob, bob - 0.012, dt, 20);
  L.sway = body ? body.sway * Kl * w * (T ? T.bob : 1) : 0;
  const af = L.ax * sy + L.az * cy, ar = L.ax * cy - L.az * sy;
  L.lean = ease(L.lean, (clamp(af * GAIT.accelLean, -GAIT.accelMax, GAIT.accelMax) + Math.min(0.12, Math.max(0, vf) * 0.012) * w) * (T ? T.lean : 1), dt, 12);
  L.bank = ease(L.bank, -clamp(ar * GAIT.accelBank, -GAIT.accelMax, GAIT.accelMax), dt, 12);
  // a cut at the legs buckles the knees for a moment (enemies/damage.js zoneReact): the hips drop, the feet stay planted
  let buckle = 0;
  if (o.buckle > 0){ o.buckle = Math.max(0, o.buckle - dt); buckle = Math.sin(Math.PI * Math.min(1, (0.4 - o.buckle) / 0.4)) * 0.2; }
  // a duellist's low cut sinks the hips under it (enemies/duel.js cutDrop), the feet planted as for a buckle
  // the body leans from its hips, not its heels: they stay over the feet through most of a coil, a blow or a follow-through
  const over = -Math.sin(clamp(g.rotation.x, -0.7, 0.7)) * LEG_E.hipY * ls * HIPS_OVER;
  // standing about: the weight over one leg, then the other, the feet where they are (enemies/idle.js)
  const SB = idleBody(o, LEG_E.hipY * ls), sk = 1 - w;
  vis.position.set(L.sway + (SB ? SB[0] * sk : 0), L.bob + sink - buckle - ((o.cutDrop || 0) + (o.stanceDrop || 0)) / gs - (o.readyDrop || 0) * ls - L.stance * 0.03 * ls - (SB ? SB[2] * sk * ls : 0), over);   // (and its form's crouch: enemies/foestance.js)
  vis.rotation.set(L.lean, 0, L.bank + (body ? body.roll * 0.5 * w : 0) + (SB ? SB[1] * sk : 0));

  // IK — each ankle onto its target, in the body's own frame (so a coil, a lean or a hit reaction never lifts the
  // planted feet off the floor)
  vis.updateWorldMatrix(true, false);
  _inv.copy(vis.matrixWorld).invert();
  const pitch = g.rotation.x + vis.rotation.x;
  legs.forEach(([th, sh, ft], i) => {
    L.ank[i] = want[i];
    _v.copy(want[i]); if (W){ _v.x += W.x; _v.z += W.z; }
    _v.applyMatrix4(_inv);
    const dx = (_v.x - th.position.x) / li, dz = (_v.z - th.position.z) / li;   // (li: ls inside vis, which draws him `size` smaller · solved in the turned hips' own frame)
    const [hip, bend, roll] = solveEnemyLeg(thigh, shin, dz * hc + dx * hs, (_v.y - th.position.y) / li, dx * hc - dz * hs);
    th.rotation.set(hip, L.hip, roll);
    sh.rotation.x = bend;
    ft.rotation.x = -(hip + bend) - pitch * hc;   // the boot stays flat to the ground
  });
}
