// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SCORE, as data: every tune, chord and rhythm the game plays, which place plays which, and how the phrases are
// ordered. audio/music.js performs it. All of it is original to this game. After an edit: `npm run score:check`
// (a held note that isn't in its chord, a phrase that overruns, a layout with no music).

const R = -1;   // a rest in a pattern

/* PALETTES. Pitches are semitones above `root` (a MIDI note). Each loop is 4 bars of 16 steps.
     prog   per bar: bass note + chord voicing          lead   [step, semitone, length in steps]
     bass   per step: 0 rest, 1 root, 2 octave, 5 fifth  arp    per step: chord-tone index (3 = top octave), R rest
     b      a second section, its own prog and lead: the tune's answer (FORMS says when it plays)
     arpv   the ostinato's instrument (harp, oud, pizz; the short strings if left out)
     pulse  a synth sequence running under the fight, 0..1: machinery
     kit    which drums; kick/snare/hat list the steps they hit on
   The menu palette only sets the key, tempo and drums: the title screen plays the picked hero's THEME. */
// what a hub's palette needs besides its key: a soft bed (its tune is the hero's theme)
const HOME = { prog: [0, 1, 2, 3].map(() => ({ bass: 0, chord: [12,16,19] })), lead: [], bass: [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
  arp: [0,R,1,R, 2,R,3,R, 2,R,1,R, R,R,R,R], kick: [0], snare: [], hat: [] };

export const PALETTES = {
  // the menu: A minor
  menu: { root: 33, bpm: 84, pad: 'saw', calm: 'flute', big: 'brass', kit: 'rock',
    prog: [ { bass: 0, chord: [24,27,31] }, { bass: -4, chord: [24,27,32] }, { bass: 3, chord: [27,31,34] }, { bass: -2, chord: [26,29,34] } ],
    lead: [ [0,36,6],[8,34,4],[12,31,4], [16,32,8],[26,36,5], [32,39,6],[40,38,4],[44,34,4], [48,38,8],[57,36,6] ],
    bass: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    arp:  [0,R,1,R, 2,R,1,R, 0,R,1,R, 2,R,1,R],
    kick: [0,8], snare: [4,12], hat: [1,3,5,7,9,11,13,15] },

  // JEDHA: D dorian, Dm · C · G · Am — a plucked, dusty pilgrim's theme over frame drums
  temple: {
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,34,4],[4,31,2],[6,29,2],[8,31,4],[12,34,4], [16,38,6],[22,36,2],[24,34,8], [32,33,4],[36,36,4],[40,41,6],[46,38,2], [48,36,12] ] },
    root: 38, bpm: 100, pad: 'saw', calm: 'pluck', big: 'brass', kit: 'frame',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 7, chord: [10,14,19] } ],
    lead: [ [0,31,3],[3,33,1],[4,34,2],[6,36,6],[12,34,2],[14,31,2],
            [16,29,4],[20,26,2],[22,29,2],[24,34,6],[30,33,2],
            [32,33,3],[35,31,1],[36,29,4],[40,36,4],[44,33,4],
            [48,34,4],[52,33,2],[54,31,6],[60,26,4] ],
    bass: [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,5,0],
    arp:  [0,1,2,1, 3,2,1,2, 0,1,2,1, 3,2,1,R],
    kick: [0,6,10], snare: [4,12], hat: [2,3,7,11,14,15] },

  // MUSTAFAR: C phrygian, Cm · D♭ · Cm · B♭m — a driving forge rhythm, taiko and anvils
  foundry: {
    b: { prog: [ { bass: -4, chord: [8,12,15] }, { bass: -2, chord: [10,13,17] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] } ],
      lead: [ [0,32,4],[4,31,2],[6,32,2],[8,36,8], [16,34,4],[20,37,4],[24,34,8], [32,31,3],[35,32,1],[36,31,4],[40,27,4],[44,24,4], [48,25,6],[54,29,2],[56,32,8] ] },
    root: 36, bpm: 126, pad: 'saw', calm: 'pluck', big: 'brass', kit: 'taiko',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,13,17] } ],
    lead: [ [0,31,2],[2,32,2],[4,31,4],[8,27,2],[10,29,2],[12,31,4],
            [16,32,4],[20,29,4],[24,25,6],[30,27,2],
            [32,36,4],[36,34,2],[38,32,2],[40,31,6],[46,32,2],
            [48,29,4],[52,25,4],[56,27,4],[60,24,4] ],
    bass: [1,0,1,0, 2,0,1,0, 1,0,1,0, 2,0,5,0],
    arp:  [0,R,0,1, 0,R,0,2, 0,R,0,1, 0,2,1,0],
    kick: [0,3,8,10], snare: [4,12], hat: [2,6,10,14] },

  // EXEGOL: B♭ minor (harmonic), B♭m · G♭ · E♭m · F — a slow Sith choir, a tolling bell, half-time drums
  plains: {
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: -5, chord: [11,14,19] } ],
      lead: [ [0,29,8],[8,32,8], [16,31,12],[28,27,4], [32,32,6],[38,31,2],[40,27,8], [48,26,8],[56,35,8] ] },
    root: 34, bpm: 104, pad: 'choir', calm: 'choir', big: 'brass', kit: 'toll',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: 5, chord: [12,17,20] }, { bass: -5, chord: [11,14,19] } ],
    lead: [ [0,31,8],[8,32,4],[12,31,4], [16,27,8],[24,29,4],[28,31,4], [32,32,6],[38,31,2],[40,29,8], [48,35,8],[56,26,4],[60,31,4] ],
    bass: [1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0],
    arp:  [0,R,R,1, R,R,2,R, 0,R,R,1, R,R,3,R],
    kick: [0,10], snare: [8], hat: [2,6,10,14] },

  // THE HIDDEN REFUGE (and any world without a palette of its own): B minor, Bm · G · D · A — a war march at dusk,
  // timpani and a military snare
  refuge: {
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [14,17,22] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,6],[6,31,2],[8,27,8], [16,34,6],[22,32,2],[24,29,8], [32,31,4],[36,36,6],[42,34,2],[44,31,4], [48,35,10],[58,31,6] ] },
    root: 35, bpm: 112, pad: 'saw', calm: 'flute', big: 'brass', kit: 'war',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 3, chord: [15,19,22] }, { bass: -2, chord: [14,17,22] } ],
    lead: [ [0,27,4],[4,26,2],[6,24,2],[8,31,6],[14,29,2],
            [16,27,6],[22,26,2],[24,24,4],[28,20,4],
            [32,22,4],[36,27,4],[40,31,4],[44,34,4],
            [48,32,6],[54,31,2],[56,29,8] ],
    bass: [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,2,0],
    arp:  [0,1,2,1, 3,1,2,1, 0,1,2,1, 3,2,1,R],
    kick: [0,7,8], snare: [4,12], hat: [2,6,10,14] },

  // THE ICE (Hoth, the war camp): A minor, Am · F · Em · G — a thin flute over wide open strings, a cold march
  ice: { root: 33, bpm: 108, pad: 'saw', calm: 'flute', big: 'brass', kit: 'war',
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,36,4],[4,32,4],[8,29,8], [16,31,8],[24,27,8], [32,32,8],[40,36,4],[44,39,4], [48,38,8],[56,35,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: -5, chord: [10,14,19] }, { bass: -2, chord: [14,17,22] } ],
    lead: [ [0,31,6],[6,27,2],[8,36,8], [16,32,4],[20,27,4],[24,36,8], [32,34,6],[38,31,2],[40,26,8], [48,29,4],[52,34,4],[56,38,8] ],
    bass: [1,0,0,0, 1,0,0,1, 1,0,0,0, 1,0,5,0],
    arp:  [0,R,2,R, 1,R,2,R, 3,R,2,R, 1,R,2,R],
    kick: [0,6,8], snare: [4,12], hat: [2,6,10,14] },

  // STORM AND STEEL (Kamino, the yards, the barge, the prison moon): C minor, Cm · Gm · A♭ · Fm — a cello in the rain
  sea: { root: 36, bpm: 96, pad: 'saw', calm: 'cello', big: 'brass', kit: 'toll', pulse: 0.5,
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,34,8],[8,39,8], [16,38,6],[22,36,2],[24,34,8], [32,31,4],[36,36,8],[44,27,4], [48,26,8],[56,35,8] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -5, chord: [10,14,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] } ],
    lead: [ [0,24,6],[6,27,2],[8,31,8], [16,34,8],[24,31,4],[28,26,4], [32,27,6],[38,32,2],[40,36,8], [48,32,4],[52,29,4],[56,24,8] ],
    bass: [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,5,0],
    arp:  [0,R,1,2, R,1,R,2, 0,R,1,3, R,2,R,1],
    kick: [0,7,10], snare: [8], hat: [2,6,10,14] },

  // ABOARD SHIP (the frigate, the warship, Imperial yards): D minor, Dm · B♭ · Gm · A — machinery, a synth pulse in the walls
  ship: { root: 38, bpm: 118, pad: 'saw', calm: 'horn', big: 'brass', kit: 'war', pulse: 1,
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,27,4],[4,32,4],[8,36,8], [16,34,6],[22,31,2],[24,27,8], [32,29,4],[36,34,4],[40,38,8], [48,36,12],[60,31,4] ] },
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,31,3],[3,31,1],[4,27,4],[8,24,8], [16,32,4],[20,27,4],[24,36,8], [32,29,3],[35,32,1],[36,36,4],[40,32,8], [48,31,6],[54,26,2],[56,35,8] ],
    bass: [1,0,1,0, 1,0,0,1, 1,0,1,0, 1,0,0,5],
    arp:  [0,R,0,R, 1,R,0,R, 2,R,0,R, 1,R,0,R],
    kick: [0,8,11], snare: [4,12], hat: [2,6,10,14] },

  // THE FRONTIER (Salt Hollow, the Grass Sea, the canyon, Jakku): E mixolydian, E · D · A · E — a reed and a guitar under a big sky
  wild: { root: 40, bpm: 106, pad: 'saw', calm: 'reed', big: 'brass', kit: 'frame', arpv: 'oud',
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: -2, chord: [10,14,17] }, { bass: 7, chord: [14,19,22] } ],
      lead: [ [0,33,4],[4,31,2],[6,28,2],[8,24,8], [16,29,4],[20,33,4],[24,36,8], [32,34,6],[38,33,2],[40,29,8], [48,31,8],[56,26,8] ] },
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,19,2],[2,24,2],[4,26,2],[6,28,6],[12,31,4], [16,29,6],[22,28,2],[24,26,8], [32,24,2],[34,26,2],[36,29,4],[40,33,8], [48,31,6],[54,28,2],[56,24,8] ],
    bass: [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,5,0],
    arp:  [0,R,1,2, R,1,3,R, 0,R,1,2, R,3,2,R],
    kick: [0,6,8], snare: [4,12], hat: [2,3,7,11,14,15] },

  /* THE HOMES: the three hubs. `home`: no fight to score, so the resident hero's theme plays softly in this key and
     tempo, a phrase at a time with long rests between (FORMS.home), on instruments of the place's own */
  tython:  { root: 36, bpm: 72, pad: 'saw', calm: 'flute', big: 'brass', kit: 'frame', arpv: 'harp', home: 'jedi', calmv: ['flute', 'horn'], ...HOME },
  covert:  { root: 33, bpm: 76, pad: 'saw', calm: 'rec', big: 'brass', kit: 'taiko', arpv: 'oud', home: 'mando', calmv: ['rec', 'cello'], ...HOME },
  citadel: { root: 34, bpm: 80, pad: 'saw', calm: 'horn', big: 'brass', kit: 'war', arpv: 'pizz', home: 'trooper', calmv: ['horn', 'reed'], ...HOME },
};

