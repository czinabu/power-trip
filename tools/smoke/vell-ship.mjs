// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAKING THE GALLOWS, SMOKE TEST: boots the BUILT game onto Vell as each hero and plays its four quests (data/vell-quests.js):
//   · a pin only comes out while the chain is slack, and at the wrong time it rings and brings the guards;
//   · a lamp buoy comes along behind your boat, and stays by the gap when you bring it there;
//   · the storm glass is held back: no horn goes, the great wave comes, and four cutters are rolled by it;
//   · any two open the ending; she is steered off the wall and round to the gap, touching the rocks does not lose her, and the wave carries her over the bar;
//   · she lies in the Crown when you come back, solid, with her ladders and her people, and the light is lit;
//   · with the third job left undone the voyage is another one: the chain has to part, or there are no lamps, or the cutters come after her.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:vell-ship   (HEROES=jedi)
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

async function run(hero, first){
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
  const r = await page.evaluate(async ([hero, first, only]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, keys, speeder: { D, free, raid } } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    const do_ = w => only ? only === w : first || w === 'over' || w === 'after', keyd = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })), keyu = k => { document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('vell'); window.__hold(); await nap(400); let safe = true; const go = (s, each) => window.__run(s, i => { if (safe) player.hp = 100; return each ? each(i) : true; });
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    go(1);
    try {
    const T = GAME.vell, { FOLK, SIGHTS, MOORINGS, LADDERS, TOLL, CLOCK, HARBOUR, SLIP, BUOYS, HUSH, VOYAGE, dryY, seaY, callToll, pullAt } = T, now = GAME.zone.vellNow, S = T.shipNow, quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, at = () => quest() && quest().id + quest().i, says = () => { const e = document.getElementById('zoneqp'); return e.classList.contains('on') ? e.textContent : ''; };
    for (const w of T.stones) GAME.zone.note('stones', w.id); T.VELL_LIFE.threat = GAME.zone.zones ? {} : {}; const V = () => D.free, calmSea = () => callToll(TOLL.from + 1), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const put = (x, z, y = dryY(x, z) + 0.05) => { if (player.ride && player.ride.kind === 'bike') free.bring(x, z, 0); p.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3, away); };
    const away = () => { for (const e of enemies) if (e.beat != null || e.zr) e.group.position.set(-108, 18, 360); }, calm = (s, each) => go(s, i => { away(); return each ? each(i) : true; });
    const giver = id => givers().find(q => q.id === id), to = id => { calmSea(); const g = giver(id); put(g.x + 0.9, g.z + 0.9, (g.y || dryY(g.x, g.z)) + 0.1); calm(0.8); press('f'); calm(0.6); }, begin = id => { to(id); return !!quest() && quest().id === id; }, home = id => { to(id); return !!giver(id).done; };
    const sail = (x, z, yaw, v = 0) => { if (!player.ride){ V().x = p.x; V().z = p.z; V().y = p.y; free.on(); go(1, away); } Object.assign(V(), { x, z, yaw, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, y: seaY(x, z), vy: 0, fly: 0, tie: null, rollT: 0, rollCd: 0 }); G.yaw = yaw; };
    const ashore = () => { const m = MOORINGS[0]; if (player.ride){ sail(m.x, m.z + 1, m.yaw); calm(0.1); press('f'); calm(1.4); } }, choice = async key => { let b = null; for (let i = 0; i < 20 && !b; i++){ await nap(300); go(0.3); b = document.querySelector('.cc-opt[data-go="' + key + '"]'); } if (b){ b.click(); await nap(200); go(0.5); } return !!b; };
    const work = s => { put(s.x, s.z, s.y + 0.05); calm(12, () => now().watch.hot > 0); put(s.x, s.z, s.y + 0.05); keyd('f'); calm(s.time + 0.5); keyu('f'); calm(0.1); };
    // steer her: at each mark in turn, and then down the middle at the gap
    const steer = (each = () => true, line = VOYAGE.gates) => { let i = 0; return calm(150, k => { const v = S().V; if (!v || v.mode === 'done'){ keys.a = keys.d = keys.w = false; return false; } const g = line[i] || [240, v.z + 80]; if (Math.hypot(g[0] - v.x, g[1] - v.z) < (i < 2 ? 34 : 26)) i++; const a = wrap(Math.atan2(g[0] - v.x, g[1] - v.z) - v.yaw - v.turn * 1.6); keys.a = a > 0.03; keys.d = a < -0.03; keys.w = true; return each(v, k); }); };
    { const L = givers(); ok(L.length === 4 && L.find(q => q.id === 'over').waits && !now().men.some(m => ['tull', 'block', 'keeper', 'glass'].includes(m.id)), 'four people ask for something, and the pilot is waiting for two of the others'); }
    // 1: the chains
    if (do_('chains')){
      ok(begin('chains') && at() === 'chains0', 'the voice in Block B asks'); const [x, z] = SLIP.at[0], when = (f, s = 20) => calm(s, () => !f(pullAt(CLOCK.t)));
      put(x, z + 2, SLIP.y + 0.05); when(k => k > 0.3); ok(/WAIT/.test(says()), 'a tight chain says so'); press('f'); ok(S().pins[0] === 0, 'and gives you nothing'); when(k => k > 0.3); press('f'); go(1.5); ok(now().watch.hot > 0, 'ring it twice, and they come to look'); calm(60, () => now().watch.hot > 0);
      let n = 0; for (const [a, b] of SLIP.at){ put(a, b + 2, SLIP.y + 0.05); for (let i = 0; i < 3; i++){ when(k => k > 0); when(k => k < SLIP.slack - 0.12); ok(/KNOCK/.test(says()), 'slack, now'); press('f'); n++; } } ok(at() === 'chains1', `${n} pins, both sides`); ok(home('chains'), 'he heard it'); }
    // 2: the lamp buoys
    if (do_('lamps')){
      ok(begin('lamps') && at() === 'lamps0', 'the keeper of the light asks'); ashore(); put(...MOORINGS[0].stand);
      let cut = 0, slow = 0; for (const [i, a] of BUOYS.from.entries()){ const b = BUOYS.to[i]; calmSea(); sail(a[0] + 12, a[1] + 12, -2.3); calm(3, () => { V().vx = Math.sin(-2.3) * 5; V().vz = Math.cos(-2.3) * 5; return S().buoys[i].slot == null; }); if (S().buoys[i].slot !== 0){ ok(false, 'a rope on buoy ' + i); continue; }
        if (!i){ keys.w = true; calm(6); keys.w = false; slow = Math.hypot(V().vx, V().vz); const q = S().buoys[0]; ok(Math.hypot(q.x - V().x, q.z - V().z) < BUOYS.rope + 0.5 && slow > 8, `it comes along behind you, at ${f1(slow)} m a second`); }
        // (in hops across the map: the sailing itself is smoke:vell's)
        const via = i ? [b] : [[-20, 70], [110, 70], b]; for (let k = 1; k <= 90 && S().buoys[i].slot === 0; k++){ const s = [V().x, V().z]; if (via.length > 1 && Math.hypot(via[0][0] - s[0], via[0][1] - s[1]) < 4) via.shift(); const b = via[0], d = Math.hypot(b[0] - s[0], b[1] - s[1]), h = Math.min(9, d), yaw = Math.atan2(b[0] - s[0], b[1] - s[1]); calmSea(); sail(s[0] + Math.sin(yaw) * h, s[1] + Math.cos(yaw) * h, yaw); calm(0.1); } if (S().buoys[i].home == null) cut++; }
      ok(!cut && at() === 'lamps1', 'three lamps by the gap ' + JSON.stringify(S().buoys)); ashore(); ok(home('lamps'), 'he can see them from here'); }
    // 3: the glass
    if (do_('glass')){
      ok(begin('glass') && at() === 'glass0', 'the weather officer asks'); put(HUSH.at[0], HUSH.at[1] + 2.4, HUSH.y + 0.05); calm(0.3); ok(/TAKE HOLD/.test(says()), 'the globe is there to be held'); press('f'); calm(4); ok(S().hush.slot === 0 && S().hush.t > 3, 'and you have it'); press('f'); calm(2); ok(S().hush.slot == null && S().hush.p > 0.2, 'let go, and the storm creeps down it'); press('f'); calm(4); ok(S().hush.p === 0, 'and is turned back');
      const horns = now().tide.horns; calm(26, () => S().hush && S().hush.go == null); ok(S().cutters === 4 && now().toll < HUSH.at[1], 'four cutters out there, and he is on his way'); let hi = 0; calm(30, () => { hi = Math.max(hi, seaY(HUSH.cutters[0][0], HUSH.cutters[0][1])); return at() === 'glass0'; }); ok(at() === 'glass1' && now().tide.horns === horns, `no horn goes (${now().tide.horns - horns}, ${at()})`); ok(hi > 20, `he goes over them ${f1(hi - 10)} m high`); /* the small sea rides on him: 11 to 15 m */ ok(home('glass'), 'they can swim'); }
    // THE ENDING, with everything done
    const ready = () => { ok(begin('over') && at() === 'over0', 'the pilot has thought about it once a night'); for (const b of T.VELL_QUESTS.find(q => q.id === 'over').steps[0].at) work(b); ok(at() === 'over1', 'the bars are off'); calm(0.5); ok(S().crowd > 40, `${S().crowd} at her rails`); put(VOYAGE.wheelAt?.[0] ?? T.SHIP.helm[0], T.SHIP.helm[1] + 1.4, 26.05); calm(0.4); const w = says(); press('f'); calm(0.3); ok(/WHEEL/.test(w) && !!S().V, 'you take the wheel'); };
    const done = id => GAME.zone.note('quests', id);
    if (do_('over')){
      if (!giver('chains').done) done('chains'); if (!giver('lamps').done) done('lamps'); if (!giver('glass').done) done('glass'); calm(0.3); ok(!giver('over').waits, 'two of the three, and she will talk about the wheel'); ready();
      ok(HARBOUR.at === 'sea' && dryY(0, -40) < 0 && !enemies.some(e => e.beat != null && !e.dead) && player.ride && player.ride.kind === 'helm', 'she is away from the wall, with nobody of theirs in her');
      let hit = 0, top = 0, modes = new Set(), least = 99, still = true; const t0 = CLOCK.t; steer((v) => { hit = v.hits; top = Math.max(top, v.y); modes.add(v.mode); least = Math.min(least, p.y - v.y); still = still && Math.hypot(p.x - v.x, p.z - v.z) < 60; return true; }); calm(0.2);
      ok(['sail', 'wait', 'ride', 'in'].every(m => modes.has(m)) && !S().V, `off the wall, round to the gap and over the bar in ${f1(CLOCK.t - t0)} s, touching ${hit} times`); ok(top > 9 && still, `he lifts all of her ${f1(top)} m, and you stay at the wheel`); ok(HARBOUR.at === 'home' && at() === 'over2', 'she lies in the Crown');
      ok(!player.ride && dryY(p.x, p.z) > 20 && Math.abs(p.y - dryY(p.x, p.z)) < 0.6, `you are on her deck, ${f1(p.y)} up`); const said = new Set(); calm(24, () => { said.add(GAME.commsNow()); return true; }); ok(said.has('THE BREAKWATER') && said.has('A CUTTER'), 'and they write it down as lost'); { const h = home('over'), g = giver('over'); ok(h, `eleven hundred and four (${h ? '' : [f1(g.x), f1(g.y || 0), f1(g.z), f1(p.x), f1(p.y), f1(p.z), at(), says()]})`); } ok(await choice('tell'), 'and she is looking at you'); }
    // afterwards
    if (do_('after')){
      for (const q of givers()) if (!q.done) done(q.id); T.VELL_LIFE.threat = {}; GAME.zone.startZone('vell'); await nap(300); go(2); ok(HARBOUR.at === 'home' && givers().every(q => q.done), 'and she is still there when you come back'); const g = giver('over'); ok(Math.hypot(g.x - T.AFTER.stand.at[0], g.z - T.AFTER.stand.at[1]) < 1, 'the pilot is down on the beach');
      const l = LADDERS[0]; put(...l.foot, l.y0 + 0.05); calm(0.3); const w = says(); press('f'); calm(6, () => !!player.ride); calm(0.4); ok(Math.abs(p.y - l.y1) < 0.6, `her ladder goes up her side (${w}, ${f1(p.y)})`); const h = SIGHTS.find(s => s.id === 'helm'); put(...h.at, dryY(...h.at) + 0.1); calm(0.4); press('f'); calm(0.2); ok(now().found.includes('helm'), 'the wheel is still warm'); ok(S().crowd > 40, 'and there are people at her rails');
      { put(240, 184 - 100 + 60); let through = 0; for (const [dx, dz] of [[1, 0], [-1, 0]]){ p.set(240 + dx * 2, 21.05, 170); G.yaw = Math.atan2(dx, dz); keys.w = true; calm(2); keys.w = false; if (p.y < 20) through++; } ok(!through, 'she is solid to walk on'); } }
    // the other ways out: two jobs of the three, and the third one tells
    for (const skip of ['chains', 'lamps', 'glass']) if (do_('no-' + skip) && (first || only)){
      const M = GAME.PROFILE.zoneMemo('vell'), Q = M.quests ||= {}; delete Q.over; for (const id of ['chains', 'lamps', 'glass']) if (id === skip) delete Q[id]; else Q[id] = 1; GAME.zone.startZone('vell'); await nap(300); go(1); ok(HARBOUR.at === 'anchor' && begin('over'), 'without the ' + skip); for (const b of T.VELL_QUESTS.find(q => q.id === 'over').steps[0].at) work(b); put(T.SHIP.helm[0], T.SHIP.helm[1] + 1.4, 26.05); calm(0.4); press('f'); calm(0.3); const v = S();
      ok(v.V && (skip === 'chains' ? v.V.mode === 'strain' : v.V.mode === 'sail') && (skip === 'glass' ? v.cutters === 3 : v.cutters === 0), { chains: 'the last chain has to part', lamps: 'there is not a lamp out there', glass: 'three cutters come after her' }[skip]);
      if (skip === 'lamps'){ keys.w = true; let hits = 0; calm(24, () => { hits = S().V.hits; return !hits; }); calm(2); keys.w = false; ok(hits === 1 && S().V && S().V.mode === 'sail', 'straight into the wall, and she comes off it again'); keys.s = true; calm(8); keys.s = false; }
      steer(); calm(0.2); ok(HARBOUR.at === 'home' && at() === 'over2', 'and she is over the bar all the same'); GAME.zone.dropQuest && GAME.zone.dropQuest(); }
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, first, process.env.ONLY || (first ? '' : '')]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
