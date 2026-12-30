// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HERO POSES — guards, swing keyframes and weapon holds, authored as "hand here, blade pointing there".
//
// Coordinates are CHEST space (see src/player/anim/ik.js): +x is the weapon-hand side, +y up, +z the way the hero
// faces; the chest joint sits about a forearm above the belt (y −0.3 ≈ belt, 0.32 = shoulders, 0.55 ≈ eyes).
//   hand  — where the weapon hand's wrist goes                blade — which way the blade points (any length)
//   pole  — which way the elbow points (default down & out)    two   — the off hand closes on the hilt
//   off   — { hand, pole } for a free off hand (a Force palm, balance) when not two-handed
//   twist — upper-body turn (+ = weapon side back→front)      torso — hip-to-ribs turn   lean — whole-body pitch
//   gaze  — how much of that turn the head undoes, so a side-on guard still looks at the foe (0 = head turns with the chest)
//   sink  — the hips settle this much lower while the guard is held (a lower base on top of the form's footwork crouch)
//   offBlade — Jar'Kai only: which way the OFF hand's saber points (the off hand itself is `off`). Left out, it mirrors
//           the main blade across the body (anim/saber.js), so a borrowed pose still holds both blades sensibly
// Pose sets key off hold + grip + form (docs/animation-guidelines.md), so a new weapon or form is new data here.

/* each stance in data/stances.js names its form; the darksaber is its own (Mando) form */
export const FORM_OF = { shiicho: 'shiicho', makashi: 'makashi', soresu: 'soresu', ataru: 'ataru', niman: 'niman', djemso: 'djemso', shien: 'shien', juyo: 'juyo', vaapad: 'vaapad', staff: 'staff', jarkai: 'jarkai', darksaber: 'darksaber' };

/* FOOTWORK per form — crouch (hip drop), splay (feet apart), lead (staggered feet), lean (forward pitch),
   width (robe flare), roll (an optional side lean of the torso, + to the left), shift and sit (the hips carried off
   centre: - to the right, and back). Read when the hero is settled and planted. (atEase is the cutscene stand: anim/ease.js)
   back — how far the rear foot is turned out (rad), as a swordsman's is; lead below 0 puts the weapon-side foot in front
   walk (optional) — the GUARD WALK, moving with the guard up (RMB): base = share of the stance's width and stagger the
   feet keep in the stride, amp/lift scale the step length and foot lift, crouch and shift = the shares of the stance's
   hip drop and off-centre hips kept on the move */
export const FOOTWORK = {
  shiicho:   { crouch: -0.08, splay: 0.22, lead: 0.24, back: 0.3, lean: 0.01, width: 1.05,
               walk: { base: 0.8, amp: 0.74, lift: 0.75, crouch: 0.7 } },   // square and athletic, feet under the shoulders (guard walk: plain, even steps square to the foe)
  makashi:   { crouch: -0.08, splay: 0.03, lead: -0.36, back: 0.75, lean: 0.0,  width: 0.9,
               walk: { base: 1.0, amp: 0.56, lift: 0.45, crouch: 0.95 } },   // a fencer's line: the sword foot leads, the heels on one line, the rear foot turned out, upright (guard walk: a fencer's advance and retreat: short, gliding, the lead foot always ahead)
  soresu:    { crouch: -0.2, splay: 0.36, lead: 0.5, back: 0.6, lean: 0.0,  width: 1.2,
               walk: { base: 0.9, amp: 0.58, lift: 0.5, crouch: 0.8 } },   // Obi-Wan's wide, low, side-on stance, upright over it (guard walk: Obi-Wan's: a low side-on shuffle that never gives up the stance)
  ataru:     { crouch: -0.17, splay: 0.14, lead: 0.42, back: 0.2,  lean: 0.08, width: 0.86,
               walk: { base: 0.6, amp: 0.82, lift: 0.95, crouch: 0.65 } },   // coiled, on the balls of the feet (guard walk: light and springy, up on the toes, ready to leap)
  niman:     { crouch: -0.1,  splay: 0.26, lead: 0.28, back: 0.4, lean: 0.02, width: 1.1,
               walk: { base: 0.75, amp: 0.72, lift: 0.7, crouch: 0.7 } },   // balanced and easy, ready to move or cast (guard walk: easy and balanced, nothing wasted)
  djemso:    { crouch: -0.13, splay: 0.38, lead: 0.08, back: 0.3, lean: 0.05, width: 1.3,
               walk: { base: 0.85, amp: 0.66, lift: 0.55, crouch: 0.85 } },   // wide, rooted, square to the foe (guard walk: rooted and heavy: short, flat-footed steps that keep the wide base)
  shien:     { crouch: -0.19, splay: 0.3, lead: 0.44, back: 0.4,  lean: 0.07, width: 1.2,
               walk: { base: 0.8, amp: 0.68, lift: 0.6, crouch: 0.8 } },   // low and coiled, weight forward over the lead foot (guard walk: low and coiled, the weight carried over the lead foot)
  juyo:      { crouch: -0.23, splay: 0.3,  lead: 0.52, back: 0.35, lean: 0.15,  width: 1.15,
               walk: { base: 0.7, amp: 0.74, lift: 0.6, crouch: 0.8 } },   // pitched forward and low, a predator about to spring (guard walk: a predator's stalk: low, quick and quiet)
  vaapad:    { crouch: -0.09, splay: 0.24, lead: 0.26, back: 0.45,  lean: 0.03, width: 1.2,
               walk: { base: 0.85, amp: 0.62, lift: 0.55, crouch: 0.9 } },   // Mace Windu's: upright, balanced, utterly still (guard walk: Mace Windu's: upright, deliberate, every step placed)
  staff:     { crouch: -0.15,  splay: 0.44,  lead: 0.32, back: 0.5,  lean: 0.03, width: 1.3,
               walk: { base: 0.8, amp: 0.66, lift: 0.6, crouch: 0.8 } },   // the saber staff: wide and planted, the off foot a step ahead (guard walk: wide and planted, the staff's reach kept between him and the foe)
  jarkai:    { crouch: -0.18,  splay: 0.34, lead: 0.4, back: 0.45,  lean: 0.06, width: 1.2,    // Jar'Kai, both regular: knees well bent, the left foot a long step ahead, one blade high and one low
               walk: { base: 0.8, amp: 0.66, lift: 0.6, crouch: 0.55 } },
  jarkaiRev: { crouch: -0.18, splay: 0.38,  lead: 0.24, lean: 0.07, width: 1.25,   // Jar'Kai, both reverse (Ahsoka, Maul): wide, low and nearly square, coiled over the balls of the feet
               walk: { base: 0.8, amp: 0.66, lift: 0.65, crouch: 0.55 } },
  jarkaiMix: { crouch: -0.18, splay: 0.4, lead: 0.3, lean: 0.08, width: 1.3, shift: -0.2, sit: 0.08,   // Jar'Kai, mixed grip: the shield side a step ahead, the weight sat back over the bent right knee
               walk: { base: 0.6, amp: 0.64, lift: 0.6, crouch: 0.6, shift: 0.3 } },
  jarkaiCalm: { crouch: -0.04, splay: 0.2, lead: 0.16, lean: 0, width: 1.1,         // Jar'Kai out of a fight, any grip: stood tall, weight on the back foot
               walk: { base: 0.6, amp: 0.8, lift: 0.8, crouch: 1 } },
  darksaber: { crouch: -0.12,  splay: 0.34, lead: 0.2,  lean: 0.1, width: 1.25,
               walk: { base: 0.75, amp: 0.7, lift: 0.6, crouch: 0.8 } },   // braced against a blade that pulls (guard walk: braced behind the heavy blade, short steps)
  forceReady:{ crouch: -0.17,  splay: 0.2, lead: 0.36, lean: 0.03,  width: 1.25,
               walk: { base: 0.75, amp: 0.66, lift: 0.55, crouch: 0.8 } },   // the Jedi unarmed, a fight on: side on over bent knees, the left foot leading (guard walk: a low side-on shuffle behind the palms)
  forceCalm: { crouch: -0.03, splay: 0.11, lead: 0.12, lean: 0, width: 1.05,
               walk: { base: 0.6, amp: 0.8, lift: 0.8, crouch: 1 } },       // ...and out of one: stood easy
  forceGather: { crouch: -0.3, splay: 0.36, lead: 0.5, lean: 0.03, width: 1.4,
               walk: { base: 0.8, amp: 0.6, lift: 0.5, crouch: 0.7 } },      // ...and with a charged palm gathering: sunk right down into it, the feet wide
  brawler:   { crouch: -0.15, splay: 0.24, lead: 0.36, lean: 0.12, width: 1.1,
               walk: { base: 0.8, amp: 0.72, lift: 0.6, crouch: 0.8 } },   // the holstered Mando: knees bent, left foot leading (guard walk: a boxer's step: the lead foot first, the rear one following)
  gunner:    { crouch: -0.06, splay: 0.18, lead: 0.2,  lean: 0.03, width: 1.0,
               walk: { base: 0.85, amp: 0.7, lift: 0.6, crouch: 0.8 } },   // the Mando and the trooper with a gun in hand: feet about hip width, the off foot half a step ahead, knees soft
  launcher:  { crouch: -0.15, splay: 0.34, lead: 0.5,  lean: 0.09, width: 1.3,
               walk: { base: 0.8, amp: 0.6, lift: 0.5, crouch: 0.9 } },   // the trooper under his AT launcher: a long, low brace, the weight on the front foot
  atEase:    { crouch: -0.015, splay: 0.08, lead: 0.07, lean: 0,   width: 1 },      // every hero in a cutscene: stood up straight, feet under the hips (anim/ease.js)
};

/* a grip can stand on another form's feet: reverse-grip Niman takes Djem So's wide stance */
export const FOOTWORK_GRIP = { reverse: { niman: 'djemso', jarkai: 'jarkaiRev' } };

const OFF_POLE = [-0.55, -0.8, -0.25], POLE = [0.55, -0.8, -0.25];

