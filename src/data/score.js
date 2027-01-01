// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SCORE, as data: every tune, chord and rhythm the game plays, which place plays which, and how the phrases are
// ordered. audio/music.js performs it. All of it is original to this game. After an edit: `npm run score:check`
// (a held note that isn't in its chord, a phrase that overruns, a layout with no music).

const R = -1;   // a rest in a pattern

/* PALETTES. Pitches are semitones above `root` (a MIDI note). Each loop is 4 bars of 16 steps.
     prog   per bar: bass note + chord voicing          lead   [step, semitone, length in steps]
     arp    per step: chord-tone index (3 = top octave), R rest: the plucked notes of the quiet, and of a hub
     b, c   a second and a third section, each its own prog and lead: the tune's answer, and another tune (FORMS says when they play)
     arpv   what plucks it (harp, oud, pizz; a harp if left out)      calm   who has the tune when there is nobody to fight
   There are no drum parts: who plays what, and the feeling it is after, is data/moods.js.
   The menu palette only sets the key and tempo: the title screen plays the picked hero's THEME. */
// what a hub's palette needs besides its key: a soft bed (its tune is the hero's theme)
const HOME = { prog: [0, 1, 2, 3].map(() => ({ bass: 0, chord: [12,16,19] })), lead: [],
  arp: [0,R,1,R, 2,R,3,R, 2,R,1,R, R,R,R,R] };

