// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CUTTING A RUNNER OFF — a blade after a hero on the run makes for where he is going, not for where he is, so it doesn't trail
// round behind him in a line with the rest (numbers: data/enemies.js ENGAGE.cutOff). It is no faster for it, he can turn
// back on it, and close up it comes straight at him as it always did.

import { players } from '../player/players.js';
import { ENGAGE } from '../data/enemies.js';

const runs = new WeakMap();   // hero → where he was, and how fast he has really been going over the last moments
// once a frame (ai.js updateEnemies)
export function watchRunning(dt){
  if (!(dt > 0)) return;
  const k = 1 - Math.exp(-dt / ENGAGE.cutOff.read);
  for (const h of players){
    const p = h.pos; if (!p) continue;
    let R = runs.get(h);
    if (!R) runs.set(h, R = { px: p.x, pz: p.z, x: 0, z: 0 });
    let vx = (p.x - R.px) / dt, vz = (p.z - R.pz) / dt;
    if (vx * vx + vz * vz > ENGAGE.cutOff.jump ** 2) vx = vz = 0;   // (put down somewhere else, or a dash: not a way he is going)
    R.x += (vx - R.x) * k; R.z += (vz - R.z) * k; R.px = p.x; R.pz = p.z;
  }
}
// how he has really been going over the last moments ({ x, z } m/s), or undefined
export const runOf = (hero) => runs.get(hero);
// the spot a foe `dist` m off, going at `spd`, should make for: in `out`, or false when he isn't running, or runs at it
export function cutOff(p, hero, dist, spd, out){
  const C = ENGAGE.cutOff, R = runs.get(hero), h = hero.pos;
  if (!R || Math.hypot(R.x, R.z) < C.from) return false;
  const toward = ((p.x - h.x) * R.x + (p.z - h.z) * R.z) / (dist || 1);
  if (toward > Math.hypot(R.x, R.z) * 0.7) return false;
  const t = Math.min(C.ahead, (dist - C.near) / spd);
  out.x = h.x + R.x * t; out.z = h.z + R.z * t;
  return true;
}
