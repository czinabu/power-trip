// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK, AS DATA: the boy the Mandalorian's story is about (data/campaign-mando.js tells it). game/rook.js is him on the
// field: he runs ahead, waits for you, sits on a wing and calls out targets. game/finding.js has the two objective kinds of
// the day you found him (data/missions-finding.js). Edit the words and the numbers freely. Metres and seconds.
//
// THREE KNOCKS ARE HIM. The night you find him he is knocking on the inside of a locker. Five years on he bangs them out on
// a ship's wing when a foe is about to open up, and you knock them on his bucket. After that they turn up in places he
// isn't, and at the very end you knock them on a real helmet. Every one of them is knock() (game/rook.js), so it always
// sounds the same: the same three beats, on whatever he is behind.

export const BOY = 'THE BOY', ROOK = 'ROOK';

/* his heights on the plate, a line a year (m): the last is cut while he stands against it (data/missions-finding.js) */
export const HEIGHTS = [1.22, 1.33, 1.44, 1.55, 1.66];

/* the three knocks. gap: between two of them · first: the quiet before the first of them · every: from one set to the next, while he is calling you to him ·
   hear: how far off they can be heard */
export const KNOCK = { n: 3, gap: 0.3, first: 3.4, every: 2.3, hear: 70, color: 0xffc070 };

/* how he gets about (m/s). run: flat out, a hair quicker than a hero on foot, so it takes a jetpack to beat him · walk: with
   you, and he runs to keep up when you go on ahead · haul: getting out of a fight's way, up onto whatever he sits on ·
   lead: this far ahead of you on the way he stops and waits · near: this close to a stop you've reached it · beat: he has
   this much further to go and you have won the race · bored: s this far (m) from him and he stops talking */
export const ROOK_MOVE = { run: 6.7, walk: 4.3, haul: 9.5, lead: 7, near: 2.7, beat: 1.5, bored: [1.6, 9] };

/* HE CALLS THEM (game/twists/calls.js). first, every: until his first call, and between calls · hold: how long the mark
   stays on the foe · mul: × what your blows do to it while it does · range: how far he can see */
export const CALL = { first: 3, every: [3.4, 5.4], hold: 7, mul: 1.75, range: 34, color: 0xffd25a };

/* what he shouts, by what he is looking at. He is eight */
export const CALL_WORDS = {
  any: ['THAT ONE!', 'THERE! THAT ONE!', 'LEFT! NO, YOUR LEFT!', 'BEHIND YOU! NO, THE OTHER BEHIND!', 'HIM! HIM!'],
  officer: ['THE SHOUTY ONE!', 'GET THE BOSSY ONE!'],
  sniper: ['LONG GUN! WAY BACK!', 'THE SNEAKY ONE!'],
  grenadier: ['HE\'S GOING TO THROW IT!', 'THE ONE WITH THE BOMBS!'],
  brute: ['THE BIG ONE!', 'THE REALLY BIG ONE!'],
  lancer: ['LONG STICK!', 'THE POKY ONE!'],
  phalanx: ['HE HAS A DOOR!', 'GO ROUND HIS DOOR!'],
  flyer: ['UP! LOOK UP!'],
  bomber: ['IT\'S TICKING!'],
  good: ['YES!', 'GOT HIM!', 'I SAW HIM FIRST!', 'THAT ONE WAS MINE!', 'AGAIN!'],
  late: ['TOO SLOW!', 'I SAID THAT ONE!'],
  ready: ['WAIT FOR IT...', 'NOT YET...'],
  now: ['NOW!', 'NOW! HIT IT NOW!', 'NOW! NOW! NOW!'],
};
// what he makes of it once the fighting stops, by how many of his calls you took: the first line whose `n` you reached.
// {n}: how many he called · {g}: how many of those you got
export const CALL_SCORE = [
  { n: 6, say: 'That was {g}! I called {n} and you got {g}! Did you see the last one?' },
  { n: 3, say: 'I called {n}. You got {g}. That\'s not bad. For you.' },
  { n: 0, say: 'I was calling them. You were not listening.' },
];
