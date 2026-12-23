// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CRASH REPORT SMOKE (src/ui/crash-report.js) on the BUILT game: one error mid-fight waits for the pause screen, then shows
// the small card; an error every frame lets the mouse go and takes the middle of the screen; the report says where the game
// was and holds no address, path or player name; the browser's own notices don't count.
//   npm run build && npm run smoke:crash            (SHOTS=<dir> also saves screenshots)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shots = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const check = (ok, what) => { if (!ok){ console.error('FAIL: ' + what); process.exitCode = 1; } else console.log('ok: ' + what); };
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
await page.addInitScript(() => {
  localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_readcard', '1'); localStorage.setItem('sw_coopname', 'SECRETNAME');
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } } });
});
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=private.example');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('boot').hidden, null, { timeout: 90000, polling: 250 });
const card = () => page.evaluate(() => { const c = document.getElementById('crash'); return !c || c.hidden ? '' : c.className || 'small'; });

await page.evaluate(() => { document.getElementById('overlay').style.display = 'none'; GAME.startSandbox(); GAME.G.mode = 'play'; GAME.G.paused = false; });
await page.evaluate(() => { dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop limit exceeded' })); Promise.reject(new DOMException('x', 'NotAllowedError')); });
await page.waitForTimeout(1200);
check(await card() === '', 'the browser\'s own notices are not a crash');
await page.evaluate(() => { setTimeout(() => { null.oops; }); });
await page.waitForTimeout(1200);
check(await card() === '', 'one error in a fight doesn\'t interrupt it');
await page.evaluate(() => { GAME.G.paused = true; });
await page.waitForFunction(() => document.getElementById('crash') && !document.getElementById('crash').hidden, null, { timeout: 5000, polling: 100 });
check(await card() === 'small', '...the small card waits for the pause'); await shot('crash-small');
await page.click('#crash [data-c="copy"]');
await page.waitForFunction(() => window.__copied, null, { timeout: 5000 });
const text = await page.evaluate(() => window.__copied);
if (shots) console.log(text);
check(/^Power Trip v/.test(text) && /TypeError/.test(text) && /Where: play · \w+ · sandbox/.test(text), 'the report has the version, the error and where the game was');
check(!/file:|peerhost|private\.example|SECRETNAME/.test(text) && !text.includes(root), 'the report has no address, path or name in it');
await page.click('#crash [data-c="close"]');
check(await card() === '', 'closed');

await page.evaluate(() => { GAME.G.paused = false; let n = 0; const f = () => { if (n++ < 40) requestAnimationFrame(f); null.stuck; }; f(); }).catch(() => {});
await page.waitForFunction(() => { const c = document.getElementById('crash'); return !c.hidden && c.className === 'big'; }, null, { timeout: 60000, polling: 100 });
check(true, 'an error every frame takes the middle of the screen'); await shot('crash-big');
await page.click('#crash [data-c="reload"]');
await page.waitForFunction(() => window.GAME && GAME.G && !document.getElementById('crash'), null, { timeout: 90000, polling: 250 });
check(true, 'RELOAD starts the game again');
await browser.close();
