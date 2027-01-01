// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORM SEA OF VELL, SMOKE TEST — boots the BUILT game onto the water as each hero (data/zone-vell.js, data/sea-ride.js):
//   · the boat rides the sea it is drawn on, never goes up onto the land, and can be tied up at and sail away from every mooring;
//   · the great wave: met bow on you go over him, side on he rolls you, in the lee he only lifts you;
//   · over the side of the ship Skip has you; one of theirs over the side is gone; a low quay he comes over is washed clean;
//   · every ladder and ramp is used both ways, every place can be walked all over from its mooring, and nobody's way leads across the sea;
//   · boats come after you on open water, and stay on it; the village leaves the quay when the bell goes; they talk, and every place is found.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:vell   (HEROES=jedi)
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

async function run(hero, geo){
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
  const r = await page.evaluate(async ([hero, geo]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, keys, speeder: { D, free, raid } } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('vell'); window.__hold(); await nap(400); let safe = true; const go = (s, each) => window.__run(s, i => { if (safe) player.hp = 100; return each ? each(i) : true; });
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    go(1);
    try {
    const T = GAME.vell, { FOLK, SIGHTS, BEATS, WATCH, MOORINGS, LADDERS, RAMPS, TOLL, CLOCK, dryY, seaY, leeAt } = T, now = GAME.zone.vellNow, stones = T.stones; for (const w of stones) GAME.zone.note('stones', w.id);
    const V = () => D.free, dry = (x, z) => dryY(x, z), calmSea = () => { CLOCK.t = TOLL.first + (TOLL.to - TOLL.from) / TOLL.v + 4; }, tollAt = z => { CLOCK.t = TOLL.first + (z - TOLL.from) / TOLL.v; };
    const put = (x, z, y = dry(x, z) + 0.05) => { if (player.ride) free.bring(x, z, 0); p.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3); };
    const away = () => { for (const e of enemies) if (e.beat != null || e.zr && !e.raid) e.group.position.set(-108, 18, 360); }, noBoats = () => { for (const e of enemies.filter(e => e.raid)) e.group.position.y = 0, e.raid.x = 470; };
    const sail = (x, z, yaw, v = 0) => { if (!player.ride){ V().x = p.x; V().z = p.z; V().y = p.y; free.on(); go(1, away); } Object.assign(V(), { x, z, yaw, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, y: seaY(x, z), vy: 0, fly: 0, tie: null, rollT: 0, rollCd: 0 }); G.yaw = yaw; };
    const bad = (l, n, w) => ok(!l.length, `${n} ${w}` + (l.length ? ', but not ' + l.join(' | ') : ''));
    const walk = (pts, s) => { const kd = t => document.dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true })); let i = 0; kd('keydown'); go(s, () => { away(); const q = pts[i]; if (!q) return false; G.yaw = Math.atan2(q[0] - p.x, q[1] - p.z); if (Math.hypot(q[0] - p.x, q[1] - p.z) < 0.9) i++; return true; }); kd('keyup'); go(0.2, away); return i >= pts.length; };
    const threat = T.VELL_LIFE.threat; T.VELL_LIFE.threat = {}; calmSea(); go(0.3);
    ok(now().folk >= 20 && now().men.length + GAME.zone.zoneGivers().length === FOLK.length, `${now().folk} villagers, ${FOLK.length} people with something to say`);
    // the boat
    { const m = MOORINGS[0]; put(...m.stand); press('f'); go(1); ok(player.ride && player.ride.kind === 'bike' && V().kind === 'seaskiff' && Math.abs(V().y - seaY(V().x, V().z)) < 0.1, 'from the jetty into your boat, and it sits on the water'); }
    { const l = []; for (const m of MOORINGS){ calmSea(); sail(m.x + Math.sin(m.yaw) * 5, m.z + Math.cos(m.yaw) * 5, m.yaw + 0.6, 0); go(0.1, away); press('f'); go(1.4, away); const on = !player.ride && Math.abs(p.y - dry(...m.stand)) < 0.3 && Math.hypot(p.x - m.stand[0], p.z - m.stand[1]) < 1.2; let off = false; if (on){ press('f'); go(1, away); keys.w = true; let far = 0, land = 0; go(5, () => { away(); far = Math.max(far, Math.hypot(V().x - m.x, V().z - m.z)); if (dry(V().x, V().z) >= 0) land++; return true; }); keys.w = false; off = far > 40 && !land; } if (!on || !off) l.push(`${m.place}${m.i} ${on} ${off} ${f1(p.x)},${f1(p.y)},${f1(p.z)}`); } bad(l, MOORINGS.length, 'moorings to tie up at and sail away from'); }
    { let land = 0, up = 0, n = 0; const R = [[-60, 260, 0], [0, 80, Math.PI], [60, -40, -Math.PI / 2], [-200, 90, -Math.PI / 2], [-290, -200, Math.PI], [310, -200, Math.PI], [240, 20, 0], [0, -130, Math.PI], [410, 190, -Math.PI / 2]]; for (const [x, z, a] of R){ calmSea(); sail(x, z, a, 26); keys.w = true; keys.a = n++ % 2 === 1; go(5, () => { away(); if (dry(V().x, V().z) >= 0) land++; if (!V().fly && Math.abs(V().y - seaY(V().x, V().z)) > 0.6) up++; return true; }); } keys.w = keys.a = false; ok(!land && !up, `run flat out at every shore it stays in the water (${land} ${up})`); }
    // the great wave
    const meet = (yaw, x, z, v) => { calmSea(); sail(x, z, yaw, v); tollAt(z - 110); const a = now().tide, r0 = V().rolls || 0; let top = 0; safe = false; player.hp = 100; keys.w = true; go(9, () => { away(); top = Math.max(top, V().y); return true; }); keys.w = false; const hurt = player.hp; safe = true; return { top, over: now().tide.over - a.over, rolls: (V().rolls || 0) - r0, hurt }; };
    { const a = meet(Math.PI, -200, 200, 20); ok(a.top > 26 && a.over === 1 && !a.rolls && a.hurt > 99, `bow on you go over him, ${f1(a.top - 10)} m up`); const b = meet(Math.PI / 2, -200, 200, 6); ok(b.rolls === 1 && b.hurt < 95 && player.ride, `side on he rolls you, and you are still in it (${f1(b.hurt)} left)`);
      const m = MOORINGS[4]; calmSea(); sail(m.x, m.z + 1, Math.PI / 2, 0); tollAt(m.z - 100); const r0 = V().rolls || 0; let top = 0; go(8, () => { away(); top = Math.max(top, V().y); return true; }); ok(top < 16 && (V().rolls || 0) === r0, `in the lee of the wall he only lifts you ${f1(top - 10)} m`); }
    // over the side
    { calmSea(); put(15.6, -30); const n = now().tide.caught; p.set(19.4, 21, -30); player.vy = 0; go(2.5, away); ok(now().tide.caught === n + 1 && player.ride && dry(V().x, V().z) < 0, 'over the side of the ship, and Skip has you'); sail(26, -8, Math.PI); go(0.1, away); press('f'); go(1.4, away); }
    { calmSea(); put(20.6, -8); GAME.spawnEnemy('grunt', p.clone().set(22, 12.4, -4), { quiet: true }); const e = enemies.at(-1); go(1.5, away); const n = now().tide.lost; e.state = 'knockdown'; e.st = 1; e.group.position.set(27, 11, -4); go(1); ok(e.dead && now().tide.lost > n, 'one of theirs over the side is gone' + ` (${e.state} ${f1(e.group.position.x)},${f1(e.group.position.y)},${f1(e.group.position.z)}, the sea at ${f1(seaY(27, -4))}, ${now().tide.lost - n} lost, ${JSON.stringify([e.type, e.hp, !!e.raid, !!e.net, enemies.includes(e), G.mode, G.paused, G.skillSelect, !!G.cutscene])})`); }
    { put(20.6, -8); const n = now().tide.caught; tollAt(-60); safe = false; player.hp = 100; go(5, away); safe = true; ok(now().tide.caught === n + 1 && player.ride, 'the float by the ship is washed clean when he goes by'); }
    // ladders and ramps, and all of it on foot
    { const l = []; for (const h of LADDERS){ calmSea(); if (player.ride){ sail(26, -8, Math.PI); go(0.1, away); press('f'); go(1.4, away); } put(...h.foot, h.y0 + 0.05); press('f'); let n = 0; while (player.ride && n++ < 60) go(0.2, away); go(0.3, away); const up = Math.abs(p.y - h.y1) < 0.5, a = p.y; press('f'); n = 0; while (player.ride && n++ < 60) go(0.2, away); go(0.3, away); if (!up || Math.abs(p.y - h.y0) > 0.5) l.push(`${h.id} ${f1(a)} ${f1(p.y)}`); } bad(l, LADDERS.length, 'ladders climbed and come down'); }
    if (geo){ GAME.spawnEnemy('grunt', p.clone().set(-60, 24, 340), { quiet: true }); Object.assign(enemies.at(-1), { aiHold: true, home: p.clone().set(-60, 24, 340) });   // (the ground is only mapped round a hero with somebody about)
    { const l = []; for (const r of RAMPS){ calmSea(); const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, [ux, uz] = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[r.d], h = ux ? (r.x1 - r.x0) / 2 : (r.z1 - r.z0) / 2, foot = [cx + ux * (h + 1.1), cz + uz * (h + 1.1)], head = [cx - ux * (h + 1.1), cz - uz * (h + 1.1)]; put(...foot); const up = walk([head], 6) && Math.abs(p.y - r.y1) < 0.6, down = walk([foot], 6) && Math.abs(p.y - r.y0) < 0.6; if (!up || !down) l.push(`${r.place} ${f1(cx)},${f1(cz)} ${up} ${down} ${f1(p.y)}`); } bad(l, RAMPS.length, 'ramps walked both ways'); }
    { const l = [], want = (who, x, z, y, from) => { if (y != null) return; put(...from); go(0.1); if (!GAME.navRoute(from[0], from[1], x, z, 0, 3000000)) l.push(who); }; const by = (x, z) => MOORINGS.filter(m => m.place !== 'gallows').reduce((a, m) => Math.hypot(m.stand[0] - x, m.stand[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? m.stand : a, [1e5, 1e5]), deck = [LADDERS[0].top[0] - 0.6, LADDERS[0].top[1]], from = (x, z) => Math.abs(x) < 30 && z > -110 && z < 25 ? deck : by(x, z);
      for (const w of stones) want(w.name, w.x, w.z + 2, null, from(w.x, w.z)); for (const m of [...FOLK, ...SIGHTS]) if (!m.voice) want(m.who || m.title, m.at[0], m.at[1], m.y, from(...m.at)); BEATS.forEach((b, i) => b.path.forEach((q, k) => want('round ' + i + '.' + k, ...q, null, from(...q)))); bad(l, 'everything', 'can be walked to from where you come ashore'); }
    { put(...MOORINGS[0].stand); const out = [[MOORINGS[0].stand, MOORINGS[4].stand], [MOORINGS[0].stand, [21, -8]], [[0, -60], [0, -180]]].filter(([a, b]) => GAME.navRoute(...a, ...b, 0, 3000000)); ok(!out.length && GAME.navClearance(100, 100) === 0, 'and nobody\'s way leads across the sea'); }
    { const cut = []; BEATS.forEach((b, i) => { const [[ax, az], [bx, bz]] = b.path; put((ax + bx) / 2, (az + bz) / 2); go(0.1); const l = Math.hypot(bx - ax, bz - az); for (let d = 0; d <= l; d += 0.6){ const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; if (GAME.navClearance(x, z) < 0.6 || Math.abs(dry(x, z) - dry(ax, az)) > 1){ cut.push(`${i} at ${f1(x)},${f1(z)}`); return; } } }); bad(cut, BEATS.length, 'rounds are clear from end to end'); }
    }
    // the guards, and the boats
    { calmSea(); put(0, -46); go(2); const men = enemies.filter(e => e.beat != null && !e.dead); ok(men.length >= 4 && men.every(e => dry(e.group.position.x, e.group.position.z) >= 21), `${men.length} guards on her decks`); const e = men[0], q = e.group.position; p.set(q.x + Math.sin(e.group.rotation.y) * 3, q.y, q.z + Math.cos(e.group.rotation.y) * 3); let hot = 0; go(5, () => { hot = Math.max(hot, now().watch.hot); return true; }); ok(hot > 0, 'one of them looks at you, and they shout'); }
    { T.VELL_LIFE.threat = threat; calmSea(); go(0.2); sail(-240, 200, Math.PI, 0); let came = 0, off = 0, near = 1e9; go(26, () => { if (CLOCK.t % TOLL.every > 40 && now().toll < 9e4) calmSea(); for (const e of enemies) if (e.raid && !e.dead){ came = Math.max(came, 1); if (dry(e.raid.x, e.raid.z) >= 0) off++; near = Math.min(near, Math.hypot(e.raid.x - V().x, e.raid.z - V().z)); } return true; }); ok(came && !off && near < 40, `boats come after you out there, to within ${f1(near)} m, and keep to the water`); T.VELL_LIFE.threat = {}; }
    // the village, when the bell goes
    { calmSea(); put(-60, 370); go(0.5, away); CLOCK.t = TOLL.first + 25; const h = now().tide.horns; CLOCK.t = TOLL.first + 7; go(4, away); const horn = now().tide.horns > h; CLOCK.t = TOLL.first + 30; go(26, away); const low = now().low; ok(horn && low === 0, `the horn goes, the bell goes, and ${low} are left on the quay`); CLOCK.t = TOLL.first + 88; go(34, away); ok(now().low > 0, `and ${now().low} are down there again when he has gone by`); }
    // they talk, and the places are found
    { const quiet = []; for (const m of FOLK){ calmSea(); put(m.at[0] + 0.9, m.at[1] + (m.voice ? 0 : 0.9), m.y ? m.y + 0.1 : undefined); go(1.2, away); press('f'); go(12, () => (away(), GAME.commsNow() !== m.who)); if (GAME.commsNow() !== m.who) quiet.push(m.id + ' ' + f1(p.y) + ' ' + GAME.commsNow()); } bad(quiet, FOLK.length, 'people with something to say'); }
    for (const s of SIGHTS){ calmSea(); put(...s.at, s.y ? s.y + 0.1 : undefined); go(0.5, away); press('f'); go(0.2, away); } { const f = now().found; ok(SIGHTS.every(s => f.includes(s.id)), `${SIGHTS.filter(s => f.includes(s.id)).length} of ${SIGHTS.length} places found ${SIGHTS.filter(s => !f.includes(s.id)).map(s => s.id)}`); }
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, geo]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
