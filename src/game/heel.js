// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* SOMEBODY SMALL AT YOUR HEELS, IN A FIGHT (game/endings.js: the child you went back for). On a walk they trail you. Once a foe is
   near they get you between them and it: every look they weigh the places round you, and take the one that is furthest from the
   foes, behind your back, and with no wall or body in it. They go round you to get there, on the quieter side, never through you.
   Meanwhile they take up no room (world/persons.js `ghost`), so a step back or a dodge of yours never ends at them.

     stepHeel(H, m, hero, dt)   moves `m`. true: it has them · false: nobody is near, walk them as ever. H: the caller's own {}
   Every screen works it out for itself, from the foes it is shown. */

import { player, enemies, shared } from '../state.js';
import { clamp } from '../utils.js';
import { spotBlocked, segBlockedBySolids, collideSolids, groundAt } from '../world/collision.js';
import { standing } from '../world/persons.js';

export const HEEL = {
  see: 13,        // m from you a foe starts to count
  calm: 1.6,      // s with none there before they trail you again
  r: 2.7, tight: 1.7,   // m from you: their place, and the one with your back to a wall
  least: 1.25,    // ...and never nearer than this on the way round
  spots: 16, every: 0.15,   // places weighed, and how often (s)
  pace: 9,        // m/s, the most they run
  lead: 0.8,      // rad round you they look ahead
  cower: 0.6,     // how far they shrink, standing there
};
const PI2 = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const foes = [];
function look(c){
  foes.length = 0;
  const add = (p) => { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < HEEL.see && Math.abs(p.y - c.y) < 5) foes.push({ x: p.x, z: p.z, a: Math.atan2(dx, dz), w: 1 / (1 + d / 4) }); };
  for (const e of enemies) if (!e.dead && !e.converted && !e.dummy && e.group) add(e.group.position);
  const B = shared.boss; if (B && B.hp > 0 && B.group) add(B.group.position);
  return foes.length;
}
// how bad a place is: the side of you the foes are on, how near they are to it, and the ground your own blade sweeps
function danger(c, a, r, face){
  const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; let k = face == null ? 0 : 0.45 * (1 + Math.cos(a - face));
  for (const f of foes) k += f.w * (1 + Math.cos(a - f.a)) + 3 / (1 + (f.x - x) ** 2 + (f.z - z) ** 2);
  return k;
}
function pick(H, m, c, at, face){
  let best = null, bk = Infinity;
  for (const r of [HEEL.r, HEEL.tight]){
    for (let i = 0; i < HEEL.spots; i++){
      const a = i / HEEL.spots * PI2, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
      if (spotBlocked(x, z, 0.3) || segBlockedBySolids(c.x, c.z, x, z)) continue;
      let k = danger(c, a, r, face) + 0.35 * Math.abs(wrap(a - at)) / Math.PI - (H.to != null && Math.abs(wrap(a - H.to)) < 0.01 ? 0.25 : 0);
      for (const P of standing()) if (P.g !== m && Math.hypot(P.pos.x - x, P.pos.z - z) < P.r + 0.5) k += 1.2;
      if (k < bk){ bk = k; best = a; H.r = r; }
    }
    if (best != null) break;
  }
  H.to = best ?? at;
  // which way round: the shorter, unless that is the side the foes are on
  const d = wrap(H.to - at), o = d - Math.sign(d || 1) * PI2;
  H.way = Math.abs(d) > 0.9 && danger(c, at + d / 2, H.r, face) > danger(c, at + o / 2, H.r, face) + 0.5 * (Math.abs(o) - Math.abs(d)) ? Math.sign(o) : Math.sign(d);
}

export function stepHeel(H, m, hero, dt){
  const c = hero.pos, p = m.position;
  if (look(c)) H.calm = HEEL.calm; else H.calm = (H.calm || 0) - dt;
  const on = H.calm > 0; m.userData.ghost = on;
  if (!on){ H.to = null; H.t = 0; H.cower = 0; return false; }
  const dx = p.x - c.x, dz = p.z - c.z, far = Math.hypot(dx, dz), at = far > 0.05 ? Math.atan2(dx, dz) : (hero.local ? player.faceYaw : 0) + Math.PI;
  if ((H.t = (H.t || 0) - dt) <= 0 || H.to == null){ H.t = HEEL.every; pick(H, m, c, at, hero.local ? player.faceYaw : null); }
  // round you, a little way ahead at a time; straight there from further off
  let turn = wrap(H.to - at); if (Math.abs(turn) > 0.9 && H.way && Math.sign(turn) !== H.way) turn += H.way * PI2;
  const a = at + (far > HEEL.r * 2 ? turn : clamp(turn, -HEEL.lead, HEEL.lead));
  const tx = c.x + Math.sin(a) * H.r - p.x, tz = c.z + Math.cos(a) * H.r - p.z, d = Math.hypot(tx, tz);
  H.run = d > (H.run ? 0.15 : 0.45);   // (a shuffle of yours doesn't set them off)
  if (H.run){
    const v = Math.min(d, clamp(d * 6, 1.5, far > 6 ? 13 : HEEL.pace) * dt); p.x += tx / d * v; p.z += tz / d * v;
    const qx = p.x - c.x, qz = p.z - c.z, q = Math.hypot(qx, qz); if (q < HEEL.least && q > 0.01){ const o = Math.min(HEEL.least, q + HEEL.pace * dt); p.x = c.x + qx / q * o; p.z = c.z + qz / q * o; }
    if (!segBlockedBySolids(c.x, c.z, p.x, p.z)) collideSolids(p, 0.25, true);   // (lost behind a wall: as on the walk, through it and back to you)
  }
  const y = groundAt(p.x, p.z, Math.max(p.y, c.y) + 0.6); p.y += (Math.max(0, y > 3.5 && c.y < 3.5 ? 0 : y) - p.y) * Math.min(1, dt * 9);
  const yaw = H.run && d > 0.3 ? Math.atan2(tx, tz) : Math.atan2(c.x - p.x, c.z - p.z);
  m.rotation.y += wrap(yaw - m.rotation.y) * Math.min(1, dt * 12);
  H.cower = H.run ? 0 : HEEL.cower;
  return true;
}
