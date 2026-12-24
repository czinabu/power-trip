// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE AIR the cloth moves in (player/model/cloth.js): a world's breeze, and the gusts a fight makes. A blast, a Force push
// or a jetpack calls gust(); every cape, robe and kama near it is blown by it. Real seconds, no scene objects, no allocation
// per frame.

const GUSTS = Array.from({ length: 8 }, () => ({ t: 0, life: 1, x: 0, y: 0, z: 0, r: 1, v: 0, dx: 0, dy: 0, dz: 0, aimed: false }));
const blastFns = [];   // told of every strong burst: the loose things it throws (world/loose.js)
export const onBlast = f => blastFns.push(f);
const BREEZE = { x: 0, z: 0, v: 0 };
let clock = 0;

/* the world's breeze: heading (radians) and speed (m/s). Indoors 0: the cloth hangs still */
export function setBreeze(heading = 0.6, speed = 0){ BREEZE.x = Math.cos(heading); BREEZE.z = Math.sin(heading); BREEZE.v = speed; }
export const calm = () => !BREEZE.v;

/* a puff of air from `at`, out to `radius` m, `speed` m/s at its heart, dying over `life` s. `dir` (a unit vector) blows
   one way; without it, outward from `at` */
export function gust(at, radius, speed, life = 0.35, dir = null){
  let g = GUSTS[0];
  for (const o of GUSTS) if (o.t < g.t) g = o;   // the most spent one gives way
  g.t = g.life = life; g.x = at.x; g.y = at.y; g.z = at.z; g.r = radius; g.v = speed; g.aimed = !!dir;
  if (dir){ g.dx = dir.x; g.dy = dir.y; g.dz = dir.z; }
  else if (speed >= 20) for (const f of blastFns) f(at.x, at.y, at.z, radius);
}
/* the strongest gust blowing: for what is moved by one at a time (world/grass.js). where: x, z, radius, strength · way: its heading, 0 when it blows outward */
export function topGust(where, way){
  let b = null, bv = 0;
  for (const g of GUSTS){ const v = g.t > 0 ? g.v * g.t / g.life : 0; if (v > bv && g.r > 2){ bv = v; b = g; } }
  if (!b){ where.w = 0; return; }
  where.set(b.x, b.z, b.r, Math.min(1.6, bv / 12)); way.set(b.aimed ? b.dx : 0, b.aimed ? b.dz : 0);
}
export function stepWind(dt){
  clock += dt;
  for (const g of GUSTS) if (g.t > 0) g.t -= dt;
}
/* the breeze comes and goes in long uneven breaths that travel along with it: how hard it blows at a point, 0.1..1 (the
   cloth, and the wind you hear: audio/places.js) */
export function breath(x, z, late = 0){
  const p = (clock - late) * 0.9 - (x * BREEZE.x + z * BREEZE.z) * 0.15;
  return 0.55 + 0.45 * Math.sin(p) * Math.sin(p * 0.37 + 1.3);
}
/* the air's velocity at a point, written into out[0..2] */
export function windAt(x, y, z, out){
  const b = BREEZE.v * breath(x, z);
  let wx = BREEZE.x * b, wy = 0, wz = BREEZE.z * b;
  for (const g of GUSTS){
    if (g.t <= 0) continue;
    const dx = x - g.x, dy = y - g.y, dz = z - g.z, d = Math.sqrt(dx*dx + dy*dy + dz*dz);
    if (d >= g.r) continue;
    const v = g.v * (1 - d / g.r) * (g.t / g.life);
    if (g.aimed){ wx += g.dx * v; wy += g.dy * v; wz += g.dz * v; }
    else { const k = v / Math.max(d, 0.3); wx += dx * k; wy += dy * k + v * 0.25; wz += dz * k; }
  }
  out[0] = wx; out[1] = wy; out[2] = wz;
}
export const windClock = () => clock;
