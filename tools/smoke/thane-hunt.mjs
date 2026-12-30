// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUNT ON THANE, SMOKE TEST — boots the BUILT game into the forest as each hero and plays its four quests (data/thane-quests.js):
//   · trappers are taken up off the ground from a bridge, never from the ground; their friends look for them, and the last one goes home;
//   · the one who looks up lets somebody still be, sees somebody who moves, and can be taken while he walks;
//   · four pins change nothing, the fifth lets all five beasts out on the camp; no pin can be pulled with trappers after you;
//   · a greathorn runs into the machine three times and it stops for good;
//   · any two open the ending; they leave, and it is still so when you come back.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:thane-hunt   (HEROES=jedi)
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
    GAME.zone.startZone('thane'); window.__hold(); await nap(400); const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; });
    const key = (t, k) => { document.dispatchEvent(new KeyboardEvent(t, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); if (t === 'keyup') window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); }, press = k => { key('keydown', k); go(0.05); key('keyup', k); go(0.05); }, holdF = s => { key('keydown', 'f'); go(s); key('keyup', 'f'); go(0.1); };
    const put = (x, z, y = 0) => { p.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.3); }; go(1);
    const T = GAME.thane, now = GAME.zone.thaneNow, H = () => now().hunt, quest = GAME.zone.zoneQuest, givers = GAME.zone.zoneGivers, TQ = T.THANE_QUESTS, at = () => quest() && quest().id + quest().i, says = () => document.getElementById('zoneqp').classList.contains('on') ? document.getElementById('zoneqp').textContent : '';
    for (const w of T.stones) GAME.zone.note('stones', w.id);
    try {
    const giver = id => givers().find(q => q.id === id), to = id => { const g = giver(id); put(g.x + 0.9, g.z + 0.9, (g.y || 0) + (g.y ? 0.1 : 0)); go(0.8); press('f'); go(0.6); };
    const begin = id => { to(id); return !!quest() && quest().id === id; }, home = id => { to(id); go(1); return giver(id).done; };
    const hush = () => { for (const e of enemies) if (e.beat != null && e.beat !== 99) e.group.position.set(-236, 0, 236); }, men = () => enemies.filter(e => e.beat != null && e.beat !== 99 && !e.dead && e.patrol && !e.patrol.alert);
    // onto a bridge slab nearest a round, by the point where the round goes under it
    const over = ([x, z]) => { let b = null, bd = 9; for (const l of T.bridgeLay) for (const s of l.slabs){ const d = Math.hypot(s[0] - x, s[2] - z); if (d < bd){ bd = d; b = s; } } return b; };
    const G0 = givers(); ok(G0.length === 4 && G0.find(q => q.id === 'worth').waits && G0.filter(q => q.y > 15).length === 4, 'four people up in the trees ask for something, and the last is waiting for two of the others');
    ok(T.SNARE.at.every(over), 'every place a round is said to go under a bridge, it does');
    // 1: the snares
    { put(...(s => [s[0], s[2], s[1] + 0.1])(over(T.SNARE.at[2]))); go(8); let saw = false; go(40, () => { saw = saw || /SNARE/.test(says()); return !saw; }); ok(!saw, 'nobody drops a snare until they have been asked to'); }
    ok(begin('snares') && at() === 'snares0', 'the woman who counts asks');
    { let took = 0, looked = false, ran = false, under = false; const spots = T.SNARE.at.slice(); for (let k = 0; k < 30 && at() === 'snares0'; k++){ const s = over(spots[k % spots.length]); put(s[0], s[2], s[1] + 0.1); const n = H().taken; for (let i = 0; i < 90 && H().taken === n && at() === 'snares0'; i++){ go(0.5, () => !/DROP THE SNARE/.test(says())); if (/DROP THE SNARE/.test(says())){ press('f'); go(0.3); } if (i > 24 && !men().length) break; }
        if (H().taken > n || at() !== 'snares0'){ took++; under = under || H().hung > 0; looked = looked || men().some(e => e.patrol.look); go(3.4, () => { ran = ran || enemies.some(e => e.quits); }); } }
      ok(at() === 'snares1' && took >= 4, `${took} trappers go up off the ground`); ok(under && looked && now().watch.hot === 0, 'the others look for them along the ground, and never up'); ok(ran, 'the last of a patrol goes home by himself'); }
    { const e = men()[0]; if (e){ const g = e.group; put(g.position.x - Math.sin(g.rotation.y) * 2, g.position.z - Math.cos(g.rotation.y) * 2); ok(!/SNARE/.test(says()), 'no snare from the ground'); } }
    // …and the one who looks up
    { const B = T.bridgeLay.find(b => b.a.id === 'v3' && b.b.id === 'ne1'), s = over([56, -68]) || B.slabs[B.slabs.length >> 1], on = () => { p.set(s[0], s[1] + 0.05, s[2]); player.vy = 0; }; put(s[0], s[2], s[1] + 0.1); go(40, () => { hush(); on(); return now().watch.hot > 0; }); hush(); go(4, () => { hush(); return H().lamp && H().lamp.nid == null; }); ok(H().lamp && H().lamp.nid != null, 'he comes out');
      const he = () => enemies.find(e => e.nid === H().lamp.nid), mode = m => go(30, () => { hush(); on(); const e = he(); if (e) e.group.position.x = Math.max(e.group.position.x, 52); return !H().lamp || H().lamp.mode !== m; });
      mode('up'); ok(H().lamp.mode === 'up', 'he stops and turns his lamp up'); go(1.8, () => { hush(); on(); }); ok(H().lamp.v < 0.05, `be still and he goes on (${H().lamp.v.toFixed(2)})`); mode('walk'); mode('up'); let k = 0; go(2.4, () => { k++; p.set(s[0] + (k % 20 < 10 ? k % 10 : 10 - k % 10) * 0.12, s[1] + 0.05, s[2]); player.vy = 0; return H().lamp.mode === 'up'; }); ok(now().watch.hot > 0, 'move and he has you');
      go(24, () => { on(); return now().watch.hot > 0; }); ok(now().watch.hot === 0, 'they lose you again, up there'); go(12, () => { hush(); on(); return H().lamp && H().lamp.nid == null; });
      let done = false; for (let i = 0; i < 160 && at() === 'snares1'; i++){ hush(); const e = he(); if (e && H().lamp.mode === 'walk'){ e.group.position.x = s[0]; e.group.position.z = s[2]; } on(); go(0.2); if (/DROP THE SNARE/.test(says())){ press('f'); go(0.4); } } done = at() === 'snares2'; ok(done, 'walking, he goes up like the rest'); }
    ok(home('snares'), 'she has her count');
    // 2: the cages
    ok(begin('cages'), 'the man who used to trap asks'); const S = k => TQ.find(q => q.id === 'cages').steps[k].at, pull = s => { put(s.x + 0.4, s.z + 0.5); hush(); go(0.3); holdF(s.time + 0.5); };
    { put(S(0)[0].x, S(0)[0].z); hush(); go(2, hush); ok(H().pens.length === 5 && !!H().pens[0], 'there is something in the cages'); for (const s of S(0)) pull(s); ok(at() === 'cages1' && !enemies.some(e => e.penned), 'four pins, and nothing has moved'); }
    { const f = enemies.length; pull(S(1)[0]); go(1.5); const beasts = enemies.filter(e => e.penned), foes = enemies.filter(e => e.zq === 'cages'); ok(at() === 'cages2' && beasts.length === 5 && foes.length >= 4, `the big one, and ${beasts.length} beasts are out among ${foes.length} trappers`); put(T.CAMP[0] + 12, T.CAMP[1] - 30); let hurt = false; go(80, () => { p.set(T.CAMP[0] + 12, 0, T.CAMP[1] - 30); player.vy = 0; hurt = hurt || foes.some(e => e.dead || e.hp < e.maxHp * 0.7); return at() === 'cages2'; }); ok(hurt && at() === 'cages3', 'they know who put them there, and the camp is theirs'); ok(!beasts.some(e => !e.dead && e.b && e.b.tgt && e.b.tgt.kind === 'hero'), 'and none of them so much as looks at you'); }
    ok(home('cages'), 'he counted them out');
    // 3: the machine
    ok(begin('feller'), 'the lookout asks'); { const [x, z] = T.RAM.stand; put(x, z); let hits = 0, side = 0; go(170, i => { for (const e of enemies) if (!e.t.beast && !e.dead) e.group.position.set(-236, 0, 236); const e = enemies.find(e => e.nid === H().horn), M = e && e.b, dodge = M && (M.do === 'charge' || (M.do === 'paw' && M.t < 0.2)); p.set(x, 0, z + (dodge ? (side = 5) : 0)); player.vy = 0; if (H().hits > hits) hits = H().hits; return at() === 'feller0'; }); ok(hits === 3 && at() === 'feller1', `the greathorn has hit the machine ${hits} times, and it has stopped`); }
    ok(home('feller'), 'it is quiet up there');
    // THE ENDING
    ok(!giver('worth').waits && begin('worth'), 'the ropemaker takes the horn down'); { const L = TQ.find(q => q.id === 'worth').steps[0].at; for (const s of L){ put(s.x + 0.3, s.z + 0.3, s.y ? s.y + 0.1 : 0); hush(); go(0.4); holdF(s.time + 0.5); go(0.4, hush); } go(4, hush); ok(at() === 'worth1' && H().seen > 2.5, 'three horns, and there are eyes round the camp'); }
    { put(T.CAMP[0], T.CAMP[1] - 14); const said = new Set(); go(100, () => { hush(); said.add(GAME.commsNow()); return at() === 'worth1'; }); ok(said.has(T.FOREMAN) && said.has(T.SURVEYOR) && at() === 'worth2', 'the foreman and the surveyor talk it over, and they go'); }
    ok(home('worth') && H().gone, 'the forest was not worth the men'); { let b = null; for (let i = 0; i < 20 && !b; i++){ await nap(300); go(0.3); b = document.querySelector('.cc-opt[data-go="cut"]'); } ok(!!b, 'and there is the one they left'); if (b){ b.click(); await nap(200); go(0.5); } }
    go(60, hush); GAME.zone.startZone('thane'); await nap(300); go(2); ok(H().gone && givers().every(q => q.done), 'and it is still so when you come back'); { let n = 0; for (const [x, z] of T.SNARE.at){ put(x, z + 30); go(3); n += men().filter(e => ![5, 7, 9, 14, 16].includes(e.beat)).length; } ok(n === 0, 'the rounds under the village are over'); }
    } catch (e){ ok(false, 'stopped: ' + (e.stack || e)); }
    return out; }, [hero, first]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
