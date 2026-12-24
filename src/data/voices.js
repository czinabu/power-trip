// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHO SOUNDS LIKE WHAT: the enemies, the bosses and the squad. Nobody ever says a word: they shout, chatter, grunt and roar.
   audio/throat.js writes a VOICE saying a LINE; audio/voices.js decides who opens their mouth, and when. A new foe model
   needs a line in VOICES (npm run sounds:check fails without one). A new named boss without one borrows its type's,
   pitched by its name. */

/* ---------- LINES: what there is to say, as a shape ----------
     n    how many syllables [lo, hi]      d   how long each is, s [lo, hi]      gap  between them
     ds   or exactly how long each one is  on  how they start (audio/throat.js ONSET)
     p    the pitch's path, times the voice's own    g   the loudness's path    bend  the pitch through each syllable
     v, to   the vowels it draws on, and what they slide into     up, down   how it comes on and lets go, s
     cut  the radio dies with them */
export const LINES = {
  spot:   { n: [2, 3], d: [0.1, 0.18], gap: 0.012, p: [1.1, 1.35, 1.55], g: [0.85, 1, 1] },                     // there! over there!
  chat:   { n: [3, 6], d: [0.06, 0.13], gap: 0.01, p: [1.05, 1, 0.94, 0.84], g: [0.95, 0.85, 0.6] },          // two of them, over the radio
  order:  { n: [2, 4], d: [0.13, 0.25], gap: 0.02, p: [1.35, 1.6, 1.25], g: [1, 1, 0.9], bright: 1.3 },        // shouted across a field
  panic:  { n: [3, 5], d: [0.08, 0.15], gap: 0.01, p: [1.75, 2, 1.65], bright: 1.4 },
  strike: { n: [1, 1], d: [0.12, 0.19], on: ['h', 'y', 'k'], v: 'ayx', p: [1.35, 1.55, 1.1], addRough: 0.1 },  // the breath behind a blow
  pain:   { n: [1, 1], d: [0.11, 0.2], on: ['', 'h', 'g'], v: 'xyar', p: [1.55, 1.2], addRough: 0.15 },
  yell:   { n: [1, 1], d: [0.55, 0.85], on: ['', 'w', 'y'], v: 'a', p: [1.5, 2, 1.25], down: 0.14, bright: 1.4 },   // thrown, or burning
  die:    { n: [1, 2], d: [0.2, 0.36], on: ['h', '', 'g'], v: 'axo', p: [1.5, 1.2, 0.8], down: 0.1, cut: true },
  roar:   { ds: [0.7], on: ['h', 'r'], v: 'x', to: 'a', p: [1.1, 1.7, 1.5, 1], up: 0.05, down: 0.22, addRough: 0.25, bright: 1.3 },
};

/* ---------- VOICES: a throat, and what it speaks through ----------
     f0     its own pitch, Hz        size   the head it comes out of (0.7 a giant's, 1 a man's, 1.17 a woman's, 1.3 a toy's)
     rough  0 clear … 1 a growl      breath how much air is in it        flutter  how fast a growl shakes, Hz
     bright how sharply it's voiced  tempo, sing (how far syllables stray from the tune), steps (notes to an octave: a machine's)
     v, on  the vowels and starts it favours
     fx     what's in the way (audio/throat.js FX): radio, box (a mask, a helm, a tin case), ring and crush (a machine), with (more
            throats at once), drive, swell, echo, and filters
     lines  its own way with a line, over LINES */
const RADIO = { drive: 2.4, radio: true };
/* the people under the helmets sound like people with them off (a look with its helmet on its belt: data/foe-looks.js) */
export const BARE = { drive: 1.3, lp: 7500 };
/* and a woman's build has a woman's voice */
export const FEM = { f0: 1.68, size: 1.16 };

