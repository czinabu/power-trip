// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MOBILITY: how the Jedi gets around a fight. The duel step, Force dash charges, the risk of being in the air, and
// what each form changes about them. Edit here to retune duel movement.

/* A fight is fought on the ground, Jedi Academy style. In COMBAT (a foe close by, the boss up, or a blow traded in
   the last few seconds) SHIFT on the ground is a DUEL STEP: short enough to stay in measure, facing the foe, safe only
   for a moment. Timed on the blow and taken away from the side it comes from, it is a CLEAN STEP: the cut goes by and
   the foe is open (player/jedi/step.js). KEEP SHIFT DOWN and the step stretches into the FORCE DASH: the long burst that
   closes a gap or gets out of a crowd. It spends one of a few CHARGES that refill over time, plus a little Force, and
   leaves the guard down for a beat where it lands. In the air SHIFT is the Force dash at once.
   Being in the air in a fight is a commitment: you steer less, you can't hold a guard, blows land harder and knock you
   out of the leap.
   OUT OF COMBAT nothing of that applies: SHIFT dashes, for free, and charges refill fast, so getting around the map
   stays loose. The dash's speed and time live in data/config.js (CFG.abilities.dash); its cost and gap here. */
export const MOBILITY = {
  combat: {
    range: 18,       // a live foe this close (metres) means you're in a fight...
    aimed: 40,       // a Jedi is also in one while a gun this close is being aimed at them, and for...
    aimLinger: 1.5,  // ...this long after
    linger: 3,       // ...and you stay in one this many seconds after the last blow you took or landed
  },
  step: {
    dist: 2.4,       // metres (each form has its own below)
    drag: 9,         // how hard it is planted: most of the way is covered in the first third
    time: 0.32,      // the whole step; the feet are yours again after it
    walk: 0.12,      // × your own walking while it lasts, so a step is as long as it says whatever the keys do
    iframes: 0.22,   // safe from the start for this long: a blow has to be read, not guessed at
    cd: 0.12,        // gap after a step before the next one
    lock: 0.08,      // the blade is ready this soon after the step's first half (a clean step: at once)
    stam: 11,        // stamina a step; with less than that in the bar there is none
    hold: 0.17,      // SHIFT still down this long into the step: it stretches into the Force dash
    /* STEP AFTER STEP: with less than `gap` s between them each is safe for less time and carries less far. A breath, or
       a clean step, makes the next as good as new. (A Force dash counts as one of the run.) */
    tired: { gap: 1.1, safe: [1, 0.75, 0.5, 0.35], dist: [1, 0.85, 0.7, 0.6], dashFree: 2, dash: 0.4 },
    /* THE CLEAN STEP (player/jedi/step.js). near: a blow aimed at you from no further than this (m, body to body) can be
       slipped though the step already took you out of its way; along: how much of the step must go the right way (cosine) */
    clean: { near: 4.6, along: 0.5, linger: 0.12, open: 1, midString: 0.7, whiff: 0.5 },
    /* A STRONG FOE READS YOU: a Knight, a Master or a named duellist who has seen you step the same way `after` times
       running (no more than `memory` s apart) cuts from the side you keep going to, and goes with you if you do it again.
       Not on Padawan, not from a training partner. reach: how much further that cut follows (m) */
    read: { after: 2, memory: 5, near: 6.5, reach: 1.6 },
  },
  dash: {
    charges: 2,      // Force dash charges (forms change it below)
    recharge: 2.8,   // seconds to refill one charge in combat (skills/boons that cut the dash cooldown cut this)
    cost: 10,        // Force per dash in combat, on top of the charge
    gap: 0.3,        // seconds between two dashes
    stretch: 0.75,   // × its speed out of a step: the step has already covered part of the way
    open: 0.26,      // in a fight: seconds after it lands with no guard, no parry and no step (you can still cut)
  },
  explore: {
    rechargeMul: 0.25,   // out of combat a charge refills 4× as fast...
    free: true,          // ...and a dash costs neither a charge nor Force. It gets you there, but a blow still lands
  },
  air: {
    control: 0.6,        // × the air steering (data/movement.js airControl) while in a fight
    dmgTaken: 1.2,       // blows that land while you're airborne in a fight hit this much harder
    noGuard: true,       // a held block (and its bolt absorb) doesn't work in the air in a fight
    knockDown: true,     // a blow that lands mid-air kills the rise and the second jump: you drop
    evadeIframes: 0.32,  // the guard flip (RMB + SPACE) is only invulnerable for this long in a fight (was the whole flip)
    evadeCharge: true,   // and it spends a dash charge in a fight; with none left it's a plain jump
  },
  /* FORMS. Ataru is the acrobat: more and cheaper dashes, keeps its air control and its timed parry in the air, takes
     less extra damage up there, and its guard flips stay safe longer. Djem So and Niman fight on the ground: a better
     step and steadier footwork. Each entry multiplies the base values above (1 = unchanged), but for step.dist: metres,
     or [forward, sideways, back]. */
  forms: {
    shiicho: {   // plain and grounded: a standard step, a little slower to dash, footwork that keeps sweeping
      charges: 2, recharge: 1.1, dashCost: 1.1,
      airControl: 0.95, airDmg: 1.1, airParry: false, evadeIframes: 0.9,
      step: { dist: 2.4, iframes: 1.1, cd: 1, stam: 1.0, time: 1.25 },
      dodge: { kind: 'sweep', r: 2.9, knock: 13, from: 0.1, to: 0.34, cd: 2.5 },   // the clearing step: a wide turn that pushes back what stands close
      swingMove: 1.3,     // the broad sweeps carry the feet into the crowd
    },
    makashi: {   // the fencer: tiny exact steps and the best answer off them, a fast cheap dash, nothing in the air
      charges: 2, recharge: 0.85, dashCost: 0.7,
      airControl: 0.9, airDmg: 1.2, airParry: false, evadeIframes: 0.8,
      step: { dist: [2.1, 1.9, 1.9], iframes: 0.95, cd: 0.6, stam: 0.8, open: 1.25, crush: true },
      dodge: { kind: 'load', time: 1.1, lunge: 1.9, reach: 1.6 },   // back (or no key): a half step that loads a longer thrust
      swingMove: 1.25,    // the lunge: thrusts step in on the line
    },
    soresu: {    // economy of motion: a short step behind a guard that never drops, barely moves while cutting
      charges: 2, recharge: 1.2, dashCost: 1.2,
      airControl: 0.9, airDmg: 1.2, airParry: false, evadeIframes: 0.9,
      step: { dist: 1.5, iframes: 1.0, cd: 0.8, stam: 0.85 },
      dodge: { kind: 'guard', time: 0.75 },   // the guard stays up through the step and just after, button held or not
      swingMove: 0.8,
    },
    ataru: {   // the acrobat: the longest, springiest step, and the one that tires you soonest
      charges: 3, recharge: 0.8, dashCost: 0.5,
      airControl: 1.6,    // undoes the combat air penalty (0.6 × 1.6 ≈ 1)
      airDmg: 0.5,        // half the airborne damage penalty
      airParry: true,     // a timed parry still works in the air (a held block doesn't)
      airTurn: true,      // the second jump can still turn the leap toward the keys
      evadeIframes: 1.6,
      step: { dist: 3.2, iframes: 1.05, cd: 1.0, stam: 1.5, time: 1.3 },
      swingMove: 1.0,
      dashSpeed: 1.2,     // the acrobat's dash carries ~20% farther, enough to cross the stalker ring
    },
    niman: {   // the balance: a plain step, and an easy way into a Force dash
      charges: 2, recharge: 0.9, dashCost: 0.6,
      airControl: 1.0, airDmg: 1.0, airParry: false, evadeIframes: 1.0,
      step: { dist: 2.4, iframes: 1.05, cd: 1.0, stam: 1.0 },
      swingMove: 1.15,
    },
    staff: {    // both ends take room to turn: Niman's step, a steady dash
      charges: 2, recharge: 1.0, dashCost: 1.0,
      airControl: 1.0, airDmg: 1.0, airParry: false, evadeIframes: 1.0,
      step: { dist: 2.4, iframes: 1.05, cd: 1.0, stam: 1.0 },
      swingMove: 1.15,
    },
    jarkai: {   // two blades, the same feet
      charges: 2, recharge: 1.0, dashCost: 1.0,
      airControl: 1.0, airDmg: 1.0, airParry: false, evadeIframes: 1.0,
      step: { dist: 2.4, iframes: 1.05, cd: 1.0, stam: 1.0 },
      swingMove: 1.15,
    },
    juyo: {     // ferocious and quick: a long step, more dashes, but it takes a beating in the air too
      charges: 3, recharge: 1.0, dashCost: 0.8,
      airControl: 1.2, airDmg: 1.2, airParry: false, evadeIframes: 1.1,
      step: { dist: 2.8, iframes: 0.9, cd: 0.9, stam: 1.0 },
      dodge: { kind: 'pass', range: 4.4, near: 0.9, cone: 0.8, behind: 1.6, wide: 1.15, dur: 0.4, window: 0.8, cd: 2.5 },   // forward at a foe: past it and round to its back
      swingMove: 1.35,    // every cut drives forward
    },
    vaapad: {   // controlled: a short safe step, a steady dash
      charges: 2, recharge: 1.0, dashCost: 1.0,
      airControl: 1.0, airDmg: 1.1, airParry: false, evadeIframes: 1.0,
      step: { dist: 2.2, iframes: 1.05, cd: 1.0, stam: 0.95 },
      dodge: { kind: 'store' },   // a perfect dodge keeps the blow, as a parry does (STANCES.vaapad shatter)
      swingMove: 1.15,
    },
    shien: {    // Djem So's lighter sister: a quicker dash and a safe step, still planted mid-swing
      charges: 2, recharge: 1.1, dashCost: 1.1,
      airControl: 0.95, airDmg: 1.1, airParry: false, evadeIframes: 1.0,
      step: { dist: 2.4, iframes: 1.1, cd: 1.0, stam: 1.0 },
      swingMove: 1.25,
    },
    djemso: {   // steps in to meet the blow: forward is the right way for it, and the answer lands harder
      charges: 2, recharge: 1.3, dashCost: 1.4,
      airControl: 0.85, airDmg: 1.25, airParry: false, evadeIframes: 0.8,
      step: { dist: [2.6, 2.0, 1.8], iframes: 1.15, cd: 1.1, stam: 1.2, crush: true },
      dodge: { kind: 'drive', r: 1.9, knock: 16, stop: 0.4, from: 0.02, to: 0.36, cd: 1.2 },   // forward: the shoulder shoves what it meets
      swingMove: 1.4,     // footwork mid-swing: the heavy cuts walk the foe down instead of planting
    },
  },
};

