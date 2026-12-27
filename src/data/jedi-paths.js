// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S THREE PATHS, as data (game/jedi-path.js keeps them, ui/jedi-path-ui.js shows them). Edit the words and numbers
// freely.
//
// SOFT: nobody picks a path and no path locks anything. The game watches how the Jedi fights and leans them toward one:
//   GUARDIAN   the blade: blocks, parries, cuts, duels, getting friends back up
//   CONSULAR   the Force: casting, ending fights with it, sparing the beaten
//   SENTINEL   both at once: a cut on the heels of a power, a blow from behind or from the air, a perfect dodge, a secret found
// Every deed adds its points to its path. Only the last PATH.keep points are remembered (older ones fade as new ones come),
// so a Jedi who starts to fight another way drifts there over some ten minutes of fighting.
//
// THE GUARDRAIL: a path is a flavour, never a power level. Each has one small perk for leaning and one more for being deep in
// it, about equal, so every saber form works on every path. Duels between players have none. Only real fights move a path:
// training and the sandbox are practice (the rule of rank XP and of light and dark, which is a separate thing).

export const PATH_IDS = ['guardian', 'consular', 'sentinel'];

export const PATH = {
  keep: 600,       // points remembered in all: some ten minutes of fighting
  start: 150,      // points before any path shows
  first: 0.4,      // the share of them a first path needs...
  lead: 0.04,      // ...and how far ahead of the next it must be
  turn: 0.06,      // another path takes over once it is this much ahead (so it never flickers between two)
  deep: 0.54,      // deep in a path at this share of a memory that is `deepAt` full; no longer under `shallow`
  shallow: 0.47,
  deepAt: 400,
};

// what each deed is worth, to which path. gap: s before the same deed counts again (so a volley of bolts is one stand, and
// nothing is worth repeating for its own sake)
export const DEEDS = {
  // the blade
  turned: { path: 'guardian', n: 2, gap: 1.2 },     // a blow blocked or a bolt sent back
  parry:  { path: 'guardian', n: 4, gap: 0.6 },
  cut:    { path: 'guardian', n: 1, gap: 1 },       // a cut that lands
  duel:   { path: 'guardian', n: 8 },               // a guarding duellist beaten
  raised: { path: 'guardian', n: 15 },              // a friend got back on their feet
  // the Force
  cast:   { path: 'consular', n: 4, gap: 0.8 },
  care:   { path: 'consular', n: 6, gap: 0.8 },     // Mend or Barrier
  palm:   { path: 'consular', n: 2, gap: 0.6 },     // a blow of the holstered Force strikes
  ended:  { path: 'consular', n: 3 },               // a foe beaten by a power
  spared: { path: 'consular', n: 15 },
  // the two together, and the way nobody was watching
  woven:  { path: 'sentinel', n: 5, gap: 2 },       // a cut that lands on the heels of a power, a thrown blade, a dive
  unseen: { path: 'sentinel', n: 4, gap: 1.5 },     // a cut from behind, or out of the air
  slip:   { path: 'sentinel', n: 6 },               // a perfect dodge
  secret: { path: 'sentinel', n: 15 },
};
export const WEAVE = 2;   // s after a power in which a cut counts as one with it

// the perks' numbers. `lean` is held for as long as the path is, `deep` comes on top of it
export const PERK = {
  guardian: { parryStam: 6, friends: 0.9, reach: 10 },   // stamina a parry gives back · what friends within `reach` m take
  consular: { cost: 0.95, spareForce: 25, spareHeal: 10 },
  sentinel: { cut: 1.1, slipForce: 8 },
};

// (col: on the profile · dye: the same in cloth, quieter, on the hem)
export const PATHS = {
  guardian: { nm: 'GUARDIAN', title: 'JEDI GUARDIAN', col: 0x3f86e0, dye: 0x24508f,
    line: 'You stand in front.',
    lean: 'Each parry gives you 6 stamina', deep: 'Friends near you take 10% less damage' },
  consular: { nm: 'CONSULAR', title: 'JEDI CONSULAR', col: 0x4fae62, dye: 0x3a7446,
    line: 'You let the Force speak first.',
    lean: 'Force powers cost 5% less', deep: 'Sparing an enemy gives you 25 Force and 10 health' },
  sentinel: { nm: 'SENTINEL', title: 'JEDI SENTINEL', col: 0xe2b437, dye: 0xb0842c,
    line: 'You are never where they look.',
    lean: 'A cut right after a power hits 10% harder', deep: 'A perfect dodge gives you 8 Force' },
};

// what the people around you say once you have a path (game/talk.js, by name as in data/talk.js)
export const PATH_TALK = {
  'MASTER VAEL': {
    guardian: ['You step in front before you think about it. The Order called that a Guardian.'],
    consular: ['You reach out before you reach for your blade. A Consular, then. We had too few.'],
    sentinel: ['I lose sight of you, and then the fight is over. The Sentinels were like that. It worried the Council.'] },
  'GENERAL KAST': {
    guardian: ['My clones form up behind you without being told. They know a Guardian when they see one.'],
    consular: ['Half that fight ended without your blade. I am still working out how.'],
    sentinel: ['Next time, tell me which side you are coming from. My clones nearly shot you.'] },
  'TARN ODO': {
    guardian: ['The younglings all want to hold the door now. That is your doing.'],
    consular: ['A quiet Jedi teaches more than a loud one. The younglings listen to you.'],
    sentinel: ['The younglings have started hiding from me in the rafters. I wonder who they learned it from.'] },
  youngling: {
    guardian: ['When I grow up I am going to stand in front too.'],
    consular: ['Can you teach me the one where nobody gets hurt?'],
    sentinel: ['I saw you on the roof! I did not tell anybody.'] },
};