/* ---------------- GUARDS: ready (idle) and block, per grip and form ---------------- */
export const SABER_GUARDS = {
  regular: {
    // FORM IV ATARU — Qui-Gon against Maul on Tatooine and Naboo (The Phantom Menace): sunk low and bladed, the weapon
    // side turned back, both hands on the hilt at the weapon side of the belly, the blade angled up across the body at
    // the foe's eyes; coiled to spring. (The hilt sat too low for the off hand to reach it: it now closes on the pommel.)
    ataru: {
      ready: { hand: [0.1, -0.1, 0.32], blade: [-0.3, 0.72, 0.62], two: true, twist: -0.34, torso: -0.1, pole: [0.85, -0.5, -0.2] },   // (the fists by the weapon hip, elbows off the ribs)
      // a quick two-handed high cover: blade flat over the brow, both fists up before the forehead (hilt central so
      // the off hand reaches the pommel). Ataru lets go only in the air (SWING_STYLE.ataru hands, data/agility.js)
      block: { hand: [0.04, 0.5, 0.36], blade: [-0.92, 0.28, 0.25], two: true, twist: -0.12, lean: 0.02, pole: [0.7, -0.4, -0.3],
               off: { hand: [-0.52, -0.05, 0.12], pole: [-0.3, -0.9, -0.3] } },
    },
    // FORM I SHII-CHO — the first guard every initiate learns: the plain middle guard of the Jedi younglings' training
    // (Attack of the Clones), Kit Fisto and Luke on the sail barge. Square to the foe, both hands on the hilt on the centre
    // line in front of the stomach, arms forward, the blade angled out at the foe's throat (a swordsman's middle guard)
    shiicho: {
      ready: { hand: [0.02, -0.2, 0.36], blade: [-0.02, 0.56, 0.83], two: true, twist: -0.02, torso: 0, lean: 0, pole: [0.85, -0.5, -0.15] },   // (the fists at the navel, the elbows a hand's width off the ribs, chest upright over the hips)
      // a broad two-handed bar across the front, the blade near level (hilt central so the off hand reaches the pommel)
      block: { hand: [-0.02, 0.3, 0.36], blade: [-0.84, 0.53, 0.14], two: true, twist: 0.04, lean: 0.12, pole: [0.6, -0.8, 0] },
    },
    // FORM II MAKASHI — Dooku's guard: side-on, the sword shoulder and the sword foot to the foe so there is only an edge
    // of him to hit, the arm reaching with the blade carrying the line and the off hand at the back with its elbow flared. Two blocks alternate
    // (level across the belly, diagonal across the head)
    makashi: {
      // IDLE: the saber arm reaching forward at the foe, elbow soft, the blade carrying the arm's line to his chest; the
      // off hand set on the small of the back with its elbow flared out to the side (the arm makes a triangle).
      // FIGHTING (offFight: a foe near, or a blow given or taken a moment ago): the off arm drops out low to the side,
      // a little bent, for balance. Walking out of a fight keeps the hand on the back.
      ready: { hand: [0.42, -0.03, 0.43], blade: [0.47, 0.16, 0.87], twist: -0.5, torso: -0.06, lean: 0.0, gaze: 1, pole: [0.5, -0.85, -0.2],   // (the new body: the arm reaching forward at the foe, elbow soft, the tip at his chest: Dooku's en garde)
               off: { hand: [-0.2, -0.02, -0.27], pole: [-1, 0, -0.1], sway: 0.12 },   // (a hand on the back doesn't swing with a walk)
               offFight: { hand: [-0.66, -0.08, 0.04], pole: [-0.2, -1, -0.3] } },
      // BLOCK 1: the blade held level across the belly, tip toward the off side; the off hand on the back, elbow flared
      block: { hand: [0.32, -0.12, 0.3], blade: [-0.95, 0.05, 0.25], twist: 0.04, lean: 0.02, pole: [0.8, -0.7, -0.2],
               off: { hand: [-0.2, -0.02, -0.27], pole: [-1, 0, -0.1] } },
      // BLOCK 2 (the two blocks alternate): the hand up by the weapon shoulder, the blade laid diagonally across the head
      block2: { hand: [0.42, 0.42, 0.3], blade: [-0.82, 0.5, 0.15], twist: 0.04, lean: 0.02, pole: [0.8, -0.3, -0.3],
                off: { hand: [-0.2, -0.02, -0.27], pole: [-1, 0, -0.1] } },
    },
    // FORM III SORESU — Obi-Wan's signature guard: a wide, low stance turned fully side-on, the chest open to the side and
    // the head turned back to the foe (gaze). The saber fist sits high above the brow on the weapon side, the elbow bent
    // and flared out, the blade carried forward across the front of the head and on at the foe, tip a touch up. The fist
    // stays in front of the head (z) so the blade never passes through it: about 20 cm clear of the face, hair, topknot
    // or hood in every look. The off arm reaches out long toward them, palm forward and fingers open. Both hands sit
    // inside arm's reach (bent elbows).
    soresu: {
      ready: { hand: [0.24, 0.6, 0.2], blade: [-0.85, 0.15, 0.5], twist: 0.8, torso: 0.28, lean: 0.0, pole: [1, -0.25, -0.1], palm: 1, gaze: 0.7,   // (the fist just over the brow, not stretched above it)
               off: { hand: [-0.66, 0.26, 0.32], pole: [-0.7, -0.7, 0] },   // (the reaching arm long but its elbow soft)
               offMove: { hand: [-0.3, -0.1, 0.34], pole: OFF_POLE } },   // walking, the reaching hand drops to a loose carry
      // blade upright before the face, both hands on the hilt: the turtle's wall (the idle keeps Obi-Wan's open arm)
      block: { hand: [0.06, 0.02, 0.42], blade: [-0.12, 1, 0.12], two: true, twist: 0, lean: 0.06, pole: POLE,
               off: { hand: [-0.12, 0.14, 0.38], pole: OFF_POLE } },
    },
    // FORM VI NIMAN — the Clone Wars general's guard: easy and balanced, saber in one hand at the middle, tip up at the
    // foe, the off hand open and forward so a Push or a Pull is one gesture away
    niman: {
      ready: { hand: [0.24, -0.08, 0.34], blade: [-0.28, 0.72, 0.62], twist: 0.18, torso: 0.06, lean: 0.02, pole: [0.8, -0.55, -0.25], palm: 1,
               off: { hand: [-0.36, 0.18, 0.44], pole: [-0.5, -0.85, 0.15] },
               offMove: { hand: [-0.3, -0.1, 0.34], pole: OFF_POLE } },
      // the blade up before the chest in both hands: Niman's stable two-handed guard (the idle keeps the Force hand open)
      block: { hand: [0.08, 0.12, 0.42], blade: [-0.3, 0.94, 0.14], two: true, twist: 0.04, lean: 0.06, pole: POLE,
               off: { hand: [-0.22, 0.16, 0.4], pole: OFF_POLE } },
    },
    // FORM VII JUYO — Maul's prowl in the Naboo hangar (The Phantom Menace): pitched forward and low, head down, the saber
    // in one hand held out low in front of the weapon hip with the blade slanting down and forward at the foe's legs,
    // ready to rip upward; the off hand raised and clawed beside the head
    juyo: {
      ready: { hand: [0.3, -0.1, 0.38], blade: [0.16, -0.26, 0.95], twist: 0.3, gaze: 0.8, torso: 0.08, lean: 0.1, pole: [0.8, -0.4, -0.4],
               off: { hand: [-0.42, 0.3, 0.32], pole: [-0.6, -0.6, -0.3] } },
      // a hard two-handed bar thrown high across the front; it meets the blow and is already coming back
      block: { hand: [0.02, 0.36, 0.4], blade: [-0.86, 0.44, 0.25], two: true, twist: 0.08, lean: 0.14, pole: [0.6, -0.8, 0],
               off: { hand: [-0.42, 0.06, 0.32], pole: OFF_POLE } },
    },
    // FORM VII VAAPAD — Mace Windu facing Palpatine (Revenge of the Sith): both hands close together at the weapon side of
    // the chest, elbows down, the blade standing dead upright beside the face, utterly still
    vaapad: {
      ready: { hand: [0.1, 0.14, 0.3], blade: [0.04, 1, 0.04], two: true, twist: 0.1, torso: 0.02, lean: 0.04, pole: [0.6, -0.75, -0.25] },
      // the same blade dropped to a slanted two-handed bar: it takes the blow on the forte and turns it
      block: { hand: [0.0, 0.3, 0.42], blade: [-0.82, 0.52, 0.24], two: true, twist: 0.04, lean: 0.1, pole: [0.6, -0.8, 0] },
    },
    // FORM V DJEM SO — Anakin against Dooku (Revenge of the Sith) and Luke on Bespin (The Empire Strikes Back): both hands
    // on the hilt up by the weapon shoulder, beside the ear, the blade cocked up and back, ready to hammer down
    djemso: {
      ready: { hand: [0.16, 0.2, 0.22], blade: [0.2, 0.8, -0.56], two: true, twist: 0.2, torso: 0.05, pole: [0.8, -0.55, -0.2] },
      // Vader's wall: blade near level across the face, two hands, leaning into the hit (hilt central so both hands reach)
      block: { hand: [0.0, 0.34, 0.4], blade: [-0.91, 0.33, 0.25], two: true, twist: 0.05, lean: 0.24, pole: [0.6, -0.8, 0] },
    },
    /* THE SABER STAFF (data/forms.js staff) — both hands on the long hilt, the right one at the near blade's end
       (model/weapons.js STAFF: the left closes STAFF.off further down). Every pose keeps the far blade, which leaves the
       hilt the other way, clear of the body (anim/saber.js keepClear turns the staff about the fist if it isn't).
       READY: a low one-handed carry: feet planted wide with the off foot leading, the staff gripped in the weapon hand
       down at the hip and laid on a shallow diagonal BEHIND the body, the near blade rising past the back of the off
       shoulder and the far one slanting down and out ahead past the weapon-side knee toward the floor; the weapon side
       turned a little back, the head on the foe, and the free fist raised in front of the off shoulder.
       (Moving, it's carried as Maul carries it: data/agility.js AIR_GUARDS run.) */
    staff: {
      ready: { hand: [0.42, -0.3, -0.1], blade: [-0.82, 0.46, -0.41], twist: -0.16, torso: -0.06, lean: 0.04, gaze: 0.5, pole: [0.8, -0.55, 0.1],
               off: { hand: [-0.2, 0.26, 0.34], pole: [-0.6, -0.75, -0.2] } },
      // BLOCK 1: the staff held level across the chest, a bar from shoulder to shoulder and past
      block: { hand: [0.22, 0.26, 0.46], blade: [0.97, 0.08, 0.2], two: true, twist: 0.04, lean: 0.1, pole: [0.5, -0.8, -0.2] },
      // BLOCK 2 (they alternate): stood upright before the body, the near blade over the head, the far one down past the knees
      block2: { hand: [0.14, 0.16, 0.46], blade: [0.14, 0.97, 0.18], two: true, twist: 0.06, lean: 0.06, pole: [0.6, -0.75, -0.25] },
    },
    darksaber: {
      // a heavy blade held with effort: two hands, cocked up by the weapon shoulder, tip wavering
      ready: { hand: [0.22, 0.08, 0.24], blade: [0.1, 0.85, -0.3], two: true, twist: 0.2, lean: 0.08, pole: [0.7, -0.6, -0.2] },
      block: { hand: [0.18, 0.2, 0.42], blade: [-0.9, 0.42, 0.12], two: true, twist: 0.0, lean: 0.26, pole: [0.6, -0.8, 0] },
    },
    /* JAR'KAI, BOTH REGULAR — Anakin against Dooku (Attack of the Clones), Starkiller, and the two-sword schools behind
       them: the left foot and the off blade lead, the lead blade is held high behind them. Both hilts stay a forearm
       clear of the body, elbows hanging: hilts drawn in to the ribs read as two arms too many */
    jarkai: {
      // IN A FIGHT: side-on, the off blade on the line with its tip at the foe's eyes, the lead one cocked high beside the
      // head, clear of the face, ready to fall
      ready: { hand: [0.47, 0.48, 0.0], blade: [-0.26, 0.42, 0.87], twist: 0.34, torso: 0.06, lean: 0.05, gaze: 1, drift: 1, pole: [0.8, -0.6, -0.25],
               off: { hand: [-0.25, 0.02, 0.56], pole: [-0.6, -0.8, -0.1], sway: 0.3 }, offBlade: [0.06, 0.46, 0.89] },
      // OUT OF ONE: stood tall and open, both arms hanging, the two blades let down to either side
      calm: { hand: [0.36, -0.5, 0.16], blade: [0.4, -0.5, 0.77], twist: 0.1, gaze: 0.6, drift: 0.7, pole: [0.45, -0.3, -0.85],
              off: { hand: [-0.39, -0.47, 0.04], pole: [-0.45, -0.3, -0.85], sway: 0.6 }, offBlade: [-0.58, -0.52, 0.62] },
      // THE X-BLOCK: both fists out before the chest and the blades crossed above them, a scissor that catches the blow in
      // its fork (the off blade a little ahead, so the two never share a place)
      block: { hand: [0.2, 0.14, 0.5], blade: [-0.58, 0.8, 0.1], twist: 0, lean: 0.06, gaze: 1, pole: [0.7, -0.75, -0.1],
               off: { hand: [-0.2, 0.14, 0.5], pole: [-0.7, -0.75, -0.1] }, offBlade: [0.58, 0.8, 0.18] },
      // (every other raise) THE TWO BARS: the lead blade laid across over the brow, the off one back across the hips
      block2: { hand: [0.38, 0.52, 0.36], blade: [-0.96, 0.24, 0.14], twist: 0.05, lean: 0.06, gaze: 1, pole: [0.8, -0.6, -0.1],
                off: { hand: [-0.36, -0.08, 0.46], pole: [-0.7, -0.7, -0.2] }, offBlade: [0.93, -0.14, 0.3] },
    },
  },
  // REVERSE (Shien) GRIP — blade out of the pinky side, lying back along the forearm (Ahsoka, Starkiller)
  reverse: {
    // Ahsoka's guard: saber fist up in front of the weapon-side chest, blade laid level out past the weapon side, off
    // hand close in front of the chest; coiled and leaning in
    ataru: {
      ready: { hand: [0.2, 0.08, 0.4], blade: [0.98, 0.04, 0.18], twist: 0.12, lean: 0.08, pole: [0.5, -0.7, -0.4],
               off: { hand: [-0.06, 0.02, 0.38], pole: OFF_POLE } },
      block: { hand: [0.16, 0.5, 0.36], blade: [-0.55, -0.75, 0.25], twist: -0.1, pole: [0.9, -0.1, -0.3],
               off: { hand: [-0.4, -0.1, 0.25], pole: OFF_POLE } },
    },
    // Starkiller's guard (The Force Unleashed): crouched wide and low on Djem So's feet (FOOTWORK_GRIP), the off side
    // leading; the saber arm held down and out at the weapon side, the blade raked back from the pinky side and a little
    // up, clear of the body so it reads from the front; the free hand thrust out ahead, fingers open, the Force ready.
    // (The old guard laid the blade behind the back, hidden from the front.)
    niman: {
      ready: { hand: [0.42, -0.12, 0.22], blade: [0.35, 0.25, -0.9], twist: -0.15, torso: -0.04, lean: 0.1, pole: [0.7, -0.5, -0.5], palm: 1,
               off: { hand: [-0.3, 0.12, 0.5], pole: [-0.5, -0.85, 0.15] } },
      // forearm raised across the centre line, blade hanging straight down to cover the body
      block: { hand: [0.06, 0.2, 0.42], blade: [0.25, -0.96, 0.12], twist: 0, lean: 0.05, pole: [0.9, -0.2, -0.3],
               off: { hand: [-0.16, 0.0, 0.38], pole: OFF_POLE } },
      // (every other raise) Starkiller's slanted bar: fist up by the weapon temple, elbow high, the blade raked down
      // across the front to the off hip, the free hand out behind it ready to push
      block2: { hand: [0.24, 0.46, 0.38], blade: [-0.62, -0.7, 0.3], twist: 0.05, lean: 0.08, pole: [0.9, 0.2, -0.4],
               off: { hand: [-0.34, 0.12, 0.44], pole: [-0.5, -0.85, 0.15] } },
    },
    // Kylo Ren's trailing guard: saber arm hanging long and low out at the weapon side, blade raked down and back so
    // the tip drags near the floor behind him; hunched forward, off hand raised out ahead, clawed
    djemso: {
      ready: { hand: [0.4, -0.24, 0.12], blade: [0.62, -0.45, -0.64], twist: -0.18, lean: 0.07, pole: [0.5, -0.3, -0.8],
               off: { hand: [-0.55, 0.15, 0.4], pole: [-0.7, -0.5, -0.3] } },
      block: { hand: [0.16, 0.26, 0.42], blade: [0.08, -1, 0.18], two: true, twist: 0, lean: 0.22, pole: [0.9, -0.1, -0.3] },
    },
    // SHIEN: Kylo Ren's trailing guard (the old reverse-grip Djem So stance): saber arm hanging long and low out at the
    // weapon side, blade raked down and back, hunched forward, off hand raised out ahead, clawed
    shien: {
      ready: { hand: [0.4, -0.24, 0.12], blade: [0.62, -0.45, -0.64], twist: -0.18, lean: 0.07, pole: [0.5, -0.3, -0.8],
               off: { hand: [-0.55, 0.15, 0.4], pole: [-0.7, -0.5, -0.3] } },
      // the forearm up across the body, blade hanging down in front: a wall the bolts glance off back down the line
      block: { hand: [0.1, 0.24, 0.42], blade: [0.3, -0.94, 0.14], twist: 0.05, lean: 0.08, pole: [0.9, -0.2, -0.3],
               off: { hand: [-0.2, 0.0, 0.36], pole: OFF_POLE } },
      // (every other raise) Ahsoka's high shield: the forearm thrown up over the brow, the blade laid out level past the
      // weapon side and tipped down, the free hand low behind it
      block2: { hand: [0.04, 0.52, 0.38], blade: [0.85, -0.35, 0.35], twist: 0.1, lean: 0.06, pole: [0.9, 0.2, -0.4],
               off: { hand: [-0.28, -0.04, 0.34], pole: OFF_POLE } },
    },
    /* JAR'KAI, BOTH REVERSE — Ahsoka (The Clone Wars), Maul. In a fight both fists come up in a boxer's guard, the off one
       ahead, elbows hanging, and the blades run down and back past either elbow: nothing in front but knuckles, and two
       cuts folded up behind them. Out of one the arms hang and the blades trail like wings */
    jarkai: {
      ready: { hand: [0.27, 0.14, 0.4], blade: [0.5, -0.72, -0.48], twist: 0.22, torso: 0.02, lean: 0.12, gaze: 1, drift: 1, pole: [0.6, -0.8, -0.1],
               off: { hand: [-0.28, 0.17, 0.54], pole: [-0.6, -0.8, -0.1], sway: 0.25 }, offBlade: [-0.46, -0.76, -0.46] },
      calm: { hand: [0.38, -0.46, 0.12], blade: [0.46, -0.16, -0.87], twist: 0.06, gaze: 0.6, drift: 0.7, pole: [0.45, -0.2, -0.85],
              off: { hand: [-0.4, -0.42, 0.02], pole: [-0.45, -0.2, -0.85], sway: 0.5 }, offBlade: [-0.52, -0.1, -0.85] },
      // THE WALL: both fists up side by side under the chin, the blades hanging down and out from them to either side
      block: { hand: [0.22, 0.22, 0.5], blade: [0.46, -0.87, 0.14], twist: 0, lean: 0.06, gaze: 1, pole: [0.85, -0.5, -0.1],
               off: { hand: [-0.22, 0.22, 0.5], pole: [-0.85, -0.5, -0.1] }, offBlade: [-0.46, -0.87, 0.14] },
      // (every other raise) THE TWO BARS: the forearms stacked level across the body, the lead one at the throat with its
      // blade out past the weapon side, the off one at the belly with its blade out past the other
      block2: { hand: [0.04, 0.3, 0.5], blade: [0.98, 0.1, 0.16], twist: 0, lean: 0.06, gaze: 1, pole: [0.9, -0.4, -0.2],
                off: { hand: [-0.06, -0.06, 0.48], pole: [-0.9, -0.4, -0.2] }, offBlade: [-0.97, -0.16, 0.16] },
    },
    darksaber: {   // the darksaber always uses the regular hold (it's a sword, not a duelist's saber)
      ready: { hand: [0.22, 0.08, 0.24], blade: [0.1, 0.85, -0.3], two: true, twist: 0.2, lean: 0.08, pole: [0.7, -0.6, -0.2] },
      block: { hand: [0.18, 0.2, 0.42], blade: [-0.9, 0.42, 0.12], two: true, twist: 0.0, lean: 0.26, pole: [0.6, -0.8, 0] },
    },
  },
};

