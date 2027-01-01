// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER BUILDER AND THE CEREMONY, in words (game/ceremony.js runs both, ui/ceremony-stage.js is the room). In the story the
// ceremony is at the close of THE BURNING ARCHIVE: the Jedi builds their own lightsaber on the temple terrace, out of parts Vael has
// carried up, and is made a Knight with it (game/pages.js, data/knighting.js). It can be done again whenever you like, on the dojo floor. The builder is the same room any time between runs, from the menu's SABER or the temple's forge. Edit freely;
// plain data, no imports.
//
// Nobody speaks until the blade is lit: Vael stands by, the first time, and says his two lines then.

export const CEREMONY = {
  after: 'archive',            // the chapter whose close it follows, in the Jedi's own story
  place: 'THE TEMPLE DOJO, BEFORE DAWN',
  title: 'BUILD YOUR LIGHTSABER',
  first: 'You have carried a training blade long enough. Everything you need is on the floor in front of you.',
  again: 'Take it apart, and put it together again.',
  story: { place: 'THE TEMPLE TERRACE, AT FIRST LIGHT', first: 'Vael carried these up through the fire. Everything a lightsaber needs is on the stone in front of you.', leave: 'BUILD A PLAIN ONE',
    friend: ['THEIR OWN LIGHTSABER', 'Your friend is building one. The story goes on once it is lit.'] },   // (leave: as the pieces lie, without choosing)
  raise: 'HOLD TO RAISE THE PIECES',
  // in the order a hand would reach for them. `row`: its row in data/saber-parts.js BENCH
  steps: [
    { row: 'saber', name: 'CRYSTAL', line: 'The heart of it, and the colour of the blade.' },
    { row: 'hilt', name: 'GRIP', line: 'Where your hand will be.' },
    { row: 'emitter', name: 'EMITTER', line: 'Where the blade leaves the hilt.' },
    { row: 'pommel', name: 'POMMEL', line: 'The weight below the hand.' },
  ],
  // the builder's one place more: Jar'Kai's second saber (data/saber-parts.js OFF_SABERS). The ceremony builds the first
  second: { row: 'offhand', name: 'SECOND SABER', line: 'For your left hand, when you fight with two. It is built like the first.' },
  next: 'NEXT', back: 'BACK', locked: 'STILL TO EARN',
  join: 'HOLD TO BRING THEM TOGETHER',
  ready: 'All four are yours. Bring them together.',
  done: 'YOUR LIGHTSABER',
  doneLine: 'It is on your belt in every mode. SABER on the menu changes its parts, and new ones are earned.',
  go: 'TAKE IT',
  leave: 'NOT NOW',            // the first time: the saber you have stays, and it can be built later
  keep: 'KEEP IT AS IT WAS',
  master: { who: 'MASTER VAEL', lines: ['I have watched forty of these. They all hold their breath.', 'You can let it out now.'] },
  // the builder. `how` stands under the part's name until something is chosen
  free: { how: 'Drag to turn it. Pick a piece to change it.', light: 'LIGHT IT', out: 'TAKE IT APART', done: 'DONE', first: 'BUILD IT BY HAND', wait: 'You build your own in the Jedi\'s story, at the end of The Burning Archive.', again: 'BUILD IT AGAIN' },
};
export const CEREMONY_TUNE = {
  hold: 1.5,        // seconds held to raise the pieces, and to bring them together
  tap: 0.25,        // a press shorter than this runs by itself: nobody has to hold a button
  quiet: 1.3,       // seconds the lit blade has to itself before anyone speaks
  line: 3.2,        // seconds each of Vael's lines stays
};
