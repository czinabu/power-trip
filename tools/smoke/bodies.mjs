// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOLID BODIES SMOKE — nobody walks through an enemy (player/contact.js, enemies/heroroom.js), on the BUILT game with the clock
// held (a fixed 1/60 s a frame). For each hero: a run straight at a foe stops at its body, a run at its shoulder slides round it, a
// line of them holds, a foe that comes at him stops at his body and never moves him, and a dodge, a slide and a jump still get him
// out of a crowd.
//   npm run build && npm run smoke:bodies          (HEROES=jedi for one; DIST=<index.html> for another build)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
let failed = false;
for (const hero of (process.env.HEROES || 'jedi,mando,trooper').split(',')){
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
      const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: 'grassland' };
      for (const h of ['jedi', 'mando', 'trooper']){ S['sw_camp_' + h] = '1'; S['sw_trained_' + h] = '1'; }
      for (const k in S) localStorage.setItem(k, S[k]);
    } catch (e){ /* no storage: the defaults do */ }
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
    navigator.getGamepads = () => [];
  });
  await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href + '?' + hero);
  await page.waitForFunction(h => window.GAME && GAME.G && document.getElementById('hero-' + h), hero, { timeout: 90000 });
  await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
  for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
    await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
    await page.waitForTimeout(500);
  }
  // (three seconds of the GAME: in three of the clock's a slow machine had hardly set the hero down, and then nobody walked anywhere)
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; window.__from = GAME.G.gt; });
  await page.waitForFunction(() => GAME.G.gt - __from > 3, null, { timeout: 120000, polling: 100 });
  await page.evaluate(() => __hold());
  await page.waitForTimeout(600);

  const checks = await page.evaluate(() => {
    const { G, player: p, solids, enemies, squad } = GAME, out = [], pp = p.group.position;
    const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
    GAME.gfx.composer.render = () => {};
    G.sandboxGod = true; solids.length = 0;
    const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
    const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const step = (n, each) => { for (let i = 0; i < n; i++){ p.stam = 100; p.force = 100; p.hp = Math.max(p.hp, 500); p.lastHurt = G.gt; __step(1); if (each) each(i); } };
    const clear = () => { for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'c', 'Control']) key(k, false); GAME.sandboxClear(); solids.length = 0;
      squad.clearSquad();   // (the trooper's own men, who would shoot the foe off its spot) step(80);
      pp.set(0, 0, 0); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; p.flip = null; p.slideT = 0; for (const c in p.cds) p.cds[c] = 0; G.yaw = 0; G.pitch = 0.1; p.sprintOn = true; step(2); };
    // a foe that stands where it is put (stunned), or a live one
    const foe = (type, x, z, live) => { GAME.spawnEnemy(type, { x, y: 0, z }); const e = enemies[enemies.length - 1];
      e.group.position.set(x, 0, z); e.group.rotation.y = Math.PI; e.hp = e.maxHp = 1e5; e.state = 'chase'; e.stunT = live ? 0 : 999; return e; };

    for (const type of ['grunt', 'blaster', 'brute', 'acolyte', 'phalanx']){
      clear(); const e = foe(type, 0, 4); let near = 9;
      const at = { x: e.group.position.x, z: e.group.position.z };
      key('w', true); step(90, () => { near = Math.min(near, flat(pp, e.group.position)); });
      ok('a run at a ' + type + ' stops at its body', near > 0.6 && near < 1.4 && pp.z < e.group.position.z, { near: +near.toFixed(2), z: +pp.z.toFixed(2) });
      ok('...and leaves it where it stood', flat(at, e.group.position) < 0.05, { moved: +flat(at, e.group.position).toFixed(2) });
    }
    { clear(); const e = foe('grunt', 0.45, 4); let near = 9;
      key('w', true); step(90, () => { near = Math.min(near, flat(pp, e.group.position)); });
      ok('a run at its shoulder slides round it', near > 0.6 && pp.z > 5, { near: +near.toFixed(2), z: +pp.z.toFixed(2) }); }
    { clear(); for (let i = -3; i <= 3; i++) foe('grunt', i * 1.05 + 0.4, 4);
      key('w', true); step(150);
      ok('a line of them holds', pp.z < 4, { z: +pp.z.toFixed(2) }); }
    { clear(); const e = foe('grunt', 0, 0.3); step(1); key('s', true); step(40);
      ok('he can always walk out of one', flat(pp, e.group.position) > 2, { d: +flat(pp, e.group.position).toFixed(2) }); }
    // live ones come at him while he stands there: they stop at his body, and he is not moved (their blows apart: none may land)
    { clear(); const E = [foe('grunt', 0, 5, true), foe('grunt', 2, -5, true), foe('acolyte', -5, 0, true)]; let near = 9, moved = 0;
      step(240, () => { for (const e of E){ e.atkCd = 9; if (e.state === 'chase') near = Math.min(near, flat(pp, e.group.position)); } if (!p.thrown && !(p.flinchT > 0)) moved = Math.max(moved, Math.hypot(p.moveVel.x, p.moveVel.z)); });
      ok('foes that come at him stop at his body', near > 0.6, { near: +near.toFixed(2) });
      ok('...and do not walk him about', moved < 0.1, { pace: +moved.toFixed(2) }); }
    // one walked onto him: it is the one that backs out
    { clear(); const e = foe('grunt', 0.2, 0.1, true); step(30, () => { if (e.state !== 'chase') { e.state = 'chase'; } });
      ok('a foe that stands in him backs out', flat(pp, e.group.position) > 0.65 && Math.hypot(pp.x, pp.z) < 0.05, { d: +flat(pp, e.group.position).toFixed(2), he: +Math.hypot(pp.x, pp.z).toFixed(2) }); }
    // penned in on every side, shoulder to shoulder
    const pen = () => { clear(); for (let i = 0; i < 10; i++) foe('grunt', Math.sin(i * Math.PI / 5) * 1.6, Math.cos(i * Math.PI / 5) * 1.6); step(2); };
    pen(); key('w', true); step(90); ok('walking does not get him out of a ring of them', Math.hypot(pp.x, pp.z) < 1.6, { d: +Math.hypot(pp.x, pp.z).toFixed(2) });
    pen(); key('w', true); step(4); key('Shift', true); step(3); key('Shift', false); step(60);
    ok('a dodge does', Math.hypot(pp.x, pp.z) > 2, { d: +Math.hypot(pp.x, pp.z).toFixed(2), kind: p.dodgeKind });
    // a jump over one
    { clear(); const e = foe('grunt', 0, 5); let near = 9;
      key('w', true); step(12); key(' ', true); step(5); key(' ', false); step(70, () => { if (pp.y < 1.2) near = Math.min(near, flat(pp, e.group.position)); });
      ok('a jump at one never leaves him in it', flat(pp, e.group.position) > 0.6, { d: +flat(pp, e.group.position).toFixed(2), near: +near.toFixed(2), z: +pp.z.toFixed(2) }); }
    clear();
    return out;
  });
  for (const c of checks){ console.log(`${c.pass ? 'ok' : 'FAIL'}: ${hero}: ${c.name}${c.pass ? '' : '  got ' + JSON.stringify(c.got)}`); if (process.env.SHOW && c.pass) console.log('     ' + JSON.stringify(c.got)); if (!c.pass) failed = true; }
  for (const e of errors){ console.log('FAIL: ' + e); failed = true; }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