export const VOICES = {
  // ── helmets: a radio, keyed and let go ──
  purge:     { f0: 102, rough: 0.2, bright: 3200, fx: { drive: 3, radio: { air: 0.07 } } },
  storm:     { f0: 124, rough: 0.08, bright: 3400, fx: RADIO },
  jet:       { f0: 134, rough: 0.1, bright: 3400, tempo: 1.12, fx: { drive: 2.6, radio: { air: 0.14, rush: 0.6 } } },            // the wind in its microphone
  riot:      { f0: 92, size: 0.94, rough: 0.2, tempo: 0.9, fx: { box: [[1.2, 0.45, 0.4]], ...RADIO } },                         // behind a shield
  grenadier: { f0: 112, size: 0.96, rough: 0.14, fx: RADIO },
  lancer:    { f0: 96, rough: 0.34, tempo: 0.94, bright: 3000, fx: { drive: 3, radio: { air: 0.06 } } },
  scout:     { f0: 118, breath: 0.4, bright: 2200, soft: 0.2, tempo: 0.95, fx: { drive: 1.8, radio: { air: 0.05, click: 0.3, rush: 0.25 } } },   // keeps its voice down
  // one man, thousands of times over: the squad, the turned company, their commanders
  clone:     { f0: 110, rough: 0.12, bright: 3400, fx: { drive: 1.9, mid: [1700, 1.2, 0.7], radio: { air: 0.03, click: 0.35, rush: 0.22 } } },
  commander: { f0: 106, rough: 0.24, bright: 3400, fx: { drive: 2.6, radio: { air: 0.05 } } },
  marshal:   { f0: 106, rough: 0.36, bright: 3500, fx: { drive: 3.4, radio: { air: 0.09, rush: 0.6 } } },
  // ── a Mandalorian's helm: closer and deeper than a trooper's, and no static ──
  mandalorian: { f0: 104, size: 0.97, rough: 0.16, fx: { box: [[0.95, 0.5, 0.5], [0.37, 0.4, 0.3]], drive: 1.8, hp: 170, lp: 3800, mid: [900, 1, 0.6] } },
  magistrate:  { f0: 88, size: 0.9, rough: 0.34, breath: 0.16, fx: { box: [[1.32, 0.55, 0.55], [0.51, 0.5, 0.35]], drive: 2.2, hp: 110, lp: 4600 } },
  // ── nothing in the way ──
  officer: { f0: 128, rough: 0.08, breath: 0.15, bright: 3800, fx: { ...BARE, mid: [1800, 1, 0.5] } },
  // a Sith's acolyte: more breath than voice, and what it does between blows is laugh
  acolyte: { f0: 112, rough: 0.24, breath: 0.34, bright: 3400, fx: BARE, lines: {
    spot: { n: [1, 1], d: [0.3, 0.42], on: ['h'], v: 'xr', p: [0.8, 0.95, 0.75], breath: 2.4, up: 0.06, down: 0.18 },
    chat: { n: [3, 5], d: [0.06, 0.09], gap: 0.07, on: ['h'], v: 'xe', p: [1.15, 1, 0.85], g: [1, 0.8, 0.5], bend: [1.05, 0.9] },
  } },
  // a brute: a growl with an animal's chest behind it
  heavy: { f0: 57, size: 0.72, rough: 0.85, breath: 0.35, flutter: 23, bright: 2600, v: 'xoa', on: ['', 'h', 'r', 'g'],
    fx: { with: [[0.71, 0.012, 0.5]], box: [[2.9, 0.4, 0.35]], drive: 1.8 }, lines: {
      spot:   { n: [1, 2], d: [0.3, 0.5], p: [0.95, 1.4, 1.1], up: 0.06, down: 0.14 },
      chat:   { n: [1, 2], d: [0.28, 0.55], p: [0.95, 1.05, 0.8], up: 0.08, down: 0.18 },
      order:  { n: [1, 2], d: [0.35, 0.6], p: [1, 1.5, 1.2], up: 0.05, down: 0.14 },
      strike: { n: [1, 1], d: [0.24, 0.34], on: ['h', 'r'], v: 'a', p: [1.1, 1.7, 1.3], down: 0.1 },
      pain:   { n: [1, 1], d: [0.16, 0.28], v: 'xo', p: [1.6, 1.1], down: 0.1 },
      die:    { ds: [0.75], on: ['h'], v: 'a', to: 'o', p: [1.5, 1.1, 0.55], down: 0.35 },
      roar:   { ds: [0.95], on: ['r'], v: 'x', to: 'a', p: [0.9, 1.7, 1.5, 0.85], up: 0.09, down: 0.3 },
    } },
  // ── droids ──
  // GOOFY: a tin throat that goes up and down in steps, and wails when it's thrown (the saboteurs, the escorts, the drill squad)
  b1: { f0: 196, size: 1.22, rough: 0.04, breath: 0.03, soft: 0.08, steps: 6, sing: 0.14, tempo: 1.2, bright: 4200,
    fx: { ring: [47, 0.28], crush: 6800, box: [[0.7, 0.6, 0.55]], mid: [1500, 1.4, 0.8], hp: 480, lp: 4600 }, lines: {
      spot:   { n: [2, 3], d: [0.09, 0.15], p: [1, 1.5, 1.26], bend: [1, 1.12] },
      chat:   { n: [3, 6], d: [0.06, 0.12], p: [1, 1.33, 0.9, 1.2, 0.8], bend: [1, 1] },
      strike: { n: [1, 2], d: [0.08, 0.12], p: [1.3, 1.7] },
      pain:   { n: [1, 2], d: [0.07, 0.12], on: ['', 'w'], v: 'aoe', p: [2, 1.5], bend: [1.2, 0.85] },
      panic:  { n: [4, 7], d: [0.05, 0.09], p: [1.9, 2.2, 1.7, 2.1], bend: [1, 1] },
      yell:   { ds: [0.95], on: ['w'], v: 'a', p: [1.5, 2.4, 1.3], down: 0.2, fx: { trem: [13, 0.55] } },
      die:    { ds: [0.12, 0.14, 0.5], on: ['w', 'w', 'w'], v: 'aou', p: [1.7, 1.4, 1, 0.3], bend: [1, 0.6], down: 0.2 },   // it runs down
      roar:   { n: [3, 4], d: [0.12, 0.2], p: [1.5, 2, 1.6], bright: 1.3 },
    } },
  // SLEEK: a magnaguard hums, slides, and says very little (and the hunter droid, VX-7)
  magna: { f0: 74, size: 0.92, rough: 0.16, soft: 0.1, breath: 0.02, sing: 0.03, tempo: 0.85, bright: 4600, v: 'uor', on: ['', 'm', 'w'],
    fx: { ring: [92, 0.5], box: [[4.2, 0.66, 0.6]], drive: 1.7, hp: 90, lp: 5600 }, lines: {
      spot:   { ds: [0.42], on: [''], v: 'u', to: 'e', p: [0.9, 1, 1.7], up: 0.05, down: 0.08 },
      chat:   { n: [1, 2], d: [0.18, 0.38], p: [1, 1.2, 0.8], up: 0.04, down: 0.09 },
      strike: { n: [1, 1], d: [0.13, 0.18], v: 'ue', p: [1.2, 2.2] },
      pain:   { n: [1, 1], d: [0.1, 0.16], v: 'er', p: [2.3, 1] },
      panic:  { n: [2, 3], d: [0.1, 0.16], p: [2, 2.4, 1.8] },
      yell:   { ds: [0.7], on: [''], v: 'o', to: 'e', p: [1.2, 2.6, 1.6], fx: { trem: [21, 0.6] } },
      die:    { ds: [0.95], on: [''], v: 'o', p: [1.3, 0.95, 0.22], down: 0.3 },
      roar:   { ds: [1], on: [''], v: 'u', to: 'a', p: [0.6, 1.9, 1.6, 1.2], up: 0.1, down: 0.25, fx: { trem: [18, 0.4] } },
    } },
};

