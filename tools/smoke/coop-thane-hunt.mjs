// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP HUNT ON THANE, SMOKE TEST — a host and a guest in two browsers (data/thane-quests.js): the trapper one of them snares, the cages, the
// machine the greathorn breaks and the trappers' leaving are the same on both screens, and a guest can do all of it.
// npm run build && npm run smoke:coop-thane-hunt   (HOST=jedi|trooper|mando)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9087';
const server = PeerServer({ port: 9087, host: '127.0.0.1', path: '/' });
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
  for (const p of [host, guest]) await p.evaluate(() => { setInterval(() => { GAME.player.hp = 100; }, 200); for (const w of GAME.thane.stones) GAME.zone.note('stones', w.id); });
  const both = [host, guest], hunt = (p) => p.evaluate(() => GAME.zone.thaneNow().hunt), until = (p, f, t = 180000) => p.waitForFunction(`(() => { const h = GAME.zone.thaneNow().hunt, q = GAME.zone.zoneQuest(); return ${f}; })()`, null, { ...poll, timeout: t });
  const all = async (f, t) => { for (const p of both) await until(p, f, t); }, at = (p, x, z, y = 0) => p.evaluate(([x, z, y]) => { GAME.player.group.position.set(x, y, z); GAME.player.vel.set(0, 0, 0); GAME.player.moveVel.set(0, 0, 0); GAME.player.vy = 0; }, [x, z, y]);
  const tap = async (p, words) => { await p.waitForFunction(w => document.getElementById('zoneqp').classList.contains('on') && document.getElementById('zoneqp').textContent.includes(w), words, poll); await p.keyboard.down('f'); await p.waitForTimeout(120); await p.keyboard.up('f'); };
  const to = async (p, id, words) => { const k = await p.evaluate(id => { const g = GAME.zone.zoneGivers().find(g => g.id === id); return [g.x, g.z, g.y || 0]; }, id); await at(p, k[0] + 0.9, k[1] + 0.9, k[2] + 0.1); await tap(p, words); };
  const work = async (p, s, more) => { await at(p, s.x + 0.4, s.z + 0.5, s.y ? s.y + 0.1 : 0); await p.waitForFunction(() => document.getElementById('handp') && document.getElementById('handp').classList.contains('on'), null, poll); await p.keyboard.down('f'); await until(host, more); await p.keyboard.up('f'); };
  // the rounds out of the way, where a check is about something else
  await host.evaluate(() => { window.__hush = false; setInterval(() => { if (window.__hush) for (const e of GAME.enemies) if (e.beat != null) e.group.position.set(-236, 0, 236); }, 100); });
  // the snares: the guest is asked, and drops one
  await to(guest, 'snares', 'SIDE QUEST'); await all("q && q.id === 'snares'"); step('a guest is asked by the woman who counts, and it is the party\'s');
  const s = await host.evaluate(() => { const [x, z] = GAME.thane.SNARE.at[2]; return GAME.thane.bridgeLay.flatMap(b => b.slabs).sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z))[0]; });
  await at(guest, s[0], s[2], s[1] + 0.1); await at(host, s[0] + 14, s[2]);
  await host.evaluate(s => { window.__under = setInterval(() => { const e = GAME.enemies.find(e => e.beat != null && e.beat !== 99 && !e.dead && e.patrol && !e.patrol.alert); if (e){ e.group.position.x = s[0]; e.group.position.z = s[2]; } }, 50); }, s);
  await tap(guest, 'DROP THE SNARE'); await all('h.taken === 1 && h.hung >= 1'); await host.evaluate(() => clearInterval(window.__under)); step('the guest snares one from the bridge, and he hangs there on both screens');
  // the cages: the guest pulls the pins
  await host.evaluate(() => { GAME.zone.note('quests', 'snares'); GAME.zone.dropQuest(); window.__hush = true; }); await until(guest, '!q');
  const Q = await host.evaluate(() => GAME.thane.THANE_QUESTS.find(q => q.id === 'cages').steps.slice(0, 2).map(s => s.at)), camp = await host.evaluate(() => GAME.thane.CAMP);
  await to(guest, 'cages', 'SIDE QUEST'); await all("q && q.id === 'cages'"); await at(host, camp[0] + 14, camp[1] - 30); await at(guest, Q[0][0].x, Q[0][0].z); await until(guest, 'h.pens.length === 5');
  for (const [i, k] of Q[0].entries()) await work(guest, k, i < Q[0].length - 1 ? `q && q.got.length === ${i + 1}` : 'q && q.i === 1'); await until(guest, 'q && q.i === 1'); await work(guest, Q[1][0], 'q && q.i >= 2');
  await until(guest, 'q && q.i >= 2 && GAME.enemies.some(e => e.type === "greathorn" && !e.dead)'); step('the guest opens the cages, and the greathorn is out on both screens'); await until(host, 'q && q.i === 3', 300000); await until(guest, 'q && q.i === 3'); await to(guest, 'cages', 'DONE'); await all('!q'); step('the beasts see to the camp, and the job is done for both');
  // the machine: the greathorn comes for the guest
  await to(guest, 'feller', 'SIDE QUEST'); await all("q && q.id === 'feller'"); await at(host, camp[0], camp[1] - 30); const st = await host.evaluate(() => GAME.thane.RAM.stand);
  await at(guest, st[0], st[1]); for (let t0 = Date.now(), side = null; ; ){
    const [i, d] = await host.evaluate(() => { const q = GAME.zone.zoneQuest(), e = GAME.enemies.find(e => e.nid === GAME.zone.thaneNow().hunt.horn), M = e && e.b; return [q ? q.i : -1, !!M && (M.do === 'charge' || (M.do === 'paw' && M.t < 0.25))]; });
    if (i !== 0) break; if (Date.now() - t0 > 400000) throw new Error('the machine still stands ' + JSON.stringify(await hunt(host))); if (d !== side || !d) await at(guest, st[0], st[1] + (d ? 5 : 0)); side = d; await guest.waitForTimeout(40);
  }
  await all('q && q.i === 1 && h.hits === 3'); step('the greathorn comes for the guest, and the machine has stopped on both screens'); await to(host, 'feller', 'DONE'); await all('!q');
  // the ending
  await to(guest, 'worth', 'SIDE QUEST'); await all("q && q.id === 'worth'"); const horns = await host.evaluate(() => GAME.thane.HORNS); await work(guest, horns[0], 'q && q.got.length === 1'); await work(host, horns[1], 'q && q.got.length === 2'); await work(guest, horns[2], 'q && q.i === 1'); step('three horns, sounded between them');
  await at(guest, camp[0] + 3, camp[1] - 14); await at(host, camp[0] - 3, camp[1] - 14); await all('h.show > 12'); { const [a, b] = await Promise.all(both.map(hunt)); if (Math.abs(a.show - b.show) > 1.5) throw new Error('the clocks differ ' + a.show + ' ' + b.show); } step('the foreman and the surveyor talk it over on both screens at once');
  await until(host, 'q && q.i === 2', 420000); await until(guest, 'q && q.i === 2'); await to(host, 'worth', 'DONE'); await host.waitForFunction(() => document.querySelector('.cc-opt[data-go="cut"]'), null, poll); await host.$eval('.cc-opt[data-go="cut"]', el => el.click()); await all('h.gone && !q'); step('the trappers are gone for both of them');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op hunt on Thane' : 'FAIL co-op hunt on Thane');
process.exit(ok ? 0 : 1);
