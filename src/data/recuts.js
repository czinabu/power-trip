// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CALLS FOR AID'S OWN PLANS. A call for aid (data/side-quests.js) goes back to a world a story mission already fought
// on, so it gets that world laid out afresh: the same place, sky, colours, sound and foes, on ground built for what THIS call
// asks. The story mission's own map is untouched. `level.cut` names the plan, and `level.layout` stays the world's, so
// everything keyed by layout (looks, sound, prizes, wildlife) comes along; what is keyed by WHERE things stand does not.
//
//   arena    metres across. A plan is built as drawn: it is never spread for co-op (its stairs and bridges have to meet)
//   ground   paths painted on the floor over the world's own (data/worlds.js `ground`): streets in half-widths (−1…1), width in
//            metres last; plaza { at: metres, r, colours }
//   cover    (optional) { style, hole, max } fills bare floor as data/map-rules.js COVER_FILL does. Left out: only what the plan draws
//   look     (optional) what this plan changes of its world's sky, light and floor (data/worlds.js)
//   perches  false: no perch towers put up by rule
// The builder of each: world/arenas/recuts/<slug>.js. Every place its mission uses is in CUT_SPOTS, read by both.
// How to add one: docs/level-design.md, "Fresh maps for the calls for aid".

export const CUT_SPOTS = {
  // a hill of three stone terraces in the cedars, the shrine on top (4.05), three fires in the woods below
  shrine: { hill: [0, 4], half: [15, 10.5, 6.5], tops: [1.35, 2.7, 4.05], fires: [[-24, -20], [24, -16], [0, 28]], start: [0, -20, 0] },
  // three yards with the walls between them open at opposite ends: in by a zigzag, and out by it with a child
  ledger: { start: [17, 32, Math.PI], pad: [16, 27], walls: [14, -8], lock: [-31.5, 3], cell: [8, -27.2], stacks: [[-26, -32], [-9, -32], [8, -32], [25, -32]],
            out: [[8, -26.5], [-12, -22.5], [-25, -18], [-25, 2.5], [25, 2.5], [25, 19], [18, 24]] },
  // a dry riverbed cut 2.7 m into the plain, a homestead where it widens, the landing field at its end
  droid: { bed: [[-26, -47], [-26, -26], [-4, -18], [4, 0], [18, 14], [18, 30], [-6, 37]], home: [4, 0], homeR: 13.5, field: [-11, 36], fieldR: 11.5, top: 2.7,
           walk: [[[-26, -40], [-26, -26], [-5, -18.5], [0, -9]], [[9, 3], [18, 14], [18, 29], [2, 34], [-9, 36]]], start: [-26, -45, 0] },
  // a market town in a spiral: once round the outside, once round the inside, and into the well square
  thief: { start: [-35, -35, Math.PI / 2], line: [[-23, -35], [-4, -35], [-1, -35, 'leap'], [35, -35], [35, -3], [35, 0, 'leap'], [35, 35], [4, 35], [1, 35, 'leap'], [-35, 35], [-35, -14], [-2, -14], [1, -14, 'leap'], [16, -14], [16, 14], [6, 12], [0, 6]],
           corners: [[22, 30, -30, -22], [22, 30, 22, 30], [-30, -22, 22, 30]], square: [0, 5] },
  // dry decks (0.9) over a drowned hall, joined by causeways
  holocron: { top: 0.9, start: [0, -31, 0], pad: [0, -26], stacks: [[-26, 2], [26, 2], [0, 25]] },
  // a graveyard: rows of tombs, three sealed crypts, an open ring of pillars in the middle
  knight: { start: [0, 25, Math.PI], ring: [0, -2], ringR: 9.5, seals: [[-21, 5], [21, -5.4], [-5, -22]] },
  // one winding gorge in the ice with three trenches across it
  trench: { gorge: [[2, -54], [-12, -30], [14, -6], [-10, 18], [2, 38], [2, 54]], half: 11, start: [4, -6, Math.PI], holds: [[2, -15], [2, 7], [-2, 33]], lines: [-20, 2, 27] },
  // islands in the lava: three banks and two burning rivers, bridges between
  forge: { start: [0, 29, Math.PI], rivers: [-11, 11], feeds: [[-21, 1], [21, -1], [0, -25]], stands: [[0, -23], [15, 0], [0, 23]] },
  // a hill farm in three steps (Tavi's family: data/tavi-home.js): fields at the foot with the masts in them, the garden step, and the yard before the house
  home: { start: [0, 32, Math.PI], masts: [[-23, 21], [24, 13], [-3, 5]], steps: [[33, -4], [23, -15]], tops: [1.35, 2.7], yard: [0, -21], house: [0, -31.5], door: [0, -26.4] },
  // CROSSED OUT, chapter 1 (data/quiet-ship.js): a prison ship. The dock, a guard hall, and three cell blocks round one floor. `ways`: how
  // the children go from each block to the ramp
  quiet: { start: [0, -32, 0], ramp: [0, -36.4], locks: [[-26.6, 15.5], [26.6, 15.5], [7.6, 26.6]], blocks: [[-34, 9, Math.PI / 2], [34, 9, -Math.PI / 2], [0, 34, Math.PI]],
           ways: [[[-34, 9], [-27, 9], [-14, 5], [-11, -2], [-9, -10], [-3, -19], [0, -28], [0, -39]], [[34, 9], [27, 9], [14, 5], [11, -2], [9, -10], [3, -19], [0, -28], [0, -39]],
                  [[0, 34], [0, 27], [-7, 18], [-11, 6], [-11, -2], [-9, -10], [-3, -19], [0, -28], [0, -39]]] },
  // CROSSED OUT, chapter 2 (data/other-door.js): under the temple on Jedha. The undercroft, the old gate, and the last of the stacks
  other: { start: [0, 35, Math.PI], gate: [0, -1], seals: [[-19, 2], [19, 2], [-8, -13.4]], stacks: [13, -17], desk: [0, -35], duel: [0, -26.5] },
  // CROSSED OUT, chapter 3 (data/ash-road.js): the black road across the lava on Mustafar, the river at the end of it, and the academy's
  // gate. `road`: the way the children walk, from the ship to the gate · `lakes`: [x0, x1, z0, z1] of fire you see the next leg across
  ash: { start: [0, 44, Math.PI], half: 6.5, road: [[0, 54], [0, 42], [-28, 38], [-30, 20], [-6, 14], [24, 16], [30, 2], [6, -8], [0, -17], [0, -35], [0, -44], [0, -50]],
         lakes: [[-18, 22, 22, 32], [-34, 10, -1, 8]], river: [-20, -32], stones: [[0, -22], [0, -26], [0, -30]], yard: [0, -39.5], gate: [0, -51.4] },
  // CROSSED OUT, chapter 4 (data/seven.js): the inside of the academy. A hall to fight in, and the long room with thirteen beds and the lamp.
  // `beds`: the nine first, from the lamp up both sides, then the four nobody sleeps in · `window`: half the width of the hall's
  seven: { start: [0, 26.5, Math.PI], duel: [0, -6], window: 4.2, sill: 1.25, bench: 0.5, posts: [[-7.6, 5.4], [7.6, 5.4], [-8.6, -15.6]],
           beds: [[-7.5, 28.6], [7.5, 28.6], [-7.5, 26], [7.5, 26], [-7.5, 23.4], [7.5, 23.4], [-7.5, 20.8], [7.5, 20.8], [-7.5, 18.2], [7.5, 18.2], [-7.5, 15.6], [7.5, 15.6], [-4.4, 14.1]] },
  // CROSSED OUT, chapter 9 (data/empires-count.js): the same two rooms by day, with what nine children leave lying about. `gate`: the way in
  // from the road · `hides`: where three can hide, and where you stand to put them there · `table`: nine cups · `shoes` · `mask`: Ilsa's, on its peg
  count: { start: [0, 25.4, Math.PI], gate: [-13.6, -4.5], ring: [0, -6], hides: { irons: [13.4, 4.4], cloth: [-14.2, 8.6], beds: [4.9, 16.9] }, table: [6.6, -17.6], shoes: [3.7, 13.9], mask: [8, 10.2], under: [0, 30.2] },
  // CROSSED OUT, chapter 12 (data/whoever-stays.js): by day again. `four`: where the ones who would be left stand round the circle · `night`: all nine, in the long room
  stays: { start: [0, 16, Math.PI], ring: [0, -6], four: [[-4.9, -4.0], [4.9, -4.0], [4.3, -10.6], [-4.3, -10.6]], night: [[3.4, 24.6], [4.6, 25.8], [-3.6, 24], [2.6, 27], [0, 30], [-4.9, 26.2], [4.4, 28.4], [-3.4, 28.2], [-1.2, 26.4]] },
  // CROSSED OUT, chapter 14 (data/twenty-seven.js): the Citadel's floor at night. `wall`: x, z, half its width and depth, height · `stand`: in front of it
  nights: { start: [0, 25.6, Math.PI], lamp: [0, 9], wall: [-8, 18.4, 3.1, 0.45, 3.6], stand: [-8, 16.2], door: [0, 31.2] },
  // CROSSED OUT, chapter 15 (data/middle-road.js): the road behind the Citadel. `wrecks`: where on it each lies · `wreck`: half its width and length ·
  // `lip`: how far out the ditches begin, `top`: how high they stand in them, `ditch`: from where to where, `men` in each · `meet`: where you are stopped
  middle: { start: [1.6, -47, 0], wrecks: [-44, -28, -12, 4, 20], wreck: [2.9, 2.7], lip: 15.5, top: 0.25, ditch: [-40, 46], men: 30, meet: 40, meetAt: [0, 40], ramp: [0, 51] },
  // CROSSED OUT, chapter 16 (data/empty-chair.js): the Citadel's floor in the morning. `foot`: where the steps to the chair begin · `chains`: what
  // Vael was held by · `floor`: where whatever happened last happened
  chair: { start: [0, 25, Math.PI], foot: -24.2, seat: [0, -31.1], top: 1.2, chains: [-4.4, -21], floor: [3.6, -8.4], chalk: [-1.55, -30.2] },
  // CROSSED OUT, chapter 5 (data/wardens-clerk.js): a corner of the pens on Tessaril. A row of cells, a yard over a drain, and an office.
  // `row`: half its width · `cells`: how far down it each barred door is, both sides · `doors`: the five you look in at, [side, z]
  clerk: { start: [0, 33.6, Math.PI], row: 6, cells: [32, 27.5, 23, 18.5, 14], doors: [[1, 32], [-1, 27.5], [1, 23], [-1, 18.5], [-1, 14]], shoes: 7, sera: [1, 14],
           grates: [[-19, 3], [19, -1], [-6.5, -11.5]], duel: [0, -5], desk: [0, -25] },
  // CROSSED OUT, chapter 6 (data/tove.js): a corner of the wreck field on Jakku. Three forks of tracks, a yard, and the hull she lives in.
  // `forks`: where they part, and each way out of it as the tracks run, hers first: which foot drags (or `even`, `neat` or `swept`)
  tove: { start: [0, 43, Math.PI], mouth: [0, -17], duel: [0, -30], window: [0, -42.6], hall: 11,
          forks: [ { at: [0, 33], ways: [['left', [0, 33], [-6, 29], [-14, 24], [-20, 16]], ['even', [0, 33], [7, 30], [16, 26], [25, 20]]] },
                   { at: [-20, 16], ways: [['left', [-20, 16], [-14, 11], [-5, 6], [6, 3]], ['right', [-20, 16], [-26, 10], [-31, 2], [-34, -7]]] },
                   { at: [6, 3], ways: [['swept', [6, 3], [7, -3], [4, -8], [0, -12.5]], ['neat', [6, 3], [14, 2], [24, -2], [33, -9]], ['right', [6, 3], [-1, 0], [-10, -4], [-18, -10]]] } ] },
  // CROSSED OUT, chapter 7 (data/quiet-house.js): a house on a hill step in the cedars of Thane, and the village below its hedge. `top`: the
  // step, `edge`: where it falls away · `shelf`: outside the gate, where blades are left · `gallery`: the shutters, and how high you stand
  // at them · `signs`: a door, a line of buckets, a notice · `hatch`: the mill's cellar · `up`: the way from it back to the gate
  house: { start: [-42, -4.4, Math.PI / 2], top: 2.7, edge: 4, gate: [0, -10], shelf: [-4.6, -8.9], spring: [10, -29], ring: [-9, -22], seat: [-9, -18.6], porch: [0, -32.4],
           gallery: { x: [7, 17], z: [-13.4, -10.4], up: 4.4, at: [12, -11.9] }, hurdle: [0, 2.2],
           signs: [[-7.6, 14.6], [-9.6, 31.4], [4.8, 38.4]], mill: [15, 28], hatch: [8.6, 27.4], up: [[8.6, 27.4], [2, 23], [0, 14], [0, 2], [0, -5.4]] },
  // down the inside of a broken warship: a spine under its ribs, holds torn open either side
  toll: { start: [0, 42, Math.PI], cores: [[-32, 23], [32, 4], [-32, -13], [31, -31]], walk: [[[0, -42], [0, -30], [-4, -20], [4, -8], [2, 2]], [[2, 2], [-4, 12], [0, 24], [0, 38]]] },
};
const S = CUT_SPOTS;
const px = (v, half) => +(v / half).toFixed(3);
const path = (pts, half, w) => [...pts.map(p => [px(p[0], half), px(p[1], half)]), w];