/* ---------- BOSSES: each one's own voice, and the roar nobody else has ----------
   By name (a mission's own version of a name first: 'strike:THE WARDEN', data/saber-cast.js castId). `lines.roar` is what they open
   with, turn a phase on and come at you with; `lines.fall` the last one (without it, the roar, running down). `under`: what's felt
   beneath it, a falling note [Hz, to Hz, s, level] */
const KIAI = { ds: [0.24], on: ['h'], v: 'a', p: [1.35, 1.75, 1.2], bright: 1.3 };   // a Jedi doesn't roar: one sharp breath, let go with the blade
const ILSA = { f0: 214, size: 1.15, bright: 4200 };
export const BOSSES = {
  // a lord behind a cracked mask: his own voice, and one an octave under it that isn't his
  'DARTH VEXIS': { f0: 76, size: 0.84, rough: 0.5, breath: 0.3, flutter: 21, bright: 4200, fx: { with: [[0.5, 0, 0.7], [1.012, 0.018, 0.5]], box: [[2.3, 0.5, 0.45]], drive: 2.4 }, under: [74, 34, 0.9, 0.13],
    lines: { roar: { ds: [1.25], on: ['r'], v: 'o', to: 'a', p: [0.8, 1.6, 1.5, 1.05, 0.7], up: 0.1, down: 0.4, bright: 1.3 } } },
  // a warlord in beskar: two blasts, like a war horn, that the whole helm rings with
  'THE IRON MAGISTRATE': { f0: 98, size: 0.88, rough: 0.28, breath: 0.14, bright: 3800, fx: { with: [[1.5, 0.016, 0.45], [0.5, 0, 0.6]], box: [[1.32, 0.6, 0.6], [0.51, 0.5, 0.35]], drive: 2.3, mid: [640, 2, 0.8] }, under: [88, 44, 0.5, 0.1],
    lines: { roar: { ds: [0.24, 0.85], gap: 0.05, on: ['h', 'r'], v: 'o', to: 'a', p: [1, 1.42, 1.42, 1], bend: [1, 1], up: 0.03, down: 0.24 } } },
  // your batch-brother: the voice you know, shouting till the radio breaks up
  'THE MARSHAL': { f0: 110, rough: 0.4, breath: 0.2, bright: 3800, fx: { drive: 4.2, radio: { air: 0.12, click: 0.8, rush: 0.9 } }, under: [96, 60, 0.25, 0.07],
    lines: { roar: { ds: [0.15, 0.66], gap: 0.03, on: ['h', 'r'], v: 'a', p: [1.4, 2, 1.85, 1.2], down: 0.16, bright: 1.4 } } },
  // a thousand years dead: several throats, none of them breathing, coming up out of nothing
  'DARTH KHAREL': { f0: 54, size: 0.8, rough: 0.28, breath: 0.6, bright: 3000, fx: { with: [[1.5, 0.05, 0.7], [2.02, 0.11, 0.5], [2.98, 0.16, 0.3], [0.75, 0.03, 0.6]], swell: 0.5, trem: [5.5, 0.35], lp: 5600 }, under: [52, 30, 1.6, 0.12],
    lines: { roar: { ds: [1.55], on: ['h'], v: 'u', to: 'a', p: [0.9, 1, 1.12, 1.06], up: 0.3, down: 0.5 } } },
  // the biggest thing on two legs
  'THE WARBRINGER': { f0: 45, size: 0.64, rough: 1, breath: 0.4, flutter: 18, bright: 3000, fx: { with: [[0.66, 0.02, 0.6], [1.34, 0.05, 0.4]], box: [[3.4, 0.35, 0.3]], drive: 2.2 }, under: [62, 30, 0.7, 0.14],
    lines: { roar: { ds: [0.85, 0.16], gap: 0.09, on: ['r', 'h'], v: 'x', to: 'y', p: [0.95, 1.8, 1.5, 0.8], up: 0.08, down: 0.2 } } },

  // ILSA: the same throat three times over. Clear as a friend; a shriek behind the Inquisitor's mask; and raw, the mask gone, breaking at the top
  'ILSA VENN': { ...ILSA, rough: 0.04, breath: 0.14, fx: { lp: 8500 }, lines: { roar: KIAI } },
  'THE INQUISITOR': { ...ILSA, rough: 0.36, breath: 0.3, fx: { with: [[0.5, 0, 0.35]], box: [[0.9, 0.55, 0.5]], drive: 2.6 },
    lines: { roar: { ds: [0.9], on: ['h'], v: 'e', to: 'a', p: [1, 2.1, 1.95, 1.1], up: 0.05, down: 0.22, bright: 1.3 } } },
  'THE SEVENTH BLADE': { ...ILSA, rough: 0.5, breath: 0.34, fx: { drive: 1.5 },
    lines: { roar: { ds: [0.95], on: ['h'], v: 'a', p: [1.1, 2.3, 1.55, 2.05, 1], up: 0.04, down: 0.26, bright: 1.4 } } },
  // cold: a long breath drawn between the teeth, then one low, level note
  'THE GRAND INQUISITOR': { f0: 84, size: 0.9, rough: 0.12, breath: 0.6, bright: 3000, fx: { with: [[0.5, 0.01, 0.45]], box: [[1.6, 0.6, 0.5]], drive: 1.7 }, under: [70, 40, 0.8, 0.08],
    lines: { roar: { ds: [0.2, 1], gap: 0.06, on: ['s', 'h'], v: 'x', to: 'o', p: [1, 1.12, 1.1, 0.85], g: [0.5, 1], up: 0.12, down: 0.4, breath: 1.6 } } },
  // a jailer who shouts all day
  'THE WARDEN': { f0: 80, size: 0.86, rough: 0.78, breath: 0.3, bright: 3400, fx: { drive: 2.2 },
    lines: { roar: { ds: [0.18, 0.55], gap: 0.05, on: ['g', 'r'], v: 'ax', p: [1.35, 1.8, 1.6, 0.9], down: 0.18 } } },
  // the horned hunter who has the name on Exegol: a snarl through the teeth
  'strike:THE WARDEN': { f0: 126, size: 1.02, rough: 0.66, breath: 0.36, flutter: 31, bright: 4200, fx: { drive: 2.4, mid: [2400, 1.2, 0.8] },
    lines: { roar: { ds: [0.75], on: ['g'], v: 'y', to: 'e', p: [0.9, 1.35, 1.7, 1.1], up: 0.04, down: 0.2 } } },
  // the Hollow Choir's own: it sings, two notes that shouldn't be heard together
  'THE CANTOR': { f0: 132, size: 0.98, rough: 0.03, breath: 0.14, sing: 0, bright: 3000, fx: { with: [[1.414, 0, 0.8], [0.5, 0, 0.5], [2, 0.03, 0.3]], lp: 5400, echo: [[0.11, 0.35]] },
    lines: { roar: { ds: [1.5], on: [''], v: 'a', to: 'o', p: [1, 1, 1.06, 1.06], bend: [1, 1], up: 0.22, down: 0.5, addRough: 0 } } },
  // your own shadow: everything it says comes back a beat later
  'THE ECHO': { f0: 112, rough: 0.16, breath: 0.34, fx: { with: [[0.944, 0.012, 0.7]], hp: 140, lp: 6500, echo: [[0.13, 0.7], [0.26, 0.5], [0.39, 0.3]] },
    lines: { roar: { ds: [0.5], on: ['h'], v: 'a', p: [1.2, 1.75, 1.3], down: 0.14 } } },
  // the hunter droid that takes Rook: a magnaguard's hum with an edge on it
  'VX-7': { like: 'magna', f0: 92, rough: 0.05, fx: { ring: [146, 0.6], box: [[2.7, 0.66, 0.6]], drive: 2, hp: 130, lp: 6500 },
    lines: { roar: { ds: [0.8], on: [''], v: 'e', to: 'o', p: [2.4, 1.3, 0.7], down: 0.2, fx: { trem: [29, 0.5] } } } },
  // the Jedi who test you, and the ones who fight beside you
  'THE WALL':    { f0: 92, size: 0.92, rough: 0.14, fx: { lp: 8000 }, lines: { roar: { ...KIAI, ds: [0.34] } } },
  'SERA QUILL':  { f0: 206, size: 1.17, rough: 0.06, fx: { lp: 8500 }, lines: { roar: { ...KIAI, ds: [0.18] } } },
  'THE ACROBAT': { f0: 206, size: 1.17, rough: 0.06, fx: { lp: 8500 }, lines: { roar: { ...KIAI, ds: [0.18] } } },
  'THE KNIGHT':  { f0: 176, size: 1.1, rough: 0.2, fx: { lp: 8000 }, lines: { roar: { ...KIAI, ds: [0.28] } } },
  'MASTER VAEL': { f0: 104, size: 0.96, rough: 0.22, breath: 0.22, fx: { lp: 8000 }, lines: { roar: KIAI } },
  'MASTER IRO':  { f0: 116, rough: 0.1, fx: { lp: 8000 }, lines: { roar: KIAI } },
};

