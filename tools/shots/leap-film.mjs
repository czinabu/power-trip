// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LEAP FILM (testing only) — films the held Force Jump, and what comes out of it, through the PLAY camera on a held clock
// (1/60 s a frame), and prints what it did: how high, how long in the air, what it cost, what the lens did, who was hit.
//   npm run build && node tools/shots/leap-film.mjs <out-dir> [scenes]
//   DIST=<an index.html> films another build · EVERY=<n> keeps every nth frame of the strip · FRAMES=1 also writes every
//   2nd frame as a jpg (for a gif) · FILM=0 only measures · VY=1 prints his speeds · HERO=six · FORM=<a stance> · STYLE=<a CAMERA style> · QUALITY=high
//   MAP=<a sandbox map> or LEVEL=<any map: GAME.mapLevels()> and AT=<x,z> choose the spot (he goes toward +z from it) · KEEP=1 leaves the map's solids (hills) in
//   SHOTS=<frames> writes those frames as pictures of their own, to look at an effect up close · SIZE=<w>x<h> how big everything is filmed
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const out = process.argv[2] || 'leap-film';
/* frames, [[frame, what]...] ('+k' / '-k' a key down or up, 'lmb'), foes as [x, z] from him, frames run first with W down, how far down he looks */
const PACK = [[0, 9], [-1.6, 10.2], [1.7, 10], [0.4, 11.6], [-5, 15]];
const SCENES = {
  stand: { n: 150, ev: [[2, '+ '], [130, '- ']] },
  run:   { n: 150, ev: [[2, '+ '], [130, '- ']], run: 40 },
  drop:  { n: 130, ev: [[2, '+ '], [44, '- ']], run: 40 },                                   // let go at the top: the fall
  dive:  { n: 130, ev: [[2, '+ '], [44, 'lmb'], [48, '- ']], foes: PACK, run: 24, pitch: 0.3 },
  chain: { n: 230, ev: [[2, '+ '], [40, 'lmb'], [44, '- '], [92, '+ '], [130, 'lmb'], [134, '- ']], foes: [[0, 9], [-1.6, 10.4], [1.2, 19], [-0.6, 20.5]], hp: 60, run: 24, pitch: 0.25 },   // dive, kill, leap off it, dive again
  slam:  { n: 130, ev: [[2, '+ '], [44, '+x'], [47, '-x'], [48, '- ']], foes: PACK, run: 24, pitch: 0.3 },
  push:  { n: 130, ev: [[2, '+ '], [44, '+f'], [47, '-f'], [60, '- ']], foes: PACK, run: 24, pitch: 0.4 },
  far:   { n: 330, ev: [[2, '+ ']], run: 40, y: 22 },                                         // off something high: the catch out of a fast fall, and the glide wearing thin
  guard: { n: 130, ev: [[2, '+ '], [54, '+rmb'], [112, '-rmb'], [113, '- ']], run: 24, bolts: [62, 68, 74, 80, 86] },   // the guard up in the glide, under fire
  turn:  { n: 150, ev: [[2, '+ '], [30, '+d'], [31, '-w'], [130, '- ']], run: 40 },            // how far the keys can turn it, and stop it
  stop:  { n: 150, ev: [[2, '+ '], [30, '-w'], [31, '+s'], [130, '- ']], run: 40 },
  tap:   { n: 70,  ev: [[2, '+ '], [6, '- ']], run: 40 },                                     // a plain jump: must not change
};
const DO = (process.argv[3] || Object.keys(SCENES).join(',')).split(',');
const EVERY = +(E.EVERY || 8), FILM = E.FILM !== '0', [W, H] = (E.SIZE || '640x360').split('x').map(Number), SHOTS = (E.SHOTS || '').split(',').filter(Boolean).map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript(({ style, map, quality }) => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  navigator.getGamepads = () => [];
  let held = null, q = [];
  performance.now = () => held == null ? real() : held;
  window.requestAnimationFrame = f => { if (held == null) return raf(f); q.push(f); return q.length; };
  window.__hold = () => { held = real(); };
  window.__step = () => { held += 1000 / 60; const run = q; q = []; for (const f of run) f(held); };
  const S = { jpt_quality: quality, sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: map, sw_camp_jedi: '1', sw_trained_jedi: '1' };
  if (style) S.sw_camstyle = style;
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, { style: E.STYLE || '', map: E.MAP || 'grassland', quality: E.QUALITY || 'low' });
await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href + '?jedi');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 90000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, E.HERO || 'jedi');
for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(250);
}
await page.waitForTimeout(1200);
if (E.LEVEL){ await page.evaluate(id => { GAME.sandboxClear(); GAME.buildArena(GAME.mapLevels()[id]); }, E.LEVEL); await page.waitForTimeout(1500); }
await page.evaluate(() => __hold());
await page.waitForTimeout(300);
await page.evaluate(({ form, style, W, H, X0, Z0, keep }) => {
  const { G, player: p, solids, camera, gfx, enemies } = GAME;
  GAME.shared.lockFallback = true; if (style) G.camStyle = style;
  const draw = gfx.composer.render.bind(gfx.composer); gfx.composer.render = () => {};
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const btn = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  let taps = [], pitch = 0.12;
  const step = () => { G.yaw = 0; G.pitch = pitch; p.lastHurt = G.gt; p.stam = 100; p.hp = Math.max(p.hp, 100); __step(); taps = taps.filter(t => { if (--t[0] > 0) return true; t[1](); return false; }); };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  let S = null;
  window.__scene = (s, every) => {
    for (const k of ['w', 'd', 's', ' ', 'f', 'x']) key(k, false); btn(2, false); btn(0, false); taps = [];
    GAME.sandboxClear(); if (!keep) solids.length = 0; G.sandboxGod = true; pitch = s.pitch ?? 0.12; p.faceYaw = 0; p.sprintOn = true;
    G.unlocked.slam = G.unlocked.push = true; GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0;
    p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; for (let i = 0; i < 90; i++) step();
    p.group.position.set(X0, p.group.position.y, Z0); for (const k in p.cds) p.cds[k] = 0;
    const foes = (s.foes || []).map(([x, z]) => { GAME.spawnEnemy('grunt', { x: 0, y: 0, z: 0 }); const e = enemies.filter(q => !q.dead).pop();
      e.group.position.set(X0 + x, p.group.position.y, Z0 + z + (s.run || 0) * 0.11); e.group.rotation.y = Math.PI; e.hp = e.maxHp = s.hp || 1e4; e.state = 'chase'; e.stunT = 9; return { e, at: e.group.position.clone() }; });
    if (s.run) key('w', true); for (let i = 0; i < (s.run || 30); i++) step();
    G.sandboxGod = false; p.force = 100; if (s.y){ p.group.position.y += s.y; p.grounded = false; p.vy = -14; }
    const cols = 5; cv.width = W / 2 * cols; cv.height = H / 2 * Math.ceil(Math.ceil(s.n / every) / cols);
    S = { s, every, i: 0, y0: p.group.position.y, z0: p.group.position.z, x0: p.group.position.x, top: 0, air: 0, cost: 0, fov: [999, 0], off: 0, dy: 0, vy: [], sp: [], foes, cols };
  };
  window.__go = (count, film, frames, shots) => {
    const imgs = [], big = [], { s } = S;
    for (let c = 0; c < count && S.i < s.n; c++, S.i++){
      for (const [t, w] of s.ev) if (t === S.i){ if (w === 'lmb'){ btn(0, true); taps.push([3, () => btn(0, false)]); } else if (w.slice(1) === 'rmb') btn(2, w[0] === '+'); else key(w.slice(1), w[0] === '+'); }
      if (s.bolts && s.bolts.includes(S.i)){ const q = p.group.position, V = q.constructor, m = new V(q.x + (S.i % 4 - 1), q.y + 1.3, q.z + 13), d = new V(q.x, q.y + 0.3, q.z + 2).sub(m).normalize(); GAME.fireBolt(m, d, 30, 6); }
      const f0 = p.force; step(); if (p.force < f0) S.cost += f0 - p.force;
      const g = p.group.position, h = g.y - S.y0; S.top = Math.max(S.top, h); S.vy.push(+p.vy.toFixed(1)); S.sp.push(+Math.hypot(p.moveVel.x + p.vel.x, p.moveVel.z + p.vel.z).toFixed(1)); if (!p.grounded) S.air++;
      S.fov = [Math.min(S.fov[0], camera.fov), Math.max(S.fov[1], camera.fov)];
      const v = g.clone(); v.y += 1; v.project(camera); S.off = Math.max(S.off, Math.abs(v.y));
      const strip = film && S.i % S.every === 0, shot = frames && S.i % 2 === 0, own = shots.includes(S.i);
      if (strip || shot || own) draw();
      if (own) big.push([S.i, gfx.renderer.domElement.toDataURL('image/jpeg', 0.93)]);
      if (strip){ const n = S.i / S.every, x = (n % S.cols) * W / 2, y = Math.floor(n / S.cols) * H / 2; cx.drawImage(gfx.renderer.domElement, x, y, W / 2, H / 2); cx.fillStyle = '#fff'; cx.font = 'bold 12px monospace'; cx.fillText(S.i + ' ' + h.toFixed(1) + 'm vy' + p.vy.toFixed(0), x + 4, y + 13); }
      if (shot) imgs.push(gfx.renderer.domElement.toDataURL('image/jpeg', 0.9));
    }
    return { imgs, big, done: S.i >= s.n };
  };
  window.__end = () => ({ strip: cv.toDataURL('image/jpeg', 0.88), vy: S.vy, sp: S.sp, top: S.top, air: S.air / 60, cost: S.cost, fov: S.fov, off: S.off, far: p.group.position.z - S.z0, side: p.group.position.x - S.x0,
    foes: S.foes.map(({ e, at }) => Math.round(e.maxHp - e.hp) + '/' + e.group.position.distanceTo(at).toFixed(1) + 'm').join(' ') });
}, { form: E.FORM || 'niman', style: E.STYLE || '', W, H, X0: +(E.AT || '0,-20').split(',')[0], Z0: +(E.AT || '0,-20').split(',')[1], keep: !!E.KEEP });
for (const name of DO){
  const s = SCENES[name], d = path.join(out, name); let k = 0;
  await page.evaluate(([a, b]) => __scene(a, b), [s, EVERY]);
  if (E.FRAMES) mkdirSync(d, { recursive: true });
  for (;;){
    const r = await page.evaluate(([f, g, a]) => __go(f || g || a.length ? 10 : 200, f, g, a), [FILM, !!E.FRAMES, SHOTS]);
    for (const [n, u] of r.big) writeFileSync(path.join(out, name + '-' + String(n).padStart(3, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64'));
    for (const u of r.imgs) writeFileSync(path.join(d, String(k++).padStart(3, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64'));
    if (r.done) break;
  }
  const r = await page.evaluate(() => __end());
  if (FILM) writeFileSync(path.join(out, name + '.jpg'), Buffer.from(r.strip.split(',')[1], 'base64'));
  console.log(`${name}: top ${r.top.toFixed(2)}m air ${r.air.toFixed(2)}s far ${r.far.toFixed(1)}m${Math.abs(r.side) > 0.5 ? ' aside ' + Math.abs(r.side).toFixed(1) + 'm' : ''} Force ${r.cost.toFixed(0)} | fov ${r.fov.map(v => v.toFixed(1)).join('-')} | furthest off centre ${r.off.toFixed(2)}${r.foes ? ' | foes ' + r.foes : ''}`);
  if (E.VY) console.log('  falling (m/s) ' + r.vy.filter((_, i) => i % 3 === 0).join(' ') + '\n  along (m/s) ' + r.sp.filter((_, i) => i % 6 === 0).join(' '));
}
await browser.close();
