// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE APPRENTICE'S WARDROBE (data/apprentice-wardrobe.js, allies/apprentice-wear.js) — boots the BUILT game and, for each hero:
//   · their panel opens the wardrobe: a picture on every tile, a locked look says what it takes and can't be put on;
//   · one that is earned goes on there and then, at the post, is kept on the profile, and is worn in a mission and in survival;
//   · the Jedi's: the blade's colour too, the trial is played in what Tavi wears, and a look no longer earned comes off;
//   · Tavi's lightsaber is out and on the belt until there is a fight;
//   · something new to wear is said once.
//   npm run build && npm run smoke:apprentice-look       (HEROES=jedi,mando · SHOTS=<dir> saves screenshots)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), url = pathToFileURL(path.join(root, 'dist/index.html')).href, shots = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const DONE = { taken: 1, met: 1, told: 1, grown: 1, stage: 2, xp: 300, days: { take: 1, braid: 1, blade: 1, tune: 1 }, lessons: ['back', 'both'], looks: 0 };
const CASE = {
  jedi: { wing: 'training', post: [-18, -18], tabs: 4, tile: 'Guardian blue', locked: 'Consular green', why: /^Teach /, worn: { clothes: 'guardian' }, is: { jedi: { palette: { robe: 0x1e2a4a } } } },
  mando: { wing: 'pit', post: [12, -14], tabs: 3, tile: 'Forest', locked: 'Night', why: /Warrior of the Clan/, worn: { suit: 'forest' }, is: { mando: { palette: { suit: 0x33432c }, parts: { jetpack: 'standard' } } } },
  trooper: { wing: 'range', post: [12, -14], tabs: 2, tile: 'Red', locked: 'Violet', why: /Lieutenant/, worn: { paint: 'red' }, cloth: 0x9a2a24 },
};
for (const hero of (process.env.HEROES || 'jedi,mando,trooper').split(',')){
  const C = CASE[hero], errors = [], ok = (v, what) => check(v, hero + ': ' + what);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => { if (m.type() === 'error' || /wardrobe picture|apprentice picture/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_trained_' + h, '1'); localStorage.setItem('sw_camp_' + h, '1'); } } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  const until = (f, a, t = 60000) => page.waitForFunction(f, a, { timeout: t }).then(() => true, () => false);
  const clear = async (hub) => { for (let i = 0, calm = 0; i < 60 && calm < 3; i++){
    for (const s of ['#forms [data-go]', '#armory [data-go]']) if (await page.isVisible(s)) await page.$eval(s, e => e.click()).catch(() => {});
    calm = await page.evaluate((h) => GAME.G.mode === 'play' && !GAME.G.paused && !GAME.G.skillSelect && !!GAME.G.hub === h, hub) ? calm + 1 : 0; await page.waitForTimeout(500); } };
  // the look the one beside you is in, against what it should be
  const has = (o, w) => o != null && Object.entries(w).every(([k, v]) => typeof v === 'object' ? has(o[k], v) : o[k] === v);
  const beside = () => page.evaluate(() => { const n = GAME.APPRENTICE.apprenticeNow(), a = n.ally || n.second; return a && { look: a.hb && a.hb.S.state.look, cloth: a.t.cloth, eye: a.t.eye }; });
  const wears = (a) => !!a && (C.is ? has(a.look, C.is) : a.cloth === C.cloth);
  try {
    await page.goto(url); await until(() => window.GAME && GAME.G);
    await page.$eval('#hero-' + hero, e => e.click()); await page.$eval('#mode-temple', e => e.click()); await page.$eval('#goText', e => e.click()); await clear(true);
    await page.evaluate(([h, D]) => { const p = GAME.PROFILE.profileOf(h); p.sides = { ...(p.sides || {}), 'side:ledger-child': 1 }; p.cleared.refuge = 1; p.rank = 3; if (h === 'trooper') p.rank = 6;
      Object.assign(GAME.PROFILE.apprenticeOf(h), structuredClone(D), h === 'trooper' ? { who: 'BRISK' } : {}); }, [hero, DONE]);
    await page.evaluate((w) => GAME.hub.goWing(w), C.wing); ok(await until((w) => GAME.G.hub && GAME.G.hubWing === w && GAME.G.mode === 'play' && !GAME.G.paused, C.wing), 'arrived in the ready apprentice wing'); await clear(true);
    ok(await until(() => GAME.PROFILE.apprenticeOf().looks > 0, null, 20000), 'something new to wear is noticed');
    await page.evaluate((P) => { const { G, player } = GAME, q=GAME.hub.point(G.hubWing,P[0],P[1]+2.4); player.group.position.set(q.x, 0.6, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = Math.PI; }, C.post);
    await until(() => document.getElementById('hubp').classList.contains('on'), null, 20000); await page.keyboard.press('f');
    await page.locator('#hubpanel .hb-o', { hasText: 'CHANGE LOOK' }).click();
    ok(await page.locator('#hubpanel .aw-tab').count() === C.tabs, 'the wardrobe opens from their panel');
    ok(await until(() => { const t = [...document.querySelectorAll('#hubpanel .aw-pic')]; return t.length > 3 && t.every(e => /^url/.test(e.style.backgroundImage)); }), 'a picture on every tile');
    const tile = (t) => page.locator('#hubpanel .aw-tile', { hasText: t }).first(), save = () => page.evaluate(() => GAME.PROFILE.apprenticeOf().wear || {});
    await tile(C.locked).click(); await tile(C.locked).hover();
    const say = await page.locator('#hubpanel .hb-say').innerText();
    ok(C.why.test(say) && !Object.keys(await save()).length, 'a locked look stays off and says what it takes (' + say + ')');
    const was = await page.getAttribute('#hubpanel .ap-pic', 'src'); await tile(C.tile).click();
    ok(JSON.stringify(await save()) === JSON.stringify(C.worn) && await page.locator('#hubpanel .aw-tile.on', { hasText: C.tile }).count() === 1, 'an earned one goes on');
    ok(await page.getAttribute('#hubpanel .ap-pic', 'src') !== was, 'and the one at the post wears it');
    if (hero === 'jedi'){ await page.locator('#hubpanel .aw-tab', { hasText: 'Blade' }).click(); await tile('Green').click(); }
    if (shots) await page.waitForTimeout(3000), await page.screenshot({ path: path.join(shots, hero + '-wardrobe.png') });
    await page.click('#hubpanel .hb-x'); ok(await page.locator('#hubpanel .ap-grow').count() === 1, 'BACK goes back to their panel'); await page.click('#hubpanel .hb-x');
    for (const [name, go] of [['a mission', () => GAME.startMission('grassland')], ['survival', () => GAME.startEndless()]]){
      await page.evaluate(go); await clear(false); await until(() => { const n = GAME.APPRENTICE.apprenticeNow(); return n.ally || n.second; }, null, 20000);
      const a = await beside(); ok(wears(a) && (hero !== 'jedi' || a.eye === 0x3cff62), 'worn in ' + name);
    }
    if (hero === 'jedi'){   // the blade (allies/ally-blade.js): out and on the belt, lit as foes come, and out again
      await page.evaluate(() => GAME.startSandbox()); await clear(false); await until(() => GAME.APPRENTICE.apprenticeNow().ally, null, 20000);
      const blade = (lit, empty) => until(([lit, empty]) => { if (empty) for (const e of GAME.enemies.splice(0)) e.group.removeFromParent();
        const a = GAME.APPRENTICE.apprenticeNow().ally, P = a && a.hb.S.state; return !!P && P.blade.blade.visible === lit && (P.saberHand.parent === P.rig.sockets.belt) === !lit; }, [lit, empty], 40000);
      ok(await blade(false, true), 'with nobody to fight, the blade is out and the hilt on the belt');
      await page.evaluate(() => { const p = GAME.APPRENTICE.apprenticeNow().ally.group.position; for (let i = 0; i < 2; i++) GAME.spawnEnemy('grunt', { x: p.x + i, y: 0, z: p.z + 7 }); });
      ok(await blade(true, false), 'it lights as foes close in'); ok(await blade(false, true), 'and goes out once it is calm');
      await page.evaluate(() => { const a = GAME.PROFILE.apprenticeOf(); a.xp = 700; a.lessons = ['back', 'both', 'hold']; GAME.startMission('side:tavi-trial'); }); await clear(false);
      ok(await page.evaluate(() => { const L = GAME.player.look.jedi; return L.palette.robe === 0x1e2a4a && L.saber === 0x3cff62; }), 'the trial is played in what Tavi wears');
      await page.evaluate(() => { GAME.PROFILE.apprenticeOf().lessons = ['hold']; GAME.startMission('grassland'); }); await clear(false); await until(() => GAME.APPRENTICE.apprenticeNow().ally, null, 20000);
      ok(!wears(await beside()), 'a look no longer earned comes off');
    }
  } catch(e){ ok(false, e.message); }
  for (const e of errors) ok(false, e);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
