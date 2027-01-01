// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KEEPSAKES, THE SABER BUILDER AND ITS CEREMONY SMOKE TEST, on the BUILT game (data/keepsakes.js, game/ceremony.js):
//   · every keepsake reads whole under every answer of its story, and has a model
//   · a profile from before keepsakes finds what its story had already left it, marked new, on PROFILE > KEEPSAKES; a new
//     hero finds six empty places; what was won in a friend's story has a row of its own
//   · the Jedi builds their saber by hand with the keys, with a touch held down and with a controller, from the page and
//     at home: Vael is there the first time only, nothing changes until TAKE IT, and what is built is worn
//   · the builder (the menu's SABER): one part changed and out again, a part still to earn tried but never kept, a piece
//     clicked in the air, the blade lit and put out, the menu bar turned from it, the ceremony begun from it, on a pad too
//   · the ceremony never opens during a run
// (what a chapter hands over as it closes, in its order: smoke:closes · with a friend: smoke:coop-keepsakes)
//   npm run build && npm run smoke:keepsakes
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { KEEPSAKES, readKeepsake } from '../../src/data/keepsakes.js';
import { noPhoneCard } from '../no-phone-card.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), poll = { timeout: 40000, polling: 60 };
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };

/* ---------- the words, under every answer ---------- */
const answersOf = (v, into = {}) => { if (v && typeof v === 'object'){ if (v.by) for (const k in v) if (k !== 'by' && k !== 'else') (into[v.by] ||= new Set()).add(k); for (const k in v) answersOf(v[k], into); } return into; };
const gears = new Set();
for (const [story, list] of Object.entries(KEEPSAKES)){
  const bad = [], did = Object.fromEntries(list.flatMap(K => [K.after, ...(K.later || []).map(l => l.after)]).filter(Boolean).map(c => [c, 1]));
  for (const K of list){
    const asks = Object.entries(answersOf(K));
    let ways = [{}]; for (const [id, set] of asks) ways = ways.flatMap(w => [w, ...[...set].map(a => ({ ...w, [id]: a }))]);
    for (const picks of ways){
      const k = readKeepsake(story, K, { did, picks }), words = [k.name, k.where, ...(k.lines || []), ...k.later];
      gears.add(k.gear);
      if (typeof k.gear !== 'string' || !k.lines || k.lines.length < 1 || words.some(t => typeof t !== 'string' || t.length < 4)) bad.push(K.id + ' ' + JSON.stringify(picks));
    }
  }
  check(list.length === 6 && new Set(list.map(K => K.id)).size === 6 && !bad.length, `${story}: six keepsakes, each whole under every answer` + (bad.length ? ': ' + bad.join(' · ') : ''));
}

