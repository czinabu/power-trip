// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SQUAD: the friendly strike team (allies/squad.js) and the revive rules (game/revive.js), as data. Edit freely.

/* THE BALANCE IDEA — the squad holds ground, it doesn't win the fight for you.
   1. WHO FIGHTS WHOM. Squadmates only trade fire with the rank and file (FODDER below). Duellists, lancers, sentinels,
      brutes, champions and bosses are yours. Once the last trooper is down the squad lends a small hand on a plain big one
      (never a boss, a champion, or the one you're duelling, and never the last of its health): data/ally-minds.js `big`.
   2. SOFTEN, DON'T STEAL. A squadmate's bolt is weak and slow to come (a trooper takes ~4 of them), so the squad wears
      troopers down and you finish them. Their kills pay half XP and feed no streak, Focus, lifesteal or boon.
   3. SHARED HEAT. Troopers near a squadmate may turn on it instead of you, but never more than `aggroShare` of the
      living fodder at once, so you always have a fight of your own.
   4. MORTAL, NOT DISPOSABLE. A squadmate that drops is DOWN, not dead: it gets up on its own after `downTime`, or you
      stand by it and get it up in `reviveTime`. A wave cleared gets everyone up.
   5. ONE SECOND CHANCE. With a squadmate standing, a killing blow drops you instead of ending the run, and the nearest
      squadmate runs to you to get you up. That's `revives` per wave (or per mission objective); spend it and the next
      killing blow is final. Bleed out before anyone reaches you and it's over too. */

export const FODDER = { grunt: 1, blaster: 1, flyer: 1, sniper: 1, officer: 1, grenadier: 1, bomber: 1 };

