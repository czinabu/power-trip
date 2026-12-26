// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SPEEDER CHASE FOR TWO: Hard Ride (game/ride.js) with a guest in it, on the BUILT game with the drawing off.
// The guest joins a chase already under way and is on the same road, on a speeder beside the host's; the host's riders are on
// both screens; the guest's own slam, leap and charges count on the host's; one gets the other up; the war skiff goes down on
// both; the guest takes the courier's speeder and the mission ends for both.
//   npm run build && npm run smoke:coop-speeder        SHOTS=folder also saves pictures

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9053);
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
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_mission_hardride_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { window.__r = [GAME.gfx.composer.render, GAME.gfx.renderer.render]; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {};
    setInterval(() => { if (GAME.G.mode === 'play' && !GAME.player.downed && !window.__frail) GAME.player.hp = 1e3; }, 20); });   // (nobody here is fighting back: they have to last)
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
const info = () => { const M = GAME.missionState(), Q = GAME.speeder; return { i: M.i, mode: GAME.G.mode, ride: GAME.player.ride && GAME.player.ride.kind, d: Math.round(Q.ROAD.d), x: +Q.D.x.toFixed(1), a: +Q.D.a.toFixed(1), foes: GAME.enemies.filter(e => !e.dead).map(e => [e.nid, e.saddle && e.saddle.role, Math.round(e.hp)]) }; };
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
const shot = async (page, name) => { if (!process.env.SHOTS) return; await page.evaluate(() => { [GAME.gfx.composer.render, GAME.gfx.renderer.render] = window.__r; }); await page.waitForTimeout(900); await page.screenshot({ path: path.join(process.env.SHOTS, name + '.jpg'), type: 'jpeg', quality: 80 }); await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; }); };
const need = (ok, why) => { if (!ok) throw new Error(why); };
const partner = () => { const b = GAME.shared.arenaGroup.getObjectByName('partner-speeder'), P = GAME.speeder.partner(); return b && P && { x: P[1], a: P[2], kind: P[0], y: +b.position.y.toFixed(2) }; };

