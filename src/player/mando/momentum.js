// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The Mando's momentum (data/mobility.js MANDO_MOBILITY swoop / flare / slide): height becomes speed out of a boost dive,
// a tap of SPACE at the ground lands him clean, and the jump out of a slide runs on fuel. Per hero life, in every mode.

import { MANDO_MOBILITY as MM } from '../../data/mobility.js';
import { MANDO } from '../../data/mando.js';
import { V3, clamp, dampToward } from '../../utils.js';
import { sfx, S } from '../../audio/sfx.js';
import { sparks, puff } from '../../fx/ink.js';
import { G, player, isMando, hasPack } from '../../state.js';
import { playerPos } from '../helpers.js';
import { tutEvent } from '../../game/tutor-bus.js';

export function resetMomentum(){
  player.diveV = player.diveLook = 0; player.swoop = 0; player.swoopTop = 0; player.flareAt = player.flaredAt = null; player.heavyAt = null; player.slideHopAt = null; player.slideHops = 0;
}

/* SWOOP — boosting with the reticle down builds a dive; bring it level (or press SPACE) with the boost still lit and the
   fall is turned along the way he flies (`dir`). It reads the player's own aim, not the camera, which tips down with
   the dive by itself. */
export function updateSwoop(dt, dir){
  const W = MM.swoop, fall = -player.vy, look = G.pitch;
  if (look > W.diveLook && !player.jetActive){ player.diveV = Math.max(player.diveV || 0, fall); player.diveLook = Math.max(player.diveLook || 0, look); }
  if (!(player.swoop > 0) && player.diveV >= W.minFall && fall >= W.minFall * 0.8 && (look < Math.max(W.pullLook, player.diveLook - W.pullBy) || player.jetActive)){
    player.swoop = W.time; player.diveV = player.diveLook = 0;
    tutEvent('swoop');
    const p = playerPos();
    S.jetIgnite(); sfx(180, 0.3, 'sawtooth', 0.05, 520);
    G.shake = Math.max(G.shake, 0.16);
    sparks(V3(p.x, p.y + 0.8, p.z), 0x9fe0ff, 14, 14, { dir: V3(-dir.x * 0.6, -0.8, -dir.z * 0.6), cone: 0.35, life: 0.25, grav: 0 });
    puff(V3(p.x, p.y + 0.3, p.z), 0xb8c2c8, 1.2, 0.45, V3(-dir.x * 3, -3, -dir.z * 3));
  }
  if (!(player.swoop > 0)) return;
  player.swoop -= dt;
  const was = player.vy;
  player.vy = dampToward(was, W.lift, dt, W.pull);
  const won = Math.max(0, Math.min(player.vy, 0) - was) * W.keep;   // the fall he sheds, paid out as speed
  player.moveVel.addScaledVector(dir, won);
  const hs = Math.hypot(player.moveVel.x, player.moveVel.z);
  if (hs > W.top){ player.moveVel.x *= W.top / hs; player.moveVel.z *= W.top / hs; }
  player.swoopTop = Math.max(player.swoopTop || 0, Math.min(hs, W.top));
  if (player.vy > -1) player.swoop = 0;
}
/* the flight's top speed: a swoop goes over it, and the extra bleeds away (player/locomotion.js) */
export function flightTop(dt){
  if (!(player.swoopTop > MANDO.airSpeedMax)) return MANDO.airSpeedMax;
  player.swoopTop -= MM.swoop.ebb * dt;
  return Math.max(MANDO.airSpeedMax, player.swoopTop);
}

/* FLARE — SPACE just before a hard touchdown. The jets catch him: he keeps his speed and some fuel comes back. The
   press never starts a climb while it's settling him (mando/flight.js), and one a hair late still counts. */
