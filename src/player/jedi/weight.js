// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LIGHT AND HEAVY CUTS (data/swing-weight.js). The saber button (LMB, the pad's RT) weighs each cut: a tap is a quick
// light cut, a hold draws the blade back into its chamber and commits to a slower, harder heavy one.
//
// A cut never waits for the button to know which it is. It leaves on the press like any cut; while the button is
// held it waits in its loaded chamber until SWING_WEIGHT.hold s after the press, and then it is a heavy. Let go
// before that and it goes on as a light cut at once. A cut launched from a press made earlier (a buffered link in the
// string) counts from that press, so a link held through the last cut's follow-through leaves already heavy.

import { SWING_WEIGHT, weightOf } from '../../data/swing-weight.js';
import { G, player, isGunner } from '../../state.js';
import { strikeAt } from '../../data/poses.js';
import { stance, heldGrip } from '../helpers.js';
import { stamDelay } from '../stamina.js';
import { sfx, S } from '../../audio/sfx.js';
import { BLADE_AUDIO } from '../../audio/saber.js';
import { tutEvent } from '../../game/tutor-bus.js';

const formOf = () => isGunner() ? 'darksaber' : stance().form;

/* ---------------- the button (engine/input.js) ---------------- */
// One physical press owns its own weight, even when queued for later.
// Keep the token on the accepted cut: release/repress may occur between game frames.
export function atkPress(){
  if (player.atkInput?.held){ player.atkInput.held = false; player.atkInput.releasedAt = G.gt; }
  player.atkHeld = true; player.atkPressAt = G.gt;
  player.atkInput = { at: G.gt, held: true };
}
export function atkRelease(){
  player.atkHeld = false;
  if (player.atkInput?.held){ player.atkInput.held = false; player.atkInput.releasedAt = G.gt; }
}
const pressOf = input => input && 'press' in input ? input.press : player.atkHeld ? player.atkInput : null;
export const heldDuration = input => {
  const p = pressOf(input);
  return p ? Math.max(0, (p.held ? G.gt : p.releasedAt ?? p.at) - p.at) : 0;
};
export const committedPress = input => heldDuration(input) >= SWING_WEIGHT.hold;

/* A fresh cut (jedi/combat.js tryAttack): can it be weighed, and how is the button right now. A cut that can't (a
   riposte, a momentum strike, a spin, a cut struck in the air) stays the form's plain cut. */
export function armWeight(sw, can, input){
  if (!can){ sw.weigh = null; return; }
  sw.press = pressOf(input);
  sw.pressAt = sw.press?.at ?? G.gt;
  sw.weigh = holding(sw) || committedPress(sw) ? 'pending' : 'light';
  sw.drawK = 0;
  sw.charging = sw.weigh === 'pending';   // its sound waits for the charge to resolve (chargeSound)
  if (sw.weigh === 'pending') settle(sw);
}
// whether a cut launched now could be weighed heavy at all (so a held link doesn't spend a spin it can't use)
export const holding = input => !!pressOf(input)?.held;

// still held at `hold` s: commit to the heavy (if there's stamina for its surcharge); let go: a light cut
function settle(sw){
  if (sw.weigh !== 'pending') return;
  if (!holding(sw) && !committedPress(sw)){ sw.weigh = 'light'; return; }
  if (!committedPress(sw)) return;
  const H = weightOf(formOf(), 'heavy'), cost = stance().stamina * H.stam;
  if (player.stam < cost){ sw.weigh = 'light'; return; }   // no breath for the bigger blow: it goes on light
  player.stam -= cost; player.stamDelay = stamDelay();
  sw.weigh = 'heavy'; sw.heavy = true;
  // a heavy in another hold (data/swing-weight.js grip: Shien's forward two-handed smash): the hilt turns over and the
  // second hand closes on it while the blade waits in its chamber, and the cut is built afresh in that grip (anim/saber.js)
  const g0 = heldGrip();
  if (H.grip && H.grip !== g0){ sw.regrip = H.grip; sw.restGrip = g0; sw.regripT = sw.regripDur = H.regrip || 0; sw.anim = null; }
  if (sw.travel){ sw.travel.x *= SWING_WEIGHT.look.step; sw.travel.z *= SWING_WEIGHT.look.step; }   // it drives in further behind the blow
  sfx(95, 0.22, 'sawtooth', 0.05, 60); sfx(420, 0.12, 'sine', 0.03, 260);   // the blade's hum drops as it loads
  tutEvent('heavyDraw');
}

