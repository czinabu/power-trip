// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW THE SCORE FEELS, part by part: the feeling each place, each kind of moment and each scene should give, and the
// orchestra that gives it. data/score.js has the tunes; audio/arranger.js reads this to orchestrate them, like a film: the
// strings, horns, woodwinds and choir carry everything, and a drum is only ever punctuation.
//
//   feel    the feeling it is after, in words. Change this first, then make the rest true to it
//   tune    who has the melody: [quiet, in a fight, at its height] (arranger.js VOICES)
//   under   who has the second line, the long notes moving inside the harmony (null: nobody)
//   moves   what keeps it going: [quiet, in a fight, at its height]
//             none · harp (rippling chords) · roll (low strings in rolling threes) · wave (sixteenths rising and falling)
//             surge (low strings in eighths, swelling over two bars) · drive (the same, short bows: only for speed)
//             swell (basses breathing in and out, twice a bar) · shimmer (violins trembling)
//   bed     the held chords: warm · dark · cold · glass (thin and high) · open (no third: ancient, empty)
//   nine    adds the chord's ninth: wonder, longing        choir   from this intensity a choir joins (2: never)
//   brass   from this intensity the low brass hold the chord  runs    the violins run up into each new phrase
//   crest   from this intensity a timpani roll and a cymbal carry each second phrase to its top (2: never)

/* THE PLACES (data/score.js PALETTES), exploring and fighting */
export const PLACE_MOODS = {
  menu:     { feel: 'a saga about to begin', tune: ['horn', 'grand', 'grand'], under: 'celli', moves: ['harp', 'roll', 'surge'], bed: 'warm', choir: 0.6, brass: 0.55, runs: true, crest: 0.5 },
  temple:   { feel: 'holy, old and dusty; then a last stand on sacred steps', tune: ['reed', 'violins', 'grand'], under: 'horn', moves: ['none', 'roll', 'surge'], bed: 'open', choir: 0.55, brass: 0.8, runs: true, crest: 0.8 },
  foundry:  { feel: 'heat, anger, something huge being made', tune: ['lowhorn', 'horns', 'brass'], under: 'celli', moves: ['swell', 'surge', 'surge'], bed: 'dark', choir: 2, brass: 0.6, crest: 0.8 },
  plains:   { feel: 'dread: the enemy has been here for a thousand years', tune: ['choir', 'dark', 'dark'], under: 'celli', moves: ['swell', 'swell', 'wave'], bed: 'dark', choir: 0.2, brass: 0.7, crest: 0.85 },
  refuge:   { feel: 'hiding, tired, and standing up anyway for those behind you', tune: ['flute', 'violins', 'grand'], under: 'horn', moves: ['harp', 'roll', 'surge'], bed: 'warm', choir: 2, brass: 0.8, runs: true, crest: 0.8 },
  ice:      { feel: 'alone in a great cold; courage a long way from home', tune: ['flute', 'high', 'grand'], under: 'horn', moves: ['none', 'shimmer', 'wave'], bed: 'glass', nine: true, choir: 0.75, brass: 0.85, crest: 0.85 },
  sea:      { feel: 'grief in a storm; the water never stops', tune: ['cello', 'cellos', 'grand'], under: 'reed', moves: ['swell', 'wave', 'wave'], bed: 'cold', choir: 0.8, brass: 0.8, crest: 0.8 },
  ship:     { feel: 'inside the machine: cold, ordered, and it is hunting you', tune: ['horn', 'horns', 'brass'], under: 'celli', moves: ['shimmer', 'surge', 'surge'], bed: 'cold', choir: 2, brass: 0.65, crest: 0.85 },
  wild:     { feel: 'a big sky and nobody in charge; riding out to meet it', tune: ['reed', 'horns', 'grand'], under: 'violas', moves: ['harp', 'roll', 'roll'], bed: 'warm', nine: true, choir: 2, brass: 0.8, runs: true, crest: 0.8 },
  tython:   { feel: 'peace; a home that remembers you', tune: ['flute', 'violins', 'grand'], under: 'horn', moves: ['harp', 'roll', 'roll'], bed: 'warm', nine: true, choir: 0.7, brass: 0.85, crest: 2 },
  covert:   { feel: 'firelight, old songs, a clan keeping quiet', tune: ['rec', 'cellos', 'horns'], under: 'celli', moves: ['harp', 'roll', 'surge'], bed: 'open', choir: 2, brass: 0.8, crest: 2 },
  citadel:  { feel: 'rain on the glass; brothers who are not here', tune: ['horn', 'horns', 'grand'], under: 'reed', moves: ['harp', 'roll', 'roll'], bed: 'cold', nine: true, choir: 2, brass: 0.8, crest: 2 },
};

