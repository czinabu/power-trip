// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ROOM FOR A HERO — a foe on its feet never walks into a hero, or stands in one: its own step ends at his body, and if they
   are in each other anyway (he rolled through it) it is the foe who backs out, at CONTACT.yield, so nobody is ever pushed
   about by a crowd. The hero's side of it, stopping at the foe, is player/contact.js. The host runs it for every hero.
   Nor does it walk through anybody else: the squad, whoever stands there (world/persons.js), or another foe. */

import { player, enemies } from '../state.js';
import { players } from '../player/players.js';
import { passing } from '../player/contact.js';
import { bodyRadius } from './bodyshape.js';
import { CONTACT } from '../data/movement.js';
import { CIV } from '../game/civilians.js';
import { keepApart, setOut } from '../world/persons.js';

// (its own moves, a hold, a lock and a finisher put the two of them where they need to be)
const AFOOT = { chase: 1, windup: 1, strike: 1, recover: 1 };
// (a hero is seen to first, and whoever is being got out has room made for them: game/civilians.js civSeparate)
const seenTo = P => players.some(p => p.pos === P.pos) || CIV.list.some(c => c.m === P.g);

export function heroRoom(e, dt){
  const g = e.group.position, x0 = e.roomX ?? g.x, z0 = e.roomZ ?? g.z;
  if (AFOOT[e.state] && !e.rooted) for (const p of players){
    if (!p.here || p.down || Math.abs(p.pos.y - g.y) > CONTACT.high) continue;
    if (p.local && (passing() || player.fin)) continue;
    const dx = g.x - p.pos.x, dz = g.z - p.pos.z, d = Math.hypot(dx, dz);
    const r = bodyRadius(e, p.pos) + CONTACT.walk - 0.02;   // (a hair inside where he is stopped, so the two never push at each other)
    const nx = d > 0.01 ? dx / d : -Math.sin(e.group.rotation.y), nz = d > 0.01 ? dz / d : -Math.cos(e.group.rotation.y);
    if (d >= r){
      // room to swing: it steps back from a hero who is fighting it from too close (one who only walks up is stopped by it), unless it is striking, or the kind that stands its ground
      const free = r - CONTACT.walk + CONTACT.back - d;
      if (p.fighting && free > 0 && (e.state === 'chase' || e.state === 'recover') && !e.t.heavy && !e.t.beast && !e.converted && !e.dummy && !e.aiHold && !e.hyper && !e.wayBusy){
        const s = Math.min(free, CONTACT.backing * dt); g.x += nx * s; g.z += nz * s;
      }
      continue;
    }
    const into = -((g.x - x0) * nx + (g.z - z0) * nz);   // what its own step took it in by: all of that comes off
    const out = Math.min(r - d, Math.max(0, into) + CONTACT.yield * dt);
    g.x += nx * out; g.z += nz * out;
  }
  if (AFOOT[e.state] && !e.rooted && Math.abs(g.x - x0) + Math.abs(g.z - z0) > 1e-4){
    const r = bodyRadius(e);
    keepApart(e.group, r, x0, z0, dt, seenTo);
    for (let k = 0, n = enemies.length; k < n; k++){   // (two foes only stop at each other: their steering spreads them out, enemies/ai.js separation)
      const o = enemies[k], q = o.group.position, dx = q.x - g.x, dz = q.z - g.z;
      if (o === e || o.dead || dx * dx + dz * dz > 9 || !AFOOT[o.state] || (o.t && o.t.fly)) continue;
      setOut(g, x0, z0, q, (r + bodyRadius(o)) * CONTACT.ranks, 0);
    }
  }
  e.roomX = g.x; e.roomZ = g.z;
}
