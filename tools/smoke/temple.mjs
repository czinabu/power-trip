// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HUB SMOKE TEST — boots the BUILT game (dist/index.html) and walks each hero's hub (game/hub.js, data/hub.js HERO_HUB: the
// hidden temple on Tython, the clone citadel on Kamino…), whose wings share the temple's plan and station spots:
//   · in from the title screen's tile, the station prompt at the temple map, H opens its panel, fast travel to a wing;
//   · walking through a great door reaches the next wing; linked Temple corridors retain the same arena;
//   · the forge's saber builder and forms page open on their own, no pause screen behind them;
//   · every station's mode launches from its panel (the council's arcade, the sandbox, survival, the training grounds)
//     and RETURN TO THE TEMPLE brings the run back to it; the codex and the forge's customizer open over it and close
//     back into it.
// Fails on any page error or console error, or a step that doesn't land where it should.
//   npm run build && npm run smoke:temple

import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { TEMPLE_LAYOUT as LINK } from '../../src/data/temple-layout.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const page_url = pathToFileURL(path.join(root, 'dist/index.html')).href;
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const HEROES = (process.env.HEROES || 'jedi,mando,trooper,six').split(',');
// each hub's wings by their part in the plan, and the names the checks look for (a hub missing here walks as the temple)
const PLANS = {
  temple: { hall: 'hall', council: 'council', training: 'training', archives: 'archives', forge: 'forge', map: 'TEMPLE MAP', councilName: 'THE COUNCIL CHAMBER' },
  kamino: { hall: 'deck', council: 'warroom', training: 'range', archives: 'halls', forge: 'armory', map: 'FACILITY MAP', councilName: 'THE WAR ROOM' },
  // (the covert's stations stand at spots of their own: where to stand, [x, z, yaw], for each one that moved)
  covert: { hall: 'forge', council: 'clan', training: 'pit', archives: 'vault', forge: 'forge', map: 'COVERT MAP', councilName: 'THE CLAN HALL',
    at: { map: [14, 25.5, Math.PI], proving: [-4, 24.6, Math.PI], grounds: [-4, -19.4, Math.PI], bench: [-8, 23.5, Math.PI] } },
  // (the Sith's: the black table stands in the fire hall itself, and the study has the books)
  academy: { hall: 'hall', council: 'study', training: 'floor', archives: 'study', forge: 'longroom', table: 'hall', map: 'ACADEMY MAP', councilName: 'VEXIS\'S STUDY',
    at: { map: [9, 20, Math.PI], table: [0, -2.6, Math.PI], proving: [-14, 18.6, 0], grounds: [-14, -18.4, Math.PI], bench: [-7.4, -14.8, Math.PI] } },
};
const AT = { map: [0, 5, Math.PI], proving: [-6, 16, 0], grounds: [-6, -16, Math.PI], bench: [0, 3, 0] };

