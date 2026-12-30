// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BODY THE FORCE MOVES. In the air it bends round the shove, the limbs left behind; skidding on its feet it digs its
// heels in and folds over it; driven into a wall it slides down it. All read from the motion the legs already measure
// (enemies/gait.js), so a co-op guest's copies do the same; only the slump is told (e.slump: net/foes.js).
// Tunables: data/room-react.js.

import { clamp } from '../utils.js';
import { FLUNG } from '../data/room-react.js';
import { groundAt, solidAt } from '../world/collision.js';

const ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-k * dt));
const AIR = { knockdown: 1, ragdoll: 1 }, FEET = { recover: 1, chase: 1, windup: 1 };

/* once a frame, before the legs: b.f / b.s how hard it is thrown along its own front (+) and side, b.skid the braced
   slide, b.slump the way down a wall */
export function flungPose(e, g, dt){
  const b = e.bend || (e.bend = { f: 0, s: 0, skid: 0, slump: 0, k: 0 }), L = e.legs;
  let f = 0, s = 0, skid = 0;
  if (L){
    const y = g.rotation.y, sp = Math.hypot(L.vx, L.vz);
    const fw = L.vx * Math.sin(y) + L.vz * Math.cos(y), sd = L.vx * Math.cos(y) - L.vz * Math.sin(y);
    if (AIR[e.state] && sp > FLUNG.from && g.position.y - groundAt(g.position.x, g.position.z, g.position.y + 0.3) > 0.12){
      const k = clamp((sp - FLUNG.from) / (FLUNG.full - FLUNG.from), 0, 1) / sp;
      f = fw * k; s = sd * k;
    } else if (!e.dead && !e.t.fly && FEET[e.state] && fw < -FLUNG.skid && (e.skid || e.net))
      skid = clamp((-fw - FLUNG.skid) / (FLUNG.skidFull - FLUNG.skid), 0, 1) * 0.6 + 0.4;
  }
  const up = f || s;
  b.f = ease(b.f, f, dt, up ? 22 : 9); b.s = ease(b.s, s, dt, up ? 22 : 9);
  b.skid = ease(b.skid, skid, dt, skid ? 20 : 6);
  b.slump = ease(b.slump, e.slump || 0, dt, e.slump ? 7 : 5);
  if (b.slump < 0.01 && !e.slump) b.slump = 0;
  return b;
}
// which way the legs are posed while the Force has them (null: as the state says)
export const flungLegs = e => e.bend && (e.bend.slump > 0.05 || e.bend.skid > 0.12) ? 'off' : null;

/* the wall a body met at (nx, nz out of its face): is it tall enough to slide down? */
export const wallBehind = (p, nx, nz) => [0.75, 1].every(d => solidAt(p.x - nx * d, p.y + FLUNG.slump.wall, p.z - nz * d));
export function slumpAt(e, nx, nz, k){
  if (e.t.fly || e.t.heavy || !wallBehind(e.group.position, nx, nz)) return false;
  e.slump = k; e.group.rotation.set(0, Math.atan2(nx, nz), 0);
  return true;
}
/* a body thrown dead into a wall: it slides down and is left sitting there. True once it has taken the fall over */
export function slumpDead(e, nx, nz, speed){
  if (!e.dead || speed < 5 || e.defeat || e.crumple || e.fin || !slumpAt(e, nx, nz, FLUNG.slump.dead)) return false;
  e.vel.set(0, 0, 0);
  return true;
}
/* the fallen in a Force power's way are thrown with the rest (the host's bodies; a guest sees where they land) */
export function tossFallen(e, dx, dz, mul = 1){
  if (!e.dead || e.net || e.state !== 'fade' || !(e.rag || e.st > 0.7) || e.fin) return;
  const C = FLUNG.corpse;
  e.slump = 0; e.defeat = e.defeat && { ...e.defeat, live: false };
  e.state = 'ragdoll'; e.crumple = false; e.fall = e.fall || { s: e.group.rotation.x >= 0 ? 1 : -1, roll: 0, flip: false, yaw: 1.5 };
  e.vel.set(dx * C.speed * mul, C.lift, dz * C.speed * mul);
}
