// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Third-person follow camera.

import { FINISHER } from '../data/finishers.js';
import { camera } from './renderer.js';
import { clamp, TMP } from '../utils.js';
import { shared, G, player, enemies, isGunner, isTrooper, bossUp } from '../state.js';
import { fwd, rightV, playerPos, stance } from '../player/helpers.js';
import { mandoWeapon } from '../player/mando/weapons.js';
import { cameraClearance, updatePropFade } from '../world/camblock.js';
import { CFG } from '../data/config.js';
import { camStyle, CAM_SWAY } from '../data/camera-style.js';
import { DUEL } from '../data/duel.js';
import { TROOPER } from '../data/trooper.js';
import { LOCK_CAM } from '../enemies/duel.js';
import { KC, updateKillCam, bringBack } from './killcam.js';
import { updateCalm, calmView } from './calm-view.js';
import * as THREE from 'three';
import { mood, heroBladeHex } from '../fx/mood-light.js';
import { duelHooks } from '../game/duel-hooks.js';
import { MOOD } from '../data/mood-light.js';
import { leapView } from '../player/jedi/leap.js';
/* the Jedi rig's aim point fixed to the hero (no lag): Jedi Academy draws its crosshair along the view from here, so it
   sits mid-screen at rest and rides out with the hero when a roll or a flip outruns the lens (player/aim.js) */
export const jaAim = Object.assign(new THREE.Vector3(), { live: false });

/* ============================================================
   CAMERA — third person follow
   ============================================================ */
let lastOts = 0, lastAds = false;
let camDist = 5, camOwn = 0, camFov = 60, kickS = 0, camLift = 0, camRise = 0, jaYaw = 0, jaLive = false, deadAt = -1, fovPunch = 0;
/* SMOOTHED FOLLOW INPUTS — things the rig reads off the hero's velocity, which can change in a single frame (a dash, a
   stop, a hit's shove, a boost cut): each eases toward its new value on its own rate instead of jumping with it.
   leadX/Z: the look-ahead into the motion · dive: the boost dive's drop · roll: the bank into a strafe · stiff: the
   Jedi rig's stiffening on a fast turn · boom: how far out the lens may sit (pulled in at once off a prop, let back out
   gently, as a share of the line from the hero) · dipS: a landing's dip */
let leadX = 0, leadZ = 0, diveS = 0, rollS = 0, stiffS = 0, dipS = 0, boom = -1;
const boomPrev = new THREE.Vector3();
const RIG = new THREE.Vector3(); let turned = false;   // where the rig itself left the lens, while shared.waitLens carries the picture round from it
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);   // a frame-rate-independent share of the gap to close
// the Jedi rig's state (JA's cameraCurLoc / cameraCurTarget): where the lens and its aim point are, each easing after
// its ideal spot on its own damping
const jaLoc = camera.position.clone(), jaTarget = camera.position.clone(), LOOK = camera.position.clone();
const EASED = camera.position.clone(), CALM = camera.position.clone();   // THE CALM VIEW on the gunners' rig: how far it has moved the lens, and as much of that as the lens has caught up with
// smooth layered-sine noise in [-1,1] — shake that rolls instead of buzzing frame to frame
const wob = (t, s) => (Math.sin(t*23.1 + s) * 0.55 + Math.sin(t*37.7 + s*2.3) * 0.3 + Math.sin(t*61.3 + s*4.1) * 0.15);

// how crowded is the fight around the hero? nearby enemies count fully, ones at the edge of the radius fade out
/* DUEL SIDE-ON — the one foe you're squared up with (the lock-on target, the boss, or a lone duellist close in). When
   it stands straight down the view behind the hero, the lens slides sideways (and the view turns back part of the way)
   so the two sit either side of the crosshair instead of stacked one behind the other */
let duelSide = 0, duelSign = 1, duelBy = 0;   // duelBy: how far the DUEL VIEW · BESIDE has come in, 0..1
const besideOn = () => G.duelView === 'beside' && !isGunner();   // (the gunners' lens rides off a shoulder as it is)
const _dh = camera.position.clone(), _df = camera.position.clone();
let duelW = 0;
export const duelView = () => duelW;   // how far the view has settled into a duel, 0..1 (player/blade-dim.js)
export function duelFoe(pp){
  const lt = player.lockTarget;
  if (lt && !lt.dead && lt.group) return lt.group.position;
  if (G.duel && duelHooks.bodies){   // a hero duel: the nearest rival
    let r = null, rd = 9;
    for (const o of duelHooks.bodies()){ const d = Math.hypot(o.pos.x - pp.x, o.pos.z - pp.z); if (d < rd){ rd = d; r = o.pos; } }
    if (r) return r;
  }
  const b = bossUp() || (shared.lastBlow && shared.lastBlow.e);   // (beaten, on his knees: he stays beside you on screen, not behind your back)
  if (b && b.hp > 0 && b.group && Math.hypot(b.group.position.x - pp.x, b.group.position.z - pp.z) < 12) return b.group.position;
  let best = null, bd = 7, near = 0;
  for (const e of enemies){
    if (e.dead || e.converted || !e.group) continue;
    const d = Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z);
    if (d < 10) near++;
    if (e.dp && d < bd){ bd = d; best = e.group.position; }
  }
  return near <= 2 ? best : null;   // (a pack is framed by the crowd pull instead)
}
function updateDuelSide(pp, f, rv, dt){
  const C = CFG.camera, q = G.mode === 'play' && !G.cutscene ? duelFoe(pp) : null;
  let want = 0;
  if (besideOn()){   // DUEL VIEW · BESIDE: always the same side, and as long as the duel lasts, so the view never swings about with the foe's steps
    const dist = q ? Math.hypot(q.x - pp.x, q.z - pp.z) : 0;
    duelBy += ((q ? clamp((C.ja.beside.far - dist) / 4, 0, 1) : 0) - duelBy) * Math.min(1, dt * C.ja.beside.rate);
    return duelSide = 0;
  }
  duelBy = 0;
  if (q){
    const dx = q.x - pp.x, dz = q.z - pp.z, ahead = dx*f.x + dz*f.z, lat = dx*rv.x + dz*rv.z, dist = Math.hypot(dx, dz);
    // the lens slides the way that pulls the pair further APART on screen: toward the side the foe already shows on,
    // next to the hero, from last frame's view (the shoulder offset usually puts it right). Flips only on a clear swap
    _dh.set(pp.x, pp.y + 1.2, pp.z).project(camera); _df.set(q.x, (q.y || 0) + 1.2, q.z).project(camera);
    const gap = _df.x - _dh.x;
    if (Math.abs(gap) > 0.12) duelSign = Math.sign(gap);
    if (ahead > 0.5) want = C.duelSide * clamp(1 - Math.abs(lat) / C.duelSideLat, 0, 1) * clamp((C.duelSideFar - dist) / 4, 0, 1) * duelSign;
  }
  if (player.focusOn) want *= C.focusSide;   // a focused duel: further round to the side, the hero clear of the middle
  duelSide += (want - duelSide) * Math.min(1, dt * 2.5);
  return duelSide;
}

/* AIM DOWN SIGHTS — a gunner bracing a blaster (hold RMB) or looking through a scope. Each gun carries its own zoom:
   `adsZoom` (degrees off the view while braced) and, for a scoped gun, `scopeFov` (the view through it) */
