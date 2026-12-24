// The sounds' own spelling check: `npm run sounds:check`.
//   · every level layout has a soundscape of its own (data/soundscapes.js)
//   · every bed, call, texture and spot kind it names is real
//   · every spot() an arena marks (world/spots.js) is a kind that makes a sound
//   · every painted surface, floor and fighter is made of something (data/matter.js), and every blow on it makes a sound
import { readFileSync, readdirSync } from 'node:fs';
import { BEDS, SOUNDSCAPES, SPOTS } from '../src/data/soundscapes.js';
import { PLACES } from '../src/data/score.js';
import * as M from '../src/data/matter.js';
import { BLOWS, TAKE_SR, writeTake } from '../src/audio/takes.js';
let bad = 0; const say = m => { bad++; console.log('  ✗ ' + m); };
const read = f => readFileSync(f, 'utf8');

const names = (f, re) => new Set([...read(f).matchAll(re)].map(m => m[1]));
const CALLS = names('src/audio/calls.js', /^ {2}(\w+)\(A, k\)\{/gm), TEXTURES = names('src/audio/textures.js', /^ {2}(\w+)[:(]/gm);
for (const c of ['white', 'pink', 'brown']) TEXTURES.add(c);
const held = (who, l) => { for (const y of l.layers) if (y.noise && !TEXTURES.has(y.noise)) say(`${who}: no texture '${y.noise}'`); if (!(l.lvl > 0) || !l.filt) say(`${who}: a loop needs a lvl and a filt`); };
const calls = (who, o) => { for (const k in o.calls || {}) if (!CALLS.has(k)) say(`${who}: no call '${k}'`); if (!o.calls !== !o.every) say(`${who}: calls and every go together`); };

for (const k in BEDS) held('bed ' + k, BEDS[k]);
for (const k in SPOTS){ const S = SPOTS[k]; for (const l of S.loops || []) held('spot ' + k, l); calls('spot ' + k, S); if (!(S.far > 0)) say(`spot ${k}: how far does it carry?`); if (!S.loops && !S.calls) say(`spot ${k} makes no sound`); }
for (const k in SOUNDSCAPES){ const S = SOUNDSCAPES[k]; for (const b of S.beds){ const n = Array.isArray(b) ? b[0] : b; if (!BEDS[n]) say(`${k}: no bed '${n}'`); } calls(k, S); }

const layouts = new Set(Object.keys(PLACES));
for (const f of readdirSync('src/data')) if (f.endsWith('.js')) for (const m of read('src/data/' + f).matchAll(/\blayout: '(\w+)'/g)) layouts.add(m[1]);
for (const k of layouts) if (!SOUNDSCAPES[k]) say(`layout '${k}' has no soundscape of its own`);

let marks = 0; const used = new Set();
for (const f of readdirSync('src/world', { recursive: true })) if (f.endsWith('.js') && f !== 'spots.js')
  for (const m of read('src/world/' + f).matchAll(/\bspot\(([^,]*'\w+'[^,]*),/g)) for (const [, k] of m[1].matchAll(/'(\w+)'/g)){ marks++; used.add(k); if (!SPOTS[k]) say(`src/world/${f}: spot('${k}') is not a kind of spot`); }
for (const k in SPOTS) if (!used.has(k)) say(`no arena has a '${k}' (SPOTS)`);

// what things are made of
const data = readdirSync('src/data').filter(f => f.endsWith('.js')).map(f => read('src/data/' + f)).join('\n'), found = re => new Set([...data.matchAll(re)].map(m => m[1]));
const paints = read('src/world/surface.js').match(/SURF_KINDS = \[(.*?)\]/)[1].match(/\w+/g);
for (const k of paints) if (!M.SURFACE[k]) say(`paint '${k}' is made of nothing (SURFACE)`);
for (const k of found(/\bfloor: \{ kind: '(\w+)'/g)) if (!M.FLOOR[k]) say(`floor '${k}' is made of nothing (FLOOR)`);
for (const k of found(/\bmodel: '(\w+)'/g)) if (!M.BODY[k]) say(`fighter '${k}' is made of nothing (BODY)`);
for (const [n, map] of Object.entries({ ...M, MATTER: {}, NAMED_HERE: Object.assign({}, ...Object.values(M.NAMED_HERE)) })) for (const k in map) if (!M.MATTER[map[k]]) say(`${n}.${k}: no stuff '${map[k]}'`);
let takes = 0;
for (const m in M.MATTER) for (const b in BLOWS){
  const d = writeTake(m, b); let top = 0; takes++;
  for (const v of d) top = Math.max(top, Math.abs(v));   // (a NaN never wins: the check below reads one)
  if (!(top > 0.05 && top <= 1) || !d.every(Number.isFinite)) say(`${b} on ${m}: silent, clipped or broken (peak ${top.toFixed(3)})`);
  if (d.length > TAKE_SR * 2.5) say(`${b} on ${m} runs ${(d.length / TAKE_SR).toFixed(1)} s`);
}
console.log(bad ? `${bad} problem(s) in the sounds` : `sounds ok: ${layouts.size} places, ${Object.keys(BEDS).length} beds, ${CALLS.size} calls, ${used.size} kinds of spot marked ${marks} times, ${takes} blows on ${Object.keys(M.MATTER).length} stuffs`);
process.exit(bad ? 1 : 0);