/* THE KINDS OF MOMENT (data/score.js TUNES, and the sections of audio/music.js) */
export const MOMENT_MOODS = {
  run:     { feel: 'flying, and one mistake from the end', tune: ['horn', 'horns', 'grand'], under: 'violas', moves: ['surge', 'drive', 'drive'], bed: 'cold', choir: 2, brass: 0.7, runs: true, crest: 0.8 },
  hunt:    { feel: 'they know you have found them', tune: ['rec', 'rec', 'cellos'], under: 'celli', moves: ['swell', 'surge', 'surge'], bed: 'open', choir: 2, brass: 0.85, crest: 2 },
  giant:   { feel: 'too big to fight; awe before fear', tune: ['lowhorn', 'brass', 'brass'], under: 'violas', moves: ['swell', 'swell', 'wave'], bed: 'dark', choir: 0.5, brass: 0.4, crest: 0.6 },
  beasts:  { feel: 'hungry things circling just out of the light', tune: ['lowhorn', 'howl', 'howl'], under: 'violas', moves: ['swell', 'surge', 'wave'], bed: 'dark', choir: 2, brass: 0.8, crest: 2 },
  stand:   { feel: 'one more wave, and one more after that', tune: ['cello', 'violins', 'grand'], under: 'horn', moves: ['swell', 'roll', 'surge'], bed: 'warm', choir: 0.72, brass: 0.72, runs: true, crest: 0.7 },
  hero:    { feel: 'this is who you are', tune: ['horn', 'grand', 'grand'], under: 'celli', moves: ['harp', 'roll', 'surge'], bed: 'warm', choir: 0.7, brass: 0.7, runs: true, crest: 0.6 },
  lament:  { feel: 'it is over; somebody should say something', tune: ['cello', 'cellos', 'cellos'], under: 'violas', moves: ['none', 'none', 'none'], bed: 'dark', choir: 2, brass: 2, crest: 2 },
  tense:   { feel: 'it is going wrong, right now', tune: ['horn', 'horns', 'brass'], under: 'violas', moves: ['shimmer', 'surge', 'surge'], bed: 'cold', choir: 2, brass: 0.7, crest: 2 },
  vexis:      { feel: 'beautiful, and wrong', tune: ['choir', 'dark', 'dark'], under: 'high', moves: ['swell', 'wave', 'wave'], bed: 'dark', choir: 0.1, brass: 0.7, crest: 0.8 },
  magistrate: { feel: 'a man who thinks he is a machine', tune: ['lowhorn', 'brass', 'brass'], under: 'celli', moves: ['swell', 'surge', 'surge'], bed: 'dark', choir: 2, brass: 0.5, crest: 0.8 },
  marshal:    { feel: 'your own father, giving the order', tune: ['horn', 'horns', 'brass'], under: 'cellos', moves: ['swell', 'surge', 'surge'], bed: 'cold', choir: 2, brass: 0.6, crest: 0.8 },
  kharel:     { feel: 'a prayer from before there was light', tune: ['monks', 'crypt', 'crypt'], under: 'violas', moves: ['swell', 'swell', 'wave'], bed: 'dark', choir: 0.1, brass: 0.6, crest: 0.85 },
  rival:      { feel: 'somebody who has been waiting for you', tune: ['cello', 'cellos', 'brass'], under: 'violas', moves: ['swell', 'surge', 'surge'], bed: 'dark', choir: 2, brass: 0.8, crest: 0.85 },
};

/* THE SCENES. A scene plays the hero's theme unless what is being said asks for something else: each line has a feeling
   already (data/feelings.js, what the actors' faces play), and the score follows it on the next bar. `tune` names a melody
   of its own (SCENE_TUNES); without one it is the hero's theme. bpm: its own tempo */
