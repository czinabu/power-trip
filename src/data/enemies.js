// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ENEMY_TYPES: stats for every regular enemy.

import { BEAST_TYPES } from './beasts.js';


/* TIERS (the grounded pass): the rank and file — purge troopers, stormtroopers, jet troopers, officers — are FODDER: a
   clean cut or two drops them and they barely guard, so the early waves teach timing without a wall of health. The
   duellists (staff magnaguards, Sith acolytes), lancers, sentinels and brutes are the FIGHTS: each has its own guard,
   posture, BREATH and counters (data/duel.js), so it takes reading and footwork, not mashing. Neither outruns the
   other cheaply: troopers run a touch slower than your run, duellists a touch faster (sprinting clear costs stamina).

   ENEMY TYPES — edit stats/behavior here; add new types and reference them in LEVELS.
   Looks: model picks the trooper design in enemies/mesh.js (purge, storm, heavy, magna, jet, riot, b1, scout);
   color is the armour, eye the glows, cloth any cape / poncho / kama. Looks never change gameplay. */
export const ENEMY_TYPES = {
  ...BEAST_TYPES,   // the wild animals (data/beasts.js): on nobody's side, and counted as nobody's
  grunt:   { hp: 44,  speed: 6.2, dmg: 12, range: 2.7,  windup: 0.44, recover: 0.55, swing: 0.16,
             scale: 1.0, color: 0x8a93a6, eye: 0xff3030, model: 'purge', ranged: false, weapon: 'sword', score: 1 },
  blaster: { hp: 34,  speed: 5.0, dmg: 11, range: 14,   windup: 0.66, recover: 1.1,
             scale: 0.95, color: 0x6a7790, eye: 0xff7030, model: 'storm', ranged: true, boltSpeed: 21, score: 1 },
  brute:   { hp: 205, speed: 4.0, dmg: 27, range: 3.3,  windup: 0.8,  recover: 0.85, swing: 0.24,
             scale: 1.55, color: 0x55404a, eye: 0xff2060, model: 'heavy', ranged: false, weapon: 'maul', heavy: true, score: 3 },
  // staff duelist — telegraphed melee meant to be PARRIED (click RMB as the staff falls)
  // (DUELLIST HEIGHT: the hero's rig stands at 1.18x, crown ~2.78 m; the magnaguard and acolyte models are ~2.3 units
  // tall, so at 1.2 they look you in the eye, give or take enemies/mesh.js's per-unit variation. A named champion's own
  // scale in data/missions.js multiplies this, so a boss duellist stands a little over you, not a head over you)
  duelist: { hp: 98,  speed: 6.0, dmg: 18, range: 3.2,  windup: 0.54, recover: 0.7,  swing: 0.18,
             scale: 1.2, color: 0x6f5a3a, eye: 0xffd24a, model: 'magna', cloth: 0x2b2420, ranged: false, weapon: 'staff', staff: true, score: 2 },
  // SITH ACOLYTE — a saber duellist (see data/duel.js): holds a guard, feints, strings cuts, binds blades in a lock,
  // and bats blaster fire back. A real duel, not a speed bump: read the guard, break it, punish the opening.
  acolyte: { hp: 145, speed: 6.6, dmg: 19, range: 3.0,  windup: 0.5,  recover: 0.6,  swing: 0.15,
             scale: 1.2,  color: 0x2c2a30, eye: 0xff2a36, model: 'acolyte', cloth: 0x1c1416, ranged: false, weapon: 'saber', score: 4 },
  // JET TROOPER — a HOVERING ranged skirmisher. It floats above the fray, matches your altitude (so you can't just
  // fly/hover above it) and rains bolts. Squishy & a priority target: counter it with ranged tools / Force powers /
  // by deflecting its own fire back — the saber can't reach it. Dies by tumbling out of the sky.
  // Knocked down (a Pull, a Push, a slam) it drops, and the crash WRECKS ITS JETPACK: it gets up and fights on foot as a
  // blaster trooper. A blow with blastKnock or more behind it (Repulse 36, the Mando's wrist rocket at any rank, the jet missile 28) blows
  // it out of the sky outright, whatever its health.
  flyer:   { hp: 46,  speed: 7.6, dmg: 10, range: 17,  windup: 0.66, recover: 1.05,
             scale: 0.96, color: 0x55708e, eye: 0x66ccff, model: 'jet', ranged: true, boltSpeed: 25, fly: true, blastKnock: 28, score: 2 },
  // SENTINEL — a riot-shield trooper. Its shield eats FRONTAL damage (a saber carves through it, a gash a cut); you must FLANK it, or break its
  // guard with a finisher / Djem-So heavy / a RIPOSTE. Slow, durable, anchors a line. Shield shatters, then it's open.
  phalanx: { hp: 95,  speed: 4.8, dmg: 16, range: 2.9, windup: 0.6,  recover: 0.72, swing: 0.18,
             scale: 1.14, color: 0x44546e, eye: 0x8fe0ff, model: 'riot', cloth: 0x5a5040, ranged: false, weapon: 'sword', shield: true, shieldHp: 70, score: 3 },
  // SABOTEUR — a fast kamikaze droid. It rushes, then lights a FUSE (a loud, blinking tell) and DETONATES; it also
  // blows on death. Punishes greed & crowding — kill it at range, PUSH it away, or dash clear of the blast.
  bomber:  { hp: 28,  speed: 9.0, dmg: 36, range: 2.3, scale: 0.84, color: 0x8a6a28, eye: 0xffb020, model: 'b1',
             ranged: false, bomber: true, blastR: 5.2, fuse: 0.85, score: 2 },
  // MARKSMAN — a long-range sniper. It holds the back line and CHARGES a beam (a bright laser-sight tracks you),
  // then fires one hard, fast shot. Break line-of-sight behind cover, dash as it fires, or close the gap to spoil it.
  sniper:  { hp: 40,  speed: 4.0, dmg: 32, range: 32,  windup: 1.5,  recover: 1.7,
             scale: 1.0,  color: 0x3f5640, eye: 0xff2a2a, model: 'scout', cloth: 0x4a5236, ranged: true, boltSpeed: 64, sniper: true, score: 3 },
  // IMPERIAL OFFICER — the squad leader. Hangs back behind the line with a sidearm and calls ORDERS (see data/tactics.js):
  // VOLLEY (every blaster near it aims at once and fires together) and FLANK (the next attackers come in from your
  // sides). Kill it and the troops around it FALTER. Squishy: the priority target in any wave it leads.
  officer: { hp: 60,  speed: 5.0, dmg: 9,  range: 18,  windup: 0.62, recover: 1.3, standoff: 15,
             scale: 1.0,  color: 0x4f5652, eye: 0xffc040, model: 'officer', cloth: 0x2a2e2c, ranged: true, boltSpeed: 22, weapon: 'pistol', officer: true, score: 4 },
  // GRENADIER — lobs THERMAL DETONATORS over cover onto where you stand. A ring marks the landing spot the moment it
  // throws, and fills as the fuse burns: step out of it. Cover doesn't save you; moving does. A Jedi can PUSH a live
  // detonator back into the squad.
  grenadier: { hp: 58, speed: 4.8, dmg: 26, range: 21,  windup: 0.85, recover: 2.6,
             scale: 1.0,  color: 0x6d6a5a, eye: 0xff8a2a, model: 'grenadier', weapon: 'deto', ranged: true, grenade: true, blastR: 3.6, fuse: 1.15, score: 3 },
  // PURGE LANCER — an electro-pike gap-closer. From mid range it plants its feet, marks a LINE on the ground at you and
  // LUNGES down it. The line locks late: sidestep or dash out of it, or parry the point (a held block can't stop it).
  // A lancer that misses overshoots and stands wide open. Close in, it fights like a plain pikeman.
  lancer:  { hp: 88,  speed: 6.0, dmg: 21, range: 3.3,  windup: 0.5,  recover: 0.7,  swing: 0.16,
             scale: 1.04, color: 0x3a3440, eye: 0x7ad8ff, model: 'lancer', cloth: 0x231f28, ranged: false, weapon: 'pike', lancer: true, score: 3 },
};

