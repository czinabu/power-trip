// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE VIEW COMES ROUND TO HIM. A final boss's last charge carries him past the hero he went for and leaves him wide open at
// their back: he stood there see-through, between the hero and the lens. So the view turns to where he is, once, and only
// when he is out of the picture (boss/finale.js spentAt; the same for a boss beaten behind you: boss/last-blow.js).
// Your own look still counts while it turns, and past a small nudge the view is yours again. The COMFORT camera style never
// turns the view for you, here either (data/camera-style.js).

import { G, player } from '../state.js';
import { playerPos } from '../player/helpers.js';

const LOOK = { from: 1.05, time: 0.65, own: 0.5 };   // rad off the view he has to be · s it takes · rad of your own look that takes it back
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k) => k * k * (3 - 2 * k);

let L = null;
// how far (rad) to turn from here to face him: + is to the left
export function offView(at){
  const pp = playerPos();
  return wrap(Math.atan2(at.x - pp.x, at.z - pp.z) - G.yaw);
}
// at: where he is (his own live position)
export function lookBack(at){
  const off = offView(at);
  L = Math.abs(off) < LOOK.from || G.camStyle === 'comfort' ? null : { at, t: 0, way: Math.sign(off) || 1, last: G.yaw, own: 0 };
}
export function updateLookBack(dt){
  if (!L || !dt) return;
  const mine = wrap(G.yaw - L.last);
  L.own += mine;
  if (G.mode !== 'play' || G.cutscene || player.downed || player.lockTarget || Math.abs(L.own) > LOOK.own){ L = null; return; }
  const k0 = ease(Math.min(1, L.t / LOOK.time)); L.t += dt;
  const k1 = ease(Math.min(1, L.t / LOOK.time));
  let left = offView(L.at);
  if (Math.abs(left) > 2.4 && Math.sign(left) !== L.way) left += L.way * Math.PI * 2;   // (straight behind: it keeps to the way it set out)
  G.yaw += left * (k0 < 1 ? (k1 - k0) / (1 - k0) : 1);
  L.last = G.yaw;
  if (k1 >= 1) L = null;
}
export const dropLookBack = () => { L = null; };
