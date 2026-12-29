// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP FLYING SMOKE TEST (docs/flight.md) — two browsers on the BUILT game, both aboard the host's ship. Only the host is
// offered the stick; they fly, jump to Hoth and set down there. The guest walks the cabin meanwhile, sees the host at the
// helm, is told where the ship has got to, and goes along when the host lands on a mission.
//   npm run build && npm run smoke:coop-flight

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9063), url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 90000, polling: 250 };   // on a timer: only one of the two pages is in the foreground
const step = (what) => console.log('ok   ' + what);
const HOST = process.env.HOST || 'jedi', GUEST = HOST === 'jedi' ? 'mando' : 'jedi';
const W = HOST === 'trooper' ? { hub: 'kamino', hall: 'deck', archives: 'halls', council: 'warroom' } : HOST === 'mando' ? { hub: 'covert', hall: 'forge' } : { hub: 'temple', hall: 'hall', archives: 'archives', council: 'council' };

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1');   // (the hubs' first-visit welcome: game/hub-welcome.js has its own suite)
          localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_camp_mando', '1'); localStorage.setItem('sw_camp_trooper', '1'); } catch(e){}   // Survival unlocked
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const inHub = (page, wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);

let ok = false;
try {
  const host = await open('host'), guest = await open('guest');
  await host.$eval('#mode-coop', el => el.click()); await host.$eval('#coophost', el => el.click());
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.$eval('#mode-coop', el => el.click()); await guest.fill('#coopcode', code); await guest.$eval('#coopjoin', el => el.click());
  await Promise.all([connected(host), connected(guest)]);
  await host.$eval('#coopclose', el => el.click());
  step('connected');

  // the host walks into the temple; the guest's co-op panel offers to join them there
  await host.$eval('#hero-' + HOST, el => el.click()); await host.$eval('#mode-temple', el => el.click()); await host.$eval('#goText', el => el.click());
  await inHub(host, W.hall);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-' + GUEST, el => el.click());
  await guest.$eval('#coopjointemple', el => el.click());
  await inHub(guest, W.hall);
  await guest.waitForFunction((h) => GAME.G.hubId === h, W.hub, poll);
  step(`the guest (${GUEST}) joins the host (${HOST}) in the host's hub: ${W.hub}`);
  await guest.waitForFunction(() => GAME.partnerShown(), null, poll);
  await host.waitForFunction(() => GAME.partnerShown(), null, poll);
  step('each sees the other in the grand hall');

  const station = async (page, x, z) => {
    await page.evaluate(([x, z]) => { const { G, player } = GAME; player.group.position.set(x, 0.6, z); player.vel.set(0, 0, 0); G.yaw = player.faceYaw = Math.PI; }, [x, z]);
    const t0 = await page.evaluate(() => GAME.G.gt);
    await page.waitForFunction((t0) => GAME.G.gt > t0 + 0.15 && document.getElementById('hubp').classList.contains('on'), t0, poll);
    await page.keyboard.press('f');
    await page.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  };
  await host.evaluate(() => GAME.hub.goWing('ship')); await inHub(host, 'ship');
  await station(host, 0, 3);
  await host.locator('#hubpanel .hb-o', { hasText: 'CALL THE PARTY ABOARD' }).first().dispatchEvent('click');
  await inHub(guest, 'ship'); await host.locator('#hubpanel [data-x]').dispatchEvent('click');
  step('both aboard the host\'s ship');
  await station(guest, 0, -6.8);
  if (await guest.locator('#hubpanel .hb-o', { hasText: 'FLY THE SHIP' }).count()) throw new Error('the guest is offered the stick');
  await guest.locator('#hubpanel [data-x]').dispatchEvent('click');
  step('the guest is not offered the stick');
  await station(host, 0, -6.8);
  await host.locator('#hubpanel .hb-o', { hasText: 'FLY THE SHIP' }).first().dispatchEvent('click');
  await host.waitForFunction(() => GAME.flight.state.S && GAME.flight.on(), null, poll);
  await guest.waitForFunction(() => GAME.partnerShown(), null, poll);
  await host.evaluate(() => { GAME.flight.run(1); GAME.flight.skip(); GAME.flight.run(0.6); }); if (await host.evaluate(() => GAME.flight.state.phase) !== 'fly') throw new Error('the take-off was not skipped');
  step('the host takes her out, and is still at the helm for the guest');
  // the course, the nose on it, and the jump
  await host.keyboard.press('m');
  await host.locator('#hubpanel .gx-w[data-w="hoth"]').dispatchEvent('click');
  await host.locator('#hubpanel .hb-o', { hasText: 'SET A COURSE' }).first().dispatchEvent('click');
  await host.evaluate(() => { const F = GAME.flight.state; GAME.flight.run(0.1); F.S.pos.set(0, 5000, 0); F.S.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(-F.dir.x, -F.dir.z)); F.S.stick.x = F.S.stick.y = 0; GAME.flight.run(0.6); });
  if (!(await host.evaluate(() => GAME.flight.state.ready))) throw new Error('not lined up');
  await host.keyboard.press('f'); await host.evaluate(() => GAME.flight.run(7));
  if (await host.evaluate(() => GAME.flight.state.phase) !== 'fly') throw new Error('the jump did not end');
  await station(guest, 0, -6.8);
  await guest.waitForFunction(() => /HOTH/.test((document.querySelector('#hubpanel .gx-n') || {}).textContent || ''), null, poll);
  await guest.locator('#hubpanel [data-x]').dispatchEvent('click');
  step('the host jumps to Hoth, and the guest\'s helm says so');
  // down on Hoth: the ready check, over the flight, and both into it
  await host.evaluate(() => { const F = GAME.flight.state, P = F.place(); F.S.pos.copy(P.centre); F.S.pos.y += P.radius + 700; GAME.flight.run(0.2); });
  await host.keyboard.press('f');
  await host.locator('#hubpanel .hb-o', { hasText: 'CHALLENGE' }).first().dispatchEvent('click');
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /CHALLENGE/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().dispatchEvent('click');
  // (nobody plays the host: left alone among Hoth's troopers they could fall before a slow guest was down, and the guest then lands in a run that has ended)
  await host.evaluate(() => { GAME.flight.state.byHand = false; setInterval(() => { GAME.player.hp = GAME.player.maxHp; }, 100); });
  for (let i = 0; i < 40 && !(await host.evaluate(() => GAME.G.mode === 'play' && !GAME.G.hub)); i++){
    for (const sel of ['#forms [data-go]', '#armory [data-go]']) if (await host.isVisible(sel)) await host.click(sel, { timeout: 2000 }).catch(() => {});
    await host.waitForTimeout(800);
  }
  await host.waitForFunction(() => GAME.G.mode === 'play' && !GAME.G.hub && !GAME.G.flying && !GAME.flight.on() && document.getElementById('flight').hidden, null, poll);
  await guest.waitForFunction(() => GAME.G.mode === 'play' && !GAME.G.hub && GAME.G.coopGuest, null, poll);
  step('the host lands on a mission, and the guest goes with them');
  ok = !errors.length;
} catch(e){
  console.log('FAIL ' + e.message);
  // (where each of them was left: a hang here has come and gone by itself)
  for (const c of browser.contexts()) for (const p of c.pages()) console.log('  ' + await p.evaluate(() => { const G = GAME.G, on = (q) => [...document.querySelectorAll(q)].filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').map(e => e.id).join(); return JSON.stringify({ hero: G.hero, mode: G.mode, hub: !!G.hub, sel: G.modeSel, mission: G.missionId, guest: !!G.coopGuest, paused: G.paused, card: !!G.cardUp, skill: !!G.skillSelect, flying: !!G.flying, flight: GAME.flight.on(), open: on('.open[id]'), overlay: document.getElementById('overlay').style.display + ' ' + document.getElementById('overlay').className, boot: document.getElementById('boot').hidden ? '' : document.getElementById('boot').className, panel: (document.getElementById('hubpanel').textContent || '').slice(0, 160) }); }).catch(x => x.message));
}
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op flying' : 'FAIL co-op flying');
process.exit(ok ? 0 : 1);
