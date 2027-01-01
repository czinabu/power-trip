// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO SPEAKS FOR GENERAL KAST once the Jedi's trial of her ended with her dead (the choice `general`, data/campaign-jedi.js):
// Commander Sexton, or Hinge if Sexton was lost at Longwater. Act IV and the rescues on Hoth are every hero's, so there it goes by
// what this player's own Jedi did (game/gate.js carries it into Act IV; game/choices.js `bindLived` has it for the rest).

export const KAST = 'GENERAL KAST';
export const CLONE = { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' };
export const GUARD = { by: 'general', struck: CLONE, else: KAST };
// a line of hers, and what is said in its place
export const hersOr = (say, clone) => ({ by: 'general', struck: { who: CLONE, say: clone }, else: { who: KAST, say } });
