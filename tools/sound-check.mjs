// The sounds' own spelling check: `npm run sounds:check`.
//   · every level layout has a soundscape of its own (data/soundscapes.js)
//   · every bed, call, texture and spot kind it names is real
//   · every spot() an arena marks (world/spots.js) is a kind that makes a sound
//   · every painted surface, floor and fighter is made of something (data/matter.js), and every blow on it makes a sound
//   · everything that flies or hovers past has an engine (data/engines.js), and every engine is a sound
//   · every fighter has a voice, every boss with a roar of its own is in the game (data/voices.js), and every line they say makes a sound
//   · every event a mission, a twist or a floor hazard plays is written (audio/events.js), and every one written is played
import { readFileSync, readdirSync } from 'node:fs';
import { BEDS, SOUNDSCAPES, SPOTS } from '../src/data/soundscapes.js';
import { PLACES } from '../src/data/score.js';
import * as M from '../src/data/matter.js';
import { BLOWS, TAKE_SR, writeTake } from '../src/audio/takes.js';
import { VOICES, BOSSES, LINES, bodyVoice, bossVoice, lineOf } from '../src/data/voices.js';
import { VOICE_SR, speak } from '../src/audio/throat.js';
import { BEAST_TYPES } from '../src/data/beasts.js';
import { ENGINES } from '../src/data/engines.js';
import { TEXTURES as WRITTEN, writeTexture } from '../src/audio/textures.js';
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
/* a sound written in code: heard, not clipped, whole, and over in good time */
const sounds = (who, d, rate, longest) => {
  let top = 0; for (const v of d) top = Math.max(top, Math.abs(v));   // (a NaN never wins: the check below reads one)
  if (!(top > 0.05 && top <= 1) || !d.every(Number.isFinite)) say(`${who}: silent, clipped or broken (peak ${top.toFixed(3)})`);
  if (d.length > rate * longest) say(`${who} runs ${(d.length / rate).toFixed(1)} s`);
};
let takes = 0;
for (const m in M.MATTER) for (const b in BLOWS){ sounds(`${b} on ${m}`, writeTake(m, b), TAKE_SR, 2.5); takes++; }

// what goes past: every flyer a world sends over, every hero's ship, and everything else that is given an engine
const flown = found(/\{ kind: '(\w+)', count: \d+,(?: wing: \d+,)? alt: /g);
for (const f of ['src/world/flight.js', 'src/speeder/bikes.js']) for (const k of names(f, /\bengine: '(\w+)'/g)) flown.add(k);
for (const f of readdirSync('src', { recursive: true })) if (f.endsWith('.js') && /audio\/sky\.js'|from '\.\/sky\.js'/.test(read('src/' + f)))
  for (const m of read('src/' + f).matchAll(/\bengine\((?:[^,()]|\([^()]*\))+, ([^,)]*)/g)) for (const [, k] of m[1].matchAll(/'(\w+)'/g)) flown.add(k);
for (const k of flown) if (!ENGINES[k]) say(`'${k}' has no engine (ENGINES)`);
for (const k in ENGINES){
  const K = ENGINES[k]; if (!flown.has(k)) say(`nothing has a '${k}' engine`);
  if (!WRITTEN[K.tex]) say(`engine ${k}: no texture '${K.tex}'`); else sounds('engine ' + k, writeTexture(K.tex)[0], WRITTEN[K.tex].sr, 8);
  for (const f of ['lvl', 'near', 'reach', 'far', 'cruise', 'idle']) if (!(K[f] > 0)) say(`engine ${k}: what is its ${f}?`);
}

// who sounds like what
const WILD = new Set(Object.values(BEAST_TYPES).map(t => t.model)), saysOf = read('src/audio/beasts.js'), says = [...read('src/beasts/brain.js').matchAll(/S\.beast\(\w+, (?:[^')]*\? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap(m => m.slice(1).filter(Boolean));
for (const w of new Set(says)) if (!new RegExp(`\\b${w}: A =>`).test(saysOf)) say(`no beast can '${w}' (audio/beasts.js)`);
for (const k of found(/\bmodel: '(\w+)'/g)) if (!VOICES[k] && !WILD.has(k)) say(`fighter '${k}' has no voice (VOICES)`);
for (const n in BOSSES){ if (!data.replace(/BOSSES = \{[^]*?\n\};/, '').includes(n.split(':').pop())) say(`nobody is called '${n}' (BOSSES)`); if (BOSSES[n].like && !VOICES[BOSSES[n].like]) say(`${n} is like '${BOSSES[n].like}', who has no voice`); }
let said = 0;
const speaks = (who, V) => { for (const k of [...Object.keys(LINES), 'fall']){ sounds(`${who}, ${k}`, speak(V, lineOf(V, k)), VOICE_SR, 3.5); said++; } };
for (const m in VOICES) for (const fem of [false, true]) for (const bare of [false, true]) speaks(m + (fem ? ', a woman' : '') + (bare ? ', helmet off' : ''), bodyVoice(m, fem, bare));
for (const n in BOSSES) speaks(n, bossVoice(n));

// what a mission is about
const evs = read('src/audio/events.js'), listed = (a, b) => new Set([...evs.slice(evs.indexOf(a), evs.indexOf(b)).matchAll(/^ {2}(\w+): +[[{]/gm)].map(m => m[1]));
const EVENTS = listed('export const EVENTS', '/* play one */'), GOING = listed('const GOING', 'const held'), played = new Set();
for (const f of readdirSync('src', { recursive: true })) if (f.endsWith('.js') && !f.endsWith('events.js')){
  const t = read('src/' + f);
  for (const m of t.matchAll(/\b(event|eventAll|going|goingAll)\(((?:[^,()]|\([^()]*\))+),/g))
    for (const [, k] of m[2].replace(/[!=]== '\w+'|\+ '\w+'/g, '').matchAll(/'(\w+)'/g)){ played.add(k); if (!(m[1].startsWith('going') ? GOING : EVENTS).has(k)) say(`src/${f}: ${m[1]}('${k}') is no sound (audio/events.js)`); }
  for (const [, k] of t.matchAll(/\bsnd: '(\w+)'/g)) if (k !== 'shell') for (const n of [k, k + 'Up']){ played.add(n); if (!EVENTS.has(n)) say(`src/${f}: a '${k}' hazard needs a sound '${n}' (audio/events.js)`); }
}
for (const n of [...EVENTS, ...GOING]) if (!played.has(n)) say(`nothing plays '${n}' (audio/events.js)`);
console.log(bad ? `${bad} problem(s) in the sounds` : `sounds ok: ${layouts.size} places, ${Object.keys(BEDS).length} beds, ${CALLS.size} calls, ${used.size} kinds of spot marked ${marks} times, ${takes} blows on ${Object.keys(M.MATTER).length} stuffs, ${Object.keys(ENGINES).length} engines, ${said} lines in ${Object.keys(VOICES).length + Object.keys(BOSSES).length} voices, ${EVENTS.size + GOING.size} events`);
process.exit(bad ? 1 : 0);
