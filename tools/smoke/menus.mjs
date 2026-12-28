// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MENUS SMOKE — boots the BUILT game on the home screen and walks the menu bar (ui/menubar.js) as each hero: every mode in
// the open, the four tabs and every page with Q / E, Esc back to PLAY one step at a time, 1 2 3 for the hero, the arrows
// and Enter with the ring; then the same bar over the pause screen; then all of it again on a stand-in controller.
//   npm run build && npm run smoke:menus            (SHOTS=<dir> also saves screenshots; HEROES=jedi,mando,trooper)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';
import { statfsSync } from 'fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href, SHOTS = process.env.SHOTS;
// (the whole Chromium, not Playwright's slim headless shell: while a level is built the shell piles up 5 to 10 GB, which shut GitHub's
// machine down part way through. The whole one, which is what a player has, stays under 3)
const launch = () => chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const BENCH = { jedi: 'SABER', mando: 'FORGE', trooper: 'LOCKER' }, MAST = { jedi: 'MASTERY', mando: 'ARMORY', trooper: 'ARMORY' };
let failed = false, step = '';

// on GitHub: every 10 s, the memory left on the machine and what takes the most, since running out of it shuts the machine down
if (process.env.CI){
  const t0 = Date.now(), ps = () => { try { return execSync("ps -eo pcpu,rss,args --sort=-rss | grep -v 'ps -eo' | head -5").toString().split('\n').slice(1, 5).map(l => { const m = l.trim().match(/^(\S+)\s+(\S+)\s+(\S+)(.*)/); return m ? `${path.basename(m[3])}${(m[4].match(/--type=(\S+)/) || ['', ''])[1] && ':' + m[4].match(/--type=(\S+)/)[1]} ${Math.round(m[2] / 1024)}M ${m[1]}%` : ''; }).join(', '); } catch(e){ return ''; } };
  const disk = () => { try { const d = statfsSync('/tmp'); return Math.round(d.bavail * d.bsize / 2 ** 30) + 'G disk'; } catch(e){ return ''; } };
  setInterval(() => console.log(`     (${Math.round((Date.now() - t0) / 1000)} s, after "${step}": ${Math.round(os.freemem() / 2 ** 20)}M free of ${Math.round(os.totalmem() / 2 ** 20)}M, ${disk()}, load ${os.loadavg()[0].toFixed(1)} on ${os.cpus().length} · ${ps()})`), 10000).unref();
}

