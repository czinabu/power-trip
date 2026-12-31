// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MOVE: grounded-movement and parkour tuning (air control, fall weight, landings, mantle/vault, wall-run, roll); GAIT: the planted-foot stride; FOOTING: standing steps.

/* The Jedi's feet. A jump is a commitment: you steer it a little, it comes down faster than it went up, and a
   long drop costs a beat on landing unless you roll out of it. The Force leap/glide (HOLD SPACE) keeps its own
   tuning in data/mando.js (JEDI_FORCE); the Mando's jetpack flight is untouched by everything here. */
export const MOVE = {
  // ground: speed builds instead of snapping to the top; planting to turn or stop brakes harder than you accelerate
  accel: 22,            // m/s² toward the input direction (was CFG.player.accel 34, near-instant)
  brake: 46,            // m/s² when stopping or reversing against your momentum
  gunnerAccel: 70, gunnerBrake: 95,   // GUNNERS (Mando, trooper), on the ground: a quick wind-up and a firm plant, so aiming feet answer the stick (was the floaty 22/46)
  // weight on the ground (every hero): past `from` of top speed the push tapers to `accel` of itself, so the last of the
  // speed builds over a few more frames; letting go, the last `stopBelow` of top speed bleeds off at `brake` of the brake,
  // a short settle instead of a dead stop. The first frames of a start and a turn back are as quick as ever.
  ease: { from: 0.55, accel: 0.3, stopBelow: 0.4, brake: 0.4 },
  swingMove: 0.55,      // footwork while a saber swing is in flight (Ataru's moveAtk multiplies on top)
  cutTravel: [0.08, 0.5],   // the gunners: span of a grounded blow (0–1) its forward drive is laid over; the strike lands at ~0.37 (the Jedi: data/cut-feet.js driveSpan)
  // air: a jump keeps its takeoff momentum; WASD only nudges it
  airControl: 0.4,     // fraction of ground accel available while airborne
  airControlJedi: 0.33, // ...and the Jedi's: a jump is thrown, not steered (a held Force leap has its own: data/leap.js glide)
  fallGravity: 1.6,     // gravity multiplier once falling — a sharper arc, no hang at the top
  maxFall: 30,          // terminal fall speed
  coyote: 0.1,          // seconds after running off a ledge that a jump still counts as a ground jump
  jumpBuffer: 0.13,     // a jump pressed this close before landing fires on touchdown
  // a saber cut or a roll pressed while it can't go yet (the tail of a roll, a finisher's recovery, reeling from a blow,
  // the gap between rolls) is held this long (s) and goes the moment it can, instead of being dropped
  buffer: 0.22,
  // landings: past `staggerImpact` (m/s) the knees buckle; a roll (Q just before touchdown) converts it to speed
  staggerImpact: 22.5,  // a plain jump lands ~12, a full double jump ~21; a drop past ~6 m buckles
  staggerMin: 0.16, staggerMax: 0.5, staggerSpan: 12,   // stagger seconds, ramped over `staggerSpan` m/s past the threshold
  staggerMove: 0.3,     // movement multiplier while staggered
  rollWindow: 0.3,      // SHIFT (the dash key) this close before touchdown (or just after) rolls
  rollTime: 0.48, rollSpeed: 9.5, rollIframes: 0.22,
  // mantle / vault: catch a ledge you jump at, or vault low cover you run into with a jump
  reach: 2.35,          // highest ledge (above the feet) the hands can catch
  vaultHeight: 1.35,    // a ledge this low (above the feet) is vaulted straight from the ground on a jump press
  vaultSpeed: 4.5,      // forward speed needed to vault from a run
  grabDist: 0.5,        // how close to the face the body must be (beyond its radius) to grab
  mantleTime: 0.34,     // seconds for a full-reach pull-up; low ledges scale down from here
  vaultTime: 0.24,
  // wall-run: airborne, running along a wall with a direction held
  wallRunTime: 1.0,    // longest run before you drop off
  wallRunMinSpeed: 3,   // horizontal speed needed to start one (a jog or a standing jump with a direction held is enough)
  wallRunReach: 1.8,    // how far from a face (body centre to face, m) a jump or flip catches it
  wallRunFrom: 0.6,     // feet at least this high off the floor before the wall catches them (the jump gets to rise first)
  wallRunFall: -9,      // falling faster than this (m/s) is too late to catch a wall
  wallRunHeadOn: 0.985,  // moving this squarely into a wall (cos of ~10°) is no wall-run: it's a jump at the wall, to backflip off
  wallKickReach: 1.4,    // facing a wall this close (body centre to face) in the air, SPACE backflips off it
  wallKickFacing: 0.8,   // …facing it this squarely (cos of ~37° off straight at it)
  wallRunHug: 0.68,     // body centre to face while running (m): just past the collision radius, so the feet are on the wall
  wallRunPull: 14,      // how fast (1/s) the body is drawn in to that distance after the catch
  wallRunGravity: 0.22, // gravity multiplier while running the wall
  wallRunLift: 3.2,     // a small upward kick as the feet catch the wall
  wallRunPeel: 2.5,     // coming off the wall (time out, W released) the body is eased this fast away from it, so the run ends in a natural peel instead of grinding along the face
  wallRunSpeed: 9.5,    // speed carried along the wall
  // ledge hang (Jedi): a lip caught high (more than `hangFrom` above the feet) is hung from instead of vaulted
  hangFrom: 1.6,        // lower ledges are pulled straight up onto
  hangDrop: 2.05,       // feet hang this far below the lip
  shimmySpeed: 1.8,     // A/D along the face
  hangClimbHold: 0.22,  // hold W this long (or tap SPACE) to pull up; S lets go
  hangClimbTime: 0.5,
  // sprint, walk and slide (Jedi): Q toggles between run (the default, forward sprints) and walk; ALT mid-sprint is the
  // FORCE SLIDE. The sprint never costs stamina. The walk is a real walk, in a fight too.
  sprintMul: 1.3,       // top speed while sprinting (×6.4 ≈ 8.3 m/s: outruns a trooper, only just a duellist)
  walkMul: 0.47,        // top speed while walking (×6.4 ≈ 3.0 m/s: a brisk pace, still a walk, see GAIT.walkStride)
  runAccel: 90, runBrake: 110,   // RUN mode (Jedi, ground): m/s² up to speed and down to a stop, × the form's accel (~0.1–0.2 s to full sprint); walk mode keeps accel/brake
  sprintAccel: 0.55,    // steering while sprinting is heavier (accel multiplier)
  sprintTurn: 4.2,      // max body turn rate while sprinting (rad/s)
  slideTime: 0.62, slideMinSpeed: 7.5,   // (the momentum window after a slide; the Mando's slide is data/mobility.js MANDO_MOBILITY.slide)
  // FORCE SLIDE (Jedi): where the dash (SHIFT) is a short hop any way you like with a moment of invulnerability, the slide
  // is the long way forward. The Force carries the skid about twice as far as the old slide, it still ducks blaster
  // fire, and it knocks over the troops it runs into (`bowl`, metres ahead of the hips). No invulnerability to blades.
  forceSlideTime: 0.95, forceSlideBoost: 6.5, forceSlideDrag: 0.75, bowl: 1.4,
  // FLOW: parkour pays for flight. Each move (vault, climb, slide, wall-run, landing roll) refunds Force (Jedi) or jet
  // fuel (Mando); a different move inside `window` chains and pays `chainMul` more. The same move again within
  // `sameCd` pays nothing (no farming one crate). Each also opens a MOMENTUM window: the next saber cut lands
  // `strikeDmg` harder (a slide cut floors what it hits), and the Mando's shots hit `shotDmg` harder while it lasts.
  // Jedi: dodges, dashes and second jumps link the chain too (player/flow.js). From the second move on it keeps `pace` more
  // top speed a link (up to paceMax), and every `dashEvery`th different move hands back a Force dash charge.
  // In a fight that third move also earns `focus` (of 100; a parry earns several times that).
  flow: { focus: 3, pace: 0.07, paceMax: 0.2, dashEvery: 3, window: 2.0, refund: 6, chainMul: 1.5, fuelMul: 1.6, sameCd: 2.5,
          strikeWindow: 0.7, strikeDmg: 1.4, strikeKnock: 1.3, shotDmg: 1.25,
          // on a story chase each move also surges the run: top speed ×surge for surgeTime s, +surgeChain per chain link
          surge: 1.2, surgeChain: 0.06, surgeMax: 1.38, surgeTime: 1.6 },
  // turning weight: the Jedi's body turns at a capped rate instead of snapping
  turnRate: 10,         // rad/s roaming
  combatTurnRate: 16,   // rad/s squared up in combat
  pivotAngle: 2.1,      // reversing input by more than this (rad) at speed plants the feet and pivots
  pivotTime: 0.16, pivotMinSpeed: 5,
  // GUNNER LANDINGS (Mando, trooper): a drop sheds speed; a very hard one costs a short stumble (jet-assisted landings are exempt)
  gunnerLand: { shedFrom: 16, shed: 0.65, staggerFrom: 26, staggerMin: 0.1, staggerMax: 0.28, staggerSpan: 10 },
  // PROPS: a barrel is shoved by a body moving through it, slides, and rebounds off solids
  prop: { shoveSpeed: 3, shove: 0.9, drag: 2.6, radius: 0.55, bounce: 0.45, reach: 1.15, maxSpeed: 14 },
};