export function adsOn(){ return isGunner() && (player.zoom || (player.blockHeld && !mandoWeapon().melee)); }
function adsZoomNow(){
  if (!isGunner() || player.zoom || !player.blockHeld) return 0;
  const W = mandoWeapon();
  return W.melee ? 0 : (W.adsZoom ?? CFG.camera.adsZoom);
}
const scopeFov = () => mandoWeapon().scopeFov || CFG.camera.scopeFov;
const tanH = deg => Math.tan(deg * Math.PI / 360);
/* LOOK SPEED while aiming (engine/input.js, engine/gamepad.js): the turn rate scales with the magnification, so the
   reticle crosses a target at the same pace on screen whether you're at the hip or down the sights. Through a scope the
   SCOPE SENS setting applies on top (calibrated for a 30° scope, so a stronger one is slower still) */
export function aimLookScale(){
  if (!isGunner()) return 1;
  if (player.zoom) return G.adsSens * tanH(scopeFov()) / tanH(30);
  if (!adsOn()) return 1;
  const rest = baseFov(CFG.camera), now = Math.min(rest, camera.fov);
  return Math.pow(tanH(now) / tanH(rest), CFG.camera.adsSensCurve);
}

/* SHOULDER SWAP — the Mando's and the trooper's lens rides off one shoulder; a swap to the other one is a short, timed
   ease (CFG.camera.shoulderSwap seconds, in and out) instead of a slow drift, and a wall on the new side squeezes the
   offset in so the lens never ends up inside it */
const swap = { live: false, from: 1, to: 1, t: 1, dur: 1, w: 1, mag: 1, room: 1 };
/* WHICH SHOULDER. Only the swap button changes it (K, or a mouse side button; on a pad LB + L3, the trooper's LB + D-pad
   left): a swap you didn't ask for slides the whole view about two metres and throws your aim off what you were
   tracking, so a strafe never moves it. The trooper's lean out of cover picks its own side (trooper/cover.js), since
   that's the side he's shooting round. */
export function swapShoulder(){
  if (!isGunner() || G.mode !== 'play' || G.paused) return;
  player.camSide = -(player.camSide || 1);
}
function shoulderOffset(pp, eyeY, rv, mag, dt){
  const C = CFG.camera, want = player.camSide || 1;
  if (!swap.live){ Object.assign(swap, { live: true, from: want, to: want, t: 1, dur: 1, w: want, mag, room: 1 }); }
  if (want !== swap.to){
    swap.from = swap.w; swap.to = want; swap.t = 0;
    swap.dur = C.shoulderSwap * Math.max(0.35, Math.abs(swap.to - swap.from) / 2);   // reversing a half-done swap takes the rest of the time
  }
  swap.t = Math.min(1, swap.t + dt / swap.dur);
  const e = swap.t < 0.5 ? 4 * swap.t ** 3 : 1 - (-2 * swap.t + 2) ** 3 / 2;   // ease in and out (cubic)
  swap.w = swap.from + (swap.to - swap.from) * e;
  swap.mag += (mag - swap.mag) * Math.min(1, dt * C.shoulderMagRate);   // aim / flight widen or tuck the offset
  // WALL CHECK — from the hero's head out to where the lens wants to sit sideways (and a little past it): if a prop is in
  // the way, shrink the offset to what's clear. It closes in at once, and opens back out gently
  const reach = swap.w * swap.mag * 1.2;
  let room = 1;
  if (Math.abs(reach) > 0.05) room = roomTo(pp.x, eyeY, pp.z, pp.x + rv.x * reach, eyeY, pp.z + rv.z * reach, 0.25);
  swap.room = room < swap.room ? room : swap.room + (room - swap.room) * Math.min(1, dt * 6);
  return swap.w * swap.mag * swap.room;
}

function crowdAround(pp){
  const R = CFG.camera.crowdRadius;
  let n = 0;
  for (const e of enemies){
    if (e.dead || !e.group) continue;
    const d = Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z);
    if (d < R) n += d < R*0.6 ? 1 : (R - d) / (R*0.4);
  }
  return n;
}

// the resting FOV is authored for 16:9; on a narrower window (4:3, portrait) widen it so the sides don't close in
function baseFov(C){
  const f = G.fov || C.fov;   // the FOV setting, falling back to the authored default
  const a = Math.min(camera.aspect, 16/9);
  const h = 2 * Math.atan(Math.tan(f * Math.PI / 360) * 16/9);
  return Math.max(f, 2 * Math.atan(Math.tan(h / 2) / a) * 180 / Math.PI);
}

// PAUSE CUTS — behind the pause screen the lens leaves the follow rig and cuts between a few fixed shots of the hero
// in their current setting, each held still with a slow push-in. Angles are relative to the way the hero faces;
// [angle off the facing (rad), distance, lens height, aim height]
const PAUSE_SHOTS = [
  [ 0.6, 5.0, 1.4, 1.1],    // three-quarter, at chest height
  [ 1.57, 6.5, 2.2, 1.0],   // side-on, mid shot
  [-2.6, 10, 6.5, 0.6],     // high and wide over the shoulder, the whole setting
  [-0.5, 3.4, 0.6, 1.5],    // low front angle, looking up
  [ 0.15, 7.5, 3.4, 0.9],   // wide from the front
];
const PAUSE_HOLD = 4.5, PAUSE_PUSH = 0.06;   // seconds per shot; how much closer the lens creeps over a hold
let pauseCam = null;
// remember the live view so resuming drops straight back into it (no swoop in from the last shot)
function keepView(){
  const pp = playerPos();
  return pauseCam || (pauseCam = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov, shot: -1, at: 0,
                                   yaw: G.yaw, last: performance.now() / 1000, x: pp.x, y: pp.y, z: pp.z });
}
function updatePauseCam(){
  const now = performance.now() / 1000, P = keepView();
  if (P.shot < 0 || now - P.at > PAUSE_HOLD){
    // next shot whose view of the hero isn't walled off by a prop; try each in turn, keep the least blocked
    let pick = -1, bestK = -1;
    for (let i = 1; i <= PAUSE_SHOTS.length; i++){
      const j = (P.shot + i + PAUSE_SHOTS.length) % PAUSE_SHOTS.length, [a, dist, h] = PAUSE_SHOTS[j];
      const k = cameraClearance(P.x, P.y + 1.2, P.z, P.x + Math.sin(P.yaw + a)*dist, P.y + h, P.z + Math.cos(P.yaw + a)*dist);
      if (k > 0.85){ pick = j; break; }
      if (k > bestK){ bestK = k; pick = j; }
    }
    P.shot = pick; P.at = now;
  }
  const [a, dist, h, look] = PAUSE_SHOTS[P.shot];
  const t = Math.min(1, (now - P.at) / PAUSE_HOLD), d = dist * (1 - PAUSE_PUSH * t);
  TMP.set(P.x + Math.sin(P.yaw + a)*d, Math.max(0.4, P.y + h), P.z + Math.cos(P.yaw + a)*d);
  const k = cameraClearance(P.x, P.y + 1.2, P.z, TMP.x, TMP.y, TMP.z);
  if (k < 1) TMP.set(P.x + (TMP.x - P.x)*k, P.y + 1.2 + (TMP.y - P.y - 1.2)*k, P.z + (TMP.z - P.z)*k);
  camera.position.copy(TMP);
  camera.lookAt(P.x, P.y + look, P.z);
  const fov = baseFov(CFG.camera);
  if (Math.abs(camera.fov - fov) > 0.02){ camera.fov = fov; camera.updateProjectionMatrix(); }
  updatePropFade(camera.position, P.x, P.y, P.z, Math.min(0.05, now - P.last));   // real time: the sim's dt is 0 here
  P.last = now;
}

