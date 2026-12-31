// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A PARTNER'S SPEEDER in the chase (src/speeder/). Their message says which one it is, where on the road and how it leans
   (rideOut); it is put on this screen's own road, so a road a metre ahead of theirs doesn't leave them in the rock. Their body
   comes posed in the saddle already (net/pose.js). In the leap, and with nothing under them, no speeder is drawn. */

import { G, shared } from '../state.js';
import { DRIVE, RIDE } from '../data/speeder.js';
import { ROAD, at } from '../speeder/road.js';
import { D, onRoad, riding } from '../speeder/state.js';
import { towMesh } from '../speeder/tow.js';
import { groundAt } from '../world/collision.js';
import { makeBike } from '../speeder/bikes.js';
import { clamp, wrapAngle } from '../utils.js';
import { layTrail, breakTrail } from '../fx/trails.js';
import { layWake } from '../fx/wake.js';
import { floats } from '../speeder/bikes.js';
import { rideY } from '../speeder/water.js';

const r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000, _p = { x: 0, y: 0, z: 0, yaw: 0 };
// this hero's, for the message: [kind, x, a, up, yaw off the road, roll, pitch, boosting]
// (a speeder of their own in open country, ridden or parked: ['f', kind, yaw, roll, pitch, boosting, what it tows] or ['p', kind, x, y, z, yaw]: speeder/free.js)
export const rideOut = () => D.free && D.bike ? (riding() ? ['f', D.free.kind, r3(D.free.yaw + D.yaw), r3(D.roll), r3(D.pitch), D.boostT > 0 ? 1 : 0, D.free.tow ? D.free.tow.kind : 0] : ['p', D.free.kind, r2(D.free.x), r2(D.free.y), r2(D.free.z), r3(D.free.yaw)]) : riding() && D.bike ? [D.leap ? '' : D.bike.kind, r2(D.x), r2(D.a), r2(D.y), r3(D.yaw), r3(D.roll), r3(D.pitch), D.boostT > 0 ? 1 : 0] : undefined;
// their word of it: where they are goes by this road instead of theirs
export function rideHeard(P, w){
  if (Array.isArray(w) && (w[0] === 'f' || w[0] === 'p')){ P.own = G.zone ? w : null; P.rb = null; return; }
  P.own = null;
  P.rb = Array.isArray(w) && onRoad() ? w : null;
  if (P.rb){ at(+w[1] || 0, +w[2] || 0, 0, _p); P.want.pos.set(_p.x, +w[3] || 0, _p.z); }
}
// and each frame, once their body stands where it stands
export function stepPartnerBike(P, show, dt){
  if (show && P.own) return ownBike(P, P.own, dt);
  if (P.ownB) breakTrail(P); if (P.tow){ P.tow.g.removeFromParent(); P.tow = null; }
  P.ownB = false;
  const w = show && onRoad() ? P.rb : null, kind = w && w[0];
  if (P.bike && (!kind || P.bike.kind !== kind || P.bike.home !== shared.arenaGroup)){ P.bike.drop(); P.bike = null; }
  if (!kind) return;
  if (!P.bike){ P.bike = makeBike(kind, { quiet: false }); P.bike.home = shared.arenaGroup; P.bike.g.name = 'partner-speeder'; shared.arenaGroup.add(P.bike.g); P.lean = [0, 0, 0]; }
  const k = 1 - Math.exp(-14 * dt), g = P.puppet.group.position, t = G.gt + P.slot * 1.7; for (let i = 0; i < 3; i++) P.lean[i] += ((+w[4 + i] || 0) - P.lean[i]) * k;
  at(+w[1] || 0, +w[2] || 0, 0, _p);
  P.bike.g.position.set(g.x, DRIVE.hover + g.y + Math.sin(t * 5.3) * DRIVE.bob, g.z); P.bike.g.rotation.set(P.lean[2], _p.yaw + P.lean[0], P.lean[1]);
  P.bike.step(t, clamp(0.35 + ROAD.v / RIDE.boostSpeed * 0.25 + (w[7] ? 0.55 : 0), 0, 1.3));
}
// one of their own out in open country: under them where their body is, or standing where they left it
export const ownRidden = P => !!(P.own && P.own[0] === 'f');
function ownBike(P, w, dt){
  const on = w[0] === 'f', kind = w[1] === 'seaskiff' ? 'pilotskiff' : w[1];
  if (P.bike && (P.bike.kind !== kind || P.bike.home !== shared.arenaGroup || P.bike.on !== on)){ P.bike.drop(); P.bike = null; }
  if (!P.bike){ P.bike = makeBike(kind, { quiet: !on }); P.bike.home = shared.arenaGroup; P.bike.on = on; P.bike.g.name = 'partner-speeder'; shared.arenaGroup.add(P.bike.g); P.lean = on ? [+w[2] || 0, 0, 0] : [0, 0, 0]; P.was = null; }
  const tow = on && w[6] || null; if ((P.tow ? P.tow.kind : null) !== tow){ if (P.tow) P.tow.g.removeFromParent(); P.tow = tow === 'sled' || tow === 'brush' ? { kind: tow, g: towMesh(tow), x: P.puppet.group.position.x, z: P.puppet.group.position.z } : null; if (P.tow) shared.arenaGroup.add(P.tow.g); }
  P.ownB = true; const t = G.gt + P.slot * 1.7, g = P.puppet.group.position, B = P.bike.g;
  const wet = floats(kind);
  if (!on){ B.position.set(+w[2] || 0, wet ? rideY(+w[2] || 0, +w[4] || 0) : (+w[3] || 0) + DRIVE.hover * 0.62 + Math.sin(t * 1.7) * DRIVE.bob, +w[4] || 0); B.rotation.set(0, +w[5] || 0, -0.05); P.bike.step(t, 0.04); breakTrail(P); return; }
  const k = 1 - Math.exp(-14 * dt); P.lean[0] += wrapAngle((+w[2] || 0) - P.lean[0]) * k; P.lean[1] += ((+w[3] || 0) - P.lean[1]) * k; P.lean[2] += ((+w[4] || 0) - P.lean[2]) * k;
  B.position.set(g.x, (wet ? 0 : DRIVE.hover) + g.y + Math.sin(t * 5.3) * DRIVE.bob, g.z); B.rotation.set(P.lean[2], P.lean[0], P.lean[1]);
  if (dt > 0){ const v = P.was ? Math.hypot(g.x - P.was[0], g.z - P.was[1]) / dt : 0; P.was = [g.x, g.z]; P.bike.step(t, clamp(0.3 + v / 54 * 0.45 + (w[5] ? 0.5 : 0), 0, 1.3)); if (wet) layWake(P, g.x, g.z, P.lean[0], v, 1.5); else if (tow === 'brush') breakTrail(P); else layTrail(P, g.x, g.y, g.z, tow ? 1 : clamp(v / 14, 0.25, 0.8)); }
  if (P.tow){ const T = P.tow, y = P.lean[0], bx = g.x - Math.sin(y) * 1.6, bz = g.z - Math.cos(y) * 1.6, dx = T.x - bx, dz = T.z - bz, d = Math.hypot(dx, dz) || 1; if (d > 3.4){ T.x = bx + dx / d * 3.4; T.z = bz + dz / d * 3.4; } T.g.position.set(T.x, groundAt(T.x, T.z, g.y + 1) + 0.02, T.z); T.g.rotation.y = Math.atan2(bx - T.x, bz - T.z); }
}