export const SQUAD = {
  max: 4,                       // squadmates at once
  // stats per role: hp, run speed, bolt damage, reach (m), seconds between shots [min, max], aim scatter (rad),
  // a burst of `burst` bolts `burstGap` apart (the heavy gunner), bolt speed
  roles: {
    rifle: { hp: 110, speed: 6.0, dmg: 9, range: 20, every: [1.5, 2.3], spread: 0.045, burst: 1, burstGap: 0, boltSpeed: 30 },
    heavy: { hp: 150, speed: 5.3, dmg: 5, range: 17, every: [2.8, 3.6], spread: 0.07, burst: 3, burstGap: 0.13, boltSpeed: 28 },
    /* the ARC trooper's SPECIALISTS. MEDIC: patches the hero and the squad within `healR` (`heal` hp a second,
       once clear of a hit for `healDelay` s) and runs to get a downed squadmate up on its own. SCOUT: a long rifle that
       picks off the far line first (`far`) */
    medic: { hp: 100, speed: 6.2, dmg: 6, range: 16, every: [1.8, 2.6], spread: 0.05, burst: 1, burstGap: 0, boltSpeed: 30, heal: 4, healR: 7, healDelay: 2 },
    scout: { hp: 90, speed: 6.4, dmg: 20, range: 32, every: [2.6, 3.4], spread: 0.012, burst: 1, burstGap: 0, boltSpeed: 46, far: true },
    /* a JEDI fighting beside the squad (a story's guest: the ARC trooper's Hoth). MELEE: no bolts; it runs at the rank
       and file within `range` of where it stands (on a follow order, never past `leash` m from the hero) and cuts them
       down with a saber at `reach`, a cut every `every` s (a wind-up of `windup` s first). DEFLECT: that share of the
       bolts and blows that reach it are turned on the blade */
    jedi:  { hp: 240, speed: 7.4, dmg: 34, range: 13, reach: 2.3, every: [0.8, 1.1], windup: 0.22, leash: 16, melee: true, deflect: 0.6,
             spread: 0, burst: 1, burstGap: 0, boltSpeed: 0 },
    // an old master at your side in a mission built for you alone (Master Vael at the academy): slower blows, nearer to you
    elder: { hp: 240, speed: 6.4, dmg: 18, range: 9, reach: 2.3, every: [1.7, 2.3], windup: 0.22, leash: 11, melee: true, deflect: 0.7,
             spread: 0, burst: 1, burstGap: 0, boltSpeed: 0 },
  },
  // who comes when the hero calls: in this order (looks: enemies/mesh.js MODELS · cloth = the unit markings)
  roster: {
    jedi: [
      // (THE DOORKEEPERS, data/battalion.js: men of half a dozen legions, each still in the paint of his own, and the one yellow line)
      { name: 'HINGE',    role: 'rifle', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x4f7a4a, door: true },
      { name: 'WICK',     role: 'rifle', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0xa8482e, door: true },
      { name: 'DEADBOLT', role: 'heavy', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x46587c, scale: 1.06, door: true },
      { name: 'TRANSOM',  role: 'rifle', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x7c4f86, door: true },
    ],
    mando: [
      { name: 'KORA',  role: 'rifle', model: 'mandalorian', color: 0x5f7a8c, eye: 0xffa040, cloth: 0x7a2a22 },
      { name: 'TEV',   role: 'rifle', model: 'mandalorian', color: 0x7c6a4e, eye: 0xffa040, cloth: 0x2f4a3a },
      { name: 'BRUN',  role: 'heavy', model: 'mandalorian', color: 0x8c8f94, eye: 0xffa040, cloth: 0x3a2a4a, scale: 1.06 },
      { name: 'ARLA',  role: 'rifle', model: 'mandalorian', color: 0x4e6e5a, eye: 0xffa040, cloth: 0x6a5a2a },
    ],
    // the clone trooper's own fire team, in the legion's blue: the trooper's band of deserters
    // Specialists: HAMMER's rotary PINS whatever it hits (as SUPPRESS does), PATCH the medic comes with the FIELD MEDIC
    // pick (`need`), TALLY is the scout. `tag` is the mark by the name in the squad panel
    trooper: [
      { name: 'SGT. VANT', role: 'rifle', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f7fd6 },
      { name: 'BRISK',   role: 'rifle', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f7fd6 },
      { name: 'HAMMER', role: 'heavy', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f7fd6, scale: 1.06, pins: true, tag: '▮' },
      { name: 'PATCH',  role: 'medic', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0xc8402e, need: 'medic', tag: '✚' },
      { name: 'TALLY',   role: 'scout', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f7fd6, tag: '⌖' },
    ],
  },
  dmg: { padawan: 1.25, knight: 1, master: 0.8 },   // squad bolt damage by difficulty
  takeDmg: 0.8,              // how hard foes hit a squadmate, against how they hit you
  regen: 5, regenDelay: 5,   // hp a second, once it's gone this long without a hit
  killXp: 0.5,               // share of a kill's XP when a squadmate lands the last blow
  aggroShare: 0.65,          // most of the living fodder that may be on the squad at once
  aggroBy: 1.5,              // a trooper turns on a squadmate only when it's this much closer than you (m)
  aggroReach: 10,            // ...and only if the squadmate is within its weapon's range plus this (m)
  avengeFor: 4,              // a trooper hit by a squadmate's bolt wants that squadmate for this long (s), nearer or not
  focusFor: 4,               // the squad prefers the trooper you last hit, for this long (s)
  // FOLLOW: each squadmate's spot around you (right, forward), in metres, by its place in the squad. Out to the
  // flanks, not behind you: behind you is where the camera is
  slots: [[-3.4, 0.6], [3.4, 0.6], [-5.8, -1.2], [5.8, -1.2]],
  holdSlots: [[-1.8, 0.4], [1.8, 0.4], [-0.9, -1.6], [0.9, -1.6]],
  leash: 3.0,                // further than this from its spot and it moves
  // FOLLOWING (allies/squad.js): in its spot a squadmate walks at your pace; up to `pace` × your speed to close a gap,
  // and up to `catchUp` more (a share) the further back it is, never past `paceMax` × its own run (a Jedi's dash outruns them). The formation turns with your view only past `turnStill`
  // (standing) or `turnMove` (on the move) radians, and two squadmates swap spots only when that saves `reslot` m² of walking
  pace: 1.15, catchUp: 0.35, paceMax: 1.9, turnStill: 1.1, turnMove: 0.6, reslot: 4,
  // FIRING POSITION: a follower with no shot from its spot looks this often (s) for one within `search` m of the spot and
  // `leash` m of you, and holds it `hold` s, or until you've moved `leaderMoved` m on
  firing: { every: 0.6, search: 6, leash: 10, hold: 4, leaderMoved: 5 },
  // eyes on a foe while moving: sidesteps at `side`, backpedals at `back` of the run; further than `runAfter` m to go,
  // it turns and runs there instead
  backpedal: { side: 0.8, back: 0.6, runAfter: 7 },
  aimLine: { len: 24, half: 1.2 },   // the strip ahead of you, along your view, a squadmate's spot moves out of (m)
  stepUp: 0.7,               // the tallest top a squadmate steps up onto (the nav grid walks them over low crates)
  tightSlots: [[-1.7, 0.2], [1.7, 0.2], [-2.6, -1.4], [2.6, -1.4]],   // STACK UP: the same spots, pulled in close
  holdReach: 32,             // how far ahead H can point the hold spot (m)
  moveSpread: { wide: 1, tight: 0.45 },     // MOVE THERE: how far apart they stand round the point (× holdSlots), by formation
  downTime: { padawan: 9, knight: 13, master: 18 },   // a downed squadmate gets up on its own after this
  getUpHp: 0.5,              // ...with this share of its health
};

