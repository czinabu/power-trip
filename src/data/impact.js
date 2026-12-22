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
export const killStop = (finisher, blade) => { const B = blade ? BLADE_STOP : other; return finisher ? B.finish : B.kill; };
