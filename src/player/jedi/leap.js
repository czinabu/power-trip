// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE LEAP (HOLD SPACE), start to finish: one leap's life from the take-off (player/locomotion.js updateForceJump)
   to the ground, the foe marked below for a DIVE STRIKE (flown and struck by jedi/aerial.js), the rebound off one, and how
   the camera films it (leapView, read by engine/camera.js). Numbers: data/leap.js. Drawn by fx/leap-fx.js. */

import { tutEvent } from '../../game/tutor-bus.js';
import { LEAP } from '../../data/leap.js';
import { JEDI_FORCE } from '../../data/mando.js';
import { clamp, V3 } from '../../utils.js';
import { shared, G, enemies, player, isGunner } from '../../state.js';
import { fwd, stance } from '../helpers.js';
import { S } from '../../audio/sfx.js';
import { hooks } from '../../net/run.js';
import { sweepSolids } from '../../world/collision.js';
import { inReach } from '../../enemies/bodyshape.js';
import { damageEnemy, flinchEnemy } from '../../enemies/damage.js';
import { floorCost, forceCostMul } from '../../data/force-level.js';
import { spawnGroundShock } from '../../fx/vfx.js';
import { dustRing } from '../../fx/ink.js';
import { SLAM_LAND_T } from '../anim/agility.js';
import { AIR_CUT } from './aircut-numbers.js';
import { heroBladeHex } from '../../fx/mood-light.js';
import { lookLevel } from '../../data/force-grand.js';
import { grandBlast } from '../../fx/force-grand.js';
import { launchFx, climbFx, topFx, driftFx, markFx, touchFx } from '../../fx/leap-fx.js';

const live = e => e && !e.dead && !e.converted && e.state !== 'spawn';

/* the take-off: he is lifted off by the Force (called once a leap) */
export function leapStart(pp){
  player.leap = { t: 0, topped: false, mark: null, look: 0, fx: 0, next: pp.y + 0.7, rings: 0 };
  player.slamLandT = 0;   // (a rebound: straight up off the knee)
  const col = heroBladeHex();
  S.leap();
  launchFx(V3(pp.x, player.groundY || 0, pp.z), pp, col, lookLevel());
  G.shake = Math.max(G.shake, 0.32);
  if (hooks.power) hooks.power('leap', col, 5);   // co-op: the partner sees the ground go
}
// what the take-off costs him, × its price: a dive strike just landed pays for part of the next, and a kill for all of it
export const leapPrice = () => G.gt < (player.reboundT ?? -9) ? (player.reboundFree ? 0 : LEAP.dive.cost) : 1;
export function leapSpent(){ player.reboundT = -9; player.reboundFree = false; }

/* gravity × this while the Force has him: gentle on the climb, a beat at the top of the arc, then his own weight again */
export const leapGravity = () => player.vy < 0 ? JEDI_FORCE.dropGravity : JEDI_FORCE.riseGravity * (player.leap && player.vy < LEAP.hang.band ? LEAP.hang.grav : 1);

/* the foe a dive would fall on: under the crosshair's way or close beneath him, near and centred, with nothing solid between */
export function diveTarget(pp){
  const D = LEAP.dive, L = player.leap || player.stoneLeap;   // (stoneLeap: up on the Force path, game/routes/forcepath.js)
  if (!L || isGunner() || player.holstered) return null;
  const f = fwd(), lock = player.lockTarget;
  let best = null, bs = -1e9;
  const score = (e) => {
    const q = e.group.position, up = pp.y - q.y;
    if (up < D.minUp) return;
    const dx = q.x - pp.x, dz = q.z - pp.z, d = Math.hypot(dx, dz);
    if (d > D.range) return;
    const c = d > 0.01 ? (dx * f.x + dz * f.z) / d : 1;
    if (d > D.under && c < D.cone) return;
    // (the mark holds on to whoever has it, so it doesn't flicker between two)
    const s = (d > D.under ? c : Math.max(c, 0.8)) * 2 - d / D.range + (e === L.mark ? 0.25 : 0) + (e === lock ? 3 : 0);
    if (s > bs && !sweepSolids(pp.x, pp.y + 1, pp.z, q.x, q.y + 1.1, q.z)){ bs = s; best = e; }
  };
  for (const e of enemies) if (live(e) && !(e.t && e.t.fly)) score(e);
  if (shared.boss && shared.boss.hp > 0) score(shared.boss);
  return best;
}
// could he dive right now? (the mark only shows a strike he can make)
function diveReady(){
  const cost = floorCost(AIR_CUT.forceCost * (player.up.abilityCostMul || 1) * forceCostMul('airCut'), AIR_CUT.forceCost);
  return !player.airCutUsed && !player.airCut && !player.slamming && !player.blockHeld && !(player.cds.airCut > 0) && !(player.flinchT > 0)
      && player.force >= cost && player.stam >= stance().stamina * AIR_CUT.stamCost;
}
// × the cut's damage for a drop of `h` m
export const diveMul = h => { const D = LEAP.dive; return D.dmg[0] + (D.dmg[1] - D.dmg[0]) * clamp((h - D.minUp) / (D.full - D.minUp), 0, 1); };