/* GAIT: how the feet carry the body (player/anim/gait.js). The legs are solved to planted foot targets, so a foot on
   the ground stays where it landed instead of skating. Distances are metres in the world, speeds m/s.
   A stance's `gait` (data/stances.js) scales these: amp → step length, lift → foot lift, bob → hip bob. */
export const GAIT = {
  step: [0.5, 0.145, 2.0],  // the step he starts from (m); the strides themselves are data/strides.js
  blendFrom: 0.15, blendTo: 1.1,   // below `blendFrom` m/s the stance footwork owns the legs; above `blendTo` the gait does
  blendIn: 9, blendOut: 9,  // ...and at most this much of it is taken up, or let go, a second
  liftOut: 2.5,             // ...how high the feet are carried goes more slowly (per second)
  unstick: 30, unstickLift: 0.1,   // a planted foot pulled past lockSlip lifts this far (rig units), this quickly (/s)
  brakeOut: 26,             // (let go this much quicker in a hard stop: the braking step wants the feet at once)
  pathJump: 0.3,            // the stride's path moving further than this in a frame (rig units: thrown the other way mid-stride)...
  carryRate: 19,            // ...is a jump: the foot eases from where it was onto the new stride at this rate (a spring's: within 5 percent of it in a quarter of a second)
  // weight: the body leans with ACCELERATION (a push to start, a sit-back to stop, a bank into a turn), on top of the
  // small speed lean animation.js already gives
  shapeRate: 10,            // how fast (per second) the stride's shape follows him slowing down
  underHip: 0.85,       // how much of the hips' drift out over a lean the strides follow (1: right under them)
  lockSlip: 0.38,       // furthest a planted foot may be from its place in the stride (rig units) before it slips
  // uneven ground: each foot stands on what is under it; the hips sink to let the lower foot reach
  reachDown: 0.35,      // furthest (m) a foot reaches below the body's support (past an edge it hangs)
  hipSink: 0.8,         // share of the lower foot's drop the hips sink by
  // the heroes' steps (their strides are data/strides.js)
  cadence: 5.2,         // most steps a second × the step's length is the speed: a start's short steps never blur
  backStep: 0.22, sideStep: 0.14,   // how much shorter the steps are going backwards, and crossing over sideways
  // walk mode (Q): a brisk, menacing PACE, not a stroll. The captured walk is kept (never the jog it would blend into
  // at this speed) and sped up with quicker steps as much as longer ones; the hips and shoulders stay level instead of
  // rocking side to side over each foot
  walkStride: 1.0,      // step length multiplier while walking (above 1: fewer, longer steps; below: quicker ones)
  walkSway: 0.3,        // share of the stride's side-to-side hip sway and roll kept while walking
  accelLean: 0.014, accelBank: 0.011, accelMax: 0.2, accelSmooth: 9,
};

