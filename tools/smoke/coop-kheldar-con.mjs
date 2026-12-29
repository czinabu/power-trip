// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP CON IN KHEL DAR, SMOKE TEST — a host and a guest in two browsers (data/kheldar-quests.js): the man they follow, the purse one of them
// lifts, the hunter one of them pays and the governor's fall are the same on both screens, and a guest can do all of it.
// npm run build && npm run smoke:coop-kheldar-con   (about 6 minutes)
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
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'kheldar' && !GAME.G.hub && !GAME.G.paused, null, poll);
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

  // the host picks the city off the ship; the ready check goes round; both land by the pad
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'KHEL DAR' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /KHEL DAR/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down in the city');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3).map(s => [s.x, s.z].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the city differs between the two screens'); step('the city stands in the same places on both');
  const now = (p) => p.evaluate(() => GAME.zone.kheldarNow()), watch = (p, f) => p.waitForFunction(`(() => { const w = GAME.zone.kheldarNow().watch; return ${f}; })()`, null, poll);
  for (const p of [host, guest]) await p.evaluate(() => setInterval(() => { GAME.player.hp = 100; }, 200));
  for (const p of [host, guest]) await p.evaluate(() => setInterval(() => { GAME.player.hp = 100; }, 200));
  const con = (p) => p.evaluate(() => GAME.zone.kheldarNow().con), until = (p, f, t = 180000) => p.waitForFunction(`(() => { const c = GAME.zone.kheldarNow().con, q = GAME.zone.zoneQuest(); return ${f}; })()`, null, { ...poll, timeout: t }), at = (p, x, z) => p.evaluate(([x, z]) => { GAME.player.group.position.set(x, 0, z); GAME.player.vel.set(0, 0, 0); }, [x, z]);
  for (const p of [host, guest]) await p.evaluate(() => { for (const w of GAME.kheldar.stones) GAME.zone.note('stones', w.id); });
  const tap = async (p, words) => { await p.waitForFunction(w => document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(w), words, poll); await p.keyboard.down('f'); await p.waitForTimeout(120); await p.keyboard.up('f'); };
  // the guest asks, the guest follows
  await at(host, -206, 60); await at(guest, -167, -27); await tap(guest, 'SIDE QUEST'); for (const p of [host, guest]) await until(p, "q && q.id === 'pumps' && c.mark"); step('a guest is asked by the pump keeper, and both see the bursar');
  await at(guest, -182, 26); await until(host, "c.mark.mode === 'go'"); await until(guest, "c.mark.mode === 'look'"); { const [a, b] = [await con(host), await con(guest)]; if (Math.hypot(a.mark.x - b.mark.x, a.mark.z - b.mark.z) > 1.5) throw new Error('he is in two places ' + JSON.stringify([a.mark, b.mark])); } step('he walks, stops and looks round in the same place on both');
  await guest.evaluate(() => { let k = 0; window.__fid = setInterval(() => { const m = GAME.zone.kheldarNow().con.mark; if (!m) return; const p = GAME.player.group.position, s = k++ % 10 < 5 ? 1 : -1; p.x = m.x + Math.sin(m.yaw) * 7 + s * 1.2; p.z = m.z + Math.cos(m.yaw) * 7; }, 60); }); await until(host, "c.mark.mode === 'bolt'"); await guest.evaluate(() => clearInterval(window.__fid)); step('he runs from a guest who moves in front of him');
  // a purse, off an officer, by the guest: the party's
  await at(guest, -10, 22); await guest.evaluate(() => { window.__beh = setInterval(() => { const e = GAME.enemies.find(e => e.type === 'officer' && !e.dead && e.calm); if (!e) return; const a = e.group.rotation.y, p = GAME.player.group.position; p.x = e.group.position.x - Math.sin(a) * 1.3; p.z = e.group.position.z - Math.cos(a) * 1.3; GAME.player.vel.set(0, 0, 0); }, 30); });
  await tap(guest, 'PURSE'); await guest.evaluate(() => clearInterval(window.__beh)); for (const p of [host, guest]) await until(p, 'c.purses === 1'); step('a guest picks an officer\'s pocket, and the purse is the party\'s');
  // the ending: the guest pays the hunter
  await host.evaluate(() => { for (const id of ['pumps', 'marker']) GAME.zone.note('quests', id); GAME.zone.dropQuest(); }); await until(guest, '!q'); await at(host, -170, -172); { const k = await host.evaluate(() => GAME.zone.zoneGivers().find(g => g.id === 'fall')); await at(host, k.x + 1.2, k.z + 1.2); } await tap(host, 'SIDE QUEST'); await until(guest, "q && q.id === 'fall'"); await at(guest, -176, -168);
  await until(guest, "c.hunter && c.hunter.mode === 'offer'"); await guest.evaluate(() => { window.__near = setInterval(() => { const h = GAME.zone.kheldarNow().con.hunter, e = h && GAME.enemies.find(e => e.nid === h.nid); if (!e) return; const p = GAME.player.group.position; p.x = e.group.position.x + 2.2; p.z = e.group.position.z; GAME.player.vel.set(0, 0, 0); }, 40); }); await tap(guest, 'PAY'); await guest.evaluate(() => clearInterval(window.__near)); await until(host, "c.hunter && c.hunter.mode === 'paid' && c.purses === 0"); step('a hunter comes for them both, and the guest pays them off');
  await until(host, "q && q.i === 1"); await until(guest, "q && q.i === 1"); await at(guest, 6.6, -29.4); await guest.waitForFunction(() => document.getElementById('handp') && document.getElementById('handp').classList.contains('on'), null, poll); await guest.keyboard.down('f'); await until(host, 'q && q.i === 2'); await guest.keyboard.up('f'); step('the guest slips it into the crate');
  await until(guest, 'q && q.i === 2'); await at(guest, 6, 4); await at(host, 9, 2); for (const p of [host, guest]) await until(p, 'c.show > 14'); { const [a, b] = await Promise.all([con(host), con(guest)]); if (Math.abs(a.show - b.show) > 1.5) throw new Error('the clocks differ ' + a.show + ' ' + b.show); } step('the governor falls on both screens at once');
  await until(host, 'q && q.i === 3', 420000); await until(guest, 'q && q.i === 3'); { const k = await host.evaluate(() => GAME.zone.zoneGivers().find(g => g.id === 'fall')); await at(guest, k.x + 1.2, k.z + 1.2); } await tap(guest, 'DONE'); for (const p of [host, guest]) await until(p, 'c.gone && !q'); step('she is gone for both of them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op con in Khel Dar' : 'FAIL co-op con in Khel Dar');
process.exit(ok ? 0 : 1);
