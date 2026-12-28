// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A WIN EARNS SMOKE TEST — boots the BUILT game (dist/index.html) and checks the results screen's payoff
// (game/payoff.js, ui/payoff-ui.js) and what comes next (game/next-up.js, game/chapter-pays.js), as each hero:
//   · a mission won: the lines add up to what the profile gained, a rank and a part it reached are on the screen with a
//     picture, FIT IT NOW puts the part on, no corner note waits to say it all again; the closest prize is named, and NEXT
//     MISSION begins the mission it named with the part worn; that one won too, the screen is all new;
//   · a win again pays less and is no first time; a run from the hub goes home by itself, unless something is pressed;
//   · a fall shows what was kept; Survival's end shows its waves; each story's last chapter is counted, and its end shows what
//     the campaign paid (whatever the story still asks for on the way there is answered, and the way home walked past);
//   · the mission cards, the hub's side missions and every briefing promise only what that hero can earn.
// SHOTS=dir writes the screens there; HEROES=mando plays just those; ONLY=hero,survival,hub,end,cards plays just those parts.
// Fails on any page or console error.
//   npm run build && npm run smoke:payoff

import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const page_url = pathToFileURL(path.join(root, 'dist/index.html')).href;
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const SHOTS = process.env.SHOTS || '', HEROES = (process.env.HEROES || 'jedi,mando,trooper').split(',');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; return ok; };
const errors = [], poll = { timeout: 90000, polling: 100 };
let page;

// a hero's record as storage holds it: these chapters cleared, this much rank XP, and the rest as a new hero's (parts: null and
// held: null, so what those chapters and that rank XP have earned is taken as had, not as new)
let blank = null;
const record = (h, chapters, more = {}) => ({ sw_profile: JSON.stringify({ v: 1, heroes: { [h]: { ...blank, parts: null, held: null, xp: 900, rank: 1, cleared: Object.fromEntries(chapters.map(c => [c, 1])), ...more } } }),
  ['sw_camp_ch_' + h]: JSON.stringify(chapters), ['sw_camp_looks_' + h]: JSON.stringify(chapters) });
const HALF = ['siege', 'archive', 'refuge', 'trial-first', 'lothal', 'trial-acrobat', 'hoth', 'trial-knight'];   // the three trials passed: rank XP is all the next rank asks

// a page on the menu, with `seed` in its storage before the game starts
async function open(seed = {}){
  if (page) await page.context().close();
  page = await (await browser.newContext({ viewport: SHOTS ? { width: 1280, height: 720 } : { width: 960, height: 540 }, deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  await page.addInitScript((seed) => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['jedi', 'mando', 'trooper']) localStorage.setItem('sw_trained_' + h, '1');
      for (const k in seed) if (localStorage.getItem(k) === null) localStorage.setItem(k, seed[k]);
    } catch(e){}
    // whatever a chapter puts up and waits on: its cards, a new power, form or gun, and what has to be picked
    window.answer = () => { for (const q of ['#chapcard.open .cc-opt', '#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open .go', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const b = document.querySelector(q); if (b){ b.click(); return true; } } return false; };
    window.fkey = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, seed);
  await page.goto(page_url);
  // (and the loading screen gone: until then the menus are out of sight under it, and have no words to read)
  await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000 });
  await page.evaluate(() => { const g = GAME.gfx, real = [g.composer.render, g.renderer.render]; window.drawing = (on) => { g.composer.render = on ? real[0] : () => {}; g.renderer.render = on ? real[1] : () => {}; }; });
}
const drawing = (on) => page.evaluate((on) => drawing(on), on);   // (nothing is drawn while a run is skipped through: it takes a tenth of the time)
const pick = (hero) => page.$eval('#hero-' + hero, el => el.click());
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };

