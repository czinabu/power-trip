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