export const PALETTES = {
  // the menu: A minor
  menu: { root: 33, bpm: 84, calm: 'flute',
    prog: [ { bass: 0, chord: [24,27,31] }, { bass: -4, chord: [24,27,32] }, { bass: 3, chord: [27,31,34] }, { bass: -2, chord: [26,29,34] } ],
    lead: [ [0,36,6],[8,34,4],[12,31,4], [16,32,8],[26,36,5], [32,39,6],[40,38,4],[44,34,4], [48,38,8],[57,36,6] ],
    arp:  [0,R,1,R, 2,R,1,R, 0,R,1,R, 2,R,1,R] },

  // JEDHA: D dorian, Dm · C · G · Am — a dusty pilgrim's theme
  temple: {
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 3, chord: [10,15,19] }, { bass: 5, chord: [12,17,21] }, { bass: 7, chord: [10,14,19] } ],
      lead: [ [0,24,6], [6,26,2], [8,27,4], [12,31,4], [16,34,8], [24,31,8], [32,33,6], [38,29,2], [40,24,8], [48,26,6], [54,29,2], [56,31,8] ] },
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,34,4],[4,31,2],[6,29,2],[8,31,4],[12,34,4], [16,38,6],[22,36,2],[24,34,8], [32,33,4],[36,36,4],[40,41,6],[46,38,2], [48,36,12] ] },
    root: 38, bpm: 92, calm: 'reed', arpv: 'oud',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 7, chord: [10,14,19] } ],
    lead: [ [0,31,3],[3,33,1],[4,34,2],[6,36,6],[12,34,2],[14,31,2],
            [16,29,4],[20,26,2],[22,29,2],[24,34,6],[30,33,2],
            [32,33,3],[35,31,1],[36,29,4],[40,36,4],[44,33,4],
            [48,34,4],[52,33,2],[54,31,6],[60,26,4] ],
    arp:  [0,1,2,1, 3,2,1,2, 0,1,2,1, 3,2,1,R] },

  // MUSTAFAR: C phrygian, Cm · D♭ · Cm · B♭m — low brass and low strings, turning like a forge
  foundry: {
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: 5, chord: [12,17,20] }, { bass: 1, chord: [13,17,20] } ],
      lead: [ [0,24,4], [4,24,2], [6,25,2], [8,27,8], [16,24,4], [20,24,2], [22,27,2], [24,32,8], [32,29,4], [36,29,2], [38,31,2], [40,32,4], [44,36,4], [48,37,8], [56,32,8] ] },
    b: { prog: [ { bass: -4, chord: [8,12,15] }, { bass: -2, chord: [10,13,17] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] } ],
      lead: [ [0,32,4],[4,31,2],[6,32,2],[8,36,8], [16,34,4],[20,37,4],[24,34,8], [32,31,3],[35,32,1],[36,31,4],[40,27,4],[44,24,4], [48,25,6],[54,29,2],[56,32,8] ] },
    root: 36, bpm: 108, calm: 'lowhorn',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,13,17] } ],
    lead: [ [0,31,2],[2,32,2],[4,31,4],[8,27,2],[10,29,2],[12,31,4],
            [16,32,4],[20,29,4],[24,25,6],[30,27,2],
            [32,36,4],[36,34,2],[38,32,2],[40,31,6],[46,32,2],
            [48,29,4],[52,25,4],[56,27,4],[60,24,4] ],
    arp:  [0,R,0,1, 0,R,0,2, 0,R,0,1, 0,2,1,0] },

  // EXEGOL: B♭ minor (harmonic), B♭m · G♭ · E♭m · F — a slow Sith choir over basses that breathe
  plains: {
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 3, chord: [10,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: -5, chord: [11,14,19] } ],
      lead: [ [0,24,12], [12,27,4], [16,34,8], [24,31,8], [32,32,8], [40,29,8], [48,31,6], [54,29,2], [56,23,8] ] },
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: -5, chord: [11,14,19] } ],
      lead: [ [0,29,8],[8,32,8], [16,31,12],[28,27,4], [32,32,6],[38,31,2],[40,27,8], [48,26,8],[56,35,8] ] },
    root: 34, bpm: 80, calm: 'choir',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: 5, chord: [12,17,20] }, { bass: -5, chord: [11,14,19] } ],
    lead: [ [0,31,8],[8,32,4],[12,31,4], [16,27,8],[24,29,4],[28,31,4], [32,32,6],[38,31,2],[40,29,8], [48,35,8],[56,26,4],[60,31,4] ],
    arp:  [0,R,R,1, R,R,2,R, 0,R,R,1, R,R,3,R] },

  // THE HIDDEN REFUGE (and any world without a palette of its own): B minor, Bm · G · D · A — the violins
  // at dusk, over strings that will not lie down
  refuge: {
    c: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,31,4], [4,34,4], [8,39,8], [16,38,4], [20,34,4], [24,29,8], [32,32,4], [36,36,4], [40,41,6], [46,39,2], [48,36,12], [60,34,4] ] },
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [14,17,22] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,6],[6,31,2],[8,27,8], [16,34,6],[22,32,2],[24,29,8], [32,31,4],[36,36,6],[42,34,2],[44,31,4], [48,35,10],[58,31,6] ] },
    root: 35, bpm: 98, calm: 'flute',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 3, chord: [15,19,22] }, { bass: -2, chord: [14,17,22] } ],
    lead: [ [0,27,4],[4,26,2],[6,24,2],[8,31,6],[14,29,2],
            [16,27,6],[22,26,2],[24,24,4],[28,20,4],
            [32,22,4],[36,27,4],[40,31,4],[44,34,4],
            [48,32,6],[54,31,2],[56,29,8] ],
    arp:  [0,1,2,1, 3,1,2,1, 0,1,2,1, 3,2,1,R] },

  // THE ICE (Hoth, the war camp): A minor, Am · F · Em · G — a thin flute over wide open strings
  ice: { root: 33, bpm: 88, calm: 'flute',
    c: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [14,17,22] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,39,12], [12,36,4], [16,34,12], [28,31,4], [32,29,6], [38,31,2], [40,34,8], [48,31,14] ] },
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,36,4],[4,32,4],[8,29,8], [16,31,8],[24,27,8], [32,32,8],[40,36,4],[44,39,4], [48,38,8],[56,35,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: -5, chord: [10,14,19] }, { bass: -2, chord: [14,17,22] } ],
    lead: [ [0,31,6],[6,27,2],[8,36,8], [16,32,4],[20,27,4],[24,36,8], [32,34,6],[38,31,2],[40,26,8], [48,29,4],[52,34,4],[56,38,8] ],
    arp:  [0,R,2,R, 1,R,2,R, 3,R,2,R, 1,R,2,R] },

  // STORM AND STEEL (Kamino, the yards, the barge, the prison moon): C minor, Cm · Gm · A♭ · Fm — a cello in the rain
  sea: { root: 36, bpm: 84, calm: 'cello',
    c: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] }, { bass: 3, chord: [10,15,19] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,27,3], [3,29,3], [6,32,6], [12,36,4], [16,34,3], [19,32,3], [22,29,10], [32,31,3], [35,34,3], [38,39,6], [44,38,4], [48,36,14] ] },
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,34,8],[8,39,8], [16,38,6],[22,36,2],[24,34,8], [32,31,4],[36,36,8],[44,27,4], [48,26,8],[56,35,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -5, chord: [10,14,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] } ],
    lead: [ [0,24,6],[6,27,2],[8,31,8], [16,34,8],[24,31,4],[28,26,4], [32,27,6],[38,32,2],[40,36,8], [48,32,4],[52,29,4],[56,24,8] ],
    arp:  [0,R,1,2, R,1,R,2, 0,R,1,3, R,2,R,1] },

  // ABOARD SHIP (the frigate, the warship, Imperial yards): D minor, Dm · B♭ · Gm · A — cold horns, and strings that never stop turning
  ship: { root: 38, bpm: 104, calm: 'horn',
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 5, chord: [12,17,20] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,36,2], [2,34,2], [4,31,4], [8,27,8], [16,29,2], [18,31,2], [20,32,4], [24,29,8], [32,37,2], [34,36,2], [36,32,4], [40,29,8], [48,35,6], [54,38,2], [56,31,8] ] },
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,27,4],[4,32,4],[8,36,8], [16,34,6],[22,31,2],[24,27,8], [32,29,4],[36,34,4],[40,38,8], [48,36,12],[60,31,4] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,31,3],[3,31,1],[4,27,4],[8,24,8], [16,32,4],[20,27,4],[24,36,8], [32,29,3],[35,32,1],[36,36,4],[40,32,8], [48,31,6],[54,26,2],[56,35,8] ],
    arp:  [0,R,0,R, 1,R,0,R, 2,R,0,R, 1,R,0,R] },

  // THE FRONTIER (Salt Hollow, the Grass Sea, the canyon, Jakku): E mixolydian, E · D · A · E — a reed and a guitar under a big sky
  wild: { root: 40, bpm: 100, calm: 'reed', arpv: 'oud',
    c: { prog: [ { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,16,19] }, { bass: -2, chord: [10,14,17] }, { bass: 7, chord: [14,19,22] } ],
      lead: [ [0,33,6], [6,36,2], [8,41,8], [16,40,4], [20,36,4], [24,31,8], [32,29,2], [34,31,2], [36,34,4], [40,38,6], [46,36,2], [48,31,4], [52,29,4], [56,26,8] ] },
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: -2, chord: [10,14,17] }, { bass: 7, chord: [14,19,22] } ],
      lead: [ [0,33,4],[4,31,2],[6,28,2],[8,24,8], [16,29,4],[20,33,4],[24,36,8], [32,34,6],[38,33,2],[40,29,8], [48,31,8],[56,26,8] ] },
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,19,2],[2,24,2],[4,26,2],[6,28,6],[12,31,4], [16,29,6],[22,28,2],[24,26,8], [32,24,2],[34,26,2],[36,29,4],[40,33,8], [48,31,6],[54,28,2],[56,24,8] ],
    arp:  [0,R,1,2, R,1,3,R, 0,R,1,2, R,3,2,R] },

  // THE CITY AT NIGHT (Khel Dar): E flat minor, a reed over plucked strings that come in a little late, as if somebody were being followed
  city: { root: 39, bpm: 96, calm: 'reed', arpv: 'pizz',
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: -4, chord: [12,15,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,34,6], [6,39,6], [12,38,4], [16,34,10], [28,29,4], [32,32,3], [35,36,3], [38,39,2], [40,36,8], [48,35,8], [56,31,8] ] },
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] } ],
      lead: [ [0,19,4], [4,24,4], [8,27,8], [16,29,6], [22,27,2], [24,33,8], [32,31,3], [35,30,1], [36,31,4], [40,24,8], [48,25,6], [54,29,2], [56,32,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [2,31,2], [4,36,3], [7,34,1], [8,31,6], [14,30,2], [18,27,2], [20,32,3], [23,31,1], [24,27,8], [34,29,2], [36,32,3], [39,31,1], [40,29,4], [44,24,4], [50,26,2], [52,31,3], [55,29,1], [56,23,8] ],
    arp:  [0,R,R,1, R,2,R,R, 0,R,R,3, R,2,R,1] },

  // THE SHIPYARD (Vorran): C sharp dorian, a working tune: the same heave again and again, and every time it gets a little higher
  yard: { root: 37, bpm: 100, calm: 'cello',
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [10,14,19] } ],
      lead: [ [0,31,4], [4,34,4], [8,39,8], [16,36,4], [20,33,4], [24,29,8], [32,31,6], [38,27,2], [40,24,8], [48,26,4], [52,31,4], [56,34,8] ] },
    c: { prog: [ { bass: -4, chord: [8,12,15] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,32,8], [8,27,4], [12,24,4], [16,34,8], [24,29,4], [28,26,4], [32,36,12], [44,34,4], [48,31,8], [56,24,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,24,6], [6,24,2], [8,31,8], [16,29,6], [22,26,2], [24,22,8], [32,24,6], [38,26,2], [40,33,8], [48,34,6], [54,31,2], [56,29,8] ],
    arp:  [0,R,0,R, 2,R,1,R, 0,R,0,R, 3,R,2,R] },

  // THE HIGH FOREST (Thane): B lydian, whose second chord is brighter than it ought to be: light coming down a very long way
  forest: { root: 35, bpm: 84, calm: 'flute',
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 4, chord: [11,16,19] }, { bass: 5, chord: [12,17,21] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,40,6], [6,36,2], [8,33,8], [16,35,6], [22,31,2], [24,28,8], [32,29,4], [36,33,4], [40,36,8], [48,38,4], [52,35,4], [56,31,8] ] },
    c: { prog: [ { bass: -3, chord: [12,16,21] }, { bass: 2, chord: [14,17,21] }, { bass: -3, chord: [12,16,21] }, { bass: 4, chord: [11,16,20] } ],
      lead: [ [0,33,3], [3,33,1], [4,36,4], [8,33,8], [16,38,3], [19,38,1], [20,41,4], [24,38,8], [32,40,6], [38,36,2], [40,33,8], [48,32,6], [54,35,2], [56,28,8] ] },
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: 2, chord: [14,18,21] }, { bass: 9, chord: [12,16,21] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,28,6], [6,31,2], [8,36,8], [16,38,6], [22,36,2], [24,33,8], [32,28,4], [36,33,4], [40,36,6], [46,33,2], [48,31,14] ],
    arp:  [0,R,1,R, 2,R,3,R, 2,R,1,R, 2,R,R,R] },

  // RED ROCK AND WRECKS (Kesh, and the open desert of Jakku): B flat minor, long notes held out over a lot of nothing
  dunes: { root: 34, bpm: 90, calm: 'rec', arpv: 'oud',
    b: { prog: [ { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 7, chord: [10,14,19] } ],
      lead: [ [0,36,6], [6,33,2], [8,29,8], [16,31,6], [22,27,2], [24,24,8], [32,26,4], [36,29,4], [40,34,8], [48,38,6], [54,34,2], [56,31,8] ] },
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,13,17] } ],
      lead: [ [0,24,3], [3,25,3], [6,24,2], [8,31,8], [16,32,3], [19,29,3], [22,25,10], [32,24,3], [35,27,3], [38,31,2], [40,36,8], [48,34,3], [51,29,3], [54,25,2], [56,22,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 3, chord: [10,15,19] }, { bass: 0, chord: [12,15,19] } ],
    lead: [ [0,31,10], [10,34,2], [12,31,4], [16,29,10], [26,26,2], [28,22,4], [32,27,6], [38,31,2], [40,34,8], [48,31,14] ],
    arp:  [0,R,R,1, 2,R,R,R, 0,R,R,2, 1,R,R,R] },

  // THE PIT (Tessaril, its cells and its well): C minor. Every bar is one long note and then a turn, the way the lamp goes round
  pit: { root: 36, bpm: 76, calm: 'cello',
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,34,12], [12,39,4], [16,38,8], [24,34,8], [32,36,8], [40,32,8], [48,31,14] ] },
    c: { prog: [ { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,25,8], [8,29,8], [16,27,6], [22,25,2], [24,24,8], [32,32,8], [40,37,8], [48,35,8], [56,31,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,31,8], [8,32,2], [10,31,2], [12,27,4], [16,32,8], [24,34,2], [26,32,2], [28,27,4], [32,29,8], [40,31,2], [42,29,2], [44,24,4], [48,26,8], [56,27,2], [58,26,2], [60,23,4] ],
    arp:  [0,R,R,R, 2,R,R,R, 1,R,R,R, 3,R,R,R] },

  /* THE HOMES: the four hubs, and nowhere else (a level with one of these plays its owner's theme, whoever is standing in it). `home`: no fight to score, so the resident hero's theme plays softly in this key and
     tempo, a phrase at a time with long rests between (FORMS.home), on instruments of the place's own */
  tython:  { root: 36, bpm: 72, calm: 'flute', arpv: 'harp', home: 'jedi', calmv: ['flute', 'horn'], ...HOME },
  covert:  { root: 33, bpm: 76, calm: 'rec', arpv: 'oud', home: 'mando', calmv: ['rec', 'cello'], ...HOME },
  citadel: { root: 34, bpm: 80, calm: 'horn', arpv: 'pizz', home: 'trooper', calmv: ['horn', 'reed'], ...HOME },
  academy: { root: 37, bpm: 70, calm: 'reed', arpv: 'harp', home: 'six', calmv: ['reed', 'cello'], ...HOME },
};

