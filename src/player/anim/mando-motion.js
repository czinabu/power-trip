// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE MANDALORIAN IN MOTION (numbers and what each is for: data/mando-motion.js). Three things, all shown only:
     · his arms ride the stride one by one: whichever hand has nothing to do swings, while the other shoots or works a gadget
     · in the air the body hangs under the pack: it leans on speed AND on speeding up, the legs trail and arrive late, the
       arms balance it, and a long fall stops being a frozen jump
     · changing guns and venting are something his hand does
   Everything is on springs that start from wherever the last move left the joint, so nothing here needs a blend in.
   Kept on the hero (player._mm), so a stand-in or an ally the game plays has its own. */

import * as THREE from 'three';
import { G, player, isMando } from '../../state.js';
import { clamp } from '../../utils.js';
import { MANDO, MANDO_WEAPONS } from '../../data/mando.js';
import { MANDO_MOTION as MM } from '../../data/mando-motion.js';
import { MIRROR } from '../model/rig.js';

const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => t <= 0 ? a : a.map((v, i) => v + (b[i] - v) * t);

const fresh = () => ({ s: {}, air: false, jetted: false, jetT: 0, coast: 0, fallT: 0, vF: 0, vR: 0, vy: 0, aF: 0, aR: 0, aY: 0, sp: 0, laid: 0, act: null, actK: 0, wpn: null, draw: null });
const mm = () => player._mm || (player._mm = fresh());
// a value on a spring, kept by name; the first time (or after `seed`) it starts where it is told
function spring(M, key, to, dt, [w, z], from = to){
  const S = M.s[key] || (M.s[key] = { x: from, v: 0 });
  const n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n;
  for (let i = 0; i < n; i++){ S.v += (w * w * (to - S.x) - 2 * z * w * S.v) * h; S.x += S.v * h; }
  return S.x;
}
const seed = (M, key, x) => { const S = M.s[key] || (M.s[key] = { x, v: 0 }); S.x = x; S.v = 0; };
const val = (M, key) => M.s[key] ? M.s[key].x : 0;

/* is his body hanging under the pack (or falling a long way) right now? */
export const mandoAir = () => isMando() && !!(player._mm && player._mm.air);

/* Once a frame, before the pose: what he is doing in the air, how he is speeding up, and what his gun hand is at */
export function stepMandoMotion(dt, R, f, r){
  if (!isMando()) return;
  joinLegs(R, 0);
  if (!(dt > 0)) return;
  const p = player, M = mm(), A = MM.air;
  const jets = p.jetActive || p.hovering || p.boosting;
  M.jetT = p.jetActive || p.boosting ? M.jetT + dt : 0;
  // (a tap of the jump lights the pack for a frame or two: that is still a jump)
  const lit = p.hovering || p.boosting || M.jetT > A.tap;
  // AN AIR DODGE is the pack too: one hard kick of it, whatever he was doing in the air
  const kicked = !p.grounded && p.dashT > 0 && p.dodgeKind === 'airdodge';
  if (kicked && M.kickAt !== p.dashStartT){ const v = Math.hypot(p.vel.x, p.vel.z) || 1; M.kickAt = p.dashStartT; M.kickT = 0; M.kx = p.vel.x / v; M.kz = p.vel.z / v; }
  else M.kickT = (M.kickT ?? 9) + dt;
  M.kick = 1 - smooth(A.thrown.hold, A.thrown.gone, M.kickT); if (p.grounded) M.kick = 0;
  if (p.grounded){ M.jetted = false; M.fallT = 0; } else { M.fallT += dt; if (lit || kicked) M.jetted = true; }
  M.coast = jets || p.grounded ? 0 : M.coast + dt;
  const vx = p.moveVel.x + p.vel.x, vz = p.moveVel.z + p.vel.z, vF = vx * f.x + vz * f.z, vR = vx * r.x + vz * r.z, k = 1 - Math.exp(-dt * 10);
  // (measured along the way he faces; a view swung round is not him speeding up, so the world's change is what counts)
  const dx = clamp((vx - (M.wx ?? vx)) / dt, -120, 120), dz = clamp((vz - (M.wz ?? vz)) / dt, -120, 120); M.wx = vx; M.wz = vz;
  M.aF += (dx * f.x + dz * f.z - M.aF) * k; M.aR += (dx * r.x + dz * r.z - M.aR) * k;
  M.aY += (clamp((p.vy - M.vy) / dt, -80, 80) - M.aY) * k; M.vy = p.vy;
  M.vF = vF; M.vR = vR; M.sp = Math.hypot(vF, vR);
  M.kF = (M.kx || 0) * f.x + (M.kz || 0) * f.z; M.kR = (M.kx || 0) * r.x + (M.kz || 0) * r.z;
  const held = p.flip || p.slamming || p.hang || p.mantle || p.ride || p.boots || p.leash || p.airCut || (p._wall && p._wall.w > 0.02);
  const was = M.air;
  M.air = !p.grounded && !held && (lit || M.jetted || M.fallT > A.fallFrom);
  if (M.air && !was){   // the springs take over from the pose he is in
    const L = R.legL, Q = R.legR;
    [['hL', L.hip.rotation.x], ['kL', L.knee.rotation.x], ['hR', Q.hip.rotation.x], ['kR', Q.knee.rotation.x], ['zL', L.hip.rotation.z], ['zR', Q.hip.rotation.z],
      ['tL', L.ank.rotation.x], ['tR', Q.ank.rotation.x], ['pitch', p.vis.rotation.x], ['roll', p.vis.rotation.z], ['arch', 0], ['bob', 0], ['twist', 0]].forEach(([n, v]) => seed(M, n, v));
  }
  stepHand(dt, M);
}