async function run(hero){
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const problems = [], check = (ok, what) => { if (!ok) problems.push(what); };
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  await page.addInitScript((h) => {
    localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_hero', h);
    for (const x of ['jedi', 'mando', 'trooper']) localStorage.setItem('sw_camp_' + x, '1');
    const gp = { id: 'stand-in', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = gp; navigator.getGamepads = () => window.__padOn ? [gp] : [];
  }, hero);
  // a slow machine draws only a few frames a second, so nothing here trusts a fixed time: a press lasts until the game has
  // drawn past it, and a check looks again until it holds or 10 s are up
  const frames = (n = 2) => page.evaluate((n) => new Promise(done => { const f = () => n-- > 0 ? requestAnimationFrame(f) : done(); f(); }), n);
  const wait = async (ms = 160) => { await page.waitForTimeout(ms); await frames(); };
  const until = async (fn, good) => { const t0 = Date.now(); let v = await fn(); while (!good(v) && Date.now() - t0 < 10000){ await page.waitForTimeout(100); v = await fn(); } return v; };
  const soon = async (fn, good, what) => { const v = await until(fn, good); check(good(v), what + ': ' + v); return v; };
  const key = async (k) => { await page.keyboard.press(k); await wait(); };
  const at = () => page.evaluate(() => {
    const bar = document.getElementById('menubar'), vis = getComputedStyle(bar).display !== 'none';
    const row = bar.classList.contains('pages') ? '#mbpages' : '#mbtabs', on = document.querySelector(row + ' .on');
    return !vis ? 'no bar' : (bar.classList.contains('pages') ? 'page ' : 'tab ') + (on ? on.textContent.trim() : '?');
  });
  const is = async (want, what) => { step = what + ' → ' + want; const now = await until(at, v => v === want); check(now === want, `${what}: ${now}, not ${want}`); };
  const heroNow = () => page.evaluate(() => GAME.G.hero);
  const padPress = async (i) => { await page.evaluate((i) => { __pad.buttons[i] = { pressed: true, value: 1 }; }, i); await wait(140); await page.evaluate((i) => { __pad.buttons[i] = { pressed: false, value: 0 }; }, i); await wait(180); };
  const ring = () => page.evaluate(() => { const e = document.querySelector('.padfocus'); return e ? e.id || e.dataset.page || e.dataset.tab || e.className : null; });
  // THE CUSTOMIZER: every row on a tab, UNDO, the locked ones folded, and a turntable that stops when told to (ui/customizer.js)
  const customizer = async () => {
    step = 'the customizer';
    const info = () => page.evaluate(() => GAME.homeStage.info()), press = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
    const rows = () => page.evaluate(() => [...document.querySelectorAll('#czrows .cz-val')].map(e => e.dataset.worn).join('|'));
    check(await page.evaluate(() => getComputedStyle(document.getElementById('goText').parentElement).display === 'none'), 'BEGIN shows under the customizer');
    check(await page.evaluate(() => { const o = document.getElementById('overlay'), d = document.getElementById('czdone').getBoundingClientRect(); return o.scrollHeight <= o.clientHeight + 1 && d.bottom <= innerHeight; }), 'the customizer runs off the screen');
    await soon(async () => (await info()).near, v => v > 0.9, 'the first tab comes in close');
    for (const [width, height] of [[1280, 720], [1100, 700], [960, 540], [800, 600], [844, 390], [390, 844]]){   // the switches under the hero never cover a button
      await page.setViewportSize({ width, height }); await frames();
      const over = await page.evaluate(() => { const box = (e) => e.getBoundingClientRect(), of = (q) => [...document.querySelectorAll(q)].map(e => [e, box(e)]);
        const out = of('#czstage .btn').filter(([, a]) => a.left < 0 || a.right > innerWidth || a.bottom > innerHeight).map(([e]) => e.textContent + ' off the screen');
        for (const [s, a] of of('#czstage .btn')) for (const [b, r] of of('.cz-actions .btn, #czparts span, #czhero span')) if (a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom) out.push(s.textContent + ' over ' + b.textContent);
        return out; });
      check(!over.length, `the customizer at ${width}x${height}: ${over}`);
    }
    await page.setViewportSize({ width: 1280, height: 720 }); await frames();
    const seen = [];
    for (const t of await page.evaluate(() => [...document.querySelectorAll('[data-part]')].map(e => e.dataset.part))){
      await press(`[data-part=${t}]`);
      seen.push(...await page.evaluate(() => [...document.querySelectorAll('#czrows [data-row]')].map(e => e.dataset.row)));
    }
    for (const id of { jedi: ['skin', 'outfit', 'robe', 'world', 'wear'], mando: ['helmet', 'cape', 'armor', 'paint', 'wear'], trooper: ['helmet', 'gear', 'legion', 'world', 'wear'] }[hero]) check(seen.includes(id), 'no tab shows the row ' + id);
    const was = await rows();
    await press('#czrows [data-row=wear]:not(.sel)'); check(await rows() !== was, 'a pick changes nothing');
    await press('#czundo'); check(await rows() === was, 'UNDO does not bring the look back');
    if (hero === 'jedi') check(!(await info()).lit, 'the blade is lit while dressing');
    await soon(async () => (await info()).ring, v => v > 0.9, 'the turntable is lit');
    const spins = async () => { const a = (await info()).turn; await page.waitForTimeout(1500); await frames(); return Math.abs((await info()).turn - a); };
    await soon(spins, v => v > 0.05, 'the turntable turns');
    await press('[data-stand=turn]');
    await soon(spins, v => v < 0.002, 'TURNTABLE OFF stops it');
    check(!(await info()).ring, 'its ring stays lit');
    const face = (await info()).turn; await page.mouse.move(1000, 300); await page.mouse.down(); await page.mouse.move(1100, 300, { steps: 4 }); await page.mouse.up(); await frames();
    check(Math.abs((await info()).turn - face) > 0.5, 'a drag no longer turns the hero');
    check(await page.evaluate(() => localStorage.getItem('sw_turntable')) === '0', 'the choice is not kept');
    await press('[data-stand=turn]');
    await page.evaluate(() => { __padOn = true; window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: __pad })); }); await wait(300); const part = () => page.evaluate(() => document.querySelector('[data-part].on').dataset.part);
    await press('[data-part=wear]'); await padPress(7); await soon(part, v => v === 'colours', 'the pad\'s RT turns the tabs');
    await page.evaluate(() => { __padOn = false; window.dispatchEvent(new Event('gamepaddisconnected')); }); await wait();
    await press('#czreset');
  };
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.GAME && document.body.classList.contains('booted') && document.body.classList.contains('in-menu'), null, { timeout: 60000, polling: 200 });
    await page.evaluate((h) => document.getElementById('hero-' + h).click(), hero); await wait(400);

    // PLAY: every mode in the open, inside the window
    await is('tab PLAY', 'the home screen opens on PLAY');
    const hid = await page.evaluate(() => ['temple', 'campaign', 'mission', 'gate', 'arcade', 'endless', 'sandbox', 'training'].filter(m => {
      const r = document.getElementById('mode-' + m).getBoundingClientRect(); return r.width < 20 || r.top < 0 || r.bottom > innerHeight; }));
    check(!hid.length, 'modes out of view on PLAY: ' + hid);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-play.png') });

    // the hero stands on the ground: both soles level and on it, and a Jedi's blade never pointing into the lens (ui/showcase.js standFeet, faceBlade)
    const stand = await until(() => page.evaluate(() => GAME.homeStage.info()), i => i.hero === hero && i.seen && i.step.every((t, k) => t >= 0 || Math.abs(i.low[k]) < 0.015) && i.step.some(t => t < 0));
    check(stand.hero === hero && stand.seen, 'no place shown behind the hero');
    check(stand.step.every((t, k) => t >= 0 || (Math.abs(stand.low[k]) < 0.015 && stand.tilt[k] < 0.02)), 'feet off the ground: ' + stand.low + ' tilt ' + stand.tilt);
    check(hero !== 'jedi' || (await until(() => page.evaluate(() => GAME.homeStage.info().blade), b => b < 0.95)) < 0.95, 'the blade points at the camera');
    // night falls there while the story is in its dark chapters: the hero's next chapter, from a save
    const hour = async (id) => { await page.evaluate(([hero, id]) => { localStorage.setItem('sw_save_auto', JSON.stringify({ v: 1, at: Date.now(), hero, run: { hero, chapter: 0, chapterId: id } })); GAME.homeStage.menu(); }, [hero, id]); return page.evaluate(() => GAME.homeStage.info().night); };
    const dark = { jedi: 'siege', mando: 'refuge', trooper: 'order' }[hero];
    check(await hour(dark), 'day behind the hero in a dark chapter, ' + dark); check(!(await hour('hoth')), 'night behind the hero on Hoth');
    await page.evaluate(() => { localStorage.removeItem('sw_save_auto'); GAME.homeStage.menu(); }); await frames();

    // the tabs, round with E and back with Q
    for (const t of ['HERO', 'ONLINE', 'SYSTEM', 'PLAY']){ await key('e'); await is('tab ' + t, 'E'); }
    for (const t of ['SYSTEM', 'ONLINE', 'HERO']){ await key('q'); await is('tab ' + t, 'Q'); }

    // presses quicker than the screen draws (a slow machine, or quick hands): each one still counts
    const quick = await page.evaluate(() => ['e', 'e', 'q', 'q'].map(k => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); return document.querySelector('#mbtabs .on').dataset.tab; }).join());
    check(quick === 'online,system,online,hero', 'four quick presses: ' + quick); await wait(); await is('tab HERO', 'after four quick presses');

    // the HERO pages: in from a tile, round the row, out to the tab, then PLAY
    await page.click('#cztoggle'); await wait(); await is('page APPEARANCE', 'the APPEARANCE tile');
    await customizer();
    for (const t of [BENCH[hero], MAST[hero], 'PROFILE', 'CODEX', 'APPEARANCE']){ await key('e'); await is('page ' + t, 'E in the hero pages');
      check(await page.evaluate(() => [...document.querySelectorAll('#forms.open,#profile.open,#codex.open,#settings.open')].length <= 1), t + ' opened over another page'); }
    await key('Escape'); await is('tab HERO', 'Esc from a hero page');
    await key('Escape'); await is('tab PLAY', 'Esc from the HERO tab');

    // the SYSTEM pages
    await page.click('#menubar [data-tab=system]'); await wait(); await page.click('#settoggle'); await wait(); await is('page SETTINGS', 'the SETTINGS tile');
    for (const t of ['CONTROLS', 'SAVE FILES', 'ROADMAP', 'SETTINGS']){ await key('e'); await is('page ' + t, 'E in the system pages'); }
    await page.click('#mbback'); await wait(); await is('tab SYSTEM', 'the bar\'s back'); await key('Escape');

    // the hero from anywhere, and the arrows with Enter
    for (const [k, h] of [['1', 'jedi'], ['2', 'mando'], ['3', 'trooper'], [String(['jedi', 'mando', 'trooper'].indexOf(hero) + 1), hero]]){ await key(k); await soon(heroNow, v => v === h, `key ${k} picked`); }
    await key('ArrowDown'); await soon(ring, v => v === 'mode-temple', 'the first arrow puts the ring on the first row');
    await key('ArrowDown'); await soon(ring, v => /^mode-(campaign|mission|gate)$/.test(v || ''), 'the next arrow goes down to the story');
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('pad-focus', { detail: document.getElementById('mode-campaign') })));
    await key('Enter'); await soon(() => page.isVisible('#diffselect'), v => v, 'Enter opens the ready step');
    await soon(ring, v => v === 'goText', 'the ring waits on BEGIN');
    await key('Escape'); await soon(() => page.isVisible('#mode-campaign'), v => v, 'Esc goes back to the modes');

    // a controller: bumpers, triggers, B
    await page.evaluate(() => { window.__padOn = true; window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: __pad })); }); await wait(300);
    await padPress(5); await is('tab HERO', 'RB');
    await soon(ring, v => !!v, 'the ring shows on the tab\'s first tile');
    await padPress(0); await soon(at, v => /^page /.test(v), 'A opens the tile');
    const a = await at(); await padPress(5); await soon(at, v => v !== a, 'RB turns to the next page');
    await padPress(1); await is('tab HERO', 'B from a page'); await padPress(1); await is('tab PLAY', 'B from the tab');
    const was = await heroNow(); await padPress(7); await soon(heroNow, v => v !== was, 'RT changes the hero'); await padPress(6); await soon(heroNow, v => v === was, 'LT changes it back');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-pad.png') });
    await page.evaluate(() => { window.__padOn = false; window.dispatchEvent(new Event('gamepaddisconnected')); }); await wait();

    // over the pause screen: the pages that belong there, and back to PAUSED
    await page.mouse.move(600, 400); await page.mouse.move(640, 420);
    await page.click('#mode-training'); await page.click('#goText');
    await page.waitForFunction(() => { const f = document.querySelector('#forms.open [data-go]'); if (f) f.click(); return GAME.G.mode === 'play' && !GAME.G.paused; }, null, { timeout: 60000, polling: 300 });
    await wait(600);
    for (let i = 0; i < 4 && !await page.evaluate(() => document.getElementById('overlay').classList.contains('st-pause')); i++){ await page.keyboard.press('Tab'); await wait(500); }
    await is('no bar', 'the pause screen itself');
    await page.click('#settoggle'); await wait(); await is('page SETTINGS', 'settings over the pause screen');
    await key('e'); await is('page CONTROLS', 'E over the pause screen'); await key('e'); await is('page SETTINGS', 'only the pages that belong there');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-pause-settings.png') });
    await page.click('#mbback'); await wait(); await is('no bar', 'back to PAUSED');
    check(await page.evaluate(() => GAME.G.paused && document.getElementById('overlay').classList.contains('st-pause')), 'still paused after closing a page');
  } catch (e){ problems.push('script (line ' + ((e.stack || '').match(/menus\.mjs:(\d+)/) || ['', '?'])[1] + '): ' + e.message.split('\n').slice(0, 4).join(' | ')); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-stuck.png') }).catch(() => {}); }
  await browser.close();
  console.log(`${problems.length ? 'FAIL' : 'ok  '} menus as the ${hero}`);
  for (const p of problems) console.log('     ' + p);
  if (problems.length) failed = true;
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')) await run(h);   // one at a time: each draws the whole stand in software
process.exit(failed ? 1 : 0);