/* HERO THEMES — original melodies, one per hero, played in whatever key the world is in. The Jedi's is a horn call
   over I · ♭VI · ♭VII · I; the Mandalorian's starts minor, i · ♭VI · ♭VII, and only lands major on its last bar.
   Same layout as a palette's prog and lead; `calm` is the instrument it gets when it's played softly. */
export const THEMES = {
  jedi: {
    c: { prog: [ { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,16,19] }, { bass: 2, chord: [14,17,21] }, { bass: 7, chord: [14,19,23] } ],
      lead: [ [0,33,8], [8,36,4], [12,33,4], [16,31,8], [24,28,8], [32,29,6], [38,31,2], [40,33,8], [48,31,6], [54,29,2], [56,26,8] ] },
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: 2, chord: [14,17,21] }, { bass: 7, chord: [14,19,23] } ],
      lead: [ [0,28,6],[6,31,2],[8,33,6],[14,31,2], [16,29,4],[20,33,4],[24,36,6],[30,33,2], [32,33,4],[36,35,2],[38,36,2],[40,38,6],[46,36,2], [48,35,8],[56,31,4],[60,35,4] ] },
 calm: 'horn',
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: -4, chord: [8,12,15] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,24,4],[4,31,2],[6,29,1],[7,31,1],[8,36,6],[14,34,2],
            [16,32,6],[22,31,2],[24,29,4],[28,27,4],
            [32,26,2],[34,29,2],[36,34,8],[44,31,4],
            [48,36,10],[58,31,2],[60,28,4] ] },
  mando: {
    c: { prog: [ { bass: -4, chord: [8,12,15] }, { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,32,3], [3,34,1], [4,36,4], [8,39,8], [16,38,3], [19,36,1], [20,34,4], [24,31,8], [32,29,3], [35,31,1], [36,34,4], [40,38,8], [48,36,14] ] },
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,4],[4,29,4],[8,24,6],[14,26,2], [16,27,8],[24,31,8], [32,32,3],[35,31,1],[36,27,6],[42,24,2],[44,27,4], [48,26,6],[54,31,2],[56,35,8] ] },
 calm: 'rec',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,24,3],[3,24,1],[4,27,4],[8,31,6],[14,29,2],
            [16,32,4],[20,31,4],[24,27,8],
            [32,29,3],[35,31,1],[36,34,6],[42,31,2],[44,29,4],
            [48,28,4],[52,31,4],[56,36,8] ] },
  // the ARC trooper's: a parade-ground march, I · IV · ♭VII · I, a bugle call up the fifth on the snare's pickup
  trooper: {
    c: { prog: [ { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,16,19] }, { bass: -2, chord: [10,14,17] }, { bass: 7, chord: [14,19,23] } ],
      lead: [ [0,29,3], [3,29,1], [4,33,4], [8,36,8], [16,31,3], [19,31,1], [20,28,4], [24,24,8], [32,26,3], [35,26,1], [36,29,4], [40,34,8], [48,31,6], [54,33,2], [56,35,8] ] },
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: 2, chord: [14,17,21] }, { bass: 7, chord: [14,19,23] } ],
      lead: [ [0,28,3],[3,28,1],[4,33,4],[8,28,4],[12,24,4], [16,29,6],[22,28,2],[24,33,8], [32,26,3],[35,26,1],[36,29,4],[40,33,6],[46,31,2], [48,31,6],[54,26,2],[56,23,4],[60,26,4] ] },
 calm: 'bugle',
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: 5, chord: [12,17,21] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,19,2],[2,19,1],[3,19,1],[4,24,4],[8,26,2],[10,28,2],[12,26,4],
            [16,29,6],[22,28,2],[24,26,4],[28,24,4],
            [32,22,2],[34,22,1],[35,22,1],[36,26,4],[40,24,2],[42,22,2],[44,21,4],
            [48,24,8],[56,19,2],[58,24,6] ] },
  // the Sith's (Six, the fourth hero): the count Six taught, one, two, wait, three, in minor. The first tune only ever asks; the answer (b) is
  // the lamp in the window, and c is the one time it comes home, low down and with nobody listening
  six: {
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: -4, chord: [12,15,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,34,6], [6,31,2], [8,39,8], [16,38,6], [22,36,2], [24,34,8], [32,36,4], [36,39,4], [40,32,8], [48,31,6], [54,35,2], [56,38,8] ] },
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 5, chord: [12,17,20] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,24,4], [4,27,3], [12,26,4], [16,29,8], [24,24,8], [32,26,4], [36,29,3], [44,31,4], [48,27,4], [52,26,4], [56,24,8] ] },
    calm: 'reed',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [10,14,19] } ],
    lead: [ [0,31,4], [4,34,3], [12,36,4], [16,32,12], [32,29,4], [36,32,3], [44,34,4], [48,31,12] ] },
};

