// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE STANCES: how a duellist holds its guard in its form (data/foe-forms.js), so the forms read apart at a glance
// before the tag does. enemies/foestance.js plays them; tools/enemy-lab.html ?set=forms lines every form up side by side.

/* EACH FORM'S GUARD — on top of data/duel.js GUARD_POSE / BLOCK_POSE (the line a guard covers still reads the same:
   the weapon stays on that side, the crescent sits there). Every key is optional.
     arm    [raise, out] added to the weapon arm on every guarded line (raise −: higher; out +: out to its side, −: across)
     guard  per line (R L H Lo) the arm's own [raise, out], in place of the shared guard; block: the same for a block
     wrist  per line [tip, turn]: the saber's angle in the fist (tip −: the blade stands up off a forward fist; turn ±:
            laid across). A cut or a bind puts the wrist straight again (the cuts are aimed down the arm)
     grip   'reverse': the blade runs back past the forearm, Ahsoka style, in the guard, the cuts and the binds alike
     twist  the chest's turn in the guard (+ draws the weapon shoulder back: coiled; −: the weapon side leads, side-on)
     lean   the chest's pitch (+ over the front foot)
     drop   how far the hips sink (m): a low stance
     off    the free hand: 'hilt' (both hands on the hilt), or a held pose from OFF_HAND
     wind   [raise, out] added to every wind-up's chamber (Djem So hauls back higher; Ataru winds low)
     ready  how it squares up before a blow is struck: the last beat of its entrance (game/duel-draw.js), and on the field
            while you are still out of its reach. The form's signature guard, as the heroes hold it (data/poses.js SABER_GUARDS):
              hand   the sword fist, from the point midway between the shoulders [weapon side +, up, forward] (m; the arm
                     is 0.79 long, the shoulders some 0.3 out) · blade: which way the blade points from it (same axes)
              tw     the turn of the sword arm that sets where its elbow points
              two    both hands on the hilt; else off: where the free hand is, as OFF_HAND
              twist, lean, drop: as above, in its place · feet: how wide it stands (0.8: a guard's)
     hold   per line, the guard's own `hand` / `blade` / `tw` in place of `guard` and `wrist`: a two-handed form's, so that
            both hands reach the hilt and the arms stay out of the face
   Shii-Cho and Niman keep the plain guard: the shared poses with a straight wrist turned up a little. */
