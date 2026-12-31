// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP VORRAN SMOKE TEST — two browsers on the BUILT game fly to the shipyard together (data/zone-vorran.js): the loads are in the same place on
// both screens and both heroes ride one up; the wardens on her decks are the host's, stand on the same deck on both, and come out for a guest who is
// up there alone; one put over the edge is gone from both.
//   npm run build && npm run smoke:coop-vorran   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9089';
const server = PeerServer({ port: 9089, host: '127.0.0.1', path: '/' });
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'vorran' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z, yaw = Math.PI, y = 0.6) => page.evaluate(([x, z, yaw, y]) => { const { G, player } = GAME, q = G.hub ? GAME.hub.point(G.hubWing,x,z) : {x,z}; player.group.position.set(q.x, y, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw, y]);
// is the chunk under (x, z) built on this screen
const builtAt = (page, x, z) => page.evaluate(([x, z]) => { const S = GAME.zone.zoneStream(); const c = S.chunks.find(c => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1); return !!(c && c.grp); }, [x, z]);

let ok = false;
try {
  const host = await open('host', { [HOST]: ['siege', 'archive', 'refuge', 'trial-first', 'exegol'] }), guest = await open('guest');
  await host.$eval('#mode-coop', el => el.click()); await host.$eval('#coophost', el => el.click());
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.$eval('#mode-coop', el => el.click()); await guest.fill('#coopcode', code); await guest.$eval('#coopjoin', el => el.click());
  await Promise.all([connected(host), connected(guest)]);
  await host.$eval('#coopclose', el => el.click());
  step('connected');

  // both into the host's hub
  await host.$eval('#hero-' + HOST, el => el.click()); await host.$eval('#mode-temple', el => el.click()); await host.$eval('#goText', el => el.click());
  await inHub(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-' + GUEST, el => el.click());
  await guest.$eval('#coopjointemple', el => el.click());
  await inHub(guest);
  step(`the guest (${GUEST}) joins the host (${HOST}) in the hub`);

  // the host picks Vorran off the ship; the ready check goes round; both land at the apron
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'VORRAN' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /VORRAN/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down at the landing');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3 && !s.lift).map(s => [s.x, s.z, s.h].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the yard differs between the two screens'); step('everything stands in the same places on both');
  const now = (p) => p.evaluate(() => GAME.zone.vorranNow()), later = async (p, s) => { const g = await p.evaluate(() => GAME.G.gt); await p.waitForFunction(([g, s]) => GAME.G.gt > g + s, [g, s], { ...poll, timeout: 240000 }); };
  for (const p of [host, guest]) await p.evaluate(() => { GAME.vorran.VORRAN_LIFE.threat = {}; GAME.vorran.POST.near = 0; setInterval(() => { GAME.player.hp = 100; }, 200); });
  const put = (p, x, y, z) => p.evaluate(([x, y, z]) => { const { player } = GAME; player.group.position.set(x, y + 0.05, z); player.vel.set(0, 0, 0); player.vy = 0; }, [x, y, z]), at = (p) => p.evaluate(() => { const q = GAME.player.group.position; return [q.x, q.y, q.z]; }), other = (p) => p.evaluate(() => { const h = GAME.heroes.find(h => !h.local); const q = h.group ? h.group.position : h.pos; return [q.x, q.y, q.z]; });
  await host.evaluate(() => { GAME.vorran.CLOCK.t = 1; }); await later(guest, 1.5); { const [a, b] = await Promise.all([now(host), now(guest)]); if (Math.abs(a.t - b.t) > 1.2) throw new Error(`the yard is at ${a.t} on one screen and ${b.t} on the other`); step('the same yard, at the same moment, on both screens'); }
  // both on the east crane's load, and up
  { const [x, z] = await host.evaluate(() => GAME.vorran.pickOf(GAME.vorran.CRANES[0])); await host.evaluate(() => { const { CRANES, LIFT, CLOCK } = GAME.vorran; CLOCK.t = -CRANES[0].off + 100 * (LIFT.down + LIFT.up + LIFT.set + LIFT.back) + 0.3; }); await later(guest, 0.6); await put(host, x - 1.6, 0.4, z); await put(guest, x + 1.6, 0.4, z);
    for (const p of [host, guest]) await p.waitForFunction(() => GAME.player.group.position.y > 37 && GAME.zone.vorranNow().lift === 'east', null, poll); const [a, b] = [await other(host), await other(guest)]; if (a[1] < 30 || b[1] < 30) throw new Error('they are not up there together ' + JSON.stringify([a, b])); step('both ride the same load up to her gun deck'); }
  // the wardens: the host's, on both screens, on the same deck
  await put(host, 34, 37, 10); await put(guest, 0, 0, 100); await host.evaluate(() => { GAME.vorran.POST.near = 74; }); const men = p => p.evaluate(() => GAME.enemies.filter(e => !e.dead).map(e => [e.nid, e.group.position.x, e.group.position.y, e.group.position.z]));
  await guest.waitForFunction(() => GAME.enemies.filter(e => !e.dead && Math.abs(e.group.position.y - 37) < 0.6).length >= 3, null, poll); { const [a, b] = await Promise.all([men(host), men(guest)]); if (a.length !== b.length || a.some(q => !b.some(w => w[0] === q[0] || Math.hypot(w[1] - q[1], w[3] - q[3]) < 4 && Math.abs(w[2] - q[2]) < 1))) throw new Error('the wardens differ ' + JSON.stringify([a, b])); step(`${a.length} wardens on both screens, on the same decks`); }
  { const nid = await host.evaluate(() => { const e = GAME.enemies.find(e => e.post === 'guns' && !e.dead); e.group.position.z = 43; e.group.position.x = 25; e.skid = { x: 0, z: 9 }; return e.nid; }); await host.waitForFunction(n => !GAME.enemies.some(e => e.nid === n && !e.dead), nid, poll); await guest.waitForFunction(n => !GAME.enemies.some(e => e.nid === n && !e.dead), nid, poll); step('one over the edge is gone from both'); }
  // a guest up there alone
  await host.evaluate(() => { GAME.vorran.POST.near = 0; for (const e of [...GAME.enemies]) GAME.damageEnemy(e, 9999, GAME.player.group.position.clone().set(0, 0, 1), 1); }); await put(host, 0, 0, 215); await put(guest, 0, 57, -60); await later(host, 2); await host.evaluate(() => { GAME.vorran.POST.near = 60; }); await guest.waitForFunction(() => GAME.enemies.filter(e => !e.dead && Math.abs(e.group.position.y - 57) < 0.6).length >= 3, null, poll); step('and they come out for a guest who is up there alone');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Vorran' : 'FAIL co-op Vorran');
process.exit(ok ? 0 : 1);
