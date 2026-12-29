// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP VALLEY SMOKE TEST — two browsers on the BUILT game walk out of the Jedi temple together (data/zones.js ZONES.tython,
// game/valley.js). The host walks under the arch, the guest answers the ready check and follows, on a brand-new save; the wild
// greathorn goes for the guest who walks up to it; the guest pulls the blade out, and it is out for both, in both saves, with
// the herd coming down on both screens; each has their own grove; and the host's way back in brings the guest home.
// The two of them raise the lake and find its lenses between them; the lamp burns in both saves, and the seeing stone is each
// player's own.
//   npm run build && npm run smoke:coop-valley   (GUEST=trooper|mando|jedi, PARTS=meadow,library: only those)

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { LIBRARY } from '../../src/data/tython-places.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +process.env.PORT || 9049;
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 90000, polling: 250 };   // on a timer: only one of the two pages is in the foreground
const step = (what) => console.log('ok   ' + what);
const HOST = 'jedi', GUEST = process.env.GUEST || 'trooper', PARTS = (process.env.PARTS || 'meadow,library').split(',');

// cleared: the chapters this save has closed, per hero (the host has closed Act I, which opens Jedha: game/zone-gate.js;
// a guest on a brand-new save still goes along with them)
async function open(name, cleared = {}){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript((cleared) => {
    try { for (const h in cleared) localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(cleared[h])); localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1'); } catch(e){}
    // (the drawing is off: without a graphics card it is most of a frame, and none of this needs it)
    const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer || !g.renderer) return; clearInterval(t); g.composer.render = g.renderer.render = () => {}; }, 50);
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, cleared);
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const inHub = (page, wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'tython' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z, yaw = Math.PI) => page.evaluate(([x, z, yaw]) => { const { G, player } = GAME, q = G.hub ? GAME.hub.point(G.hubWing,x,z) : {x,z}; player.group.position.set(q.x, 0.6, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw]);

let ok = false;
try {
  const host = await open('host', { [HOST]: ['siege', 'archive', 'refuge', 'trial-first'] }), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  await Promise.all([connected(host), connected(guest)]);
  await host.click('#coopclose');
  step('connected');

  await host.$eval('#hero-' + HOST, el => el.click()); await host.click('#mode-temple'); await host.click('#goText');
  await inHub(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-' + GUEST, el => el.click());
  await guest.click('#coopjointemple');
  await inHub(guest);
  step(`the guest (${GUEST}) joins the host (${HOST}) in the hub`);

  // out under the arch on foot: the party is asked first
  await host.evaluate(() => GAME.hub.goWing('hall')); await inHub(host, 'hall');
  const H = await host.evaluate(() => GAME.hub.half);
  await stand(host, 0, -H + 5); await host.keyboard.down('w');
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /VALLEY/i.test(document.getElementById('hubpanel').textContent), null, poll);
  await host.keyboard.up('w');
  step('the host walks under the arch, and a ready check goes round the party');
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click();
  await inZone(host); await inZone(guest);
  await guest.waitForFunction(() => GAME.G.coopGuest && GAME.G.partyRun, null, poll);
  step('both walk out into the valley, the guest on a brand-new save');
  const seats = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.player.group.position.toArray())));
  if (Math.hypot(seats[0][0] - seats[1][0], seats[0][2] - seats[1][2]) < 1.5) throw new Error('both landed on the same spot: ' + JSON.stringify(seats));
  if (seats.some(([, y, z]) => z < 80 || y < -0.5)) throw new Error('not on the stair: ' + JSON.stringify(seats));
  step('each stands in their own place on the stair');

  // each their own grove
  await stand(guest, -45, 125); await guest.waitForFunction(() => /PLANT YOUR TREE/.test(document.getElementById('zoneqp').textContent), null, poll);
  await guest.keyboard.down('f'); await guest.waitForTimeout(350); await guest.keyboard.up('f');
  await guest.waitForFunction(() => GAME.zone.valleyNow().trees.includes('you'), null, poll);
  if (await host.evaluate(() => GAME.zone.valleyNow().trees.length)) throw new Error('the guest\'s tree came up in the host\'s grove');
  step('the guest plants a tree in their own grove');

  if (PARTS.includes('meadow')){   // the meadow, settled by the guest
  const gv = await guest.evaluate(() => GAME.zone.zoneGivers().find(g => g.id === 'meadow'));
  await stand(guest, gv.x, gv.z + 1.6);
  await guest.waitForFunction(() => /SIDE QUEST/.test(document.getElementById('zoneqp').textContent), null, poll);
  await guest.keyboard.down('f'); await guest.waitForTimeout(350); await guest.keyboard.up('f');
  await host.waitForFunction(() => GAME.zone.zoneQuest()?.id === 'meadow', null, poll);
  await guest.evaluate(() => { setInterval(() => { GAME.player.hp = 9999; }, 50); }); await host.evaluate(() => { setInterval(() => { GAME.player.hp = 9999; }, 50); });
  await stand(guest, -104, 66);
  await guest.waitForFunction(() => GAME.zone.valleyNow().wild, null, poll);
  await host.waitForFunction(() => { const e = GAME.enemies.find(e => e.zq === 'meadow'); return e && e.b && e.b.do !== 'graze' && e.b.tgt && e.b.tgt.kind === 'hero'; }, null, poll);
  step('the wild greathorn goes for the guest who walks up to it');
  await host.evaluate(() => { setInterval(() => { const e = GAME.enemies.find(e => e.zq === 'meadow' && !e.dead); if (e) e.sootheT = GAME.G.gt + 30; }, 50); });
  await guest.waitForFunction(() => { const v = GAME.zone.valleyNow(); return v.wild && v.still; }, null, poll);
  await guest.evaluate(() => { setInterval(() => { const e = GAME.enemies.find(e => e.t.body === 'horn' && !e.dead); if (e){ const p = e.group.position; GAME.player.group.position.set(p.x + 2.8, 0.1, p.z); } }, 50); });
  await guest.waitForFunction(() => /PULL THE BLADE OUT/.test(document.getElementById('zoneqp').textContent), null, poll);
  await guest.keyboard.down('f'); await guest.waitForTimeout(350); await guest.keyboard.up('f');
  for (const p of [host, guest]) await p.waitForFunction(() => !GAME.zone.zoneQuest() && !!(GAME.PROFILE.zoneMemo('tython').deeds || {})['meadow:calmed'], null, poll);
  step('the guest pulls the blade out, and it is kept in both saves');
  for (const p of [host, guest]) await p.waitForFunction(() => { const h = GAME.zone.valleyNow().herd; return h.length === 5 && h.every(c => c.trek); }, null, poll);
  step('the herd sets off for the temple on both screens');
  if (await host.evaluate(() => GAME.enemies.some(e => e.t.body === 'horn' && !e.dead))) throw new Error('the wild greathorn is still a foe');

  }
  if (PARTS.includes('library')){   // the drowned library, between the two of them
  const L = LIBRARY, clear = () => host.evaluate(() => { for (const e of GAME.enemies) if (!e.dead) GAME.damageEnemy(e, 99999, null, 0, false, false); });
  const at = async (page, i, [x, z], dx, dz) => { await clear(); await stand(page, x + dx, z + dz, Math.atan2(-dx, -dz)); await page.waitForTimeout(700); await page.keyboard.down('f'); await host.waitForFunction(([i, k]) => { const q = GAME.zone.zoneQuest(); return q && (q.i > i || k >= 0 && q.i === i && q.got.includes(k)); }, Array.isArray(i) ? i : [i, -1], poll); await page.keyboard.up('f'); };
  const lib = await guest.evaluate(() => GAME.zone.zoneGivers().find(g => g.id === 'library'));
  await stand(guest, lib.x, lib.z + 1.6); await guest.waitForFunction(() => /SIDE QUEST/.test(document.getElementById('zoneqp').textContent), null, poll);
  await guest.keyboard.down('f'); await guest.waitForTimeout(350); await guest.keyboard.up('f'); for (const p of [host, guest]) await p.waitForFunction(() => GAME.zone.zoneQuest()?.id === 'library', null, poll);
  await at(guest, 0, L.ring, 0, 1.6); for (const p of [host, guest]) await p.waitForFunction(() => GAME.zone.valleyNow().library.up >= 1, null, poll);
  step('the guest works the ring, and the lake stands up on both screens');
  await at(host, [1, 0], L.slab, 0, 1.8); await at(guest, 1, L.gap, -1.4, 0); await guest.waitForFunction(() => GAME.zone.zoneQuest()?.i === 2, null, poll);
  step('one lens each: the host\'s from under the slab, the guest\'s out of the gap');
  await at(host, 2, L.stand, 0, 1.6); await guest.waitForFunction(() => GAME.zone.valleyNow().library.beam, null, poll); await at(guest, 3, L.far, 3.4, 1);
  await stand(host, lib.x, lib.z + 1.6); await host.waitForTimeout(800); await host.keyboard.down('f'); await host.waitForTimeout(350); await host.keyboard.up('f');
  for (const p of [host, guest]) await p.waitForFunction(() => !GAME.zone.zoneQuest() && GAME.PROFILE.zoneMemo('tython').quests.library && GAME.zone.valleyNow().library.lamp, null, poll);
  step('the light finds the third for them, and the lamp burns in both saves');

  // the seeing stone is each player's own
  await clear(); await guest.evaluate(() => { GAME.player.group.position.set(0, 18, -141.5); }); await guest.waitForFunction(() => /REACH OUT/.test(document.getElementById('zoneqp').textContent), null, poll);
  await guest.keyboard.down('f'); await guest.waitForTimeout(350); await guest.keyboard.up('f'); await guest.waitForFunction(() => GAME.zone.valleyNow().seeing.sit, null, poll);
  if (await host.evaluate(() => GAME.zone.valleyNow().seeing.sit || document.body.classList.contains('handsfull'))) throw new Error('the host was sat down too');
  await guest.waitForFunction(() => !GAME.zone.valleyNow().seeing.sit && (GAME.PROFILE.zoneMemo('tython').heard || {}).first, null, poll);
  if (await host.evaluate(() => (GAME.PROFILE.zoneMemo('tython').heard || {}).first)) throw new Error('the guest\'s answer was kept in the host\'s save');
  step('the guest sits at the seeing stone and is answered, while the host plays on');

  }
  // back in by the door: a party is asked at the way home's panel
  await stand(host, 0, 128); await host.waitForTimeout(600);
  await host.evaluate(() => { GAME.player.group.position.set(0, 18.1, 176); GAME.G.yaw = GAME.player.faceYaw = 0; }); await host.keyboard.down('w');
  await host.waitForFunction(() => document.getElementById('zonepanel').classList.contains('open'), null, poll); await host.keyboard.up('w');
  await host.locator('#zonepanel .hb-o', { hasText: 'RETURN TO' }).first().click();
  await inHub(host);
  step('the host goes back in by the temple door');
  await inHub(guest);
  step('the guest is called back to the hub with them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message + ' ' + (e.stack.match(/coop-valley\.mjs:\d+/) || '')); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op valley' : 'FAIL co-op valley');
process.exit(ok ? 0 : 1);
