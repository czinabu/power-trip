// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP COUNT ON TESSARIL, SMOKE TEST — a host and a guest in two browsers (data/tessaril-quests.js): the horn, the cells one of them opens, the
// people who follow, the lamp a guest turns, the orders and the night they all leave are the same on both screens, and a guest can do all of it.
// npm run build && npm run smoke:coop-tessaril-count   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9093';
const server = PeerServer({ port: 9093, host: '127.0.0.1', path: '/' });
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

  // the host picks the prison off the ship; the ready check goes round; both land by the pad
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'TESSARIL' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /TESSARIL/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are down at the prison');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const same = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.solids.filter(s => s.h > 3).map(s => [s.x, s.z].map(v => v.toFixed(1)).join()).sort().join(' '))));
  if (same[0].length < 1000 || same[0] !== same[1]) throw new Error('the prison differs between the two screens'); step('the prison stands in the same places on both');
  for (const p of [host, guest]) await p.evaluate(() => { setInterval(() => { GAME.player.hp = 100; }, 200); for (const w of GAME.tessaril.stones) GAME.zone.note('stones', w.id); });
  const both = [host, guest], now = (p) => p.evaluate(() => GAME.zone.tessarilNow().count), until = (p, f, t = 180000) => p.waitForFunction(`(() => { const n = GAME.zone.tessarilNow(), h = n.count, q = GAME.zone.zoneQuest(); return ${f}; })()`, null, { ...poll, timeout: t });
  const all = async (f, t) => { for (const p of both) await until(p, f, t); }, at = (p, x, z, y = null) => p.evaluate(([x, z, y]) => { GAME.player.group.position.set(x, (y ?? GAME.tessaril.landY(x, z)) + 0.05, z); GAME.player.vel.set(0, 0, 0); GAME.player.moveVel.set(0, 0, 0); GAME.player.vy = 0; }, [x, z, y]);
  const tap = async (p, words) => { await p.waitForFunction(w => document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(w), words, poll); await p.keyboard.down('f'); await p.waitForTimeout(120); await p.keyboard.up('f'); };
  const to = async (p, id, words) => { const k = await p.evaluate(id => { const g = GAME.zone.zoneGivers().find(g => g.id === id); return [g.x, g.z, g.y || null]; }, id); await at(p, k[0] + 0.9, k[1] + 0.9, k[2]); await tap(p, words); };
  const work = async (p, s, more) => { await at(p, s.x, s.z); await p.waitForFunction(() => document.getElementById('handp') && document.getElementById('handp').classList.contains('on'), null, poll); await p.keyboard.down('f'); await until(host, more); await p.keyboard.up('f'); };
  // the rounds out of the way, and the lamp dark while a check is about something else
  await host.evaluate(() => { setInterval(() => { for (const e of GAME.enemies) if (e.beat != null) e.group.position.set(-236, 28, 236); }, 100); }); for (const p of both) await p.evaluate(() => GAME.tessaril.lampOut(true));
  const steps = (id) => host.evaluate(id => GAME.tessaril.TESSARIL_QUESTS.find(q => q.id === id).steps, id), cells = await host.evaluate(() => GAME.tessaril.cellLay.map(c => c.spot));
  // the horn is one horn
  await host.evaluate(() => GAME.tessaril.setCount(118)); await all('h.c < 4'); { const [a, b] = await Promise.all(both.map(now)); if (Math.abs(a.c - b.c) > 1.2) throw new Error('the horns differ ' + a.c + ' ' + b.c); } step('one horn, on both screens at once');
  // the bowls: the guest is asked, and opens most of them
  await at(host, 150, 10); await to(guest, 'bowls', 'SIDE QUEST'); await all("q && q.id === 'bowls'"); await work(guest, (await steps('bowls'))[0].at[0], 'q && q.i === 1'); await until(guest, 'q && q.i === 1'); await host.evaluate(() => GAME.tessaril.setCount(12));
  for (const [i, p] of [guest, guest, host, guest, host, guest].entries()){ await until(host, 'h.c > 11 && h.c < 34'); await at(p, ...cells[i]); await tap(p, 'OPEN IT'); await all(`h.cells[${i}] > 0`); } await all('h.line.length === 6'); { const [a, b] = await Promise.all(both.map(now)); if (a.line.map(m => m.slot).join() !== b.line.map(m => m.slot).join() || new Set(a.line.map(m => m.slot)).size !== 2) throw new Error('they follow different people ' + JSON.stringify([a.line, b.line])); } step('the guest opens four cells and the host two, and each man follows whoever let him out');
  await all('q && q.i === 2', 240000); step('six bowls answer'); { const [x, z] = await host.evaluate(() => GAME.tessaril.HIDE.at); await at(guest, x, z); } await all('q && q.i === 3'); await to(guest, 'bowls', 'DONE'); await all('!q'); step('the guest takes them to the pump house');
  // the crank: the guest has the lamp
  for (const p of both) await p.evaluate(() => GAME.tessaril.lampOut(false)); await to(guest, 'crank', 'SIDE QUEST'); await all("q && q.id === 'crank' && h.runs && h.runs.every(r => r.at)"); const K = await host.evaluate(() => GAME.tessaril.CRANK); await at(host, 0, 206); await at(guest, K.at[0], K.at[1], K.y); await tap(guest, 'TAKE THE CRANK'); await all('h.crank && h.crank.slot === 1');
  await guest.evaluate(() => { let t = 0; window.__steer = setInterval(() => { t += 0.05; const A = (GAME.zone.tessarilNow().count.runs || []).filter(r => r.at && !r.end).map(r => Math.atan2(r.at[0], r.at[1])).sort((a, b) => a - b); if (!A.length) return; let best = -1, mid = 0; A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + Math.PI * 2; if (b - a > best){ best = b - a; mid = (a + b) / 2; } }); const y = mid + Math.sin(t * 0.9) * Math.min(0.5, best * 0.25); GAME.G.yaw = Math.atan2(Math.sin(y), Math.cos(y)); }, 50); });
  await all('q && q.i === 0 && h.runs.some(r => r.k > 0)', 240000); { const [a, b] = await Promise.all(both.map(p => p.evaluate(() => GAME.zone.tessarilNow().lamp.a))); const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); if (d > 0.6) throw new Error('the lamps look different ways ' + a + ' ' + b); } step('the lamp goes where the guest looks, on both screens');
  for (let t0 = Date.now(); ; ){ const s = await host.evaluate(() => { const q = GAME.zone.zoneQuest(), n = GAME.zone.tessarilNow(); return [q ? q.i : -1, n.count.crank && n.count.crank.slot, n.watch.hot]; }); if (s[0] !== 0) break; if (Date.now() - t0 > 420000) throw new Error('they are still running ' + JSON.stringify((await now(host)).runs)); if (s[1] == null && !s[2]){ await at(guest, K.at[0], K.at[1], K.y); await guest.keyboard.down('f'); await guest.waitForTimeout(120); await guest.keyboard.up('f'); } await guest.waitForTimeout(600); }
  await all('q && q.i === 1'); await guest.evaluate(() => clearInterval(window.__steer)); await to(guest, 'crank', 'DONE'); await all('!q'); for (const p of both) await p.evaluate(() => GAME.tessaril.lampOut(true)); step('all three lots get away');
  // the ending
  await until(host, 'n.watch.hot === 0'); await to(guest, 'full', 'SIDE QUEST'); await all("q && q.id === 'full'"); const B = (await steps('full'))[0].at; await work(guest, B[0], 'q && q.got.length === 1'); await work(host, B[1], 'q && q.got.length === 2'); await work(guest, B[2], 'q && q.i === 1'); await all('h.night && h.night.t > 8'); { const [a, b] = await Promise.all(both.map(now)); if (Math.abs(a.night.t - b.night.t) > 1.5) throw new Error('the clocks differ ' + a.night.t + ' ' + b.night.t); } step('three bars between them, and the doors are open on both screens');
  await at(host, 0, 150); await at(guest, 10, 150); await all('h.folk > 100', 240000); step('everybody is on the ramps, on both screens'); await at(guest, ...cells[6]); await tap(guest, 'LAST BOWL'); await all('h.cells[6] === 2'); await all('h.night && h.night.over != null', 420000); step('the last bowl is the guest\'s, and the horn goes');
  await all('q && q.i === 2', 240000); await to(host, 'full', 'DONE'); await host.waitForFunction(() => document.querySelector('.cc-opt[data-go="names"]'), null, poll); await host.$eval('.cc-opt[data-go="names"]', el => el.click()); await all('h.gone && !q'); step('the prison is full, for both of them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op count on Tessaril' : 'FAIL co-op count on Tessaril');
process.exit(ok ? 0 : 1);
