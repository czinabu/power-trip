// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE LEAP — the Jedi's held jump (HOLD SPACE), as a set piece: how it hangs at the top, how the camera films it, and
   the DIVE STRIKE that comes out of it. What it costs and how high it goes are data/mando.js (forceJumpPow, JUMP_COST):
   the maps' perches are built to that height, so nothing here adds more than a hand's breadth to it. */
export const LEAP = {
  // THE TOP OF THE ARC: gravity eases to `grav` × the climb's while he moves slower than `band` m/s on the way up; past the top
  // the glide's own weight takes over (data/mando.js JEDI_FORCE.dropGravity)
  hang: { band: 2.2, grav: 0.8 },
  /* THE CAMERA (Jedi rig only), × the CAMERA style's `leap` (data/camera-style.js). Climbing, the lens is left low behind
     him and he climbs up the picture; over the top it draws back, rises and tips down, so what he can come down on shows.
     back m further off · up m the lens and its aim point ride higher (− lower) · tilt rad the view tips down (− up) ·
     rate how fast it eases there (per second) · kick the FOV's push off the ground (deg, held to the style's cap) */
  cam: { rise: { back: 1.1, up: -1.9, tilt: 0, rate: 9 }, top: { back: 2.2, up: 0.5, tilt: 0.27, rate: 3 }, dive: { back: 0.3, up: 0, tilt: 0.12, rate: 6 },
         home: 4, kick: 9, kickT: 0.4 },
  /* THE DIVE STRIKE (LMB from up in a leap): he drops on the foe marked below and cuts it down. It is the aerial cut
     (player/jedi/aerial.js AIR_CUT: the same cost and cooldown) flown from a height.
     minUp   how far over the foe he has to be (m) · range how far off it can be along the ground (m) · cone how far round
             the view it can be (cosine), but anything within `under` m along the ground counts
     speed   m/s down the line · wind the beat at the top before it
     dmg     × the aerial cut's, rising from the first to the second between `minUp` and `full` m of drop
     wave    what the landing does to whoever stands within r m of it: a share of the cut, and a shove
     rebound s after it lands in which the next leap costs `cost` × its Force. If the dive killed, the leap's take-off is
             free and the dive is ready again: dive to dive, for as long as they keep dying */
  dive: { minUp: 1.9, range: 13, cone: 0.55, under: 2.5, speed: 27, wind: 0.13, dmg: [1, 1.35], full: 5,
          wave: { r: 3.2, dmg: 0.25, knock: 9 }, rebound: 1.1, cost: 0.5 },
};
