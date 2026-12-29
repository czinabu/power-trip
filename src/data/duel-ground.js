// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GROUND IN A DUEL — who gives it, and how a duellist moves over it (enemies/duel-ground.js). Distances in metres.
   The rule: a blow you take or block costs you ground, one you parry doesn't. The same holds for the foe. */

/* GIVE — how far each outcome drives the one who came off worse. The body slides there, fast off the blow and easing out
   (`drag`, the same as the hero's own feet), and nothing stacks: a second blow tops the slide up, it doesn't add to it. */
export const GIVE = {
  drag: 9,
  foe: {                 // a duellist (its walls and the arena's edge still stop it)
    block: 0.32,         // your cut on its guard
    late: 0.45,          // ...that only just got there
    wide: 0.75,          // ...and was knocked wide
    cut: 0.4,            // a cut that got through a tired guard
    past: 0.12,          // ...one its own attack comes on through: barely
    parried: 0.55,       // you parried its strike
    rally: 0.2,          // ...and it keeps the exchange going
  },
  finisher: 1.6,         // × for a finisher or a heavy blow on its guard
  weight: [0.8, 1.35],   // × your form's weight (Djem So drives, Ataru doesn't), kept inside this
  named: 0.8,            // × for a named blade or a boss: harder to shift
  dust: 0.5,             // from this far on, its feet scuff the floor
  hero: {
    block: 0.42,         // a melee blow on your guard
    clean: 0.28,         // ...met square on the line you steered to
    beaten: 0.7,         // ...on the wrong side
    beskar: 0.4,         // the Mandalorian's armoured guard
    heavy: 1.6,          // the most a heavy weapon multiplies any of them by
    hit: 0.55,           // a melee blow that lands
    parry: 0.08,         // a parry: you hold your ground
    mashed: 0.4,         // your mash read and thrown off
    aside: 0.12,         // your cut beaten aside by its attack
    sentBack: 0.55,      // duel mode: the other player parried you
  },
};

/* ROOM FOR THE BLADE — a saber's blow on anybody left standing by it drives him back to the blade's length (CONTACT.blade in
   data/movement.js, from the edge of his body), and a small step however far off he is. */
export const BLADE_ROOM = { step: 0.22, most: 1.1, heavy: 0.6, near: 1 };   // the least and the most of it (m) · × for a brute · not past this far (m) beyond the blade's length

/* FEET — squared off with a hero, a duellist picks something to do with its feet every beat, by its form and by how the
   fight stands. It never slides while its blade is coming down, so a strike still reads. Only profiles with `footwork`. */
export const FEET = {
  beat: [0.45, 1.1],     // s between one choice and the next
  slant: { back: 0.8, press: 0.35 },   // how much of a step back, or in, goes round you as well
  measure: 0.5,          // while it measures you before a string: how firmly it mends the distance against circling
  accel: 14,             // m/s²
  speed: { circle: 1.9, back: 1.9, press: 2.2, hold: 0 },
  ring: 0.1,             // the spacing it likes: this far beyond its reach
  drift: 0.35,           // how firmly a circling step also mends the distance
  near: 0.62, far: 1.3,  // nearer than near × its reach it gives ground; further out than this past it, it comes in
  still: 0.2,            // s before the strike its feet are planted
  windup: 0.75,          // × speed while it winds up
  open: 0.25,            // × speed while it stands open after a swing (your opening is still there)
  cutOff: 0.6,           // chance it circles to meet the way you are strafing
  clear: 0.9,            // floor it wants clear around where it is going
  crowd: 1.7,            // ...and from its friends
  turn: 7,               // rad/s it turns to keep you in front of it
  want: { circle: 5, back: 1.4, press: 1.4, hold: 1.4 },
  group: { near: 8, pace: 0.6 },   // with a friend this close it is no duel: no pressing, slower feet, and it turns with you no faster than it ever did
  // the state of the fight, × what it wants
  tired: { back: 3, press: 0.3 },     // its breath or its guard is going: it makes room
  winning: { press: 3, back: 0.4 },   // you are out of breath or reeling: it comes on
  // each form's own feet
  form: {
    ataru:   { circle: 1.5, hold: 0.2, pace: 1.25 },
    juyo:    { press: 2, hold: 0.3, pace: 1.1 },
    vaapad:  { press: 1.6 },
    jarkai:  { circle: 1.2, press: 1.4 },
    makashi: { back: 1.8, press: 1.6, circle: 0.8 },   // the fencer: in and out
    soresu:  { hold: 2.5, back: 1.6, press: 0.3, pace: 0.8 },
    djemso:  { press: 2.4, back: 0.5, pace: 0.9 },
    shien:   { press: 1.6, back: 0.7 },
  },
};