// straight into a mission (as medals.mjs does), and won: every objective skipped, a side mission's choice answered
async function begin(id){
  await page.evaluate((id) => { document.getElementById('overlay').style.display = 'none'; GAME.G.modeSel = 'mission'; GAME.G.missionId = id; GAME.startMission(id); GAME.G.mode = 'play'; GAME.G.paused = false; }, id);
}
async function win(draw = !!SHOTS){
  await drawing(false);
  await page.waitForFunction(() => {
    const { G } = GAME; if (G.mode === 'victory') return true;
    GAME.player.hp = 1e4; if (G.cutscene) GAME.cutscene.skipScene();
    if (GAME.missionState().o) GAME.skipObjective();
    return false;
  }, null, { timeout: 120000, polling: 250 });
  if (draw) await drawing(true);
  await up('victory');
}
// the end screen is up, whole: a key has finished its reveal
async function up(state){
  await page.waitForFunction((state) => {
    if (GAME.G.cutscene) GAME.cutscene.skipScene();
    answer();
    const o = document.getElementById('overlay'); return o.style.display === 'flex' && o.classList.contains('st-' + state);
  }, state, poll);
}
const skipReveal = async () => { await page.keyboard.press('Shift'); await page.waitForFunction(() => !document.querySelector('#runsummary .rs-pay.hold, #runsummary .rs-pay.go'), null, poll); };
const pictured = () => page.waitForFunction(() => { const b = document.querySelector('#runsummary .py-tile.part [data-pic]'), i = b && b.querySelector('img'); return i && i.naturalWidth > 0; }, null, { timeout: 30000, polling: 200 }).then(() => true, () => false);

// everything the end screen says, and what the profile holds
const read = () => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], n = (t) => +String(t).replace(/[^\d]/g, ''), L = GAME.payoff.ledger, seen = (e) => !!e && e.offsetParent !== null, q = GAME.PROFILE.profileOf(L ? L.hero : GAME.G.hero);
  return {
    xp: q.xp, rank: q.rank, sum: n(($('.py-sum') || {}).textContent), lines: all('.py-lines li').map(li => [li.querySelector('span').textContent, n(li.querySelector('b').textContent), !!li.querySelector('em')]),
    rankName: ($('.py-rank h4') || {}).textContent || '', tiles: all('.py-tile').map(t => t.innerText.replace(/\s+/g, ' ')), kept: ($('.py-kept') || {}).textContent || '',
    ledger: L && { key: L.key, total: L.total, ranks: L.ranks.length, parts: L.parts.length, looks: L.looks.length, opened: L.opened },
    closest: seen($('#closest')) ? $('#closest').innerText.replace(/\s+/g, ' ') : '', go: $('#goText').textContent, next: seen($('#nextBtn')) ? $('#nextBtn').textContent : '', what: $('#nrWhat').textContent,
    again: seen($('#restartBtn')), id: GAME.G.missionId, notes: GAME.popups.waiting(true).filter(k => /RANK EARNED|SABER PART|LOCKER PART|FORGED PIECE|MEDAL/.test(k)),
  };
});
// the lines are the profile's own gain, to the point
const adds = (r, before, what) => check(r.sum === r.xp - before && r.sum === r.lines.reduce((a, l) => a + l[1], 0) && r.sum > 0, `${what}: the lines add up to the rank XP gained (+${r.sum}: ${r.lines.map(l => l[0] + ' ' + l[1]).join(', ')})`);
const xpNow = () => page.evaluate(() => GAME.PROFILE.profileOf().xp);

