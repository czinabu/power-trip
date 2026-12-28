// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FLYING THE SHIP SMOKE TEST (docs/flight.md) — boots the BUILT game and, for each hero, goes aboard their ship and:
//   · FLY THE SHIP at the helm: she takes off from the world she is at, legs up, through the cloud and out into space; F
//     skips it; back at the helm she is still in space, and off the ship and aboard again she takes off once more;
//   · space is drawn, the hub stands still, the fight's keys do nothing;
//   · she flies: the throttle, the mouse as a stick, the boost, the brake, the side thrusters;
//   · M opens the galaxy map, SET A COURSE there goes straight back to the stick, M again puts the map away;
//   · F does nothing until the crosshair is on the course; lined up, it jumps, and she comes out over the new world;
//   · F by a world opens the page to land there; G gives the helm back, and the cabin is as it was;
//   · (one hero) a rock stops her, every world on the map builds, a controller flies her too, and Tab pauses.
// The flight's clock is run by hand (GAME.flight.run), so it takes seconds, not minutes, with no graphics card.
// SHOTS=dir also saves pictures (QUALITY=high DPR=2 for ones to show). HEROES=jedi,mando,trooper
//   npm run build && npm run smoke:flight

import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const page_url = pathToFileURL(path.join(root, 'dist/index.html')).href, SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const HEROES = (process.env.HEROES || 'jedi,mando,trooper').split(',');

