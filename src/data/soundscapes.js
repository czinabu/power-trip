// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOUNDSCAPES: what every place sounds like when nobody is fighting in it. Three layers, played by audio/places.js:
//
//   BEDS   the air: held sounds with no direction (a wind, a warship's drive, rain). A place is two or three of them.
//   CALLS  what happens in it now and then (audio/calls.js): a bird, a hull plate easing, a smith two halls away.
//   SPOTS  the things standing in the arena that make a sound of their own: a fire, a generator, a flag. The arena's
//          builder says where they are, next to the prop itself (world/spots.js spot()), so moving one moves its sound.
//
// Levels were set by measurement: a place sits at -31 to -43 LUFS, under the quietest score, and one spot at arm's length
// a little over that. `npm run sounds:check` makes sure every map has a soundscape and every name in here is real.
// Audition them all in /tools/sound-lab.html.

/* A BED is a loop (audio/engine.js loop: layers, a filter) and
     lvl    how loud
     wind   [level, pitch] how much of it the breeze moves, 0..1. It is the same breeze that moves the capes (fx/wind.js)
     swell  [seconds, depth] a slow rise and fall of its own, like a sea                                                  */
export const BEDS = {
  // wind
  street:   { lvl: 0.13, wind: [0.75, 0.3], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 520, q: 0.6 } },
  low:      { lvl: 0.1, wind: [0.5, 0.15], layers: [{ noise: 'rumbleWide' }], filt: { f: 170 } },
  waste:    { lvl: 0.25, wind: [0.75, 0.4], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 380, q: 0.8 } },
  peak:     { lvl: 0.15, wind: [0.8, 0.3], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 820, q: 0.5 } },
  hollow:   { lvl: 0.24, wind: [0.85, 0.35], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 290, q: 2.6 } },
  howl:     { lvl: 0.3, wind: [0.95, 0.5], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 560, q: 9 } },
  whistle:  { lvl: 0.2, wind: [1, 0.35], late: 3.1, layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 910, q: 13 } },
  grit:     { lvl: 0.009, wind: [0.95, 0.1], layers: [{ noise: 'white' }], filt: { type: 'highpass', f: 4200 } },
  leaves:   { lvl: 0.09, wind: [0.85, 0.12], layers: [{ noise: 'leaves' }], filt: { f: 5200 } },
  grass:    { lvl: 0.1, wind: [0.9, 0.2], layers: [{ noise: 'leaves' }], filt: { type: 'bandpass', f: 3000, q: 0.5 } },
  insects:  { lvl: 0.055, layers: [{ noise: 'insects' }], filt: { f: 4200 } },
  meadow:   { lvl: 0.02, layers: [{ noise: 'insects', rate: 1.2 }], filt: { f: 4600 } },
  // water
  swell:    { lvl: 0.14, swell: [7.3, 0.6], layers: [{ noise: 'windWide' }], filt: { f: 420 } },
  wash:     { lvl: 0.022, swell: [9.1, 0.85], layers: [{ noise: 'white' }], filt: { type: 'bandpass', f: 1700, q: 0.5 } },
  rain:     { lvl: 0.08, layers: [{ noise: 'rain' }], filt: { f: 6000 } },
  roofRain: { lvl: 0.095, layers: [{ noise: 'rainMetal' }], filt: { f: 1500 } },
  paneRain: { lvl: 0.12, layers: [{ noise: 'rain' }, { noise: 'rainMetal', g: 0.3 }], filt: { f: 1100 } },
  // rooms
  room:     { lvl: 0.06, layers: [{ noise: 'rumbleWide' }], filt: { f: 140 } },
  hall:     { lvl: 0.075, swell: [17, 0.3], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 460, q: 0.4 } },
  cave:     { lvl: 0.13, swell: [13, 0.3], layers: [{ noise: 'rumbleWide', g: 1 }, { noise: 'windWide', g: 0.35 }], filt: { type: 'bandpass', f: 190, q: 0.7 } },
  // engines and works. The warship's drive, its vents and its bulk; a small ship's cabin, tuned per ship below
  drive:    { lvl: 0.021, base: 55, layers: [{ type: 'sine', f: 55 }, { f: 55.4, g: 0.35 }, { type: 'sine', f: 110.6, g: 0.5 }, { type: 'triangle', f: 165, g: 0.22 }], filt: { f: 420 }, lfo: { r: 0.09, d: 90 } },
  vents:    { lvl: 0.13, layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 950, q: 0.5 }, lfo: { r: 0.13, d: 180 } },
  bulk:     { lvl: 0.08, layers: [{ noise: 'rumbleWide' }], filt: { f: 260 }, lfo: { r: 0.21, d: 60 } },
  cabinJedi:    { lvl: 0.016, base: 98, layers: [{ type: 'sine', f: 98 }, { type: 'sine', f: 98.6, g: 0.8 }, { type: 'sine', f: 147, g: 0.3 }, { type: 'triangle', f: 196, g: 0.12 }], filt: { f: 520 }, lfo: { r: 0.07, d: 80 } },
  cabinMando:   { lvl: 0.02, base: 61, layers: [{ f: 61, g: 0.5 }, { f: 61.7, g: 0.4 }, { type: 'sine', f: 122, g: 0.7 }, { type: 'square', f: 30.5, g: 0.2 }], filt: { f: 330 }, lfo: { r: 0.31, d: 70 } },
  cabinTrooper: { lvl: 0.02, base: 73, layers: [{ type: 'triangle', f: 73 }, { f: 73.3, g: 0.3 }, { type: 'sine', f: 146, g: 0.5 }], filt: { f: 420 }, lfo: { r: 0.17, d: 60 } },
  works:    { lvl: 0.12, layers: [{ noise: 'works' }], filt: { f: 620 } },
  city:     { lvl: 0.13, swell: [19, 0.35], layers: [{ noise: 'rumbleWide' }, { noise: 'windWide', g: 0.5 }], filt: { type: 'bandpass', f: 240, q: 0.5 } },
  crowd:    { lvl: 0.04, swell: [11, 0.4], layers: [{ noise: 'crowd' }], filt: { type: 'bandpass', f: 620, q: 0.6 } },
  // fire
  lava:     { lvl: 0.16, swell: [8, 0.25], layers: [{ noise: 'rumbleWide' }], filt: { f: 150 } },
  heat:     { lvl: 0.02, layers: [{ noise: 'pink' }], filt: { type: 'highpass', f: 3500 }, lfo: { r: 0.2, d: 900 } },
  burning:  { lvl: 0.13, swell: [6.1, 0.3], layers: [{ noise: 'blaze' }], filt: { f: 620 } },
  // the dark side: a drone that never settles, the storm's floor, breath
  storm:    { lvl: 0.036, base: 41, layers: [{ type: 'sine', f: 41 }, { type: 'sine', f: 61.7, g: 0.5 }], filt: { f: 220 }, lfo: { r: 0.09, d: 40 } },
  dread:    { lvl: 0.032, swell: [15, 0.4], base: 55, layers: [{ type: 'sine', f: 55 }, { type: 'sine', f: 55.7 }, { type: 'triangle', f: 77.9, g: 0.35 }, { type: 'sine', f: 116.6, g: 0.25 }], filt: { f: 320 }, lfo: { r: 0.05, d: 90 } },
  breath:   { lvl: 0.06, swell: [12, 0.9], layers: [{ noise: 'whisper' }], filt: { type: 'bandpass', f: 1200, q: 0.4 } },
  menu:     { lvl: 0.045, wind: [0.4, 0.2], layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 420, q: 0.7 } },
};

