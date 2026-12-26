// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AGILITY — how each form (and the Mando) moves through jumps, evades, wall kicks, dives and landings.
//
// Pure presentation: the moves keep their speeds, durations, i-frames and hitboxes (data/config.js, data/mando.js,
// player/movement.js). This only says what the body does while they play out (docs/animation-guidelines.md).
//
// The Jedi's second jump, dash and duel roll (data/acrobatics.js) and his evade, wall kick, jump attack, aerial cut,
// Force leap and plain jump (data/leaps.js) are keyed moves, one a form. What is left here is what those don't cover:
//   jump   how far the knees come up in a plain jump (tuck), and a turn in it (spin: whole turns)
//   glide · rise   the Force leap with the saber on the belt, or while a cut or a power has his arms
//   slam   the pose kept under a swing on landing (kneel), and the fallback guards
//   land   how he takes a landing (his run is data/form-runs.js)
//   legs   a LEGS name in player/anim/agility.js · arms   an AIR_GUARDS key for the saber hand(s)

/* ---------------- JEDI — per form ---------------- */
export const AGILITY = {
  // FORM I SHII-CHO — the first form every initiate learns: plain, grounded and broad. No showy acrobatics: a wide
  // side-shuffle, simple rolls, a straight jump, and a solid two-footed landing ready to sweep.
  shiicho: {
    jump:   { tuck: 0.55, arms: null },
    glide:  { legs: 'float', pitch: 0.04, arms: null },
    rise:   { pitch: 0.08, arms: null },
    slam:   { pitch: 0.12, legs: 'tuck', arms: 'hammer', land: 'smash', kneel: 0.8 },
    land:   { depth: 1.1, spring: 0.95, splay: 0.2 },                // lands wide, ready to sweep
  },
  // FORM II MAKASHI — Dooku: the fencer. Footwork, not flips: every dash is a light advance or retreat on the line,
  // jumps are small and upright, and the landing is a poised, shallow dip with the blade still out.
  makashi: {
    jump:   { tuck: 0.35, arms: null },
    glide:  { legs: 'float', pitch: 0.02, arms: null },             // upright, blade kept on the line
    rise:   { pitch: 0.04, arms: null },
    slam:   { pitch: 0.1, legs: 'tuck', arms: 'plunge', land: 'plunge', kneel: 0.6 },
    land:   { depth: 0.7, spring: 1.25 },                             // a shallow, poised dip
  },
  // FORM III SORESU — Obi-Wan: economy of motion. Short controlled slides that keep the guard up, a tight roll,
  // almost no flips, and a soft landing that never drops the blade.
  soresu: {
    jump:   { tuck: 0.5, arms: null },
    glide:  { legs: 'float', pitch: 0.05, arms: null },             // drops with the guard held
    rise:   { pitch: 0.08, arms: null },
    slam:   { pitch: 0.14, legs: 'tuck', arms: 'palm', land: 'palm', kneel: 0.9 },
    land:   { depth: 0.9, spring: 1.05 },
  },
  // FORM IV ATARU — Yoda and Qui-Gon: everything leaves the ground, everything turns. Butterfly twists, twisting
  // flips, a corkscrew off the second jump, and light cat landings.
  ataru: {
    jump:   { tuck: 1.0, spin: 1, arms: 'tuck' },                    // a tap jump turns a full twist in the tuck
    glide:  { legs: 'tuck', pitch: 0.28, arms: 'trail' },            // a crouched cat drop, blade trailing
    rise:   { pitch: 0.18, arms: 'trail' },                           // hurdler's leap, lead knee high
    slam:   { pitch: 0.12, legs: 'tuck', arms: 'plunge', land: 'plunge', kneel: 0.85 },   // blade-first plunge
    land:   { depth: 1.15, spring: 1.35 },                            // deep but quick — springs straight back up
  },
  // FORM VI NIMAN — balanced: clean single flips with open arms, a smooth spin dodge, and a Force landing with the
  // off palm to the ground.
  niman: {
    jump:   { tuck: 0.7, arms: null },
    glide:  { legs: 'float', pitch: 0.06, arms: 'palm' },            // upright float, off palm steadying the fall
    rise:   { pitch: 0.1, arms: 'palm' },
    slam:   { pitch: 0.18, legs: 'tuck', arms: 'palm', land: 'palm', kneel: 1 },        // palm-first Force landing
    land:   { depth: 1.0, spring: 1.0 },
  },
  // THE SABER STAFF — Darth Maul and the Temple Guards: a gymnast's acrobatics with the staff whirling through them.
  // The dodges are aerials and handsprings with the staff wheeled at the side like a propeller (the 'wheel' guard
  // spins it about its middle), the second jump a long pike over the foe with the staff held level overhead, and the
  // landings come down wide and planted with the staff swept out level, then spring straight back up into the guard.
  staff: {
    jump:   { tuck: 0.6, arms: 'vault' },
    glide:  { legs: 'split', pitch: 0.04, arms: 'vault' },            // drops with the staff level overhead, legs apart
    rise:   { pitch: 0.12, arms: 'vault' },
    slam:   { pitch: 0.14, legs: 'tuck', arms: 'plunge', land: 'sweep', kneel: 0.8 },   // the near blade driven down, then swept out level on the landing
    land:   { depth: 1.05, spring: 1.3, splay: 0.3 },                 // lands wide and planted, and springs straight back up
  },
  // FORM V DJEM SO — Anakin and Vader: grounded and powerful. No spinning about: the dash is a low, driven slide,
  // the second jump is a raw Force leap with the blade raised to hammer, flips are tight and heavy, and every
  // landing sinks into the ground.
  djemso: {
    jump:   { tuck: 0.45, arms: null },
    glide:  { legs: 'tuck', pitch: -0.08, arms: 'hammer' },          // hangs with the blade up, ready to bring it down
    rise:   { pitch: 0.05, arms: 'hammer' },
    slam:   { pitch: -0.05, legs: 'tuck', arms: 'hammer', land: 'smash', kneel: 0.7 },   // overhead hammer into the ground
    land:   { depth: 1.35, spring: 0.75, splay: 0.35 },              // sinks deep and wide, rises slowly
  },
  // FORM VII JUYO — ferocious and acrobatic: twisting flips and spinning dashes that carry straight into the attack,
  // a leap with the blade cocked to hammer down, and a landing that springs straight back in
  juyo: {
    jump:   { tuck: 0.9, spin: 1, arms: 'tuck' },
    glide:  { legs: 'tuck', pitch: 0.2, arms: 'hammer' },
    rise:   { pitch: 0.2, arms: 'hammer' },
    slam:   { pitch: 0.1, legs: 'tuck', arms: 'hammer', land: 'smash', kneel: 0.75 },
    land:   { depth: 1.1, spring: 1.4 },                              // springs straight back in
  },
  // FORM VII VAAPAD — controlled: little wasted motion, a clean sidestep, one decisive flip, a balanced landing
  vaapad: {
    jump:   { tuck: 0.6, arms: null },
    glide:  { legs: 'float', pitch: 0.04, arms: null },
    rise:   { pitch: 0.06, arms: null },
    slam:   { pitch: 0.06, legs: 'tuck', arms: 'hammer', land: 'smash', kneel: 0.8 },
    land:   { depth: 1.0, spring: 1.05 },
  },
  // FORM V SHIEN — Ahsoka and Starkiller: Djem So's sister, lighter on its feet. A low prowling slide, a spinning
  // sidestep on the blade laid along the arm, tight twisting flips, and a crouched landing with the blade back.
  shien: {
    jump:   { tuck: 0.75, arms: null },                               // knees snapped up, no spin (a half spin landed him backwards)
    glide:  { legs: 'tuck', pitch: 0.12, arms: 'trail' },            // a crouched drop, blade trailing along the arm
    rise:   { pitch: 0.12, arms: 'trail' },
    slam:   { pitch: 0.1, legs: 'tuck', arms: 'plunge', land: 'plunge', kneel: 0.9 },   // a reverse-grip plunge into the ground
    land:   { depth: 1.2, spring: 1.0, splay: 0.25 },
  },
};

