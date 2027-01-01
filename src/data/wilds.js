// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WILDS: which beasts live on which map, and when they turn up (game/wilds.js runs it, data/beasts.js is the beasts
   themselves). By the map's layout, so every mode that builds the map has them: story missions, side missions, contracts,
   campaign waves and survival. The sandbox and the battle simulator send only what you call in; training, duels and the hubs
   have none.

     coat    how they're coloured there (data/beasts.js coats)
     stays   on the map from the start, off by itself on open ground near where the fighting will be: something to steer clear
             of, or to bring the enemy to
     comes   a pack that hears a fight and comes to it, `n` of them
     rim     the map is walled in: they come down off the wall from this height (m), and go back up it
     waves   only in survival, from this wave on */
export const WILDS = {
  grassland: { stays: 'greathorn', comes: 'hound', n: 4 },
  icefront:  { coat: 'snow', stays: 'longarm', comes: 'hound', n: 4 },
  graveyard: { coat: 'sand', stays: 'greathorn', comes: 'hound', n: 4 },
  holdfast:  { stays: 'greathorn', comes: 'hound', n: 3 },
  jungle:    { coat: 'dark', stays: 'longarm', comes: 'hound', n: 3 },
  outpost:   { coat: 'sand', comes: 'hound', n: 3 },
  canyon:    { coat: 'sand', comes: 'hound', n: 4, rim: 5 },
  warcamp:   { coat: 'dark', comes: 'hound', n: 4, rim: 2.8 },
  plains:    { coat: 'dark', comes: 'hound', n: 3 },
  temple:    { coat: 'dark', comes: 'hound', n: 3, waves: 4 },
};
/* a mission that wants the map to itself, or part of it: false, or what is different there */
export const WILD_MISSIONS = {
  order66: false,                 // (that night is about one thing)
  strike: { stays: null },        // (two armies in rows: the pack is enough)
  icefront: { stays: null },      // (…and here)
  whitefield: false,              // (an army's width of open snow, and people crossing it)
  'keeper': false,
  'empires-count': false, 'night-vael-came': false, 'thirtieth-night': false, 'whoever-stays': false, 'knight-stays': false, 'knight-ships': false, 'knight-nights': false, 'knight-middle': false, 'knight-chair': false, 'knight-hall': false, 'knight-steps': false, 'black-ships': false, 'twenty-seven-nights': false, 'middle-road': false, 'empty-chair': false, 'lamp-citadel': false, 'lamp-road': false, 'open-door-six': false, 'jedha-six': false, 'spearhead-six': false, 'chains-six': false, 'throne-six': false, 'thirty-nights': false, 'other-side': false,
  'quiet-house': false,           // (nothing has come back to that village yet)
};
/* THE OPEN ZONES: by zone, then by district. `den` sits somewhere in the district; `comes` hears a fight there */
export const WILD_ZONES = {
  thane: { coat: 'dark', forest: { comes: 'hound', n: 3 }, glade: { den: 'greathorn' }, roots: { comes: 'hound', n: 3, den: 'longarm' } },
  jedha: { coat: 'sand', workings: { comes: 'hound', n: 3 }, shrines: { comes: 'hound', n: 3 }, silent: { comes: 'hound', n: 3 } },
  ruins: { coat: 'dark', barrows: { comes: 'hound', n: 3, den: 'longarm' }, mere: { comes: 'hound', n: 3, den: 'greathorn' }, scar: { comes: 'hound', n: 4, den: 'longarm' }, masks: { comes: 'hound', n: 3 } },
};

export const WILD_WHEN = {
  live: 3,              // this many of the enemy on their feet near a hero is a fight
  near: 46,             // ...this near (m)
  first: [20, 34],      // seconds of fighting before the first pack hears it
  next: [70, 105],      // ...and before another does
  most: 2,              // packs in one mission or chapter (survival and the zones: as many as there's fighting for)
  crowd: 14,            // no pack while this many of them are up round the heroes already
  waves: 2,             // survival: a pack every so many waves at most, and something new on the map as often
  party: 1,             // a hound more for each hero past the first, up to this many
  far: 22,              // a pack never starts nearer a hero than this
  warn: 1.6,            // seconds from the howl to the first of them, over the edge
  quiet: 7,             // the fight this long over (s), what came goes home
  stays: [15, 30],      // how far off the mission's own places the one that stays likes to be (m)
  clear: 20,            // ...and off where the heroes start
  zone: { from: 24, to: 36, rest: 150, den: [38, 56], denRest: 200, letGo: 84 },   // the zones: where a pack comes in, how long before the next, how far off a den is found and forgotten
};