/* ---------- THE BRUTE'S OTHER WEAPON ----------
   Some brutes carry a great VIBROSWORD in place of the maul (still type 'brute' everywhere: `e.arm` tells them apart).
   The two ask for opposite answers. The maul is one slow overhead: step out to the SIDE of it. The sword sweeps wide and
   flat, sooner and lighter, and often comes back the other way (its cuts: data/duel.js BRUTE_BLADE_PROFILE): a sidestep
   walks into it, so PARRY it or back out of its reach.
     after   the chance the next brute brings the sword, by what the last one brought (so a pair is usually one of each)
     type    laid over ENEMY_TYPES.brute (and over a side's uniform: data/factions.js) */
export const BRUTE_BLADE = {
  after: { maul: 0.6, sword: 0.2 },
  type: { weapon: 'greatsword', dmg: 20, speed: 4.4, range: 3.6, windup: 0.66, recover: 0.8, swing: 0.22 },
};

// the sandbox's and the battle simulator's rows: a row's enemy type and the weapon it asks for (the brute has a row for each)
export const rowType = (id) => id === 'bruteSword' ? 'brute' : id;
export const rowArm = (id) => id === 'bruteSword' ? 'sword' : id === 'brute' ? 'maul' : undefined;

/* ---------- ELITE MODIFIERS — variety on top of the base types ----------
   A rolled-in trait that re-skins an ordinary foe into a threat worth noticing:
   SWIFT close fast, VITAL soak punishment. (There was a third, whose death went off as a blast that floored and
   half killed everyone near: in a group it read as a shockwave out of nowhere, and ended the fight.) Frequency
   ramps with run depth so early waves stay clean and late ones get spicy. */