/* JAR'KAI WITH THE HANDS IN DIFFERENT GRIPS (data/forms.js DUAL_GRIPS: the right forward, the left reversed), keyed 'main/off': its own guards (Ahsoka,
   The Clone Wars). The reversed blade is the shield, laid along the forearm; the forward one is the sword. Idle: `ready` in
   a fight, `calm` out of one. Block: the two blades stood up like a gate; every other block, the shield level across the chest
   and the sword upright beside it. */
export const DUAL_GUARDS = {
  'regular/reverse': {
    // IN A FIGHT: the off forearm level across the chest with its blade on along it, a shield; the sword cocked high behind it
    ready: { hand: [0.47, 0.48, 0.0], blade: [-0.26, 0.36, 0.89], twist: 0.3, torso: 0, lean: 0.05, gaze: 1, drift: 1, pole: [0.8, -0.6, -0.25],
             off: { hand: [-0.04, 0.06, 0.52], pole: [-0.9, -0.4, -0.2], sway: 0.3 }, offBlade: [-0.97, -0.08, 0.22] },
    // OUT OF ONE: the forward blade let down ahead of him, the reversed one trailing behind the other hip
    calm: { hand: [0.36, -0.49, 0.18], blade: [0.3, -0.46, 0.84], twist: 0.14, gaze: 0.6, drift: 0.7, pole: [0.45, -0.3, -0.85],
            off: { hand: [-0.4, -0.42, 0.0], pole: [-0.45, -0.2, -0.85], sway: 0.5 }, offBlade: [-0.52, -0.1, -0.85] },
    // THE GATE: the sword stood upright on the weapon side, the reversed blade hung down on the other
    block: { hand: [0.26, -0.04, 0.5], blade: [0.02, 0.98, 0.18], twist: 0, lean: 0.08, gaze: 1, pole: [0.7, -0.7, -0.1],
             off: { hand: [-0.24, 0.42, 0.5], pole: [-0.9, -0.4, -0.1] }, offBlade: [-0.36, -0.9, 0.24] },
    // (every other raise) SHIELD AND SWORD: the forearm level across the chest, its blade out past the off side, the sword
    // upright beside it
    block2: { hand: [0.34, -0.04, 0.46], blade: [-0.14, 0.97, 0.16], twist: 0, lean: 0.08, gaze: 1, pole: [0.7, -0.7, -0.1],
              off: { hand: [-0.02, 0.2, 0.52], pole: [-0.9, -0.4, -0.2] }, offBlade: [-0.98, 0.02, 0.16] },
  },
};

/* JAR'KAI WITH A SHOTO (data/saber-parts.js OFF_SABERS) in the off hand, keyed 'main/off' like DUAL_GUARDS: only the guards
   a blade two thirds as long needs drawn its own way, laid over the pair's. Everything not named here, and a pair of full
   length sabers, keeps the guards above. */
