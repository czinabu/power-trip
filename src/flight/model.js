// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FLIGHT MODEL: Kiru Gate's open-space one (its js/openflight.js and js/update/flight.js), as a plain function of a
   ship's state and what the pilot asks of it. She goes where she points:
     · the path swings round to the nose at the hull's own pace, and most of the speed comes round with it
     · a hard turn costs speed, down to about the speed she turns best at; easing the stick gives it back
     · side thrusters are their own, and take nothing from the drive
     · a drift ends with a push onto the new heading
     · hands off the throttle she keeps a steady speed, and stops short of rock in her way. The brake stops her for good
   Nose along -z. Nothing here draws or listens: flight/flight.js does both. */

import * as THREE from 'three';
import { FLY } from '../data/flight.js';

const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _x = new THREE.Vector3(1, 0, 0), _y = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turnBy = (q, axis, a) => q.multiply(_q.setFromAxisAngle(axis, a));

export const newShip = () => ({ pos: new THREE.Vector3(), q: new THREE.Quaternion(), vel: new THREE.Vector3(), stick: { x: 0, y: 0 },
  throttle: 0.5, turnX: 0, turnY: 0, sideX: 0, sideY: 0, hardT: 0, snapT: 0, cell: 100, spent: false, boost: false, drift: false, braked: false });
export const noseOf = (S, out) => out.set(0, 0, -1).applyQuaternion(S.q);
export const top = (H) => FLY.max * H.spd;   // the hull's top speed without boost
export const NO_HANDS = { thr: 0, x: 0, y: 0, roll: 0, boost: false, brake: false, drift: false };

