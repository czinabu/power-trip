// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT A DUELLIST DOES WITH ITS TURN (enemies/duel-intent.js) — with its attack turn a duellist measures you from just outside
   its reach (data/duel.js FOOTWORK), then cuts. Here it may do something with that beat instead:
     PRESS   it strides in and strings honest cuts (no feint, no held strike), and ends it overreached if you stood up to it: the first cut in lands
             (backing away from it, or sitting behind a guard the whole time, earns nothing: parry it or step round it).
             It comes for a reason: you gave ground, sat behind your guard, or cut at nothing.
     CIRCLE  it swings round toward the side your guard isn't on, and cuts from that same side. One short arc, then it strikes.
     WAIT    it stands off and lets you make the mistake (Soresu).
   One foe presses a hero at a time, and nobody does any of it in a crowd of three or more (the crowd has its own order:
   enemies/group-pressure.js), nor a final boss, a training partner or an initiate (it has no footwork). */
export const INTENT = {
  // the chance it presses, by why (own: no reason but its nature), that it circles, and how long it waits (s) if it is the kind that does
  form: {
    ataru:   { press: { own: 0.35, back: 0.8,  turtle: 0.6,  miss: 0.7 }, circle: 0.25 },
    juyo:    { press: { own: 0.4,  back: 0.85, turtle: 0.7,  miss: 0.8 }, circle: 0.2 },
    djemso:  { press: { own: 0.3,  back: 0.75, turtle: 0.8,  miss: 0.8 }, circle: 0.1 },
    jarkai:  { press: { own: 0.35, back: 0.75, turtle: 0.7,  miss: 0.7 }, circle: 0.35 },
    shien:   { press: { own: 0.2,  back: 0.6,  turtle: 0.6,  miss: 0.7 }, circle: 0.2 },
    staff:   { press: { own: 0.2,  back: 0.5,  turtle: 0.5,  miss: 0.6 }, circle: 0.3 },
    niman:   { press: { own: 0.15, back: 0.5,  turtle: 0.5,  miss: 0.6 }, circle: 0.3 },
    shiicho: { press: { own: 0.15, back: 0.5,  turtle: 0.4,  miss: 0.5 }, circle: 0.15 },
    vaapad:  { press: { own: 0.1,  back: 0.4,  turtle: 0.4,  miss: 0.9 }, circle: 0.3 },
    makashi: { press: { own: 0.05, back: 0.25, turtle: 0.25, miss: 0.5 }, circle: 0.75 },
    soresu:  { press: { own: 0,    back: 0,    turtle: 0.15, miss: 0.9 }, circle: 0.1, wait: [0.5, 1.3] },
  },
  // × both, by rank. cuts: how many a press runs to [least, most] · both: the chance a circle ends in a press (a named foe: a master's)
  rank: {
    initiate: { mul: 0.25, cuts: [2, 2], both: 0 },
    adept:    { mul: 0.45, cuts: [2, 2], both: 0 },
    knight:   { mul: 0.8,  cuts: [2, 3], both: 0.1 },
    master:   { mul: 1,    cuts: [3, 3], both: 0.4 },
  },
  diff: { padawan: 0.5, knight: 1, master: 1.15 },   // × both; on Padawan a press is two cuts, whoever it is
  gunner: 0.5,           // × the chance to press the Mandalorian or the trooper for backing off: room is how they fight
  rest: [2.5, 4.5],      // s after one of them before the next
  // the reasons. back: going away from it this fast (m/s) · turtle: s behind a raised guard · miss: this long (s) after your cut hit nothing, this near (m)
  why: { back: 2.2, turtle: 0.9, miss: 0.5, near: 6 },
  // press: m/s it strides in through its wind-ups (FOOTWORK.inSpeed otherwise) · s it has to get its first cut off · dmg × its cuts
  press: { inSpeed: 4.8, life: 3, dmg: 1.2 },
  circle: { arc: 48, pace: 0.58, time: 1.4 },   // degrees round you · × its run · s at most
};
