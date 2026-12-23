// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CAMERA FEEL — boots a BUILT game into the sandbox, plays the same scripted fight on a held clock (run, strafe both
// ways, dashes, swings, a lock-on whose foe then falls) and measures how much the camera moved ON ITS OWN: the FOV's
// spread, the horizon's tilt, how far the hero drifts off the screen's centre (heroDrift, pixels), the follow distance's swing and how far the view turned without the player turning it.
// FRAMES=1 also saves every other frame to <out-dir>/<hero>-<style>/ for a GIF (testing only):
//   npm run build && node tools/shots/camera-feel.mjs <out-dir> [hero] [style ...]
//     hero: jedi | mando | trooper (default jedi) · style: comfort | standard | cinematic (default: all three)
//   DIST=<an index.html> runs another build (a build from before the CAMERA setting ignores the style)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] || 'shots/camera-feel');
const HERO = process.argv[3] || 'jedi';
const STYLES = process.argv.length > 4 ? process.argv.slice(4) : ['comfort', 'standard', 'cinematic'];
const W = +(process.env.W || 640), H = +(process.env.H || 360), STEP = 1000 / 30, FRAMES = !!process.env.FRAMES;
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
mkdirSync(out, { recursive: true });
const errors = [];
for (const style of STYLES){
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', e => errors.push(style + ': ' + e.message));
  await page.addInitScript(([style, KC]) => {
    let seed = 1234567; Math.random = () => ((seed = Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6D2B79F5 >>> 0) % 1000000) / 1000000;
    const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
    let frozen = null, queue = [];
    performance.now = () => frozen == null ? real() : frozen;
    window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
    window.__freeze = () => { frozen = real(); };
    window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
    try { for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
          localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
          localStorage.setItem('sw_camstyle', style); localStorage.setItem('sw_killCam', KC); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
  }, [style, process.env.KILLCAM === '1' ? '1' : '0']);
  await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 180000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 180000 });
  await page.evaluate(h => document.getElementById('hero-' + h).click(), HERO);
  await page.waitForTimeout(800);
  await page.evaluate(() => { GAME.setSandboxMap('grassland'); GAME.startSandbox(); });
  for (let i = 0; i < 12 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused && !GAME.G.cutscene)); i++){
    await page.evaluate(() => { if (GAME.G.cutscene) GAME.cutscene.skipScene(); if (GAME.G.paused){ const g = document.getElementById('goText'); if (g) g.click(); } });
    await page.waitForTimeout(600);
  }
  await page.evaluate(() => { const o = document.getElementById('overlay'); if (o) o.style.display = 'none'; });
  await page.evaluate(() => {
    const { G, player } = GAME;
    GAME.shared.lockFallback = true;   // (no pointer lock headless: take the mouse anyway)
    G.mode = 'play'; G.paused = false; G.skillSelect = false;   // (as the hitch profile does: straight into play, past the sandbox's start overlay)
    G.sandboxGod = true; player.hp = player.maxHp = 1e4;
    player.group.position.set(0, 0, 0); G.yaw = 0; G.pitch = 0.08; player.faceYaw = player.group.rotation.y = 0;
    for (let i = 0; i < 5; i++) GAME.sandboxSpawn(['grunt', 'blaster', 'grunt', 'brute', 'grunt'][i]);
    for (const e of GAME.enemies) e.hp = e.maxHp = 1e5;   // (tough: the fight lasts the whole script; the locked one is felled on cue)
    window.__freeze();
  });
  // settle on the held clock, foes frozen in place while it does
  await page.evaluate(() => { for (let i = 0; i < 45; i++){ GAME.G.pitch = 0.08; window.__step(33); } });
  const dir = path.join(out, `${HERO}-${style}`);
  if (FRAMES) mkdirSync(dir, { recursive: true });
  const N = 300, log = [];
  for (let f = 0; f < N; f++){
    const r = await page.evaluate(({ f, hero }) => {
      const { G, player, keys: K } = GAME, click = (type, button) => document.dispatchEvent(new MouseEvent(type, { button, bubbles: true }));
      const key = (k) => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); };
      player.hp = Math.max(player.hp, 1e3);
      const t = f / 30;
      // THE SCRIPT (seconds): run in, strafe right with a dash, strafe left with a dash, swing, lock on, the foe falls, swing on
      K['w'] = t < 1.2; K['d'] = t >= 1.2 && t < 3.0; K['a'] = t >= 3.0 && t < 4.8;
      if (f === 50 || f === 105) key('Shift');
      if (hero === 'jedi'){
        if (t >= 4.8 && t < 10 && f % 8 === 0){ click('mousedown', 0); click('mouseup', 0); }
        if (f >= 140 && f < 150){   // turn (as a mouse would, over a third of a second) to the nearest foe, then lock on
          const pp = player.group.position, n = GAME.enemies.filter(e => !e.dead).sort((a, b) => a.group.position.distanceTo(pp) - b.group.position.distanceTo(pp))[0];
          if (n){ const want = Math.atan2(n.group.position.x - pp.x, n.group.position.z - pp.z), d = Math.atan2(Math.sin(want - G.yaw), Math.cos(want - G.yaw)); G.yaw += d / (150 - f); }
        }
        if (f === 150){ click('mousedown', 1); click('mouseup', 1); }
      } else if (t >= 4.8 && t < 10){ if (f % 30 < 20) click('mousedown', 0); else click('mouseup', 0); }
      if (f === 200){ const lt = player.lockTarget || GAME.enemies.filter(e => !e.dead)[0]; if (lt) GAME.damageEnemy(lt, 1e5, lt.group.position.clone().set(0, 0, 1), 6, true); }
      const yaw0 = G.yaw;
      window.__step(33);
      const c = GAME.camera, q = c.quaternion, p = player.group.position;
      // the horizon's tilt: how far the lens's right-hand axis leans out of level
      const rx = 1 - 2 * (q.y * q.y + q.z * q.z), ry = 2 * (q.x * q.y + q.w * q.z);
      return { fov: c.fov, roll: Math.asin(Math.max(-1, Math.min(1, ry / Math.hypot(rx, ry, 2 * (q.x * q.z - q.w * q.y))))) * 180 / Math.PI,
               dist: Math.hypot(c.position.x - p.x, c.position.z - p.z, c.position.y - p.y - 1.4), turn: Math.abs(Math.atan2(Math.sin(G.yaw - yaw0), Math.cos(G.yaw - yaw0))) * 180 / Math.PI,
               heroX: (() => { const v = p.clone(); v.y += 1.2; v.project(c); return v.x; })(),
               lock: !!player.lockTarget, x: +p.x.toFixed(2), z: +p.z.toFixed(2), mode: G.mode, paused: G.paused, gt: +G.gt.toFixed(2), foes: GAME.enemies.filter(e => !e.dead).length };
    }, { f, hero: HERO });
    log.push(r);
    if (FRAMES && f % 2 === 0) await page.screenshot({ path: path.join(dir, String(f / 2).padStart(4, '0') + '.png'), timeout: 180000 });
  }
  const span = k => { const v = log.map(r => r[k]); return [Math.min(...v), Math.max(...v)]; };
  const [f0, f1] = span('fov'), [r0, r1] = span('roll'), [d0, d1] = span('dist');
  const [h0, h1] = span('heroX');
  const turned = log.slice(200, 240).reduce((a, r) => a + r.turn, 0);   // the view turning by itself just after the locked foe falls
  const sum = { hero: HERO, style, fov: [+f0.toFixed(1), +f1.toFixed(1)], fovSpread: +(f1 - f0).toFixed(1), maxTilt: +Math.max(-r0, r1).toFixed(2), dist: [+d0.toFixed(2), +d1.toFixed(2)], distSpread: +(d1 - d0).toFixed(2), turnAfterKill: +turned.toFixed(1), heroDrift: +(Math.max(-h0, h1) * W / 2).toFixed(0), lockAfterKill: log[230].lock };
  console.log(JSON.stringify(sum));
  writeFileSync(path.join(out, `${HERO}-${style}.json`), JSON.stringify({ sum, log }));
  await page.close();
}
if (errors.length) console.log('page errors:\n' + [...new Set(errors)].join('\n'));
await browser.close();
