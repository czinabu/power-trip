// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KHEL DAR BY NIGHT, SMOKE TEST — boots the BUILT game into the city as each hero (data/zone-kheldar.js):
//   · every street can be walked with nothing in the way, and every soldier's beat, talker, waystone and find can be walked to;
//   · the streets are full of people, who are not inside the walls;
//   · walk past a soldier and he lets you be, with the blade on your belt; run (or fly) in his sight and he shouts, his friends come and the
//     crowd runs; get out of sight and they give you up.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:kheldar   (HEROES=jedi)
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
    // no hunter put on the hero once soldiers have lost him: he comes at a chance and talks over whoever is being asked
    GAME.kheldar.HUNTER.chance = 0;
    GAME.zone.startZone('kheldar'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; }), V = () => D.free;
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const riders = () => enemies.filter(e => e.raid && !e.dead), kill = l => { for (const e of l.slice()) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); go(1.6); };
    const quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, put = (x, z) => { p.set(x, 0, z); player.vel.set(0, 0, 0); go(0.3); };
    go(1);
    const { ROADS, FOLK, SIGHTS, BEATS, LINE, PUMP, WATCH } = GAME.kheldar, now = GAME.zone.kheldarNow, watch = () => now().watch, stones = GAME.kheldar.stones; for (const w of stones) GAME.zone.note('stones', w.id);
    const V3 = (x, y, z) => GAME.camera.position.clone().set(x, y, z), clear = () => { for (const e of enemies.slice()) GAME.damageEnemy(e, 99999, V3(0, 0, 1), 6, true); go(1.6); };
    // walk past a soldier: he lets you be, and your blade stays where it was
    put(-13, 92); go(3); const soldiers = () => enemies.filter(e => e.beat != null && !e.dead); ok(soldiers().length >= 4 && watch().calm === soldiers().length, `${soldiers().length} soldiers out, none of them looking for you`);
    { const from = soldiers().map(e => e.group.position.clone()); go(5); ok(soldiers().filter((e, i) => from[i] && e.group.position.distanceTo(from[i]) > 2).length >= 2, 'they walk their beats'); }
    if (soldiers().length < 1) { out.push([false, JSON.stringify(watch()) + p.x + "," + p.z + " " + enemies.length]); return out; }
    const ahead = (e, d) => { const g = e.group, a = g.rotation.y; return [g.position.x + Math.sin(a) * d, g.position.z + Math.cos(a) * d]; };
    // stood in front of one, `held` keys down, for s seconds: how far he gets with noticing you
    const before = (d, s, each) => { let most = 0, e = soldiers()[0]; go(s, () => { if (!e || e.dead || watch().hot > 0){ most = 1; return false; } const [x, z] = ahead(e, d); p.x = x; p.z = z; each && each(); most = Math.max(most, watch().meter); }); return most; };
    { const m = before(7, 6); ok(m < 0.05, `stood in the street in front of him, he does not care (${m.toFixed(2)})`); }
    if (hero === 'jedi'){ ok(watch().doing.b === 0, 'the lightsaber stays on the belt with soldiers all round'); }
    // the streets, and the people in them
    { const n = now(), inWall = n.at.filter(([x, z]) => GAME.spotBlocked ? GAME.spotBlocked(x, z, 0) : false).length; ok(n.people >= 40, `${n.people} people about on the avenue`); ok(inWall <= n.people * 0.04, `${inWall} of them inside a wall`); }
    // give yourself away
    const loud = () => { if (hero === 'mando') p.y = 4; }, hold = (t) => { if (hero !== 'mando') for (const [key, code] of [['w', 'KeyW'], ...(hero === 'trooper' ? [['Shift', 'ShiftLeft']] : [])]) document.dispatchEvent(new KeyboardEvent(t, { key, code, shiftKey: hero === 'trooper', bubbles: true })); };
    { hold('keydown'); const m = before(7, 9, loud), w = watch(); hold('keyup'); ok(m >= 1 || w.hot > 0, `${hero === 'mando' ? 'flying' : 'running'} in front of him gives you away`); go(1); ok(watch().hot > 0 && watch().calm < watch().all, 'and they turn on you'); ok(now().fleeing > 5, `${now().fleeing} people run from it`); }
    { let n = 0; for (let i = 0; i < 12 && !n; i++){ go(1.5); n = enemies.filter(e => e.zr && !e.dead).length; } ok(n > 0, `the district sends ${n} more`); }
    // out of sight, and they give up
    put(-206, 206); go(WATCH.cool + 6); ok(watch().hot === 0 && !enemies.some(e => e.zr && !e.dead), 'out of their sight for a while, they give you up'); go(9); ok(!enemies.some(e => e.zr && !e.dead), 'and no more are sent');
    // hurt one and leave him up: he shouts at once
    put(-13, 92); go(4); { const e = soldiers()[0]; if (!e) return [...out, [false, 'no soldier to hurt ' + JSON.stringify(watch())]]; GAME.damageEnemy(e, 3, V3(0, 0, 1), 0, true); go(0.3); ok(watch().hot > 0, 'a soldier who is hurt shouts at once'); } put(-206, 206); go(WATCH.cool + 5);
    if (geo){
    // the streets are clear down the middle (but for the line's own legs, where one crosses under it)
    { const shut = []; let n = 0; for (const [L] of ROADS) for (let i = 1; i < L.length; i++){ const [ax, az] = L[i - 1], [bx, bz] = L[i], l = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < l; d += 1){ const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l; n++; if (GAME.navClearance(x, z) < 0.45 && !stones.some(w => Math.hypot(w.x - x, w.z - z) < 3) && Math.hypot(x - PUMP.x, z - PUMP.z) > PUMP.r + 4 && !(Math.abs(Math.abs(x) - LINE.x) < 3 || Math.abs(z - LINE.z0) < 3 || Math.abs(z - LINE.z1) < 3)) shut.push(f1(x) + ',' + f1(z)); } }
      ok(shut.length < 4, `${n} m of street, ${shut.length} with something in the way ${shut.slice(0, 12).join(' | ')}`); }
    // everything can be walked to; the beats are clear from end to end
    const lost = [...stones.map(w => [w.name, w.x, w.z]), ...FOLK.map(m => [m.who, ...m.at]), ...SIGHTS.map(s => [s.title, ...s.at])].filter(([, x, z]) => !GAME.navRoute(0, 190, x, z, 0, 300000)).map(q => q[0]); ok(!lost.length, 'everything can be walked to' + (lost.length ? ', but not ' + lost.join(', ') : ''));
    const cut = []; BEATS.forEach((b, i) => { for (let k = 1; k < b.path.length; k++) for (const o of [-0.8, 0.8]){ const [ax, az] = b.path[k - 1], [bx, bz] = b.path[k], l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l * o, nz = -(bx - ax) / l * o; for (let d = 0; d <= l; d += 0.8){ const x = ax + (bx - ax) * d / l + nx, z = az + (bz - az) * d / l + nz; if (GAME.navClearance(x, z) < 0.3){ cut.push(`${i} at ${f1(x)},${f1(z)}`); break; } } } }); ok(!cut.length, 'every beat is clear ' + cut.join(' | '));
    }
    // they talk, and the places are found once each
    let quiet = []; for (const m of FOLK){ put(m.at[0] + 1.1, m.at[1] + 1.1); go(1.2); press('f'); go(0.4); const F = now().men.find(q => q.id === m.id); if ((F && !F.up) || GAME.commsNow() !== m.who) quiet.push(m.id + ' ' + JSON.stringify({ up: F && F.up, speaking: GAME.commsNow(), hot: watch().hot, mode: G.mode, off: p.distanceTo(V3(m.at[0], p.y, m.at[1])).toFixed(1) })); go(0.6); } ok(!quiet.length, 'they all talk ' + quiet.join(', '));
    for (const s of SIGHTS){ put(...s.at); go(0.5); press('f'); go(0.2); } ok(now().found.length === SIGHTS.length, `${now().found.length} of ${SIGHTS.length} places found`);
    return out; }, [hero, geo]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
