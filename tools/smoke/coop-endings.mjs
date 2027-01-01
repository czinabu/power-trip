// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ENDINGS FOR TWO: an extraction, an escape and a last stand (game/endings.js) with a guest in them, on the BUILT game
// with the drawing off. The guest takes the prize, the ship waits for whoever is behind and lifts with both, the flood is in
// the same place on both screens, the gunships come over for both, and each mission ends for both.
//   npm run build && npm run smoke:coop-endings

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9048);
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
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_mission_pens_' + h, '1'); localStorage.setItem('sw_mission_forge_' + h, '1'); localStorage.setItem('sw_mission_strike_' + h, '1'); }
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
const mates = () => ({ squad: GAME.squad.allies.map(a => [a.name, a.net ? 'net' : 'own', a.state, !!a.aboard, a.group.visible, ...a.group.position.toArray().map(v => +v.toFixed(1))]), aboard: GAME.aboard() });
const info = () => { const M = GAME.missionState(), E = GAME.endings(), p = GAME.player.group.position; return { id: M.def && M.def.id, i: M.i, o: M.o && M.o.kind, phase: M.s && M.s.phase, mode: GAME.G.mode, at: p.toArray().map(v => +v.toFixed(1)), st: E.st, t: +(E.t || 0).toFixed(1), taken: E.taken, rel: !!E.rel, riding: GAME.shared.riding, front: GAME.twistState().s && GAME.twistState().s.front }; };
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
const cut = () => { for (const e of GAME.enemies) if (!e.dead) GAME.damageEnemy(e, 99999, null, 0, false, false); };
const put = (page, x, z, y = 0) => page.evaluate(([x, y, z]) => GAME.player.group.position.set(x, y, z), [x, y, z]);
const go = async (id, i) => { await host.evaluate(([id, i]) => GAME.startMission(id, i), [id, i]); for (const p of [host, guest]) await until(p, `GAME.missionState().i === ${i} && GAME.missionState().o && GAME.G.mode === 'play' && !GAME.endings().taken && !GAME.endings().st && !GAME.shared.riding`, 60, id + ' beginning again'); };
const bothWin = async (what) => { for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.G.mode === 'victory', 40, 'the ' + n + '\'s victory (' + what + ')'); for (const p of [host, guest]) if (await p.evaluate(() => GAME.G.mode === 'victory' && GAME.shared.riding && !GAME.endings().ship)) throw new Error('left hanging in the air'); };
let host, guest;

// a fresh pair in this mission's last objective (a guest who wants another mission joins it from the menu)
async function together(id, i){
  if (host){ delete pages.guest; await host.context().close(); await guest.context().close(); }
  host = pages.host = await open('host'); guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-mission', el => el.click()); await host.evaluate((id) => document.getElementById('msn-' + id).click(), id);
  await toPlay(host);
  await host.evaluate(([id, i]) => GAME.startMission(id, i), [id, i]);
  await until(host, `GAME.missionState().i === ${i} && GAME.missionState().o`, 60, id + ' beginning');
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await guest.click('#coopclose'); await guest.$eval('#hero-mando', el => el.click());
  await guest.click('#mode-coop'); await guest.click('#coopjoinrun');
  await toPlay(guest); pages.guest = guest;
  await until(guest, `GAME.missionState().i === ${i} && GAME.missionState().o`, 40, 'the guest joining ' + id);
}

