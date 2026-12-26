// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ASSIGNMENTS AND PLACE PRIZES SMOKE TEST — boots the BUILT game (dist/index.html) and checks the runs of three missions
// (data/assignments.js, game/assignments.js) and the finish each place gives for all its medals (data/places.js), as each hero:
//   · every place's missions are there and open to its heroes, and every finish is drawn on the hero;
//   · a new hero, with too few missions open, is offered nothing; one who has them is offered three with different asks, and
//     every assignment written can be dealt;
//   · one is taken from the MISSIONS page: its first mission is picked, its card and panel say so; handing it back once
//     something is done asks first;
//   · a win that missed the ask doesn't count and says why; the next one finishes it: it pays its line, the first belt piece
//     and the place's finish are both on the results screen, and WEAR IT NOW puts them on;
//   · NEXT MISSION leads to the next step; a chapter of the campaign counts too; an older profile finds the finishes it has
//     already won, marked new.
// SHOTS=dir writes the screens there; HEROES=mando plays just those. Fails on any page or console error.
//   npm run build && npm run smoke:assignments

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
const errors = [], poll = { timeout: 90000, polling: 100 }, odd = /undefined|null|NaN|\[object/;
const page = await (await browser.newContext({ viewport: SHOTS ? { width: 1280, height: 800 } : { width: 960, height: 540 }, deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
await page.addInitScript(() => {
  try { for (const [k, v] of [['jpt_quality', 'low'], ['sw_fullscreen', '0'], ['sw_asktrain', '1'], ['sw_trained_jedi', '1'], ['sw_trained_mando', '1'], ['sw_trained_trooper', '1']]) localStorage.setItem(k, v); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
});
let blank = null;   // a new hero's record
const boot = async () => {
  await page.goto(page_url);
  await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 90000 });
  await page.evaluate(() => { const g = GAME.gfx, real = [g.composer.render, g.renderer.render]; window.drawing = (on) => { g.composer.render = on ? real[0] : () => {}; g.renderer.render = on ? real[1] : () => {}; }; });
  await page.evaluate((had) => { GAME.PROFILE.reloadProfile(); window.blank = had || JSON.parse(JSON.stringify(GAME.PROFILE.profileOf('jedi'))); }, blank);
  blank ||= await page.evaluate(() => window.blank);
};
await boot();
const drawing = (on) => page.evaluate((on) => drawing(on), on);   // (nothing is drawn while a run is skipped through)
const press = (sel) => page.$eval(sel, el => el.click());
const text = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const shot = async (name) => { if (!SHOTS) return; await drawing(true); await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); await drawing(false); };
// a hero's record, put in storage and read again, with the whole campaign behind them or none of it, and the hero picked
async function be(h, record, all = true){
  await page.evaluate(([h, record, all]) => {
    const ch = GAME.chapters(null, h).map(c => c.id);
    for (const [k, v] of [['sw_camp_' + h, '1'], ['sw_camp_ch_' + h, JSON.stringify(ch)]]) if (all) localStorage.setItem(k, v);
    if (!all) for (const k of Object.keys(localStorage)) if (/^sw_(camp|mission)_/.test(k)) localStorage.removeItem(k);   // (what one hero opens is open to all three)
    localStorage.setItem('sw_look', '{}');
    localStorage.setItem('sw_profile', JSON.stringify({ v: 1, heroes: { [h]: { ...window.blank, parts: null, held: null, xp: 900, rank: 1, cleared: all ? Object.fromEntries(ch.map(c => [c, 1])) : {}, ...record } } }));
    GAME.PROFILE.reloadProfile(); document.getElementById('hero-' + h).click();
  }, [h, record, all]);
}
const missions = async () => { await press('#mode-mission'); await page.waitForFunction(() => document.getElementById('overlay').classList.contains('mpage'), null, poll); };
// the mission played through: each objective skipped, the scenes too. `prep`: run in the page as it begins
async function play(id, prep){
  await page.evaluate((id) => { document.getElementById('overlay').style.display = 'none'; GAME.G.modeSel = 'mission'; GAME.G.missionId = id; GAME.startMission(id); GAME.G.mode = 'play'; GAME.G.paused = false; }, id);   // (as medals.mjs does)
  if (prep) await prep();
  await page.waitForFunction(() => {
    if (GAME.G.mode === 'victory') return true;
    GAME.player.hp = 1e4; if (GAME.G.cutscene) GAME.cutscene.skipScene(); if (GAME.missionState().o) GAME.skipObjective();
    return false;
  }, null, { timeout: 90000, polling: 250 });
  await page.waitForFunction(() => document.getElementById('overlay').style.display === 'flex' && document.querySelector('#runsummary .rs-pay'), null, poll);
  await page.waitForTimeout(500); await page.keyboard.press('Shift'); await page.waitForTimeout(150);   // (any key finishes the reveal: a first click would only do that)
}

async function hero(h){
  // the data: every place can be won, and every finish is a drawing of its own
  const VET = { xp: 6000, rank: h === 'trooper' ? 6 : 3, won: 1, missions: {} };
  const trials = () => page.evaluate((h) => { for (const t of ['wall', 'acrobat', 'knight', 'first']) localStorage.setItem('sw_mission_trial-' + t + '_' + h, '1'); }, h);
  await trials();   // (a trial is on the page once it has been won)
  await be(h, VET);
  const d = await page.evaluate((h) => {
    const open = GAME.assign.open, mine = GAME.PLACES.filter(p => !p.heroes || p.heroes.includes(h));
    return { shut: mine.flatMap(p => p.missions.filter(id => !open(id)).map(id => p.id + ':' + id)), twice: mine.flatMap(p => p.missions).filter((id, i, a) => a.indexOf(id) !== i), n: mine.length,
      keys: GAME.prizeBook(h).filter(x => /^world:/.test(x.key)).map(x => x.key.slice(6)).filter(k => !['tally', 'carbonite'].includes(k)), ids: mine.map(p => p.id) };
  }, h);
  check(!d.shut.length && !d.twice.length && d.keys.sort().join() === d.ids.sort().join(), `${h}: ${d.n} places, each of its missions open to them and in one place alone` + (d.shut.length ? ': shut ' + d.shut : '') + (d.twice.length ? ': twice ' + d.twice : ''));
  await drawing(true);
  const pics = await page.evaluate(([h, ids]) => { const m = GAME.payoff.prizeShots(h, [...ids.map(id => ({ row: 'world', id })), { row: 'world', id: 'none' }, ...GAME.prizeBook(h).filter(x => /^tally:/.test(x.key)).map(x => ({ row: 'tally', id: x.key.slice(6) }))]); return [...m].map(([k, v]) => [k, v ? v.length : 0, v]); }, [h, d.ids]);
  check(pics.length === d.n + 4 && pics.every(x => x[1] > 500) && new Set(pics.map(x => x[2])).size === pics.length, `${h}: every finish and belt piece has a picture of its own (${pics.length})`);
  await drawing(false);

  // who is offered what
  await be(h, {}, false);
  check(await page.evaluate(() => GAME.assign.assignmentOffers(GAME.assign.open).length) === 0, `${h}: a new hero, with too little open, is offered none`);
  await trials(); await be(h, VET);
  const offers = await page.evaluate(() => GAME.assign.assignmentOffers(GAME.assign.open).map(o => ({ id: o.a.id, ask: o.a.ask, steps: o.steps })));
  check(offers.length === 3 && new Set(offers.map(o => o.ask)).size === 3 && offers.every(o => new Set(o.steps).size === 3), `${h}: three on the table, three different asks (${offers.map(o => o.id + '/' + o.ask).join(' ')})`);
  const dealt = await page.evaluate(() => { const s = new Set(), A = GAME.assign; for (let i = 0; i < 60; i++){ for (const o of A.assignmentOffers(A.open)) s.add(o.a.id); A.shuffleAssignments(); } return s.size; });
  check(dealt === 10, `${h}: every assignment written gets dealt (${dealt})`);

  // taken from the page
  await be(h, VET);
  await missions();
  const shelf = await text('.mp-assign');
  check(!odd.test(shelf) && await page.$$eval('[data-as=take]', l => l.length) === 3, `${h}: the MISSIONS page has the three (${shelf.slice(0, 70)}…)`);
  await shot(h + '-offers');
  await press('[data-as=take]'); await page.waitForTimeout(200);
  const t = await page.evaluate(() => { const H = GAME.assign.heldAssignment(); return { next: H && H.next, sel: GAME.G.missionId, steps: document.querySelectorAll('.as-step').length, tags: document.querySelectorAll('.as-tag').length }; });
  const tag = { jedi: /COUNCIL CHARGE/i, mando: /BOUNTY PUCK/i, trooper: /ORDERS/i }[h], info = await text('#mpinfo');
  check(t.next === t.sel && t.steps === 3 && t.tags >= 1 && tag.test(info) && /0 of 3/.test(info) && !odd.test(info), `${h}: one is taken, and its first mission is picked (${t.sel})`);
  await shot(h + '-held');
  await press('[data-as=drop]'); await page.waitForTimeout(100);
  check(await page.evaluate(() => !GAME.assign.heldAssignment()), `${h}: with nothing done, it goes back at once`);
  await press('[data-as=take]'); await page.evaluate(() => { GAME.PROFILE.chargeOf().held.done[0] = 1; }); await page.waitForTimeout(100);
  await press('[data-as=drop]'); await page.waitForTimeout(100);
  const asks = await page.evaluate(() => !!GAME.assign.heldAssignment() && !!document.querySelector('[data-as=keep]'));
  if (asks) await press('[data-as=drop]'); await page.waitForTimeout(100);
  check(asks && await page.evaluate(() => !GAME.assign.heldAssignment()), `${h}: with one won, it asks first`);

  // a place all but won, and an assignment all but finished, both on one mission: once with a fall, and then as asked
  const clean = { jedi: 'healers', mando: 'plate', trooper: 'bacta' }[h];
  await be(h, { ...VET, medals: { 'trial-wall': { m: 7, t: 60 }, refuge: { m: 5, t: 400 } }, charge: { n: 0, did: {}, deal: null, held: { id: clean, steps: ['trial-wall', 'icefront', 'refuge'], done: [1, 0, 0] } } });
  check(await page.evaluate(() => GAME.payoff.nextMission('trial-wall', GAME.assign.open)) === 'icefront', `${h}: NEXT MISSION leads to the assignment's next step`);
  await play('refuge', () => page.evaluate(() => GAME.MEDALS.medalNote('fell')));
  const miss = await page.evaluate(() => GAME.payoff.ledger.charge);
  check(miss && !miss.met && !miss.finished && /didn.t count.*without falling/i.test(await text('#runsummary .py-strip')), `${h}: won with a fall, it doesn't count, and says so`);
  await shot(h + '-missed');
  await page.evaluate(() => { const c = GAME.PROFILE.chargeOf(); c.held.done[1] = 1; const m = GAME.PROFILE.profileOf().medals.refuge; m.m = 5; const p = GAME.PROFILE.profileOf(); p.parts = p.parts.filter(k => k !== 'world:refuge'); p.news = []; });
  await play('refuge');
  const win = await page.evaluate(() => { const L = GAME.payoff.ledger, p = GAME.PROFILE.profileOf(); return { c: L.charge, pay: (L.xp.get('assignment') || {}).n, sum: [...L.xp.values()].reduce((n, x) => n + x.n, 0), total: L.total, parts: L.parts.map(x => x.row + ':' + x.id), n: p.charge.n, held: p.charge.held, medal: p.medals.refuge.m }; });
  check(win.c && win.c.finished && win.n === 1 && !win.held && win.pay === 150 && win.sum === win.total, `${h}: the third win finishes it, and pays 150 (${JSON.stringify(win.c && win.c.done)}, ${win.pay})`);
  const belt = { jedi: 'tally:first', mando: 'tally:one', trooper: 'tally:one' }[h];
  check(win.parts.includes(belt), `${h}: ...and brings the first belt piece (${win.parts.join(' ')})`);
  check(win.medal === 7 && win.parts.includes('world:refuge'), `${h}: the place's last medal brings its finish`);
  const rs = await text('#runsummary');
  check(/FINISHED/i.test(rs) && /Assignment finished/i.test(rs) && !odd.test(rs), `${h}: the results say both`);
  await page.waitForTimeout(400); await shot(h + '-finished');
  for (const k of [belt, 'world:refuge']) if (await page.$(`#runsummary [data-fit="${k}"]`)) await press(`#runsummary [data-fit="${k}"]`);
  const look = await page.evaluate((h) => JSON.parse(localStorage.getItem('sw_look') || '{}')[h] || {}, h);
  check(look.world === 'refuge' && look.tally === belt.slice(6), `${h}: WEAR IT NOW puts them on (${look.world}, ${look.tally}; ${await page.evaluate(() => [...document.querySelectorAll('#runsummary .py-tile h4')].map(e => e.textContent).join(', '))})`);
  const again = await page.evaluate(() => GAME.assign.assignmentOffers(GAME.assign.open).map(o => o.a.id));
  check(again.length === 3 && !again.includes(clean), `${h}: three more are waiting, and not that one`);

  // the same mission as a chapter of the campaign (its close has no results screen: a corner note says it)
  const ch = await page.evaluate(([h, id]) => {
    const list = GAME.chapters(null, h), at = list.findIndex(c => c.id === 'refuge');   // (each story plays its own mission there)
    GAME.PROFILE.chargeOf().held = { id, steps: [list[at].mission, 'icefront', 'trial-wall'], done: [0, 0, 0] }; GAME.PROFILE.keepCharge();
    document.getElementById('overlay').style.display = 'none'; GAME.startCampaign(); GAME.G.mode = 'play'; GAME.G.paused = false; GAME.G.storyHero = h; GAME.startChapter(at); GAME.G.mode = 'play';
    return at;
  }, [h, clean]);
  await page.waitForFunction(() => {
    const L = GAME.payoff.ledger; if (L && L.charge) return true;
    for (const s of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); }
    GAME.player.hp = 1e4; if (GAME.G.cutscene) GAME.cutscene.skipScene(); if (GAME.missionState().o) GAME.skipObjective();
    return false;
  }, null, { timeout: 90000, polling: 250 });
  const inCh = await page.evaluate(() => ({ chapter: GAME.G.chapter, done: GAME.assign.heldAssignment().steps.map(s => s.done) }));
  check(inCh.chapter === ch && inCh.done.join() === 'true,false,false', `${h}: won as a chapter of the campaign, it counts too (chapter ${ch + 1})`);
  await page.waitForTimeout(300); await boot();   // (a fresh page: the chapter is still being played)

  // a profile from before places had prizes: what it has already won is handed over, and marked new
  await be(h, { ...VET, set: 2, parts: [], medals: { 'trial-wall': { m: 7, t: 60 }, refuge: { m: 7, t: 200 } } });
  const old = await page.evaluate(() => { const p = GAME.PROFILE.profileOf(); return { parts: p.parts, news: p.news }; });
  check(old.parts.includes('world:refuge') && old.news.includes('world:refuge'), `${h}: an older profile finds the finish it has already won`);
}
const step = async (name, fn) => { const t0 = Date.now(); try { await fn(); } catch(e){ check(false, name + ': ' + e.message.split('\n')[0]); } console.log(`   (${name}: ${Math.round((Date.now() - t0) / 1000)} s)`); };
for (const h of HEROES) await step(h, () => hero(h));
check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''));
await browser.close();
console.log(failed ? 'ASSIGNMENTS FAIL' : 'ASSIGNMENTS OK');
process.exit(failed ? 1 : 0);
