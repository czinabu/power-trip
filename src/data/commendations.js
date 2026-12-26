// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP COMMENDATIONS (game/commendations.js, ui/commendations-ui.js): when a shared run ends, each player gets one line for
// what they did best in it, and the others can thank them for it. It pays nothing: no rank XP, no part, no count.
//
// One row a deed. A deed is never given to two players on the same screen, so everybody is told something of their own.
//   from   less than this isn't worth a line
//   good   a solid amount of it for one mission
//   w      how much it weighs against the others: what was done FOR somebody first, then the fight, then plain numbers
//   name   the line's title
//   say    what they did, in the past, to read under their name or after a "You": (n: how much, whom: who they got up, or beat, or stood beside) → words
// To add one: a row here, and deed('id') (or credit) where it happens.

const times = (n) => n === 1 ? '' : n === 2 ? ' twice' : ' ' + n + ' times';
const clock = (s) => s < 60 ? s + ' seconds' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

export const DEEDS = [
  { id: 'up', from: 1, good: 1, w: 3, name: 'LIFELINE', say: (n, whom) => 'Got ' + (whom || 'teammates') + ' back up' + times(n) },
  { id: 'boss', from: 1, good: 1, w: 2, name: 'THE LAST BLOW', say: (n, whom) => 'Landed the last blow on ' + (whom || 'the champion') },
  { id: 'held', from: 10, good: 30, w: 1.6, name: 'HELD THE LINE', say: (n) => 'Held the ground for ' + clock(n) },
  { id: 'strikes', from: 2, good: 4, w: 1.5, name: 'TEAM STRIKER', say: (n) => 'Landed ' + n + ' team strikes' },
  { id: 'team', from: 1, good: 2, w: 1.5, name: 'IN STEP', say: (n) => n === 1 ? 'Pulled off a team-up' : 'Pulled off ' + n + ' team-ups' },
  { id: 'work', from: 2, good: 6, w: 1.5, name: 'STEADY HANDS', say: (n) => 'Did the hands-on work: ' + n + ' clean hits' },
  { id: 'squad', from: 1, good: 2, w: 1.4, name: 'NOBODY LEFT BEHIND', say: (n) => n === 1 ? 'Got a squadmate back up' : 'Got the squad back up' + times(n) },
  { id: 'guard', from: 5, good: 15, w: 1.2, name: 'NOTHING GOT THROUGH', say: (n) => 'Turned aside ' + n + ' attacks' },
  { id: 'finish', from: 2, good: 5, w: 1.1, name: 'UP CLOSE', say: (n) => 'Finished ' + n + ' foes hand to hand' },
  { id: 'kills', from: 3, good: 15, w: 1, name: 'CLEARED THE WAY', say: (n) => 'Took down ' + n + ' foes' },
  { id: 'streak', from: 5, good: 12, w: 1, name: 'ON A ROLL', say: (n) => 'Took down ' + n + ' in a row' },
  { id: 'hurt', from: 150, good: 300, w: 0.6, name: 'DREW THEIR FIRE', say: () => 'Took the hits so others didn\'t' },
];
// whoever none of those fits: said of as many as it has to be
export const STOOD = { id: 'stood', from: 0, good: 1, w: 0, name: 'STAYED THE COURSE', say: (n, whom) => 'Fought beside ' + (whom || 'the others') + ' to the end' };
export const deedOf = (id) => DEEDS.find(d => d.id === id) || STOOD;

export const COMMEND = {
  most: 2.5,       // a deed counts up to this many times its `good`, so a long Survival run isn't all about kills
  lead: 1.25,      // × for whoever did the most of it
  together: 5,     // s two heroes have to have been in the fight together before the run counts as shared
  wait: 3500,      // ms for everybody's numbers to come in before the lines are given out
  fresh: 180000,   // ms: numbers that came in earlier than this before the run's own end here belong to another one
  keep: 12,        // the thanks a hero keeps, the oldest dropping off
};

export const COMMEND_WORDS = {
  head: 'YOUR TEAM', you: 'YOU',
  thank: 'THANK', thanked: 'THANKED',
  by: (names) => names + (names.includes(' and ') ? ' thank you' : ' thanks you'),   // on your own line
  also: (names) => 'Thanked by ' + names,                                             // on somebody else's
  note: (name) => name + ' THANKS YOU',
  tile: 'THANKS FROM FRIENDS',
};
