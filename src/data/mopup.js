// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CLEAR THE FIELD (game/mopup.js): a mission isn't over, and nobody steps in for a duel, while the last fight still has people
// standing in it. Distances in metres, times in seconds. Edit freely.
//
// An objective in data/missions.js that is meant to be left under fire says so: `hot: true`. An `extract` is left under fire
// unless it says `clear: true`.

export const MOPUP = {
  tellAt: 1.8,                // the objective's own done banner has its moment first
  idle: 16,                   // nobody hurt and nobody down for this long: whoever is out of sight runs for it...
  away: 24,                   // ...or is this far from every hero
  most: 40,                   // ...and after this long, everybody left does, seen or not
  marks: 8,                   // no more than this many of them on the compass at once
  // what comes next that wants a quiet field (objective kinds). With nothing next, the mission itself does
  before: ['duel', 'ramps', 'roll', 'loose', 'corps', 'liftdoor', 'stroll', 'aboard'],
  // kinds that end their own way: you run from it, you run somebody down, or their line breaks and goes
  own: ['pursuit', 'ride', 'flee', 'extract', 'lastship', 'snatch', 'front'],
};
export const MOPUP_WORDS = {
  as: 'CLEAR THE FIELD', left: (n) => n === 1 ? 'ONE LEFT' : n + ' LEFT',
  tell: ['CLEAR THE FIELD', 'No more of them are coming. Finish the ones who are here.'],
  gone: 'THE LAST OF THEM RUN',
  aboard: 'THE LAST OF THEM ARE GOING ABOARD', first: 'LET THEM ABOARD FIRST', squad: 'YOUR SQUAD IS COMING ABOARD',
};