/* HERO THEMES — original melodies, one per hero, played in whatever key the world is in. The Jedi's is a horn call
   over I · ♭VI · ♭VII · I; the Mandalorian's starts minor, i · ♭VI · ♭VII, and only lands major on its last bar.
   Same layout as a palette's prog and lead; `calm` is the instrument it gets when it's played softly. */
export const THEMES = {
  jedi: {
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: 2, chord: [14,17,21] }, { bass: 7, chord: [14,19,23] } ],
      lead: [ [0,28,6],[6,31,2],[8,33,6],[14,31,2], [16,29,4],[20,33,4],[24,36,6],[30,33,2], [32,33,4],[36,35,2],[38,36,2],[40,38,6],[46,36,2], [48,35,8],[56,31,4],[60,35,4] ] },
    calm: 'horn',
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: -4, chord: [8,12,15] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,24,4],[4,31,2],[6,29,1],[7,31,1],[8,36,6],[14,34,2],
            [16,32,6],[22,31,2],[24,29,4],[28,27,4],
            [32,26,2],[34,29,2],[36,34,8],[44,31,4],
            [48,36,10],[58,31,2],[60,28,4] ] },
  mando: {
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
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: 2, chord: [14,17,21] }, { bass: 7, chord: [14,19,23] } ],
      lead: [ [0,28,3],[3,28,1],[4,33,4],[8,28,4],[12,24,4], [16,29,6],[22,28,2],[24,33,8], [32,26,3],[35,26,1],[36,29,4],[40,33,6],[46,31,2], [48,31,6],[54,26,2],[56,23,4],[60,26,4] ] },
    calm: 'bugle',
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: 5, chord: [12,17,21] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,16,19] } ],
    lead: [ [0,19,2],[2,19,1],[3,19,1],[4,24,4],[8,26,2],[10,28,2],[12,26,4],
            [16,29,6],[22,28,2],[24,26,4],[28,24,4],
            [32,22,2],[34,22,1],[35,22,1],[36,26,4],[40,24,2],[42,22,2],[44,21,4],
            [48,24,8],[56,19,2],[58,24,6] ] },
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
  vexis: { calm: 'choir', big: 'sith', choir: true,
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,24,6],[6,23,2],[8,24,4],[12,30,4], [16,27,8],[24,26,4],[28,24,4],
            [32,29,6],[38,27,2],[40,26,8], [48,23,8],[56,24,8] ] },
  magistrate: { calm: 'lowhorn', big: 'forge',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,19] } ],
    lead: [ [0,24,2],[2,24,2],[4,24,2],[6,25,6],[12,24,4], [16,20,4],[20,24,2],[22,27,2],[24,25,8],
            [32,24,2],[34,24,2],[36,24,2],[38,27,4],[42,25,2],[44,24,4], [48,22,4],[52,20,4],[56,24,8] ] },
  marshal: { calm: 'horn', big: 'drill',
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [14,19,22] }, { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,31,3],[3,31,1],[4,32,4],[8,31,3],[11,29,1],[12,27,4], [16,26,6],[22,27,2],[24,24,8],
            [32,31,3],[35,31,1],[36,32,4],[40,34,4],[44,32,4], [48,31,6],[54,26,2],[56,24,8] ] },
  kharel: { calm: 'monks', big: 'crypt', choir: true, bell: true,
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: -4, chord: [12,15,20] }, { bass: 6, chord: [13,18,22] } ],
    lead: [ [0,24,6],[6,25,2],[8,27,4],[12,24,4], [16,29,6],[22,27,2],[24,25,8],
            [32,27,6],[38,25,2],[40,24,8], [48,22,4],[52,25,4],[56,30,8] ] },
  rival: { calm: 'cello', big: 'brass',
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
// the tense section: i · ♭II · i° · vii°, no melody (the brass alarms and the tremolo carry it)
export const TENSE = [ { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,18] }, { bass: -1, chord: [11,14,17] } ];

