// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* RUNNING SOMEBODY DOWN: every number of how a runner runs, is hit and is caught (game/runner.js). The story chases
   (data/missions.js `pursuit`) and the courier of Jedha (game/zone-chase.js) both run on it; a bounty's target has its own
   (data/bounties.js HUNT_TUNE). Metres and seconds.
   The idea: you can't simply outrun it. On its heels it goes flat out, and springs clear when you are almost on it. That
   costs it its WIND. Keep close, or hit it, and it runs out of breath: that is when you have it. */
export const CHASE = {
  /* how fast it goes. A leg's own `pace` says how fast it runs at each distance; its wind caps that when it tires */
  wind: {
    near: 12,            // closer than this and it is running flat out: its wind goes...
    drain: 0.075,        // ...by this much a second (it has 1 in all)
    far: 22, rest: 0.05, // further off than this it gets this much a second back
    slow: 8.7,           // its top speed as its wind gives out (it falls to this from the leg's own pace over the last `tail` of it)
    tail: 0.4,
    blown: { time: 2.8, speed: 5.4, back: 0.6 },   // none left: this long at this speed, and then this much wind back
  },
  spring: { at: 6.5, cost: 0.2, speed: 20, time: 0.45, gap: 2 },   // it leaps clear when you get this close: what it costs, how fast, how long, how soon again
  /* what a hit does. slow: × its speed for `time` · wind: what it costs it · again: s before another one trips it up */
  hit: { slow: 0.45, time: 0.6, wind: 0.07, again: 2.2 },
  heavy: { from: 26, time: 1.0, wind: 0.16 },                    // ...one that hits this hard
  shove: { time: 1.0, wind: 0.14 },                              // a Force push or a shockwave
  pull: { time: 1.2, wind: 0.16, back: 4 },                      // a Force pull: hauled back this far as well
  ally: 0.3,             // × what a squadmate's shots do to it, and they never trip it up: it is yours to catch
  bay: 0.09,             // this share of its health lost since it last ran, and it stops and turns on you
  /* caught: a blade or a fist lands, it is knocked off its feet, or you stay within reach of it for `hold` s */
  arm: 4.4, hold: 0.22,
  open: 0.9,             // s it reels when your blow is what stopped it
  /* it fights its way out: a share of its health lost, or `time`, and it is off with a real lead */
  fight: { dmg: 0.13, least: 3.2, time: 11, over: 3, ward: 0.65 },   // least: never sooner than this · ward: × what it takes meanwhile (it is giving ground, not standing there)
  away: { speed: 15.5, time: 1.7, grace: 2.4, wind: 0.7, near: 6 },   // grace: s in which nothing trips it up or catches it · near: it only throws back a hero this close
  floor: 0.45,           // the least a run can leave it with, and so what it brings to the last fight
};
