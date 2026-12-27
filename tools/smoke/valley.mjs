// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE VALLEY OUTSIDE THE TEMPLE — boots the BUILT game (dist/index.html) and walks out of the Jedi temple on foot
// (data/zones.js ZONES.tython, data/zone-tython.js, game/valley.js, world/zones/tython-plan.js):
//   · the Jedi walks under the landing platform's arch into the valley, and back up the stair into the landing platform;
//     the others reach it from their own hub's mode table, once THE GATE WAKES is closed;
//   · THE YOUNG GROVE: your own ring first, then whoever has come home; F plants, the tree stays, and it is there next visit;
//   · HOWLING RIDGE: read the tracks, get past the pack, beat the longarm, tell the warden: the storm lifts, no more packs,
//     and the younglings are out below the stair;
//   · GREATHORN MEADOW: both endings. The blade is out of a calmed beast and the herd comes down, or it is put down and
//     the meadow stays empty but for a cairn. Your side can't settle it for you;
//   · a Padawan who saw it calmed calms beasts;
//   · every quest place can be walked to from the stair.
//   npm run build && npm run smoke:valley        (HEROES=jedi only that hero, PARTS=ridge,meadow only those, SHOTS=dir pictures)

import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const page_url = pathToFileURL(path.join(root, 'dist/index.html')).href;
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const must = (ok, what) => { check(ok, what); if (!ok) throw new Error('stopped there'); };   // (nothing after it can work)

