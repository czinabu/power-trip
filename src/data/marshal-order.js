// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST ORDER (the Marshal, once, at the last of his bar), as data. boss/marshal-order.js runs it.
export const ORDER = {
  at: 0.14,          // the share of his bar it comes at (as his last stand, which he makes instead with no squad there to turn)
  wind: 2.0,         // s his arm is up while it builds · send: s into that the ring goes out · spd, len: m/s and m of the ring
  send: 1.55, spd: 26, len: 34,
  // where it walks them: m from him, m they are kept from each other and from you, at the least
  ring: [6, 8, 10], apart: 5.5, far: 5,
  reach: 2.2,        // m you have to be within of one to shake him out of it, and how many s that takes (it drains at `drain` of that pace)
  shake: 0.85, drain: 0.5,
  dmg: 3, every: 1.3,   // what they fire at you meanwhile, and s between shots
  first: 3, pulse: 4.8, tell: 0.7, pulseDmg: 8,   // s to his first ring across the floor, and between them (jump or dash it) · s of warning
  part: 1 / 3,       // of a blow on him that lands while he holds any of them; and never past what the ones you have freed have won
  most: [9, 5],      // s he can hold it: so many, and so many more for each of them. Then he is spent, and lies open for `open` s
  open: 3.6,
  volley: 1.7, volleyEvery: 0.16,   // the end of it: s your squad fires on him, all together, and s between one man's shots
  words: ['I hear you, brother.', 'It\'s quiet again.', 'I\'m back. I\'m with you.', 'Get out of my head!'],   // each of them, as you free him
  // the shot of him as it goes out: m before him, m to one side, m up, the height it looks at (from, to), degrees, m it creeps in
  view: { back: [6.4, 5.4, 4.4], side: [1.4, -1.4, 0.5, -0.5], up: 0.6, look: [1.6, 2.7], fov: 50, in: 0.6 },
  // ...and of the end: over the shoulder of one of them, at him. m behind the man, to his side, up · the widest it is, degrees
  past: { back: 2.6, side: 0.62, up: 1.8, look: 1.6, fov: 42 },
};
