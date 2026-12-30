// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP TESSARIL SMOKE TEST — two browsers on the BUILT game fly to the prison moon together (data/zone-tessaril.js): the guards on their rounds
// are the host's and the guest sees them, calm; the lamp points the same way on both screens; a guest behind a blind is not there, a guest in
// the open is seen, told so, and lit on both screens; under a walk they are lost again; and a guest rides a chain lift on both.
//   npm run build && npm run smoke:coop-tessaril   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9084';
const server = PeerServer({ port: 9084, host: '127.0.0.1', path: '/' });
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'tessaril' && !GAME.G.hub && !GAME.G.paused, null, poll);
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

  // the host picks the moon off the ship; the ready check goes round; both land at the dock
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'TESSARIL' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /TESSARIL/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down on the moon');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3).map(s => [s.x, s.z].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the moon differs between the two screens'); step('everything stands in the same places on both');
  const now = (p) => p.evaluate(() => GAME.zone.tessarilNow()), watch = (p, f) => p.waitForFunction(`(() => { const w = GAME.zone.tessarilNow().watch; return ${f}; })()`, null, poll);
  for (const p of [host, guest]) await p.evaluate(() => setInterval(() => { GAME.player.hp = 100; }, 200));
  const at = (p, x, z, yaw = 0) => p.evaluate(([x, z, yaw]) => { clearInterval(window.__keep); const put = () => { const { G, player } = GAME; player.group.position.set(x, GAME.tessaril.landY(x, z) + 0.05, z); player.vel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }; put(); window.__keep = setInterval(put, 100); }, [x, z, yaw]);
  const later = async (p, s) => { const g = await p.evaluate(() => GAME.G.gt); await p.waitForFunction(([g, s]) => GAME.G.gt > g + s, [g, s], { ...poll, timeout: 240000 }); };
  // no guards near: the lamp is what is asked about here, and it is held where the test wants it (on the host: the guest's follows)
  const clear = () => host.evaluate(() => { clearInterval(window.__off); window.__off = setInterval(() => { for (const e of GAME.enemies) if (!e.dead) e.group.position.set(-236, 28, 236); }, 50); });
  const aim = (x, z) => host.evaluate(([x, z]) => { clearInterval(window.__aim); if (x != null) window.__aim = setInterval(() => { if (!(GAME.zone.tessarilNow().watch.hot > 0)) GAME.tessaril.setLamp(Math.atan2(x, z)); }, 15); }, [x, z]);
  await at(host, 0, 214); await at(guest, 60, 156); await host.evaluate(() => GAME.tessaril.setLamp(-2)); await watch(host, 'w.all >= 2 && w.calm === w.all'); await watch(guest, 'w.calm >= 2'); step('guards walk their rounds by the guest, calm on both screens');
  await clear(); { const b = await host.evaluate(() => { const q = GAME.tessaril.plan().pieces.find(q => q.t === 'blind' && q.gy === 21 && q.z > 126); return [q.x * 1.013, q.z + 1.6]; }); await at(guest, ...b); await aim(...b); await later(host, 4); const a = await now(host), g = await now(guest); if (a.watch.hot > 0) throw new Error('seen through a blind ' + JSON.stringify(a.watch)); const d = Math.abs(Math.atan2(Math.sin(a.lamp.a - g.lamp.a), Math.cos(a.lamp.a - g.lamp.a))); if (d > 0.12) throw new Error('two lamps: ' + d); } step('the lamp points the same way on both, and a guest behind a blind is not there');
  await guest.evaluate(() => { window.__told = false; new MutationObserver(() => { if (document.getElementById('noticed').classList.contains('on')) window.__told = true; }).observe(document.getElementById('noticed'), { attributes: true }); });
  await aim(20, 150); await at(guest, 20, 150); await watch(host, 'w.hot > 0'); await guest.waitForFunction(() => window.__told, null, poll); step('a guest in the open is seen, and told so on their own screen');
  for (const p of [guest, host]) await p.waitForFunction(() => document.getElementById('noticed').dataset.at === 'hot' && GAME.zone.tessarilNow().lamp.hot > 0.6, null, poll); step('the lamp is after them on both screens');
  await aim(null); { const [x, z] = await host.evaluate(() => GAME.tessaril.sideAt('s', GAME.tessaril.EDGES[3] - 1.5, 25)); await at(guest, x, z); const g = await host.evaluate(() => GAME.G.gt); await host.waitForFunction(g => GAME.zone.tessarilNow().watch.hot === 0 || GAME.G.gt > g + 40, g, { ...poll, timeout: 420000 }); const w = (await now(host)).watch; if (w.hot > 0) throw new Error('they never give up ' + JSON.stringify(w)); } for (const p of [host, guest]) await p.waitForFunction(() => document.getElementById('noticed').dataset.at !== 'hot' || !document.getElementById('noticed').classList.contains('on'), null, poll); step('under a walk they lose the guest, on both screens');
  // a chain lift, seen from the other screen
  const lift = await guest.evaluate(() => { clearInterval(window.__keep); const h = GAME.tessaril.liftLay.find(h => h.s === 's' && h.i === 3), { player } = GAME; player.group.position.set(h.foot[0], h.y0 + 0.05, h.foot[1]); player.vel.set(0, 0, 0); return { y0: h.y0, y1: h.y1 }; });
  await host.evaluate(() => GAME.tessaril.setLamp(3)); await later(guest, 0.6); await guest.keyboard.press('f'); await guest.waitForFunction(y => GAME.player.group.position.y > y - 0.5 && !GAME.player.ride, lift.y1, poll);
  await host.waitForFunction(y => GAME.heroes.some(h => !h.local && (h.group || h.pos ? (h.group ? h.group.position.y : h.pos.y) : 0) > y - 1), lift.y1, poll); step('a guest up a chain lift is up there on the host\'s screen');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Tessaril' : 'FAIL co-op Tessaril');
process.exit(ok ? 0 : 1);
