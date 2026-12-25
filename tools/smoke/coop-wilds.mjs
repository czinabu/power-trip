// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BEASTS, FOR TWO (beasts/net.js, game/wilds.js): a Mandalorian hosts, a Jedi joins, on the BUILT game with the drawing off.
//   · the host's survival run on the Grass Sea has the greathorn on both screens, in one place, in one coat;
//   · a pack comes to the fight: the guest sees it come, circle and leap, and is hurt by a leap that catches them;
//   · the guest's blow on a grazing greathorn is remembered: it comes for the guest, and its lane is drawn on their screen;
//   · the guest's open hand calms a hound and its pack, on the host too;
//   · a beast the guest kills falls on both screens.
//   npm run build && npm run smoke:coop-wilds

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PORT = +(process.env.PEER_PORT || 9077);
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const poll = { timeout: 60000, polling: 150 }, server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const errors = [], browsers = [], step = (what) => console.log('ok   ' + what);
async function open(name){   // (a browser each: a page behind another one hardly runs)
  const browser = await launchSimBrowser(); browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; window.keep = true; window.hurt = 0;
    setInterval(() => { const P = GAME.player; if (GAME.G.mode !== 'play') return; if (P.hp < 99) window.hurt += 100 - P.hp; if (window.keep) P.hp = 100; P.force = 100; if (GAME.G.skillSelect){ for (const id of ['skilltree', 'armory', 'forms', 'loadout']){ const m = document.getElementById(id); if (m) m.style.display = 'none'; } GAME.G.skillSelect = false; } }, 100);
    window.wild = (t) => GAME.enemies.filter(e => e.t.beast && !e.dead && (!t || e.type === t)); window.at = () => GAME.player.group.position; });
  return page;
}
const stand = (page, x, z, yaw = 0) => page.evaluate(([x, z, yaw]) => { const { G, player } = GAME; player.group.position.set(x, 0, z); player.vel.set(0, 0, 0); player.faceYaw = G.yaw = yaw; G.pitch = 0.1; }, [x, z, yaw]);
const on = (page, fn, what, arg = null, ms = 45000) => page.waitForFunction(fn, arg, { ...poll, timeout: ms }).catch(async () => { throw new Error(what + ' · ' + JSON.stringify(await page.evaluate(() => ({ mode: GAME.G.mode, menu: !!GAME.G.skillSelect, paused: !!GAME.G.paused, hurt: window.hurt, guest: !!GAME.G.coopGuest, wave: GAME.G.endlessWave, wild: wild().map(e => [e.type, (e.b || e.bw || {}).do, +e.group.position.x.toFixed(1), +e.group.position.z.toFixed(1)]), info: GAME.wildsInfo && GAME.wildsInfo().next, foes: GAME.enemies.length })))); });

