// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DUEL STRAFE SMOKE: one on one strafe comes on by itself, and goes off for anyone else who could reach you, a look away,
// a foe who runs, ALT and the setting (player/duel-strafe.js). The BUILT game in the sandbox, with the clock held.
//   npm run build && npm run smoke:duel-strafe        (HERO=jedi | mando | trooper)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HERO = process.env.HERO || 'jedi';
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
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_jedi: '1', sw_trained_jedi: '1', sw_trained_mando: '1', sw_trained_trooper: '1', sw_sandbox_map: 'grassland' })) localStorage.setItem(k, v);
  } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
});
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href + '?' + HERO);
await page.waitForFunction((h) => window.GAME && GAME.G && document.getElementById('hero-' + h), HERO, { timeout: 90000 });
await page.evaluate((h) => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, HERO);
for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(500);
}
await page.waitForTimeout(3000);
await page.evaluate(() => __hold());
await page.waitForTimeout(600);   // (the frame already asked for lands, and asks for its next one on the held clock)

const checks = await page.evaluate(() => {
  const { G, player: p, solids, enemies } = GAME, out = [];
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  if (GAME.gfx && GAME.gfx.composer) GAME.gfx.composer.render = () => {};
  G.sandboxGod = true;
  const pos = () => p.group.position, V = pos().constructor;
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const alt = () => { document.dispatchEvent(Object.assign(new KeyboardEvent('keydown', { key: 'Alt', bubbles: true }), { byHand: true })); step(2); key('Alt', false); };
  const held = [];   // every foe stands where the test puts it
  const step = (n = 1, f) => { for (let i = 0; i < n; i++){ for (const h of held) h.e.group.position.set(h.x, h.e.group.position.y, h.z); __step(1); if (f) f(i); } };
  const clear = () => { held.length = 0; solids.length = 0; for (const e of [...enemies]) e.dead = true; step(100); };
  const at = () => { for (const k of ['w', 'a', 's', 'd']) key(k, false); pos().set(0, pos().y, 0); p.moveVel.set(0, 0, 0); G.yaw = 0; };
  const foe = (type, x, z) => {
    const had = new Set(enemies); GAME.spawnEnemy(type, new V(x, pos().y, z));
    const e = enemies.find(q => !had.has(q)); e.hp = e.maxHp = 9999; e.state = 'chase'; e.aiHold = true; e.home = { x, z };
    const h = { e, x, z }; held.push(h); return h;
  };
  const on = () => !!p.duelStrafe && !p.duelStrafeOff;

  clear(); at(); step(40); ok('nobody there: off', !on());
  const a = foe('acolyte', 0, 5); step(30); ok('one duellist: on', on(), { dp: !!a.e.dp });
  key('d', true); let worst = 0; step(12); step(20, () => { worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(p.faceYaw - G.yaw), Math.cos(p.faceYaw - G.yaw)))); }); key('d', false);
  ok('a sidestep keeps you facing the crosshair', worst < 0.5 && Math.abs(pos().x) > 1, { worst, x: pos().x }); at(); step(5);
  G.yaw = Math.PI; step(40); ok('looking away: off', !on()); G.yaw = 0; step(30); ok('looking back: on', on());
  const b = foe('grunt', 8, 8); step(40); ok('a trooper joins in: off', !on());
  b.x = 0; b.z = 26; step(40); ok('he is well off: on', on());
  held.splice(held.indexOf(b), 1); b.e.dead = true; const c = foe('blaster', 0, 26); step(40); ok('a gunner at the same distance: off', !on());
  held.splice(held.indexOf(c), 1); c.e.dead = true; step(100); ok('he falls: on', on());
  a.z = 9.5; step(40); ok('a few steps apart: stays on', on()); a.z = 14; step(40); ok('well apart: off', !on());
  a.z = 5; step(40); ok('close again: on', on()); step(60, (i) => { a.z += 6.5 / 60; pos().z += 6 / 60; }); ok('a foe who runs from you: off', !on()); at(); a.z = 5; step(60);
  ok('it turns to fight: on', on()); alt(); step(5); ok('ALT: off for this duel', !on() && !p.strafeLatch); step(60); ok('...and it stays off', !on());
  alt(); step(2); ok('ALT again: back on, not latched past the duel', on() && !p.strafeLatch);
  document.getElementById('autostrafectl').click(); step(5); ok('the setting: off', !on() && localStorage.getItem('sw_autostrafe') === '0' && document.getElementById('autostrafeval').textContent === 'OFF');
  document.getElementById('autostrafectl').click(); step(30); ok('...and on', on());
  clear(); step(40); ok('the duel is over: off', !on() && !p.duelStrafeOff);
  at(); foe('grunt', 0, 5); step(40); ok('a lone trooper is no duel', !on());
  return out;
});
for (const c of checks) console.log((c.pass ? 'ok    ' : 'FAIL  ') + HERO + ': ' + c.name + (c.pass ? '' : '  ' + JSON.stringify(c.got)));
for (const e of errors) console.log('FAIL  ' + e);
await browser.close();
process.exit(checks.some(c => !c.pass) || errors.length ? 1 : 0);
