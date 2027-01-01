// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CUSTOMIZER LOOKS (testing only): every customizer part option on one hero, one after another (GAME.restyle), whole body:
//   npm run build && node tools/shots/looks.mjs <out-dir> <jedi|mando|trooper>
//   ROWS=hair,beard films only those rows; QS=body=before films the Jedi as he was before the new man; POS=x,y,z where he stands (the trooper's hub
//   wants 0,0,4); VIEWS=front,back; FOV, MIDY, VW, VH frame it
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2], hero = process.argv[3] || 'mando';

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
page.on('pageerror', e => console.log('page error', e.message)); page.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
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
async function frame(file, view, fov = +(process.env.FOV || 34), midy = +(process.env.MIDY || 1.05)){
  await page.evaluate(ms => window.__step(ms), STEP);
  const img = await page.evaluate(([shoot, view, FOV, MIDY]) => {
    const p = GAME.player, g = p.group, c = GAME.camera, V = g.position.constructor;
    p.stam = 999;
    const sp = c.position.clone(), sq = c.quaternion.clone(), sf = c.fov;
    const mid = new V(g.position.x, g.position.y + MIDY, g.position.z);
    const yw = window.__camYaw ?? p.faceYaw, fx = Math.sin(yw), fz = Math.cos(yw), d = 6.2;
    if (view === 'front') c.position.set(mid.x + fx * d - fz * d * 0.35, mid.y + d * 0.12, mid.z + fz * d + fx * d * 0.35);
    else if (view === 'back') c.position.set(mid.x - fx * d + fz * d * 0.3, mid.y + d * 0.2, mid.z - fz * d - fx * d * 0.3);
    else if (view === 'left') c.position.set(mid.x + fz * d, mid.y + d * 0.06, mid.z - fx * d);   // (from his left)
    else c.position.set(mid.x - fz * d, mid.y + d * 0.06, mid.z + fx * d);
    c.lookAt(mid); c.fov = FOV; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (shoot) GAME.gfx.composer.render();
    const img = shoot ? GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.9) : null;
    c.position.copy(sp); c.quaternion.copy(sq); c.fov = sf; c.updateProjectionMatrix(); c.updateMatrixWorld();
    return img;
  }, [!!file, view, fov, midy]);
  if (file) writeFileSync(file, Buffer.from(img.split(',')[1], 'base64'));
}
// LOOKS: every customizer part option, one after another on the one hero (GAME.restyle), front and back
const { CUSTOMIZE } = await import(pathToFileURL(path.join(root, 'src/data/customize.js')).href);
const HEAD = /hair|beard|hood|helm|visor|hgear|signet|marking/i;   // rows also shot as a head close-up (-head.jpg)
const SKIP = new Set(['hilt', 'emitter', 'pommel', 'wear', 'stock', 'finish', 'specialist']);
const rows = CUSTOMIZE[hero].filter(r => r.kind === 'part' && !SKIP.has(r.id) && (!process.env.ROWS || process.env.ROWS.split(',').includes(r.id)));
for (const r of rows) for (const o of r.options){
  const picks = { [hero]: { ...JSON.parse(process.env.EXTRA || '{}'), [r.id]: o.id } };   // EXTRA='{"shoulders":"heavy"}': other picks held the same
  await page.evaluate(picks => { try { localStorage.setItem('sw_look_kept', JSON.stringify(picks)); localStorage.setItem('sw_look', JSON.stringify(picks)); } catch(e){} GAME.restyle(); }, picks);
  for (const v of VIEWS){
    await page.evaluate(pos => { const p = GAME.player; p.group.position.set(...pos); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); GAME.G.yaw = 0; }, POS);
    for (let i = 0; i < 50; i++) await frame(null, v);
    await frame(path.join(out, `${hero}-${r.id}-${o.id}-${v}.jpg`), v);
    if (process.env.PROBE && o.id !== 'none'){ console.log(await page.evaluate(src => (0, eval)(src), process.env.PROBE)); process.exit(0); }
    if (HEAD.test(r.id)) await frame(path.join(out, `${hero}-${r.id}-${o.id}-${v}-head.jpg`), v, 12, 2.05);
  }
}
await browser.close();
