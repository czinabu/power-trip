// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SET ALIGHT — a foe the Mandalorian's flamethrower has licked burns on after the stream has gone, and the rank and
// file panic: whatever they were doing is dropped and they run (data/mando.js flame: catch, burn, burnDmg, panic, run).
// The burn's damage is dealt by the hero who lit it (fireMine), so a co-op guest's fire is the guest's kill; the panic
// belongs to whoever runs the AI (net/foefire.js 'alight'). Everyone else sees the flames (net/foes.js ALIGHT).

import { G, enemies, player } from '../state.js';
import { MANDO } from '../data/mando.js';
import { MOVE } from '../data/movement.js';
import { V3, rand } from '../utils.js';
import { hooks } from '../net/run.js';
import { puff } from '../fx/ink.js';
import { damageEnemy } from './damage.js';
import { skilled } from './duel.js';

const RAMP = [[0, 0xffd34a], [0.35, 0xff8a2a], [0.65, 0xc8461e], [0.85, 0x4a3c36]];
const TICK = 0.25;   // the burn lands this often (s): pooled numbers, as the stream's own

export const burning = (e) => !!e && e.fireT > G.gt;
// who loses their head: the rank and file on their feet, never a duellist, a heavy, a flyer or a named one
export const panics = (e) => !(e.t.heavy || e.t.fly || skilled(e) || e.ff || e.fin || e.finId || e.champion || e.warbringer || e.elite || e.boss || e.dummy || e.aiHold || e.sparring);

export function setAlight(e, secs, panic, mine = true){
  if (!e || e.dead || e.converted || e.state === 'spawn') return;
  e.fireT = Math.max(e.fireT || 0, G.gt + secs);
  if (mine) e.fireMine = true;
  if (e.net){ if (mine && hooks.alight) hooks.alight(e, secs, panic); return; }
  if (!(panic > 0) || !panics(e)) return;
  if (!(e.panicT > G.gt)) e.panicTurn = 0;
  e.panicT = Math.max(e.panicT || 0, G.gt + panic);
  if (e.state === 'windup' || e.state === 'order'){ e.state = 'chase'; e.st = 0; e.volley = false; e.plan = null; e.troop = null; if (e.aimLine) e.aimLine.visible = false; }
}
// the stream on a foe this frame (player/mando/weapons.js updateFlame): it catches after a moment in it
export function lick(e, dt){
  const F = MANDO.flame;
  if (!(G.gt - (e.lickAt ?? -9) < 0.5)) e.lickT = 0;
  e.lickAt = G.gt; e.lickT = (e.lickT || 0) + dt;
  if (e.lickT < F.catch) return;
  if (e.fireMine && e.fireT > G.gt + F.burn - 0.3) return;   // (freshly lit already: topped up a few times a second, not every frame)
  setAlight(e, F.burn, F.panic);
}

/* RUNNING ALIGHT (enemies/ai.js, in the chase): away from the fire at first, then wherever, changing its mind a few
   times a second. True while it runs */
export function panicStep(e, dt, from){
  const g = e.group;
  if ((e.panicTurn = (e.panicTurn || 0) - dt) <= 0){
    const away = Math.atan2(g.position.x - from.x, g.position.z - from.z);
    e.panicDir = away + rand(-1.3, 1.3); e.panicTurn = rand(0.3, 0.6);
  }
  const sp = e.rooted ? 0 : e.spd * MANDO.flame.run, d = e.panicDir - g.rotation.y, w = Math.atan2(Math.sin(d), Math.cos(d));
  g.rotation.y += Math.max(-1, Math.min(1, w / 0.01)) * Math.min(Math.abs(w), MOVE.turnRate * 1.4 * dt);
  g.position.x += Math.sin(e.panicDir) * sp * dt; g.position.z += Math.cos(e.panicDir) * sp * dt;
  e.walking = false; e.cvHold = false; e.stepWant = 0;
  return true;
}

export function updateBurning(dt){
  let lit = 0;
  for (const e of enemies) if (e.fireT > G.gt) lit++;
  if (!lit) return;
  const rate = Math.min(16, 90 / lit);   // a crowd alight shares the flames out, so the cost stays level
  for (const e of enemies){
    if (!(e.fireT > G.gt)){ if (e.fireMine) e.fireMine = false; continue; }
    const p = e.group.position, sc = e.group.scale.y || 1;
    e.fireEmit = (e.fireEmit || 0) + dt * rate;
    for (; e.fireEmit >= 1; e.fireEmit--)
      puff(V3(p.x + rand(-0.28, 0.28) * sc, p.y + (e.dead ? rand(0.1, 0.5) : rand(0.5, 1.7) * sc), p.z + rand(-0.28, 0.28) * sc), RAMP[0][1], rand(0.5, 0.95), rand(0.28, 0.42),
           V3(rand(-0.5, 0.5), rand(1.6, 3), rand(-0.5, 0.5)), { ramp: RAMP, grow0: 0.4, shade: 0.3, inkW: 0.12 });
    if (!e.fireMine || e.dead || e.converted) continue;
    e.fireTick = (e.fireTick || 0) + dt;
    if (e.fireTick < TICK) continue;
    damageEnemy(e, MANDO.flame.burnDmg * (player.up.flameDmg || 1) * e.fireTick, null, 0, false, true);
    e.fireTick = 0;
  }
}
