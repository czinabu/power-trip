// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ZONE VIEWS — boots the BUILT game into an open zone and pictures it from chosen spots on a held clock, so a place can be looked at
// before anybody plays it.   npm run build && node tools/shots/zone-views.mjs <out-dir> <zone> '<views>'
//   views: JSON [[name, eyeX, eyeY, eyeZ, atX, atY, atZ, fov?], …]   (HERO=jedi|mando|trooper QUALITY=low|medium|high SIZE=1280x720 PW_CHROMIUM=…)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] || 'shots-out'), ZONE = process.argv[3] || 'orvane', views = JSON.parse(process.argv[4] || '[]');
const hero = process.env.HERO || 'mando', [width, height] = (process.env.SIZE || '1280x720').split('x').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width, height } });
await page.addInitScript(([h, q]) => {
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const l = queue; queue = []; for (const cb of l) cb(frozen); };
  try { for (const k of ['sw_camp_mando', 'sw_camp_jedi', 'sw_camp_trooper', 'sw_trained_' + h, 'sw_asktrain']) localStorage.setItem(k, '1');
        for (const w of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + w, '1');
        localStorage.setItem('jpt_quality', q); localStorage.setItem('sw_fullscreen', '0'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
}, [hero, process.env.QUALITY || 'medium']);
const errors = [];
page.on('pageerror', e => errors.push(e.message + '\n' + (e.stack || '').split('\n').slice(1, 5).join('\n')));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 120000 });
await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 120000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await page.waitForTimeout(500);
}
const t = await page.evaluate(z => { const t0 = performance.now(); GAME.zone.startZone(z); return performance.now() - t0; }, ZONE);
await page.evaluate(() => window.__freeze());
await page.addStyleTag({ content: 'body > *:not(canvas){ visibility: hidden !important } canvas{ visibility: visible !important }' });
console.log('built in', Math.round(t), 'ms', JSON.stringify(await page.evaluate(() => ({ ...GAME.zone.zoneStreamInfo(), ...GAME.arena() }))));
for (const [name, ...v] of views){
  const r = await page.evaluate(async ([ex, ey, ez, ax, ay, az, fov]) => {
    const c = GAME.camera, p = GAME.player; GAME.G.sandboxGod = true;
    p.group.position.set(ex + (ax - ex) * 0.02, 0, ez + (az - ez) * 0.02); p.vel.set(0, 0, 0); GAME.zone.updateZoneStream(true, ex, ez);
    for (let i = 0; i < 6; i++) window.__step(33);
    p.group.visible = false;
    c.position.set(ex, ey, ez); c.lookAt(ax, ay, az); c.fov = fov || 62; c.aspect = innerWidth / innerHeight; c.far = Math.max(c.far, 5000); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const R = GAME.gfx.renderer; R.info.autoReset = false; R.info.reset(); GAME.gfx.composer.render(); const { calls, triangles } = R.info.render; R.info.autoReset = true;
    p.group.visible = true;
    return { img: R.domElement.toDataURL('image/jpeg', 0.88), calls, triangles };
  }, v);
  writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(r.img.split(',')[1], 'base64'));
  console.log(name, r.calls, 'calls', r.triangles, 'triangles');
}
if (errors.length) console.log('page errors:\n' + [...new Set(errors)].join('\n'));
await browser.close();