/* VILLAIN THEMES — original motifs, one per final boss, plus the RIVAL's for every other duel foe (the Inquisitor, VX-7,
   the trial duellists). Each scores its boss fight (the hero's theme still takes over once the boss is on its last
   legs) and any cutscene line its villain speaks. Same layout as a hero theme; `calm` plays it softly (a cutscene),
   `big` is its voice once the fight is loud, `choir` lays a choir over its strings.
     vexis       harmonic minor, i · ♭VI · iv · V: a slow descending choir line that leans on the tritone
     magistrate  i · ♭VI · ♭II · i: hammered repeated notes in the low brass, like a forge
     marshal     i · v · ♭VI · ♭VII: a minor march, the hero's own drill turned against him
     rival       i · iv · i · ♭II: a creeping line in the cellos
     kharel      i · ♭II · ♭VI · ♭V: a plainchant a thousand years old, men's voices over a bell, and its last chord is as
                 far from home as a chord can be: it never comes to rest, and neither has he (his Cantor sings it too) */
export const VILLAINS = {
  vexis: { calm: 'choir',
    b: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,31,6], [6,30,2], [8,31,8], [16,32,6], [22,29,2], [24,25,8], [32,24,4], [36,29,4], [40,32,8], [48,35,8], [56,26,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,24,6],[6,23,2],[8,24,4],[12,30,4], [16,27,8],[24,26,4],[28,24,4],
            [32,29,6],[38,27,2],[40,26,8], [48,23,8],[56,24,8] ] },
  magistrate: { calm: 'lowhorn',
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,20,2], [2,20,2], [4,24,4], [8,27,8], [16,22,2], [18,22,2], [20,26,4], [24,29,8], [32,25,2], [34,25,2], [36,29,4], [40,32,8], [48,31,6], [54,25,2], [56,24,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] } ],
    lead: [ [0,24,2],[2,24,2],[4,24,2],[6,25,6],[12,24,4], [16,20,4],[20,24,2],[22,27,2],[24,25,8],
            [32,24,2],[34,24,2],[36,24,2],[38,27,4],[42,25,2],[44,24,4], [48,22,4],[52,20,4],[56,24,8] ] },
  marshal: { calm: 'horn',
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: 5, chord: [12,17,20] }, { bass: -4, chord: [12,15,20] }, { bass: 7, chord: [14,19,22] } ],
      lead: [ [0,34,3], [3,34,1], [4,31,4], [8,27,8], [16,29,3], [19,29,1], [20,32,4], [24,36,8], [32,39,6], [38,36,2], [40,32,8], [48,34,6], [54,31,2], [56,26,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [14,19,22] }, { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,31,3],[3,31,1],[4,32,4],[8,31,3],[11,29,1],[12,27,4], [16,26,6],[22,27,2],[24,24,8],
            [32,31,3],[35,31,1],[36,32,4],[40,34,4],[44,32,4], [48,31,6],[54,26,2],[56,24,8] ] },
  kharel: { calm: 'monks', bell: true,
    b: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,31,12], [12,30,4], [16,32,6], [22,31,2], [24,27,8], [32,29,8], [40,25,8], [48,24,14] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: -4, chord: [12,15,20] }, { bass: 6, chord: [13,18,22] } ],
    lead: [ [0,24,6],[6,25,2],[8,27,4],[12,24,4], [16,29,6],[22,27,2],[24,25,8],
            [32,27,6],[38,25,2],[40,24,8], [48,22,4],[52,25,4],[56,30,8] ] },
  rival: { calm: 'cello',
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,27,2], [4,32,2], [6,31,6], [12,27,4], [16,29,2], [20,32,2], [22,36,10], [32,37,2], [36,32,2], [38,29,10], [48,31,6], [54,30,2], [56,24,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] } ],
    lead: [ [0,24,2],[4,27,2],[6,26,6], [16,24,2],[20,30,2],[22,29,6],
            [32,24,2],[36,27,2],[38,31,4],[42,30,2],[44,27,4], [48,25,8],[56,24,8] ] },
};
// which villain a name (a speaker's, or a boss's look) belongs to; anyone else hostile is the rival
export const villainOf = (name) => { const n = String(name || '').toUpperCase();
  return n.includes('KHAREL') || n.includes('CANTOR') ? 'kharel' : n.includes('VEXIS') ? 'vexis' : n.includes('MAGISTRATE') ? 'magistrate' : n.includes('MARSHAL') ? 'marshal' : 'rival'; };

