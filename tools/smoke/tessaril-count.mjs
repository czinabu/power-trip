// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE COUNT ON TESSARIL, SMOKE TEST — boots the BUILT game into the prison as each hero and plays its four quests (data/tessaril-quests.js):
//   · a horn goes by itself, and every lamp waits for its turn;
//   · a full bowl answers and one that is still filling does not; whoever you let out walks behind you, and nobody is led to the pump house with guards after you;
//   · the lamp goes where you look: hold it still, or let it fall on somebody, and it is a strike, and three of them bring the guards up;
//   · three orders are pinned up, and the guards who read them get up and go;
//   · any two open the ending; everybody is up the ramps before the horn, the empty prison answers in full, and it is still so when you come back;
//   · a bowl that comes too late does not lose anything.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:tessaril-count   (HEROES=jedi)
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
  const r = await page.evaluate(async ([hero, first]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position;
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('tessaril'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; });
    const key = (t, k) => { document.dispatchEvent(new KeyboardEvent(t, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); if (t === 'keyup') window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); }, press = k => { key('keydown', k); go(0.05); key('keyup', k); go(0.05); }, holdF = s => { key('keydown', 'f'); go(s); key('keyup', 'f'); go(0.1); };
    const put = (x, z, y = GAME.tessaril.landY(x, z)) => { p.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3); }; go(1);
    const T = GAME.tessaril, now = GAME.zone.tessarilNow, H = () => now().count, quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, TQ = T.TESSARIL_QUESTS, at = () => quest() && quest().id + quest().i, says = () => document.getElementById('zoneqp').classList.contains('on') ? document.getElementById('zoneqp').textContent : '', wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    for (const w of T.stones) GAME.zone.note('stones', w.id); for (const id of ['yard', 'upper', 'water', 'deep', 'dock', 'landing', 'fallen', 'pumps', 'pens', 'waiting', 'rim']) GAME.zone.note('seen', id);
    try {
    const giver = id => givers().find(q => q.id === id), to = id => { const g = giver(id); put(g.x + 0.9, g.z + 0.9, g.y ? g.y + 0.1 : undefined); go(0.8); press('f'); go(0.6); };
    const hush = () => { for (const e of enemies) if (e.beat != null) e.group.position.set(-236, 28, 236); }, calm = (s, each) => go(s, i => { hush(); return each ? each(i) : true; }), begin = id => { to(id); return !!quest() && quest().id === id; }, home = id => { calm(20, () => now().watch.hot > 0); to(id); go(1); return giver(id).done; };
    const work = (s, turn = false) => { put(s.x, s.z); calm(14, () => now().watch.hot > 0); put(s.x, s.z); hush(); go(0.2, hush); key('keydown', 'f'); calm(s.time + 0.5); key('keyup', 'f'); go(0.1, hush); };
    { const G0 = givers(); ok(G0.length === 4 && G0.find(q => q.id === 'full').waits, 'four people ask for something, and the last is waiting for two of the others'); }
    ok(T.cellLay.length === 7 && new Set(T.cellLay.map(c => c.n)).size === 7 && T.cellLay[6].n === 40 && T.cellLay.every(c => Math.abs(T.landY(...c.spot) - c.low) < 0.1), 'seven doors with a number on them, and ground in front of each');
    // the horn, whoever is or is not there
    { put(20, 200); T.setCount(119); calm(1.5); ok(H().c < 1, 'the horn goes by itself'); calm(30); put(...T.cellLay[1].spot); ok(!/OPEN/.test(says()), 'nobody opens a cell until they have been asked to'); }
    // 1: the bowls
    T.lampOut(true); ok(begin('bowls') && at() === 'bowls0', 'the cook asks'); work(TQ.find(q => q.id === 'bowls').steps[0].at[0]); ok(at() === 'bowls1', 'a stack of bowls');
    { const c = i => T.cellLay[i], open = i => { put(...c(i).spot); hush(); go(0.3, hush); const s = says(); press('f'); go(0.2, hush); return s; };
      T.setCount(3); put(...c(0).spot); hush(); go(0.2, hush); ok(/WAIT FOR HIM/.test(says()), 'nobody is taken out in the middle of a count');
      T.setCount(43); const s = open(0); ok(/MAY NOT FILL/.test(s) && H().cells[0] === 1, 'you are told when a bowl may not fill in time'); go(14, () => { hush(); return now().watch.hot === 0; }); ok(now().watch.hot > 0 && H().cells[0] === 1, 'one that is still filling does not answer, and they come and look');
      put(20, 214); calm(60, () => now().watch.hot > 0); ok(now().watch.hot === 0, 'they give up');
      T.setCount(12); for (let i = 1; i < 6; i++) open(i); ok(H().line.length === 6 && H().cells.slice(0, 6).every(Boolean), 'six are out'); { const [x, z] = [160, 60]; put(x, z); let i = 0; calm(6, () => { p.set(x, T.landY(x, z - i * 0.13), z - i * 0.13); player.vy = 0; i++; }); const L = H().line.map(m => Math.hypot(m.x - p.x, m.z - p.z)); ok(Math.max(...L) < 14 && Math.min(...L) > 1 && L.every((d, i) => !i || d > L[i - 1]), `they walk in a line behind you (${L.map(d => d.toFixed(1)).join(', ')})`); }
      calm(70, () => at() === 'bowls1'); ok(at() === 'bowls2' && now().watch.hot === 0, 'the horn goes, and six bowls answer'); }
    { const m = T.HIDE.at; put(m[0], m[1]); calm(1); ok(at() === 'bowls3' && !H().line.length, 'they are behind the pump house'); ok(home('bowls'), 'the cook is short of six bowls'); }
    // 2: the lamp
    T.lampOut(false); { let t = 0; const up = () => { p.set(T.CRANK.at[0], T.CRANK.y + 0.05, T.CRANK.at[1]); player.vy = 0; }, runs = () => (H().runs || []).filter(r => r.at && !r.end), aim = (s, how, each) => go(s, i => { t += 1 / 30; hush(); up(); G.yaw = how(); return each ? each(i) : true; }), sway = a => () => a + Math.sin(t * 0.9) * 0.4;
      const fair = () => { const A = runs().map(r => Math.atan2(r.at[0], r.at[1])).sort((a, b) => a - b); if (!A.length) return Math.sin(t); let best = -1, mid = 0; A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + Math.PI * 2; if (b - a > best){ best = b - a; mid = (a + b) / 2; } }); return wrap(mid + Math.sin(t * 0.9) * Math.min(0.5, best * 0.25)); };
      ok(begin('crank'), 'the lamp keeper asks'); up(); go(0.4); ok(/TAKE THE CRANK/.test(says()), 'there is a crank'); press('f'); go(0.3); ok(H().crank && H().crank.slot === 0, 'and you have it');
      aim(5, sway(2)); ok(Math.abs(wrap(now().lamp.a - 2)) < 0.7, 'the lamp looks where you look'); const s0 = H().crank.strikes; aim(9, () => 2); ok(H().crank.strikes > s0 || H().crank.slot == null, 'it may not stop');
      if (H().crank.slot == null){ aim(30, () => 2, () => now().watch.hot > 0); up(); go(0.3); press('f'); } let hit = false, back = false; aim(60, () => { const r = runs().find(r => r.mode === 'run') || runs()[0]; return r ? Math.atan2(r.at[0], r.at[1]) + Math.sin(t * 3) * 0.05 : 0; }, () => { hit = hit || (H().runs || []).some(r => r.lit > 0); back = back || (H().runs || []).some(r => r.mode === 'back'); return !back; }); ok(hit && back, 'let it fall on them and they go back behind something');
      let n = 0, hot = 0; while (at() === 'crank0' && n++ < 60){ if (H().crank.slot == null){ aim(40, fair, () => now().watch.hot > 0); hot++; up(); go(0.3, hush); if (/TAKE THE CRANK/.test(says())) press('f'); } aim(4, fair, () => at() === 'crank0' && H().crank.slot != null); } ok(at() === 'crank1', `all three lots get away (${n * 4} s)`); go(3); ok(now().lamp.a != null && home('crank'), 'he will go on practising'); }
    // 3: the orders
    T.lampOut(true); ok(begin('orders'), 'the man who is not missing asks'); { const S = TQ.find(q => q.id === 'orders').steps; work(S[0].at[0]); ok(at() === 'orders1', 'the Warden\'s stamp'); for (const b of S[1].at.slice(1)) work(b); const b = S[1].at[0]; let g = 0; put(b.x, b.z); calm(1); key('keydown', 'f'); go(b.time + 0.4, () => { hush(); g = Math.max(g, H().gang); }); key('keyup', 'f'); ok(at() === 'orders2', 'three boards'); go(6, () => { hush(); g = Math.max(g, H().gang); }); ok(g > 0, `they read it and go (${g} on their way)`); ok(home('orders'), 'he could be a Warden, he thinks');
      let left = 0; for (const [x, z] of [[158, -30], [158, 110], [114, 30], [72, -26]]){ put(x, z); go(5); const own = new Set(T.BOARDS.flatMap(b => b.beats)); left += enemies.filter(e => own.has(e.beat) && !e.quits).length; } ok(left === 0, 'nobody walks those rounds any more'); go(30, () => { p.set(20, T.landY(20, 214), 214); hush(); }); }
    // THE ENDING
    const night = () => { ok(begin('full'), 'the boatman has nine boats'); for (const b of TQ.find(q => q.id === 'full').steps[0].at) work(b); return at() === 'full1'; };
    { ok(!giver('full').waits && night(), 'three bars, and every door is open'); let most = 0, far = 0; calm(20, () => { most = Math.max(most, H().folk); }); ok(H().roads.length === T.NIGHT.from.length && most > 120, `they are coming out (${most})`); ok(H().roads.every(l => (T.NIGHT.horn + T.NIGHT.ease - 5) * T.NIGHT.speed > l * 0.6), 'and the roads out are short enough'); ok(Math.abs(wrap(now().lamp.a - T.NIGHT.sea)) < 0.2, 'the lamp is looking at the sea');
      const c = T.cellLay[6]; put(...c.spot); calm(0.3); ok(/LAST BOWL/.test(says()), 'cell forty'); press('f'); const said = new Set(); calm(110, () => { said.add(GAME.commsNow()); return at() === 'full1'; }); ok(at() === 'full2' && H().gone && said.has(T.DROID), 'the horn goes, and the roll is two thousand and eleven'); }
    ok(home('full'), 'he counted them on'); { let b = null; for (let i = 0; i < 20 && !b; i++){ await nap(300); go(0.3); b = document.querySelector('.cc-opt[data-go="names"]'); } ok(!!b, 'and there are forty doors nobody will come out of'); if (b){ b.click(); await nap(200); go(0.5); } }
    calm(60); GAME.zone.startZone('tessaril'); await nap(300); T.lampOut(true); go(2); ok(H().gone && givers().every(q => q.done) && !H().night, 'and it is still so when you come back'); { put(-14, 98); go(3); let yard = 0; GAME.shared.arenaGroup.traverse(o => { if (o.name === 'tessaril-people') yard = o.children.filter(c => c.visible && c.isGroup && c.userData.crowd).length; }); T.setCount(119.5); calm(14); ok(H().c < 14 && now().watch.hot === 0, 'the horn still goes, and everybody answers'); }
    if (first){ // late, on a second save: nothing is lost
      delete GAME.PROFILE.zoneMemo('tessaril').quests.full; GAME.zone.startZone('tessaril'); await nap(300); T.lampOut(true); go(1); { ok(!giver('full').done, 'once more, and slower'); night(); put(20, 214); calm(100, () => H().night && H().night.over == null); calm(3); ok(at() === 'full1' && !H().gone, 'the horn goes, and cell forty does not answer'); put(...T.cellLay[6].spot); calm(0.3); press('f'); calm(40, () => at() === 'full1'); ok(at() === 'full2', 'it answers late, and that is permitted'); } }
    } catch (e){ ok(false, 'stopped: ' + (e.stack || e)); }
    return out; }, [hero, first]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
