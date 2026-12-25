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

// A GIANT over the place (world/giants.js: a walker, a warship, a great statue) gets a picture of its own. The lens is near the
// ground a few steps behind the hero, the two of them apart in the frame, and it tips up from the hero to the top of the giant and
// stays there a moment: something only looks huge next to someone small, and only if you are given the time to look up at it.
// A chapter's title comes up over the same shot (game/cutscene.js firstLook)
export const GIANT = {
  hold: 3.4,      // s the picture holds, the tipping up in it
  title: 4.4,     // ...and as the shot a chapter's title is on
  rise: [0.06, 0.62],   // when in that the lens tips up: from this share of it to that
  at: 0.3,        // how far out from the middle of the frame the hero stands (1: its edge)...
  over: 0.15,     // ...and the middle of the giant, on the other side
  top: 0.82,      // how far up the frame (0 the middle, 1 the edge) the top of it ends up; under a letterbox that much less
  tilt: [8, 36],  // degrees: the least and the most the lens ends up tipped by
  low: 0.2,       // the share of that it starts from
  back: [[6.6, 0], [5.2, 0.04], [8, 0.05], [4.2, 0.12]],     // how far behind the hero, and how high off their feet: best first, each with what
  up: [[0.45, 0], [0.9, 0.05], [1.5, 0.12]],                  // it costs, as above
  tall: 28,       // degrees over the horizon it has to reach, seen from the hero, to be worth it
  aside: [30, 62],   // degrees off the way the hero faces: no worse up to the first, not at all past the second
  round: [20, 70],   // the same for how far round from behind the hero the lens has to go for it
  scene: { aside: [60, 180], round: [80, 180] },   // (a scene cuts to it and away again, so it can stand anywhere round the hero)
  cost: 0.2,         // ...and what the most of either costs
  seen: 0.35,     // how much of its upper part has to be in plain sight: the lens goes for the part that is
  good: 0.62,     // and how good a picture it has to be, or the place finds one like any other
};

// a place that wants a lens of its own, by mission or chapter id, else by map. It still has to have a clear view: without
// one the place finds its picture like any other
export const PICTURES = {
  icefront: { back: 4.6 },              // (on the trench's near lip: from further back its edge runs black across the frame)
  order66: { side: -1, back: 4.6 },     // (in front of the officer who stands behind them)
  breakout: { side: -1, back: 4.6 },    // (in front of the rocks, with the console off to one side)
};