/* THE LAMENT — the hero's own theme turned minor and slowed, over i · ♭VI · iv · i: what plays once the hero falls */
export const LAMENT = [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] } ];
const MINOR = { 4: 3, 9: 8, 11: 10 };   // the major scale's third, sixth and seventh, flattened
const minorOf = (lead) => lead.map(([s, n, l]) => { const k = ((n % 12) + 12) % 12; return [s, n - (MINOR[k] != null ? k - MINOR[k] : 0), l]; });
const LAMENTS = {};
export const lamentOf = (k) => LAMENTS[k] || (LAMENTS[k] = minorOf(THEMES[k].lead));
// the tense section: i · ♭II · i° · vii°, no melody at first (the brass alarms and the
// tremolo carry it), then four low notes of one
export const TENSE = { lead: [], prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,18] }, { bass: -1, chord: [11,14,17] } ],
  b: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,18] }, { bass: -1, chord: [11,14,17] } ],
    lead: [ [0,24,6], [6,25,2], [8,24,8], [32,27,6], [38,26,2], [40,24,8], [48,23,14] ] },
};

/* TUNES: music for a KIND of moment, wherever it happens. It keeps the place's key and brings everything else: its own
   tempo (bpm), chords, melody and answer (b); its orchestra is in data/moods.js MOMENT_MOODS. Same layout as a palette:
     run     a chase, on foot or on a speeder: the tune never lands where the beat does, so it always seems to be falling forward
     hunt    a bounty target found: a lone low recorder over low strings
     giant   a walker: a tune that can only move as fast as it does
     beasts  only animals in the fight: something low that circles, and a call that has no home key
     stand   survival: one stubborn climb that starts again from the bottom, fuller with every wave
     sky     a fight out in space: leaps, because there is no ground to come back to */
