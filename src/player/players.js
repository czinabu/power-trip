// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PLAYERS — every hero in the fight. players[0] is always this browser's own hero (the `player` object in state.js);
// in online co-op each partner is one more entry, a puppet posed from their browser's state (net/partner.js).
// Built as a list, not "me and a partner", so the same code takes 2 to 4 players later.
//
// An entry: { id, local, name, pos (Vector3, the feet), vel (Vector3), down (downed or dead: no target),
//             here (in this same arena and fighting: something enemies can go after), trooper, mando, cover (the ARC trooper's) }

import { G, player, isTrooper, isMando } from '../state.js';
import { coopRun } from '../net/run.js';
import { coverInfo } from './trooper/cover.js';
import { bounding } from './trooper/bound.js';
import { CONTACT } from '../data/movement.js';
import { worldFor, roomWorldFor } from '../data/temple-network.js';

const me = {
  id: 'local', local: true, name: 'YOU',
  get pos(){ return player.group.position; },
  get vel(){ return player.vel; },
  get down(){ return !!player.downed; },
  get here(){ return true; },   // the AI always has this hero to fall back on
  get away(){ return coopRun.live && (G.paused || G.skillSelect); },   // co-op: in a menu (paused, picking upgrades): foes leave them be
  get trooper(){ return isTrooper(); },   // the ARC trooper: foes fight him the cover fight (enemies/coverfight.js)
  get mando(){ return isMando(); },
  get cover(){ return coverInfo(); },     // ...and the cover he is in: { nx, nz, low, top, hidden } or null (trooper/cover.js)
  get fighting(){ return fighting(); },   // striking, or only just done: a foe up close gives him room to swing (enemies/heroroom.js)
  get bounding(){ return bounding(); },   // running from cover to cover: the squad shoots at whoever aims at him (trooper/bound.js)
};
// a blade, a fist or a foot on its way, or one that ended a moment ago
let foughtAt = -9;
export function fighting(){
  if (player.atkT > 0 || player.meleeT > 0 || player.kickT > 0 || player.fin) foughtAt = G.gt;
  return G.gt >= foughtAt && G.gt - foughtAt < CONTACT.fightFor;
}
export const players = [me];
export const localPlayer = me;

export function addPlayer(p){ if (!players.includes(p)) players.push(p); return p; }
export function removePlayer(p){ const i = players.indexOf(p); if (i > 0) players.splice(i, 1); }

// how many heroes are in this fight: this one, plus each partner in the same arena and mode (1 solo, so scaling by it
// changes nothing there). Bosses, champions and revives read it when they start (data/coop.js SCALE)
export const heroesHere = () => Math.max(1, players.filter(p => p.here).length);

// heroes an enemy may pick right now: in this arena and on their feet
export const targetable = (p) => !!p && p.here && !p.down;
// heroes a foe (or a boss) may go after: targetable, and not in a menu in a shared fight (paused: safe, but out of the fight)
export const huntable = (p) => targetable(p) && !p.away;

/* which arena and mode this browser is in, so a partner only counts as being in the same fight when theirs matches */
export const worldKey = () => worldFor(G);
export const roomWorldKey = () => roomWorldFor(G);