/* ---------------- the legs in the air ---------------- */
export function mandoAirLegs(dt, R){
  const M = mm(), p = player, A = MM.air, L = MM.legs, t = G.gt;
  const fast = smooth(1, 8, M.sp), reach = p._air && !p.jetActive && !p.boosting && !p.hovering ? p._air.reach || 0 : 0;
  const falling = M.coast > 0 ? smooth(0, 0.4, M.coast) * smooth(1, 6, -p.vy) : 0;
  let P = mix(L.hover, L.cruise, fast);
  if (p.jetActive) P = mix(P, L.climb, 0.85 - 0.45 * fast);
  P = mix(P, L.fall, falling * (M.jetted ? 1 : smooth(A.fallFrom, A.fallFull, M.fallT)));
  if (M.jetT > 0 && !p.boosting) P = mix(P, L.light, 1 - smooth(A.light * 0.5, A.light * 1.6, M.jetT));
  P = mix(P, L.brake, clamp(-M.aF * Math.sign(M.vF || 1) / 26, 0, 0.8) * smooth(1, 5, Math.abs(M.vF)));
  P = mix(P, L.boost, M.laid);
  if (p.dashT > 0 && p.dodgeKind === 'airdodge') P = mix(P, L.gather, A.kick);
  P = mix(P, mix(L.land, L.step, smooth(2.5, 6, M.sp)), reach);
  if (p._air) p._air.lead = 0;   // (the left leg hangs ahead all the way, so it is the one that lands)
  const swing = clamp(M.aF * A.swing, -A.swingMost, A.swingMost) * (1 - M.laid) + M.kick * A.thrown.legs * M.kF, side = -clamp(M.aR * A.side, -A.sideMost, A.sideMost) - M.kick * A.thrown.legs * M.kR;
  // the feet are never quite still: a slow tread, the knees a beat behind the hips (a scissor when he is laid out on the boost)
  const amp = (falling > 0 ? lerp(A.tread.fly, A.tread.fall, falling) : lerp(A.tread.hover, A.tread.fly, fast)) * (1 - reach), a = t * (A.tread.rate + 1.6 * falling);
  const sc = Math.sin(t * MM.boost.rate) * MM.boost.scissor * M.laid, tL = Math.sin(a) * amp * (1 - M.laid) + sc, kL = Math.sin(a - 0.9) * amp * 1.2 * (1 - M.laid);
  const hinge = v => Math.max(0.03, v);
  const set = (leg, hip, knee, z, toe, i) => {
    const n = i ? 'R' : 'L';
    leg.hip.rotation.x = spring(M, 'h' + n, hip, dt, A.legs[i]); leg.knee.rotation.x = hinge(spring(M, 'k' + n, knee, dt, A.knees[i]));
    leg.hip.rotation.z = spring(M, 'z' + n, z, dt, A.legs[i]); leg.ank.rotation.x = spring(M, 't' + n, toe, dt, A.knees[i]);
  };
  set(R.legL, P[0] + swing + tL, P[1] + kL, -P[4] + side, P[5], 0);
  set(R.legR, P[2] + swing * 0.85 - tL, P[3] - kL, P[4] + side * 0.85, P[6], 1);
  p._airToes = [val(M, 'tL'), val(M, 'tR')];
}