/* TUNES: music for a KIND of moment, wherever it happens. It keeps the place's key and brings everything else: its own
   tempo (bpm), chords, melody and answer (b), rhythm and drums. Same layout as a palette, and:
     acc   the steps the low brass and the drums lean on: where the weight falls against the beat
     vol   its weight in the mix, against the place's own tune
     ost   its string ostinato (CUES.ost)      big   its melody's voice once it's loud (audio/music.js BIG)
     run     a chase, on foot or on a speeder: 3-3-4-2-4, so it always seems to be falling forward
     hunt    a bounty target found: a lone low recorder over a plucked bass and a synth pulse
     giant   a walker: two steps to the bar, and a tune that can only move as fast as it does
     beasts  only animals in the fight: drums and a howl, no harmony to speak of
     stand   survival: one stubborn climb that starts again from the bottom, fuller with every wave */
export const TUNES = {
  run: { bpm: 138, vol: 0.76, kit: 'war', calm: 'horn', ost: 'drive', pulse: 0.6, acc: [0, 3, 6, 10, 12],
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,31,2],[2,34,1],[3,36,3],[6,36,2],[8,34,2],[10,31,2],[12,27,4], [16,31,2],[18,34,1],[19,36,3],[22,39,2],[24,38,2],[26,36,2],[28,34,4],
            [32,36,3],[35,39,3],[38,36,2],[40,32,8], [48,34,3],[51,38,3],[54,41,2],[56,38,4],[60,34,4] ],
    b: { prog: [ { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,29,2],[2,32,2],[4,36,4],[8,32,4],[12,29,4], [16,27,2],[18,31,2],[20,36,6],[26,34,2],[28,31,4],
              [32,37,3],[35,36,1],[36,32,4],[40,29,8], [48,31,3],[51,35,3],[54,38,2],[56,43,8] ] },
    bass: [1,0,0,1, 0,0,1,0, 0,0,1,0, 1,0,5,0], arp: [0,R,1,R, 2,R,1,R, 3,R,2,R, 1,R,2,R],
    kick: [0,3,6,10,12], snare: [4,12], hat: [0,2,4,6,8,10,12,14] },
  hunt: { bpm: 96, kit: 'frame', calm: 'rec', arpv: 'oud', pulse: 0.8, acc: [],
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,21] }, { bass: 0, chord: [12,15,19] } ],
    lead: [ [0,31,6],[6,30,1],[7,31,1],[8,27,8], [16,29,6],[22,26,2],[24,22,8], [32,24,3],[35,26,1],[36,29,4],[40,33,8], [48,31,4],[52,27,4],[56,24,8] ],
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] }, { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,8],[8,27,8], [16,34,8],[24,29,8], [32,36,6],[38,34,2],[40,31,8], [48,35,10],[58,38,6] ] },
    bass: [1,0,0,1, 0,0,1,0, 0,0,1,0, 5,0,0,0], arp: [0,R,R,1, R,R,2,R, 0,R,R,3, R,2,R,1],
    kick: [0,3,10], snare: [4,12], hat: [2,6,7,10,14,15] },
  giant: { bpm: 76, vol: 1.3, kit: 'taiko', calm: 'lowhorn', ost: 'march', big: 'forge', acc: [0, 8],
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,18] } ],
    lead: [ [0,24,8],[8,27,4],[12,26,4], [16,24,8],[24,19,8], [32,25,8],[40,29,8], [48,30,8],[56,27,8] ],
    b: { prog: [ { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] }, { bass: 1, chord: [13,17,20] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,32,8],[8,27,8], [16,29,8],[24,32,8], [32,37,12],[44,36,4], [48,35,16] ] },
    bass: [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0], arp: [0,R,R,R, 1,R,R,R, 2,R,R,R, 1,R,R,R],
    kick: [0,8], snare: [4,12], hat: [] },
  beasts: { bpm: 120, kit: 'frame', calm: 'lowhorn', big: 'howl', acc: [0, 6, 11],
    prog: [ { bass: 0, chord: [12,15,18] }, { bass: 0, chord: [12,15,18] }, { bass: 6, chord: [13,18,22] }, { bass: 1, chord: [13,17,20] } ],
    lead: [ [0,24,2],[2,30,10], [32,30,2],[34,37,10], [56,29,2],[58,25,6] ],
    bass: [1,0,0,1, 0,0,1,0, 0,0,0,1, 0,0,0,0], arp: Array(16).fill(R),
    kick: [0,3,4,6,8,11,12,14], snare: [], hat: [1,2,5,7,9,10,13,15] },
  stand: { bpm: 116, kit: 'war', calm: 'horn', ost: 'gallop', acc: [],
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: -4, chord: [12,15,20] }, { bass: -2, chord: [10,14,17] } ],
    lead: [ [0,24,6],[6,26,2],[8,27,8], [16,29,6],[22,27,2],[24,26,8], [32,27,6],[38,29,2],[40,32,8], [48,34,10],[58,31,2],[60,29,4] ],
    b: { prog: [ { bass: 0, chord: [12,15,19] }, { bass: 7, chord: [11,14,19] }, { bass: -4, chord: [12,15,20] }, { bass: 5, chord: [12,17,20] } ],
      lead: [ [0,36,6],[6,34,2],[8,31,8], [16,35,6],[22,38,2],[24,31,8], [32,39,6],[38,36,2],[40,32,8], [48,29,4],[52,32,4],[56,36,8] ] },
    bass: [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,5,0], arp: [0,R,1,R, 2,R,3,R, 2,R,1,R, 0,R,1,R],
    kick: [0,3,6,8,11,14], snare: [4,12], hat: [2,6,10,14] },
};

