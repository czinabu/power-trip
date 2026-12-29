// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOCUS: the Jedi combat-flow meter.

import { sfx } from '../../audio/sfx.js';
import { V3, clamp } from '../../utils.js';
import { burst } from '../../fx/particles.js';
import { floater, screenFlash } from '../../fx/floaters.js';
import { G, player, isGunner } from '../../state.js';
import { playerPos } from '../helpers.js';

/* ============================================================
   PLAYER COMBAT & ABILITIES
   ============================================================ */
/* ============================================================
   FORCE FOCUS — a Jedi combat-FLOW meter. Landing saber hits, deflections, and (especially) PARRIES build FOCUS; it
   decays out of combat and DROPS when you take a hit. Filled to the top it is UNLEASHED: a spell of `spell` seconds at the
   top tier, spent rather than drained by accident, that ends on the middle tier (`after`), so the next has to be earned. Rising tiers ramp saber damage, Force regen
   and footwork — so the deep bladework (parry/riposte/deflect/cleave) finally PAYS OFF, and trading hits is punished. Unleashed stays blade-contact-only: no automatic area blast.
   (Mando keeps its own kit; Focus is Jedi-only.)
   ============================================================ */
export const FOCUS = {
  thresh: [34, 67, 98], dmg: [1, 1.12, 1.2, 1.3], regen: [1, 1.3, 1.6, 2.0], move: [1, 1.0, 1.05, 1.12],
  decay: 16, hitLoss: 0.55, gainHit: 4, gainFin: 7, gainDeflect: 7, gainParry: 16, gainKill: 6,
  spell: 6, after: 67,   // UNLEASHED lasts this many seconds, then leaves the meter here
  spellHit: 1.5,         // each hit you take while UNLEASHED costs this many seconds of it
  // THE SAME CUT AGAIN pays less: × each entry for the 1st, 2nd, 3rd... landing of one cut in a row (no key held is a
  // cut too), forgotten after `forget` s. Any other cut, or a riposte, pays in full
  repeat: [1, 0.75, 0.5, 0.35], forget: 3,
  ripBonus: 0.8,   // UNLEASHED: a parry's riposte window runs this much longer, and the riposte cut costs no stamina
  names: ['', 'FOCUSED', 'ATTUNED', 'UNLEASHED'],
};
export const unleashed = () => !isGunner() && player.unleashT > 0 && player.focus > 0;   // (a reset empties the meter, and the spell with it)
// the meter's fill, 0-100: the Focus built, or (UNLEASHED) how much of the spell is left
export const focusFill = () => unleashed() ? player.unleashT / FOCUS.spell * 100 : player.focus || 0;
export function focusTier(){ const f = player.focus || 0; return unleashed() ? 3 : f >= FOCUS.thresh[1] ? 2 : f >= FOCUS.thresh[0] ? 1 : 0; }
export function focusDmgMul(){ return isGunner() ? 1 : FOCUS.dmg[focusTier()]; }
export function freeRiposte(){ return !isGunner() && focusTier() >= 3; }
export function riposteWindow(base){ return freeRiposte() ? base + FOCUS.ripBonus : base; }
export function focusRegenMul(){ return isGunner() ? 1 : FOCUS.regen[focusTier()]; }
export function focusMoveMul(){ return isGunner() ? 1 : FOCUS.move[focusTier()]; }
export function addFocus(n){ if (isGunner() || G.mode !== 'play' || unleashed()) return; player.focus = clamp((player.focus || 0) + n, 0, 100); player.focusHitT = 0; }
// the share of a landed cut's Focus this swing earns (FOCUS.repeat). Call once per swing that lands
export function cutFocus(sw){
  if (!sw || sw.riposte) return 1;
  const now = G.gt, same = player.focusCut === sw.dir && Math.abs(now - (player.focusCutT ?? -99)) < FOCUS.forget;
  if (player.focusSw !== sw){ player.focusCutN = same ? (player.focusCutN || 0) + 1 : 0; player.focusSw = sw; }
  player.focusCut = sw.dir; player.focusCutT = now;
  return FOCUS.repeat[Math.min(player.focusCutN, FOCUS.repeat.length - 1)];
}
// a blow got through: the meter drops, or an UNLEASHED spell is cut shorter
export function focusHurt(){
  if (unleashed()) player.unleashT = Math.max(0.01, player.unleashT - FOCUS.spellHit);
  else player.focus = (player.focus || 0) * FOCUS.hitLoss;
}
export function updateFocus(dt){
  if (isGunner()) return;
  player.focusHitT = (player.focusHitT || 0) + dt;
  if (unleashed()){
    player.unleashT -= dt;
    if (player.unleashT <= 0){ player.unleashT = 0; player.focus = FOCUS.after; player.focusHitT = 0; }
  } else {
    player.unleashT = 0;
    if (player.focus >= FOCUS.thresh[2]){ player.focus = 100; player.unleashT = FOCUS.spell; }
    else if (player.focusHitT > 1.6) player.focus = Math.max(0, (player.focus || 0) - FOCUS.decay * dt);   // out of combat it fades
  }
  const t = focusTier();
  if (t > (player._focusTier || 0)){   // a tier-up beat
    const pp = playerPos();
    floater(V3(pp.x, 2.2, pp.z), FOCUS.names[t], t >= 3 ? '#ffd24a' : '#8fe0ff');
    burst(V3(pp.x, 1.4, pp.z), t >= 3 ? 0xffd24a : 0x8fe0ff, 14, 7, 5);
    sfx(t >= 3 ? 700 : 480, 0.18, 'sine', 0.1, t >= 3 ? 1300 : 900);
    if (t >= 3) screenFlash('radial-gradient(ellipse at center, rgba(255,220,120,.25), transparent 60%)', 0.5, 0.3);
  }
  player._focusTier = t;
}
