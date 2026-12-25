// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BOUNTY HUNT FOR TWO (game/bounty.js): a Mandalorian hosts, a Jedi joins, on the BUILT game with the drawing off.
//   · HUNT SOMEBODY at the covert's bounty board flies both to the old city, and the names come up as they land;
//   · the host takes one: the same hunt is dealt on both screens, under each hero's own name for it;
//   · the guest's F counts: they ask the first witness and pick somebody out of the crowd (the wrong one), and both screens move;
//   · the target runs on both screens; the guest beats them, binds them, and the light in it is the guest's;
//   · the prisoner walks in the same place on both, goes with the guest, and both are paid as bringing them in alive;
//   · a second hunt, put back by the guest.
//   npm run build && npm run smoke:coop-bounty

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PORT = +(process.env.PEER_PORT || 9071);
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const poll = { timeout: 60000, polling: 150 }, server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const errors = [], browsers = [], step = (what) => console.log('ok   ' + what);
async function open(name, hero){   // (a browser each: a page behind another one hardly runs)
  const browser = await launchSimBrowser(); browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; setInterval(() => { if (GAME.G.mode === 'play') GAME.player.hp = 1e3; }, 20);
    window.H = () => GAME.hunt.state(); window.at = () => GAME.player.group.position;
    window.hudp = () => document.getElementById('zoneqp').textContent; });
  return page;
}
const settle = async (page) => {   // (a full belt asks which guns to carry)
  for (let k = 0; k < 20 && await page.evaluate(() => !!GAME.G.skillSelect || !!GAME.G.paused); k++){
    for (const sel of ['#armory [data-go]', '#forms [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(300);
  }
};
const stand = (page, x, z, yaw = Math.PI) => page.evaluate(([x, z, yaw]) => { const { G, player } = GAME; player.group.position.set(x, 0.6, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw]);
const F = async (page) => { await page.keyboard.down('f'); await page.waitForTimeout(250); await page.keyboard.up('f'); };
const on = (page, fn, what, arg = null, ms = 45000) => page.waitForFunction(fn, arg, { ...poll, timeout: ms }).catch(async () => { throw new Error(what + ' · ' + JSON.stringify(await page.evaluate(() => { const h = H(); return h ? { p: h.p, i: h.i, t: h.t, w: h.w, q: h.quarry, at: at().toArray().map(Math.round), say: hudp() } : 'no hunt'; }))); });

let ok = false, host, guest;
try {
  [host, guest] = await Promise.all([open('host'), open('guest')]); const both = [host, guest];
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of both) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  const inHub = (p) => p.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.hub, null, poll);
  await host.$eval('#hero-mando', el => el.click()); await host.click('#mode-temple'); await host.click('#goText'); await inHub(host); await settle(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-jedi', el => el.click()); await guest.click('#coopjointemple'); await inHub(guest); await settle(guest);
  await host.evaluate(() => GAME.hub.goWing('hangar')); await host.waitForFunction(() => GAME.G.hubWing === 'hangar' && !GAME.G.paused, null, poll); await settle(host);
  await stand(host, -18.4, -12); await host.waitForFunction(() => document.getElementById('hubp').classList.contains('on'), null, poll);
  await F(host); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'HUNT SOMEBODY' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /JEDHA/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click();
  for (const p of both) await p.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'jedha' && !GAME.G.hub, null, poll);
  step('HUNT SOMEBODY at the covert\'s board flies them both to the old city');
  await host.waitForFunction(() => document.querySelector('.cc-opt[data-go="tollman"]'), null, poll); await host.waitForTimeout(500);
  await host.$eval('.cc-opt[data-go="tollman"]', el => el.click());
  for (const p of both) await on(p, () => H() && H().id === 'tollman', 'the hunt is not on this screen');
  const same = await Promise.all(both.map(p => p.evaluate(() => JSON.stringify([H().D.look, H().D.hide, H().D.clues.map(c => [c.kind, c.good]), H().D.people.map(p => !!p.it)]))));
  if (same[0] !== same[1]) throw new Error('two different hunts: ' + same.join('  '));
  step('the names come up as they land, and the host\'s pick is the same hunt on both screens');

  const clue = async (page, i) => {
    const c = await page.evaluate((i) => H().D.clues[i], i), o = c.kind === 'ask' ? c : c.things[c.good];
    await stand(page, o.x + 1, o.z);
    await on(page, (v) => hudp().includes(v), 'no prompt at the clue', c.kind === 'ask' ? 'ASK ABOUT' : c.verb);
    await F(page); for (const p of both) await on(p, (n) => H().i === n && H().f.length === n && H().trail, 'clue ' + (i + 1) + ' is not known here', i + 1);
  };
  await clue(guest, 0); step('the guest asks the first witness, and both know it and see the tracks');
  await clue(host, 1); await clue(guest, 2); step('the other two clues, one each');
  const D = await guest.evaluate(() => H().D), wrong = D.people.findIndex(p => !p.it), m = D.people[wrong];
  await stand(host, D.hide.x + 9, D.hide.z); await stand(guest, D.hide.x + (m.x - D.hide.x) * 1.4, D.hide.z + (m.z - D.hide.z) * 1.4);
  await on(guest, () => hudp().includes('THIS ONE'), 'nobody to pick'); await F(guest);
  for (const p of both) await on(p, () => H().p === 'hunt' && !H().ok, 'the wrong pick is not on this screen');
  await on(host, () => H().quarry.ph === 'run', 'they never ran'); await on(guest, () => H().quarry.ph === 'run' && H().quarry.e && H().trail, 'the guest does not see them run');
  step('the guest picks the wrong one, and the target runs on both screens');

  // the guest beats them
  await guest.evaluate(() => { window.__beat = setInterval(() => { const h = H(), q = h && h.quarry; if (!q || !q.e || q.ph === 'walk') return; const e = GAME.enemies.find(e => !e.dead && Math.hypot(e.group.position.x - q.e.x, e.group.position.z - q.e.z) < 0.1); if (!e) return;
    at().set(q.e.x + 1.7, 0.4, q.e.z); GAME.player.vel.set(0, 0, 0); if (e.state !== 'yield') GAME.damageEnemy(e, 24, at().clone().set(-1, 0, 0), 1); else clearInterval(window.__beat); }, 260); });
  await host.evaluate(() => setInterval(() => { for (const e of GAME.enemies) if (!e.dead && !e.wanted && e.state !== 'spawn') GAME.damageEnemy(e, 9999, null, 0, false, false); }, 700));
  await on(host, () => H().quarry.e && H().quarry.e.state === 'yield', 'they never gave up', null, 90000);
  await on(guest, () => H().quarry.e && H().quarry.e.state === 'yield', 'not on their knees at the guest'); await guest.waitForTimeout(1100);
  const align = await Promise.all(both.map(p => p.evaluate(() => GAME.PROFILE.profileOf(GAME.G.hero).align)));
  await on(guest, () => { const q = H().quarry.e; at().set(q.x + 1.6, 0.4, q.z); return [...document.querySelectorAll('#hud *, body > *')].some(e => /BIND THEM/.test(e.textContent)); }, 'no BIND THEM for the guest'); await F(guest);
  for (const p of both) await on(p, () => H().quarry.ph === 'walk' && H().quarry.prisoner, 'no prisoner on this screen');
  await guest.waitForTimeout(400);
  const now = await Promise.all(both.map(p => p.evaluate(() => GAME.PROFILE.profileOf(GAME.G.hero).align)));
  if (!(now[1] > align[1]) || now[0] !== align[0]) throw new Error('the light went to the wrong hand: ' + align + ' to ' + now);
  step('the guest beats them, binds them, and the light in it is the guest\'s');

  // the guest walks them in; the host stands well back
  await host.evaluate(() => setInterval(() => { const h = H(), q = h && h.quarry; if (q && q.prisoner) at().set(q.prisoner.x + 14, 0.4, q.prisoner.z + 3); }, 200));
  await guest.evaluate(() => { let way = null; setInterval(() => { const h = H(), q = h && h.quarry; if (!q || !q.prisoner) return; const m = q.marks[0], p = at(); if (Math.hypot(p.x - q.prisoner.x, p.z - q.prisoner.z) > 7) return;
    way = GAME.navRoute(p.x, p.z, m.x, m.z, 0, 60000) || [[m.x, m.z]]; const c = way.find(c => Math.hypot(c[0] - p.x, c[1] - p.z) > 0.6) || [m.x, m.z], d = Math.hypot(c[0] - p.x, c[1] - p.z), v = Math.min(d, 0.6) / (d || 1); p.x += (c[0] - p.x) * v; p.z += (c[1] - p.z) * v; }, 100); });
  await guest.waitForTimeout(2500);
  const [a, b] = await Promise.all(both.map(p => p.evaluate(() => H() && H().quarry.prisoner)));
  if (a && b && Math.hypot(a.x - b.x, a.z - b.z) > 3) throw new Error('two prisoners: ' + JSON.stringify([a, b]));
  for (const p of both) await on(p, () => !H(), 'never handed over', null, 120000);
  const paid = await Promise.all(both.map(p => p.evaluate(() => { const r = GAME.PROFILE.profileOf(GAME.G.hero); return [r.bounties && r.bounties.tollman, r.takenAlive]; })));
  if (paid.some(p => p[0] !== 2 || p[1] !== 1)) throw new Error('paid: ' + JSON.stringify(paid));
  step('the prisoner goes with the guest to the waystone, and both are paid for bringing them in alive');

  await host.evaluate(() => GAME.hunt.act('take', 'warden')); await on(guest, () => H() && H().id === 'warden', 'the second hunt is not here');
  await guest.evaluate(() => GAME.hunt.act('drop')); for (const p of both) await on(p, () => !H(), 'not put back here');
  step('a second hunt, put back by the guest');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message.split('\n')[0]); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 8).join('\n  '));
for (const b of browsers) await b.close(); server.close?.();
console.log(ok ? 'PASS a bounty hunt for two' : 'FAIL a bounty hunt for two');
process.exit(ok ? 0 : 1);
