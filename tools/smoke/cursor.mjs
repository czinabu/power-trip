// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CURSOR SMOKE: the upgrade page always has a free cursor. Closing a card (a learned form's, a power's) asks the browser for
// the pointer lock, and the page can open on the very next frame, before a slow browser has answered. On the BUILT game, with
// real clicks and real locks (each request held back LATE ms, as this browser answers at once): a lock that lands under the
// page is let go, one held under it for any other reason goes with the first move of the mouse, and closing the page takes
// it back for the fight.
//   npm run build && npm run smoke:cursor

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const LATE = 250;
let failed = false;

for (const hero of (process.env.HEROES || 'jedi,mando,trooper').split(',')){
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), problems = [];
  const check = (ok, what) => { if (!ok) problems.push(what); };
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  await page.addInitScript(([h, LATE]) => {
    localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_hero', h);
    navigator.getGamepads = () => [];
    window.__locks = 0; document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) window.__locks++; }, true);
    window.__given = 0;   // (requests the browser said yes to. On a slow machine a mouse move can let a lock go before its pointerlockchange has run, which then finds no lock)
    const ask = Element.prototype.requestPointerLock;
    Element.prototype.requestPointerLock = function(...a){ return new Promise((ok, no) => setTimeout(() => Promise.resolve(ask.apply(this, a)).then((v) => { window.__given++; ok(v); }, no), LATE)); };
  }, [hero, LATE]);
  const locked = () => page.evaluate(() => !!document.pointerLockElement);
  const until = (fn, arg, ms = 60000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 });
  try {
    await page.goto(url);
    await until(() => window.GAME && document.body.classList.contains('booted') && document.body.classList.contains('in-menu'));
    // into a chapter, its briefing up (its BEGIN is the button that asks for the lock)
    await page.evaluate(() => {
      const { G } = GAME; for (const id of ['overlay', 'loading']){ const e = document.getElementById(id); if (e) e.style.display = 'none'; }
      document.body.classList.remove('in-menu'); G.mode = 'play'; G.paused = false; GAME.startChapter(1);
    });
    await until(() => document.querySelector('#chapcard.open [data-go]'));
    // the same click closes the card and opens the upgrade page, as a chapter's close does a frame apart
    await page.evaluate(() => {
      const { G } = GAME; G.skillPoints = 2; window.__given = 0;
      document.querySelector('#chapcard.open [data-go]').addEventListener('click', () => { window.__opened = GAME.openSkillTree(); });
    });
    await page.click('#chapcard.open [data-go]');
    await until(() => window.__given > 0, null, 15000);   // (the late lock did land)
    await page.waitForTimeout(1500);
    check(await page.evaluate(() => window.__opened && document.getElementById('skilltree').style.display === 'flex'), 'the upgrade page is not up');
    check(!await locked(), 'the cursor is locked behind the upgrade page');
    // a page that came up without letting go of a lock already held
    await page.evaluate(() => { const { G } = GAME; if (GAME.cutscene && G.cutscene) GAME.cutscene.skipScene(); window.__locks = 0; G.skillSelect = false; GAME.gfx.renderer.domElement.requestPointerLock(); });
    await until(() => window.__locks > 0, null, 15000); await page.evaluate(() => { GAME.G.skillSelect = true; });
    for (let i = 0; i < 5; i++) await page.mouse.move(300 + i * 9, 200 + i * 5);
    await until(() => !document.pointerLockElement, null, 8000).catch(() => {});
    check(!await locked(), 'moving the mouse did not free the cursor');
    // a real click on CONTINUE closes it and takes the cursor back for the fight
    if (!await locked()){
      await page.click('#continueBtn');
      await until(() => !!document.pointerLockElement, null, 15000).catch(() => {});
      check(await locked(), 'closing the page did not take the cursor back');
      check(await page.evaluate(() => !GAME.G.skillSelect && document.getElementById('overlay').style.display !== 'flex'), 'play did not go on after the page');
    }
  } catch (e){ problems.push('script: ' + e.message.split('\n').slice(0, 4).join(' | ')); }
  await page.close();
  console.log(`${problems.length ? 'FAIL' : 'ok  '} cursor as the ${hero}`);
  for (const p of problems) console.log('     ' + p);
  if (problems.length) failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
