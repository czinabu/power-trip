// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TACTICS: how the rank and file fight smarter as a run deepens (feints, held swings, bursts, pincers), squad orders
// from officers, and the grenadier's and lancer's moves.


/* RAMP — every trick below is scaled by how deep you are in the run, so the first waves stay clean and readable and the
   late ones get mean. 0 → `from` of the full chance on the first wave, rising to the full chance by wave `full`
   (campaign: cumulative waves; survival: the survival wave). Difficulty scales it on top. */
export const RAMP = { from: 0.3, full: 9, diff: { padawan: 0.6, knight: 1, master: 1.25 } };

/* TROOPER MELEE — foes without a duel profile (brutes, lancers up close) still mix up their timing:
     hold     chance a wind-up HANGS at the apex for `holdT` extra seconds (the brute's held overhead: parry on reflex
              and you whiff, then eat the maul)
     feint    chance it rears back, checks, and drops the swing to come again fast (a hesitation, not a strike) */
export const TROOP_MELEE = {
  brute:  { hold: 0.45, holdT: [0.35, 0.6], feint: 0.15 },
  lancer: { hold: 0.25, holdT: [0.2, 0.4],  feint: 0.2 },
  feintAt: 0.75,          // a feint breaks off this far into the wind-up...
  feintRest: 0.28,        // ...settles back this long...
  feintWindup: 0.3,       // ...then the real swing winds up this fast
};

/* BLASTER FIRE — a line trooper (blaster, jet trooper) plans each shot as it starts aiming:
     burst    chance the shot is a DOUBLE-TAP: a second bolt `burstGap` seconds behind the first (one reflex block or
              shield tap covers only the first)
     hold     chance it HOLDS its aim a beat longer before firing (punishes deflecting on the wind-up glow) */
export const TROOP_FIRE = { burst: 0.35, burstGap: 0.16, burstSpread: 0.03, hold: 0.3, holdT: [0.3, 0.55] };

/* PINCER — when a second melee foe takes an attack token while another holder is closing from the same side, it swings
   wide to come in from an angle off the first instead of queuing behind it. Under an officer's FLANK order every
   holder does it, wider, so the blows come from your sides. */
export const PINCER = {
  near: 0.9,              // radians: a holder within this bearing of another one is "on the same side"
  arc: 1.25,              // ...and swings out this far around you
  flankArc: 1.9,          // under a FLANK order (sides, almost behind you; rear wind-ups still get the longer tell)
  maxT: 2.6,              // gives up the wide approach after this long and walks straight in
  done: 0.45,             // radians: close enough to the wanted bearing, walk straight in
};

/* OFFICER ORDERS — an officer with you in sight calls an order every `cd` seconds (only one order on the field at a
   time). Its arm goes up and the call shows over its head for `tell` seconds before the order takes effect. */
export const ORDERS = {
  cd: [6, 9],             // between one officer's orders
  firstCd: [2.5, 4],      // before its first
  tell: 0.7,              // arm raised, the call over its head
  sight: 28,              // an officer only calls orders with you this close and in its line of sight
  // VOLLEY — every line trooper within `radius` of the officer and in range of you aims together and fires on one beat
  volley: { radius: 24, max: 6, aim: 1.05, min: 2 },
  // FLANK — for `time` seconds the attack-token holders swing wide around you (PINCER.flankArc)
  flank: { time: 7, min: 2 },
  // an officer's death breaks the line round it (enemies/rout.js). The heavies and the duellists FALTER (no step, no swing)
  falter: { radius: 13, time: 1.3 },
  // ...and the rank and file RUN, `time` seconds, at `run` times their pace, open to a harder blow the whole way. Out of
  // `quitFrom` or more, a share (`quit`, at most `quitMost`) go to their knees and leave the fight, beaten.
  // champion: how far the Warbringer's fall is felt
  rout: { radius: 17, time: [3.6, 5], run: 1.12, quit: 0.34, quitFrom: 3, quitMost: 2, champion: 30 },
};

/* GRENADIER — a thermal detonator lobbed onto your feet. The ring marks the landing as it leaves the hand and fills as
   the fuse burns. Pushed by the Force, a live one flies back the way it came and goes off among the squad. */