export const SHOTO_GUARDS = {
  'regular/regular': {
    // IN A FIGHT: the long blade cocked over the shoulder, the short one held out at arm's length across the foe's line,
    // the way a main-gauche is
    ready: { hand: [0.47, 0.48, 0.0], blade: [-0.26, 0.42, 0.87], twist: 0.4, torso: 0.06, lean: 0.06, gaze: 1, drift: 1, pole: [0.8, -0.6, -0.25],
             off: { hand: [-0.17, 0.08, 0.62], pole: [-0.6, -0.8, -0.1], sway: 0.3 }, offBlade: [0.22, 0.48, 0.85] },
    // THE CROSS: the fists wider apart, so the long blade is caught in the middle of the short one and not up at its tip
    block: { hand: [0.3, 0.08, 0.5], blade: [-0.6, 0.79, 0.1], twist: 0, lean: 0.06, gaze: 1, pole: [0.7, -0.75, -0.1],
             off: { hand: [-0.3, 0.18, 0.5], pole: [-0.7, -0.75, -0.1] }, offBlade: [0.6, 0.78, 0.18] },
  },
  'regular/reverse': {
    // THE GATE: the short blade hangs from a fist at the chest, so it still covers him down to the knee
    block: { hand: [0.26, -0.04, 0.5], blade: [0.02, 0.98, 0.18], twist: 0, lean: 0.08, gaze: 1, pole: [0.7, -0.7, -0.1],
             off: { hand: [-0.26, 0.2, 0.52], pole: [-0.9, -0.4, -0.1] }, offBlade: [-0.24, -0.94, 0.24] },
  },
  'reverse/reverse': {
    // THE WALL: the short blade's fist a hand lower, so both tips end level
    block: { hand: [0.22, 0.24, 0.5], blade: [0.46, -0.87, 0.14], twist: 0, lean: 0.06, gaze: 1, pole: [0.85, -0.5, -0.1],
             off: { hand: [-0.24, 0.02, 0.52], pole: [-0.85, -0.5, -0.1] }, offBlade: [-0.4, -0.9, 0.16] },
  },
};

/* ---------------- SWINGS: chamber → strike → follow-through keyframes per pattern ----------------
   Pattern ids match SWING_PATTERNS in data/stances.js. The hero is right-handed (+x is his right, see rig.js), so
   "left" is the forehand across the body toward −x and "right" the backhand out to the weapon side; "forward" the
   overhead, "back" the cut behind, diagL/diagR the shoulder-to-hip cuts.
   twist is the upper-body turn at that key. */
