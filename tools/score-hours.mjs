// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW OFTEN THE SCORE REPEATS ITSELF: `npm run score:hours`. Plays whole sittings of the game through the real score (tools/score-run.mjs)
// and counts what a player would hear, and fails when it has worn thin (LIMITS). ONLY=name runs one; LIST=1 prints every phrase of it.
//   tunes    how many different four-bar tunes were heard          most     how much of the time went to the commonest one
//   exact    the most times one phrase came back just the same      opens    how many different ways its fights began
import { scoreRun } from './score-run.mjs';

const run = await scoreRun(), { MUSIC, G, player } = run;
const clear = () => { Object.assign(G, { mode: 'play', hero: 'jedi', who: '', chapter: -1, mission: null, endless: false, endlessWave: 0, zone: null, training: false, flying: false, dogfight: '', storyHero: '' });
  MUSIC.setCue(null); MUSIC.setHunt(null); MUSIC.setHurt(1); run.foes(0); run.boss(null); run.page.open = false; };
// n fights of about `secs`, `walk` seconds apart; the last foe standing is a duellist, as it often is
const fights = (n, secs, walk, last) => { for (let i = 0; i < n; i++){ run.foes(0); run.play(walk); run.foes(3 + i % 3, 40); run.play(3); run.foes(4 + i % 5); run.play(secs); if (last){ run.foes(1, 5, { dp: true }); run.play(4); } } run.foes(0); };
const said = (who, lines) => { MUSIC.sceneStart('', lines.map(l => [who, l])); for (const l of lines){ MUSIC.sceneLine('ally', who, l); run.play(5); MUSIC.sceneLine(null); run.play(1.5); } MUSIC.sceneEnd(false); };

export const SITTINGS = {
  'an open world, 30 min': () => { G.zone = 'kesh'; run.place('zoKesh'); fights(20, 38, 45, true); },
  'the night city, 15 min': () => { G.zone = 'kheldar'; run.place('zoKheldar'); fights(10, 38, 45, true); },
  'a mission, 12 min': () => { G.mission = {}; run.place('temple', 'temple'); const C = ['battle', 'defend', 'infiltrate', 'battle', 'duel'];
    for (const c of C){ MUSIC.setCue(c, { urgency: 0 }); run.foes(c === 'duel' ? 1 : 5, 5, { dp: c === 'duel' }); run.play(110, t => MUSIC.setCue(c, { urgency: t / 110 })); MUSIC.setCue('regroup'); run.foes(0); run.play(25); } },
  'a fight that is going wrong, 4 min': () => { G.mission = {}; run.place('farmhouse', 'plains'); run.foes(6); run.play(240, () => MUSIC.setCue('battle', { urgency: 0.5, danger: true })); },
  'sneaking in, 8 min': () => { G.mission = {}; run.place('jedhaNight', 'plains'); for (let i = 0; i < 4; i++){ run.foes(3, 20); MUSIC.setCue('sneak', { urgency: 0, focus: true }); run.play(75, t => MUSIC.setCue('sneak', { urgency: t / 90, focus: true }));
    MUSIC.alarmSting(); MUSIC.setCue('infiltrate', { urgency: 1, danger: true }); run.foes(5); run.play(35); MUSIC.setHurt(0.1); run.play(12); MUSIC.setHurt(1); } },
  'fights in space, 8 min': () => { G.flying = true; for (let i = 0; i < 4; i++){ for (const s of ['stalk', 'combat', 'stalk', 'heavy']){ G.dogfight = s; run.play(s === 'stalk' ? 12 : 38 + i * 9); } } },
  'a bounty and a training hour': () => { G.zone = 'jedha'; run.place('zoJedha'); for (let i = 0; i < 4; i++){ MUSIC.setHunt('trail'); run.foes(0); run.play(50); MUSIC.setHunt('hunt'); run.foes(4); run.play(45); } MUSIC.setHunt(null); run.foes(0); G.zone = null; G.training = true; run.play(60); run.foes(3); run.play(60); G.training = false; },
  'survival, 20 waves': () => { G.endless = true; run.place('refuge', 'plains'); for (let w = 1; w <= 20; w++){ G.endlessWave = w; run.foes(4 + w); run.play(50); run.foes(0); run.play(9); } },
  'five duels': () => { run.place('temple', 'temple'); for (let i = 0; i < 5; i++){ run.foes(0); run.play(20); run.foes(1, 4, { dp: true }); const e = run.enemies[0]; run.play(75, t => { e.hp = 100 - t; }); } },
  'a boss, 5 min': () => { run.place('throne', 'temple'); run.boss('vexis'); run.play(100); run.boss('vexis', 2); run.play(100); run.boss('vexis', 3); run.play(100, t => { run.shared.finale.hp = 100 - t * 0.9; }); },
  'home, ten visits': () => { for (let i = 0; i < 10; i++){ run.place('tyHall', 'temple'); run.play(40); run.place('temple', 'temple'); run.foes(5); run.play(30); run.foes(0); run.play(6); } },
  'scenes of the first act': () => { G.chapter = 3; MUSIC.setAct(1, 'refuge'); run.place('refuge', 'plains'); for (let i = 0; i < 6; i++){ said('MASTER VAEL', ['One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.']); run.foes(5); run.play(25); run.foes(0); run.play(5); } },
  'the title, 6 min': () => { G.mode = 'menu'; run.place('menu'); MUSIC.setPalette('menu'); run.play(360); },
};
// what no sitting may do: one tune for half of it, one phrase the same way more than so often, one tune on end for so long (s), every fight alike
const LIMITS = { share: 0.5, exact: 8, longest: 60, opens: 3 }, ALONE = ['a fight that is going wrong, 4 min', 'a boss, 5 min', 'the title, 6 min'];   // (ALONE: one fight, or none)
// the tune a phrase is made of (who wrote it, and which of its parts), and the phrase as it is played
const QUIET = ['stalk', 'sneak', 'tense', 'brink'];
export const tuneOf = h => h.form.part === 's' || h.form.part === 'r' ? null : h.section === 'main' || h.section === 'roam' ? h.palette + ' ' + h.form.part
  : h.section.startsWith('tune:') ? h.section.slice(5) + ' ' + h.form.part : h.section === 'villain' ? h.villain + ' ' + h.form.part : h.section === 'film' ? (h.own || h.hero) + ' ' + h.form.part
  : QUIET.includes(h.section) || h.section === 'duel' ? h.section + ' ' + h.n : h.hero + ' ' + h.form.part;

