// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB'S PANELS — boots the BUILT game, walks a hero to every station of their hub and ship, and saves a shot of each
// panel (the map, the mission table, the forge…). For checking ui/hub-ui.js and styles/heroes/hub.css before and after.
//   npm run build && node tools/shots/hub-panels.mjs [outDir] [jedi,mando,trooper]
//   (SIZE=1280x720; PHONE=1: a phone on its side, PHONE=up: held upright; ONLY=map,table: just those stations;
//   STORY=1: the first campaign beaten; WORDS=1: print each panel's word count; PW_CHROMIUM a Chromium binary)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import { mkdirSync } from 'fs';
import path from 'path';
import { noPhoneCard } from '../no-phone-card.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] || 'shots');
const heroes = process.argv[3] ? process.argv[3].split(',') : ['jedi', 'mando', 'trooper'];
const [w, h] = (process.env.SIZE || '1280x720').split('x').map(Number), ph = process.env.PHONE;
const view = ph ? { viewport: ph === 'up' ? { width: 390, height: 844 } : { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DPR || 1 };
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
for (const hero of heroes){
  const page = await browser.newPage(view);
  await noPhoneCard(page);
  await page.addInitScript((story) => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_readcard', '1');
      for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_trained_' + h, '1'); if (story) localStorage.setItem('sw_camp_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
  }, !!process.env.STORY);
  page.on('pageerror', e => errors.push(hero + ': ' + e.message));
  await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href);
  await page.waitForFunction(() => window.GAME && GAME.G && GAME.gfx && GAME.gfx.composer, null, { timeout: 30000 });
  // (the game behind the panel is drawn only for the picture: with no graphics card each frame takes most of a second)
  await page.evaluate(() => { const c = GAME.gfx.composer, r = c.render; let left = 0; c.render = function(...a){ if (left > 0){ left--; return r.apply(this, a); } }; window.drawFor = (n) => { left = n; }; });
  await page.$eval('#hero-' + hero, el => el.click());
  await page.$eval('#mode-temple', el => el.click());
  await page.$eval('#goText', el => el.click());
  const home = (w) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), w, { timeout: 90000 }).then(() => page.waitForFunction(() => { const b = document.getElementById('boot'); return !b || !b.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }, null, { timeout: 30000 }).catch(() => {}));
  await home();
  await page.waitForTimeout(1500);
  const stops = await page.evaluate(() => Object.entries(GAME.hub.wings).flatMap(([w, W]) => W.stations.filter((s, i) => s.act !== 'travel' || s.id === 'map').map(s => ({ w, id: s.id, x: s.x, z: s.z }))));
  const up = () => page.evaluate(() => ['#hubpanel.open', '#duelpanel.open', '#overlay.hubpage'].find(q => document.querySelector(q)) || null);   // (a one-page station opens its page at once)
  for (const s of stops){
    if (only && !only.includes(s.id)) continue;
    if (await page.evaluate(() => GAME.G.hubWing) !== s.w){ await page.evaluate((w) => GAME.hub.goWing(w), s.w); await home(s.w); }
    await page.evaluate(([x, z]) => { const { G, player } = GAME, px = x + 1.3, pz = z + 1.1; player.group.position.set(px, 0.6, pz); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; G.yaw = player.faceYaw = Math.atan2(x - px, z - pz); }, [s.x, s.z]);
    await page.waitForFunction(() => document.getElementById('hubp').classList.contains('on'), null, { timeout: 15000 }).catch(() => {});
    for (let i = 0; i < 4 && !(await up()); i++){ await page.keyboard.press('f'); await page.waitForTimeout(500); }
    const at = await up();
    if (!at){ console.log(hero, s.id, 'did not open'); continue; }
    await page.evaluate(() => drawFor(2)); await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(out, `${hero}-${s.id}.png`) });
    if (process.env.WORDS && at === '#hubpanel.open') console.log(hero, s.id, await page.evaluate(() => { const b = document.querySelector('#hubpanel .hb-box'); return b.innerText.split(/\s+/).filter(Boolean).length + ' words' + (b.scrollHeight > b.clientHeight + 1 ? ' · scrolls' : ''); }));
    if (at === '#hubpanel.open') await page.$eval('#hubpanel [data-x]', el => el.click());
    else if (at === '#duelpanel.open') await page.$eval('#duelpanel [data-a="x"]', el => el.click());
    else { await page.keyboard.press('Escape'); await home(); }
    await page.waitForTimeout(150);
  }
  await page.close();
}
await browser.close();
if (errors.length){ console.log([...new Set(errors)].join('\n')); process.exitCode = 1; }