const UP = { R: [-1.05, 0], L: [-1.05, 0], H: [0.05, -1.35], Lo: [0.55, 0] };   // the default wrist: a blade stood up off the fist
export const FOE_STANCE = {
  // I — a plain, square guard: the shared poses, the blade stood up off the fist
  shiicho: { ready: { hand: [0.03, -0.42, 0.42], blade: [-0.03, 0.56, 0.83], tw: -0.5, two: true, twist: 0.04, lean: 0.03, drop: 0.05, feet: 0.7 },
             wrist: UP, off: 'rest' },
  // II — the fencer: side-on, weapon side leading, arm out long toward you, the point angled up at your eyes, the free
  // hand raised behind for balance
  makashi: { ready: { hand: [0.36, -0.3, 0.6], blade: [0.3, 0.24, 0.92], tw: -0.2, off: { at: [0.02, -0.42, -0.3], tw: 1.2 }, twist: -0.5, lean: 0, drop: 0, feet: 0.45 },
             twist: -0.6, lean: 0.04, off: 'fencer',
             guard: { R: [-1.35, 0.55], L: [-1.45, -0.35], H: [-1.95, 0.1], Lo: [-1.0, -0.05] },
             wrist: { R: [-0.7, 0.6], L: [-0.55, 0], H: [-0.25, -0.9], Lo: [0.2, 0] } },
  // III — the wall: square, the blade held high and forward in front of the face, the free hand out ahead of it
  soresu:  { ready: { hand: [0.32, 0.3, 0.2], blade: [-0.62, 0.12, 0.78], tw: -1.3, off: { at: [-0.46, -0.24, 0.54], tw: -0.3 }, twist: 0.6, lean: 0.02, drop: 0.12, feet: 1.15 },
             twist: 0.05, lean: 0.06, drop: 0.06, off: 'ward',
             guard: { R: [-1.5, 0.3], L: [-1.55, -0.5], H: [-2.2, 0.0], Lo: [-1.05, -0.3] },
             wrist: { R: [-1.35, 0.2], L: [-1.35, -0.2], H: [0.1, -1.45], Lo: [0.4, 0] } },
  // IV — the acrobat: low and coiled, weight forward, the blade drawn back alongside the body, the free hand out
  ataru:   { ready: { hand: [0.14, -0.42, 0.36], blade: [-0.62, 0.64, 0.46], tw: -0.6, two: true, twist: 0.36, lean: 0.14, drop: 0.16, feet: 1.05 },
             twist: 0.4, lean: 0.22, drop: 0.2, off: 'spring',
             guard: { R: [-0.65, 0.4], L: [-1.5, -1.2], H: [-2.5, -0.2], Lo: [-0.55, -0.6] },
             wrist: { R: [-2.3, 0], L: [-1.6, -0.9], H: [-0.1, -1.3], Lo: [0.5, 0] }, wind: [0.25, 0.1] },
  // V — the knight: both hands on the hilt, the blade raised high, square to you and heavy
  djemso:  { ready: { hand: [0.24, -0.1, 0.3], blade: [0.12, 0.95, -0.28], tw: -0.9, two: true, twist: 0.3, lean: 0.03, drop: 0.07, feet: 0.95 },
             twist: 0.12, drop: 0.05, off: 'hilt',
             guard: { R: [-1.45, 0.05], L: [-1.45, -0.75], H: [-2.1, -0.45], Lo: [-0.95, -0.6] },
             hold: { R: { hand: [0.22, -0.16, 0.38], blade: [0.2, 0.95, 0.22], tw: -0.6 }, L: { hand: [-0.08, -0.16, 0.42], blade: [-0.35, 0.92, 0.18], tw: -0.5 },
                     H: { hand: [0.3, 0.32, 0.3], blade: [-0.84, 0.46, 0.28], tw: -1.2 }, Lo: { hand: [0.06, -0.48, 0.4], blade: [-0.35, -0.6, 0.72], tw: -0.4 } },
             wrist: { R: [-1.05, 0], L: [-1.05, 0], H: [0.0, -1.3], Lo: [0.5, 0] }, wind: [-0.25, 0] },
  // V — Shien: the reverse grip, the arm held low and forward with the blade running back up along it
  shien:   { ready: { hand: [0.42, -0.42, 0.3], blade: [0.25, 0.3, -0.92], tw: -0.5, off: { at: [-0.22, -0.2, 0.56], tw: 0.2 }, twist: 0.3, lean: 0.1, drop: 0.12, feet: 1 },
             grip: 'reverse', twist: 0.25, lean: 0.08, drop: 0.08, off: 'ward',
             guard: { R: [-0.95, 0.55], L: [-1.4, -0.7], H: [-2.4, 0.1], Lo: [-1.6, -0.5] },
             wrist: { R: [0.35, 0], L: [0.35, -1.4], H: [0.25, -1.4], Lo: [0.2, 0.4] } },
  // VI — the balance of them all: the plain guard
  niman:   { ready: { hand: [0.3, -0.4, 0.42], blade: [-0.28, 0.72, 0.62], tw: -0.5, off: { at: [-0.2, -0.24, 0.58], tw: 0.2 }, twist: 0.18, lean: 0.03, drop: 0.06, feet: 0.8 },
             wrist: UP, off: 'rest' },
  // VII — savage: pitched forward, the blade cocked high and back, the free hand clawed out
  juyo:    { ready: { hand: [0.42, -0.5, 0.36], blade: [0.12, -0.4, 0.9], tw: -0.5, off: { at: [-0.36, 0.02, 0.36], tw: 0.6 }, twist: 0.3, lean: 0.24, drop: 0.14, feet: 1.15 },
             twist: 0.45, lean: 0.18, drop: 0.08, off: 'claw',
             guard: { R: [-2.3, 0.55], L: [-2.0, -1.0], H: [-2.6, 0.3], Lo: [-1.0, -0.2] },
             wrist: { R: [0.75, 0.2], L: [0.4, -0.6], H: [0.3, -1.5], Lo: [0.4, 0.2] }, wind: [-0.2, 0.15] },
  // VII — Vaapad: Juyo's poise held back, the blade up and waiting
  vaapad:  { ready: { hand: [0.16, -0.2, 0.36], blade: [0.04, 1, 0.04], tw: -0.6, two: true, twist: 0.14, lean: 0.04, drop: 0.05, feet: 0.8 },
             twist: 0.2, lean: 0.08, drop: 0.06, off: 'claw', arm: [-0.25, 0.1], wrist: UP },
  // JAR'KAI — a saber in each hand (enemies/foestance.js gives it the second one): low and coiled, the weapon blade up at
  // you and the off hand's held out ahead with its own blade up, the pair splitting your lines. Its cuts are answered by
  // the off arm, the same cut mirrored a beat behind (`follow`, s)
  jarkai:  { ready: { hand: [0.36, 0.04, 0.22], blade: [-0.2, 0.62, 0.76], tw: -1.0, off: { at: [0.04, -0.3, 0.6], tw: 0.5 }, twist: 0.3, lean: 0.14, drop: 0.12, feet: 1 },
             twist: 0.2, lean: 0.14, drop: 0.12, off: 'pair', follow: 0.13,
             guard: { R: [-1.2, 0.45], L: [-1.45, -0.6], H: [-2.2, 0.05], Lo: [-0.7, -0.35] },
             wrist: UP },
  // THE SABER STAFF on a one-bladed body: carried two-handed and low across the body
  staff:   { ready: { hand: [0.14, -0.42, 0.36], blade: [-0.75, 0.5, 0.4], tw: -0.5, two: true, twist: 0.15, lean: 0.06, drop: 0.08, feet: 0.95 },
             twist: 0.1, drop: 0.08, off: 'hilt', arm: [0.1, -0.3], wrist: { R: [-0.2, -1.2], L: [-0.2, -1.2], H: [0.1, -1.4], Lo: [0.4, -1.1] } },
};