/* SNEAKING: an infiltration nobody has noticed. A clock, a held note, and now and then a few notes on a reed, all from one
   scale of alternating whole and half steps, which has no home: nothing in it can sound finished, and anything laid over it
   fits. How close they are to seeing you (the alarm meter) brings in the rest: audio/music.js sneakStep. A phrase each */
export const SNEAK = {
  bass: [0, 0, 3, 1],
  leads: [ [ [8,24,4],[12,25,2],[14,27,2],[16,28,8] ], [], [ [40,31,4],[44,30,4],[48,27,10] ], [ [20,22,3],[24,21,8] ], [] ],
  clock: [[36,37],[39,36]],   // the pizzicato clock: its two notes, by half phrase
};

/* THE OPEN ZONES, district by district: who carries the place's tune there while you walk (an instrument of audio/music.js
   INSTR). A district with no line here keeps the zone's own */
export const DISTRICTS = {
  jedha: { gate: 'pluck', silent: 'flute', cistern: 'cello', square: 'reed', bazaar: 'pluck', garrison: 'lowhorn', workings: 'rec', temple: 'choir', shrines: 'flute' },
  ruins: { threshold: 'horn', barrows: 'rec', mere: 'cello', avenue: 'reed', cloister: 'monks', bastion: 'lowhorn', scar: 'cello', tomb: 'monks', masks: 'flute' },
};

