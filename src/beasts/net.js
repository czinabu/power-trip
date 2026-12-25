// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A BEAST ON A CO-OP GUEST'S SCREEN (net/foes.js): the host thinks for it and says where it is and what it's doing; the guest's
   own browser moves its legs, body and jaw (beasts/pose.js), and makes its noises and its marks on the ground as what it is
   doing changes. */

import { V3 } from '../utils.js';
import { G } from '../state.js';
import { players } from '../player/players.js';
import { groundAt } from '../world/collision.js';
import { S } from '../audio/sfx.js';
import { burst } from '../fx/particles.js';
import { groundRing } from '../fx/ink.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { tellFx } from '../fx/tells.js';
import { posture } from './pose.js';
import { mind, thuds, POSES } from './brain.js';

const NAMES = Object.keys(POSES), r2 = (n) => Math.round(n * 100) / 100;
// what the host says of one: its coat and pack, what it is doing and how far through, its pose, how high off the ground, and who minds it
export function beastSaid(e){
  if (!e.t.beast) return 0;
  const M = mind(e);
  return [e.coat || '', e.pack || 0, M.do, M.n, NAMES.findIndex(k => POSES[k] === M.pose), r2(M.rate), r2(M.lift || 0), e.riled || 0, (e.sootheT || 0) > G.gt ? 1 : 0, e.stays ? 1 : 0, e.group.visible ? 1 : 0];
}
const WINDS = { coil: ['parry', 1.8, 'growl'], paw: ['area', 4, 'snort'], toss: ['parry', 3, 'snort'], swipe: ['parry', 3, 'growl'], slam: ['area', 5.4, 'growl'] };
const NOISE = { leap: 'leap', charge: 'charge', reel: 'hurt', flee: 'yelp', dead: 'die', hurl: 'swing' }, AFTER = { bite: 'bite', toss: 'swing', swipe: 'swing', slam: 'slam', roar: 'roar' };
export function beastHeard(e, w){
  if (!w) return;
  const [coat, pack, act, n, pose, rate, lift, riled, soft, stays, shown] = w, g = e.group, p = g.position, was = e.bw;
  e.coat = coat; e.pack = pack; e.riled = riled; e.stays = !!stays; e.sootheT = soft ? G.gt + 0.5 : Math.min(e.sootheT || 0, G.gt); g.visible = !!shown;
  e.bw = { do: act, n, pose: POSES[NAMES[pose]] || POSES.easy, rate, lift };
  // who it's about to strike, if that is this hero: whoever is nearest (ui/threats.js)
  let near = null, nd = 1e9; for (const h of players) if (h.here && !h.down){ const d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); if (d < nd){ nd = d; near = h; } }
  e.coming = !!WINDS[act] && !n && riled === 2 && !!near && !!near.local;
  if (!was) return;
  if (act !== was.do){
    if (WINDS[act]){ const [kind, r, say] = WINDS[act]; tellFx(kind, p, r, 0.5); S.beast(e, say); }
    if (NOISE[act]) S.beast(e, NOISE[act]);
    if (act === 'daze'){ S.beast(e, 'crash'); const x = p.x + Math.sin(g.rotation.y) * 2, z = p.z + Math.cos(g.rotation.y) * 2; burst(V3(x, p.y + 1.3, z), 0xb8ac98, 22, 10, 6); groundRing(V3(x, p.y + 0.05, z), 0xcbb894, 5, 0.4, 0.8); }
  }
  if (AFTER[act] && n && !(was.do === act && was.n)){
    S.beast(e, AFTER[act]);
    if (act === 'slam'){ const x = p.x + Math.sin(g.rotation.y) * 1.8, z = p.z + Math.cos(g.rotation.y) * 1.8; spawnGroundShock(V3(x, p.y + 0.05, z), 0xffb070, e.t.k.slam.r, 0.4, 0.9); burst(V3(x, p.y + 0.3, z), 0xa09a90, 18, 9, 5); }
  }
}
const floor = (x, z, y) => groundAt(x, z, (y || 0) + 0.8);
/* its body, a frame of it (its place has already been closed on the host's) */
export function beastPuppet(e, dt){
  const w = e.bw; if (!w) return;
  if (w.do === 'paw' && !e.dead && (e.pawT = (e.pawT || 0) - dt) <= 0){ e.pawT = 0.34; S.beast(e, 'paw'); const p = e.group.position, a = e.group.rotation.y; burst(V3(p.x + Math.sin(a) * 1.5, p.y + 0.15, p.z + Math.cos(a) * 1.5), 0x9a8a70, 6, 4, 3, 0.7); }
  thuds(e, posture(e.group, dt, e.dead ? POSES.dead : w.pose, w.rate, floor));
}
