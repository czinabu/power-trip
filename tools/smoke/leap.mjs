// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LEAP SMOKE — the held Force Jump on the BUILT game with the clock held (1/60 s a frame): its height (the maps are built to
// it), how the lens follows it, the DIVE STRIKE out of it, the rebound off that, and what it won't do.
//   npm run build && node tools/smoke/leap.mjs

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const errors = [];
page.on('pageerror', e => errors.push('page error: ' + e.message));
await page.addInitScript(() => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  let held = null, q = [];
  performance.now = () => held == null ? real() : held;
  window.requestAnimationFrame = (f) => { if (held == null) return raf(f); q.push(f); return q.length; };
  window.__hold = () => { held = real(); };
  window.__step = (n = 1) => { for (let i = 0; i < n; i++){ held += 1000 / 60; const run = q; q = []; for (const f of run) f(held); } };
  try {
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_jedi: '1', sw_trained_jedi: '1', sw_sandbox_map: 'grassland' })) localStorage.setItem(k, v);
  } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
});
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href + '?jedi');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 90000 });
await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(500);
}
await page.waitForTimeout(3000);
await page.evaluate(() => __hold());
await page.waitForTimeout(600);   // (the frame already asked for lands, and asks for its next one on the held clock)

const checks = await page.evaluate(() => {
  const { G, player: p, solids, enemies, camera } = GAME, out = [], V = p.group.position.constructor;
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  GAME.gfx.composer.render = () => {};
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const btn = (on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 0, bubbles: true }));
  const pos = () => p.group.position, r2 = x => +x.toFixed(2);
  let fight = true;
  const step = (n = 1, f) => { for (let i = 0; i < n; i++){ p.lastHurt = fight ? G.gt : -99; p.lastStrikeT = -99; p.stam = 100; p.hp = 100; G.yaw = 0; G.pitch = 0.2; __step(1); if (f && f(i)) return i; } return -1; };
  const at = () => {
    for (const k of ['w', 's', ' ', 'x']) key(k, false); btn(false);
    solids.length = 0; for (const e of [...enemies]) e.dead = true; step(100);
    pos().set(0, pos().y, -20); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); step(20);
    pos().set(0, pos().y, -20); p.force = 100; p.reboundT = -9; for (const c in p.cds) p.cds[c] = 0;
  };
  const foe = (d, hp = 9999, x = 0) => {
    const had = new Set(enemies); GAME.spawnEnemy('grunt', new V(x, pos().y, -20 + d)); const e = enemies.find(q => !had.has(q));
    e.hp = e.maxHp = hp; step(1); e.state = 'approach'; e.dummy = true; e.home = { x, z: -20 + d }; e.group.position.set(x, pos().y, -20 + d); return e;
  };
  const dive = () => { btn(true); step(3); btn(false); };
  GAME.setLoadout(['niman', null, null]); GAME.switchStance('niman', true); G.sandboxGod = false;

  // THE LEAP itself: what the maps and the balance stand on
  at(); let y0 = pos().y, top = 0, low = 0, high = 0; const lens0 = camera.position.y - pos().y;
  key(' ', true); const land = step(260, i => { top = Math.max(top, pos().y - y0); const d = camera.position.y - pos().y - lens0; low = Math.min(low, d); high = Math.max(high, d); return i > 20 && p.grounded; }); key(' ', false);
  const tier = p.up.fjTier || 0;
  ok('it goes as high as it did, to a hand', tier === 2 && Math.abs(top - 5.67) < 0.2, { top: r2(top), tier });
  ok('and comes down in good time', land > 90 && land < 125, { s: r2(land / 60) });
  ok('the lens is left low on the climb and rises over him at the top', low < -0.8 && high > 0.3, { low: r2(low), high: r2(high) });
  step(90); ok('and comes home', Math.abs(camera.position.y - pos().y - lens0) < 0.1 && !p.leap, { off: r2(camera.position.y - pos().y - lens0) });
  at(); key(' ', true); step(4); key(' ', false); step(3); ok('a tap is a plain jump', !p.leap && !p.grounded, {}); step(80);

  // THE DIVE STRIKE
  const up = (n = 40) => { key(' ', true); step(n); };
  at(); let e = foe(8); up(); const marked = p.leap && p.leap.mark === e, h = pos().y - y0; dive(); key(' ', false);
  ok('the foe below is marked', marked, { h: r2(h) });
  ok('LMB dives on it with no key held', p.airCut && p.airCut.dive, {});
  step(90); const d1 = 9999 - e.hp; ok('and it lands', d1 > 40 && Math.hypot(pos().x, pos().z + 12) < 4, { dmg: Math.round(d1), at: r2(pos().z) });
  const near = foe(0); void near;
  at(); e = foe(8); const n1 = foe(9, 9999, 1.4), far = foe(16, 9999, -4); up(); dive(); key(' ', false); step(90);
  ok('its wave reaches whoever stands close, and no further', n1.hp < 9999 && 9999 - n1.hp < d1 && far.hp === 9999, { near: Math.round(9999 - n1.hp), far: 9999 - far.hp });
  // the rebound
  const cost = () => { const f = p.force; key(' ', true); step(12); const c = f - p.force; key(' ', false); step(120); return c; };
  at(); const plain = cost();
  at(); e = foe(8); up(); dive(); key(' ', false); step(60, () => p.grounded && !p.airCut); const half = cost();
  at(); e = foe(8, 5); up(); dive(); key(' ', false); step(60, () => p.grounded && !p.airCut); const cd = p.cds.airCut, free = cost();
  ok('a leap off a dive costs about half', half > 1 && half < plain * 0.75, { plain: r2(plain), half: r2(half) });
  ok('off a kill the take-off is free and the dive is ready', free < half && free < plain * 0.35 && !(cd > 0), { free: r2(free), cd });
  // what it won't do
  at(); e = foe(8); solids.push({ box: true, x: 0, z: -15, hx: 6, hz: 0.5, h: 14, r: 6 }); GAME.solidsChanged && GAME.solidsChanged(); up(); ok('nobody is marked through a wall', !(p.leap && p.leap.mark), {}); key(' ', false);
  at(); e = foe(8); p.cds.airCut = 9; up(); ok('nor while the cut is cooling', p.leap && !p.leap.mark, {}); key(' ', false); step(100);
  at(); e = foe(-9); up(); ok('nor behind him', p.leap && !p.leap.mark, {}); key(' ', false); step(100);
  // the Jump Attack out of it
  at(); e = foe(3); G.unlocked.slam = true; up(); key('x', true); step(3); key('x', false); key(' ', false); ok('X out of a leap is the Jump Attack', p.slamming, {}); step(90); ok('and it lands', e.hp < 9999 && !p.slamming && !p.leap, { dmg: Math.round(9999 - e.hp) });
  // cut short
  at(); up(20); GAME.G.mode === 'play' && step(1); key(' ', false); step(120); ok('let go early, he just falls', p.grounded && !p.leap, {});
  return out;
});
for (const c of checks) console.log((c.pass ? 'ok    ' : 'FAIL  ') + c.name + '  ' + JSON.stringify(c.got));
for (const e of errors) console.log('FAIL  ' + e);
await browser.close();
process.exit(checks.some(c => !c.pass) || errors.length ? 1 : 0);
