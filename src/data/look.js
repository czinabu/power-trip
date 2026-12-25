// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOOK (game/look.js): hold O and the view turns to where you are meant to go. Edit freely.
export const LOOK_BUTTON = {
  turn: 0.2,    // s the turn there takes to get most of the way (all of it: about three times that)...
  back: 0.15,   // ...and the way back once the key is let go
  reach: 8, shot: 26,   // m: no looking away with a foe this close, or one this close winding up at you...
  calm: 1.2,            // ...or this soon (s) after a blow given or taken
  near: 5,      // m: a spot closer than this needs no pointing out
  own: 0.12,    // radians of turning the view yourself before it is yours to keep, where it is
  pitch: [-0.08, 0.26],   // radians the view may be tipped (up, down) as it looks: a view of the hero's feet levels out
  about: 1.6,   // m over the hero's feet the lens swings round
};
