// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A GUARD THAT TIRES — a skilled blade (data/duel.js PERFECT) can only hold for so long. The strain on its guard (its
   posture) is how tired its arms are: past `from` its blade starts to arrive LATE, and a cut it would have turned slips
   through instead. The odds climb with the strain, so a press pays off a little at a time, long before the guard breaks.

   PRESSURE decides whether a guard gives; the FORMS decide how fast and in what way:
     how fast   your form against its form (data/foe-forms.js MATCHUP posture), your form's weight (data/stances.js
                postureMul) and how much its form can take (FORM_STYLE posture). The first two together stay inside
                `rate`, so no matchup is hopeless and none is free
     what way   its form's family (FAMILIES), below
   VARIED cuts tire it (`varied` × the strain), the same cut again barely does (`same`). Let up and it recovers
   (DUEL.posture regen).

   A LATE cut is a wound, not the end of the duel: `wound.rank` of a duellist's health, `wound.named` of a named one's.
   Then it is on its toes for `rest` s (`restNamed`: a named duellist, a champion or a boss) before another can slip in.
     slip     the odds at the point of breaking that a cut slips in: on the line it covers / any other line / your riposte
              or a cut into its recovery. The same cut again: × `repeat`. `curve`: under 1, the first ones come early
     into     a cut into its own attack is still beaten aside, but it jars the arm: this share of a turned cut's strain
              (it can never break the guard by itself)
     slow     how far the weapon's own speed drops on its way to a block (0.6: down to 40%), and `late`: its speed on the
              one that doesn't make it, so you see the blade chasing yours */
export const TIRE = {
  varied: 1.35, same: 0.6, rate: [0.75, 1.9],
  slip: { on: 0.45, off: 0.65, open: 0.75, repeat: 0.3, curve: 0.65 },
  wound: { rank: 0.2, named: 0.08 }, rest: 1.1, restNamed: 2,
  into: 0.4, slow: 0.6, late: 5,
  /* HOW EACH FAMILY TIRES. from: the strain it starts at · slip: × the odds · dodge / parry / counter: how much of its
     slips, parries and answers are gone at the point of breaking · drag: how much longer its answer takes to wind up */
  family: {
    guard: { from: 0.38, slip: 1.15, dodge: 0.5, parry: 0.4, counter: 0.5, drag: 0.4 },    // holds longest, then the blocks come late
    speed: { from: 0.18, slip: 0.9,  dodge: 1,   parry: 0.7, counter: 0.5, drag: 0.3 },    // tires first, and its footwork goes first
    power: { from: 0.28, slip: 1,    dodge: 0.7, parry: 0.6, counter: 0,   drag: 0.7 },    // still hits back as hard, slow to bring the blade round
    none:  { from: 0.28, slip: 1,    dodge: 0.7, parry: 0.6, counter: 0.5, drag: 0.4 },
  },
};