export const RECUTS = {
  'forest-shrine': { arena: 72, perches: false,
    ground: { streets: [path([[0, -32], [0, -13]], 36, 4.4), path([[0, -20], [-13, -22], [-24, -20]], 36, 2.4), path([[0, -20], [13, -20], [24, -16]], 36, 2.4),
                        path([[-24, -20], [-26, 4], [-18, 4]], 36, 2.2), path([[24, -16], [26, 4], [18, 4]], 36, 2.2), path([[-26, 4], [-16, 25], [0, 28], [16, 25], [26, 4]], 36, 2.2)] } },
  'ledger-child': { arena: 72, perches: false, ground: { streets: [path(S.ledger.out, 36, 4)] } },
  'temple-droid': { arena: 96, perches: false, ground: { streets: [path(S.droid.bed, 48, 6)] } },
  'relic-thief': { arena: 84, perches: false, ground: { streets: [path(S.thief.line, 42, 5)] } },
  'drowned-holocron': { arena: 76, perches: false, ground: {} },
  'grave-knight': { arena: 60, perches: false,
    ground: { streets: [path([[0, 27], [0, 9]], 30, 4), path([[-21, 8], [-8, 0]], 30, 2.4), path([[21, -8], [8, -4]], 30, 2.4), path([[-5, -26], [-3, -11]], 30, 2.4)],
              plaza: { at: S.knight.ring, r: 8.6, stone: 0x5a5464, stone2: 0x46404e, tile: 0x4a3a78, tile2: 0x3a3644 } } },
  'long-trench': { arena: 108, perches: false, ground: { streets: [path(S.trench.gorge, 54, 5)] } },
  'forge-rekindled': { arena: 72, perches: false, ground: {} },
  'tavi-home': { arena: 72, perches: false, cover: false,
    ground: { streets: [path([[0, 33], [0, 24], [-3, 14], [0, 4], [0, -3]], 36, 3.4), path([[0, 24], [-12, 23], [-23, 21]], 36, 2), path([[-3, 14], [12, 14], [24, 13]], 36, 2)] } },
  // (no stars in here and no day: a low roof, a red alarm and what is left of the lamps)
  'quiet-ship': { arena: 84, perches: false, cover: false, look: {
      sky: { painted: true, top: 0x05070f, mid: 0x0b1024, horizon: 0x1a2444, below: 0x080c1a, bands: 10, stars: 320 }, backdrop: [],
      fog: 0x1d1520, fogStart: 0.55, fogEnd: 2.6, haze: { len: 90, max: 0.6 },
      light: { sun: 0xffe2cc, sunI: 1.5, dir: [-10, 44, -16], hemiSky: 0xa09cba, hemiGround: 0x8a5452, fill: 1.15, rim: 0xff5a44, rimI: 0.7 },
      grade: { sat: 1.04, contrast: 1.1, shadow: 0xe6dcee, high: 0xfff0e6 },
      floor: { kind: 'deck', base: 0x5c606c, stripe: 0x8c302c, seed: 83 }, outer: 0x0e0b12, beats: { fog: 0x2c161c, fill: 0.85, tint: 0xff8a78 } },
    ground: { streets: [path([[0, -38], [0, -19]], 42, 5), path([[-26, 9], [26, 9]], 42, 3)] } },
  // (under a hill: no sky at all, cold stone, the fire coming down through the grates and what the gate gives)
  'other-door': { arena: 84, perches: false, cover: false, look: {
      sky: { painted: true, top: 0x08070f, mid: 0x0c0a16, horizon: 0x120f1e, below: 0x08070f, bands: 6 }, backdrop: [], warfront: undefined,
      fog: 0x3a3040, fogStart: 0.5, fogEnd: 2.4, haze: { len: 80, max: 0.5 },
      light: { sun: 0xffe0c4, sunI: 1.7, dir: [12, 44, 18], hemiSky: 0xb8a8b8, hemiGround: 0x8a6458, fill: 1.5, rim: 0x9a7aff, rimI: 0.6 },
      grade: { sat: 1.06, contrast: 1.08, shadow: 0xece2ea, high: 0xfff0dc },
      floor: { kind: 'flagstone', base: 0x6e6262, seed: 41 }, outer: 0x0c0a12, ambient: { kind: 'embers', color: 0xff9a50, count: 40 }, beats: { fog: 0x2a1a1e, fill: 0.95, tint: 0xffa070 } },
    ground: { streets: [path([[0, 38], [0, 13]], 42, 4), path([[3, -14], [13, -18]], 42, 3)] } },
  // (the forge's world with the forge taken out of it: rock, fire, and the peak over it all)
  'ash-road': { arena: 112, perches: false, cover: false, look: {
      backdrop: [ { kind: 'volcano', az: 2.4, r: 2.6, scale: 0.75, size: 3000, color: 0x54486a, lava: 0xff6a1a },
                  { kind: 'buttes', count: 13, r: [2.4, 3.2], h: [44, 84], w: [16, 28], slim: [0.3, 0.8], spur: 0.5, colors: [0x6c5c7c, 0x54486a], seed: 6, skip: [[2.4, 0.4]] },
                  { kind: 'lavaflows', count: 9, lava: 0xff6a1a, crust: 0x3c2c3c, w: 1.6, reach: 3.2 } ], warfront: undefined,
      light: { sun: 0xffc090, sunI: 2.1, dir: [30, 44, -20], hemiSky: 0xc4b0e4, hemiGround: 0xc06a50, fill: 1.5, rim: 0x8ca4f0, rimI: 0.65 } },
    ground: { streets: [path(S.ash.road, 56, 4)] } },
  // (inside the same mountain: no sky but what is in the windows, stone the colour of the road, and the fire under the floor)
  'seven': { arena: 72, perches: false, cover: false, look: {
      backdrop: [ { kind: 'volcano', az: 3.14, r: 2.6, scale: 0.75, size: 3000, color: 0x54486a, lava: 0xff6a1a }, { kind: 'lavaflows', count: 5, lava: 0xff6a1a, crust: 0x3c2c3c, w: 1.6, reach: 3.2 } ], warfront: undefined,
      fog: 0x2e2030, fogStart: 0.7, fogEnd: 3, haze: { len: 90, max: 0.45 },
      light: { sun: 0xffd4b4, sunI: 1.6, dir: [-14, 40, -26], hemiSky: 0xb4b0e0, hemiGround: 0x7c5c6c, fill: 1.3, rim: 0xff7a40, rimI: 0.75 },
      grade: { sat: 1.05, contrast: 1.08, shadow: 0xe8dcee, high: 0xfff0e0 },
      floor: { kind: 'flagstone', base: 0x5c5064, seed: 19 }, outer: 0x140e18, ambient: { kind: 'embers', color: 0xff9a50, count: 24 } },
    ground: { streets: [path([[0, 30], [0, 13]], 36, 3)] } },
  // (the prison moon's own sky and rain, with this corner of it cut out of the rock)
  'wardens-clerk': { arena: 84, perches: false, cover: false, look: { fogStart: 0.7, fogEnd: 3.2 },
    ground: { puddles: 0.5, streets: [path([[0, 38], [0, 11], [0, -14]], 42, 4), path([[-19, 3], [0, -4], [19, -1]], 42, 3)] } },
  // (Jakku with the sun nearly down: every footprint has a shadow in it)
  'tove': { arena: 104, perches: false, cover: false, look: {
      sky: { painted: true, top: 0x28305e, mid: 0x8a5a86, horizon: 0xffb074, below: 0xb07858, bands: 16, stars: 160, sun: { el: 0.09, color: 0xffd49a, halo: 0xff8a50, size: 40 },
        streaks: { color: 0xffc8a0, count: 18 } },
      fog: 0xc89484, fogStart: 0.6, fogEnd: 2.8, haze: { len: 260, max: 0.66 },
      light: { sun: 0xffd4a8, sunI: 1.75, dir: [-34, 20, 20], hemiSky: 0xb8b4ec, hemiGround: 0x9a7868, fill: 1.0, rim: 0xff9a60, rimI: 0.6 },
      grade: { sat: 0.94, contrast: 1.05, shadow: 0xd8d4ff, high: 0xfff0e0 }, beats: { fog: 0xb87860, fill: 1.0, tint: 0xffb080 } },
    ground: { streets: [] } },
  // (Thane at the end of a cold spring: a pale sun, mist in the trees, and the ground below the hedge still grey)
  'quiet-house': { arena: 96, perches: false, cover: false, look: { pal: { moss: 0x5e6440 },
      sky: { painted: true, top: 0x7ea0b8, mid: 0xb8ccd0, horizon: 0xf2ead4, below: 0xb0b8a4, bands: 16, sun: { el: 0.3, color: 0xfff8e4, halo: 0xf4e6c4, size: 22 }, streaks: { color: 0xf4f6f0, count: 16 } },
      fog: 0xbccac6, fogStart: 0.6, fogEnd: 2.9, haze: { len: 110, max: 0.8 }, warfront: undefined,
      light: { sun: 0xfff0d2, sunI: 1.9, dir: [-26, 34, 22], hemiSky: 0xd0def0, hemiGround: 0x84886c, fill: 1.12, rim: 0xe4ecff, rimI: 0.4 },
      grade: { sat: 0.9, contrast: 1.04, shadow: 0xe2e8f6, high: 0xfffaf0 }, floor: { kind: 'grass', base: 0x6a6c56, hi: 0x86886a, line: 0x50503f, seed: 47 }, beats: { fog: 0xa8a89c, fill: 1.0, tint: 0xf4ecd8 } },
    ground: { wear: 0x76706a, drift: 0x565254, foot: 0x34322e, wind: 0.5, streets: [path([[0, 9], [0, 22], [0, 47]], 48, 4.4), path([[0, 23], [8.6, 27.4]], 48, 2.4), path([[0, 31], [-13, 32]], 48, 2.2)] } },
  'wreckers-toll': { arena: 96, perches: false, ground: { streets: [path([...S.toll.walk[0], ...S.toll.walk[1].slice(1)], 48, 5)] } },
};
// (the academy by day, with somebody from outside in it: harder, greyer light. Chapter 9: data/empires-count.js)
RECUTS['empires-count'] = { ...RECUTS.seven, look: { ...RECUTS.seven.look, fog: 0x4a3c48, haze: { len: 110, max: 0.4 },
  light: { sun: 0xf0e4e0, sunI: 2.0, dir: [-22, 40, -18], hemiSky: 0xc4c4e0, hemiGround: 0x7c6470, fill: 1.42, rim: 0xff8a50, rimI: 0.6 },
  grade: { sat: 0.96, contrast: 1.08, shadow: 0xdcdcec, high: 0xfff4ea } } };
