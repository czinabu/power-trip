// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* GROUP PLANS: what a group of the Empire's, the Iron Guard's or the Crimson Guard's does together, picked from who is
   there, called out loud first, and undone by beating the foe it hangs on. The code is enemies/plans.js; the sides with a
   way of fighting of their own have that instead (data/ways.js).

     PIN     gunners and blades           two gunners kneel and keep firing, the blades swing round to your side
     WEDGE   a brute or a shield, others  he leads and swings first, the rest walk close behind him
     CORDON  a duellist and troopers      he fights you, they stand across your way out, with one gap in it
     HOLD    only guns                    half fire while half fall back, then they swap

   THE RULES EVERY PLAN KEEPS
     · one of them calls it, arm up, before anybody moves: hit him in that time and it never starts
     · nobody attacks who couldn't have without it: the turns and the firing slots are the director's (enemies/director.js)
     · it hangs on somebody you can get at, and beating him pays: the others stand open
     · it ends by itself, and ordinary fighting comes between two of them
     · bosses, the named, foes with a mission's errand and guards who have seen nobody never take part

   A number given by difficulty is by(padawan, knight, master); [a, b] is anything between the two. */
const by = (padawan, knight, master) => ({ padawan, knight, master });

export const PLANS = {
  near: 20,                 // m from a hero that counts as in his fight
  least: 3,                 // this many of them, or nobody plans anything
  first: [1.5, 3],          // s together near a hero before the first
  most: 12,                 // s one lasts
  rest: [3, 5],             // s of ordinary fighting after it...
  ramp: [0.3, 1],           // ...divided by how deep in the run it is (data/tactics.js RAMP), kept between these: rare at first
  again: 1.5,               // s before they look again, when nothing fitted
  cutOff: 4,                // s before the next, when the caller was hit
  tell: 0.7,                // s the arm is up
  open: 1.6,                // s the others stand open when it breaks
  gap: 0.75,                // × the pause between one's turn and the next while a plan is on: breaking it is worth something

  pin: {
    guns: 2, side: 1.75,    // how many of them kneel · rad round you from the guns that the blades come in at
    keep: [5, 15],          // m from you a gunner can be to plant himself: nearer or further, somebody else is asked
    near: 3.6,              // ...unless there is nobody else: then one this close will do. (He stays there, and they would never plan anything)
    hurt: 0.35,             // a gunner who has lost this share of his health to you since the call counts as dropped (his own bolt, sent home)
  },
  wedge: {
    back: 2.3, apart: 1.35, row: 1.7,   // m behind him the first two walk · m to either side · m between one pair and the next
    guns: 4.5, wide: 2.6,   // the gunners: m behind him · m to either side, to fire past his shoulders
    walk: 5,                // s he has to get to you before the others stop waiting
    after: 4,               // s of ordinary turns once he has swung, before they form up on him again
    round: 1.95,            // rad off his front you have to be to have got behind him...
    reach: 4.5,             // ...within this many metres of him
    push: 1.12,             // × his pace, leading them in
  },
  cordon: {
    duel: 9,                // m: a duellist this close to you has you in a duel
    ring: 10.5, guns: 12.5, // m from the middle of the duel the blades stand · and the gunners
    step: 0.62,             // rad between one and the next: the gap is one place left empty
    shut: 1.5,              // s a place with a wall in its way is kept for him, before he looks for another
    drift: 0.6,             // m/s the ring's middle follows the duellist
    out: 0.8,               // m inside the ring you are on your way out
    guard: 4.2,             // m: one this close to you steps in. Nobody that close: you are through the gap
    nerve: [1.8, 2.6],      // s they run, the duellist beaten
    radius: 17,
  },
  hold: {
    least: 3, swaps: 2, turn: 2.8,      // gunners it takes · times they swap · s between
    back: 6, pace: 1.1,     // m they fall back · × their pace doing it
    rush: 4.2,              // m from you, one falling back is caught in the open...
    hurt: 0.35,             // ...and so is one who loses this share of his health on the way
  },

  /* HOW BOLD THEY ARE. weight: each of theirs as data/lineups.js FOE_COST has it, against `hero` for each hero and `mate`
     for each squadmate near. Over by `over`, or a hero under `hurt` of his health, and they PUSH: waiting ring, the
     gunners' distance and the pause between turns, each × this. How many may attack never changes */
  weight: { hero: 4, mate: 1.5, over: by(2, 1.4, 1.25), hurt: by(0, 1 / 3, 1 / 3) },
  push: { ring: 0.62, guns: 0.78, gap: 0.6 },
  /* FALLING BACK, once a group: the foe the plan hung on is beaten, or a third of them is left. fresh: this many new ones
     make it another group. apart: m they keep between them as they go */
  back: { left: 1 / 3, from: 5, dist: 6, time: 3, pace: 1.05, fresh: 3, apart: 2.2 },
};

/* WHAT IS SHOUTED, by the letter the caller carries (a co-op guest is sent the letter, and says it on their own screen).
   tip: the card the first time in a run. v, f: the officer's own orders (data/tactics.js ORDERS) · b: falling back */
const ORDERS_TIP = ['ORDERS', 'An officer is calling the shots. Hit it while its arm is up to cut the order off, or drop it and its squad breaks and runs.'];
export const CALLS = {
  p: { say: ['PIN THEM DOWN!'], tip: ['THEY PIN YOU DOWN', 'Two kneel and fire while the blades come round your side. Drop a kneeling gunner, or send his bolts home, and the blades stand open.'] },
  w: { say: ['STAY BEHIND HIM!'], tip: ['THEY FOLLOW THE BIG ONE', 'He swings first and the rest walk in behind him. Stagger him, drop him or get behind him, and they all stand open.'] },
  c: { say: ['CUT OFF THE WAY OUT!'], tip: ['THEY CUT YOU OFF', 'The troopers stand round your duel and leave one gap. Beat the duellist and they lose their nerve, or break out through the gap.'] },
  h: { say: ['KEEP YOUR DISTANCE!'], tip: ['THEY KEEP THEIR DISTANCE', 'Half of them fire while the other half fall back. The ones moving can\'t shoot: rush them, or bring one down.'] },
  v: { say: ['VOLLEY! ON MY MARK!', 'VOLLEY! ALL GUNS ON THEM!', 'VOLLEY, TOGETHER! FIRE!'], tip: ORDERS_TIP, key: 'orders' },
  f: { say: ['FLANK THEM! GO WIDE!', 'FLANK! CUT THEM OFF!', 'FLANK LEFT AND RIGHT!'], tip: ORDERS_TIP, key: 'orders' },
  b: { say: ['BACK! REGROUP!'], arm: false },
};