export function read(heard){
  const sum = {}, same = {}, opens = new Set(); let all = 0, longest = 0, was = null, row = 0;
  heard.forEach((h, i) => { if (h.secs < 2) return; const t = tuneOf(h); all += h.secs; if (t) sum[t] = (sum[t] || 0) + h.secs;
    const k = h.section + '|' + h.palette + '|' + (h.section === 'duel' || QUIET.includes(h.section) ? h.n : JSON.stringify(h.form)); if (t) same[k] = (same[k] || 0) + 1;
    row = t && t === was ? row + h.secs : h.secs; if (t) was = t; longest = Math.max(longest, row);
    if (i && /^(main|tune|villain|duel)/.test(h.section) && h.section !== heard[i - 1].section) opens.add(k); });
  const most = Object.entries(sum).sort((a, b) => b[1] - a[1])[0] || ['', 0];
  return { tunes: Object.keys(sum).length, most: most[0], share: most[1] / all, exact: Math.max(0, ...Object.values(same)), opens: opens.size, longest, all };
}
if (process.argv[1] && process.argv[1].endsWith('score-hours.mjs')){
  let bad = 0;
  for (const k in SITTINGS){ if (process.env.ONLY && !k.includes(process.env.ONLY)) continue;
    clear(); run.heard.length = 0; SITTINGS[k](); const r = read(run.heard);
    console.log(`${k.padEnd(36)} tunes ${String(r.tunes).padStart(2)} · most ${(r.most + ' ' + Math.round(r.share * 100) + '%').padEnd(18)} · exact ${String(r.exact).padStart(2)} · longest on one ${Math.round(r.longest)}s · fights open ${r.opens} ways`);
    for (const [over, why] of [[r.share > LIMITS.share, 'one tune has too much of it'], [r.exact > LIMITS.exact, 'one phrase comes back too often'], [r.longest > LIMITS.longest, 'one tune goes on too long'], [!ALONE.includes(k) && r.opens < LIMITS.opens, 'its fights all begin alike']]) if (over){ bad++; console.log('  ✗ ' + why); }
    if (process.env.LIST) for (const h of run.heard) console.log('   ', h.at.toFixed(0).padStart(5), h.secs.toFixed(1).padStart(5), h.section.padEnd(12), h.palette.padEnd(9), JSON.stringify(h.form)); }
  run.done(); process.exit(bad ? 1 : 0);
}
