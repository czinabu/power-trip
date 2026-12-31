// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE LEAP — the Jedi's held jump (HOLD SPACE), as a set piece: how it hangs at the top, how the camera films it, and
   the DIVE STRIKE that comes out of it. What it costs and how high it goes are data/mando.js (forceJumpPow, JUMP_COST):
   the maps' perches are built to that height, so nothing here adds more than a hand's breadth to it. */
export const LEAP = {
  // THE TOP OF THE ARC: gravity eases to `grav` × the climb's while he moves slower than `band` m/s on the way up; past the top
  // his own weight takes over, until the glide catches it
  hang: { band: 2.2, grav: 0.8 },
  /* THE GLIDE (SPACE still held on the way down). He is heavy until the Force has him, and heavy again the moment it lets go.
     fall     gravity over the top, before the catch · grab the falling speed (m/s) it catches him at
     catch    how fast it takes the fall off him (per second: nearly all of it in about 0.12 s). A fast fall is caught the same way
     sink     m/s he comes down at once it has · hold s it lasts, then he sinks `fade` m/s faster every second, up to `most`
     bleed    share of the speed he brought lost per second. The keys add none past `drift` m/s (`push` m/s²): they turn it
              (`turn` rad/s) or, pulled against, brake it (`brake` m/s²), both a little less in a fight (`fight`: share of what a fight
              takes off a plain jump's steering, data/mobility.js air.control, that it takes off this)
     again    Force it takes to be caught again once he has run dry in the air
     drop     SPACE let go: gravity × `grav` at once, up to `most` m/s, under what buckles the knees (data/movement.js staggerImpact) */
  glide: { fall: 1.4, grab: 9.5, catch: 24, sink: 5.8, hold: 2.2, fade: 3.2, most: 13, bleed: 0.18, drift: 4.5, push: 9, turn: 2.4, brake: 18, fight: 0.5, again: 8,
           drop: { grav: 2.5, most: 21 } },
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
     speed   m/s down the line, `from` of it at once · wind the beat at the top before it
     dmg     × the aerial cut's, rising from the first to the second between `minUp` and `full` m of drop
     wave    what the landing does to whoever stands within r m of it: a share of the cut, and a shove
     rebound s after it lands in which the next leap costs `cost` × its Force. If the dive killed, the leap's take-off is
             free and the dive is ready again: dive to dive, for as long as they keep dying */
  dive: { minUp: 1.9, range: 13, cone: 0.55, under: 2.5, speed: 32, from: 0.6, wind: 0.13, dmg: [1, 1.35], full: 5,
          wave: { r: 3.2, dmg: 0.25, knock: 9 }, rebound: 1.1, cost: 0.5 },
};
