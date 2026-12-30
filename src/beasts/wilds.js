// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WILDS: what everybody else does about the beasts (which trooper turns on one, a bolt stopping in one, a Jedi's open
   hand). When they turn up at all: game/wilds.js. The beasts themselves: beasts/brain.js. */

import * as THREE from 'three';
import { V3, rand } from '../utils.js';
import { G, enemies } from '../state.js';
import { WILD, isBeast } from '../data/beasts.js';
import { players, huntable } from '../player/players.js';
import { sweepHit } from '../enemies/bodyshape.js';
import { floater } from '../fx/floaters.js';
import { S } from '../audio/sfx.js';
import { motes } from '../fx/ink.js';
import { damageEnemy } from '../enemies/damage.js';
import { dropLungeLine } from '../enemies/tactics.js';
import { mind, BUSY } from './brain.js';
import { hooks } from '../net/run.js';

/* ---------- the troops and the beasts ---------- */
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/* the beast this trooper would rather deal with than anybody else, or null: whichever has just had a go at him, else one that is
   up and close, as long as no hero is on top of him. A few times a second; it sticks in between */
export function beastFor(e){
  if (e.beastT > G.gt && e.beast && !e.beast.dead && enemies.includes(e.beast) && flat(e.group.position, e.beast.group.position) < WILD.foe.grudge) return e.beast;
  if (G.gt < (e.beastLook || 0)) return e.beastTgt && !e.beastTgt.dead && enemies.includes(e.beastTgt) ? e.beastTgt : null;
  e.beastLook = G.gt + rand(0.45, 0.8); e.beastTgt = null;
  if (!enemies.some(isBeast)) return null;
  if (e.converted || e.champion || e.fin || e.warbringer || e.wayBusy || e.t.bomber || e.t.fly || e.line || e.yielding || e.dummy || e.sparring || e.boss) return null;
  const p = e.group.position, W = WILD.foe;
  for (const h of players) if (huntable(h) && flat(p, h.pos) < W.near) return null;
  let bd = e.t.ranged ? W.ranged : W.melee;
  for (const o of enemies){
    if (!isBeast(o) || o.dead || !o.riled || o.solo || (o.master && !o.master.dead)) continue;
    const d = flat(p, o.group.position); if (d >= bd) continue;
    let on = 0; for (const q of enemies) if (q !== e && !q.dead && (q.beastTgt === o || q.beast === o && q.beastT > G.gt)) on++;
    if (on >= W.max) continue;
    bd = d; e.beastTgt = o;
  }
  return e.beastTgt;
}
const _aim = new THREE.Vector3();
/* where he aims at it: the middle of it (a foe's shot goes 1.4 m over the spot it's given) */
export const beastAim = (o) => _aim.copy(o.group.position).setY(o.group.position.y + (o.t.body === 'hound' ? -0.55 : 0.2));
/* a trooper's own blow on a beast */
export function foeStrikes(e, o, dmg){ const p = e.group.position, q = o.group.position; damageEnemy(o, dmg, V3(q.x - p.x, 0, q.z - p.z).normalize(), 5, false, false, { ally: true, foe: e }); }
/* a shot of theirs that meets a beast on the way, wherever it was meant to go: { e, t } (enemies/bolts.js) */
export function beastSweep(a, b, pad, src){
  let best = null;
  for (const o of enemies){ if (!isBeast(o) || o.dead || o === src || o.state === 'spawn') continue; const h = sweepHit(o, a, b, pad); if (h && (!best || h.t < best.t)) best = { e: o, t: h.t }; }
  return best;
}

/* ---------- the Jedi's open hand ---------- */
// it lets the hero's side be for a while, it and the pack it runs with, and goes on with the others (player/jedi/grasp.js)
export function soothe(e, told){
  if (!isBeast(e) || e.dead) return false;
  const p = e.group.position; motes(p.clone(), 0x8fd4ff, 16, 1.2); floater(V3(p.x, p.y + 1.4, p.z), 'CALMED', '#9fd8ff', 'key'); S.beast(e, 'calm');
  if (G.coopGuest){ e.sootheT = G.gt + WILD.soothe.last; if (!told && hooks.calm) hooks.calm(e); return true; }   // (the host's beast: net/foefire.js)
  for (const o of enemies){
    if (o !== e && !(isBeast(o) && !o.dead && o.t.body === 'hound' && o.t === e.t && o.pack === e.pack)) continue;
    const M = mind(o); o.sootheT = G.gt + WILD.soothe.last; if (!M.tgt || M.tgt.kind !== 'foe') M.grudge = null;
    if (M.tgt && M.tgt.kind !== 'foe'){ if (BUSY[M.do] && M.do !== 'leap' && M.do !== 'charge'){ dropLungeLine(o); M.do = 'hunt'; M.t = 0; M.cd = 1; } M.tgt = null; M.look = 0; }
  }
  return true;
}
