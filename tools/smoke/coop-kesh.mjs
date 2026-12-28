// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP KESH SMOKE TEST — two browsers on the BUILT game fly to the garrison's canyons together (data/zone-kesh.js): both land, the canyon walls
// stand on both, each sees the men at the fires and can hear one out, and a patrol the host sends is on the guest's screen and falls to them.
//   npm run build && npm run smoke:coop-kesh   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9071';
const server = PeerServer({ port: 9071, host: '127.0.0.1', path: '/' });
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'kesh' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z, yaw = Math.PI) => page.evaluate(([x, z, yaw]) => { const { G, player } = GAME; player.group.position.set(x, 0.6, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw]);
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

  // the host picks the canyons off the ship; the ready check goes round; both land by the pad
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'KESH' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /KESH/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down in the canyons');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  // the walls stand on both, solid in the same places
  const walls = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h === 200).map(s => [s.x, s.z].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (walls[0].length < 1000 || walls[0] !== walls[1]) throw new Error('the rock differs between the two screens'); step('the rock stands in the same places on both');
  // the fires: the men are sat there for each of them, and each can hear somebody out
  for (const p of [host, guest]){ await stand(p, 0, 34); await p.waitForFunction(() => { const K = GAME.zone.keshNow(); return K.on && K.sat > 50 && K.drawn === 2; }, null, poll); }
  step('both see the men at the fires');
  for (const p of [host, guest]){ const who = await p.evaluate(() => { const m = GAME.kesh.MEN[0]; GAME.player.group.position.set(m.at[0] + 1.2, 0, m.at[1] + 1.2); GAME.player.vel.set(0, 0, 0); return m.who; });
    await p.waitForFunction(() => { const m = GAME.kesh.MEN[0]; return GAME.zone.keshNow().men.find(q => q.id === m.id).up; }, null, poll); const g = await p.evaluate(() => GAME.G.gt); await p.waitForFunction(g => GAME.G.gt > g + 0.5, g, poll);
    await p.keyboard.press('f'); await p.waitForFunction(w => GAME.commsNow() === w, who, poll); } step('each can talk to the men');
  // a patrol: the host's machine sends it, both see it in the same place, and the guest can bring one down
  await stand(host, -150, 56); await stand(guest, -148, 58);
  await host.waitForFunction(() => GAME.enemies.some(e => e.zr === 'trail' && !e.dead), null, poll);
  const nid = await host.evaluate(() => GAME.enemies.find(e => e.zr === 'trail' && !e.dead).nid);
  await guest.waitForFunction(n => GAME.enemies.some(e => e.nid === n), nid, poll); step('a patrol comes, and the guest sees it');
  await guest.evaluate(n => { const e = GAME.enemies.find(e => e.nid === n); GAME.damageEnemy(e, 99999, GAME.camera.position.clone().set(0, 0, 1), 6, true); }, nid);
  await host.waitForFunction(n => { const e = GAME.enemies.find(e => e.nid === n); return !e || e.dead; }, nid, poll); step('the guest brings one down, and he is down for the host');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Kesh' : 'FAIL co-op Kesh');
process.exit(ok ? 0 : 1);