/* How far the swing clock moves this frame (player/animation.js). A pending cut runs to its loaded chamber (`wind`,
   anim/saber.js) and waits there; a light cut runs a touch quicker, a heavy one slower. */
export function swingStep(sw, dt){
  if (!sw.weigh) return dt;
  settle(sw);
  chargeSound(sw);
  if (sw.regripT > 0){ sw.regripT = Math.max(0, sw.regripT - dt); sw.drawing = true; return 0; }   // turning the hilt over: the clock waits
  if (sw.weigh === 'pending'){
    const A = sw.anim, wind = (A ? A.wind + (A.ts - A.wind) * SWING_WEIGHT.drawAt : 0.3) * sw.dur;
    sw.drawK = Math.min(1, heldDuration(sw) / SWING_WEIGHT.hold);
    const step = Math.max(0, Math.min(dt, wind - sw.t));
    sw.waited = (sw.waited || 0) + dt - step;
    sw.drawing = step < dt;   // reached the chamber: the blade waits there, and cuts nothing while it does
    return step;
  }
  sw.drawing = false;
  // NO WAITING FOR A CLICK: an ordinary click holds the button about a tenth of a second, longer than a quick form's
  // wind-up, so the blade was already standing in its chamber. What it waited is made up through the stroke
  if (sw.weigh === 'light' && sw.waited > 0 && sw.t < strikeAt(sw, formOf()) * sw.dur){
    const more = Math.min(sw.waited, dt * SWING_WEIGHT.catchUp);
    sw.waited -= more; dt += more;
  }
  if (sw.weigh === 'light') sw.drawK = Math.max(0, (sw.drawK || 0) - dt * 8);
  return dt * weightOf(formOf(), sw.weigh).speed;
}

/* THE STRIKE IS ALWAYS SEEN: a quick stroke is over in three or four frames, and the clock could step right over the moment
   the blade is on the foe, so on screen it passed from one side to the other. Every step up to the strike is made a little
   shorter, so that one of them ends on it. (Cut short on the last of them alone, the blade stood still for a frame at the
   height of the stroke and then leapt.) What they fell behind is made up after it, no faster than LATE of a step a frame. */
const LATE = 0.3;
export function strikeFrame(sw, step){
  if (!sw.anim || !(step > 0) || sw.weigh === 'pending') return step;   // (a held cut waits short of it)
  const left = sw.anim.ts * sw.dur - sw.t;
  if (sw.struck || left <= 0){
    const more = Math.min(sw.owed || 0, step * LATE);
    sw.struck = true; if (more) sw.owed -= more;
    return step + more;
  }
  const n = Math.ceil(left / step - 1e-6);
  if (n <= 1){ sw.struck = true; sw.owed = (sw.owed || 0) + step - left; return left; }
  sw.owed = (sw.owed || 0) + step - left / n;
  return left / n;
}

/* the charge's sound (audio/saber.js): a held cut feeds its draw to the riser (BLADE_AUDIO.charge, director.js) while it
   builds; the moment it resolves, the snap if it went heavy and the cut itself, weighed by how far it was drawn (a
   held cut held back its whoosh at the press: jedi/combat.js) */
function chargeSound(sw){
  if (!sw.charging) return;
  if (sw.weigh === 'pending'){
    BLADE_AUDIO.charge = Math.min(1, heldDuration(sw) / SWING_WEIGHT.hold); BLADE_AUDIO.chargeAt = G.gt; return;
  }
  sw.charging = false; BLADE_AUDIO.charge = 0;
  const heavy = sw.weigh === 'heavy', c = heavy ? 1 : Math.min(1, heldDuration(sw) / SWING_WEIGHT.hold);
  if (heavy) S.chargeFull();
  S.chargeRelease(isGunner() ? 'dark' : G.stance, c);
}

// the multiplier a cut's weight puts on one of its numbers (dmg, knock, posture); a plain or still-pending cut: 1
export function cutMul(sw, key){
  if (!sw || (sw.weigh !== 'light' && sw.weigh !== 'heavy')) return 1;
  const v = weightOf(formOf(), sw.weigh)[key];
  return v == null ? 1 : v;
}
