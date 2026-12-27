// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOLDING FAST (numbers: data/duel.js HOLDFAST) — the big plain foes ask for more than light cuts. A SENTINEL behind its
   shield isn't moved by a light cut from the front: the blade carves through the plate and carries on, never bounces
   (player/jedi/combat.js, enemies/shield-cuts.js), but its swing still comes. And a BRUTE that has been rocked by
   a couple of light cuts stops flinching and swings through them (enemies/damage.js). A finisher, a heavy, a riposte,
   any Djem So cut, a flank, a kick or a power works on both as ever. Only ONE foe in the fight does this at a time, so
   a crowd of them never turns into a wall. */

import { G } from '../state.js';
import { V3 } from '../utils.js';
import { HOLDFAST } from '../data/duel.js';
import { sparks } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';

let cur = null, until = 0;
// is it this foe's turn to hold? The one that held last keeps it for `keep` s, so it's the one you are busy with
function mine(e){
  if (cur && cur !== e && !cur.dead && G.gt < until && until - G.gt <= HOLDFAST.keep) return false;
  cur = e; until = G.gt + HOLDFAST.keep;
  return true;
}
// is it behind its shield, seen from (px, pz)?
export function shieldFaces(e, px, pz){
  const dx = px - e.group.position.x, dz = pz - e.group.position.z, a = e.group.rotation.y;
  return (Math.sin(a) * dx + Math.cos(a) * dz) / (Math.hypot(dx, dz) || 1) > 0.3;
}
// a light cut on a shield from its front (px, pz: where the hero stands): does the bearer stand its ground behind it?
export function shieldHolds(e, px, pz){
  const up = e.net ? !!e.shieldUp : !!(e.t.shield && !e.shieldBroken);
  if (!up || e.dead || e.converted || e.state === 'stagger' || e.state === 'knockdown' || e.state === 'getup' || e.state === 'stasis') return false;
  if (!shieldFaces(e, px, pz)) return false;
  e.shieldAt = G.gt;   // (it sets itself behind the shield: enemies/ready.js)
  return mine(e);
}
// a light cut on a brute: true when it takes the blow without rocking back
export function shrugs(e){
  const H = HOLDFAST.brute;
  if (e.warbringer || e.champion || e.sparring) return false;
  if (G.gt < (e.shrugUntil || 0)) return true;
  e.rockN = Math.abs(G.gt - (e.rockAt ?? -99)) < H.memory ? (e.rockN || 0) + 1 : 1; e.rockAt = G.gt;
  if (e.rockN <= H.rocks || !mine(e)) return false;
  e.rockN = 0; e.shrugUntil = G.gt + H.time;
  const p = e.group.position;
  sparks(V3(p.x, p.y + 1.7, p.z), 0xffa020, 8, 5, { life: 0.3 });
  floater(V3(p.x, p.y + 2.1, p.z), 'SHRUGS IT OFF', '#ffb35a', 'key');
  return true;
}
