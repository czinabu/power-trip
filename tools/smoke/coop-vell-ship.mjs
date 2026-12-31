// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP, TAKING THE GALLOWS, SMOKE TEST: two browsers on the BUILT game play three of Vell's quests together (data/vell-quests.js): a lamp buoy
// each, the guest at the storm glass, and then the guest at the wheel with the chains still on her: she goes where the guest steers on both
// screens, the great wave takes her over the bar, and both of them are on her deck when she lies still.
//   npm run build && npm run smoke:coop-vell-ship   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9097';
const server = PeerServer({ port: 9097, host: '127.0.0.1', path: '/' });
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
  for (const p of [host, guest]) await p.evaluate(() => { GAME.vell.VELL_LIFE.threat = {}; setInterval(() => { GAME.player.hp = 100; }, 200); for (const w of GAME.vell.stones) GAME.zone.note('stones', w.id); });
  const both = [host, guest], now = (p) => p.evaluate(() => GAME.vell.shipNow()), until = (p, f, t = 180000) => p.waitForFunction(`(() => { const h = GAME.vell.shipNow(), n = GAME.zone.vellNow(), q = GAME.zone.zoneQuest(); return ${f}; })()`, null, { ...poll, timeout: t });
  const all = async (f, t) => { for (const p of both) await until(p, f, t); }, at = (p, x, z, y = null) => p.evaluate(([x, z, y]) => { if (GAME.player.ride) GAME.speeder.free.bring(x, z, 0); GAME.player.group.position.set(x, (y ?? GAME.vell.dryY(x, z)) + 0.05, z); GAME.player.vel.set(0, 0, 0); GAME.player.moveVel.set(0, 0, 0); GAME.player.vy = 0; }, [x, z, y]);
  const tap = async (p, words) => { await p.waitForFunction(w => document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(w), words, poll); await p.keyboard.down('f'); await p.waitForTimeout(120); await p.keyboard.up('f'); };
  const to = async (p, id, words) => { const k = await p.evaluate(id => { const g = GAME.zone.zoneGivers().find(g => g.id === id); return [g.x, g.z, g.y || null]; }, id); await at(p, k[0] + 0.9, k[1] + 0.9, k[2]); await tap(p, words); };
  const work = async (p, s, more) => { await at(p, s.x, s.z, s.y); await p.waitForFunction(() => document.getElementById('handp') && document.getElementById('handp').classList.contains('on'), null, poll); await p.keyboard.down('f'); await until(host, more); await p.keyboard.up('f'); };
  // the rounds out of the way, and the great wave somewhere else until he is asked for
  await host.evaluate(() => { const T = GAME.vell; setInterval(() => { for (const e of GAME.enemies) if (e.beat != null) e.group.position.set(-108, 18, 360); if (!T.shipNow().V && !(T.shipNow().hush && T.shipNow().hush.go != null) && T.tollZ() > -700) T.callToll(T.TOLL.from + 1); }, 100); });
  const D = await host.evaluate(() => { const { SLIP, BUOYS, HUSH, VOYAGE, SHIP } = GAME.vell; return { SLIP, BUOYS, HUSH, VOYAGE, helm: [...SHIP.helm], bars: GAME.vell.VELL_QUESTS.find(q => q.id === 'over').steps[0].at }; });
  // the lamps: a rope each
  await to(guest, 'lamps', 'SIDE QUEST'); await all("q && q.id === 'lamps'"); const board = async (p, m) => { await at(p, ...await p.evaluate(m => GAME.vell.MOORINGS[m].stand, m)); await p.evaluate(() => GAME.speeder.free.on()); await p.waitForFunction(() => GAME.player.ride && GAME.player.ride.kind === 'bike', null, poll); };
  const hop = (p, x, z) => p.evaluate(([x, z]) => { const V = GAME.speeder.D.free; Object.assign(V, { x, z, vx: 0, vz: 0, vy: 0, fly: 0, y: GAME.vell.seaY(x, z), rollT: 0, rollCd: 0 }); }, [x, z]);
  await board(host, 0); await board(guest, 1); const [f0, f1, f2] = D.BUOYS.from, [t0, t1, t2] = D.BUOYS.to; await hop(guest, f0[0] + 3, f0[1] + 3); await hop(host, f1[0] + 3, f1[1] + 3); await all('h.buoys[0].slot === 1 && h.buoys[1].slot === 0'); step('a rope on one each, and both screens know whose');
  const haul = async (p, i, way) => { let [x, z] = await p.evaluate(() => [GAME.speeder.D.free.x, GAME.speeder.D.free.z]); for (const [a, b] of way){ for (let n = 0; n < 60; n++){ const d = Math.hypot(a - x, b - z); if (d < 1) break; const k = Math.min(8, d) / d; x += (a - x) * k; z += (b - z) * k; await hop(p, x, z); await p.waitForTimeout(260); if ((await now(host)).buoys[i].home != null) return; } } };
  await Promise.all([haul(guest, 0, [[-20, 70], [110, 70], t0]), haul(host, 1, [t1])]); await hop(guest, f2[0] + 3, f2[1] + 3); await until(host, 'h.buoys[2].slot === 1'); await haul(guest, 2, [t2]); await all('q && q.i === 1 && h.buoys.every(b => b.home != null)'); { const [a, b] = await Promise.all(both.map(now)); if (a.buoys.some((q, i) => Math.hypot(q.x - b.buoys[i].x, q.z - b.buoys[i].z) > 14)) throw new Error('the lamps differ ' + JSON.stringify([a.buoys, b.buoys])); } step('three lamps by the gap, in the same places on both');
  await to(guest, 'lamps', 'DONE'); await all('!q');
  // the glass: the guest has hold of it
  await at(host, -60, 370); await to(guest, 'glass', 'SIDE QUEST'); await all("q && q.id === 'glass'"); await at(guest, D.HUSH.at[0], D.HUSH.at[1] + 2.4, D.HUSH.y); await tap(guest, 'TAKE HOLD'); await all('h.hush && h.hush.slot === 1'); await all('h.hush && h.hush.go != null && h.cutters === 4', 240000); { const [a, b] = await Promise.all(both.map(p => p.evaluate(() => GAME.vell.tollZ()))); if (Math.abs(a - b) > 40) throw new Error('he is in two places ' + a + ' ' + b); } await all('q && q.i === 1', 240000); await to(guest, 'glass', 'DONE'); await all('!q'); step('the guest holds the storm back, and he goes over the cutters on both screens');
  // the voyage: the guest has the wheel, and the chains are still on her
  await to(host, 'over', 'SIDE QUEST'); await all("q && q.id === 'over'"); await work(host, D.bars[0], 'q && q.got.length === 1'); await work(guest, D.bars[1], 'q && q.i === 1'); await at(host, 0, -40, 21); await at(guest, D.helm[0], D.helm[1] + 1.4, 26); await tap(guest, 'TAKE THE WHEEL'); await all("h.V && h.V.slot === 1 && h.at === 'sea'"); await all("h.V && h.V.mode === 'sail'"); for (const p of both) await p.waitForFunction(() => GAME.player.ride && GAME.player.ride.kind === 'helm', null, poll); step('the guest takes the wheel, both are aboard, and the last chain parts');
  await guest.evaluate(() => { const K = GAME.keys, L = GAME.vell.VOYAGE.gates, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let i = 0; window.__steer = setInterval(() => { const v = GAME.vell.shipNow().V; if (!v){ K.a = K.d = K.w = false; clearInterval(window.__steer); return; } const g = L[i] || [240, v.z + 80]; if (Math.hypot(g[0] - v.x, g[1] - v.z) < (i < 2 ? 34 : 26)) i++; const a = wrap(Math.atan2(g[0] - v.x, g[1] - v.z) - v.yaw - v.turn * 1.6); K.a = a > 0.04; K.d = a < -0.04; K.w = true; }, 50); });
  await until(host, 'h.V && h.V.x > 60', 240000); { const [a, b] = await Promise.all(both.map(now)); if (Math.hypot(a.V.x - b.V.x, a.V.z - b.V.z) > 12) throw new Error('she is in two places ' + JSON.stringify([a.V, b.V])); const d = await Promise.all(both.map(p => p.evaluate(() => { const v = GAME.vell.shipNow().V, p = GAME.player.group.position; return Math.hypot(p.x - v.x, p.z - v.z); }))); if (d.some(n => n > 60)) throw new Error('somebody was left behind ' + d); } step('she goes where the guest steers, on both screens');
  await all("h.V && h.V.mode === 'ride'", 420000); step('he picks her up'); await all("h.at === 'home' && !h.V && q && q.i === 2", 240000); for (const p of both){ await p.waitForFunction(() => !GAME.player.ride, null, poll); const y = await p.evaluate(() => GAME.player.group.position.y); if (y < 20) throw new Error('somebody is not on her deck: ' + y); } step('and she lies in the Crown, with both of them on her deck');
  await to(host, 'over', 'DONE'); await host.waitForFunction(() => document.querySelector('.cc-opt[data-go="tell"]'), null, poll); await host.$eval('.cc-opt[data-go="tell"]', el => el.click()); await all('!q'); step('done, for both of them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Gallows' : 'FAIL co-op Gallows');
process.exit(ok ? 0 : 1);
