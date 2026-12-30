// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW LONG A BLADE'S BLOW FREEZES THE FIGHT, in seconds, ranked by how much the blow mattered. Keep the order when
   retuning: a freeze that doesn't match the blow reads as noise.

     a cut turned by a guard      data/duel.js clash.hitstop        0.03   (hitstopLate 0.04)
     a light cut lands            BLADE_STOP.cut                    0.04-0.06, by the blow's power
     a heavy cut lands            data/swing-weight.js heavy        0.08
     a kill, your parry           BLADE_STOP.kill                   0.10
     a perfect strike             enemies/duel.js perfectStrike     0.14
     a finishing kill, a riposte  BLADE_STOP.finish, jedi/combat.js 0.16-0.22

   Blaster bolts, blasts and fists keep `other`: they land many times a second, or carry their own stop. */
export const BLADE_STOP = { cut: [0.03, 0.018], kill: 0.1, finish: 0.16 };   // cut: base + power × per
const other = { cut: [0.02, 0.028], kill: 0.05, finish: 0.1 };
export const hitStop = (power, blade) => { const c = (blade ? BLADE_STOP : other).cut; return c[0] + power * c[1]; };
// A normal swing can contact several bodies on different frames. A single tiny beat
// belongs to the swing, not each body. Callers keep all contact/damage/Force logic.
// No new pause path: reuse the existing stop on its first actual contact only.
export function contactStop(opts, power, killed, finisher = false){
  const sw = opts && opts.impactSwing;
  if (sw && opts.soft && !killed && !sw.heavy) return 0;   // nothing in the blade's way (data/armor-bite.js): it doesn't stop, and the swing still owes its beat to the next body
  if (!sw) return killed ? killStop(finisher, opts && opts.blade) : hitStop(power, opts && opts.blade);
  if (sw.impactPaid) return 0;
  sw.impactPaid = true;
  return sw.heavy ? 0.04 : killed ? 0.036 : 0.024;
}
export const ordinaryImpact = sw => sw && !sw.finBeat && !sw.riposte && !sw.mom && !sw.fin ? sw : null;
export const killStop = (finisher, blade) => { const B = blade ? BLADE_STOP : other; return finisher ? B.finish : B.kill; };
