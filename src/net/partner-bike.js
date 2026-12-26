// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A PARTNER'S SPEEDER in the chase (src/speeder/). Their message says which one it is, where on the road and how it leans
   (rideOut); it is put on this screen's own road, so a road a metre ahead of theirs doesn't leave them in the rock. Their body
   comes posed in the saddle already (net/pose.js). In the leap, and with nothing under them, no speeder is drawn. */

import { G, shared } from '../state.js';
import { DRIVE, RIDE } from '../data/speeder.js';
import { ROAD, at } from '../speeder/road.js';
import { D, onRoad, riding } from '../speeder/state.js';
import { makeBike } from '../speeder/bikes.js';
import { clamp } from '../utils.js';

const r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000, _p = { x: 0, y: 0, z: 0, yaw: 0 };
// this hero's, for the message: [kind, x, a, up, yaw off the road, roll, pitch, boosting]
export const rideOut = () => riding() && D.bike ? [D.leap ? '' : D.bike.kind, r2(D.x), r2(D.a), r2(D.y), r3(D.yaw), r3(D.roll), r3(D.pitch), D.boostT > 0 ? 1 : 0] : undefined;
// their word of it: where they are goes by this road instead of theirs
export function rideHeard(P, w){
  P.rb = Array.isArray(w) && onRoad() ? w : null;
  if (P.rb){ at(+w[1] || 0, +w[2] || 0, 0, _p); P.want.pos.set(_p.x, +w[3] || 0, _p.z); }
}
// and each frame, once their body stands where it stands
export function stepPartnerBike(P, show, dt){
  const w = show && onRoad() ? P.rb : null, kind = w && w[0];
  if (P.bike && (!kind || P.bike.kind !== kind || P.bike.home !== shared.arenaGroup)){ P.bike.drop(); P.bike = null; }
  if (!kind) return;
  if (!P.bike){ P.bike = makeBike(kind, { quiet: false }); P.bike.home = shared.arenaGroup; P.bike.g.name = 'partner-speeder'; shared.arenaGroup.add(P.bike.g); P.lean = [0, 0, 0]; }
  const k = 1 - Math.exp(-14 * dt), g = P.puppet.group.position, t = G.gt + P.slot * 1.7; for (let i = 0; i < 3; i++) P.lean[i] += ((+w[4 + i] || 0) - P.lean[i]) * k;
  at(+w[1] || 0, +w[2] || 0, 0, _p);
  P.bike.g.position.set(g.x, DRIVE.hover + g.y + Math.sin(t * 5.3) * DRIVE.bob, g.z); P.bike.g.rotation.set(P.lean[2], _p.yaw + P.lean[0], P.lean[1]);
  P.bike.step(t, clamp(0.35 + ROAD.v / RIDE.boostSpeed * 0.25 + (w[7] ? 0.55 : 0), 0, 1.3));
}