/* MANDO — beskar and a jetpack, not acrobatics (Din Djarin). The ground dodge is a thruster-shoved slide, the hop
   tucks the knees, ignition snaps the legs straight under the pack, and a jet slam lands three-point. */
export const MANDO_AGILITY = {
  dodge: { drop: 0.26, bank: 0.55, pitch: 0.45 },
  hop:   { tuck: 0.45, trooper: 0.35 },   // how far the knees come up in a plain jump (0..1): the plate is heavy, and the trooper keeps his gun level
  slam:  { pitch: 0.18, kneel: 1 },
  land:  { depth: 1.1, spring: 0.9 },
};

/* Air and landing guards for the saber hand(s), same notation as data/poses.js (chest space: +x weapon side, +y
   up, +z forward; hand = wrist position, blade = direction). Missing grip/form entries fall back to the form's
   ready guard. */
const OFF = [-0.55, -0.8, -0.25];
export const AIR_GUARDS = {
  regular: {
    // (Ataru's lore grip: two hands on the ground, ONE in the air. Every Ataru air guard keeps the off hand free for
    // balance and reach: data/poses.js SWING_STYLE.ataru hands)
    ataru: {
      hang:   { hand: [0.16, 0.78, 0.3], blade: [0.35, 0.25, -0.9], twist: 0, off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } },   // hands up on the ledge lip
      windup: { hand: [0.12, 0.92, 0.08], blade: [0.12, 0.96, -0.22], twist: 0.04, pole: [0.7, -0.3, -0.4], off: { hand: [-0.5, 0.28, 0.2], pole: OFF } },   // blade raised high overhead in one hand, the other flung out: the aerial wind-up
      cock:   { hand: [0.42, 0.12, -0.12], blade: [0.35, 0.12, -0.93], twist: 0.1, off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },   // blade drawn back level at the hip: the aerial cut's dash
      tuck:   { hand: [0.2, -0.02, 0.24], blade: [0.25, 0.55, -0.8], twist: -0.1, pole: [0.6, -0.7, -0.3], off: { hand: [-0.2, -0.04, 0.24], pole: OFF } },   // hilt hugged in one-handed, blade clear behind
      layout: { hand: [0.44, 0.06, 0.1], blade: [0.7, 0.6, -0.4], twist: 0.05, off: { hand: [-0.46, 0.06, 0.1], pole: OFF } },
      trail:  { hand: [0.3, -0.24, -0.06], blade: [0.2, -0.32, -0.93], twist: -0.12, off: { hand: [-0.3, 0.02, 0.3], pole: OFF } },
      plunge: { hand: [0.06, -0.06, 0.4], blade: [0.02, -0.92, 0.38], two: true, twist: -0.05, pole: [0.6, -0.4, -0.6] },
    },
    // THE SABER STAFF in the air: 'wheel' spins the staff about its middle beside the body (anim/saber.js guardPose, `wheel` turns a
    // second, `axis` the wheel's axle in chest space), 'vault' holds it level overhead in both hands, a bar
    staff: {
      hang:   { hand: [0.16, 0.78, 0.3], blade: [0.98, 0.1, -0.15], twist: 0, off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } },   // hands up on the lip, the staff level
      windup: { hand: [0.06, 0.9, 0.1], blade: [0.1, 0.97, -0.2], two: true, twist: 0.04, pole: [0.7, -0.3, -0.4] },     // raised upright overhead, near blade up
      cock:   { hand: [0.42, 0.08, -0.08], blade: [0.2, 0.08, -0.97], twist: 0.1, off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },   // level at the hip along the line, near blade back
      tuck:   { hand: [0.2, -0.08, 0.26], blade: [0.12, 0.97, 0.18], two: true, twist: 0, pole: [0.6, -0.7, -0.3] },          // hugged upright before the body
      vault:  { hand: [0.3, 0.62, 0.22], blade: [0.98, 0.08, 0.1], two: true, twist: 0, pole: [0.5, -0.5, -0.7] },           // level overhead, a bar in both hands
      wheel:  { hand: [0.46, -0.02, 0.18], blade: [0.0, 1, 0.0], twist: 0.04, wheel: 2.6, axis: [1, 0, 0.15], pole: [0.9, -0.4, -0.1],
                off: { hand: [-0.46, 0.08, 0.12], pole: OFF } },   // propellered at the weapon side, the free arm out
      plunge: { hand: [0.06, -0.06, 0.4], blade: [0.02, -0.92, 0.38], two: true, twist: -0.05, pole: [0.6, -0.4, -0.6] },
      sweep:  { hand: [0.42, -0.3, 0.36], blade: [0.95, -0.12, 0.28], twist: -0.1, lean: 0.12, pole: [0.8, -0.6, 0],
                off: { hand: [-0.42, -0.1, 0.2], pole: OFF } },    // the landing: swept out level and low across the front
    },
    niman: {
      hang:   { hand: [0.16, 0.78, 0.3], blade: [0.35, 0.25, -0.9], twist: 0, off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } },   // hands up on the ledge lip
      windup: { hand: [0.06, 0.92, 0.08], blade: [0.12, 0.96, -0.22], two: true, twist: 0.04, pole: [0.7, -0.3, -0.4] },   // blade raised high overhead: the aerial wind-up
      cock:   { hand: [0.42, 0.12, -0.12], blade: [0.35, 0.12, -0.93], twist: 0.1, off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },   // blade drawn back level at the hip: the aerial cut's dash
      tuck:   { hand: [0.2, -0.04, 0.24], blade: [0.35, 0.65, -0.65], twist: 0, off: { hand: [-0.2, -0.04, 0.24], pole: OFF } },
      layout: { hand: [0.46, 0.08, 0.06], blade: [0.75, 0.62, -0.25], twist: 0, off: { hand: [-0.48, 0.1, 0.08], pole: OFF } },
      palm:   { hand: [0.38, -0.06, -0.06], blade: [0.5, 0.62, -0.6], twist: 0.08, off: { hand: [-0.16, -0.4, 0.44], pole: OFF } },
    },
    djemso: {
      hang:   { hand: [0.16, 0.78, 0.3], blade: [0.35, 0.25, -0.9], twist: 0, off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } },   // hands up on the ledge lip
      windup: { hand: [0.06, 0.92, 0.08], blade: [0.12, 0.96, -0.22], two: true, twist: 0.04, pole: [0.7, -0.3, -0.4] },   // blade raised high overhead: the aerial wind-up
      cock:   { hand: [0.42, 0.12, -0.12], blade: [0.35, 0.12, -0.93], twist: 0.1, off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },   // blade drawn back level at the hip: the aerial cut's dash
      tuck:   { hand: [0.14, 0.12, 0.24], blade: [0.25, 0.65, -0.7], two: true, twist: 0.1, pole: [0.7, -0.6, -0.2] },
      hammer: { hand: [0.08, 0.5, 0.12], blade: [0.05, 0.62, -0.78], two: true, twist: 0.06, pole: [0.7, -0.3, -0.4] },
      smash:  { hand: [0.06, -0.24, 0.5], blade: [0.0, -0.6, 0.8], two: true, twist: 0.0, lean: 0.12, pole: [0.6, -0.8, 0] },
    },
  },
  reverse: {
    // the reverse grip already lays the blade along the forearm: flips just hug it in
    ataru:  { cock: { hand: [0.4, 0.1, 0.08], blade: [0.3, 0.05, -0.95], twist: -0.1, pole: [0.8, -0.3, -0.5], off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },
              windup: { hand: [0.08, 0.9, 0.1], blade: [0.15, -0.35, -0.92], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.2, 0.7, 0.2], pole: OFF } },   // fist high, the blade laid down the back
              hang:   { hand: [0.16, 0.78, 0.3], blade: [0.2, -0.4, -0.9], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } },
              plunge: { hand: [0.1, 0.14, 0.44], blade: [0.04, -0.97, 0.22], twist: -0.05, pole: [0.8, -0.3, -0.5], off: { hand: [-0.3, -0.2, 0.3], pole: OFF } } },
    niman:  { cock: { hand: [0.4, 0.1, 0.08], blade: [0.3, 0.05, -0.95], twist: -0.1, pole: [0.8, -0.3, -0.5], off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },
              windup: { hand: [0.08, 0.9, 0.1], blade: [0.15, -0.35, -0.92], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.2, 0.7, 0.2], pole: OFF } },   // fist high, the blade laid down the back
              hang:   { hand: [0.16, 0.78, 0.3], blade: [0.2, -0.4, -0.9], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } },
              palm:   { hand: [0.36, -0.12, -0.08], blade: [0.2, 0.3, -0.93], twist: 0.08, pole: [0.8, -0.3, -0.5], off: { hand: [-0.16, -0.4, 0.44], pole: OFF } } },
    djemso: { cock: { hand: [0.4, 0.1, 0.08], blade: [0.3, 0.05, -0.95], twist: -0.1, pole: [0.8, -0.3, -0.5], off: { hand: [-0.3, 0.2, 0.42], pole: OFF } },
              windup: { hand: [0.08, 0.9, 0.1], blade: [0.15, -0.35, -0.92], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.2, 0.7, 0.2], pole: OFF } },   // fist high, the blade laid down the back
              smash:  { hand: [0.1, 0.12, 0.46], blade: [0.04, -0.97, 0.22], twist: 0.0, lean: 0.12, pole: [0.8, -0.3, -0.5] },
              hang:   { hand: [0.16, 0.78, 0.3], blade: [0.2, -0.4, -0.9], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.18, 0.78, 0.3], pole: [-0.6, -0.3, -0.5] } }, },
  },
};