/* THE MANDALORIAN. Beskar on the ground, a jetpack in the air: on his feet he fights like a soldier, and off them
   he's the most agile thing in the fight.
   ON THE GROUND SHIFT is a COMBAT DIVE, in every mode, fight or not (Max Payne / Helldivers), the way you press, squared to the reticle
   so the gun stays on target: he lays out flat in the air (face-down forward, on his back backward, on his side left
   or right), lands on the plate and skids, then gets back up. Free, a moment of invulnerability through the throw,
   but the get-up is his weight showing: that's the window to punish. Tap SHIFT again early in the dive for the full
   ROCKET BOOST (data/mando.js MANDO.boostDash, it spends jet fuel).
   IN THE AIR a SHIFT tap is an AIR DODGE: a straight, hard thruster kick the way you press (no flips: the pack does
   the work) with i-frames that also stops the fall for a beat. It spends one of a few JET CHARGES (refilling over time) plus a little fuel; the jet
   dive and the rocket boost spend from the same few, so escapes can't be strung together for ever. Keep SHIFT held and it
   becomes the directional boost (data/mando.js boostThrust). In the air he steers hard, brakes hard against his
   momentum, and the hover (RMB in the air) strafes quickly.
   ALT / C is the TACTICAL SLIDE out of any run (bracing too): feet first like a runner sliding into base, leaning back
   with the lead leg out and the other folded under. It's jet-kicked, carries far, steers a little, ducks blaster fire,
   keeps his aim dead steady, and launches into a long hop if you jump out of it. */
