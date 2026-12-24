// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JOURNEY FOR TWO: The Burning Archive (game/journey.js) with a guest in it, on the BUILT game with the drawing off.
// The guest comes in at the seals; the floor goes under both of them and both come down in the vault; the Ledger leaves its
// stand on both screens, the roof closes in at the same place on both, and the mission ends for both. Then a guest who joins
// a run that is already past the fall is put down in the vault with the host.
//   npm run build && npm run smoke:coop-journey

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9047);
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const poll = { timeout: 60000, polling: 200 };
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await launchSimBrowser(), errors = [];
async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_mission_vault_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {};
    setInterval(() => { if (GAME.G.mode === 'play') GAME.player.hp = 1e3; }, 20); });   // (nobody here is fighting back: they have to last)
  return page;
}
const past = () => { const { G } = GAME; if (G.cutscene) GAME.cutscene.skipScene(); const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); if (G.paused){ const o = document.getElementById('goText'); if (o) o.click(); } GAME.player.hp = Math.max(GAME.player.hp, 1e3); };
async function toPlay(page){
  for (let i = 0; i < 20 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused)); i++){
    await page.evaluate(past);
    for (const sel of ['#goText', '#trainNo', '#forms [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(400);
  }
}
const info = () => { const M = GAME.missionState(), J = GAME.journey.state(), p = GAME.player.group.position; return { i: M.i, o: M.o && M.o.kind, mode: GAME.G.mode, at: p.toArray().map(v => +v.toFixed(1)), fell: J.fell, fall: J.fall && J.fall.st, taken: J.taken, twist: GAME.twistState().kind, front: GAME.twistState().s.front, doors: GAME.doorsOpen() }; };
const pages = {};
// until fn holds on a page; every page's hero is kept standing, and `each` (host page) runs at each look
async function until(page, fn, seconds, what, each){
  for (const t0 = Date.now(); Date.now() - t0 < seconds * 1000;){
    for (const p of Object.values(pages)) await p.evaluate(past);
    if (each) await pages.host.evaluate(each);
    const v = await page.evaluate(fn); if (v) return v;
    await page.waitForTimeout(120);
  }
  throw new Error(what + ' never happened · host ' + JSON.stringify(await pages.host.evaluate(info)) + (pages.guest ? ' · guest ' + JSON.stringify(await pages.guest.evaluate(info)) : ''));
}
const cut = () => { const M = GAME.missionState(); for (const e of GAME.enemies) if (!e.dead && !e.duel) GAME.damageEnemy(e, 99999, null, 0, false, false); if (M.o && M.o.kind === 'sabotage' && M.s.cons){ const c = M.s.cons.find(c => !c.done); if (c){ c.prog = Math.max(c.prog, M.o.time - 0.05); GAME.player.group.position.set(c.x ?? c.at[0], GAME.player.group.position.y, c.z ?? c.at[1]); } } };

try {
  const host = pages.host = await open('host'), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-mission', el => el.click()); await host.evaluate(() => document.getElementById('msn-vault').click());
  await toPlay(host);
  // a run already past the fall: the guest joins it, and stands in the vault
  await host.evaluate(() => GAME.startMission('vault', 4));
  await until(host, () => GAME.missionState().o && GAME.missionState().i === 4, 60, 'the host\'s duel beginning');
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await guest.click('#coopclose'); await guest.$eval('#hero-mando', el => el.click());
  await guest.click('#mode-coop'); await guest.click('#coopjoinrun');
  await toPlay(guest); pages.guest = guest;
  await until(guest, () => GAME.missionState().i === 4 && GAME.player.group.position.z < -38 && GAME.player.group.position.z > -78 && GAME.shared.archive, 30, 'the late guest standing in the vault');
  if (await guest.evaluate(() => !!GAME.journey.state().fall)) throw new Error('the late guest fell through a floor that had already gone');
  console.log('ok   a guest who joins after the fall is in the vault');
  // the seals again, together
  await host.evaluate(() => GAME.startMission('vault', 3));
  await until(guest, () => GAME.missionState().i === 3 && GAME.player.group.position.z > -30 && !GAME.journey.state().fell, 60, 'the guest back up in the hall');
  await until(guest, () => GAME.journey.state().fall, 40, 'the floor going on the guest\'s screen', cut);
  await until(guest, () => GAME.player.group.position.z < -38, 15, 'the guest coming down in the vault');
  await until(host, () => GAME.missionState().i === 4 && GAME.missionState().o && GAME.player.group.position.z < -38, 30, 'the duel beginning');
  await until(guest, () => GAME.missionState().i === 4 && GAME.player.grounded && GAME.player.group.position.z < -38 && GAME.player.group.position.y < 1.6, 20, 'the guest on its feet in the vault');
  await until(guest, () => GAME.enemies.some(e => !e.dead && e.group.position.z < -38), 30, 'the guest seeing the Inquisitor');
  if (await guest.evaluate(() => GAME.enemies.some(e => !e.net))) throw new Error('the guest is running foes of its own');
  console.log('ok   the floor went under both, and both came down in the vault');
  // the Ledger, taken by the guest, and out
  await host.evaluate(() => { for (const e of GAME.enemies) if (!e.dead) GAME.damageEnemy(e, 1e6, null, 0, false, false); GAME.skipObjective(); });
  await until(guest, () => GAME.missionState().i === 5 && GAME.twistState().kind === 'collapse', 40, 'the way out beginning for the guest');
  await until(guest, () => { GAME.player.group.position.set(0, 0.6, -71.6); return GAME.journey.state().taken && !GAME.shared.archive.ledger.visible; }, 20, 'the guest taking the Ledger');
  await until(host, () => GAME.journey.state().taken && GAME.doorsOpen() === 2, 10, 'the host hearing of it');
  await until(guest, () => GAME.doorsOpen() === 2, 10, 'the far doors opening for the guest');
  await until(guest, () => GAME.twistState().s.front < -80, 20, 'the roof coming in on the guest\'s screen', () => GAME.player.group.position.set(0, 1.5, -95));
  const [a, b] = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.twistState().s.front)));
  if (Math.abs(a - b) > 4) throw new Error('the roof is in two places: ' + a + ' and ' + b);
  // one out waits a moment for the other
  await host.evaluate(() => GAME.player.group.position.set(0, 4.1, -132)); await guest.evaluate(() => GAME.player.group.position.set(1, 4.1, -132));
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.G.mode === 'victory', 40, 'the ' + n + '\'s victory');
  console.log('ok   the guest took the Ledger, the roof came in on both (' + a.toFixed(0) + ' and ' + b.toFixed(0) + '), and both won');
} catch(e){ errors.push(e.stack || e.message); }
await browser.close(); server.close?.();
if (errors.length){ console.error('\nCO-OP JOURNEY FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nthe journey plays through for two');
process.exit(0);
