// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOLID BODIES SMOKE — nobody walks through an enemy (player/contact.js, enemies/heroroom.js), on the BUILT game with the clock
// held (a fixed 1/60 s a frame). For each hero: a run straight at a foe stops at its body, a run at its shoulder slides round it, a
// line of them holds, a foe that comes at him stops at his body and never moves him, a dodge and a slide are stopped too, and a jump gets
// him out of a crowd. Then the same for everybody who is not a foe (world/persons.js): people, story figures, the squad, a crowd's.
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

  const checks = await page.evaluate((jedi) => {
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
    // nor does a dash, a roll or a slide: over their heads is the way out, one deep or two
    const shift = () => { key('Shift', true); step(3); key('Shift', false); };
    pen(); key('w', true); step(4); shift(); step(5); shift(); step(60); ok('nor does a dodge, or two', Math.hypot(pp.x, pp.z) < 1.6, { d: +Math.hypot(pp.x, pp.z).toFixed(2), kind: p.dodgeKind });
    for (const deep of [1, 2]){ pen(); if (deep > 1) for (let i = 0; i < 16; i++) foe('grunt', Math.sin(i * Math.PI / 8) * 2.7, Math.cos(i * Math.PI / 8) * 2.7);
      let low = 9; key('w', true); step(1); key(' ', true); step(4); key(' ', false); if (deep > 1 && jedi){ step(10); key(' ', true); step(4); key(' ', false); }
      step(80, () => { for (const e of enemies) if (pp.y < 1.2) low = Math.min(low, flat(pp, e.group.position)); }); ok('a jump does, ' + deep + ' deep', Math.hypot(pp.x, pp.z) > 3.3, { d: +Math.hypot(pp.x, pp.z).toFixed(2), low: +low.toFixed(2) }); }
    for (const type of ['grunt', 'brute', 'acolyte']){ clear(); const e = foe(type, 0, 3); let near = 9; key('w', true); step(3); shift(); step(50, () => { near = Math.min(near, flat(pp, e.group.position)); }); key('w', false);
      ok('a dodge straight at a ' + type + ' never goes through it', near > 0.6, { near: +near.toFixed(2), z: +pp.z.toFixed(2) }); }
    { clear(); const e = foe('grunt', 0, 7); let near = 9; key('w', true); step(40); key('c', true); step(3); key('c', false); step(40, () => { if (e.state === 'chase') near = Math.min(near, flat(pp, e.group.position)); }); key('w', false);
      ok('nor does a slide', near > 0.6, { near: +near.toFixed(2), z: +pp.z.toFixed(2), foe: e.state }); }
    for (const [k, w] of [['a', 'left'], ['d', 'right']]){ clear(); const e = foe('acolyte', 0, 1.5); let near = 9; key(k, true); step(2); shift(); step(40, () => { near = Math.min(near, flat(pp, e.group.position)); }); key(k, false);
      ok('a sidestep ' + w + ' in front of a duellist still goes', Math.abs(pp.x) > 1.8 && near > 0.6, { x: +pp.x.toFixed(2), near: +near.toFixed(2) }); }
    // a jump over one
    { clear(); const e = foe('grunt', 0, 5); let near = 9;
      key('w', true); step(12); key(' ', true); step(5); key(' ', false); step(70, () => { if (pp.y < 1.2) near = Math.min(near, flat(pp, e.group.position)); });
      ok('a jump at one never leaves him in it', flat(pp, e.group.position) > 0.6, { d: +flat(pp, e.group.position).toFixed(2), near: +near.toFixed(2), z: +pp.z.toFixed(2) }); }
    // EVERYBODY ELSE (world/persons.js): somebody being got out, a story figure, a squadmate, a crowd's own, a foe he has turned
    const { persons } = GAME, put = (g, x, z) => { g.position.set(x, 0, z); g.rotation.y = Math.PI; if (!g.parent) persons.scene.add(g); return g; };
    const mate = (x, z) => { squad.addSquadmate({ x, z }); const a = squad.allies[squad.allies.length - 1]; a.group.position.set(x, 0, z); return a; };
    const runAt = (name, at, drop, turn = 90) => { let near = 9; key('w', true); step(turn, () => { near = Math.min(near, flat(pp, at())); }); key('w', false);
      ok('a run at ' + name + ' stops at their body', near > 0.45 && near < 1.4 && pp.z < at().z, { near: +near.toFixed(2), z: +pp.z.toFixed(2) }); if (drop) drop(); };
    { clear(); const g = put(persons.civilian('archivist', 1), 0, 4); runAt('somebody being got out', () => g.position, () => g.removeFromParent()); }
    { clear(); const g = put(persons.civilian('youngling', 1), 0, 4); runAt('a child', () => g.position, () => g.removeFromParent()); }
    { clear(); const F = persons.figure('MASTER VAEL', 0, 4, Math.PI); runAt('a story figure', () => F.g.position);
      F.g.visible = false; clear(); key('w', true); step(90); key('w', false); ok('one who is not there takes up no room', pp.z > 5, { z: +pp.z.toFixed(2) }); F.g.visible = true;
      clear(); F.g.rotation.x = -1.4; step(20); key('w', true); step(90); key('w', false); ok('nor does one who lies on the ground', pp.z > 5, { z: +pp.z.toFixed(2) }); F.g.removeFromParent(); }
    { clear(); const F = persons.figure('MASTER VAEL', 0, 4, Math.PI, { holo: true }); step(20); key('w', true); step(90); key('w', false); ok('nor does a hologram', pp.z > 5, { z: +pp.z.toFixed(2) }); F.g.removeFromParent(); if (F.base) F.base.removeFromParent(); }
    { clear(); const C = persons.crowd({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f7fd6, scale: 1, ranged: true }, 2); persons.scene.add(C.group); C.step(0.016); C.set(0, 0, 0, 4, 0, 'stand', 0, 1); C.flush();
      runAt('one of a crowd', () => ({ x: 0, z: 4 }), () => C.group.removeFromParent()); }
    { clear(); const e = foe('grunt', 0, 4); e.converted = true; e.convT = 99; runAt('a foe he has turned', () => e.group.position); }
    // one who walks into him takes him along with them, and is never walked through
    { clear(); const g = put(persons.civilian('archivist', 2), 0, 4); let near = 9; step(200, () => { g.position.z -= 1.4 / 60; near = Math.min(near, flat(pp, g.position)); });
      ok('one on a walk of their own does not walk through him', near > 0.4, { near: +near.toFixed(2), he: +pp.z.toFixed(2) }); g.removeFromParent(); }
    // the squad: never in him, never in each other, never in a foe, and out of his way when he walks at them
    { clear(); const A = [mate(0, 3), mate(1.2, 3), mate(-1.2, 3)]; step(60); let near = 9, own = 9; const all = () => { for (const a of A){ if (a.state === 'down') continue; near = Math.min(near, flat(pp, a.group.position)); for (const b of A) if (b !== a) own = Math.min(own, flat(a.group.position, b.group.position)); } };
      const z0 = pp.z; key('w', true); step(150, all); key('w', false);
      ok('he never runs through his squad', near > 0.5, { near: +near.toFixed(2) }); ok('...nor they through each other', own > 0.5, { own: +own.toFixed(2) });
      ok('...and they do not hold him up', pp.z - z0 > 6, { went: +(pp.z - z0).toFixed(2) });
      // (their shots don't shove him here: a brute knocked back into one of them is in him for a moment, and this is about who walks where)
      const e = foe('brute', A[0].group.position.x, A[0].group.position.z + 2); let foeNear = 9; key('w', true); step(120, (i) => { if (i === 60) key('w', false); e.nudge = null; all(); for (const a of A) if (a.state !== 'down') foeNear = Math.min(foeNear, flat(a.group.position, e.group.position)); });
      ok('...nor through a foe', foeNear > 0.8, { foeNear: +foeNear.toFixed(2) }); }
    // foes and each other, on the way to him; and somebody stood in their way (they wait their turn 5.9 m off, and strafe there: enemies/strafe.js)
    { clear(); const E = [0, 1, 2, 3, 4, 5].map(i => foe('grunt', (i % 3 - 1) * 1.3, 9 + (i > 2 ? 1.5 : 0), true)), g = put(persons.civilian('archivist', 3), 0, 4); let own = 9, civ = 9;
      step(20); step(300, () => { for (const a of E){ a.atkCd = 9; if (a.state !== 'chase') continue; civ = Math.min(civ, flat(a.group.position, g.position)); for (const b of E) if (b !== a && b.state === 'chase') own = Math.min(own, flat(a.group.position, b.group.position)); } });
      ok('foes never walk through each other', own > 0.75, { own: +own.toFixed(2) }); ok('...nor through whoever stands in the way', civ > 0.7, { civ: +civ.toFixed(2) });
      ok('...and still get to him', E.filter(e => flat(e.group.position, pp) < 6.6).length >= 4, { d: E.map(e => +flat(e.group.position, pp).toFixed(1)) }); g.removeFromParent(); }
    clear();
    return out;
  }, hero === 'jedi');
  for (const c of checks){ console.log(`${c.pass ? 'ok' : 'FAIL'}: ${hero}: ${c.name}${c.pass ? '' : '  got ' + JSON.stringify(c.got)}`); if (process.env.SHOW && c.pass) console.log('     ' + JSON.stringify(c.got)); if (!c.pass) failed = true; }
  for (const e of errors){ console.log('FAIL: ' + e); failed = true; }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
