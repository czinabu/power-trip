// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP VELL SMOKE TEST — two browsers on the BUILT game fly to the storm sea together (data/zone-vell.js): it is the same sea on both screens, and
// each has a boat of their own on it; the great wave takes each of them as they meet him; the Empire's boats are the host's and the guest sees
// them, on the water; and a guest over the side of the prison ship is caught by their own droid.
//   npm run build && npm run smoke:coop-vell   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9085';
const server = PeerServer({ port: 9085, host: '127.0.0.1', path: '/' });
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'vell' && !GAME.G.hub && !GAME.G.paused, null, poll);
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

  // the host picks Vell off the ship; the ready check goes round; both land at the village
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'VELL' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /VELL/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down at the landing');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3).map(s => [s.x, s.z].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the sea differs between the two screens'); step('everything stands in the same places on both');
  const now = (p) => p.evaluate(() => GAME.zone.vellNow()), later = async (p, s) => { const g = await p.evaluate(() => GAME.G.gt); await p.waitForFunction(([g, s]) => GAME.G.gt > g + s, [g, s], { ...poll, timeout: 240000 }); };
  for (const p of [host, guest]) await p.evaluate(() => { GAME.vell.VELL_LIFE.threat = {}; setInterval(() => { GAME.player.hp = 100; }, 200); });
  const clock = (z) => host.evaluate((z) => { const T = GAME.vell.TOLL; GAME.vell.CLOCK.t = T.first + (z - T.from) / T.v; }, z);
  await clock(800); await later(guest, 1.5); { const [a, b] = await Promise.all([now(host), now(guest)]); if (Math.abs(a.t - b.t) > 1.2) throw new Error(`the sea is ${a.t} on one screen and ${b.t} on the other`); step('the same sea on both screens'); }
  // each to their boat, at the one mooring
  const put = (p, x, z) => p.evaluate(([x, z]) => { const { player } = GAME; player.group.position.set(x, GAME.vell.dryY(x, z) + 0.05, z); player.vel.set(0, 0, 0); }, [x, z]), boat = (p) => p.evaluate(() => { const V = GAME.speeder.D.free; return { x: V.x, y: V.y, z: V.z, kind: V.kind, ride: !!GAME.player.ride, rolls: V.rolls || 0 }; });
  const [A, B] = [await boat(host), await boat(guest)]; if (Math.hypot(A.x - B.x, A.z - B.z) < 5 || B.kind !== 'seaskiff') throw new Error('the two boats lie on top of each other ' + JSON.stringify([A, B])); step('two boats at the jetty, one behind the other');
  const board = async (p, q) => { await put(p, -37.6, q.z); await later(p, 0.4); await p.evaluate(() => GAME.speeder.free.on()); await p.waitForFunction(() => GAME.player.ride && GAME.player.ride.kind === 'bike', null, poll); }; await board(host, A); await board(guest, B);
  await host.waitForFunction(() => { const P = GAME.speeder.partner ? 1 : 1, p = GAME.G.zone && GAME.shared.arenaGroup.getObjectByName('partner-speeder'); return p && GAME.vell.dryY(p.position.x, p.position.z) < 0 && Math.abs(p.position.y - GAME.vell.seaY(p.position.x, p.position.z)) < 1.2; }, null, poll); step('the guest is out on the water on the host\'s screen, in a boat of their own');
  const sail = (p, x, z, yaw, v) => p.evaluate(([x, z, yaw, v]) => { const V = GAME.speeder.D.free; Object.assign(V, { x, z, yaw, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, y: GAME.vell.seaY(x, z), vy: 0, fly: 0, rollCd: 0 }); GAME.G.yaw = yaw; clearInterval(window.__hold); window.__hold = setInterval(() => { V.yaw = yaw; GAME.keys.w = v > 10; }, 20); }, [x, z, yaw, v]);
  // the great wave, one of them bow on and the other side on
  await sail(host, -200, 220, Math.PI, 20); await sail(guest, -240, 200, Math.PI / 2, 4); await clock(110); const r0 = (await boat(guest)).rolls, o0 = (await now(host)).tide.over;
  await guest.waitForFunction((r) => (GAME.speeder.D.free.rolls || 0) > r, r0, poll); await host.waitForFunction((o) => GAME.zone.vellNow().tide.over > o, o0, poll); if ((await boat(host)).rolls) throw new Error('the host was rolled as well'); step('the great wave: the one who meets him bow on goes over, the one side on is rolled');
  // boats after them, on both screens
  await clock(800); await sail(host, -200, 200, 0, 0); await sail(guest, -230, 200, 0, 0); await host.evaluate(() => { GAME.speeder.raid.band(['gun', 'ram'], -200, 110, -200, 200); GAME.speeder.raid.skiff(-150, 120, 0); });
  await guest.waitForFunction(() => GAME.enemies.filter(e => e.raid && !e.dead).length >= 5, null, poll); await later(guest, 3); { const pos = p => p.evaluate(() => GAME.enemies.filter(e => e.raid && !e.dead).map(e => [e.raid.x, e.raid.z, GAME.vell.dryY(e.raid.x, e.raid.z)])), [a, b] = await Promise.all([pos(host), pos(guest)]); if (a.length !== b.length || b.some(q => q[2] >= 0) || b.some(q => !a.some(w => Math.hypot(w[0] - q[0], w[1] - q[1]) < 25))) throw new Error('the boats differ ' + JSON.stringify([a, b])); step(`${b.length} men in boats on both screens, in the same water`); }
  await host.evaluate(() => { for (const e of GAME.enemies) if (e.raid) { e.hp = 1; GAME.damageEnemy(e, 999, GAME.player.group.position.clone().set(0, 0, 1), 1); } }); await guest.waitForFunction(() => !GAME.enemies.some(e => e.raid && !e.dead), null, poll); step('and gone from both when they are beaten');
  // the ship: a guest up her side, and over the rail
  await guest.evaluate(() => { clearInterval(window.__hold); GAME.keys.w = false; GAME.speeder.free.bring(21, -8, 0); GAME.player.group.position.set(15.4, 21.05, -8); }); await later(guest, 0.5); await host.waitForFunction(() => GAME.heroes.some(h => !h.local && (h.group ? h.group.position.y : h.pos ? h.pos.y : 0) > 20), null, poll);
  const c0 = (await now(guest)).tide.caught; await guest.evaluate(() => { GAME.player.group.position.set(19.5, 20, -30); }); await guest.waitForFunction((c) => GAME.zone.vellNow().tide.caught > c && GAME.player.ride, c0, poll); step('a guest over the side of the ship is caught by their own boat');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Vell' : 'FAIL co-op Vell');
process.exit(ok ? 0 : 1);