/* CUES — how a story-mission objective steers the score. game/mission.js calls MUSIC.setCue(name, drive) every frame
   with drive = { urgency: 0..1, how close the objective is to done · danger: it's going wrong · focus: the hero is on
   the task right now }. A name with no entry here plays as `battle`.
     floor / ceil   the intensity range the objective holds the score in (a hold never drops to lull music between
                    pulses; a sabotage never gets louder than the slicing)
     ost            the string ostinato: arp (the world's own) · gallop (3-3-2 low strings) · drive (straight 16ths)
                    · tick (a clock, twice as fast while focused)
     lift           at this urgency the hero's theme takes over (the final push); danger still wins over it
     choir          a choir over the strings throughout
     riser          while focused, a swell that climbs over each bar
     tune           the music of its own it plays instead of the place's (TUNES)
     bpm            tempo multiplier · dangerBpm  the multiplier while it's going wrong */
export const CUES = {
  regroup:    { floor: 0.2, ceil: 0.42 },   // between objectives: the fight catches its breath
  calm:       { floor: 0.08, ceil: 0.24 },  // the calm after a chapter's last fight (game/aftermath.js): the walk back
  battle:     { floor: 0.5, lift: 0.85 },
  defend:     { floor: 0.55, ost: 'gallop', lift: 0.8 },
  infiltrate: { floor: 0.36, ceil: 0.8, ost: 'tick', riser: true },
  sneak:      { floor: 0.3, ceil: 0.5 },    // not seen yet (SNEAK); the alarm turns it into `infiltrate`, going wrong
  walker:     { floor: 0.62, tune: 'giant', lift: 0.95 },
  duel:       { floor: 0.72, ost: 'drive', choir: true, lift: 0.75, dangerBpm: 1.08 },
  chase:      { floor: 0.62, tune: 'run', lift: 0.95 },
};

