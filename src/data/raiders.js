// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* RAIDERS: foes on speeders over open country (speeder/raiders.js), where the chase's riders (data/speeder.js) keep to a road. Metres and
   seconds. Who they are and what one can take is their own type's (data/enemies.js); this is how each rides.
     gun    keeps abreast of you and ahead, or circles if you stand still, and fires a burst at a time. A lamp on him first
     ram    circles, turns in, lights his lamp, and comes straight through where you are. Get out of the line, hop it, or meet him */
export const RAIDER = {
  gun: { type: 'blaster', bike: 'scout', tell: 0.6, burst: 3, gap: 0.16, rest: [2, 3.4], spread: 0.045, dmg: 0.7, from: 42, side: 11, ahead: 13, ring: 18 },
  ram: { type: 'grunt', bike: 'scout', tell: 0.95, rest: [2.4, 4], dmg: 17, shove: 12, ring: 23, band: [12, 38], v: 37, past: 24, turn: 0.7, r: 1.9 },
  boss: { type: 'officer', bike: 'courier', tell: 0.6, burst: 4, gap: 0.14, rest: [1.8, 3], spread: 0.04, dmg: 0.8, from: 46, side: -12, ahead: 15, ring: 20 },
  top: 44, circle: 15, ease: 2.1, yaw: 4.2,     // flat out · round you, when you are on foot · how quickly he answers · and comes round
  fast: 9,                                      // you are going somewhere: they ride with you instead of round you
  busy: 2,                                      // how many may be at you at once
  look: 0.85, wreck: 17,                        // s ahead he watches for rock · into it this hard and that is the end of him
  town: 74, bored: 12,                          // they won't ride in among the houses (half its width), and lose interest after so long
  come: [95, 125], letGo: 250, gone: 130,       // where they come in from · too far off to go on with · and once they have turned for home
};
/* THE WAR SKIFF in open country (speeder/war-skiff.js): a deck of guns that comes round beside you. It has no health: it is flown and fought
   by the men on it, and when the last of them is off it, it goes down. */
export const WARSKIFF = {
  crew: [[0, -3.4], [-1.1, 0.4], [1.1, 0.4], [0, 1.9]],   // where they stand: [across, along]. The first is at the wheel
  hp: 0.95, burst: 4, gap: 0.14, rest: [2.2, 3.8], tell: 0.7, spread: 0.05, dmg: 0.42, from: 48,   // each of them, and his gun
  side: 15, ahead: 7, ring: 21, top: 40, circle: 13, ease: 1.35, yaw: 1.5,   // beside you, or round you if you stand · how fast · and it is slow to answer
  half: 2.4, long: 5.2, deck: 1.5, r: 2.7,      // how big it is, how high its deck, how wide it is against a rock
  bump: 17, rock: 0.34,                         // your speeder thrown into its side: what each of them takes, and how far it heels
  gun: { every: [5.5, 8], tell: 1.25, r: 3.8, dmg: 24, lead: 0.85, from: 60 },   // the big gun on the bow: a ring on the ground, and then the shell
  fleet: { v: 25, gap: 15, chase: 31, wait: 5 },                      // the whole fleet on a trail: m/s, metres between them, and once they have seen you
};
