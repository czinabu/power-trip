// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S BATTALION (allies/battalion.js runs it). The trooper gives orders to each clone by name (data/allies.js ORDERS). A Jedi
// has two calls, and each is for everybody at once: the squad at their side, and every stretch of a moving front (game/front.js).
//   WITH ME          tap: they get up out of cover and go in beside you
//   HOLD THE LINE    hold the key: they dig in where they are and lose fewer men
// Neither one wins the fight: a charge thins a row and keeps heads down, and what holds that row together is still yours to bring down.

export const BATTALION = {
  holdTime: 0.3,            // s the key is held before it is HOLD THE LINE and not WITH ME

  with: { time: 10, cd: 26, // s it lasts, and s from one to the next
    back: 8,                // s sooner it is ready for each officer, gun or shield brought down
    // the squad
    reach: 20,              // m from you they look for somebody to go in on, with nobody under your crosshair
    ahead: 3, side: 2.5, row: 1.9,   // m in front of you, out to each side, and further out for each man after the first two
    short: 4,               // m from whoever they are going for that they stop
    run: 1.45,              // × their pace
    fire: 0.72,             // × the time between their shots
    take: 0.8,              // × what a hit does to them
    // a front
    out: 7, stop: 6,        // m past their own line they go with nobody ahead of them, and m short of the enemy's row they stop
    step: 2.5, look: 0.5,   // m you have to have gained before they come on again, and s between looks
    kills: [1.5, 2.4],      // s between those of theirs who go down to it, a stretch (from the men they have left to send)
    leaves: 4,              // of a row it never goes below: the rest are for you
    costs: [2, 3.4],        // s between those of yours who do
    nerve: 0.35 },          // the share of their row that keeps shooting into it

  hold: { time: 20, cd: 24,
    take: 0.55,             // × what a hit does to them, squad and line
    losses: 2.2,            // × the time between men lost
    stands: 2.2,            // × how long a stretch lasts against a push with nobody there
    down: 1.5 },            // × the time they keep their heads down between shots
};

export const BATTALION_WORDS = {
  with: { name: 'WITH ME', on: 'WITH YOU', cries: ['WITH THE GENERAL!', 'UP! UP! GO!', 'RIGHT BEHIND YOU, GENERAL!', 'ON YOUR FEET, BOYS!'] },
  hold: { name: 'HOLD THE LINE', on: 'HOLDING', cries: ['DIG IN!', 'HEADS DOWN! HOLD!', 'NOBODY MOVES!', 'WE\'LL HOLD IT, GENERAL!'] },
  wait: (s) => 'THEY NEED ' + s + 'S',
  trooper: 'THE SQUAD ANSWERS TO THE TROOPER',
  down: 'YOUR SQUAD IS DOWN',
};