let ok = false, host, guest;
try {
  [host, guest] = await Promise.all([open('host'), open('guest')]); const both = [host, guest];
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of both) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  // survival, on the Grass Sea (the fourth of its arenas: wave 16)
  await host.$eval('#hero-mando', el => el.click()); await host.click('#mode-endless'); await host.click('#goText');
  await host.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.endless, null, poll);
  await host.evaluate(() => { GAME.G.arenaRot = 2; GAME.G.endlessWave = 15; });
  await on(host, () => GAME.shared.placeLayout === 'grassland', 'the run never reached the Grass Sea');
  await guest.$eval('#hero-jedi', el => el.click()); await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjoinrun')).display !== 'none', null, poll); await guest.click('#coopjoinrun');
  await on(guest, () => GAME.G.mode === 'play' && GAME.G.coopGuest && GAME.shared.placeLayout === 'grassland', 'the guest never joined');
  // the troops out of it: what is wild is the test
  await host.evaluate(() => { setInterval(() => { for (const e of GAME.enemies) if (!e.t.beast && !e.dead){ e.stunT = 1; e.fireT0 = 9; } }, 200); });

  for (const p of both) await on(p, () => wild('greathorn').length === 1, 'no greathorn here');
  const horn = await Promise.all(both.map(p => p.evaluate(() => { const e = wild('greathorn')[0]; return [e.group.position.x, e.group.position.z, e.coat, e.nid]; })));
  if (Math.hypot(horn[0][0] - horn[1][0], horn[0][1] - horn[1][1]) > 2 || horn[0][2] !== horn[1][2] || horn[0][3] !== horn[1][3]) throw new Error('two different greathorns: ' + JSON.stringify(horn));
  step('a greathorn grazes in the same place on both screens');

  // the guest hits it: it comes for the guest
  await stand(guest, horn[0][0], horn[0][1] + 13, Math.PI); await stand(host, horn[0][0] + 30, horn[0][1]);
  await guest.evaluate(() => { window.hits = setInterval(() => { const e = wild('greathorn')[0]; if (e && !GAME.G.skillSelect && !GAME.G.paused) GAME.damageEnemy(e, 10, null, 0); }, 1200); window.lane = 0; setInterval(() => { const h = GAME.enemies.find(o => o.type === 'greathorn'); if (h && h.lungeLine && h.lungeLine.visible) window.lane = 1; }, 60); });
  await on(host, () => { const e = GAME.enemies.find(o => o.type === 'greathorn'); return e.b.grudge && e.b.tgt && e.b.tgt.kind === 'hero' && !e.b.tgt.o.local; }, 'it does not know the guest did it');
  await guest.evaluate(() => clearInterval(window.hits));
  await on(guest, () => window.lane && GAME.enemies.some(e => e.type === 'greathorn' && (e.bw.do === 'charge' || e.bw.do === 'toss')), 'the guest never saw it come');
  step('struck by the guest, it comes for the guest, its lane drawn on their screen');
  await host.evaluate(() => { const e = wild('greathorn')[0]; if (e){ e.sootheT = GAME.G.gt + 999; e.b.tgt = null; e.b.grudge = null; } });

  // a pack
  await host.evaluate(() => { const p = GAME.shared; GAME.hurryWilds(); window.hw = setInterval(() => GAME.hurryWilds(), 500); });
  await host.evaluate(() => { const g = GAME.enemies.filter(e => !e.t.beast && !e.dead); return g.length; });
  for (const p of both) await on(p, () => wild('hound').length >= 2, 'no pack here', null, 90000);
  const seen = await guest.evaluate(() => { window.did = {}; setInterval(() => { for (const e of wild('hound')) if (e.bw) window.did[e.bw.do] = 1; }, 60); return wild('hound').length; });
  step('a pack of ' + seen + ' hears the fight and comes, on both screens');
  // the troops are out of the way, so it is the guest they turn on
  await host.evaluate(() => { clearInterval(window.hw); setInterval(() => { GAME.G.spawnQueue.length = 0; for (const e of GAME.enemies) if (!e.t.beast) e.converted = true; else e.came = false; }, 100); });
  await guest.evaluate(() => { window.hurt = 0; setInterval(() => { const h = wild('hound')[0]; if (h && !window.still && Math.hypot(h.group.position.x - at().x, h.group.position.z - at().z) > 16){ at().x = h.group.position.x + 7; at().z = h.group.position.z; } }, 300); });
  await stand(host, horn[0][0] + 34, horn[0][1] + 20);
  await on(guest, () => window.did.coil && window.did.leap, 'the guest never saw one leap', null, 60000);
  await on(guest, () => window.hurt > 0, 'no leap ever caught the guest', null, 60000);
  step('they crouch, leap and catch the guest');

  // an open hand
  await guest.evaluate(() => { window.still = 1; GAME.G.unlocked.pull = true; window.aimT = setInterval(() => { const h = wild('hound').sort((a, b) => a.group.position.distanceTo(at()) - b.group.position.distanceTo(at()))[0]; if (h){ const q = h.group.position; GAME.G.yaw = GAME.player.faceYaw = Math.atan2(q.x - at().x, q.z - at().z); GAME.G.pitch = 0.12; } }, 30); });
  for (let k = 0; k < 12 && !(await host.evaluate(() => wild('hound').some(e => e.sootheT > GAME.G.gt))); k++){ await guest.keyboard.down('c'); await guest.waitForTimeout(1900); await guest.keyboard.up('c'); await guest.waitForTimeout(500); }
  if (!await host.evaluate(() => wild('hound').length > 0 && wild('hound').every(e => e.sootheT > GAME.G.gt))) throw new Error('the guest\'s hand calms nobody on the host');
  await on(guest, () => wild('hound').every(e => e.sootheT > GAME.G.gt), 'the guest does not see them calm');
  step('the guest\'s open hand calms the whole pack, on the host too');

  const id = await guest.evaluate(() => { const h = wild('hound')[0]; GAME.damageEnemy(h, 999, GAME.V3 ? GAME.V3(0, 0, 1) : null, 6); return h.nid; });
  for (const p of both) await on(p, (id) => { const e = GAME.enemies.find(o => o.nid === id); return !e || e.dead; }, 'the one the guest killed still stands', id);
  step('one the guest strikes down falls on both screens');
  if (errors.length) throw new Error('page errors:\n' + errors.slice(0, 4).join('\n'));
  ok = true; console.log('COOP WILDS: PASS');
} catch(e){ console.error('COOP WILDS: FAIL\n' + (e.stack || e)); if (errors.length) console.error(errors.slice(0, 4).join('\n')); }
for (const b of browsers) await b.close().catch(() => {});
process.exit(ok ? 0 : 1);