/* the dive has landed on `tgt`: a short wave round it, and the way back up (reboundT) */
export function diveLanded(pp, tgt, dmg){
  const W = LEAP.dive.wave, at = V3(pp.x, player.groundY || 0, pp.z), col = heroBladeHex();
  spawnGroundShock(at, col, W.r + 1.5, 0.4, 0.6);
  dustRing(at, W.r);
  grandBlast(at, col, W.r + 1, lookLevel());   // (data/force-grand.js)
  for (const e of enemies){
    if (e === tgt || !live(e) || Math.abs(e.group.position.y - at.y) > 2 || !inReach(e, at, W.r)) continue;
    const away = V3(e.group.position.x - at.x, 0, e.group.position.z - at.z); if (away.lengthSq() < 0.01) away.copy(fwd()); away.normalize();
    damageEnemy(e, dmg * W.dmg, away, W.knock);
    if (!e.dead) flinchEnemy(e, away, 0.6);
  }
  const killed = tgt !== shared.boss && !!tgt.dead;
  player.reboundT = G.gt + LEAP.dive.rebound; player.reboundFree = killed;
  if (killed) player.cds.airCut = 0;
  tutEvent('diveStrike', { killed });
  G.slowmo = Math.min(G.slowmo, 0.55); G.slowmoT = Math.max(G.slowmoT, 0.12);
  if (hooks.power) hooks.power('dive', col, W.r + 1.5);
}

/* per frame, after gravity has had him */
export function updateLeap(dt, pp, impact){
  const L = player.leap;
  if (!L) return;
  if (isGunner() || G.mode !== 'play' || player.ride || player.hang || player.mantle || player.wallRun || player.downed){ player.leap = null; return; }
  if (player.grounded){
    player.leap = null;
    if (L.dived || L.slammed) return;   // (those land their own way)
    const drop = impact > 13;
    touchFx(V3(pp.x, pp.y, pp.z), heroBladeHex(), drop);
    if (!drop && impact <= 5) S.land(0.3);   // (any harder and locomotion.js sounds it)
    // let go from the top and standing still under it: down on one knee
    if (drop && !(player.landStagT > 0) && !(player.wishX || player.wishZ) && !player.holstered && !player.flip) player.slamLandT = SLAM_LAND_T;
    return;
  }
  L.t += dt;
  if (player.airCut && player.airCut.dive) L.dived = true;
  if (player.slamming || player.stomp) L.slammed = true;
  const v = V3(player.vel.x + player.moveVel.x, player.vy, player.vel.z + player.moveVel.z);
  if (!L.dived && !L.slammed){
    if (player.vy > 1.5) climbFx(dt, pp, v, L);
    else if (!L.topped){ L.topped = true; if (player.gliding){ topFx(pp, heroBladeHex()); S.leapTop(); } }
    else if (player.gliding) driftFx(dt, pp, v, L);
  } else if (player.vy < -8) climbFx(dt, pp, v, null);   // (coming down hard: the air tears past)
  markDive(dt, pp, L);
}
// THE MARK on whoever a dive would fall on, looked for a few times a second. L: the leap it's kept on
export function markDive(dt, pp, L){
  L.look -= dt;
  if (L.look <= 0){ L.look = 0.08; L.mark = diveReady() ? diveTarget(pp) : null; }
  if (L.mark && (L.mark.dead || !diveReady())) L.mark = null;
  L.ring = (L.ring || 0) - dt;
  if (L.mark && L.ring <= 0){ L.ring = 0.26; markFx(L.mark, heroBladeHex()); }
}
export function resetLeap(){ player.leap = null; leapSpent(); }

/* HOW IT IS FILMED — what the lens adds to its spot behind him, eased from one part of the leap to the next */
const VIEW = { back: 0, up: 0, tilt: 0, kick: 0 }, HOME = { back: 0, up: 0, tilt: 0 };
export function leapView(dt, share, cut){
  const L = player.leap, C = LEAP.cam;
  const K = !L ? HOME : L.dived || L.slammed ? C.dive : L.topped || player.vy < 3.5 ? C.top : C.rise;
  const k = cut ? 1 : 1 - Math.exp(-(K.rate || C.home) * dt);
  for (const q of ['back', 'up', 'tilt']) VIEW[q] += (K[q] * share - VIEW[q]) * k;
  VIEW.kick = L && L.t < C.kickT ? C.kick : L && L.dived ? C.kick * 0.7 : 0;
  return VIEW;
}
