// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LINE-UPS: the groups the enemy sends, each a question for the player, and which chapter first brings each kind of foe
// (game/lineups.js deals them). A mission's plain reinforcements (grunts and blasters, nothing else) are dealt from
// here instead; a group written with anything else in it is sent as written. Both then lean toward the hero they are
// for (LEAN below). Edit freely.

// what a foe weighs in a group, in grunts: a heavier line-up makes the next one wait longer (game/pacing.js), so a
// fight sends as much as it always did, in better company
export const FOE_COST = { grunt: 1, blaster: 1, officer: 1.1, bomber: 1.1, flyer: 1.2, grenadier: 1.3, sniper: 1.4, lancer: 1.5, phalanx: 1.6, duelist: 2, brute: 2.4, acolyte: 2.6 };

// `not`: a side of LEAN that is never dealt this one (it has too much of what that hero should see less of)
export const LINEUPS = [
  { id: 'scope',    foes: { phalanx: 1, sniper: 1 } },             // get round the shield before the shot lands
  { id: 'flush',    foes: { grenadier: 1, grunt: 1, blaster: 1 } },// the detonator moves you, the blade is waiting
  { id: 'orders',   not: 'blades', foes: { officer: 1, blaster: 2 } },            // the leader behind the guns, or the guns first
  { id: 'drill',    not: 'guns', foes: { officer: 1, grunt: 2 } },              // cut through to the leader and the rest break
  { id: 'pike',     foes: { lancer: 1, grenadier: 1 } },           // standing still is punished twice
  { id: 'wall',     foes: { phalanx: 1, blaster: 2 } },            // a shield with guns behind it
  { id: 'anvil',    not: 'guns', foes: { phalanx: 1, lancer: 1 } },             // one holds you, one runs you through
  { id: 'fuse',     not: 'blades', foes: { bomber: 1, blaster: 2 } },             // shoot the runner, or be shot while you wait for it
  { id: 'sky',      foes: { flyer: 1, grunt: 2 } },                // look up while you fight
  { id: 'pair',     not: 'blades', foes: { flyer: 2 } },                          // two in the air and no blade reaches them
  { id: 'cross',    not: 'guns', foes: { sniper: 1, grunt: 2 } },               // stay in the melee's shadow, or go for the rifle
  { id: 'hammer',   foes: { brute: 1, blaster: 1 } },              // a slow swing to read with a gun on you
  { id: 'giant',    foes: { brute: 1, flyer: 1 } },                // the ground or the sky
];
export const LINEUP = {
  over: 1.7,      // a line-up may weigh this much more than the plain group it stands in for
  plainFirst: true // each climb opens with the plain group: the question comes second
};

/* WHO COMES FOR WHOM: a gunner is sent more guns, a Jedi more blades. It leans what a mission wrote and never
   replaces it: some blades still rush a gunner, and some guns still fire on a Jedi for them to send home. What a group weighs stays
   about the same. Named foes, patrols on a beat, a battle's rows and whatever comes during a named duel are left as written.
   In a story it goes by whose story it is; anywhere else by the heroes in the fight, and a party of both kinds gets no lean.
     share     how many of a type (0..1) are traded for something else, evenly over a fight rather than by dice
     lineups   groups only this side is dealt, besides LINEUPS */
export const LEAN = {
  guns: { heroes: ['mando', 'trooper'],
    share: { grunt: 0.6, duelist: 0.5, acolyte: 0.5 },
    into: { grunt: { blaster: 1 }, duelist: { flyer: 1, blaster: 1 }, acolyte: { grenadier: 1, blaster: 1 } },
    lineups: [
      { id: 'volley',  foes: { blaster: 3 } },                   // three rifles spread wide: move, or be pinned
      { id: 'mortar',  foes: { grenadier: 1, blaster: 2 } },     // the detonator digs you out in front of the rifles
      { id: 'nest',    foes: { sniper: 1, blaster: 2 } },        // the rifles hold you still for the long shot
      { id: 'strafe',  foes: { flyer: 1, blaster: 2 } },         // cover from the ground is none from the air
    ] },
  blades: { heroes: ['jedi'],
    share: { blaster: 0.35 },
    into: { blaster: { grunt: 1 } },
    steel: 0.65,   // the share of the guns left that are traded too while the Jedi has only a vibrosword
    /* a duellist for two grunts: `pairs` how many of the pairs · `acolyte` the share of them with a saber, the rest have a staff ·
       most: duellists within `near` m of a hero, by difficulty, before a pair of grunts stays a pair (two trade turns, data/enemies.js ENGAGE.trade; a third is a different fight) ·
       a side with a way of its own (data/factions.js `way`) sends a pike instead: its group moves wait for a duel to end, and with a duellist
       always about nobody would ever see them */
    duel: { pairs: 0.7, acolyte: 0.4, near: 26, most: { padawan: 1, knight: 2, master: 2 } },
    lineups: [
      { id: 'second',  foes: { duelist: 1, grunt: 1 } },         // a real guard, and a trooper to punish staring at it
      { id: 'staff',   foes: { duelist: 1, blaster: 1 } },       // duel with a bolt to send home
      { id: 'pupil',   foes: { acolyte: 1 } },                   // one blade, and nobody else
      { id: 'twins',   foes: { duelist: 2 } },                   // they trade turns: read whose it is
    ] },
};

/* FIRST MEETINGS: on a first run through a story, each chapter may add the foes listed here (by chapter id, in the
   order the run plays them), and nobody turns up before their chapter: a grunt or a blaster stands in. A chapter's second
   newcomer waits for its second objective. The first group a newcomer comes in is a simple one, itself and grunts.
   A chapter not listed adds nobody; from `all` on, everyone is let in. The duellists (acolyte, and a mission's named
   foes) are the story's own and are never held back. NEW GAME+, Act IV and the Missions page hold nobody back. */
export const DEBUTS = {
  jedi:    { archive: ['duelist', 'officer'], refuge: ['lancer', 'grenadier'], lothal: ['phalanx', 'flyer'], hoth: ['sniper', 'brute'], jakku: ['bomber'], all: 'mustafar' },
  mando:   { siege: ['officer'], archive: ['grenadier'], refuge: ['flyer', 'sniper'], lothal: ['lancer', 'phalanx'], hoth: ['brute', 'bomber'], jakku: ['duelist'], all: 'mustafar' },
  trooper: { order: [], siege: ['grenadier'], archive: ['officer'], refuge: ['sniper'], lothal: ['phalanx', 'flyer'], hoth: ['brute', 'lancer'], jakku: ['bomber', 'duelist'], all: 'mustafar' },
};
// who stands in for a foe not met yet
export const STAND_IN = { officer: 'blaster', grenadier: 'blaster', sniper: 'blaster', flyer: 'blaster', lancer: 'grunt', phalanx: 'grunt', brute: 'grunt', bomber: 'grunt', duelist: 'grunt' };
