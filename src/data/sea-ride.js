// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A BOAT OF YOUR OWN on the storm sea of Vell (docs/level-design.md, "The storm sea of Vell"): the same seat and the same hands as the speeder's
   (data/free-ride.js: whatever isn't here is as it is there), on water that moves. Slower, heavier, slower to answer, and the hills count: they
   hold you back going up and let you run going down. Metres and seconds. The code is speeder/free.js; the water is data/zone-vell.js. */

import { FREE } from './free-ride.js';
import { RAIDER, WARSKIFF } from './raiders.js';

export const SEA_RIDE = { ...FREE,
  kind: 'seaskiff', cruise: 26, back: -6, push: 10, brake: 14, coast: 3.4,
  boost: { v: 41, t: 2.6, cd: 4.4, push: 30 },
  turn: [1.55, 0.95], turnAt: 30, turnEase: 3.6, grip: 2.7, slide: 1.4,
  slam: { v: 13, t: 0.36, cd: 1 }, hop: 7.2, stick: 0.3,
  r: 1.35, step: 0.3, long: 2.6,         // how wide it is · (it climbs no kerbs) · how far fore and aft of its middle it feels the slope
  crash: { from: 12, dmg: 12, safe: 1, keep: 0.25, back: 5 }, ram: { from: 12, r: 2.3, dmg: 16, per: 1.2, shove: 13 },
  lean: 0.42, bank: 0.1, reach: 7, high: 5, slow: 9, on: 0.55,
  hill: 11,                              // how hard a slope pulls it back, or helps it along (m/s² on a slope of one)
  tie: { r: 11, t: 0.9 },                // how near a mooring you can tie up from, and how long it takes
  call: { ...FREE.call, near: 9, far: 13 },   // F by a mooring with your boat somewhere else: it comes
  // the great wave: how much of him there has to be (m), how square on you have to meet him (1 is dead ahead), how fast you must run before him, and what it costs
  roll: { from: 6, bow: 0.5, run: 15, dmg: 16, t: 1.5, safe: 6 },
};
export const SEA_SAY = { on: 'YOUR BOAT', off: 'TIE UP', call: 'CALL YOUR BOAT', mark: 'YOUR BOAT',
  told: { kicker: 'YOUR BOAT', title: 'THE OPEN SEA', text: (key) => key('W') + ' and ' + key('S') + ' for speed, ' + key('A') + ' and ' + key('D') + ' to steer. ' + key('SHIFT') + ' is the boost. You can only step off at a mooring. Meet the big one with your nose.' },
  edge: { title: 'OPEN OCEAN', text: 'There is nothing out there but more of it.' } };
/* SKIP, the old navigation droid in the bow of it. He has been to sea a great deal longer than you have */
export const SKIP = { who: 'SKIP', every: 9,
  horn: ['Horn. That is him. Behind something, or straight at him, and I know which one you will pick.', 'That is the horn. Eighty seconds. Ninety, if he stops for anybody.', 'There he goes. Nose to the north, please.'],
  near: ['Straight at him! Straight at him! It is only a hill!', 'Nose up the middle. Do not look at the top.', 'Hold on to me. No, I hold on to you. Go!'],
  over: ['And over. Tell me again how it is only water.', 'I counted. That was a tall one.', 'Every time, I think: no. And every time, over.'],
  rolled: ['Side on! What did I say about side on?', 'Glub. We went round. I have a fish in my housing.', 'His face, not his cheek! Straight!'],
  caught: ['I have you. You fell off the land.', 'There you are. It is wet, yes? It is all like that.', 'Up you come. I was in the neighbourhood.'],
  lee: ['Good. In here he only leans on us.', 'Behind the rock. That is what a pilot does.'] };

/* THE CUTTERS: raiders on water. The same three ways of coming at you (data/raiders.js), at a boat's pace and from further off */
export const SEA_RAIDER = { ...RAIDER,
  gun: { ...RAIDER.gun, bike: 'cutter', side: 13, ahead: 9, ring: 21, rest: [2.4, 4], spread: 0.055 },
  ram: { ...RAIDER.ram, bike: 'cutter', v: 31, ring: 27, band: [14, 42], r: 2.7, tell: 1.15, shove: 9 },
  boss: { ...RAIDER.boss, bike: 'cutter', side: -14, ahead: 10, ring: 23 },
  top: 33, circle: 12, ease: 1.7, yaw: 2.9, fast: 7, come: [120, 150], letGo: 270, gone: 140, sea: true };
export const SEA_SKIFF = { ...WARSKIFF, bike: 'patrol', half: 2.9, long: 6.6, deck: 1.55, r: 3.2, top: 30, circle: 11, ease: 1.1, yaw: 1.1, side: 18, ahead: 6, ring: 25,
  crew: [[0, -2.2], [-1.3, 1.2], [1.3, 1.2], [0, 3.1]], gun: { ...WARSKIFF.gun, every: [6, 9], r: 4.2 } };