export const SABER_SWINGS = {
  regular: {
    left:  [
      { hand: [0.42, 0.22, -0.04], blade: [0.62, 0.32, -0.72], twist: 0.5 },
      { hand: [0.08, 0.06, 0.56],  blade: [-0.12, 0.06, 1],    twist: -0.05 },
      { hand: [-0.32, -0.06, 0.3], blade: [-0.86, -0.12, -0.3], twist: -0.55 },
    ],
    right: [
      { hand: [-0.28, 0.16, 0.22], blade: [-0.82, 0.3, -0.3],  twist: -0.5 },
      { hand: [0.06, 0.06, 0.56],  blade: [0.12, 0.06, 1],     twist: 0.05 },
      { hand: [0.46, 0.0, 0.06],   blade: [0.86, -0.06, -0.42], twist: 0.55 },
    ],
    forward: [
      { hand: [0.12, 0.62, -0.02], blade: [0.04, 0.4, -0.95],  twist: 0.12 },
      { hand: [0.06, 0.18, 0.54],  blade: [-0.02, 0.62, 0.78], twist: 0 },
      { hand: [0.04, -0.3, 0.44],  blade: [0, -0.52, 0.85],    twist: -0.05 },
    ],
    back: [
      { hand: [0.3, -0.34, 0.26],  blade: [0.12, -0.78, 0.6],  twist: -0.1 },
      { hand: [0.38, 0.1, -0.02],  blade: [0.34, 0.3, -0.9],   twist: 0.55 },
      { hand: [0.26, 0.42, -0.08], blade: [0.12, 0.42, -0.9],  twist: 0.75 },
    ],
    diagL: [
      { hand: [0.4, 0.46, -0.04],  blade: [0.48, 0.62, -0.62], twist: 0.42 },
      { hand: [0.1, 0.16, 0.55],   blade: [-0.3, 0.45, 0.85],  twist: 0 },
      { hand: [-0.26, -0.3, 0.34], blade: [-0.6, -0.55, 0.55], twist: -0.42 },
    ],
    diagR: [
      { hand: [-0.24, 0.42, 0.16], blade: [-0.6, 0.6, -0.5],   twist: -0.42 },
      { hand: [0.06, 0.16, 0.55],  blade: [0.3, 0.45, 0.85],   twist: 0 },
      { hand: [0.42, -0.3, 0.24],  blade: [0.6, -0.55, 0.5],   twist: 0.42 },
    ],
    // AIMED CUTS (data/stances.js CUT_AIM). High: the flat sweep lifted to the head, the blade canted up. Low: the hands
    // drop to the hip and the blade angles down to sweep the knees (the hips sink into it). Rising: up from the floor on
    // one side to the far shoulder. The thrust draws the hilt back to the hip and drives the point straight out.
    leftHigh:  [
      { hand: [0.4, 0.52, -0.02],  blade: [0.6, 0.5, -0.62],   twist: 0.5 },
      { hand: [0.08, 0.32, 0.52],  blade: [-0.12, 0.12, 0.98], twist: -0.05 },
      { hand: [-0.3, 0.26, 0.28],  blade: [-0.86, 0.06, -0.3], twist: -0.55 },
    ],
    rightHigh: [
      { hand: [-0.26, 0.48, 0.18], blade: [-0.8, 0.46, -0.3],  twist: -0.5 },
      { hand: [0.06, 0.32, 0.52],  blade: [0.12, 0.12, 0.98],  twist: 0.05 },
      { hand: [0.46, 0.26, 0.06],  blade: [0.86, 0.06, -0.42], twist: 0.55 },
    ],
    leftLow:   [
      { hand: [0.42, -0.04, 0.02], blade: [0.6, -0.22, -0.72], twist: 0.45 },
      { hand: [0.1, -0.2, 0.52],   blade: [-0.1, -0.24, 0.96],  twist: -0.05 },
      { hand: [-0.3, -0.22, 0.3],  blade: [-0.86, -0.26, -0.2], twist: -0.5 },
    ],
    rightLow:  [
      { hand: [-0.24, -0.06, 0.24], blade: [-0.8, -0.22, -0.42], twist: -0.45 },
      { hand: [0.08, -0.2, 0.52],  blade: [0.1, -0.24, 0.96],   twist: 0.05 },
      { hand: [0.44, -0.22, 0.1],  blade: [0.86, -0.26, -0.25], twist: 0.5 },
    ],
    riseL:     [
      { hand: [0.38, -0.32, 0.14], blade: [0.5, -0.72, 0.36],  twist: 0.4 },
      { hand: [0.08, 0.0, 0.55],   blade: [-0.25, 0.32, 0.92], twist: 0 },
      { hand: [-0.28, 0.4, 0.24],  blade: [-0.55, 0.72, -0.2], twist: -0.42 },
    ],
    riseR:     [
      { hand: [-0.2, -0.3, 0.26],  blade: [-0.5, -0.72, 0.36], twist: -0.4 },
      { hand: [0.06, 0.0, 0.55],   blade: [0.25, 0.32, 0.92],  twist: 0 },
      { hand: [0.44, 0.36, 0.1],   blade: [0.6, 0.72, -0.2],   twist: 0.42 },
    ],
    thrust:    [
      { hand: [0.32, -0.06, -0.12], blade: [0.08, 0.06, 1],   twist: 0.45 },
      { hand: [0.1, 0.08, 0.66],   blade: [-0.02, 0.02, 1],    twist: -0.15 },
      { hand: [0.08, 0.08, 0.72],  blade: [-0.04, 0.0, 1],     twist: -0.2 },
    ],
  },
  // REVERSE GRIP (Ahsoka, Starkiller): the blade leaves the PINKY side of the fist, so it can lie back along the forearm
  // or stand square off it, never run on out past the knuckles (anim/saber.js holds the wrist to that). So the arm decides
  // where the blade can go: with the forearm reaching out at the foe the blade can only hang to the floor. Every strike
  // therefore lands with the fist up before the collarbone and the elbow hanging under it (the forearm standing), which
  // lets the blade point straight out at the foe. A slash starts with the blade laid out behind, the fist leads across,
  // and the blade wheels level through the front and out the far side. The overhead is a hammer-fist chop: blade up over
  // the shoulder, over the top, down through the front. The back cut is a stab driven past the hip.
  reverse: {
    left:  [
      { hand: [0.46, 0.34, 0.08], blade: [0.4, -0.12, -0.9],    twist: 0.6, pole: [0.8, -0.2, -0.5] },
      { hand: [0, 0.36, 0.36],    blade: [-0.12, -0.12, 1],     twist: 0, pole: [0.6, -0.7, -0.1] },
      { hand: [-0.18, 0.48, 0.31], blade: [-0.75, -0.65, 0.12], twist: -0.7 },
    ],
    right: [
      { hand: [-0.2, 0.4, 0.34],  blade: [-0.9, 0, -0.4],       twist: -0.65, pole: [0.6, -0.6, -0.2] },
      { hand: [0.04, 0.36, 0.36], blade: [0.08, -0.12, 1],      twist: 0.05, pole: [0.6, -0.7, -0.1] },
      { hand: [0.57, 0.14, 0.14], blade: [0.72, -0.37, -0.59], twist: 0.65 },
    ],
    forward: [   // hammer-fist: fist high, the blade up and back over the shoulder, then chopped over the top and down through the front
      { hand: [0.32, 0.68, 0.02], blade: [-0.2, 0.76, -0.6],    twist: 0.15, pole: [0.7, -0.5, 0.2] },
      { hand: [0.11, 0.53, 0.43], blade: [-0.5, -0.16, 0.85], twist: -0.05 },
      { hand: [0.18, 0.21, 0.3], blade: [-0.06, -0.24, 0.97], twist: -0.2 },
    ],
    back: [      // the Shien back-stab past the hip
      { hand: [0.3, -0.18, 0.34],  blade: [0.05, -0.32, -0.95], twist: -0.1 },
      { hand: [0.34, -0.26, -0.1], blade: [0.12, -0.16, -0.98], twist: 0.35 },
      { hand: [0.32, -0.28, -0.2], blade: [0.14, -0.2, -0.97],  twist: 0.45 },
    ],
    diagL: [
      { hand: [0.42, 0.56, 0.04], blade: [0.45, 0.4, -0.8],     twist: 0.5, pole: [0.7, -0.5, 0] },
      { hand: [0.05, 0.4, 0.41], blade: [-0.17, -0.29, 0.94], twist: 0 },
      { hand: [0, 0.22, 0.47], blade: [-0.58, -0.63, -0.52], twist: -0.55 },
    ],
    diagR: [
      { hand: [-0.18, 0.52, 0.32], blade: [-0.78, 0.4, -0.45],   twist: -0.55, pole: [0.6, -0.6, 0] },
      { hand: [0.04, 0.4, 0.36],  blade: [0.12, -0.28, 0.95],   twist: 0, pole: [0.6, -0.7, -0.1] },
      { hand: [0.43, -0.04, 0.24], blade: [0.75, -0.5, -0.42], twist: 0.55 },
    ],
    // AIMED CUTS: the flat cuts lifted to the head or dropped to the knees on the same round path; the rising cuts come
    // up off the hip with the blade laid back and finish it laid back over the far shoulder; the thrust drives the fist
    // out at collarbone height over a hanging elbow, so the blade stands straight out in front of it
    leftHigh:  [
      { hand: [0.42, 0.56, 0.08], blade: [0.4, 0.05, -0.91],    twist: 0.55, pole: [0.7, -0.5, -0.1] },
      { hand: [0, 0.5, 0.36],     blade: [-0.12, -0.08, 1],     twist: 0, pole: [0.6, -0.7, -0.1] },
      { hand: [-0.16, 0.62, 0.32], blade: [-0.84, -0.53, 0.08], twist: -0.7 },
    ],
    rightHigh: [
      { hand: [-0.2, 0.54, 0.32], blade: [-0.88, 0.05, -0.45],  twist: -0.6, pole: [0.6, -0.6, 0] },
      { hand: [0.04, 0.5, 0.36],  blade: [0.08, -0.08, 1],      twist: 0.05, pole: [0.6, -0.7, -0.1] },
      { hand: [0.48, 0.4, 0.14],  blade: [0.65, 0.05, -0.75],   twist: 0.65, pole: [0.7, -0.5, -0.3] },
    ],
    // LOW SWEEPS (Ahsoka's leg cut): the hero drops into a crouch (SWING_KEY_LOOK), the crouch and
    // the lean carry the blade down, so it is kept near level in the chest and rakes round at knee height, over the floor;
    // the cut to the left pulls up and away across the far shoulder, the one to the right comes down from there
    leftLow:   [
      { hand: [0.46, 0.06, 0.16], blade: [0.6, 0.05, -0.8],     twist: 0.6, pole: [0.8, -0.2, -0.5] },
      { hand: [-0.06, 0.1, 0.36], blade: [-0.16, -0.1, 1],      twist: 0, pole: [0.95, -0.15, -0.1] },
      { hand: [-0.2, 0.5, 0.28], blade: [-0.5, 0.35, -0.79], twist: -0.65 },
    ],
    rightLow:  [
      { hand: [-0.22, 0.55, 0.25], blade: [-0.5, 0.25, -0.83], twist: -0.6 },
      { hand: [-0.02, 0.1, 0.36], blade: [0.06, -0.1, 1],       twist: 0.05, pole: [0.95, -0.15, -0.1] },
      { hand: [0.46, 0.02, 0.2],  blade: [0.85, 0, -0.5],       twist: 0.7, pole: [0.7, -0.2, -0.7] },
    ],
    riseL:     [
      { hand: [0.47, -0.19, 0.15], blade: [0.61, -0.34, -0.72], twist: 0.45 },
      { hand: [-0.02, 0.24, 0.36], blade: [-0.12, 0.1, 0.98],    twist: 0, pole: [0.9, -0.3, -0.1] },
      { hand: [-0.31, 0.58, 0.28], blade: [-0.51, 0.3, -0.81], twist: -0.5 },
    ],
    riseR:     [
      { hand: [0.1, -0.06, 0.46], blade: [-0.62, -0.48, -0.62], twist: -0.45 },
      { hand: [0.02, 0.24, 0.36], blade: [0.12, 0.1, 0.98],     twist: 0, pole: [0.9, -0.3, -0.1] },
      { hand: [0.46, 0.49, 0.14], blade: [0.79, 0.43, -0.43], twist: 0.5 },
    ],
    thrust:    [
      { hand: [-0.08, 0.32, 0.22], blade: [0.05, -0.05, 1],      twist: -0.35, pole: [0.6, -0.7, -0.1] },
      { hand: [-0.02, 0.34, 0.42], blade: [-0.12, -0.06, 1],     twist: 0.1, pole: [0.6, -0.7, -0.1] },
      { hand: [0, 0.32, 0.46],    blade: [-0.12, -0.08, 1],     twist: 0.15, pole: [0.6, -0.7, -0.1] },
    ],
    /* THE REVERSE GRIP'S OWN STROKES — second takes on its cuts (SWING_VARIANTS: a cut struck again alternates with
       its variant) and the spinning cut (SWING_SPIN_KEYS). */
    // BACKHAND: tight and close, the arm kept bent, so the hard body turn carries the blade across like a scythe and it
    // stops square out to the weapon side (the plain cut swings the arm wide and carries the blade on round behind)
    backhand: [
      { hand: [-0.18, 0.53, 0.32], blade: [-0.94, -0.29, -0.17], twist: -0.9 },
      { hand: [0.04, 0.34, 0.36], blade: [0.08, -0.12, 0.99],   twist: 0, pole: [0.6, -0.7, -0.1] },
      { hand: [0.4, 0.22, 0.26], blade: [0.97, -0.2, 0.1], twist: 0.9 },
    ],
    // HOOK: the fist cocked back high at the weapon shoulder, then thrown across like a hook punch at shoulder height,
    // the blade already out square to the side, so it comes across in one flat sweep
    hook: [
      { hand: [0.44, 0.42, 0.1],  blade: [0.85, -0.05, 0.4],    twist: 0.65, pole: [0.7, -0.5, -0.2] },
      { hand: [0, 0.4, 0.36],     blade: [-0.12, -0.14, 0.98],  twist: -0.05, pole: [0.6, -0.7, 0] },
      { hand: [-0.12, 0.48, 0.38], blade: [-0.68, -0.68, 0.28], twist: -0.75 },
    ],
    // OVERHAND STAB (close quarters): the fist raised by the weapon ear, the blade levelled at the foe out of it; then
    // driven down and out before the collarbone, all the body behind it, and held there a beat
    stab: [
      { hand: [0.18, 0.6, 0.14],  blade: [-0.1, -0.1, 1],       twist: 0.4, pole: [0.7, -0.5, 0] },
      { hand: [-0.04, 0.32, 0.38], blade: [-0.16, -0.16, 0.98],  twist: -0.1, pole: [0.6, -0.7, -0.1] },
      { hand: [-0.04, 0.28, 0.42], blade: [-0.16, -0.2, 0.97],   twist: -0.15, pole: [0.6, -0.7, -0.1] },
    ],
    // SPINNING CUTS (one each way): the blade laid back on the chamber, then the arm thrown straight out at shoulder
    // height with the blade standing square off the fist, and kept out at full reach while the body turns it round
    spinR: [
      { hand: [-0.22, 0.5, 0.22], blade: [-0.45, 0, -0.89], twist: -0.5 },
      { hand: [0.36, 0.2, 0.48],   blade: [0.55, -0.08, 0.83],  twist: 0.2,  pole: [1, 0.25, 0.1] },
      { hand: [0.56, 0.16, 0.2],   blade: [0.85, -0.1, -0.5],   twist: 0.6,  pole: [0.8, 0.4, -0.4] },
    ],
    spinL: [
      { hand: [0.42, 0.18, 0.08],  blade: [0.35, -0.15, -0.92], twist: 0.5,  pole: [0.8, 0.2, -0.6] },
      { hand: [-0.02, 0.2, 0.52],  blade: [-0.45, -0.08, 0.89], twist: -0.15, pole: [1, 0.35, 0] },
      { hand: [-0.15, 0.3, 0.42], blade: [-0.8, -0.45, -0.4], twist: -0.6 },
    ],
  },
  /* THE SABER STAFF (data/forms.js staff; SWING_STYLE.staff picks this set) — every cut is two: the near blade takes the
     cut's line and the far one, leaving the other end of the hilt, sweeps the opposite way round, so the wind-up already
     brings the far blade through the front and the follow-through carries it on out behind. The hands stay close in
     and low on the centre line (both on the hilt) and the blade stays flatter than a saber's, wheeling the staff about
     its middle; each key keeps the far blade clear of the body (it passes beside the hip, never through it). */
  staff: {
    left:  [
      { hand: [0.34, 0.3, 0.25], blade: [0.55, 0.5, -0.67], twist: 0.6 },
      { hand: [0.12, 0.03, 0.55], blade: [-0.5, 0.12, 0.86], twist: -0.05 },
      { hand: [-0.12, -0.1, 0.42], blade: [-0.75, -0.3, -0.58], twist: -0.7 },
    ],
    right: [
      { hand: [-0.22, 0.25, 0.4], blade: [-0.55, 0.3, -0.78], twist: -0.6 },
      { hand: [0.08, 0.06, 0.52],  blade: [0.45, 0.1, 0.89],    twist: 0.05 },
      { hand: [0.09, -0.12, 0.31], blade: [0.43, -0.3, -0.85], twist: 0.7 },
    ],
    forward: [   // over the top: the near blade comes down through the front, the far one rises up behind
      { hand: [0.2, 0.6, 0.2], blade: [0.1, 0.2, -0.97], twist: 0.15 },
      { hand: [0.08, 0.16, 0.54],  blade: [0.22, 0.6, 0.77],    twist: 0 },
      { hand: [0.15, -0.2, 0.5], blade: [0.05, 0.02, 1], twist: -0.1 },
    ],
    back: [      // the far blade drives back past the weapon hip as the near one rises in front
      { hand: [0.14, -0.1, 0.46],  blade: [-0.55, -0.3, 0.78],  twist: -0.2 },
      { hand: [0.2, 0.08, 0.44],   blade: [-0.7, 0.3, 0.65],    twist: 0.35 },
      { hand: [0.24, 0.24, 0.4],   blade: [-0.55, 0.62, 0.56],  twist: 0.6 },
    ],
    diagL: [
      { hand: [0.32, 0.5, 0.2], blade: [0.4, 0.45, -0.8], twist: 0.5 },
      { hand: [0.08, 0.14, 0.54],  blade: [-0.42, 0.42, 0.8],   twist: 0 },
      { hand: [-0.1, -0.2, 0.4], blade: [-0.65, -0.6, -0.47], twist: -0.55 },
    ],
    diagR: [
      { hand: [-0.2, 0.45, 0.35], blade: [-0.45, 0.4, -0.8], twist: -0.5 },
      { hand: [0.08, 0.14, 0.54],  blade: [0.42, 0.42, 0.8],    twist: 0 },
      { hand: [0.06, -0.2, 0.4], blade: [0.5, -0.65, -0.57], twist: 0.55 },
    ],
    riseL: [
      { hand: [0.13, -0.15, 0.3], blade: [0.5, -0.45, -0.74], twist: 0.45 },
      { hand: [0.14, 0.02, 0.57], blade: [-0.4, 0.3, 0.87], twist: 0 },
      { hand: [-0.25, 0.35, 0.45], blade: [-0.4, 0.75, -0.53], twist: -0.5 },
    ],
    riseR: [
      { hand: [-0.15, -0.15, 0.43], blade: [-0.61, -0.51, -0.61], twist: -0.45 },
      { hand: [0.14, 0.05, 0.54], blade: [0.31, 0.28, 0.91], twist: 0 },
      { hand: [0.23, 0.33, 0.56], blade: [0.32, 0.92, -0.22], twist: 0.5 },
    ],
    thrust: [    // the staff drawn back along the body, then driven straight out: near blade first, the far one trailing behind
      { hand: [0.26, -0.02, 0.0],  blade: [0.12, 0.08, 0.99],   twist: 0.5 },
      { hand: [0.1, 0.06, 0.6],    blade: [-0.02, 0.04, 1],     twist: -0.15 },
      { hand: [0.08, 0.06, 0.66],  blade: [-0.04, 0.02, 1],     twist: -0.2 },
    ],
  },
};

