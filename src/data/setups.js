// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ARC TROOPER'S SETUPS AND FINISHES, as data (player/trooper/setups.js runs them). His guns, gadgets and squad each
// leave a foe open in their own way; this is what the next move does with it. Edit freely.
//
// `share` is a part of the foe's full health added to a hit, so these are worth most on the tough ones: a line trooper is
// dead before he can be set up. `most` caps that part.

export const SETUPS = {
  // THE FEAR RING at a foe's feet: it fills as his fire frightens it (shown past `from`). Pinned, it turns into a gold arc
  // round the foe's back and sides: shoot it from inside that arc for the FINISHING HIT
  ring: { from: 0.12, r: 0.95, fear: 0x6ab8ff, open: 0xffd24a, max: 14 },
  // THE FINISHING HIT: his bolt into a pinned foe from its side or back. It rocks, stays open for `openFor` s
  // (data/duel.js DUEL.open), and up to `join` standing clones within `reach` m each put a bolt of `joinDmg` into it.
  // Once every `cd` s a foe
  finish: { dmg: 24, share: 0.12, most: 70, knock: 8, openFor: 0.9, cd: 4, join: 3, reach: 32, joinDmg: 16, delay: 0.1, gap: 0.09, speed: 90, color: 0x6ab8ff },
  // SET OFF: a foe under ion, under a scan or pinned is set up. The rifle bash, or a clone's shot at the foe he ordered
  // them onto, sets it off, each setup its own way. Once every `cd` s a foe, and not within `arm` s of the setup itself
  setOff: {
    cd: 5, arm: 0.35,
    // ION: the charge jumps: `arc` damage to every foe within `r` m
    ion: { word: 'DISCHARGE', color: 0x7fe8ff, time: 6, dmg: 20, share: 0.08, most: 60, r: 5, arc: 26 },
    // SCAN: the weak spot the scan found: one big hit
    scan: { word: 'WEAK SPOT', color: 0xff7a5a, dmg: 34, share: 0.16, most: 110 },
    // PINNED: it breaks: it stumbles, and the foes within `r` m take `panic` of a pin
    pin: { word: 'BROKEN', color: 0xffd24a, dmg: 18, share: 0.06, most: 50, r: 6, panic: 0.6 },
  },
  // LAST MAN STANDING: the last clone falls and he digs in for `time` s: the guns cool `cool` × as fast, suppression's
  // shake is × `shake` and BATTLE RHYTHM doesn't drain. Not again for `cd` s
  lastMan: { time: 10, cd: 40, cool: 1.7, shake: 0.35 },
  // THE BASH's FOLLOW-UP: for `window` s after the stock lands, the trigger is a POINT-BLANK shot into that foe while it
  // is within `reach` m. The shot lands `at` of the way through a `time` s move. Once every `cd` s a foe
  pointBlank: { window: 0.85, reach: 4.2, dmg: 62, knock: 15, time: 0.42, at: 0.32, heat: 0.08, cd: 2.2, color: 0xbfe8ff },
  // THE BASH ON A BRUTE: it breaks off what it was doing for `stun` s, then can't be stopped that way for `cd` s
  brute: { stun: 0.8, cd: 5 },
};
