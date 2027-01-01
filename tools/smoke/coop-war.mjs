// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP WAR SMOKE TEST — two browsers on the BUILT game go to a world of the war together (data/marrow.js, game/war.js). The war being played is the host's:
//   · a guest finds the world as the host's war has it, with what Marrow has changed there, whatever is in their own save, and none of it is written into theirs;
//   · a world the two of them free together is free in both wars, with a page in each file;
//   · nobody is kept behind to watch her: she comes the next time somebody goes home alone; and back in their own save the guest has their own war.
//   npm run build && npm run smoke:coop-war   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PORT = 9094;
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], poll = { timeout: 90000, polling: 250 }, step = (what) => console.log('ok   ' + what), must = (c, what) => { if (!c) throw new Error(what); step(what); };
const HOST = process.env.HOST || 'jedi', GUEST = HOST === 'trooper' ? 'mando' : 'trooper', COUNCIL = { jedi: 'council', trooper: 'warroom', mando: 'clan' }[HOST];

async function open(name, cleared = {}){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript((cleared) => {
    try { for (const h in cleared) localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(cleared[h])); localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, cleared);
  await page.goto(url); await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });   // (nothing here is looked at)
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const inHub = (page, wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'thane' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z) => page.evaluate(([x, z]) => { const { G, player } = GAME, q = G.hub ? GAME.hub.point(G.hubWing, x, z) : { x, z }; player.group.position.set(q.x, 0.6, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = Math.PI; }, [x, z]);

let ok = false;
try {
  const host = await open('host', { [HOST]: ['siege', 'archive', 'refuge', 'trial-first', 'exegol'] }), guest = await open('guest');
  // the host's war: one world free, half of Thane done, and orders there; the guest's: nothing, but a different thing done on Thane
  await host.evaluate((h) => { const R = GAME.war.record(), M = z => GAME.PROFILE.zoneMemo(z, h); M('orvane').quests.crust = 1; M('thane').quests.lamps = 1; R.file.push({ w: 'orvane', h: 'far', by: h, seen: 1 }); R.orders.thane = 'far'; }, HOST);
  await guest.evaluate((h) => { GAME.war.record(); GAME.PROFILE.zoneMemo('thane', h).quests.probe = 1; }, GUEST);
  await host.$eval('#mode-coop', el => el.click()); await host.$eval('#coophost', el => el.click()); await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.$eval('#mode-coop', el => el.click()); await guest.fill('#coopcode', code); await guest.$eval('#coopjoin', el => el.click()); await Promise.all([connected(host), connected(guest)]); await host.$eval('#coopclose', el => el.click());
  await host.$eval('#hero-' + HOST, el => el.click()); await host.$eval('#mode-temple', el => el.click()); await host.$eval('#goText', el => el.click()); await inHub(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll); await guest.$eval('#hero-' + GUEST, el => el.click()); await guest.$eval('#coopjointemple', el => el.click()); await inHub(guest); step(`the guest (${GUEST}) joins the host (${HOST}) in the hub`);
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll); await host.keyboard.press('f');
  await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  const row = await host.locator('#hubpanel .hb-o', { hasText: 'THANE' }).first(); must(/Marrow is expecting you/.test(await row.textContent()), 'the host is told on the table what she has done there'); await row.click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && [...document.querySelectorAll('#hubpanel .hb-o')].some(b => /READY/.test(b.textContent)), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down in the forest');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; setInterval(() => { GAME.player.hp = 100; }, 200); });
  const seen = (p) => p.evaluate(() => { const m = GAME.PROFILE.zoneMemo('thane'); return [Object.keys(m.quests).sort().join(), GAME.war.ordersOn('thane'), GAME.war.isFree('thane')]; });
  { const a = await seen(host), b = await seen(guest); must(a.join() === b.join() && b[0] === 'lamps' && b[1] === 'far', `the guest walks the host's war (${b})`); }
  must(await guest.evaluate((h) => { const w = JSON.parse(localStorage.getItem('sw_profile')).war; return !!w && !!w.zones.thane.quests.probe && !w.zones.thane.quests.lamps && !w.orders.thane; }, GUEST), 'and their own is left as it was');
  { const f = (p) => p.waitForFunction(() => /EXPECTING/.test(document.getElementById('banner').textContent) || window.__told, null, { ...poll, polling: 50 }); await Promise.all([f(host), f(guest)]); step('both are told as they land'); }
  // the end of it, on both screens (what a zone's last step does: game/zone-quests.js finish, on the host's and the guest's)
  for (const p of [host, guest]) await p.evaluate(() => GAME.zone.note('quests', 'worth'));
  for (const [p, n, k] of [[host, 'host', 2], [guest, 'guest', 1]]){ const f = await p.evaluate(() => [GAME.war.warFile().map(q => q.w + ':' + q.by + ':' + q.h).join(' '), GAME.war.visitDue('thane'), GAME.war.isFree('thane')]); must(f[0].split(' ').length === k && /thane/.test(f[0]) && f[1] && f[2], `Thane is free in the ${n}'s war (${f[0]})`); }
  // home: nobody waits for her
  await host.evaluate(() => { const s = GAME.zone.gate(); GAME.player.group.position.set(s.x, 0.6, s.z + 1.4); }); await host.waitForTimeout(800); await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('zonepanel').classList.contains('open'), null, poll);
  await host.evaluate(() => document.querySelector('#zonepanel .hb-o').click()); await inHub(host); must(await host.evaluate(() => !GAME.war.visiting() && GAME.war.visitDue('thane')), 'going home in a party, she comes another time');
  await guest.waitForFunction(() => GAME.G.hub || GAME.G.mode !== 'play', null, poll).catch(() => {}); must(await guest.evaluate((h) => { const m = GAME.PROFILE.zoneMemo('orvane', h); return !m.quests.crust && !GAME.war.isFree('orvane') && GAME.war.isFree('thane'); }, GUEST), 'and the guest has their own war back, with Thane free in it');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message + ' ' + (String(e.stack).match(/coop-war\.mjs:\d+:\d+/) || '')); for (const c of browser.contexts()) for (const p of c.pages()) console.log('  ' + await p.evaluate(() => JSON.stringify([GAME.G.mode, GAME.G.zone, GAME.G.hub, GAME.G.hubWing, document.getElementById('hubpanel').textContent.slice(0, 200)])).catch(() => '?')); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op war' : 'FAIL co-op war');
process.exit(ok ? 0 : 1);
