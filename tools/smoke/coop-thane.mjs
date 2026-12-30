// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP THANE SMOKE TEST — two browsers on the BUILT game fly to the high forest together (data/zone-thane.js): the trappers on their rounds
// are the host's and the guest sees them, calm; a guest over their heads is not there, a guest on the ground in front of one is seen and the
// hunt is up on both screens; a guest who goes up a tree is lost again; and a guest on a long rope hangs from it on the host's screen too.
//   npm run build && npm run smoke:coop-thane   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9083';
const server = PeerServer({ port: 9083, host: '127.0.0.1', path: '/' });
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'thane' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z, yaw = Math.PI, y = 0.6) => page.evaluate(([x, z, yaw, y]) => { const { G, player } = GAME, q = G.hub ? GAME.hub.point(G.hubWing,x,z) : {x,z}; player.group.position.set(q.x, y, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw, y]);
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

  // the host picks the forest off the ship; the ready check goes round; both land by the pad
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'THANE' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /THANE/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down in the forest');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3).map(s => [s.x, s.z].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the forest differs between the two screens'); step('the forest stands in the same places on both');
  const now = (p) => p.evaluate(() => GAME.zone.thaneNow()), watch = (p, f) => p.waitForFunction(`(() => { const w = GAME.zone.thaneNow().watch; return ${f}; })()`, null, poll);
  for (const p of [host, guest]) await p.evaluate(() => setInterval(() => { GAME.player.hp = 100; }, 200));
  const v3 = await host.evaluate(() => GAME.thane.DECK.v3), up = (p) => stand(p, v3.x + v3.r + 2, v3.z + 2, Math.PI, v3.y + 0.2);
  await stand(host, 0, 214); await up(guest); await watch(host, 'w.all >= 2 && w.calm === w.all'); await watch(guest, 'w.calm >= 2'); step('trappers walk their rounds under the guest, calm on both screens');
  // straight over the head of one of them, then on the ground in front of him
  const by = (y, d) => guest.evaluate(([y, d]) => { clearInterval(window.__give); window.__give = setInterval(() => { const e = GAME.enemies.find(e => !e.dead && e.calm); if (!e) return; const a = e.group.rotation.y, p = GAME.player.group.position; p.x = e.group.position.x + Math.sin(a) * d; p.z = e.group.position.z + Math.cos(a) * d; p.y = y; GAME.player.vy = 0; }, 30); }, [y, d]);
  await by(19, 3); { const g = await guest.evaluate(() => GAME.G.gt); await guest.waitForFunction(g => GAME.G.gt > g + 5, g, poll); const w = (await now(host)).watch; if (w.hot > 0) throw new Error('they looked up ' + JSON.stringify(w)); } step('a guest over their heads is not there');
  await guest.evaluate(() => { window.__told = false; new MutationObserver(() => { if (document.getElementById('noticed').classList.contains('on')) window.__told = true; }).observe(document.getElementById('noticed'), { attributes: true }); });
  await by(0, 6); await watch(host, 'w.hot > 0'); await guest.evaluate(() => clearInterval(window.__give)); await guest.waitForFunction(() => window.__told, null, poll); step('a guest on the ground is seen, and told so on their own screen');
  for (const p of [guest, host]) await p.waitForFunction(() => document.getElementById('noticed').dataset.at === 'hot', null, poll); step('the hunt is up on both screens');
  await up(guest); { const g = await host.evaluate(() => GAME.G.gt); await host.waitForFunction(g => GAME.zone.thaneNow().watch.hot === 0 || GAME.G.gt > g + 40, g, { ...poll, timeout: 420000 }); const w = (await now(host)).watch; if (w.hot > 0) throw new Error('the hunt never ends ' + JSON.stringify(w)); } for (const p of [host, guest]) await p.waitForFunction(() => document.getElementById('noticed').dataset.at !== 'hot' || !document.getElementById('noticed').classList.contains('on'), null, poll); step('up a tree they lose the guest, on both screens');
  // a long rope, seen from the other screen
  await guest.evaluate(() => { const r = GAME.thane.ropeLay[1], { G, player } = GAME; player.group.position.set(r.A[0], r.a.y + 0.2, r.A[2]); player.vel.set(0, 0, 0); G.yaw = r.ang; }); await stand(host, 150, 30);
  { const g = await guest.evaluate(() => GAME.G.gt); await guest.waitForFunction(g => GAME.G.gt > g + 0.6, g, poll); } await guest.keyboard.press('f'); await guest.waitForFunction(() => GAME.player.ride && GAME.player.ride.kind === 'line', null, poll);
  await host.waitForFunction(() => GAME.heroes.some(h => !h.local && h.line && h.line[3]), null, poll); step('a guest on a long rope hangs from it on the host\'s screen');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Thane' : 'FAIL co-op Thane');
process.exit(ok ? 0 : 1);
