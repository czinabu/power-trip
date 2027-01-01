// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW PEOPLE STAND when nothing is happening: everyone but the heroes you play. Edit freely.
//   · the troopers' body (enemies/mesh.js: foes, the squad, the people a mission saves) reads FOE_*: enemies/idle.js
//   · the heroes' body (game/cast.js: the story's cast, the temple's and the covert's people, a zone's townsfolk) reads
//     STAND* and CAST_MOVES: game/cast-idle.js
// The clock behind both (whose weight is on which leg, when the next small move comes) is player/anim/idling.js.

/* THE WEIGHT goes onto one leg, stays a while, and goes over to the other, the feet planted. x: how far the hips move (m),
   roll: how far they tip up over the straight leg (rad), every: s on one leg, over: how briskly it goes across (1/s) */
export const WEIGHT = { x: 0.034, roll: 0.042, every: [4, 10], over: 3.2, ready: 0.45 };   // (ready: how much of it a foe squared up to somebody shows)

/* A SMALL MOVE (below, in both lists): { dur (s), in, out (s easing into it and out of it), and any of
     chest, head   turns [pitch (+ down), yaw (+ to its left), roll]
     R, L          a hand taken somewhere, [x, y, z] (each list says in what space)
     pole          which way the elbow points (CAST: [out, up, ahead])
     gun           how much further the rifle dips (rad; less than 0 lifts it to be looked at)
     dip           the hips sink (m)
     wob           what goes on while it lasts: [part, axis, how much, times a second], part one of the above
     either        it can be done the other way round (the hands swapped, the turns mirrored)
     by            only these (FOE: the unit's kind, enemies/idle.js kindOf · CAST: a tag of the figure's) }
   `every`: s between two of them */

/* ---------------- the troopers' body ---------------- */
// R, L: in the body's own space (m, the ground at 0, facing +z, its left at -x): the shoulders at 1.74, the belt at 1.03
export const FOE_EASE = {
  every: [3.5, 9], ready: [5, 12], civ: [1.5, 5],   // (civ: a civilian's: nothing in their hands to stand with)
  low: 0.2,          // (rad) how far a rifle dips with nobody to point it at
  lowMove: 0.1,      // ...and on the move
  after: 1.2,        // s with nobody to aim at before it comes down
};
export const FOE_MOVES = [
  { id: 'over-shoulder', dur: 3, in: 0.6, out: 0.7, chest: [0, 0.42, 0], head: [0, 0.6, 0], either: true, by: ['gun', 'free', 'civ'] },
  { id: 'sky', dur: 2.6, in: 0.7, out: 0.8, chest: [-0.06, 0.1, 0], head: [-0.42, 0.25, 0.05], either: true, by: ['gun', 'free', 'civ', 'child'] },
  { id: 'neck', dur: 2.2, in: 0.4, out: 0.5, head: [0.1, 0, 0.2], wob: [['head', 2, 0.2, 0.55]], either: true, by: ['gun', 'free', 'heavy'] },
  { id: 'shoulders', dur: 1.7, in: 0.35, out: 0.5, chest: [-0.09, 0, 0], head: [0.09, 0, 0], wob: [['chest', 2, 0.05, 1.1]], by: ['gun', 'free', 'heavy', 'civ'] },
  { id: 'gun-check', dur: 3.4, in: 0.6, out: 0.6, chest: [0.03, 0.1, 0], head: [0.42, 0.06, 0.06], gun: -0.3, wob: [['gun', 0, 0.05, 0.7]], by: ['gun'] },
  { id: 'comms', dur: 3.4, in: 0.6, out: 0.6, head: [0.12, -0.12, 0.12], L: [-0.2, 1.97, 0.1], gun: 0.1, wob: [['head', 0, 0.05, 0.8]], by: ['gun'] },
  // a droid: a servo catches, or it works through a sweep
  { id: 'servo', dur: 0.9, in: 0.05, out: 0.08, head: [0, 0.2, 0.3], wob: [['head', 2, 0.07, 9]], either: true, by: ['droid'] },
  { id: 'sweep', dur: 3.2, in: 0.25, out: 0.25, wob: [['chest', 1, 0.35, 0.31], ['head', 1, 0.3, 0.31]], by: ['droid'] },
  // people with empty hands
  { id: 'hold-arm', dur: 6, in: 0.8, out: 0.8, L: [0.16, 1.3, 0.17], head: [0.12, 0.1, 0], either: true, by: ['civ', 'child'] },
  { id: 'wring', dur: 4.2, in: 0.7, out: 0.7, R: [0.05, 1.22, 0.3], L: [-0.05, 1.2, 0.27], head: [0.2, 0, 0], wob: [['R', 1, 0.02, 1.3], ['L', 1, -0.02, 1.3]], by: ['civ', 'child'] },
  { id: 'brow', dur: 2.6, in: 0.7, out: 0.7, R: [0.1, 1.98, 0.27], head: [0.16, 0, 0], wob: [['R', 0, 0.05, 0.9]], either: true, by: ['civ'] },
  { id: 'bounce', dur: 2.6, in: 0.3, out: 0.4, dip: 0.035, wob: [['dip', 0, 0.035, 2.1]], by: ['child'] },
];
// squared up to somebody, waiting its turn: only what can't be taken for a blow or a shot coming
export const FOE_READY = [
  { id: 'neck', dur: 1.5, in: 0.3, out: 0.4, head: [0.05, 0, 0.16], wob: [['head', 2, 0.14, 0.7]], either: true, by: ['gun', 'free', 'heavy'] },
  { id: 'settle', dur: 1.4, in: 0.35, out: 0.5, chest: [-0.05, 0, 0.04], head: [0.05, 0, 0], dip: 0.02, either: true, by: ['gun', 'free', 'heavy'] },
];