const browser = await launchSimBrowser(), errors = [];
const page = await (await browser.newContext({ viewport: { width: 1000, height: 640 }, hasTouch: true })).newPage();
await noPhoneCard(page);
page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => {
  try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['jedi', 'mando', 'trooper']) localStorage.setItem('sw_trained_' + h, '1'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  const gp = { id: 'Xbox Wireless Controller', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0 };
  window.__pad = gp; navigator.getGamepads = () => window.__padOn ? [gp] : [];
});
try {
  await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && GAME.G && document.body.classList.contains('booted'), null, { timeout: 90000, polling: 200 });
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });

  const missing = await page.evaluate(list => list.filter(g => { const c = GAME.keepsakes.shot('jedi', g, 32); return !c; }), [...gears]);
  check(!missing.length, `every one of the ${gears.size} objects has a model` + (missing.length ? ': not ' + missing.join() : ''));

  /* ---------- the page ---------- */
  const be = (h, cleared, more = {}) => page.evaluate(([h, cleared, more]) => {
    const rec = { xp: 900, rank: 1, cleared, missions: {}, medals: {}, won: 0, duels: 0, waves: 0, forms: 0, powers: 0, arcade: 0, revives: 0, squadWaves: 0, forks: {}, fresh: false, parts: null, sides: {}, secrets: {}, align: 0, alignPeak: { light: 0, dark: 0 }, sidePicks: {}, mercy: { spared: 0, struck: 0 }, top: 0, ng: { best: 0, runs: 0 }, raids: 0, raidLog: {}, ...more };
    localStorage.setItem('sw_profile', JSON.stringify({ v: 1, heroes: { [h]: rec } })); localStorage.setItem('sw_look', '{}');
    GAME.PROFILE.reloadProfile(); document.getElementById('hero-' + h).click(); GAME.keepsakes.page(h);
  }, [h, cleared, more]);
  const seen = () => page.evaluate(() => { const all = (s) => [...document.querySelectorAll('#profile .ks ' + s)], rows = all('.ks-row');
    return { own: [...rows[0].querySelectorAll('[data-keep]')].map(t => ({ key: t.dataset.keep, won: t.classList.contains('won'), fresh: !!t.querySelector('.pf-new') })), more: rows[1] ? [...rows[1].querySelectorAll('[data-keep]')].map(t => t.dataset.keep) : [], words: document.querySelector('#profile .ks-words').innerText, build: !!document.querySelector('#profile [data-build]') }; });
  const shut = () => page.evaluate(() => { const b = document.getElementById('pfclose'); if (b) b.click(); });
  for (const [h, first, second] of [['jedi', 'last-lesson', 'archive'], ['mando', 'finding', 'siege'], ['trooper', 'order', 'refuge']]){
    await be(h, {}); let s = await seen();
    check(s.own.length === 6 && !s.own.some(t => t.won || t.fresh) && !s.more.length, `${h}: a new hero has six empty places`); await shut();
    await be(h, { [first]: 1, [second]: 1 }); s = await seen();
    const want = KEEPSAKES[h].filter(K => K.after === first || K.after === second).map(K => h + ':' + K.id).join(), won = s.own.filter(t => t.won);
    check(won.map(t => t.key).join() === want && won.every(t => t.fresh) && !/undefined|\[object|NaN/.test(s.words), `${h}: a profile from before finds what those chapters had left (${want})`); await shut();
    check(await page.evaluate((h) => GAME.keepsakes.keepNews(h).length === 0, h), `${h}: ...and looking at them takes the marks away`);
  }
  await be('mando', {}, { tales: { mando: { did: {}, picks: {}, got: {} }, jedi: { did: { chase: 1 }, picks: { ilsa: 'struck' }, got: { crystal: { d: 20000, w: ['Bram'] } } } } });
  let s = await seen(); check(s.more.join() === 'jedi:crystal', 'what was won in a friend\'s story has a row of its own');
  await page.click('#profile [data-keep="jedi:crystal"]'); s = await seen(); check(/SEVENTH BLADE/.test(s.words) && /With Bram/.test(s.words), '...told by the answers given there, with who was there');
  await shut();

  /* ---------- the ceremony ---------- */
  const at = () => page.evaluate(() => { const c = document.getElementById('ceremony'); return { on: GAME.ceremony.on(), phase: c.dataset.phase, part: (c.querySelector('.cy-part h3') || {}).textContent, text: c.innerText }; });
  const phase = (p) => page.waitForFunction((p) => document.getElementById('ceremony').dataset.phase === p, p, poll);
  const worn = () => page.evaluate(() => (JSON.parse(localStorage.getItem('sw_look')) || {}).jedi || {});
  const built = () => page.evaluate(() => GAME.keepsakes.saberBuilt());

  // with the keys, from the page. Left halfway, it leaves the saber as it was
  await be('jedi', {}); await page.click('#profile [data-keep="jedi:saber"]'); check(await page.evaluate(() => !document.querySelector('#profile [data-build]')), 'a first lightsaber is built in the story: nothing to build it with before');
  await be('jedi', { archive: 1 }); await page.evaluate(() => { const p = GAME.PROFILE.profileOf('jedi'); p.tales = { jedi: { did: { archive: 1 }, picks: {}, got: {} } }; GAME.keepsakes.page('jedi'); }); await page.click('#profile [data-keep="jedi:saber"]'); await page.click('#profile [data-build]');
  let c = await at(); check(c.on && c.phase === 'raise' && !(await built()), 'KEEPSAKES: BUILD IT BY HAND opens the ceremony');
  check(await page.evaluate(() => !!GAME.ceremony.stage.vael), '...with Master Vael at the door');
  await page.keyboard.press('f'); await phase('pick');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Escape');
  check(!(await at()).on && !(await built()) && !(await worn()).saber, 'leaving halfway changes nothing');
  check(await page.evaluate(() => !!document.querySelector('#profile .ks')), '...and comes back to the page it was opened from');
  await page.click('#profile [data-keep="jedi:saber"]'); await page.click('#profile [data-build]');
  await page.keyboard.down('f'); await phase('pick'); await page.keyboard.up('f');
  const names = [];
  for (let i = 0; i < 4; i++){ await page.keyboard.press('ArrowRight'); names.push((await at()).part); await page.keyboard.press('Enter'); }
  check((await at()).phase === 'ready' && new Set(names).size === 4, 'keys: a part chosen for each of the four places (' + names.join(', ') + ')');
  await page.keyboard.press('f'); await phase('lit');
  await page.waitForFunction(() => /breath/.test(document.querySelector('#ceremony .cy-say').textContent), null, poll);
  await phase('end'); await page.keyboard.press('f');
  const w1 = await worn(); check(await built() && !(await at()).on && w1.saber && w1.hilt && w1.emitter && w1.pommel, 'TAKE IT: it is theirs, and worn (' + [w1.saber, w1.hilt, w1.emitter, w1.pommel].join(', ') + ')');
  check((await seen()).own.find(t => t.key === 'jedi:saber').won, '...and stands on the page');

  // with a touch held down, from the page again: no Vael this time
  await page.click('#profile [data-keep="jedi:saber"]'); await page.click('#profile [data-build]'); await phase('raise');
  const mid = async (sel) => { const b = await (await page.waitForSelector(sel)).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const cdp = await page.context().newCDPSession(page), finger = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  await finger('touchStart', await mid('#ceremony [data-hold]')); await phase('pick'); await finger('touchEnd');
  check((await at()).on && (await at()).phase === 'pick', 'touch: held down, the pieces rise');
  check(await page.evaluate(() => document.querySelectorAll('#ceremony .cy-place.set').length === 0 && !GAME.ceremony.stage.vael), '...and letting go picks nothing by itself; nobody is at the door this time');
  const before = (await at()).part; await page.tap('#ceremony .cy-tile:not(.on)'); const after = (await at()).part;
  for (let i = 0; i < 4; i++) await page.tap('#ceremony [data-next]');
  await finger('touchStart', await mid('#ceremony [data-hold]')); await page.waitForTimeout(500); await finger('touchEnd'); await page.waitForTimeout(700);
  check((await at()).phase === 'ready', 'touch: let go too soon, they drift apart again');
  await finger('touchStart', await mid('#ceremony [data-hold]')); await phase('lit'); await finger('touchEnd');
  const t0 = Date.now(); await phase('end'); check(before !== after && !(await at()).text.includes('VAEL') && Date.now() - t0 < 6000, 'built again: a part changed, and nobody speaks');
  await page.tap('#ceremony [data-take]'); check(!(await at()).on, 'touch: taken'); await shut();

  // the builder: SABER on the menu
  const save = await page.evaluate(() => localStorage.getItem('sw_look'));
  const saber = () => page.click('#wbBtn'), free = () => page.evaluate(() => ({ on: GAME.ceremony.on(), free: document.body.classList.contains('saber-builder'), part: (document.querySelector('#ceremony .cy-part h3') || {}).textContent, ask: (document.querySelector('#ceremony .cy-ask') || {}).innerText || '', text: document.getElementById('ceremony').innerText }));
  await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.querySelector('#menubar [data-tab="hero"]').click(); }); await page.waitForTimeout(300);
  await saber(); let f = await free();
  const tiles = await page.evaluate(() => [document.querySelectorAll('#ceremony .cy-tile').length, document.querySelectorAll('#ceremony .cy-tile.shut').length]);
  const aside = () => page.evaluate(() => { GAME.audioInit(); return GAME.MUSIC.debug().aside; });
  check(await aside(), 'builder: the menu music stands aside for its notes');
  check(f.on && f.free && tiles[0] > 15 && tiles[1] > 5 && tiles[1] < tiles[0], `builder: SABER opens it, with every crystal on the shelf (${tiles[0]}, ${tiles[1]} still to earn)`);
  await page.click('#ceremony [data-place="3"]'); await page.click('#ceremony [data-part="knot"]'); await page.click('#ceremony [data-part="spike"]'); f = await free();
  check(/Spike/.test(f.part) && /DUELLISTS/.test(f.ask) && / of 10/.test(f.ask), 'builder: a part still to earn can be tried, and says how to earn it (' + f.ask.replace(/\s+/g, ' ') + ')');
  await page.click('#ceremony [data-done]'); await page.waitForTimeout(100);
  const w2 = await worn(), b2 = JSON.parse(save).jedi; check(!(await free()).on && w2.pommel === 'knot' && ['saber', 'hilt', 'emitter'].every(k => w2[k] === b2[k]), 'builder: DONE keeps the part that is earned, not the one tried, and leaves the rest alone');
  await saber(); await page.waitForFunction(() => GAME.ceremony.stage.raise === 1, null, poll);
  const spot = await page.evaluate(() => { for (let y = 60; y < 420; y += 12) for (let x = 100; x < 900; x += 12) if (GAME.ceremony.pieceAt(x, y, 0) === 'emitter') return [x + 6, y + 6]; });
  await page.mouse.click(...spot); check(await page.evaluate(() => document.querySelector('#ceremony .cy-shelf').dataset.row === 'emitter'), 'builder: a piece clicked in the air is the one to change');
  const was = await page.evaluate(() => GAME.ceremony.stage.turn); await page.mouse.move(500, 90); await page.mouse.down(); await page.mouse.move(600, 90, { steps: 4 }); await page.mouse.up();
  check(await page.evaluate(w => GAME.ceremony.stage.turn > w + 0.5, was), 'builder: a drag turns the pieces');
  await page.keyboard.press('f'); await page.waitForFunction(() => GAME.ceremony.stage.lit === 1, null, poll); await page.keyboard.press('ArrowRight'); check((await free()).on, 'builder: lit, and a part changed while it burns');
  await page.keyboard.press('f'); await page.waitForFunction(() => GAME.ceremony.stage.lit === 0 && GAME.ceremony.stage.join === 0, null, poll); check(true, 'builder: ...and taken apart again');
  await page.keyboard.press('r'); await phase('raise'); f = await free(); check(f.on && !f.free && await aside(), 'builder: the ceremony begins from it, still without the menu music');
  await page.keyboard.press('Escape'); f = await free(); check(f.on && f.free, 'builder: ...and leaving that comes back to it');
  await page.keyboard.press('e'); await page.waitForTimeout(200); check(!(await aside()), 'builder: closed, the music is back');
  check(!(await free()).on && await page.evaluate(() => document.getElementById('forms').classList.contains('open')), 'builder: E turns to the next page');
  await page.keyboard.press('q'); await page.waitForTimeout(200); check((await free()).free, 'builder: ...and Q comes back');
  await page.evaluate(() => { window.__padOn = true; }); await page.waitForTimeout(200);
  const tap = async (b) => { for (const v of [1, 0]){ await page.evaluate(([b, v]) => { __pad.buttons[b] = { pressed: !!v, value: v }; }, [b, v]); await page.waitForTimeout(120); } };
  await tap(13); await tap(15); f = await free(); await tap(13);
  check(await page.evaluate(() => document.querySelector('#ceremony .cy-shelf').dataset.row === 'emitter'), 'builder: controller: down is the next place');
  await tap(1); check(!(await free()).on && (await worn()).hilt !== w2.hilt, 'builder: controller: right changed the grip, and B keeps it');
  await page.evaluate((s) => { window.__padOn = false; localStorage.setItem('sw_look', s); }, save);

  // with a controller, at home
  const press = async (b, ms = 90) => { await page.evaluate(b => { __pad.buttons[b] = { pressed: true, value: 1 }; }, b); await page.waitForTimeout(ms); await page.evaluate(b => { __pad.buttons[b] = { pressed: false, value: 0 }; }, b); await page.waitForTimeout(90); };
  await page.evaluate(() => { GAME.G.mode = 'play'; GAME.hub.startHub('temple'); GAME.G.mode = 'play'; }); await page.waitForTimeout(500);
  await page.evaluate(() => { GAME.ceremony.open(); window.__padOn = true; });
  check((await at()).on, 'at home in the temple it opens too');
  await page.evaluate(() => { __pad.buttons[0] = { pressed: true, value: 1 }; }); await phase('pick'); await page.evaluate(() => { __pad.buttons[0] = { pressed: false, value: 0 }; }); await page.waitForTimeout(120);
  const p0 = (await at()).part; await press(15); const p1 = (await at()).part; await press(14); const p2 = (await at()).part;
  check(p0 !== p1 && p0 === p2, `controller: left and right choose (${p0}, ${p1})`);
  await press(0); await press(0); await press(2); await press(0); await press(0); await press(0);
  check((await at()).phase === 'ready', 'controller: A goes on a place, X goes back one');
  await press(1); check(!(await at()).on, 'controller: B leaves it');
  await page.evaluate(() => { window.__padOn = false; });

  // never during a run
  await page.evaluate(() => { GAME.setSandboxMap('room'); GAME.startSandbox(); GAME.G.mode = 'play'; }); await page.waitForTimeout(300);
  check(await page.evaluate(() => GAME.ceremony.open() === false && !GAME.ceremony.on()), 'it never opens during a run');
} catch(e){ failed = true; console.log('FAIL ' + (e.stack || e)); await page.screenshot({ path: '/tmp/keepsakes-fail.png' }).catch(() => {}); }
await browser.close();
if (errors.length){ failed = true; console.log('errors on the page:\n' + [...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'KEEPSAKES FAILED' : 'KEEPSAKES OK'); process.exit(failed ? 1 : 0);