export const TUNES = {
  run: { bpm: 132, calm: 'horn',
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,24,2], [2,27,2], [4,31,3], [7,36,1], [8,34,4], [12,31,4], [16,39,3], [19,38,1], [20,34,4], [24,31,8], [32,34,3], [35,38,3], [38,41,2], [40,38,8], [48,35,2], [50,38,2], [52,43,4], [56,38,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,31,2],[2,34,1],[3,36,3],[6,36,2],[8,34,2],[10,31,2],[12,27,4], [16,31,2],[18,34,1],[19,36,3],[22,39,2],[24,38,2],[26,36,2],[28,34,4],
            [32,36,3],[35,39,3],[38,36,2],[40,32,8], [48,34,3],[51,38,3],[54,41,2],[56,38,4],[60,34,4] ],
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,29,2],[2,32,2],[4,36,4],[8,32,4],[12,29,4], [16,27,2],[18,31,2],[20,36,6],[26,34,2],[28,31,4],
              [32,37,3],[35,36,1],[36,32,4],[40,29,8], [48,31,3],[51,35,3],[54,38,2],[56,43,8] ] } },
  hunt: { bpm: 84, calm: 'rec',
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 5, chord: [12,17,21] }, { bass: 3, chord: [10,15,19] }, { bass: 7, chord: [10,14,19] } ],
      lead: [ [0,24,6], [6,27,2], [8,31,8], [16,33,8], [24,29,8], [32,31,3], [35,34,1], [36,31,4], [40,27,8], [48,26,6], [54,25,2], [56,26,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] } ],
    lead: [ [0,31,6],[6,30,1],[7,31,1],[8,27,8], [16,29,6],[22,26,2],[24,22,8], [32,24,3],[35,26,1],[36,29,4],[40,33,8], [48,31,4],[52,27,4],[56,24,8] ],
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,8],[8,27,8], [16,34,8],[24,29,8], [32,36,6],[38,34,2],[40,31,8], [48,35,10],[58,38,6] ] } },
  giant: { bpm: 66, calm: 'lowhorn',
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,18] } ],
      lead: [ [0,31,12], [12,30,4], [16,32,15], [32,29,8], [40,24,8], [48,30,8], [56,24,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,18] } ],
    lead: [ [0,24,8],[8,27,4],[12,26,4], [16,24,8],[24,19,8], [32,25,8],[40,29,8], [48,30,8],[56,27,8] ],
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,8],[8,27,8], [16,29,8],[24,32,8], [32,37,12],[44,36,4], [48,35,16] ] } },
  beasts: { bpm: 96, calm: 'lowhorn',
    c: { prog: [ { bass: 3, chord: [12,15,18] }, { bass: 1, chord: [13,16,19] }, { bass: 0, chord: [12,15,18] }, { bass: 6, chord: [12,15,18] } ],
      lead: [ [0,27,2], [2,30,2], [4,33,2], [8,36,8], [16,37,3], [19,31,11], [32,24,3], [35,27,3], [38,30,2], [40,36,8], [48,30,14] ] },
    prog: [ { bass: 0, chord: [12,15,18] }, { bass: 0, chord: [12,15,18] }, { bass: 6, chord: [13,18,22] }, { bass: 1, chord: [13,17,20] } ],
    lead: [ [0,24,3],[3,30,11], [16,27,3],[19,24,11], [32,30,3],[35,37,11], [48,32,4],[52,29,4],[56,25,8] ],
    b: { prog: [ { bass: 1, chord: [13,16,19] }, { bass: 3, chord: [12,15,18] }, { bass: 4, chord: [13,16,19] }, { bass: 6, chord: [12,15,18] } ],
      lead: [ [0,28,8],[8,31,8], [16,30,8],[24,33,8], [32,31,8],[40,34,8], [48,36,14] ] } },
  stand: { bpm: 100, calm: 'horn',
    c: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,31,6], [6,34,2], [8,39,8], [16,38,6], [22,34,2], [24,29,8], [32,32,6], [38,36,2], [40,41,8], [48,38,8], [56,35,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,24,6],[6,26,2],[8,27,8], [16,29,6],[22,27,2],[24,26,8], [32,27,6],[38,29,2],[40,32,8], [48,34,10],[58,31,2],[60,29,4] ],
    b: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] } ],
      lead: [ [0,36,6],[6,34,2],[8,31,8], [16,35,6],[22,38,2],[24,31,8], [32,39,6],[38,36,2],[40,32,8], [48,29,4],[52,32,4],[56,36,8] ] } },
  sky: { bpm: 138, calm: 'horn',
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,41,6], [6,39,2], [8,36,8], [16,39,6], [22,36,2], [24,31,8], [32,32,3], [35,36,3], [38,39,2], [40,44,8], [48,43,8], [56,38,8] ] },
    c: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,31,3], [3,27,3], [6,24,2], [8,31,8], [16,29,3], [19,26,3], [22,22,2], [24,29,8], [32,32,3], [35,29,3], [38,32,2], [40,37,8], [48,35,4], [52,38,4], [56,31,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,24,2], [2,31,4], [6,34,2], [8,36,6], [14,34,2], [16,32,4], [20,36,4], [24,39,8], [32,38,2], [34,34,4], [38,31,2], [40,34,8], [48,29,4], [52,34,4], [56,38,8] ] },
};

/* SNEAKING: an infiltration nobody has noticed. A held breath in the high strings, basses, and now and then a few notes on a
   reed, all from one scale of alternating whole and half steps, which has no home: nothing in it can sound finished, and
   anything laid over it fits. How close they are to seeing you (the alarm meter) brings in the rest: audio/music.js
   sneakStep. A phrase each */
export const SNEAK = {
  bass: [0, 0, 3, 1],
  leads: [ [ [8,24,4],[12,25,2],[14,27,2],[16,28,10] ], [ [36,34,6],[42,33,10] ], [ [40,31,4],[44,30,4],[48,27,12] ], [ [20,22,3],[24,21,10] ], [ [4,36,8],[12,34,4],[16,33,12] ] ],
  harp: [ [[0,36],[3,40]], [[0,39],[3,42]], [[0,37],[3,43]] ],   // a few high harp notes, as [step, note], every other bar
};

/* THE OPEN ZONES, district by district: who carries the place's tune there while you walk (an instrument of audio/music.js
   INSTR). A district with no line here keeps the zone's own */