try {
  await together('pens', 3);
  await until(guest, () => GAME.endings().prize, 10, 'the guest seeing the child');
  // EXTRACT: the guest finds her, the ship comes down for both, and it waits for the one who is behind
  await put(host, 0, 10);
  await until(guest, () => { if (!GAME.endings().taken) GAME.player.group.position.set(0, 0, -30); return GAME.endings().taken; }, 30, 'the guest reaching her', cut);
  await until(host, () => GAME.endings().taken, 10, 'the host hearing of it');
  await host.evaluate(() => { GAME.missionState().s.t = GAME.missionState().o.time - 8; });
  await put(guest, 0, 5);
  await until(guest, () => GAME.endings().st === 2, 40, 'the ship landing on the guest\'s screen', () => GAME.player.group.position.set(0, 0, 26.6));
  await host.evaluate(() => { const A = GAME.squad.allies, p = GAME.player.group.position; for (let n = 0; n < 2; n++) GAME.squad.addSquadmate({ x: p.x + 4 * n - 2, z: p.z - 4 }, { cap: 2 }); if (A.length < 2) throw new Error('no squad to take along'); });   // (two of a squad, and they come too: game/all-aboard.js)
  await host.waitForTimeout(1500);
  if (await host.evaluate(() => GAME.endings().st !== 2)) throw new Error('the ship left without the guest');
  // the field first, and she goes up ahead of them (game/mopup.js)
  await until(guest, () => { const L = GAME.missionHud.list(), it = L && L.items.find(i => i.now); return it && it.text === 'CLEAR THE FIELD' && !!GAME.missionHud.target(); }, 20, 'the guest being told to clear the field');
  await host.evaluate(() => { window.__clr = setInterval(() => { GAME.G.spawnQueue.length = 0; for (const e of GAME.enemies) if (!e.dead) GAME.damageEnemy(e, 99999, GAME.player.group.position.clone().set(0, 0, 1), 0); }, 200); });
  await put(host, 0, 26.6);
  await until(guest, () => { if (GAME.endings().st === 2) GAME.player.group.position.set(0, 0, 26.6); return GAME.shared.riding; }, 40, 'the guest riding up');
  if (!await guest.evaluate(() => GAME.endings().prize.in)) throw new Error('she did not go up the ramp on the guest\'s screen');
  await host.evaluate(() => clearInterval(window.__clr));
  for (const p of [guest, host]) await until(p, () => { const A = GAME.squad.allies, me = GAME.player.group.position; return GAME.shared.riding && A.length === 2 && A.every(a => a.aboard) && A.filter(a => a.group.visible).length === 1 && A.every(a => !a.group.visible || a.group.position.distanceTo(me) < 2.2); }, 4, 'the squad on the ship with you').catch(async e => { throw new Error(e.message + ' · ' + JSON.stringify([await host.evaluate(mates), await guest.evaluate(mates)])); });
  await until(host, () => GAME.shared.riding, 5, 'the host riding up');
  await bothWin('extract'); console.log('ok   extract: the guest found her, the ship waited for both, and both rode it up');
  // LAST STAND: the gunships come over on both screens
  await together('strike', 2);
  await until(guest, () => GAME.endings().rel, 40, 'the gunships on the guest\'s screen', () => { const M = GAME.missionState(); GAME.player.group.position.set(-2, 1.3, -30); if (M.o && M.o.kind === 'hold') M.s.prog = Math.max(M.s.prog || 0, M.o.time - 0.3); });
  await bothWin('last stand'); console.log('ok   last stand: the gunships came for both');
  // ESCAPE: one flood, in one place; and a restart in the middle of it leaves nothing behind
  await together('forge', 2);
  await until(guest, () => { if (!GAME.endings().taken) GAME.player.group.position.set(14, 0, 25); return GAME.endings().taken; }, 20, 'the guest taking the log');
  await go('forge', 2); if (await guest.evaluate(() => !!GAME.endings().sea || !!GAME.endings().ship)) throw new Error('the restart kept the flood');
  await until(guest, () => { if (!GAME.endings().taken) GAME.player.group.position.set(14, 0, 25); return GAME.endings().taken; }, 20, 'the guest taking the log again');
  for (const p of [host, guest]) await put(p, -9, -6);
  await until(guest, () => GAME.endings().sea && GAME.endings().st >= 1 && GAME.twistState().s.front < 44, 20, 'the flood on the guest\'s screen');
  const [a, b] = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.twistState().s.front)));
  if (Math.abs(a - b) > 4) throw new Error('the flood is in two places: ' + a + ' and ' + b);
  await until(guest, () => { if (GAME.endings().st < 3) GAME.player.group.position.set(-16, 0, -24.6); return GAME.shared.riding; }, 40, 'the guest off the floor', () => { if (GAME.endings().st < 3) GAME.player.group.position.set(-16, 0, -24.6); });
  await bothWin('escape'); console.log('ok   escape: the flood closed in on both (' + a.toFixed(0) + ' and ' + b.toFixed(0) + ' m), a restart was clean, and both got out');
} catch(e){ errors.push(e.stack || e.message); }
await browser.close(); server.close?.();
if (errors.length){ console.error('\nCO-OP ENDINGS FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nthe endings play through for two');
process.exit(0);