/* AT REST WITH A WEAPON (enemies/rest.js): how it is held with nobody to fight, by what it is. One of the list each, picked by
   chance, and now and then it goes over to another. All in the body's own space (m, as above):
     hand   where the weapon hand's fist is (a rifle: where the rifle is, at its grip) · dir: which way the weapon points from
            it (a blade's tip, a barrel's muzzle, a haft's head) · up: a rifle's top
     off    the free hand: on (m along the weapon from the fist, + toward its tip) or at, a spot · tw: where its elbow goes
     slide  how far the haft is slid through the fist, toward its head (m)
     plant  its end stands on the ground: only while they stand still (`walk`: what they do on the move)
     run    it can be run with · chest, head: turns, as a small move's · feet: how far apart they stand */
export const REST_EASE = { in: 3.2, out: 13, after: 0.7, move: 3, every: [16, 34], walk: 0.5, run: 4.2 };   // (1/s; s with nobody to fight; 1/s from one to the next; s between; m/s)
export const RESTS = {
  gun: [
    { id: 'low', hand: [0.13, 1.2, 0.27], dir: [-0.68, -0.6, 0.42], up: [-0.45, 0.8, 0.4], feet: 0.4, run: true },
    { id: 'port', hand: [0.13, 1.2, 0.36], dir: [-0.7, 0.68, 0.2], up: [0.5, 0.6, 0.6], feet: 0.4, run: true },
    { id: 'shoulder', hand: [0.27, 1.38, 0.27], dir: [0.12, 0.8, -0.58], up: [0, 0.58, 0.8], off: { at: [-0.38, 0.99, 0.1], tw: -0.6 }, chest: [0, -0.06, 0], feet: 0.5 },
  ],
  long: [
    { id: 'shoulder', hand: [0.27, 1.38, 0.27], dir: [0.12, 0.8, -0.58], up: [0, 0.58, 0.8], off: { at: [-0.38, 0.99, 0.1], tw: -0.6 }, chest: [0, -0.06, 0], feet: 0.5 },
    { id: 'low', hand: [0.13, 1.2, 0.27], dir: [-0.68, -0.52, 0.5], up: [-0.45, 0.8, 0.4], feet: 0.4, run: true },
  ],
  sword: [
    { id: 'shoulder', hand: [0.25, 1.56, 0.29], dir: [0.16, 0.72, -0.68], off: { at: [-0.24, 1.07, 0.15], tw: -1.1 }, chest: [0, -0.08, 0], feet: 0.5 },
    { id: 'planted', hand: [0.03, 1.2, 0.36], dir: [-0.02, -1, 0.04], off: { on: -0.1, tw: 0.4 }, plant: true, walk: 'shoulder', feet: 0.15 },
  ],
  maul: [
    { id: 'planted', hand: [0.04, 1.36, 0.42], dir: [-0.02, -1, 0.06], off: { on: -0.09, tw: 0.4 }, plant: true, walk: 'shoulder', chest: [0.08, 0, 0], head: [-0.05, 0, 0], feet: 0.2 },
    { id: 'shoulder', hand: [0.24, 1.62, 0.36], dir: [0.14, 0.72, -0.68], off: { at: [-0.3, 1.0, 0.12], tw: -0.6 }, chest: [0, -0.08, 0], feet: 0.6 },
  ],
  greatsword: [
    { id: 'planted', hand: [0.04, 1.36, 0.42], dir: [-0.02, -1, 0.04], off: { on: -0.16, tw: 0.4 }, plant: true, walk: 'shoulder', chest: [0.06, 0, 0], head: [-0.05, 0, 0], feet: 0.2 },
    { id: 'shoulder', hand: [0.24, 1.62, 0.36], dir: [0.14, 0.72, -0.68], off: { at: [-0.3, 1.0, 0.12], tw: -0.6 }, chest: [0, -0.08, 0], feet: 0.6 },
  ],
  pike: [
    { id: 'planted', hand: [0.44, 1.32, 0.26], dir: [0.03, 1, -0.02], slide: -0.7, off: { at: [-0.24, 1.07, 0.15], tw: -1.1 }, plant: true, walk: 'carried', chest: [0, -0.05, 0], feet: 0.45 },
    { id: 'carried', hand: [0.4, 1.3, 0.26], dir: [0.05, 0.98, -0.18], slide: -0.45, feet: 0.4 },
  ],
  pistol: [
    { id: 'clasped', hand: [0.07, 1.06, 0.26], dir: [-0.3, -0.94, 0.1], off: { at: [0.0, 1.09, 0.31], tw: 0.5 }, feet: 0.1 },
    { id: 'side', hand: [0.33, 0.98, 0.05], dir: [0.03, -0.97, 0.22], off: { at: [-0.38, 0.99, 0.1], tw: -0.6 }, feet: 0.45 },
  ],
  deto: [
    { id: 'weighed', hand: [0.2, 1.24, 0.33], dir: [-0.3, 0.75, 0.58], off: { at: [-0.38, 0.99, 0.1], tw: -0.6 }, feet: 0.45 },
  ],
  saber: [
    { id: 'low', hand: [0.4, 1.06, 0.12], dir: [0.34, -0.66, -0.67], off: { at: [-0.4, 0.99, 0.08], tw: -0.6 }, feet: 0.5 },
  ],
  staff: [
    { id: 'across', hand: [0.0, 1.06, 0.31], dir: [-0.97, 0.24, 0.03], feet: 0.5 },
  ],
  // a riot shield stood on its foot, the hand on its rim; on the move it is carried as it always is
  shield: { at: [-0.36, 0.71, 0.4], hand: [-0.34, 1.42, 0.34], tw: -0.4 },
};

