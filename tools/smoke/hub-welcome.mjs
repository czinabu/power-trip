// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HUB WELCOME SMOKE TEST — the first visit to each hero's hub (game/hub-welcome.js, data/hub-welcome.js), on the BUILT game:
//   · a fresh save file walking into the hub is greeted once the wing's name has faded, with nothing over the screen and
//     nothing held: the starter questline comes up top right (ui/questline.js), a beacon at its first step;
//   · its steps are done by going to them, in any order, the beacon and the door following the next one left, and the
//     last waits for a first run;
//   · after a reload it is still there, without the hello, and training leaves it open; a real run closes it for good;
//   · the map's WHAT'S WHERE card and SHOW ME AROUND are errands: opening some other station ends them;
//   · a second save file is welcomed afresh; one welcomed before the questline existed has none to finish;
//   · coming home with something new opened, it joins the list (game/hub-news.js) and stays until you've been, once; a
//     save from before the news isn't told what it already has.
// SHOTS=dir saves screenshots of the greeting, the tour and the card. Fails on any page error or console error.
//   npm run build && npm run smoke:welcome   (HEROES=jedi,mando,trooper)

import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { serveGame } from '../serve-game.mjs';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const page_url = await serveGame();   // (it reloads, and what the file saved has to be there)
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const HEROES = (process.env.HEROES || 'jedi,mando,trooper').split(',');

