// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ARC TROOPER'S COMBAT ROLL (tap SHIFT, pad B; hold it and he sprints: trooper/sprint.js). His one dodge: short, low
// and any way he's going, invulnerable through the tumble, up on his feet with the gun on the target. It takes him out
// of cover, and a roll that ends going into cover takes it (kit.js updateToCover). The dive is the Mando's.
// A tap is told from a hold when the key comes up (engine/input.js), so the roll never steals the start of a sprint.
// Tuning: data/trooper.js TROOPER.roll. The body is anim/agility.js rollBody.

import { G, keys, player, isTrooper } from '../../state.js';
import { TROOPER } from '../../data/trooper.js';
import { V3 } from '../../utils.js';
import { sfx, S } from '../../audio/sfx.js';
import { fwd, rightV, playerPos } from '../helpers.js';
import { burst } from '../../fx/particles.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { leaveCover } from './cover.js';

let downAt = null;   // when SHIFT went down (null: not down, or the press is spent)
export function trooperShiftDown(){
  if (player.ride && player.ride.dodge){ downAt = null; return player.ride.dodge(); }   // on a speeder: SHIFT is its own (speeder/drive.js)
  downAt = G.mode === 'play' ? performance.now() : null;
}
export function trooperShiftUp(){
  const t = downAt; downAt = null;
  if (t != null && isTrooper() && performance.now() - t < TROOPER.roll.tap * 1000) trooperRoll();
}
export function trooperShiftDrop(){ downAt = null; }   // (the window lost focus: that wasn't a tap)

// the way the movement keys point, or straight back (out of reach) with none held
function rollDir(){
  const d = V3(0, 0, 0);
  if (keys['w']) d.add(fwd());
  if (keys['s']) d.sub(fwd());
  if (keys['d']) d.add(rightV());
  if (keys['a']) d.sub(rightV());
  return d.lengthSq() > 0.01 ? d.normalize() : fwd().clone().negate();
}
export const rolling = () => !!player.flip && player.flip.kind === 'roll';

export function trooperRoll(){
  const D = TROOPER.roll;
  if (G.mode !== 'play' || player.mantle || player.hang || player.downed) return false;
  // too soon after the last one, or still coming down off a hop: the press waits a moment (player/update.js)
  if (player.cds.roll > 0 || !player.grounded || rolling()){ player.rollBuf = G.gt; return false; }
  const dir = rollDir(), v = player.cover;
  let from = null;
  if (v){
    if (-(v.nx * dir.x + v.nz * dir.z) > 0.5) return false;   // (into the crate he's behind: nowhere to roll)
    from = v.c; leaveCover();
  }
  player.rollBuf = null;
  player.slideT = 0; player.toCover = null;
  // the run carries on the roll's way, and the roll adds its own push
  for (const u of [player.moveVel, player.vel]){
    const a = Math.max(0, u.x * dir.x + u.z * dir.z);
    u.x = dir.x * a; u.z = dir.z * a;
  }
  player.vel.addScaledVector(dir, D.speed);
  player.dashT = Math.max(player.dashT, D.iframes);
  player.dashStartT = G.gt;   // a perfect dodge counts from the roll's start (player/damage.js)
  player.dodgeKind = 'combatroll'; player.dashSpent = false; player.rollAt = G.gt;
  player.cds.roll = D.time + D.cd;
  player.toCover = { kind: 'roll', at: G.gt, from };
  // going back he tumbles backward, eyes on the target; any other way he turns into it and comes up squared again
  const back = dir.dot(fwd()) < -0.5;
  player.flip = { kind: 'roll', t: 0, dur: D.time, back, face: back ? null : Math.atan2(dir.x, dir.z) };
  player.aiming = Math.max(player.aiming || 0, D.time + 0.2);   // up out of it with the gun already on the target
  tutEvent('dash');
  const pp = playerPos();
  burst(V3(pp.x, (player.groundY ?? pp.y) + 0.2, pp.z), 0xb9c2cc, 7, 3, 1.2, 0.8);
  S.dash(); sfx(170, 0.09, 'triangle', 0.05, 90);
  return true;
}
