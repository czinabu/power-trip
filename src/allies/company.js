// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOMEBODY FROM THE STORY, ON THE FIELD: a scene played in your hands (game/in-hand.js) with one of your own in it uses the real
// one, blade and all: the squadmate by that name, or one called in for it. Host only: the squad is his to run, and the
// guests' screens draw what he has (allies/squad.js syncNetSquad).

import { allies, addSquadmate, removeSquadmate, noteGuests } from './squad.js';
import { net } from '../net/session.js';
import { groundAt } from '../world/collision.js';

export const mate = (name) => allies.find(a => a.def.name === name) || null;
// them, on their feet, at a spot (whoever was down is up again: the story isn't over for them yet)
export function bringMate(def, x, z, yaw){
  if (net.role === 'guest') return mate(def.name);
  let a = mate(def.name); if (a && (a.state === 'down' || a.net)){ removeSquadmate(a); a = null; }
  if (!a){ noteGuests([def]); addSquadmate({ x, z }, { def, cap: 99 }); a = mate(def.name); }
  if (a){ a.story = true; standMate(a, x, z, yaw); a.hand = () => ({ face: a.group.rotation.y }); }
  return a;
}
export function standMate(a, x, z, yaw){ const g = a.group; g.position.set(x, groundAt(x, z, g.position.y + 1.5), z); if (yaw != null) g.rotation.y = yaw; a.lastX = x; a.lastZ = z; }
export function sendOff(name){ if (net.role === 'guest') return; const a = mate(name); if (a) removeSquadmate(a); }
