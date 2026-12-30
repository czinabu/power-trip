// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SABER HITS (testing only): films what a lightsaber does where it lands, close up on a held clock (1/60 s a frame), so two builds can be compared.
//   npm run build && node tools/shots/saber-hits.mjs <out-dir> [scenes]      (DIST=<an index.html> films another build)
//   scenes: cut, kill, block, parry, deflect, wall, floor, crowd (a dozen foes cut on one frame) (default all) · FORM=<stance id> (floor: djemso, whose swings reach it) · Q=low|medium|high · MAP=<a sandbox map>
//   WOOD=1 films wooden sabers (src/game/wood.js; yield: an acolyte beaten) · GAMECAM=1 films through the game's own camera · EVERY=<n> keeps every nth frame · FOV how wide · W, H the picture's size · FRAMES=<n> how many
//   FOE=grunt|acolyte|brute|beskar who is cut (armour: src/data/armor-bite.js) · PITCH=<n> where the view tilts (0.45 cuts low)
// Writes <out-dir>/<scene>/NNN.jpg and prints the draw calls of the busiest frame.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const out = process.argv[2] || 'saber-hits', DO = (process.argv[3] || 'cut,kill,block,parry,deflect,wall,floor,crowd').split(',');
const W = +(E.W || 640), H = +(E.H || 400), EVERY = +(E.EVERY || 1);
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript(([q, map, wood]) => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  navigator.getGamepads = () => [];
  let held = null, queue = [];
  performance.now = () => held == null ? real() : held;
  window.requestAnimationFrame = f => { if (held == null) return raf(f); queue.push(f); return queue.length; };
  window.__hold = () => { held = real(); };
  window.__step = () => { held += 1000 / 60; const run = queue; queue = []; for (const f of run) f(held); };
  const S = { jpt_quality: q, sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: map, sw_camp_jedi: '1', sw_trained_jedi: '1', sw_wood: wood };
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, [E.Q || 'medium', E.MAP || 'grassland', E.WOOD ? '1' : '0']);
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
await page.evaluate(([form, gameCam, fov, who, pitch]) => {
  const { G, player: p, enemies, solids, camera, gfx } = GAME, V = p.group.position.constructor;
  GAME.shared.lockFallback = true;
  const draw = gfx.composer.render.bind(gfx.composer); gfx.composer.render = () => {};
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const btn = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  const step = (n = 1) => { for (let i = 0; i < n; i++){ p.stam = 100; p.hp = 100; p.lastHurt = G.gt; __step(); G.yaw = 0; if (pitch != null) G.pitch = pitch; } };
  GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0;
  let foe = null, wall = null;
  const spawn = (t, d) => { GAME.spawnEnemy(t, new V(p.group.position.x, 0, p.group.position.z + d), who === 'beskar' ? { plain: true, dress: { model: 'mandalorian', color: 0x5f6e45, eye: 0xffb04a, cloth: 0x7b6b52 } } : undefined); foe = enemies.filter(e => !e.dead).pop(); foe.group.position.set(p.group.position.x, foe.group.position.y, p.group.position.z + d); foe.group.rotation.y = Math.PI; foe.state = 'chase'; foe.home = { x: foe.group.position.x, z: foe.group.position.z }; foe.aiHold = true; };
  window.__stage = s => {
    GAME.sandboxClear(); solids.length = 0; if (wall){ gfx.scene.remove(wall); wall = null; }
    btn(0, false); btn(2, false); p.vel.set(0, 0, 0); p.group.position.set(0, 0, -8); G.pitch = 0.2; G.yaw = 0; p.faceYaw = 0; G.sandboxGod = true;
    if (p.unlit){ key('5', true); key('5', false); }
    step(90); p.group.position.set(0, 0, -8); p.group.rotation.y = 0;
    if (s === 'cut' || s === 'kill'){ spawn(who === 'beskar' ? 'duelist' : who, 2); foe.maxHp = 1e4; foe.hp = s === 'kill' ? 5 : 1e4; if (who !== 'grunt'){ foe.dp = null; foe.aiHold = true; foe.state = 'recover'; foe.st = 9; } }
    if (s === 'yield'){ spawn('acolyte', 1.9); foe.hp = 5; foe.maxHp = 1e4; foe.stunT = 9; foe.state = 'stagger'; foe.st = 9; }
    if (s === 'block' || s === 'parry'){ spawn('acolyte', 1.9); foe.hp = foe.maxHp = 1e4; }
    if (s === 'crowd') for (let i = 0; i < 12; i++){ spawn('grunt', 3 + (i / 6 | 0) * 1.6); foe.group.position.x = foe.home.x = (i % 6 - 2.5) * 1.2; foe.maxHp = 1e4; foe.hp = i % 2 ? 5 : 1e4; }
    if (s === 'wall'){ let src = null; gfx.scene.traverse(o => { if (!src && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.type === 'PlaneGeometry') src = o; });
      const m = new (Object.getPrototypeOf(foe ? foe.group : p.group).constructor)(); wall = m; gfx.scene.add(m);
      const mesh = new src.constructor(new src.geometry.constructor(5, 3.4), new p.blade.glow.material.constructor.prototype.__proto__.constructor({ color: 0x4a4744, side: 2 })); if (mesh.isMesh){ mesh.position.set(0, 1.7, -6.25); m.add(mesh); }
      solids.push({ x: 0, z: -5.75, h: 3.4, box: true, hx: 2.5, hz: 0.5 }); }
    step(12);
  };
  const cp = new V();
  window.__act = (s, i) => {
    const at = GAME.duel.contactPoint && foe ? foe : null;
    if (i === 2 && (s === 'cut' || s === 'kill' || s === 'yield' || s === 'wall' || s === 'floor')) btn(0, true); if (i === 7) btn(0, false);
    if (s === 'crowd' && i === 2) for (const e of enemies) if (!e.dead){ const g = e.group.position; GAME.damageEnemy(e, 40, new V(0, 0, 1), 4, false, false, { blade: true, at: new V(g.x, 1.4, g.z - 0.25), cut: new V(1, -0.6, 0) }); }
    if (s === 'block'){ if (i === 1) btn(0, true); if (i === 7) btn(0, false); if (i < 24){ foe.guardUp = true; } }
    if (s === 'parry'){ if (i === 1) btn(2, true); if (i === 5) GAME.hurtPlayer(12, foe.group.position.clone(), false, true, false, { by: foe }); if (i === 12) btn(2, false); }
    if (s === 'deflect'){ if (i === 0) btn(2, true); if (i === 1 || i === 9) GAME.fireBolt(new V(0.3, 1.4, 0), new V(-0.05, 0, -1), 34, 8); if (i > 20) btn(2, false); }
  };
  window.__shot = (s, w, h) => {
    if (!gameCam){ const g = p.group.position, side = s === 'wall' ? -1 : 1; camera.position.set(g.x + 3.1 * side, g.y + 1.75, g.z - (s === 'wall' ? 1.6 : 0.4)); camera.lookAt(g.x, g.y + (s === 'floor' ? 0.7 : 1.2), g.z + 1.1); camera.fov = fov; if (s === 'floor'){ camera.position.set(g.x + 1, g.y + 5.5, g.z + 4.5); camera.lookAt(g.x, 0, g.z + 1.4); } }
    camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const R = gfx.renderer; R.info.autoReset = false; R.info.reset(); draw(); window.__calls = Math.max(window.__calls || 0, R.info.render.calls); R.info.autoReset = true;
    return R.domElement.toDataURL('image/jpeg', 0.9);
  };
  window.__next = step;
}, [E.FORM || 'niman', !!E.GAMECAM, +(E.FOV || 46), E.FOE || 'grunt', E.PITCH ? +E.PITCH : null]);
for (const s of DO){
  const dir = path.join(out, s); mkdirSync(dir, { recursive: true });
  await page.evaluate(s => { __stage(s); window.__calls = 0; }, s);
  const base = await page.evaluate(([s, w, h]) => { __shot(s, w, h); const c = __calls; __calls = 0; return c; }, [s, W, H]);
  for (let i = 0, n = 0; i < +(E.FRAMES || 44); i++){
    const img = await page.evaluate(([s, i, w, h, keep]) => { __act(s, i); __next(1); return keep ? __shot(s, w, h) : null; }, [s, i, W, H, i % EVERY === 0]);
    if (img) writeFileSync(path.join(dir, String(n++).padStart(3, '0') + '.jpg'), Buffer.from(img.split(',')[1], 'base64'));
  }
  console.log(s, 'draw calls: still', base, 'busiest', await page.evaluate(() => __calls));
}
await browser.close();
