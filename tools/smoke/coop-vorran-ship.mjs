// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP, HER OWN WEIGHT, SMOKE TEST: two browsers on the BUILT game do Vorran's quests together (data/vorran-quests.js): a seam each at the same
// time, a load whose pin the guest knocks out, the salt; and then the last cut, with the guest standing on the wrong side of it. The front of
// her goes into the sea on both screens, neither of them goes with it, and she is in the same place on both when she has stopped.
//   npm run build && npm run smoke:coop-vorran-ship   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9099';
const server = PeerServer({ port: 9099, host: '127.0.0.1', path: '/' });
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
  for (const p of [host, guest]) await p.evaluate(() => { for (const w of GAME.vorran.stones) GAME.zone.note('stones', w.id); setInterval(() => { if (GAME.vorran.HER.at === 'whole') for (const e of GAME.enemies) if (e.post) e.group.position.set(-230, 0, 230); }, 150); });
  const both = [host, guest], until = (p, f, t = 180000) => p.waitForFunction(`(() => { const h = GAME.zone.vorranNow().launch, q = GAME.zone.zoneQuest(); return ${f}; })()`, null, { ...poll, timeout: t }), all = async (f, t) => { for (const p of both) await until(p, f, t); }, launch = (p) => p.evaluate(() => GAME.zone.vorranNow().launch);
  const tap = async (p, words) => { await p.waitForFunction(w => document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(w), words, poll); await p.keyboard.down('f'); await p.waitForTimeout(120); await p.keyboard.up('f'); };
  const to = async (p, id, words) => { const k = await p.evaluate(id => { const g = GAME.zone.zoneGivers().find(g => g.id === id); return [g.x, g.y || 0, g.z]; }, id); await put(p, k[0] + 0.9, k[1], k[2] + 0.9); await tap(p, words); };
  const D = await host.evaluate(() => { const { SEAMS, LADLES, WEIGH, DECK, VORRAN_QUESTS } = GAME.vorran; return { SEAMS, LADLES, WEIGH, top: DECK.t.y, sacks: VORRAN_QUESTS.find(q => q.id === 'salt').steps[0].at, bells: VORRAN_QUESTS.find(q => q.id === 'weigh').steps[0].at }; });
  // a seam each, at once: the torch is struck and lifted by whoever is standing at it
  const cut = async (p, i) => { const c = await p.evaluate(i => GAME.zone.vorranNow().launch.cuts[i], i); await put(p, c.x, c.y, c.z + 1); for (let n = 0; n < 14; n++){ await until(p, `!h.cuts[${i}] || h.cuts[${i}].p >= 1 || h.cuts[${i}].heat < 0.12`); if (await p.evaluate(i => { const c = GAME.zone.vorranNow().launch.cuts[i]; return !c || c.p >= 1; }, i)) return; await p.keyboard.press('f'); await until(p, `!h.cuts[${i}] || h.cuts[${i}].slot != null`, 20000).catch(() => {}); await until(p, `!h.cuts[${i}] || h.cuts[${i}].slot == null || h.cuts[${i}].heat > 0.66`); if (await p.evaluate(i => { const c = GAME.zone.vorranNow().launch.cuts[i]; return !!c && c.slot != null; }, i)) await p.keyboard.press('f'); await p.waitForTimeout(400); } };
  await to(guest, 'seams', 'SIDE QUEST'); await all("q && q.id === 'seams' && h.cuts.length === 4"); await Promise.all([cut(host, 0), cut(guest, 1)]); await all('h.cuts[0].p >= 1 && h.cuts[1].p >= 1'); step('a seam each, at the same time'); await Promise.all([cut(host, 2), cut(guest, 3)]); await all('q && q.i === 1'); await to(guest, 'seams', 'DONE'); await all('!q'); step('four seams, on both screens');
  // the salt goes in from whoever is there when a lid is up
  await to(host, 'salt', 'SIDE QUEST'); await all("q && q.id === 'salt'"); await put(host, D.sacks[0][0], 0, D.sacks[0][1] + 1); await tap(host, 'TAKE'); await put(guest, D.sacks[1][0], 0, D.sacks[1][1] + 1); await tap(guest, 'TAKE'); await put(guest, D.sacks[2][0], 0, D.sacks[2][1] + 1); await until(host, 'q.got.length === 2'); await tap(guest, 'TAKE'); await all('q && q.i === 1');
  for (const [i, p] of [[0, host], [1, guest], [2, guest]]){ const [x, z] = D.LADLES.at[i]; await put(p, x - (i === 2 ? 0 : 3.2), 0, z + (i === 2 ? 3.2 : 0)); await tap(p, 'TIP'); await all(`h.salt[${i}] || q.i === 2`); } await all('q && q.i === 2'); await to(guest, 'salt', 'DONE'); await all('!q'); step('three ladles, and both screens agree on them');
  // one load, whose pin the guest has: down on both, and the guest goes on up on the hook
  await to(host, 'loads', 'SIDE QUEST'); await all("q && q.id === 'loads'"); { const [x, z] = await host.evaluate(() => GAME.vorran.pickOf(GAME.vorran.CRANES[0])); await host.evaluate(() => { const { CRANES, LIFT, CLOCK } = GAME.vorran; CLOCK.t = -CRANES[0].off + 100 * (LIFT.down + LIFT.up + LIFT.set + LIFT.back) + 0.3; }); await later(guest, 0.6); await put(host, 0, 0, 120); await put(guest, x, 0.4, z); await tap(guest, 'KNOCK THE PIN OUT'); await all('h.loads.east && h.falling === 1'); await guest.waitForFunction(() => !GAME.player.ride && GAME.player.group.position.y > 36.5, null, poll); step('the guest drops a load, it falls on both screens, and the guest does not'); }
  for (const p of both) await p.evaluate(() => GAME.zone.dropQuest()); await all('!q');
  // the end of it: the guest is standing out on the front of her
  await to(host, 'weigh', 'SIDE QUEST'); await all("q && q.id === 'weigh'"); for (const [i, b] of D.bells.entries()){ const p = both[i % 2]; await put(p, b.x, b.y, b.z); await p.waitForFunction(() => document.getElementById('handp') && document.getElementById('handp').classList.contains('on'), null, poll); await p.keyboard.down('f'); await until(host, `q && (q.i === 1 || q.got.length > ${i})`); await p.keyboard.up('f'); await all(`q && (q.i === 1 || q.got.length > ${i})`); } await all("q && q.i === 1 && h.cuts.length === 1");
  await put(guest, 4, D.top, -96); await put(host, D.WEIGH.pins[0].x, D.top, D.WEIGH.pins[0].z + 1); await tap(host, 'FINISH THE CUT'); await all("h.W && h.W.mode === 'part'"); step('she parts on both screens'); await all("h.W && h.W.t > 9 && GAME.player.ride && GAME.player.ride.kind === 'stand'"); { const [a, b] = await Promise.all(both.map(launch)); if (Math.abs(a.W.t - b.W.t) > 4) throw new Error(`she is at ${a.W.t} on one and ${b.W.t} on the other`); }
  await all("h.at === 'gone' && q && q.i === 2", 240000); { const [a, b] = await Promise.all(both.map(launch)); if (a.bow.some((n, i) => Math.abs(n - b.bow[i]) > 0.01)) throw new Error('she lies in two places'); for (const p of both){ await p.waitForFunction(() => !GAME.player.ride, null, poll); const q = await at(p); if (q[2] < -41 || q[1] < 56) throw new Error('somebody went with her ' + q); } } step('the front of her lies in the sea, and nobody went with it');
  await to(guest, 'weigh', 'DONE'); await host.waitForFunction(() => document.querySelector('.cc-opt[data-go="spill"]'), null, poll); await host.$eval('.cc-opt[data-go="spill"]', el => el.click()); await all('!q'); step('done, for both of them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op launch' : 'FAIL co-op launch');
process.exit(ok ? 0 : 1);