/* INTERCEPTING RUSHERS (allies/squad.js updateIntercept): a plain melee trooper (or a saboteur) running at the ARC
   trooper is called out ("RUSHER!") and a squadmate steps into its path to take it: the rusher turns on that squadmate
   (a saboteur can't be turned, so it's shot first and shoved back before it can light its fuse), the squadmate shoots it
   first and shoves it back with a rifle butt (a short stagger) when it arrives. The hero's own rifle bash stays his. One squadmate per rusher, one rusher per
   squadmate, only on a follow order (HOLD / MOVE / COVER stand), never in a boss duel, never the medic */
export const INTERCEPT = {
  heroes: { trooper: true },  // whose squads do it (by G.hero)
  types: { grunt: 1, bomber: 1 },   // the rushers
  watch: 15,                  // a rusher this close to the hero, running at him, is called out (m)
  min: 3.2,                   // ...but one already on top of him is the hero's (m)
  reach: 14,                  // the squadmate must be within this of the spot it'd meet the rusher at (m)
  guard: 5,                   // that spot: this far out from the hero along the rusher's line (m)
  every: 0.25,                // how often the squad looks for a rusher (s)
  hold: 4,                    // a squadmate keeps a rusher this long before it's looked at again (s)
  shove: 2.3,                 // the rifle butt lands within this of the rusher (m)
  shoveCd: 3.5,               // ...and a squadmate shoves again no sooner than this (s)
  stagger: 0.8,               // how long a shoved rusher reels (s; a parried foe's is 1.3)
  sayEvery: 6,                // the callout, at most this often (s)
};

/* THE DUEL IS YOURS (allies/squad.js, THE DUEL RING): while the hero fights a boss (the level's boss, a story's named
   champion, survival's warbringer) and stands within `start` m of it, a squad on ON ME stops following. It spreads to a
   ring round the duel, out on its flanks and well off the lane between the two of you, and fights only the troops that
   come in, the ones nearest the duel first, stepping out of the ring (no further than `leash`) to get a shot. Nobody
   stands in the lane or close round the boss, the boss can't be marked, and once it falls (or you walk off past
   `start` + `stop`) they form up on you again. Other orders (HOLD, MOVE, COVER) still stand, kept out of the lane */
