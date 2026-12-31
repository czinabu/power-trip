// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIRING LINE — where a gunner stands to shoot (tuning: data/tactics.js FIRING). Left to themselves they all came in by
// the same way, stopped in a clump in front of you and shot through each other, or backed into a wall and stayed there. Now
// each takes a PLACE of its own: open ground at its range, with a clear line to the hero, its own share of a fan in front of
// him, nobody in the way and nobody else's place beside it. It fights from there with the sidestep it always had (ai.js), and
// looks for another when he has moved off, has something between them, comes too close, or it has stood there long enough.
// The ARC trooper's enemies take cover first (coverfight.js) and use this when there is none.

import { G, enemies } from '../state.js';
import { rand, clamp } from '../utils.js';
import { FIRING as F } from '../data/tactics.js';
import { FOE_STRAFE } from '../data/foe-strafe.js';
import { segBlockedTall } from '../world/collision.js';
import { heroExposedFrom, vsTrooper } from './coverfight.js';
import { navClearance, navLineClear } from './nav.js';
import { walkTo } from './route.js';

/* can a shot from (x, z), fired by one whose feet are at y, reach a body at `at`? Only what stands to the chest is in the way:
   a knee-high wall or a crate is shot over */
export const clearShot = (x, z, y, at) => !segBlockedTall(x, z, at.x, at.z, Math.min(y, at.y) + F.chest);
// ...the same at a hero (the ARC trooper down behind low cover doesn't show: coverfight.js)
export const seesHero = (x, z, y, hero) => vsTrooper(hero) ? heroExposedFrom(x, z, hero) : clearShot(x, z, y, hero.pos);

const gunner = o => !o.dead && !o.converted && o.t.ranged && !o.t.fly;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// is another foe standing in the line of a shot from (x, z) at (at)?
export function mateInLine(e, x, z, at){
  const dx = at.x - x, dz = at.z - z, L = Math.hypot(dx, dz) || 1;
  for (const o of enemies){
    if (o === e || o.dead || o.converted || o.t.fly) continue;
    const p = o.group.position, ox = p.x - x, oz = p.z - z, k = (ox * dx + oz * dz) / L;
    if (k > 0.6 && k < L - F.atHim && Math.abs(ox * dz - oz * dx) / L < F.body * (o.t.scale || 1)) return true;
  }
  return false;
}

const wanders = e => FOE_STRAFE[e.type] ? FOE_STRAFE[e.type].wander : 0;   // (how far its strafe takes it: strafe.js)
let looks = 1;
// once a frame (ai.js updateEnemies): one gunner at a time looks round for a place
export const firingFrame = () => { looks = 1; };

function pickPlace(e, hero, dist, keep){
  const p = e.group.position, hp = hero.pos, t = e.t, most = t.range * F.reach * (e.closeIn || 1), least = Math.min(keep + 0.5, most - 1);
  const mine = Math.atan2(p.x - hp.x, p.z - hp.z), cls = 0, others = [];
  let sx = Math.sin(mine), sz = Math.cos(mine);
  for (const o of enemies){
    if (o === e || !gunner(o) || o.hero !== hero) continue;
    const q = o.firing || o.group.position, a = Math.atan2(q.x - hp.x, q.z - hp.z);
    others.push({ x: q.x, z: q.z, a });
    const w = o.group.position, b = Math.atan2(w.x - hp.x, w.z - hp.z); sx += Math.sin(b); sz += Math.cos(b);
  }
  const middle = Math.atan2(sx, sz), want = clamp(dist, least, most);
  let best = null, bs = Infinity;
  for (const turn of F.turns) for (const step of F.steps){
    // (never outside the fan in front of him: guns all the way round is nobody's idea of a fair fight)
    const a = middle + clamp(wrap(mine + turn - middle), -F.fan, F.fan), r = clamp(want + step, least, most);
    const x = hp.x + Math.sin(a) * r, z = hp.z + Math.cos(a) * r, room = navClearance(x, z);
    if (room < F.room) continue;
    let s = Math.hypot(x - p.x, z - p.z) * F.walk + Math.abs(r - want) * 0.3 - (room < F.nearCover ? F.coverLike : 0), shut = false;
    for (const o of others){
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < F.apart){ shut = true; break; }
      s += Math.max(0, F.share - Math.abs(wrap(o.a - a))) * F.crowd;
    }
    if (shut || s >= bs || !seesHero(x, z, p.y, hero)) continue;
    if (!navLineClear(p.x, p.z, x, z, cls)) s += F.round;
    if (mateInLine(e, x, z, hp)) s += F.behind;
    if (s < bs){ bs = s; best = { x, z }; }
  }
  return best;
}

/* each frame, for a gunner on its feet after a hero: true with `out` set to a heading while it is on its way to its place
   (out.routed: round something), false when it is there, or has none, and moves as gunners do */
export function fireSteer(e, dt, hero, dist, keep, out){
  const t = e.t, p = e.group.position;
  if (dist > t.range * F.from){ e.firing = null; return false; }   // still coming in
  e.fireT = (e.fireT ?? rand(0, F.again)) - dt;
  let S = e.firing;
  if (S){
    S.t -= dt; S.look -= dt;
    if (S.look <= 0){
      S.look = F.again;
      const r = Math.hypot(S.x - hero.pos.x, S.z - hero.pos.z);
      if (S.t <= 0 || r > t.range * F.reach * (e.closeIn || 1) + 0.8 || r < keep * 0.75 || !seesHero(S.x, S.z, p.y, hero)) S = e.firing = null;
    }
  }
  if (!S){
    if (e.fireT > 0 || looks <= 0) return false;
    looks--; e.fireT = F.again;
    const at = pickPlace(e, hero, dist, keep);
    if (!at) return false;
    S = e.firing = { x: at.x, z: at.z, t: rand(F.stay[0], F.stay[1]), look: F.again, there: false };
  }
  const d = Math.hypot(S.x - p.x, S.z - p.z);
  if (S.there ? d < Math.max(F.slack, wanders(e)) : d < 0.6){ S.there = true; return false; }
  S.there = false;
  out.routed = !walkTo(e, p, S.x, S.z, 0, dt, out, 0);
  out.pace = 1;
  return true;
}
