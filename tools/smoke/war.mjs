// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAR, AND WHO IS COUNTING IT, SMOKE TEST: boots the BUILT game on an old save as each hero (data/marrow.js, game/war.js, game/marrow.js, ui/war-file.js):
//   · one war for every hero in the save: what the others did before there was one is gathered, and what one does now is done for all;
//   · how a man is beaten goes in the right column: close, from far off, by the Force or a blast, from above, before he knew;
//   · freeing a world writes a page, and changes every world that is still held and not begun, never the same way twice running;
//   · each change does to a patrol what the map says it does, and nothing to what a job sends;
//   · you are told as you land; going home she comes to look, once; then the way home goes on;
//   · the galaxy map shows it all, and a free world's story can be played again without losing it.
// Runs on a held clock with nothing drawn.   npm run build && npm run smoke:war   (HEROES=jedi, ONLY=save,count,change,visit,map)
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

async function run(hero){
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message))); page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  await page.addInitScript(() => {
    const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let frozen = null, queue = [];
    performance.now = () => frozen == null ? real() : frozen;
    window.requestAnimationFrame = cb => { if (frozen == null) return raf(cb); queue.push(cb); return queue.length; };
    window.__hold = () => { frozen = real(); };
    window.__free = () => { frozen = null; const l = queue; queue = []; for (const cb of l) raf(cb); };
    window.__run = (s, each) => { for (let i = 0; i < s * 30; i++){ frozen += 1000 / 30; const l = queue; queue = []; for (const cb of l) cb(frozen); if (each && each(i) === false) break; } };
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const w of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + w, '1');
      for (const k of ['jedi', 'mando', 'trooper', 'six']){ localStorage.setItem('sw_camp_' + k, '1'); localStorage.setItem('sw_trained_' + k, '1'); }
      // an old save, from before the war was shared: the Jedi has freed Orvane, the Mandalorian Vell, and the trooper has begun on Kesh
      const z = (quests) => ({ stones: { gate: 1 }, seen: {}, quests });
      const hero = (zones) => ({ xp: 5000, rank: 0, held: {}, crest: 0, news: [], cleared: { exegol: 1 }, missions: {}, won: 1, duels: 0, waves: 0, forms: 0, powers: 0, forks: {}, sides: {}, secrets: {}, align: 0, alignPeak: { light: 0, dark: 0 }, sidePicks: {}, mercy: { spared: 0, struck: 0 }, top: 0, ng: { best: 0, runs: 0 }, raids: 0, raidLog: {}, medals: {}, zones });
      if (!localStorage.getItem('sw_profile')) localStorage.setItem('sw_profile', JSON.stringify({ v: 1, heroes: { jedi: hero({ orvane: z({ crust: 1, toll: 1 }) }), mando: hero({ vell: z({ over: 1 }) }), trooper: hero({ kesh: z({ names: 1 }) }), six: hero({}) } }));
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(pathToFileURL(file).href); await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 }).catch(e => { console.log(errors.slice(0, 4).join('\n')); throw e; });
  await page.evaluate(h => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; document.getElementById('hero-' + h).click(); document.getElementById('mode-' + (h === 'six' ? 'temple' : 'sandbox')).click(); }, hero);
  for (let i = 0; i < 160 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){ await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } }); await page.waitForTimeout(300); }
  const only = (process.env.ONLY || 'save,count,change,visit,map').split(',');
  const r = await page.evaluate(async ([hero, only]) => {
    const nap = ms => new Promise(r => setTimeout(r, ms)), { G, player, enemies, war, V3 } = GAME, out = [], ok = (c, w) => out.push([!!c, w]), p = player.group.position, rec = () => war.record(), memo = GAME.PROFILE.zoneMemo;
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; G.sandboxGod = true; const go = (s, each) => window.__run(s, i => { player.hp = 100; return each ? each(i) : true; }), sweep = () => { for (const e of [...enemies]) e.group.position.set(-9999, 0, 0); };
    try {
      if (only.includes('save')){
        ok(war.warFile().map(q => q.w + q.by + q.h).join() === 'orvanejedinull,vellmandonull', 'an old save: two worlds free, and she could not say how');
        ok(['jedi', 'mando', 'trooper', 'six'].every(h => memo('orvane', h).quests.crust && memo('orvane', h).quests.toll && memo('vell', h).quests.over && memo('kesh', h).quests.names), 'and they are free for all four of them, and Kesh begun');
        ok(!Object.keys(rec().orders).length && war.isFree('orvane') && !war.isFree('kesh') && war.warOpen(), 'nothing has been changed yet');
        ok(!memo('thane').seen.x && (memo('thane', 'jedi').stones.probe = 1) && !memo('thane', 'mando').stones.probe, 'what each has found on the way is their own'); delete memo('thane', 'jedi').stones.probe;
      }
      GAME.zone.startZone('kesh'); window.__hold(); await nap(400); go(1);
      if (only.includes('count')){
        const T = () => rec().tally, one = (dx, dy, dz, opts, calm) => { const was = JSON.stringify(T()), at = { x: p.x, y: p.y, z: p.z }; GAME.spawnEnemy('blaster', p.clone().set(at.x + dx, 0, at.z + dz)); const e = enemies[enemies.length - 1]; e.group.position.set(at.x + dx, at.y, at.z + dz); e.calm = !!calm; e.dodge = e.spared = null; player.group.position.y += dy;
          GAME.damageEnemy(e, 99999, null, 0, false, false, opts); player.group.position.set(at.x, at.y, at.z); const now = T(), old = JSON.parse(was); return Object.keys(now).filter(k => now[k] !== (old[k] || 0)).join() + (e.dead ? '' : ' (still up)'); };
        const got = [one(0, 0, 2), one(0, 0, 20), one(0, 6, 3), one(0, 0, 3, { power: 'push' }), one(0, 0, 3, null, true)].join(); ok(got === 'near,far,above,power,quiet', 'close, far, from above, thrown, and before he knew: ' + got);
        war.warPassed(); ok(T().away === 1, 'and the ones nobody stopped for'); rec().tally = { near: 6, above: 4, far: 1 };
      }
      if (only.includes('change')){
        const n = war.warFile().length; rec().tally = { near: 6, above: 4, far: 1 }; GAME.zone.note('quests', 'quiet'); const f = war.warFile(), me = f[f.length - 1];
        ok(f.length === n + 1 && me.w === 'kesh' && me.h === 'above' && me.by === hero, `Kesh is free, and she writes that it came from ${me.h} (${me.by})`); ok(!Object.keys(rec().tally).length, 'and starts to count again');
        ok(['kheldar', 'thane', 'tessaril', 'vorran', 'jakku'].every(z => rec().orders[z] === 'above') && !rec().orders.kesh && !rec().orders.orvane && !rec().orders.vell, 'the five that are left have been told to look up');
        GAME.zone.note('quests', 'quiet'); ok(war.warFile().length === n + 1, 'only the once');
        GAME.zone.startZone('jakku'); await nap(300); go(1); GAME.zone.note('quests', 'bombs'); rec().tally = { above: 9 };
        GAME.zone.startZone('vorran'); await nap(300); go(1); GAME.zone.note('quests', 'weigh'); const g = war.pageOf('vorran'); ok(g.h && g.h !== 'above', `never the same twice running: ${g.h}`); ok(rec().orders.jakku === 'above' && rec().orders.thane === g.h, 'a world you have started on keeps what it had'); ok(war.herWorld() === 'vorran', 'and that is where she is');
        // what each does to those who walk about
        
        const lists = {}; for (const h of ['near', 'far', 'power', 'above', 'quiet', 'away']){ rec().orders.thane = h; if (G.zone !== 'thane'){ GAME.zone.startZone('thane'); await nap(300); go(1); } sweep(); const es = GAME.zone.patrolNow('fort', 60, 0); lists[h] = { t: es.map(e => e.type || e.kind || e.t.key || ''), n: es.length, gap: Math.min(...es.flatMap((a, i) => es.slice(i + 1).map(b => a.group.position.distanceTo(b.group.position)))), ranged: es.every(e => e.t.ranged), shields: es.filter(e => e.shield || e.t.shield || /phalanx/.test(e.type)).length, long: es.some(e => e.t.sniper) }; for (const e of es) e.group.position.set(-9999, 0, 0); }
        delete rec().orders.thane; const was = GAME.zone.patrolNow('fort', 60, 0).length, L = lists, s = JSON.stringify(Object.fromEntries(Object.entries(L).map(([k, v]) => [k, [v.n, +v.gap.toFixed(1), v.ranged, v.shields, v.long]])));
        ok(L.near.ranged && L.near.n === was, 'stand back: a rifle each  ' + s); ok(L.far.shields >= 2, 'shields in front'); ok(L.power.gap > 6 && L.near.gap < 5, 'walk apart'); ok(L.above.long, 'look up: a long rifle'); ok(L.quiet.n === was + 1 && L.away.n === was - 1, `one more, and one fewer (${was})`);
        rec().orders.thane = 'near'; GAME.zone.startZone('thane'); await nap(300); let told = ''; go(12, () => { const b = document.getElementById('banner'); if (/EXPECTING/.test(b.textContent)) told = b.textContent; return !told; }); ok(/STAND BACK/i.test(told) && /rifle/.test(told), 'you are told as you land: ' + told.trim().slice(0, 90));
      }
      if (only.includes('visit')){
        GAME.zone.startZone('orvane'); await nap(300); go(1); ok(war.visitDue('orvane'), 'she has not been to Orvane yet'); { const n = []; for (const w of ['orvane', 'kesh', 'kheldar', 'thane', 'tessaril', 'vell', 'vorran', 'jakku']) try { n.push(war.visitPeople(w)); } catch (e){ n.push(w + ' ' + e.message); } ok(n.every(v => v === 4), 'on any of the eight there would be somebody to answer her ' + n); }
      }
    } catch (e){ ok(false, 'stopped: ' + e.stack); }
    window.__free(); return out; }, [hero, only]);
  for (const [c, w] of r) check(c, `${hero}: ${w}`);
  const ev = (f, a) => page.evaluate(f, a), until = (f, a, t = 60000) => page.waitForFunction(f, a, { timeout: t, polling: 200 }).then(() => true, () => false);
  const hub = async () => { for (let i = 0; i < 120; i++){ if (await ev(() => GAME.G.mode === 'play' && !!GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && !GAME.G.cutscene)) return true; await ev(() => { const b = document.querySelector('#armory [data-go]'); if (b && b.offsetParent) b.click(); }); await page.waitForTimeout(300); } return false; };
  try {
    if (only.includes('visit')){
      // home by the gate's waystone
      const stone = () => ev(() => { const s = GAME.zone.gate(); GAME.player.group.position.set(s.x, s.y || 0.1, s.z + 1.4); GAME.player.vel.set(0, 0, 0); GAME.G.yaw = Math.PI; });
      const leave = async () => { await stone(); await page.waitForTimeout(700); for (let i = 0; i < 6 && !(await ev(() => document.getElementById('zonepanel').classList.contains('open'))); i++){ await stone(); await page.keyboard.press('f'); await page.waitForTimeout(500); } await ev(() => document.querySelector('#zonepanel .hb-o').click()); };
      await leave(); const on = await until(() => GAME.G.cutscene && GAME.war.visiting(), null, 8000); check(on, `${hero}: RETURN TO…, and the picture stays behind`);
      const said = []; for (let i = 0; i < 9 && on; i++){ await page.waitForTimeout(500); said.push(await ev(() => document.querySelector('.cs-say') ? document.querySelector('.cs-say').textContent : '')); if (i === 1) check(await ev(() => !GAME.player.group.visible), `${hero}: and you are not in it`); await page.keyboard.press(' '); }
      check(/ran off with your money/.test(said.join()) && /drew no fuel/.test(said.join()) && /only one world/.test(said.join()), `${hero}: she is told, she finds the hole, and she writes it down (${new Set(said).size} lines)`);
      await until(() => !GAME.war.visiting(), null, 20000); check(await hub() && await ev(() => GAME.player.group.visible && !GAME.war.visitDue('orvane')), `${hero}: and then you are home`);
      check(await ev(() => !JSON.parse(localStorage.getItem('sw_profile')).war.file.find(q => q.w === 'orvane').seen === false), `${hero}: and it is kept`);
      await ev(() => GAME.zone.startZone('orvane')); await page.waitForTimeout(1200); await leave(); await page.waitForTimeout(400); check(!(await ev(() => GAME.war.visiting())), `${hero}: the second time you just go home`); await hub();
    } else { await ev(() => GAME.hub.startHub && GAME.hub.startHub()); await hub(); }
    if (only.includes('map')){
      await ev(() => { const R = GAME.war.record(); R.orders.thane = 'near'; GAME.hub.goWing('ship'); }); await hub(); await ev(() => GAME.hub.galaxy()); await until(() => !!document.querySelector('#hubpanel .gx-map'), null, 8000);
      const card = () => ev(() => { const c = document.querySelector('#hubpanel .gx-war'); return c ? c.textContent : ''; }), world = async (w) => { await ev(w => document.querySelector('#hubpanel .gx-w[data-w="' + w + '"]').click(), w); await page.waitForTimeout(150); return card(); }, click = async (t) => { const b = await ev(t => { const b = [...document.querySelectorAll('#hubpanel .hb-o')].find(b => b.textContent.includes(t)); if (b) b.click(); return !!b; }, t); await page.waitForTimeout(150); return b; };
      const m = await ev(() => [document.querySelectorAll('#hubpanel .w-free').length, document.querySelectorAll('#hubpanel .w-held').length, !!document.querySelector('#hubpanel .gx-her')]); check(m[0] >= 2 && m[0] + m[1] === (m[0] >= 4 ? 9 : 8) && m[2], `${hero}: the map has the eight worlds of it (and her ship, once there is a way aboard), and her (${m})`);
      const a = await world('thane'), b = await world('orvane'), c = await world('jedha'); check(/expecting you: stand back/.test(a) && /rifle/.test(a) && /Get in among them/.test(a), `${hero}: what she has done, before you land: ${a.slice(0, 80)}`); check(/ran off with the money/.test(b) && !c, `${hero}: and what the Empire believes`);
      check(await click('READ HER FILE') && (await ev(() => document.querySelectorAll('#hubpanel .wf-page').length)) >= 2, `${hero}: her file, a page a world`); check(await click('BACK TO THE MAP') && await ev(() => !!document.querySelector('#hubpanel .gx-map')), `${hero}: and back`);
      // her ship: too few of them free, then enough, and then it is over (the mission itself: tools/smoke/remainder.mjs)
      const keep = await ev(() => { const R = GAME.war.record(); window.__was = {}; for (const z of ['orvane', 'kesh', 'kheldar', 'thane', 'tessaril', 'vell', 'vorran', 'jakku']){ window.__was[z] = JSON.stringify(R.zones[z] || null); if (z !== 'orvane' && z !== 'vell') R.zones[z] = { quests: {}, deeds: {} }; } return GAME.war.freeWorlds().length; }), d0 = (await world('orvane'), await world('deep')), fly = () => ev(() => [...document.querySelectorAll('#hubpanel .hb-o')].some(b => /THE REMAINDER/.test(b.textContent)));
      check(keep < 4 && /Remainder/.test(d0) && /Nobody can get you onto her yet/.test(d0) && !(await fly()), `${hero}: her ship is out there, and there is no way aboard with ${keep} free`);
      await ev(() => { const R = GAME.war.record(), E = { kesh: 'quiet', thane: 'worth', jakku: 'light' }; for (const z in E) (R.zones[z] ||= { quests: {}, deeds: {} }).quests[E[z]] = 1; }); await world('orvane'); const d1 = await world('deep'); check(/Her dock/.test(d1) && /The hall of files/.test(d1) && await fly() && await ev(() => { const h = document.querySelector('#hubpanel .gx-her'), w = document.querySelector('#hubpanel .gx-w[data-w="deep"]'); return !!h && h.style.left === w.style.left; }), `${hero}: enough of them, and who helps at which door: ${d1.slice(0, 90)}`);
      for (const how of ['burn', 'carry']){ await ev(h => GAME.war.warEnds(h), how); await world('orvane'); const d = await world('deep'), f = await ev(() => [...document.querySelectorAll('#hubpanel .hb-o')].some(b => /READ HER FILE/.test(b.textContent))); check(d && !/one page left/.test(d) && f === (how === 'carry') && !(await ev(() => !!document.querySelector('#hubpanel .gx-her'))), `${hero}: over (${how}), she is gone from the map, and ${f ? 'you have the file' : 'there is no file'}`); }
      await ev(() => { const R = GAME.war.record(); delete R.end; for (const z in window.__was){ const q = JSON.parse(window.__was[z]); if (q) Object.assign(R.zones[z], q); else R.zones[z] = { quests: {}, deeds: {} }; } });
      await world('orvane'); check(await click('THE WAY IT WAS'), `${hero}: a free world's story can be played again`);
      const q = await ev(() => { const M = GAME.PROFILE.zoneMemo; return [Object.keys(M('orvane').quests).length, GAME.war.isFree('orvane'), GAME.war.isAgain('orvane'), Object.keys(M('orvane', GAME.G.hero === 'mando' ? 'trooper' : 'mando').quests).length]; }); check(!q[0] && q[1] && q[2] && q[3] >= 2, `${hero}: as it was, for this hero, and free all the same (${q})`);
      await ev(() => GAME.zone.startZone('orvane')); await page.waitForTimeout(1500); const g = await ev(() => { const L = GAME.zone.zoneGivers(), f = GAME.war.warFile().length; const un = L.every(g => !g.done || g.moment); GAME.zone.note('quests', 'toll'); const mid = GAME.PROFILE.zoneMemo('orvane').quests.toll; GAME.zone.note('quests', 'crust'); return [L.length, un, mid, GAME.war.isAgain('orvane'), GAME.war.isFree('orvane'), GAME.war.warFile().length === f, GAME.war.visitDue('orvane')]; });
      check(g[1] && g[2] && !g[3] && g[4] && g[5] && !g[6], `${hero}: everybody asks again; ended again, it is as it is now, and she writes nothing (${g})`);
    }
  } catch (e){ check(false, `${hero}: stopped: ${e.message.slice(0, 300)}`); }
  check(!errors.length, `${hero}: no page errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 6).join('\n') : '')); await page.close();
}
for (const h of (process.env.HEROES || 'jedi,mando,trooper,six').split(',')) await run(h);
await browser.close(); console.log(failed ? 'FAIL the war' : 'PASS the war'); process.exit(failed ? 1 : 0);
