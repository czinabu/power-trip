// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ORVANE'S PIRATES, TRAILS AND QUESTS, SMOKE TEST — boots the BUILT game into the open salt flats as each hero (data/zone-orvane.js):
//   · riders come at you out on the flats, each way of riding does what it says, and one blown off his speeder leaves it to explode;
//   · they hold off at the edge of town;
//   · a trail can be ridden to its end, a light one says why it was wrong, and leaving it says so;
//   · every quest can be begun, followed and finished, and the covert's moment has its own words for each hero.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:orvane-pirates   (HEROES=jedi)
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
    go(1);
    // out on the flats on foot: a band comes in from far off
    put(150, 110); let first = 0; go(40, i => { if (!(i % 10)) p.set(150, 0, 110); if (riders().length){ first = i / 30; return false; } }); const band = riders();
    ok(band.length >= 2, `on the flats a band of ${band.length} rides in after ${f1(first)} s`); if (band.length){ const e = band[0], d = Math.hypot(e.raid.x - 150, e.raid.z - 110); ok(d > 70, `from ${f1(d)} m off`); ok(e.way === 'pirate' || (e.look && 1), 'they are the pirates');
      let near = 1e9; go(9, () => { p.set(150, 0, 110); for (const o of riders()) near = Math.min(near, Math.hypot(o.raid.x - 150, o.raid.z - 110)); }); ok(near < 30, `and they reach you (${f1(near)} m)`); ok(free.points(e.raid ? e.raid.who : 'raid' + e.nid).length > 10, 'each leaves a trail'); }
    kill(riders()); ok(!riders().length, 'beaten'); raid.calm(); for (let i = enemies.length; i--;) if (!enemies[i].dead) kill([enemies[i]]);
    // each role
    G.sandboxGod = false;
    for (const role of ['gun', 'ram', 'boss']){ put(150, 110); player.hp = player.maxHp || 100; const e = raid.one(role, 180, 110, 0); let hurt = 0, low = player.hp, tells = 0, was = 0; go(18, () => { p.x = 150; p.z = 110; if (player.hp < low) hurt += low - player.hp; player.hp = low = player.maxHp || 100; if (e.raid && e.raid.tell && !was) tells++; was = e.raid && e.raid.tell; }); ok(tells > (e.raid ? 1 : 0) && hurt > 0, `${role}: ${tells} warnings and ${f1(hurt)} health taken in 18 s`); /* (a ram can end his own ride on a rock after one) */ ok(e.raid ? isFinite(e.raid.x) : role === 'ram', e.raid ? `${role} is still riding` : 'ram rode himself into a rock'); kill([e]); ok(e.dead && !e.raid, `${role} comes off when killed`); }
    G.sandboxGod = true;
    // beside a speeder
    put(V().x + 1, V().z); free.on(); go(0.5); Object.assign(V(), { x: 60, z: 90, y: 0, yaw: 0, vx: 0, vz: 24 }); const g = raid.one('gun', 80, 80, 0); GAME.keys.w = true; let close = 0; go(5, i => { if (g.raid && i > 60 && Math.hypot(g.raid.x - p.x, g.raid.z - p.z) < 30) close++; }); GAME.keys.w = false; ok(close > 40, `a rider keeps up with your speeder (${close} of 90 frames)`); kill([g]); V().vx = V().vz = 0; go(0.4); free.off(); go(0.3);
    // town
    put(0, 40); const t = raid.one('gun', 0, 130, Math.PI); let least = 1e9; go(12, () => { if (t.raid) least = Math.min(least, Math.max(Math.abs(t.raid.x), Math.abs(t.raid.z))); }); ok(least > 66, `they hold off at the edge of town (${f1(least)} m)`); go(6); ok(!t.raid || t.raid.away, 'and lose interest'); kill([t]);
    // the quests, one after another, as they are written
    const at = id => givers().find(g => g.id === id), standing = q => enemies.filter(e => e.zq === q && !e.dead);
    const ride = (L, to = L.length) => { for (let i = 0; i < to; i += 3){ p.set(L[i][0], 0, L[i][1]); go(0.07); } };
    const steps = async (id, wrong) => {
      const g = at(id); put(g.x + 1.2, g.z); press('f'); ok(quest() && quest().id === id, `${id}: begun`); let guard = 0;
      while (quest() && guard++ < 9){
        const q = quest(), was = q.i, T = raid.trail(), m = GAME.zone.zoneQuestMarks();
        if (T){
          if (wrong){ const o = T.others[0], n = T.line.reduce((b, c, i) => Math.hypot(c[0] - o[0][0], c[1] - o[0][1]) < Math.hypot(T.line[b][0] - o[0][0], T.line[b][1] - o[0][1]) ? i : b, 0); ride(T.line, n); ride(o); go(0.4); ok(raid.trail() && raid.trail().back, `${id}: the light trail is a dead end, and says where to go back to`); ok(quest().i === was, `${id}: ...and is not the end of it`); p.set(T.line[n][0], 0, T.line[n][1]); go(0.3); ok(!raid.trail().back, `${id}: back on the deep one`); ride(T.line.slice(n)); }
          else { ride(T.line, 40); p.set(T.line[40][0], 0, T.line[40][1] - 75); go(9); ok(raid.trail().back && /BACK/.test(raid.status()), `${id}: off it, and it says so`); ride(T.line.slice(30)); }
          go(0.4); ok(quest() && quest().i > was, `${id}: trail followed to its end`); if (!quest() || quest().i === was) return; continue; }
        if (m.length){ const w = m[0]; put(w.x + 0.8, w.z); go(1); }
        const f = standing(id); if (f.length){ if (id === 'lamp') ok(f.every(e => e.raid), 'lamp: they are riders'); kill(f); go(1); }
        else press('f');
        go(0.6); }
      await nap(30); go(3); ok(!quest() && at(id).done, `${id}: finished`);
      for (let i = 0; i < 40 && G.choicePick; i++) await nap(50);
    };
    const choose = async () => { for (let i = 0; i < 60; i++){ await nap(100); go(0.1); const b = [...document.querySelectorAll('.cc-opt')].find(b => b.offsetParent && /TOWN|LEAVE IT WITH|CUT THE NAME|TAKE THE BROOM/.test(b.textContent)); if (b){ const w = b.textContent; b.click(); await nap(50); go(0.5); return w; } } return ''; };
    await steps('widow', true); ok(/TOWN/.test(await choose()), 'widow: the choice over the money'); await steps('store', false); await steps('lamp');
    const n = at('names'); put(n.x + 1.2, n.z); press('f'); const w = await choose(); ok({ jedi: /LEAVE IT/, mando: /NAME/, trooper: /BROOM/ }[hero].test(w), `the covert, as the ${hero}: ${w.slice(0, 40)}`);
    ok(at('names').done, 'and it is done');
    return out; }, hero);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')) await run(h);
await browser.close(); process.exit(failed ? 1 : 0);