for (const hero of HEROES){
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => {
    try {
      if (sessionStorage.getItem('smoke_init')) return;   // (once: a reload keeps what the file saved)
      sessionStorage.setItem('smoke_init', '1');
      localStorage.clear();
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
    } catch(e){}
  });
  await page.addInitScript(() => { Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); }; });
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-' + name + '.png') }); };
  const inHub = (wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, { timeout: 60000 }).then(() => true, () => false);
  const cardUp = (ms = 45000) => page.waitForFunction(() => document.querySelector('#hubpanel.open .hw-box'), null, { timeout: ms }).then(() => true, () => false);
  const st = () => page.evaluate(() => GAME.hub.welcome.state);
  const list = () => page.evaluate(() => document.getElementById('questline').classList.contains('on') ? document.getElementById('questline').textContent : '');
  const settled = () => page.waitForFunction(() => { const s = GAME.hub.welcome.state; return !s.wait; }, null, { timeout: 60000 }).then(() => frames());   // (whatever was going to come up has)
  const stand = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const { G, player } = GAME; player.group.position.set(x, 0.6, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; G.yaw = player.faceYaw = yaw; }, [x, z, yaw]);
  const frames = async (n = 0.3) => { const gt = await page.evaluate(() => GAME.G.gt); await page.waitForFunction(([gt, n]) => GAME.G.gt > gt + n, [gt, n], { timeout: 20000 }).catch(() => {}); };
  const enter = async () => {
    await page.$eval('#hero-' + hero, el => el.click());
    await page.$eval('#mode-temple', el => el.click()); await page.click('#goText');
    return inHub();
  };
  try {
    await page.goto(page_url);
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
    check(await enter(), `${hero}: into the hub`);
    const hubId = await page.evaluate(() => GAME.G.hubId);
    const greeted = () => page.waitForFunction(() => GAME.hub.welcome.state.greet && document.getElementById('questline').classList.contains('on'), null, { timeout: 60000 }).then(() => true, () => false);
    check(await greeted(), `${hero}: a fresh file is greeted on arrival (${hubId})`);
    check(/Welcome to/.test(await list()) && /Follow the light/.test(await list()), `${hero}: the guide's hello, over the first step`);
    check(await page.evaluate(() => !document.getElementById('hubpanel').classList.contains('open') && !GAME.G.skillSelect && !GAME.G.paused), `${hero}: nothing covers the hub or holds the hero`);
    check(await page.evaluate(() => { const r = document.getElementById('questline').getBoundingClientRect(); return r.right > innerWidth - 60 && r.top < 80 && r.width < innerWidth * 0.4 && !document.getElementById('tutor').classList.contains('on'); }), `${hero}: the questline sits top right, and nothing on the left`);
    check((await st()).seen && (await st()).beacon && (await st()).kind === 'first', `${hero}: the welcome is seen, a beacon lights the first step`);
    await shot('greeting');

    // every step but the last, the second one first: they count in any order
    const stops = await page.evaluate(() => GAME.hub.welcome.stops);
    const goTo = async (s) => {
      if (await page.evaluate((w) => GAME.G.hubWing !== w, s.wing)){ await page.evaluate((w) => GAME.hub.goWing(w), s.wing); check(await inHub(s.wing), `${hero}: into ${s.wing}`); }
      const q = await page.evaluate(({wing,id}) => { const a=GAME.hub.wings[wing].stations.find(t=>t.id===id); if(!a) throw Error('Missing authored welcome station '+id); return {...GAME.hub.point(wing,a.x,a.z+(a.z>0?-1.5:1.5)), yaw:a.z>0?Math.PI:0}; },s);
      await stand(q.x,q.z,q.yaw);
      await frames(0.4);
    };
    const doneIds = async () => (await st()).rows.filter(r => r.done).map(r => r.id);
    await goTo(stops[1]);
    check((await doneIds()).includes(stops[1].id), `${hero}: a step done out of turn counts`);
    // a reload in the middle: the list is as it was left, and nobody says hello again
    await page.reload();
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
    check(await enter(), `${hero}: back into the hub after a reload`);
    await page.waitForFunction(() => GAME.hub.welcome.state.kind === 'first', null, { timeout: 60000 }).catch(() => {}); await frames();
    check((await doneIds()).includes(stops[1].id) && !(await st()).greet, `${hero}: the questline is still there, as it was left, without the hello`);
    for (const s of stops.slice(0, -1)) if (!(await doneIds()).includes(s.id)) await goTo(s);
    check((await doneIds()).length === stops.length - 1, `${hero}: every step but the last is done`);
    const end = stops[stops.length - 1];
    if (await page.evaluate((w) => GAME.G.hubWing !== w, end.wing)){
      check(/Through the .* door/.test(await list()), `${hero}: the last step is in another wing: the list points to the door`);
      await shot('door');
      // Follow each actual beacon-led corridor, including intermediate
      // wings. The old one-door trigger no longer changes an entire arena.
      for(let hop=0;hop<8&&await page.evaluate(w=>GAME.G.hubWing!==w,end.wing);hop++){
        const door=await page.evaluate(()=>{
          const {hub,G}=GAME,w=G.hubWing,t=hub.local(hub.welcome.target.x,hub.welcome.target.z),H=hub.half-1.5;
          const x=Math.abs(t.x)>Math.abs(t.z)?Math.sign(t.x):0,z=x?0:Math.sign(t.z);
          const side=x>0?'e':x<0?'w':z>0?'s':'n';
          return {...hub.point(w,x*H,z*H),yaw:Math.atan2(x,z),next:hub.wings[w].doors[side]};
        });
        if(!door.next){check(false,hero+': beacon does not point to an authored entrance');break;}
        await stand(door.x,door.z,door.yaw);
        await page.keyboard.down('w');
        let arrived=false;
        try { arrived=await inHub(door.next); check(arrived,hero+': through the door to '+door.next); }
        finally { await page.keyboard.up('w'); }
        if(!arrived)break;
        await frames();
      }
      check(await inHub(end.wing),hero+': reached the final welcome wing');
      await frames();
      check(!/Through the/.test(await list()) && (await st()).beacon, `${hero}: ...where the beacon is at the station`);
    }
    await goTo(end);
    check((await st()).there && !(await doneIds()).includes(end.id), `${hero}: the last step waits for the first run`);
    await shot('last-step');

    // training isn't that run: its own panel, no list and no beacon in it, and the questline still open at home
    await page.evaluate(() => GAME.hub.launch('training'));
    check(await page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.training && !GAME.G.hub, null, { timeout: 120000 }).then(() => true, () => false), `${hero}: training launches`);
    await page.waitForTimeout(600);
    check(!(await st()).kind && !(await st()).beacon && !(await list()), `${hero}: the questline steps aside for it`);
    const openFirst = () => page.evaluate((h) => { const q = JSON.parse(localStorage.getItem('sw_hubquest_' + h)); return !!(q && q.first); }, hubId);
    check(await openFirst(), `${hero}: ...and is still open`);
    // a real run is
    await page.evaluate(() => GAME.startMission('hoth'));
    check(await page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.mission, null, { timeout: 120000 }).then(() => true, () => false), `${hero}: a first mission sets off`);
    check(!(await openFirst()), `${hero}: ...which closes it`);

    // home again on that file: no hello, no list; the map's WHAT'S WHERE and SHOW ME AROUND
    await page.reload();
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
    check(await enter(), `${hero}: back into the hub`);
    await settled();
    check(!['first', 'around'].includes((await st()).kind) && !(await st()).greet, `${hero}: a welcomed file isn't greeted again (${(await st()).kind || 'nothing up'})`);
    check(await page.evaluate(() => GAME.hub.welcome.open()), `${hero}: WHAT'S WHERE opens on asking`);
    check(await cardUp(3000), `${hero}: ...the card of every place`);
    const rows = await page.$$eval('#hubpanel .hw-row', r => r.length);
    check(rows >= 5, `${hero}: the card lists the hub's places (${rows})`);
    check(await page.$$eval('#hubpanel .hw-pin', r => r.flatMap(p => p.dataset.ps.trim().split(' ')).length) === rows && await page.$$eval('#hubpanel .hw-plan .hw-you', r => r.length) === 1, `${hero}: the hub's plan pins every place, and where you stand`);
    await page.waitForTimeout(300); await shot('whats-where');
    // a place picked on the card: a light leads there (the first tile: the missions, in another wing)
    await page.locator('#hubpanel .hw-row').first().click(); await frames();
    check(await page.evaluate(() => { const s = GAME.hub.welcome.state; return s.kind === 'way' && s.beacon && /Go to/.test(document.getElementById('questline').textContent) && !document.getElementById('hubpanel').classList.contains('open'); }), `${hero}: a place picked on the card lights the way there`);
    await page.evaluate(() => GAME.hub.welcome.open()); await cardUp(3000);
    await page.locator('#hubpanel .hb-o', { hasText: 'SHOW ME AROUND' }).click();
    await frames();
    check((await st()).kind === 'around' && !(await st()).greet, `${hero}: its SHOW ME AROUND walks the tour again`);

    // opening a station that isn't the stop: the hero is off on their own, and the tour bows out
    const other = await page.evaluate(() => { const st = GAME.hub.welcome.stops, w = GAME.hub.wings[GAME.G.hubWing]; return w.stations.find(s => !st.some(t => t.id === s.id) && s.act !== 'travel') || null; });
    if (other){
      const q=await page.evaluate(s=>GAME.hub.point(GAME.G.hubWing,s.x,s.z+(s.z>0?-1.5:1.5)),other);
      await stand(q.x,q.z,other.z>0?0:Math.PI);   // (facing it: +z is yaw 0)
      await page.waitForFunction(() => document.getElementById('hubp').classList.contains('on'), null, { timeout: 20000 }).catch(() => {});
      await page.keyboard.press('f');
      await page.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, { timeout: 5000 }).catch(() => {});
      const dbg = await page.evaluate(() => ({ open: document.getElementById('hubpanel').classList.contains('open'), prompt: document.getElementById('hubp').textContent, ...GAME.hub.welcome.state }));
      check(dbg.kind !== 'around', `${hero}: opening another station (${other.name}) ends the tour (${JSON.stringify(dbg)})`);
      await page.keyboard.press('Escape');
      await frames();
    }
    // a second save file is welcomed afresh
    await page.evaluate(() => { localStorage.setItem('sw_files', JSON.stringify({ active: 2, files: { 1: { at: 1 }, 2: { at: 2, fresh: true } } })); });
    await page.reload();
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
    check(await enter(), `${hero}: into the hub on save file 2`);
    check(await greeted(), `${hero}: save file 2 gets its own welcome`);

    // NEWS AT HOME (game/hub-news.js): the story moves on (Act I cleared), and coming home what it opened is on the list, the
    // most useful first: the ship to Jedha (past the council, out of the hall's south door), then sparring. Each stays until the hero has been
    // (the Jedi: the gunners' Act I also deals a new gun, whose card comes first and holds the news back until it closes)
    if (hero === 'jedi'){
      await page.evaluate((h) => { localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(['siege', 'archive', 'refuge', 'trial-first'])); localStorage.removeItem('sw_hubquest_temple'); }, hero);   // (no list kept: a file welcomed before there was one)
      const home = async () => {
        await page.reload();
        await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000 });
        if (!(await enter())) return null;
        await settled(); return st();
      };
      const n1 = await home();
      check(n1 && n1.kind === 'news' && n1.stop.wing === 'landing' && n1.beacon, `${hero}: home with Jedha open, the list leads to the ship, and holds no starter steps (${JSON.stringify(n1 && n1.rows.map(r => r.task))})`);
      check(n1 && n1.rows.length === 3 && n1.rows[1].id !== n1.rows[2].id && n1.rows[1].wing === 'training', `${hero}: ...with the sparring hall and a master after it, and no more than three`);
      check(/south door/.test(await list()) && /Jedha/.test(await list()), `${hero}: ...through the door toward it, and says why`);
      await shot('news');
      const n2 = await home();
      check(n2 && n2.rows.length === 3, `${hero}: not been yet: they are all still there the next time`);
      for (const r of n2.rows){ const s = await page.evaluate((r) => GAME.hub.wings[r.wing].stations.find(s => s.id === r.id), r); await goTo({ ...s, wing: r.wing }); }
      check((await doneIds()).length === 3, `${hero}: going to each does it`);
      await shot('news-done');
      check(await page.waitForFunction(() => !GAME.hub.welcome.state.kind, null, { timeout: 60000 }).then(() => true, () => false), `${hero}: a finished list goes`);
      const n3 = await home();
      check(n3 && !n3.kind && !(await list()), `${hero}: once done, nothing comes back`);
      // the clones' camp down in the valley: the light is at the hall's great door, the way out on foot
      await page.evaluate(() => { const p = GAME.PROFILE.profileOf('jedi'); p.cleared['after-you'] = 1; GAME.PROFILE.saveProfile(); });
      const y = await home(), at = await page.evaluate(() => GAME.hub.welcome.state.target);
      check(y && y.kind === 'news' && y.stop.wing === 'hall' && y.stop.id === 'out' && at && await page.evaluate(at=>GAME.hub.local(at.x,at.z).z < -38,at), `${hero}: the clones' camp: the light is at the great door (${JSON.stringify([y && y.rows, at])})`);
      await page.evaluate(() => { const q = JSON.parse(localStorage.getItem('sw_hubquest_temple')); Object.assign(q.news[0], { wing: 'landing', station: 'shuttle' }); localStorage.setItem('sw_hubquest_temple', JSON.stringify(q)); });
      const y2 = await home(); check(y2 && y2.stop && y2.stop.id === 'out', `${hero}: ...and so is a step kept from when the way out was the platform's`);
      // a save that had it all before the news existed isn't walked round what it already knows
      await page.evaluate(() => { localStorage.setItem('sw_files', JSON.stringify({ active: 3, files: { 1: { at: 1 }, 2: { at: 2 }, 3: { at: 3, fresh: true } } })); });
      await page.reload();
      await page.evaluate((h) => { localStorage.setItem('sw_hubwelcome_temple', '1'); localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(['siege', 'archive', 'refuge', 'trial-first'])); }, hero);
      const n4 = await home();
      check(n4 && n4.rows.every(r => r.id === 'keeps' || /^home:/.test(r.id)) && (await page.evaluate(() => GAME.hub.news.noted)).zone === 1, `${hero}: a file that played before the news: what it already had counts as known (its keepsakes, and who has come home, apart: ${JSON.stringify(n4 && n4.rows.map(r => r.task))})`);
    }
  } catch(e){ check(false, `${hero}: ${e.message}`); }
  check(!errors.length, `${hero}: no page or console errors`);
  for (const e of errors.slice(0, 6)) console.log('  ' + e);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
