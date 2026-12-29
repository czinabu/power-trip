// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Hero-class ally presentation. No targeting, damage or AI decisions live here.
import { HERO_MOVES } from '../data/hero-allies.js';

const FIRE_SEQ = 1000;
let visualEpoch = 0;
export const newHeroVisualEpoch = () => ++visualEpoch;
const fireHold = H => HERO_MOVES[H.hero]?.fireHold || 0.35;
const gun = H => H.hero === 'mando' || H.hero === 'trooper';

// This edge belongs to the shot; a 10 Hz snapshot is not itself a shot.
function firePose(H, remaining = fireHold(H), shots = 1){
  const P = H.S.state;
  H.fireT = remaining;
  P.firing = true;
  P.recoil = 1;
  if (shots % 2) P.firePistol = -(P.firePistol || 1);
}

export function noteHeroShot(H){
  H.shotSeq = ((H.shotSeq || 0) + 1) % FIRE_SEQ;
  firePose(H);
}

// The same local presentation clock on both screens. Only the host chooses
// targets and actually shoots; a guest consumes events and lets the pose settle.
export function stepHeroGunVisual(H, dt, aim, active = true){
  const P = H.S.state;
  H.fireT = active ? Math.max(0, (H.fireT || 0) - dt) : 0;
  P.firing = H.fireT > 0;
  P.aiming = active && aim ? 1 : 0;
  P.recoil = Math.max(0, (P.recoil || 0) - dt * 8);
}

// The first three fields retain the existing action (cuts, flips, etc). The
// optional tail also describes a held Jedi guard and a gunner's shot sequence.
// Remaining fire time avoids replaying an ancient shot on a late join.
export function heroAllyWire(a){
  const H = a.hb;
  if (!H) return 0;
  return [...H.act, H.S.state.blockHeld ? 1 : 0, H.shotSeq || 0,
    Math.round(Math.max(0, H.fireT || 0) * 100), H.visualEpoch || 0,
    H.traverse?.air?1:0, Math.round((H.traverse?.vy||0)*100)];
}

// A same-definition squadmate can be replaced between snapshots. Its fresh
// sequence must not be mistaken for an old/reordered packet from the last one.
export function acceptHeroVisualWire(H, act){
  const epoch = act?.[6];
  if (!Number.isSafeInteger(epoch) || epoch < 0) return true; // old tuple
  if (H.seenVisualEpoch != null && epoch < H.seenVisualEpoch) return false;
  if (epoch !== H.seenVisualEpoch){
    H.seenVisualEpoch = epoch; H.seen = 0; H.seenShot = null;
  }
  return true;
}

export function replayHeroGunVisual(H, act, legacyKick, down){
  if (!gun(H) || !acceptHeroVisualWire(H, act)) return;
  const seq = act?.[4], remain = act?.[5];
  if (Number.isInteger(seq) && seq >= 0 && seq < FIRE_SEQ && Number.isFinite(remain)){
    if (seq === H.seenShot) return;
    const shots = H.seenShot == null ? 1 : (seq - H.seenShot + FIRE_SEQ) % FIRE_SEQ;
    // Ignore an old packet, not the normal 999 -> 0 wrap.
    if (shots > FIRE_SEQ / 2) return;
    H.seenShot = seq;
    // The even wrap period preserves the alternating hand, including late
    // joins and missed packets. Consume events while down/expired as well.
    H.S.state.firePistol = seq % 2 ? -1 : 1;
    const t = Math.min(fireHold(H), Math.max(0, remain / 100));
    if (!down && t > 0 && shots) firePose(H, t, 0);
  } else if (legacyKick && !down && !(H.fireT > 0)){
    // Old three-field packets have no sequence, so do not restart a live
    // fire hold every time their sticky kick bit is sampled.
    firePose(H);
  }
}

export function replayHeroGuard(H, act, down){
  if (H.hero !== 'jedi') return;
  const P = H.S.state;
  P.blockHeld = !down && act?.[3] === 1 && !(P.atkT > 0) && !P.flip;
}

// Feed locomotion actual displacement, never the squad AI's requested speed:
// a companion stopped by cover/collision should not run on the spot.
// Treat implausibly fast repositioning as a warp, not an animation stride.
export function heroPoseVelocity(H, p, dt, still = false){
  const M = H.poseMotion || (H.poseMotion = { px: p.x, pz: p.z, x: 0, z: 0 });
  const vx = dt > 0 ? (p.x - M.px) / dt : 0, vz = dt > 0 ? (p.z - M.pz) / dt : 0;
  M.px = p.x; M.pz = p.z;
  if (still || !Number.isFinite(vx) || !Number.isFinite(vz) || Math.hypot(vx, vz) > 20) M.x = M.z = 0;
  else { M.x = vx; M.z = vz; }
  return M;
}

// The host's squad starts each pose at floor height. A network squad puppet
// already received its world-space height, including the hop/flip. A scripted
// guardian on the guest instead starts at the mission's ground position.
export function applyHeroAir(H, p, includesAir){
  if (!includesAir) p.y += H.air;
  H.applied = includesAir ? 0 : H.air;
}