for (const hero of HEROES){
  const errors = [], first = hero === HEROES[0];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: +(process.env.DPR || 1) });
  await page.addInitScript((q) => {
    try {
      localStorage.setItem('jpt_quality', q); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, process.env.QUALITY || 'low');
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  const inHub = async (wing) => {
    for (let i = 0; i < 240; i++){
      if (await page.evaluate((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && (!w || GAME.G.hubWing === w), wing)) return true;
      if (await page.isVisible('#armory [data-go]').catch(() => false)) await page.click('#armory [data-go]', { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    return false;
  };
  const S = () => page.evaluate(() => { const F = GAME.flight.state; return { on: GAME.flight.on(), phase: F.phase, v: F.S ? F.S.vel.length() : 0, pos: F.S ? F.S.pos.toArray() : [], thr: F.S && F.S.throttle, off: F.off, ready: F.ready, blocked: F.blocked, cell: F.S && F.S.cell, say: document.querySelector('.fl-say').textContent, panel: document.getElementById('hubpanel').classList.contains('open') }; });
  const run = (s, pic = false) => page.evaluate(([s, pic]) => GAME.flight.run(s, pic), [s, pic]);
  // the mouse, as a hand would: swing the stick toward the course until it is on the nose
  const lineUp = (secs, hold = true) => page.evaluate(([secs, hold]) => GAME.flight.run(secs, false, (F) => {
    const d = F.dir.clone().applyQuaternion(F.S.q.clone().invert()), r = Math.max(-1, Math.min(1, d.z > 0 ? Math.sign(d.x || 1) : d.x * 2.6)), u = Math.max(-1, Math.min(1, d.z > 0 ? 0 : -d.y * 2.6));
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: (r - F.S.stick.x) * 560 / GAME.G.mouseSens, movementY: (u - F.S.stick.y) * 560 / GAME.G.mouseSens })); void hold;
  }), [secs, hold]);
  const shot = async (name) => { if (SHOTS){ await run(1 / 60, true); await page.screenshot({ path: path.join(SHOTS, hero + '-' + name + '.png') }); } };
  const pick = async (label) => { const o = page.locator('#hubpanel .hb-o', { hasText: label }).first(); if (!(await o.count())) return false; await o.click(); return true; };
  const course = async (id) => { await page.keyboard.press('m'); await page.locator(`#hubpanel .gx-w[data-w="${id}"]`).click(); return pick('SET A COURSE'); };
  const helm = () => page.evaluate(() => { const { G, player } = GAME; player.group.position.set(0, 0.6, -6.8); player.vel.set(0, 0, 0); G.yaw = Math.PI; });
  try {
    await page.goto(page_url);
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
    await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
    await inHub(); await page.evaluate(() => GAME.hub.goWing('ship')); check(await inHub('ship'), `${hero}: aboard the ship`);
    await page.waitForTimeout(1500); await helm();
    await page.waitForFunction(() => document.getElementById('hubp').classList.contains('on'), null, { timeout: 20000 }).catch(() => {});
    await page.keyboard.press('f'); await page.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, { timeout: 8000 }).catch(() => {});
    if (SHOTS){ await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOTS, hero + '-helm.png') }); }
    await page.evaluate(() => { GAME.flight.state.byHand = true; });
    check(await pick('FLY THE SHIP'), `${hero}: the helm offers to fly her`);
    await page.waitForTimeout(400); await run(0.4, true);
    let s = await S(); const high = () => page.evaluate(() => { const F = GAME.flight.state; return { y: F.S.pos.y, power: F.power }; });
    check(s.on && s.phase === 'lift' && /Skip/.test(s.say), `${hero}: she stands on the world she is at, F to skip (${s.phase}, ${s.say})`);
    const y0 = (await high()).y; await run(2.9, !!SHOTS); await shot('lift'); const y1 = (await high()).y; await run(2.4); await shot('climb'); const y2 = (await high()).y;
    check(y1 > y0 + 6 && y2 > y1 + 40, `${hero}: off the pad and away (${y0.toFixed(0)}, ${y1.toFixed(0)}, ${y2.toFixed(0)} m up)`);
    await run(2.6); s = await S(); await shot('rise'); check(s.phase === 'rise', `${hero}: out over the world (${s.phase})`);
    await run(4); s = await S(); check(s.on && s.phase === 'fly' && !s.blocked && await page.isVisible('#flight .fl-ring svg'), `${hero}: out in open space, at the stick`);
    check(!(await page.isVisible('#hud')), `${hero}: the fight's HUD is put away`);
    const hub = await page.evaluate(() => [GAME.G.gt, ...GAME.player.group.position.toArray()].join());
    await run(3); await shot('open');
    // the throttle, the boost, the brake
    await page.keyboard.down('w'); await run(3); s = await S(); await page.keyboard.up('w'); check(s.v > 170, `${hero}: W brings her up to speed (${s.v.toFixed(0)} m/s)`);
    await page.keyboard.down('Shift'); await run(1.5); s = await S(); await shot('boost'); await page.keyboard.up('Shift'); check(s.v > 270 && s.cell < 70, `${hero}: SHIFT boosts (${s.v.toFixed(0)} m/s, ${s.cell.toFixed(0)} left)`);
    const q0 = await page.evaluate(() => GAME.flight.state.S.q.toArray());
    await page.evaluate(() => window.dispatchEvent(new MouseEvent('mousemove', { movementX: 700, movementY: -200 }))); await run(1);
    const turned = await page.evaluate((q) => { const c = GAME.flight.state.S.q; return 2 * Math.acos(Math.min(1, Math.abs(q[0] * c.x + q[1] * c.y + q[2] * c.z + q[3] * c.w))); }, q0); await shot('turn');
    check(turned > 0.7, `${hero}: the mouse turns her (${(turned * 57.3).toFixed(0)} degrees in a second)`);
    await page.evaluate(() => { const k = GAME.flight.state.S.stick; k.x = k.y = 0; });
    await page.keyboard.down('x'); await run(3); await page.keyboard.up('x'); await run(1); s = await S(); check(s.v < 3, `${hero}: X stops her, and she stays stopped (${s.v.toFixed(1)} m/s)`);
    await page.keyboard.down('d'); await run(1); s = await S(); await page.keyboard.up('d'); check(s.v > 50, `${hero}: D slides her sideways (${s.v.toFixed(0)} m/s)`);
    check(await page.evaluate(() => [GAME.G.gt, ...GAME.player.group.position.toArray()].join()) === hub, `${hero}: the hub stood still behind it all`);
    // M: the map, a course, and back at the stick
    check(await course(hero === 'mando' ? 'mustafar' : hero === 'trooper' ? 'exegol' : 'hoth'), `${hero}: M opens the galaxy map, and it sets a course`);
    s = await S(); check(!s.panel, `${hero}: ...and goes straight back to the stick`);
    await page.keyboard.press('m'); const up = (await S()).panel; if (SHOTS){ await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOTS, hero + '-map.png') }); } await page.keyboard.press('m'); check(up && !(await S()).panel, `${hero}: M opens the map and M puts it away`);
    // not lined up: nothing. Lined up: the jump
    await page.evaluate(() => { const F = GAME.flight.state; F.S.pos.set(0, 900, 0); F.S.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(-F.dir.x, -F.dir.z) + 1.2); }); await run(0.1);
    await page.keyboard.press('f'); await run(0.1); s = await S(); check(s.phase === 'fly' && !s.ready && s.off > 20, `${hero}: F does nothing with the course ${s.off.toFixed(0)} degrees off (${s.say})`); await shot('course');
    await page.keyboard.down('w'); await lineUp(5); s = await S(); await page.keyboard.up('w');
    if (s.blocked){ console.log('   (the world is in the way: round it)'); await page.evaluate(() => { const F = GAME.flight.state; F.S.pos.set(0, 5000, 0); }); await lineUp(2); s = await S(); }
    check(s.ready && /Punch it/.test(s.say), `${hero}: on the course, it says to punch it (${s.off.toFixed(1)} degrees off)`); await shot('lined');
    const from = await page.evaluate(() => JSON.parse(localStorage.getItem('sw_ship_at') || '{}')[GAME.G.hubId] || 'home');
    await page.keyboard.press('f'); await run(0.9); check((await S()).phase === 'spool', `${hero}: F winds up the hyperdrive`); await run(0.66); await shot('punch');
    await run(1.4); check((await S()).phase === 'tunnel', `${hero}: into hyperspace`); await shot('tunnel');
    await run(2.35); await shot('out'); await run(1.2); s = await S();
    const at = await page.evaluate(() => JSON.parse(localStorage.getItem('sw_ship_at') || '{}')[GAME.G.hubId]);
    check(s.phase === 'fly' && at && at !== from, `${hero}: out over the new world (${from} to ${at}), at the stick again`); await shot('arrived');
    // to the world, and down
    await page.evaluate(() => { const F = GAME.flight.state, P = F.place(); F.S.pos.copy(P.centre).setY(P.centre.y + P.radius + 700); }); await run(0.3); s = await S(); check(/Land on/.test(s.say), `${hero}: near the world it offers to land (${s.say})`); await shot('near');
    await page.keyboard.press('f'); check(await page.locator('#hubpanel .hl-box .hb-t', { hasText: 'LAND ON' }).count() === 1, `${hero}: F opens the page to land there`);
    if (SHOTS){ await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOTS, hero + '-land.png') }); }
    await page.click('#hubpanel [data-x]'); await run(0.1);
    if (first){
      // a rock in the way
      const hit = await page.evaluate(() => { const F = GAME.flight.state, P = F.place(), r = P.solids.slice().sort((a, b) => b.r - a.r)[0]; F.S.pos.copy(r.p); F.S.pos.z += r.r + 260; F.S.q.set(0, 0, 0, 1); F.S.stick.x = F.S.stick.y = 0; F.S.throttle = 1; let near = 1e9; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' })); GAME.flight.run(4, false, () => { near = Math.min(near, F.S.pos.distanceTo(r.p) - r.r); }); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w' })); return near; });
      check(hit >= 0, `${hero}: a rock is solid (${hit.toFixed(1)} m off its face at the nearest)`);
      // a controller
      const flew = await page.evaluate(() => { const P = GAME.flight.pad, F = GAME.flight.state, was = F.S.q.clone(), b = Array(16).fill(false); F.S.stick.x = 0; b[7] = true; P(b, () => false, 0, -1, 0.9, 0, 0.016); GAME.flight.run(0.8); const t = F.S.q.angleTo(was), boost = F.S.boost; P(Array(16).fill(false), () => false, 0, 0, 0, 0, 0.016); return [t, boost]; });
      check(flew[0] > 0.4 && flew[1], `${hero}: a controller flies her (${(flew[0] * 57.3).toFixed(0)} degrees, boosting)`);
      await page.keyboard.press('Tab'); check(await page.evaluate(() => GAME.G.paused), `${hero}: Tab pauses`); const p0 = (await S()).pos.join(); await run(0.5); check((await S()).pos.join() === p0, `${hero}: ...and she holds still`); await page.keyboard.press('Tab'); await page.waitForTimeout(300);
      // every world
      const bad = await page.evaluate(() => GAME.flight.worlds.filter(w => { try { GAME.flight.build(w.id); return false; } catch(e){ return true; } }).map(w => w.id));
      const flat = await page.evaluate(() => GAME.flight.worlds.filter(w => { try { GAME.flight.stand(w.id); return false; } catch(e){ return true; } }).map(w => w.id));
      check(!flat.length, `${hero}: every world has its ground to leave from (${flat.join(', ') || 'all'})`);
      check(!bad.length, `${hero}: every world on the map builds (${bad.join(', ') || 'all'})`);
    }
    await page.evaluate(() => { GAME.G.paused = false; document.getElementById('overlay').style.display = 'none'; });
    await page.keyboard.press('g'); await run(0.5); s = await S();
    check(!s.on && await page.evaluate(() => GAME.G.hubWing === 'ship' && !GAME.G.flying && !document.body.classList.contains('flying')), `${hero}: G gives the helm back, in the cabin`);
    // still up there; and from the ground again once she has been left
    const again = async () => { await page.evaluate(() => GAME.flight.start()); await run(0.5, true); const p = (await S()).phase; return p; };
    let p = await again(); check(p === 'fly', `${hero}: back at the helm, she is where she was left (${p})`); await page.keyboard.press('g'); await run(0.5);
    await page.evaluate(() => GAME.flight.at('hoth')); p = await again(); check(p === 'lift', `${hero}: down on a world, she takes off again (${p})`);
    await page.keyboard.press('f'); await run(0.6, true); p = (await S()).phase; check(p === 'fly', `${hero}: F skips it (${p})`); await page.keyboard.press('g'); await run(0.5);
    await page.evaluate(() => { GAME.flight.state.byHand = false; }); await page.waitForTimeout(1200); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-cabin.png') });
  } catch(e){ check(false, `${hero}: ${e.stack || e}`); }
  check(!errors.length, `${hero}: no errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 5).join('\n') : ''));
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
