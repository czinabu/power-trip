// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIRST PICTURE of a place (game/first-picture.js): the hero from low behind, a third of the way across the frame, with
// the place rising over them. It holds for a moment and then the lens comes in to the play view. Edit freely.
//   off    how far round from straight behind the hero the lens stands (degrees)
//   back   how far from them (m)
//   up     how high (m over their feet)
//   tilt   how far it is tipped up (degrees)
//   fov    how much it takes in, top to bottom (degrees)
//   side   which side of the hero: 1 their right, -1 their left (left out: whichever has the better view)

export const OPEN = {
  hold: 2,        // s the picture holds...
  ease: 1.4,      // ...and s the lens then takes to come in to the play view
  skip: 0.8,      // s it takes after a scene that was skipped
  letGo: 0.35,    // s it takes once you touch anything: a key, a button, the stick, the mouse
  turn: 0.05,     // how far you look round before that counts as touching it (radians)
  push: 0.05,     // the share of its distance the lens creeps in while the picture holds
  at: 0.26,       // where across the frame the hero stands (0 the middle, 1 the edge)
  lens: { off: 17, back: 6.8, up: 1.1, tilt: 14, fov: 68 },
  // with no clear view from there it looks for one: further round, closer in, higher up. Each comes with what it costs:
  // how much clearer the view from there has to be
  round: [[17, 0], [32, 0.05], [48, 0.12], [64, 0.2]],
  closer: [[1, 0], [0.8, 0.04], [0.63, 0.1], [0.5, 0.2]],
  higher: [[1.1, 14, 0], [1.9, 9, 0.06], [2.8, 3, 0.14]],
  // what fills the frame close by spoils it: all of it from this near (m), none of it from this far
  clutter: [2, 9],
  good: 0.7,      // the worst picture still worth showing (1: nothing in the way at all)
  aside: 0.2,     // one of your squad this much in the way (0 not at all, 1 right in front of the hero) stands aside for it...
  asideCost: 0.08,   // ...and each one who has to makes it that much worse a picture: better one with them in it
};

// a place that wants a lens of its own, by mission or chapter id, else by map. It still has to have a clear view: without
// one the place finds its picture like any other
export const PICTURES = {
  icefront: { back: 4.6 },              // (on the trench's near lip: from further back its edge runs black across the frame)
  order66: { side: -1, back: 4.6 },     // (in front of the officer who stands behind them)
  breakout: { side: -1, back: 4.6 },    // (in front of the rocks, with the console off to one side)
};
