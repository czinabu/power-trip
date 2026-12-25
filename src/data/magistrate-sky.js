// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HE BURNS HIS OWN THRONE ROOM (the Iron Magistrate, once, at the last of his bar), as data. boss/magistrate-sky.js runs it.
export const SKY = {
  at: 0.14,          // the share of his bar it comes at (as his last charge, which he makes instead where there is no room to fly)
  half: 11,          // m from the middle to the walls: less than this, and there isn't
  rise: 0.7, burn: 2.5, lit: 0.95,   // s off the floor, s until he is flying his round, and how far into that the floor is alight
  // THE FIRES: so many of them, m across each, m from him and from every hero as they are lit, m apart, and how far out they are looked for
  fire: { n: 9, r: 1.9, off: 4.2, apart: 5, out: [5, 15], tick: 0.3, dmg: 4, tall: 2.6 },
  // HIS ROUND: m up, m out from the hero he is after, rad/s round them, s he keeps it up before he dives, s between his rockets
  // (no higher: a gunner's view only tips up about 13 degrees, and at `out` m that is the middle of him)
  round: { alt: 2.6, out: 10, turn: 0.45, pace: 8, bob: 0.25, first: 4.6, every: [5.4, 6.8] },
  rocket: { first: 1.5, every: 2.1, tell: 0.95, r: 2.2, dmg: 14 },
  // HIS DIVE at one of you: step off it, or jump it (the dodge tell), as his last charge
  dive: { tell: 0.85, alt: 1.0, speed: 25, over: 6, hit: 1.6, dmg: 22, knock: 13, climb: 0.9 },
  /* BRINGING HIM DOWN. One count, 0 to 1, that everybody adds to and nothing takes away until he falls:
       the cord   the Mandalorian's, and a Jedi's Pull does the same: he is caught, he tows you, and you PULL BACK, walking away from
                  him, for `pull` s of it. `tow`: m/s he drags you · `hold`: s before it slips · `lean`: m/s of walking away that counts ·
                  `aim`: how far off him (rad) it still catches · `range` m
       blows      anything that lands on him up there goes into his jets: its damage / `jets`, and never more than `pace` a second from all of you */
  cord: { pull: 3, tow: 1.9, hold: 4.6, lean: 1.2, aim: 0.3, range: 27, cd: 1.1, sag: 1.7, weight: 0.55 },
  jets: 190, pace: 0.36,
  falls: 2,          // how many times he comes down: the last of them breaks his pack, and he stays down
  drop: 0.5, near: 3.4,   // s the fall takes, and m short of whoever caught him
  down: 3.1, up: 0.8,     // s he lies open after one he gets up from, and s to get back up there
  most: 38, spent: 4,     // s his fuel lasts. Then he comes down by himself, wide open, and the fight goes on
  end: 1.7,          // s from the last fall to his knees
  // the shots: him over the floor he has set alight (m before him, m to one side, m up, degrees) · the last fall (m off, m up, degrees)
  view: { back: [7.5, 6.4, 5.2], side: [2, -2, 0], up: 0.7, look: [2.2, 4], fov: 56, in: 0.8 },
  shot: { off: [7, 5.8, 4.8], up: 0.9, look: 1.5, fov: 48 },
};