/* ---------- putting one together (audio/voices.js, tools/sound-check.mjs) ---------- */
/* a rank-and-file voice, by the body it wears, a woman's build, and its helmet off */
export function bodyVoice(model, fem, bare){
  const M = VOICES[model];
  return { ...M, ...(fem ? { f0: M.f0 * FEM.f0, size: (M.size || 1) * FEM.size } : {}), ...(bare && M.fx.radio ? { fx: BARE } : {}) };
}
export const bossVoice = name => { const b = BOSSES[name], base = VOICES[b.like] || {}; return { ...base, ...b, lines: { ...base.lines, ...b.lines } }; };
/* a voice's own way with a line, over the shared one. fall: its own last roar, or its roar running down */
export function lineOf(V, k){
  const mine = V.lines || {}, own = mine[k] || (k === 'fall' && mine.roar), L = { ...LINES[k === 'fall' ? 'roar' : k], ...own };
  if (own && own.n) delete L.ds;
  if (k !== 'fall' || mine.fall) return L;
  const p = [].concat(L.p), top = Math.max(...p), ds = L.ds ? [...L.ds] : [0.8];
  ds[ds.length - 1] *= 1.4;
  return { ...L, ds, p: [p[0] * 1.1, top, top * 0.75, top * 0.5, top * 0.32], down: 0.6 };
}
