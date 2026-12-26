// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* DUEL STRAFE — squared up with one duellist and nobody else to worry about, strafe comes on by itself, and goes off when
   anybody else could reach you, or you look away (player/duel-strafe.js). Settings · DUEL STRAFE turns it off. */
export const DUEL_STRAFE = {
  start: 7, stop: 10.5,     // it comes on with the duellist this close (m), and stays on until it's this far
  cone: 0.6, keep: 0.25,    // ...and about where you look (cosine): turn away and you run free
  settle: 0.2,              // s all of that has to hold before it comes on...
  grace: 0.35,              // ...and has to have stopped holding before it goes (a foe's leap over you, a flick of the view)
  crowd: 18, guns: 40,      // anyone else hostile this close (m), or a gunner this close, is a threat from outside
  leave: 5,                 // m/s: a foe going away from you faster than this is running, not duelling: sprint after it
};
