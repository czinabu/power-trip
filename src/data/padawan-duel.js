// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR PADAWAN IN A DUEL: how Tavi works a boss's flank while you hold its front, and the one call you have for them
// (allies/padawan-duel.js runs it). Edit freely.
//
// THE IDEA: Tavi makes openings and uses yours. You still win the duel: `most` caps what Tavi's blade ever takes off a
// foe, `keep` leaves the last of it to you, and Tavi's strain wears a guard down but never breaks it.
export const PADAWAN_DUEL = {
  near: 13, stop: 5,          // you within `near` m of the foe and Tavi goes in; past `near` + `stop` they come back off it
  // WHERE THEY STAND: the bearing round the foe from you (rad: 0 is beside you, 3.14 its back) and how far off its body (m)
  wait: { at: 1.65, off: 2.7 },     // you and it are sizing each other up: out on its side
  round: { at: 2.45, off: 2.1 },    // you're trading blows or holding its swings: round behind it
  back: { off: 4.4, time: 0.9 },    // clear of it: after a strike, or with its eyes on them
  clear: { off: 6.5 },              // it is doing something nobody can stop: well out of the way
  step: 0.75,                       // rad of the circle taken at a time (so they go round it, never through it)
  pace: 1.15, dash: 1.75,           // × their speed, circling and going in
  front: 0.35,                      // a cut from inside this much of its facing (cos) meets its blade instead of landing
  // WHAT THEY STRIKE ON, each something you did: dmg × their own cut, strain on its guard (of about 160), s before the next
  strike: {
    open:  { dmg: 1.0,  strain: 0,  rest: 2.0 },   // you parried it, broke its guard, or it is still coming back from a swing
    lock:  { dmg: 0.6,  strain: 0,  rest: 3.2, help: 0.22 },   // blades bound: the bind tips your way by `help`
    press: { dmg: 0.6,  strain: 8, rest: 3.2 },   // you're cutting into its guard
    hold:  { dmg: 0.6,  strain: 8, rest: 3.6 },   // it is swinging at your guard
    call:  { dmg: 1.2,  strain: 16, rest: 2.2 },   // you called for it
  },
  most: 0.08, keep: 0.12,     // the share of its health Tavi may take in all, and the last share they never touch
  // ITS EYES: a named foe (never a final boss) may turn on whoever cut it, and its back opens to you
  draw: { chance: 0.25, time: 1.6, every: 12, call: 2.2, wakes: 0.01 },   // wakes: cut in the back by you for this share of its health, it comes round again
  // STEPPING IN: you're badly hurt, or backing off from it: Tavi goes in at its side and takes its eyes off you for a moment
  // (at: the bearing round it from you, as above: never between the two of you)
  cover: { hp: 0.35, away: 6.5, time: 3, every: 16, off: 1.5, at: 1.35 },
  // OUT OF YOUR WAY (allies/padawan-way.js), whatever they are doing: m to each side of the line from you to your foe that
  // is kept clear, `near` of it within `sweep` m of you; for a foe within `reach`; push: m/s they get off it at;
  // brake: m/s² they pull up at before it; round: m past either end of it they go round by
  way: { reach: 11, half: 1.25, near: 1.6, sweep: 2.4, behind: 0.1, back: 2.2, edge: 0.15, push: 5.5, brake: 32, round: 1.7 },
  // THE CALL
  call: { cd: 14, first: 7, for: 5, reach: 26 },   // cd: s between · first: s into a duel before the first
};
// what Tavi says, now and then
export const PADAWAN_LINES = {
  start: ['I\'LL TAKE ITS SIDE!', 'KEEP IT BUSY, MASTER!'],
  open: ['NOW!', 'IT\'S OPEN!'],
  lock: ['HOLD IT THERE!', 'I\'VE GOT ITS SIDE!'],
  press: ['BEHIND YOU!', 'OVER HERE!'],
  hold: ['BEHIND YOU!', 'KEEP HOLDING!'],
  call: ['GOING IN!', 'ON IT, MASTER!'],
  draw: ['IT\'S LOOKING AT ME! HIT IT!', 'ITS BACK IS OPEN!'],
  cover: ['GET YOUR BREATH! I\'VE GOT IT!', 'OVER HERE! LOOK AT ME!'],
  me: ['WITH YOU, MASTER!', 'COMING!'],
};
