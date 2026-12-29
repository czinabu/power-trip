// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HITCH RECORDER (engine/hitches.js) on the BUILT game: with ?hitches it records a walk from the hall into the training
// wing, notes a frame made late on purpose, and F9 hands the report over; without it there is no recorder at all.
//   npm run build && npm run smoke:hitches      (OUT=file keeps the report, ROUTE=all walks every room)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import { writeFileSync, readFileSync } from 'fs';
import path from 'path';
import { TEMPLE_PASSAGES as WAYS } from '../../src/data/temple-layout.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], poll = { timeout: 90000, polling: 200 };
const must = (ok, what) => { if (!ok) throw new Error(what); console.log('ok   ' + what); };
let ok = false;
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_hubwelcome_temple: '1', sw_camp_jedi: '1' })) localStorage.setItem(k, v);
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('smoke test', 'NotSupportedError'));
  });
  await page.goto(url); await page.waitForFunction(() => window.GAME && GAME.G, null, poll);
  must(await page.evaluate(() => !document.getElementById('hitches') && !window.__hitchReport), 'no recorder in the ordinary game');
  await page.goto(url + '?hitches'); await page.waitForFunction(() => window.GAME && GAME.G && window.__hitchReport, null, poll);
  await page.$eval('#hero-jedi', el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
  await page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && GAME.G.hubWing === 'hall', null, poll);
  const go = async (x, z, straight) => {   // (straight: down a passage. Its far door may be shut still, and looking for a way round one takes the page seconds)
    await page.evaluate(([x, z, straight]) => {   // W held, and the view turned to the next point of the way there
      const p = GAME.player.group.position, r = straight ? [] : GAME.navRoute(p.x, p.z, x, z, 0, 90000) || []; r.push([x, z]);
      clearInterval(window.__steer); window.__there = false; GAME.keys.w = true;
      window.__steer = setInterval(() => { while (r.length && Math.hypot(r[0][0] - p.x, r[0][1] - p.z) < 1.4) r.shift(); if (!r.length){ GAME.keys.w = false; window.__there = true; clearInterval(__steer); } else GAME.G.yaw = Math.atan2(r[0][0] - p.x, r[0][1] - p.z); }, 16);
    }, [x, z, straight]);
    await page.waitForFunction(() => window.__there, null, { timeout: 60000, polling: 100 });
  };
  const way = process.env.ROUTE === 'all' ? ['hall', 'archives', 'trophies', 'council', 'landing', 'council', 'forge', 'training', 'hall'] : ['hall', 'training'];
  for (let i = 1; i < way.length; i++){
    const c = WAYS.find(c => [c.a, c.b].includes(way[i - 1]) && [c.a, c.b].includes(way[i])), on = c.a === way[i - 1] ? 1 : -1, put = (t) => c.axis === 'x' ? [t, c.along] : [c.along, t];
    await go(...put((on > 0 ? c.lo : c.hi) - on * 9)); await go(...put((on > 0 ? c.hi : c.lo) + on * 6), true);
  }
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => { const t = performance.now(); while (performance.now() - t < 700); done(); })));
  await page.waitForTimeout(500);
  const text = await page.evaluate(() => __hitchReport());
  if (process.env.OUT) writeFileSync(process.env.OUT, text);
  must(/rooms hall .*training/.test(text), 'the walk through both rooms is in the report');
  must(/room loading: longest turn/.test(text), 'so is the room loading');
  must(text.split('\n').some(l => +(l.split(' | ')[1] || 0) >= 700), 'and a frame held up for 700 ms on purpose');
  const saved = page.waitForEvent('download', { timeout: 8000 }).then(async d => readFileSync(await d.path(), 'utf8'), () => null);
  await page.keyboard.press('F9');
  await page.waitForFunction(() => /COPIED|SAVED/.test(document.getElementById('hitches').textContent), null, poll);
  const copied = /COPIED/.test(await page.evaluate(() => document.getElementById('hitches').textContent));
  must(copied || /POWER TRIP hitch report/.test(await saved || ''), 'F9 hands the report over (' + (copied ? 'copied' : 'as a file') + ')');
  if (errors.length) throw new Error('page errors: ' + errors.join(' / '));
  ok = true;
} catch (e){ console.log('FAIL hitch recorder\n' + (e.stack || e)); }
await browser.close();
process.exit(ok ? 0 : 1);
