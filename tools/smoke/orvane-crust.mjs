// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ORVANE'S WAR SKIFFS AND ITS ENDING, SMOKE TEST — boots the BUILT game into the open salt flats as each hero (data/zone-orvane.js):
//   · a war skiff comes round a hero on foot and hurts them, keeps up with a speeder, can be rammed, and goes down with its crew;
//   · the apprentices' trail can be brushed out, somebody comes looking, and the skiffs are grounded for good after it;
//   · the ending waits for two of the three, the laid trail brings the fleet, each skiff goes through its own hole, and the holes are
//     still there on the next visit, with next to nobody left on the flats.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:orvane-crust   (HEROES=jedi)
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
    GAME.zone.startZone('orvane'); window.__hold(); await nap(400); const go = window.__run, V = () => D.free;
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const riders = () => enemies.filter(e => e.raid && !e.dead), kill = l => { for (const e of l.slice()) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); go(1.6); };
    const quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, put = (x, z) => { p.set(x, 0, z); player.vel.set(0, 0, 0); go(0.3); };
    go(1); const stir = raid.calm();
    // ---- a war skiff ----
    const full = () => player.maxHp || 100, stand = () => { p.x = 150; p.z = 110; };
    G.sandboxGod = false; put(150, 110); player.hp = full(); let men = raid.skiff(230, 150, 0), W = raid.skiffs()[0], near = 1e9, hurt = 0; ok(W && men.length === 4, 'a war skiff, four aboard');
    go(24, () => { stand(); near = Math.min(near, Math.hypot(W.x - 150, W.z - 110)); hurt += full() - player.hp; player.hp = full(); }); ok(near < 30 && hurt > 20 && W.shots > 0, `it comes round you (${f1(near)} m), fires its big gun ${W.shots} times and takes ${f1(hurt)} health in 24 s`);
    const on = men.slice(1).find(e => !e.dead && e.raid); ok(on && Math.abs(on.group.position.y - W.b.g.position.y - 1.5) < 0.5, 'its crew stand on its deck');   // (whoever is left of them: the trooper's squad may have shot one off it by now)
    G.sandboxGod = true;
    const mount = (x, z, yaw = 0, v = 0) => { if (player.ride){ free.off(); go(0.5); } free.bring(x, z, yaw); go(0.1); put(V().x + 1, V().z); free.on(); go(0.6); Object.assign(V(), { x, z, y: 0, yaw, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v }); };
    const rideTo = (x, z, max = 14, stop = 6) => { GAME.keys.w = true; go(max, () => { V().yaw = Math.atan2(x - V().x, z - V().z); return Math.hypot(x - V().x, z - V().z) > stop; }); GAME.keys.w = false; return Math.hypot(x - V().x, z - V().z) < stop + 4; };
    mount(60, 90, 0, 24); Object.assign(W, { x: 90, z: 60 }); GAME.keys.w = true; let close = 0; go(7, i => { if (i > 60 && Math.hypot(W.x - V().x, W.z - V().z) < 36) close++; }); GAME.keys.w = false; ok(close > 40, `it keeps up with your speeder (${close} of 150 frames)`);
    const sum = () => men.reduce((n, e) => n + Math.max(0, e.hp), 0), was = sum(), c = Math.cos(W.yaw), s = Math.sin(W.yaw); Object.assign(V(), { x: W.x + c * 6, z: W.z - s * 6, y: W.y, vx: W.vx - c * 24, vz: W.vz + s * 24, yaw: Math.atan2(-c, s) }); go(0.6); ok(sum() < was, `ridden into, it rocks and its crew are hurt (${f1(was)} to ${f1(sum())})`);
    kill(men.filter(e => !e.dead)); go(1); ok(W.gone, 'with nobody aboard it goes down'); go(5); ok(!raid.skiffs().length && !W.b.g.parent, 'and is cleared away'); free.off(); go(0.5);
    // ---- the boat builder ----
    const at = id => givers().find(g => g.id === id), standing = q => enemies.filter(e => e.zq === q && !e.dead), clear = () => { for (let i = 0; i < 5; i++) kill(enemies.filter(e => !e.dead)); }, marks = () => GAME.zone.zoneQuestMarks().filter(m => m.kind === 'obj');
    const talk = id => { const g = at(id); put(g.x + 1.2, g.z); press('f'); go(0.3); }, step = () => quest() ? quest().i : -1;
    ok(at('crust').waits, 'the ending waits'); talk('crust'); ok(!quest(), 'and cannot be begun yet');
    talk('chains'); ok(quest() && quest().id === 'chains', 'chains: begun'); ok(V().tow && V().tow.kind === 'brush', 'a brush behind the speeder');
    const L = raid.trail().line; mount(L[0][0], L[0][1], 3.4); let hunters = false; for (let i = 2; i < L.length && step() === 0; i += 3){ rideTo(L[i][0], L[i][1], 3, 4); hunters ||= enemies.some(e => e.raid); } clear(); for (let n = 0; n < 40 && step() === 0; n++) rideTo(marks()[0].x, marks()[0].z, 5, 4);
    ok(step() === 1 && hunters, 'the trail is brushed out, and somebody came looking'); ok(!V().tow, 'the brush is gone'); clear(); free.off(); go(0.4);
    put(-336, -222); go(1.5); { const n = enemies.filter(e => e.zq === 'chains').length; ok(n === 6, `the yard is held (${n} of 6)`); }   // (all who came: the trooper's squad may have shot one by now)
     kill(standing('chains')); go(1); for (let n = 0; n < 8 && step() === 2; n++){ const m = marks()[0]; put(m.x + 0.8, m.z); press('f'); } ok(step() === 3, 'the coils are out'); talk('chains'); go(3); ok(at('chains').done, 'chains: finished');
    // ---- the last trail ----
    ok(at('crust').waits, 'one of the three is not enough'); GAME.zone.note('quests', 'widow'); go(0.2); ok(!at('crust').waits, 'two are');
    talk('crust'); ok(quest() && quest().id === 'crust' && V().tow && V().tow.kind === 'sled', 'crust: begun, with a loaded sled');
    mount(10, 100, 0.6); let got = true; for (const [x, z] of [[22, 118], [60, 180], [95, 240], [150, 255], [178, 290], [196, 300]]) if (step() === 0) got = rideTo(x, z) && got; go(0.3); ok(step() === 1 && raid.skiffs().length === 2, `the trail is laid and ${raid.skiffs().length} skiffs come down it (one fewer, for the coils)`);
    rideTo(213, 331, 6, 3); V().vx = V().vz = 0; let took = 0, shot = false; go(60, i => { took = i / 30; if (step() !== 1) return false; const w = raid.skiffs(); if (!shot && w[0]){ shot = true; for (const e of w[0].crew) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); } if (w.some(W => Math.hypot(W.x - V().x, W.z - V().z) < 30)){ GAME.keys.w = true; V().yaw = 2.6; } if (V().z > 400){ GAME.keys.w = false; V().vx = V().vz = 0; } }); GAME.keys.w = false;
    ok(step() === 2, `both went through the salt, in ${f1(took)} s, one of them with nobody left but its wheelman`); ok(raid.holes().length === 3, 'three holes');
    free.off(); go(0.5); clear(); put(196, 319); go(1.5); ok(Math.hypot(p.x - 196, p.z - 319) > 11.5, 'nobody stands over one'); put(167, 296); go(1); ok(standing('crust').length === 5, 'the captain and four more at the edge'); kill(standing('crust')); go(1); talk('crust'); go(3); ok(at('crust').done, 'crust: finished');
    for (let i = 0; i < 60 && !document.querySelector('.cc-opt'); i++){ await nap(100); go(0.1); } const o = [...document.querySelectorAll('.cc-opt')].find(b => b.offsetParent && /BURY/.test(b.textContent)); ok(o, 'and the captain\'s book is asked about'); if (o){ o.click(); await nap(50); go(0.5); }
    // ---- another visit ----
    stir(); GAME.zone.startZone('orvane'); await nap(300); go(1); ok(raid.holes().length === 3 && at('crust').done, 'on the next visit the holes are still there');
    put(300, 240); let riders2 = 0; go(40, i => { if (!(i % 10)) p.set(300, 0, 130); riders2 = Math.max(riders2, enemies.filter(e => !e.dead).length); }); ok(riders2 === 0, 'and nobody rides at you in the first 40 s');
    return out; }, hero);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')) await run(h);
await browser.close(); process.exit(failed ? 1 : 0);
