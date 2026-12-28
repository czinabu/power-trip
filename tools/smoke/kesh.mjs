// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RED CANYONS OF KESH, SMOKE TEST — boots the BUILT game into the garrison's canyons as each hero (data/zone-kesh.js):
//   · every road can be walked with nothing in the way, and nothing puts the hero or the camera inside the rock on it;
//   · everybody, every waystone and every place worth finding can be walked to from the landing;
//   · the men at the fires are there and leave you be, they talk, and each place is found once;
//   · clones who still obey come for you in the canyons, and nowhere near the fires.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:kesh   (HEROES=jedi)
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
  const r = await page.evaluate(async (hero) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, speeder: { D, free, raid } } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('kesh'); window.__hold(); await nap(400); const go = window.__run, V = () => D.free;
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const riders = () => enemies.filter(e => e.raid && !e.dead), kill = l => { for (const e of l.slice()) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); go(1.6); };
    const quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, put = (x, z) => { p.set(x, 0, z); player.vel.set(0, 0, 0); go(0.3); };
    go(1);
    const { rockIn, ROADS, MEN, SIGHTS, HEARTHS } = GAME.kesh, seen = GAME.zone.keshNow, cam = GAME.camera.position;
    raid.calm = () => {}; for (const w of GAME.kesh.stones) GAME.zone.note('stones', w.id);
    // the roads: set down every step and a half along each, and nobody is pushed aside
    let shoved = [], blind = [], n = 0;
    for (const [L] of ROADS) for (let i = 1; i < L.length; i++){
      const [ax, az] = L[i - 1], [bx, bz] = L[i], l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
      for (let d = 0; d < l; d += 2){ const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; p.x = x; p.z = z; player.vel.set(0, 0, 0); G.yaw = yaw + (n++ % 4) * 1.57; go(0.07);
        if (Math.hypot(p.x - x, p.z - z) > 0.45 && Math.hypot(x - 4, z - 208) > 12) shoved.push(f1(x) + ',' + f1(z)); if (rockIn(cam.x, cam.z) > 0.5 && cam.y < 20) blind.push(f1(x) + ',' + f1(z) + ' cam ' + f1(cam.x) + ',' + f1(cam.z)); }
    }
    ok(!shoved.length, `${n} steps of road, nothing in the way ${shoved.slice(0, 8).join(' | ')}`); ok(blind.length <= n * 0.01, `the camera keeps out of the rock (${blind.length} of ${n}) ${blind.slice(0, 5).join(' | ')}`);
    // every place, on foot
    const lost = [...GAME.kesh.stones.map(w => [w.name, w.x, w.z]), ...MEN.map(m => [m.who, ...m.at]), ...SIGHTS.map(s => [s.title, ...s.at])].filter(([, x, z]) => !GAME.navRoute(2, 187, x, z, 0, 200000)).map(q => q[0]); ok(!lost.length, 'everything can be walked to ' + lost.join(', '));
    // the walls hold: a body let loose from the landing, pushed into every notch of the rock, never gets far into it (a foot's depth of ragged edge is allowed)
    { const S = new Map(), st = 0.4, N = 1180, at = i => -236 + i * st, seen2 = new Uint8Array(N * N), Q = [Math.round((187 + 236) / st) * N + Math.round(238 / st)]; let deep = [0];
      for (const s of GAME.solids) if (s.h > 100){ const a = (s.box ? s.hx : s.r) + 1, b = (s.box ? s.hz : s.r) + 1; for (let i = Math.floor((s.x - a) / 4); i <= (s.x + a) / 4; i++) for (let j = Math.floor((s.z - b) / 4); j <= (s.z + b) / 4; j++){ const k = i * 1000 + j; if (!S.has(k)) S.set(k, []); S.get(k).push(s); } }
      const free = (x, z) => !(S.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || []).some(s => s.box ? Math.hypot(Math.max(Math.abs(x - s.x) - s.hx, 0), Math.max(Math.abs(z - s.z) - s.hz, 0)) < 0.35 : Math.hypot(x - s.x, z - s.z) < s.r + 0.35);
      while (Q.length){ const k = Q.pop(), i = k % N, j = (k - i) / N; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const x = i + a, z = j + b, m = z * N + x; if (x < 0 || z < 0 || x >= N || z >= N || seen2[m]) continue; seen2[m] = 1; if (!free(at(x), at(z))) continue; const d = rockIn(at(x), at(z)); if (d > deep[0]) deep = [d, at(x), at(z)]; Q.push(m); } }
      ok(deep[0] < 0.8 && deep[0] > 0, `the canyon walls are closed: ${deep.map(f1).join(', ')} m in at most`); }
    // the fires
    put(0, 34); go(4); const K = seen(); ok(K.sat > 50 && K.drawn === 2, `${K.sat} men at the fires`); ok(!enemies.some(e => !e.dead), 'nobody at the fires raises a rifle');
    const said = () => (document.getElementById('comms') || document.body).textContent; let quiet = [];
    for (const m of MEN){ put(m.at[0] + 1.2, m.at[1] + 1.2); go(1.2); const F = seen().men.find(q => q.id === m.id); press('f'); go(0.4); if (!F.up || !GAME.commsNow || GAME.commsNow() !== m.who) quiet.push(m.id); go(1); } ok(!quiet.length, 'they all talk ' + quiet.join(', '));
    for (const s of SIGHTS){ put(...s.at); go(0.5); press('f'); go(0.2); } ok(seen().found.length === SIGHTS.length, `${seen().found.length} of ${SIGHTS.length} places found`);
    // the canyons (landed afresh: a patrol met on the roads above leaves its canyon resting)
    GAME.zone.startZone('kesh'); await nap(200); go(2);
    for (const [x, z, name] of [[-150, 56, 'the trail'], [-140, -98, 'the motor pool'], [150, -108, 'the stockade'], [0, -186, 'the shore']]){ for (const e of enemies.slice()) GAME.damageEnemy(e, 99999, cam.clone().set(0, 0, 1), 6, true); go(1.6); put(x, z); let t = 0; go(26, () => { t++; return !enemies.some(e => e.zr && !e.dead); });
      const l = enemies.filter(e => e.zr && !e.dead); ok(l.length >= 3 && l.every(e => e.way === 'turned' && rockIn(e.group.position.x, e.group.position.z) < 0.7), `${l.length} come for you at ${name}`); }
    put(0, 20); go(30); ok(!enemies.some(e => e.zr === 'fires'), 'none are sent to the fires');
    return out; }, hero);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')) await run(h);
await browser.close(); process.exit(failed ? 1 : 0);