// (late in the same kind of day, with the sun coming in low at the gate. Chapter 12: data/whoever-stays.js)
RECUTS['whoever-stays'] = { ...RECUTS['empires-count'], look: { ...RECUTS['empires-count'].look, light: { ...RECUTS['empires-count'].look.light, sun: 0xffd8b4, sunI: 1.9, dir: [-34, 22, -6], fill: 1.5 }, grade: { sat: 1.0, contrast: 1.08, shadow: 0xd8d4ec, high: 0xffeed8 } } };
// (the ash road by night, lit by the river and by whatever is over it. Chapter 13: data/black-ships.js)
RECUTS['black-ships'] = { ...RECUTS['ash-road'], look: { ...RECUTS['ash-road'].look,
  sky: { painted: true, top: 0x0c0a20, mid: 0x2a1a3c, horizon: 0x7a3440, below: 0x3a1c28, bands: 16, stars: 260, streaks: { color: 0x5a3048, count: 14 } },
  fog: 0x2e1e34, fogStart: 0.6, fogEnd: 2.8, haze: { len: 150, max: 0.6 },
  light: { sun: 0x9aa4e8, sunI: 1.25, dir: [-26, 40, 18], hemiSky: 0x7c78c0, hemiGround: 0xa0503c, fill: 1.25, rim: 0xff7a48, rimI: 0.9 },
  grade: { sat: 1.02, contrast: 1.06, shadow: 0xd0ccf0, high: 0xffe8d4 } } };
