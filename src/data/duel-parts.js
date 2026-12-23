// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A NAMED DUEL HAS THREE PARTS — a mission's named duellist that holds a guard (enemies/duel-parts.js) doesn't fight the
   same way to the end. Its health is three big hits (data/duel.js PERFECT.wound):
     I    as its mission sets it up (data/missions.js `duel`)
     II   from `at` of its health (the first big hit): it is thrown clear, resets with a twirl, holds off `beat` s, then
          fights another way: a new FORM, or, for one that keeps its form (a trial's form master, a staff, anyone not
          listed), one of the PLANS. The duel plate says which for `say` s
     III  its mission's rage (`rage`, `rageDuel`: game/mission.js), the second big hit in most duels
   It changes how the duel is fought and never adds health. The final bosses have phases of their own (data/bosses.js),
   and a named gunman fights the cover fight (enemies/coverfight.js), so neither has parts. */
export const DUEL_PARTS = {
  at: 0.67, beat: 1.1, say: 3.2,
  // a new form for part two, by name. The same family as its first, so an edge you earned stays earned; the two masters
  // with a repertoire (data/foe-forms.js FORM_SWITCH) go to one of theirs instead
  forms: {
    'THE INQUISITOR': 'juyo',
    'THE SEVENTH BLADE': 'ataru',
    'THE WARDEN': 'shien',
  },
  // the plan for one that keeps its form, by the form
  byForm: {
    staff: 'press', jarkai: 'press', djemso: 'press', shien: 'press',
    ataru: 'tricks', juyo: 'tricks', niman: 'tricks', shiicho: 'tricks',
    soresu: 'answer', makashi: 'answer', vaapad: 'answer',
  },
  /* the plans: what changes in its profile (data/duel.js DUEL_PROFILES keys): `add` to a number, then `mul`. Each gives
     something up for what it gains, so part two is a different read and not simply a harder one */
  plans: {
    press:  { name: 'LONGER STRINGS', add: { chain: 1 }, mul: { delay: 0.6, block: 0.94, counter: 0.85 } },
    tricks: { name: 'MORE FEINTS',    add: { feint: 0.14, delay: 0.06 }, mul: { counter: 0.8, parry: 0.8 } },
    answer: { name: 'STRIKES BACK',   add: { counter: 0.16, thrust: 0.08 }, mul: { dodge: 0.6, feint: 0.7 } },
  },
};
export const PART_PLANS = Object.keys(DUEL_PARTS.plans);   // (the snapshot sends a plan by its place here: enemies/duel.js duelRec)