/* THE READY STANCE: how a fighter on that body stands between blows, squared up to somebody (enemies/ready.js), by what it
   holds. Low and still enough that nothing in it can be read as a blow starting: a weapon is never raised above the chest.
     stance  how wide the feet stand, the weapon side back (as enemies/gait.js FIGHTS)
     drop    how far the hips sink (m) · lean: the trunk over the front foot · twist: + draws the weapon shoulder back
     carry   the weapon arm between blows [raise (- up), out (- across)], in place of [-0.35, 0]
     off     the free hand, from its own shoulder [+ across, up, ahead] (m) and tw, the turn that sets its elbow
     clasp   ...which closes on the grip to block, this far up it from the sword hand (m)
     haft    ...or that hand closed on the weapon, this far along it from the other hand (m, - toward the head of it), `tilt`: how the weapon is turned in the fist
     wrist   how far the wrist brings the point up between blows (rad, - up): straight again as one starts, and in a block
     bob     [how far (m), times a second] the hips ride up and down: light on its feet, or heavy
     aims    it keeps the stance through its shots too */
export const READY_IN = 5, READY_OUT = 14;   // how fast it settles into the stance, and out of it into a blow (1/s)
export const READY_RUN = [3.4, 5.2];         // m/s: walking it keeps the stance, running it lets it go
export const READY = {
  sword:      { stance: 0.85, drop: 0.07, lean: 0.12, twist: 0.28, carry: [-0.75, -0.1], off: { at: [0.0, -0.3, 0.46], tw: 0.5 }, clasp: 0.13, wrist: -1.15, bob: [0.012, 0.85] },
  shield:     { stance: 0.9, drop: 0.09, lean: 0.1, twist: 0.1, carry: [-0.6, 0.15], wrist: -1.3, bob: [0.008, 0.6] },
  maul:       { stance: 1.15, drop: 0.08, lean: 0.16, twist: 0.2, carry: [-0.75, -0.5], haft: { at: -0.42, tw: 0.4 }, bob: [0.014, 0.42] },
  greatsword: { stance: 1.1, drop: 0.08, lean: 0.1, twist: 0.22, carry: [-0.95, -0.5], haft: { at: 0.17, tw: 0.4, tilt: -0.35 }, bob: [0.014, 0.48] },
  pike:       { stance: 1.1, drop: 0.1, lean: 0.12, twist: 0.3, carry: [-0.6, -0.3], haft: { at: -0.4, tw: 0.4, tilt: -1.1 }, bob: [0.012, 0.75] },
  pistol:     { stance: 0.6, drop: 0.02, lean: 0, twist: 0.12, carry: [-0.8, -0.05], aims: true },
  deto:       { stance: 0.8, drop: 0.05, lean: 0.06, twist: 0.25, carry: [-0.6, -0.1], off: { at: [-0.02, -0.3, 0.46], tw: 0.5 }, bob: [0.008, 0.7] },
  gun:        { stance: 0.85, drop: 0.06, lean: 0.13, twist: 0, aims: true, bob: [0.005, 0.5] },
  long:       { stance: 1.1, drop: 0.1, lean: 0.14, twist: 0, aims: true },
};
// a saber or a staff duellist's stance is its form's (data/foe-stances.js); this is only how it breathes in it
export const FORM_BOB = { ataru: [0.022, 1.15], juyo: [0.02, 1.05], jarkai: [0.018, 1], vaapad: [0.014, 0.8], makashi: [0.012, 0.9], shien: [0.012, 0.8],
  soresu: [0.006, 0.45], djemso: [0.008, 0.5], other: [0.01, 0.7] };

