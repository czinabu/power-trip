// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A LIGHTSABER AGAINST ARMOUR: what a foe wears, and whether a cut goes through it, glances off it or is stopped. Numbers and
// the rules in words: data/armor-bite.js. It reads only what every screen knows (the model, the health, where the blade met
// it), so a co-op guest judges its own cuts on the host's foes just as the host does.

import { ARMOR } from '../data/armor-bite.js';
import { G } from '../state.js';
import { V3 } from '../utils.js';
import { floater } from '../fx/floaters.js';
import { clashFlash, clashSparks } from '../fx/ink.js';
import { S } from '../audio/sfx.js';
import { woodOn } from '../game/wood.js';

export const wears = e => e && e.group && (e.group.userData.wear || ARMOR.model[e.group.userData.model]) || 'soft';

const OPEN = { stagger: 1, stasis: 1, knockdown: 1, getup: 1, ragdoll: 1 };   // nothing covers the gaps
/* one cut on one foe. o.zone: the part the blade met (0 legs, 1 torso, 2 head: player/jedi/bladehit.js), o.h: how high it was
   aimed (either will do: a cut aimed at the legs that clips the hip on its way still counts), o.strong: a blow with weight behind it, o.behind: struck from behind.
   Returns { how: 'through' | 'gap' | 'glance' | 'stop', mul: what it does to the damage } */
const THROUGH = { how: 'through', mul: 1 };
export function judgeCut(e, o){
  const w = wears(e), A = ARMOR[w];
  if (!A || !A.gap || woodOn() || e.sparring || e.dmgRule || e.fin) return THROUGH;   // (a final boss has rules of his own on what lands: boss/finale.js)
  const legs = o.zone === 0 || o.h === 'low', open = !!OPEN[e.state] || o.behind;
  if (w === 'beskar') return open || legs ? { how: 'gap', mul: A.gap } : { how: 'stop', mul: A.stop };
  if (e.maxHp && e.hp <= e.maxHp * A.worn) return THROUGH;
  if (open || legs || o.zone === 2 || o.h === 'high') return { how: 'gap', mul: A.gap };
  return o.strong ? THROUGH : { how: 'glance', mul: A.glance };
}

// the plates took it: a word on where to cut instead, and off beskar the ring and the shower of it
export function platesTook(e, how, at, f){
  const p = e.group.position, n = e.plateTold = (e.plateTold || 0) + 1, tell = n <= ARMOR.tells;
  const word = how === 'stop' ? (tell ? 'BESKAR · CUT LOW' : 'BESKAR') : tell ? 'GLANCED · CUT LOW' : 'GLANCED';
  if (!(G.gt - (e.plateAt ?? -9) < 0.5)) floater(V3(p.x, p.y + 1.9, p.z), word, how === 'stop' ? '#cfd8e2' : '#ffb060', 'minor');
  e.plateAt = G.gt;
  if (how !== 'stop') return;
  const cp = at ? at.clone() : V3(p.x - f.x * 0.35, p.y + 1.45, p.z - f.z * 0.35);
  S.beskar(cp);
  clashFlash(cp, 0xdfe8f2, true);
  clashSparks(cp, 0xffe2b0, 8, { dir: V3(-f.x, 0.5, -f.z), cone: 0.9 });
}
