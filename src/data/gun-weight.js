// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// How heavy each of the ARC trooper's guns feels: what a shot does to his body (player/anim/gun-weight.js) and to the
// foe it hits (enemies/shotreact.js). Keys are the guns as gunId() names them, plus the launcher.

export const GUN_WEIGHT = {
  // kick: how hard one shot drives the stock into his shoulder (1 = the marksman) · lean: how far he leans into a held trigger (rad)
  burst:    { kick: 0.46, lean: 0.03 },
  auto:     { kick: 0.2,  lean: 0.075 },
  marksman: { kick: 1,    lean: 0 },
  pistols:  { kick: 0.24, lean: 0.02 },
  launcher: { kick: 1.55, lean: 0.05 },
};
export const BODY_KICK = {
  chest: 0.13, torso: 0.05, twist: 0.1, head: 0.09,   // rad at a kick of 1: the chest rocks back, the gun shoulder is driven round, the helmet nods after it
  stiff: 420, damp: 23,                                // the spring that brings him back
  most: 1.7,                                           // the most a held trigger can pile up
};
/* VENTING, as something he does: his off hand comes back to the gun's side, the gun tips over to let the heat out, and
   it comes back up. `time` for a perfect vent and a jam (a plain vent takes the gun's own vent time) */
export const VENT_ACT = { perfect: 0.34, jam: 0.42, steam: 0.05, tip: 0.5, dip: 0.34 };

/* WHAT A SHOT DOES TO THE FOE — flinch: how far it shoves him · fall: how he goes down if it kills him
     drop   the legs go and he folds where he stood (a burst, a pistol) · jerk  the same, spun by the string of hits
     throw  lifted off his feet and put on his back by one heavy round */
export const SHOT_HIT = {
  burst:    { flinch: 0.4,  fall: 'drop' },
  auto:     { flinch: 0.24, fall: 'jerk' },
  marksman: { flinch: 1.1,  fall: 'throw' },
  pistols:  { flinch: 0.36, fall: 'drop' },
};
export const SHOT_FALLS = ['', 'drop', 'jerk', 'throw'];   // (the order is the co-op message: only ever add to the end)
export const THROW = { speed: 9, up: 3.6 };
