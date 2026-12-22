// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TROOPER MOVES SMOKE — the ARC trooper's fire and move, on the BUILT game with the clock held (a fixed 1/60 s a frame,
// so a slow machine can't change the result): a tap of SHIFT rolls and a hold sprints, the roll takes him out of cover
// and into the next, breaking from cover is a faster sprint, new cover cools the gun once, the slide keeps his pace, and
// the squad turns on whoever is aiming at him while he runs. Then his orders and gear: a tap on a foe is ATTACK, a flanked
// brute turns to the clones, a perfect vent charges the gun, and a breach charge waits for a foe (or F again).
//   npm run build && node tools/smoke/trooper-moves.mjs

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
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_trooper: '1', sw_trained_trooper: '1', sw_sandbox_map: 'grassland' })) localStorage.setItem(k, v);
  } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
});
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href + '?trooper');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-trooper'), null, { timeout: 90000 });
await page.evaluate(() => { document.getElementById('hero-trooper').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(500);
}
await page.waitForTimeout(3000);
await page.evaluate(() => __hold());
await page.waitForTimeout(600);   // (the frame already asked for lands, and asks for its next one on the held clock)

const checks = await page.evaluate(() => {
  const { G, player: p, solids, enemies, squad } = GAME, out = [];
  const ok = (name, pass, got) => out.push({ name, pass: !!pass, got });
  if (GAME.gfx && GAME.gfx.composer) GAME.gfx.composer.render = () => {};
  G.sandboxGod = true;
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const tap = (k, n = 4) => { key(k, true); __step(n); key(k, false); };
  const box = (x, z, h = 1.2) => ({ box: true, x, z, hx: 1.2, hz: 0.6, h });
  const at = (x, z) => {
    for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'c']) key(k, false);
    __step(70);
    p.group.position.x = x; p.group.position.z = z; p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0);
    p.cover = null; p.flip = null; p.slideT = 0; for (const c in p.cds) p.cds[c] = 0;
    G.yaw = 0; G.pitch = 0; __step(2);
  };
  const Z = -40, pos = () => ({ x: p.group.position.x, z: p.group.position.z });
  const gone = (o) => Math.hypot(p.group.position.x - o.x, p.group.position.z - o.z);
  solids.length = 0;

  // a tap rolls, a hold sprints, and SPACE twice is only the hop
  at(0, Z); let o = pos();
  key('w', true); tap('Shift'); __step(1);
  ok('a tap of SHIFT rolls', p.dodgeKind === 'combatroll' && p.flip && p.flip.kind === 'roll' && p.dashT > 0, { kind: p.dodgeKind });
  __step(34); ok('the roll ends on his feet', !p.flip && p.grounded, { m: +gone(o).toFixed(1) });
  at(0, Z); p.dodgeKind = null; key('w', true); key('Shift', true); __step(40);
  const pace = Math.hypot(p.moveVel.x, p.moveVel.z);
  ok('holding SHIFT sprints', p.sprinting, { pace });
  key('Shift', false); __step(4); ok('letting go of a sprint is no roll', p.dodgeKind === null, { kind: p.dodgeKind });
  at(0, Z); p.dodgeKind = null; tap(' '); __step(6); tap(' '); __step(4);
  ok('SPACE twice is no dive', p.dodgeKind === null && !p.flip, { kind: p.dodgeKind });
  // mashed, he is safe about a third of the time
  at(0, Z); let safe = 0;
  for (let i = 0; i < 600; i++){ if (i % 10 === 2) key('Shift', true); if (i % 10 === 5) key('Shift', false); __step(1); if (p.dashT > 0) safe++; }
  ok('mashing it is safe 25 to 35% of the time', safe / 600 > 0.25 && safe / 600 < 0.35, { share: +(safe / 600).toFixed(2) });

  // ...and it leaves him standing straight, whichever gun and whichever way (a fast turn used to bake a lean into the chest)
  let lean = 0;
  for (const gun of ['1', '2']) for (const way of ['a', 'd', 's']){
    at(0, Z); tap(gun, 2); __step(30); key(way, true); tap('Shift'); key(way, false); __step(120);
    lean = Math.max(lean, Math.abs(p.rig.torso.rotation.z), Math.abs(p.vis.rotation.z), Math.abs(p.rig.chest.rotation.x));
  }
  ok('he stands straight after a roll', lean < 0.03, { lean: +lean.toFixed(3) });

  // the slide out of a sprint keeps his pace
  at(0, Z); key('w', true); key('Shift', true); __step(60); o = pos(); tap('c'); __step(56);
  ok('a slide out of a sprint keeps his pace', gone(o) > pace * 0.97, { slid: +gone(o).toFixed(1), sprint: +pace.toFixed(1) });

  // cover to cover: a faster sprint, a cooler gun, once for each cover
  solids.length = 0; solids.push(box(0, Z + 1.3), box(0, Z + 14), box(9, Z + 1.3, 2.4));
  at(0, Z); tap('c'); __step(40); ok('C takes cover', p.cover && p.cover.c === solids[0], {});
  p.heat = 0.8; p.heatDelay = 9;
  tap('c'); key('a', true); key('w', true); key('Shift', true); __step(36);
  ok('breaking from cover sprints faster', p.boundT > G.gt && Math.hypot(p.moveVel.x, p.moveVel.z) > pace * 1.08, { pace: +Math.hypot(p.moveVel.x, p.moveVel.z).toFixed(1) });
  const jump = (c, s) => { for (const k of ['w', 'a', 'Shift']) key(k, false); p.group.position.x = c.x; p.group.position.z = c.z + s; p.moveVel.set(0, 0, 0); G.yaw = 0; __step(2); tap('c'); __step(20); return p.cover && p.cover.c === c; };
  const there = jump(solids[1], -1.3);
  ok('new cover cools the gun', there && p.heat < 0.5, { there, heat: p.heat });
  p.heat = 0.8; p.heatDelay = 9; tap('c'); __step(20);
  const back = jump(solids[0], -1.3);
  ok('going straight back does not', back && p.heat > 0.75, { back, heat: p.heat });

  // the roll out of cover, and into the next
  at(0, Z); tap('c'); __step(40); key('s', true); tap('Shift'); __step(2);
  ok('the roll takes him out of cover', !p.cover && p.dodgeKind === 'combatroll', {});
  at(9, Z - 3.6); key('w', true); tap('Shift'); key('w', false); __step(45);
  ok('a roll into cover takes it', p.cover && p.cover.c === solids[2], { z: +(p.group.position.z - Z).toFixed(2) });

  // the squad covers the run: a rifleman far off aiming at him comes before a nearer foe on nobody
  solids.length = 0; at(0, Z);
  const mates = squad.allies.filter(a => !a.role.melee && !a.role.noFire && !a.role.far);
  ok('there is a squad to test with', mates.length, { mates: mates.length });
  if (mates.length){
    const v = p.group.position.clone();
    const foe = (type, z) => { GAME.spawnEnemy(type, v.clone().set(0, 0, Z + z)); return enemies[enemies.length - 1]; };
    const near = foe('grunt', 9), far = foe('blaster', 15);
    const settle = () => { for (const [e, z] of [[near, 9], [far, 15]]){ e.group.position.set(0, 0, Z + z); e.hp = e.maxHp = 1e6; e.allyTgt = null; e.allyCheck = 9; if (e.state === 'spawn') e.state = 'chase'; } p.group.position.set(0, 0, Z); mates.forEach((a, k) => { a.group.position.set(k ? -2 : 2, 0, Z + 1); a.mark = a.rush = null; }); };
    const run = (n) => { for (let i = 0; i < n; i++){ settle(); __step(1); } };
    p.boundT = 0; run(60);
    ok('the squad shoots the nearest foe', mates.every(a => a.target === near), { on: mates.map(a => a.target && a.target.type) });
    p.boundT = G.gt + 5; run(3);
    ok('while he runs, it shoots whoever aims at him', mates.every(a => a.target === far), { on: mates.map(a => a.target && a.target.type) });
    p.boundT = 0; run(60);
    ok('and goes back to the nearest after', mates.every(a => a.target === near), { on: mates.map(a => a.target && a.target.type) });
  }
  // the quick tap, and the flank it sends
  if (mates.length){
    squad.setSquadStance && squad.setSquadStance('free');
    for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 1e9);
    __step(60); at(0, Z);
    GAME.spawnEnemy('brute', p.group.position.clone().set(0, 0, Z + 11));
    const b = enemies[enemies.length - 1]; b.hp = b.maxHp = 1e6; if (b.state === 'spawn') b.state = 'chase';
    p.cp = 100; __step(2); G.yaw = 0;
    for (let i = 0; i < 40; i++){   // look at its feet
      b.group.position.set(0, 0, Z + 11); p.group.position.set(0, 0, Z); __step(1);
      const c = GAME.camera, d = c.getWorldDirection(c.position.clone());
      G.pitch += (Math.asin(d.y) + Math.atan2(c.position.y, Z + 11 - c.position.z)) * 0.5;
    }
    GAME.camera.updateMatrixWorld(true); squad.squadOrder();
    ok('a tap near a foe is ATTACK, and two clones flank', b.focusLeft > 0 && mates.filter(a => a.flank && a.mark === b).length === Math.min(2, mates.length), { flank: mates.map(a => a.flank) });
    let drawn = 0;
    for (let i = 0; i < 420; i++){ p.group.position.set(0, 0, Z); b.group.position.set(0, 0, Z + 11); __step(1); if (b.onAlly) drawn++; }
    ok('the flanked brute turns to face the clones', drawn > 60, { frames: drawn });
    GAME.damageEnemy(b, 1e9); __step(30);
  }

  // a perfect vent charges the gun for a moment; a plain one does not
  at(0, Z); if (p.weapon !== 'rifle'){ tap('1'); __step(40); }
  p.chargeT = 0; p.overheat = false; p.heat = 0.6; tap('r'); __step(5);
  ok('a plain vent leaves no charge', !(p.chargeT > 0), { chargeT: p.chargeT });

  p.heat = 1; p.overheat = true; p.overheatAt = G.gt; p.ventTried = false; p.ventT = 0; __step(30); tap('r'); __step(2);
  ok('a perfect vent charges it', p.chargeT > G.gt && !p.overheat, { left: +((p.chargeT || 0) - G.gt).toFixed(1), gun: p.weapon });

  // the breach charge waits for a foe, or for F again
  const arm = () => { G.unlocked.ion = false; G.unlocked.breach = true; p.cds.breach = 0; p.force = 100; at(0, Z); p.force = 100; tap('f'); __step(90); };
  const mark = (z) => { GAME.spawnEnemy('grunt', p.group.position.clone().set(0, 0, Z + z)); const e = enemies[enemies.length - 1]; e.hp = e.maxHp = 1000; if (e.state === 'spawn') e.state = 'chase'; e.group.position.set(0, 0, Z + z); return e; };
  arm(); const trap = mark(2.5); __step(8);
  ok('a foe walking onto a breach charge sets it off', trap.hp < 1000, { hp: trap.hp });
  GAME.damageEnemy(trap, 1e9);
  arm(); const far = mark(6.4), before = far.hp; __step(1); const waits = far.hp === before; tap('f'); __step(4);
  ok('it waits for a foe further off, and F again blows it', waits && far.hp < before, { waits, hp: far.hp });
  GAME.damageEnemy(far, 1e9);

  // SETUPS (player/trooper/setups.js): a pinned foe is finished from behind, a scanned or ionised one is set off, the bash
  // stops a brute and opens a point-blank shot, and the last man standing gets his second wind
  const click = () => { for (const t of ['mousedown', 'mouseup']) document.dispatchEvent(new MouseEvent(t, { button: 0, bubbles: true })); };
  const foe = (type, z, turned, dx = 0) => {   // a foe `z` m ahead of him, its back to him if `turned`
    GAME.spawnEnemy(type, p.group.position.clone().set(dx, 0, Z + z)); const e = enemies[enemies.length - 1];
    e.hp = e.maxHp = 1000; e.state = 'recover'; e.st = 9; e.group.position.set(dx, 0, Z + z); e.group.rotation.y = turned ? 0 : Math.PI; return e;
  };
  const clear = () => { for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 1e9); __step(20); at(0, Z); p.heat = 0; p.overheat = false; p.fireCd = 0; p.bashCd = 0; };
  const hold = (e, x, z, ry) => { e.group.position.set(x, 0, z); e.group.rotation.y = ry; };
  const shoot = (turned) => {
    clear(); const e = foe('grunt', 9, turned); let ex = 0; __step(2);
    for (let i = 0; i < 30; i++){ hold(e, ex, Z + 9, turned ? 0 : Math.PI); const c = GAME.camera, d = c.getWorldDirection(c.position.clone()); G.pitch += (Math.asin(d.y) - Math.atan2(1.2 - c.position.y, Z + 9 - c.position.z)) * 0.5; ex = c.position.x + d.x / d.z * (Z + 9 - c.position.z); __step(1); }   // (stood on the crosshair's line)
    e.suppT = G.gt + 3; e.finishT = -99; click();
    for (let i = 0; i < 40; i++){ hold(e, ex, Z + 9, turned ? 0 : Math.PI); __step(1); }
    return { hp: Math.round(e.hp), finishT: e.finishT, openUntil: e.openUntil };
  };
  const rear = shoot(true), front = shoot(false);
  ok('a pinned foe shot in the back takes a finishing hit, and one shot in the front does not', rear.finishT > 0 && rear.openUntil > 0 && !(front.finishT > 0) && front.hp < 1000, { rear, front });
  clear(); const sc = foe('grunt', 1.8); sc.scanT = G.gt + 5; sc.scanMul = 1; sc.scanAt = -99; tap('e'); __step(2);
  ok('the bash sets off a scanned foe', sc.setOffT > 0 && !(sc.scanT > G.gt) && sc.hp < 1000 - 100, { hp: Math.round(sc.hp) });
  clear(); const io = foe('grunt', 1.8), by = foe('grunt', 4.5, false, 1); io.ionT = G.gt + 5; io.ionAt = -99; tap('e'); __step(2);
  ok('an ionised one jumps to the foe beside it', io.setOffT > 0 && by.hp < 1000, { beside: Math.round(by.hp) });
  clear(); const br = foe('brute', 2.2); br.state = 'windup'; br.st = br.wu = 0.8; tap('e'); __step(1);
  ok('the bash breaks off a brute\'s swing', br.state === 'stagger', { state: br.state });
  __step(4); const was = br.hp; click(); let drive = p.pbMove > 0; for (let i = 0; i < 20; i++){ br.group.position.set(0, 0, Z + 2.2); __step(1); }
  ok('and the trigger is a point-blank shot', drive && was - br.hp > 60, { dealt: Math.round(was - br.hp) });
  clear(); const wit = foe('grunt', 14); p.lastManAt = -99; p.lastManT = 0; if (!squad.allies.length) squad.spawnSquad(2); __step(10);
  const before2 = p.lastManT > G.gt; for (const a of squad.allies) squad.hurtAlly(a, 1e9); __step(4);
  ok('the last clone down is his second wind', !before2 && p.lastManT > G.gt, { left: +((p.lastManT || 0) - G.gt).toFixed(1), down: squad.allies.map(a => a.state) });
  GAME.damageEnemy(wit, 1e9);

  // GUN WEIGHT (player/anim/gun-weight.js, enemies/shotreact.js): a shot rocks him and flinches the foe where it struck,
  // the marksman throws what it kills and the burst drops it, and the vent is a move of its own
  const kill = (mod) => {
    clear(); p.rifleMod = mod; const e = foe('blaster', 9); __step(40); let rock = 0, ex = 0; p.aimOff.x = p.aimOff.y = 0;
    for (let i = 0; i < 40; i++){ hold(e, ex, Z + 9, Math.PI); const c = GAME.camera, d = c.getWorldDirection(c.position.clone()); G.pitch += (Math.asin(d.y) - Math.atan2(1.3 - c.position.y, Z + 9 - c.position.z)) * 0.5; ex = c.position.x + d.x / d.z * (Z + 9 - c.position.z); __step(1); }   // (stood on the crosshair's line)
    const c0 = p.rig.chest.rotation.x; e.hp = 10; click();
    for (let i = 0; i < 90; i++){ if (!e.dead) hold(e, ex, Z + 9, Math.PI); __step(1); if (i < 12) rock = Math.min(rock, p.rig.chest.rotation.x - c0); }
    return { dead: !!e.dead, thrown: +Math.hypot(e.group.position.x - ex, e.group.position.z - Z - 9).toFixed(2), rock: +rock.toFixed(3) };
  };
  squad.clearSquad();   // (revived by now, and a clone's own shot could take the kill)
  const drop = kill('burst'), thrown = kill('marksman'); p.rifleMod = 'burst';
  ok('a burst drops a foe where it stood and the marksman throws it', drop.dead && thrown.dead && drop.thrown < 1.5 && thrown.thrown > drop.thrown + 1.5 && thrown.rock < -0.03, { drop, thrown });
  clear(); p.heat = 0.7; tap('r'); __step(2);
  ok('venting is a move of its own', !!p.ventAct && p.ventAct.kind === 'vent', { act: p.ventAct && p.ventAct.kind }); __step(60);

  // THE STRIKES (fx/strikes.js): each still hurts what it lands on, and puts its picture away after itself
  for (const [k, key, z] of [['strafe', 'x', 12], ['artillery', 'z', 12], ['ion', 'f', 8]]){
    clear(); G.unlocked[k] = true; if (k === 'ion') G.unlocked.breach = false; p.cds[k] = 0; p.force = 100;
    const e = foe('brute', z); e.hp = e.maxHp = 1e5; const n0 = GAME.scene ? GAME.scene.children.length : 0; let most = 0;
    for (let i = 0; i < 20; i++){ hold(e, 0, Z + z, Math.PI); const c = GAME.camera, d = c.getWorldDirection(c.position.clone()); G.pitch += (Math.asin(d.y) - Math.atan2(0 - c.position.y, Z + z - c.position.z)) * 0.5; __step(1); }
    const h0 = e.hp; p.force = 100; tap(key);
    for (let i = 0; i < 420; i++){ hold(e, 0, Z + z, Math.PI); __step(1); const s = GAME.strikes(); most = Math.max(most, s.live + s.queue); }
    const s = GAME.strikes();
    ok(k + ' lands, is drawn, and leaves nothing behind', e.hp < h0 && most > 0 && s.live === 0 && s.queue === 0, { dealt: Math.round(h0 - e.hp), most, left: s });
  }
  clear();
  return out;
});
for (const c of checks) console.log((c.pass ? 'ok    ' : 'FAIL  ') + c.name + '  ' + JSON.stringify(c.got));
for (const e of errors) console.log('FAIL  ' + e);
await browser.close();
process.exit(checks.some(c => !c.pass) || errors.length ? 1 : 0);
