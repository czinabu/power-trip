// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DASH FILM (testing only) — films each form's steps, dashes, guard flips, second jumps and wall kicks where they happen, on the ground of
// a real place, on either body, on a held clock (1/60 s a frame; the new man's cloth is let finish between frames).
// Printed for each: how far he went, how far a boot slid while it stood, the most a boot jumped in one frame against his hips
// (its change of speed, in cm), and how far a boot got under the floor.
//   npm run build && node tools/shots/dash-film.mjs <out-dir> [forms] [moves]
//   VIEWS=side,back,front,game or degrees round him · EVERY=<n> keeps every nth frame of the strip · CELL=<px> · FRAMES=1 also writes every 2nd frame as a jpg
//   FILM=0 only measures · BODY=old today's hero · HERO=mando|trooper (moves diveF,diveB,diveS,boost,air,slide) · RUN=<n> frames of run before it: another point of the stride
//   MAP=<a sandbox map> or LEVEL=<any map: GAME.mapLevels()>, AT=<x,z> the spot (he goes toward +z from it) · QUALITY=high · DIST=<folder of a build> · CHROMIUM=<binary>
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env, HERO = E.HERO || 'jedi', JEDI = HERO === 'jedi';
const out = process.argv[2] || 'dash-film', ALL = 'shiicho,makashi,soresu,ataru,niman,djemso,shien,juyo,vaapad,staff,jarkai';
const FORMS = JEDI ? (process.argv[3] && process.argv[3] !== 'all' ? process.argv[3] : ALL).split(',') : [HERO];
/* n frames filmed · hold the way he goes · run frames of it first · press [frame, key, down]... · fight: a foe has just hurt him (SHIFT is a step, not a dash)
   guard: the guard is up as he jumps · wall: metres to one in front of him, side: to one beside him */
