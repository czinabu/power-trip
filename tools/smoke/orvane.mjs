// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ORVANE SMOKE TEST — boots the BUILT game (dist/index.html) into the open salt flats as each hero (data/zone-orvane.js, speeder/free.js):
//   · Salt Hollow and the flats stand, streamed, with your speeder waiting by the pad;
//   · F gets on; W, A, D, SHIFT and SPACE drive it, the view comes round with it, and it cuts a trail that lasts;
//   · a wall at speed is a crash that hurts and never kills, a swell taken fast leaves the ground, the map's edge turns you back;
//   · F steps off once it is slow, it waits there, comes when it is called, and is beside you at a waystone and after a fall;
//   · every road can be ridden end to end, through the arches.
// Runs on a held clock with nothing drawn, so it is quick without a graphics card.   npm run build && npm run smoke:orvane   (HEROES=jedi)
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

async function run(hero){
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message))); page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  await page.addInitScript((h) => {
    const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let frozen = null, queue = [];
    performance.now = () => frozen == null ? real() : frozen;
    window.requestAnimationFrame = cb => { if (frozen == null) return raf(cb); queue.push(cb); return queue.length; };
    window.__hold = () => { frozen = real(); };
    window.__run = (s, each) => { for (let i = 0; i < s * 30; i++){ frozen += 1000 / 30; const l = queue; queue = []; for (const cb of l) cb(frozen); if (each && each(i) === false) break; } };
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const w of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + w, '1'); for (const k of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + k, '1'); localStorage.setItem('sw_trained_' + k, '1'); } } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, hero);
  await page.goto(pathToFileURL(file).href); await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
  await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
  for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){ await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } }); await page.waitForTimeout(300); }
  const r = await page.evaluate(async () => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, speeder: { D, free } } = GAME, K = GAME.keys, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {};
    GAME.speeder.raid.calm(); GAME.zone.startZone('orvane'); window.__hold(); await nap(400); const go = window.__run, V = () => D.free, hold = (ks, s, each) => { for (const k of ks) K[k] = true; go(s, each); for (const k of ks) K[k] = false; };
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k === ' ' ? 'Space' : k === 'Shift' ? 'ShiftLeft' : 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: k === ' ' ? 'Space' : k === 'Shift' ? 'ShiftLeft' : 'Key' + k.toUpperCase(), bubbles: true })); };
    const put = (x, z, yaw, v = 0) => { Object.assign(V(), { x, z, y: 0, yaw, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, vy: 0, fly: 0, turn: 0 }); G.yaw = yaw; D.crashT = 0; };
    go(1); const Z = GAME.zone.zoneStreamInfo(); ok(G.zone === 'orvane' && Z.on && Z.built < Z.chunks, `in the zone, ${Z.built} of ${Z.chunks} chunks built`);
    ok(V() && D.bike && !player.ride, 'the speeder waits'); const near = Math.hypot(V().x - p.x, V().z - p.z); ok(near > 3 && near < 16, `${f1(near)} m from where you land`);
    p.set(V().x + 1.6, 0, V().z); go(0.3); ok(free.offer() && /YOUR SPEEDER/.test(free.offer().words), 'F would get on it'); press('f'); go(0.6); ok(player.ride && player.ride.free, 'F gets on');
    put(0, 60, 0); go(0.1); const z0 = p.z; hold(['w'], 4); ok(free.speed() > 27, `W: ${f1(free.speed())} m/s after 4 s`); ok(p.z - z0 > 60, `...and ${f1(p.z - z0)} m of ground`);
    ok(Math.hypot(p.x - V().x, p.z - V().z) < 0.1 && Math.hypot(GAME.camera.position.x - p.x, GAME.camera.position.z - p.z) < 16, 'the hero and the view stay with it'); ok(free.trails() > 15, `${free.trails()} pieces of trail`);
    press('Shift'); hold(['w'], 1.2); ok(free.speed() > 44, `SHIFT: ${f1(free.speed())} m/s`);
    put(-60, 80, 0, 30); let y0 = V().yaw, g0 = G.yaw; hold(['w', 'a'], 0.8); ok(V().yaw - y0 > 0.5, `A turns left ${f1(V().yaw - y0)} rad`); ok(Math.abs((G.yaw - g0) - (V().yaw - y0)) < 0.35, 'and the view with it');
    put(-60, 80, 0, 30); hold(['s'], 1.6); ok(free.speed() < 8, 'S stops it');
    put(40, 60, 0, 10); press(' '); let top = 0; go(0.8, () => { top = Math.max(top, p.y); }); ok(top > 1.2 && p.y < 0.1, `SPACE hops ${f1(top)} m`);
    put(66, 60, 0, 44); D.boostT = 2; let air = 0; hold(['w'], 2, () => { air = Math.max(air, V().fly); }); ok(air > 0.4, `a swell at speed: ${f1(air)} s in the air`);
    player.hp = 40; put(-116, -110, Math.PI, 40); hold(['w'], 1.6, () => { player.hp = Math.min(player.hp, 40); }); ok(D.crashT > 0 || player.hp < 40, 'a mesa at speed is a crash'); ok(player.hp >= 10, `...and leaves you standing (${f1(player.hp)})`); ok(Math.hypot(p.x + 116, p.z + 160) > 9, 'outside the rock');
    put(440, 0, Math.PI / 2, 34); hold(['w'], 7); ok(Math.abs(p.x) < 478 && Math.cos(V().yaw - Math.PI / 2) < 0.2, 'the edge turns you back');
    // every road, end to end, steering for the next bend. A bump is allowed; standing stuck is not
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let bad = [], hits = 0;
    for (const [pts] of free.roads){ let i = 1, stuck = 0; put(pts[0][0], pts[0][1], Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), 0); K.w = true; const was = [p.x, p.z];
      go(40, n => { const [tx, tz] = pts[i], d = Math.hypot(tx - V().x, tz - V().z); if (d < 9 && ++i >= pts.length) return false; const w = wrap(Math.atan2(pts[i][0] - V().x, pts[i][1] - V().z) - V().yaw); K.a = w > 0.06; K.d = w < -0.06; K.w = Math.abs(w) < 0.8 || free.speed() < 8; if (D.crashT > 0.95) hits++; player.hp = 100; if (n % 60 === 59){ if (Math.hypot(p.x - was[0], p.z - was[1]) < 4) stuck++; was[0] = p.x; was[1] = p.z; } return stuck < 3; });
      K.a = K.d = K.w = false; if (i < pts.length) bad.push(`${pts[0]} to ${pts[i]}: at ${f1(p.x)}, ${f1(p.z)}`); }
    ok(!bad.length, 'every road can be ridden to its end' + (bad.length ? ': ' + bad.join(' | ') : '')); ok(hits < 3, `${hits} crashes on them`);
    put(150, 150, 0, 0); go(0.4); ok(/OFF/.test((free.offer() || {}).words || ''), 'F would step off'); press('f'); go(0.3); ok(!player.ride && Math.hypot(p.x - V().x, p.z - V().z) < 3, 'F steps off, beside it');
    p.set(230, 0, 60); go(0.4); ok(/CALL/.test((free.offer() || {}).words || ''), 'from far off F calls it'); press('f'); go(2.4); ok(Math.hypot(p.x - V().x, p.z - V().z) < 6, 'and it comes');
    const kept = free.trails(); go(3); ok(free.trails() === kept && kept > 200, `the trail is still there (${kept} pieces)`);
    p.set(V().x + 1, 0, V().z); free.on(); go(0.6); ok(player.ride, 'on again'); player.hp = 1; G.sandboxGod = false; GAME.hurtPlayer(500, GAME.camera.position.clone(), false, false, true, { unblockable: true }); go(0.3); const down = player.downed; ok(down || G.zoneFallT > 0, down ? 'hurt badly he comes off it, for the squad to get up' : 'a fall'); go(3); for (let i = 0; i < 12; i++){ await nap(250); go(0.2); }
    if (down){ go(14); ok(!player.downed && !player.ride, 'and they do'); } else ok(!player.ride && player.hp > 50 && Math.hypot(p.x - V().x, p.z - V().z) < 9, `wakes at a waystone with the speeder beside it (${f1(Math.hypot(p.x - V().x, p.z - V().z))} m)`);
    return out; });
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')) await run(h);
await browser.close(); process.exit(failed ? 1 : 0);
