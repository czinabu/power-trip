// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FILM A FLIGHT (docs/flight.md): out of the helm, off the ground (ONLY=takeoff stops after that), a course on the map, the nose brought onto it, the jump, and the new
// world, a frame at a time on a clock held by hand, so it plays at full speed however slowly it is drawn.
//   npm run build && node tools/shots/flight-film.mjs <dir> [hero] [from] [to]     (FPS=20 W=960 H=540 QUALITY=high)
// Writes <dir>/0001.jpg and on: ffmpeg -framerate 20 -i %04d.jpg out.mp4. Also says what a frame of it costs.
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const [dir, hero = 'jedi', from = 'tython', to = 'jedha'] = process.argv.slice(2), FPS = +(process.env.FPS || 20), HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino' }[hero];
mkdirSync(dir, { recursive: true });
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) } });
page.on('pageerror', e => console.log('page error: ' + e.message));
await page.addInitScript(([q, hub, at]) => {
  try { localStorage.setItem('jpt_quality', q); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_ship_at', JSON.stringify({ [hub]: at })); localStorage.setItem('sw_hubwelcome_' + hub, '1');
    for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('film', 'NotSupportedError')); };
  // (nothing is drawn until the film starts: the way aboard is quick)
  const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer) return; clearInterval(t); const c = g.composer, r = c.render.bind(c); c.render = (...a) => { if (window.FILMING) r(...a); }; }, 20);
}, [process.env.QUALITY || 'high', HUB, from]);
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href); await page.waitForFunction(() => window.GAME && GAME.G, null, { timeout: 60000 });
await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
const inHub = (w) => page.waitForFunction((w) => { const b = document.querySelector('#armory [data-go]'); if (b && b.offsetParent) b.click(); return GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && (!w || GAME.G.hubWing === w); }, w, { timeout: 90000, polling: 300 });
await inHub(''); await page.evaluate(() => GAME.hub.goWing('ship')); await inHub('ship'); await page.waitForTimeout(1500);
await page.evaluate(() => { window.FILMING = true; GAME.flight.state.byHand = true; GAME.flight.start(); GAME.flight.run(0.32, true); }); await page.waitForTimeout(500);
let n = 0;
const film = async (secs, steer, keys = []) => {
  for (const k of keys) await page.keyboard.down(k);
  for (let i = Math.round(secs * FPS); i > 0; i--){
    await page.evaluate(([dt, steer]) => {
      GAME.flight.run(dt, true, (F) => {
        const S = F.S; let r = 0, u = 0;
        if (steer === 'course'){ const d = F.dir.clone().applyQuaternion(S.q.clone().invert()); r = d.z > 0 ? Math.sign(d.x || 1) : Math.max(-1, Math.min(1, d.x * 2.4)); u = d.z > 0 ? 0 : Math.max(-1, Math.min(1, -d.y * 2.4)); } else if (steer) [r, u] = steer;
        S.stick.x += (r - S.stick.x) * 0.1; S.stick.y += (u - S.stick.y) * 0.1;
      });
      for (const a of document.getAnimations()){ a.pause(); a.currentTime = (a.currentTime || 0) + dt * 1000; }
    }, [1 / FPS, steer]);
    await page.screenshot({ path: path.join(dir, String(++n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 });
  }
  for (const k of keys) await page.keyboard.up(k);
};
const map = async (secs) => { for (let i = 0; i < secs * FPS; i++){ await page.evaluate((dt) => { for (const a of document.getAnimations()){ a.pause(); a.currentTime = (a.currentTime || 0) + dt * 1000; } }, 1 / FPS); await page.screenshot({ path: path.join(dir, String(++n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 }); } };
await film(11.6, [0, 0]);   // taking off
if (process.env.ONLY === 'takeoff'){ await film(1.2, [0.2, 0.05], ['w']); await browser.close(); process.exit(0); }
await film(1.6, [0.35, 0.1], ['w']); await film(1.2, [-0.5, -0.15], ['w', 'Shift']);
await page.keyboard.press('m'); await map(0.9); await page.locator(`#hubpanel .gx-w[data-w="${to}"]`).click(); await map(0.8); await page.locator('#hubpanel .hb-o', { hasText: 'SET A COURSE' }).first().click();
for (let i = 0; i < 14 && !(await page.evaluate(() => GAME.flight.state.ready)); i++) await film(0.4, 'course', ['w']);
await film(0.6, 'course', ['w']); await page.keyboard.press('f'); await film(1.7 + 3.4 + 1.15 + 2.6, [0.12, 0]);
// what a frame costs: the draws, and the time spent asking for them (the drawing itself is the graphics card's)
console.log(n + ' frames; a frame: ' + JSON.stringify(await page.evaluate(() => { const r = GAME.gfx.renderer, i = r.info; i.autoReset = false; i.reset(); GAME.flight.run(1 / 60, true); const o = { draws: i.render.calls, triangles: i.render.triangles }; i.autoReset = true; window.FILMING = false; const t = performance.now(); GAME.flight.run(5); o.thinkMs = +((performance.now() - t) / 300).toFixed(3); return o; })));
await browser.close();