export const DISTRICTS = {
  tessaril: { dock: 'cello', waiting: 'reed', water: 'monks', deep: 'lowhorn', yard: 'cello', upper: 'cello', fallen: 'flute', pens: 'choir', landing: 'lowhorn', pumps: 'rec', stones: 'monks', rim: 'cello' },
  jakku: { landing: 'reed', shade: 'pluck', stead: 'choir', hold: 'cello', core: 'monks', ribs: 'lowhorn', cells: 'flute', red: 'rec', plateau: 'lowhorn', sands: 'reed' },
  remainder: { dock: 'cello', desks: 'reed', hall: 'monks', reading: 'cello', office: 'flute' },
  vorran: { landing: 'cello', row: 'reed', plates: 'cello', slip: 'choir', breaking: 'rec', forge: 'lowhorn', block: 'monks', quay: 'flute' },
  vell: { landing: 'reed', gallows: 'lowhorn', breakwater: 'rec', glass: 'cello', darklight: 'flute', teeth: 'monks', crown: 'choir', deep: 'lowhorn', west: 'cello', east: 'cello', roads: 'cello' },
  thane: { landing: 'flute', village: 'reed', fort: 'lowhorn', farm: 'pluck', cutting: 'cello', camp: 'rec', fall: 'choir', glade: 'flute', roots: 'cello', forest: 'reed' },
  kheldar: { landing: 'cello', market: 'pluck', sinks: 'cello', docks: 'rec', old: 'flute', odds: 'pluck', stacks: 'reed', guild: 'rec', seat: 'lowhorn', avenue: 'pluck' },
  jedha: { gate: 'pluck', silent: 'flute', cistern: 'cello', square: 'reed', bazaar: 'pluck', garrison: 'lowhorn', workings: 'rec', temple: 'choir', shrines: 'flute' },
  ruins: { threshold: 'horn', barrows: 'rec', mere: 'cello', avenue: 'reed', cloister: 'monks', bastion: 'lowhorn', scar: 'cello', tomb: 'monks', masks: 'flute' },
  tython: { stair: 'horn', grove: 'flute', meadow: 'reed', ridge: 'lowhorn', library: 'cello', names: 'choir', forge: 'rec', seeing: 'monks' },
};

/* CUES — how a story-mission objective steers the score. game/mission.js calls MUSIC.setCue(name, drive) every frame
   with drive = { urgency: 0..1, how close the objective is to done · danger: it's going wrong · focus: the hero is on
   the task right now }. A name with no entry here plays as `battle`.
     floor / ceil   the intensity range the objective holds the score in (a hold never drops to lull music between
                    pulses; a sabotage never gets louder than the slicing)
     moves          what the strings do under it, instead of the place's own (data/moods.js `moves`)
     lift           at this urgency the hero's theme takes over (the final push); danger still wins over it
     choir          a choir over the strings throughout
     riser          while focused, a swell that climbs over each bar
     tune           the music of its own it plays instead of the place's (TUNES)
     bpm            tempo multiplier · dangerBpm  the multiplier while it's going wrong */
export const CUES = {
  regroup:    { floor: 0.2, ceil: 0.42 },   // between objectives: the fight catches its breath
  calm:       { floor: 0.08, ceil: 0.24 },  // the calm after a chapter's last fight (game/aftermath.js): the walk back
  battle:     { floor: 0.5, lift: 0.85 },
  defend:     { floor: 0.55, moves: 'surge', lift: 0.8 },
  infiltrate: { floor: 0.36, ceil: 0.8, moves: 'shimmer', riser: true },
  sneak:      { floor: 0.3, ceil: 0.5 },    // not seen yet (SNEAK); the alarm turns it into `infiltrate`, going wrong
  walker:     { floor: 0.62, tune: 'giant', lift: 0.95 },
  duel:       { floor: 0.72, moves: 'surge', choir: true, lift: 0.75, dangerBpm: 1.08 },
  chase:      { floor: 0.62, tune: 'run', lift: 0.95 },
};

/* WHERE EACH PLACE'S MUSIC COMES FROM: a level's layout → its palette. A layout with no line here plays its world's
   `sound` (data/worlds.js), as the ambience does. */
export const PLACES = {
  temple: 'temple', archive: 'temple', archiveRoute: 'temple', dojo: 'temple', hall: 'temple', pursuit: 'city', zoJedha: 'temple', zoRuins: 'plains',
  plains: 'plains', sith: 'plains', sithGate: 'plains', approach: 'plains', jedhaNight: 'plains',
  foundry: 'foundry', forge: 'foundry', chipworks: 'foundry', meltworks: 'foundry', ironroad: 'foundry', citadel: 'foundry',
  refuge: 'refuge', throne: 'refuge', covert: 'refuge', farmhouse: 'refuge',
  hangar: 'ice', icefront: 'ice', whitefield: 'ice', underice: 'ice', warcamp: 'ice', frozen: 'ice',
  kamino: 'sea', sallow: 'sea', longwater: 'wild', marrowmere: 'wild', barge: 'sea', pens: 'pit', relay: 'sea', jungle: 'sea',
  frigate: 'ship', destroyer: 'ship', shipyard: 'ship', garrison: 'ship', prison: 'ship',
  crashnight: 'wild', saltflats: 'wild', outpost: 'wild', canyon: 'wild', graveyard: 'wild', grassland: 'wild', run: 'wild', holdfast: 'wild',
  tyHall: 'tython', tyCouncil: 'tython', tyLanding: 'tython', zoTython: 'tython', zoOrvane: 'wild', zoKesh: 'dunes', zoKheldar: 'city', zoThane: 'forest', zoTessaril: 'pit', zoVell: 'sea', zoVorran: 'yard', zoJakku: 'dunes', zoRemainder: 'ship', tyTraining: 'tython', tyArchive: 'tython', tyTrophy: 'tython', tyForge: 'tython', shJedi: 'tython',
  mfForge: 'covert', mfClan: 'covert', mfPit: 'covert', mfVault: 'covert', mfHangar: 'covert', shMando: 'covert',
  acHall: 'academy', acFloor: 'academy', acLong: 'academy', acStudy: 'academy', acGate: 'academy', shSith: 'academy',
  kmDeck: 'citadel', kmWar: 'citadel', kmRange: 'citadel', kmHalls: 'citadel', kmArmory: 'citadel', shTrooper: 'citadel',
};

/* FORM: what each four-bar phrase plays, in order, then round again.
     part  a: the tune · b: its answer · c: a third tune, for when the first two are well known (b again where nobody wrote one)
           r: the tune rests, and the harmony is left on its own
           h: the start of the hero's own theme, in minor, on their own instrument: whose fight this is
     k     how full the phrase is (scales the intensity)      up  the violins take the tune an octave up
     by    1: the place's other voices have it (data/moods.js `also`), over a different motion in the strings
     wide  1 or 2: that half of the tune at half speed, with everybody on it: the top of the whole thing
     key   the phrase sits this many semitones higher
   `home`, `roam` and `trail` are the quiet ones: a phrase or two, then the tune rests on far-off chords (s). `half`: only the tune's first or second half.
   Nothing starts over: the next fight (walk, duel, visit home) goes on from the phrase the last one got to, at the first place in the
   form a phrase can open on (audio/music.js nextPhrase). So no two fights in a row begin alike, and all of a form gets heard. */