/* ---------------- a grip's VARIETY: alternate takes, spinning cuts, and the body under them ----------------
   SWING_VARIANTS  per grip, a cut's second take (a key set above). The same cut struck again in that grip alternates
                   between its own keys and the variant's, starting on the variant (anim/saber.js), so a string or a run
                   of the same key never repeats one stroke. Hit timing, damage and the cut's line are the cut's own.
   SWING_SPIN_KEYS per grip, the key set a spinning cut takes (a strafe or mid-string spin, a spinning finisher), by the
                   way the cut travels across the body (R: out to the weapon side, L: across to the off side).
   SWING_KEY_LOOK  what a key set does to the body on top of the form's: drop (the hips sink, m, as a low cut's do) and
                   lean (the shoulders pitch into it). */
export const SWING_VARIANTS = {
  reverse: { right: 'backhand', rightHigh: 'backhand', left: 'hook', leftHigh: 'hook', thrust: 'stab' },
};
export const SWING_SPIN_KEYS = { reverse: { R: 'spinR', L: 'spinL' } };
export const SWING_KEY_LOOK = {
  reverse: { leftLow: { drop: 0.2, lean: 0.12 }, rightLow: { drop: 0.2, lean: 0.12 }, stab: { lean: 0.1 }, hook: { lean: 0.05 } },
};

// the share of a swing at which its blade reaches the strike (a cut already posed knows its own: anim/saber.js)
export const strikeAt = (sw, form) => (sw && sw.anim && sw.anim.ts) || (SWING_STYLE[form] || SWING_STYLE.niman).ts;

/* EACH FORM'S OWN SHAPE — every one-bladed regular-grip form cuts on the same tuned keys, so on their own they all draw back and
   finish alike. Here a form pulls each cut's chamber toward its own (hand and blade in chest space, for a cut from the
   weapon side; mirrored and tucked in for one from the other) by `k`, and carries the follow-through further or pulls it
   up short (`stop`: the share of the way out it gives up; below 0 it carries past). Rising cuts load low and keep their
   own chamber; a thrust and a back strike are left alone (anim/saber.js formShape). */
export const SWING_SHAPE = {
  shiicho: { stop: -0.1 },                                                          // Kit Fisto: wide open, all the way round
  makashi: { hand: [0.26, 0.12, 0.3],  blade: [0.25, 0.5, 0.83], k: 0.45, stop: 0.3 },     // Dooku: the point never leaves the line, and it is back there at once
  soresu:  { hand: [0.3, 0.46, 0.12],  blade: [0.25, 0.75, 0.6], k: 0.4, stop: 0.25 },    // Obi-Wan: cocked by the head, small and close
  ataru:   { hand: [0.38, 0.34, 0.14], blade: [0.75, 0.55, -0.1], k: 0.6, stop: 0 },       // Yoda, Qui-Gon: held out beside him and whipped from the wrist, never far from the next cut
  djemso:  { hand: [0.26, 0.6, 0.06],  blade: [0.22, 0.5, -0.84], k: 0.5, stop: -0.08 },   // Vader, Anakin: hauled up over the shoulder and dropped
  juyo:    { hand: [0.42, 0.48, 0.0],  blade: [0.7, 0.35, -0.62], k: 0.4, stop: -0.12 },   // flung wide open, thrown past the finish
  vaapad:  { hand: [0.34, 0.42, 0.16], blade: [0.22, 0.95, 0.2], k: 0.5, stop: 0.22 },    // Windu: the fist at the shoulder, the blade upright, then short and violent
};

/* ---------------- how each FORM performs a swing ----------------
   tc/ts/tf — when (0..1 of the swing) the blade reaches chamber, strike and follow-through. ts is the RESPONSE: the time
              from the click to the blade in the foe (100 ms in Ataru, 150 in Niman, 230 in Djem So). Keep it early: a
              form's weight is in how deep it loads, how hard it lands (accel, bite) and how long the blade carries
              after, never in waiting to start. The whole swing's length (STANCES speed) is what sets damage a second.
   hang     — the share of the stroke's time the blade hangs at the top of the chamber (0.22; 0 in the quick forms: straight in)
   bite     — s the blade drags as it goes through a body: a heavy form digs in, a quick one slips through
   reach    — scales the chamber and follow (bigger, more committed arcs)     two — both hands on the hilt
   hands    — THE LORE GRIP of the alternating forms: the moves that take the other hold from `two` (true = both hands
              on the hilt, false = the off hand comes free). The moves: air (a cut struck in the air), mom (a momentum
              strike: the Hawk-Bat Swoop, a slide, wall or vault cut), spin (a spin or twirl link), fin (the 3rd-hit
              finisher), rip (a riposte), back (a back strike). anim/saber.js swingHands reads it once per cut.
              Shii-Cho sweeps two-handed and drops a hand for its disarming finisher and strafing spins; Ataru strikes
              two-handed on the ground and lets go in the air and on its leaps; Niman cuts two-handed and frees the
              Force hand for its flourishes; Juyo hacks two-handed and snaps to one-handed lunges; Vaapad, the same.
              (A Force cast always frees the off hand, whatever the form: player/animation.js.)
   spinHop  — vertical hop on every cut (Ataru's bounce)    drop — knee drop into the strike (power)
   offFlare — the free hand flings out against the cut (Niman's Force hand)   overshoot — the blade pulls past the
              follow-through and has to be hauled back (the darksaber fighting an unsure wielder)
   finisher — the 3rd-hit move: { pattern, spin (turns), hop }
   HOW THE CUT FLOWS (anim/saber.js swingPose; none of it moves the hit timing):
   load     — how much further than the chamber key the wind-up keeps drawing while it hangs (a slow settle, not a stop)
   accel    — how hard the stroke accelerates into contact (the follow-through is matched to it, so the blade carries on)
   lag      — the wrist: the tip trails the hilt into the stroke and whips past it at contact (0 = the blade locked to
              the arm, a bat; higher = a whippier, more fencer's cut)
   extend   — how far out the arms are at the strike (1: all but straight, the default; less for a form that cuts close)
   recover  — how far back toward the guard the blade flows before the swing hands over to it
   weight   — how far the hips shift onto the back foot in the wind-up and through onto the front one in the strike (m)
   offFlare — how far the free hand works against the blade (SWING_OFF)
   cross    — two-handed: how far a cut carried across to the weapon side holds the hilt out in front, so the off arm
              reaches across before the chest (anim/saber.js applySaberPose) */
export const SWING_STYLE = {
  shiicho:   { tc: 0.17, ts: 0.3, tf: 0.68, bite: 0.05, reach: 1.15, two: true, cross: 1, hands: { fin: false, spin: false, back: false }, spinHop: 0, drop: 0.06, offFlare: 0.6, overshoot: 0,
               twist: 1.15, finisher: { pattern: 'right', spin: 1, hop: 0 },
               load: 0.1, accel: 2.3, lag: 0.3, recover: 0.5, weight: 0.07 },   // broad two-handed sweeps that carry round the body
    // Shii-Cho finishes with the SARLACC SWEEP: a full turn with the blade held out, through everything around you
  makashi:   { hang: 0, tc: 0.13, ts: 0.29, tf: 0.56, bite: 0.03, reach: 0.8, two: false, spinHop: 0, drop: 0.02, offFlare: 1, overshoot: 0,
               offKeys: [{ hand: [-0.5, -0.04, 0] }, { hand: [-0.7, 0, 0] }, { hand: [-0.67, 0.12, -0.04] }],   // the free hand stays out low to the side, opening a touch as the blade goes in
               twist: 0.3, finisher: { pattern: 'thrust', spin: 0, hop: 0 },
               load: 0.04, accel: 1.9, lag: 0.65, recover: 0.75, weight: 0.08 },   // small, exact, wrist-led cuts that snap back on the line
    // Makashi finishes with a full lunge: the thrust, all the body behind the point
  soresu:    { extend: 0.6, hang: 0, tc: 0.12, ts: 0.25, tf: 0.56, bite: 0.035, reach: 0.85, two: true, spinHop: 0, drop: 0.03, offFlare: 0.5, overshoot: 0,
               twist: 0.8, finisher: { pattern: 'right', spin: 0, hop: 0 },
               load: 0.06, accel: 1.8, lag: 0.35, recover: 0.8, weight: 0.05 },   // compact two-handed cuts that come straight back to the guard
    // Soresu finishes on a plain, controlled backhand: no flourish, nothing left open
  ataru:     { hang: 0, tc: 0.11, ts: 0.29, tf: 0.62, bite: 0.03, reach: 0.95, two: true, hands: { air: false, mom: false, spin: false, fin: false }, spinHop: 0.16, drop: 0.0, offFlare: 0.75, overshoot: 0,
               twist: 1.25, finisher: { pattern: 'right', spin: 1, hop: 0.75 },
               load: 0.06, accel: 1.6, lag: 0.55, recover: 0.6, weight: 0.05 },   // whippy wrist cuts that spring back to the guard
    // Ataru's finisher is a leaping spin cut (Force-boosted, tucked)
  niman:     { tc: 0.14, ts: 0.26, tf: 0.62, bite: 0.045, reach: 1.0, two: true, hands: { spin: false, air: false, mom: false, back: false }, spinHop: 0, drop: 0.04, offFlare: 1.0, overshoot: 0,
               twist: 1.0, finisher: { pattern: 'right', spin: 1, hop: 0 },
               load: 0.08, accel: 2.4, lag: 0.4, recover: 0.55, weight: 0.06 },   // measured: a full draw, a clean stroke, a long even follow-through
    // Niman finishes with a clean spinning cut
  djemso:    { tc: 0.19, ts: 0.315, tf: 0.7, bite: 0.075, reach: 1.15, two: true, spinHop: 0, drop: 0.14, offFlare: 0, overshoot: 0,
               twist: 0.85, finisher: { pattern: 'forward', spin: 0, hop: 0.12 },
               load: 0.12, accel: 2.8, lag: 0.15, recover: 0.45, weight: 0.09 },   // a deep load, the arms and hips driving a stiff wrist
    // Djem So finishes with a rising-then-crushing two-handed overhead
  shien:     { tc: 0.16, ts: 0.28, tf: 0.64, bite: 0.055, reach: 1.05, two: false, spinHop: 0, drop: 0.08, offFlare: 0.6, overshoot: 0,
               twist: 1.1, finisher: { pattern: 'right', spin: 1, hop: 0.15 },
               load: 0.1, accel: 2.6, lag: 0.3, recover: 0.5, weight: 0.08 },   // reverse-grip backhands driven by a hard body turn
    // Shien finishes with a spinning backhand, the blade laid along the arm whipping out at full reach
  juyo:      { hang: 0.1, tc: 0.13, ts: 0.3, tf: 0.64, bite: 0.05, reach: 1.05, two: true, hands: { spin: false, mom: false, rip: false, air: false }, spinHop: 0.1, drop: 0.08, offFlare: 0.9, overshoot: 0.15,
               twist: 1.3, finisher: { pattern: 'forward', spin: 1, hop: 0.35 },
               load: 0.08, accel: 2.0, lag: 0.45, recover: 0.4, weight: 0.08 },   // savage, whipping, overcommitted cuts
    // Juyo finishes with a leaping spin into an overhead chop
  vaapad:    { tc: 0.17, ts: 0.265, tf: 0.58, bite: 0.06, reach: 1.05, two: true, hands: { rip: false, mom: false }, spinHop: 0, drop: 0.06, offFlare: 0.7, overshoot: 0.05,
               twist: 1.0, finisher: { pattern: 'forward', spin: 0, hop: 0.1 },
               load: 0.06, accel: 2.8, lag: 0.25, recover: 0.6, weight: 0.08 },   // still, then sudden: short draws, explosive strokes
  // THE SABER STAFF: quick two-handed cuts that wheel the hilt about its middle and carry well round (its own key set)
  staff:     { tc: 0.14, ts: 0.28, tf: 0.66, bite: 0.035, reach: 1.0, two: true, spinHop: 0.06, drop: 0.04, offFlare: 0, overshoot: 0, set: 'staff',
               twist: 1.2, finisher: { pattern: 'right', spin: 1, hop: 0.2 },
               load: 0.08, accel: 2.4, lag: 0.25, recover: 0.5, weight: 0.07 },   // both ends always moving
    // the staff finishes with a spinning sweep: a full turn, both blades out, through everything around you
  /* JAR'KAI: quick one-handed cuts with the other hand right behind: the off hand swings the same cut MIRRORED across
     the body, `dual.lag` of the swing later (anim/saber.js), so a cut from the right is answered by one from the left */
  jarkai:    { tc: 0.14, ts: 0.26, tf: 0.55, bite: 0.03, reach: 0.95, two: false, spinHop: 0.06, drop: 0.04, offFlare: 0, overshoot: 0,
               twist: 0.6, finisher: { pattern: 'right', spin: 1, hop: 0.12 }, dual: {
                 // per grip pairing (anim/saber.js dualSwing): lag = how far behind the off cut runs (of the swing), sync = the
                 // same for a cut straight down or up the middle, shift = how far across the off arc sits, drop = how much lower
                 regular: { lag: 0.16, sync: 0.04, shift: 0.36, drop: 0.06 },             // both forward: a parallel two-beat
                 mixed:   { lag: 0.26, sync: 0.12, shift: 0.32, drop: 0.16 },             // the reversed off blade rakes through after, at the hip
                 reverse: { lag: 0.07, sync: 0,    shift: 0.3,  drop: -0.02, hop: 0.06 }, // both reversed: twin blades almost as one, springing into it
                 // a SHOTO in the off hand (laid over the pairing's own): a third shorter, so the body carries it in. The off
                 // shoulder is thrown round behind the cut (turn, radians), he leans over it, and the hips and the front foot
                 // drive on (body: as data/swing-body.js, added while the short blade strikes)
                 shoto: {
                   regular: { turn: 0.4, lean: 0.15, body: { step: 0.2, z: 0.2, sink: 0.05 } },
                   mixed:   { drop: 0.08, turn: 0.4, lean: 0.15, body: { step: 0.2, z: 0.2, sink: 0.05 } },
                   reverse: { turn: 0.25, lean: 0.15, body: { step: 0.2, z: 0.2, sink: 0.05 } },
                 },
               },
               load: 0.05, accel: 2.5, lag: 0.5, recover: 0.65, weight: 0.06 },   // whippy, light, and never just one
    // Jar'Kai finishes on a spinning double cut: one blade, then the other, all the way round
  darksaber: { tc: 0.24, ts: 0.36, tf: 0.68, bite: 0.075, reach: 1.2, two: true, spinHop: 0, drop: 0.16, offFlare: 0, overshoot: 0.35,
               twist: 0.8, finisher: { pattern: 'forward', spin: 0, hop: 0.1 },
               load: 0.1, accel: 2.6, lag: 0.08, recover: 0.4, weight: 0.08 },
};