// PUNCH-IN — a story beat mid-fight (a duel foe's rage, game/mission.js): for a moment the lens tucks in, narrows and
// leans its aim toward the foe, then lets go. No letterbox and no lock: the hero is still yours the whole time.
// `at` is a live position (or a fixed point); `up` how high on it to look
const OVER_RISE = 0.35;   // share of the flip over's arc the lens rises with
let punch = null;
const PUNCH_IN = 0.22, PUNCH_OUT = 0.6, PUNCH_FOV = 9, PUNCH_DIST = 0.24, PUNCH_LOOK = 0.42;
export function punchIn(at, up = 1.3, dur = 1.6){ punch = { at, up, t0: G.gt, dur }; }
function punchWeight(){
  if (!punch) return 0;
  const a = G.gt - punch.t0;
  if (a < 0 || a > punch.dur || G.mode !== 'play'){ punch = null; return 0; }
  const w = Math.min(1, a / PUNCH_IN, (punch.dur - a) / PUNCH_OUT);
  return w * w * (3 - 2 * w);
}
// lean a look point toward the punch's target by its weight
function punchLook(v, pw){
  if (pw <= 0) return v;
  const a = punch.at;
  return v.set(v.x + (a.x - v.x) * PUNCH_LOOK * pw, v.y + ((a.y || 0) + punch.up - v.y) * PUNCH_LOOK * pw, v.z + (a.z - v.z) * PUNCH_LOOK * pw);
}

/* SABER LOCK SHOT — while the blades are bound (enemies/duel.js LOCK_CAM) the lens swings off the hero's back, where
   his own body hid the bind, out to a three-quarter side shot of the pair with the crossed blades in the middle, and
   eases in as the struggle tightens. It blends in and out on real time (the bind opens in a hitstop and slow-mo) and,
   once the bind breaks, back to the follow rig from the last shot. */
let lockW = 0, lockAt = -1;
const LOCK_LENS = new THREE.Vector3(), LOCK_LOOK = new THREE.Vector3();
function lockShot(){
  const now = performance.now() / 1000, rdt = lockAt < 0 ? 0 : Math.min(0.05, now - lockAt), M = DUEL.lock.cam;
  lockAt = now;
  const on = LOCK_CAM.on && G.mode === 'play' && !G.cutscene;
  lockW = on ? Math.min(1, lockW + rdt * M.in) : Math.max(0, lockW - rdt * M.out);
  if (on || lockW > 0){
    const h = LOCK_CAM.hero, q = LOCK_CAM.foe;
    let ax = q.x - h.x, az = q.z - h.z; const gap = Math.hypot(ax, az) || 1; ax /= gap; az /= gap;
    const nx = -az * LOCK_CAM.side, nz = ax * LOCK_CAM.side;   // out to the side the lens was already on
    const push = 1 - M.push * Math.abs(LOCK_CAM.bal) - (LOCK_CAM.surge ? M.surge : 0);
    const mx = h.x + ax * gap * 0.5, mz = h.z + az * gap * 0.5, side = (M.side + gap * 0.35) * push;
    LOCK_LENS.set(mx - ax * (gap * 0.5 + M.back) + nx * side, h.y + M.up, mz - az * (gap * 0.5 + M.back) + nz * side);
    LOCK_LOOK.set((mx + LOCK_CAM.at.x) * 0.5, h.y + M.look + (LOCK_CAM.at.y - h.y - M.look) * 0.35, (mz + LOCK_CAM.at.z) * 0.5);
  }
  const w = lockW * lockW * (3 - 2 * lockW);
  if (on && G.killCam !== false) mood(w * MOOD.lock, LOCK_CAM.at, heroBladeHex());   // the bound blades light the pair
  return w;
}

// a cut: a cutscene ended (game/cutscene.js), a new place was built (main.js), or the hero was put down somewhere else. The rig
// starts over, and the first frame of the new view is the one it would come to rest on, instead of a flight there (updateCamera)
let fresh = false, settling = false;
const stood = new THREE.Vector3(), PUT = 8;   // where the hero was a frame ago, and how far off that they must be (m) to have been put there
export function resetCameraRig(){ jaLive = false; camFov = camera.fov; kickS = 0; punch = null; swap.live = false; boom = -1; leadX = leadZ = diveS = rollS = stiffS = dipS = 0; fresh = true; }

// BATTLE SETUP (game/battlesim.js): the lens hangs over the map at shared.planCam, tipped down at its pitch
function updatePlanCam(){
  const c = shared.planCam, back = c.h / Math.tan(c.pitch);
  camera.position.set(c.x - Math.sin(c.yaw) * back, c.h, c.z - Math.cos(c.yaw) * back);
  camera.up.set(0, 1, 0);
  camera.lookAt(c.x, 0, c.z);
  if (Math.abs(camera.fov - 50) > 0.02){ camera.fov = 50; camera.updateProjectionMatrix(); }
}

// THE BOOM — a prop the lens would sit inside pulls it in toward (ox, oy, oz) (it can't be inside). Rather than wait
// until it's in and then jump, the boom reads a little further out (C.boomSoft), and where the lens is headed
// (C.boomLead), and starts closing in as the lens nears the prop; once clear it lets back out over a moment. Only a
// prop that arrives faster than that still pulls it in at once. Skirting a wall or a pillar's corner no longer snaps
// the view in and out. `snap`: no easing this frame (a cut to another shot)
let wasShot = false;   // (the frame after a kill cam's cut back is a cut too)
// (a parked ship or a blast door never pulls the play view in: it turns see-through as a prop in the way does, world/charfade.js.
// Nothing turns see-through for a kill's shot, so that keeps out of them)
let inShot = false;
const roomTo = (ax, ay, az, bx, by, bz, margin) => cameraClearance(ax, ay, az, bx, by, bz, margin, inShot);
function applyBoom(v, ox, oy, oz, snap, dt){
  const C = CFG.camera, bx = v.x - ox, by = v.y - oy, bz = v.z - oz, len = Math.hypot(bx, by, bz);
  if (len < 1e-4) return;
  // (worked as a share of the line, not a length: the follow lag stretching the line as the hero moves isn't a prop)
  const room = roomTo(ox, oy, oz, v.x, v.y, v.z);
  if (boom < 0 || snap) boom = room;
  else if (dt > 0){   // (a frozen frame keeps the boom it had: let out for one, it swung back in as the game went on)
    // (never eased in closer than boomMin on the read-ahead alone: right up against a prop it would fold the lens onto the hero)
    const floor = Math.min(room, C.boomMin / len), ext = (len + C.boomSoft) / len;
    let soft = clamp((roomTo(ox, oy, oz, ox + bx*ext, oy + by*ext, oz + bz*ext) * len * ext - C.boomSoft) / len, floor, 1);
    // ...and where the lens is headed: an orbit swinging it sideways into a prop's flank shows up there first
    const lead = C.boomLead / dt, px = v.x + (v.x - boomPrev.x) * lead, py = v.y + (v.y - boomPrev.y) * lead, pz = v.z + (v.z - boomPrev.z) * lead;
    const pl = Math.hypot(px - ox, py - oy, pz - oz);
    if (pl > 1e-4 && Math.hypot(px - v.x, pz - v.z) < 3) soft = Math.min(soft, Math.max(floor, (roomTo(ox, oy, oz, px, py, pz) * pl - (pl - len)) / len));
    boom += (soft - boom) * ease(soft < boom ? C.boomIn : C.boomOut, dt);
  }
  boomPrev.copy(v);
  boom = Math.min(boom, room, 1);
  if (boom < 1 - 1e-5) v.set(ox + bx*boom, oy + by*boom, oz + bz*boom);
}

