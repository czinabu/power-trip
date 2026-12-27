// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TEMPLE STEPS (the Jedi's first chapter, played by game/steps.js): Ilsa beside you and Vael, the night the Empire comes. She
// fights with you, jokes about your guard and keeps count; she opens the big one for you and leaves you the third cut; Vael
// sends her to see to the gate; and the next of them come through it. Nobody says who opened it. Edit freely.
const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', HERO = 'YOU';
export const STEPS = {
  // what comes with each wave besides the level's own, and the big one that walks in once the first of them are down
  more: [{ grunt: 3 }, { grunt: 2 }],
  big: { type: 'brute', at: [0, -18], hp: 0.8 },
  // what she says as you fight, on what you do: once each, `gap` s apart, `most` in all
  jokes: { gap: 7, most: 3,
    hurt: 'Guard. Up.',
    parry: 'There. Was that so hard?',
    two: 'That is two. Are you counting? You should be counting.',
    idle: 'Any time you like.' },
  // the big one: her one, two · yours · and what she says of it. open: s it stays open for you before it is on its feet again
  third: { calls: ['One.', 'Two.'], word: 'THE THIRD IS YOURS', say: 'The third one is yours. Go on!', nag: 5, open: 14, done: 'Fine. Half of that one is yours.' },
  // the lull: s before each. to: where the gatehouse door is, from the gate's middle (world/pilgrim-gate.js)
  errand: { lines: [[VAEL, 'They will try the pilgrim gate next. Ilsa. See that the bar is down.'], [ILSA, 'Yes, Master.']],
            pass: [ILSA, 'Keep your guard up. I mean it.'], quiet: 2.4 },
  opened: [[HERO, 'The gate. Ilsa!'], [VAEL, 'Hold the steps!']],
  mid: [[HERO, 'She was in there. I have to get to her.'], [VAEL, 'You have to hold these steps.']],
  banner: ['THE GATE IS OPEN', 'Do not let them reach the doors.'],
};