for (const hero of HEROES){
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert', 'academy']) localStorage.setItem('sw_hubwelcome_' + h, '1');   // (the hubs' first-visit welcome: game/hub-welcome.js has its own suite)
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
    // (pictures sent in play from a canvas that the graphics card painted itself: checked after the walk round the rooms)
    const P = WebGL2RenderingContext.prototype, slow = window.__fromCard = [];
    for (const k of ['texImage2D', 'texSubImage2D']){ const o = P[k]; P[k] = function(...a){
      const s = a[a.length - 1]; if (s instanceof HTMLCanvasElement && s.width * s.height >= 65536 && window.GAME && GAME.G.mode === 'play' && document.getElementById('boot').hidden && s.getContext('2d')?.getContextAttributes().willReadFrequently === false) slow.push(s.width + ' x ' + s.height);
      return o.apply(this, a); }; }
  });
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  const inHub = (wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && (!w || GAME.G.hubWing === w), wing, { timeout: 60000 }).then(() => true, () => false);
  const stand = (x, z, yaw) => page.evaluate(([x, z, yaw, links]) => { const { G, player } = GAME, r=G.hub&&G.templeLinked&&links[G.hubWing]; player.group.position.set(x+(r?.x||0), 0.6, z+(r?.z||0)); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; G.yaw = player.faceYaw = yaw; }, [x, z, yaw, LINK]);   // (a little up: onto a dais, not pushed off its edge)
  // fast travel to a wing (none when already there: a run comes back to the wing it left from)
  const travel = async (w) => { if (await page.evaluate((w) => GAME.G.hubWing === w, w)) return inHub(w); await page.evaluate((w) => GAME.hub.goWing(w), w); return inHub(w); };
  const panelUp = () => page.evaluate(() => document.getElementById('hubpanel').classList.contains('open'));
  // stand at a station and tap F: its panel opens, and the option named `label` is clicked
  const station = async (x, z, yaw, label) => {
    // (the game's own frames place the hero and raise the prompt: a slow software renderer takes a while over them)
    await stand(x, z, yaw);
    const gt = await page.evaluate(() => GAME.G.gt);
    await page.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, { timeout: 20000 }).catch(() => {});
    await page.keyboard.press('f');
    if (label !== null) await page.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, { timeout: 5000 }).catch(() => {});
    // (a station with one page opens it straight away, with no list to pick from: label null)
    if (label === null) return page.waitForFunction(() => document.querySelector("#codex.open"), null, { timeout: 10000 }).then(() => true, () => false);
    if (!(await panelUp())){ console.log('  (no panel:', await page.evaluate(() => JSON.stringify({ wing: GAME.G.hubWing, p: GAME.player.group.position, yaw: GAME.G.yaw, prompt: document.getElementById('hubp').textContent, paused: GAME.G.paused, sk: GAME.G.skillSelect, mode: GAME.G.mode, ov: document.getElementById('overlay').style.display, ovc: document.getElementById('overlay').className, card: GAME.G.cardUp, cut: GAME.G.cutscene, hub: GAME.G.hub, gt: GAME.G.gt, loading: !document.querySelector('#boot, #loading')?.hidden })) + ')'); return false; }
    // (`wing:<id>` is a wing's button on the hub map: ui/hub-map.js)
    const o = label.startsWith('wing:') ? page.locator('#hubpanel .hm-wing[data-w="' + label.slice(5) + '"][data-i]') : page.locator('#hubpanel .hb-o', { hasText: label }).first();
    if (!(await o.count())) return false;
    await o.click(); return true;
  };
  // the Jedi's forms page (or the Mando's armory) before the fight: FIGHT
  const fight = async () => {
    for (let i = 0; i < 40 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
      for (const sel of ['#forms [data-go]', '#armory [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
  };
  const runs = (pred) => page.waitForFunction(pred, null, { timeout: 120000 }).then(() => true, () => false);
  // pause the run, RETURN TO THE TEMPLE, confirm
  const backToTemple = async (what) => {
    await page.waitForTimeout(800);
    await page.evaluate(() => { document.getElementById('overlay').style.display = 'flex'; GAME.G.paused = true; GAME.setOverlayState('pause'); });   // (the pause screen, as Tab brings it up)
    await page.waitForTimeout(300);
    const shown = await page.isVisible('#templeBtn');
    check(shown, `${hero}: ${what} offers RETURN TO THE TEMPLE`);
    if (!shown){ await page.evaluate(() => GAME.hub.startHub()); return; }
    await page.click('#templeBtn'); await page.waitForTimeout(200);
    if (await page.isVisible('#homeYes')) await page.click('#homeYes');
    check(await inHub(), `${hero}: back in the temple from ${what}`);
    const gt = await page.evaluate(() => GAME.G.gt);
    check(await page.waitForFunction((gt) => GAME.G.gt > gt + 0.1, gt, { timeout: 20000 }).then(() => true, () => false), `${hero}: the temple runs after ${what}`);
  };
  try {
    await page.goto(page_url);
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
    if (hero === 'six') await page.evaluate(() => { const p = GAME.PROFILE.profileOf('six'); for (const id of ['quiet-ship', 'other-door', 'ash-road', 'seven']) p.cleared[id] = 1; });   // (their sandbox opens after Seven)
    await page.$eval('#hero-' + hero, el => el.click());
    await page.$eval('#mode-temple', el => el.click());
    await page.click('#goText');
    check(await inHub(), `${hero}: the hub tile opens the hub`);
    const hubId = await page.evaluate(() => GAME.G.hubId), P = PLANS[hubId] || PLANS.temple;
    console.log(`  (${hero} walks the ${hubId} hub)`);
    check(await inHub(P.hall), `${hero}: the hub opens on its start wing`);
    check(await page.evaluate(() => !GAME.G.waveTotal && !GAME.enemies?.length), `${hero}: no foes in the temple`);

    // the TEMPLE MAP: prompt, panel, fast travel
    const at = (k) => (P.at && P.at[k]) || AT[k];
    await stand(...at('map'));   // (the prompt can take a beat on a slow machine: up to 30 s)
    check(await page.waitForFunction((m) => document.getElementById('hubp').classList.contains('on') && document.getElementById('hubp').textContent.includes(m), P.map, { timeout: 30000 }).then(() => true, () => false), `${hero}: the station prompt shows at the hub map`);
    check(await station(...at('map'), 'wing:' + P.council), `${hero}: F opens the hub map, and the council's wing on it is a button`);
    check(await inHub(P.council), `${hero}: fast travel to the council chamber`);

    // walk out through the council's door to the hall: the hall loads, arriving at its own door back to the council
    const OUT = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    const doorOf = (from, to) => page.evaluate(([from, to]) => Object.entries(GAME.hub.wings[from].doors).find(([, t]) => t === to)?.[0], [from, to]);
    const half = () => page.evaluate(links => (GAME.G.templeLinked&&links[GAME.G.hubWing]?.half) || GAME.shared?.arenaHalf || 32, LINK);
    const walk = async (from, to) => {
      const [ox, oz] = OUT[await doorOf(from, to)], H = await half(), [bx, bz] = OUT[await doorOf(to, from)];
      const continuous=await page.evaluate(([to,links])=>GAME.G.templeLinked&&!!links[to],[to,LINK]);
      if(continuous){
        await stand(ox*(H-5),oz*(H-5),Math.atan2(ox,oz));
        const root=await page.evaluate(()=>GAME.shared.arenaGroup.uuid);
        await page.keyboard.down('w');
        try{check(await inHub(to),hero+': walks through linked corridor '+from+' to '+to);}
        finally{await page.keyboard.up('w');}
        check(await page.evaluate(root=>GAME.shared.arenaGroup.uuid===root,root),hero+': continuous walk preserves arena');
        return;
      }
      await stand(ox * (H - 2), oz * (H - 2), Math.atan2(ox, oz)); await page.waitForTimeout(200);
      check(await inHub(to), `${hero}: walking through a door loads the wing beyond (${from} to ${to})`);
      check(await page.evaluate(([bx,bz,links]) => {const {G,player,shared}=GAME,p=player.group.position,r=G.templeLinked&&links[G.hubWing];return (p.x-(r?.x||0))*bx+(p.z-(r?.z||0))*bz>(r?.half||shared.arenaHalf)-14;}, [bx,bz,LINK]), `${hero}: arriving at the door back`);
    };
    await walk(P.council, P.hall);
    // the TEMPLE: the landing platform leads in through the council, and the rooms go all the way round the hall
    if (hubId === 'temple'){
      await travel('landing');
      // (the first frames here, in full: a player gets them behind the loading screen, but the tests draw only a tenth of all frames)
      await page.evaluate(() => new Promise(ok => { let n = 4; window.__drawAll = 1; const f = () => { if (n--) return requestAnimationFrame(f); window.__drawAll = 0; window.__fromCard.length = 0; ok(); }; f(); }));
      for (const [from, to] of [['landing', 'council'], ['council', 'hall'], ['hall', 'archives'], ['archives', 'trophies'], ['trophies', 'council'], ['council', 'forge'], ['forge', 'training'], ['training', 'hall']]) await walk(from, to);
      // the rooms are built while you walk: their floors and signs are painted in main memory (engine/paper.js), or Windows holds the picture up for each
      const slow = await page.evaluate(() => window.__fromCard);
      check(!slow.length, `${hero}: nothing painted for a room on the way has to be read back from the graphics card${slow.length ? ': ' + slow.join(', ') : ''}`);
    }

    // the COUNCIL TABLE: an arcade mission, and back
    check(await travel(P.table || P.council), `${hero}: travel back to the council`);
    check(await station(...((P.at && P.at.table) || [0, 7, Math.PI]), 'CHALLENGE'), `${hero}: the council table lists the modes`);
    await fight();
    check(await runs(() => GAME.G.mode === 'play' && !GAME.G.hub && GAME.G.mission), `${hero}: the council table launches an arcade mission`);
    await backToTemple('a mission');

    // the TRAINING WING: sandbox, survival, the training grounds
    check(await travel(P.training), `${hero}: travel to the training wing`);
    check(await station(12, 0, Math.PI / 2, 'THE SANDBOX'), `${hero}: the sparring hall offers the sandbox`);
    await fight();
    check(await runs(() => GAME.G.mode === 'play' && !GAME.G.hub && GAME.G.sandbox), `${hero}: the sandbox launches`);
    await page.evaluate(() => { const p = document.getElementById('sandbox'); if (p && p.classList.contains('open')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    await backToTemple('the sandbox');
    await travel(P.training);
    check(await station(...at('proving'), 'SURVIVAL'), `${hero}: the proving ground offers survival`);
    await fight();
    check(await runs(() => GAME.G.mode === 'play' && !GAME.G.hub && GAME.G.endless), `${hero}: survival launches`);
    await backToTemple('survival');
    await travel(P.training);
    check(await station(...at('grounds'), 'TRAINING GROUNDS'), `${hero}: the training grounds station`);
    check(await runs(() => GAME.G.mode === 'play' && !GAME.G.hub && GAME.G.training), `${hero}: training launches`);
    await page.evaluate(() => { const b = document.getElementById('lessonboard'); if (b) b.classList.remove('open'); });
    await backToTemple('training');

    // the DOJO, joined to the training wing: in through its north door, held there while a fight is on, and back out to the same door
    if (hubId === 'temple'){
      await page.evaluate(() => GAME.setSandboxMap && localStorage.setItem('sw_sandbox_map', 'grassland'));   // (the map picked last in the sandbox: the door leads to the dojo all the same)
      const wingHalf = await half(), dojo = () => GAME.G.mode === 'play' && GAME.G.sandbox && !GAME.G.paused && GAME.arena().layout === 'dojo';
      await stand(0, -(wingHalf - 2), Math.PI);
      check(await runs(dojo), `${hero}: the training wing's north door leads into the dojo`);
      const D = await page.evaluate(() => ({ ...GAME.shared.roomDoor, px: GAME.player.group.position.x, pz: GAME.player.group.position.z }));
      check(Math.hypot(D.px - D.x, D.pz - D.z) < 8, `${hero}: ...arriving just inside its door`);
      const frames = () => page.evaluate(() => GAME.G.gt).then(gt => page.waitForFunction((gt) => GAME.G.gt > gt + 0.3, gt, { timeout: 20000 }));
      await page.evaluate(() => GAME.sandboxSpawn('grunt'));
      await stand(D.x, D.z - 0.8, 0); await frames();
      check(await page.evaluate(() => GAME.G.sandbox && !GAME.G.hub), `${hero}: the door doesn't take you out of a fight`);
      await page.evaluate(() => GAME.sandboxClear()); await stand(D.x, D.z - 9, 0); await frames();
      await stand(D.x, D.z - 0.8, 0);
      check(await inHub(P.training), `${hero}: with the floor clear, it leads back to the training wing`);
      check(await page.evaluate(() => GAME.player.group.position.z < -((GAME.G.templeLinked ? GAME.hub.wings.training.level.arena/2 : GAME.shared.arenaHalf) - 14)), `${hero}: ...at the dojo's door`);
    }

    // the ARCHIVES: the codex over the temple, and closed back into it
    check(await travel(P.archives), `${hero}: travel to the archives`);
    check(await station(3, 0, -Math.PI / 2, null), `${hero}: the archive terminal offers the codex`);
    await page.waitForTimeout(400);
    check(await page.evaluate(() => GAME.G.hub && GAME.G.paused && GAME.G.mode === 'play'), `${hero}: the codex opens over the temple`);
    check(await page.evaluate(() => !document.getElementById('goText').checkVisibility({ visibilityProperty: true })), `${hero}: no pause screen behind the codex`);

    // the FORGE: the customizer, DONE comes back to the forge
    await page.click('#cxclose');
    check(await inHub(P.archives), `${hero}: closing the codex goes back to the archives`);
    await travel(P.forge);
    check(await inHub(P.forge), `${hero}: into the forge`);
    check(await station(...at('bench'), 'CUSTOMIZE YOUR HERO'), `${hero}: the forge bench offers the customizer`);
    await page.waitForTimeout(500);
    check(await page.evaluate(() => document.getElementById('overlay').classList.contains('customizing')), `${hero}: the customizer opens`);
    // APPEARANCE | LOCKER / FORGE: the tab turns to the hero's bench and back, still at the forge (ui/page-tabs.js). The Jedi's
    // customizer has no tabs, on purpose: the saber is built only in the saber builder, checked below
    if (hero === 'jedi' || hero === 'six') check(await page.locator('#czpage [data-pg]').count() === 0, `${hero}: the customizer has no bench tab`);
    else {
      await page.click('#czpage [data-pg="bench"]');
      await page.waitForTimeout(300);
      check(await page.evaluate(() => { const o = document.getElementById('overlay');
        return !o.classList.contains('customizing') && o.classList.contains('kitbench'); }), `${hero}: the bench tab opens the hero's bench`);
      await page.click('.pg-tabs [data-pg="look"]:not(#czpage *)');
      await page.waitForTimeout(300);
      check(await page.evaluate(() => GAME.G.mode === 'menu' && document.getElementById('overlay').classList.contains('customizing')), `${hero}: the appearance tab comes back to the customizer, not the forge`);
    }
    await page.click('#czdone');
    check(await inHub(P.forge), `${hero}: DONE goes back to the forge`);
    if (hero === 'jedi'){
      // the SABER BUILDER, its own screen, and back
      check(await station(...at('bench'), 'BUILD YOUR LIGHTSABER'), `${hero}: the forge bench offers the saber builder`);
      check(await page.waitForFunction(() => document.body.classList.contains('saber-builder'), null, { timeout: 10000 }).then(() => true, () => false), `${hero}: the builder opens`);
      check(await page.evaluate(() => !document.getElementById('overlay').classList.contains('customizing')), `${hero}: the builder is not the customizer`);
      await page.click('#ceremony [data-done]');
      check(await inHub(P.forge), `${hero}: the builder's DONE goes back to the forge`);
    }
    if (hero === 'jedi' || hero === 'six'){
      // FORMS & MASTERY over the temple, with no pause screen behind it
      check(await station(...at('bench'), 'FORMS & MASTERY'), `${hero}: the forge bench offers forms & mastery`);
      await page.waitForTimeout(500);
      check(await page.evaluate(() => document.getElementById('forms').classList.contains('open') && !document.getElementById('goText').checkVisibility({ visibilityProperty: true })), `${hero}: forms & mastery opens with no pause screen behind it`);
    }
  } catch(e){ check(false, `${hero}: ${e.message}`); }
  const errs = [...new Set(errors)];
  check(!errs.length, `${hero}: no page or console errors` + (errs.length ? '\n  ' + errs.slice(0, 8).join('\n  ') : ''));
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
