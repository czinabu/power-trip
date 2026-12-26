// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW YOUR FRIENDS THINK (allies/minds.js): what a squadmate decides for itself, on top of the orders and the numbers in
   data/allies.js. Every friendly fighter has a KIND, whoever's side story, squad or battle setup it came from:
     jedi      THE GUARDIAN  goes for whoever threatens you first, sends bolts home, throws detonators back, and takes a
                             big foe's eyes off you once the troops are down
     mando     THE HUNTER    each picks its own quarry (jet troopers and marksmen first), jumps clear on its jetpack, and
                             burns whoever gets close
     trooper   THE FIRE TEAM they pile onto one target until it drops, and move by turns, some shooting while others run
   Your orders always come first: what is here fills in between them. Edit freely. */

export const MINDS = {
  /* WHO TO FIGHT, by kind, in metres of distance it is worth (a foe scores its distance less these; the lowest wins)
     want: by foe type · share: for each friend already on it (above 0 they spread out, below they pile on)
     react, fallAt: below · pace: × its role's time between blows (they waste far less of a fight than they used to, and it is
     still yours to win: data/allies.js THE BALANCE IDEA) */
  jedi:    { want: { sniper: 5, grenadier: 4, officer: 3, blaster: 2 }, share: 5, threat: 8, react: 0.22, fallAt: 0.28, pace: 1.6 },
  mando:   { want: { flyer: 8, sniper: 7, grenadier: 4, officer: 4 }, share: 4, threat: 3, react: 0.3, fallAt: 0.3, pace: 1.15 },
  trooper: { want: { grenadier: 6, officer: 5, sniper: 5, bomber: 4 }, share: -2.5, threat: 4, react: 0.38, fallAt: 0.38, pace: 1.05 },
  stick: 2.5,        // the foe it is on already: no flicking between two alike
  weak: 3,           // a foe nearly down, at most this
  enough: 9,         // friends on it already have it dead: leave it to them
  charging: 6,       // a marksman or a grenadier winding up
  hurtHero: 0.4,     // under this share of your health, whoever is after you is worth twice the `threat`
  lead: 0.85,        // how much of a foe's movement a shot allows for (1 = all of it)

  /* OUT OF A BLAST: a live detonator or a lit saboteur, seen `react` s after it is there (above): run, at `run` × their
     pace, to ground `pad` m clear of it */
  blast: { pad: 0.9, run: 1.35 },
  // a Jedi close enough (m) throws a detonator back instead, at most every `every` s; `dmg` to foes it lands among
  sendBack: { reach: 6.5, every: 9, dmg: 32 },

  /* HURT: under `fallAt` of its health it drops back into cover near you, till it has `until` of it again or `most` s are
     up, and not again for `rest` s */
  fall: { until: 0.6, most: 9, rest: 10, behind: 4.5 },

  /* PICKING EACH OTHER UP: a friend down for `after` s with no foe within `clear` m of him gets the nearest of them within
     `reach` m, one at a time (the ARC trooper's medic goes at once, as ever) */
  pickUp: { after: 3.5, clear: 5, reach: 18, every: 0.5 },

  /* TOO CLOSE: a rifle with a blade coming for it gives ground, `back` m at a time, within `near` m, and
     gives it the butt of the rifle when it arrives (data/allies.js INTERCEPT shove) */
  close: { near: 4.5, back: 4 },

  /* A DETONATOR OF THEIR OWN: into `min` or more of the rank and file standing within `r` m of each other, once in
     `every` s for the whole squad. Your GRENADE order keeps its own clock */
  toss: { min: 3, r: 3.2, near: 6, far: 18, first: 5, every: [18, 25], kit: { blastR: 3.8, fuse: 1.0, dmg: 0, foeDmg: 24, foeKnock: 8 } },

  /* THE BIG ONES: with no trooper left to fight, they give you covering fire on a brute, a sentinel or a duellist, at
     `dmg` of a bolt, and never take the last `keep` of its health. Never a boss, a named foe, or the one you are duelling.
     A Jedi goes in on it: `cut` of a blow, and it turns on them for `hold` s, then not again for `rest` */
  big: { dmg: 0.3, keep: 0.2, cut: 0.25, hold: 5, rest: 7 },

  // a rifle shoots over anything lower than this (m)
  over: 1.25,
  // nobody to shoot from here for this long (s) with a fight on: go and find an angle on the nearest of them
  dry: 1.2,

  /* THE GUARDIAN: `home` of what it catches goes back to whoever fired it, for `dmg` · with you badly hurt it stands
     within `near` m of you · it picks a fight `reach` m further off than its
     role says, and goes `leash` m further from you for somebody with a gun · with nobody else to fight
     for `idle` s it goes `far` m further still, for a lone gunman at the back */
  guard: { home: 0.6, dmg: 11, speed: 30, near: 7, reach: 4, leash: 5, idle: 3, far: 12 },

  /* THE HUNTER. FLAME: a foe within `range` m in front, once in `every` s: `time` s of it, `dmg` a second in the cone
     (cos > `cone`) · JUMP: up at `vy` m/s off the jetpack, clear of a blast, or to cover more than `over` m of ground */
  flame: { range: 5.2, cone: 0.72, time: 0.7, dmg: 14, every: [9, 14] },
  jump: { vy: 7.6, gravity: 16, over: 7, every: [6, 10] },

  // THE FIRE TEAM: no more than this share of them on the move to a new spot at once
  bound: 0.5,
  sayEvery: 7,       // s between the lines they call out for themselves
};
