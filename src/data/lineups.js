// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LINE-UPS: the groups the enemy sends, each a question for the player, and which chapter first brings each kind of foe
// (game/lineups.js deals them). A mission's plain reinforcements (grunts and blasters, nothing else) are dealt from
// here instead; a group written with anything else in it is sent as written. Edit freely.

// what a foe weighs in a group, in grunts: a heavier line-up makes the next one wait longer (game/pacing.js), so a
// fight sends as much as it always did, in better company
export const FOE_COST = { grunt: 1, blaster: 1, officer: 1.1, bomber: 1.1, flyer: 1.2, grenadier: 1.3, sniper: 1.4, lancer: 1.5, phalanx: 1.6, duelist: 2, brute: 2.4, acolyte: 2.6 };

export const LINEUPS = [
  { id: 'scope',    foes: { phalanx: 1, sniper: 1 } },             // get round the shield before the shot lands
  { id: 'flush',    foes: { grenadier: 1, grunt: 1, blaster: 1 } },// the detonator moves you, the blade is waiting
  { id: 'orders',   foes: { officer: 1, blaster: 2 } },            // the leader behind the guns, or the guns first
  { id: 'drill',    foes: { officer: 1, grunt: 2 } },              // cut through to the leader and the rest break
  { id: 'pike',     foes: { lancer: 1, grenadier: 1 } },           // standing still is punished twice
  { id: 'wall',     foes: { phalanx: 1, blaster: 2 } },            // a shield with guns behind it
  { id: 'anvil',    foes: { phalanx: 1, lancer: 1 } },             // one holds you, one runs you through
  { id: 'fuse',     foes: { bomber: 1, blaster: 2 } },             // shoot the runner, or be shot while you wait for it
  { id: 'sky',      foes: { flyer: 1, grunt: 2 } },                // look up while you fight
  { id: 'pair',     foes: { flyer: 2 } },                          // two in the air and no blade reaches them
  { id: 'cross',    foes: { sniper: 1, grunt: 2 } },               // stay in the melee's shadow, or go for the rifle
  { id: 'hammer',   foes: { brute: 1, blaster: 1 } },              // a slow swing to read with a gun on you
  { id: 'giant',    foes: { brute: 1, flyer: 1 } },                // the ground or the sky
];
export const LINEUP = {
  over: 1.7,      // a line-up may weigh this much more than the plain group it stands in for
  plainFirst: true // each climb opens with the plain group: the question comes second
};

/* FIRST MEETINGS: on a first run through a story, each chapter may add the foes listed here (by chapter id, in the
   order the run plays them), and nobody turns up before their chapter: a grunt or a blaster stands in. A chapter's second
   newcomer waits for its second objective. The first group a newcomer comes in is a simple one, itself and grunts.
   A chapter not listed adds nobody; from `all` on, everyone is let in. The duellists (acolyte, and a mission's named
   foes) are the story's own and are never held back. NEW GAME+, Act IV and the Missions page hold nobody back. */
export const DEBUTS = {
  jedi:    { archive: ['officer'], refuge: ['lancer', 'grenadier'], lothal: ['phalanx', 'flyer'], hoth: ['sniper', 'brute'], jakku: ['bomber', 'duelist'], all: 'mustafar' },
  mando:   { siege: ['officer'], archive: ['grenadier'], refuge: ['flyer', 'lancer'], lothal: ['sniper', 'phalanx'], hoth: ['brute', 'bomber'], jakku: ['duelist'], all: 'mustafar' },
  trooper: { order: [], siege: ['grenadier'], archive: ['officer'], refuge: ['sniper'], lothal: ['phalanx', 'flyer'], hoth: ['brute', 'lancer'], jakku: ['bomber', 'duelist'], all: 'mustafar' },
};
// who stands in for a foe not met yet
export const STAND_IN = { officer: 'blaster', grenadier: 'blaster', sniper: 'blaster', flyer: 'blaster', lancer: 'grunt', phalanx: 'grunt', brute: 'grunt', bomber: 'grunt', duelist: 'grunt' };
