// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PORTRAIT SMOKE — your own hero on the loading screen (src/ui/portrait.js), in the BUILT game:
//   · a new player sees the set pictures, and gets their own the moment they change something in the customizer;
//   · an old save gets one for each hero it has dressed, without touching anything, and it is up on the next visit before the
//     game itself has started; each save file has its own;
//   · every way into play goes past it, and a look earned mid-run is on the next loading screen;
//   · the widest things a hero can wear are all in it, on both sides, and a picture framed the old way is taken again;
//   · a broken picture, a wrong one, no database, or a canvas that gives back noise: the set pictures, and the game starts.
//   npm run build && npm run smoke:portrait            (ONLY=new,old,slow,play,wide,bad runs some of it; SHOTS=<dir> saves the screens)

import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), url = pathToFileURL(path.join(root, 'dist/index.html')).href;
const only = (process.env.ONLY || 'new,old,slow,play,wide,bad').split(','), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const check = (ok, what) => { if (!ok){ console.error('FAIL: ' + what); process.exitCode = 1; } else console.log('ok: ' + what); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
// (what reaches furthest out of each hero, to either side and up)
const WIDEST = { jedi: { outerRobe: 'on', guard: 'battle', build: 'broad', hair: 'topknot' }, mando: { shoulders: 'heavy', banner: 'war', jetpack: 'falcon', build: 'heavy', helmod: 'antlers' }, trooper: { shoulders: 'commando', build: 'heavy', hgear: 'antenna', backpack: 'radio' } };
const poll = { timeout: +process.env.WAIT || 90000, polling: 100 }, DRESSED = { jedi: { skin: 'umber' }, mando: { paint: 'stripes' }, trooper: { legion: 'grey' } };

async function visit(save, before, ask = ''){
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } }), errors = [];
  await context.addInitScript((save) => { if (localStorage.getItem('jpt_quality')) return; localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); for (const k in save) localStorage.setItem(k, save[k]); }, save);
  if (before) await context.addInitScript(before);
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url + ask, { waitUntil: 'commit' });
  return { page, errors, context };
}
const up = (page) => page.waitForFunction(() => window.GAME && document.body.classList.contains('booted') && document.getElementById('boot').hidden, null, poll);
// whose picture is up: 'own', 'set', or 'mixed' (never right)
const showing = (page) => page.evaluate(() => Object.fromEntries(['jedi', 'mando', 'trooper'].map(h => {
  const own = [...document.querySelectorAll(`#boot .bt-${h} img`)].map(i => i.src.startsWith('blob:') && i.naturalWidth > 0);
  return [h, own.every(Boolean) ? 'own' : own.some(Boolean) ? 'mixed' : 'set'];
})));
const settled = (page) => page.waitForFunction(() => { const n = GAME.portrait(); return n.have && !n.busy && Object.keys(n.want).every(h => n.have[h] === n.want[h]); }, null, poll);
const kept = (page) => page.evaluate(() => __boot.shelf.then(db => new Promise(ok => { const q = db.transaction('portraits').objectStore('portraits').getAll(); q.onsuccess = () => ok(q.result.map(r => r.dark.size + r.lit.size)); })));
const all = (what) => JSON.stringify({ jedi: what, mando: what, trooper: what });

