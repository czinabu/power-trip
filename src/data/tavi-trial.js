// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAVI'S TRIAL: back to Tessaril, into the cells Tavi was walked out of (the side mission A NAME IN THE LEDGER,
// data/side-quests.js), for a child who is in there now. Nobody goes in with them. You wait at the gate, and you play as Tavi
// (`as`: game/tavi-trial.js): your own forms and powers, because that is who they learned them from, and what the lessons were
// for (data/tavi-lessons.js `recall`). It opens at Tavi's post when they are ready (allies/apprentice.js nextStageNeeds), it is on no
// list, and the knighting waits behind it (data/tavi-scenes.js). Edit the words freely.

import { LESSONS } from './tavi-lessons.js';

const TAVI = 'TAVI', FENN = 'FENN', VAEL = 'MASTER VAEL', HERO = 'YOUR MASTER';
export const TRIAL_ID = 'side:tavi-trial';
export const TAVI_TRIAL = {
  slug: 'tavi-trial', title: 'FORTY-ONE STEPS', place: 'THE PENS ON TESSARIL', threat: 4, rank: 0, after: 'trial-knight', from: 'pens', tavi: true, voice: VAEL, as: 'tavi',
  blurb: 'Tavi\'s trial: go in alone, and walk a child out of the cells',
  ask: 'There is a child in the cells on Tessaril again. This one is Tavi\'s to walk in for. Nobody goes with them.',
  take: [
    { i: 1, title: 'FIND THE RIGHT CELL', consoleName: 'CELL BLOCK', doneLine: 'NOT HERE', doneSub: 'There is one block left. The last one.',
      consoles: [ { at: [-26, -27.2], guards: { grunt: 2, blaster: 1 } }, { at: [26, -27.2], guards: { grunt: 2, lancer: 1, blaster: 1 } } ],
      say: 'Two cell blocks, Tavi. Try them both. We are at the gate, and we are not coming in.',
      task: 'Stand at each cell block\'s panel to open it' },
    { i: 3, title: 'WALK THE CHILD OUT',
      say: 'Then it is the last block, at the back. You know the way.', task: 'Find the child, and get them to the ship',
      prize: { kind: 'child', at: [0, -30.5], seed: 5 }, takeStatus: 'REACH THE CHILD', takenLine: 'THE CHILD IS WITH YOU', takenSub: 'Forty-one steps to the gate.',
      doneLine: 'FORTY-ONE STEPS', doneSub: 'Somebody is holding on to your sleeve.',
      hunter: { when: 13, foe: 'acolyte', form: 'djemso', name: 'THE WARDEN', kicker: 'IT REMEMBERS YOU', hp: 2.2, dmg: 1.0, scale: 1.06, tint: 0x8a2a30, at: [0, -16],
                line: 'Cell nine. You have grown.', duel: { posture: 130, feint: 0.3, chain: 2, counter: 0.4 } } },
  ],
  done: 'One of you went in. Two of you came out. That is the whole of it, Tavi.',
};

/* what is said in there, by whom. start, cells, taken, gate: as each begins. hold: what Tavi hears when they would have fallen, if
   you taught them to hold on (once). After it, one line for each lesson Tavi came in with */
export const TRIAL_WORDS = {
  start: [[HERO, 'I will be right here.'], [TAVI, 'I know. That\'s the hard part.']],
  empty: [[TAVI, 'Not this one.']],
  last: [[TAVI, 'The last one. It would be the last one.']],
  taken: [[TAVI, 'Hello. What\'s your name?'], [FENN, 'I\'m Eleven.'], [TAVI, 'That\'s your cell. I was Nine. What\'s your name?'], [FENN, '...Fenn.'], [TAVI, 'It\'s forty-one steps to the gate, Fenn. Count them with me.']],
  hold: [[HERO, 'Hold on, Tavi.'], [TAVI, 'I\'m holding on.']],
  recall: Object.fromEntries(LESSONS.map(l => [l.id, l.recall])),
};