/* WHERE EACH SOUNDSCAPE PLAYS: one line per map (a level's `layout`).
     beds   names from BEDS, or [name, how loud]
     calls  { name: how likely }, one every `every` seconds or so · far: how far off they are, 0 (near) .. 1 */
export const SOUNDSCAPES = {
  menu: { beds: ['menu'] },

  /* ---- Jedha: a dry wind over the holy city. No bell: Caleb took it out ---- */
  temple:     { beds: ['street', 'low', 'grit'], every: [7, 13], calls: { gust: 4, skiff: 2, pebbles: 1 } },
  run:        { beds: [['howl', 1], 'grit', 'low'], every: [8, 15], calls: { gust: 5, pebbles: 1 } },   // (the speeder chase: mostly the wind of it)
  zoJedha:    { beds: ['street', 'low', 'grit', ['crowd', 0.35]], every: [7, 14], calls: { gust: 3, skiff: 3, pebbles: 1, raptor: 1 } },
  marrowmere: { beds: ['grass', ['wash', 0.6], ['hollow', 0.3]], every: [7, 13], calls: { gust: 3, moan: 1, drip: 1 } },
  longwater: { beds: ['grass', ['wash', 0.5], ['peak', 0.4]], every: [6, 12], calls: { gust: 4, lark: 2, moan: 1 } },
  farmhouse: { beds: ['grass', ['hollow', 0.4]], every: [9, 17], calls: { gust: 3, creak: 2, moan: 1 } },   // (one room, and the wind round it)
  sallow: { beds: ['swell', 'wash', ['hollow', 0.35]], every: [8, 15], calls: { gust: 3, moan: 1, drip: 3 } },
  jedhaNight: { beds: ['street', 'low', ['dread', 0.5]], every: [7, 14], calls: { gust: 3, patrol: 2, stone: 2, pulse: 2 } },
  archive:      { beds: ['burning', 'room'], every: [3.5, 8], calls: { timber: 4, embers: 3, collapse: 2, stone: 1 } },
  archiveRoute: { beds: ['burning', 'room'], every: [3.5, 8], calls: { timber: 4, embers: 3, collapse: 2, stone: 1 } },
  pursuit:    { beds: ['city', 'crowd', ['street', 0.5]], every: [5, 11], calls: { skiff: 5, hauler: 2, squelch: 1, gust: 1 } },

  /* ---- the Order's own places ---- */
  hall:       { beds: ['peak', ['leaves', 0.4]], every: [4, 10], calls: { songbird: 4, gust: 2, lark: 1 } },
  dojo:       { beds: ['room', 'hall'], every: [7, 15], calls: { creak: 3, puff: 2 } },
  tyHall:     { beds: ['hall', ['peak', 0.45]], every: [6, 13], calls: { songbird: 3, gust: 2, lark: 1 } },
  tyCouncil:  { beds: ['hall', ['peak', 0.6]], every: [8, 16], calls: { gust: 3, songbird: 2 } },
  tyLanding:  { beds: ['peak', 'leaves'], every: [4, 9], calls: { songbird: 5, gust: 3, lark: 2, raptor: 1 } },
  zoTython:   { beds: [['peak', 0.7], 'leaves'], every: [4, 9], calls: { songbird: 5, gust: 3, lark: 3, raptor: 2 } },
  tyTraining: { beds: ['hall', ['peak', 0.4], ['leaves', 0.4]], every: [4, 9], calls: { songbird: 5, lark: 2, gust: 2 } },
  tyArchive:  { beds: ['hall', 'room'], every: [6, 13], calls: { page: 4, creak: 1, puff: 1 } },
  tyTrophy:   { beds: ['hall', 'room', ['peak', 0.25]], every: [9, 18], calls: { gust: 2, creak: 1 } },
  tyForge:    { beds: ['cave'], every: [3, 8], calls: { drip: 6, pebbles: 1, moan: 1 } },

  /* ---- Exegol and the Sith ---- */
  plains:     { beds: ['waste', 'low', 'storm'], every: [9, 17], calls: { rumble: 4, gust: 2, moan: 1 } },
  approach:   { beds: ['waste', 'low', 'storm', ['grit', 0.7]], every: [8, 15], calls: { rumble: 4, gust: 3 } },
  sith:       { beds: [['waste', 0.8], 'storm', ['breath', 0.6]], every: [7, 14], calls: { rumble: 2, whisper: 3, stone: 2 } },
  sithGate:   { beds: ['dread', 'breath', ['hollow', 0.7]], every: [5, 11], calls: { pulse: 4, whisper: 4, stone: 2 } },
  zoRuins:    { beds: ['hollow', 'low', ['dread', 0.45]], every: [6, 13], calls: { moan: 3, stone: 3, pebbles: 2, whisper: 1, gust: 2 } },

  /* ---- Mustafar and the forges ---- */
  foundry:    { beds: ['lava', 'heat', ['works', 0.6]], every: [4, 9], calls: { pipe: 3, steam: 3, press: 1, chain: 1 } },
  meltworks:  { beds: ['lava', ['works', 0.7], ['howl', 0.4]], every: [4, 9], calls: { steam: 4, pipe: 2, icecrack: 3 } },
  forge:      { beds: [['lava', 0.7], 'heat', ['low', 0.6]], every: [5, 11], calls: { hammer: 4, chain: 2, embers: 2, gust: 1 } },
  chipworks:  { beds: ['works', 'city', ['heat', 0.7]], every: [4, 8], calls: { steam: 4, pipe: 2, hauler: 1, ratchet: 1 } },
  ironroad:   { beds: ['waste', 'low', ['works', 0.4], ['grit', 0.8]], every: [7, 14], calls: { hauler: 3, rumble: 2, gust: 3 } },
  citadel:    { beds: ['lava', 'heat', 'room'], every: [5, 11], calls: { hammer: 2, chain: 3, hauler: 1, stone: 2 } },
  covert:     { beds: ['hollow', 'burning'], every: [4, 9], calls: { timber: 2, embers: 3, rumble: 2, moan: 1 } },
  mfForge:    { beds: ['lava', 'heat', ['cave', 0.6]], every: [4, 9], calls: { hammer: 6, embers: 2, chain: 1 } },
  mfClan:     { beds: ['cave', ['crowd', 0.5]], every: [6, 13], calls: { embers: 3, hammer: 1, creak: 1 } },
  mfPit:      { beds: ['cave', ['crowd', 0.8]], every: [6, 13], calls: { embers: 2, chain: 2, hammer: 1 } },
  mfVault:    { beds: ['cave', 'room'], every: [7, 15], calls: { plates: 2, drip: 3, hammer: 1 } },
  acHall:     { beds: ['lava', 'heat', ['room', 0.7]], every: [6, 13], calls: { embers: 4, stone: 2, chain: 1 } },
  acFloor:    { beds: ['cave', ['heat', 0.7]], every: [7, 14], calls: { embers: 3, chain: 2, stone: 1 } },
  acLong:     { beds: [['burning', 0.5], ['howl', 0.25]], every: [7, 15], calls: { embers: 4, creak: 2, timber: 1 } },
  acStudy:    { beds: ['room', ['heat', 0.5]], every: [8, 16], calls: { embers: 2, stone: 2, creak: 1 } },
  acGate:     { beds: ['lava', 'waste', ['low', 0.5]], every: [5, 11], calls: { gust: 4, rumble: 2, embers: 2, stone: 1 } },
  mfHangar:   { beds: ['cave', ['hollow', 0.5]], every: [4, 10], calls: { ratchet: 4, drip: 2, chain: 2, steam: 1 } },

  /* ---- ice and high cold ground ---- */
  icefront:   { beds: ['howl', 'whistle', 'low', ['grit', 0.8]], every: [7, 14], calls: { gust: 4, icecrack: 2, rumble: 1 } },
  frozen:     { beds: ['howl', 'whistle', 'low', ['grit', 0.8]], every: [7, 14], calls: { gust: 4, icecrack: 2, rumble: 1 } },
  hangar:     { beds: ['cave', ['howl', 0.55], ['works', 0.3]], every: [4, 10], calls: { ratchet: 3, icecrack: 2, icefall: 2, steam: 1 } },
  whitefield: { beds: ['howl', 'whistle', 'low', ['grit', 0.8]], every: [7, 14], calls: { gust: 4, icecrack: 3, rumble: 1 } },
  underice:   { beds: ['cave', ['howl', 0.3], ['hollow', 0.6]], every: [5, 11], calls: { icecrack: 4, icefall: 3, drip: 2, groan: 1 } },
  /* ---- the salt flats, and what came down on them ---- */
  crashnight: { beds: ['burning', 'low', ['grit', 0.7]], every: [4, 9], calls: { embers: 4, groan: 3, gust: 2, plates: 1 } },
  saltflats:  { beds: ['low', 'grit', ['whistle', 0.5]], every: [6, 13], calls: { gust: 4, groan: 1, pebbles: 1, raptor: 1 } },
  warcamp:    { beds: ['peak', 'low', ['howl', 0.5]], every: [6, 12], calls: { gust: 4, squelch: 2, patrol: 2, ratchet: 1 } },
  refuge:     { beds: ['peak', 'leaves', ['low', 0.6]], every: [4, 10], calls: { songbird: 4, gust: 3, raptor: 1 } },

  /* ---- the sea and the rain ---- */
  kamino:     { beds: ['roofRain', ['swell', 0.7], 'room'], every: [4, 9], calls: { wave: 4, groan: 2, drip: 4, leviathan: 1 } },
  kmDeck:     { beds: [['rain', 0.6], ['roofRain', 0.6], 'swell', ['wash', 0.7]], every: [5, 11], calls: { wave: 4, ratchet: 2, boots: 2, leviathan: 1 } },
  kmWar:      { beds: ['paneRain', 'vents', 'room'], every: [4, 9], calls: { blips: 6, boots: 2, wave: 1 } },
  kmRange:    { beds: ['paneRain', 'vents', 'room'], every: [5, 11], calls: { blips: 3, boots: 3, wave: 2, ratchet: 1 } },
  kmHalls:    { beds: ['paneRain', 'vents', ['swell', 0.4]], every: [5, 11], calls: { boots: 4, blips: 2, wave: 3, leviathan: 1 } },
  kmArmory:   { beds: ['paneRain', 'room', 'vents'], every: [5, 11], calls: { ratchet: 5, blips: 2, boots: 2, wave: 1 } },
  barge:      { beds: ['rain', 'swell', 'wash', ['howl', 0.45]], every: [4, 9], calls: { wave: 6, groan: 3, chain: 2 } },
  pens:       { beds: ['rain', 'low', ['hollow', 0.4]], every: [5, 11], calls: { spit: 3, chain: 3, moan: 2, drip: 2 } },
  relay:      { beds: ['rain', 'howl', ['swell', 0.5]], every: [5, 11], calls: { gust: 3, wave: 2, spit: 2, data: 1 } },

  /* ---- ships and garrisons ---- */
  destroyer:  { beds: ['drive', 'vents', 'bulk'], every: [3.5, 8], calls: { blips: 5, door: 3, boots: 3 } },
  // the dead frigate: no drive, no crew. A draught through open decks, and the hull easing as it cools
  frigate:    { beds: ['bulk', ['hollow', 0.7]], every: [4, 10], calls: { groan: 5, plates: 3, spit: 2 } },
  shipyard:   { beds: ['rain', 'city', ['works', 0.6]], every: [4, 9], calls: { weld: 4, hauler: 3, ratchet: 2, hammer: 1 } },
  garrison:   { beds: ['rain', 'city'], every: [5, 11], calls: { patrol: 4, squelch: 2, boots: 2, hauler: 1 } },
  prison:     { beds: ['grass', 'low'], every: [5, 11], calls: { patrol: 3, spit: 3, boots: 2, squelch: 2 } },
  shJedi:     { beds: ['cabinJedi', ['vents', 0.8]], every: [6, 13], calls: { blips: 3, puff: 2, plates: 1 } },
  shMando:    { beds: ['cabinMando', ['vents', 0.6]], every: [5, 11], calls: { pipe: 3, plates: 3, blips: 1, puff: 1 } },
  shSith:     { beds: ['cabinMando', ['vents', 0.6]], every: [6, 13], calls: { pipe: 2, plates: 2, blips: 2, puff: 1 } },
  shTrooper:  { beds: ['cabinTrooper', ['vents', 0.6]], every: [5, 11], calls: { blips: 3, pipe: 1, squelch: 2, puff: 1 } },

  /* ---- the wild ---- */
  zoTessaril: { beds: ['rain', 'swell', ['low', 0.6], ['howl', 0.3]], every: [5, 12], calls: { chain: 4, wave: 3, moan: 2, groan: 1, drip: 1, patrol: 1 } },
  zoRemainder: { beds: [['low', 0.8], ['works', 0.25]], every: [5, 14], calls: { ratchet: 3, chain: 2, groan: 2 } },
  zoVorran: { beds: [['works', 0.9], ['city', 0.6], ['swell', 0.4], ['low', 0.4]], every: [2, 6], calls: { weld: 5, hammer: 4, ratchet: 3, chain: 3, hauler: 3, groan: 1 } },
  zoJakku: { beds: [['howl', 0.6], 'grit', ['hollow', 0.7], ['street', 0.4]], every: [4, 10], calls: { groan: 5, gust: 4, plates: 3, moan: 2, raptor: 1, creak: 1 } },
  zoVell: { beds: ['swell', 'wash', ['howl', 0.7], ['low', 0.4]], every: [4, 10], calls: { wave: 5, chain: 3, groan: 2, moan: 1, patrol: 1 } },
  zoThane:    { beds: ['leaves', 'low', ['peak', 0.4]], every: [3, 8], calls: { songbird: 6, creak: 4, twig: 1, gust: 1, whoop: 1 } },
  zoKheldar:  { beds: ['rain', ['city', 0.8], ['crowd', 0.6]], every: [4, 9], calls: { skiff: 5, hauler: 3, patrol: 1, squelch: 1 } },
  zoKesh:     { beds: [['howl', 0.55], ['street', 0.35]], every: [7, 15], calls: { gust: 5, pebbles: 3, creak: 1, raptor: 1 } },
  zoOrvane:   { beds: [['howl', 0.45], 'grit', ['street', 0.6]], every: [6, 13], calls: { gust: 5, creak: 2, skiff: 2, raptor: 1, pebbles: 1 } },
  outpost:    { beds: ['street', 'grit', ['meadow', 0.7]], every: [5, 11], calls: { gust: 4, creak: 2, skiff: 2, raptor: 1 } },
  canyon:     { beds: ['hollow', ['howl', 0.5], 'grit'], every: [5, 11], calls: { raptor: 3, pebbles: 3, moan: 3, gust: 2 } },
  graveyard:  { beds: ['street', 'hollow', 'grit'], every: [5, 11], calls: { groan: 4, plates: 3, gust: 3, moan: 2 } },
  grassland:  { beds: ['grass', ['peak', 0.7], 'meadow'], every: [4, 10], calls: { lark: 5, gust: 3, songbird: 1, raptor: 1 } },
  holdfast:   { beds: ['leaves', 'low'], every: [3, 8], calls: { songbird: 6, creak: 3, twig: 1, gust: 1 } },
  jungle:     { beds: ['insects', ['leaves', 0.6], 'low'], every: [3, 8], calls: { frog: 6, whoop: 3, twig: 2, creak: 1 } },
  throne:     { beds: ['hall', 'room', ['city', 0.5]], every: [7, 15], calls: { skiff: 2, puff: 2, stone: 1 } },
};