// (each part closes its game when it is done: left open, half a dozen of them hold 12 GB, and GitHub's machines have 16)
const PARTS = {
  async new(){
    const { page, errors } = await visit({ sw_asktrain: '1' });
    await up(page); await settled(page);
    check(JSON.stringify(await showing(page)) === all('set') && !(await kept(page)).length, 'a new player sees the set pictures');
    await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('cztoggle').click(); });
    await page.waitForFunction(() => document.getElementById('overlay').classList.contains('customizing'), null, poll);
    await page.evaluate(() => { const o = [...document.querySelectorAll('#czrows [data-row="skin"]:not(.sel):not(.locked)')]; o[o.length - 1].click(); });
    await page.waitForTimeout(1500);
    check((await showing(page)).jedi === 'set', 'nothing is taken while still choosing');
    await page.evaluate(() => document.getElementById('czdone').click());
    await settled(page);
    check(JSON.stringify(await showing(page)) === JSON.stringify({ jedi: 'own', mando: 'set', trooper: 'set' }), 'a change in the customizer puts that hero up, and only them');
    await page.evaluate(() => { localStorage.setItem('sw_look', '{}'); GAME.restyle(); });
    await settled(page);
    check((await showing(page)).jedi === 'set' && !(await kept(page)).length, 'back to how they came: the set picture again');
    check(!errors.length, 'no errors ' + errors.slice(0, 1));
    await page.context().close();
  },
  async old(){
    const { page, errors, context } = await visit({ sw_look: JSON.stringify(DRESSED) });
    await up(page); await settled(page);
    check(JSON.stringify(await showing(page)) === all('own'), 'an old save gets a portrait of every hero it dressed');
    const sizes = await kept(page);
    check(sizes.length === 3 && sizes.every(n => n < 120000), 'each is small (' + sizes.map(n => Math.round(n / 1024) + ' KB').join(', ') + ')');
    // the next visit: up while the game is still loading (its own code held back)
    const next = await context.newPage(); next.on('pageerror', e => errors.push(e.stack || e.message)); await page.close();
    await next.addInitScript(() => { window.__early = null; const t = setInterval(() => {
      const im = [...document.querySelectorAll('#boot img')]; if (im.length < 6) return;
      if (im.every(i => i.src.startsWith('blob:'))){ clearInterval(t); window.__early = !document.body.classList.contains('booted'); } }, 5); });
    await next.goto(url, { waitUntil: 'commit' });
    await next.waitForFunction(() => window.__early !== null, null, poll);
    check(await next.evaluate(() => window.__early), 'on the next visit they are up on the first loading screen');
    if (SHOTS) await next.screenshot({ path: path.join(SHOTS, 'first-load.png') });
    await up(next); await settled(next);
    const use = async (n) => { await next.evaluate(() => document.querySelector('#fileline').click()); await next.waitForSelector(`[data-act="use"][data-n="${n}"]`, { state: 'attached' }); await next.evaluate((n) => document.querySelector(`[data-act="use"][data-n="${n}"]`).click(), n);
      await next.waitForFunction((n) => document.getElementById('boot').hidden && document.querySelector('#fileline .fl-file').textContent === 'SAVE FILE ' + n, n, poll); await settled(next); };
    await use(2); check(JSON.stringify(await showing(next)) === all('set'), 'a new save file starts on the set pictures');
    await use(1); check(JSON.stringify(await showing(next)) === all('own'), 'and the first one still has its own');
    check(!errors.length, 'no errors ' + errors.slice(0, 1));
    await context.close();
  },
  async slow(){
    // a start so slow that the page is held for longer than the database is waited for
    const { page, errors, context } = await visit({ sw_look: JSON.stringify({ jedi: DRESSED.jedi }) });
    await up(page); await settled(page);
    const next = await context.newPage(); next.on('pageerror', e => errors.push(e.stack || e.message)); await page.close();
    await next.addInitScript(() => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function(...a){ const q = open.apply(this, a); const t = performance.now(); while (performance.now() - t < 5000); return q; }; });
    await next.goto(url, { waitUntil: 'commit' });
    await next.waitForFunction(() => window.__boot && __boot.first, null, poll);
    check(await next.evaluate(() => __boot.first.sigs.then(s => !!s.jedi)), 'a slow start still finds the kept picture');
    check(!errors.length, 'no errors ' + errors.slice(0, 1));
    await context.close();
  },
  async play(){
    const { page, errors } = await visit({ sw_look: JSON.stringify(DRESSED), sw_asktrain: '1', sw_camp_jedi: '1', sw_camp_mando: '1', sw_camp_trooper: '1' });
    await up(page); await settled(page);
    // (the level waits 1.5 s at most for the picture: a machine with no graphics card needs longer to take one)
    await page.evaluate(() => { const later = window.setTimeout; window.setTimeout = (fn, ms, ...a) => later(fn, ms === 1500 ? 60000 : ms, ...a); });
    // a look changed with no time to take it on the menu, as one earned mid-run is
    for (const [hero, look, mode] of [['jedi', { skin: 'fair', hood: 'up' }, 'endless'], ['mando', { armor: 'white' }, 'sandbox'], ['trooper', { legion: 'red' }, 'training']]){
      const was = await page.evaluate((hero) => { document.getElementById('hero-' + hero).click(); return document.querySelector(`#boot .bt-${hero} img`).src; }, hero);
      const seen = await page.evaluate(async ([hero, look, mode]) => {
        const { G } = GAME; G.hero = hero;
        const picks = JSON.parse(localStorage.getItem('sw_look')); picks[hero] = { ...picks[hero], ...look }; localStorage.setItem('sw_look', JSON.stringify(picks));
        const im = document.querySelector(`#boot .bt-${hero} img`); let at = null;
        await GAME.loadInto(() => { at = { src: im.src, who: document.getElementById('boot').dataset.who, up: !document.getElementById('boot').hidden, ready: im.complete && im.naturalWidth > 0 };
          GAME.setHero(hero); (mode === 'training' ? GAME.startTutorial : GAME.startSandbox)(); });
        return at;
      }, [hero, look, mode]);
      check(seen && seen.up && seen.who === hero && seen.ready && seen.src.startsWith('blob:') && seen.src !== was, `${hero}: a look earned mid-run is on the next loading screen`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'into-' + hero + '.png') });
    }
    check(!errors.length, 'no errors ' + errors.slice(0, 1));
    await page.context().close();
  },
  async wide(){
    const { page, errors, context } = await visit({ sw_look: JSON.stringify(WIDEST) }, null, '?looks=all');
    await up(page); await settled(page);
    // each side of the picture above the blade, and its top: how solid the figure is there
    const read = (page) => page.evaluate(() => Promise.all([...document.querySelectorAll('#boot .bt-fig > img')].map(async (im) => {
      const c = document.createElement('canvas'), n = c.width = c.height = im.naturalWidth, x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const most = (...a) => { const d = x.getImageData(...a).data; let m = 0; for (let i = 3; i < d.length; i += 4) m = Math.max(m, d[i]); return m; };
      return [im.parentNode.className.replace(/bt-fig| /g, ''), most(0, 0, 3, n), most(n - 3, 0, 3, n), most(0, 0, n, 3)];
    })));
    const whole = async (what, on = page) => { for (const [who, l, r, t] of await read(on)) check(l < 9 && r < 9 && t < 9, `${who}: nothing of ${what} is cut off (left ${l}, right ${r}, top ${t})`); };
    await whole('the widest look');
    if (SHOTS) for (const who of ['jedi', 'mando', 'trooper']){
      await page.evaluate((who) => { const b = document.getElementById('boot'); b.hidden = false; b.classList.remove('out', 'full', 'wiping'); b.classList.add('again', 'solo'); b.dataset.who = who; b.style.setProperty('--p', '.95'); }, who);
      await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, 'widest-' + who + '.png') });
    }
    // a picture from before the frame grew
    await page.evaluate(() => __boot.shelf.then(db => new Promise(ok => { const t = db.transaction('portraits', 'readwrite'), s = t.objectStore('portraits'), q = s.get('1:jedi');
      q.onsuccess = () => { const { frame, ...old } = q.result; s.put(old, '1:jedi'); }; t.oncomplete = ok; })));
    const next = await context.newPage(); next.on('pageerror', e => errors.push(e.stack || e.message)); await page.close();
    await next.goto(url + '?looks=all', { waitUntil: 'commit' });
    await next.waitForFunction(() => window.__boot && __boot.first, null, poll);
    check(await next.evaluate(() => __boot.first.sigs.then(s => s.jedi === null && !!s.mando)), 'a picture framed the old way is not shown');
    await up(next); await settled(next);
    check((await showing(next)).jedi === 'own', '...and is taken again');
    // the set pictures, in the same frame
    await next.evaluate(async () => { for (const h of ['jedi', 'mando', 'trooper']) await __boot.figure(h, null); }); await whole('the set picture', next);
    check(!errors.length, 'no errors ' + errors.slice(0, 1));
    await context.close();
  },
  async bad(){
    const look = { sw_look: JSON.stringify({ jedi: DRESSED.jedi }) };
    const cases = {
      'no database': () => { Object.defineProperty(window, 'indexedDB', { get(){ throw new DOMException('no', 'SecurityError'); } }); },
      'a database that never answers': () => { indexedDB.open = () => ({}); },
      'a canvas that gives back noise': () => { const g = CanvasRenderingContext2D.prototype.getImageData; CanvasRenderingContext2D.prototype.getImageData = function(...a){ const d = g.apply(this, a); for (let i = 0; i < d.data.length; i++) d.data[i] = Math.random() * 256; return d; }; },
      'a canvas that can\'t be saved': () => { HTMLCanvasElement.prototype.toBlob = function(cb){ cb(null); }; },
    };
    for (const [name, before] of Object.entries(cases)){   // (one at a time: four games at once are too much without a graphics card)
      const { page, errors, context } = await visit(look, before);
      const db = name.includes('database'); await up(page);
      // (the picture is taken in the game's quiet moments, so a slow machine is given longer; one that must never show gets time to go wrong)
      if (db) await page.waitForFunction(() => document.querySelector('#boot .bt-jedi img').src.startsWith('blob:'), null, poll).catch(() => {}); await page.waitForTimeout(db ? 500 : 6000);
      const s = await showing(page);
      check(s.jedi === (db ? 'own' : 'set') && s.mando === 'set', name + ': ' + (db ? 'own picture for this visit' : 'the set picture'));
      check(!errors.length, name + ': no errors ' + errors.slice(0, 1));
      await context.close();
    }
    // a record that isn't a picture, and one that isn't even a record
    const { page, errors, context } = await visit(look);
    await up(page); await settled(page);
    await page.evaluate(() => __boot.shelf.then(db => new Promise(ok => { const t = db.transaction('portraits', 'readwrite'), s = t.objectStore('portraits');
      s.put({ sig: GAME.portrait().have.jedi, frame: __boot.frame, dark: new Blob(['no']), lit: new Blob(['no']) }, '1:jedi'); s.put('rubbish', '1:mando'); t.oncomplete = ok; })));
    const next = await context.newPage(); next.on('pageerror', e => errors.push(e.stack || e.message)); await page.close();
    await next.goto(url, { waitUntil: 'commit' }); await up(next); await settled(next);
    const s = await showing(next);
    check(s.jedi === 'own' && s.mando === 'set', 'a broken picture is thrown away and taken again');
    check(!errors.length, 'broken pictures: no errors ' + errors.slice(0, 1));
    await context.close();
  },
};
const jobs = only.filter(k => PARTS[k]);
await Promise.all([0, 1].map(async () => { while (jobs.length){ const k = jobs.shift(); try { await PARTS[k](); } catch(e){ check(false, k + ': ' + String(e.stack || e).split('\n').filter(l => !l || /Error|exceed|portrait.mjs/.test(l)).join(' ')); } } }));
await browser.close();
console.log(process.exitCode ? 'PORTRAIT SMOKE FAILED' : 'PORTRAIT SMOKE PASSED');
