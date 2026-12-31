// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GUN STANCE STILLS (testing only): a gunner per weapon, whole body, front and side, one still per phase:
//   npm run build && node tools/shots/guns.mjs <out-dir> <mando|trooper> [weapons] [phases]
//   weapons: comma list ('-' keeps what he holds: the Jedi's lit saber) (mando: single,dual,carbine,repeater,disruptor,fists; trooper: rifle,pistols,launcher)
//   phases: turn (FILM only: the view swung round and back, from a fixed camera), idle (the rest), aim (the sights up), fire (aimed and firing), guard (RMB held). QS=<text> adds to
//   the page's address, POS=x,y,z where he stands (the trooper's hub wants 0,0,4), VIEWS=front,side,back, DIST=<an index.html>
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2], hero = process.argv[3] || 'mando';
const WEAP = (process.argv[4] || 'single,dual,carbine,fists').split(',');
const PH = (process.argv[5] || 'idle,aim').split(',');
const VIEWS = (process.env.VIEWS || 'front,side').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +(process.env.VW || 420), height: +(process.env.VH || 560) } });
await page.addInitScript((look) => {
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  try { for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('jpt_quality', 'low');
    if (look) localStorage.setItem('sw_look', look); } catch(e){}   // LOOK='{"jedi":{"outerRobe":"on"}}': customizer picks
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
}, process.env.LOOK || '');
page.on('pageerror', e => console.log('page error', e.message));
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href + (process.env.QS ? '?' + process.env.QS : ''));
const run = ms => page.waitForTimeout(ms);
await page.waitForFunction(h => window.GAME && window.GAME.G && document.getElementById('hero-' + h), hero, { timeout: 60000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
for (let i = 0; i < 20 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await run(500);
}
await run(5000);
await page.evaluate(() => { for (const e of GAME.enemies) e.hp = 0; GAME.G.unlocked = new Proxy(GAME.G.unlocked || {}, { get: () => true }); });
await run(1000);
await page.evaluate(() => window.__freeze());
const STEP = 1000 / 30;
const FILM = +(process.env.FILM || 0);   // FILM=<frames>: a clip (every third frame kept) instead of one still
const POS = (process.env.POS || '0,0,-6').split(',').map(Number);
async function frame(file, view){
  await page.evaluate(ms => window.__step(ms), STEP);
  const img = await page.evaluate(([shoot, view, FOV, MIDY]) => {
    const p = GAME.player, g = p.group, c = GAME.camera, V = g.position.constructor;
    p.stam = 999;
    const sp = c.position.clone(), sq = c.quaternion.clone(), sf = c.fov;
    const mid = new V(g.position.x, g.position.y + MIDY, g.position.z);
    const yw = window.__camYaw ?? p.faceYaw, fx = Math.sin(yw), fz = Math.cos(yw), d = 6.2;
    if (view === 'front') c.position.set(mid.x + fx * d - fz * d * 0.35, mid.y + d * 0.12, mid.z + fz * d + fx * d * 0.35);
    else if (view === 'back') c.position.set(mid.x - fx * d + fz * d * 0.3, mid.y + d * 0.2, mid.z - fz * d - fx * d * 0.3);
    else c.position.set(mid.x - fz * d, mid.y + d * 0.06, mid.z + fx * d);
    c.lookAt(mid); c.fov = FOV; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (shoot) GAME.gfx.composer.render();
    const img = shoot ? GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.9) : null;
    c.position.copy(sp); c.quaternion.copy(sq); c.fov = sf; c.updateProjectionMatrix(); c.updateMatrixWorld();
    return img;
  }, [!!file, view, +(process.env.FOV || 34), +(process.env.MIDY || 1.05)]);
  if (file) writeFileSync(file, Buffer.from(img.split(',')[1], 'base64'));
}
for (const w of WEAP){
  const got = w === '-' ? w : await page.evaluate(w => { GAME.switchWeapon(w); return GAME.player.weapon; }, w);
  if (got !== w){ console.log('no weapon', w, 'got', got); continue; }
  for (const ph of PH) for (const v of VIEWS){
    await page.evaluate(pos => { const p = GAME.player; p.group.position.set(...pos); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); GAME.G.yaw = 0; p.blockHeld = false; }, POS);
    for (let i = 0; i < 70; i++){ await page.evaluate(ph => { const p = GAME.player; if (ph === 'guard') p.blockHeld = true; if (ph === 'aim') p.aiming = 1; if (ph === 'fire'){ p.aiming = 1; p.firing = true; } }, ph); await frame(null, v); }
    if (FILM){ const dir = path.join(out, `${hero}-${w}-${ph}-${v}`); mkdirSync(dir, { recursive: true });
      if (ph === 'turn') await page.evaluate(() => { window.__camYaw = GAME.player.faceYaw; });
      for (let i = 0; i < FILM; i++){
        // TURN: the view swung a quarter round to the right and back, then a half turn round (a fixed camera films it)
        if (ph === 'turn' && [20, 80, 140].includes(i)) await page.evaluate(i => { GAME.G.yaw += i === 20 ? -1.6 : i === 80 ? 1.6 : Math.PI; }, i);
        await frame(i % 3 ? null : path.join(dir, String(i / 3).padStart(3, '0') + '.jpg'), v);
      }
      await page.evaluate(() => { window.__camYaw = null; }); }
    else await frame(path.join(out, `${hero}-${w}-${ph}-${v}.jpg`), v);
    await page.evaluate(() => { GAME.player.blockHeld = false; GAME.player.aiming = 0; GAME.player.firing = false; });
  }
}
await browser.close();
