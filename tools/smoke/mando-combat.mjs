// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MANDO COMBAT SMOKE — what the Mandalorian's gadgets do beyond their damage, on the BUILT game with the clock held (a
// fixed 1/60 s a frame): the rocket's job, a boss's move cut short, the pairings, the birds' marks, foes set alight,
// what fighting pays, and the dive kick and slam at speed.
//   npm run build && node tools/smoke/mando-combat.mjs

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
  const { G, player: p, solids, enemies, MANDO } = GAME, out = [];
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  if (GAME.gfx && GAME.gfx.composer) GAME.gfx.composer.render = () => {};
  G.sandboxGod = false;   // (his power must run out like anyone's: the health is topped up instead)
  const step = (n = 1, f) => { for (let i = 0; i < n; i++){ p.hp = 1e5; __step(1); if (f && f(i)) return i; } return -1; };
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const press = (k) => { key(k, true); step(2); key(k, false); };
  const click = () => { document.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); };
  const v = (x, y, z) => p.group.position.clone().set(x, y, z), r1 = (x) => +(+x).toFixed(1);
  const cam = GAME.camera;
  // the view turned onto a spot, gently, until the reticle is on it
  const aim = (at, n = 1) => { for (let i = 0; i < n; i++){
    const q = at(), d = cam.getWorldDirection(v(0, 0, 0)), dx = q.x - cam.position.x, dy = q.y - cam.position.y, dz = q.z - cam.position.z;
    const w = Math.atan2(dx, dz) - Math.atan2(d.x, d.z);
    G.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * 0.5; G.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - Math.asin(d.y)) * 0.5 * SIGN; step(1); } };
  let SIGN = 1;
  { G.pitch = 0; step(3); const a = cam.getWorldDirection(v(0, 0, 0)).y; G.pitch = 0.2; step(3); SIGN = cam.getWorldDirection(v(0, 0, 0)).y > a ? 1 : -1; G.pitch = 0; }
  for (const k of ['rocket', 'flame', 'grapple', 'slam', 'birds', 'deto']) G.unlocked[k] = true;
  const pack = solids.slice();
  const clear = () => { GAME.sandboxClear(); step(40); solids.length = 0; for (const k of ['w', 'f', 'e', 'v']) key(k, false);
    p.group.position.set(0, 0, 0); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; p.force = 100; p.jet = p.jetMax; p.stam = 100; p.flow = 0; p.flowSig = null; p.flowFeat = null; p.flowPaid = null;
    p.meleeT = 0; p.dive = null; p.lastDive = -9; p.heat = 0; p.overheat = false; for (const c in p.cds) p.cds[c] = 0; G.mastery = {}; G.yaw = 0; G.pitch = 0; step(5); };
  const F = () => ({ x: Math.sin(G.yaw), z: Math.cos(G.yaw) });
  // foes along the view: [type, m ahead, m to the side]
  const put = (...L) => { const d = cam.getWorldDirection(v(0, 0, 0)), l = Math.hypot(d.x, d.z), f = { x: d.x / l, z: d.z / l };
    const es = L.map(([t, a, s = 0]) => { GAME.spawnEnemy(t, v(f.x * a - f.z * s, 0, f.z * a + f.x * s), {}); const e = enemies[enemies.length - 1]; e._at = v(f.x * a - f.z * s, 0, f.z * a + f.x * s); return e; });
    step(120, () => { for (const e of es){ e.group.position.copy(e._at); e.stunT = 1; } return es.every(e => e.state !== 'spawn'); }); for (const e of es){ e.group.position.copy(e._at); e.stunT = 0; } return es; };
  const chest = (e) => () => v(e.group.position.x, e.group.position.y + 1.35, e.group.position.z);
  const hold = (es, n) => { for (const e of es) e.stunT = n / 60 + 0.1; };

  // THE ROCKET'S JOB
  clear(); let [a] = put(['blaster', 7]); hold([a], 60); aim(chest(a), 30); press('q'); step(60, () => a.state === 'knockdown'); ok('a rocket floors a trooper', a.state === 'knockdown' && !a.dead, { state: a.state });
  clear(); [a] = put(['flyer', 9]); if (a){ aim(() => v(a.group.position.x, a.group.position.y + 1.3, a.group.position.z), 40); a.stunT = 2; press('q'); step(90, () => { G.yaw += 0; aim(() => v(a.group.position.x, a.group.position.y + 1.3, a.group.position.z)); return a.dead; }); } ok('and blows a jet trooper out of the sky', a && a.dead, { hp: a && a.hp });
  clear(); [a] = put(['brute', 7]); hold([a], 60); aim(chest(a), 30); press('q'); step(60, () => a.state === 'stagger'); const st = a.st; ok('and staggers a brute', a.state === 'stagger' && st > 1.4, { st: r1(st) });

  // A BOSS'S MOVE CUT SHORT, once in a while
  clear(); GAME.spawnBoss(); step(10); const b = enemies.find(e => e.fin); step(900, () => !(b.fin.sig && b.fin.sig.id === 'intro'));
  const put2 = () => { const d = cam.getWorldDirection(v(0, 0, 0)); const l = Math.hypot(d.x, d.z); b.group.position.set(d.x / l * 7, 0, d.z / l * 7); };
  const rocketAt = (st) => { p.group.position.set(0, 0, 0); if (b.fin.sig) GAME.finaleMove(null); b.state = 'chase'; b.stunT = 3; put2(); aim(chest(b), 20); p.cds.rocket = 0; p.force = 100; put2();
    b.stunT = 0; b.state = st; b.st = b.wu = 3; press('q'); let hit = false; step(60, () => { if (b.state === st) b.st = 3; hit = hit || b.state === 'stagger'; return hit; }); return hit; };
  const first = rocketAt('windup'), openT = b.openUntil - G.gt; step(120);
  const second = rocketAt('windup');
  ok('a rocket cuts a boss\'s wind-up short and opens him', first && openT > 1, { first, open: r1(openT) });
  ok('but not again straight away', !second, { second });
  step(60 * MANDO.opening.again); b.st = 0; const idle = rocketAt('recover'); ok('and does nothing to him between moves', !idle, { idle });

  // PAIRINGS
  clear(); [a] = put(['blaster', 6]); hold([a], 90); aim(chest(a), 30);
  { const d = cam.getWorldDirection(v(0, 0, 0)), l = Math.hypot(d.x, d.z); solids.push({ x: d.x / l * 9.4, z: d.z / l * 9.4, r: 1.6, h: 6 }); }
  p.flow = 0; press('q'); step(80, () => a.state === 'stagger'); ok('a foe rocketed into a wall is left open', a.state === 'stagger' && a.st > 1.5, { state: a.state, st: r1(a.st) }); ok('and it fills the meter', p.flow > 10, { flow: r1(p.flow) });
  clear(); const [far, by] = put(['blaster', 12], ['blaster', 7, 1.4]); hold([far, by], 120); far.panicT = 0; aim(chest(far), 40); hold([far, by], 120);
  far.fireT = G.gt + 3; far.fireMine = true; G.unlocked.slam = false; press('x'); const hooked = !!p.grappleActive; G.unlocked.slam = true; step(50, () => by.fireT > G.gt);
  ok('a burning foe yanked in lights whoever it passes', by.fireT > G.gt, { hooked, lit: by.fireT > G.gt });
  clear(); G.unlocked.birds = false; [a] = put(['brute', 16]); hold([a], 200); G.mandoKit = { sidearm: 'single', primary: 'carbine' }; if (p.weapon !== 'single') GAME.switchWeapon('single'); step(40); aim(chest(a), 40);
  // (a shot has to meet it: a throw or two may be missed, so he gets four)
  const D0 = GAME.detos; let burstAt = -1, throws = 0;
  while (throws++ < 4 && burstAt < 0 && p.flow < 18){ step(60); hold([a], 200); p.flow = 0; p.force = 100; p.cds.birds = 0; p.cds.deto = 0; aim(chest(a), 40); press('v'); step(70, (i) => { const g = D0[D0.length - 1]; if (g && !(g.held > 0)){ aim(() => g.mesh.position.clone().addScaledVector(g.vel, 0.05)); if (i % 4 === 0){ p.fireCd = 0; click(); } if (g.air){ burstAt = i; } } return burstAt >= 0 || (i > 20 && !D0.length); }); }
  ok('a detonator shot in the air goes off', burstAt >= 0 || p.flow >= 18, { throws, flow: r1(p.flow) }); G.unlocked.birds = true;

  // THE BIRDS' MARKS
  clear(); [a] = put(['blaster', 9]); hold([a], 90); { const d = cam.getWorldDirection(v(0, 0, 0)), l = Math.hypot(d.x, d.z); solids.push({ x: d.x / l * 5, z: d.z / l * 5, r: 1.4, h: 6 }); }
  a.birdT = -99; step(20); press('v'); ok('birds will not fly at a foe behind a wall', !(p.cds.birds > 0) && p.force > 90, { cd: r1(p.cds.birds || 0) });
  solids.length = 0; hold([a], 90); aim(chest(a), 20); press('v'); ok('and will once he can see it', p.cds.birds > 10, { cd: r1(p.cds.birds || 0) });

  // SET ALIGHT
  step(200); clear();   // (the flock lands first)
  [a] = put(['blaster', 5]); aim(chest(a), 5); key('f', true); step(26, () => { aim(chest(a)); return a.fireT > G.gt; }); key('f', false);
  const h0 = a.hp, q0 = a.group.position.clone(); let act = 0; step(75, () => { if (a.state === 'windup' || a.state === 'strike') act++; return false; });
  ok('flame sets a trooper alight', a.fireT > G.gt || a.dead, {}); ok('it burns on after the stream', a.hp < h0 - 3, { from: r1(h0), to: r1(a.hp) }); ok('and it runs instead of fighting', act === 0 && a.group.position.distanceTo(q0) > 1.5, { act, ran: r1(a.group.position.distanceTo(q0)) });

  // WHAT FIGHTING PAYS
  clear(); p.lastHurt = p.lastStrikeT = -99; p.force = 10; step(60); const calm = p.force - 10; [a] = put(['brute', 14]); hold([a], 80); p.force = 10; step(60); const fight = p.force - 10;
  ok('power comes back slower in a fight', fight < calm * 0.75 && fight > calm * 0.5, { calm: r1(calm), fight: r1(fight) });

  // SPEED
  const kick = (vy, sp) => { clear(); const [e] = put(['grunt', 5]); e.hp = e.maxHp = 500; hold([e], 60); aim(chest(e), 20); hold([e], 60); const d = cam.getWorldDirection(v(0, 0, 0)), l = Math.hypot(d.x, d.z);
    p.group.position.y = 4.5; p.grounded = false; p.vy = vy; p.moveVel.set(d.x / l * sp, 0, d.z / l * sp); press('e'); let up = 0, floored = false; step(70, () => { up = Math.max(up, e.group.position.y); floored = floored || e.state === 'knockdown'; return false; }); return { dmg: 500 - e.hp, up: r1(up), floored }; };
  const hop = kick(0, 0), dive = kick(-14, 24);
  ok('a hop\'s kick only shoves', hop.dmg > 0 && !hop.floored, hop); ok('a full-speed one launches', dive.floored && dive.up > 1 && dive.dmg > hop.dmg * 2, dive);
  const slam = (vy, sp) => { clear(); const [e] = put(['brute', 2.5]); e.hp = e.maxHp = 900; hold([e], 90); p.group.position.y = 6; p.grounded = false; p.vy = vy; p.moveVel.set(0, 0, sp); press('x'); step(90, () => e.hp < 900); return 900 - e.hp; };
  const s0 = slam(0, 0), s1 = slam(-20, 20); ok('a slam called at speed hits harder', s0 > 0 && s1 > s0 * 1.08, { slow: r1(s0), fast: r1(s1) });
  solids.push(...pack);
  return out;
});
for (const c of checks) console.log((c.pass ? 'ok    ' : 'FAIL  ') + c.name + '  ' + JSON.stringify(c.got));
for (const e of errors) console.log('FAIL  ' + e);
await browser.close();
process.exit(checks.some(c => !c.pass) || errors.length ? 1 : 0);
