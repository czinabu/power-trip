// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GATE OPENS (Darth Kharel, once, at the last of his bar), as data. boss/kharel-gate.js runs it.
export const GATE = {
  at: 0.12,          // the share of his bar it comes at (as his last stand, which he makes instead where there is no floor for this)
  smoke: 0.35, wind: 2.1, open: 1.15,   // s he is gone, s it takes to open, and how far into that it does
  // where it stands: the great ring in the gate's own room (`room`); anywhere else one he tears open. r: m its mouth is across the middle ·
  // y: m up · run: m of clear floor between him and it · lane: m either side of that
  room: { x: 0, z: -24.4, y: 8.6, r: 7.9, him: [0, -8] },
  tear: { r: 3, y: 3.1, run: [11, 9], lane: 1.3, reach: 14 },
  // THE DRAG: m/s it moves you toward it · gust: every so many s it draws a breath: `tell` s of warning, then `pull` m/s more for `dur` s
  drag: 2.1, near: 1.25,   // (near: × that at its mouth)
  first: 3.2, gust: [4.2, 5.4], tell: 0.7, pull: 6.5, dur: 0.75,
  mouth: { r: 2.4, dmg: 12, throw: 7 },   // m from it that it burns you, and how far (m) that throws you back out
  // THE CHAINS: three of them, m out from him, and rad round from straight away from the gate
  out: [8.5, 7, 5.5], round: [0, 1.3, -1.3], give: [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6],
  hp: 100, swing: 27, bolt: 0.75, shot1: [8, 60], push: 45, pace: 46,   // what each takes: a swing, a bolt (× its damage, no less and no more than `shot1`), a Force Push or a blast · the most one hero does to them in a second
  reach: 3.3, spear: 5.2, near2: 1.1,   // m a swing reaches one from, and the disruptor's prongs · m past it a bolt counts
  // what he throws at you meanwhile: `n` bolts, `gap` s apart, every so many s (turn them back, or keep moving)
  shot: { first: 2.6, every: 2.9, tell: 0.5, n: 3, gap: 0.16, speed: 21, dmg: 7 },
  part: 1 / 3,       // of a blow on him that lands while a chain holds; and never past what the broken ones have won
  slide: 0.55,       // s he is dragged a third of the way as each one goes · stand: m from the gate he ends up
  stand: 3.4,
  most: 34, spent: 4,   // s he can keep it open. Then it shuts, and he lies open for so long
  taken: 1.9,        // s the last chain's end takes: dragged off his feet to the mouth of it, and his blade into the floor
  // the shots: m before him, m to one side, m up, the heights it looks at, degrees, m it creeps in · and of the end, side-on: m off, up, degrees
  view: { back: [6.2, 5.2, 4.4], side: [0.8, -0.8, 0], up: 0.5, look: [1.7, 2.9], fov: 58, in: 0.7 },
  end: { off: [7.5, 6.2, 5], up: 1.0, look: 1.5, fov: 46 },
  // once you have struck him down: s after the blow it takes hold of him, and s it takes to have him
  takes: { at: 0.95, over: 0.8 },
};
