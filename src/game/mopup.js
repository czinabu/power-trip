// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CLEAR THE FIELD: once an objective is done, the fight it leaves behind is finished before the mission is called won, a duel
// begins or a ship takes you (game/mission.js, and an `extract` with `clear`: game/endings.js). Nobody else is sent, whoever is
// left is pointed at, and somebody nobody can get to doesn't hold it up: they run. The host's (or solo); a guest is told it is
// on (`mop` in missionSnap) and points at the foes on its own screen. Numbers and words: data/mopup.js.

import { G, enemies } from '../state.js';
import { V3 } from '../utils.js';
import { players } from '../player/players.js';
import { segBlockedBySolids } from '../world/collision.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { unaware } from '../enemies/patrol.js';
import { puff } from '../fx/ink.js';
import { showBanner } from '../ui/banners.js';
import { MOPUP, MOPUP_WORDS as W } from '../data/mopup.js';

const FRESH = () => ({ on: false, t: 0, idle: 0, sum: 0, told: false });
let C = FRESH();
export const mopping = () => C.on;
export function endMop(){ C = FRESH(); }

// still in the fight: not a beast, not turned to your side, not on their knees, not a guard who has seen nothing, not a man of a
// broken line on his way off the field (game/front.js)
const fighting = (e) => !e.dead && !e.t.beast && !e.converted && !e.yielding && !unaware(e) && !(e.line && e.line.m && e.line.m.leave);
export const foesLeft = () => enemies.filter(fighting);

// does this objective have to be cleared before what comes after it?
export function clearsAfter(o, next){
  if (o.hot || MOPUP.own.includes(o.kind)) return false;
  return !next || MOPUP.before.includes(next.kind);
}
// every frame once the objective is done: how many are left (0: go on)
export function mopUp(dt){
  let left = foesLeft();
  if (!C.on){
    G.spawnQueue.length = 0;
    if (!left.length) return 0;
    C.on = true;
    for (const e of left){ e.goal = null; e.civHunt = false; }   // (it is you they are after now)
  }
  C.t += dt;
  if (!C.told && C.t >= MOPUP.tellAt && left.length){ C.told = true; showBanner(W.tell[0], W.tell[1], 2.6); }
  const sum = left.reduce((n, e) => n + 1000 + e.hp, 0);
  C.idle = sum < C.sum - 0.01 || !C.sum ? 0 : C.idle + dt; C.sum = sum;
  if (C.idle > MOPUP.idle){
    const all = C.idle > MOPUP.most, run = left.filter(e => all || lost(e));
    for (const e of run){ const p = e.group.position; puff(V3(p.x, p.y + 0.6, p.z), 0xc9b79a, 1.2, 0.7); const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); removeEnemy(e); }
    if (run.length){ left = foesLeft(); C.sum = 0; showBanner('', W.gone, 1.8); }
  }
  if (!left.length) endMop();
  return left.length;
}
// nobody is near him, or nobody can see him
function lost(e){
  const p = e.group.position;
  return players.every(h => Math.hypot(h.pos.x - p.x, h.pos.z - p.z) > MOPUP.away || segBlockedBySolids(h.pos.x, h.pos.z, p.x, p.z));
}
// where the ones left are, nearest first (this screen's: a guest's too)
export function mopSpots(from){
  const d = (e) => Math.hypot(e.group.position.x - from.x, e.group.position.z - from.z);
  return foesLeft().sort((a, b) => d(a) - d(b)).slice(0, MOPUP.marks).map(e => e.group.position);
}