/* one step. I: { thr -1..1, x, y (side thrusters), roll, boost, brake, drift } · room(S, dir): metres of clear space along dir */
export function stepShip(S, H, I, dt, room){
  if (dt <= 0) return;
  // the stick moves in a circle, so a corner turns her no faster than straight across, with a still middle to rest in
  const len = Math.hypot(S.stick.x, S.stick.y); if (len > 1){ S.stick.x /= len; S.stick.y /= len; }
  const m = clamp((Math.min(1, len) - FLY.dead) / (1 - FLY.dead), 0, 1), sx = len > 0 ? S.stick.x / Math.max(len, 1) * (m / Math.min(1, len)) : 0, sy = len > 0 ? S.stick.y / Math.max(len, 1) * (m / Math.min(1, len)) : 0;
  // ---- the drift, and the cell it and the boost share ----
  const was = S.drift;
  S.drift = !!I.drift && !S.spent && S.cell > 0 && S.vel.length() > FLY.drift.min;
  if (was && !S.drift && S.vel.length() > 1) S.snapT = FLY.snap[0];
  // ---- turning: the nose takes a moment to build into a turn and out of it ----
  const k = Math.min(1, S.vel.length() / top(H)), rate = S.drift ? FLY.drift.turn : k < H.best ? FLY.still + (FLY.best - FLY.still) * k / H.best : FLY.best - (FLY.best - 1 + H.loss) * (k - H.best) / (1 - H.best);
  const turn = FLY.turn * H.turn * rate, ease = 1 - Math.exp(-H.ease * dt);
  S.turnX += (sx * turn - S.turnX) * ease; S.turnY += (sy * turn - S.turnY) * ease;
  turnBy(S.q, _y, -S.turnX * dt); turnBy(S.q, _x, -S.turnY * dt); turnBy(S.q, _z, I.roll * H.roll * dt);
  S.q.normalize();
  // ---- the throttle ----
  if (I.thr > 0) S.throttle = Math.min(1, S.throttle + 0.8 * I.thr * dt);
  else if (I.thr < 0) S.throttle = Math.max(-0.35, S.throttle + 0.8 * I.thr * dt);
  else idle(S, H, m, dt, room);
  if (I.brake){ S.throttle = 0; S.braked = true; } else if (I.thr || I.boost) S.braked = false;
  S.boost = !!I.boost && S.cell > 0 && !S.spent && !S.drift;
  if (S.boost || S.drift){ S.cell = Math.max(0, S.cell - (S.boost ? FLY.cell.drain : FLY.drift.drain) * dt); if (!S.cell) S.spent = true; }
  else { S.cell = Math.min(100, S.cell + FLY.cell.fill * H.cell * dt); if (S.spent && !I.boost && !I.drift && S.cell > FLY.cell.again) S.spent = false; }
  // ---- thrust ----
  if (S.drift) S.sideX = S.sideY = S.hardT = 0;   // (she slides on: the drive waits for the new heading)
  else thrust(S, H, I, m, sx, sy, dt);
  S.pos.addScaledVector(S.vel, dt);
}
// the throttle when nobody is asking for any: the hull's best turning speed, or slower for what is in the way
function idle(S, H, m, dt, room){
  let to = H.best * (1 - FLY.ease * m * m), rate = FLY.thr;
  if (S.braked){ to = 0; rate = 5; }
  else if (S.boost) to = 1;
  else if (room){
    const v = S.vel.length(); if (v < 6) noseOf(S, _v); else _v.copy(S.vel).multiplyScalar(1 / v);
    const d = room(S, _v), lim = Math.sqrt(2 * FLY.clear.brake * FLY.accel * H.acc * Math.max(0, d - FLY.clear.gap)) / top(H);
    if (lim < to){ to = lim; rate = 5; }
  }
  S.throttle += clamp(to - S.throttle, -rate * dt, rate * dt);
}
function thrust(S, H, I, m, stx, sty, dt){
  const plain = top(H), push = FLY.accel * H.acc, mult = S.boost ? FLY.boost : 1;
  _v.copy(S.vel).applyQuaternion(_q.copy(S.q).invert());
  let f = -_v.z, x = _v.x, y = _v.y;   // along the nose, and across it
  if (S.snapT > 0){   // out of a drift: the drive bites and swings the whole path onto the nose, speed and all
    S.snapT -= dt;
    const side = Math.hypot(x, y), v = Math.hypot(f, side), off = Math.atan2(side, f), to = Math.max(0, off - FLY.snap[1] * dt), k = side > 1e-4 ? Math.sin(to) * v / side : 0;
    f = Math.cos(to) * v; x *= k; y *= k;
    if (off < 0.02) S.snapT = 0;
  }
  // what the side thrusters added last frame comes off first: what is left across the nose is the slide
  x -= S.sideX; y -= S.sideY;
  const sa = FLY.side[1] * H.acc * dt;
  S.sideX += clamp(I.x * plain * FLY.side[0] - S.sideX, -sa, sa); S.sideY += clamp(I.y * plain * FLY.side[0] - S.sideY, -sa, sa);
  // the slide fades at the hull's grip, and gives its speed to the nose
  const slip = Math.hypot(x, y), k = Math.min(1, Math.abs(f) / plain), b = H.best, grip = k < b ? H.grip[0] : H.grip[0] + (H.grip[1] - H.grip[0]) * (k - b) / (1 - b);
  const left = slip > 1e-4 ? Math.max(0, slip * Math.exp(-grip * dt) - push * dt) / slip : 0;
  x *= left; y *= left;
  if (f > 0) f = Math.min(Math.max(f, plain * mult), f + (Math.hypot(f, slip) - Math.hypot(f, slip * left)) * H.keep);
  // a hard turn costs speed; one held on and on tightens (turning back the other way starts it over)
  const [t0, t1, floor] = FLY.tight;
  S.hardT = clamp(m > 0.7 ? (stx * S.turnX + sty * S.turnY < 0 ? 0 : S.hardT + dt) : S.hardT - 3 * dt, 0, t1);
  const T = S.throttle, low = Math.min(T, b * (FLY.hold + (floor - FLY.hold) * Math.max(0, (S.hardT - t0) / (t1 - t0))));
  const want = (S.boost ? T : T - (T - low) * Math.pow(m, FLY.curve)) * plain * mult, a = push * mult * dt;
  f += clamp(want - f, -a, a);
  S.vel.set(x + S.sideX, y + S.sideY, -f).applyQuaternion(S.q);
}