/* FOOTING: standing and slow footwork (player/anim/footing.js). Feet stay locked on the floor; one steps when it is
   out of place. Distances in metres, angles in radians. */
export const FOOTING = {
  reach: 0.16,      // a foot this far from where the stance wants it takes a step
  turn: 0.6,        // ... or when the body has turned this far from the way the foot points
  stepTime: 0.2,    // seconds for a step (a little longer for a big one)
  lift: 0.09,       // how high the stepping foot comes up
  lead: 0.12,       // a step aims this many seconds of drift ahead
  cutStrike: 0.37,  // a cut's lead step plants at this share of the swing (as the blade lands)
  stretch: 1.0,     // the furthest (m) a foot may be from under its hip before it is dragged along
  spinRate: 6,      // the body turning faster than this (rad/s, a spinning cut) pivots the feet with it
};

/* BODY CONTACT (player/contact.js): how a foe's body stops a hero */
export const CONTACT = {
  gap: 0.45,     // m kept between his middle and the edge of a foe's body: chest to chest, the head and the hips' lunge clear of it
  blade: 1.2,    // ...a cut's own step ends this far from it: the blade reaches him, the hero's chest doesn't
  round: 0.8,    // ...and a finisher that goes round him to end behind keeps this far out
  back: 0.6, backing: 2.4,   // a foe who isn't striking steps back (m/s) from a hero who is, nearer than this to its edge (inside a close punch's reach: jedi/combat.js)
  fightFor: 0.8,   // s after his last blow that a hero still counts as fighting
  walk: 0.25,    // ...and while he only walks, runs, jumps or flies into it: shoulder to shoulder
  leave: 0.5,    // s after a jump or a fall in which he is eased out of a body it ended in
  yield: 4,      // m/s a foe standing in a hero backs out of him at (enemies/heroroom.js)
  boss: 0.95,    // a boss's body, across (m from its middle)
  after: 0.2,    // s after a blow it still holds
  touch: 0.08,   // ...and for as long as he pushes on within this (m) of its edge
  ease: 4,       // m/s he is eased back by when the foe is the one who stepped in
  person: 0.42,  // m from the middle of anybody who is not a foe to their edge, at a grown one's size (world/persons.js)
  upright: 0.75, // m their head is off the ground (at that size) for them to count as standing
  nudge: 3,      // m/s, the most somebody on a walk of their own moves a hero who is stood in it
  ranks: 0.9,    // how near two foes may stand, of their two bodies' widths (a tight line of them still closes up)
  crowd: 6, far: 60,   // m from the hero a crowd's people are solid, and anybody else is
  high: 1.3,     // m above or below it he passes over (or under)
  spring: 1.2,   // × a Jedi's jump with somebody right in front, so that a tap clears their head
  over: 0.8,     // a finisher that leaps higher than this goes over the foe
  bend: 1.7,     // a pass that ends behind the foe starts to go round it this many body widths out
  bash: 0.35,    // s of the trooper's rifle bash
};
