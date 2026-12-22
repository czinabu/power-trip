// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE IS EARNED (player/jedi/earn.js) — in a fight, a Jedi with the saber out refills by `passive` of the usual rate and
   the rest comes from fighting well. Out of a fight, holstered (the Force strikes pay their own way) and in a duel against
   another player nothing changes, and the gunners' Force is untouched.
   hit / finisher: a swing that lands (once a swing, less for the same cut over and over: jedi/focus.js cutFocus)
   turned: a cut a guard turned · parry: on top of what a parry already gives (player/damage.js) · kill: with the blade
   Each is × the same regen bonuses as the passive refill, so the cards and parts that raise one raise both. */
export const FORCE_EARN = { passive: 0.55, hit: 4, finisher: 7, turned: 2, parry: 6, kill: 4 };
