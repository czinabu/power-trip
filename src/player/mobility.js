// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Jedi combat mobility (data/mobility.js): whether you're in a fight, the duel step, Force dash charges, and what
// being in the air costs you mid-fight.

import { MOBILITY, MANDO_MOBILITY } from '../data/mobility.js';
import { MOVE } from '../data/movement.js';
import { CFG } from '../data/config.js';
import { stamDelay } from './stamina.js';
import { floater } from '../fx/floaters.js';
import { V3 } from '../utils.js';
import { burst } from '../fx/particles.js';
import { S } from '../audio/sfx.js';
import { shared, G, keys, enemies, player, isGunner, bossUp } from '../state.js';
import { fwd, rightV, playerPos, stance } from './helpers.js';
import { cancelSwing } from './jedi/combat.js';
import { flipStyle, launchFlip, formNow } from './anim/agility.js';
import { tutEvent } from '../game/tutor-bus.js';
import { flowMove } from './flow.js';
import { startFormDodge } from './jedi/form-dodge.js';
import { beginStep, stepRun, stepSafe, stepShort } from './jedi/step.js';
import { addFocus } from './jedi/focus.js';
import { forceCostMul } from '../data/force-level.js';
import { JUMP_COST } from '../data/mando.js';
import { unaware } from '../enemies/patrol.js';
import { PASS_STEP } from '../data/acrobatics.js';


// the current form's mobility tuning (Niman's when the stance has no entry)
export const formMob = () => MOBILITY.forms[formNow()] || MOBILITY.forms.niman;

/* IN COMBAT — a live foe within range, the boss up, or a blow taken or landed in the last few seconds. Sparring
   partners in the training grounds count too (the dodge lessons are fought). The Mando's fight starts farther out
   (MANDO_MOBILITY.combat.range). Cached per frame. */
let _cT = -1, _c = false;
export function inCombat(){
  if (G.gt === _cT) return _c;
  _cT = G.gt;
  const C = MOBILITY.combat;
  _c = false;
  if (bossUp()) return (_c = true);
  if (G.gt - (player.lastHurt ?? -9) < C.linger || G.gt - (player.lastStrikeT ?? -9) < C.linger) return (_c = true);
  const jedi = !isGunner();
  if (jedi && G.gt - (player.aimedAt ?? -9) < C.aimLinger) return (_c = true);
  const range = isGunner() ? MANDO_MOBILITY.combat.range : C.range;
  const pp = playerPos(), r2 = range * range;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || unaware(e)) continue;   // (a soldier on his beat who has not noticed you is no fight: the blade stays on the belt)
    const dx = e.group.position.x - pp.x, dz = e.group.position.z - pp.z;
    if (dx * dx + dz * dz < r2) return (_c = true);
    // a gun being aimed at you from farther out is a fight too (a marksman reaches 32 m)
    if (jedi && e.state === 'windup' && e.t && (e.t.ranged || e.t.sniper) && !e.allyTgt && dx * dx + dz * dz < C.aimed * C.aimed){ player.aimedAt = G.gt; return (_c = true); }
  }
  return _c;
}
// airborne in a fight: the moment the mid-air rules (data/mobility.js MOBILITY.air) apply
export const airborneInCombat = () => !isGunner() && !player.grounded && !player.wallRun && !player.hang && !player.mantle && inCombat();

/* DASH CHARGES — the most you hold, and a tick that refills them one at a time (faster out of a fight). A form
   switch that lowers the cap keeps what you had up to the new cap. */
export const maxCharges = () => formMob().charges ?? MOBILITY.dash.charges;
export function updateDashCharges(dt){
  if (isGunner()) return;
  const max = maxCharges();
  if (player.dashCharges == null) player.dashCharges = max;
  if (player.dashCharges > max) player.dashCharges = max;
  if (player.dashCharges >= max){ player.dashRecharge = 0; return; }
  const per = MOBILITY.dash.recharge * (formMob().recharge || 1) * player.up.dashCdMult * (inCombat() ? 1 : MOBILITY.explore.rechargeMul);
  player.dashRecharge = (player.dashRecharge || 0) + dt / per;
  if (player.dashRecharge >= 1){ player.dashRecharge = 0; player.dashCharges++; }
}
// spend a charge (false if none). Out of combat the dash is free.
export function spendCharge(){
  if (!inCombat() && MOBILITY.explore.free) return true;
  if ((player.dashCharges ?? maxCharges()) < 1) return false;
  player.dashCharges = (player.dashCharges ?? maxCharges()) - 1;
  return true;
}
// what a leap, a double jump or a wall kick costs him now: less as his Force grows, and less again with nobody to fight (data/mando.js JUMP_COST)
export const jumpCostMul = () => forceCostMul('jump') * (inCombat() ? 1 : JUMP_COST.explore);
export function refundCharge(){ player.dashCharges = Math.min(maxCharges(), (player.dashCharges ?? 0) + 1); }

// the direction the movement keys point (camera space), or the way you face
function stickOr(dflt){
  const d = V3(0, 0, 0);
  if (keys['w']) d.add(fwd());
  if (keys['s']) d.sub(fwd());
  if (keys['d']) d.add(rightV());
  if (keys['a']) d.sub(rightV());
  return d.lengthSq() > 0.01 ? d.normalize() : dflt;
}

/* THE DUEL STEP — SHIFT on the ground in a fight. Costs stamina (MOBILITY.step.stam), short, safe for a moment, any way you
   press (no keys: back, out of reach). How it meets a blow, and holding SHIFT, are player/jedi/step.js. The body move is
   the form's (data/acrobatics.js roll). */