/* ---------- each hero ---------- */
async function hero(h){
  // (a win short of the next rank; a trooper's are given by chapters)
  await open(record(h, HALF, h === 'trooper' ? { rank: 3 } : { xp: 1440 })); await pick(h);
  const first = 'refuge', T = `${h}: the first mission`;
  let xp = await xpNow();
  await begin(first); await win(h !== 'mando');
  await skipReveal();
  let r = await read();
  adds(r, xp, T);
  check(r.lines.some(l => l[0] === 'Mission won' && l[2]), `${T} is told as a first time`);
  check(r.tiles.length === Math.min(4, r.ledger.parts + r.ledger.looks), `${T}: a tile for each part and look it earned (${r.tiles.length})`);
  if (h !== 'trooper') check(r.ledger.ranks === 1 && /NEW RANK/.test(r.rankName) && r.tiles.some(t => /NEW LOOK/.test(t) && /WEAR IT NOW/.test(t)), `${T}: the rank it reached is on the screen, with the look it brings (${r.rankName})`);
  if (h !== 'mando') check(await pictured(), `${T}: its part is shown on the hero's own gear`);
  check(r.notes.length === 0, `${T}: no note waits to say it all again`);
  check(/CLOSEST PRIZE/.test(r.closest) && r.closest.length > 20, `${T}: the closest prize is named (${r.closest})`);
  check(r.go === 'NEXT MISSION' && r.again && /\+\d+ /.test(r.what), `${T}: NEXT MISSION, and what it pays (${r.what})`);
  await shot(h + '-first-win');
  // NEXT MISSION is the mission the line names
  const said = r.what;
  await page.click('#goText');
  await page.waitForFunction((id) => { const b = document.querySelector('#forms [data-go], #armory [data-go]'); if (b && b.offsetParent) b.click(); return GAME.G.mode === 'play' && GAME.G.missionId !== id && document.getElementById('overlay').style.display !== 'flex' && GAME.missionState().on; }, first, poll);
  const on = await page.evaluate(() => ({ id: GAME.G.missionId, title: GAME.missionState().def.title, key: GAME.payoff.ledger.key, total: GAME.payoff.ledger.total }));
  const title = await page.evaluate((t) => typeof t === 'string' ? t : t[GAME.G.hero] || t.mando || t.jedi, on.title);
  check(said.includes(title), `${h}: NEXT MISSION begins the one it named (${title})`);
  check(on.key === 'm:' + on.id && on.total === 0, `${h}: ...with nothing paid yet`);
  xp = await xpNow();
  await win(h === 'mando'); await skipReveal();
  r = await read();
  adds(r, xp, `${h}: the next mission`);
  // a new part, on its tile: on the hero from the next run on
  const T2 = `${h}: the part`;
  if (check(r.ledger.parts > 0 && r.tiles.some(t => /FIT IT NOW/.test(t)), `${T2} the second win earned is on the screen (${r.tiles.join(' / ')})`)){
    if (h === 'mando') check(await pictured(), `${T2} is shown on the hero's own gear`);
    await shot(h + '-new-part');
    const [row, id] = await page.$eval('#runsummary [data-fit]', el => el.dataset.fit.split(':'));
    await page.click('#runsummary [data-fit]');
    check(await page.evaluate(([h, row, id]) => (JSON.parse(localStorage.getItem('sw_look') || '{}')[h] || {})[row] === id, [h, row, id]) && /FITTED/.test(await page.$eval('#runsummary [data-fit]', el => el.textContent)), `${T2}: FIT IT NOW puts it on (${row} ${id})`);
  }
  // the first one again: it pays less, and is no first time
  xp = await xpNow();
  await begin(first); await win(); await skipReveal();
  r = await read();
  adds(r, xp, `${h}: the same mission again`);
  check(r.lines.length === 1 && r.lines[0][0] === 'Mission won again' && !r.lines[0][2], `${h}: ...is told as won again`);

  // a fall: what it earned on the way stays
  await begin(first); await page.waitForFunction(() => GAME.missionState().o, null, poll);
  await page.evaluate(() => GAME.PROFILE.noteDuelWon());
  await fall();
  r = await read();
  check(/YOU KEEP/.test(r.kept) && r.kept.includes('+15'), `${h}: a fall shows what was kept (${r.kept})`);
  check(!r.closest && !r.sum, `${h}: ...and no more than that`);
  const seen = () => page.evaluate(() => { const up = (s) => { const e = document.querySelector(s); return !!e && e.checkVisibility(); };
    return { by: (document.querySelector('.rs-by') || {}).textContent || '', score: up('.rs-score'), grid: up('.rs-grid'), go: up('#goText'), again: up('#restartBtn'), home: up('#homeBtn'), more: up('#moreBtn'), set: up('#settoggle'), load: up('#loadBtn') }; });
  let f = await seen();
  check(f.go && f.again && f.home && f.more && !f.set && !f.load && !f.score && !f.grid, `${h}: ...with the way back first, the numbers and the panels folded (${JSON.stringify(f)})`);
  check(!/undefined|NaN|null/.test(f.by) && (!f.by || /^[A-Z].*\.$/.test(f.by)), `${h}: ...and what did it, in a line (${f.by})`);
  await page.click('#moreBtn'); await page.click('.rs-more>summary'); f = await seen();
  check(f.score && f.grid && f.set && f.load && !f.more, `${h}: THE FIGHT and MORE open the rest (${JSON.stringify(f)})`);
  // the line itself, said for a foe, a mission's duellist and the world
  const lines = await page.evaluate(() => { const R = GAME.readout, at = (o) => { R.reset(); for (const [n, by] of o) R.hit(n, by); return R.beatenBy(); };
    return [at([[60, { type: 'sniper' }], [20, { type: 'officer' }]]), at([[50, { type: 'duelist', callName: 'THE WARDEN' }]]), at([[50, null]])]; });
  check(lines[0] === 'An Imperial Officer brought you down. Most of the damage came from a Marksman.' && lines[1] === 'The Warden brought you down.' && lines[2] === '', `${h}: the line names who it was (${lines.join(' / ')})`);

  // the promises: cards, side missions, briefings
  const bad = await page.evaluate((h) => {
    const out = [], P = GAME.payoff, odd = /undefined|null|NaN|\[object/;
    for (const id of Object.keys(GAME.missionDefs())){
      const w = P.winPays(id, h), line = P.payLine(id, h);
      if (!(w.xp > 0) || odd.test(line)) out.push(id + ': ' + line);
      if (h !== 'jedi' && /emitter|hilt|crystal|pommel/i.test(line)) out.push(id + ' promises a ' + h + ' a saber part');
    }
    const list = GAME.chapters(null, h);
    if (list[list.length - 1].id !== 'exegol') out.push('the story ends on ' + list[list.length - 1].id + ' (data/profile.js LAST_CHAPTER)');
    list.forEach((c, i) => { const w = P.chapterPays(c, i === list.length - 1, h), words = [...w.gives, ...w.parts].join(', '); for (const r of w.rows) if (!r.say || !r.ico) out.push(c.id + ': ' + r.nm + ' does not say what it is (data/reward-words.js)'); if (!(w.xp > 0) || odd.test(words)) out.push(c.id + ': ' + words); if (i === list.length - 1 && w.xp < 500) out.push('the last chapter pays only ' + w.xp); });
    return out;
  }, h);
  check(bad.length === 0, `${h}: every card and briefing promises what this hero can earn` + (bad.length ? ': ' + bad.join(' | ') : ''));
}
async function fall(){
  await page.waitForFunction(() => {
    const { G } = GAME; if (G.mode === 'dead') return true;
    if (G.cutscene) GAME.cutscene.skipScene(); G.paused = false; GAME.player.dodgeInv = 0; GAME.player.hp = Math.min(GAME.player.hp, 5);
    GAME.hurtPlayer(99999, GAME.player.group.position.clone().add({ x: 2, y: 0, z: 0 })); return false;
  }, null, { timeout: 90000, polling: 200 });
  // (its screen waits for the mouse to let go, which this browser never took)
  await page.waitForFunction(() => { document.dispatchEvent(new Event('pointerlockchange')); return document.getElementById('overlay').style.display === 'flex'; }, null, { timeout: 30000, polling: 400 });
  await up('dead');
}

/* ---------- the modes ---------- */
// (its two waves carry the Mandalorian over a small step of the ladder: data/profile.js TRACKS `steps`)
async function survival(){
  await open(record('mando', HALF, { xp: 1140 })); await pick('mando');
  const xp = await xpNow();
  await page.evaluate(() => { document.getElementById('overlay').style.display = 'none'; GAME.G.modeSel = 'endless'; GAME.startEndless(); GAME.G.mode = 'play'; GAME.G.paused = false; });
  await page.waitForFunction(() => GAME.G.endless && GAME.G.stats, null, poll);
  await page.evaluate(() => { GAME.PROFILE.noteSurvivalWave(); GAME.PROFILE.noteSurvivalWave(); });
  await fall(); await skipReveal();
  const r = await read();
  adds(r, xp, 'survival');
  check(r.lines.some(l => /Waves cleared/.test(l[0]) && /×2/.test(l[0])), 'survival: its end counts the waves');
  check(!!r.closest, `survival: ...and names the closest prize (${r.closest})`);
  check(r.ledger.ranks === 1 && r.rank === 1 && /ALOR'AD NEW RANK/.test(r.rankName) && r.tiles.some(t => /Captain's chevrons/.test(t)), `survival: ...and the step it reached, with its look (${r.rankName})`);
  await shot('survival');
}
// a run that began in the hub: the way home, NEXT MISSION beside it, the count that a key stops
async function fromHub(){
  // (and past the top rank, where a win adds to the crest)
  await open(record('jedi', [...HALF, 'exegol'], { xp: 5460, rank: 3, won: 1, top: 1 })); await pick('jedi');
  await page.evaluate(() => { GAME.G.fromHub = true; GAME.G.hubId = 'temple'; });
  await begin('refuge'); await win();
  const go = () => page.$eval('#goText', el => el.textContent), left = (t) => +(t.match(/· (\d+)$/) || [])[1];
  const a = await go(), r = await read();
  check(/^RETURN TO THE TEMPLE · \d+$/.test(a) && r.next === 'NEXT MISSION', `from the hub: the way home, and NEXT MISSION beside it (${a} / ${r.next})`);
  await page.waitForFunction((n) => +(document.getElementById('goText').textContent.match(/· (\d+)$/) || [])[1] < n, left(a), poll);
  check(true, 'from the hub: ...counting down');
  await page.keyboard.press('Shift');
  check(await go() === 'RETURN TO THE TEMPLE', 'from the hub: a key keeps the screen up');
  await skipReveal();
  const c = await read(), drawn = await page.evaluate(() => document.querySelectorAll('#runsummary .py-tile.crest svg, #runsummary .py-emb.crested svg').length);
  check(c.ledger.ranks === 0 && /GRAND MASTER CREST 2/.test(c.rankName) && c.tiles.some(t => /YOUR CREST Crest 2/.test(t)) && drawn === 2, `from the hub: past the top rank a win grows the crest (${c.rankName}: ${c.tiles.join(' / ')})`);
  await shot('crest');
}
// the campaign's last chapter: the end of the whole story
async function campaign(h){
  await open(); await pick(h);
  const ids = await page.evaluate((h) => GAME.chapters(null, h).map(c => c.id), h);
  await open(record(h, ids.slice(0, -1), { xp: 2600, rank: h === 'trooper' ? 5 : 2 })); await pick(h);
  const last = await page.evaluate((h) => {
    const list = GAME.chapters(null, h);
    document.getElementById('overlay').style.display = 'none'; GAME.startCampaign(); GAME.G.mode = 'play'; GAME.G.paused = false; GAME.G.storyHero = h; GAME.startChapter(list.length - 1); GAME.G.mode = 'play';
    return list[list.length - 1].id;
  }, h);
  await page.waitForFunction(() => { if (GAME.G.cutscene) GAME.cutscene.skipScene(); return !answer() && !GAME.G.cutscene && !GAME.G.skillSelect && GAME.G.mode === 'play' && GAME.payoff.ledger; }, null, poll);
  const xp = await xpNow();
  await drawing(false);
  await page.evaluate(() => { GAME.player.hp = GAME.player.maxHp = 1e7; GAME.payoff.victory(); });
  await page.waitForFunction(() => {
    if (GAME.G.cutscene) GAME.cutscene.skipScene(); answer();
    // (a story with an ending of its own that you play: F held, past each part of it)
    if (!GAME.hand.state().skipT && [GAME.home, GAME.dawn, GAME.docks].some(E => { const N = E.state(); return N.st && N.st < E.DONE && !N.skipT; })){ fkey('keyup'); fkey('keydown'); }
    return GAME.G.mode === 'victory';
  }, null, { timeout: 120000, polling: 250 });
  await page.evaluate(() => fkey('keyup'));
  if (SHOTS) await drawing(true);
  await up('victory'); await skipReveal();
  const r = await read(), p = await page.evaluate((h) => { const q = GAME.PROFILE.profileOf(h); return { won: q.won, cleared: Object.keys(q.cleared) }; }, h);
  check(p.cleared.includes(last) && p.won === 1, `${h}: the campaign's last chapter is counted (${last})`);
  adds(r, xp, `${h}: the campaign's end`);
  check(r.lines.some(l => l[0] === 'Campaign beaten') && r.lines.some(l => l[0] === 'Chapter cleared'), `${h}: ...the chapter and the campaign`);
  check(r.ledger.looks > 0 && r.tiles.some(t => /NEW LOOK/.test(t)) && r.tiles.some(t => /NOW OPEN/.test(t)), `${h}: ...the looks and the modes it opened (${r.tiles.length} tiles)`);
  await shot(h + '-campaign-end');
}
// the Missions page: what a win pays on the card and in the panel
async function cards(){
  await open(record('mando', HALF)); await pick('mando');
  await page.$eval('#mode-mission', el => el.click()); await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('.msn[data-mission="refuge"]').click()); await page.waitForTimeout(300);
  const c = await page.evaluate(() => ({ card: document.querySelector('.msn[data-mission="refuge"]').textContent.replace(/\s+/g, ' '), panel: document.getElementById('mpinfo').textContent.replace(/\s+/g, ' '), goals: document.querySelectorAll('#mpinfo .mpi-medal').length }));
  check(/\+80/.test(c.card), `the Missions page: the card says what a win pays (${c.card})`);
  check(c.goals === 3 && /\+80/.test(c.panel) && /\+30/.test(c.panel) && /\+40/.test(c.panel), `the Missions page: the panel says what each goal pays (${c.panel})`);
  await shot('missions-page');
}

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const step = async (part, name, fn) => { if (ONLY && !ONLY.includes(part)) return; const t0 = Date.now(); try { await fn(); } catch(e){ check(false, name + ': ' + e.message.split('\n')[0]); } console.log(`   (${name}: ${Math.round((Date.now() - t0) / 1000)} s)`); };
await open(); blank = await page.evaluate(() => JSON.parse(JSON.stringify(GAME.PROFILE.profileOf('jedi'))));
for (const h of HEROES) await step('hero', h, () => hero(h));
await step('survival', 'survival', survival);
await step('hub', 'from the hub', fromHub);
for (const h of HEROES) await step('end', h + ': the campaign\'s end', () => campaign(h));
await step('cards', 'the Missions page', cards);
for (const e of errors) check(false, e);
await browser.close();
console.log(failed ? 'PAYOFF SMOKE: FAILED' : 'PAYOFF SMOKE: PASSED');
process.exit(failed ? 1 : 0);