/* ---------------- the FREE HAND through a one-handed cut ----------------
   [wind-up, strike, follow-through] targets for the off hand (chest space), blended from the guard's own off-hand place
   by the form's offFlare. A FOREHAND (the blade travelling across the body toward the off side) reaches the off hand out
   at the foe on the wind-up, then pulls it back to the hip as the blade comes through: the counter-pull that turns the
   shoulders into the cut. A BACKHAND tucks it in to the chest and flings it out the other way as the blade goes out. */
export const SWING_OFF = {   // (each a hand and the way its elbow points: down as it reaches, behind him as it is drawn back out of the blade's way)
  fore: [{ hand: [-0.16, 0.06, 0.52], pole: [-0.5, -0.85, -0.1] }, { hand: [-0.42, -0.2, -0.08], pole: [-0.35, -0.3, -0.9] }, { hand: [-0.42, -0.26, -0.18], pole: [-0.3, -0.25, -0.92] }],
  back: [{ hand: [-0.14, -0.14, 0.28], pole: [-0.55, -0.8, -0.2] }, { hand: [-0.6, -0.1, 0.06], pole: [-0.25, -0.85, -0.45] }, { hand: [-0.7, -0.1, -0.06], pole: [-0.2, -0.85, -0.5] }],
  // (a backhand in the reverse grip is loaded by the off shoulder with the blade hanging down that side: the free hand stays back behind the hip until it has gone)
  revBack: [{ hand: [-0.44, -0.2, -0.1], pole: [-0.35, -0.3, -0.9] }, { hand: [-0.6, -0.12, 0.02], pole: [-0.25, -0.85, -0.45] }, { hand: [-0.7, -0.1, -0.06], pole: [-0.2, -0.85, -0.5] }],
};

/* ---------------- SWING SPINS: pirouettes and blade twirls worked into the cuts ----------------
   A spin is a layer over the normal cut, never a replacement: the same keyframes, the same damage, the strike lands on
   the same key. The body turns turns × 360° over the chamber and settles square just as the blade reaches the strike
   (so the cut hits what is in front of you), the blade can wheel (twirl: turns about the hand) while it coils, and the
   step drives further (travel × the cut's root motion, at least `reach` metres). Only grounded, non-finisher, non-riposte,
   non-back cuts spin, and any cancel (guard, Force, dash) ends it at once.
   A spin is EARNED and PAID FOR: it only comes on a link struck in rhythm (the flow link that chains out of the last cut's
   follow-through, never a mashed or opening cut), at most once per `cd` seconds, and it costs `stam` × the form's swing
   stamina on top (no stamina to spare, no spin). The longer cut (`dur`) is the recovery it trades.
   `mid` is the second link of a string (combo step 1); `move` is a strafe cut (A / D) on any other link. A spin cut is
   `dur`× longer than a plain one: the turn has to fit before the strike, and a full turn in a plain cut's time reads as a snap. Regular grip wheels the blade; a reverse grip keeps it laid along
   the forearm, so it spins with the body only. */
export const SWING_SPINS = {
  shiicho: { mid: null,                                                                       // plain: no flourish mid-string,
             move: { turns: 1, twirl: 0, travel: 1.4, reach: 1.4, dur: 1.25, stam: 0.5, cd: 3 },             // but a strafing sweep wheels right round,
             // and the SARLACC ADVANCE (its signature): W struck in rhythm wheels the blade right round while the feet drive
             // forward through the crowd, cutting everything about you (its sweep rolls off guards: stances.js sweepThrough)
             fwd: { turns: 1, twirl: 0, travel: 1.8, reach: 2.6, dur: 1.3, stam: 0.6, cd: 2.5, label: 'SARLACC ADVANCE' } },
  makashi: { mid: { turns: 0, twirl: 1, travel: 1.0, reach: 0.6, dur: 1.15, stam: 0.3, cd: 3 },              // a fencer's wrist twirl, feet stay put
             move: null },
  soresu:  { mid: null, move: null },                                                          // nothing wasted: no spins at all
  ataru:  { mid: { turns: 1, twirl: 0, travel: 1.5, reach: 1.3, dur: 1.45, stam: 0.5, cd: 2.5 },                  // acrobatic: a full pirouette between cuts
            move: null },
  niman:  { mid: { turns: 0, twirl: 1, travel: 1.15, reach: 0.8, dur: 1.25, stam: 0.4, cd: 3 },                // balanced: a wrist-twirl flourish, feet stay put
            move: { turns: 1, twirl: 0, travel: 1.3, reach: 1.2, dur: 1.3, stam: 0.6, cd: 3 } },               // strafing cuts turn through
  djemso: { mid: null,                                                                       // heavy: no flourish, but a strafing cut
            move: { turns: 1, twirl: 0, travel: 1.5, reach: 1.5, dur: 1.2, stam: 0.5, cd: 4 } },              // wheels its weight round
  shien:  { mid: { turns: 1, twirl: 0, travel: 1.3, reach: 1.1, dur: 1.3, stam: 0.4, cd: 3 },                   // reverse grip: the blade stays on the arm,
            move: { turns: 1, twirl: 0, travel: 1.4, reach: 1.3, dur: 1.25, stam: 0.5, cd: 3 } },             // so the whole body turns the cut, arm out
  juyo:   { mid: { turns: 1, twirl: 0, travel: 1.6, reach: 1.4, dur: 1.35, stam: 0.4, cd: 2 },                  // ferocious: spins into the next cut
            move: { turns: 1, twirl: 0, travel: 1.5, reach: 1.4, dur: 1.25, stam: 0.4, cd: 2 } },
  vaapad: { mid: { turns: 0, twirl: 1, travel: 1.0, reach: 0.7, dur: 1.2, stam: 0.3, cd: 3 },                   // a sudden wheel of the blade
            move: null },
  staff:  { mid: { turns: 0, twirl: 1, travel: 1.1, reach: 0.8, dur: 1.2, stam: 0.3, cd: 2 },                   // the staff wheeled in one hand between cuts
            move: { turns: 1, twirl: 0, travel: 1.4, reach: 1.3, dur: 1.25, stam: 0.4, cd: 2.5 } },           // and a strafing cut turns right round with it
  jarkai: { mid: null,                                                                                          // no wrist twirl: two blades would tangle
            move: { turns: 1, twirl: 0, travel: 1.4, reach: 1.2, dur: 1.2, stam: 0.35, cd: 2.5 } },           // a strafing cut spins right round, both blades out
};
/* a grip's own take on a form's spins, laid over SWING_SPINS (combat.js pickSpin). A reverse-grip blade can't wheel
   about the fist (it lies along the forearm), so the forms that twirl turn the whole body instead, arm out. */
export const SWING_SPINS_GRIP = {
  reverse: {
    niman: { mid: { turns: 1, twirl: 0, travel: 1.2, reach: 1.0, dur: 1.3, stam: 0.4, cd: 3 } },
    jarkai: { mid: { turns: 1, twirl: 0, travel: 1.2, reach: 1.0, dur: 1.25, stam: 0.35, cd: 3 } },   // both reversed (Ahsoka): the twin blades spun round together
  },
};

/* ---------------- DEFLECT SPINS: turning a catch into a spin ----------------
   A bolt caught while the hero is on the move, or the second bolt of a volley inside `volley` seconds, can be turned
   into a spin: the same catch and flick, with the body (turns × 360°) or the blade (twirl: one wheel about the hand)
   carried round it, and a short step in the direction of travel. It is a flourish, not a shield: the catch lands on the
   same beat, the bolt is returned exactly as before, nothing is locked (a cut, a dash or a Force power takes over at once),
   and `cd` seconds must pass before the next. `anticipate` (Niman): the share of catches that are sure (a parry window still open when the bolt lands, or a held guard) where the twirl is started early enough that the bolt meets the blade at the bottom of the wheel. The turn is toward the side the bolt arrived on (weapon side = clockwise).
   Ataru (Form IV) is the acrobat: it whirls through a pirouette to cover every angle, as the form's duellists do on the
   move. Niman (Form VI) keeps what is useful of both: an economical wrist-twirl of the blade, feet staying put. Djem So
   (Form V) is power and the straight line: it plants and answers, no spin. */
