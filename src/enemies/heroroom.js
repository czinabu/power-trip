// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ROOM FOR A HERO — a foe on its feet never walks into a hero, or stands in one: its own step ends at his body, and if they
   are in each other anyway (he rolled through it) it is the foe who backs out, at CONTACT.yield, so nobody is ever pushed
   about by a crowd. The hero's side of it, stopping at the foe, is player/contact.js. The host runs it for every hero. */

import { player } from '../state.js';
import { players } from '../player/players.js';
import { passing } from '../player/contact.js';
import { bodyRadius } from './bodyshape.js';
import { CONTACT } from '../data/movement.js';

// (its own moves, a hold, a lock and a finisher put the two of them where they need to be)
const AFOOT = { chase: 1, windup: 1, strike: 1, recover: 1 };

export function heroRoom(e, dt){
  const g = e.group.position, x0 = e.roomX ?? g.x, z0 = e.roomZ ?? g.z;
  if (AFOOT[e.state] && !e.converted && !e.rooted) for (const p of players){
    if (!p.here || p.down || Math.abs(p.pos.y - g.y) > CONTACT.high) continue;
    if (p.local && (passing() || player.fin)) continue;
    const dx = g.x - p.pos.x, dz = g.z - p.pos.z, d = Math.hypot(dx, dz);
    const r = bodyRadius(e, p.pos) + CONTACT.walk - 0.02;   // (a hair inside where he is stopped, so the two never push at each other)
    if (d >= r) continue;
    const nx = d > 0.01 ? dx / d : -Math.sin(e.group.rotation.y), nz = d > 0.01 ? dz / d : -Math.cos(e.group.rotation.y);
    const into = -((g.x - x0) * nx + (g.z - z0) * nz);   // what its own step took it in by: all of that comes off
    const out = Math.min(r - d, Math.max(0, into) + CONTACT.yield * dt);
    g.x += nx * out; g.z += nz * out;
  }
  e.roomX = g.x; e.roomZ = g.z;
}