export const SCENE_MOODS = {
  noble:  { feel: 'calm, sure, at rest', bpm: 76, tune: ['horn', 'horn', 'violins'], under: 'celli', moves: ['harp', 'harp', 'roll'], bed: 'warm', nine: true, choir: 2, brass: 2, crest: 2 },
  tender: { feel: 'somebody you would do anything for', own: 'tender', bpm: 66, tune: ['flute', 'violins', 'violins'], under: 'cello', moves: ['harp', 'harp', 'harp'], bed: 'warm', nine: true, choir: 2, brass: 2, crest: 2 },
  loss:   { feel: 'they are not coming back', own: 'loss', bpm: 56, tune: ['cello', 'cello', 'violins'], under: 'violas', moves: ['none', 'none', 'none'], bed: 'dark', choir: 2, brass: 2, crest: 2 },
  dread:  { feel: 'something is in here', own: 'dread', bpm: 60, tune: ['reed', 'reed', 'cellos'], under: null, moves: ['shimmer', 'shimmer', 'shimmer'], bed: 'glass', choir: 2, brass: 2, crest: 2 },
  wonder: { feel: 'look up', own: 'wonder', bpm: 70, tune: ['flute', 'high', 'violins'], under: 'horn', moves: ['harp', 'harp', 'harp'], bed: 'glass', nine: true, choir: 0.1, brass: 2, crest: 2 },
  resolve:{ feel: 'enough. We go', bpm: 84, tune: ['horn', 'horns', 'horns'], under: 'celli', moves: ['surge', 'surge', 'surge'], bed: 'warm', choir: 2, brass: 2, crest: 2 },
};
// a line's feeling → the mood it asks for (one with no line here leaves the music where it is)
export const FEELING_MOOD = { sad: 'loss', warm: 'tender', worried: 'dread', afraid: 'dread', shocked: 'dread', angry: 'resolve', firm: 'resolve' };
// the chapters whose scenes start somewhere other than `noble` (a chapter's id, data/campaign.js; or one scene's own key)
export const CHAPTER_MOOD = {
  order: 'loss', 'last-lesson': 'tender', finding: 'dread', 'finding-day': 'wonder', archive: 'loss', 'trial-first': 'noble', 'after-you': 'dread', 'open-door': 'resolve', hoth: 'wonder', jakku: 'loss',
  return: 'dread', chains: 'dread', exegol: 'resolve', spearhead: 'resolve', chase: 'resolve', 'gate-wake': 'dread', 'gate-warship': 'dread', 'gate-heart': 'dread', 'film:found': 'tender',
};

/* The melodies the scenes own (original). Same layout as a theme in data/score.js */
export const SCENE_TUNES = {
  tender: {
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: 4, chord: [11,16,19] }, { bass: 5, chord: [12,17,21] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,31,6],[6,28,2],[8,24,8], [16,31,6],[22,33,2],[24,35,8], [32,36,8],[40,33,8], [48,31,14] ],
    b: { prog: [ { bass: 9, chord: [12,16,21] }, { bass: 5, chord: [12,17,21] }, { bass: 2, chord: [14,17,21] }, { bass: 7, chord: [11,14,19] } ],
      lead: [ [0,33,6],[6,36,2],[8,40,8], [16,36,8],[24,33,8], [32,38,6],[38,36,2],[40,33,8], [48,35,6],[54,33,2],[56,31,8] ] } },
  loss: {
    prog: [ { bass: 0, chord: [12,15,19] }, { bass: -4, chord: [8,12,15] }, { bass: 5, chord: [12,17,20] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,31,10],[10,32,2],[12,31,4], [16,27,14], [32,29,8],[40,32,8], [48,31,6],[54,29,2],[56,26,8] ],
    b: { prog: [ { bass: 3, chord: [10,15,19] }, { bass: -2, chord: [10,14,17] }, { bass: 5, chord: [12,17,20] }, { bass: 0, chord: [12,15,19] } ],
      lead: [ [0,34,8],[8,31,8], [16,38,8],[24,34,8], [32,36,6],[38,32,2],[40,29,8], [48,27,14] ] } },
  dread: {
    prog: [ { bass: 0, chord: [12,15,18] }, { bass: 0, chord: [13,15,19] }, { bass: 1, chord: [13,17,20] }, { bass: 0, chord: [12,15,18] } ],
    lead: [ [4,24,4],[8,27,6], [34,25,4],[38,29,6] ] },
  wonder: {
    prog: [ { bass: 0, chord: [12,16,19] }, { bass: 2, chord: [14,18,21] }, { bass: 9, chord: [12,16,21] }, { bass: 7, chord: [11,14,19] } ],
    lead: [ [0,24,4],[4,31,4],[8,36,8], [16,33,4],[20,38,12], [32,33,4],[36,40,12], [48,38,8],[56,35,8] ] },
};

