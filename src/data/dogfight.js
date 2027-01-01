// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FIGHTING IN SPACE (src/flight/fight.js): every number. The pilots, the guns and the help with aiming are Kiru Gate's
// (js/update/enemies.js, js/data/enemies.js, js/config.js there), tuned there over a long time: change one with a reason.
// Metres, seconds, m/s and rad/s, unless a name says otherwise. How it hangs together: docs/flight.md.

/* THE ENEMY'S SHIPS.  hp: hits to kill (your plain shot is 1)   speed: cruising   turn: the hardest it turns   r: how near a shot must pass
     fire: [least, random on top] seconds between attacks · shots in each, gap seconds apart, at boltSpd
     ace: breaks harder, always presses you   size: of the model   paint: [hull, panels] */
export const FOES = {
  tie:         { name: 'TIE fighter',     hp: 6,  speed: 105, turn: 1.9, fire: [1.3, 0.7], shots: 3, gap: 0.12, boltSpd: 240, r: 7.5, size: 1.15, paint: [0xa8b0ba, 0x2c323e] },
  interceptor: { name: 'TIE interceptor', hp: 4,  speed: 145, turn: 2.5, fire: [1.0, 0.6], shots: 2, gap: 0.09, boltSpd: 290, r: 6.5, size: 0.95, paint: [0x6f7c94, 0x1d3a5c] },
  leader:      { name: 'Patrol leader',   hp: 24, speed: 135, turn: 2.8, fire: [1.4, 0.5], shots: 4, gap: 0.1,  boltSpd: 310, r: 7.5, size: 1.2,  paint: [0xb8b2ac, 0x8a2018], ace: true },
};
/* THE PATROL, a wave at a time. How good they are in each: turn, fire (longer: slower), bolt, hp, calm (longer: they let you sit behind them),
   attackers: how many come at you at once (the rest circle wide). A difficulty's own hp and dmg go on top (data/difficulty.js) */
export const PATROL = [
  { foes: ['tie', 'tie'],                         turn: 0.8, fire: 1.3,  bolt: 0.9,  hp: 0.8, calm: 1.8, attackers: 1 },
  { foes: ['tie', 'tie', 'tie', 'interceptor'],   turn: 0.9, fire: 1.1,  bolt: 0.95, hp: 0.9, calm: 1.4, attackers: 2 },
  { foes: ['leader', 'interceptor', 'interceptor'], turn: 1, fire: 1,    bolt: 1,    hp: 1,   calm: 1,   attackers: 3 },
];
export const WAVE = { first: 1.5, gap: 3.5, ahead: 1050, apart: 95, mend: 30 };   // seconds before the first, and between two · how far ahead they come in, how far apart · hull you win back for clearing one

/* HOW THEY FLY. They have weight, so a person can follow one. Pairs are [ordinary pilots, aces].
     roll: how fast a turn takes hold · dodge: the same round a rock · bank: the fastest they roll · lead: how hard they turn for how far off course they are
     see: seconds to notice where your nose went · nerve: seconds under your guns before one breaks away, jink how hard
     tail: with you behind it one runs `time` seconds [least, random], then presses you for `rest`; cone, range and going say when you count as behind it
     weave: how it swings as it runs, [how wide, how fast] · keep: in front of you one turns aside from `far` metres, by `near` right away, instead of brushing past
     wide: how far to your side it swings round for your tail · near: closer than this it clears out · miss: how wide they shoot for each metre of range as your speed goes from [2] to [3] */
export const PILOT = {
  roll: [3.2, 4.5], dodge: 9, bank: [2.4, 3.6], lead: 3, see: 0.25, nerve: [0.8, 0.35], jink: [0.8, 1.1],
  tail: { cone: 0.8, range: 450, going: 0.3, time: [5, 4], back: 0.5, rest: 4 }, weave: [[0.36, 1.1], [0.6, 1.6]],
  keep: { near: 110, far: 260, soon: 0.8, calm: 40, side: -0.2, push: 0.9 }, wide: 200, near: 60, fire: 1.05, reach: 470, miss: [0.05, 0.03, 40, 95],
  hurt: { at: 0.34, spd: 0.8, turn: 0.75, run: [4, 3], charge: 0.35, peel: 0.5 },   // badly hurt: slower, and it runs, or comes straight at you once
  zone: 1300,   // how far from you they stray before they turn back
};

/* YOUR GUNS, each hero's.  at: the barrels [x, y, z], fired in turn   rof: seconds between shots   dmg
   heat: [seconds of steady fire until they lock, seconds from there to cold]   col: of the shot */
export const GUNS = {
  jedi:    { at: [[-2.5, -1.1, -7], [2.5, -1.1, -7]], rof: 0.085, dmg: 0.85, heat: [6, 2.3], col: 0x4aa8ff },
  mando:   { at: [[-5.6, -1, -7], [5.6, -1, -7]],     rof: 0.15,  dmg: 1.6,  heat: [8, 3],   col: 0xff5a2a },
  trooper: { at: [[-4.6, -0.6, -6], [4.6, -0.6, -6], [-1, -1.6, -8], [1, -1.6, -8]], rof: 0.1, dmg: 1, heat: [6.5, 2.5], col: 0x4a8cff },
};
export const SHOT = { speed: 720, life: 1.15, free: 0.4, warn: 0.7, spread: 0.008 };   // free: locked guns are back once they have cooled to this share · warn: from here on they show as hot
export const AIM = { cone: 3.6, off: 5, keep: 0.7, unseen: 3, far: 900 };   // with the lead mark this near the crosshair (degrees) your shots go to it · how much being off to the side counts against one · the head start of the one you were on
export const HULL = { shield: 100, hull: 100, bolt: 11, wait: 3.5, fill: 8, r: 5.5, ram: 24, crash: [40, 190, 30] };   // wait: seconds unhit before the shield comes back, fill a second · crash: into rock, m/s from and to, and the most it costs
export const FOE_SHOT = 0x52ff6a;
export const LOST = { show: 1.9 };   // shot down: seconds before the way back in is offered
