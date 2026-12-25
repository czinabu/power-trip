// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER CEREMONY, in words: the night after THE LAST LESSON, the Jedi builds their own lightsaber on the dojo floor
// (game/ceremony.js runs it, ui/ceremony-stage.js is the room). It can be done again whenever you like, from the saber
// workbench or PROFILE > KEEPSAKES. Edit freely; plain data, no imports.
//
// Nobody speaks until the blade is lit: Vael stands in the doorway, the first time, and says his two lines then.

export const CEREMONY = {
  after: 'last-lesson',        // the chapter whose close it follows, in the Jedi's own story
  place: 'THE TEMPLE DOJO, BEFORE DAWN',
  title: 'BUILD YOUR LIGHTSABER',
  first: 'You have carried a training blade long enough. Everything you need is on the floor in front of you.',
  again: 'Take it apart, and put it together again.',
  raise: 'HOLD TO RAISE THE PIECES',
  // in the order a hand would reach for them. `row`: the workbench's row (data/saber-parts.js BENCH)
  steps: [
    { row: 'saber', name: 'CRYSTAL', line: 'The heart of it, and the colour of the blade.' },
    { row: 'hilt', name: 'GRIP', line: 'Where your hand will be.' },
    { row: 'emitter', name: 'EMITTER', line: 'Where the blade leaves the hilt.' },
    { row: 'pommel', name: 'POMMEL', line: 'The weight below the hand.' },
  ],
  next: 'NEXT', back: 'BACK',
  join: 'HOLD TO BRING THEM TOGETHER',
  ready: 'All four are yours. Bring them together.',
  done: 'YOUR LIGHTSABER',
  doneLine: 'It is on your belt in every mode. The saber workbench changes its parts, and new ones are earned.',
  go: 'TAKE IT',
  leave: 'NOT NOW',            // the first time: the saber you have stays, and it can be built later
  keep: 'KEEP IT AS IT WAS',
  master: { who: 'MASTER VAEL', lines: ['I have stood in this door for forty of these. They all hold their breath.', 'You can let it out now.'] },
  bench: 'BUILD IT BY HAND',   // the workbench's button
};
export const CEREMONY_TUNE = {
  hold: 1.5,        // seconds held to raise the pieces, and to bring them together
  tap: 0.25,        // a press shorter than this runs by itself: nobody has to hold a button
  quiet: 1.3,       // seconds the lit blade has to itself before anyone speaks
  line: 3.2,        // seconds each of Vael's lines stays
};
