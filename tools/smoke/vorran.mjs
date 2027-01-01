// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SHIPYARD OF VORRAN, SMOKE TEST — boots the BUILT game into the yard as each hero (data/zone-vorran.js):
//   · every crane and the winch: stand on the load, it takes you up, you walk off onto her, and it takes you down again; the cages both ways;
//   · every stair and every doorway is walked both ways, and everything on every deck, and on the ground, can be reached on foot;
//   · a post of wardens sees you or is hit, and only that post knows; knocked down they stay on their deck, over the edge they are gone;
//   · nobody on the ground is sent after somebody up there; they talk, and every place is found.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:vorran   (HEROES=jedi)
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
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, solids } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('vorran'); window.__hold(); await nap(400); let safe = true; const go = (s, each) => window.__run(s, i => { if (safe) player.hp = 100; return each ? each(i) : true; });
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); };
    try {
    const T = GAME.vorran, { FOLK, SIGHTS, LIFTS, WINCH, LIFT, CAGES, CLOCK, STAIRS, BULKHEADS, DECK, DECKS, POST, liftAt, onDeck } = T, now = GAME.zone.vorranNow, stones = T.stones, near0 = POST.near, threat = T.VORRAN_LIFE.threat; T.VORRAN_LIFE.threat = {}; POST.near = 0;
    const put = (x, z, y = 0) => { p.set(x, y + 0.04, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.2); }, bad = (l, n, w) => ok(!l.length, `${n} ${w}` + (l.length ? ', but not ' + l.join(' | ') : ''));
    const walk = (pts, s) => { const kd = t => document.dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true })); let i = 0; kd('keydown'); go(s, () => { const q = pts[i]; if (!q) return false; G.yaw = Math.atan2(q[0] - p.x, q[1] - p.z); if (Math.hypot(q[0] - p.x, q[1] - p.z) < 0.9) i++; return true; }); kd('keyup'); go(0.2); return i >= pts.length; };
    go(1); ok(now().on && now().folk >= 36 && p.y < 0.1, `${now().folk} yardmen, ${FOLK.length} people with something to say`);
    // the lifts
    { const l = []; for (const c of LIFTS){ const w = c === WINCH, D = w ? LIFT.winch : [LIFT.down, LIFT.up, LIFT.set, LIFT.back]; CLOCK.t = -c.off + D[0] - 1.6; go(0.1); let o = liftAt(c, CLOCK.t); put(o.x, o.z, LIFT.floor); let on = 0, n = 0; go(1.6 + D[1], () => { n++; if (now().lift === c.id) on++; return true; }); o = liftAt(c, CLOCK.t); const up = Math.abs(p.y - c.y) < 0.12 && Math.hypot(p.x - o.x, p.z - o.z) < 0.8 && on > n * 0.95;
        const to = c.id === 'east' ? [16, 30] : c.id === 'west' ? [-14, 28] : c.id === 'north' ? [12, -80] : [12, -49], d = DECK[w ? 'a' : { east: 'b', west: 'c', north: 't' }[c.id]]; const off = walk([to], 3.6) && Math.abs(p.y - d.y) < 0.1; CLOCK.t = -c.off + D[0] + D[1] + 1; go(0.1); o = liftAt(c, CLOCK.t); put(o.x, o.z, c.y); go(D[2] - 1 + D[3] + 0.3); const down = Math.abs(p.y - LIFT.floor) < 0.1; if (!up || !off || !down) l.push(`${c.id} up ${up} (${f1(p.x)},${f1(p.y)},${f1(p.z)} ${on}/${n}) off ${off} down ${down}`); } bad(l, LIFTS.length, 'loads to ride up, walk off and ride down'); }
    { const c = LIFTS[0]; CLOCK.t = -c.off + LIFT.down + 2; go(0.1); const o = liftAt(c, CLOCK.t); put(o.x, o.z, o.y); go(1); const y = p.y; document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true })); let top = 0; go(0.4, () => { top = Math.max(top, p.y); return true; }); ok(y > 3 && !player.grounded | top > y + 0.6, `you can jump on one as it goes (${f1(y)} to ${f1(top)})`); }
    { const l = []; for (const c of CAGES){ put(...c.foot, c.y0); const wait = () => { let n = 0; while (player.ride && n++ < 80) go(0.2); go(0.3); }; press('f'); wait(); const a = p.y; press('f'); wait(); if (Math.abs(a - c.y1) > 0.3 || Math.abs(p.y - c.y0) > 0.3) l.push(`${c.to} ${f1(a)} ${f1(p.y)}`); } bad(l, CAGES.length, 'cages up and down'); }
    if (geo){
    { const l = []; for (const s of STAIRS){ const d = Math.sign(s.zb - s.za), foot = [s.x, s.za - d * 1.2], head = [s.x, s.zb + d * 1.2]; put(...foot, s.ya); const up = walk([head], 7) && Math.abs(p.y - s.yb) < 0.3, a = [p.x, p.y, p.z].map(f1); if (!up) put(...head, s.yb); const down = walk([foot], 7) && Math.abs(p.y - s.ya) < 0.3; if (!up || !down) l.push(`${s.x},${s.za} ${up} ${a} ${down} ${[p.x, p.y, p.z].map(f1)}`); } bad(l, STAIRS.length, 'stairs walked both ways'); }
    { const l = []; for (const [id, z, doors] of BULKHEADS) for (const x of doors){ put(x, z + 4, DECK[id].y); const a = walk([[x, z - 4]], 3); const b = walk([[x, z + 4]], 3); if (!a || !b) l.push(`${id} ${x},${z}`); } bad(l, 'every', 'doorway aboard walked both ways'); }
    // all of every deck, from the way up onto it
    { const l = [], R = 0.45, S = solids.filter(s => !s.lift), free = (x, z, y) => !S.some(s => { const y0 = s.y0 || 0; if (s.mound || y0 > y + 1.7 || (s.h || 0) < y + 0.45) return false; return s.box ? Math.abs(x - s.x) < s.hx + R && Math.abs(z - s.z) < s.hz + R : Math.hypot(x - s.x, z - s.z) < s.r + R; });
      const from = { a: [0, 44], b: [0, 38], c: [0, 30], t: [0, 22] }; for (const d of DECKS){ const key = (x, z) => x + ',' + z, seen = new Set([key(...from[d.id])]), Q = [from[d.id]]; while (Q.length){ const [x, z] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const u = x + a, v = z + b, k = key(u, v); if (seen.has(k) || !onDeck(d, u, v, 0.4) || !free(u, v, d.y)) continue; seen.add(k); Q.push([u, v]); } }
        const at = (x, z) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (seen.has(key(Math.round(x) + i, Math.round(z) + j))) return true; return false; }; const want = [...[...FOLK, ...SIGHTS].filter(m => m.y === d.y).map(m => [m.id, ...m.at]), ...T.POSTS.filter(q => q.deck === d.id).flatMap(q => q.at.map((a, i) => [q.id + i, ...a])), ...STAIRS.flatMap(s => [s.ya === d.y && ['foot of ' + s.x, s.x, s.za + Math.sign(s.za - s.zb) * 1.6], s.yb === d.y && ['head of ' + s.x, s.x, s.zb + Math.sign(s.zb - s.za) * 1.6]]).filter(Boolean).filter(q => onDeck(d, q[1], q[2], 0)), ...CAGES.filter(c => c.y1 === d.y).map(c => [c.to, ...c.top])]; for (const [w, x, z] of want) if (!at(x, z)) l.push(d.id + ' ' + w); if (seen.size < 1500) l.push(d.id + ' only ' + seen.size + ' m'); } bad(l, 'everything', 'on her decks can be walked to'); }
    { const l = [], put0 = () => { put(0, 100); GAME.spawnEnemy('grunt', p.clone().set(-20, 0, 100), { quiet: true }); Object.assign(enemies.at(-1), { aiHold: true, home: p.clone().set(-20, 0, 100) }); }; put0(); go(0.2); const want = (w, x, z) => { if (!GAME.navRoute(0, 118, x, z, 0, 3000000)) l.push(w); }; for (const w of stones) want(w.name, w.x, w.z + 2); for (const m of [...FOLK, ...SIGHTS]) if (!m.y) want(m.id, m.at[0], m.at[1]); for (const c of LIFTS){ const [x, z] = T.pickOf(c); want(c.id, x, z + 4); } for (const c of CAGES) if (!c.y0) want(c.to, ...c.foot); for (const s of STAIRS) if (!s.ya) want('stair ' + s.x, s.x, s.za + 2); for (const q of T.VORRAN_LIFE.secrets) want(q.id, ...q.at); bad(l, 'everything', 'on the ground can be walked to from where you land'); GAME.sandbox && enemies.splice(0).forEach(e => e.group.removeFromParent()); }
    }
    // the wardens
    { POST.near = near0; CLOCK.t = 9; put(34, 10, 37); go(1.2); const P = id => now().posts.find(q => q.id === id), g = P('guns'), out = now().posts.filter(q => q.out).length; ok(g.out >= 3 && out >= 2 && out < 5, `${now().posts.reduce((n, q) => n + q.out, 0)} wardens out at ${out} posts`);
      const men = id => enemies.filter(e => e.post === id && !e.dead), y = men('guns').every(e => Math.abs(e.group.position.y - 37) < 0.1); ok(y, 'they stand on their own deck'); for (const q of T.POSTS) for (const m of men(q.id)) m.hp = m.maxHp = 6000;   // (so that none is beaten before his turn comes: a trooper's squad is up there with him)
      const e = men('guns')[0]; if (P('guns').calm){ p.set(e.group.position.x + Math.sin(e.group.rotation.y) * 9, 37.04, e.group.position.z + Math.cos(e.group.rotation.y) * 9); } go(1.2); const other = now().posts.filter(q => q.id !== 'guns' && q.out); ok(!P('guns').calm && other.every(q => q.calm === q.out), 'one of them sees you and that post knows; the others heard nothing');
      let low = 0; go(9, () => { for (const q of T.POSTS) for (const e of men(q.id)) if (Math.abs(e.group.position.y - DECK[q.deck].y) > 1.5) low++; return true; }); ok(!low, `nine seconds of it, and nobody has fallen through a floor (${low})`);
      const k = men('guns')[0]; if (k){ k.group.position.set(-20, 37, -25); k.vel.set(0, 6, -2); k.state = 'knockdown'; k.st = 0.6; let min = 99; go(2.4, () => { min = Math.min(min, k.group.position.y); return true; }); ok(min > 36.9, `knocked down, one lands on the deck (${f1(min)})`); }
      const o = men('guns').at(-1); o.group.position.set(33, 37, 36); o.okX = 33; o.okZ = 36; go(0.1); o.group.position.z = 43; o.skid = { x: 0, z: 9 }; go(0.1); const st = o.state; let y1 = 99; go(9, () => { y1 = o.group.position.y; return !(o.dead && y1 < 1.5); });   // (until he is down: a last blow in slow motion makes it a longer fall)
      ok(o.dead && y1 < 1.5, `pushed off the edge, one goes all the way (${st}, ${o.state}, ${f1(y1)})`);
      for (const e of men('guns')) GAME.damageEnemy(e, 9999, p.clone().set(0, 0, 1), 2); go(1); ok(P('guns').out === 0 && P('guns').rest > 60, 'a post beaten stays beaten for a while'); }
    { T.VORRAN_LIFE.threat = threat; POST.near = 0; put(0, 30, 37); go(22); const n = enemies.filter(e => e.zr && !e.dead).length; ok(!n, `nobody on the ground is sent after you up there (${n})`); put(-100, 40); go(20); ok(enemies.some(e => e.zr), 'and down in the plate yard they come'); T.VORRAN_LIFE.threat = {}; for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 9999, p.clone().set(0, 0, 1), 2); go(3); }
    { const A = GAME.squad.allies; if (A.length){ POST.near = 0; put(0, 100); go(1); put(0, 30, 37); go(5); const up = A.filter(a => Math.abs(a.group.position.y - 37) < 0.6).length; ok(up === A.length, `${up} of a squad of ${A.length} find the stairs`); } }
    // they talk, and the places are found
    { const quiet = [], talk = FOLK.filter(m => !T.VORRAN_QUESTS.some(q => q.giver.body === 'vorran:' + m.id)); for (const m of talk){ put(m.at[0] + Math.sin(m.face) * 1.3, m.at[1] + Math.cos(m.face) * 1.3, m.y || 0); go(1.2); press('f'); go(12, () => GAME.commsNow() !== m.who); if (GAME.commsNow() !== m.who) quiet.push(m.id + ' ' + f1(p.y) + ' ' + GAME.commsNow()); } bad(quiet, talk.length, 'people with something to say'); }
    for (const s of SIGHTS){ put(...s.at, s.y || 0); go(0.5); press('f'); go(0.2); } { const f = now().found; ok(SIGHTS.every(s => f.includes(s.id)), `${SIGHTS.filter(s => f.includes(s.id)).length} of ${SIGHTS.length} places found ${SIGHTS.filter(s => !f.includes(s.id)).map(s => s.id)}`); }
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, geo]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',').entries()) await run(h[1], !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