export function duelStep(){
  const X = MOBILITY.step, F = formMob().step || {};
  if (player.cds.roll > 0){ player.rollBuf = G.gt; return false; }   // too soon after the last one: the press waits for the gap to close (player/update.js)
  const cost = X.stam * (F.stam ?? 1);
  if (player.stam < cost){   // no breath for it: the feet won't answer
    if (G.gt - (player.lastWinded ?? -9) > 0.6){ player.lastWinded = G.gt; floater(playerPos(), 'WINDED', '#ffaa66'); }
    return false;
  }
  if (player.atkT > 0) cancelSwing();   // STEP-CANCEL: bail a swing into the step
  player.stam -= cost; player.stamDelay = Math.max(player.stamDelay || 0, stamDelay());
  const dir = stickOr(fwd().clone().negate());
  const df = dir.dot(fwd()), drr = dir.dot(rightV());
  const side = Math.abs(drr) >= Math.abs(df) * 0.8;
  const dd = side ? 'side' : (df >= 0 ? 'fwd' : 'back');
  // the feet plant: whatever he was doing before, the step is its own length
  for (const v of [player.moveVel, player.vel]) v.x = v.z = 0;
  const FD = formMob().dodge, own = startFormDodge(FD, dir, dd);   // what the form's dodge does besides (jedi/form-dodge.js)
  const n = stepRun(), time = X.time * (F.time || 1);
  const d = F.dist ?? X.dist, dist = (Array.isArray(d) ? d[dd === 'fwd' ? 0 : dd === 'side' ? 1 : 2] : d) * stepShort(n);
  if (!own) player.vel.addScaledVector(dir, dist * X.drag / (1 - Math.exp(-X.drag * time)));
  player.dashT = Math.max(own ? player.dashT : 0, X.iframes * (F.iframes || 1) * stepSafe(n)); player.dashSoftUntil = 0;
  player.dashStartT = G.gt;   // a perfect dodge counts from the step's start (player/damage.js)
  player.dodgeKind = 'roll'; player.dashSpent = false;
  player.rollT = time; player.rollAt = G.gt;
  player.cds.roll = time + X.cd * (F.cd || 1);
  player.swingLock = Math.max(player.swingLock || 0, time * 0.4 + X.lock);
  beginStep(dir, n);
  if (own) player.step.hold = false;   // (Juyo's pass carries him by itself)
  if (!isGunner() && stance().swoop) player.momentum = { kind: 'swoop', until: G.gt + time + 0.5 };   // ATARU: a cut out of the step is the Hawk-Bat Swoop too (jedi/combat.js)
  else if (!isGunner() && stance().vaultStrike) player.momentum = { kind: 'polevault', until: G.gt + time + 0.5 };   // THE SABER STAFF: cut out of it for the Pole Vault (jedi/combat.js)
  // SHIEN — THE SPIN ADVANCE: a step in toward the fire is an upright spin, the blade wheeling round, and every bolt
  // that meets it goes home to its shooter, from any side (enemies/bolts.js)
  if (!isGunner() && stance().spinAdvance && dd === 'fwd'){
    player.spinGuardUntil = G.gt + Math.max(time, 0.42) * stance().spinAdvance;
    floater(playerPos(), 'SPIN ADVANCE', '#2ee6c8');
    tutEvent('spinAdvance');
  }
  tutEvent('dash');   // the dodge lessons count a step as a dash
  if (flowMove('dodge')) addFocus(MOVE.flow.focus);
  if (own) launchFlip({ acro: PASS_STEP, t: 0, dur: FD.dur, side: 1 }, 'fwd');
  else launchFlip({ ...flipStyle('roll', dd), t: 0, dur: time, side: side ? (drr >= 0 ? 1 : -1) : 1 }, dd);
  burst(playerPos().clone().setY(0.25), 0xb9c2cc, 4, 2.5, 1.2, 0.7);
  S.land(0.25);
  return true;
}
// how much of his own walking a step leaves him: next to none, coming back as it ends (player/locomotion.js)
export function stepWalk(){
  if (player.dodgeKind !== 'roll') return 1;
  const k = (G.gt - (player.rollAt ?? -9)) / (player.rollT || 1);
  return k < 0 || k >= 1 ? 1 : Math.max(MOBILITY.step.walk, (k - 0.7) / 0.3);
}

/* MID-AIR in a fight. The guard can't hold (Ataru keeps a timed parry), and blows that land hit harder and drop you. */
export function airGuardLost(){ return MOBILITY.air.noGuard && airborneInCombat(); }
export function airParryOk(){ return !airGuardLost() || !!formMob().airParry; }
export function airDamageMul(){
  if (!airborneInCombat()) return 1;
  return 1 + (MOBILITY.air.dmgTaken - 1) * (formMob().airDmg ?? 1);
}
export function airControlMul(){
  return airborneInCombat() ? MOBILITY.air.control * (formMob().airControl || 1) : 1;
}
// a blow landed mid-air: the rise is cut off and the second jump is gone
export function knockOutOfAir(){
  if (!MOBILITY.air.knockDown || !airborneInCombat()) return;
  if (player.vy > 0) player.vy = 0;
  player.airLeft = 0; player.fjUsed = true; player.gliding = false;
}
// the footwork kept while a cut is in flight (data/movement.js swingMove × the form's)
export const swingMoveMul = () => MOVE.swingMove * (formMob().swingMove || 1);
