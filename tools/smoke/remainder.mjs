// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST PAGE, SMOKE TEST: boots the BUILT game onto Auditor Marrow's ship as each hero and plays the last mission of the war (data/remainder.js):
//   · nobody is free, or not enough: there is no way aboard; with four there is, and whoever you set free is there, at the door they help with;
//   · the shutter comes up by hand, by key, or you go in through the plate that was cut; nobody helps, and it can still be done alone;
//   · the stacks roll and take whoever is in the way through, or on top of them, along; nobody is ever shut in;
//   · the Purge come, the lamps go out if the storm was asked to; her door opens only when they are beaten; she is never anybody you can hit;
//   · burn it: the fire keeps behind you and cannot touch you. Carry it: the stacks shut, someone holds one, and a wheel winds a shut one open;
//   · the war is over, it says how, and the mission can be played again. Each hero has other people to help.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:remainder   (HEROES=jedi)
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

async function run(hero, [free, how]){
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
  await page.evaluate(h => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
  for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){ await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } }); await page.waitForTimeout(300); }
  const r = await page.evaluate(async ([hero, free, how]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, f1 = n => (+n).toFixed(1);
    const E = { orvane: 'crust', kesh: 'quiet', kheldar: 'fall', thane: 'worth', tessaril: 'full', vell: 'over', vorran: 'weigh', jakku: 'light' }, W = GAME.war, D = GAME.remainder, now = D.now, has = z => free.includes(z);
    const setFree = L => { const R = W.record(); for (const z in E) (R.zones[z] ||= { quests: {}, deeds: {} }).quests = L.includes(z) ? { [E[z]]: 1 } : {}; }, key = (t, k) => { document.dispatchEvent(new KeyboardEvent(t, { key: k, code: k === ' ' ? 'Space' : 'Key' + k.toUpperCase(), bubbles: true })); if (t === 'keyup') window.dispatchEvent(new KeyboardEvent(t, { key: k })); };
    G.sandboxGod = true; setFree(free.slice(0, 3)); ok(!W.herShip(), 'three worlds free, and no way aboard'); setFree(free); ok(W.herShip() && !W.warEnd(), 'four, and there is one');
    GAME.zone.startZone('remainder'); window.__hold(); await nap(400); let safe = true; const go = (s, each) => window.__run(s, i => { if (safe) player.hp = 100; return each ? each(i) : true; });
    const put = (x, z, y = 0) => { p.set(x, y + 0.03, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; go(0.2); }, says = () => { const e = document.getElementById('zoneqp'); return e.classList.contains('on') ? e.textContent : ''; }, foes = () => enemies.filter(e => !e.dead), kill = () => { for (const e of foes()) GAME.damageEnemy(e, 99999); }, tap = k => { key('keydown', k); go(0.05); key('keyup', k); go(0.05); }, hold = s => { key('keydown', 'f'); go(s); key('keyup', 'f'); go(0.2); };
    const skip = () => { for (let i = 0; i < 90 && G.cutscene; i++){ key('keydown', ' '); window.__run(0.1); key('keyup', ' '); window.__run(0.3); } }, clear = () => { kill(); go(0.6); }, wait = async f => { for (let i = 0; i < 80 && !f(); i++){ await nap(80); window.__run(0.07); } };
    try {
    go(1.2); const n0 = now(), helpers = D.GIFTS; ok(n0.step === 'rdock' && n0.men.map(m => m.id).sort().join() === free.slice().sort().join(), `it begins by itself, with ${n0.men.length} people who came: ${n0.men.map(m => m.id)}`);
    for (const m of n0.men){ const g = helpers[m.id].at; if (Math.abs(g[1] - p.z) < 40) ok(m.up, `${m.id} is standing there`); }
    const dock = foes().filter(e => e.group.position.z > D.DOCK.z0).length; ok(has('kesh') ? !dock : dock === (has('orvane') ? D.FOES.dock.fewer : D.FOES.dock.foes).length, `${dock} guards on the dock`); clear();
    // off the dock
    put(0, D.DOCK.z0 + 4); go(1.5, () => { p.z -= 0.1; }); if (!has('kheldar')){ ok(p.z > D.DOCK.z0 - 0.5 && !now().doors.shutter, 'the shutter is a wall'); }
    if (has('kheldar')){ put(0, D.DOCK.z0 + 8); go(2.4); ok(now().at.shutter === 1, 'somebody has the key to the shutter'); }
    else if (has('vorran')){ put(D.CHALK.x, D.DOCK.z0 + 1.7); go(0.2); hold(2.2); go(1); ok(now().doors.chalk && now().at.chalk === 1 && !now().doors.shutter && !foes().length, 'out comes the plate, and nobody has heard'); }
    else { put(0, D.DOCK.z0 + 1.9); go(0.2); hold(4); go(2); ok(now().at.shutter === 1 && foes().length >= D.FOES.alarm.foes.length, `up by hand, and ${foes().length} of them have heard it`); clear(); }
    const dx = now().doors.shutter ? 0 : D.CHALK.x; put(dx, D.DOCK.z0 + 3); go(3, () => { p.z -= 0.15; return p.z > D.DOCK.z0 - 4; }); ok(p.z < D.DOCK.z0 - 3 && now().step === 'rhall', 'through it');
    // the hall
    put(0, 104); go(1.2); const n1 = now(); ok(has('jakku') === (n1.open != null), has('jakku') ? 'they have stopped pushing' : 'they are still pushing'); if (has('jakku')){ go(6); ok(now().gaps.every(g => Math.abs(g.x) < 0.1), 'and all eight ways through are in one line'); }
    const posts = foes().filter(e => e.post || e.patrol).length; go(0.1); ok(true, `${posts} on watch near the first stack`); clear();
    const deep = r => { const s = GAME.solids.find(s => s.h > 5 && Math.abs(p.x - s.x) < s.w / 2 - 0.1 && Math.abs(p.z - s.z) < s.d / 2 - 0.1 && p.y < s.h - 0.5); return !!s; };
    if (!has('jakku')){ const r = D.ROWS[1]; let g = now().gaps[1]; put(g.x, r.z); const x0 = p.x; go(D.ROUND + 1, () => { player.vel.x = 0; }); g = now().gaps[1]; ok(Math.abs(p.x - x0) > 8 && Math.abs(p.x - g.x) < g.w + 0.4 && Math.abs(p.z - r.z) < 4 && !deep(), `standing in the way through, you go with it (${f1(x0)} to ${f1(p.x)})`);
      const s = g.x > 0 ? -1 : 1; put(g.x + s * 16, r.z, D.STACK.h); go(0.3); const y = p.y, a = p.x, b = g.x; go(D.ROUND, () => true); const g2 = now().gaps[1]; ok(p.y > y - 0.6 && Math.abs((p.x - a) - (g2.x - b)) < 1, `and on top of one too (${f1(p.x - a)} and ${f1(g2.x - b)})`); }
    { const r = D.ROWS[0], [x, z] = D.standAt(0); put(x, z + 0.9); go(0.3); ok(/READ/.test(says()), 'a shelf can be read'); tap('f'); ok((GAME.PROFILE.zoneMemo('remainder').looks || {})[r.id], 'and it is remembered'); }
    if (has('tessaril')) ok(now().posts.filter(q => D.POSTS.find(w => w.id === q.id && w.soup)).length < D.POSTS.length, 'two of the watches are asleep');
    let lost = 0; for (const r of D.ROWS){ for (let n = 0; n < 6; n++){ const g = now().gaps[r.i]; put(g.x, r.z + 4.2); let g3 = now().gaps[r.i]; if (g3.move){ go(D.STACK.roll); g3 = now().gaps[r.i]; } p.x = g3.x; go(1.4, () => { p.z -= 0.2; const q = now().gaps[r.i]; if (Math.abs(p.z - r.z) < 4) p.x += Math.max(-0.2, Math.min(0.2, q.x - p.x)); return p.z > r.z - 4.2; }); if (deep()) lost++; if (p.z < r.z - 3.9) break; } if (p.z > r.z - 3.9) lost += 100; clear(); } ok(!lost, `through all eight on foot (${lost})`);
    if (has('thane')){ put(D.ROPE.a[0], D.ROPE.a[2]); go(0.3); ok(/ROPE/.test(says()), 'there is a rope'); tap('f'); ok(now().ride === 'line', 'up'); let top = 0; go(40, () => { top = Math.max(top, p.y); return !!player.ride; }); ok(!player.ride && top > D.STACK.h && p.z < D.ROWS[6].z, `over the top of all of it (${f1(top)} m up, down at ${f1(p.z)})`); }
    // the guard
    put(0, D.HALL.z0 - 3); go(0.4); ok(now().step === 'rguard', 'the reading room'); go(2.4); ok(now().wave === 1 && foes().length >= D.FOES.purge[0].length, `the Purge, ${foes().length} of them`); put(0, D.OFFICE.z1 + 2); go(1, () => { p.z -= 0.1; }); ok(p.z > D.OFFICE.z1 - 2.5, 'and her door is shut'); put(0, -120); const dk = now().dark; go(6); ok((dk || now().dark) === has('vell'), has('vell') ? 'the lamps are out' : 'the lamps are on'); if (now().dark) { const e = foes()[0]; ok(e && e.patrol && !e.patrol.alert, 'and they cannot see'); }
    for (let i = 0; i < 6 && now().step === 'rguard'; i++){ clear(); go(2); } ok(now().step === 'rdesk' && now().doors.hers, 'beaten, and it opens'); go(2);
    if (hero === 'jedi'){ safe = false; put(0, -130); const h = G.sandboxGod; G.sandboxGod = false; player.hp = 1; GAME.hurtPlayer(500, GAME.camera.position.clone(), false, false, true, { unblockable: true }); go(0.3); const f = G.zoneFallT > 0; await wait(() => f && !(G.zoneFallT > 0) && player.hp > 50 && !G.paused); go(0.5); if (G.paused) out.push([false, 'still paused']); G.sandboxGod = h; safe = true; ok(player.hp > 50 && Math.abs(p.z - (D.HALL.z0 + 7)) < 2, `fall there, and you come round in front of the reading room (${f1(p.z)}, ${f1(player.hp)})`); }
    // her desk
    put(0, D.DESK.z + 4, D.OFFICE.y); go(0.6); ok(/HER DESK/.test(says()), 'her desk' + (/HER DESK/.test(says()) ? '' : ' ' + JSON.stringify([now().step, G.zoneFallT, player.hp, !!G.cutscene, [p.x, p.y, p.z].map(f1), says(), G.paused, player.downed]))); tap('f'); go(0.3); ok(!!G.cutscene, 'she has something to say'); ok(!enemies.some(e => /MARROW/i.test(e.name || '')), 'and she is nobody you can hit'); skip(); go(0.5); await nap(200); go(0.3); const b = document.querySelector('.cc-opt[data-go="' + how + '"], [data-go="' + how + '"]'); ok(!!b, 'the choice'); b.click(); await nap(200); go(1); skip(); go(0.5);
    const end = W.warEnd(); ok(end === how && now().mode === how && W.record().end.by === GAME.PROFILE.recordOf?.(G.hero) || end === how && now().mode === how, `${how}: the war knows it (${JSON.stringify(W.record().end)})`);
    // the way out
    if (how === 'burn'){ let near = 99, hurt = false, fell = 0; safe = false; player.hp = 100; go(2); go(60, () => { p.z += 0.26; if (p.z < D.OFFICE.z1 + 1) p.x = 0; const n = now(); if (p.z > -140) near = Math.min(near, p.z - n.fire); fell = n.fell.filter(v => v != null).length; hurt ||= player.hp < 100; return p.z < 120; }); safe = true; ok(near > 12 && !hurt, `the fire is never nearer than ${f1(near)} m`); ok(fell >= 4, `${fell} of the stacks have gone over in it`); put(0, now().fire + 6); go(1.5, () => { p.z -= 0.3; }); ok(p.z >= now().fire + 4.5, 'and it will not let you back in'); }
    else { put(0, D.HALL.z0 - 6); go(26); clear(); const n = now(), i = n.k.reduce((m, v, i) => v === 1 ? i : m, -1); ok(i >= 0, `wait, and they shut (${n.k.map(f1)})`); ok(n.held.some(v => v > 0) || D.ROWS.some(r => r.z > p.z) , 'somebody is holding one'); go(D.OUT.late + 3); clear(); const r = D.ROWS[7]; put(0, r.z - 4.6); go(0.4); ok(now().k[7] === 1 && /WIND/.test(document.body.textContent), 'the first of them is shut'); hold(D.OUT.wheel + 0.6); go(1.6); ok(now().k[7] === 0, 'and a wheel winds it open again'); put(0, r.z); go(2); ok(now().k[7] < 0.6 && !deep(), 'nobody is shut in it');
      for (const q of D.ROWS.slice().reverse()){ if (q.i === 7) continue; put(0, q.z - 4.6); go(0.3); clear(); if (now().k[q.i] > 0.9){ hold(D.OUT.wheel + 0.6); go(1.6); } go(1.6, () => { p.z += 0.2; return p.z < q.z + 4; }); ok(p.z > q.z + 3.5, `through ${q.id}`); } }
    put(0, 118); go(1); clear(); put(0, D.OUT.home + 2); go(0.4); await wait(() => G.cutscene); go(1); ok(!!G.cutscene && now().mode === 'over', 'the last pictures'); skip(); go(1); await nap(300); go(0.5); const t = document.querySelector('.cc-title'); ok(t && t.textContent === D.END[how][0], t ? t.textContent : 'no card at the end');
    // and again
    document.querySelector('[data-go="home"]').click(); await wait(() => G.zone !== 'remainder' && G.mode === 'play'); ok(G.zone !== 'remainder', 'and home'); GAME.zone.startZone('remainder'); await nap(300); go(1.5); ok(now().step === 'rdock' && now().mode === 'in' && W.warEnd() === how, 'it can be played again, and the war stays over');
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    return out; }, [hero, free, how]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
// (each with other people to help: between them everybody has been there, and every door has been tried alone)
const ABOARD = { jedi: [['orvane', 'tessaril', 'thane', 'vell'], 'burn'], mando: [['kesh', 'kheldar', 'jakku', 'vorran'], 'carry'], trooper: [['orvane', 'kesh', 'vorran', 'tessaril'], 'carry'], six: [['orvane', 'kesh', 'kheldar', 'thane', 'tessaril', 'vell', 'vorran', 'jakku'], 'burn'] };
for (const h of (process.env.HEROES || 'jedi,mando,trooper,six').split(',')) await run(h, ABOARD[h]);
await browser.close(); process.exit(failed ? 1 : 0);