/* The SLIDE and the WALL-RUN guards (chest space as above). The slide: the weapon hand carried out in front, blade up
   and clear of the floor, the free hand trailing low behind on the tucked leg's side. The wall-run, one guard for each
   side the wall can be on: the arm away from the wall thrown wide for balance, the arm on the wall side held in and
   forward, fingers toward the face. The blade always points away from the wall. */
const SLIDE_GUARD = {
  regular: { hand: [0.42, 0.12, 0.38], blade: [0.28, 0.78, -0.56], twist: -0.1, off: { hand: [-0.45, -0.85, -0.62], pole: OFF } },
  reverse: { hand: [0.4, 0.08, 0.34], blade: [0.2, 0.3, -0.93], twist: -0.1, pole: [0.8, -0.3, -0.5], off: { hand: [-0.45, -0.85, -0.62], pole: OFF } },
};
const WALL_GUARD = {   // wallW: the wall is on the weapon side; wallO: on the free-hand side
  regular: {
    wallW: { hand: [0.3, 0.02, 0.32], blade: [-0.2, 0.8, -0.56], twist: 0.05, off: { hand: [-0.66, 0.14, 0.04], pole: OFF } },
    wallO: { hand: [0.66, 0.14, 0.04], blade: [0.62, 0.5, -0.6], twist: -0.05, off: { hand: [-0.3, 0.02, 0.32], pole: OFF } },
  },
  reverse: {
    wallW: { hand: [0.3, 0.02, 0.32], blade: [0.1, 0.3, -0.95], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.66, 0.14, 0.04], pole: OFF } },
    wallO: { hand: [0.66, 0.14, 0.04], blade: [0.5, 0.2, -0.85], twist: 0, pole: [0.8, -0.3, -0.5], off: { hand: [-0.3, 0.02, 0.32], pole: OFF } },
  },
};
for (const grip in AIR_GUARDS) for (const form in AIR_GUARDS[grip]){
  AIR_GUARDS[grip][form].slide = SLIDE_GUARD[grip];
  Object.assign(AIR_GUARDS[grip][form], WALL_GUARD[grip]);
}