/* BLOCKING: what the body does as its weapon goes out to meet a cut (the weapon's own pose: data/duel.js BLOCK_POSE), by the
   line the cut comes in on, on top of the stance it stands in. The shoulder goes in behind the weapon, never away from it.
     chest  [over the front foot, turn (+ draws the weapon shoulder back), tilt (+ toward the off side)]
     drop   how far the hips sink (m) · stance: how wide the feet set */
export const BLOCK_BODY = {
  R:  { chest: [0.06, -0.12, -0.1], drop: 0.07, stance: 1.2 },    // on its weapon side: the shoulder driven in behind it
  L:  { chest: [0.08, -0.34, 0.1], drop: 0.08, stance: 1.2 },     // across itself: the weapon shoulder comes right round
  H:  { chest: [-0.04, -0.08, 0], drop: 0.15, stance: 1.3 },      // overhead: under it, on bent knees
  Lo: { chest: [0.26, -0.2, 0.04], drop: 0.17, stance: 1.35 },    // at the legs: down over it
};
export const BLOCK_IN = 20, BLOCK_OUT = 7, BLOCK_LEGS = 10, BLOCK_HOLD = 0.4;      // 1/s; s it stays set after a block it wasn't seen to read
// how much of that each form puts into it (a fencer barely moves, Djem So takes it on the whole body), and who takes the hilt in both hands
export const BLOCK_FORM = { makashi: 0.45, soresu: 0.8, djemso: 1.3, juyo: 1.15, ataru: 1.1, vaapad: 0.9 };
export const BLOCK_BOTH = { shiicho: 1, niman: 1, soresu: 1, shien: 1 };
// the blow landing on the block: the body gives (chest back, hips down m) and pushes out of it again, over about `t` s
export const BLOCK_GIVE = { chest: -0.13, drop: 0.06, t: 0.32 };
// a riot shield that has just been struck: shoulder in behind it, and it is held there `t` s
export const SHIELD_SET = { chest: [0.22, 0.24, 0], drop: 0.14, stance: 1.35, t: 1.2, up: 0.1, back: 0.08 };

/* ---------------- the heroes' body ---------------- */
/* the ways to stand. L, R: where that wrist rests, in the chest's own space (m: the shoulders at y 0.32, the belt near -0.24,
   the breastbone at z 0.17, its left at -x), and which way its elbow points (pole). A hand with none hangs at the side.
   lean: the trunk's pitch · talk: the hands it lets go of when it speaks (the right one always does the talking) */
