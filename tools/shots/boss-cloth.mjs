// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BOSS CLOTH CHECK (testing only): stages a final boss in the sandbox on a held clock, walks, runs, turns and blasts him,
// then lets him fight, filming his cape and measuring it:
//   npm run build && node tools/shots/boss-cloth.mjs <out-dir> <vexis|kharel|marshal|magistrate>    (DIST=<an index.html>)
//   HZ=144 another frame rate · FILM=0 measures only
// bad: broken points · far: the furthest any point strays from its joint (m)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] || path.join(root, 'shots-cloth'), id = process.argv[3] || 'vexis';
const HZ = +(process.env.HZ || 60), FILM = process.env.FILM !== '0', EVERY = Math.max(1, Math.round(HZ / 10));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
await page.addInitScript(() => {
  let seed = 1234567; Math.random = () => ((seed = Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6D2B79F5 >>> 0) % 1000000) / 1000000;
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__real = real;
  window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  try { localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('jpt_quality', 'high'); localStorage.setItem('sw_asktrain', '1');
        localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_trained_jedi', '1'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
});
page.on('pageerror', e => console.log('page error', e.message, (e.stack || '').split('\n')[1]));
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 180000 });
await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 180000 });
await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 30 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await page.waitForTimeout(500);
}
await page.waitForTimeout(3000);
const info = await page.evaluate(id => {
  GAME.sandboxClear && GAME.sandboxClear(); for (const e of GAME.enemies) e.hp = 0;
  GAME.player.hp = GAME.player.maxHp = 1e6; GAME.G.sandboxGod = true;
  window.__freeze();
  const comp = GAME.gfx.composer; window.__draw = comp.render.bind(comp); comp.render = () => {};
  for (let i = 0; i < 30; i++) window.__step(16.7);
  GAME.spawnFinale(id, { x: 0, z: -6 });
  const e = window.__e = GAME.enemies[GAME.enemies.length - 1], K = e.group.userData.capes;
  return `${e.type} ${K ? K.cloth.map(C => C.W + 'x' + C.Hn).join(' ') + `, ${K.pins.length} sewn on` : 'no cloth'}`;
}, id);
console.log(`${id}: ${info}`);
if (FILM) mkdirSync(out, { recursive: true });
let shot = 0;
// move: metres a second along his facing (null: he fights), turn: radians a second
async function phase(name, secs, move, turn = 0, side = 2.6){
  const r = await page.evaluate(([n, ms, EVERY, FILM, move, turn, side]) => {
    const e = window.__e, g = e.group, c = GAME.camera, K = g.userData.capes, imgs = [];
    let bad = 0, far = 0; e.dummy = move != null;
    if (move != null && window.__yaw == null){ window.__yaw = 0; window.__at = { x: 0, z: -6 }; }
    if (move == null) GAME.player.group.position.set(g.position.x + 3, GAME.player.group.position.y, g.position.z + 3);
    for (let f = 0; f < n; f++){
      if (move != null){
        const A = window.__at; window.__yaw += turn * ms / 1000;
        A.x += Math.sin(window.__yaw) * move * ms / 1000; A.z += Math.cos(window.__yaw) * move * ms / 1000;
        g.position.x = A.x; g.position.z = A.z; g.rotation.y = window.__yaw; e.home = { x: A.x, z: A.z };
      }
      window.__step(ms);
      if (K) for (const C of K.cloth) for (let i = 0; i < C.n; i++){
        const d = Math.hypot(C.pos[i*3] - g.position.x, C.pos[i*3+1] - g.position.y, C.pos[i*3+2] - g.position.z);
        if (!Number.isFinite(d)) bad++; else far = Math.max(far, d);
      }
      if (FILM && f % EVERY === 0){
        if (move != null){ g.position.x = window.__at.x; g.position.z = window.__at.z; }
        const p = g.position, s = g.scale.y, ry = g.rotation.y + side, d = 4.6 * s;
        c.position.set(p.x + Math.sin(ry) * d, p.y + 1.4 * s, p.z + Math.cos(ry) * d); c.lookAt(p.x, p.y + 1.02 * s, p.z);
        c.fov = 40; c.aspect = 1; c.updateProjectionMatrix(); c.updateMatrixWorld();
        window.__draw(); imgs.push(GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.88));
      }
    }
    return { bad, far, imgs, mode: GAME.G.mode, hp: Math.round(e.hp) };
  }, [Math.round(secs * HZ), 1000 / HZ, EVERY, FILM, move, turn, side]);
  for (const im of r.imgs) writeFileSync(path.join(out, `${id}-${String(shot++).padStart(4, '0')}.jpg`), Buffer.from(im.split(',')[1], 'base64'));
  console.log(`  ${name.padEnd(7)} far ${r.far.toFixed(2)} m${r.bad ? ` · BROKEN points ${r.bad}` : ''} · ${r.mode} hp ${r.hp}${FILM ? ` · frames to ${shot - 1}` : ''}`);
}
await phase('idle', 0.8, 0);
await phase('walk', 1, 2);
await phase('run', 1.2, 6);
await phase('stop', 0.8, 0);
await phase('turn', 0.8, 0, 3.5);
await page.evaluate(() => { const w = GAME.wind, p = window.__e.group.position; if (w) w.gust(p.clone().add({ x: Math.sin(window.__yaw + 2.4) * 3, y: 0.4, z: Math.cos(window.__yaw + 2.4) * 3 }), 11, 26, 0.45); });
await phase('blast', 1, 0);
await phase('fight', 2.4, null);
await browser.close();