/* WHAT A THING IN THE ARENA SOUNDS LIKE, by the kind its builder gave it (world/spots.js).
     far    metres you can hear it from (a bigger one, spot()'s size, carries further and is louder)
     loops  what it holds, each a loop with a lvl
     every  seconds between its calls: { name: how likely }, at its own spot · k: how loud they are
     wind   as a bed's: a flag only flaps when it blows
     lit    it goes out with the place's lamps, and so does its sound (world/lamps.js) */
export const SPOTS = {
  // fire
  fire:      { far: 17, lit: true, loops: [{ lvl: 0.256, layers: [{ noise: 'fire' }], filt: { f: 5200 } }] },
  blaze:     { far: 32, lit: true, loops: [{ lvl: 0.3, layers: [{ noise: 'blaze' }], filt: { f: 3800 } }], every: [5, 12], calls: { timber: 3, embers: 2 } },
  forge:     { far: 36, lit: true, loops: [{ lvl: 0.3, layers: [{ noise: 'blaze', rate: 0.72 }], filt: { f: 900 } }, { lvl: 0.05, base: 47, layers: [{ type: 'sine', f: 47 }, { type: 'sine', f: 70.9, g: 0.5 }], filt: { f: 200 }, lfo: { r: 0.4, d: 30 } }] },
  lava:      { far: 22, loops: [{ lvl: 0.3, layers: [{ noise: 'lava' }], filt: { f: 3000 } }] },
  // water
  stream:    { far: 18, loops: [{ lvl: 0.12, layers: [{ noise: 'stream' }], filt: { f: 5000 } }] },
  tank:      { far: 13, loops: [{ lvl: 0.14, layers: [{ noise: 'gurgle' }], filt: { f: 1200 } }] },
  drip:      { far: 15, every: [1.2, 4.5], calls: { drip: 1 }, k: 1.2 },
  surf:      { far: 34, loops: [{ lvl: 0.36, swell: [6.7, 0.7], layers: [{ noise: 'windWide' }, { noise: 'white', g: 0.12 }], filt: { f: 1500 } }] },
  rain:      { far: 15, loops: [{ lvl: 0.112, layers: [{ noise: 'rainMetal' }], filt: { f: 5200 } }] },
  // cloth, wood, leaves
  flag:      { far: 15, wind: [1, 0.1], loops: [{ lvl: 0.143, layers: [{ noise: 'cloth' }], filt: { f: 2600 } }] },
  tree:      { far: 16, wind: [0.9, 0.1], loops: [{ lvl: 0.1, layers: [{ noise: 'leaves' }], filt: { f: 5000 } }], every: [9, 24], calls: { creak: 2, twig: 1 } },
  bush:      { far: 11, loops: [{ lvl: 0.07, layers: [{ noise: 'insects' }], filt: { f: 4200 } }], every: [5, 14], calls: { frog: 1 }, k: 0.8 },
  // machines
  generator: { far: 19, loops: [{ lvl: 0.068, base: 58, layers: [{ f: 58, g: 0.7 }, { f: 58.3, g: 0.6 }, { type: 'square', f: 116, g: 0.16 }, { noise: 'brown', g: 0.7 }], filt: { f: 460 }, trem: { r: 9.3, d: 0.22, type: 'sine' } }] },
  reactor:   { far: 40, loops: [{ lvl: 0.075, base: 38, layers: [{ type: 'sine', f: 38 }, { type: 'sine', f: 57.3, g: 0.8 }, { type: 'triangle', f: 76.6, g: 0.4 }], filt: { f: 260 }, trem: { r: 0.9, d: 0.5, type: 'sine' } }, { lvl: 0.14, layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 420, q: 0.8 }, trem: { r: 0.9, d: 0.6, type: 'sine' } }] },
  works:     { far: 22, loops: [{ lvl: 0.16, layers: [{ noise: 'works', rate: 1.25 }], filt: { f: 1500 } }] },
  press:     { far: 30, every: [3.1, 3.3], calls: { press: 1 } },
  welder:    { far: 20, every: [3, 9], calls: { weld: 3, ratchet: 1, spit: 1 } },
  fan:       { far: 14, loops: [{ lvl: 0.279, layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 340, q: 0.9 }, trem: { r: 9, d: 0.35, type: 'sine' } }] },
  vent:      { far: 13, loops: [{ lvl: 0.025, layers: [{ noise: 'white' }], filt: { type: 'bandpass', f: 3600, q: 0.6 } }], every: [4, 10], calls: { steam: 1 } },
  engine:    { far: 24, loops: [{ lvl: 0.168, layers: [{ noise: 'rumbleWide' }, { noise: 'windWide', g: 0.5 }], filt: { f: 340 } }, { lvl: 0.013, base: 147, layers: [{ type: 'triangle', f: 147 }, { type: 'sine', f: 221, g: 0.5 }], filt: { f: 700 }, lfo: { r: 0.2, d: 80 } }], every: [6, 15], calls: { plates: 1 }, k: 0.4 },
  // power
  field:     { far: 16, loops: [{ lvl: 0.056, base: 100, layers: [{ f: 100, g: 0.5 }, { f: 100.7, g: 0.5 }, { type: 'sine', f: 200, g: 0.7 }, { noise: 'pink', g: 0.6 }], filt: { type: 'bandpass', f: 700, q: 0.6 }, lfo: { r: 0.7, d: 180 } }] },
  pylon:     { far: 18, lit: true, loops: [{ lvl: 0.016, base: 100, layers: [{ type: 'square', f: 100, g: 0.5 }, { type: 'sine', f: 100 }], filt: { f: 1700 } }], every: [2, 6], calls: { spit: 1 }, k: 1.3 },
  console:   { far: 11, lit: true, loops: [{ lvl: 0.06, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 1500, q: 0.8 } }], every: [4, 12], calls: { blips: 1 }, k: 0.8 },
  holo:      { far: 10, lit: true, loops: [{ lvl: 0.015, base: 220, layers: [{ type: 'sine', f: 220 }, { type: 'sine', f: 221.3 }, { type: 'sine', f: 330, g: 0.4 }, { noise: 'pink', g: 0.5 }], filt: { f: 1300 }, trem: { r: 0.6, d: 0.4, type: 'sine' } }] },
  mast:      { far: 18, wind: [0.5, 0.1], loops: [{ lvl: 0.405, layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 470, q: 7 } }], every: [5, 13], calls: { data: 2, squelch: 1 }, k: 0.8 },
  // kyber: a soft beating hum you half feel (nothing that rings)
  kyber:     { far: 11, loops: [{ lvl: 0.019, base: 147, layers: [{ type: 'sine', f: 147 }, { type: 'sine', f: 147.9 }, { type: 'sine', f: 220.4, g: 0.45 }], filt: { f: 600 }, trem: { r: 0.27, d: 0.5, type: 'sine' } }] },
  // metal in the wind
  wreck:     { far: 24, wind: [0.9, 0.3], loops: [{ lvl: 0.63, layers: [{ noise: 'windWide' }], filt: { type: 'bandpass', f: 360, q: 6 } }], every: [6, 16], calls: { groan: 2, plates: 2 }, k: 0.9 },
  chain:     { far: 16, every: [4, 12], calls: { chain: 1 }, k: 1.1 },
  // people
  crowd:     { far: 26, loops: [{ lvl: 0.13, layers: [{ noise: 'crowd' }], filt: { f: 1700 } }] },
  radio:     { far: 14, every: [7, 18], calls: { squelch: 1 }, k: 0.8 },
  // the dark side
  gate:      { far: 44, loops: [{ lvl: 0.06, base: 49, layers: [{ type: 'sine', f: 49 }, { type: 'sine', f: 49.6 }, { type: 'triangle', f: 69.4, g: 0.4 }], filt: { f: 300 }, trem: { r: 0.21, d: 0.6, type: 'sine' } }, { lvl: 0.076, swell: [8, 0.8], layers: [{ noise: 'whisper' }], filt: { type: 'bandpass', f: 1300, q: 0.4 } }] },
  altar:     { far: 18, loops: [{ lvl: 0.18, swell: [7, 0.85], layers: [{ noise: 'whisper' }], filt: { type: 'bandpass', f: 1300, q: 0.4 } }], every: [9, 20], calls: { pulse: 1 } },
};
