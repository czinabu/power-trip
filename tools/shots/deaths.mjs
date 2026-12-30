// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DEATHS (testing only): films how a felled foe goes down, on a held clock (1/60 s a frame), so two builds can be compared.
//   npm run build && node tools/shots/deaths.mjs <out-dir> [scenes]      (DIST=<an index.html> films another build)
//   scenes: shot, behind, run, cut, kick, push, lost (an arm), head, half (cut in two), leg, crowd (default all) · TYPE=<enemy type> · MAP=<a sandbox map> · EVERY=<n> keeps every nth frame · FRAMES=<n>
//   W, H the picture's size · FOV how wide · FAR how far off the camera stands
// Writes <out-dir>/<scene>/NNN.jpg, and prints how each body moved: when it was down, when it was cleared, the draw calls.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const out = process.argv[2] || 'deaths', DO = (process.argv[3] || 'shot,behind,run,cut,kick,push,lost,head,crowd').split(',');
const W = +(E.W || 480), H = +(E.H || 320), EVERY = +(E.EVERY || 2), FRAMES = +(E.FRAMES || 150);
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('page error', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await page.addInitScript(([map]) => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  navigator.getGamepads = () => [];
  let held = null, queue = [];
  performance.now = () => held == null ? real() : held;
  window.__real = real;
  window.requestAnimationFrame = f => { if (held == null) return raf(f); queue.push(f); return queue.length; };
  window.__hold = () => { held = real(); };
  window.__step = () => { held += 1000 / 60; const run = queue; queue = []; for (const f of run) f(held); };
  const S = { jpt_quality: 'medium', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: map, sw_camp_jedi: '1', sw_trained_jedi: '1' };
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, [E.MAP || 'grassland']);
await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href + '?jedi');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 90000 });
await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(250);
}
await page.waitForTimeout(1500);
await page.evaluate(() => __hold());
await page.waitForTimeout(300);
await page.evaluate(([type, fov, far]) => {
  const { G, player: p, enemies, solids, camera, gfx } = GAME, V = p.group.position.constructor;
  GAME.shared.lockFallback = true;
  const draw = gfx.composer.render.bind(gfx.composer); gfx.composer.render = () => {};
  const step = (n = 1) => { for (let i = 0; i < n; i++){ p.stam = 100; p.hp = 100; __step(); G.yaw = 0; G.hitstop = 0; G.slowmo = 1; G.slowmoT = 0; } };
  let foes = [], from = null;
  const spawn = (x, z, yaw, t = type) => { GAME.spawnEnemy(t, new V(x, 0, z)); const e = enemies.at(-1); e.at0 = [x, z, yaw]; e.aiHold = true; foes.push(e); return e; };
  window.__stage = s => {
    GAME.sandboxClear(); solids.length = 0; foes = []; G.sandboxGod = true; p.vel.set(0, 0, 0); p.group.position.set(0, 0, 14); step(60);
    if (s === 'crowd') for (let i = 0; i < 12; i++) spawn((i % 4 - 1.5) * 1.9, (i / 4 | 0) * 1.9 - 1, (i % 3 - 1) * 0.5); else spawn(0, 0, s === 'behind' ? Math.PI : 0);
    for (let i = 0; i < 260 && foes.some(e => e.state === 'spawn'); i++) step();
    for (const e of foes){ e.group.position.set(e.at0[0], 0, e.at0[1]); e.group.rotation.set(0, e.at0[2], 0); e.state = 'chase'; e.home = { x: e.at0[0], z: e.at0[1] }; }
    step(20); from = foes.map(e => e.group.position.clone());
  };
  const dir = new V(0, 0, -1);
  const kill = (e, s, i = 0) => { const g = e.group.position; e.hp = 1; const at = new V(g.x + 0.1, 1.45, g.z + 0.2);
    if (s === 'shot' || s === 'behind' || s === 'run') GAME.damageEnemy(e, 40, dir.clone(), 4, false, false, { shot: true, at, zone: 1, cut: new V(0.4, 0, -1), fall: 'drop' });
    else if (s === 'cut') GAME.damageEnemy(e, 40, dir.clone(), 6, false, false, { blade: true, shove: 4, at, zone: 1, cut: new V(1, -0.5, 0) });
    else if (s === 'half' || s === 'leg'){ GAME.damageEnemy(e, 40, dir.clone(), 6, false, false, { blade: true, shove: 4, at, zone: 1, cut: new V(1, 0, 0) }); const bit = s === 'half' ? 2048 : 16; GAME.scars.applyCuts(e, bit, dir.clone(), [GAME.scars.placeAt(e, bit, 0.5, new V(0, 1, 0))]); }
    else if (s === 'kick') GAME.damageEnemy(e, 40, dir.clone(), 6, false, false, { launch: false, drop: true });
    else if (s === 'push') GAME.damageEnemy(e, 40, dir.clone(), 20, false, false, { power: 'push' });
    else if (s === 'lost' || s === 'head'){ GAME.damageEnemy(e, 40, dir.clone(), 6, false, false, { blade: true, shove: 4, zone: s === 'head' ? 2 : 1, at: new V(g.x, s === 'head' ? 1.95 : 1.5, g.z + 0.2), cut: new V(1, 0, 0) }); }
    else GAME.damageEnemy(e, 40, new V((i % 3 - 1) * 0.6, 0, -1).normalize(), [4, 8, 14][i % 3], false, false, i % 2 ? { shot: true, at, zone: 1, cut: new V(0, 0, 1), fall: 'drop' } : undefined); };
  window.__log = {};
  window.__act = (s, i) => {
    if (s === 'run' && i < 14) for (const e of foes){ e.group.position.z += 5.5 / 60; e.group.rotation.y = 0; }
    if (i === (s === 'run' ? 14 : 4)) foes.forEach((e, k) => { if (s !== 'crowd') kill(e, s); });
    if (s === 'crowd' && i >= 4 && (i - 4) % 3 === 0 && foes[(i - 4) / 3]) kill(foes[(i - 4) / 3], s, (i - 4) / 3);
    const L = __log[s] || (__log[s] = {}), e = foes[0];
    if (e.dead && !L.dead) L.dead = i; if (e.dead && e.state === 'fade' && !L.down) L.down = i; if (e.dead && !enemies.includes(e) && !L.left) L.left = i; if (e.dead && !e.group.parent && !L.gone) L.gone = i;
    L.far = Math.max(L.far || 0, Math.hypot(e.group.position.x - from[0].x, e.group.position.z - from[0].z)).toFixed(2);
  };
  window.__shot = (s, w, h) => {
    const k = s === 'crowd' ? 1.9 : s === 'push' ? 1.5 : 1, z = s === 'push' ? foes[0].group.position.z * 0.8 : s === 'cut' || s === 'lost' ? -1.3 : -0.5;
    camera.position.set(-far * k, (s === 'crowd' ? 2.4 : 1.6) * k, z + 1.2 * k); camera.lookAt(0, 0.85, z); camera.fov = fov; camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const R = gfx.renderer; R.info.autoReset = false; R.info.reset(); draw(); window.__calls = R.info.render.calls; R.info.autoReset = true;
    return R.domElement.toDataURL('image/jpeg', 0.88);
  };
  window.__next = step;
}, [E.TYPE || 'grunt', +(E.FOV || 40), +(E.FAR || 4.6)]);
for (const s of DO){
  const dir = path.join(out, s); mkdirSync(dir, { recursive: true });
  await page.evaluate(s => __stage(s), s);
  for (let i = 0, n = 0; i < FRAMES; i++){
    const img = await page.evaluate(([s, i, w, h, keep]) => { __act(s, i); __next(1); return keep ? __shot(s, w, h) : null; }, [s, i, W, H, i % EVERY === 0]);
    if (img) writeFileSync(path.join(dir, String(n++).padStart(3, '0') + '.jpg'), Buffer.from(img.split(',')[1], 'base64'));
  }
  console.log(s, JSON.stringify(await page.evaluate(s => ({ ...__log[s], calls: __calls }), s)));
}
await browser.close();
