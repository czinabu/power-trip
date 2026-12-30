// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HIGH FOREST OF THANE, SMOKE TEST — boots the BUILT game into the forest as each hero (data/zone-thane.js):
//   · every hoist, long rope, bridge and stair is used end to end, up and down;
//   · every road can be walked with nothing in the way, and every round, talker, waystone and find on the ground can be walked to;
//   · a trapper who sees you on the ground shouts, and nobody sees you over their heads, whatever you do quietly; going up is how you lose them;
//   · they all talk, every place is found, and it is dark under the roots and nowhere else.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:thane   (HEROES=jedi)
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
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, speeder: { D, free, raid } } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('thane'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; }), V = () => D.free;
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const put = (x, z, y = 0) => { p.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3); }; go(1);
    const T = GAME.thane, { ROADS, FOLK, SIGHTS, BEATS, WATCH, ROOTS } = T, now = GAME.zone.thaneNow, watch = () => now().watch, stones = T.stones; for (const w of stones) GAME.zone.note('stones', w.id);
    const V3 = (x, y, z) => GAME.camera.position.clone().set(x, y, z), men = () => enemies.filter(e => e.beat != null && !e.dead);
    // walk through points with W held, steering with the camera: how many of them were reached
    const walk = (pts, s) => { const kd = t => document.dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true })); let i = 0; kd('keydown'); go(s, () => { for (const e of enemies) e.group.position.set(-236, 0, 236); const q = pts[i]; if (!q) return false; G.yaw = Math.atan2(q[0] - p.x, q[2] - p.z); if (Math.hypot(q[0] - p.x, q[2] - p.z) < 0.8) i++; return true; }); kd('keyup'); go(0.2); return i >= pts.length; };
    const thin = (l) => [...l.filter((_, i) => i % 3 === 0), l.at(-1)], bad = (l, n, w) => ok(!l.length, `${n} ${w}` + (l.length ? ', but not ' + l.join(' | ') : ''));
    // the trappers: on their rounds, and what gives you away
    put(4, -92, 0); go(0.1); put(27, -76, 24.1); go(3); ok(men().length >= 2 && watch().calm === men().length, `${men().length} trappers out, none of them looking for you`);
    { const from = men().map(e => e.group.position.clone()); go(5); ok(men().filter((e, i) => from[i] && e.group.position.distanceTo(from[i]) > 2).length >= 2, 'they walk their rounds'); }
    const by = (d, y, s) => { let most = 0; const e = men()[0]; go(s, () => { if (!e || e.dead || watch().hot > 0){ most = 1; return false; } const g = e.group, a = g.rotation.y; p.set(g.position.x + Math.sin(a) * d, y, g.position.z + Math.cos(a) * d); player.vy = 0; most = Math.max(most, watch().meter); }); return most; };
    { const m = by(2, 19, 5); ok(m < 0.02 && watch().hot === 0, `nobody looks up: straight over a trapper's head he never knows (${m.toFixed(2)})`); }
    { const m = by(8, 0, 9); ok(m >= 1 || watch().hot > 0, 'on the ground in front of him, being seen is enough'); go(1); ok(watch().hot > 0 && watch().calm < watch().all, 'and they come for you'); }
    { let n = 0; for (let i = 0; i < 12 && !n; i++){ go(1.5); n = enemies.filter(e => e.zr && !e.dead).length; } ok(n > 0, `the district sends ${n} more`); }
    { const d = T.DECK.v3; let t = 0; put(d.x + d.r + 2, d.z + 2, d.y + 0.1); while (watch().hot > 0 && t < WATCH.cool + 10){ go(1); t++; } ok(watch().hot === 0 && p.y > 15, `up a tree they lose you, ${t} s later`); }
    // the ways up and along
    { const l = []; for (const h of T.hoistLay){ put(...h.foot); press('f'); go(2); const up = Math.abs(p.y - h.d.y) < 0.4; press('f'); go(2); if (!up || p.y > 0.3) l.push(h.d.id + ' ' + f1(p.y)); } bad(l, T.hoistLay.length, 'hoists go up and come down'); }
    { const l = []; for (const r of T.ropeLay) for (const [A, a, b] of [[r.A, r.a, r.b], [r.B, r.b, r.a]]){ put(A[0], A[2], a.y + 0.1); press('f'); let n = 0; const on = player.ride && player.ride.kind === 'line'; while (player.ride && n++ < 80) go(0.2); go(0.4); if (!on || Math.abs(p.y - b.y) > 0.4) l.push(a.id + '-' + b.id + ' ' + f1(p.y)); } bad(l, T.ropeLay.length, 'long ropes carry you both ways'); }
    if (geo){
    { const l = []; for (const b of T.bridgeLay){ const s = b.slabs; put(s[0][0], s[0][2], s[0][1] + 0.1); if (!walk(thin(s), 14) || Math.abs(p.y - b.b.y) > 1) l.push(b.a.id + '-' + b.b.id + ' ' + f1(p.y)); } bad(l, T.bridgeLay.length, 'bridges crossed'); }
    { const l = []; for (const s of T.stairLay){ const q = s.steps; put(q[0][0], q[0][2], q[0][1] + 0.1); const up = walk(q, 25) && Math.abs(p.y - s.d.y) < 1, down = walk(q.slice().reverse(), 25) && p.y < 1; if (!up || !down) l.push(s.d.id + ' ' + up + ' ' + down); } bad(l, T.stairLay.length, 'stairs climbed, and come down again'); }
    // the roads, the rounds, and everything on the ground
    { const shut = []; let n = 0; for (const [L] of ROADS) for (let i = 1; i < L.length; i++){ const [ax, az] = L[i - 1], [bx, bz] = L[i], l = Math.hypot(bx - ax, bz - az); for (let d = 0; d < l; d += 1){ const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; n++; if (GAME.navClearance(x, z) < 0.45) shut.push(f1(x) + ',' + f1(z)); } } ok(!shut.length, `${n} m of road, ${shut.length} with something in the way ${shut.slice(0, 12).join(' | ')}`); }
    { const l = [...stones.map(w => [w.name, w.x, w.z]), ...[...FOLK, ...SIGHTS].filter(m => !m.y).map(m => [m.who || m.title, ...m.at])].filter(([, x, z]) => !GAME.navRoute(0, 190, x, z, 0, 300000)).map(q => q[0]); bad(l, 'everything on the ground', 'can be walked to'); }
    { const cut = []; BEATS.forEach((b, i) => { for (const o of [-0.8, 0.8]){ const [[ax, az], [bx, bz]] = b.path, l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l * o, nz = -(bx - ax) / l * o; for (let d = 0; d <= l; d += 0.8){ const x = ax + (bx - ax) * d / l + nx, z = az + (bz - az) * d / l + nz; if (GAME.navClearance(x, z) < 0.3){ cut.push(`${i} at ${f1(x)},${f1(z)}`); break; } } } }); bad(cut, BEATS.length, 'rounds clear from end to end'); }
    }
    // they talk, the places are found, and the light goes out under the roots
    { const quiet = []; for (const m of FOLK){ put(m.at[0] + 0.9, m.at[1] + 0.9, (m.y || 0) + (m.y ? 0.1 : 0)); go(1.2, () => { for (const e of enemies) e.group.position.set(-236, 0, 236); }); press('f'); go(0.4); const Q = GAME.zone.zoneQuest(), G = Q && T.THANE_QUESTS.find(q => q.id === Q.id).giver.name; if (GAME.commsNow() !== m.who && G !== m.who) quiet.push(m.id + ' ' + f1(p.y) + ' ' + GAME.commsNow()); GAME.zone.dropQuest(); go(0.6); } bad(quiet, 'they', 'all talk'); }
    for (const s of SIGHTS){ put(...s.at, (s.y || 0) + (s.y ? 0.1 : 0)); go(0.5); press('f'); go(0.2); } ok(now().found.length === SIGHTS.length, `${now().found.length} of ${SIGHTS.length} places found ${SIGHTS.filter(s => !now().found.includes(s.id)).map(s => s.id)}`);
    { put(...ROOTS); go(5); const d = now().dark; put(0, 100); go(6); ok(d > 0.9 && now().dark === 0, `dark under the roots (${d.toFixed(2)}), and day again outside`); } ok(now().folk >= 20, `${now().folk} people live up there`);
    return out; }, [hero, geo]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