export const DEFLECT_SPINS = {
  soresu: { turns: 0, twirl: 1, dur: 0.38, cd: 1.1, volley: 0.9, step: 0,
            anticipate: 0.7 },   // the blaster form: the twirl meets most sure catches at the bottom of the wheel
  ataru:  { turns: 1, twirl: 0, dur: 0.5, cd: 1.8, volley: 0.9, step: 1.0 },
  niman:  { turns: 0, twirl: 1, dur: 0.42, cd: 1.5, volley: 0.9, step: 0,
            anticipate: 0.5 },
  shiicho: { turns: 0, twirl: 0, dur: 0.4, cd: 2.5, volley: 0.9, step: 0.5 },
  shien:   { turns: 1, twirl: 0, dur: 0.42, cd: 1.3, volley: 0.9, step: 0.4 },
  staff:   { turns: 0, twirl: 1, dur: 0.36, cd: 0.9, volley: 0.9, step: 0, anticipate: 0.6 },   // the staff's whirl: wheeled into a volley, both ends catching
  vaapad:  { turns: 0, twirl: 1, dur: 0.38, cd: 1.4, volley: 0.9, step: 0, anticipate: 0.6 },   // Mace's economy: a wheel of the blade meets the volley   // the bolt-hunter turns through a volley on the blade laid along its arm   // taught early and kept simple: a step into the catch   // on a share of catches the twirl starts BEFORE the bolt lands, so it strikes the blade at the bottom of the wheel
};

/* ---------------- DEFLECTS: where the blade goes to catch a blaster bolt ----------------
   Zones are where the bolt arrives, seen from the hero: high / mid / low, on the weapon side (R, +x) or across the body
   (L, −x). Each zone has two or three catches, picked in turn (never the same one twice running), so a volley reads
   like the films: Obi-Wan's overhead cover, the hanging guard with the tip down, the vertical wall turned out, the
   cross-body pick-off. The blade meets the bolt, then FLICKS on (flick: how far the hand and tip carry the bolt away).
   Regular grip blocks with the blade standing up from the fist; reverse grip catches on the blade laid along the
   forearm, so its blocks hang the tip down and lead with the elbow. Two-handed forms (Djem So) close the off hand on
   the hilt; one-handed forms keep their free hand out (data from the form's block guard). */
export const SABER_DEFLECTS = {
  regular: {
    highR: [
      { hand: [0.3, 0.5, 0.32],   blade: [-0.86, 0.42, 0.28], twist: 0.1,   flick: [0.08, 0.06, 0.04] },   // overhead cover, tip across
      { hand: [0.36, 0.42, 0.3],  blade: [0.1, 0.92, 0.38],   twist: 0.2,   flick: [0.1, 0.02, -0.04] },   // tall wall turned out
    ],
    highL: [
      { hand: [-0.06, 0.5, 0.36], blade: [0.7, 0.62, 0.3],    twist: -0.3,  flick: [-0.08, 0.06, 0.02], pole: [0.7, 0.1, -0.6] },
      { hand: [0.02, 0.56, 0.32], blade: [-0.62, 0.7, 0.32],  twist: -0.2,  flick: [-0.1, 0.04, 0.04], pole: [0.8, -0.1, -0.5] },
    ],
    midR: [
      { hand: [0.36, 0.06, 0.36], blade: [0.18, 0.95, 0.24],  twist: 0.22,  flick: [0.1, 0, 0.04] },        // vertical, weapon side
      { hand: [0.32, 0.12, 0.42], blade: [0.62, 0.6, 0.5],    twist: 0.28,  flick: [0.08, 0.04, 0.06] },   // angled out, tip forward
      { hand: [0.3, -0.04, 0.4],  blade: [0.4, 0.88, -0.1],   twist: 0.3,   flick: [0.1, -0.02, 0] },      // turned-over wrist, tip back
    ],
    midL: [
      { hand: [-0.12, 0.04, 0.4], blade: [-0.2, 0.95, 0.22],  twist: -0.35, flick: [-0.1, 0, 0.04], pole: [0.7, -0.4, -0.5] },
      { hand: [-0.06, 0.12, 0.44], blade: [-0.66, 0.58, 0.45], twist: -0.3, flick: [-0.1, 0.04, 0.06], pole: [0.7, -0.3, -0.5] },
    ],
    lowR: [
      { hand: [0.32, 0.2, 0.36],  blade: [0.22, -0.95, 0.24], twist: 0.2,   flick: [0.1, 0, 0.04], pole: [0.9, -0.1, -0.3] },   // hanging guard
      { hand: [0.3, -0.18, 0.42], blade: [0.55, -0.5, 0.66],  twist: 0.25,  flick: [0.1, -0.04, 0.04] },   // low sweep, tip out front
    ],
    lowL: [
      { hand: [-0.06, 0.18, 0.4], blade: [-0.3, -0.92, 0.24], twist: -0.35, flick: [-0.1, 0, 0.04], pole: [0.9, 0.1, -0.4] },
      { hand: [-0.08, -0.16, 0.44], blade: [-0.58, -0.48, 0.66], twist: -0.3, flick: [-0.1, -0.04, 0.04], pole: [0.7, -0.4, -0.5] },
    ],
  },
  reverse: {
    highR: [
      { hand: [0.3, 0.5, 0.34],   blade: [-0.78, -0.5, 0.3],  twist: 0.1,   flick: [0.08, 0.06, 0.02], pole: [0.9, -0.1, -0.3] },   // forearm shield over the brow
      { hand: [0.38, 0.4, 0.3],   blade: [0.3, -0.9, 0.3],    twist: 0.2,   flick: [0.1, 0.04, 0], pole: [0.9, 0.1, -0.3] },
    ],
    highL: [
      { hand: [-0.06, 0.5, 0.38], blade: [0.72, -0.58, 0.3],  twist: -0.3,  flick: [-0.1, 0.06, 0.02], pole: [0.8, 0.2, -0.5] },
      { hand: [0.04, 0.54, 0.34], blade: [-0.3, -0.9, 0.3],   twist: -0.25, flick: [-0.08, 0.04, 0.04], pole: [0.9, 0.1, -0.4] },
    ],
    midR: [
      { hand: [0.38, 0.14, 0.36], blade: [0.2, -0.95, 0.22],  twist: 0.22,  flick: [0.1, 0, 0.04], pole: [0.9, -0.2, -0.3] },   // blade hung down the weapon side
      { hand: [0.34, 0.06, 0.42], blade: [0.82, -0.3, 0.48],  twist: 0.3,   flick: [0.1, 0, 0.06], pole: [0.8, -0.4, -0.3] },   // elbow out, blade swept forward
    ],
    midL: [
      { hand: [-0.1, 0.16, 0.42], blade: [-0.2, -0.95, 0.24], twist: -0.35, flick: [-0.1, 0, 0.04], pole: [0.9, -0.1, -0.4] },
      { hand: [-0.06, 0.14, 0.46], blade: [-0.3, -0.45, 0.84], twist: -0.3, flick: [-0.1, 0, 0.06], pole: [0.9, 0.3, -0.3] },   // elbow up, the blade hooked out in front
    ],
    lowR: [
      { hand: [0.34, -0.06, 0.38], blade: [0.4, -0.8, 0.45], twist: 0.2,   flick: [0.1, -0.04, 0.04], pole: [0.8, -0.4, -0.3] },
      { hand: [0.3, 0.04, 0.44],  blade: [0.1, -0.7, 0.7],    twist: 0.15,  flick: [0.08, -0.04, 0.06], pole: [0.9, -0.3, -0.3] },
    ],
    lowL: [
      { hand: [-0.06, 0.04, 0.42], blade: [-0.15, -0.85, 0.5], twist: -0.3, flick: [-0.1, -0.04, 0.04], pole: [0.9, 0.2, -0.4] },
      { hand: [0.0, 0.06, 0.46],  blade: [-0.12, -0.72, 0.68], twist: -0.25, flick: [-0.08, -0.04, 0.06], pole: [0.9, -0.2, -0.4] },
    ],
  },
  /* THE SABER STAFF (SWING_STYLE.staff set) — two blades to catch with: a bolt high or low across the body is taken on
     the FAR blade (the near one dropped or raised out the weapon side, the staff turned so the far end stands in the
     line), so the hands stay near the middle and never cross. Its catches are bars and upright walls, not a single
     blade's angles. */
  staff: {
    highR: [
      { hand: [0.24, 0.5, 0.38],  blade: [0.92, 0.3, 0.25],   twist: 0.1,   flick: [0.08, 0.06, 0.04] },   // a bar over the brow, near blade out
      { hand: [0.3, 0.4, 0.4],    blade: [0.55, 0.78, 0.3],   twist: 0.18,  flick: [0.1, 0.04, 0] },      // tipped up the weapon side
    ],
    highL: [
      { hand: [0.08, 0.46, 0.42], blade: [0.9, -0.32, 0.28],  twist: -0.15, flick: [-0.08, 0.06, 0.02] },  // the far blade raised across the head
      { hand: [0.12, 0.3, 0.44],  blade: [0.72, -0.62, 0.3],  twist: -0.2,  flick: [-0.1, 0.04, 0.04] },
    ],
    midR: [
      { hand: [0.34, 0.12, 0.4],  blade: [0.16, 0.96, 0.22],  twist: 0.2,   flick: [0.1, 0, 0.04] },        // upright down the weapon side
      { hand: [0.3, 0.06, 0.46],  blade: [0.6, 0.65, 0.45],   twist: 0.26,  flick: [0.08, 0.04, 0.06] },   // angled out, tip forward
    ],
    midL: [
      { hand: [0.06, 0.06, 0.46], blade: [0.75, -0.6, 0.27],  twist: -0.25, flick: [-0.1, 0, 0.04] },      // far blade up the off side
      { hand: [-0.02, 0.26, 0.44], blade: [0.08, 0.97, 0.22], twist: -0.3,  flick: [-0.1, 0.02, 0.04] },   // stood upright in front
    ],
    lowR: [
      { hand: [0.3, -0.08, 0.44], blade: [0.5, -0.8, 0.32],   twist: 0.2,   flick: [0.1, -0.04, 0.04] },   // near blade swept down the weapon side
      { hand: [0.24, 0.24, 0.42], blade: [0.2, -0.95, 0.22],  twist: 0.15,  flick: [0.1, 0, 0.04], pole: [0.9, -0.1, -0.3] },   // hung down from a high fist
    ],
    lowL: [
      { hand: [0.16, 0.1, 0.46],  blade: [0.65, 0.7, 0.28],   twist: -0.2,  flick: [-0.1, -0.04, 0.04] },  // far blade down past the off knee
      { hand: [0.1, 0.26, 0.44],  blade: [0.3, 0.93, 0.2],    twist: -0.25, flick: [-0.08, -0.04, 0.06] },
    ],
  },
};