// (SQUAD.sent, below: how the squad of a Jedi or a Mandalorian holds a place on its own)
SQUAD.sent = { men: 2, reach: 36 };   // who steps onto a post, a line lock or a pushed row nobody is on, and how far (m) it can be from you
export const DUEL_RING = {
  heroes: { jedi: true },     // whose squads do it (by G.hero)
  start: 30, stop: 12,        // the duel is on within `start` m of the boss, and off again past `start` + `stop`
  radius: 11,                 // the ring's least radius, round the middle of the duel (m)
  margin: 5,                  // ...and at least this far past half the distance between you and the boss
  arc: [1.15, 2.05],          // each side's spots, spread across these bearings from the duel's line (rad, 0 = at the boss)
  turn: 1.4,                  // how quickly the ring turns after the duel's line as you circle (easing rate)
  clear: 3.6,                 // the lane between hero and boss nobody stands in (half its width, m)
  foeClear: 6,                // ...and the room left round the boss
  push: 5,                    // how hard a squadmate caught in the lane steps out of it
  near: 6,                    // a trooper inside the ring jumps the target queue by this much (m of distance)
  engage: 26,                 // a trooper this close to the duel's middle is worth stepping out to shoot (m)
  leash: 9,                   // ...but no further than this from its ring spot
};

// THE MARSHAL: the trooper story's rival, a clone commander in black-and-gold purge armour (enemies/mesh.js marshal).
// Dress the officer type in it ({ ...ENEMY_TYPES.officer, ...MARSHAL }); only the look changes, the officer's numbers stay
export const MARSHAL = { model: 'marshal', color: 0x1f2026, eye: 0xff3a2a, cloth: 0xc9a040 };
// ...and the armour he wore until the night of the order, when he was only your brother (data/midnight.js); that night his visor went red
// the Captain, at your back in the last fight of the ARC trooper's story (game/lift-door.js). own: the last order doesn't take him (boss/marshal-order.js)
export const CAPTAIN = { name: 'THE CAPTAIN', role: 'rifle', model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x7a6a3a, variant: 4, own: true };
export const BROTHER = { model: 'marshal', color: 0xe4e2da, eye: 0x5ab8ff, cloth: 0xc9a040 }, TAKEN = { ...BROTHER, eye: 0xff3a2a };

/* ORDERS — tap H for the smart order (on a trooper: attack it · on open ground: move there · away from you: on me);
   hold H for the command wheel (allies/wheel.js): the world slows, point at an order and let go. While the wheel is open,
   1-4 (the D-pad on a pad) picks one squadmate instead of the whole squad. `at` is the wheel's clock position. */