/* BACK ONTO THE STRIDE. A landing, a slam, a slide or a boost hands the legs to the stride wherever it happens to be, and they
   used to jump there in a frame. Now what is left of the last pose fades out over the first step (least of all in the leg he
   lands on, which has to take the floor). Laid on after everything else and taken off again before the next frame's pose. */
const LEGS = R => [[R.legL.hip, 'x', 0], [R.legL.knee, 'x', 0], [R.legL.ank, 'x', 0], [R.legL.hip, 'z', 0], [R.legR.hip, 'x', 1], [R.legR.knee, 'x', 1], [R.legR.ank, 'x', 1], [R.legR.hip, 'z', 1]];
function joinLegs(R, sign){
  const M = player._mm; if (!M || !M.join) return;
  LEGS(R).forEach(([j, ax], i) => { j.rotation[ax] += sign ? M.join[i] : -M.join[i]; });
}
export function mandoLegJoin(dt, R){
  if (!isMando() || !(dt > 0)) return;
  const M = mm(), on = !!player._legIK, L = LEGS(R), J = MM.join;
  const slam = player.slamLandT > 0, up = M.slam && !slam; M.slam = slam;   // (up out of the slam's kneel)
  if (on && (M.onStride === false || up) && M.was){ M.joinT = J.time; M.joinLand = player._air && M.offFloor && !up ? player._air.lead : -1; }
  if (M.joinT > 0){   // (the stride takes its first frames to find its own feet: whatever it asks past a leg's own pace is kept back)
    M.joinT -= dt;
    const had = M.join || L.map(() => 0);
    M.join = L.map(([j, ax, side], i) => { const most = J.pace * (side === M.joinLand ? J.lead : 1) * dt, want = j.rotation[ax] + had[i] * Math.exp(-J.quick * dt); return clamp(want, M.was[i] - most, M.was[i] + most) - j.rotation[ax]; });
    M.joinV = L.map(() => 0);
  } else if (M.join){
    const e = Math.exp(-J.quick * dt); let left = 0;
    M.join = M.join.map((x, i) => { const v = M.joinV[i], n = (v + J.quick * x) * dt; M.joinV[i] = (v - J.quick * n) * e; const o = (x + n) * e; left = Math.max(left, Math.abs(o)); return o; });
    if (!on || left < 0.004) M.join = null;
  }
  if (M.join) joinLegs(R, 1);
  M.onStride = on; M.offFloor = !player.grounded; M.was = L.map(([j, ax]) => j.rotation[ax]);
}

