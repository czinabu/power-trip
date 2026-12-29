// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* STOOD CLEAR OF HIM, as data (boss/stand-clear.js runs it): how far a hero and a final boss are kept apart while he is on his knees and
   you are shown it, or while he waits on you. The last cut lands at arm's length, and a saber held at rest reaches well past that:
   he would kneel there with it through his chest. */
export const CLEAR = {
  // m between the two of them. A Form I guard at rest (the longest reach there is; a gun's is far less) touches a boss who is down on one
  // knee, leaning forward, from 3.4 m, and one down on both from 3.1 m. In a picture it has to show short of him, too
  turn: 4.2,       // the end of a phase: on one knee, seen from the side
  fall: 4,         // beaten: on both knees, and while he waits on the last blow (data/last-blow.js reach is a little more)
  draw: 1.7,       // × how fast the rest of the cut that beat him is run out while you are shown it: a low thrust would hang there, pointed into him as he kneels
  fell: 3.45,      // struck down: whoever cut him down draws the blade out of him and steps back this far before he goes over, lowering it
  time: 0.24,      // s the blow takes to drive him back that far
  wide: 1.6,       // rad either side of straight back he may be driven, where there is no floor for him right behind
  room: 0.8,       // m of clear floor he needs round him (× his size)
  step: 0.35,      // m up or down he can be driven: a stair, never off the edge of something
  even: 0.2,       // m the floor may rise or fall under him where he ends up: all of him on the same stair
  back: 2.6,       // m/s a hero walks back who is still nearer than that (there was no floor for him to go to)
  off: 5.2,        // m/s they step back from the last blow
  high: 1.6,       // m over or under him where none of it counts
  square: 0.35,    // rad: driven off further to one side than this, the hero comes round to him on guard. The rest of the blow would sweep on into him
};
