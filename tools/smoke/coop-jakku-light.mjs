// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP, ONE MORE TIME, SMOKE TEST: two browsers on the BUILT game do Jakku's jobs together (data/jakku-quests.js): a bomb each off her walls at the same
// time; the guest steers the sled in front of the storm with the host sitting on it; two of the droids get up for a guest who moves; and then her
// engines, lit by the guest and seen by both, one from the bridge and one from the town. She is lit on both screens when it is over.
//   npm run build && npm run smoke:coop-jakku-light   (HOST=jedi|trooper|mando|six)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9092';
const server = PeerServer({ port: 9092, host: '127.0.0.1', path: '/' });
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'jakku' && !GAME.G.hub && !GAME.G.paused, null, poll);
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

  // the host picks Jakku off the ship; the ready check goes round; both land among the pilgrims
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'JAKKU' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /GRAVEYARD/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down at the landing');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3 && !s.lift).map(s => [s.x, s.z, s.h].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the wrecks differ between the two screens'); step('everything stands in the same places on both');
  const poke = 'GAME.zone.jakkuNow().torch', put = (p, x, z, y = 0) => p.evaluate(([x, y, z]) => { const { player } = GAME; player.group.position.set(x, (y || GAME.jakku.landY(x, z)) + 0.05, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; }, [x, y, z]);
  for (const p of [host, guest]) await p.evaluate(() => { GAME.jakku.JAKKU_LIFE.threat = {}; for (const w of GAME.jakku.stones) GAME.zone.note('stones', w.id); setInterval(() => { GAME.player.hp = 100; for (const e of GAME.enemies) if (e.post && !e.dead) e.group.position.set(-330, 0, 330); }, 100); });
  const both = [host, guest], until = async (p, f, t = 120000) => { try { await p.waitForFunction(`(() => { const T = ${poke}, q = GAME.zone.zoneQuest(), J = GAME.jakku; return ${f}; })()`, null, { ...poll, timeout: t }); } catch(e){ throw new Error(`${p === host ? 'host' : 'guest'} never saw ${f}: ` + await p.evaluate(() => JSON.stringify([GAME.zone.zoneQuest() && [GAME.zone.zoneQuest().id, GAME.zone.zoneQuest().i], GAME.zone.jakkuNow().torch, document.getElementById('zoneqp').textContent]).slice(0, 900))); } }, all = (f, t) => Promise.all(both.map(p => until(p, f, t)));
  const tap = async (p, words) => { await until(p, `document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(${JSON.stringify(words)})`); await p.keyboard.down('f'); await p.waitForTimeout(120); await p.keyboard.up('f'); };
  const to = async (p, id, words) => { const g = await p.evaluate(id => { const g = GAME.zone.zoneGivers().find(g => g.id === id); return [g.x + 0.9, g.z + 0.9, g.y || 0]; }, id); await put(p, ...g); await tap(p, words); };
  const D = await host.evaluate(() => { const { BOMBS, DESKS, HER, SLED, TORCH, WHEEL, HORN_AT, midX, JAKKU_QUESTS } = GAME.jakku, s = (id, i) => JAKKU_QUESTS.find(q => q.id === id).steps[i].at; return { BOMBS: BOMBS.map(b => ({ ...b, side: b.x < midX(b.y) ? 1 : -1 })), DESKS, HER, SLED, TORCH, WHEEL, HORN_AT, drums: s('sail', 0), feeds: s('light', 1) }; });
  // a bomb each, at once: both screens have each of them on the right back
  await to(guest, 'bombs', 'SIDE QUEST'); await all("q && q.id === 'bombs' && T.bombs.length === 3"); const off = async (p, i) => { const b = D.BOMBS[i]; await put(p, b.x + b.side, b.z, b.y); await tap(p, 'PULL IT'); }, out = async (p, i) => { const b = D.BOMBS[i]; await put(p, b.hole.x - b.hole.out[0], b.hole.z - b.hole.out[1], b.y); await tap(p, 'THROW'); };
  await Promise.all([off(host, 0), off(guest, 1)]); await all('T.bombs[0].s === 1 && T.bombs[1].s === 1 && T.bombs[0].slot !== T.bombs[1].slot'); await Promise.all([out(host, 0), out(guest, 1)]); await all('T.bombs[0].s === 2 && T.bombs[1].s === 2'); step('a bomb each, out of her at the same time'); await off(guest, 2); await out(guest, 2); await all('q && q.i === 1'); await to(host, 'bombs', 'DONE'); await all('!q');
  // the guest steers, the host sits
  await to(host, 'sail', 'SIDE QUEST'); await all("q && q.id === 'sail'"); for (const [x, z] of D.drums){ await put(guest, x, z + 1); await tap(guest, 'ROLL'); } await all('q && q.i === 1 && T.sled'); await put(host, D.SLED.at[0] + 2, D.SLED.at[1] + 1); await put(guest, D.SLED.at[0] - 2, D.SLED.at[1]);
  await guest.evaluate(() => { const { keys } = GAME, { SLED } = GAME.jakku; window.bot = setInterval(() => { const s = GAME.zone.jakkuNow().torch.sled; if (!s || s.mode !== 'go'){ keys.a = keys.d = false; return; } const [x, z] = SLED.lane[s.leg], q = Math.atan2(x - s.x, z - s.z) - s.yaw, d = Math.atan2(Math.sin(q), Math.cos(q)); keys.a = d > 0.08; keys.d = d < -0.08; }, 30); });
  await tap(guest, 'RAISE THE SAIL'); await all("T.sled && T.sled.mode === 'go' && T.sled.slot != null"); await host.evaluate(() => { const s = GAME.zone.jakkuNow().torch.sled, { player } = GAME; player.group.position.set(s.x, s.y + 0.3, s.z); }); await tap(host, 'GET ON').catch(() => {}); let gap = 0, sat = false; for (let n = 0; n < 200; n++){ const [a, b] = await Promise.all(both.map(p => p.evaluate(() => { const s = GAME.zone.jakkuNow().torch.sled; return s && [s.mode, s.x, s.z, !!GAME.player.ride]; }))); if (!a || !b || a[0] !== 'go' || b[0] !== 'go') break; gap = Math.max(gap, Math.hypot(a[1] - b[1], a[2] - b[2])); sat = sat || a[3]; await host.waitForTimeout(400); }
  await all('q && q.i === 2', 240000); if (!sat || gap > 14) throw new Error(`the host sat on it: ${sat}, and the sled was ${gap.toFixed(1)} m out at the most`); for (const p of both) await p.waitForFunction(() => !GAME.player.ride, null, poll); step(`the guest sails it in with the host on board (${gap.toFixed(1)} m apart on the two screens at the most)`); await guest.evaluate(() => clearInterval(window.bot)); await to(guest, 'sail', 'DONE'); await all('!q');
  // moving while they look, and then the desks from both sides
  await to(host, 'wake', 'SIDE QUEST'); await all("q && q.id === 'wake'"); await put(host, 0, 300); const c = await guest.evaluate(() => [GAME.jakku.CORE.x, GAME.jakku.CORE.z + 12]); await put(guest, ...c); await guest.evaluate(() => { window.pace = setInterval(() => { const { EYES, CLOCK, eyesLit, CORE } = GAME.jakku; if (eyesLit(CLOCK.t)) GAME.player.group.position.x = CORE.x + Math.sin(performance.now() / 500) * 2; }, 16); });
  await all('GAME.enemies.filter(e => !e.dead && !e.post).length >= 2', 120000); step('two of them get up for the guest, on both screens'); await guest.evaluate(() => clearInterval(window.pace)); await host.evaluate(() => setInterval(() => { for (const e of GAME.enemies) if (e.woken && !e.dead) GAME.damageEnemy(e, 9999); }, 200));
  for (const [i, d] of D.DESKS.entries()){ const p = both[i % 2]; await put(p, d.x - Math.sin(d.a) * 1.2, d.z - Math.cos(d.a) * 1.2, d.y); for (let n = 0; n < 6 && !(await p.evaluate(i => GAME.zone.jakkuNow().torch.desks[i] !== false, i)); n++){ await tap(p, 'SWITCH'); await p.waitForTimeout(900); } } await all('q && q.i === 1 && T.woke'); await to(guest, 'wake', 'DONE'); await all('!q'); step('four desks between them, and the lot of them are awake on both');
  // and she goes: the host up there, the guest among the people
  await to(host, 'light', 'SIDE QUEST'); await all("q && q.id === 'light' && q.i === 1", 60000); await all('T.march > 40'); for (const [i, f] of D.feeds.entries()){ const p = both[i % 2]; await put(p, f.x, f.z, f.y); await p.waitForFunction(() => document.getElementById('handp') && document.getElementById('handp').classList.contains('on'), null, poll); await p.keyboard.down('f'); await until(host, `q && (q.i === 2 || q.got.length > ${i})`); await p.keyboard.up('f'); await all(`q && (q.i === 2 || q.got.length > ${i})`); }
  await put(host, D.WHEEL.x + 1.5, D.WHEEL.z, 152); await all('q && q.i === 3 && T.L'); { const q = D.TORCH.pilots[D.TORCH.one]; await put(guest, q.x + 1, q.z + 1.4, 152); await tap(guest, 'LIGHT ALL FOUR'); } await all("T.L && T.L.mode !== 'pilots'"); await put(guest, -80, -90); await all("T.L && T.L.mode === 'burn'"); step('the guest lights them, and she goes on both screens'); await all("T.L && T.L.t > 6 && GAME.player.ride && GAME.player.ride.kind === 'stand'"); { const [a, b] = await Promise.all(both.map(p => p.evaluate(() => GAME.zone.jakkuNow().torch.L.t))); if (Math.abs(a - b) > 4) throw new Error(`the fire is at ${a} on one and ${b} on the other`); }
  await all('T.lit && T.up && q && q.i === 4 && !GAME.player.ride', 240000); { const q = await Promise.all(both.map(p => p.evaluate(() => GAME.player.group.position.y))); if (Math.abs(q[0] - 152) > 1 || q[1] > 12) throw new Error('somebody was moved ' + q); } step('she is lit on both, one of them up there and one in the town');
  await to(guest, 'light', 'DONE'); await host.waitForFunction(() => document.querySelector('.cc-opt[data-go="stay"]'), null, poll); await host.$eval('.cc-opt[data-go="stay"]', el => el.click()); await all('!q'); step('done, for both of them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message + ' ' + (String(e.stack).match(/coop-jakku-light\.mjs:\d+:\d+/) || '')); for (const c of browser.contexts()) for (const p of c.pages()) console.log('  ' + await p.evaluate(() => JSON.stringify([GAME.G.mode, GAME.G.zone, GAME.G.hub, GAME.G.hubWing, GAME.G.paused, (document.getElementById('hubpanel') || {}).className, (document.getElementById('hubpanel') || {}).textContent?.slice(0, 200)])).catch(x => x.message)); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op Jakku, one more time' : 'FAIL co-op Jakku, one more time');
process.exit(ok ? 0 : 1);