// (the Citadel with the storm gone quiet, and one lamp. Chapter 14: data/twenty-seven.js)
RECUTS['twenty-seven-nights'] = { arena: 64, perches: false, cover: false, look: {
  sky: { painted: true, top: 0x060a14, mid: 0x141e34, horizon: 0x34465e, below: 0x1e2838, bands: 16, stars: 160, streaks: { color: 0x2a3a52, count: 18 } },
  fog: 0x1c2638, fogStart: 0.3, fogEnd: 1.9, haze: { len: 80, max: 0.7 }, warfront: undefined, storm: undefined,
  light: { sun: 0xa8bcec, sunI: 1.15, dir: [20, 40, -14], hemiSky: 0x6c84b8, hemiGround: 0x3c4054, fill: 0.95, rim: 0xa8c4ff, rimI: 0.75 },
  grade: { sat: 0.92, contrast: 1.06, shadow: 0xd4dcf8, high: 0xffeeda }, beats: { fog: 0x141c2c, fill: 0.95, tint: 0x8fa0e0 } } };
// (the road behind the Citadel before morning, with the storm over it, which can stop: shared.stormStill. Chapter 15: data/middle-road.js)
RECUTS['middle-road'] = { arena: 128, perches: false, cover: false, look: {
  sky: { painted: true, top: 0x0a1020, mid: 0x22304a, horizon: 0x5a6c88, below: 0x2c384c, bands: 16, streaks: { color: 0x4a5e7a, count: 26 } },
  fog: 0x38465c, fogStart: 0.35, fogEnd: 2.2, haze: { len: 120, max: 0.75 }, warfront: undefined,
  light: { sun: 0xd8e0f0, sunI: 1.75, dir: [-18, 40, 26], hemiSky: 0x9aa8c4, hemiGround: 0x5c5a62, fill: 1.2, rim: 0xc0d0f8, rimI: 0.75 },
  grade: { sat: 0.82, contrast: 1.07, shadow: 0xd8e0fa, high: 0xfff2e2 }, beats: { fog: 0x2a364a, fill: 0.95, tint: 0x8fa0e0 },
  backdrop: [ { kind: 'pyramid', az: -Math.PI / 2, r: 1.5, scale: 1.0, size: 1500, color: 0x343c54, color2: 0x404a62, glow: 0xa8f0f0 }, { kind: 'buttes', count: 12, r: [2.0, 2.8], h: [30, 70], w: [12, 20], slim: [0.85, 1], spur: 0.4, colors: [0x4a586c, 0x3c4a5e], seed: 23, skip: [[-Math.PI / 2, 0.5]] } ] },
  ground: { streets: [path([[0, -56], [0, 46]], 64, 5)] } };