/* WHERE EACH PLACE'S MUSIC COMES FROM: a level's layout → its palette. A layout with no line here plays its world's
   `sound` (data/worlds.js), as the ambience does. */
export const PLACES = {
  temple: 'temple', archive: 'temple', archiveRoute: 'temple', dojo: 'temple', hall: 'temple', pursuit: 'temple', zoJedha: 'temple', zoRuins: 'temple',
  plains: 'plains', sith: 'plains', sithGate: 'plains', approach: 'plains', jedhaNight: 'plains',
  foundry: 'foundry', forge: 'foundry', chipworks: 'foundry', meltworks: 'foundry', ironroad: 'foundry', citadel: 'foundry',
  refuge: 'refuge', throne: 'refuge', covert: 'refuge',
  hangar: 'ice', icefront: 'ice', warcamp: 'ice', frozen: 'ice',
  kamino: 'sea', barge: 'sea', pens: 'sea', relay: 'sea', jungle: 'sea',
  frigate: 'ship', destroyer: 'ship', shipyard: 'ship', garrison: 'ship', prison: 'ship',
  crashnight: 'covert', saltflats: 'wild', outpost: 'wild', canyon: 'wild', graveyard: 'wild', grassland: 'wild', run: 'wild', holdfast: 'wild',
  tyHall: 'tython', tyCouncil: 'tython', tyLanding: 'tython', tyTraining: 'tython', tyArchive: 'tython', tyTrophy: 'tython', tyForge: 'tython', shJedi: 'tython',
  mfForge: 'covert', mfClan: 'covert', mfPit: 'covert', mfVault: 'covert', mfHangar: 'covert', shMando: 'covert',
  kmDeck: 'citadel', kmWar: 'citadel', kmRange: 'citadel', kmHalls: 'citadel', kmArmory: 'citadel', shTrooper: 'citadel',
};