export const GRENADE = {
  flight: [0.55, 1.15],   // seconds in the air (longer for a longer throw)
  arc: 6,                 // apex height above the higher end of the throw
  scatter: 0.9,           // landing spread around where you stood
  lead: 0.2,              // seconds of your movement it leads by (a strafing target still has to move out, but it no longer lands in your path)
  foeDmg: 14, foeKnock: 9,      // what a stray one does to the squad (a flinch, not a knockdown)
  pushedDmg: 55, pushedKnock: 20,   // ...and one a Jedi pushed back into them
  pushSpeed: 22,          // a Force-pushed detonator flies back this fast
  slots: 1, slotsLate: 1, // grenadiers winding up a throw at once (was 2 late: two detonators landing together was the worst of it)
  overCover: 2.6,         // a thrower lobs over cover up to this tall (m); past a taller wall it can't see you, so it goes round
  // FAIRNESS — a pack of grenadiers shouldn't bury you in detonators (enemies/director.js rangedSlotFree)
  gap: 2.0, gapLate: 1.5, // seconds after one detonator is thrown at a hero before the next grenadier may start winding up
  maxLive: 2,             // ...and never more than this many live ones burning down around one hero at once
  liveR: 7,               // (what counts as "around you": a landing mark this close)
  edge: 0.5,              // the blast is full strength at its heart, this much at the rim: half out of the ring is half the hurt
  knock: 7, lift: 0,      // the shove a blast gives the hero (was 11 and a 5 m/s pop into the air: a launch, then a mid-air hit)
  rearWindup: 1.35,       // a throw wound up behind the camera takes this much longer, like a swing does
};

/* LANCER LUNGE — from `min`..`max` away, with you in sight and in front of the camera, a lancer can plant and lunge.
   The ground line tracks you through the first `lockAt` of the tell, then LOCKS: move off it. Only `slots` lancers
   lunge at once. A lunge that is parried staggers it; one that misses overshoots into a long recovery. */
export const LUNGE = {
  min: 5, max: 12,
  tell: 0.75, lockAt: 0.7,
  speed: 30, over: 2.5,   // dash speed, and how far past where you stood it carries
  hitR: 1.15,             // you're caught if you're this close to its path
  dmgMul: 1.3,
  cd: [4.5, 7.5], firstCd: [1.5, 3],
  miss: 1.2,              // recovery after a whiffed lunge (the punish window)
  slots: 1,
};

/* THE FIRING LINE — each gunner's own place to shoot from (enemies/firing.js).
     from      × its range: this near, it starts looking for one · `reach` × its range: the furthest it stands off
     fan       radians either side of the middle of the guns: how wide they spread round him · `turns`, `steps` the bearings
               and distances (m) it tries, off where it is now · `room` m of open floor it wants · `apart` m from the next one's
     share     radians of the fan each would like to itself (`crowd`: how much it minds) · `walk` what a metre's walk counts ·
               `round`, `behind` a place round a corner, or behind another foe · `nearCover`, `coverLike` a wall close by is liked
     stay      s before it moves on · `slack` m its sidestep may take it off the place · `again` s between looks
     chest     m over the feet: what stands lower is shot over · `body`, `atHim` a foe this wide is in the way of a shot, except
               this near the hero · `patience` s it waits for the line to clear before it fires all the same
     muzzle    a wall within this share of the way is its own cover: it doesn't fire into it */
export const FIRING = {
  from: 1.5, reach: 0.9, fan: 1.15, turns: [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.5, -1.5], steps: [0, 2, -2],
  room: 1.1, apart: 2.7, share: 0.42, crowd: 12, walk: 0.5, round: 4, behind: 5, nearCover: 2.2, coverLike: 1,
  stay: [5, 9], slack: 1.1, again: 0.5, chest: 1.35, body: 0.42, atHim: 1.2, patience: 1.2, muzzle: 0.3,
};

/* THE COVER FIGHT — the line troops against the ARC TROOPER (enemies/coverfight.js): he fights from cover, so they do.
     minTall    a solid this tall (m) hides a standing foe; `behind` how far behind it the foe tucks in
     search     how far from itself a foe looks for one · `rangeShare` of its range it would like to fight from (never
                nearer than `minDist`) · `spacing` apart from the next foe's spot · `reseat` m the hero moves before it looks again
     hide       s it stays down before it peeks · `peekStep` m out to the side for the shot · `peekMax` s before it gives up
     flankers   at most this many going round him at once (fewer early in a run) · `flankDist` m out to his side ·
                `flankTime` s a flank lasts · `flankGap` s between sending one and the next
     chestTop   a solid this tall over his feet stops a bolt at his chest · `duckAim` m over his feet they aim at him
                ducked behind low cover */
export const COVER_FIGHT = {
  minTall: 1.6, behind: 0.85, search: 12, rangeShare: 0.75, minDist: 6, spacing: 1.8, reseat: 6,
  hide: [1.0, 2.2], peekStep: 1.9, peekMax: 2.6,
  flankers: 2, flankDist: 11, flankTime: 9, flankGap: [3, 5.5],
  chestTop: 1.45, duckAim: 0.75,
  // a mission's named gunman against the trooper (enemies/coverfight.js champRule): see there
  champ: { hitCap: 0.05, hitCapOpen: 0.1, burstCap: 0.11, burstWin: 1.6, headMul: 1.5, sitFor: 4, nade: [7, 10], fuse: 1.2, nadeDmg: 22, nadeR: 3.4 },
};
