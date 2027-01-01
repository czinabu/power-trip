// The score's own spelling check (data/score.js): `npm run score:check`.
//   · a held note (a beat or more) that starts on a beat must belong to its bar's chord
//   · no melody note overlaps the next or runs past the phrase
//   · every level layout has a palette of its own to play
//   · every place, kind of moment and scene has a feeling, and an orchestra that exists to give it (data/moods.js)
import { readFileSync, readdirSync } from 'node:fs';
import { PALETTES, THEMES, VILLAINS, TUNES, TENSE, CUES, SNEAK, DISTRICTS, PLACES, DUEL, FORMS } from '../src/data/score.js';
import { PLACE_MOODS, MOMENT_MOODS, SCENE_MOODS, SCENE_TUNES, MAP_MOODS, HERO_MOODS, CHAPTER_MOOD, FEELING_MOOD } from '../src/data/moods.js';
import { makeArranger } from '../src/audio/arranger.js';
import { ZONES } from '../src/data/zones.js';
let bad = 0; const say = m => { bad++; console.log('  ✗ ' + m); };
const pc = n => ((n % 12) + 12) % 12;
function tune(name, prog, lead){
  lead.forEach(([s, n, l], i) => {
    const nx = lead[i + 1]; if (nx && s + l > nx[0]) say(`${name}: note at ${s} runs into the next`);
    if (s + l > 64) say(`${name}: note at ${s} runs past the phrase`);
    const c = prog[(s / 16) | 0].chord.map(pc);
    if (l >= 6 && s % 4 === 0 && !c.includes(pc(n))) console.log(`  ~ ${name}: ${n} held at step ${s} is outside its chord (a colour note, or a slip?)`);
  });
}
for (const [set, name] of [[PALETTES, 'place'], [THEMES, 'hero'], [VILLAINS, 'villain'], [TUNES, 'tune'], [SCENE_TUNES, 'scene']])
  for (const k in set){ const P = set[k]; if (P.lead.length) tune(`${name} ${k}`, P.prog, P.lead); for (const x of ['b', 'c']) if (P[x]) tune(`${name} ${k} (${x})`, P[x].prog, P[x].lead); }
tune('going wrong', TENSE.b.prog, TENSE.b.lead);
for (const k in TUNES){ const T = TUNES[k];
  if (Math.max(...T.lead.concat(T.b ? T.b.lead : [], T.c ? T.c.lead : []).map(n => n[1])) > 44) say(`tune ${k}: too high for the trumpets in the highest key`); }
for (const k in CUES) if (CUES[k].tune && !TUNES[CUES[k].tune]) say(`cue ${k} plays '${CUES[k].tune}', which isn't a tune`);
SNEAK.leads.flat().forEach(([s, n]) => { if (![0, 1, 3, 4, 6, 7, 9, 10].includes(pc(n))) say(`sneaking: ${n} at step ${s} is outside its scale`); });
for (const z in ZONES) for (const d of ZONES[z].districts) if (!(DISTRICTS[z] || {})[d.id]) console.log(`  ~ the open zone ${z}: ${d.id} has no voice of its own`);
DUEL.phrases.forEach(([turn, l], i) => tune('duel ' + (i + 1), turn ? DUEL.turn : DUEL.prog, l));
for (const k in PLACES) if (!PALETTES[PLACES[k]]) say(`${k} plays '${PLACES[k]}', which isn't a palette`);
// a home's music is its owner's theme, whoever is there: a place anybody can walk into needs a tune of its own (Tython's valley is the Jedi's own home)
for (const k in PLACES) if (PALETTES[PLACES[k]] && PALETTES[PLACES[k]].home && !/^(ty|mf|km|ac|sh)[A-Z]|^zoTython$/.test(k)) say(`${k} isn't a home, and plays '${PLACES[k]}', which is one`);
const seen = new Set();
for (const f of readdirSync('src/data')) if (f.endsWith('.js')) for (const m of readFileSync('src/data/' + f, 'utf8').matchAll(/\blayout: '(\w+)'/g)) seen.add(m[1]);
for (const k of seen) if (!PLACES[k]) say(`layout '${k}' has no music of its own (PLACES)`);
for (const k in FORMS) for (const p of FORMS[k]) if (!'abcrsh'.includes(p.part)) say(`form ${k}: part '${p.part}'`);
// the moods
const INSTR = Object.fromEntries(['flute', 'pluck', 'horn', 'choir', 'rec', 'reed', 'bugle', 'lowhorn', 'monks', 'cello'].map(k => [k, 1])), VOICES = makeArranger({ INSTR }).VOICES;
const MOVES = ['none', 'harp', 'roll', 'wave', 'surge', 'drive', 'swell', 'shimmer'], BEDS = ['warm', 'dark', 'cold', 'glass', 'open'];
for (const [set, name, whole] of [[PLACE_MOODS, 'place', 1], [MOMENT_MOODS, 'moment', 1], [SCENE_MOODS, 'scene', 1], [MAP_MOODS, 'map', 0]]) for (const k in set){ const S = set[k], at = `the feeling of the ${name} ${k}`;
  if (!S.feel) say(`${at} isn't written down`);
  if (whole || S.tune) for (const v of [...S.tune, ...(S.also || (whole ? ['(no `also`: who else has the tune)'] : [])), ...(S.under ? [S.under] : [])]) if (!VOICES[v] && !INSTR[v]) say(`${at}: nobody called '${v}' can play`);
  if (whole || S.moves) for (const v of S.moves) if (!MOVES.includes(v)) say(`${at}: the strings don't know how to '${v}'`);
  if (whole || S.bed) if (!BEDS.includes(S.bed)) say(`${at}: bed '${S.bed}'`);
  if (whole) for (const n of ['choir', 'brass', 'crest']) if (typeof S[n] !== 'number') say(`${at}: no '${n}'`);
  if (S.own && !SCENE_TUNES[S.own]) say(`${at}: no tune '${S.own}'`); }
for (const k in PALETTES) if (!PLACE_MOODS[k]) say(`the place ${k} has no feeling`);
for (const k of ['hero', 'lament', 'tense', ...Object.keys(TUNES), ...Object.keys(VILLAINS)]) if (!MOMENT_MOODS[k]) say(`the moment ${k} has no feeling`);
for (const k in HERO_MOODS) for (const v of [...HERO_MOODS[k].tune, ...HERO_MOODS[k].also]) if (!THEMES[k] || (!VOICES[v] && !INSTR[v])) say(`the hero ${k}: '${v}'`);
for (const k in MAP_MOODS) if (!PLACES[k]) say(`the feeling of the map ${k}: no such map`);
for (const m of [...Object.values(CHAPTER_MOOD), ...Object.values(FEELING_MOOD)]) if (!SCENE_MOODS[m]) say(`no scene mood called '${m}'`);
// every chapter of every story says how its scenes start
for (const f of readdirSync('src/data')) if (/^(campaign(-six|-gate)?|knight-road)\.js$/.test(f)) for (const m of readFileSync('src/data/' + f, 'utf8').matchAll(/\{ id: '([\w-]+)', act: \d/g)) if (!CHAPTER_MOOD[m[1]]) say(`the chapter ${m[1]} has no feeling (CHAPTER_MOOD)`);
console.log(bad ? `${bad} problem(s) in the score` : `score ok: ${Object.keys(PALETTES).length} palettes over ${Object.keys(PLACES).length} places`);
process.exit(bad ? 1 : 0);