export const MANDO_MOBILITY = {
  combat: {
    range: 30,       // a gunfighter's fight starts farther out than a swordsman's (the linger is MOBILITY.combat's)
  },
  dive: {
    speed: 11,       // m/s impulse along the dive (legs only: no jets unless you tap SHIFT again, see jet below)
    airDrag: 3.6,    // how fast the throw eases out in the air (was a flat 2.6 glide at 8.5)
    pop: 5.0,        // m/s up off the ground: a real leap (≈0.37 s in the air, the boots ≈0.45 m up at the top)
    skidDrag: 7,     // how fast the slide along the deck dies once the plate is down (the air glides at 2.6)
    turn: 12,        // how fast the lay-out follows the reticle mid-dive (turn onto your back by looking away)
    jet: { speed: 15, lift: 3.2, fuel: 14, flame: 0.35 },   // SHIFT again in the air: the pack kicks the dive on (spends jet fuel; hold it to fly on)
    layout: 0.24,    // seconds from the push-off to laid out flat
    airDrop: 0.4,    // share of the way down to the floor the body lies in the air (the rest comes at touchdown)
    impact: 0.09,    // seconds for the plate to come down onto the deck at touchdown
    skid: 0.16,      // seconds flat on the deck after touchdown
    getup: 0.4,      // seconds to get back up off one knee
    time: 1.0,       // the whole move, roughly (sets the gap before the next dive)
    maxTime: 1.8,    // ...and the longest it can last (a dive off a ledge still ends)
    hips: 0.3,       // hip height lying flat (m)
    tilt: { fwd: 1.45, back: 1.3, side: 1.35, sideUp: 0.3 },   // lay-out angles (rad): face-down, on the back, on the side
    iframes: 0.36,   // (was 0.32) invulnerable through the throw until touchdown (~0.37 s airborne)
    cd: 0.25,        // gap after a dive before the next one
    redash: 0.3,     // a second SHIFT this soon into a dive fires the rocket boost instead
  },
  airDodge: {
    speed: 21,       // m/s added to the flight momentum the way you press (no keys: backward)
    iframes: 0.24,   // invulnerable from the kick for this long
    lift: 2.5,       // the fall is stopped: vertical speed is at least this after the kick
    fuel: 6,         // jet fuel per dodge, on top of a charge
    charges: 3,      // jet charges held
    recharge: 2.4,   // seconds to refill one charge in a fight (×0.25 out of one)
    gap: 0.22,       // seconds between two air dodges
  },
  // SWOOP: a boost dive pulled level turns the fall into forward speed (mando/momentum.js)
  swoop: {
    diveLook: 0.28,  // the aim at least this far down (rad) while boosting builds a dive...
    pullLook: 0.12,  // ...and brought up past this pulls out of it (so does SPACE)...
    pullBy: 0.4,     // ...or up by this much from the dive's steepest, however steep that was
    minFall: 12,     // m/s of fall a dive needs before there's anything to swoop with
    pull: 11,        // how fast the fall is caught (1/s)
    keep: 0.65,      // share of the fall that comes out as speed
    lift: 1.5,       // m/s up he levels out at
    time: 0.5,       // seconds the pull-out can last
    top: 38,         // m/s, over the flight's own 24 (data/mando.js airSpeedMax)...
    ebb: 9,          // ...and the extra bleeds off at this many m/s each second
  },
  // FLARE: SPACE this close to touchdown fires the jets for a clean landing (generous on purpose: a hair late counts too)
  flare: {
    window: 0.3,     // seconds before touchdown
    late: 0.1,       // seconds after it
    minFall: 11,     // m/s: a plain hop comes down slower and needs no catching
    fullFall: 26,    // m/s that pays the most fuel back
    fuel: [8, 24],   // fuel back at once, least to most
    hold: 0.45,      // SPACE held on past this climbs again
    run: 0.7, runBleed: 9,   // for this many seconds his feet carry the speed on, losing only this much (m/s²)
  },
  // a hard landing nobody flared (with the pack on: before it's forged the shared gunner landing applies)
  land: { heavyFrom: 13, span: 15, keep: [0.6, 0.25], stagger: [0.12, 0.4] },
  // FEET: beskar is heavy. A slower start than the trooper's, and a harder plant (data/movement.js gunnerAccel/Brake)
  // (bleed: m/s² he comes down to a run at when he lands faster than his legs can go)
  foot: { accel: 46, brake: 125, bleed: 34 },
  air: {
    boostAfter: 0.14,   // SHIFT held this long lights the boost: a tap is only the dodge
    accel: 1.5,      // × the WASD flight thrust (data/mando.js airAccel)
    glide: 9,        // m/s the keys alone can reach with the jets out: more takes the pack, a slide or a dive
    counter: 2.4,    // pressing against your momentum brakes this much harder still
    hoverSpeed: 9,   // top strafe speed while hovering (RMB in the air; was 6)
    hoverAccel: 2.6, // × the flight thrust while hovering
    hoverStop: 5,    // hover drag with no keys held: lets go of the keys and it holds position
    hoverDrift: 1.2, // hover drag while strafing
  },
  slide: {
    minSpeed: 2.5,   // any run starts one, braced or not (the old slide needed 5.5 m/s, more than a braced walk)
    speed: 12,       // the slide is kicked up to at least this...
    boost: 3,        // ...or the run's speed plus this, whichever is more
    time: 0.85,      // seconds on the ground
    drag: 0.85,      // speed bled per second (fraction)
    steer: 1.6,      // rad/s the keys can bend the slide
    cd: 0.5,         // gap after a slide ends
    hop: 1.15,       // a jump out of the slide keeps its speed × this into the air
    again: 2.2,      // another slide-jump within this many seconds is the pack's work:
    fuel: 18, fuelMore: 10, fuelMax: 48,   // it burns this much, more for each one in a row, up to this...
    jetHop: 5,       // ...for this much more speed (m/s)
    dryHop: 0.85,    // with too little in the tank (or no pack yet) neither the slide nor the jump adds any: it keeps this share
    lean: 0.6,       // how far back he lies into it (rad): feet first along the skid
    roll: 0.12,      // a touch of roll onto the hip (rad)
    pop: 0.42,       // how far forward the chest comes over the planted foot as he pops back up (rad)
    twist: 1.15,     // how far the torso turns to face sideways (rad): a baseball slide, chest square to the skid's side
    hips: 0.16,      // hip height off the floor while sliding (m)
  },
};
