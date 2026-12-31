// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER OWN WEIGHT, SMOKE TEST: boots the BUILT game onto Vorran as each hero and plays its four quests (data/vorran-quests.js):
//   · a cut gets hot: left on it goes white, she screams and that deck comes; lifted off in time nobody hears;
//   · a load's pin only comes out once it is high; the plate goes down and takes whoever is under it, and the hook takes you on up to her deck;
//   · the salt goes in while a ladle's lid is up, and not while it is down;
//   · any two open the ending; three bells clear her, the last cuts let go of her, and the front of her goes down the slip and into the sea,
//     with nobody but the wardens on it, wherever you were standing;
//   · she lies in the sea when you come back; what is left is solid, stops at the torn edge, and has people in it;
//   · with one job left undone the end is another one: more cuts, wardens at your back, or a cut that gets hot.
// The first hero plays all of it, the others the ending with something else left undone. Runs on a held clock with nothing drawn.   npm run build && npm run smoke:vorran-ship   (HEROES=jedi, ONLY=seams,loads,salt,weigh,after,no-loads)
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

async function run(hero, skip){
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
  const r = await page.evaluate(async ([hero, skip, only]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, keys} = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    const do_ = w => only ? only.split(',').includes(w) : w === 'no-' + skip || !w.startsWith('no-') && (skip === 'loads' || w === 'weigh' || w === 'after'), keyd = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })), keyu = k => { document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('vorran'); window.__hold(); await nap(400); let safe = true; const go = (s, each) => window.__run(s, i => { if (safe) player.hp = 100; return each ? each(i) : true; });
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    go(1);
    try {
    const T = GAME.vorran, { CRANES, CUT, DECK, HER, CUTTING, DROP, LADLES, SEAMS, WEIGH, CLOCK, liftAt, lidAt, stones } = T, now = GAME.zone.vorranNow, S = () => now().launch, quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, at = () => quest() && quest().id + quest().i, says = () => { const e = document.getElementById('zoneqp'); return e.classList.contains('on') ? e.textContent : ''; };
    for (const w of stones) GAME.zone.note('stones', w.id); const wardens = () => enemies.filter(e => e.post && !e.dead);
    const put = (x, z, y = 0) => { p.set(x, y + 0.05, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3, away); }, away = () => { for (const e of enemies) if (!e.over && !e.keepHere) e.group.position.set(-230, 0, 230); }, calm = (s, each) => go(s, i => { away(); return each ? each(i) : true; });
    const giver = id => givers().find(q => q.id === id), to = id => { const g = giver(id); put(g.x + 0.9, g.z + 0.9, g.y || 0); calm(0.8); press('f'); calm(0.6); }, begin = id => { to(id); return !!quest() && quest().id === id; }, home = id => { to(id); return !!giver(id).done; }, done = id => GAME.zone.note('quests', id);
    const choice = async key => { let b = null; for (let i = 0; i < 20 && !b; i++){ await nap(300); go(0.3); b = document.querySelector('.cc-opt[data-go="' + key + '"]'); } if (b){ b.click(); await nap(200); go(0.5); } return !!b; }, work = s => { put(s.x, s.z, s.y || 0); keyd('f'); calm(s.time + 0.5); keyu('f'); calm(0.1); };
    // a cut done as you should: off again before it is white, and on again when it is cool
    const cut = c => { put(c.x, c.z + 1, c.y); let lifts = 0; const i = S().cuts.findIndex(q => q.x === c.x && q.y === c.y), me = () => S().cuts[i] || { p: 1 }; for (let k = 0; k < 12 && me().p < 1; k++){ calm(4, () => me().heat > 0.05); press('f'); calm(12, () => me().p < 1 && me().slot === 0 && me().heat < 0.85); if (me().p < 1 && me().slot === 0){ press('f'); lifts++; } } calm(0.2); return lifts; };
    { const L = givers(); ok(L.length === 4 && L.find(q => q.id === 'weigh').waits && !now().men.some(m => ['brack', 'rider', 'cutter', 'tally'].includes(m.id)), 'four people ask for something, and the tally clerk is waiting for two of the others'); }
    if (do_('seams')){
      ok(begin('seams') && at() === 'seams0', 'the forewoman asks'); const c = SEAMS[1]; put(c.x, c.z + 1, c.y); calm(0.3); ok(/CUT THE SEAM/.test(says()), 'a chalk mark on the gun deck'); press('f'); let hot = 0; calm(8, () => { hot = Math.max(hot, S().cuts[1].heat); return S().cuts[1].slot === 0; });
      ok(hot >= 0.99 && S().cuts[1].p < 1 && S().cuts[1].slot == null, `left on, it goes white and stops at ${f1(S().cuts[1].p * 100)}%`); calm(0.4); ok(wardens().length > 0, `and that deck comes: ${wardens().length}`);
      put(c.x, c.z + 1, c.y); calm(3); press('f'); calm(0.5); const on = S().cuts[1].slot; put(c.x, c.z + 9, c.y); ok(on === 0 && S().cuts[1].slot == null, 'walk away from it, and it stops'); let lifts = 0; for (const s of SEAMS) lifts += cut(s); ok(at() === 'seams1' && lifts >= 4, `four seams, lifted off ${lifts} times`); ok(home('seams'), 'she is told'); }
    if (do_('loads')){
      ok(begin('loads') && at() === 'loads0', 'the plate rider asks'); const l = [], early = []; let under = 0;
      for (const c of CRANES){ calm(40, () => { const o = liftAt(c, CLOCK.t); return !(o.k === 0 && o.left > 1.6 && o.left < 4); }); const o = liftAt(c, CLOCK.t); p.set(o.x, o.y + 0.4, o.z); player.vy = 0; go(0.2, away); let foe = null; if (c === CRANES[0]){ foe = GAME.spawnEnemy && GAME.spawnEnemy('grunt', p.clone()); if (foe) foe.keepHere = true; }
        calm(12, () => { const q = liftAt(c, CLOCK.t); return q.k < 0.12 || q.y < 8; }); if (/KNOCK/.test(says())) early.push(c.id); calm(16, () => !/KNOCK/.test(says())); const y = p.y; if (foe) foe.group.position.set(p.x + 1, 0, p.z); press('f'); const hung = player.ride && player.ride.kind; go(3, () => { away(); if (foe && !foe.dead) foe.group.position.set(liftAt(c, CLOCK.t).x, 0, foe.group.position.z); return true; }); if (foe && foe.dead) under++;
        calm(16, () => !!player.ride); calm(0.5); l.push([c.id, f1(y), hung, f1(p.y), !!S().loads[c.id]]); }
      ok(!early.length && l.every(q => q[2] === 'winch' && q[4] && +q[1] > DROP.low - 1 && +q[3] > 36), `three plates down, and up you go on the hook ${JSON.stringify(l)} ${early}`); ok(at() === 'loads1', 'three accidents'); ok(home('loads'), 'the plate rider is told'); }
    if (do_('salt')){
      ok(begin('salt') && at() === 'salt0', 'the cutter asks'); for (const [x, z] of T.VORRAN_QUESTS.find(q => q.id === 'salt').steps[0].at){ put(x, z + 1); calm(0.3); press('f'); calm(0.4); } ok(at() === 'salt1', 'three sacks');
      let shut = 0; for (const [i, [x, z]] of LADLES.at.entries()){ const s = [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([a, b]) => [x + a * 3.2, z + b * 3.2]); for (const [a, b] of s){ put(a, b); calm(0.2); if (/LID|TIP/.test(says())) break; } calm(14, () => lidAt(i, CLOCK.t) > 0); if (/WAIT/.test(says())){ press('f'); if (!S().salt[i]) shut++; } calm(14, () => lidAt(i, CLOCK.t) < 0.9); press('f'); calm(0.2); } ok(shut === 3 && at() === 'salt2', `with the lid down it does not go in, with the lid up it does (${shut}, ${at()})`); ok(home('salt'), 'the cutter is told'); }
    // THE ENDING, wherever you are standing when she goes
    const bells = () => { ok(begin('weigh') && at() === 'weigh0', 'the tally clerk has a line to write'); for (const b of T.VORRAN_QUESTS.find(q => q.id === 'weigh').steps[0].at) work(b); ok(at() === 'weigh1', 'three bells, and everybody is off her'); };
    const fall = (where) => { calm(6, () => S().W.mode !== 'let'); if (where) put(...where); let low = 99, far = 0, stills = 0, hurt = false; safe = false; player.hp = 100; go(5, () => S().at === 'whole'); go(26, () => { const m = S().bow, w = S().W; if (m){ low = Math.min(low, m[13]); far = Math.max(far, -m[14]); } if (w && w.mode === 'part' && player.ride && player.ride.kind === 'stand') stills++; hurt = hurt || player.hp < 99; return S().at === 'going'; }); safe = true; go(0.5); return { stills, hurt, far }; };
    const mine = [T.VORRAN_LIFE];
    if (do_('weigh')){
      for (const id of ['seams', 'loads', 'salt']) if (!giver(id).done) done(id); calm(0.3); ok(!giver('weigh').waits, 'two of the three, and the book is open'); bells(); const pin = WEIGH.pins[0]; put(pin.x, pin.z + 1, pin.y); calm(0.5); ok(S().cuts.length === 1 && S().W.up, 'one cut left of the seams'); press('f'); calm(8, () => S().cuts[0].p < 1); ok(S().cuts[0].heat < 0.05, 'and the steel cuts like bread');
      const r = fall([5, -90, DECK.t.y]); ok(HER.at === 'gone' && r.far > 150 && r.stills > 300, `she goes ${f1(r.far)} m by herself, and you stand and look (${r.stills})`); ok(!r.hurt, 'and nobody can touch you while you do'); ok(p.z > CUT && Math.abs(p.y - DECK.t.y) < 0.5 && !player.ride && !document.body.classList.contains('wide-shot'), `on the right side of the line ${[p.x, p.y, p.z].map(f1)}`); ok(!wardens().some(e => e.group.position.y > 20), 'none of theirs is left up there');
      const said = new Set(); calm(42, () => { said.add(GAME.commsNow()); return true; }); ok(said.has(T.ADMIRAL) && said.has(T.ASSAYER), 'an admiral asks who chose the steel'); to('weigh'); ok(await choice('spill'), 'whose name is in the book'); calm(0.5); ok(giver('weigh').done, 'and it is written down'); }
    if (do_('after')){
      for (const q of givers()) if (!q.done) done(q.id); GAME.zone.startZone('vorran'); await nap(300); go(2); ok(HER.at === 'gone' && S().bow[14] < -150, 'she is still in the sea when you come back'); const l = []; for (const d of ['a', 'b', 'c', 't']){ const y = DECK[d].y, x = d === 'a' ? 12 : 9; p.set(x, y + 0.05, CUT + 5); player.vy = 0; G.yaw = Math.PI; go(0.3, away); const stood = Math.abs(p.y - y) < 0.4; if (!stood) l.push(d + ' ' + f1(p.y)); p.set(x, y + 0.05, CUT - 8); player.vy = 0; go(0.6, away); if (p.y > y - 0.5) l.push(d + ' is still there past the edge'); } ok(!l.length, 'her decks hold you as far as the edge, and not past it ' + l);
      put(...DECK.t.z0 ? [9, CUT + 12] : [9, -20], DECK.t.y); const c = T.cages(); const bad = []; for (const g of c){ put(...g.foot, g.y0); calm(0.3); press('f'); calm(30, () => !!player.ride); calm(0.3); if (Math.abs(p.y - g.y1) > 0.5) bad.push(g.to + ' ' + f1(p.y) + ' not ' + g.y1); } ok(!bad.length, `${c.length} cages still go up ` + bad); let f = 0; for (const s of now().sights || []){ put(...s.at, s.y || 0); calm(0.4); press('f'); calm(0.2); } f = now().found.length; ok(f >= 7, `${f} places are still worth finding`); calm(3); ok(!wardens().some(e => e.group.position.y > 20), 'and nobody guards her'); }
    for (const no of ['seams', 'loads', 'salt']) if (do_('no-' + no)){
      const Q = GAME.PROFILE.zoneMemo('vorran').quests ||= {}; delete Q.weigh; for (const id of ['seams', 'loads', 'salt']) if (id === no) delete Q[id]; else Q[id] = 1; GAME.zone.startZone('vorran'); await nap(300); go(1); ok(HER.at === 'whole', 'without the ' + no); bells(); put(WEIGH.pins[0].x, WEIGH.pins[0].z + 1, DECK.t.y); let most = 0; calm(3, () => { most = Math.max(most, wardens().length); return true; });
      ok(no === 'seams' ? S().cuts.length === 3 : S().cuts.length === 1, `${S().cuts.length} cuts to make`); ok(no === 'loads' ? S().W.wave > 0 && most > 0 : S().W.wave === 0, no === 'loads' ? `and ${most} wardens come up after you` : 'with nobody coming up after you'); let lifts = 0; for (const c of WEIGH.pins.slice(0, S().cuts.length)) lifts += cut(c); ok(no === 'salt' ? lifts > 0 : !lifts, no === 'salt' ? 'good steel gets hot' : 'bad steel does not');
      const w = { seams: [0, -100, 0], loads: [-20, -60, DECK.c.y], salt: [4, 100, 0] }[no], r = fall(w); ok(HER.at === 'gone' && r.stills > 200 && !r.hurt && !(Math.abs(p.x) < 40 && p.z < CUT), `seen from ${w}: safe at ${[p.x, p.y, p.z].map(f1)}`); GAME.zone.dropQuest && GAME.zone.dropQuest(); }
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, skip, process.env.ONLY || '']);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper,six').split(',').entries()) await run(h[1], ['loads', 'seams', 'salt', 'none'][h[0] % 4]);
await browser.close(); process.exit(failed ? 1 : 0);