/* HOW MUCH OF THE CALM VIEW THERE IS ROOM FOR (engine/calm-view.js), 0..1: down low, a crate or a wall at the hero's back is in the way
   where the fight's view looks over it. So the lens stays up at whatever share of it is clear, and settles the rest once it can.
   lens(w, v): where it would stand at share w */
let calmRoom = 1;
const _low = new THREE.Vector3(), CALM_SHARES = [1, 0.75, 0.5, 0.25];
function calmShare(pp, lens, dt){
  const w = calmView(), y = pp.y + CFG.camera.pivotY;
  if (w <= 0){ calmRoom = 1; return 0; }
  const want = CALM_SHARES.find(k => {   // (and clear as far past it as the boom reads ahead, or that would draw it in)
    lens(w * k, _low); const dx = _low.x - pp.x, dy = _low.y - y, dz = _low.z - pp.z, ext = 1 + CFG.camera.boomSoft / (Math.hypot(dx, dy, dz) || 1);
    return roomTo(pp.x, y, pp.z, pp.x + dx * ext, y + dy * ext, pp.z + dz * ext) >= 0.999;
  }) || 0;
  calmRoom = settling ? want : calmRoom + (want - calmRoom) * ease(want < calmRoom ? CFG.camera.calm.give : CFG.camera.calm.take, dt);
  return w * calmRoom;
}

/* A LENS PULLED IN NEVER TURNS THE VIEW. With a wall at the hero's back the boom folds the lens in toward the hero, and the Jedi's aim
   point is only just over the hero's head: from right beside it (or past it) the line between the two points anywhere, so every step
   along the wall swung the view round, half a turn and more. So the more of the boom is folded (`out`: the share of it left), the less
   the aim point may lie off to a side of the way the view faces (HEAD), and it stays at least `lookNear` m ahead. In the open: untouched */
const HEAD = new THREE.Vector3();
function holdHeading(look, out){
  if (out >= 1) return look;
  const c = camera.position, dx = look.x - c.x, dz = look.z - c.z, on = dx * HEAD.x + dz * HEAD.z, off = dx * HEAD.z - dz * HEAD.x;
  const a = on + Math.max(0, CFG.camera.lookNear - on) * Math.min(1, (1 - out) * 4), o = off * out * out;   // (in over the first quarter of the fold, so it never steps)
  return look.set(c.x + HEAD.x * a + HEAD.z * o, look.y, c.z + HEAD.z * a - HEAD.x * o);
}