export const ELITES = {
  swift:    { tint: 0x35e0ff, label: 'SWIFT',    spd: 1.5,  scale: 0.92, hp: 1.0 },
  vital:    { tint: 0x53ff8c, label: 'VITAL',    spd: 0.95, scale: 1.16, hp: 1.9 },
};

/* ---------- ENGAGEMENT — how many foes press the attack at once ----------
   ATTACK TURNS (Arkham / Fallen Order style): melee foes take turns, and never more than TWO swing at you at once
   (and of those, one duellist on Padawan and Knight: `duelSlots` below).
   Only `meleeSlots` of them hold an ATTACK TOKEN and close in to swing. The rest stalk a ring well outside reach,
   circling and squaring up, until a token frees up (a holder swings, is staggered, floored, or dies); then, after a
   short `handoff` beat, the closest one steps in. A crowd becomes a string of duels, so feints, holds and parries
   are the fight. Even a riposte or a feint's follow-up needs a turn. Ranged foes share `rangedSlots` so a firing
   line staggers its shots instead of one wall of bolts. */
export const ENGAGE = {
  meleeSlots: { padawan: 1, knight: 2, master: 2 },   // melee attackers at once, by difficulty (deeper runs don't add more)
  maxSlots: 2,              // hard cap, whatever the mode
  handoff: { padawan: 0.9, knight: 0.55, master: 0.3 },   // after a turn ends, the next foe waits this long (s) to step in
  /* DUELLISTS TAKE TURNS TOO — a saber or staff fighter (an acolyte, a magnaguard, a named champion) is a duel of its own,
     so a pack of them is the fight that overwhelms. At most `duelSlots` of them hold a turn at once (the other slot goes
     to a trooper), and after a duellist's turn ends the next duellist waits `duelHandoff` s (a trooper can still step in).
     Balance: scripted fights (tools/duel-sim) of two Knight acolytes and a magnaguard went from 30% to 83% won. */
  duelSlots: { padawan: 1, knight: 1, master: 2 },
  duelHandoff: { padawan: 1.1, knight: 0.9, master: 0.55 },
  /* TWO AGAINST ONE — exactly two duellists on a hero trade turns (enemies/director.js), and never strike together whatever
     the difficulty. One presses; the other waits close, off to the side, and comes in as the first breaks off.
       near     both within this of the hero (m)
       handoff  s between one's last blow and the other's turn (by difficulty) · open: a foe you opened up keeps its partner
                off for as long as it is open, up to this many s
       again    the chance the same one keeps the turn (never twice running), so the order can't be counted on
       patience s the turn waits for the one it is owed to before the other takes it
       ring     the one waiting holds this far beyond its reach (m; ringPad for a crowd)
       spread   ...this many degrees round from its partner, so both stay in view [least, most] */
  trade: { near: 13, handoff: { padawan: 1, knight: 0.6, master: 0.35 }, open: 1.2, again: 0.22, patience: 0.7, ring: 1.7, spread: [45, 85] },
  /* A NAMED DUEL IS ONE ON ONE — while a champion (a mission's duel foe) is alive and this close to its hero, the troops
     trickling in around it stalk and shoot but never take a melee turn: the squad's to hold off, the blade is yours. */
  championRing: 14,
  lateAt: 8,                // ranged pools below grow from this many cumulative waves on (campaign: Exegol)
  rangedSlots: 2,           // blaster / jet trooper wind-ups at once
  rangedSlotsLate: 3,       // ...from `lateAt` on
  aimGap: { jedi: 0.25, trooper: 0.3, mando: 0.7 }, aimGapLate: 0.7,   // s between one line trooper taking aim at a hero and the next, so shots come one after another (a Mandalorian can't turn bolts away) · × late in the run
  sniperSlots: 1,           // marksmen charging a shot at once (one laser sight to read and dodge)
  sniperSlotsLate: 2,
  tokenHold: 3.2,           // a holder that hasn't swung by now gives the token back (stuck behind cover, kited)
  tokenRest: [0.6, 1.2],    // after swinging, a foe waits this long (s) before it can take a token again
  ringPad: 3.2,             // stalkers hold this far beyond their weapon reach
  stalkSpeed: 0.55,         // fraction of run speed while circling
  rearWindup: 1.35,         // a swing wound up BEHIND the camera takes this much longer (off-screen fairness)
  // a blade after a hero on the run (over `from` m/s, read over `read` s; faster than `jump` is a dash) makes for where he will be
  // up to `ahead` s from now, until it is `near` m off (enemies/intercept.js)
  cutOff: { from: 3, read: 0.25, jump: 16, ahead: 0.9, near: 3 },
  strafe: 0.7,              // ranged ground troopers sidestep this hard between shots
  hitStun: 0.2,             // a saber hit on a light foe that isn't swinging checks its advance this long (s)
  poise: 1.4,               // a saber hit knocks a light foe out of its wind-up at most once per this many seconds
  reach: 1.05,              // a melee blow lands only within this much of the foe's range (after its lunge): back off and it whiffs
  thrustReach: 0.9,         // a duellist's thrust reaches this much further
  /* COMMITTED SWINGS — a plain melee foe (by type), or a duellist's straight cut (by the cut), turns
     with its target through the wind-up at `turn` rad/s, then LOCKS its facing `lock` s before the swing starts
     (× the difficulty's tell, so Padawan locks earlier) and swings where it was aimed: the lunge goes down that line and
     the blow lands only within `arc` degrees either side of it (plus `pad` m of the target's body). A brute's slow
     overhead can be read and stepped out of, even at a walk; a trooper's quick cut misses a hero already running to
     the side (or off the mark within ~0.1 s of the tell), not one who walks or reacts late. A swing dodged this
     way leaves it `whiff` s longer in its recovery, facing where you were. */
  commit: {
    grunt: { lock: 0.26, arc: 30, turn: 7,   whiff: 0.15 },
    brute: { lock: 0.4,  arc: 26, turn: 3.5, whiff: 0.35 },
    bruteBlade: { lock: 0.22, arc: 65, turn: 4.5, whiff: 0.3 },   // (BRUTE_BLADE: the sweep covers its sides, so only distance clears it)
    // a duellist's straight cuts (data/duel.js FOE_CUTS aim); its wide ones follow you. A miss: DUEL.miss
    chop:  { lock: 0.24, arc: 20, turn: 6, whiff: 0 },
    point: { lock: 0.24, arc: 13, turn: 6, whiff: 0 },
    slam:  { lock: 0.32, arc: 22, turn: 5, whiff: 0 },
    pad: 0.4,
  },
};
