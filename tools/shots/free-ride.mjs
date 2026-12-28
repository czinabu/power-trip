// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FREE RIDE SHOTS — boots the BUILT game into an open zone, drives the hero's own speeder from a spot for a while with nothing drawn, and
// pictures what the player sees then.   npm run build && node tools/shots/free-ride.mjs <out-dir> '<shots>'
//   shots: JSON [[name, x, z, yaw, seconds, keys, look?], …]   keys: "w", "wa", "w+" (+ is the boost) · look: rad the view is turned   (HERO= QUALITY= SIZE= HUD=1 PW_CHROMIUM=)
//   SETUP: JavaScript run before each ride, on the held clock (`GAME.speeder.raid.band(['gun','ram'], 40, 60, 0, 90)` for company)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = path.resolve(process.argv[2] || 'shots-out'), shots = JSON.parse(process.argv[3] || '[]'), hero = process.env.HERO || 'mando';
const [width, height] = (process.env.SIZE || '1280x720').split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width, height } }), errors = []; page.on('pageerror', e => errors.push(e.message + (e.stack || '').split('\n').slice(1, 4).join('\n')));
await page.addInitScript(([h, q]) => {
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen; window.requestAnimationFrame = cb => { if (frozen == null) return raf(cb); queue.push(cb); return queue.length; };
  window.__hold = () => { frozen = real(); }; window.__run = (s) => { for (let i = 0; i < s * 30; i++){ frozen += 1000 / 30; const l = queue; queue = []; for (const cb of l) cb(frozen); } };
  try { for (const k of ['sw_camp_mando', 'sw_camp_jedi', 'sw_camp_trooper', 'sw_trained_' + h, 'sw_asktrain']) localStorage.setItem(k, '1'); for (const w of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + w, '1'); localStorage.setItem('jpt_quality', q); localStorage.setItem('sw_fullscreen', '0'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
}, [hero, process.env.QUALITY || 'medium']);
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href); await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 120000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){ await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } }); await page.waitForTimeout(300); }
await page.evaluate(async () => { const C = GAME.gfx.composer, R = C.render; window.__draw = on => { C.render = on ? R : () => {}; }; window.__draw(false); GAME.zone.startZone('orvane'); GAME.G.sandboxGod = true; window.__hold(); await new Promise(r => setTimeout(r, 400)); window.__run(1); });
if (!process.env.HUD) await page.addStyleTag({ content: 'body > *:not(canvas){ visibility: hidden !important }' });
for (const [name, x, z, yaw, s, ks, look = 0] of shots){
  if (process.env.SETUP) await page.evaluate(process.env.SETUP);
  const img = await page.evaluate(([x, z, yaw, s, ks, look]) => { const { G, player, speeder: { D, free }, keys } = GAME;
    Object.assign(D.free, { x, z, y: 0, yaw, vx: 0, vz: 0, vy: 0 }); player.group.position.set(x + 1, 0, z); if (!player.ride) free.on(); G.yaw = yaw; window.__run(0.5);
    for (const k of ks) if (k !== '+') keys[k] = true; for (let t = 0; t < s; t += 0.25){ if (ks.includes('+')) D.boostT = 1; window.__run(0.25); } G.yaw += look; D.free.seen = G.yaw; D.free.hand = 9; window.__run(0.5); window.__draw(true); window.__run(0.03); window.__draw(false); const img = GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.9); for (const k of ks) keys[k] = false; return img; }, [x, z, yaw, s, ks, look]);
  writeFileSync(path.join(out, name + '.jpg'), process.env.HUD ? await page.screenshot({ type: 'jpeg', quality: 90 }) : Buffer.from(img.split(',')[1], 'base64'));
}
if (errors.length) console.log('page errors:\n' + [...new Set(errors)].join('\n')); await browser.close();
