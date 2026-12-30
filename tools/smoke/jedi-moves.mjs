// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JEDI MOVES SMOKE — how a Jedi moves, on the BUILT game with the clock held (a fixed 1/60 s a frame, so a slow machine
// can't change the result): the flow that different moves in a row build, each form's own dodge, the cost of stepping
// over and over, and the dash out of a fight, which gets you there but doesn't keep you safe.
//   npm run build && node tools/smoke/jedi-moves.mjs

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
  const { G, player: p, solids, enemies } = GAME, out = [];
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  if (GAME.gfx && GAME.gfx.composer) GAME.gfx.composer.render = () => {};
  G.sandboxGod = true;
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const safeNow = () => p.dashT > 0 && !(p.dashSoftUntil > G.gt && G.gt >= (p.dashSoftFrom || 0));
  let fight = true;
  const step = (n = 1, f) => { for (let i = 0; i < n; i++){ p.lastHurt = fight ? G.gt : -99; p.lastStrikeT = -99; __step(1); if (f && f(i)) return i; } return -1; };
  const tap = (k, n = 3) => { key(k, true); step(n); key(k, false); };
  const r2 = (x) => +x.toFixed(2), pos = () => p.group.position;
  const form = (f) => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); };
  const clear = () => { solids.length = 0; for (const e of [...enemies]) e.dead = true; step(100); };
  const at = () => {
    for (const k of ['w', 'a', 's', 'd', ' ', 'Shift']) key(k, false);
    pos().set(0, pos().y, -20); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; p.mantle = null; p.flip = null; G.yaw = 0; G.pitch = 0;
    step(130);
    pos().x = 0; pos().z = -20; p.force = 100; p.stam = p.maxStam || 130; p.dashCharges = null; p.dashT = 0; p.momentum = null; p.atkT = 0;
    p.formDodgeAt = p.dodgeRunAt = -99; p.flowLast = null; p.flowN = 0; G.yaw = 0; G.pitch = 0; for (const c in p.cds) p.cds[c] = 0;
  };
  // which way is ahead, measured rather than assumed
  at(); key('w', true); step(20); key('w', false);
  const fz = Math.sign(pos().z + 20);
  const foe = (d, x = 0, type = 'grunt') => {   // a dummy d metres ahead, that never moves or swings by itself
    const had = new Set(enemies); GAME.spawnEnemy(type, new p.group.position.constructor(x, pos().y, -20 + fz * d));
    const e = enemies.find(q => !had.has(q)); if (!e) return null;
    e.hp = e.maxHp = 9999; step(1); e.state = 'approach'; e.dummy = true; e.home = { x, z: -20 + fz * d }; e.group.position.set(x, pos().y, -20 + fz * d); return e;
  };
  const dodge = (k, n = 40, f) => { if (k) key(k, true); step(1); key('Shift', true); step(3); key('Shift', false); step(n, f); if (k) key(k, false); };
  const gap = (e) => Math.hypot(e.group.position.x - pos().x, e.group.position.z - pos().z);
  clear();

  // FLOW
  form('niman'); at(); step(20); let c0; p.focus = 0;
  key('d', true); tap('Shift'); step(26); const n1 = p.flowN; c0 = p.dashCharges;
  tap(' '); step(6); tap(' '); step(4); const n2 = p.flowN; tap('Shift'); step(4); const n3 = p.flowN; key('d', false);
  ok('a step, a leap and a dash make a chain of three', n1 === 1 && n2 === 2 && n3 === 3, { n1, n2, n3 });
  ok('the third hands the dash back', c0 != null && p.dashCharges >= c0 - 0.05, { before: c0, after: p.dashCharges });
  ok('and earns a little Focus', p.focus > 0 && p.focus <= 5, { focus: p.focus });
  const top = (n) => { at(); key('w', true); let v = 0; step(100, () => { p.flowN = n; p.flowT = G.gt; v = Math.hypot(p.moveVel.x, p.moveVel.z); }); key('w', false); return v; };
  const v1 = top(0), v3 = top(3); ok('and keeps more pace', v3 > v1 * 1.08 && v3 < v1 * 1.25, { plain: r2(v1), flow3: r2(v3) });
  at(); dodge('d', 30); dodge('d', 30); ok('the same move twice is no flow', p.flowN === 1, { n: p.flowN });

  // THE COST: stepping over and over
  const mash = (f) => { form(f); at(); let safe = 0; const N = 360; key('d', true); for (let i = 0; i < N; i++){ if (i % 14 === 5) key('Shift', true); if (i % 14 === 8) key('Shift', false); step(1); if (safeNow()) safe++; if (Math.abs(pos().x) > 30) pos().x = 0; } key('d', false); return safe / N; };
  const share = {}; for (const f of ['shiicho', 'soresu', 'juyo', 'djemso', 'ataru']) share[f] = r2(mash(f));
  ok('mashing the dodge leaves a Jedi open most of the time', Object.values(share).every(x => x < 0.38 && x > 0.12), share);

  // OUT OF A FIGHT the dash is travel, not cover
  const { hurtPlayer } = GAME; fight = false; at(); G.sandboxGod = false; key('w', true); step(4); key('Shift', true); step(3); key('Shift', false);
  const open = p.dashT > 0 && !safeNow(); key('w', false); ok('a dash out of a fight does not protect', open, { dashT: r2(p.dashT) });
  fight = true; at(); key('d', true); tap(' '); step(8); tap('Shift'); ok('in a fight it does', safeNow(), { dashT: r2(p.dashT) }); key('d', false); G.sandboxGod = true;

  // THE FORMS
  form('shiicho'); at(); let a = foe(1.8), b = foe(-1.8); const ga = gap(a), gb = gap(b); dodge('d', 36);
  ok('Shii-Cho sweeps back what stands close, on both sides', Math.abs(a.group.position.z + 20) > ga + 0.6 && Math.abs(b.group.position.z + 20) > gb + 0.6, { a: r2(Math.abs(a.group.position.z + 20)), b: r2(Math.abs(b.group.position.z + 20)) });
  clear(); form('djemso'); at(); a = foe(2.2); const z0 = a.group.position.z; dodge('w', 36);
  ok('Djem So drives what it meets back', (a.group.position.z - z0) * fz > 1.2 && (a.group.position.z - z0) * fz < 5, { moved: r2((a.group.position.z - z0) * fz) });
  clear(); form('juyo'); at(); a = foe(3); dodge('w', 0); const passing = !!p.mantle; step(34);
  const past = (pos().z - a.group.position.z) * fz, fy = { x: -Math.sin(G.yaw), z: -Math.cos(G.yaw) }, look = ((a.group.position.x - pos().x) * fy.x + (a.group.position.z - pos().z) * fy.z) / gap(a);
  ok('Juyo passes a foe and ends at its back, facing it', passing && past > 0.8 && Math.abs(look) > 0.8, { passing, past: r2(past), look: r2(look), mom: p.momentum && p.momentum.kind });
  at(); clear(); at(); dodge('w', 0); ok('with nobody there it is a plain step', !p.mantle, {}); step(40);
  form('makashi'); at(); a = foe(3.4); dodge('s', 14); ok('Makashi: the step back loads a thrust', p.momentum && p.momentum.kind === 'thrust', p.momentum);
  clear(); form('soresu'); at(); dodge('d', 4); ok('Soresu: the guard is up through the step', p.stepGuardUntil > G.gt, {}); step(60); ok('and comes down after', !(p.stepGuardUntil > G.gt), {});
  form('vaapad'); at(); a = foe(1.6); key('d', true); step(1); tap('Shift', 2);
  if (hurtPlayer){ hurtPlayer(10, a.group.position); ok('Vaapad: a perfect dodge stores the blow', a.shatterUntil > G.gt, { until: a.shatterUntil }); }
  key('d', false); step(50); clear();
  // BARE HANDS: LMB held down gathers a charged palm (player/jedi/palm.js), and only letting go throws it
  const lmb = (on, b = 0) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  form('niman'); at(); tap('4'); step(60);
  let blows = [], blow = null; const watch = (n) => step(n, () => { p.stam = 100; if (p.palm && p.palm !== blow){ blow = p.palm; blows.push(blow.B.kind + (blow.B.full ? ' full' : '')); } });
  const held = (f) => { blows = []; f(); lmb(false); watch(60); return blows.join(); };
  let got = held(() => { lmb(true); watch(4); }); ok('a tap is a jab', got === 'jab', { got }); step(60);
  got = held(() => { lmb(true); watch(240); if (blows.length) blows.push('early'); }); ok('a held palm waits to be let go', got === 'charge full', { got }); step(60);
  got = held(() => { lmb(true); watch(4); lmb(false); watch(3); lmb(true); watch(110); }); ok('held down in the middle of a jab, it gathers next', got === 'jab,charge full', { got }); step(60);
  got = held(() => { lmb(true); watch(40); lmb(true, 2); watch(10); lmb(false, 2); watch(90); }); ok('broken off by the guard, it gathers again', got === 'charge full', { got }); step(60);
  got = held(() => { lmb(true); watch(40); lmb(true, 2); watch(10); }); lmb(false, 2); ok('let go behind the guard, nothing is thrown', got === '', { got });
  tap('4'); step(60);
  ok('and it all comes to rest', !p.mantle && !p.formDodge && Math.abs(p.group.rotation.z) < 0.05, { z: r2(p.group.rotation.z) });
  return out;
});
for (const c of checks) console.log((c.pass ? 'ok    ' : 'FAIL  ') + c.name + '  ' + JSON.stringify(c.got));
for (const e of errors) console.log('FAIL  ' + e);
await browser.close();
process.exit(checks.some(c => !c.pass) || errors.length ? 1 : 0);