export const ORDERS = [
  { id: 'follow',    name: 'ON ME',          note: 'Form up on you',                              icon: '◎' },
  { id: 'move',      name: 'MOVE THERE',     note: 'Go to the crosshair and hold it',             icon: '➤' },
  { id: 'attack',    name: 'ATTACK TARGET',  note: 'Everyone fires on the foe under the crosshair', icon: '✛' },
  { id: 'grenade',   name: 'GRENADE',        note: 'A detonator onto the crosshair',              icon: '✸' },
  { id: 'revive',    name: 'GET THEM UP',    note: 'The nearest squadmate revives a downed one',  icon: '✚' },
  { id: 'formation', name: 'SPREAD / STACK', note: 'Wide formation, or tight on you',             icon: '⇔' },
  { id: 'cover',     name: 'TAKE COVER',     note: 'Behind the nearest wall: hit less, fire slower', icon: '▙' },
  { id: 'hold',      name: 'HOLD HERE',      note: 'Stop where they stand',                       icon: '■' },
  { id: 'stance',    name: 'ENGAGE / FOLLOW', note: 'FREE ENGAGE: in a fight they take cover and flank, then regroup · FOLLOW ME: they hold the formation', icon: '◇' },
];
// the ARC trooper's wheel: SUPPRESS takes SPREAD / STACK's place (the trooper's squad stays spread)
export const SUPPRESS_ORDER = { id: 'suppress', name: 'SUPPRESS', note: 'Pin the foes round the crosshair: they slow and hold their fire', icon: '≋' };
// (and his ATTACK is the flank: data/trooper.js command.flank)
const FLANK_ORDER = { ...ORDERS.find(o => o.id === 'attack'), note: 'Two flank it, it turns on them, and its back is yours' };
export const TROOPER_ORDERS = ORDERS.map(o => o.id === 'formation' ? SUPPRESS_ORDER : o.id === 'attack' ? FLANK_ORDER : o);
export const ordersFor = (trooper) => trooper ? TROOPER_ORDERS : ORDERS;
export const COMMAND = {
  tapTime: 0.22,             // H held longer than this (real seconds) opens the wheel
  slowmo: 0.3,               // the world's speed while the wheel is open (your own; a co-op partner plays on)
  markElites: true,          // ATTACK TARGET on a duellist or brute: the squad chips at it (bosses stay yours)
  markEliteDmg: 0.35,        // ...at this share of their bolt damage
  markFor: 12,               // an attack order lasts this long, or until the target falls (s)
  markChase: 0.8,            // out of reach or sight of the mark: close to this share of their range
  grenadeCd: 20,             // GRENADE cooldown (s), shared by the squad
  grenadeReach: 24,          // the furthest a squadmate throws (m)
  grenade: { blastR: 4.2, fuse: 1.0, dmg: 0 },   // the throw (enemies/grenades.js; friendly: foes only)
  coverTake: 0.5,            // TAKE COVER: share of damage a squadmate in cover takes
  coverFire: 1.35,           // ...and its time between shots, stretched
  coverSearch: 9,            // how far from where it stands it looks for cover (m)
  coverEvery: 2.5,           // it checks its cover still covers this often, as the fight moves (s): if so it stays put
  coverNear: 12,             // cover further than this from you counts against a spot (m)
  coverShot: 3,              // ...and a spot with a foe in sight from it counts for it (m of walking it's worth)
};

/* FREE ENGAGE (allies/squad.js, the squad's stance; J or the wheel toggles it, FOLLOW ME is the other): on ON ME, once
   the rank and file are on the attack within `aggro` m of the hero, each rifle leaves the formation for a fighting spot
   of its own: out on a flank of the hero's line to the fight (`angles` rad round the foes, by formation slot, `dist` m
   off them), hard by cover that faces the foes when there is some there, and with a shot. Never further than `leash` m
   from the hero (past `snap` m they drop it and come), a spot kept at least `hold` s and looked at again every `every` s
   (sooner if the fight moves `moved` m or the shot is gone). Calm for `calm` s, they regroup on the hero. In cover there
   they take `coverTake` of the harm (TAKE COVER's own trade: no slower fire, a lighter shield) */
export const ENGAGE = {
  aggro: 30, angles: [0.85, 0.85, 1.3, 1.3], dist: [9, 15], search: 6, leash: 20, snap: 30,
  hold: 2.5, every: 0.9, moved: 6, calm: 2.2, coverBonus: 4, noShot: 8, coverTake: 0.7,
};

// the revive rules (game/revive.js): who can be downed instead of dying, and how getting up works
export const REVIVE = {
  radius: 2.4,               // how close a reviver must stand
  ally: { time: 1.4 },       // the hero getting a squadmate up
  hero: { time: 3.0, bleed: 12, hp: 0.35, guard: 1.5,   // a squadmate getting the hero up: channel, bleed-out, hp, i-frames after
          revives: { padawan: 2, knight: 1, master: 1 } },   // per wave / mission objective
  hitSlow: 0.6,              // a reviver that's hit loses this much progress (s)
};
