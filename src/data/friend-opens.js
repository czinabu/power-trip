// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ONE WHO MAKES THE OPENING: in the last of the Jedi's fight with Darth Vexis somebody comes out of the dark at him, and it is
// whoever the choice on the dock left you with (game/friend-opens.js plays it). Spared, Ilsa does the run you know from the dojo
// and leaves you the end of it, twice if it takes that long. Struck down, there is only General Kast, once, and it is shorter.
// If you killed her too nobody comes, and he says so (data/campaign-jedi.js exegol phase3).
//   first / again   s into his last phase before it can happen, and s after one before the next · under: the share of the phase's
//                   own bar he has to be down to for the next one
//   cuts            the ones she lands on his blade · beat: s between them · calls: what is said with each
//   open            s he is wide open after that · yours: what is said then · word: over his head

import { ILSA_FIGHTS, KAST_FIGHTS } from './campaign-jedi.js';
const VEXIS = 'DARTH VEXIS', ILSA = ILSA_FIGHTS.name, KAST = KAST_FIGHTS.name;

export const OPENS = {
  by: 'ilsa',
  spared: { def: ILSA_FIGHTS, times: 2, first: 8, again: 26, under: 0.55, cuts: ['right', 'left'], calls: ['One.', 'Two.'], beat: 0.62, open: 4.6, yours: 'And the third one is yours!', word: 'THE THIRD IS YOURS',
    after: [{ who: VEXIS, say: 'You were nothing when I found you.', rival: true }, { who: ILSA, say: 'I was four. Somebody wrote it down.' }] },
  struck: { unless: { general: 'struck' }, def: KAST_FIGHTS, times: 1, first: 14, again: 99, under: 0.5, cuts: ['right'], calls: [], beat: 0.7, open: 2.6, yours: 'Now, Knight!', word: 'HE IS OPEN',
    after: [{ who: KAST, say: 'That is all I can give you. Finish it.' }] },
  from: 8.5, run: 11, reach: 1.75, back: 4.8, leave: 2.4,   // m out she comes from, m/s, m short of him she stops (times his size), how far she steps back, and s before the dark has her again
};