// (the Citadel in the first morning there has been without the storm over it. Chapter 16: data/empty-chair.js)
RECUTS['empty-chair'] = { arena: 64, perches: false, cover: false, look: {
  sky: { painted: true, top: 0x2c3c58, mid: 0x5a6c88, horizon: 0xc8b8a4, below: 0x4a5266, bands: 16, streaks: { color: 0x8a96aa, count: 22 } },
  fog: 0x5c677c, fogStart: 0.35, fogEnd: 2.3, haze: { len: 90, max: 0.6 }, warfront: undefined, storm: undefined,
  light: { sun: 0xffe2bc, sunI: 1.9, dir: [16, 20, 34], hemiSky: 0x9cacc8, hemiGround: 0x5a5662, fill: 1.1, rim: 0xc8d4f4, rimI: 0.7 },
  grade: { sat: 0.9, contrast: 1.06, shadow: 0xd6def8, high: 0xfff0dc }, beats: { fog: 0x343e52, fill: 0.95, tint: 0x9fa8dc } } };
// (the next day, near dark: a low red sun through the trees, and the mist coming up out of the valley. Chapter 8: data/keeper.js)
RECUTS.keeper = { ...RECUTS['quiet-house'], look: { ...RECUTS['quiet-house'].look, pal: { moss: 0x545a44 },
  sky: { painted: true, top: 0x3e4c74, mid: 0x9a7c8c, horizon: 0xf0a878, below: 0x7c7480, bands: 16, sun: { el: 0.1, color: 0xffc890, halo: 0xe88a5c, size: 26 }, streaks: { color: 0xe8b098, count: 16 } },
  fog: 0xa48c90, fogStart: 0.55, fogEnd: 2.6, haze: { len: 100, max: 0.8 },
  light: { sun: 0xffb884, sunI: 1.7, dir: [-34, 16, 26], hemiSky: 0xa4a8d0, hemiGround: 0x74685c, fill: 0.98, rim: 0xffd0a8, rimI: 0.5 },
  grade: { sat: 0.94, contrast: 1.05, shadow: 0xd4d8f4, high: 0xffeedc }, beats: { fog: 0x9a8488, fill: 0.9, tint: 0xf0c8b0 } } };
export const recutOf = L => (L && L.cut && RECUTS[L.cut]) || {};
