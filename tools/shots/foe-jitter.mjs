// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE JITTER (testing only): fights a mixed crowd on the maps you name with the drawing off, and counts the motion the eye
// reads as spazzing out, per thousand joints (or points of cloth) a frame:
//   · legs:  a thigh or shin thrown one way on a frame and hard back the other on the next (enemies/gait.js)
//   · cloth: the same for the points of a final boss's cloak (enemies/realcape.js), against the body it hangs on
//   npm run build && node tools/shots/foe-jitter.mjs [maps] [seconds]        maps: ids from GAME.mapLevels(), or `room`
//   HZ=30 the frame rate (slow machines show it worst) · BOSS=vexis one final boss in the crowd · DIST=<an index.html>
// Healthy: legs under about 10 (they ran at 20 to 40 when a foot that fell behind was thrown on past its mark).
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MAPS = (process.argv[2] || 'room,temple,grassland').split(','), SECS = +(process.argv[3] || 8), HZ = +(process.env.HZ || 30), BOSS = process.env.BOSS || '';
const browser = await launchSimBrowser(), page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.addInitScript(() => {
  let s = 77; Math.random = () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 1000000) / 1000000;
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return raf(cb); queue.push(cb); return queue.length; };
  window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_camp_jedi: '1', sw_trained_jedi: '1', sw_sandbox_map: 'room' })) localStorage.setItem(k, v);
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('sim', 'NotSupportedError')); };
});
page.on('pageerror', e => console.error('page error: ' + e.message));
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 120000 });
await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
await page.evaluate(() => { const { G } = GAME; G.hero = 'jedi'; GAME.setHero('jedi'); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; G.paused = false; });
await page.waitForTimeout(1500);
await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; window.__freeze(); });

for (const map of MAPS){
  const r = await page.evaluate(([map, HZ, SECS, BOSS]) => {
    const { G, player: P, keys } = GAME, V = P.group.position.constructor, L = map === 'room' ? null : GAME.mapLevels()[map];
    if (map !== 'room' && !L) return null;
    GAME.sandboxClear(); for (let i = 0; i < 20; i++) window.__step(16);
    if (L) GAME.buildArena(L);
    const at = GAME.findClearSpawn(0, 0, 1.5); P.group.position.set(at.x, 0, at.z); G.sandboxGod = true;
    for (const t of ['officer', 'acolyte', 'acolyte', 'grunt', 'grunt', 'duelist', 'brute', 'blaster', 'lancer']){
      const a = Math.random() * 6.28, d = 7 + Math.random() * 4, s = GAME.findClearSpawn(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, 0.9);
      GAME.spawnEnemy(t, new V(s.x, 0, s.z));
    }
    if (BOSS) GAME.spawnFinale(BOSS, { x: at.x + 3, z: at.z + 3 });
    const seen = new Map(), N = { leg: 0, legBad: 0, cloth: 0, clothBad: 0 };
    for (let f = 0; f < HZ * SECS; f++){
      P.hp = P.maxHp = 1e6; G.cutscene = null;
      const go = Math.floor(f / HZ / 1.1) % 6; for (const k of 'wasd') keys[k] = false; if (go < 4) keys['wdsa'[go]] = true;
      if (f % Math.round(HZ * 0.7) === 0) GAME.tryAttack();
      for (const e of GAME.enemies) if (!e.dead && e.maxHp) e.hp = Math.max(e.hp, e.maxHp * 0.8);
      window.__step(1000 / HZ);
      for (const e of GAME.enemies){
        const u = e.group.userData; if (e.dead || e.state === 'spawn' || !u.thighL) continue;
        let S = seen.get(e); if (!S) seen.set(e, S = { q: {}, v: {} });
        for (const j of ['thighL', 'thighR', 'shinL', 'shinR']){
          const q = u[j].quaternion.clone(), was = S.q[j]; S.q[j] = q; if (!was) continue;
          const d = was.clone().invert().multiply(q), v = new V(d.x, d.y, d.z).multiplyScalar(2 * HZ * (d.w < 0 ? -1 : 1)), v0 = S.v[j]; S.v[j] = v;
          if (v0){ N.leg++; if (v0.dot(v) < 0 && Math.min(v0.length(), v.length()) > 7) N.legBad++; }   // (rad/s)
        }
        if (u.capes) u.capes.cloth.forEach((C, k) => {
          const rel = C.pos.map((x, i) => x - C.pin1[i]), a = S['a' + k], b = S['b' + k]; S['b' + k] = a; S['a' + k] = rel; if (!a || !b) return;
          for (let i = C.W * 3; i < C.n * 3; i += 3){
            let dot = 0, v1 = 0, v0 = 0; for (let q = i; q < i + 3; q++){ const x = rel[q] - a[q], y = a[q] - b[q]; dot += x * y; v1 += x * x; v0 += y * y; }
            N.cloth++; if (dot < 0 && Math.sqrt(Math.min(v0, v1)) * HZ > 0.6) N.clothBad++;   // (m/s)
          }
        });
      }
    }
    return N;
  }, [map, HZ, SECS, BOSS]);
  console.log(map.padEnd(12) + (r ? `legs ${(r.legBad / r.leg * 1000).toFixed(1)}` + (r.cloth ? `   cloth ${(r.clothBad / r.cloth * 1000).toFixed(1)}` : '') : 'no such map'));
}
await browser.close();
