// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAKKU, SMOKE TEST — boots the BUILT game into the graveyard of ships as each hero (data/zone-jakku.js):
//   · every flight inside the wrecks is walked both ways, and everything on every floor of the cruiser, and on the sand, can be reached on foot;
//   · each lie of the sand opens some doors and buries others: walked through, or not, in both;
//   · the storm hurts in the open, never under BREATH.floor of your health, not at all inside a wreck, and you are on top of the sand after it moved;
//   · a rope is let down from the top, stays down, and goes both ways; the crews keep to their floors; people talk and every place is found.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:jakku   (HEROES=jedi, GEO=0|1: without, or only, the walking about)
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
  const r = await page.evaluate(async ([hero, geo, only]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, solids } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true;
    GAME.zone.startZone('jakku'); window.__hold(); await nap(400); let safe = true; const go = (s, each) => window.__run(s, i => { if (safe) player.hp = 100; return each ? each(i) : true; });
    const press = k => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.05); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); go(0.1); };
    try {
    const T = GAME.jakku, { FOLK, SIGHTS, FLIGHTS, FLOORS, FLOOR, EXTRA, ROPES, POST, POSTS, HER, HOLD, CORE, RED, BREATH, CLOCK, SHIFT, onFloor, landY, midX, wide, deep } = T, now = GAME.zone.jakkuNow, near0 = POST.near, threat = T.JAKKU_LIFE.threat; T.JAKKU_LIFE.threat = {}; POST.near = 0;
    const put = (x, z, y = 0) => { p.set(x, Math.max(y, y < 1 ? landY(x, z) : 0) + 0.04, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.2); }, bad = (l, n, w) => ok(!l.length, `${n} ${w}` + (l.length ? ', but not ' + l.join(' | ') : ''));
    const walk = (pts, s) => { const kd = t => document.dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true })); let i = 0; kd('keydown'); go(s, () => { const q = pts[i]; if (!q) return false; G.yaw = Math.atan2(q[0] - p.x, q[1] - p.z); if (Math.hypot(q[0] - p.x, q[1] - p.z) < 0.7) i++; return true; }); kd('keyup'); go(0.6); return i >= pts.length; };
    const lie = k => { CLOCK.t = k ? BREATH.every : 0; go(0.3); }, calm = () => { for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 9999, p.clone().set(0, 0, 1), 2); go(0.5); };
    go(1); ok(now().on && now().folk >= 30 && Math.abs(p.y - landY(p.x, p.z)) < 0.2, `${now().folk} townsfolk, ${FOLK.length} people with something to say`);
    if (geo){
    // up her and down again
    { const l = []; for (const s of [...FLIGHTS, ...EXTRA]){ const dx = s.x1 - s.x0, dz = s.z1 - s.z0, d = Math.hypot(dx, dz), foot = [s.x0 - dx / d * 1.1, s.z0 - dz / d * 1.1], head = [s.x1 + dx / d * 1.1, s.z1 + dz / d * 1.1], t = d / 3 + 4, y = q => Math.max(q === s.ya && !s.ya ? landY(p.x, p.z) : 0, q); put(...foot, s.ya); const up = walk([[s.x0, s.z0], head], t) && Math.abs(p.y - s.yb) < 0.3, a = [p.x, p.y, p.z].map(f1); if (!up) put(...head, s.yb); const dn = walk([[s.x1, s.z1], foot], t) && Math.abs(p.y - y(s.ya)) < 0.4; if (!up || !dn) l.push(`${s.from || 'loose'} ${f1(s.x0)},${f1(s.z0)} ${up} ${a} ${dn} ${[p.x, p.y, p.z].map(f1)}`); } bad(l, FLIGHTS.length + EXTRA.length, 'flights walked both ways'); }
    // all of every floor of hers, from the way up onto it
    { const l = [], R = 0.45, sizes = []; for (const f of FLOORS){ if (!f.y) continue; const S = solids.filter(s => !s.lift && !s.mound && (s.y0 || 0) < f.y + 1.7 && (s.h || 0) > f.y + 0.45), free = (x, z) => !S.some(s => s.box ? Math.abs(x - s.x) < s.hx + R && Math.abs(z - s.z) < s.hz + R : Math.hypot(x - s.x, z - s.z) < s.r + R);
        const up = FLIGHTS.find(s => s.to === f.id), on = FLIGHTS.find(s => s.from === f.id), past = (s, x, z) => { const d = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); return [x + (s.x1 - s.x0) / d * 1.4, z + (s.z1 - s.z0) / d * 1.4]; }, before = s => { const d = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); return [s.x0 - (s.x1 - s.x0) / d * 1.4, s.z0 - (s.z1 - s.z0) / d * 1.4]; };
        const from = past(up, up.x1, up.z1), key = (i, j) => i + ',' + j, seen = new Set(['0,0']), Q = [[0, 0]], n = 0.6, bridge = (x, z) => f.id === 'engines' && Math.abs(x - midX(f.y)) < (z > HER.z + 22.4 ? 10 : 2.4) && z > HER.z + deep(f.y) - 3 && z < HER.z + 33;
        while (Q.length){ const [i, j] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const u = i + a, v = j + b, k = key(u, v), x = from[0] + u * n, z = from[1] + v * n; if (seen.has(k) || !(onFloor(f, x, z, f.walk ? -0.2 : 0.1) || bridge(x, z)) || !free(x, z)) continue; seen.add(k); Q.push([u, v]); } }
        const at = (x, z) => { const i = Math.round((x - from[0]) / n), j = Math.round((z - from[1]) / n); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (seen.has(key(i + a, j + b))) return true; return false; };
        const want = [...[...FOLK, ...SIGHTS].filter(m => m.y === f.y).map(m => [m.id, ...m.at]), ...POSTS.filter(q => q.floor === f.id).flatMap(q => q.at.map((a, i) => [q.id + i, ...a])), ...ROPES.filter(r => r.y1 === f.y).map(r => ['rope ' + r.id, ...r.top]), ...(on ? [['the way on', ...before(on)]] : [])]; for (const [w, x, z] of want) if (!at(x, z)) l.push(f.id + ' ' + w); sizes.push(Math.round(seen.size * n * n)); if (seen.size * n * n < (f.walk ? 200 : 350)) l.push(f.id + ' only ' + Math.round(seen.size * n * n) + ' m2'); } bad(l, 'everything', `inside her can be walked to (${sizes})`); }
    // the doors, in both lies of the sand
    { const D = [['the hold, east', [-150, 120], [-184, 121], [1, 0]], ['the hold, side', [-246, 150], [-246, 122], [0, 1]], ['the core, west', [162, 60], [196, 60], [0, 1]], ['the core, south', [214, 114], [214, 78], [1, 0]], ['the red one', [112, 268], [112, 232], [0, 1]], ['her nose', [0, 6], [0, -36], [1, 1]], ['the walker', [-70, 252], [-70, 238], [1, 1]]], l = []; for (const k of [0, 1]){ lie(k); for (const [n, a, b, open] of D){ put(...a); const q = walk([b], 9) && p.y < 1.8; if (q !== !!open[k]) l.push(`${n} in ${k}: ${q} at ${[p.x, p.y, p.z].map(f1)}`); } } bad(l, D.length, 'doors open and shut as the sand lies'); }
    { const l = []; for (const k of [0, 1]){ lie(k); put(0, 296); GAME.spawnEnemy('grunt', p.clone().set(-20, 0, 300), { quiet: true }); Object.assign(enemies.at(-1), { aiHold: true }); go(0.2); const want = (w, x, z) => { if (!GAME.navRoute(0, 296, x, z, 0, 3000000)) l.push(k + ' ' + w); }; if (!k) for (const w of T.stones) want(w.name, w.x, w.z + 2); for (const m of [...FOLK, ...SIGHTS]) if (!m.y && (m.id !== 'red' || k)) want(m.id, m.at[0], m.at[1]); for (const q of T.JAKKU_LIFE.secrets) want(q.id, ...q.at); enemies.splice(0).forEach(e => e.group.removeFromParent()); } bad(l, 'everything', 'on the sand can be walked to from where you land, either way it lies'); }
    }
    if (only) return out;
    // the storm
    { lie(0); safe = false; const top = 100, storm = (x, z, y) => { CLOCK.t = BREATH.hit - BREATH.first - 6; put(x, z, y); player.hp = top; let low = top, deepest = 9; go(BREATH.end - BREATH.hit + 9, () => { low = Math.min(low, player.hp); if (y == null) deepest = Math.min(deepest, p.y - landY(p.x, p.z)); return true; }); return [low, deepest]; };
      G.sandboxGod = false; const [a, d] = storm(40, 170), k1 = SHIFT.k; ok(a < 90 && a >= player.maxHp * BREATH.floor - 1 || a < 90 && a >= top * BREATH.floor - 1, `out in the storm it hurts, and leaves you ${f1(a)} of ${top}`); ok(d > -0.4 && k1 === 1 && now().blown === 1, `the dunes have moved to the other lie, and you are on top of them (${f1(d)})`);
      const b = storm(-214, 120)[0], c = storm(midX(42) + 16, HER.z - 2, 42)[0]; ok(b >= top && c >= top, `inside the long hold and inside her it does nothing (${f1(b)}, ${f1(c)})`); G.sandboxGod = true; safe = true; }
    // the ropes
    { const l = []; for (const r of ROPES){ lie(r.up ? 1 : 0); if (r.let){ put(...r.foot); press('f'); if (player.ride) l.push(r.id + ' was down already'); put(...r.top, r.y1); press('f'); if (!now().ropes.find(q => q.id === r.id).down) l.push(r.id + ' does not come down'); const wait = () => { for (let n = 0; player.ride && n < 90; n++) go(0.2); go(0.4); }; press('f'); wait(); const y = p.y; put(...r.foot); press('f'); wait(); if (y > 14 || Math.abs(p.y - r.y1) > 0.3) l.push(`${r.id} down to ${f1(y)}, up to ${f1(p.y)}`); } else { put(...r.foot); press('f'); for (let n = 0; player.ride && n < 60; n++) go(0.2); go(0.4); if (p.y < r.y1 - 0.3) l.push(r.id + ' ' + f1(p.y)); } } bad(l, ROPES.length, 'ropes let down and used'); }
    // the crews
    { POST.near = near0; lie(0); const f = FLOOR.cells, y = f.y; put(midX(y) - 28, HER.z + 11, y); go(1.4); const P = id => now().posts.find(q => q.id === id), men = id => enemies.filter(e => e.post === id && !e.dead); ok(P('cells').out >= 3, `${now().posts.reduce((n, q) => n + q.out, 0)} of the crews out at ${now().posts.filter(q => q.out).map(q => q.id)}`); ok(men('cells').every(e => Math.abs(e.group.position.y - y) < 0.1), 'they stand on their own floor');
      const e = men('cells')[0]; GAME.damageEnemy(e, 1, p.clone().set(0, 0, 1), 0); go(1); ok(!P('cells').calm && now().posts.filter(q => q.id !== 'cells' && q.out).every(q => q.calm === q.out), 'one of them is hit and that floor knows; the next heard nothing');
      let low = 0; go(9, () => { for (const q of POSTS) if (q.floor) for (const e of men(q.id)) if (!e.over && Math.abs(e.group.position.y - FLOOR[q.floor].y) > 1.5) low++; return true; }); ok(!low, `nine seconds of it, and nobody has fallen through a floor (${low})`);
      const o = men('cells').at(-1); if (o){ const x = midX(y), z = HER.z - 6; o.group.position.set(x, y, z); o.okX = x; o.okZ = z; go(0.1); o.group.position.z = HER.z - 3; o.skid = { x: 0, z: 8 }; go(5); ok(o.dead, `pushed into the well, one goes all the way (${o.state}, ${f1(o.group.position.y)})`); } for (const e of men('cells')) GAME.damageEnemy(e, 9999, p.clone().set(0, 0, 1), 2); go(1); ok(!P('cells').out && P('cells').rest > 60, 'a floor cleared stays clear for a while');
      put(-214, 122); go(1.4); ok(P('hold').out >= 2 && men('hold').every(e => e.group.position.y < 0.3), `${P('hold').out} in the long hold`); put(CORE.x - 8, CORE.z - 14); go(1.4); ok(P('core').out >= 2, `${P('core').out} in the core`); }
    { POST.near = 0; calm(); T.JAKKU_LIFE.threat = threat; put(midX(42) + 16, HER.z - 2, 42); go(22); const n = enemies.filter(e => e.zr && !e.dead).length; ok(!n, `nobody on the sand is sent after you up there (${n})`); put(-215, -140); go(16); ok(enemies.some(e => e.zr), 'and out in the ribs they come'); T.JAKKU_LIFE.threat = {}; calm(); }
    { const A = GAME.squad.allies; if (A.length){ put(0, 40); go(1); put(midX(42) + 16, HER.z - 2, 42); go(5); const up = A.filter(a => Math.abs(a.group.position.y - 42) < 0.6).length; ok(up === A.length, `${up} of a squad of ${A.length} find the stairs`); } }
    // they talk, and the places are found
    { const quiet = [], talk = FOLK.filter(m => !(T.JAKKU_QUESTS || []).some(q => q.giver.body === 'jakku:' + m.id)); for (const m of talk){ put(m.at[0] + Math.sin(m.face) * 1.3, m.at[1] + Math.cos(m.face) * 1.3, m.y || 0); go(1.2); press('f'); go(12, () => GAME.commsNow() !== m.who); if (GAME.commsNow() !== m.who) quiet.push(m.id + ' ' + f1(p.y) + ' ' + GAME.commsNow()); } bad(quiet, talk.length, 'people talk'); }
    lie(1); for (const s of SIGHTS){ put(...s.at, s.y || 0); go(0.5); press('f'); go(0.2); } { const f = now().found; ok(SIGHTS.every(s => f.includes(s.id)), `${SIGHTS.filter(s => f.includes(s.id)).length} of ${SIGHTS.length} places found ${SIGHTS.filter(s => !f.includes(s.id)).map(s => s.id)}`); }
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, geo, process.env.GEO === '1']);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
const { GEO } = process.env;
for (const h of (process.env.HEROES || 'jedi,mando,trooper,six').split(',').entries()) await run(h[1], GEO != null ? GEO === '1' : !h[0]);
await browser.close(); process.exit(failed ? 1 : 0);
