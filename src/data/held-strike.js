// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HELD STRIKE, as data (game/held-strike.js runs it): a duel that is a test (data/missions.js: `test` on its objective) is never won
// by a killing blow. Whoever tests you is beaten, sinks on one knee with the weapon still in hand, and your winning swing stops an
// inch from the neck. Everything goes quiet, they let go of the weapon, and yield.
// Where the story asks (a choice with `inFight`: data/campaign-jedi.js), you decide with the blade still there: lower it, or don't.

export const HELD = {
  sink: 0.7,       // s from the blow that beat them to your swing: the knee goes down
  // m: how near you have to be for it (past that you walk up to them), by what is in your hand
  reach: { jedi: 4.8, mando: 4.8, trooper: 7 },
  walk: 10,        // s they wait for you to come before they yield on their own (never where the story asks something)
  far: 1.2,        // s before the words that say to come closer
  quiet: 0.8,      // s of nothing at all, the blade at the neck, before the weapon falls out of their hand
  calm: 1.6,       // s after that before you lower yours, where nothing is asked
  lower: 0.9,      // s you take to lower it
  fall: 1.3,       // s after a killing blow before the fight moves on
  bow: 2.1,        // s they kneel, head down, before they get up and go
  wait: 0.7,       // s at most for whatever you were in the middle of to run out first
  lost: 9,         // s without a word from the player who is doing it before the host does it instead
  /* THE SWING. dur: s the whole cut would take · short: m from the middle of the neck the blade stops at · neck: m under the middle of the head */
  swing: { dur: 0.95, draw: 0.45, short: 0.27, neck: 0.2, gap: 1.6 },
  closer: 0.66,    // × the distance the view stands off at (data/last-blow.js view)
  trooper: { time: 1.15, at: 0.62 },
  words: { far: 'STEP UP TO THEM', beaten: 'BEATEN' },
  // the choice's answers, by what you do: the blow, or the blade lowered
  ways: { strike: 'struck', spare: 'spared' },
};
