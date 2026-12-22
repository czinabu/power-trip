// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOES GETTING OUT OF THE WAY of the ARC trooper's explosives (tuning: data/trooper.js frag.flush, artillery.clear):
//   FLUSH   his frag lands: the line troops round it break from cover and run, out to where he can see them
//   ZONE    ground under his barrage: whoever stands in it runs for its edge, and nobody walks into it while it lasts
// Brutes, champions and final bosses walk through both (they are what the breach charge and the gunship are for).
// The foes' AI runs on the host, so a co-op guest's flush or zone is sent over (net/foefire.js hooks.danger).
// enemies/ai.js asks dangerSteer() each frame for a foe on its feet.

import { G, enemies } from '../state.js';
import { hooks } from '../net/run.js';
import { floater } from '../fx/floaters.js';
import { V3 } from '../utils.js';
import { segBlockedBySolids, segBlockedTall, spotBlocked } from '../world/collision.js';

const zones = [];   // { x, z, r, until }
const runs = (e) => !!e && !e.dead && !e.converted && !e.t.fly && !e.t.heavy && !e.champion && !e.fin && !e.goal && !e.dummy && !e.aiHold && e.state !== 'spawn';

// a barrage falls on this ground for `time` s
export function dangerZone(x, z, r, time, remote){
  if (hooks.danger && !remote && hooks.danger({ k: 'z', x, z, r, s: time })) return;
  zones.push({ x, z, r, until: G.gt + time });
}
// break the line troops within `r` of (x, z) from cover, away from it and into the open as (hx, hz), the thrower, sees it
const DIRS = 12;
export function flushFoes(x, z, r, time, hx, hz, remote){
  if (hooks.danger && !remote && hooks.danger({ k: 'f', x, z, r, s: time, hx, hz })) return;
  let n = 0;
  for (const e of enemies){
    if (!runs(e)) continue;
    const g = e.group.position, d = Math.hypot(g.x - x, g.z - z);
    if (d > r) continue;
    let best = null, bs = -1e9;
    for (let i = 0; i < DIRS; i++){
      const a = i / DIRS * Math.PI * 2, L = 5, tx = g.x + Math.sin(a) * L, tz = g.z + Math.cos(a) * L;
      if (spotBlocked(tx, tz, 0.5) || segBlockedBySolids(g.x, g.z, tx, tz)) continue;
      const s = Math.hypot(tx - x, tz - z) + (segBlockedTall(tx, tz, hx, hz, 1.45) ? 0 : 5) + Math.random();
      if (s > bs){ bs = s; best = { x: tx, z: tz }; }
    }
    if (!best) continue;
    e.flee = { ...best, until: G.gt + time };
    if (e.cv){ e.cv.spot = null; e.cv.flank = null; e.cv.reT = time + 1; }   // (no ducking straight back: enemies/coverfight.js)
    n++;
  }
  if (n) floater(V3(x, 2.4, z), n > 1 ? 'FLUSHED OUT' : 'FLUSHED', '#ffd35a');
}
/* where a foe on its feet should run, if anywhere: true with `out` set to a unit heading. `m` is the heading it had (a foe
   by the edge of a barrage keeps it, less the part that would take it in) */
export function dangerSteer(e, m, out){
  if (!e.flee && !zones.length || !runs(e)) return false;
  const g = e.group.position;
  for (let i = zones.length - 1; i >= 0; i--){
    const Z = zones[i];
    if (Z.until <= G.gt){ zones.splice(i, 1); continue; }
    const dx = g.x - Z.x, dz = g.z - Z.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    if (d < Z.r){ out.x = ux; out.z = uz; return true; }
    if (d < Z.r + 2.5){ const into = m.x * ux + m.z * uz; if (into < 0){ m.x -= ux * into; m.z -= uz * into; } }
  }
  const F = e.flee;
  if (!F) return false;
  const dx = F.x - g.x, dz = F.z - g.z, d = Math.hypot(dx, dz);
  if (F.until <= G.gt || d < 0.6){ e.flee = null; return false; }
  out.x = dx / d; out.z = dz / d;
  return true;
}
// a shield bearer's shield is gone (the ion grenade, the breach charge)
export function breakShield(e, remote){
  if (!e || e.dead || !e.t.shield || e.shieldBroken) return;
  e.shieldHp = 0; e.shieldBroken = true;
  if (e.net && !remote && hooks.danger) hooks.danger({ k: 's', n: e.nid, x: 0, z: 0 });
  if (e.group.userData.shield) e.group.userData.shield.visible = false;
  const p = e.group.position;
  floater(V3(p.x, p.y + 2, p.z), 'SHIELD DOWN', '#ffd24a');
}
export function clearDanger(){ zones.length = 0; }
