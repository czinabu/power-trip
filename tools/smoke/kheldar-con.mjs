// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CON IN KHEL DAR, SMOKE TEST — boots the BUILT game into the city as each hero and plays its four quests (data/kheldar-quests.js):
//   · the bursar is followed: he looks round, he sees somebody who moves and runs, he lets somebody who stands still be;
//   · pockets are picked from behind and not from in front; a quiet spot can't be worked with soldiers after you;
//   · a hunter walks up, waits, takes a purse and goes; unpaid it is a fight, and they think again half way;
//   · any two open the ending; the governor goes up the light, the ship goes, the rain comes in, and it is still so when you come back.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:kheldar-con   (HEROES=jedi)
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
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('kheldar'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; });
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, put = (x, z) => { p.set(x, 0, z); player.vel.set(0, 0, 0); go(0.3); };
    go(1);
    const now = GAME.zone.kheldarNow; for (const w of GAME.kheldar.stones) GAME.zone.note('stones', w.id);

    try {
    const con = () => now().con, V3 = (x, y, z) => GAME.camera.position.clone().set(x, y, z), at = () => quest() && quest().id + quest().i, KQ = GAME.kheldar.KHELDAR_QUESTS, { SHOW, TAIL, LIFT } = GAME.kheldar;
    const begin = id => { const g = givers().find(q => q.id === id); put(g.x + 1.2, g.z + 1.2); go(1); press('f'); go(0.6); return !!quest() && quest().id === id; }, home = id => { const g = givers().find(q => q.id === id); put(g.x + 1.2, g.z + 1.2); go(1); press('f'); go(1); return givers().find(q => q.id === id).done; };
    const hush = () => { for (const e of enemies.slice()) if (e.beat != null) e.group.position.set(-236, 0, 236); };   // (soldiers out of the way: smoke:kheldar has them)
    const holdF = s => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', bubbles: true })); go(s); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'f', code: 'KeyF', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'f' })); go(0.1); };
    const card = () => { const b = document.querySelector('.cc-opt[data-go="burn"]'); if (b) b.click(); return !!b; };
    const spots = (id, k) => { for (const s of KQ.find(q => q.id === id).steps[k].at){ put(s.x + 0.8, s.z + 0.8); hush(); go(0.3); holdF(s.time + 0.4); } };
    const G0 = givers(); ok(G0.length === 4 && G0.find(q => q.id === 'fall').waits && G0.every(q => GAME.navRoute(0, 190, q.x, q.z, 0, 300000)), 'four people ask for something, and the last of them is waiting for two of the others');
    // 1: the bursar
    ok(begin('pumps') && at() === 'pumps0', 'the pump keeper asks'); const m = () => con().mark, tail = (d) => { const a = m(); p.x = a.x - Math.sin(a.yaw) * d; p.z = a.z - Math.cos(a.yaw) * d; };
    { put(-182, 24); go(1); ok(m() && m().mode === 'go', 'he sets off once you are there'); let far = [p.x, p.z]; go(60, () => { hush(); if (m().mode === 'go') tail(11); return m().mode !== 'look'; }); ok(m().mode === 'look', 'he stops and looks round'); go(1.6); ok(m().v < 0.05, `stand still and he lets you be (${m().v.toFixed(2)})`);
      go(5, () => m().mode === 'look'); go(60, () => { hush(); if (m().mode === 'go') tail(11); return m().mode !== 'look'; }); const s0 = m().s; let k = 0; go(2.2, () => { k++; const a = m(); p.x += Math.cos(a.yaw) * (k % 20 < 10 ? 0.2 : -0.2); p.z -= Math.sin(a.yaw) * (k % 20 < 10 ? 0.2 : -0.2); return a.mode === 'look'; }); ok(m().mode === 'bolt', 'move while he looks and he runs'); go(TAIL.bolts + 1); ok(m().mode === 'wait' || m().mode === 'go', `then he is back where he last stopped (${m().s.toFixed(0)} of ${s0.toFixed(0)} m)`);
      go(200, () => { hush(); const a = m(); if (at() !== 'pumps0') return false; if (a.mode === 'go' || a.mode === 'wait') tail(11); }); ok(at() === 'pumps1', 'followed all the way, he sits down to count'); }
    { const a = m(), y = KQ[0].steps[1].face; p.set(a.x + Math.sin(y) * 1.5, 0, a.z + Math.cos(y) * 1.5); go(0.3); press('f'); ok(at() === 'pumps1', 'his pocket cannot be reached from in front'); p.set(a.x - Math.sin(y) * 1.4, 0, a.z - Math.cos(y) * 1.4); go(0.3); press('f'); go(0.3); ok(at() === 'pumps2' && con().purses === 2, `from behind it can, and there are ${con().purses} purses in it`); }
    ok(home('pumps'), 'the pump keeper has the book'); go(60); ok(con().drain > 0.99, 'the pumps are running, and the low town is dry');
    // an officer on his beat has one too
    { put(-6, 20); for (let i = 0; i < 20 && !enemies.some(e => e.type === 'officer' && e.beat != null); i++) go(1); const e = enemies.find(e => e.type === 'officer' && e.beat != null); ok(e, 'an officer is out on his beat'); if (e){ for (const o of enemies) if (o !== e) o.group.position.set(-236, 0, 236); const g = e.group, on = () => { p.x = g.position.x - Math.sin(g.rotation.y) * 1.4; p.z = g.position.z - Math.cos(g.rotation.y) * 1.4; }; go(0.3, on); press('f'); go(0.2); ok(con().purses === 3 && now().watch.hot === 0, 'an officer who has not noticed you loses his purse'); go(0.3, on); press('f'); ok(con().purses === 3, 'only once'); } }
    // 2: the markers, and a hunter who is paid
    ok(begin('marker'), 'the dealer asks'); { const s = KQ[1].steps[0]; hush(); put(s.at[0] - Math.sin(s.face) * 1.4, s.at[1] - Math.cos(s.face) * 1.4); go(0.3); const saw = document.getElementById('zoneqp').textContent + ' ' + now().watch.hot; press('f'); go(0.3); ok(at() === 'marker1', `the doorman loses his key (${saw})`); }
    { const s = KQ[1].steps[1].at[0]; put(s.x + 0.8, s.z + 0.8); go(1); spots('marker', 1); ok(at() === 'marker2', 'the strongbox is opened'); }
    const hunter = () => con().hunter, body = () => enemies.find(e => hunter() && e.nid === hunter().nid);
    { go(12, () => { hush(); return !hunter(); }); ok(hunter() && hunter().mode === 'offer', 'a hunter has been put on you'); const e = body(); go(14, () => { hush(); return Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) > 5; }); const d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z); ok(d < 6 && hunter().mode === 'offer', `they walk up to you (${d.toFixed(1)} m) and name a price`); go(0.5); p.x = e.group.position.x + 1.5; p.z = e.group.position.z; go(0.2); press('f'); ok(hunter().mode === 'paid' && con().purses === 2, 'paid with a purse, they go'); go(22, () => { hush(); return !!hunter(); }); ok(!hunter() && !e.dead, 'and they are gone'); go(2); ok(at() === 'marker3', 'the job moves on'); }
    ok(home('marker'), 'the dealer has her markers'); ok(!givers().find(q => q.id === 'fall').waits, 'two done, and the woman with the keys will hear it');
    // the ending
    ok(begin('fall'), 'she says it is enough'); { const g = givers().find(q => q.id === 'fall'); put(-176, -170); go(30, () => { hush(); return !hunter(); }); ok(hunter(), 'the one hunter the governor can still pay for has followed you'); const e = body(); if (e){ go(40, () => { hush(); return hunter() && hunter().mode === 'offer'; }); ok(hunter() && hunter().mode === 'fight' && !(e.patrol && !e.patrol.alert), 'unpaid, it is a fight'); GAME.damageEnemy(e, e.hp - e.maxHp * 0.4, V3(0, 0, 1), 0, true); go(0.3, () => { hush(); }); ok(hunter() && hunter().mode === 'mull', 'half way through it they think again'); go(8, () => { hush(); return hunter().mode === 'mull'; }); ok(hunter().mode === 'fight', 'and then they come on'); GAME.damageEnemy(e, 99999, V3(0, 0, 1), 6, true); go(4, () => { hush(); }); ok(at() === 'fall1', 'beaten, the way is clear'); } }
    spots('fall', 1); ok(at() === 'fall2', 'it is all in the inspector\'s crate');
    { put(6, 4); go(2, () => { hush(); }); ok(con().show > 0, 'the governor is speaking'); const t0 = con().show; put(-206, 206); go(3); ok(con().show - t0 < 1, 'nothing happens without you there'); put(6, 4); const shaft = player.group.parent.getObjectByName('kheldar-ship'); go(100, () => { hush(); return at() === 'fall2'; }); ok(at() === 'fall3' && con().show >= SHOW.end - 1, 'she is taken up in front of everybody'); ok(shaft.position.y > 262, 'and the ship is on her way'); }
    ok(home('fall'), 'the woman with the keys saw it from the roof'); let asked = false; for (let i = 0; i < 12 && !asked; i++){ await nap(400); go(0.5); asked = card(); } go(1); ok(asked, 'what to do with the other book is yours to say'); go(70);
    const look = () => ({ ship: player.group.parent.getObjectByName('kheldar-ship').visible, holo: player.group.parent.getObjectByName('kheldar-holo').visible, flood: player.group.parent.getObjectByName('kheldar-flood').visible });
    { const l = look(); ok(!l.ship && !l.holo && !l.flood && con().show == null, 'no ship, no governor over the market, no water in the low town'); }
    // …and still so when you come back
    GAME.zone.startZone('kheldar'); await nap(300); go(2); { const l = look(); ok(!l.ship && !l.holo && !l.flood && con().gone, 'and it is still so when you come back'); put(0, 60); go(6); ok(new Set(enemies.filter(e => e.beat != null).map(e => e.beat)).size <= 3, 'with fewer soldiers about'); }
    } catch (e){ ok(false, 'stopped: ' + e.message + ' · ' + JSON.stringify([quest(), now().con, now().watch.hot])); }
    return out; }, [hero, geo]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