// each hero's parts start from a save of their own, so any of them can be run alone, and two run at a time
const PARTS = (process.env.PARTS || 'door,grove,ridge,meadow,padawan').split(','), jobs = (process.env.HEROES || 'jedi,mando,trooper').split(',').flatMap(h => PARTS.filter(p => p !== 'padawan' || h === 'jedi').map(p => [h, p]));
const run = async ([hero, part]) => {
  const errors = [], page = await (await browser.newContext({ viewport: { width: SHOTS ? 1280 : 640, height: SHOTS ? 720 : 360 } })).newPage();
  await page.addInitScript((q) => {
    try {
      localStorage.setItem('jpt_quality', q); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    // nothing is drawn but the pictures asked for: without a graphics card the drawing is most of a frame, and the rules don't need it
    const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer || !g.renderer) return; clearInterval(t); for (const o of [g.composer, g.renderer]){ const r = o.render.bind(o); o.render = (...a) => { if (window.__draw) r(...a); }; } }, 50);
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, SHOTS ? 'medium' : 'low');
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  const until = (fn, arg, ms = 60000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const frames = async (n = 0.3) => { const gt = await page.evaluate(() => GAME.G.gt); await until((gt) => GAME.G.gt > gt, gt + n, 120000); };
  const stand = (x, z, yaw = Math.PI, y = 0.1) => page.evaluate(([x, z, yaw, y]) => { const { G, player } = GAME; player.group.position.set(x, y, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; player.hp = 9999; G.yaw = player.faceYaw = yaw; G.pitch = 0; }, [x, z, yaw, y]);
  const face = (x, z, tx, tz) => stand(x, z, Math.atan2(tx - x, tz - z));
  const prompt = () => page.evaluate(() => document.getElementById('zoneqp').classList.contains('on') ? document.getElementById('zoneqp').textContent : '');
  const says = (re, ms = 20000) => until((s) => document.getElementById('zoneqp').classList.contains('on') && new RegExp(s).test(document.getElementById('zoneqp').textContent), re, ms);
  const tapF = async () => { await page.keyboard.down('f'); await page.waitForTimeout(350); await page.keyboard.up('f'); await frames(0.2); };
  const now = () => page.evaluate(() => GAME.zone.valleyNow());
  const shot = async (n) => { if (!SHOTS) return; await page.evaluate(() => { window.__draw = true; }); await page.waitForTimeout(2500); await page.screenshot({ path: `${SHOTS}/${hero}-${n}.png`, timeout: 120000 }); await page.evaluate(() => { window.__draw = false; }); };
  const settle = async () => { for (let k = 0; k < 30 && await page.evaluate(() => !!GAME.G.skillSelect || !!GAME.G.paused); k++){ for (const sel of ['#armory [data-go]', '#forms [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); } };
  const inZone = () => until(() => GAME.G.mode === 'play' && GAME.G.zone === 'tython' && !GAME.G.hub && !GAME.G.paused, null, 120000);
  const kill = () => page.evaluate(() => { for (const e of GAME.enemies) if (!e.dead) GAME.damageEnemy(e, 99999, null, 0, false, false); });
  const giver = (id) => page.evaluate((id) => GAME.zone.zoneGivers().find(g => g.id === id), id);
  const talk = async (id) => { const g = await giver(id); for (const [dx, dz] of [[0, 1.6], [1.6, 0], [0, -1.6], [-1.6, 0]]){ await face(g.x + dx, g.z + dz, g.x, g.z); await frames(0.5); if (await prompt()) break; } await tapF(); };
  try {
    await page.goto(page_url);
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
    // (two pages loading at once: ask again until the menu has heard)
    for (let k = 0; k < 12 && !(await page.isVisible('#goText')); k++){ await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.waitForTimeout(1500); }
    await page.$eval('#goText', el => el.click());
    await until(() => GAME.G.mode === 'play' && GAME.G.hub, null, 120000); await settle();
    // THE WAY OUT
    if (hero === 'jedi' && part === 'door'){
      await page.evaluate(() => GAME.hub.goWing('landing')); await until(() => GAME.G.hub && GAME.G.hubWing === 'landing' && !GAME.G.paused); await page.waitForTimeout(500); await settle();
      const H = await page.evaluate(() => GAME.shared.arenaHalf);
      await stand(0, -H + 12); await frames(1.2); await shot('arch');
      check(await page.evaluate(() => GAME.G.hub && !GAME.G.zone), 'jedi: near the arch, still in the temple');
      await stand(0, -H + 5); await page.keyboard.down('w');
      const out = await inZone(); await page.keyboard.up('w');
      check(out, 'jedi: walking under the arch leads out into the valley');
      if (!out) await page.evaluate(() => GAME.zone.startZone('tython'));
    } else if (hero === 'jedi') await page.evaluate(() => GAME.zone.startZone('tython'));
    else {
      const lock = await page.evaluate(() => GAME.PROFILE.profileOf().cleared['gate-wake'] || 0);
      check(!lock, `${hero}: hasn't closed THE GATE WAKES yet`);
      await page.evaluate(() => { GAME.PROFILE.profileOf().cleared['gate-wake'] = 1; GAME.zone.startZone('tython'); });
    }
    check(await inZone(), `${hero}: in the valley`); await frames(1);
    let v = await now();
    if (part === 'door'){
    const p0 = await page.evaluate(() => GAME.player.group.position.toArray());
    check(Math.abs(p0[0]) < 6 && p0[2] > 165 && p0[1] > 17, `${hero}: at the top of the stair (${p0.map(v => v.toFixed(1))})`);
    await shot('stair');
    await page.keyboard.down('w'); await until(() => GAME.player.group.position.z < 130, null, 90000); await page.keyboard.up('w'); await frames(0.6);
    const p1 = await page.evaluate(() => GAME.player.group.position.toArray());
    check(p1[2] < 131 && p1[1] < 0.6, `${hero}: walks down the stair to the grass (${p1.map(v => v.toFixed(1))})`);
    // EVERY PLACE can be walked to
    const reach = await page.evaluate(() => [['grove', -45, 126], ['knight', -86, 76], ['meadow', -118, 60], ['tracks', -116, 12], ['pack', -121, -48], ['den', -127, -80], ['lake', 64, 60], ['names', 114, 96], ['forge', 104, -100], ['stone', 2, -136]].filter(([, x, z]) => !GAME.navRoute(0, 128, x, z, 1, 90000)).map(r => r[0]));
    check(!reach.length, `${hero}: every place can be walked to from the stair${reach.length ? ': not ' + reach.join(', ') : ''}`);
    check(v.on && v.storm && !v.kids && v.herd.length === 4 && !v.trees.length && v.plants.some(p => p.id === 'you'), `${hero}: a first visit: the storm is up, the children are in, the herd is wild, the grove is bare (${JSON.stringify([v.storm, v.kids, v.herd.length, v.trees, v.plants.map(p => p.id)])})`);

    }
    const kind = hero !== 'mando';
    const again = async () => { await page.evaluate(() => GAME.zone.startZone('tython')); await inZone(); await frames(1); return now(); };
    if (part === 'grove'){   // THE YOUNG GROVE
    const ring = v.plants.find(p => p.id === 'you');
    await face(ring.x, ring.z + 2, ring.x, ring.z); await shot('grove-bare');
    check(await says('PLANT YOUR TREE'), `${hero}: an empty ring asks for your tree`); await tapF();
    check(await until(() => GAME.zone.valleyNow().trees.includes('you')), `${hero}: F plants it`);
    check(await page.evaluate(() => !!GAME.PROFILE.zoneMemo('tython').trees.you), `${hero}: and it is kept`);
    // A SECOND VISIT, with everyone home
    await page.evaluate((hero) => { const P = GAME.PROFILE.profileOf(); for (const h of ['siege', 'archive', 'refuge', 'trial-first', 'jedha', 'grass', 'mustafar', 'return', 'kast', 'throne']) P.cleared[h] = P.cleared[h] || 1; P.sides = P.sides || {}; P.sides['side:white-field'] = 1; P.sides['side:ledger-child'] = 1; P.hoth = 3; P.apprentice = Object.assign({ xp: 0, stage: 0 }, P.apprentice, { met: 1, taken: 1, who: hero === 'trooper' ? 'latch' : undefined }); }, hero);
    v = await again();
    check(v.trees.includes('you'), `${hero}: your tree is there next time`);
    check(v.plants.length >= 3, `${hero}: those who came home are waiting at the empty rings (${v.plants.map(p => p.id)})`);
    await face(-45, 136, -45, 126); await frames(3); await shot('grove-waiting');
    for (const p of v.plants){ await face(p.x + 1.7, p.z + 0.2, p.x, p.z); await frames(0.3); if (await says('HELP PLANT IT', 10000)) await tapF(); await until((id) => GAME.zone.valleyNow().trees.includes(id), p.id, 15000); }
    v = await now(); check(!v.plants.length && v.trees.length >= 4, `${hero}: every one of them planted (${v.trees})`); await face(-45, 138, -45, 126); await frames(4); await shot('grove-grown');
    }
    if (part === 'ridge'){
    // HOWLING RIDGE
    const sides = await page.evaluate(() => GAME.PROFILE.sidesWon());
    await talk('ridge'); check((await page.evaluate(() => GAME.zone.zoneQuest()))?.id === 'ridge', `${hero}: the gate warden asks for help`);
    for (const [x, z] of [[-97, 43], [-116, 12], [-111, -22]]){ await face(x + 1.2, z + 1.2, x, z); await kill(); if (x === -111) await shot('tracks'); await says('TRACKS'); await tapF(); }
    must(await until(() => GAME.zone.zoneQuest()?.i === 1, null, 10000), `${hero}: the three sets of tracks are read`);
    await stand(-118, -36); must(await until(() => { GAME.player.hp = 9999; return GAME.enemies.filter(e => e.zq === 'ridge' && !e.dead).length === 4; }, null, 30000), `${hero}: the pack is on the ridge`); await frames(1); await shot('pack'); await kill();
    must(await until(() => GAME.zone.zoneQuest()?.i === 2, null, 30000), `${hero}: past the pack`);
    await stand(-126, -68); must(await until(() => { GAME.player.hp = 9999; return GAME.enemies.some(e => e.zq === 'ridge' && e.t.body === 'longarm' && !e.dead); }, null, 30000), `${hero}: the longarm is in the den`); await frames(2); await shot('longarm');
    must(await until(() => { GAME.player.hp = 9999; return GAME.enemies.some(e => e.zq === 'ridge' && e.riled); }, null, 20000), `${hero}: and comes for whoever walks in`); await kill();
    must(await until(() => GAME.zone.zoneQuest()?.i === 3, null, 30000), `${hero}: beaten, it's back to the warden`);
    await kill(); await talk('ridge'); must(await until((n) => !GAME.zone.zoneQuest() && GAME.PROFILE.sidesWon() === n + 1, sides, 10000), `${hero}: the ridge is put right, and it counts as a side mission`);
    must(await until(() => { const v = GAME.zone.valleyNow(); return !v.storm && v.kids > 0; }, null, 60000), `${hero}: the storm lifts and the children come out`);
    await face(2, 130, 8, 117); await frames(2); await shot('children');
    await stand(-118, -36); await frames(6); check(await page.evaluate(() => GAME.zone.zonePatrols()) === 0, `${hero}: no more packs come`);
    v = await again(); check(!v.storm && v.kids > 0, `${hero}: and it is so next time too`);
    }
    if (part === 'meadow'){
    // GREATHORN MEADOW: the Jedi and the trooper let it live, the Mandalorian puts it down
    await talk('meadow'); check((await page.evaluate(() => GAME.zone.zoneQuest()))?.id === 'meadow', `${hero}: the young knight tells of the bull`);
    await stand(-103, 68, -2.2);
    must(await until(() => { GAME.player.hp = 9999; return GAME.zone.valleyNow().wild; }, null, 30000), `${hero}: the wild greathorn is in the meadow`);
    must(await until(() => { GAME.player.hp = 9999; const e = GAME.enemies.find(e => e.zq === 'meadow'); return e && e.b && e.b.do !== 'graze'; }, null, 30000), `${hero}: and goes for whoever is on the path`); await shot('greathorn');
    const hp = await page.evaluate(() => { const e = GAME.enemies.find(e => e.zq === 'meadow'), h = e.hp; GAME.damageEnemy(e, 100, null, 0, false, false, { ally: true }); return h - e.hp; });
    check(hp < 40, `${hero}: your side hardly hurts it (${hp.toFixed(0)} of 100)`);
    if (kind){
      await page.evaluate(() => { const e = GAME.enemies.find(e => e.zq === 'meadow'); e.sootheT = GAME.G.gt + 30; const p = e.group.position; GAME.player.group.position.set(p.x + 2.8, 0.1, p.z); });
      const hold = () => page.evaluate(() => { const e = GAME.enemies.find(e => e.zq === 'meadow' && !e.dead); if (e){ e.sootheT = GAME.G.gt + 30; const p = e.group.position; GAME.player.group.position.set(p.x + 2.8, 0.1, p.z); GAME.G.yaw = -Math.PI / 2; } });
      await hold(); check(await says('PULL THE BLADE OUT'), `${hero}: while it stands calm, the blade can be pulled`); await shot('blade'); await hold(); await tapF();
      must(await until(() => !GAME.zone.zoneQuest() && !!(GAME.PROFILE.zoneMemo('tython').deeds || {})['meadow:calmed'], null, 10000), `${hero}: the blade is out and it lives`);
      must(await until(() => { const h = GAME.zone.valleyNow().herd; return h.length === 5 && h.every(c => c.trek); }, null, 40000), `${hero}: the whole herd sets off for the temple`); await shot('herd-leaves');
      const at = await page.evaluate(() => GAME.zone.valleyNow().herd[0]); await stand(-24, 92); 
      must(await until(() => { GAME.player.hp = 9999; return GAME.zone.valleyNow().herd.every(c => !c.trek && c.z > 80 && Math.abs(c.x) < 42); }, null, 240000), `${hero}: and is grazing below it (${JSON.stringify(await page.evaluate(() => GAME.zone.valleyNow().herd.map(c => [Math.round(c.x), Math.round(c.z), c.trek])))})`);
      await face(6, 122, 2, 98); await frames(2); await shot('herd-home');
    } else {
      await kill(); must(await until(() => !GAME.zone.zoneQuest() && !!(GAME.PROFILE.zoneMemo('tython').deeds || {})['meadow:killed'], null, 20000), `${hero}: it is put down`);
      must(await until(() => { const v = GAME.zone.valleyNow(); return v.cairn; }, null, 60000), `${hero}: a cairn stands where it fell`); await face(-93, 67, -98, 62); await frames(1); await shot('cairn');
      must(await until(() => !GAME.zone.valleyNow().herd.length, null, 180000), `${hero}: and the herd is gone`);
    }
    v = await again(); check(kind ? v.herd.length === 5 && v.herd.every(c => c.z > 80) : v.cairn && !v.herd.length, `${hero}: and it is so next time too`);
    }
    if (part === 'padawan'){   // WHAT TAVI LEARNED FROM IT
    const wild = (deed) => page.evaluate((deed) => { const P = GAME.PROFILE.profileOf(), m = GAME.PROFILE.zoneMemo('tython'); P.apprentice = Object.assign({ xp: 0, stage: 0 }, P.apprentice, { met: 1, taken: 1 }); m.quests = { ridge: 1, meadow: 1 }; m.deeds = deed ? { 'meadow:calmed': 1 } : { 'meadow:killed': 1 }; GAME.zone.startZone('tython'); }, deed);
    const met = async () => { await inZone(); await frames(2); await stand(-30, 74); await frames(2);
      await page.evaluate(() => { const p = GAME.player.group.position; for (let i = 0; i < 2; i++){ GAME.spawnEnemy('hound', p.clone().add({ x: 5 + i * 2, y: 0, z: -4 }), { pack: 'test', packN: 2 }); const e = GAME.enemies[GAME.enemies.length - 1]; e.hp = e.maxHp = 5000; } window.__soft = 0; window.__watch = setInterval(() => { GAME.player.hp = 9999; if (GAME.enemies.some(e => e.sootheT > GAME.G.gt)) window.__soft = 1; }, 50); }); };
    await wild(true); await met(); check(await until(() => GAME.squad.allies.some(a => a.apprentice || a.hero === 'jedi' || /TAVI/i.test(a.name || '')), null, 20000), 'jedi: Tavi comes along into the valley');
    check(await until(() => window.__soft === 1, null, 60000), 'jedi: Tavi calms a beast that comes at you, having seen you do it');
    await page.evaluate(() => clearInterval(window.__watch)); await wild(false); await met(); await frames(12);
    check(await page.evaluate(() => !window.__soft), 'jedi: and does not, if the bull was put down');
    }
    // THE WAY BACK
    if (part !== 'door'){ for (const e of [...new Set(errors)].slice(0, 6)) check(false, `${hero}: ${e}`); return page.close(); }
    if (hero === 'jedi'){
      await stand(0, 171, 0, 18.1); await page.keyboard.down('w'); const home = await until(() => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.zone && !GAME.G.paused, null, 120000); await page.keyboard.up('w');
      check(home && await page.evaluate(() => GAME.G.hubWing === 'landing'), 'jedi: up the stair and through the door is the landing platform'); await frames(1);
      const h = await page.evaluate(() => [GAME.player.group.position.x, GAME.player.group.position.z, GAME.shared.arenaHalf]); check(Math.abs(h[0]) < 8 && h[1] < -h[2] + 16, `jedi: in under the arch (${h.map(v => v.toFixed(1))})`); await shot('home');
    }
  } catch (e){ check(false, `${hero}: ${e.message}`); }
  for (const e of [...new Set(errors)].slice(0, 6)) check(false, `${hero}: ${e}`);
  await page.close();
};
const next = async () => { while (jobs.length) await run(jobs.shift()); };
await Promise.all([next(), next()]);
await browser.close();
process.exit(failed ? 1 : 0);
