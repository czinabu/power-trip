// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HITS: plays the takes (audio/takes.js). hit(blow, stuff, …) is one voice: a bolt, a fist, a boot or a blade on the stuff
// it met, a different take each time. What a place is made of is written ahead in idle time as it loads (warmHits); a
// take nobody saw coming is written on the spot.

import { AE, play } from './engine.js';
import { shared, enemies } from '../state.js';
import { clamp } from '../utils.js';
import { BLOWS, TAKE_SR, writeTake } from './takes.js';
import { MATTER, BODY, HERO_BODY } from '../data/matter.js';
import { matterHere } from '../world/matter.js';

const made = {}, last = {};   // 'bolt stone' → its AudioBuffers so far, and which played last
function make(key, blow, matter){
  const d = writeTake(matter, blow), b = shared.AC.createBuffer(1, d.length, TAKE_SR);
  b.copyToChannel(d, 0); (made[key] = made[key] || []).push(b);
  return b;
}
/* how loud each blow is at full strength and arm's length. Every take is written to the same loudness, so this is the mix */
const LEVEL = { bolt: 0.18, blunt: 0.16, step: 0.062, fall: 0.15, clatter: 0.12, rubble: 0.22, scrape: 0.06, burn: 0.17 };

/* o: { pos, k (strength, 1), rate (pitch: a heavy thing's lower), at, pri, verb, bus, filt, reach, pan } */
export function hit(blow, matter, o = {}){
  if (!AE.ready || !MATTER[matter]) return;
  const key = blow + ' ' + matter, l = made[key] || [];
  let i = Math.floor(Math.random() * l.length);
  if (l.length > 1 && i === last[key]) i = (i + 1) % l.length;
  const buf = l[i] || make(key, blow, matter);
  last[key] = i;
  if (l.length < BLOWS[blow].n) want([[key, blow, matter]]);
  play({ jit: 0.05, ...o, buf, g: LEVEL[blow] * (o.k ?? 1) });
}

/* the takes still to write, in idle time, one at a time */
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 60);
let queue = [], busy = false;
function want(list, first){
  list = list.filter(([k, b]) => (made[k] || []).length < BLOWS[b].n && !queue.some(q => q[0] === k));
  queue = first ? [...queue, ...list] : [...list, ...queue];
  if (busy || !queue.length) return;
  busy = true;
  const next = () => {
    const q = queue[0];
    if (!q || !AE.ready){ busy = false; return; }
    if ((made[q[0]] || []).length < BLOWS[q[1]].n) make(...q); else queue.shift();
    idle(next);
  };
  idle(next);
}
const list = (blows, stuffs) => [...stuffs].flatMap(m => blows.map(b => [b + ' ' + m, b, m]));
/* write what the place just built is made of (audio/director.js) */
export function warmHits(){
  if (!AE.ready) return;
  const { ground, walls } = matterHere();
  queue = [];   // (whatever the last place still wanted)
  want([...list(['step', 'fall'], ground), ...list(['bolt'], [...ground, ...walls]), ...list(['bolt', 'blunt', 'clatter'], ['armor', 'plate', 'shell', 'robe']),
    ...list(['blunt', 'rubble', 'scrape'], ground), ...list(['burn'], [...walls, 'armor', 'plate', 'shell', 'robe']), ...list(['bolt'], ['field'])], true);
}

/* what a fighter is made of: a foe or a boss, whoever stands at a spot, or a hero by name */
export const bodyOf = e => !e ? 'armor' : e.t ? BODY[e.t.model] || 'armor' : e.kind === 'mando' ? 'plate' : 'robe';   // (Vexis and the Magistrate as bosses carry no type)
export function bodyAt(p){
  let best = shared.boss && shared.boss.group ? shared.boss : null, near = best ? Math.hypot(best.group.position.x - p.x, best.group.position.z - p.z) : 9;
  if (near > 2.4){ best = null; near = 1.9; }
  for (const e of enemies){ if (!e.group) continue; const d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z); if (d < near){ near = d; best = e; } }
  return bodyOf(best);
}
export const heroBody = h => HERO_BODY[h] || 'robe';
/* the pitch of a blow k times as heavy as a plain one */
export const heft = k => clamp(1.12 - k * 0.12, 0.7, 1.1);
export const hitsMade = () => Object.fromEntries(Object.entries(made).map(([k, v]) => [k, v.length]));   // (tools/sound-lab.js, the checks)
