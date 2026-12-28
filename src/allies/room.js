// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ROOM FOR EVERYBODY — a squadmate on the move never walks through a hero, another of the squad, a foe or anybody else who is
   standing there, and backs out of one that has come into it (a hero most of all: he is never held up by his own people for
   long, enemies/heroroom.js is the same for a foe). The host's; a guest's squad is drawn from the host's. */

import { player, enemies, shared } from '../state.js';
import { players } from '../player/players.js';
import { passing } from '../player/contact.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { keepApart, setOut } from '../world/persons.js';
import { CONTACT } from '../data/movement.js';

const LOW = { knockdown: 1, getup: 1, ragdoll: 1, fade: 1, spawn: 1 };
const isHero = P => players.some(p => p.pos === P.pos);

// (x0, z0): where it stood before this frame's step
export function allyRoom(a, x0, z0, dt){
  const p = a.group.position, r = CONTACT.person * (a.group.scale.x || 1), give = CONTACT.yield * dt;
  if (a.jet || a.hb && a.hb.air > 0.6) return;   // (over their heads: a Mandalorian's jump, a Jedi's flip)
  for (const h of players){
    if (!h.here || h.down || h.local && (passing() || player.fin)) continue;
    setOut(p, x0, z0, h.pos, r + CONTACT.walk - 0.02, give);
  }
  keepApart(a.group, r, x0, z0, dt, isHero);
  for (const e of enemies) if (!e.dead && !LOW[e.state] && !(e.t && e.t.fly)) setOut(p, x0, z0, e.group.position, r + bodyRadius(e, p), give);
  const B = shared.boss;
  if (B && B.hp > 0) setOut(p, x0, z0, B.group.position, r + CONTACT.boss * 0.8, give);
}