const SHIFT = [[1, 'Shift', 1], [4, 'Shift', 0]], KEEP = [[1, 'Shift', 1], [40, 'Shift', 0]], SPACE = [[1, ' ', 1], [4, ' ', 0]], KICK = [[1, ' ', 1], [4, ' ', 0], [13, ' ', 1], [16, ' ', 0]];
const way = (name, o) => ({ [name + 'F']: { hold: 'w', run: 24, ...o }, [name + 'S']: { hold: 'd', run: 6, ...o }, [name + 'L']: { hold: 'a', run: 6, ...o }, [name + 'B']: { hold: 's', run: 0, ...o } });
const MOVES = {
  ...way('dash', { n: 40, press: SHIFT }), ...way('step', { n: 34, press: SHIFT, fight: true }), ...way('held', { n: 54, press: KEEP, fight: true }),
  ...way('flip', { n: 60, press: SPACE, fight: true, guard: true, air: true }),
  double: { n: 64, hold: 'w', run: 30, press: [[1, ' ', 1], [4, ' ', 0], [14, ' ', 1], [17, ' ', 0]], fight: true, air: true },
  kick: { n: 64, hold: '', run: 0, press: KICK, fight: true, air: true, wall: 1 }, kickRun: { n: 84, hold: 'w', run: 24, press: [[1, ' ', 1], [26, ' ', 0], [27, ' ', 1], [30, ' ', 0]], fight: true, air: true, side: 1 },
  diveF: { n: 78, hold: 'w', run: 24, press: SHIFT, fight: true, stay: true }, diveB: { n: 78, hold: '', run: 0, press: SHIFT, fight: true }, diveS: { n: 78, hold: 'd', run: 6, press: SHIFT, fight: true, stay: true },
  boost: { n: 80, hold: 'w', run: 24, press: [...SHIFT, [14, 'Shift', 1], [17, 'Shift', 0]], fight: true, stay: true }, air: { n: 60, hold: 'd', run: 6, press: [...SPACE, [14, 'Shift', 1], [17, 'Shift', 0]], fight: true, stay: true, air: true },
  slide: { n: 70, hold: 'w', run: 40, press: [[1, 'c', 1], [4, 'c', 0]], fight: true, stay: true },
};
const DO = (process.argv[4] || (JEDI ? 'stepF,stepS,stepB,dashF,dashS,dashB' : 'diveF,diveB,diveS')).split(','), VIEWS = (E.VIEWS || 'side,back').split(','), EVERY = +(E.EVERY || 3), CELL = +(E.CELL || 220), FILM = E.FILM !== '0';
mkdirSync(out, { recursive: true });
// (the new man is fetched as he is wanted, so the game has to come from a server: opened from disk he isn't there)
const dist = path.resolve(E.DIST || path.join(root, 'dist')), type = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const srv = createServer((q, r) => { let f = path.join(dist, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(dist) || !existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript(({ map, quality }) => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window); let held = null, q = [];
  navigator.getGamepads = () => []; performance.now = () => held == null ? real() : held;
  window.requestAnimationFrame = f => { if (held == null) return raf(f); q.push(f); return q.length; };
  window.__hold = () => { held = real(); }; window.__step = () => { held += 1000 / 60; const run = q; q = []; for (const f of run) f(held); };
  const S = { jpt_quality: quality, sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: map }; for (const h of ['jedi', 'mando', 'trooper']) S['sw_camp_' + h] = S['sw_trained_' + h] = '1';
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, { map: E.MAP || 'grassland', quality: E.QUALITY || 'low' });
await page.goto(`http://127.0.0.1:${srv.address().port}/?jedi${E.BODY === 'old' ? '' : '&body=new'}`);
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 120000 });
await page.evaluate(h => { const { G } = GAME; GAME.setHero(h); GAME.startSandbox(); G.mode = 'play'; G.paused = G.skillSelect = G.sbMenu = false; }, HERO);   // (a page of its own, where nothing else runs)
await page.waitForTimeout(3000);
if (E.LEVEL){ await page.evaluate(id => { GAME.sandboxClear(); GAME.buildArena(GAME.mapLevels()[id]); }, E.LEVEL); await page.waitForTimeout(1500); }
await page.evaluate(AT => {
  __hold();
  const { G, player: p, solids, gfx, camera } = GAME, V = p.group.position.constructor, R = p.rig, canvas = gfx.renderer.domElement, composer = gfx.composer, draw = composer.render.bind(composer);
  composer.render = () => {}; GAME.shared.lockFallback = true; G.unlocked = new Proxy(G.unlocked || {}, { get: (t, k) => t[k] ?? true });
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => canvas });
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true })), guard = on => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 2, bubbles: true }));
  let calm = 0, used = -1;
  const step = async () => {
    p.lastHurt = calm-- > 0 ? -9 : G.gt; if (calm >= 0) p.lastStrikeT = -9;
    p.stam = p.force = 100; p.hp = Math.max(p.hp, 100); p.dashCharges = 3; for (const k in p.cds) p.cds[k] = 0;
    if (!p.mantle) G.yaw = 0; G.pitch = 0.12; __step();
    const C = p.man && p.man.clothes; if (C && C.used !== used){ used = C.used; for (let k = 0; k < 400 && (C.busy || !C.ready); k++) await new Promise(r => setTimeout(r, 1)); }   // (his cloth is worked out on a second thread)
  };
  if (p.holstered){ key('4', true); key('4', false); }
  window.__film = async ({ M, form, views, every, cell, film, frames }) => {
    for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'c']) key(k, false); guard(false); GAME.sandboxClear(); G.sandboxGod = true;
    if (G.hero === 'jedi'){ GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0; }
    p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = p.faceYaw = 0; p.sprintOn = true; solids.length = 0; for (let i = 0; i < 40; i++) await step();
    const g = p.group.position; if (AT) g.set(AT[0], g.y, AT[1]); else g.set(0, g.y, M.hold === 'w' ? -16 : -8);
    if (M.wall) solids.push({ box: true, x: g.x, z: g.z + 1.55, hx: 6, hz: 0.5, h: 14 }); if (M.side) solids.push({ box: true, x: g.x + 1.45, z: g.z + 14, hx: 0.5, hz: 12, h: 14 });
    for (let i = 0; i < 20; i++) await step();
    if (M.guard) guard(true); if (M.hold) key(M.hold, true); for (let i = 0; i < M.run; i++) await step();
    const start = g.clone(), across = M.hold === 'd' || M.hold === 'a', strip = document.createElement('canvas'), cx = strip.getContext('2d'), shots = [], log = [];
    strip.width = cell * Math.ceil(M.n / every); strip.height = cell * views.length;
    const look = (v, own) => { if (v === 'game') return own(); const y = (p.groundY || 0) + (M.air ? 1.7 : 1.25), a = v === 'side' ? (across ? -14 : -76) : v === 'back' ? 168 : v === 'front' ? 10 : +v, t = a * Math.PI / 180;
      camera.position.set(g.x + Math.sin(t) * 5.2, y + 0.3, g.z + Math.cos(t) * 5.2); camera.lookAt(g.x, y, g.z); camera.fov = M.air ? 52 : 40; camera.aspect = 1; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
    for (let i = 0; i < M.n; i++){
      if (i === 0 && !M.fight) calm = 3;
      for (const [f, k, on] of M.press) if (f === i) key(k, !!on); if (i === 6 && M.guard) guard(false);
      if (i === Math.min(M.n - 8, 26) && M.hold && !M.air && !M.stay && M.press !== undefined) key(M.hold, M.press.some(q => q[0] > 26));
      await step(); p.group.updateMatrixWorld(true);
      const at = o => o.getWorldPosition(new V()); log.push({ floor: p.groundY || 0, up: !p.grounded, hips: at(R.hips).toArray(), feet: [at(R.legL.ank).toArray(), at(R.legR.ank).toArray()] });
      if (!film) continue;
      const cam = [camera.position.clone(), camera.quaternion.clone(), camera.fov, camera.aspect], own = () => { camera.position.copy(cam[0]); camera.quaternion.copy(cam[1]); camera.fov = cam[2]; camera.aspect = cam[3]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
      if (i % every === 0 || frames && i % 2 === 0) views.forEach((v, k) => { look(v, own); draw(); if (i % every === 0) cx.drawImage(canvas, i / every * cell, k * cell, cell, cell); if (frames && i % 2 === 0) shots.push([v, i, canvas.toDataURL('image/jpeg', 0.92)]); });
      own();
    }
    return { strip: film ? strip.toDataURL('image/jpeg', 0.88) : null, shots, log, far: Math.hypot(g.x - start.x, g.z - start.z) };
  };
}, E.AT ? E.AT.split(',').map(Number) : null);
const save = (f, url) => writeFileSync(path.join(out, f), Buffer.from(url.split(',')[1], 'base64'));
for (const form of FORMS) for (const m of DO){
  if (!MOVES[m]){ console.log('no such move:', m); continue; }
  const M = { ...MOVES[m], ...(E.RUN ? { run: +E.RUN } : {}) }, r = await page.evaluate(o => __film(o), { M, form, views: VIEWS, every: EVERY, cell: CELL, film: FILM, frames: !!E.FRAMES }), L = r.log;
  let slid = 0, jump = [0, 0], under = 0;   // (an ankle stands 0.142 over the floor)
  for (const i of [0, 1]) for (let k = 1; k < L.length - 1; k++){
    const [a, b, c] = [L[k - 1], L[k], L[k + 1]], F = x => x.feet[i], low = x => !x.up && F(x)[1] - x.floor < 0.15, v = (x, y, n) => F(y)[n] - y.hips[n] - F(x)[n] + x.hips[n];
    if (low(a) && low(b)) slid += Math.hypot(F(b)[0] - F(a)[0], F(b)[2] - F(a)[2]);
    const j = Math.hypot(...[0, 1, 2].map(n => v(b, c, n) - v(a, b, n))); if (j > jump[0]) jump = [j, k + 1];
    under = Math.max(under, b.floor + 0.142 - F(b)[1]);
  }
  console.log(`${form} ${m}: ${(r.far * 0.71).toFixed(1)} m, boots slid ${Math.round(slid * 71)} cm, most a boot jumped ${Math.round(jump[0] * 71)} cm (frame ${jump[1]}), under the floor ${Math.max(0, Math.round(under * 71))} cm`);
  if (r.strip) save(`${form}-${m}.jpg`, r.strip); for (const [v, i, url] of r.shots) save(`${form}-${m}-${v}-${String(i).padStart(3, '0')}.jpg`, url);
}
await browser.close(); srv.close();
