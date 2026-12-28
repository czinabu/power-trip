// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE A VOICE COMES FROM (game/voice-from.js works it out for every line). Edit freely.
//
// Somebody of the story's cast (data/cast.js) who isn't on the field near the hero is on the COMLINK: a small mark by their
// name, the click of the comm opening, and, the first time in a chapter, the word. Somebody standing near has no mark, and
// neither has a name that isn't in the cast (a stranger in a market is always there to be talked to). So a new line needs
// nothing done to it. What is here is what the game can't see for itself.

export const VOICE = {
  near: 45,       // m: further off than this and they are on the comlink, even on the same field
  foe: 90,        // m: the same for somebody against you (a duel's foe shouts across a hall)
  recent: 40,     // s: somebody who was beside you this lately still is. Somebody you fought stays for the whole chapter: gone from
                  //    the field once beaten, with their last words to come
  gap: 2.5,       // s of no comlink before the next line on it clicks open again
};

/* the ways a voice can come, and the word for each. '' (none of these): somebody in front of you */
export const VIA = { comm: 'COMLINK', force: 'THROUGH THE FORCE' };

// a duel foe whose title hides who is under the mask, and who they are
export const UNMASKED = { 'THE INQUISITOR': 'ILSA VENN', 'THE SEVENTH BLADE': 'ILSA VENN' };

// callers with no figure of their own: nobody ever meets them, so they are always on the comlink
export const CALLERS = ['DISPATCH', 'THE TEMPLE KEEPER', 'THE TEMPLE', 'THE GUILD', 'COMMAND', 'ALL CHANNELS'];

// those who don't need a comlink to be heard from far away
export const FORCE_VOICES = ['DARTH VEXIS', 'DARTH KHAREL', 'THE CANTOR'];

// a chapter's exceptions, by its id then the speaker: 'here' (in sight, whatever the game thinks: Vael chained before the throne you
// walk in under), 'comm' or 'force'
export const CHAPTER_VOICES = {
  chains: { 'MASTER VAEL': 'here' },
  exegol: { ROOK: 'here' },   // held up by the Magistrate's throne, shouting down at the fight
};
