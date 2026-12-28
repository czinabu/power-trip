// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HITS: plays the takes (audio/takes.js). hit(blow, stuff, …) is one voice: a bolt, a fist, a boot or a blade on the stuff
// it met, a different take each time. What a place is made of is written ahead in idle time as it loads (warmHits); a
// take nobody saw coming is written on the spot.

import { AE, play } from './engine.js';
import { bank } from './bank.js';
import { shared, enemies } from '../state.js';
import { clamp } from '../utils.js';
import { BLOWS, TAKE_SR, writeTake } from './takes.js';
import { MATTER, BODY, HERO_BODY } from '../data/matter.js';
import { matterHere } from '../world/matter.js';
import { woodWanted } from '../game/wood.js';

const B = bank((matter, blow) => writeTake(matter, blow), TAKE_SR, (matter, blow) => BLOWS[blow].n);
const list = (blows, stuffs) => [...stuffs].flatMap(m => blows.map(b => [b + ' ' + m, [m, b]]));
/* how loud each blow is at full strength and arm's length. Every take is written to the same loudness, so this is the mix */
const LEVEL = { bolt: 0.18, blunt: 0.16, step: 0.062, fall: 0.15, clatter: 0.12, rubble: 0.22, scrape: 0.06, burn: 0.17 };

/* o: { pos, k (strength, 1), rate (pitch: a heavy thing's lower), at, pri, verb, bus, filt, reach, pan } */
export function hit(blow, matter, o = {}){
  if (!AE.ready || !Object.hasOwn(MATTER, matter)) return;
  const buf = B.take(blow + ' ' + matter, [matter, blow]);
  play({ jit: 0.05, ...o, buf, g: LEVEL[blow] * (o.k ?? 1) });
}

/* write what the place just built is made of (audio/director.js) */
export function warmHits(){
  if (!AE.ready) return;
  const { ground, walls } = matterHere();
  B.forget();
  B.want([...list(['step', 'fall'], ground), ...list(['bolt'], [...ground, ...walls]), ...list(['bolt', 'blunt', 'clatter'], ['armor', 'plate', 'shell', 'robe']),
    ...list(['blunt', 'rubble', 'scrape'], ground), ...list(['burn'], [...walls, 'armor', 'plate', 'shell', 'robe']), ...list(['bolt'], ['field']), ...(woodWanted() ? list(['blunt'], ['wood']) : [])]);   // (wooden sabers: audio/wood.js)
}

/* what a fighter is made of: a foe or a boss, whoever stands at a spot, or a hero by name */
export const bodyOf = e => !e ? 'armor' : e.t ? BODY[e.group && e.group.userData.model] || BODY[e.t.model] || 'armor' : e.kind === 'mando' ? 'plate' : 'robe';   // (Vexis and the Magistrate as bosses carry no type)
export function bodyAt(p){
  let best = shared.boss && shared.boss.group ? shared.boss : null, near = best ? Math.hypot(best.group.position.x - p.x, best.group.position.z - p.z) : 9;
  if (near > 2.4){ best = null; near = 1.9; }
  for (const e of enemies){ if (!e.group) continue; const d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z); if (d < near){ near = d; best = e; } }
  return bodyOf(best);
}
export const heroBody = h => HERO_BODY[h] || 'robe';
/* the pitch of a blow k times as heavy as a plain one */
export const heft = k => clamp(1.12 - k * 0.12, 0.7, 1.1);
export const hitsMade = B.made;
