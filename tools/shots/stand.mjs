// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STAND CAPTURE (testing only): boots the BUILT game to the title screen and shoots each hero on the customizer stand
// over a few seconds (the Jedi cycles his forms' guards and the at-ease stand between them), for checking the idle poses:
//   npm run build && node tools/shots/stand.mjs <out-dir> [jedi,mando,trooper] [shots] [every-ms]
//   (DIST=<an index.html> shoots another build; CHROMIUM=<a Chromium binary>)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import { mkdirSync } from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] || 'shots/stand');
const heroes = (process.argv[3] || 'jedi,mando,trooper').split(',');
const N = +(process.argv[4] || 4), EVERY = +(process.argv[5] || 1500);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of heroes){
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } } catch(e){}
  });
  page.on('pageerror', e => console.log(hero, 'ERR', e.message));
  await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href);
  await page.waitForFunction(() => window.GAME && document.getElementById('hero-jedi'), null, { timeout: 120000 });
  await page.evaluate(h => document.getElementById('hero-' + h).click(), hero);
  await page.waitForTimeout(6000);
  // (the menu's panels hidden, so the stand shows whole)
  await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.style) el.style.visibility = 'hidden'; });
  for (let i = 0; i < N; i++){
    await page.screenshot({ path: path.join(out, `${hero}-${i}.png`), clip: { x: 860, y: 150, width: 460, height: 720 } });
    await page.waitForTimeout(EVERY);
  }
  console.log('shot', hero);
  await page.close();
}
await browser.close();