/* THE FREE HAND (the acolyte's left arm): where the hand is held while it guards, from its shoulder in metres
   [− out to its left / + across, up, forward], and `tw` the turn of the arm that sets where the elbow points (the
   two-bone reach the staff's hands use: enemies/mesh.js reachPose). Eased in over the arm's own swing. */
export const OFF_HAND = {
  rest:   { at: [-0.1, -0.66, 0.2],   tw: 0.2 },    // loose at its side, a little forward
  fencer: { at: [-0.32, 0.12, -0.28], tw: 1.6 },    // raised behind, the hand up over the shoulder
  ward:   { at: [0.14, -0.18, 0.66],  tw: 0.3 },    // out ahead, open, warding
  spring: { at: [-0.5, -0.4, 0.3],    tw: 0.5 },    // out to the side, low, for balance
  claw:   { at: [0.02, -0.08, 0.52],  tw: 0.9 },    // up and forward, bent, clawed
  under:  { at: [0.02, 0.32, 0.42],   tw: 0.6 },    // up under a high block, by the hands that can't reach the hilt there
  pair:   { at: [0.04, -0.3, 0.6],    tw: 0.5 },    // Jar'Kai: out ahead and a little low, its own saber up
};
// two hands: where the off hand closes on the hilt (in the saber's own frame: up the hilt from the sword hand, toward the
// pommel), how far behind it the wrist sits, how far it may stretch (the arm's length and that: any further and the hand would
// hang in the air short of the hilt), and how fast it takes hold or lets go
export const TWO_HAND = { at: [0, 0.125, 0.0], wrist: 0.04, reach: 0.82, rate: 12, tw: 0.4 };

/* THE STAFF (the magnaguard's electrostaff, held in both hands): its guard held ACROSS the body, one end high and one
   low, instead of upright at its side. [rotation.z, rotation.x] per line, in place of data/duel.js GUARD_POSE.staff,
   and the staff drawn in toward the body's middle (`at`, m: [across −, up, forward]) while it guards. Read from the
   front like a saber's guard: R stood up on its weapon side, L leant across the other way, H level over the head, Lo
   level across the knees (`lift`, m: how far the staff is raised or lowered on that line). */
export const STAFF_STANCE = {
  guard: { ready: [0.95, 0.4], R: [-0.3, 0.35], L: [0.75, 0.45], H: [1.57, 0.3], Lo: [1.57, -0.2] },
  lift: { H: 0.55, Lo: -0.45 },
  at: [-0.3, 0.02, 0.12],
  twist: 0.15, drop: 0.06,
};
/* BEHIND A SHIELD the sword stays on its own side of it, whichever line it watches: the point forward past the rim */
export const SHIELD_GUARD = { R: [-1.0, 0.45], L: [-0.95, 0.2], H: [-1.9, 0.35], Lo: [-0.6, 0.3] };
// how fast the body settles into its stance (and out of it, into a cut)
// (hold: a pose of `ready` or `hold` coming on, off: let go of into a blow or a block, move: going from one to the next)
export const STANCE_RATE = { body: 7, wrist: 12, hold: 9, off: 45, move: 10 };
export const READY_FAR = 15;   // m: it squares up to you from this far off
