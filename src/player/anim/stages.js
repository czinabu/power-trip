// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORMS' MOVES THAT HAVE NO LENGTH OF THEIR OWN: the jump attack, the flight of the aerial cut, the Force leap and a
   plain jump (data/leaps.js). They last as long as he is in the air, so each is read off where he is in it (the wind-up
   left, his climb, his height over the floor) and not off a clock, and handed to anim/acro.js as if it were a flip. Shown
   only. Kept on the player, so an ally or a partner posed with this code has their own. */

import { clamp } from '../../utils.js';
import { G, player, isGunner } from '../../state.js';
import { FORM_OF } from '../../data/poses.js';
import { LEAPS } from '../../data/leaps.js';
import { AIR_CUT } from '../jedi/aerial.js';

const SLAM = { top: 0.4, fall: 0.53, land: 0.55, drop: 1.3, chase: 4 };   // where the wind-up, the drop and the touchdown fall in it · how fast the drop runs, and how fast it catches up
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// something else has his hands or his body
const busy = p => p.atkT > 0 || p.blockHeld || p.castT > 0 || p.judgeT > 0 || p.mendT > 0 || p.palmT > 0 || p.kickT > 0 || p.flinchT > 0 || p.deflectAnim || p.saberLock || p.fin;

function wanted(S){
  const p = player;
  if (isGunner() || p.holstered || p.flip || p.hang || p.mantle || p.ride || p.wallRun || p.downed) return '';
  if (p.slamming) return 'slam';
  // (down, and up off it as soon as he walks; the aerial cut's landing too, once its swing is over)
  if (p.grounded && (S && S.kind === 'slam' && p._agiSlam || p.slamLandT > 0) && !busy(p) && Math.hypot(p.moveVel.x, p.moveVel.z) < 1.5) return 'slam';
  if (p.airCut) return p.airCut.phase === 'fall' ? '' : 'cut';
  if (busy(p) || p.grounded) return '';
  if (p.gliding) return p._airSpin ? '' : 'leap';   // (Ataru's tap jump is still turning: that first)
  return p._air && p._air.on && !p._airSpin && !p._wall && !(p.slideT > 0) ? 'jump' : '';
}

/* Once a frame, before the legs. Returns the stage he is in ({ acro, p, side, kind, light }) or null. */
export function stepStage(dt, landTime){
  const p = player, kind = wanted(p._stage), form = FORM_OF[G.stance] || 'niman';
  let S = p._stage;
  if (!kind) return (p._stage = null);
  if (!S || S.kind !== kind || S.form !== form){
    const L = LEAPS[form] || LEAPS.niman, up = kind === 'slam' && p.slamWind > 0.25;
    S = p._stage = { kind, form, acro: up ? L.slamUp : L[kind], side: 1, t: 0, dur: 1, p: 0, wind: p.slamWind || 0, v0: Math.max(p.vy, 1), light: kind === 'jump', born: 0 };
    if (kind === 'slam' && !(p.slamWind > 0)) S.p = p.slamming ? SLAM.top : 0.76;
    if (kind === 'cut' && p.airCut.phase === 'dash') S.p = 0.4;
    if (kind === 'leap' && p.vy < 1) S.p = 0.5;
  }
  S.born += dt;
  let to = S.p;
  if (kind === 'slam'){
    if (p.slamming) to = p.slamWind > 0 ? SLAM.top * (1 - p.slamWind / S.wind) : Math.min(SLAM.fall, Math.max(S.p, SLAM.top) + dt * SLAM.drop);
    else to = SLAM.land + (1 - SLAM.land) * (p.slamLandT > 0 ? 1 - p.slamLandT / landTime : 0);
    S.p = Math.min(Math.max(to, S.p), S.p + dt * SLAM.chase);
  } else if (kind === 'cut'){
    const c = p.airCut;
    S.p = Math.max(S.p, c.phase === 'wind' ? 0.4 * clamp(c.t / c.wind, 0, 1) : 0.4 + 0.6 * clamp(c.t / AIR_CUT.dash, 0, 1));
  } else if (kind === 'leap'){
    S.v0 = Math.max(S.v0, p.vy);
    const h = p.group.position.y - (p.groundY || 0), near = p.vy < 0 ? smooth((2.1 - h) / 1.7) : 0;
    if (p.vy > 0 && S.p < 0.5) to = Math.min(S.born * 0.9, 0.12 + 0.36 * (1 - p.vy / S.v0));
    else { S.t += dt; to = 0.7 - 0.1 * Math.cos(S.t * 2.6); }   // (drifting: he is never quite still)
    to += (1 - to) * near;
    S.p += clamp(to - S.p, -dt * 0.5, dt * (near > 0 ? 2 : 1.1));
  } else {
    S.v0 = Math.max(S.v0, p.vy);
    to = p.vy > 0 ? 0.5 * (1 - p.vy / S.v0) : 0.5 + 0.2 * clamp(-p.vy / 9, 0, 1) + 0.3 * (p._air ? p._air.reach : 0);
    S.p = clamp(Math.max(S.p, to), 0, S.p + dt * 3);
  }
  return S;
}