export const FORMS = {
  fight:   [ { part: 'a' }, { part: 'b' }, { part: 'c', by: 1 }, { part: 'h', k: 0.8 }, { part: 'b', by: 1 }, { part: 'a', key: 3, up: 1 }, { part: 'r', k: 0.75 },
             { part: 'c' }, { part: 'a', by: 1 }, { part: 'b', key: 3, up: 1 }, { part: 'a', wide: 1 }, { part: 'a', wide: 2 }, { part: 'b', up: 1 }, { part: 'c', by: 1, up: 1 }, { part: 'r', by: 1, k: 0.75 } ],
  hero:    [ { part: 'a' }, { part: 'b' }, { part: 'c', by: 1 }, { part: 'a', up: 1 }, { part: 'b', by: 1 }, { part: 'a', wide: 1 }, { part: 'a', wide: 2 }, { part: 'c', up: 1 } ],
  first:   [ { part: 'a' }, { part: 'r' }, { part: 'a', wide: 1 }, { part: 'a', by: 1 }, { part: 'r', by: 1 }, { part: 'a', wide: 2 } ],   // (act I: only the hero's first line, never twice running)
  title:   [ { part: 'a', k: 0.55 }, { part: 'b', k: 0.75 }, { part: 'a', up: 1 }, { part: 'c', by: 1, k: 0.8 }, { part: 'b' }, { part: 'a', wide: 1 }, { part: 'a', wide: 2 }, { part: 'r', k: 0.55 }, { part: 'c', k: 0.7 }, { part: 'b', k: 0.8, up: 1, by: 1 } ],
  villain: [ { part: 'a' }, { part: 'b' }, { part: 'a', up: 1 }, { part: 'h', k: 0.85 }, { part: 'b', by: 1 }, { part: 'a', key: 1 }, { part: 'r', k: 0.8 }, { part: 'b', up: 1 }, { part: 'a', wide: 1 }, { part: 'a', wide: 2 } ],
  tense:   [ { part: 'a' }, { part: 'b' } ],
  film:    [ { part: 'a' }, { part: 'b' }, { part: 'r' }, { part: 'c', by: 1 }, { part: 'a', by: 1 }, { part: 'b', by: 1 } ],
  light:   [ { part: 'a' }, { part: 'r' }, { part: 'b' }, { part: 'r' }, { part: 'c' }, { part: 'r' } ],
  last:    [ { part: 'a', half: 1 }, { part: 'a', half: 2 } ],
  trail:   [ { part: 'a', half: 1 }, { part: 's' }, { part: 'a', half: 2 }, { part: 's' }, { part: 'b', half: 1 }, { part: 's' }, { part: 'c', half: 1 }, { part: 's' } ],
  home:    [ { part: 'a', half: 1 }, { part: 's' }, { part: 'a', half: 2 }, { part: 's' }, { part: 'b', half: 1, v: 1 }, { part: 's' }, { part: 'c', half: 1 }, { part: 's' }, { part: 'b', half: 2, v: 1 }, { part: 's' }, { part: 'c', half: 2 }, { part: 's' } ],
  roam:    [ { part: 'a', half: 1 }, { part: 'a', half: 2 }, { part: 's' }, { part: 'b', half: 1 }, { part: 'b', half: 2 }, { part: 's' }, { part: 'c', half: 1, by: 1 }, { part: 'c', half: 2, by: 1 }, { part: 's' },
             { part: 'a', half: 1, by: 1 }, { part: 'a', half: 2, by: 1 }, { part: 's' }, { part: 'b', half: 1, by: 1 }, { part: 'b', half: 2, by: 1 }, { part: 's' }, { part: 'c', half: 1 }, { part: 'c', half: 2 }, { part: 's' } ],
};

/* THE DUEL: one blade against one blade. Room to hear them: a solo cello, and held strings. The cello has
   the first chords; over the others (`turn`) the hero's own instrument answers it. Eight phrases, then round again; once the foe is worn down the low strings come in under it, and at the last the hero's own theme. */
export const DUEL = {
  prog: [ { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,17,20] }, { bass: -4, chord: [12,15,20] }, { bass: 1, chord: [13,17,20] } ],
  turn: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: 3, chord: [10,15,19] }, { bass: 7, chord: [11,14,19] } ],
  // [0 the cello, 1 the hero's answer, the notes]
  phrases: [ [ 0, [ [4,24,2],[6,27,2],[8,26,8], [20,24,2],[22,29,2],[24,32,8], [36,27,2],[38,32,2],[40,31,8], [48,29,6],[54,25,10] ] ],
             [ 1, [ [0,24,4],[4,29,4],[8,32,8], [16,31,12], [36,34,4],[40,31,8], [48,26,14] ] ],
             [ 0, [ [8,19,4],[12,20,4],[16,24,12], [40,20,4],[44,24,4],[48,25,16] ] ],
             [ 0, [ [0,31,6],[6,32,2],[8,31,4],[12,27,4], [16,29,12], [32,36,6],[38,34,2],[40,32,8], [48,37,8],[56,32,8] ] ],
             [ 1, [ [4,36,4],[8,32,8], [20,31,4],[24,27,8], [32,34,3],[35,31,3],[38,27,10], [48,23,6],[54,26,2],[56,31,8] ] ],
             [ 0, [ [48,25,16] ] ],
             [ 0, [ [0,24,3],[3,27,3],[6,31,10], [20,32,4],[24,29,8], [32,27,3],[35,32,3],[38,36,10], [52,32,4],[56,25,8] ] ],
             [ 1, [ [8,29,8], [16,27,2],[18,31,2],[20,36,12], [40,34,4],[44,39,4], [48,38,8],[56,35,8] ] ] ],
};
