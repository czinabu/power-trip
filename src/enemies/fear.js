// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A SITH'S DREAD DOES TO A FOE (player/jedi/sith.js casts it), and the crowd round somebody held by the throat (jedi/grasp.js).
//   the rank and file    run (enemies/rout.js), wide open to a blow
//   a skilled blade      falters, if he is weaker in the Force; as strong or stronger, he stands and looks back
//   the big ones         drop an arm (brace.js reelBrute); officers, droids and the sides that never run falter
// Whoever runs the foes runs this: a co-op guest's is asked for (net/foefire.js 'fear').

import { G, enemies } from '../state.js';
import { V3, rand } from '../utils.js';
import { foeForce } from '../data/foe-force.js';
import { floater } from '../fx/floaters.js';
import { breakLine, routed } from './rout.js';
import { reelBrute, showBrace } from './brace.js';
import { skilled } from './duel.js';
import { staggerEnemy } from './damage.js';
import { awed, backOff, scared } from '../game/aura.js';

const CRIES = ['WHAT IS THAT?', 'GET AWAY! GET AWAY!', 'I CAN\'T, I CAN\'T!', 'RUN! JUST RUN!', 'IT\'S IN MY HEAD!'];
const BUSY = { spawn: 1, ragdoll: 1, knockdown: 1, getup: 1, fade: 1, grasped: 1, lock: 1, yield: 1, spared: 1, held: 1, stasis: 1, stagger: 1 };

/* everyone within r of p, once each (`seen`). lv: the Force Level of whoever does it. Returns [how many ran, how many faltered] */
export function terrify(p, r, secs, seen, lv){
  const near = enemies.filter(e => !e.dead && !e.converted && !e.net && !e.dummy && !BUSY[e.state] && !seen.has(e) && !(e.patrol && !e.patrol.alert) && !e.t.beast &&
    Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < r && Math.abs(e.group.position.y - p.y) < 5);
  if (!near.length) return [0, 0];
  const ran = breakLine(p, null, r, { quit: false, time: [secs, secs + 1], cries: CRIES, quiet: true, only: (e) => !seen.has(e) });
  let shook = 0;
  for (const e of near){
    seen.add(e);
    if (routed(e) || e.hyper || e.sparring) continue;
    const q = e.group.position, d = V3(q.x - p.x, 0, q.z - p.z); if (d.lengthSq() < 1e-4) d.z = 1; d.normalize();
    if (skilled(e) && foeForce(e) >= lv || e.warbringer || e.fin || e.finId){ showBrace(e, d, false); floater(V3(q.x, q.y + 2.2, q.z), 'UNAFRAID', '#ffb0a0'); continue; }
    if (e.t.heavy) reelBrute(e, d);
    else { staggerEnemy(e, d.x, d.z, 'SHAKEN'); e.st = 0.9; }
    shook++;
  }
  return [ran, shook];
}
// somebody is being held by the throat at p: whoever of the rank and file is near gives ground
export function shrinkBack(p, r){
  for (const e of enemies) if (!e.net && !e.dummy && scared(e) && !awed(e) && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < r) backOff(e, rand(1.2, 1.8));
}
// a co-op guest's Dread, told several times a second while it lasts. who: that guest's own memory of whom it has met
export function fearAt(p, r, secs, lv, who){
  if (!who.seen || G.gt - who.at > 1) who.seen = new Set();
  who.at = G.gt; return terrify(p, r, secs, who.seen, lv);
}