/* ---------------- the body under the pack ---------------- */
/* `layOut`: the boost's lay-out (MANDO.flightLean): he lies down the way he flies, the helmet on the reticle. Returns true while laid out */
const PIVOT = 1.05, _v = new THREE.Vector3(), _e = new THREE.Euler();
export function mandoAirBody(dt, vis, R, pp, layOut, aiming){
  const M = mm(), p = player, A = MM.air, B = MM.boost, t = G.gt, ref = MANDO.airSpeed || 12;
  const altF = clamp((pp.y - (p.groundY || 0) - 0.5) / 4, 0, 1), lvl = clamp((M.sp - 0.5) / 5.2, 0, 1) * altF, laid = layOut && lvl > 0.001;
  M.laid += ((laid ? lvl : 0) - M.laid) * (1 - Math.exp(-dt * 11));
  const hover = p.hovering || M.sp < 2 ? 1 : 0, w = lerp(A.wander.fly, A.wander.hover, hover), calm = aiming ? A.aiming : 1;
  const near = p._air ? p._air.reach || 0 : 0;
  let pitch, roll, how;
  if (laid){
    const L = MANDO.flightLean, amt = clamp(M.sp / ref, 0, 1) * (0.6 + 0.4 * lvl), u = M.vF / M.sp, s = M.vR / M.sp;
    pitch = ((u >= 0 ? L.fwd : L.back) * u - L.sideUp * s * s) * amt + Math.sin(t * 2.3) * 0.02;
    roll = L.side * s * amt + clamp(M.aR * B.bank, -B.bankMost, B.bankMost) * (1 - Math.abs(s)) + Math.sin(t * 1.7) * 0.03;
    how = B.spring;
  } else {
    // out ahead of the pack as it shoves him, sat back on it as he slows, over into a strafe
    // (after an air dodge the speed dies away by itself: that is no thrust to lean on)
    const ebb = 1 - A.thrown.ebb * (1 - smooth(0.45, 0.8, M.kickT)), own = clamp(M.aF * A.push, -A.most, A.most) * ebb, over = clamp(M.aR * A.shove, -A.most, A.most) * ebb;
    pitch = (clamp(M.vF / ref, -1, 1) * A.pitch + own) * calm + (Math.sin(t * 2.1) + 0.5 * Math.sin(t * 3.37 + 1)) * w * calm;
    roll = (clamp(M.vR / ref, -1, 1) * A.roll + over) * calm + (Math.cos(t * 1.7) + 0.5 * Math.sin(t * 2.83)) * w * calm + (aiming ? 0.06 : 0);
    how = aiming ? A.steady : A.lean;
  }
  if (p.dashT > 0) how = [how[0] * 1.5, 0.75];   // (a kick of the pack throws him over at once)
  if (M.kick > 0 && !laid){ pitch += M.kick * A.thrown.lean * M.kF * calm; roll += M.kick * A.thrown.lean * M.kR * calm; how = A.thrown.spring; }   // ...the way he dodges, the legs left behind; they swing through under him as it lets go
  vis.rotation.x = spring(M, 'pitch', pitch, dt, how); vis.rotation.z = spring(M, 'roll', roll, dt, how);
  // turned about the chest, where the pack has hold of him, so the legs swing and not the helmet; back over his feet as the ground comes up
  _v.set(0, PIVOT, 0).applyEuler(_e.set(vis.rotation.x, 0, vis.rotation.z));
  const bob = spring(M, 'bob', p.hovering || p.jetActive && M.sp < 2 ? Math.sin(t * 1.9) * A.bob : 0, dt, [6, 1]), keep = 1 - near;
  vis.position.set(-_v.x * keep, PIVOT - _v.y + bob, -_v.z * keep); p._lineOff = true;
  // the back arched as the jets lift him, folded a little over a fall; the shoulders turned with the arm that leads the boost
  M.arch = spring(M, 'arch', p.jetActive && !laid ? -0.1 : p.vy < -4 && !laid ? 0.1 : 0, dt, [9, 0.7]);
  R.chest.rotation.y += (B.twist * M.laid * (aiming ? 0 : 1)) * Math.min(1, dt * 8);
  if (!laid){
    R.head.rotation.x += (-(vis.rotation.x + M.arch) * 0.8 - R.head.rotation.x) * Math.min(1, dt * 11);   // visor on the horizon
    R.head.rotation.z += (-vis.rotation.z * 0.8 * MIRROR - R.head.rotation.z) * Math.min(1, dt * 11);
  }
  p._airLean = vis.rotation.x; p.airDive = laid && lvl > 0.4 ? 2 : 0;
  return laid;
}
// how far the trunk is arched back in the air (rad, + forward): added to what else leans it (player/animation.js)
export const mandoArch = () => mandoAir() ? player._mm.arch || 0 : 0;

/* ---------------- the arms ---------------- */
const _q = new THREE.Quaternion(), _eu = new THREE.Euler();
/* Laid over the holds the guns gave them. free: { R, L } whether each hand has nothing to do; guns: { R, L } whether there is a blaster in it.
   On the ground the free ones swing with the stride, in the air they balance him; standing still they go back to the hold. */
