// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GARRISON TURNS, SMOKE TEST — boots the BUILT game on Kesh as each hero (data/kesh-quests.js, game/kesh-turn.js, game/kesh-night.js):
//   · a beaten clone kneels unless an officer is near, is told it is over, and walks home; struck down on his knees, he is dead;
//   · the cook's, the sleepless man's and the lookout's quests go through to their ends, and any two open the last;
//   · the muster empties the fires, the column and the gunships go, three bands come to the pass, and Kesh is changed for good.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:kesh-turn   (HEROES=jedi)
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
    GAME.zone.startZone('kesh'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = Math.max(player.hp, 90); return each && each(i); }),   // (a hero who stands still in a fight falls, and wakes at the camp)
       V = () => D.free;
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    const riders = () => enemies.filter(e => e.raid && !e.dead), kill = l => { for (const e of l.slice()) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); go(1.6); };
    const quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, put = (x, z) => { p.set(x, 0, z); player.vel.set(0, 0, 0); go(0.3); };
    go(1);
    raid.calm = () => {}; const seen = GAME.zone.keshNow, cam = GAME.camera.position, giver = id => givers().find(g => g.id === id), at = () => quest() && quest().id + quest().i;
    const hit = e => GAME.damageEnemy(e, e.hp + 5, cam.clone().set(0, 0, 1), 4, false), live = () => enemies.filter(e => e.zq && !e.dead);
    const talk = id => { const g = giver(id); put(g.x + 1.2, g.z + 1.2); go(1); press('f'); go(0.5); };
    const work = (x, z, s) => { put(x, z); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', bubbles: true })); go(s); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'f', code: 'KeyF', bubbles: true })); go(0.3); };
    const tell = e => { p.x = e.group.position.x + 1; p.z = e.group.position.z + 1; go(0.1); press('f'); go(0.2); };
    // every one of them beaten: told if he kneels (a patrol's officer who wanders by would keep them all on their feet)
    const fight = (stop = () => !live().length) => { let k = 0; for (let r = 0; r < 60 && !stop(); r++){ for (const o of enemies) if (!o.zq && !o.dead && (o.t.officer || o.wayLead)) GAME.damageEnemy(o, 99999, cam.clone().set(0, 0, 1), 6, true); for (const e of live()) if (e.state !== 'yield') hit(e); go(0.3); for (const e of live()) if (e.state === 'yield'){ k++; tell(e); } } return k; };
    const take = (x, z) => { put(x, z); press('f'); go(0.4); }, marks = () => GAME.zone.zoneQuestMarks().filter(m => m.kind === 'obj');
    talk('quiet'); ok(!quest() && GAME.commsNow() === 'A MAN STILL WAITING', 'the last quest waits for two others');
    // the cook
    talk('friend'); put(-160, 120); go(2); ok(live().length === 4, `the cook's squad: ${live().length}`);
    const n = fight(); ok(n >= 4 && at() === 'friend1', `${n} knelt and were told`); go(2.5); ok(seen().home.length > 0, `${seen().home.length} walk home`); talk('friend'); ok(!quest() && giver('friend').done, 'the cook is thanked');
    talk('quiet'); ok(!quest(), 'one is not enough');
    // the sixty-one: an officer keeps them at it until he falls
    talk('names'); put(150, -98); go(2); const o = live().find(e => e.t.officer), m = live().find(e => !e.t.officer && Math.hypot(e.group.position.x - o.group.position.x, e.group.position.z - o.group.position.z) < 20); hit(m); go(0.1); ok(m.state !== 'yield', 'nobody kneels with an officer by');
    fight(); ok(at() === 'names1', 'the stockade is clear'); for (let i = 0; i < 4 && /names[12]/.test(at()); i++){ const l = marks()[0]; take(l.x, l.z); } ok(at() === 'names3', 'the log, and the names'); talk('names'); ok(!quest(), 'the names are read out');
    // the voice
    talk('voice'); put(-140, -92); go(2); fight(); ok(at() === 'voice1', 'the captain is stopped'); for (let i = 0; i < 3; i++){ const l = marks()[0]; take(l.x, l.z); } ok(at() === 'voice2', 'three cells'); { const l = marks()[0]; work(l.x + 1, l.z + 1, 4); } ok(at() === 'voice3', 'the relay is burned'); talk('voice'); ok(!quest(), 'the spire is quiet');
    // the night they walk out
    talk('quiet'); ok(at() === 'quiet0', 'the last begins'); work(-13, 7, 3.2); ok(at() === 'quiet1' && seen().night.on, 'the muster sounds');
    put(2, 40); go(34); let N = seen().night; ok(N.risen > 16 && N.helmets, `${N.risen} on the road, a helmet at every seat`); let ships = N.ships; go(14, () => { ships = Math.max(ships, seen().night.ships); }); ok(ships > 0, 'gunships go over');
    put(-4, 116); let bands = 0, was = 0; for (let i = 0; i < 90 && at() === 'quiet1'; i++){ go(0.6); const l = live().length; if (l && !was) bands++; was = l; if (l) fight(() => live().length < 2 || at() !== 'quiet1'); was = live().length > 1 ? 1 : 0; for (const e of live()) hit(e); }
    ok(at() === 'quiet2' && bands >= 3, `${bands} bands came, and the pass is held (${at()})`); talk('quiet'); ok(giver('quiet').done && seen().gone, 'they are gone');
    for (let i = 0; i < 40 && !document.querySelector('.cc-opt'); i++){ go(0.2); await nap(60); } const opt = [...document.querySelectorAll('.cc-opt')].find(b => b.offsetParent); ok(opt, 'who answers the radio is asked'); if (opt) opt.click(); await nap(300); go(1);
    GAME.zone.startZone('kesh'); await nap(200); go(2); put(0, 30); go(3); N = seen(); ok(N.gone && N.night.helmets && !N.night.on && N.men.length === 2, `on a later visit: the fires, the helmets, and ${N.men.length} who stayed`);
    // one struck down on his knees is dead, and nobody walks home
    put(-150, 56); let t = 0; go(80, () => { t++; return !enemies.some(e => e.zr && !e.dead); }); const z = enemies.find(e => e.zr && !e.dead); ok(z, 'a few still walk the canyons'); if (z){ go(3); hit(z); go(0.2); ok(z.state === 'yield', 'he kneels'); hit(z); go(0.2); ok(z.dead && !z.spared, 'and struck down, he is dead'); }
    return out; }, hero);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')) await run(h);
await browser.close(); process.exit(failed ? 1 : 0);
