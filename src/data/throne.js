// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE IRON THRONE, AS DATA: the last chapter of the Mandalorian's story as it is seen on the field (data/campaign-mando.js
// `exegol` has its words, game/throne.js runs it). The Magistrate sits through his Iron Guard with Rook stood beside him in
// a helmet that isn't his, under a shield nobody gets through. When he comes down to you the shield stays shut behind him.
//
// And Rook has been watching that armour for a year. It gives after every big thing he does. So Rook does what he did on a
// ship's wing the summer before (data/missions-finding.js, the Breaker): THREE KNOCKS, a beat, and "NOW!" (game/throne-calls.js).
//
// Metres and seconds. Places are measured from the top step in front of the seat (world/arenas/citadel.js CITADEL.step).

import { ROOK } from './rook.js';

const MAG = 'THE IRON MAGISTRATE';
const rook = (say) => ({ who: ROOK, say }), mag = (say) => ({ who: MAG, rival: true, say });

export const THRONE = {
  chapter: 'exegol', story: 'mando', layout: 'citadel',
  top: 1.2,                              // how high that step is
  sit: { y: 2.38, z: -1.12 },            // where his hips are while he sits
  up: { secs: 1.0, z: 0.62 },            // getting to his feet, and where they are then
  walk: { to: 3, secs: 1.3 },            // and down to the yard, through the shield, to where he fights from
  rook: [2.85, -0.4, 0],                 // x, z, and the way he faces
  front: [1.7, 1.02, 0, 0.8, 2.6],       // x, z, yaw, and how high: up against the shield, where he goes s after the seat is empty
  shield: { color: 0xff3524, k: 0.2 },   // k: how solid it looks (the ring it hangs from: CITADEL.ring)
};

/* THE CALLS. armour: the phase his armour splits in (data/bosses.js MAGISTRATE phases), and the one it splits in if you cut the
   smiths who poured it loose (data/campaign-mando.js, the choice `smiths`) · least: s of warning worth giving
   Every line is said once a run, a retry of the fight included, in this order:
     near / shot    you came up to the shield, or put a bolt in it (r: how near, m)
     door           s into the fight, while the Magistrate still has his own shield
     learn          his armour has split: what Rook knows about it, and the Magistrate, who doesn't turn round
     works          after the first time it worked
     smiths         after the second, if you freed them
     jump           his last charge, which comes for you whatever is open */
export const CALLS = {
  armour: 3, freed: 2, least: 0.45, tally: 1.15, arrow: 1.3, up: 2.95,
  near: { r: 9, lines: [rook('Don\'t touch it! It bites!'), rook('It doesn\'t open from in here. I tried my shoe.')] },
  shot: { lines: [rook('That doesn\'t work! I tried that!'), { who: 'YOU', say: 'With what?' }, rook('My other shoe.')] },
  door: { at: 4.5, lines: [rook('He has a door! Go ROUND his door!')] },
  learn: { lines: [rook('When he does something big, it OPENS! I\'ve watched him!'), rook('I\'ll knock! Like before!'), mag('Quiet, boy.')] },
  works: { lines: [rook('It WORKED! Again! Make him do it AGAIN!'), mag('I said QUIET.')] },
  smiths: { lines: ['The smiths you cut loose poured that armour. They never closed the seams.'] },
  jump: { lines: [rook('JUMP! JUMP!')] },
};