/* A MAP WITH A FEELING OF ITS OWN, where it differs from the place whose tune it borrows (a level's layout; the rest as above) */
export const MAP_MOODS = {
  archive:    { feel: 'a thousand years of books on fire', tune: ['cello', 'cellos', 'grand'], moves: ['swell', 'roll', 'wave'], bed: 'dark' },
  archiveRoute: { feel: 'carry what you can', tune: ['cello', 'cellos', 'grand'], moves: ['swell', 'roll', 'wave'], bed: 'dark' },
  dojo:       { feel: 'after lights out, just the two of you', tune: ['flute', 'violins', 'grand'], moves: ['harp', 'harp', 'roll'], bed: 'warm', nine: true },
  marrowmere: { feel: 'one boat, and nobody left behind', tune: ['reed', 'cellos', 'horns'], moves: ['none', 'swell', 'surge'], bed: 'open', choir: 0.7 },
  longwater:  { feel: 'the last morning anybody can leave from here', tune: ['horn', 'cellos', 'horns'], moves: ['none', 'swell', 'surge'], bed: 'open', choir: 1 },
  sallow:     { feel: 'somebody has left a door open', tune: ['reed', 'cellos', 'horns'], moves: ['none', 'swell', 'surge'], bed: 'open', choir: 0.3 },
  jedhaNight: { feel: 'coming home to nobody', tune: ['cello', 'cellos', 'dark'], moves: ['none', 'swell', 'wave'], bed: 'open', choir: 0.8 },
  sithGate:   { feel: 'a door that should have stayed shut', tune: ['monks', 'dark', 'dark'], moves: ['shimmer', 'wave', 'wave'] },
  meltworks:  { feel: 'fire under ice', tune: ['reed', 'horns', 'brass'], moves: ['shimmer', 'wave', 'surge'], bed: 'cold' },
  citadel:    { feel: 'the end of a long road, and the man who built it', tune: ['lowhorn', 'brass', 'brass'], moves: ['swell', 'surge', 'wave'], choir: 0.7 },
  throne:     { feel: 'cold water and an empty chair', tune: ['cello', 'cellos', 'grand'], moves: ['swell', 'wave', 'wave'], bed: 'cold' },
  hangar:     { feel: 'the last ships loading', tune: ['horn', 'horns', 'grand'], moves: ['none', 'roll', 'wave'] },
  jungle:     { feel: 'the night everything ended', tune: ['cello', 'cellos', 'dark'], moves: ['shimmer', 'wave', 'wave'], bed: 'dark', choir: 0.6 },
  pens:       { feel: 'children behind doors', tune: ['reed', 'cellos', 'violins'], moves: ['shimmer', 'surge', 'surge'], bed: 'glass' },
  prison:     { feel: 'somebody in here is still waiting for you', tune: ['reed', 'cellos', 'horns'], moves: ['swell', 'surge', 'surge'] },
  graveyard:  { feel: 'the bones of a war under a kind sun', tune: ['cello', 'cellos', 'grand'], moves: ['none', 'roll', 'wave'], bed: 'open', nine: false },
  crashnight: { feel: 'a wreck, a storm of salt, one small voice', tune: ['rec', 'cellos', 'horns'], moves: ['shimmer', 'swell', 'roll'], bed: 'cold' },
  holdfast:   { feel: 'old trees, old friends, home cooking', tune: ['reed', 'violins', 'grand'], moves: ['harp', 'roll', 'roll'] },
  run:        { feel: 'nothing ahead but road', tune: ['horn', 'horns', 'grand'], moves: ['harp', 'surge', 'drive'] },
};
