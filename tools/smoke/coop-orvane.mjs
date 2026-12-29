// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP ORVANE SMOKE TEST — two browsers on the BUILT game go out to the salt flats together (data/zone-orvane.js, speeder/free.js): each has a
// speeder of their own waiting, each sees the other's stand there, and once one rides, the other sees them on it, moving, with a trail behind.
// Stepping off leaves it where it stopped on both screens.   npm run build && npm run smoke:coop-orvane   (HOST=jedi|trooper|mando)

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9067';
const server = PeerServer({ port: 9067, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 90000, polling: 250 };   // on a timer: only one of the two pages is in the foreground
const step = (what) => console.log('ok   ' + what);
const HOST = process.env.HOST || 'jedi', GUEST = HOST === 'trooper' ? 'mando' : 'trooper';
const COUNCIL = { jedi: 'council', trooper: 'warroom', mando: 'clan' }[HOST];

// cleared: the chapters this save has closed, per hero (the host has closed Act I, which opens Jedha: game/zone-gate.js;
// a guest on a brand-new save still goes along with them)
async function open(name, cleared = {}){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript((cleared) => {
    try { for (const h in cleared) localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(cleared[h])); localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, cleared);
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const inHub = (page, wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'orvane' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z, yaw = Math.PI) => page.evaluate(([x, z, yaw]) => { const { G, player } = GAME, q = G.hub ? GAME.hub.point(G.hubWing,x,z) : {x,z}; player.group.position.set(q.x, 0.6, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw]);
// is the chunk under (x, z) built on this screen
const builtAt = (page, x, z) => page.evaluate(([x, z]) => { const S = GAME.zone.zoneStream(); const c = S.chunks.find(c => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1); return !!(c && c.grp); }, [x, z]);

let ok = false;
try {
  const host = await open('host', { [HOST]: ['siege', 'archive', 'refuge', 'trial-first', 'exegol'] }), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  await Promise.all([connected(host), connected(guest)]);
  await host.click('#coopclose');
  step('connected');

  // both into the host's hub
  await host.$eval('#hero-' + HOST, el => el.click()); await host.click('#mode-temple'); await host.click('#goText');
  await inHub(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-' + GUEST, el => el.click());
  await guest.click('#coopjointemple');
  await inHub(guest);
  step(`the guest (${GUEST}) joins the host (${HOST}) in the hub`);

  // the host picks the flats off the ship; the ready check goes round; both land by the pad
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'ORVANE' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /ORVANE/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are out on the flats');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.speeder.raid.calm(); GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const spots = await Promise.all([host, guest].map(p => p.evaluate(() => [GAME.speeder.D.free.x, GAME.speeder.D.free.z])));
  if (Math.hypot(spots[0][0] - spots[1][0], spots[0][1] - spots[1][1]) < 2) throw new Error('both speeders stand on one spot: ' + JSON.stringify(spots)); step('each has a speeder of their own');
  const seen = (p, word) => p.waitForFunction((w) => { const r = GAME.speeder.partner(); return r && r[0] === w && GAME.shared.arenaGroup.children.some(c => c.name === 'partner-speeder'); }, word, poll);
  await seen(host, 'p'); await seen(guest, 'p'); step('each sees the other\'s standing there');
  for (const [a, b, who] of [[guest, host, 'guest'], [host, guest, 'host']]){
    await a.evaluate((w) => { const { G, player, speeder: { D, free } } = GAME; Object.assign(D.free, { x: w === 'guest' ? 0 : 60, z: 70, yaw: 0, y: 0 }); player.group.position.set(D.free.x + 1, 0, 70); G.yaw = 0; free.on(); }, who);
    await seen(b, 'f'); const n0 = await b.evaluate(() => GAME.speeder.free.trails()); await a.evaluate(() => { GAME.keys.w = true; });
    await b.waitForFunction((n0) => { const p = GAME.partnerInfo ? 1 : 1, q = GAME.shared.arenaGroup.children.find(c => c.name === 'partner-speeder'); return p && q && q.position.z > 105 && GAME.speeder.free.trails() > n0 + 5; }, n0, poll); step(`the ${who} rides, and the other sees them go and the trail they leave`);
    await a.evaluate(() => { GAME.keys.w = false; Object.assign(GAME.speeder.D.free, { vx: 0, vz: 0 }); GAME.speeder.free.off(); }); await seen(b, 'p');
    const [x, z] = await a.evaluate(() => [GAME.speeder.D.free.x, GAME.speeder.D.free.z]); await b.waitForFunction(([x, z]) => { const q = GAME.shared.arenaGroup.children.find(c => c.name === 'partner-speeder'); return q && Math.hypot(q.position.x - x, q.position.z - z) < 0.5; }, [x, z], poll); step(`the ${who} steps off, and it stands where they left it on both screens`);
  }
  // a rider the host sends is on the guest's screen too, on his speeder, where he is, and can be brought down from there
  const near = (p, x, z) => p.evaluate(([x, z]) => { const { player } = GAME; player.group.position.set(x, 0, z); player.vel.set(0, 0, 0); }, [x, z]);
  await near(host, 150, 110); await near(guest, 154, 110); const nid = await host.evaluate(() => { GAME.G.sandboxGod = true; return GAME.speeder.raid.one('gun', 170, 110, 0).nid; });
  await guest.waitForFunction((n) => { const e = GAME.enemies.find(e => e.nid === n); return e && e.raid && Math.hypot(e.raid.vx, e.raid.vz) > 3 && GAME.speeder.free.points(e.raid.who).length > 4; }, nid, poll); step('the guest sees a rider go round, and the trail he leaves');
  const where = p => p.evaluate((n) => { const e = GAME.enemies.find(e => e.nid === n); return [e.raid.x, e.raid.z]; }, nid), [a0, b0] = await Promise.all([where(host), where(guest)]); if (Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) > 14) throw new Error('he is in two places: ' + JSON.stringify([a0, b0])); step('in the same place on both');
  await guest.evaluate((n) => { const e = GAME.enemies.find(e => e.nid === n); GAME.damageEnemy(e, 9999, GAME.camera.position.clone().set(0, 0, 1), 6, true); }, nid);
  await host.waitForFunction((n) => { const e = GAME.enemies.find(e => e.nid === n); return !e || e.dead && !e.raid; }, nid, poll); step('the guest brings him down, and he is down for the host');
  // a war skiff: the guest sees it where the host flies it, with its crew on its deck, and can clear it from there
  const wipeOut = () => host.evaluate(() => { for (const e of GAME.enemies.slice()) if (!e.dead) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); });
  await wipeOut(); await near(host, 150, 110); await near(guest, 154, 110); await host.evaluate(() => { GAME.speeder.raid.skiff(200, 130, 0); });
  await guest.waitForFunction(() => { const W = GAME.speeder.raid.skiffs()[0]; return W && W.crew.length === 4 && W.crew.every(e => Math.abs(e.group.position.y - W.b.g.position.y - 1.5) < 0.6) && Math.hypot(W.vx, W.vz) > 2; }, null, poll); step('the guest sees a war skiff, with its crew on its deck');
  const hull = p => p.evaluate(() => { const W = GAME.speeder.raid.skiffs()[0]; return [W.x, W.z]; }), [ha, hb] = await Promise.all([hull(host), hull(guest)]); if (Math.hypot(ha[0] - hb[0], ha[1] - hb[1]) > 14) throw new Error('the skiff is in two places: ' + JSON.stringify([ha, hb]));
  await guest.evaluate(() => { for (const e of GAME.speeder.raid.skiffs()[0].crew.slice()) GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); });
  for (const p of [host, guest]) await p.waitForFunction(() => !GAME.speeder.raid.skiffs().length, null, poll); step('the guest clears its deck, and it goes down on both screens');
  // the ending: the host begins it, the guest lays the trail, and each hole opens on both screens
  const talkTo = (id) => host.evaluate((id) => { const g = GAME.zone.zoneGivers().find(g => g.id === id); GAME.player.group.position.set(g.x + 1.2, 0, g.z); GAME.player.vel.set(0, 0, 0); }, id), press = async (say) => { await host.waitForFunction((w) => document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(w), say, poll); await host.keyboard.press('f'); };
  await host.evaluate(() => { for (const q of ['widow', 'chains']) GAME.zone.note('quests', q); }); await talkTo('crust'); await press('THE LAST TRAIL');
  await guest.waitForFunction(() => { const q = GAME.zone.zoneQuest(); return q && q.id === 'crust' && GAME.speeder.D.free.tow; }, null, poll); step('the host begins the last trail, and the guest has a sled too');
  await near(host, 213, 331); await guest.evaluate(() => { const { G, player, speeder: { D, free } } = GAME; Object.assign(D.free, { x: 10, z: 104, yaw: 0.6, y: 0 }); player.group.position.set(11, 0, 104); G.yaw = 0.6; free.on();
    const L = [[22, 118], [60, 180], [95, 240], [150, 255], [178, 290], [213, 326]]; let i = 0; const t = setInterval(() => { const V = D.free, [x, z] = L[i]; V.yaw = Math.atan2(x - V.x, z - V.z); GAME.keys.w = true; if (Math.hypot(x - V.x, z - V.z) < 7 && ++i >= L.length){ GAME.keys.w = false; clearInterval(t); } }, 30); });
  for (const p of [host, guest]) await p.waitForFunction(() => { const q = GAME.zone.zoneQuest(); return q && q.i === 1 && GAME.speeder.raid.skiffs().length === 2; }, null, poll); step('the guest lays it, and the skiffs come down it on both screens');
  for (const p of [host, guest]) await p.waitForFunction(() => { const q = GAME.zone.zoneQuest(); return q && q.i === 2 && GAME.speeder.raid.holes().length === 3 && !GAME.speeder.raid.skiffs().length; }, null, poll); step('they go through the salt, and the holes are on both screens');
  await near(host, 167, 296); await host.waitForFunction(() => GAME.enemies.some(e => e.zq === 'crust' && !e.dead), null, poll); await wipeOut(); await host.waitForFunction(() => GAME.zone.zoneQuest().i === 3, null, poll); await talkTo('crust'); await press('TELL THEM');
  for (const p of [host, guest]) await p.waitForFunction(() => !GAME.zone.zoneQuest() && GAME.zone.zoneGivers().find(g => g.id === 'crust').done, null, poll); step('and the ending counts for both');
  for (const p of [host, guest]){ await p.waitForFunction(() => [...document.querySelectorAll('.cc-opt')].some(b => b.offsetParent), null, poll); await p.evaluate(() => [...document.querySelectorAll('.cc-opt')].find(b => b.offsetParent).click()); } await guest.evaluate(() => GAME.speeder.free.off()); step('each is asked about the captain\'s book');
  // a quest and its trail: the host begins it, both see the trail, and the guest reads it to its end
  await host.evaluate(() => { GAME.enemies.forEach(e => { if (!e.dead) GAME.damageEnemy(e, 9999, GAME.camera.position.clone().set(0, 0, 1), 6, true); }); const g = GAME.zone.zoneGivers().find(g => g.id === 'store'); GAME.player.group.position.set(g.x + 1.2, 0, g.z); });
  await host.waitForFunction(() => document.getElementById('zoneqp').classList.contains('on'), null, poll); await host.keyboard.press('f');
  for (const p of [host, guest]) await p.waitForFunction(() => GAME.speeder.raid.trail() && GAME.zone.zoneQuest().id === 'store', null, poll); step('the host takes a quest, and both have its trail');
  for (let i = 0; i < 400 && await host.evaluate(() => GAME.zone.zoneQuest().i === 0); i++){ const n = await host.evaluate(() => GAME.speeder.raid.trail()?.at ?? 0); await guest.evaluate((n) => { const L = GAME.speeder.raid.trail(); if (!L) return; const q = L.line[Math.min(L.line.length - 1, n + 6)]; GAME.player.group.position.set(q[0], 0, q[1]); }, n); await guest.waitForTimeout(60); }
  await guest.waitForFunction(() => GAME.zone.zoneQuest().i === 1 && !GAME.speeder.raid.trail(), null, poll); step('the guest follows it to its end, and the quest goes on for both');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Orvane' : 'FAIL co-op Orvane');
process.exit(ok ? 0 : 1);
