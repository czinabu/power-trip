// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PRIZES SMOKE TEST — boots the BUILT game (dist/index.html) and checks the ranks' small steps, the crest and the PRIZES
// page (data/profile.js LADDERS, ui/prizes-ui.js), as each hero:
//   · a profile saved before the steps keeps its rank and its parts, stands on the step its rank XP has passed, and is told of
//     what is new by a mark, never by a note;
//   · the page lists every prize of every bench and every rank once, counts what is won, marks one next prize a row, and says
//     what each asks; it draws them on the hero's own gear;
//   · PUT IT ON puts a won prize on, a cape or kama trim together with something to be on, and a locked one can't be;
//   · everything they wear can be copied, so a partner who steps in front of the lens can be seen through;
//   · a new hero has nothing and a finished one everything, with the crest where the rank XP puts it.
// SHOTS=dir writes the screens there; HEROES=mando does just those. Fails on any page or console error.
//   npm run build && npm run smoke:prizes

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
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };

// a hero's record, put in storage and read again, and the hero picked on the menu
const some = (n, id) => Object.fromEntries(Array.from({ length: n }, (_, i) => [id(i), 1]));
async function be(h, record, look = {}){
  await page.evaluate(([h, record, look]) => {
    localStorage.setItem('sw_profile', JSON.stringify({ v: 1, heroes: record ? { [h]: record } : {} })); localStorage.setItem('sw_look', JSON.stringify({ [h]: look }));
    GAME.PROFILE.reloadProfile(); document.getElementById('hero-' + h).click();
  }, [h, record, look]);
  return page.evaluate((h) => { const P = GAME.PROFILE, p = P.profileOf(h); return { name: P.rankName(h), rank: p.rank, crest: p.crest, news: [...p.news], parts: [...p.parts], xp: p.xp, notes: GAME.popups.waiting(true).filter(k => /RANK|PART|PIECE/.test(k)) }; }, h);
}
const openProfile = async () => { await page.$eval('#pfBtn', el => el.click()); await page.waitForSelector('#profile .pf-panel', poll); };
const close = () => page.$eval('#pfclose', el => el.click());
const press = (sel) => page.$eval(sel, el => el.click());
const read = () => page.evaluate(() => {
  const all = (s, r = document) => [...r.querySelectorAll('#profile ' + s)], tx = (e) => e ? e.innerText.replace(/\s+/g, ' ').trim() : '', one = (s) => document.querySelector('#profile ' + s);
  return { sum: tx(one('.pz-sum b')), all: tx(one('.pz-sum')), tiles: all('.pz-tile').map(t => ({ key: t.dataset.prize, won: t.classList.contains('won'), next: t.classList.contains('next'), fresh: !!t.querySelector('.pf-new'), tx: tx(t) })),
    rows: all('.pz-row').map(r => ({ id: r.dataset.pzrow, full: r.classList.contains('full'), next: r.querySelectorAll('.pz-tile.next').length, head: tx(r.querySelector('h4')) })),
    det: tx(one('.pz-det')), big: (one('.pz-big') || { dataset: {} }).dataset.big, left: tx(one('.pf-home')), crest: !!one('.pf-home .crest'), dot: !!one('.pf-vtabs [data-view="prizes"] .pf-dot') };
});
const odd = /undefined|null|NaN|\[object/;

async function hero(h){
  // the profile of a player who left off before the steps: a big rank, 2,300 rank XP, and the parts of the shorter list
  const old = { xp: 2300, rank: h === 'trooper' ? 5 : 2, cleared: { prologue: 1, siege: 1, refuge: 1, 'trial-first': 1, 'trial-acrobat': 1, 'trial-knight': 1, mustafar: 1, exegol: 1 }, missions: some(7, i => 'm' + i), won: 1, duels: 8, waves: 14, forms: 0, powers: 0,
    arcade: 6, revives: 0, squadWaves: 0, forks: {}, fresh: false, sides: {}, secrets: {}, align: 0, alignPeak: { light: 0, dark: 0 }, sidePicks: {}, mercy: { spared: 0, struck: 0 }, top: 0, ng: { best: 0, runs: 0 }, raids: 0, raidLog: {}, medals: {} };
  const had = await page.evaluate(([h, old]) => GAME.prizeBook(h).filter(x => !x.look && old[x.earn.chapter ? 'cleared' : 'missions'] && (x.earn.chapter ? old.cleared[x.earn.chapter] : x.earn.missions <= 5)).map(x => x.key), [h, old]);
  const was = await be(h, { ...old, parts: had });
  const name = { jedi: 'LOREKEEPER', mando: "AL'VERDE", trooper: 'BATTALION COMMANDER' }[h];
  check(was.name === name && was.rank === old.rank && was.xp === 2300, `${h}: an old profile keeps its rank and stands on its step (${was.name})`);
  check(had.every(k => was.parts.includes(k)) && was.notes.length === 0, `${h}: ...keeps its ${had.length} parts, and no note says what it has long had`);
  check(was.news.length > 0 && !was.news.some(k => had.includes(k)), `${h}: ...what the longer list adds is marked new (${was.news.length})`);

  // the page
  await page.evaluate((h) => { localStorage.setItem('sw_camp_' + h, '1'); }, h);   // (its campaign beaten: every cape and kama is open to wear)
  await openProfile();
  check((await read()).dot, `${h}: PRIZES has a mark on its tab`);
  await press('#profile [data-view="prizes"]');
  const r = await read(), book = await page.evaluate((h) => GAME.prizeBook(h).map(x => x.key), h), keys = r.tiles.map(t => t.key), won = r.tiles.filter(t => t.won);
  check(keys.length === book.length && new Set(keys).size === keys.length && book.every(k => keys.includes(k)), `${h}: every prize is on the page once (${keys.length})` + (keys.length === book.length ? '' : ': missing ' + book.filter(k => !keys.includes(k)).join(' ')));
  check(+r.sum === won.length && r.all.includes('of ' + book.length), `${h}: it counts what is won (${r.all})`);
  check(r.rows.every(x => x.full ? x.next === 0 : x.next === 1), `${h}: one next prize a row (${r.rows.length} rows)`);
  check(!r.tiles.some(t => odd.test(t.tx) || t.tx.length < 5) && !r.rows.some(x => odd.test(x.head)) && !odd.test(r.det), `${h}: every tile says what it is and what it asks`);
  check(r.tiles.filter(t => t.fresh).map(t => t.key).sort().join() === [...was.news].sort().join() && r.big === was.news[was.news.length - 1], `${h}: the new ones are marked, and the newest is open (${r.big})`);
  check(await page.waitForFunction(() => { const i = document.querySelector('#profile .pz-tile img'); return i && i.naturalWidth > 0; }, null, poll).then(() => true, () => false), `${h}: the prizes are drawn on the hero's own gear`);

  // put on, and not
  const trim = { jedi: 'robetrim:key', mando: 'capetrim:edge', trooper: 'kamatrim:bars' }[h], [row, id] = trim.split(':');
  await press(`#profile [data-prize="${trim}"]`);
  check(/PUT IT ON/.test((await read()).det), `${h}: a prize that is won can be put on`);
  await page.evaluate((h) => { const l = JSON.parse(localStorage.getItem('sw_look') || '{}'); l[h] = { ...l[h], cape: 'none', kama: 'none' }; localStorage.setItem('sw_look', JSON.stringify(l)); }, h);
  await press('#profile [data-puton]');
  const on = await page.evaluate((h) => JSON.parse(localStorage.getItem('sw_look'))[h], h), base = { mando: 'cape', trooper: 'kama' }[h];
  check(on[row] === id && /YOURS, AND ON/.test((await read()).det), `${h}: PUT IT ON puts it on (${trim})`);
  if (base) check(on[base] !== 'none', `${h}: ...with a ${base} for it to be on (${on[base]})`);
  const shut = r.tiles.filter(t => !t.won).pop().key;
  await press(`#profile [data-prize="${shut}"]`);
  const s = await read();
  check(s.big === shut && !/PUT IT ON/.test(s.det) && s.det.length > 40 && !odd.test(s.det), `${h}: one that isn't says what it asks (${s.det.slice(0, 90)}…)`);
  await shot(h + '-prizes');
  await press('#profile [data-view="home"]');
  check(!(await read()).dot && (await page.evaluate((h) => GAME.PROFILE.partNews(h).length, h)) === 0, `${h}: once seen, nothing is marked new`);
  await close();

  // whoever stands in the lens's way is thinned in copies of what they wear (world/charfade.js), so all of it has to copy
  const copied = await page.evaluate(() => { let n = 0; GAME.player.group.traverse(o => { for (const m of [].concat(o.material || [])){ m.clone(); n++; } }); return n; }).catch(e => e.message.split('\n')[0]);
  check(copied > 0, `${h}: everything a hero wears can be copied (${copied})`);
  // a new hero, and one who has done it all
  await be(h, null);
  await page.evaluate((h) => { localStorage.removeItem('sw_camp_' + h); localStorage.removeItem('sw_profile'); GAME.PROFILE.reloadProfile(); }, h);
  await openProfile(); await press('#profile [data-view="prizes"]');
  const none = await read();
  check(none.sum === '0' && none.rows.every(x => x.next === 1), `${h}: a new hero has won nothing, and has ${none.rows.length} ways to begin`);
  await close();
  const chapters = await page.evaluate((h) => Object.fromEntries(GAME.chapters(null, h).map(c => [c.id, 1])), h);
  const places = await page.evaluate(() => GAME.PLACES.flatMap(p => p.missions));
  const done = await be(h, { ...old, xp: 6400, rank: h === 'trooper' ? 6 : 3, cleared: { ...chapters, exegol: 1 }, missions: some(30, i => 'm' + i), duels: 60, waves: 90, arcade: 30, revives: 30, squadWaves: 30, raids: 30, taken: 9, takenAlive: 9, sides: some(9, i => 'side:' + i), top: 1, ng: { best: 3, runs: 3 },
    secrets: Object.fromEntries(['holocron', 'cave', 'beskar', 'lockbox', 'tags', 'cache'].flatMap(k => Array.from({ length: 18 }, (_, i) => ['z' + i + ':' + k, 1]))), alignPeak: { light: 100, dark: 100 }, align: 60, medals: Object.fromEntries([...Array.from({ length: 40 }, (_, i) => 'm' + i), ...places].map(id => [id, { m: 7 }])), charge: { n: 12, did: {}, deal: null, held: null }, tales: { [h]: { did: {}, picks: {}, got: { saber: { d: 20000, w: [] } } } }, parts: null });
  check(done.crest === 3, `${h}: 6,400 rank XP is Crest 3 (${done.name}, ${done.crest})`);
  await openProfile(); await press('#profile [data-view="prizes"]');
  const full = await read(), left = full.tiles.filter(t => !t.won).map(t => t.key);
  check(left.length === 0 && full.rows.every(x => x.full), `${h}: a hero who has done it all has it all (${full.all})` + (left.length ? ': all but ' + left.join(' ') : ''));
  await shot(h + '-prizes-full');
  await press('#profile [data-view="home"]');
  const top = await read(); check(/CREST · 3/i.test(top.left) && top.crest, `${h}: the OVERVIEW shows the crest`);
  await close();   // (it opens again on the page it was left on)
}

const step = async (name, fn) => { const t0 = Date.now(); try { await fn(); } catch(e){ check(false, name + ': ' + e.message.split('\n')[0]); } console.log(`   (${name}: ${Math.round((Date.now() - t0) / 1000)} s)`); };
await page.addInitScript(() => { try { for (const [k, v] of [['jpt_quality', 'low'], ['sw_fullscreen', '0'], ['sw_asktrain', '1']]) localStorage.setItem(k, v); } catch(e){} });
await page.goto(page_url);
await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000 });
for (const h of HEROES) await step(h, () => hero(h));
for (const e of errors) check(false, e);
await browser.close();
console.log(failed ? 'PRIZES SMOKE: FAILED' : 'PRIZES SMOKE: PASSED');
process.exit(failed ? 1 : 0);
