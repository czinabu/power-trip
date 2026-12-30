// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WELL OF TESSARIL, SMOKE TEST — boots the BUILT game onto the prison moon as each hero (data/zone-tessaril.js):
//   · every ramp, the fallen corner and every chain lift is used end to end, up and down;
//   · every round, talker, waystone and find can be walked to, and nothing stands in the prisoners' way;
//   · the lamp: in the open it gives you away, behind a blind, under a walk or at the visitors' gate it does not; it comes after you, and goes back to its round;
//   · what is painted as shadow is where the lamp cannot see you;
//   · a guard who sees you shouts; they all talk, and every place is found.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:tessaril   (HEROES=jedi)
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
    GAME.zone.startZone('tessaril'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; }), V = () => D.free;
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const put = (x, z, y = GAME.tessaril.landY(x, z) + 0.05) => { p.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3); }; go(1);
    try {
    const T = GAME.tessaril, { FOLK, SIGHTS, BEATS, WATCH, LAMP, landY, sideAt, EDGES } = T, now = GAME.zone.tessarilNow, watch = () => now().watch, stones = T.stones; for (const w of stones) GAME.zone.note('stones', w.id);
    const V3 = (x, y, z) => GAME.camera.position.clone().set(x, y, z), men = () => enemies.filter(e => e.beat != null && !e.dead), away = () => { for (const e of enemies) e.group.position.set(-236, 28, 236); };
    const walk = (pts, s) => { const kd = t => document.dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true })); let i = 0; T.lampOut(true); kd('keydown'); go(s, () => { away(); const q = pts[i]; if (!q) return false; G.yaw = Math.atan2(q[0] - p.x, q[1] - p.z); if (Math.hypot(q[0] - p.x, q[1] - p.z) < 0.9) i++; return true; }); kd('keyup'); go(0.2); T.lampOut(false); return i >= pts.length; };
    const bad = (l, n, w) => ok(!l.length, `${n} ${w}` + (l.length ? ', but not ' + l.join(' | ') : '')), aim = (x, z) => T.setLamp(Math.atan2(x, z));
    const calm = () => { T.lampOut(true); put(0, 214); let n = 0; while (watch().hot > 0 && n++ < 40) go(1, away); T.lampOut(false); return watch().hot === 0; };
    // the lamp held on somebody for s seconds: how full the meter got, or 1 once they are after you
    const held = (x, z, s, y) => { put(x, z, y); let most = 0; go(s, () => { away(); p.x = x; p.z = z; aim(x, z); most = watch().hot > 0 ? 1 : Math.max(most, watch().meter); return most < 1; }); return most; };
    ok(watch().out >= 0 && now().march === T.MARCH.n && now().folk > T.MARCH.n + 15, `${now().folk} people in it, ${now().march} of them walking their hour`);
    { const a = now().lamp.a; go(LAMP.turn / 4); const d = now().lamp.a - a; ok(Math.abs(Math.atan2(Math.sin(d - Math.PI / 2), Math.cos(d - Math.PI / 2))) < 0.05, `the lamp goes round once in ${LAMP.turn} s`); }
    ok(held(0, 205, 4) === 0, 'at the visitors\' dock it goes over you and nobody minds'); { const m = held(20, 150, 4); ok(m >= 1, `out on the open step it gives you away (${m.toFixed(2)})`); }
    { put(20, 150); go(3, away); const L = now().lamp, d = Math.atan2(p.x, p.z) - L.a; ok(watch().hot > 0 && L.hot > 0.8 && Math.abs(d) < LAMP.half, 'and stays on you, for as long as you stand there'); }
    { const [x, z] = sideAt('s', EDGES[3] - 1.5, 25); put(x, z); let t = 0; while (watch().hot > 0 && t++ < WATCH.cool + 8) go(1, away); go(4, away); ok(watch().hot === 0 && now().lamp.hot < 0.05, `under a walk it loses you, ${t} s later, and goes back to its round`); }
    { const b = T.plan().pieces.filter(q => q.t === 'blind' && q.gy === 21 && q.z > 126).slice(0, 5); const l = []; for (const q of b){ const m = held(q.x * 1.013, q.z + 1.6, 3); if (m > 0) l.push(f1(q.x) + ',' + f1(q.z) + ' ' + m.toFixed(2)); } bad(l, b.length, 'blinds hide you from it'); }
    { const l = []; for (const w of T.walkLay){ const [x, z] = sideAt(w.s, EDGES[w.i] - 1.4, (T.panelLay.find(q => q.s === w.s && q.i === w.i && q.a >= w.a && q.b <= w.b).a + 2)); const m = held(x, z, 1.6); if (m > 0) l.push(w.s + w.i + ' ' + f1(x) + ',' + f1(z)); } bad(l, T.walkLay.length, 'covered walks hide you from it'); } calm();
    // a guard, on his rounds, under the walks
    T.lampOut(true); { const B = BEATS[0].path; put(B[0][0] + 30, 158); go(2); ok(men().length >= 2 && watch().calm === men().length, `${men().length} guards out, none of them looking for you`); const e = men()[0], from = e.group.position.clone(); go(5); ok(e.group.position.distanceTo(from) > 2 && Math.abs(e.group.position.y - landY(e.group.position.x, e.group.position.z)) < 0.5, 'they walk their rounds, on their own step'); let most = 0; go(9, () => { if (e.dead || watch().hot > 0){ most = 1; return false; } const g = e.group, a = g.rotation.y; p.set(g.position.x + Math.sin(a) * 7, g.position.y, g.position.z + Math.cos(a) * 7); player.vy = 0; most = Math.max(most, watch().meter); return true; }); ok(most >= 1, 'in front of one, being seen is enough'); let n = 0; for (let i = 0; i < 12 && !n; i++){ go(1.5); n = enemies.filter(e => e.zr && !e.dead).length; } ok(n > 0, `the district sends ${n} more`); const off = enemies.filter(e => e.zr && !e.dead && e.group.position.y < landY(e.group.position.x, e.group.position.z) - 0.6).length; ok(!off, 'and they stand on the ground'); } ok(calm(), 'and they give you up');
    // the ways up and down
    { const l = []; T.lampOut(true); for (const h of T.liftLay){ put(...h.foot, h.y0 + 0.05); press('f'); let n = 0; while (player.ride && n++ < 60) go(0.2, away); go(0.3); const up = Math.abs(p.y - h.y1) < 0.4; const a = p.y; press('f'); n = 0; while (player.ride && n++ < 60) go(0.2, away); go(0.3); if (!up || Math.abs(p.y - h.y0) > 0.4) l.push((h.tower ? 'tower' : h.s + h.i) + ' ' + f1(a) + ' ' + f1(p.y)); } bad(l, T.liftLay.length, 'chain lifts go up and come down'); }
    if (geo){
    { const l = []; for (const r of T.rampLay){ const up = walk([r.foot, r.head], 0) || (put(...r.foot), walk([r.head], 9)) && Math.abs(p.y - r.y1) < 0.6, down = walk([r.foot], 9) && Math.abs(p.y - r.y0) < 0.6; if (!up || !down) l.push(r.s + r.i + ' ' + up + ' ' + down + ' ' + f1(p.y)); } bad(l, T.rampLay.length, 'ramps walked, up and down'); }
    { const l = [...stones.map(w => [w.name, w.x, w.z]), ...[...FOLK, ...SIGHTS].filter(m => !m.y).map(m => [m.who || m.title, ...m.at]), ...BEATS.map((b, i) => ['round ' + i, ...b.path[0]])].filter(([, x, z]) => !GAME.navRoute(0, 190, x, z, 0, 3000000)).map(q => q[0]); bad(l, 'everything', 'can be walked to'); }
    { const cut = []; BEATS.forEach((b, i) => { const [[ax, az], [bx, bz]] = b.path, l = Math.hypot(bx - ax, bz - az); for (let d = 0; d <= l; d += 0.6){ const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; if (GAME.navClearance(x, z) < 0.6 || Math.abs(landY(x, z) - landY(ax, az)) > 2){ cut.push(`${i} at ${f1(x)},${f1(z)} ${GAME.navClearance(x, z).toFixed(2)}`); break; } } }); bad(cut, BEATS.length, 'rounds clear from end to end'); }
    { const cut = [], q = T.MARCH.pts; for (let i = 0; i < q.length; i++){ const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], l = Math.hypot(bx - ax, bz - az); for (let d = 0; d < l; d += 0.6){ const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; if (GAME.navClearance(x, z) < 0.6) cut.push(f1(x) + ',' + f1(z)); } } bad(cut, 'nothing', 'stands in the prisoners\' way'); }
    { const c = T.WELL.map.getContext('2d').getImageData(0, 0, 1024, 1024).data; let n = 0, same = 0, seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, off = []; while (n < 1500){ const x = (R() - 0.5) * 470, z = (R() - 0.5) * 470, r = Math.hypot(x, z); if (r < 40 || r > 235 || T.allowed(x, z) || GAME.navClearance(x, z) < 0.7) continue; n++; aim(x, z); const dark = c[((Math.floor((z / 480 + 0.5) * 1024) * 1024) + Math.floor((x / 480 + 0.5) * 1024)) * 4] > 127, hid = !T.inLight({ x, y: landY(x, z), z }); if (dark === hid) same++; else if (off.length < 8) off.push(f1(x) + ',' + f1(z) + (hid ? ' hidden but drawn lit' : ' lit but drawn dark')); } ok(same / n > 0.97, `the picture is what the lamp sees at ${same} of ${n} places ${same / n > 0.97 ? '' : off.join(' | ')}`); }
    }
    // they talk, and the places are found
    { const quiet = []; for (const m of FOLK){ put(m.at[0] + 0.9, m.at[1] - 0.9, m.y ? m.y + 0.1 : undefined); go(1.2, away); press('f'); go(0.4); const Q = GAME.zone.zoneQuest(), A = Q && T.TESSARIL_QUESTS.find(q => q.id === Q.id).giver.name; if (GAME.commsNow() !== m.who && A !== m.who) quiet.push(m.id + ' ' + f1(p.y) + ' ' + GAME.commsNow()); GAME.zone.dropQuest(); go(0.6); } bad(quiet, 'they', 'all talk'); }
    for (const s of SIGHTS){ put(...s.at, s.y ? s.y + 0.1 : undefined); go(0.5, away); press('f'); go(0.2); } ok(now().found.length === SIGHTS.length, `${now().found.length} of ${SIGHTS.length} places found ${SIGHTS.filter(s => !now().found.includes(s.id)).map(s => s.id)}`);
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, geo]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
