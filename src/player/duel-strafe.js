// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DUEL STRAFE (numbers: data/duel-strafe.js): when it's one on one, you strafe without asking for it. It only squares the
// body to the crosshair (player/strafe.js): it never locks on, and never moves the view. Every hero, every mode, on each
// co-op player's own screen: it reads only what a guest's screen knows too.
//
// ONE ON ONE: a foe who fights you as a duellist (a guard of its own, a named champion, a boss, the other fighter in duel
// mode), close and in front of you, and nobody else hostile near enough to matter. ALT turns it off for that duel.

import { G, enemies, player, bossUp } from '../state.js';
import { DUEL_STRAFE as D } from '../data/duel-strafe.js';
import { PERFECT } from '../data/duel.js';
import { duelHooks } from '../game/duel-hooks.js';
import { playerPos } from './helpers.js';

const unseen = (e) => !!(e.patrol && !e.patrol.alert);   // a guard who hasn't noticed you
const hostile = (e) => !e.dead && !e.converted && !e.dummy && !e.beaten && !!e.group && !unseen(e) && !(e.t && e.t.beast && !e.riled);
const duellist = (e) => !e.warbringer && !e.rails && e.state !== 'spawn' && !(e.t && e.t.beast)
  && !!(e.champion || e.boss || (e.dp && !e.dp.brace && e.dp.block >= PERFECT.guard));
const away = (o, pp) => Math.hypot(o.x - pp.x, o.z - pp.z);

let foe = null, held = 0, lapse = 0, lastX = 0, lastZ = 0, leaving = 0;

// the only one here to fight: { key, pos }, or null with nobody, or with anyone else a threat
function opponent(pp){
  if (G.duel && duelHooks.bodies){
    const all = duelHooks.bodies();
    if (all.length) return all.length === 1 ? { key: all[0], pos: all[0].pos } : null;   // (a free-for-all is no one on one)
  }
  if (G.spawnQueue.length) return null;   // more of them on the way
  const boss = bossUp();
  let one = boss && boss.group && away(boss.group.position, pp) < D.stop ? boss : null, bd = D.stop;
  if (!one) for (const e of enemies){
    if (!hostile(e) || !duellist(e)) continue;
    const d = away(e.group.position, pp);
    if (d < bd){ bd = d; one = e; }
  }
  if (!one) return null;
  if (boss && boss !== one && boss.group && away(boss.group.position, pp) < D.guns) return null;
  for (const e of enemies) if (e !== one && hostile(e) && away(e.group.position, pp) < (e.t && e.t.ranged ? D.guns : D.crowd)) return null;
  return { key: one, pos: one.group.position };
}

// once a frame, before the feet are read (player/update.js)
export function updateDuelStrafe(dt){
  const pp = playerPos(), o = G.autoStrafe && G.mode === 'play' && !player.ride && !player.downed ? opponent(pp) : null;
  let good = false;
  if (o){
    const dx = o.pos.x - pp.x, dz = o.pos.z - pp.z, d = Math.hypot(dx, dz) || 0.001;
    if (o.key !== foe){ foe = o.key; held = 0; leaving = 0; player.duelStrafeOff = false; }
    else if (dt > 0) leaving += (((o.pos.x - lastX) * dx + (o.pos.z - lastZ) * dz) / d / dt - leaving) * Math.min(1, dt * 5);
    lastX = o.pos.x; lastZ = o.pos.z;
    const ahead = d < 1 ? 1 : (dx * Math.sin(G.yaw) + dz * Math.cos(G.yaw)) / d, on = player.duelStrafe;
    good = d < (on ? D.stop : D.start) && ahead > (on ? D.keep : D.cone) && leaving < D.leave;
  }
  if (good){ held += dt; lapse = 0; } else { held = 0; lapse += dt; }
  if (good && held >= D.settle) player.duelStrafe = true;
  else if (lapse >= D.grace) player.duelStrafe = false;
  if (!o && lapse >= D.grace){ foe = null; player.duelStrafeOff = false; }
}

export function setAutoStrafe(on){
  G.autoStrafe = !!on;
  if (!on) player.duelStrafe = false;
  try { localStorage.setItem('sw_autostrafe', on ? '1' : '0'); } catch(e){}
  const v = document.getElementById('autostrafeval'); if (v) v.textContent = on ? 'AUTO' : 'OFF';
}
