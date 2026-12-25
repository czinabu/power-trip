// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CALM VIEW (numbers: data/config.js camera.calm). With nobody to fight, the lens settles lower and closer behind the
// hero: they fill more of the frame, and the place stands taller over them. A hub, a zone, the walk from one fight to the
// next, an empty sandbox. The moment a fight could start it comes back up to the view you fight in, which this never touches.
//
// IT MOVES THE LENS, never the way it looks (engine/camera.js): lens and aim point go down and in together, so whatever is
// under the crosshair far off stays under it while the view comes and goes. COMFORT keeps the fight's view throughout
// (data/camera-style.js `calm`). Every hero, every mode, on each co-op player's own screen.

import { G, shared, player, enemies, isGunner, bossUp } from '../state.js';
import { CFG } from '../data/config.js';
import { camItself } from '../data/camera-style.js';
import { playerPos } from '../player/helpers.js';
import { sweepSolids } from '../world/collision.js';

let w = 0, quiet = 0, air = 0;   // how far the view has settled, 0..1 (evenly: calmView eases it) · how long nothing has happened (it starts below 0 after a fight) · how long the jetpack has burned (s)
// your hands on a weapon: down the sights, firing, a guard up, a swing, a lock on someone, in cover; or up on the jetpack (a hop isn't)
export const armed = () => !!(player.blockHeld || player.zoom || player.aiming > 0 || player.trigHeld || player.firing || player.atkT > 0
  || player.lockTarget || player.cover || player.boosting || air > 0.4);
const hurt = () => G.gt - (player.lastHurt ?? -99) < 0.5;
// somebody to fight, here or on the way: a foe about (a guard who hasn't seen you counts), a wave due, a boss, a duel, a blow just taken
function threat(){
  const C = CFG.camera.calm, ph = shared.levelPhase, pp = playerPos();
  if (G.duel || player.downed || bossUp() || shared.lastBlow || G.spawnQueue.length) return true;
  if (ph === 'fighting' || ph === 'bossfight' || (ph === 'between' && shared.phaseT < C.lull)) return true;
  if (hurt()) return true;
  const far = isGunner() ? C.shot : 0, fx = Math.sin(G.yaw), fz = Math.cos(G.yaw);
  for (const e of enemies){
    if (e.dead || e.converted || !e.group || (e.t.beast && !e.riled)) continue;
    const q = e.group.position, dx = q.x - pp.x, dz = q.z - pp.z, d = Math.hypot(dx, dz);
    if (d < C.clear) return true;
    // further off than that, but in plain sight about where a gunner looks: the lens is up before the crosshair is on them, not as they fire
    if (d < far && dx * fx + dz * fz > d * C.toward && !sweepSolids(pp.x, pp.y + 2, pp.z, q.x, q.y + 1.8, q.z)) return true;
  }
  return false;
}

/* once a frame of play. `cut`: the view starts over (a new place, the end of a scene): it opens where it would have come to rest */
export function updateCalm(dt, cut){
  air = player.jetActive || player.hovering ? air + dt : 0;
  const C = CFG.camera.calm, foe = threat(), hands = armed();
  if (!camItself('calm') || G.mode !== 'play'){ w = cut ? 0 : Math.max(0, w - dt / C.leave); quiet = 0; return; }
  if (cut){ w = foe || hands ? 0 : 1; quiet = w ? C.idle : 0; return; }
  if (foe || hands){ quiet = foe ? C.idle - C.after : Math.min(quiet, 0); w = Math.max(0, w - dt / (hands || hurt() ? C.act : C.leave)); return; }
  quiet += dt;
  if (quiet >= C.idle) w = Math.min(1, w + dt / C.settle);
}
export const calmView = () => w * w * (3 - 2 * w);
