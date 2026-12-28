// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* OVER SOMEBODY — nobody walks, rolls or slides through a body (player/contact.js), and the trooper has no leap and no pack to go over
   one with. So SPACE with somebody right in front of him, the way he is going, is a vault: a hand on their shoulder and over, down in
   the first clear spot behind them, however many deep they stand (TROOPER.over far). With nowhere to come down it is his plain hop. */

import { G, keys, player } from '../../state.js';
import { TROOPER } from '../../data/trooper.js';
import { CONTACT } from '../../data/movement.js';
import { playerPos, fwd, rightV } from '../helpers.js';
import { bodiesNear } from '../contact.js';
import { groundAt, spotBlocked, solidAt } from '../../world/collision.js';
import { S } from '../../audio/sfx.js';
import { V3 } from '../../utils.js';

// the way his keys send him, or null
function going(){
  const d = V3(0, 0, 0);
  if (keys['w']) d.add(fwd());
  if (keys['s']) d.sub(fwd());
  if (keys['d']) d.add(rightV());
  if (keys['a']) d.sub(rightV());
  d.y = 0;
  return d.lengthSq() < 0.01 ? null : d.normalize();
}
const around = (pp) => bodiesNear(TROOPER.over.far + 2).filter(b => Math.abs(b.y - pp.y) < CONTACT.high);
const facing = (all, pp, d) => all.some(b => { const x = b.x - pp.x, z = b.z - pp.z, l = Math.hypot(x, z) || 1; return !b.tall && l - b.r < CONTACT.walk + TROOPER.over.near && (x * d.x + z * d.z) / l > TROOPER.over.cone; });
// somebody is right in front of him, the way he is going (the Jedi springs a little higher for them: player/movement.js)
export function someoneAhead(){ const d = going(), pp = playerPos(); return !!d && facing(around(pp), pp, d); }

export function vaultOver(){
  const O = TROOPER.over, d = going();
  if (!d || player.cds.over > 0 || player.downed) return false;
  const pp = playerPos(), all = around(pp);
  if (!facing(all, pp, d)) return false;
  for (let l = 1.2; l <= O.far; l += 0.2){
    const x = pp.x + d.x * l, z = pp.z + d.z * l;
    const y = groundAt(x, z, pp.y + 0.6);
    if (solidAt(x, pp.y + 1.6, z) || solidAt(pp.x + d.x * l / 2, pp.y + O.peak + 1.6, pp.z + d.z * l / 2)) return false;   // a wall in the way, or a low roof
    if (all.some(b => b.tall && Math.hypot(b.x - x, b.z - z) < b.r + CONTACT.walk)) return false;   // (not over something that size)
    const clear = !all.some(b => Math.hypot(b.x - x, b.z - z) < b.r + CONTACT.walk + 0.05);
    if (!clear || l < nearest(all, pp, d) || spotBlocked(x, z, 0.45) || Math.abs(y - pp.y) > 0.7) continue;
    const dur = O.base + O.per * l;
    player.mantle = { t: 0, dur, x0: pp.x, y0: pp.y, z0: pp.z, x1: x, y1: y, z1: z, keep: O.keep, over: { peak: O.peak } };
    player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; player.slideT = 0;
    player.flip = { kind: 'over', t: 0, dur, face: Math.atan2(d.x, d.z) };   // (bent forward over their shoulders, knees drawn up)
    player.lastJumpT = G.gt; player.cds.over = dur + O.cd;
    S.jump();
    return true;
  }
  return false;
}
// how far along his way the first of them is: he comes down beyond them, not short
function nearest(all, pp, d){
  let m = 1e9;
  for (const b of all){ const x = b.x - pp.x, z = b.z - pp.z, along = x * d.x + z * d.z; if (along > 0 && Math.abs(x * d.z - z * d.x) < b.r + CONTACT.walk) m = Math.min(m, along); }
  return m;
}