export const STANDS = {
  easy: {},
  folded: { L: [0.07, 0, 0.22], R: [-0.1, 0.05, 0.27], pole: [0.7, -0.75, -0.1], talk: 'R' },
  sleeves: { L: [0.0, -0.13, 0.24], R: [0.0, -0.09, 0.28], pole: [0.8, -0.5, -0.15], talk: 'R' },
  clasped: { L: [-0.02, -0.25, 0.25], R: [0.03, -0.21, 0.27], pole: [0.8, -0.3, -0.3], talk: 'R' },
  behind: { L: [-0.02, -0.2, -0.24], R: [0.04, -0.17, -0.27], pole: [0.9, 0, -0.5], lean: -0.03, talk: 'R' },
  belt: { L: [-0.17, -0.2, 0.2], pole: [1, -0.1, -0.5], talk: '' },
  thumbs: { L: [-0.15, -0.19, 0.22], R: [0.15, -0.19, 0.22], pole: [1, -0.1, -0.5], lean: -0.02, talk: 'R' },
  hips: { L: [-0.25, -0.17, 0.08], R: [0.25, -0.17, 0.08], pole: [1, 0, -0.35], talk: 'R' },
  holdarm: { L: [0.17, -0.02, 0.2], pole: [0.7, -0.7, 0], lean: 0.03, talk: 'L' },
};
// how each of the story's cast stands (data/cast.js). Anyone not here: by what they are (STANDS_OF)
export const CAST_STAND = {
  'MASTER VAEL': 'sleeves', 'THE KNIGHT': 'sleeves', 'ILSA VENN': 'behind', 'TARN ODO': 'folded', 'SERA QUILL': 'clasped', 'GENERAL KAST': 'behind', 'CAPTAIN DACE': 'belt',
  'THE MANDALORIAN': 'thumbs', 'THE ARMORER': 'clasped', 'KAEL VARR': 'folded', 'SKYE': 'hips', 'BRAKKA': 'folded', 'OSSIK VANE': 'belt',
};
export const STANDS_OF = {
  master: ['sleeves', 'behind', 'clasped'], knight: ['belt', 'sleeves', 'behind', 'folded'], archivist: ['sleeves', 'clasped'],
  youngling: ['easy', 'holdarm', 'behind'], pupil: ['easy'], foundling: ['easy', 'holdarm', 'behind'], clan: ['folded', 'thumbs', 'belt', 'hips'],
  jedi: ['belt', 'sleeves'], mando: ['thumbs', 'folded'], town: ['easy', 'folded', 'belt', 'clasped', 'holdarm', 'hips'],
};
// R, L: as STANDS. The hand goes there from wherever the stand has it, and back
export const CAST_EVERY = [5, 13];
export const CAST_MOVES = [
  { id: 'look', dur: 3.6, in: 0.8, out: 0.9, chest: [0, 0.16, 0], head: [0, 0.5, 0], either: true },
  { id: 'sky', dur: 3, in: 0.8, out: 0.9, chest: [-0.05, 0.05, 0], head: [-0.32, 0.2, 0.04], either: true },
  { id: 'sigh', dur: 2.6, in: 0.9, out: 1.1, chest: [-0.07, 0, 0], head: [0.1, 0, 0] },
  { id: 'chin', dur: 5, in: 0.8, out: 0.8, R: [0.07, 0.26, 0.24], head: [0.14, 0.08, 0.06], by: ['face'], not: ['child'] },
  { id: 'palm', dur: 3.4, in: 0.7, out: 0.7, R: [0.06, 0.02, 0.36], head: [0.34, -0.1, 0], by: ['person'] },
  { id: 'bracer', dur: 3.4, in: 0.6, out: 0.6, R: [0.08, -0.02, 0.36], L: [0.0, 0.0, 0.33], head: [0.36, -0.06, 0], wob: [['L', 0, 0.025, 1.2]], by: ['mando'] },
  { id: 'helm', dur: 2.9, in: 0.75, out: 0.75, R: [0.22, 0.46, 0.15], pole: [0.45, -1, 0.35], head: [0.08, -0.15, 0.06], by: ['helmet'] },
  { id: 'rock', dur: 3, in: 0.4, out: 0.5, dip: 0.025, wob: [['dip', 0, 0.025, 1.5], ['chest', 2, 0.04, 0.75]], by: ['child'] },
];
