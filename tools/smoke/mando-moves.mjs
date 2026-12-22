// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MANDO MOVES SMOKE — the Mandalorian's momentum, on the BUILT game with the clock held (a fixed 1/60 s a frame, so a
// slow machine can't change the result): the swoop out of a boost dive, the flare and the heavy landing, slide-jumps
// that run on fuel, one set of jet charges behind every escape, his heavier feet, and the same man before he has a pack.
//   npm run build && node tools/smoke/mando-moves.mjs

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
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_mando: '1', sw_trained_mando: '1', sw_sandbox_map: 'grassland' })) localStorage.setItem(k, v);
  } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
});
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href + '?mando');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-mando'), null, { timeout: 90000 });
await page.evaluate(() => { document.getElementById('hero-mando').click(); document.getElementById('mode-sandbox').click(); });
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
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  let fight = true;
  const step = (n = 1, f) => { for (let i = 0; i < n; i++){ p.lastHurt = fight ? G.gt : -99; p.lastStrikeT = -99; __step(1); if (f && f(i)) return i; } return -1; };
  const tap = (k, n = 4) => { key(k, true); step(n); key(k, false); };
  const Z = -66, hs = () => Math.hypot(p.moveVel.x, p.moveVel.z), r1 = (x) => +x.toFixed(1);
  const far = (n) => { let m = 0; for (let i = 0; i < n; i++){ const a = p.group.position.clone(); step(1); m += Math.hypot(p.group.position.x - a.x, p.group.position.z - a.z); if (p.group.position.z > 50) p.group.position.z -= 100; } return m; };
  const at = (y = 0) => {
    for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'c']) key(k, false);
    p.group.position.set(0, p.group.position.y, Z); step(140);
    p.group.position.set(0, p.group.position.y + y, Z); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0;
    if (y) p.grounded = false;
    p.flip = null; p.slideT = 0; p.landStagT = 0; p.slideHopAt = null; p.jet = p.jetMax; p.jetCharges = 3; p.jetRecharge = 0; for (const c in p.cds) p.cds[c] = 0;
    G.yaw = 0; G.pitch = 0;
  };
  solids.length = 0; for (const e of [...enemies]) e.dead = true;
  const pack = p.up.jetTier;

  // SWOOP: dive with the boost, level out, and the fall is speed
  const boostRun = (dive) => {
    at(16); key('w', true); step(12); key('Shift', true); step(4); if (dive) G.pitch = 0.9;
    let fell = 0; step(200, () => { fell = Math.max(fell, -p.vy); return dive ? -p.vy > 20 : p.group.position.y < 9; });
    G.pitch = 0; let top = 0, vy = -99; const trace = []; step(26, (i) => { if (i % 4 === 0) trace.push([r1(p.group.position.y), r1(p.vy), r1(hs()), p.boosting, r1(p.swoop || 0), r1(p.diveV || 0)]); top = Math.max(top, hs()); vy = Math.max(vy, p.vy); }); return { fell, top, vy, trace };
  };
  const lvl = boostRun(false), sw = boostRun(true);
  ok('a dive pulled level is faster than flying flat', sw.top > lvl.top + 6, { flat: r1(lvl.top), swoop: r1(sw.top), trace: sw.trace });
  ok('and it stops the fall', sw.vy > -3, { fell: r1(sw.fell), after: r1(sw.vy) });
  step(100, () => { p.vy = 0; p.jet = p.jetMax; }); ok('the extra speed bleeds off', hs() < 28, { after: r1(hs()) });

  // LANDINGS: the same drop, flared and not
  const drop = (when) => {   // when: seconds before touchdown SPACE is tapped (negative: after it)
    at(8); p.jet = 40; p.moveVel.set(0, 0, 14); key('w', true); let done = false, late = 0, jet0 = 0, hit = 0, lift = 0;
    for (let i = 0; i < 200; i++){
      const h = p.group.position.y - (p.groundY || 0);
      if (when > 0 && !done && h <= -p.vy * when){ done = true; jet0 = p.jet; key(' ', true); }
      if (done && i % 8 === 7) key(' ', false);
      if (p.grounded){ late++; if (when < 0 && !done && late >= -when * 60){ done = true; jet0 = p.jet; key(' ', true); } if (late === 9) break; }
      hit = Math.max(hit, -p.vy); step(1); lift = Math.max(lift, p.vy);
    }
    key(' ', false); return { hit, v: hs(), stag: p.landStagT > 0, fuel: p.jet - jet0, lift };
  };
  const miss = drop(0), clean = drop(0.15), early = drop(0.27), late = drop(-0.05);
  ok('a hard landing is heavy', miss.stag && miss.v < 4, miss);
  for (const [n, c] of [['a flare', clean], ['a flare at the edge of the window', early], ['a flare a hair late', late]])
    ok(n + ' lands clean, keeps his speed and pays fuel', !c.stag && c.v > miss.v + 3 && c.fuel > 8 && c.lift < 5, { v: r1(c.v), fuel: r1(c.fuel), lift: r1(c.lift), hit: r1(c.hit) });
  at(); tap(' '); step(60, () => p.grounded); ok('a hop needs no flare', !(p.landStagT > 0) && !(p.heavyAt > G.gt - 1), {});

  // SLIDE-JUMPS: the first is free, the next burn fuel, and a dry tank has no speed in it
  const chain = (sec, dry) => {
    at(); key('w', true); step(20); const jets = []; let m = 0; let was = 0;
    for (let i = 0; i < sec * 60; i++){
      if (dry) p.jet = 0;
      if (i % 4 === 0 && p.grounded && !(p.slideT > 0)) key('c', true); else if (i % 4 === 2) key('c', false);
      if (p.slideT > 0 && p.slideT < 0.6 && i % 4 === 1){ was = p.jet; key(' ', true); jets.push(was - p.jet); } else if (i % 4 === 3) key(' ', false);
      m += far(1);
    }
    return { m, jets: jets.map(r1), jet: r1(p.jet) };
  };
  const run = (() => { at(); key('w', true); step(20); return far(240); })();
  const wet = chain(4), long = chain(12), dry = chain(4, true);
  ok('the first slide-jump is free, the rest burn fuel', !wet.jets[0] && wet.jets[1] > 10, wet);
  ok('kept up, they empty the tank', long.jet < p.jetMax * 0.4, long);
  ok('a dry tank slides far less', dry.m < wet.m * 0.75, { run: r1(run), dry: r1(dry.m), wet: r1(wet.m) });

  // CHARGES: jet dive, rocket boost and air dodge all draw on the same three
  at(); key('w', true); tap('Shift'); step(3); tap('Shift', 2); ok('a jet dive spends a charge', p.flip && p.flip.jet && p.jetCharges === 2, { n: p.jetCharges });
  at(); key('w', true); p.jetCharges = 0; tap('Shift'); step(3); tap('Shift', 2); ok('with none left there is no jet dive', p.flip && !p.flip.jet && p.jet >= p.jetMax - 1, { n: p.jetCharges });
  fight = false; at(); key('w', true); p.jetCharges = 2; p.jetRecharge = 0; tap('Shift'); step(3); tap('Shift', 2); ok('out of a fight it is free', p.flip && p.flip.jet && p.jetCharges >= 2, { n: p.jetCharges }); fight = true;
  const mash = (sec, n) => { at(); key('w', true); let safe = 0, m = 0, ds = p.dashStartT; const kinds = {};
    for (let i = 0; i < sec * 60; i++){ if (i % n === 2) key('Shift', true); if (i % n === 5) key('Shift', false); m += far(1); if (p.dashT > 0) safe++; if (p.dashStartT !== ds){ ds = p.dashStartT; kinds[p.dodgeKind] = (kinds[p.dodgeKind] || 0) + 1; } }
    return { m: r1(m), safe: +(safe / sec / 60).toFixed(2), jet: r1(p.jet), kinds }; };
  const m4 = mash(4, 10), m12 = mash(12, 10);
  ok('mashing dodge is safe 25 to 35% of the time', m12.safe >= 0.25 && m12.safe <= 0.36, { m4, m12 });

  // FEET: slower off the mark and quicker to stop than the trooper's 70 / 95
  at(); key('w', true); const go = step(60, () => hs() > 5); step(40); key('w', false); const stop = step(60, () => hs() < 0.5);
  ok('a slower start, a firm stop', go >= 5 && go <= 12 && stop <= 8, { startFrames: go + 1, stopFrames: stop + 1 });

  // BEFORE THE PACK (Act I): no flare, no fuel, but the dive, the slide and the feet are his
  p.up.jetTier = 0; for (const k of ['jet1', 'jet2', 'jet3']) G.unlocked[k] = false;
  at(); key('w', true); tap('Shift'); ok('without the pack he still dives', p.dodgeKind === 'dive' && p.flip, {});
  const bare = chain(4), fall = drop(0.15);
  ok('and slides, on his own legs', bare.m > run && bare.m < wet.m * 0.8, { run: r1(run), m: r1(bare.m) });
  ok('and a tap at the ground is no flare', fall.fuel <= 5, { fuel: r1(fall.fuel) });
  p.up.jetTier = pack;
  return out;
});
for (const c of checks) console.log((c.pass ? 'ok    ' : 'FAIL  ') + c.name + '  ' + JSON.stringify(c.got));
for (const e of errors) console.log('FAIL  ' + e);
await browser.close();
process.exit(checks.some(c => !c.pass) || errors.length ? 1 : 0);
