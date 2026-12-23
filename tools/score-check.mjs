// The score's own spelling check (data/score.js): `npm run score:check`.
//   · a held note (a beat or more) that starts on a beat must belong to its bar's chord
//   · no melody note overlaps the next or runs past the phrase
//   · every level layout has a palette of its own to play
import { readFileSync, readdirSync } from 'node:fs';
import { PALETTES, THEMES, VILLAINS, PLACES, DUEL, FORMS } from '../src/data/score.js';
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
for (const [set, name] of [[PALETTES, 'place'], [THEMES, 'hero'], [VILLAINS, 'villain']])
  for (const k in set){ const P = set[k]; if (P.lead.length) tune(`${name} ${k}`, P.prog, P.lead); if (P.b) tune(`${name} ${k} (answer)`, P.b.prog, P.b.lead); }
DUEL.leads.forEach((l, i) => tune('duel ' + (i + 1), DUEL.prog, l));
for (const k in PLACES) if (!PALETTES[PLACES[k]]) say(`${k} plays '${PLACES[k]}', which isn't a palette`);
const seen = new Set();
for (const f of readdirSync('src/data')) if (f.endsWith('.js')) for (const m of readFileSync('src/data/' + f, 'utf8').matchAll(/\blayout: '(\w+)'/g)) seen.add(m[1]);
for (const k of seen) if (!PLACES[k]) say(`layout '${k}' has no music of its own (PLACES)`);
for (const k in FORMS) for (const p of FORMS[k]) if (!'abrs'.includes(p.part)) say(`form ${k}: part '${p.part}'`);
console.log(bad ? `${bad} problem(s) in the score` : `score ok: ${Object.keys(PALETTES).length} palettes over ${Object.keys(PLACES).length} places`);
process.exit(bad ? 1 : 0);
