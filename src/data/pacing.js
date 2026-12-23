// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PACING: how a fight's reinforcements build, peak and rest (game/pacing.js). They read the fight instead of a clock:
// a hero who clears the field is met sooner, one who is buried is given room, and after a few groups the pressure
// breaks for a real breath. It changes WHEN foes come, never how tough they are, and over a fight no more of them come
// than the objective's own `every` would have sent (plus `borrow`). Edit the numbers freely.

export const PACE = {
  climb: 3,            // groups in a climb: then it peaks
  close: 0.65,         // within a climb the groups come this much closer together than `every` (the rest after it pays that back)
  thin: 0.3,           // the field is nearly clear at this share of the objective's cap (never under one foe)...
  thinRate: 2.8,       // ...and the next group's clock runs this much faster
  busy: 0.7,           // from this share of the cap up, the clock slows to...
  busyRate: 0.45,
  hurt: 0.4,           // a hero who lost this share of their health lately (it is forgotten over `forget` s)...
  hurtRate: 0.5,       // ...slows the clock too
  forget: 9,
  peakAt: 0.9,         // the cap this full is a peak, however few groups it took
  sustain: 4,          // s a peak holds before they stop coming
  ebbTo: 1,            // the rest starts once this few are left standing...
  ebbMax: 14,          // ...or after this long, whoever is left
  breath: [4, 6.5],     // s of rest: the longer the harder it went
  borrow: 1.6,         // groups it may run ahead of the clock (a fast hero's climb)
  finale: 0.8,         // the last stretch of a hold: no more rests, it ends on the climb
};

/* A WAVE'S SURGES (campaign waves and survival, game/flow.js dealSurges). The next surge steps in when the last one is
   thinned to `left` of its number, never sooner than `min` s after it and never later than `max`; the wave's last surge
   waits for `last`, a beat before the biggest push. `tight`: a deep survival wave closes the gaps by this share. */
export const SURGE = { left: 0.5, last: 0.34, min: 1.6, max: 8, lastMax: 10, tight: 0.35 };
