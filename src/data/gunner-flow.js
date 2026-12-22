// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GUNNERS' FLOW METERS, as data: the Mandalorian's HUNTER'S EYE and the ARC trooper's BATTLE RHYTHM. Their answer to
// the Jedi's Focus (player/jedi/focus.js), built on what each hero is good at rather than copied from it. Edit freely.
// player/gunner-flow.js runs both; the HUD shows them on the meter over vitality (ui/hud.js, #gfmeter).
//
// Each fills 0..100 from the play its hero is meant for, drains out of the fight, and is cut when the hero is caught.
// Tier 1 and 2 are passive edges; tier 3 (a full meter) readies the hero's SIGNATURE MOVE on its own key, which spends it.
//   thresh   the meter value each tier starts at (tier 3 = full)
//   decay    per second lost once out of the fight (no gain for `idle` s) · `ebb` per second lost while the signature waits
//   gain     what each feat adds
//   hurt     the share kept when a hit lands (`hurtCover`: the trooper, hit while in cover)
//   names    the tier names on the meter

/* HUNTER'S EYE — the Mandalorian: precision and style. Headshots, ricochets, kills on the wing and the vibroblade. */
export const HUNT = {
  thresh: [34, 67, 100], decay: 9, ebb: 2.5, idle: 2.2,
  // (melee: a string's last blow · catch: the grapple lands · opening: a boss's move cut short · combo: one gadget setting
  // up another, player/mando/pairings.js · dive: a dive kick at speed)
  gain: { head: 9, ricochet: 14, airKill: 12, kill: 3, takedown: 14, headKill: 6, melee: 8, catch: 8, opening: 16, combo: 18, dive: 12 },
  // VARIETY: the same feat again within `window` s of the last pays less each time; any other feat starts it fresh.
  // (`plain`: these neither wear out nor freshen the rest)
  repeat: { window: 6, mul: [1, 0.75, 0.55, 0.4], plain: { kill: 1, headKill: 1 } },
  hurt: 0.6,
  names: ['', 'STEADY', 'ON THE HUNT', 'DEAD EYE'],
  steady: 0.7,      // tier 1+: the reticle's bloom and the blasters' cone × this
  jetRegen: 1.45,   // tier 2+: the jetpack's fuel comes back × this
  /* DEAD EYE (the signature, T · pad LB + R3), a FINISHER: the world drops into slow motion, he tags up to `max` heads nearest the
     reticle (on screen, in `range` m, in clear sight) and puts one bolt through each, `gap` s of game time apart.
     It drops the rank and file outright; with bolts to spare,
     the big ones among them (heavies, duellists, a boss) take up to `per` each. dmg is each bolt's damage before the
     headshot multiplier; speed its bolt speed. `slow` / `hold` the slow motion
     (solo only: a co-op world can't slow for one hero). `cone` how far off the reticle (screen units, 0..1) a head may be. */
  deadEye: { max: 6, per: 4, range: 46, cone: 0.55, gap: 0.07, delay: 0.08, dmg: 48, speed: 140, slow: 0.25, hold: 0.55, color: 0xffc46a },
};

/* BATTLE RHYTHM — the ARC trooper: position and teamwork. Perfect vents, pins, flanks, the squad's kills and moving
   cover to cover under fire. A hit in the open sets it back further than one taken in cover. Tuned to fill about once in a
   good half-minute fight. Each step shows on him (the lamps on his pack: player/trooper/rhythm-lamps.js) and a squadmate
   calls it (`calls`). */
export const RHYTHM = {
  thresh: [34, 67, 100], decay: 5, ebb: 2, idle: 4,
  gain: { vent: 16, pin: 9, flank: 5, flankKill: 13, coverKill: 8, kill: 5, squadKill: 6, coverMove: 12 },
  hurt: 0.75, hurtCover: 0.94,
  names: ['', 'STEADY', 'IN STEP', 'COORDINATED FIRE'],
  calls: [[], ['WE\'VE GOT THE RHYTHM!', 'STEADY, KEEP IT UP!'], ['RIGHT WITH YOU, SIR!', 'IN STEP, SIR!'], ['ON YOUR CALL, SIR!', 'ALL GUNS READY, SIR!']],
  callGap: 9,   // s between those calls (the last always comes)
  coverMove: 3.0,   // a dash to new cover counts as cover-to-cover if he left the last one this recently (s)...
  coverSupp: 0.3,   // ...or if he gets into cover while at least this suppressed
  flankDot: 0.25,   // a shot counts as a FLANK when it strikes the foe from its side or back (its facing · the shot's way > this)
  steady: 0.5,      // tier 1+: the shake suppression puts in his aim × this
  cpGain: 1.5,      // tier 2+: command points come in × this
  /* COORDINATED FIRE (the signature, Y · pad LB + L3): the foe nearest the reticle is marked and every standing
     squadmate in `reach` m puts a heavy bolt into it on his call, `gap` s apart. dmg is each bolt's (elites and heavies
     take it too). `slow` / `hold` as Dead Eye's (solo only). `cone` as Dead Eye's. */
  volley: { reach: 45, range: 60, cone: 0.6, gap: 0.06, delay: 0.12, dmg: 42, speed: 90, slow: 0.4, hold: 0.45, color: 0x6ab8ff },
};