export function mandoArms(dt, R, free, guns, go = 1){
  const M = mm(), C = MM.arms, D = MM.airArms, p = player, B = p._gait && p._gait.body;
  const air = M.air ? 1 : 0, v = Math.hypot(p.moveVel.x, p.moveVel.z);
  const run = p.grounded && !p.flip && !(p.slideT > 0) && !(p.dashT > 0) && B ? smooth(0.5, 2.6, v) * go : 0;
  const aw = spring(M, 'airW', air, dt, [12, 1]), busy = free.R && free.L ? 1 : C.busy;
  const fall = M.coast > 0 ? smooth(0.05, 0.5, M.coast) * smooth(1, 7, -p.vy) : 0, fast = smooth(1, 8, M.sp);
  const lift = clamp(-M.aY * D.float, -0.18, 0.45), roll = p.vis.rotation.z;
  for (const [n, arm, side, i] of [['R', R.armR, 1, 0], ['L', R.armL, -1, 1]]){
    const want = free[n] ? Math.max(run, air) : 0, k = clamp(spring(M, 'w' + n, want, dt, want ? C.on : C.off), 0, 1);
    const S = guns[n] ? C.gun : C.free, kind = guns[n] ? 'gun' : 'free';
    // the stride's share: `a` 1 swung right forward … -1 right back; in a run (`r` of it) the elbow keeps its own time (`e`: data/runner.js),
    // the upper arm is carried further back, and the fist comes in toward the middle of the plate
    const r = B ? B.run : 0, a = B ? (side > 0 ? B.pump : B.pumpL) * busy : 0, e = B ? (side > 0 ? B.fold : B.foldL) * busy : 0;
    const fw = Math.max(0, a), bk = Math.max(0, -a), swing = B ? B.swing * S.swing : 0, bend = B ? B.bend * S.bend : 0.4, open = Math.min(1, bend);
    const gx = lerp(C.base, B ? B.rest : 0, r) + (a > 0 ? -a : -a * C.back) * swing, gy = side * C.inward * fw * open * (1 - 2 * r), gz = S.out + C.outBack * bk;
    const ge = bend + lerp((C.close * fw - C.open * bk) * open, B ? B.close * e : 0, r), gw = S.wrist + (guns[n] ? 0.8 * fw : 0);
    // ...and the air's
    let P = mix(D.hover[kind], D.cruise[kind], fast);
    if (p.jetActive) P = mix(P, D.climb[kind], 0.8);
    P = mix(P, D.fall[kind], fall);
    let ax = P[0] - lift * 0.5, az = P[2] + lift + Math.max(0, side * roll) * D.roll, ae = P[3];
    if (M.laid > 0.01){
      const lead = side < 0;   // the left fist leads, straight at the world ahead however he lies; the gun arm goes back along his side
      const bx = lead ? -1.5 - Math.max(0, p.vis.rotation.x) * 0.95 : D.boostGun[0], bz = lead ? -0.05 : D.boostGun[2], be = lead ? 0.12 : D.boostGun[3];
      ax = lerp(ax, bx, M.laid); az = lerp(az, bz, M.laid); ae = lerp(ae, be, M.laid);
    }
    const sx = spring(M, 'ax' + n, ax, dt, D.spring[i]), sz = spring(M, 'az' + n, az, dt, D.spring[i]), sb = spring(M, 'ae' + n, ae, dt, D.spring[i]);
    const el = spring(M, 'el' + n, ge, dt, C.fore);
    if (k < 0.001) continue;
    arm.sh.quaternion.slerp(_q.setFromEuler(_eu.set(lerp(gx, sx, aw), lerp(gy, 0, aw), side * lerp(gz, sz, aw))), k);
    arm.el.quaternion.slerp(_q.setFromEuler(_eu.set(-Math.max(0.05, lerp(el, sb, aw)), 0, 0)), k);
    arm.wr.quaternion.slerp(_q.setFromEuler(_eu.set(lerp(gw, P[4] || 0, aw), 0, 0)), k);
    const gun = guns[n] && p.pistols && p.pistols[n];
    if (gun && gun.userData.restQ) gun.quaternion.slerp(gun.userData.restQ, k);
  }
}

