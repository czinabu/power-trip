// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A GUARD THAT TIRES — a skilled blade (data/duel.js PERFECT) can only hold for so long. The strain on its guard (its
   posture) is how tired its arms are: past `from` its blade starts to arrive LATE, and a cut it would have turned slips
   through instead. The odds climb with the strain, so a press pays off a little at a time, long before the guard breaks.

   PRESSURE decides whether a guard gives; the FORMS decide how fast and in what way:
     how fast   your form against its form (data/foe-forms.js MATCHUP posture), your form's weight (data/stances.js
                postureMul) and how much its form can take (FORM_STYLE posture). The first two together stay inside
                `rate`, so no matchup is hopeless and none is free
     what way   its form's family (FAMILIES), below
   VARIED cuts tire it (`varied` × the strain), the same cut again barely does (`same`), and nor does a
   bare press (`bare`): only a cut you aim (a direction held, or a flick) counts as varied, not the string a form walks by itself. Let up and it recovers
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
  varied: 1.6, same: 0.6, bare: { padawan: 0.8, knight: 0.4, master: 0.3 }, rate: [0.75, 1.9],
  slip: { on: 0.3, off: 0.42, open: 0.5, repeat: 0.3, curve: 0.65 },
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

/* YOUR OWN GUARD TIRES by the same idea, more gently: nothing slips through it by chance. Each duellist's blow you take
   on a HELD guard tires your arms; tired, the guard is slower to reach the next side (so the late cuts of a string land
   on it BEATEN) and a blow costs more breath. A parry never tires you: it gives some back, and its window never shrinks,
   so a well-timed click is always the way out. Let the guard down and you recover.
     blow     what a blocked blow adds (1 = spent), × `clean` on the side you steered it to, × `beaten` on the wrong one
     rate     the form counter's say (data/foe-forms.js MATCHUP guard) stays inside this, so no matchup is hopeless
     from     the tiredness it starts to show at
     parry    what a clean parry gives back
     rest     s after the last blow before you recover, at `recover` a second; with the guard still up, × `holding`
     late     s more before a tired guard sets off; `manual`: the share of the slowing a guard you steer by hand feels
     padawan  × all of the slowing on Padawan
     sag      how far the blade drops: the hand (m) and the tip
   family (your form's): build × what a blow adds · slow: how much longer the turn takes · cost: how much more breath a
   blow takes, both when spent */
export const TIRE_YOURS = {
  blow: 0.13, clean: 0.5, beaten: 1.4, rate: [0.7, 1.4], from: 0.25,
  parry: 0.4, rest: 1.4, recover: 0.35, holding: 0.4,
  late: 0.1, manual: 0.3, padawan: 0.5, sag: { hand: 0.12, tip: 0.35 },
  family: {
    guard: { build: 0.7,  slow: 0.6, cost: 0.3 },    // made to hold: tires last
    speed: { build: 1.25, slow: 0.4, cost: 0.4 },    // tires first, but the light blade stays quick
    power: { build: 1,    slow: 0.9, cost: 0.2 },    // soaks the blows, slow to bring the blade round
    none:  { build: 1,    slow: 0.6, cost: 0.3 },
  },
};