const HIT = { x: 0, z: 0 };   // how far the last blow has the lens knocked aside (HIT KICK)
export function updateCamera(dt){
  updateKillCam();   // a big kill's cinematic beat: its weight, lens and slow motion (engine/killcam.js)
  if (G.photo && shared.photoCam && G.paused){ if (shared.opening.on) shared.opening.stop(); shared.photoCam(camera, keepView()); return; }   // photo mode flies the lens itself, from the view the pause stopped on (engine/photo-cam.js)
  if (G.sbPlan && shared.planCam && G.mode === 'play'){ shared.opening.stop(); updatePlanCam(); stood.copy(playerPos()); fresh = false; return; }   // (the battle starts with a swoop down from here, not a cut)
  // the FOV slider wants the real gameplay camera, so the cut slideshow stands down while it's dragged
  if ((G.paused || G.sbMenu) && G.mode === 'play' && !G.fovPreview){ if (shared.opening.on) shared.opening.stop(); updatePauseCam(); return; }
  if (pauseCam){
    camera.position.copy(pauseCam.pos); camera.quaternion.copy(pauseCam.quat);
    camera.fov = pauseCam.fov; camera.updateProjectionMatrix();
    pauseCam = null;
  }
  if (G.cutscene) return;   // a cutscene has the lens (game/cutscene.js)
  if (stood.distanceToSquared(playerPos()) > PUT * PUT) resetCameraRig();   // (a retry, a hub, a duel's marks)
  stood.copy(playerPos());
  // a cut: the rig runs on to where it comes to rest first, so nothing in it glides, climbs over a wall or fades an
  // awning across the new view
  if (fresh && !shared.endCam){ fresh = false; settling = true; updateCamera(1); for (let i = 0; i < 70; i++) updateCamera(1 / 60); settling = false; shared.lensCut = true; }
  if (shared.endCam){ shared.endCam(camera, dt); return; }   // a mission's last shot: the ship climbing away with you aboard (game/endings.js)
  if (turned){ camera.position.copy(RIG); turned = false; }   // (the rig goes on from its own spot)
  const C = CFG.camera;
  const pp = playerPos();
  const f = fwd();
  const vx = player.moveVel.x + player.vel.x, vz = player.moveVel.z + player.vel.z;
  const speed = Math.hypot(vx, vz);
  // look-ahead into motion (kept short: at this distance a long lead would push the hero out of frame)
  // (eased: a dash or a sudden stop would otherwise throw the aim point up to 1.5 m in one frame)
  const lk = G.fovPreview ? 1 : ease(C.leadRate, dt);
  const ld = camStyle().lead;   // (the CAMERA style's share of it: the aim point running ahead reads as the view drifting)
  leadX += (clamp(vx * 0.12, -1.5, 1.5) * ld - leadX) * lk; leadZ += (clamp(vz * 0.12, -1.5, 1.5) * ld - leadZ) * lk;
  const tx = pp.x + leadX, tz = pp.z + leadZ;
  const ty = pp.y + C.pivotY;
  const rv = rightV();
  const side = updateDuelSide(pp, f, rv, dt);
  const lw = lockShot();
  // ----- MANDO camera: HIGH + ALWAYS over a shoulder (helmet never under the crosshair) — the shoulder follows the
  //       way you last strafed, with situational distance & offset strength -----
  let camHi = 0, distMul = 1, ots = 0;
  const jedi = !isGunner(), camHi0 = C.mandoLensUp;
  if (jedi){ player.camOts = 0; swap.live = false; }   // (the Jedi rig below carries its own small offset)
  else {
    const aiming = player.blockHeld || player.zoom || player.aiming > 0;
    const ads = adsOn();                                  // down the sights (or the scope): the tightest framing
    const flying = !player.grounded;
    // never CENTRED: at this distance a centred Mando sits right under the crosshair, so aiming at a head put the
    // reticle on your own back. Stay over one shoulder; the SWAP button changes it (swapShoulder)
    const mag = player.zoom ? C.mandoShoulderScope : ads ? C.mandoShoulderAds : aiming ? C.mandoShoulderAim : flying ? C.mandoShoulderFly : C.mandoShoulder;
    ots = shoulderOffset(pp, ty + camHi0, rv, mag, dt);
    player.camOts = ots;
    ots += aiming ? 0 : side * 0.6;   // (the shoulder already splits them; a duel adds a little, never while aiming)
    camHi = camHi0;                                       // sit over the helmet so it stays below the centred crosshair
    distMul = ads ? C.adsDist : aiming ? 0.88 : 1;        // aiming tucks in over the shoulder, down the sights closer still
  }
  const adsFly = isGunner() && (player.blockHeld || player.zoom);   // aiming → steadier, tighter camera

  // COMBAT FRAMING — a pack closing in pushes the lens back and up so the whole brawl stays on screen
  const boss = bossUp();
  const S = camStyle();   // CAMERA STYLE (Settings · CAMERA, data/camera-style.js): how much of this moves on its own
  // speed backs the gunners' lens off (JA's range doesn't stretch with it), but only a touch: pulled out 4 m on a jetpack
  // boost, on top of the lag below, the hero shrank to a tenth of the screen just when he should look his best
  const pullback = jedi ? 0 : clamp(speed * 0.14, 0, C.speedPullMax) * S.speedPull;
  // (a crowd only counts once it's a real one: a foe or two closing in doesn't push the lens out)
  const crowd = Math.max(0, crowdAround(pp) - S.crowdFrom);
  let frame = Math.min(C.crowdMax, crowd * C.crowdPull);
  let lift = Math.min(1, crowd / 5) * C.crowdLift;
  if (jedi){ frame *= C.ja.frame; lift *= C.ja.frame; }
  if (boss){
    // THE BOSS: a touch more room, and a little more the closer it gets, so its windups stay in the picture
    const bd = Math.hypot(boss.group.position.x - pp.x, boss.group.position.z - pp.z);
    frame = Math.max(frame, C.bossDist + clamp(1 - (bd - 3) / 9, 0, 1) * (C.bossNear - C.bossDist));
    lift = Math.max(lift, C.bossLift);
  }
  // DUEL FRAMING — locked onto a foe, back off with the gap between you so both blades stay on screen
  const lt = player.lockTarget, lp = lt && lt.group && lt.group.position;
  if (lp) frame = Math.max(frame, clamp(Math.hypot(lp.x - pp.x, lp.z - pp.z) * C.duelPull, 0, C.duelMax)) + (player.focusOn ? C.focusBack : 0);
  let duelWant = 0;
  // A DUEL, blade to blade: the lens rises a little, so the foe shows over the hero's shoulders (world/charfade.js thins the hero too)
  if (jedi && G.mode === 'play' && !G.cutscene){
    const q = duelFoe(pp);
    if (q) lift = Math.max(lift, C.ja.duelLift * clamp((C.ja.duelLiftFar - Math.hypot(q.x - pp.x, q.z - pp.z)) / 2, 0, 1));
    duelWant = q ? clamp((C.ja.duelTiltFar - Math.hypot(q.x - pp.x, q.z - pp.z)) / (C.ja.duelTiltFar - C.ja.duelTiltIn), 0, 1) : 0;
  }
  duelW += (duelWant - duelW) * Math.min(1, dt * 1.6);   // (slow: the view settles into a duel, it never jerks)
  if (adsFly) lift *= 0.3;   // don't drift the reticle's eye-line while aiming
  camLift += (lift - camLift) * Math.min(1, dt*2);
  const bike = !!(player.ride && player.ride.kind === 'bike');   // (in the saddle: far enough back for the speeder and the road beside it)
  const rest = (jedi ? C.ja.range : C.mandoDist) * (bike ? C.rideDist + (shared.rideView ? 0.12 + 0.3 * shared.rideView.k : 0) : 1), wantDist = (rest + pullback + frame - (jedi ? C.ja.beside.in * duelBy : 0)) * distMul;
  // draw back quicker than we settle in, so a closing pack is framed before it lands its first hit
  camDist += (wantDist - camDist) * Math.min(1, dt * (wantDist > camDist ? 3.5 : 2.2) * S.zoomRate);   // (the style's zoomRate: a gentler push in and out)
  // CAMERA DISTANCE (Settings): what the player's own share of the resting distance adds or takes, on top of all that. Aiming
  // keeps its own framing: it goes as fast as the sights come up, so they look the same at any setting
  const wantOwn = adsFly ? 0 : rest * (G.camDist - 1) * distMul;
  camOwn = G.fovPreview ? wantOwn : camOwn + (wantOwn - camOwn) * ease(adsFly ? C.adsIn : 4, dt);   // (the slider in hand, often with the game frozen: at once)
  const cosP = Math.cos(G.pitch), sinP = Math.sin(G.pitch);
  // DEATH — the view slowly rises and draws back off the fallen hero (real time: the death slow-mo would stall it)
  let dk = 0;
  if (G.mode === 'dead'){ if (deadAt < 0) deadAt = performance.now(); dk = Math.min(1, (performance.now() - deadAt) / 2500); dk = dk*dk*(3 - 2*dk); }
  else deadAt = -1;
  // (a scoped disruptor keeps its sight picture: no punch-in through a scope)
  // (aiming down the sights: only a touch of it, so the shot and the sight picture stay put)
  const pw = player.zoom ? 0 : punchWeight() * (adsFly ? 0.35 : 1) * S.punch;
  // THE FORCE LEAP (player/jedi/leap.js): left low behind him on the climb, back and over him at the top
  const LV = leapView(dt, jedi && !lt && lw <= 0 ? S.leap : 0, settling);
  let d = (camDist + camOwn + dk*3 + LV.back) * (1 - PUNCH_DIST * pw);
  // (a room of its own, with nothing to see through its walls: the lens stops short of them. world/arenas/farmhouse.js)
  if (shared.room){ const Q = shared.room, bx = -f.x*cosP, bz = -f.z*cosP, to = (b, p, h) => Math.abs(b) < 0.01 ? 99 : ((b > 0 ? h : -h) - p) / b; d = Math.min(d, Math.max(1.5, Math.min(to(bx, pp.x - (Q.x || 0), Q.hx), to(bz, pp.z - (Q.z || 0), Q.hz)))); }
  // THE CALM VIEW (engine/calm-view.js): nobody to fight, so the lens comes in along the line it looks down, and straight down.
  // The aim point goes with it, so the view never turns
  updateCalm(dt, settling);
  const K = jedi ? C.calm.jedi : C.calm.gun, calmIn = bike ? 0 : K.in * Math.min(1, G.camDist), calmDown = (w, lensY, feet) => bike ? 0 : clamp(lensY - feet - C.calm.floor, 0, K.down) * w;
  // where the lens is clipped back toward (JA traces from the aim point; the Mando's rig from the hero's head)
  let ox = pp.x, oy = ty, oz = pp.z, floorY = pp.y;
  if (jedi){
    // ----- JEDI: Jedi Academy's rig (cg_view.cpp, CG_OffsetThirdPersonView). The ideal aim point sits vertOffset over
    // the eye; the ideal lens sits `d` behind it along the line of sight (pitch included: looking down swings it up over
    // the hero, looking up swings it down behind). Each then closes a fixed share of its gap per 50 ms -----
    const J = C.ja, k = dt / 0.05;
    const fy = -sinP, fx = f.x*cosP, fz = f.z*cosP;   // JA's camerafwd (our pitch is + looking down)
    // ATARU'S FLIP OVER (player/jedi/overflip.js): the lens holds tight on the hero through the somersault, with no
    // lag, and rides only a third of the arc's rise, so the turn over the foe's head reads and he never leaves the frame
    const ov = player.mantle && player.mantle.over ? player.mantle : null;
    const camY = ov ? ov.y0 + (ov.y1 - ov.y0) * clamp(ov.t / ov.dur, 0, 1) + (pp.y - (ov.y0 + (ov.y1 - ov.y0) * clamp(ov.t / ov.dur, 0, 1))) * OVER_RISE : pp.y;
    floorY = camY;
    const itx = pp.x, itz = pp.z, aimY = camY + J.eye * (player.group.scale.y || 1) + J.vertOffset + camLift + dk*3 + LV.up;
    const calmLens = (w, v) => { const r = d - calmIn*w; return v.set(itx - fx*r + rv.x*K.side*w, aimY - fy*r - calmDown(w, aimY - fy*r, camY), itz - fz*r + rv.z*K.side*w); };
    const cw = calmShare(pp, calmLens, dt), dj = d - calmIn*cw, ity = aimY - calmDown(cw, aimY - fy*dj, camY);
    TMP.set(itx - fx*dj, ity - fy*dj, itz - fz*dj);
    const ilx = TMP.x, ily = TMP.y, ilz = TMP.z;   // the ideal lens, before the lag
    // turning fast stiffens the lens so it doesn't cut across the orbit (JA: yaw speed in degrees per ms, 1 → 2.5)
    let dy = Math.abs(G.yaw - jaYaw) * 180 / Math.PI % 360; if (dy > 180) dy = 360 - dy;
    let stiff = dt > 0 ? dy / (dt * 1000) : 0;
    stiff = stiff < 1 ? 0 : stiff > 2.5 ? 0.75 : (stiff - 1) * 0.5;
    // (eased: the mouse's counts land unevenly frame to frame, and a stiffness that leapt with each one shook the lag)
    stiffS += (stiff - stiffS) * ease(C.stiffRate, dt); stiff = stiffS;
    jaYaw = G.yaw;
    if (!jaLive || G.fovPreview || ov){ jaTarget.set(itx, ity, itz); jaLoc.copy(TMP); jaLive = true; stiffS = 0; }   // (re)start: no swoop in
    else {
      const tr = Math.pow(1 - J.targetDamp, k);
      jaTarget.set(itx - (itx - jaTarget.x)*tr, ity - (ity - jaTarget.y)*tr, itz - (itz - jaTarget.z)*tr);
      const pk = Math.abs(G.pitch) * 180 / Math.PI / 115;
      let df = J.cameraDamp + (1 - J.cameraDamp) * pk*pk;
      df += (1 - df) * stiff;
      const lr = df >= 1 ? 0 : Math.pow(1 - df, k);
      jaLoc.set(TMP.x - (TMP.x - jaLoc.x)*lr, TMP.y - (TMP.y - jaLoc.y)*lr, TMP.z - (TMP.z - jaLoc.z)*lr);
    }
    // JA's horizontal offset slides lens and aim together, so the view direction is unchanged. It is 0, as in JA: the
    // lens sits square behind the hero, and the only thing that puts him off to one side is the lag above, while he
    // moves (a run, a strafe, a roll pulls him ahead of the lens until it catches up).
    // DUEL SIDE-ON, on top of JA: squared up with one foe, the offset slides `J.duel` of the duel slide (updateDuelSide),
    // so the foe stands beside the hero on screen and its wind-up reads; square behind again once the duel's over.
    // CAMERA SWAY (Settings): how much of that lag shows. 100% is JA's exactly; the default is a touch under it; 0 is
    // locked to the hero with no drift at all. The lag itself runs on JA's numbers either way
    // BESIDE (Settings · DUEL VIEW): the lens goes `lens` m to the right and its aim point `aim` m, so the hero stands to the left
    // and the view turns back in on the foe. The crosshair is still traced from the hero's own eye: aim is untouched
    const h0 = J.horz + side * (J.duel || 0) + K.side * cw, by = duelBy * duelBy * (3 - 2 * duelBy), ha = h0 + J.beside.lens * by, la = h0 + J.beside.aim * by, sw = G.camSway == null ? CAM_SWAY : G.camSway;
    // The trail moves the lens and its aim point TOGETHER (the lens's lag, carried to both), so the view keeps facing the
    // way you look: JA's aim point catches up faster than its lens, which swings the view toward the way you're going and
    // sends a far crosshair the OTHER way across the screen. Here the hero and his crosshair drift out the same way.
    const lx = (jaLoc.x - ilx)*sw, ly = (jaLoc.y - ily)*sw, lz = (jaLoc.z - ilz)*sw;
    TMP.set(ilx + lx + rv.x*ha, ily + ly, ilz + lz + rv.z*ha);
    LOOK.set(itx + lx + rv.x*la, ity + ly, itz + lz + rv.z*la);
    LOOK.y -= Math.tan(J.duelTilt) * d * duelW * clamp(1 - Math.abs(G.pitch) / 0.5, 0, 1);   // THE DUEL VIEW: tipped down onto the pair
    LOOK.y -= Math.tan(LV.tilt) * d * clamp(1.4 - Math.abs(G.pitch) / 0.5, 0, 1);
    ox = jaTarget.x; oy = jaTarget.y; oz = jaTarget.z;
    jaAim.set(itx + rv.x*h0, pp.y + J.aimHeight, itz + rv.z*h0); jaAim.live = true;   // the real free-aim point, no lag; camera framing height stays separate
  } else {
    jaLive = false; jaAim.live = false;
    TMP.set(tx - f.x*d*cosP + rv.x*ots, ty + camHi + camLift + dk*3 + d*sinP, tz - f.z*d*cosP + rv.z*ots);
    const calmLens = (w, v) => { const r = calmIn*w; v.set(TMP.x + f.x*r*cosP, TMP.y - r*sinP, TMP.z + f.z*r*cosP); v.y -= calmDown(w, v.y, pp.y); return v; };
    calmLens(calmShare(pp, calmLens, dt), CALM).sub(TMP); TMP.add(CALM);
  }
  if (jedi) HEAD.copy(LOOK); else HEAD.copy(TMP).addScaledVector(f, d + C.lookAhead);
  if (lw > 0){ TMP.lerp(LOCK_LENS, lw); ox = pp.x; oy = pp.y + 1.3; oz = pp.z; }   // the saber lock's side shot (clipped back toward the hero's chest)
  if (lw > 0) HEAD.lerp(LOCK_LOOK, lw);
  HEAD.sub(TMP).setY(0).normalize();   // (the way the view faces with nothing in the lens's way)
  const kw = lw > 0 ? 0 : KC.w; inShot = kw > 0;
  if (kw > 0){ TMP.copy(KC.lens); ox = KC.look.x; oy = KC.look.y; oz = KC.look.z; }   // THE KILL CAM's shot, a clean cut (clipped back toward the pair)
  // aiming up swings the lens down behind the hero; never let it sink below `minLensY` over their feet, so the
  // view never comes up from the floor. Past that point the swing it would have made raises the aim point instead,
  // so you can keep looking up at the same rate
  const lensFloor = floorY + C.minLensY + (0.5 - C.minLensY) * kw, aimRise = Math.max(0, lensFloor - TMP.y);
  if (TMP.y < lensFloor) TMP.y = lensFloor;
  if (TMP.y < 0.4) TMP.y = 0.4;
  // never park the lens INSIDE a prop (inside one, its ink hull fills the screen black): pull in along the line from
  // the hero's head. The head, not the look-ahead point, because running at a wall puts the look-ahead inside it.
  // Props merely in the way don't move the lens: they fade (below)
  const clear = v => { const k = roomTo(ox, oy, oz, v.x, v.y, v.z); if (k < 1) v.set(ox + (v.x - ox)*k, oy + (v.y - oy)*k, oz + (v.z - oz)*k); return k; };
  // WALL AT YOUR BACK — pulling straight in jams the lens into the back of the hero's head. Try riding the boom up over
  // them first (as JA's and most action games' cameras do), keeping whichever height leaves the longest clear line
  let riseWant = 0;
  if (roomTo(ox, oy, oz, TMP.x, TMP.y, TMP.z) < 1){
    const reach = r => roomTo(ox, oy, oz, TMP.x, TMP.y + r, TMP.z) * Math.hypot(TMP.x - ox, TMP.y + r - oy, TMP.z - oz);
    let best = reach(0) + 0.6;   // a rise has to buy real room to be worth tipping the view down
    for (const r of C.wallRise){ const L = reach(r); if (L > best){ best = L; riseWant = r; } }
  }
  camRise += (riseWant - camRise) * Math.min(1, dt * 3);
  TMP.y += camRise;
  // INERTIA — the camera lags when you boost / fly fast (a swoop, at C.boostRate and never more than C.boostTrail behind),
  // but snaps tight when you're AIMING
  const lagBase = (adsFly) ? 0.000004 : (isGunner() && (player.boosting || speed > 14)) ? Math.exp(-Math.max(C.boostRate, speed / C.boostTrail)) : 0.000008;
  // (frozen sim: dt = 0 would leave the lens stuck on the last pause cut, so the FOV preview snaps straight to the gameplay spot)
  // (the Jedi rig has already done its own easing)
  if (jedi || lw > 0 || kw > 0){ applyBoom(TMP, ox, oy, oz, lw > 0 || kw > 0 || wasShot || G.fovPreview, dt); wasShot = kw > 0; camera.position.copy(TMP); }
  else {
    const cut = G.fovPreview || wasShot; wasShot = false;   // (back from a kill cam: straight to the follow spot, no glide)
    const a = cut ? 1 : 1 - Math.pow(lagBase, dt);
    camera.position.lerp(TMP, a); EASED.lerp(CALM, a);   // (the aim point follows the calm view as the lens does)
    // the shoulder swap already runs on its own timed ease (shoulderOffset): carry this frame's share of it in full
    // rather than through the follow lag too, or the swap would trail the lag and feel slow and soft
    const dOts = ots - lastOts;
    if (Math.abs(dOts) < 3){ camera.position.x += rv.x * dOts * (1 - a); camera.position.z += rv.z * dOts * (1 - a); }
    // (the boom works on where the lag leaves the lens: it trails the ideal spot, and could swing into a prop the ideal spot is clear of)
    if (cut || dt > 0) applyBoom(camera.position, ox, oy, oz, cut, dt);   // (frozen: the lens is already where the boom left it)
  }
  if (bike && shared.rideLens && !(lw > 0 || kw > 0)) shared.rideLens(camera.position);   // (never through the wall beside the road: speeder/drive.js)
  lastOts = jedi ? 0 : ots;
  // SHAKE — trauma model: strength is shake², so chip damage barely registers and a boss slam rattles the screen.
  // Smooth noise (real time, so a hitstop freeze-frame still trembles) with a touch of roll; damped while scoped.
  const now = performance.now() / 1000;
  let shakeRoll = 0;
  if (G.shake > 0){
    G.shake = Math.max(0, G.shake - dt*2.2);
    const tr = Math.min(1, G.shake) ** 2 * (player.zoom ? 0.35 : adsFly ? 0.6 : 1) * G.shakeScale;   // × the SHAKE setting
    camera.position.x += wob(now, 0.0) * tr * C.shake * 1.6;
    camera.position.y += wob(now, 1.7) * tr * C.shake * 1.6;
    camera.position.z += wob(now, 3.1) * tr * C.shake;
    shakeRoll = wob(now, 5.3) * tr * C.shakeRoll * S.shakeRoll;
  }
  // HIT KICK — taking a blow knocks the lens away from where it came from, then springs back
  // (the lens goes there over a few frames, never in one: a hop of the whole of it in a single frame reads as a stutter)
  let hx = 0, hz = 0;
  const hitAge = player.camKickT != null ? G.gt - player.camKickT : 1;
  if (hitAge < 0.3){
    const kx = pp.x - player.camKickX, kz = pp.z - player.camKickZ, kl = Math.hypot(kx, kz) || 1;
    const amt = (1 - hitAge / 0.3) ** 2 * C.hitKick * (player.zoom ? 0.3 : 1) * G.shakeScale;
    hx = kx / kl * amt; hz = kz / kl * amt;
  }
  const hk = 1 - Math.exp(-C.hitEase * dt);
  HIT.x += (hx - HIT.x) * hk; HIT.z += (hz - HIT.z) * hk;
  camera.position.x += HIT.x; camera.position.z += HIT.z; camera.position.y -= Math.hypot(HIT.x, HIT.z) * 0.3;
  // CUT KICK — a lightsaber's kill carries the lens a little way with the blade (enemies/damage.js bladeKill). On the real clock, so it
  // moves through the blow's own freeze
  if (player.cutKick){
    const K = player.cutKick, age = (performance.now() - K.t) / 1000 / C.cutKick[1];
    if (age < 1){ const amt = C.cutKick[0] * Math.sin(Math.PI * Math.sqrt(age)) * (1 - age) * 1.6 * (player.zoom ? 0.3 : 1) * G.shakeScale; camera.position.x += K.x * amt; camera.position.y += K.y * amt; camera.position.z += K.z * amt; }
    else player.cutKick = null;
  }
  // HANDHELD SWAY — a faint idle drift so the view feels held, not bolted on; gone when moving fast or aiming
  if (C.sway > 0 && S.idleSway > 0 && !adsFly && G.mode === 'play'){   // (CINEMATIC only: in the calmer styles the view holds still)
    const sw = C.sway * S.idleSway * (1 - clamp(speed / 6, 0, 1));
    camera.position.x += Math.sin(now * 0.63) * sw; camera.position.y += Math.sin(now * 0.91 + 1.3) * sw * 0.7;
  }
  // TOUCHDOWN — the view dips with the impact (decayed in updatePlayer); it drops over a few frames rather than in one
  const dip = player.landDip || 0;
  dipS = dip < dipS ? dip : dipS + (dip - dipS) * ease(C.dipRate, dt);
  if (dipS > 0) camera.position.y -= dipS;
  if (camera.position.y < 0.25) camera.position.y = 0.25;        // none of the above may push the lens under the floor
  // ...or into a prop: the lag, shake, hit kick and sway all move the lens after the check above, so check where it
  // actually ended up
  const out = boom * clear(camera.position);   // how much of the boom is left
  // SEE-THROUGH — a prop standing between the lens and the hero turns slightly see-through (world/camblock.js, ink.js)
  // (while a place opens on its first picture, that is where the lens is)
  updatePropFade(shared.opening.on ? shared.opening.at : camera.position, pp.x, pp.y, pp.z, dt);
  // Mando aims a bit ABOVE its own head height; while DIVING the look target drops so the camera follows the dive angle
  diveS += ((isGunner() && player.boosting ? clamp(player.vy * 0.06, -2.0, 0) : 0) - diveS) * ease(6, dt);   // (eased: a boost's end no longer jerks the view up)
  const diveLook = diveS;
  // LOOKING DOWN — the lens climbs overhead, and aiming far past the hero from up there drops them off the bottom of the
  // screen. As the view tips over, draw the aim point back in toward the hero and down toward the waist, so they stay
  // in frame
  let td = clamp((G.pitch - C.topDownFrom) / (1.2 - C.topDownFrom), 0, 1);
  td = td*td*(3 - 2*td);
  const ahead = C.lookAhead * (1 - td * C.topDownAhead);
  const look = jedi ? punchLook(LOOK, pw)   // JA: the view runs from the lens through its aim point, over the hero's head
    : punchLook(LOOK.set(tx + f.x*ahead + rv.x*ots, ty + C.lookUp + 0.3 + diveLook + aimRise - td * C.topDownDrop, tz + f.z*ahead + rv.z*ots).add(EASED), adsFly ? pw * 0.3 : pw);   // (and the aim leans less still)
  if (lw > 0) look.lerp(LOCK_LOOK, lw);
  camera.lookAt(kw > 0 ? KC.look : holdHeading(look, out));
  // camera ROLL into a strafe — subtle for the Jedi; a pronounced Max-Payne bank for the boosting Mando, but
  // damped right down while AIMING so the shot stays readable.
  const strafe = vx * (-f.z) + vz * f.x;
  let rollGain = (isGunner()) ? (player.boosting ? 0.013 : !player.grounded ? 0.009 : 0.006) : 0.0035;
  let rollMax  = (isGunner()) ? (player.boosting ? 0.13 : 0.08) : 0.045;
  if (adsFly){ rollGain *= 0.35; rollMax *= 0.45; }
  // (eased: the strafe speed jumps on a dash, a stop or a shove, and the bank used to jump with it)
  rollS += (clamp(-strafe * rollGain, -rollMax, rollMax) - rollS) * ease(C.rollRate, dt);
  camera.rotateZ(rollS * S.roll * (1 - kw) + shakeRoll + (G.camRoll || 0) * S.list);   // (the style's roll: COMFORT and STANDARD hold the horizon level; G.camRoll: a listing deck, game/twists/list.js)
  // FOV kick on dashes and at speed (and the trooper's sprint: data/trooper.js sprint.fov); down the sights the view narrows by the gun's own `adsZoom` (degrees), and a
  // scope drops to its `scopeFov` (data/mando.js, data/trooper.js): each gun aims with its own magnification
  const adsCut = adsZoomNow();
  // IMPACT PUNCH — heavy hitstop snaps the view in a touch (instantly, the sim is frozen) and slow-mo holds it there,
  // so the big moments feel close; it releases once the beat is over
  if (G.mode === 'play' && !player.zoom && player.fin && player.fin.cam && G.finCam !== false) fovPunch = Math.min(FINISHER.cam, fovPunch + dt * FINISHER.cam * 6);   // a big SABER FINISHER: the view pushes in while it plays
  else if (G.mode === 'play' && !player.zoom && (G.hitstop > 0.04 || G.slowmo < 0.9)) fovPunch = C.impactFov;
  else fovPunch = Math.max(0, fovPunch - dt * C.impactFov * 4);
  /* THE VIEW'S WIDTH, in two parts. The player's own zoom (down the sights, a scope) is camFov, on its own quick ease. The
     automatic swings ride on top as one sum, capped by the style (S.fovSwing) and eased on its rate: the kicks (a dash,
     speed, the trooper's sprint, the form's own kick) minus the push-ins (an impact or a finisher, a story punch-in,
     the lock-on squeeze). Stacked uncapped they could move the view 15° and more while you play, which is what made
     the world seem to stretch and shrink */
  const restFov = player.zoom ? scopeFov() : baseFov(C) - adsCut;
  // previewing the FOV setting (often while paused, dt = 0): snap so the view follows the slider at once
  camFov = G.fovPreview ? restFov : camFov + (restFov - camFov) * Math.min(1, dt * (player.zoom || adsCut > 0 ? C.adsIn : lastAds ? C.adsOut : 7));
  if (adsCut > 0 || player.zoom) lastAds = true; else if (Math.abs(restFov - camFov) < 0.5) lastAds = false;
  const kickWant = player.zoom ? 0 : (adsCut > 0 ? 0 : (player.dashT > 0 ? (player.dodgeKind === 'roll' ? 2 : 10) : 0) + (bike && shared.rideView ? 7 * shared.rideView.k + 4 * shared.rideView.boost : 0) + clamp(speed * 0.2, 0, 6) + (isTrooper() ? TROOPER.sprint.fov * (player._sprK || 0) : 0)) + (stance().fovKick || 0) + (jedi ? LV.kick : 0);   // (no speed kick down the sights)
  kickS = G.fovPreview ? kickWant : kickS + (kickWant - kickS) * ease(player.zoom || adsCut > 0 ? Math.max(S.fovRate, C.adsIn) : S.fovRate, dt);   // (going down the sights clears it as fast as the zoom comes in)
  const swing = clamp(kickS - fovPunch - PUNCH_FOV * pw - lw * DUEL.lock.cam.fov * (0.5 + 0.5 * Math.abs(LOCK_CAM.bal)), -S.fovSwing, S.fovSwing);
  const fov = kw > 0 ? KC.fov : camFov + swing;   // (the kill cam is a cut of its own, on its own lens)
  if (Math.abs(camera.fov - fov) > 0.02){ camera.fov = fov; camera.updateProjectionMatrix(); }
  if (kw <= 0 && lw <= 0 && shared.waitLens){ RIG.copy(camera.position); turned = shared.waitLens(camera, pp, dt, duelSign); }   // a beaten boss on his knees before you: round to where the two of you show (boss/last-blow.js)
  if (kw <= 0 && shared.seatView && player.ride){ RIG.copy(camera.position); turned = shared.seatView(camera, pp, dt); }   // (at the wheel of something a great deal bigger than he is: game/vell-ship.js)
  if (kw <= 0){ PLAY.pos.copy(camera.position); PLAY.quat.copy(camera.quaternion); PLAY.fov = camera.fov; PLAY.yaw = G.yaw; PLAY.at.copy(pp); }
  // a place's first picture, and the way in from it, over all of that (game/first-picture.js)
  if (!settling && !turned){ RIG.copy(camera.position); turned = shared.opening.step(camera, pp, dt) || shared.look.step(camera, pp, dt, kw > 0 || lw > 0); }   // (or the view turned to the objective while its key is held: game/look.js)
}
/* THE KILL CAM, like a place's first picture, ONLY OWNS THE PICTURE. Everything that aims does it down the camera (player/aim.js:
   the crosshair's ray), so a burst still going when the shot cut away was fired along the cinematic lens, off to the side. Once a
   frame is drawn the camera goes back to where play had it (carried along with the hero, and turned as they've looked round since). */
const PLAY = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 60, yaw: 0, at: new THREE.Vector3() }, UP = new THREE.Vector3(0, 1, 0), TURN = new THREE.Quaternion();
/* what he rides has carried him so far this frame, and the lens with him: its lag is for his own feet (speeder/free.js) */
export function carryView(x, y, z){ for (const v of [camera.position, jaLoc, jaTarget]){ v.x += x; v.y += y; v.z += z; } }
export function playLens(){
  bringBack();   // (whoever of yours stood in front of the shot)
  if ((KC.w <= 0 && !shared.opening.on && !shared.look.on) || G.mode !== 'play' || G.cutscene || G.paused || G.sbMenu || G.skillSelect || G.sbPlan) return;
  const pp = playerPos();
  TURN.setFromAxisAngle(UP, G.yaw - PLAY.yaw);
  camera.position.copy(PLAY.pos).sub(PLAY.at).applyQuaternion(TURN).add(pp);
  camera.quaternion.copy(PLAY.quat).premultiply(TURN);
  if (camera.fov !== PLAY.fov){ camera.fov = PLAY.fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
}
