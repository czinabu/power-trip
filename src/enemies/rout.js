// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LINE BREAKS: a leader falls (an officer, or the Warbringer) and the squad round it loses its nerve. The rank and
// file near it drop what they were doing and run, arms up, wide open to a blow; one or two of them go to their knees and
// give up the fight. The heavies, the duellists and the named ones only falter, as before (enemies/tactics.js
// officerDown). The numbers: data/tactics.js ORDERS.rout.
//
// Whoever runs the AI runs this (solo or a co-op host); a guest is told who is running (net/foes.js ROUT) and hears them.

import { G, enemies } from '../state.js';
import { V3, rand, dampToward } from '../utils.js';
import { ORDERS } from '../data/tactics.js';
import { MOVE } from '../data/movement.js';
import { floater } from '../fx/floaters.js';
import { puff } from '../fx/ink.js';
import { bark } from '../fx/barks.js';
import { S } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { panics } from './burning.js';
import { dropToken } from './director.js';
import { spareEnemy } from './damage.js';

const CRIES = ['HE\'S DOWN! RUN!', 'FALL BACK! FALL BACK!', 'WE\'VE LOST THE OFFICER!', 'GET OUT OF HERE!', 'NOT WORTH IT!'];
const GIVE_UP = ['DON\'T SHOOT!', 'WE GIVE UP!', 'I\'M DONE! I\'M DONE!'];
let cryN = 0;
export const routed = (e) => !!e && !e.dead && e.routT > G.gt;
const DOWN = { spawn: 1, ragdoll: 1, fade: 1, grasped: 1, lock: 1, yield: 1, spared: 1, held: 1, stasis: 1 };

// every foe round p that loses its head. Returns how many broke. `o`: a break of another kind (a Sith's Dread, enemies/fear.js): `time` they run,
// `cries`, quit: false nobody gives up, quiet: no horn, only: which of them
export function breakLine(p, from, radius = ORDERS.rout.radius, { time, cries = CRIES, quit: gives = true, quiet = false, only } = {}){
  const R = ORDERS.rout, broke = [];
  for (const o of enemies){
    if (o === from || o.dead || o.net || o.converted || o.t.officer || !panics(o) || DOWN[o.state] || (o.patrol && !o.patrol.alert) || (only && !only(o))) continue;   // (a guard who has seen nothing yet keeps his beat)
    if (o.way && o.way !== 'turned' && o.way !== 'pirate' && o.way !== 'trapper') continue;   // (the Purge, the Choir and the drill droids never run: enemies/ways.js)
    if (Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) > radius) continue;
    broke.push(o);
  }
  if (!broke.length) return 0;
  // the furthest gone give up: only out of a real squad, and never more than a couple
  let quit = gives && broke.length >= R.quitFrom ? Math.min(R.quitMost, Math.floor(broke.length * R.quit)) : 0;
  broke.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  for (const o of broke){
    if (o.token) dropToken(o);
    if (o.aimLine) o.aimLine.visible = false;
    o.volley = false; o.plan = null; o.troop = null; o.appr = null; o.feintAgain = false;
    o.group.userData.bodyMat.emissiveIntensity = 0;
    if (quit > 0 && (o.state === 'chase' || o.state === 'recover' || o.state === 'windup')){
      quit--;
      bark(o.group, GIVE_UP[cryN++ % GIVE_UP.length], { color: '#cfe6ff' });
      spareEnemy(o);
      continue;
    }
    const T = rand(...(time || R.time));
    o.routT = G.gt + T; o.routTurn = 0; o.routPace = 0; o.openUntil = o.routT; o.tokenRest = Math.max(o.tokenRest || 0, T + 0.4);
    if (o.state === 'windup' || o.state === 'recover' || o.state === 'strike' || o.state === 'order' || o.state === 'lungewind'){ o.state = 'chase'; o.st = 0; }
  }
  const run = broke.filter(routed);
  if (run.length) bark(run[0].group, cries[cryN++ % cries.length], { color: '#ffe27a' });
  if (run.length > 2) bark(run[run.length - 1].group, cries[cryN++ % cries.length], { color: '#ffe27a' });
  if (!quiet) routSound(run.length ? run : broke);
  return broke.length;
}
function routSound(of){
  if (of && of.length){ const p = of[0].group.position; event('horn', V3(p.x, 1.6, p.z), { down: 1 }); }   // the horn that says run, from among them
  if (S.reward) S.reward(0);
}
// a guest: this puppet is running on the host's screen (net/foes.js), and the first of a crowd to break is heard
let heardAt = -9;
export function routSeen(e){
  if (!(e.routT > G.gt) && G.gt - heardAt > 2){
    heardAt = G.gt; bark(e.group, CRIES[cryN++ % CRIES.length], { color: '#ffe27a' });
    const p = e.group.position; floater(V3(p.x, p.y + 2.4, p.z), 'THE LINE BREAKS', '#ffe27a'); routSound([e]);
  }
  e.routT = G.gt + 0.35;
}

/* RUNNING (enemies/ai.js, in the chase): away from the hero, round what is in the way, arms up. True while it runs */
export function routStep(e, dt, from){
  const g = e.group, p = g.position, u = g.userData, R = ORDERS.rout;
  const went = e.routX == null ? 1 : Math.hypot(p.x - e.routX, p.z - e.routZ) / Math.max(1e-4, Math.max(e.spd * R.run, e.routPace || 0) * dt);
  e.routX = p.x; e.routZ = p.z;
  if ((e.routTurn -= dt) <= 0 || (went < 0.3 && e.routTurn < 0.45)){
    // (stopped by a wall or the edge: along it, not into it)
    e.routDir = Math.atan2(p.x - from.x, p.z - from.z) + (went < 0.3 ? (Math.random() < 0.5 ? -1 : 1) * rand(1.1, 1.9) : rand(-0.5, 0.5));
    e.routTurn = rand(0.5, 0.9);
  }
  const d = e.routDir - g.rotation.y, w = Math.atan2(Math.sin(d), Math.cos(d));
  g.rotation.y += Math.sign(w) * Math.min(Math.abs(w), MOVE.turnRate * 1.4 * dt);
  const sp = e.rooted ? 0 : Math.max(e.spd * R.run, e.routPace || 0);   // (routPace: run at by a hero, he runs as hard: game/aura.js)
  p.x += Math.sin(e.routDir) * sp * dt; p.z += Math.cos(e.routDir) * sp * dt;
  if (u.weaponArm) u.weaponArm.rotation.x = dampToward(u.weaponArm.rotation.x, -2.5 + Math.sin(G.gt * 17 + e.nid) * 0.35, dt, 12);
  if (Math.random() < dt * 7) puff(V3(p.x, p.y + 0.15, p.z), 0xc9b79a, rand(0.35, 0.6), rand(0.3, 0.5), V3(rand(-0.4, 0.4), rand(0.4, 0.9), rand(-0.4, 0.4)));
  e.walking = false; e.cvHold = false; e.stepWant = 0;
  return true;
}