/* FORM: what each four-bar phrase plays, in order, then round again, so a fight is 32 bars before it repeats.
     part  a: the tune · b: its answer · r: the tune rests, and the rhythm carries on alone
     k     how full the phrase is (scales the intensity)      up  the violins take the tune an octave up
   `home` and `roam` are the quiet ones: a phrase, then real silence. `half`: only the tune's first or second half. */
export const FORMS = {
  fight:   [ { part: 'a' }, { part: 'a', up: 1 }, { part: 'b' }, { part: 'r', k: 0.88 }, { part: 'a' }, { part: 'b', up: 1 }, { part: 'a', up: 1 }, { part: 'r', k: 0.8 } ],
  hero:    [ { part: 'a' }, { part: 'b' }, { part: 'a', up: 1 }, { part: 'b', up: 1 } ],
  title:   [ { part: 'a', k: 0.6 }, { part: 'b', k: 0.78 }, { part: 'a', up: 1 }, { part: 'b' }, { part: 'a', up: 1 }, { part: 'r', k: 0.6 }, { part: 'b', k: 0.85 }, { part: 'a' } ],
  villain: [ { part: 'a' }, { part: 'a' }, { part: 'r', k: 0.95 }, { part: 'a' } ],
  film:    [ { part: 'a' }, { part: 'b' } ],
  light:   [ { part: 'a' }, { part: 'r' }, { part: 'b' }, { part: 'r' } ],
  last:    [ { part: 'a', half: 1 }, { part: 'a', half: 2 } ],
  trail:   [ { part: 'a', half: 1 }, { part: 's' }, { part: 'a', half: 2 }, { part: 's' }, { part: 'b', half: 1 }, { part: 's' } ],
  home:    [ { part: 'a', half: 1 }, { part: 's' }, { part: 'a', half: 2 }, { part: 's' }, { part: 'b', half: 1, v: 1 }, { part: 's' }, { part: 's' } ],
  roam:    [ { part: 'a', half: 1 }, { part: 's' }, { part: 'a', half: 2 }, { part: 's' }, { part: 's' }, { part: 'b', half: 1 }, { part: 's' }, { part: 'b', half: 2 }, { part: 's' }, { part: 's' } ],
};

/* THE DUEL: one blade against one blade. Room to hear them: a solo cello, a held tremolo, one drum. Four phrases, then
   round again; once the foe is worn down the short strings come in under it, and at the last the hero's own theme. */
export const DUEL = {
  prog: [ { bass: 0, chord: [12,15,19] }, { bass: 0, chord: [12,17,20] }, { bass: -4, chord: [12,15,20] }, { bass: 1, chord: [13,17,20] } ],
  leads: [ [ [4,24,2],[6,27,2],[8,26,8], [20,24,2],[22,29,2],[24,32,8], [36,27,2],[38,32,2],[40,31,8], [48,29,6],[54,25,10] ],
           [ [8,19,4],[12,20,4],[16,24,12], [40,20,4],[44,24,4],[48,25,16] ],
           [ [0,31,6],[6,32,2],[8,31,4],[12,27,4], [16,29,12], [32,36,6],[38,34,2],[40,32,8], [48,37,8],[56,32,8] ],
           [ [48,25,16] ] ],
  drum: [0, 10], drumLate: [0, 6, 10, 14],
};
