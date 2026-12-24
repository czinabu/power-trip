// The places' own spelling check (data/soundscapes.js): `npm run sounds:check`.
//   · every level layout has a soundscape of its own
//   · every bed, call, texture and spot kind it names is real
//   · every spot() an arena marks (world/spots.js) is a kind that makes a sound
import { readFileSync, readdirSync } from 'node:fs';
import { BEDS, SOUNDSCAPES, SPOTS } from '../src/data/soundscapes.js';
import { PLACES } from '../src/data/score.js';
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
console.log(bad ? `${bad} problem(s) in the soundscapes` : `sounds ok: ${layouts.size} places, ${Object.keys(BEDS).length} beds, ${CALLS.size} calls, ${used.size} kinds of spot marked ${marks} times`);
process.exit(bad ? 1 : 0);