export function tryFlare(){
  const F = MM.flare;
  if (!isMando() || !hasPack() || player.slamming || player.darkT > 0) return false;
  if (player.grounded){
    if (G.gt - (player.heavyAt ?? -9) > F.late) return false;
    player.landStagT = 0; player.landDip = 0;
    if (player.heavyVel) player.moveVel.copy(player.heavyVel);
    player.flareAt = G.gt;
    caught(player.heavyV);
    return true;
  }
  const h = playerPos().y - (player.groundY || 0);
  if (player.vy > -F.minFall || h > -player.vy * F.window) return false;
  player.flareAt = G.gt;
  const p = playerPos();
  S.jetIgnite();
  sparks(V3(p.x, p.y + 0.7, p.z), 0x9fe0ff, 12, 12, { dir: V3(0, -1, 0), cone: 0.4, life: 0.22, grav: 0 });
  return true;
}
/* the flare owns SPACE from the press until it's let go (or a beat has passed: then a hold climbs again) */
export function flaring(space){
  if (player.flareAt == null) return false;
  if (!space && player.grounded || G.gt - player.flareAt > MM.flare.hold) player.flareAt = null;
  return player.flareAt != null;
}
export const runningOn = () => G.gt - (player.flaredAt ?? -9) < MM.flare.run;   // (player/locomotion.js: a clean landing keeps its pace a while)
function caught(impact){
  const F = MM.flare, p = playerPos(), k = clamp((impact - F.minFall) / (F.fullFall - F.minFall), 0, 1);
  player.jet = Math.min(player.jetMax, player.jet + F.fuel[0] + (F.fuel[1] - F.fuel[0]) * k);
  player.heavyAt = null; player.flaredAt = G.gt;
  tutEvent('flare');
  for (const s of [-1, 1]) puff(V3(p.x + s * 0.5, p.y + 0.2, p.z), 0xb8c2c8, 0.9, 0.4, V3(s * 5, 0.4, 0));
  sfx(420, 0.12, 'triangle', 0.06, 760);
}
/* touchdown (player/parkour.js landingImpact): a flare lands clean, a hard drop without one lands heavy. True when this
   has dealt with the landing. */
export function mandoLanding(impact){
  const L = MM.land;
  if (!hasPack()) return false;   // no pack, nothing to flare with: the shared gunner landing
  if (player.flareAt != null && impact >= MM.flare.minFall){ caught(impact); return true; }
  if (impact < L.heavyFrom) return true;
  const k = clamp((impact - L.heavyFrom) / L.span, 0, 1);
  player.heavyAt = G.gt; player.heavyV = impact; player.heavyVel = (player.heavyVel || V3()).copy(player.moveVel);
  const keep = L.keep[0] + (L.keep[1] - L.keep[0]) * k;
  player.moveVel.multiplyScalar(keep); player.vel.multiplyScalar(keep);
  player.landStagT = L.stagger[0] + (L.stagger[1] - L.stagger[0]) * k; player.landStagAt = G.gt;
  player.landDip = Math.max(player.landDip || 0, 0.12 + k * 0.33);
  return true;
}

/* SLIDE-JUMP — the first is free. One soon after another is the pack's work: it burns fuel, more each time in a row, and
   with too little left (or no pack yet) neither the slide nor the jump out of it adds any speed. */
const slideAgain = () => G.gt - (player.slideHopAt ?? -9) < MM.slide.again;
const hopFuel = () => Math.min(MM.slide.fuelMax, MM.slide.fuel + MM.slide.fuelMore * ((player.slideHops || 1) - 1));
const hopLit = () => hasPack() && player.jet >= hopFuel();
export const slideKicks = () => !slideAgain() || hopLit();   // the slide's own push (player/parkour.js trySlide)
export function slideHop(){
  const SL = MM.slide, again = slideAgain();
  if (!again) player.slideHops = 0;
  player.slideHopAt = G.gt;
  if (!again) player.moveVel.multiplyScalar(SL.hop);
  else if (!hopLit()) player.moveVel.multiplyScalar(SL.dryHop);
  else {
    player.jet -= hopFuel();
    const v = player.moveVel, sp = Math.hypot(v.x, v.z) || 1;
    v.multiplyScalar((sp * SL.hop + SL.jetHop) / sp);
    const p = playerPos();
    sparks(V3(p.x, p.y + 0.6, p.z), 0x66c6ff, 10, 12, { dir: V3(-v.x / sp, -0.4, -v.z / sp), cone: 0.4, life: 0.22, grav: 0 });
    S.dash(); sfx(260, 0.1, 'sawtooth', 0.04, 150);
  }
  player.slideHops = (player.slideHops || 0) + 1;
}