/* A LONG GUN in both hands (anim/guns.js rifleRest): up across the chest on the run, riding the shoulders; drifting in the air */
const _pd = new THREE.Vector3();
export function mandoCarry(dt, hand, dir){
  const M = mm(), P = MM.port, p = player, D = MM.airArms.long, ph = p.runPhase || 0, v = Math.hypot(p.moveVel.x, p.moveVel.z);
  const run = spring(M, 'port', p.grounded && !p.flip ? smooth(P.from, P.full, v) : 0, dt, [8, 1]), go = p.grounded ? smooth(0.6, 5, v) : 0;
  hand.lerp(_pd.set(...P.hand), run); dir.lerp(_pd.set(...P.dir), run);
  const sw = spring(M, 'sway', Math.sin(ph) * go, dt, P.spring), dip = spring(M, 'dip', Math.cos(ph * 2) * go, dt, P.spring), br = Math.sin(G.gt * 1.7) * (1 - go);
  hand.x += sw * P.sway; hand.y += dip * P.dip + br * 0.005; hand.z += sw * P.sway * 0.4;
  dir.x += sw * P.tilt; dir.y += dip * P.tilt * 0.35 + br * 0.008;
  if (M.air){
    hand.x -= clamp(p.vis.rotation.z * D.side, -D.most, D.most); hand.y += clamp(-M.aY * D.up, -D.most, D.most);
    dir.y += clamp(-M.aY * D.up * 3, -0.2, 0.25);
  }
  const A = handAct(true);
  if (A){ hand.lerp(A.hand, A.k); dir.lerp(A.dir, A.k); }
  dir.normalize();
}

/* THE PLATE ON EACH FOOTFALL: the trunk gives forward a beat after the foot lands (rad); 0 off the ground */
export function mandoNod(){
  const g = player._gait; if (!isMando() || !g || !player.grounded) return 0;
  const T = MM.trunk, v = Math.hypot(player.moveVel.x, player.moveVel.z);
  return T.nod * smooth(1.5, 6, v) * Math.cos(TAU * 2 * ((g.cyc || 0) - T.late));
}
export const NOD_HEAD = MM.trunk.head;

/* ---------------- what the gun hand is doing: changing guns, venting ---------------- */
const VEC = o => ({ hand: new THREE.Vector3(...o.hand), dir: new THREE.Vector3(...o.dir).normalize(), up: new THREE.Vector3(...o.up).normalize() });
const ACTS = { pistol: VEC(MM.draw.pistol), long: VEC(MM.draw.long), vent: VEC(MM.vent) };
const long = w => !!(MANDO_WEAPONS[w] && MANDO_WEAPONS[w].twoHand), blaster = w => w === 'single' || w === 'dual';
// the gun is not in the hand till the hand has been down for it
function showGun(on){
  const p = player, w = p.weapon;
  if (blaster(w) && p.pistols){ p.pistols.R.visible = on; if (w === 'dual') p.pistols.L.visible = on; }
  else if (long(w) && p.rifleMesh) p.rifleMesh.visible = on;
}
function stepHand(dt, M){
  const p = player, D = MM.draw;
  if (M.wpn !== p.weapon){
    if (M.draw && M.draw.hid && M.draw.w === p.weapon) showGun(true);
    M.draw = M.wpn && G.mode === 'play' && !G.cutscene && (blaster(p.weapon) || long(p.weapon)) && !p.bare ? { t: 0, w: p.weapon, hid: true } : null;
    M.wpn = p.weapon;
  }
  let want = 0, kind = null;
  const d = M.draw;
  if (d){
    d.t += dt;
    if (d.hid){ d.hid = d.t < D.at && !p.firing && !p.flip && !(p.meleeT > 0); showGun(!d.hid); }
    if (d.t > D.time || !d.hid && (p.firing || p.aiming > 0 || p.zoom || p.blockHeld)) M.draw = null;
    else { want = d.t < D.at * 1.25 ? 1 : 0; kind = long(d.w) ? 'long' : 'pistol'; }
  } else if (p.ventAct && blaster(p.weapon)){ const u = p.ventAct.t / p.ventAct.dur; want = u < 0.62 ? 1 : 0; kind = 'vent'; }
  if (kind) M.act = ACTS[kind];
  M.actK = clamp(spring(M, 'act', want, dt, [M.act === ACTS.vent ? 20 : want ? 38 : 15, 1]), 0, 1);
}
// where the gun hand has gone (chest space) and how much of it: { k, hand, dir, up }, or null
const _act = { k: 0, hand: null, dir: null, up: null };
export function handAct(twoHanded = false){
  const M = player._mm; if (!isMando() || !M || !M.act || M.actK < 0.004 || twoHanded !== (M.act === ACTS.long)) return null;
  _act.k = M.actK; _act.hand = M.act.hand; _act.dir = M.act.dir; _act.up = M.act.up;
  return _act;
}
