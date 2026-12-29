// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE A CUT IS COMING FROM — one of the nine directions of data/blocks.js, for the block that meets it. It only decides how
// the block looks: whether a guard holds goes by its line, as it always has (jedi/guardline.js).

import * as THREE from 'three';
import { BLOCK_ANG, BLOCK_DIRS, CUT_FROM, DIR_LINE } from '../../data/blocks.js';
import { G, enemies } from '../../state.js';
import { playerPos } from '../helpers.js';
import { strikeCut } from '../../enemies/duel.js';
import { foeBlade } from './clash.js';

const FB = new THREE.Vector3(), FT = new THREE.Vector3();
// the direction nearest an angle on the clock face you see (0 the right, 90 straight up)
export function dirAt(deg){
  const i = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return Object.keys(BLOCK_ANG).find(k => BLOCK_ANG[k] === i * 45);
}
/* read off the weapon itself, drawn back for the blow: where it stands round your chest, as you see it. For whoever has no
   named cut (a trooper's sword, a boss's arm); null when it carries no blade. */
function seenFrom(e){
  if (!foeBlade(e, FB, FT)) return null;
  const pp = playerPos(), g = e.group.position, dx = g.x - pp.x, dz = g.z - pp.z, d = Math.hypot(dx, dz) || 1;
  FB.lerp(FT, 0.5);
  // (across: against the line between the two of you, + to your right)
  const across = (-(FB.x - g.x) * dz + (FB.z - g.z) * dx) / d, up = FB.y - (pp.y + 1.5);
  return dirAt(Math.atan2(up, across) * 180 / Math.PI);
}
/* `line`: the line it is judged on, when it has one (what is read must agree with it) */
export function comingFrom(e, line){
  const id = e && strikeCut(e), named = id && CUT_FROM[id];
  if (named && (!line || DIR_LINE[named] === line)) return named;
  if (line) return BLOCK_DIRS.includes(line) ? line : null;
  if (!e) return null;
  const c = e._chamber;
  return c && G.gt - c.at < 0.6 ? c.dir : seenFrom(e);
}
/* the lesser foes' blows have no line: where each one near you draws back is noted as it winds up (it has crossed you by the
   time it lands). Returns the direction of the one about to land in front of you, or null. */
export function watchChambers(f){
  const pp = playerPos(); let best = null, bt = 0.22;
  for (const e of enemies){
    if (e.dead || e.converted || e.dp || e.t.ranged || e.state !== 'windup') continue;
    const dx = e.group.position.x - pp.x, dz = e.group.position.z - pp.z, d = Math.hypot(dx, dz);
    if (d > 4 || (e.st > 0.25 && e._chamber && G.gt - e._chamber.at < 0.15)) continue;
    const dir = seenFrom(e);
    if (!dir) continue;
    e._chamber = { dir, at: G.gt };
    if (e.st < bt && (d < 0.5 || (dx * f.x + dz * f.z) / d > 0.2)){ bt = e.st; best = dir; }
  }
  return best;
}