try {
  const host = pages.host = await open('host'), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-mission', el => el.click()); await host.evaluate(() => document.getElementById('msn-hardride').click());
  await toPlay(host);
  await until(host, () => GAME.player.ride && GAME.player.ride.kind === 'bike' && GAME.speeder.ROAD.d > 120, 60, 'the host riding');
  // the riders of the mission's own stay out of the way of what is looked at
  const quiet = () => { GAME.shared.boss = null; for (const e of GAME.enemies) if (!e.dead && !e.keep && !e.net){ e.dead = true; GAME.speeder.dropSaddle(e); e.state = 'fade'; e.st = 0; } };
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await guest.click('#coopclose'); await guest.$eval('#hero-mando', el => el.click());
  await guest.click('#mode-coop'); await guest.click('#coopjoinrun');
  await toPlay(guest); pages.guest = guest;
  await until(guest, () => GAME.player.ride && GAME.player.ride.kind === 'bike', 40, 'the guest riding');
  await until(guest, partner, 20, 'the host\'s speeder on the guest\'s screen'); await until(host, partner, 20, 'the guest\'s speeder on the host\'s screen');
  await host.waitForTimeout(1500);
  const road = p => p.evaluate(() => { const R = GAME.speeder.ROAD; return { t: performance.timeOrigin + performance.now(), d: R.d, v: R.v, seed: R.seed, rows: R.rows.filter(o => !o.mine && !o.gone).map(o => Math.round(o.s) + ':' + o.x.toFixed(1)) }; });
  const [A, B] = await Promise.all([road(host), road(guest)]), off = Math.abs(A.d + (B.t - A.t) / 1000 * A.v - B.d), same = A.rows.filter(r => B.rows.includes(r)).length;
  need(A.seed === B.seed && off < 9, 'the two are on different roads: ' + JSON.stringify([A.seed, B.seed, off])); need(same >= Math.min(A.rows.length, B.rows.length) - 3 && same > 2, 'different rocks: ' + JSON.stringify([A.rows, B.rows]));
  const seen = await guest.evaluate(partner), is = await host.evaluate(() => ({ x: GAME.speeder.D.x, a: GAME.speeder.D.a, k: GAME.speeder.D.bike.kind }));
  need(seen.kind === is.k && Math.abs(seen.x - is.x) < 1.5 && Math.abs(seen.a - is.a) < 2, 'the host is not where they say: ' + JSON.stringify([seen, is]));
  await shot(host, 'side-by-side-host'); await shot(guest, 'side-by-side-guest');
  console.log('ok   the guest came in beside the host, on the same road (' + off.toFixed(1) + ' m apart, ' + same + ' of ' + A.rows.length + ' rocks alike)');

  // a rider of the host's, beside the guest: the guest's slam counts
  const send = (role, side) => host.evaluate(([role, side]) => { const P = GAME.speeder.partner(), e = GAME.speeder.sendRider(role, { x: P[1] + side, a: P[2] }); e.keep = true; e.dummy = true; e.maxHp = e.hp = 400; window.__e = e; e.saddle.sure = true; return e.nid; }, [role, side]);
  const near = side => host.evaluate(side => { const P = GAME.speeder.partner(), S = window.__e.saddle; if (S && P){ S.x = P[1] + side; S.a = P[2]; S.vx = S.va = 0; } }, side);
  await host.evaluate(quiet); const nid = await send('gun', 2);
  await guest.waitForFunction(n => GAME.enemies.some(e => e.nid === n && e.saddle && e.saddle.bike), nid, poll);
  const tries = async (what, act, side, done) => { for (let i = 0; i < 12; i++){ await near(side); await host.waitForTimeout(260); await guest.evaluate(act, nid); await host.waitForTimeout(500); if (await host.evaluate(done)) return; } throw new Error(what + ' never landed · ' + JSON.stringify([await host.evaluate(info), await guest.evaluate(info)])); };
  await tries('the guest\'s slam', () => GAME.speeder.slam(1), 2, () => window.__e.hp < 400);
  console.log('ok   the guest threw their speeder into the host\'s rider (' + await host.evaluate(() => Math.round(window.__e.hp)) + ' of 400 left)');
  await tries('the guest\'s leap', n => { const e = GAME.enemies.find(q => q.nid === n && q.saddle); if (e && !GAME.speeder.D.leap) GAME.speeder.leapOn(e); }, 3, () => window.__e.dead);
  await until(host, () => { const P = GAME.speeder.partner(); return P && P[0] === 'scout'; }, 10, 'the host seeing the guest on the rider\'s speeder');
  need(await guest.evaluate(() => GAME.speeder.D.bike.kind === 'scout'), 'the guest is not on what they took');
  console.log('ok   the guest leapt onto his speeder, and he is off it on both screens');
  // a charge laid by the host's skiff or miner is on the guest's road
  await host.evaluate(() => GAME.speeder.layMine(4, GAME.speeder.ROAD.d + 120));
  await until(guest, () => GAME.speeder.ROAD.rows.some(o => o.mine && Math.abs(o.x - 4) < 0.1), 8, 'the charge on the guest\'s road');
  // one of them down, the other gets them up
  await guest.evaluate(() => { window.__frail = true; GAME.G.reviveLeft = 1; GAME.player.hp = 1; GAME.player.dashT = 0; GAME.hurtPlayer(500, GAME.player.group.position.clone().setX(9), true, false, true, { unblockable: true }); });
  await until(guest, () => !!GAME.player.downed, 6, 'the guest going down');
  await until(host, () => { const P = GAME.speeder.partner(), D = GAME.speeder.D; D.x = P[1] + 1.8; D.a = P[2]; D.vx = D.va = 0; return P && GAME.partnerInfo().down; }, 8, 'the host hearing of it');
  await shot(host, 'getting-up');
  await until(guest, () => !GAME.player.downed && GAME.player.hp > 5, 25, 'the host getting the guest up', () => { const P = GAME.speeder.partner(), D = GAME.speeder.D; D.x = P[1] + 1.8; D.a = P[2]; D.vx = D.va = 0; });
  await guest.evaluate(() => { window.__frail = false; });
  console.log('ok   the host rode up beside the guest and got them back up');

  // the war skiff
  await host.evaluate(() => GAME.startMission('hardride', 1));
  await until(guest, () => GAME.missionState().i === 1 && GAME.speeder.FIELD.deck && GAME.enemies.filter(e => e.saddle && e.saddle.role === 'hand').length > 1, 60, 'the war skiff on the guest\'s screen');
  await until(guest, () => GAME.speeder.FIELD.deck.a < 40, 30, 'the skiff coming near'); await shot(guest, 'skiff');
  const [s1, s2] = await Promise.all([host, guest].map(p => p.evaluate(() => { const Q = GAME.speeder.FIELD.deck; return [Q.x, Q.a]; }))); need(Math.hypot(s1[0] - s2[0], s1[1] - s2[1]) < 5, 'the skiff is in two places: ' + JSON.stringify([s1, s2]));
  await until(guest, () => GAME.missionState().i === 2, 70, 'the skiff going down for both', () => { for (const e of GAME.enemies) if (!e.dead && e.saddle && e.saddle.role === 'hand') GAME.damageEnemy(e, 9999, null, 0, false, false); });
  console.log('ok   the war skiff flew the same on both, and went down with its crew');
  // the courier, taken by the guest
  await until(guest, () => GAME.enemies.some(e => e.saddle && e.saddle.role === 'courier' && e.saddle.words), 30, 'the courier on the guest\'s screen');
  await until(host, () => { const e = GAME.enemies.find(q => q.saddle && q.saddle.role === 'courier'); if (e) GAME.speeder.gap(6); return e && e.saddle.a - GAME.speeder.D.a < 14; }, 30, 'the courier within reach');
  await shot(guest, 'courier');
  await until(guest, () => { const e = GAME.enemies.find(q => q.saddle && q.saddle.role === 'courier'); if (e && !GAME.speeder.D.leap) GAME.speeder.leapOn(e); return GAME.speeder.D.bike && GAME.speeder.D.bike.kind === 'courier'; }, 20, 'the guest taking the courier\'s speeder', () => GAME.speeder.gap(6));
  await until(host, () => !GAME.enemies.some(q => !q.dead && q.saddle && q.saddle.role === 'courier'), 10, 'the courier off it on the host\'s screen');
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.G.mode === 'victory', 60, 'the ' + n + '\'s victory');
  console.log('ok   the guest took the courier\'s speeder, and both won');
} catch(e){ errors.push(e.stack || e.message); }
await browser.close(); server.close?.();
if (errors.length){ console.error('\nCO-OP SPEEDER FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nthe speeder chase plays through for two');
process.exit(0);
