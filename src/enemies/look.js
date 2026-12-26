// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FOE LOOK: whose troops this level sends (data/factions.js: a story mission's `foeLook`, a remix's or an arena's side).
// It dresses the enemy types in that side's uniform; every number stays the type's own. The side may also have a way of
// fighting of its own (enemies/ways.js). startLevel sets it for the arena being built, and clears it otherwise.

import { ENEMY_TYPES, BRUTE_BLADE } from '../data/enemies.js';

let LOOK = null;
export function setFoeLook(map){ LOOK = map || null; }
export const foeLook = () => LOOK;
export const lookHooks = { warm: null };   // engine/prewarm.js: builds the side's troops now (one picked with the arena already up: game/sandbox.js)
// who keeps their own look and their own way of fighting, whoever sends them: the duellists, the acolytes, the saboteurs
const APART = { duelist: 1, acolyte: 1, bomber: 1 };
export const inRanks = (name) => !APART[name];
// a type as a side dresses it: its own uniform if the look names the type, or the side's paint. A NAMED foe (a duel's
// champion) only ever wears a gunman's uniform: on any other body it comes in its own
export function dressType(name, look = LOOK, named = false){
  const t = ENEMY_TYPES[name];
  if (!t || !look || (named && !t.ranged)) return t;
  const o = look[name] || (!APART[name] && look.any);
  return o ? { ...t, ...o, sided: true } : t;
}
// the type as this arena dresses it (spawns, co-op puppets, cutscene stand-ins)
export const foeType = (name, named) => dressType(name, LOOK, named);
// a brute with a vibrosword in place of its maul, in whatever uniform `t` already is
export const withSword = (t) => ({ ...t, ...BRUTE_BLADE.type });
// the way of fighting a foe of this type brings with it (data/ways.js), or '' (it fights as the Empire does)
export const foeWay = (name) => (LOOK && !APART[name] && LOOK.way) || '';
// every type a side dresses (engine/prewarm.js builds them before the fight)
export const dressedTypes = (look = LOOK) => look ? Object.keys(ENEMY_TYPES).filter(n => look[n] || (!APART[n] && look.any)) : [];
