// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHICH SUITES A PULL REQUEST PLAYS. The whole set is about ten hours of machine time, so it is main's (check.yml); a pull request
// plays the few that have to do with what it changes, and has its answer in minutes:
//   · a few quick ones, always (ALWAYS below)
//   · every suite it adds or changes (an old one of more than eight minutes is left to main)
//   · the likeliest for the source files it changes, while there is room: suites that changed together with those files in
//     earlier merges, that name them in their own text, or that are called after them. Nobody keeps a list of this.
// How long each takes is in minutes.json (seconds on GitHub's slow machines): one that is missing counts as four minutes.
//   node tools/smoke/pick.mjs                 what the branch you are on would play (against origin/main)
//   node tools/smoke/pick.mjs --look-back 60  what it would have picked for the last 60 merges, beside what they changed themselves
import { execFileSync } from 'child_process';
import { appendFileSync, readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('../..', import.meta.url)), read = (f) => existsSync(root + f) ? readFileSync(root + f, 'utf8') : '';
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
const ALWAYS = ['smoke:quick', 'smoke:coop', 'smoke:crash', 'smoke:hud'];   // (a short fight as the Jedi and the Mandalorian, two players, the crash report, the HUD)
const MACHINES = 5, MOST = 7, ROOM = 240, LONG = 300, LONG_OWN = 480;   // machines filled up with guesses, and at most (for a pull request with many suites of its own); seconds of suites on each; a guess, and a suite changed here, longer than these is left to main
const COMMON = new Set('index data game main state world enemies enemy hero heroes ui net config render scene scenes story level levels duel foe boss new old the and'.split(' '));

const scripts = JSON.parse(read('package.json')).scripts, secs = JSON.parse(read('tools/smoke/minutes.json') || '{}');
// (the groups in check.yml are the whole set: a suite that is in none of them isn't played here either)
const ALL = [...new Set([...read('.github/workflows/check.yml').matchAll(/suites: '([^']+)'/g)].flatMap(m => m[1].split(' ')).concat(ALWAYS))].filter(s => scripts[s]);
const fileOf = Object.fromEntries(ALL.map(s => [s, (scripts[s].match(/tools\/[\w/-]+\.mjs/) || [''])[0]])), text = Object.fromEntries(ALL.map(s => [s, read(fileOf[s])]));
const cost = (s) => secs[s] || 240, words = (s) => s.replace(/^smoke:?/, '').split('-').filter(w => w.length > 2 && !COMMON.has(w) && w !== 'coop');
const source = (f) => f.startsWith('src/') && !f.startsWith('src/data/roadmap/');

const merges = () => git('log', '-m', '--first-parent', '--name-only', '--format=@%h %s', '-400', process.env.BASE || 'origin/main').split('\n@').map(t => { const [head, ...files] = t.replace(/^@/, '').split('\n'); return { head, files: files.filter(Boolean) }; });

// how likely each suite is to have something to say about these files, 0 and up
function likely(files, past){
  const score = {}, add = (s, n) => { score[s] = (score[s] || 0) + n; }, mine = new Set(files.filter(source)), seen = {}, both = {};
  const byFile = {}; for (const s of ALL) (byFile[fileOf[s]] ||= []).push(s);
  for (const m of past){
    const suites = m.files.flatMap(f => byFile[f] || []); if (suites.length > 8) continue;   // (a clean-up of the tests says nothing about the source)
    for (const f of m.files) if (mine.has(f)){ seen[f] = (seen[f] || 0) + 1; for (const s of suites) (both[f] ||= {})[s] = (both[f][s] || 0) + 1; }
  }
  for (const f of mine){
    for (const [s, n] of Object.entries(both[f] || {})) add(s, (n / (seen[f] + 2)) ** 1.5);
    const short = f.slice(4), name = short.split('/').pop().replace(/\.\w+$/, ''), parts = name.split('-');
    for (const s of ALL){
      if (text[s].includes(short)) add(s, 0.5);
      const w = words(s); if (w.length && w.every(x => parts.includes(x))) add(s, 0.4);
    }
  }
  return Object.entries(score).sort((a, b) => b[1] - a[1]);
}
function pick(files, past){
  const why = new Map(), own = ALL.filter(s => files.includes(fileOf[s])), left = [];
  for (const s of own) if (cost(s) > LONG_OWN) left.push(s); else if (s !== 'smoke:quick' || own.length === 1) why.set(s, 'changed here');
  for (const s of ALWAYS) if (!why.has(s)) why.set(s, 'always');
  let room = Math.max(ROOM * 2, MACHINES * ROOM - [...why.keys()].reduce((n, s) => n + cost(s), 0));
  for (const [s, n] of likely(files, past)){ if (why.has(s) || n < 0.1) continue; if (cost(s) > LONG || cost(s) > room){ left.push(s); continue; } room -= cost(s); why.set(s, 'likely ' + n.toFixed(2)); }
  return { why, left };
}
// the longest first, each to the machine with the least to do
function share(suites){
  const total = suites.reduce((n, s) => n + cost(s), 0), m = Array.from({ length: Math.min(MOST, suites.length, Math.max(1, Math.ceil(total / ROOM))) }, () => ({ n: 0, suites: [] }));
  for (const s of [...suites].sort((a, b) => cost(b) - cost(a))){ const q = m.reduce((a, b) => b.n < a.n ? b : a); q.suites.push(s); q.n += cost(s); }
  return m;
}

const past = merges(), back = process.argv.indexOf('--look-back');
if (back > 0){
  let hit = 0, all = 0, time = 0, n = 0;
  for (let i = 0; i < +process.argv[back + 1]; i++){
    const src = past[i].files.filter(source), own = ALL.filter(s => past[i].files.includes(fileOf[s])); if (!src.length || own.length > 8) continue;
    const rest = past.slice(i + 1), P = pick(src, rest), known = own.filter(s => rest.some(m => m.files.includes(fileOf[s]))), got = known.filter(s => P.why.has(s));
    hit += got.length; all += known.length; n++; const t = Math.max(...share([...P.why.keys()]).map(q => q.n)); time += t;
    console.log(`${past[i].head.slice(0, 60)} · ${src.length} files · ${P.why.size} suites, ${(t / 60).toFixed(0)} min · knew ${got.length} of ${known.length}${known.length > got.length ? ' (not ' + known.filter(s => !P.why.has(s)) + ')' : ''}`);
  }
  console.log(`\n${n} merges: of the older suites they changed by hand, ${hit} of ${all} would have been picked from the source files alone · ${(time / n / 60).toFixed(1)} minutes on average`);
  process.exit();
}
const files = git('diff', '--name-only', (process.env.BASE || 'origin/main') + '...HEAD').split('\n').filter(Boolean);
const { why, left } = pick(files, past), machines = share([...why.keys()]);
const say = [`### ${why.size} of ${ALL.length} suites, on ${machines.length} machine${machines.length > 1 ? 's' : ''}, for ${files.length} changed files`, 'Main plays the whole set after the merge.', '',
  ...machines.flatMap((m, i) => m.suites.map(s => `- ${s} (${why.get(s)}, ${(cost(s) / 60).toFixed(1)} min, machine ${i + 1})`)), ...(left.length ? ['', 'Likely too, but left to main (too long, or no room): ' + left.slice(0, 20).join(', ')] : [])].join('\n');
console.log(say);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, say + '\n');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'matrix=' + JSON.stringify({ include: machines.map((m, i) => ({ name: 'tests ' + (i + 1), suites: m.suites.join(' ') })) }) + '\n');
