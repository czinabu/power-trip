// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BEASTS (docs/level-design.md, "Creatures as a third side"): wild animals that wander into a fight and are on nobody's
   side. Each is a row of ENEMY_TYPES like any foe (data/enemies.js takes them in), with `beast` set, so everything that can hurt
   a foe can hurt one; beasts/brain.js does its thinking and nothing that counts the enemy counts it.

     body    which body (beasts/beasts.glb)       k     its own numbers, below
     coats   how it is coloured, by the kind of place (WILDS, data/wilds.js)

   Damage is written twice: `dmg` to a hero or their squad, `foe` to the troops, who are what a beast is really for. */

export const BEAST_TYPES = {
  /* RIDGEBACK HOUNDS: a pack. They ring you out of reach and come in one or two at a time: down on the haunches, then a leap.
     Catch the leap on the blade and it goes over on its back. Kill half of them and the rest think better of it. */
  hound: { hp: 62, speed: 9.4, dmg: 11, range: 2.4, windup: 0.5, recover: 0.6, scale: 1, color: 0xa88a62, eye: 0xffb030, eyeR: 0.02, horn: 0x4a3c30, mane: 0x6e5238,
    model: 'hound', body: 'hound', ranged: false, heavy: true, beast: true, score: 2, name: 'RIDGEBACK',
    k: { r: 0.55, sight: 34, trot: 4.6, accel: 34, turn: 8.5, ring: 6.4, slots: 2, rest: [2.2, 4.2], poise: 14, reel: 1.5,
      leap: { tell: 0.55, min: 3.6, max: 8.2, over: 1.4, speed: 15.5, up: 1.5, r: 1.15, dmg: 12, foe: 34, knock: 18, lock: 0.7 },
      bite: { tell: 0.34, reach: 1.7, arc: 0.55, dmg: 8, foe: 22, knock: 6 },
      quit: 0.5 },
    coats: { snow: { color: 0xb9c0c6, horn: 0x5b6068, mane: 0x7d858e, eye: 0x9fe0ff }, dark: { color: 0x5d5a50, horn: 0x2c2a28, mane: 0x3a372f }, sand: { color: 0xb58d58, mane: 0x7a5630 } } },
  /* THE GREATHORN: a grazer the size of a hut that wants to be left alone. Hurt it, crowd it or let something blow up beside it and
     it picks who did it, paws the ground and comes: in a dead straight line, through everybody. Stand in front of the enemy and
     step aside. Into a wall, it stuns itself. */
  greathorn: { hp: 620, speed: 5, dmg: 30, range: 4.2, windup: 1, recover: 0.8, scale: 1, color: 0x8a5a3c, eye: 0xff9a30, eyeR: 0.035, horn: 0xcbb894, mane: 0x3a2c26,
    model: 'greathorn', body: 'horn', ranged: false, heavy: true, beast: true, score: 8, name: 'GREATHORN', tall: 3.9,
    k: { r: 1.15, sight: 30, trot: 1.7, accel: 9, turn: 1.9, crowd: 4.6, crowdT: 1.3, blast: 15, mad: 11, rest: [1.1, 2], poise: 1e9, reel: 0.9, daze: 3.2, dazed: 1.6,
      charge: { tell: 1.15, lock: 0.72, speed: 18, len: 27, r: 1.5, dmg: 30, ally: 40, foe: 130, knock: 30, wall: 60 },
      toss: { tell: 0.55, reach: 4.4, arc: 0.35, dmg: 20, foe: 80, knock: 27 } },
    coats: { snow: { color: 0x9a948c, horn: 0xe4dccb, mane: 0xd9dde0, eye: 0x9fe0ff }, dark: { color: 0x5a4a3c, mane: 0x2a2420 }, sand: { color: 0x9d6d40 } } },
  /* THE LONGARM: it holds a patch of ground. Come onto it and it stands up and roars; stay and it uses its arms: a sweep that a
     blade can turn, both fists into the ground, or a trooper by the leg, thrown at somebody else. Back off and it lets you. */
  longarm: { hp: 460, speed: 6, dmg: 24, range: 3.8, windup: 0.7, recover: 0.8, scale: 1, color: 0xc9d2d6, eye: 0x7fe0ff, eyeR: 0.03, horn: 0x3a3a40, mane: 0xeef2f4,
    model: 'longarm', body: 'longarm', ranged: false, heavy: true, beast: true, score: 7, name: 'LONGARM', tall: 3.4,
    k: { r: 0.95, sight: 13, lose: 24, trot: 2.4, accel: 16, turn: 4.4, blast: 18, mad: 9, rest: [0.7, 1.3], poise: 150, reel: 1.7, roar: 1.25,
      swipe: { tell: 0.62, reach: 3.7, arc: 0.1, dmg: 20, ally: 30, foe: 90, knock: 24 },
      slam: { tell: 0.95, r: 5.4, dmg: 27, ally: 34, foe: 100, knock: 28 },
      hurl: { tell: 0.4, reach: 3.2, hold: 0.95, foe: 70, hit: 60, knock: 30, range: 18 } },
    coats: { dark: { color: 0x4c5238, horn: 0x2a2620, mane: 0x6a6a44, eye: 0xffd24a }, snow: {} } },
};
// their bodies are in (beasts/model.js). False if the file didn't load: then there are simply no beasts, anywhere
export const BEAST_KIT = { in: true };
export const isBeast = e => !!(e && e.t && e.t.beast);

// what everybody does about them
export const WILD = {
  hero: 3,          // metres further off a hero looks to a beast than the troops do: it goes for them first when it's near thing
  grudge: 16,       // ...and nearer, whoever hurt it last, for
  grudgeFor: 6,     // this long (s)
  foe: { melee: 8, ranged: 17, grudge: 26, near: 5.5, max: 4 },   // how far off a trooper turns on one, that it has hurt him, how near a hero must be to matter more, and how many turn on the same one
  soothe: { hold: 0.9, last: 14, range: 16, cost: 20 },   // the Jedi's open hand (player/jedi/grasp.js): held this long, it leaves the hero's side alone for `last`
  fire: 4,          // alight, it runs from whoever lit it for this long
  xp: 0.5,          // a beast's kill pays this much of the trooper's worth
};
