// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOMENTS FOR TWO: each mission's own moment (game/twists/, tools/smoke/moments.mjs) with a guest in it, on the BUILT game
// with the drawing off. Both screens show the same thing in the same place, what the guest does about it counts as much as
// what the host does, and it is gone from both when the objective is.
// ONLY=tag,draw runs just those (kinds); PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-moments

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9052), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const poll = { timeout: 60000, polling: 200 };
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await launchSimBrowser(), errors = [];
async function open(name){
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript((missions) => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); for (const m of missions) localStorage.setItem('sw_mission_' + m + '_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, ['refuge', ...Object.values(PLAYS).map(p => p[0])]);
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => {
    const { G, player, enemies } = GAME, P = () => player.group.position;
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; GAME.shared.lockFallback = true;
    window.C = { P, M: () => GAME.missionState(), S: () => GAME.twistState().s, foe: () => enemies.filter(e => !e.dead && e.callName).sort((a, b) => b.maxHp - a.maxHp)[0], tough: true, max: {},
      put(x, z, y = 0){ P().set(x, y, z); player.vel.set(0, 0, 0); }, by(p, d = 1.4){ const a = Math.atan2(P().x - p.x, P().z - p.z); C.put(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); },
      dist: (p) => Math.hypot(P().x - p.x, P().z - p.z), live: () => enemies.filter(e => !e.dead),
      down(){ document.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); }, up(){ document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); },
      press(){ C.down(); setTimeout(C.up, 60); }, look(p){ G.yaw = Math.atan2(p.x - P().x, p.z - P().z); G.pitch = 0; }, f(){ for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: 'f', code: 'KeyF', bubbles: true })); },
      work(){ const w = GAME.work(); if (w.at && !(w.rest > 0) && !w.crowd && Math.abs(w.needle - w.mark) < 0.07) C.f(); },
      hit(e, n){ GAME.damageEnemy(e, n, P().clone().set(0, 0, 1), 1); }, clear(keep){ for (const e of [...enemies]) if (!e.dead && e.state !== 'spawn' && !e.rails && !(keep && keep(e))) GAME.damageEnemy(e, 99999, P().clone().set(0, 0, 1), 0); } };
    setInterval(() => { if (G.mode === 'play' && C.tough) player.hp = 1e3; if (C.each) try { C.each(); } catch(e){ console.error('each: ' + e.message); C.each = null; } }, 15);
  });
  return page;
}
const past = () => { const { G } = GAME; if (G.cutscene) GAME.cutscene.skipScene(); const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); if (G.paused){ const o = document.getElementById('goText'); if (o) o.click(); } };
async function toPlay(page){
  for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused)); i++){
    await page.evaluate(past);
    for (const sel of ['#goText', '#trainNo', '#forms [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(120);
  }
}
const info = () => { const M = GAME.missionState(), t = GAME.twistState(), s = t.s || {}; return { id: M.def && M.def.id, i: M.i, o: M.o && M.o.kind, mode: GAME.G.mode, at: GAME.player.group.position.toArray().map(v => +v.toFixed(1)), tw: t.kind, t: +(t.t || 0).toFixed(1), ph: s.phase ?? s.p, ev: t.events, props: t.props, them: GAME.partnerInfo().here, foe: (e => e && [e.callName, e.state, Math.round(e.hp), Math.round(e.maxHp)])(C.foe()) }; };
let host, guest;
async function until(page, fn, seconds, what){
  for (const t0 = Date.now(); Date.now() - t0 < seconds * 1000;){
    for (const p of [host, guest]) if (p) await p.evaluate(past);
    const v = await page.evaluate(fn); if (v) return v;
    await page.waitForTimeout(60);
  }
  throw new Error(what + ' never happened · host ' + JSON.stringify(await host.evaluate(info)) + (guest ? ' · guest ' + JSON.stringify(await guest.evaluate(info)) : ''));
}
const need = (ok, why) => { if (!ok) throw new Error(why); };
const each = (page, fn) => page.evaluate(`C.each = ${fn || null}`);

// the two meet once, by the menus, in the first mission. From then on the host starts the next one and the guest is brought into
// it the way a dropped link is mended (net/foes.js: back in the host's fight)
async function meet(){
  const [h, g] = await Promise.all([open('host'), open('guest')]); host = h; guest = null;
  await h.evaluate(() => document.getElementById('mode-coop').click()); await h.click('#coophost');
  await h.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await h.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await g.evaluate(() => document.getElementById('mode-coop').click()); await g.fill('#coopcode', code); await g.click('#coopjoin');
  for (const p of [h, g]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await h.click('#coopclose'); await h.$eval('#hero-jedi', el => el.click()); await h.$eval('#mode-mission', el => el.click()); await h.evaluate(() => document.getElementById('msn-refuge').click());
  await toPlay(h);
  await g.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await g.click('#coopclose'); await g.$eval('#hero-jedi', el => el.click()); await g.evaluate(() => document.getElementById('mode-coop').click()); await g.click('#coopjoinrun');
  await toPlay(g); guest = g; await until(g, () => GAME.G.coopGuest && GAME.missionState().def, 30, 'the guest joining');
}
async function part(){ for (const p of [host, guest]) if (p) await p.context().close().catch(() => {}); host = guest = null; }
async function together(id, kind, [a, b]){
  if (!host || !guest) await meet();
  for (const [p, h] of [[host, a], [guest, b]]) await p.evaluate((h) => { C.up(); Object.assign(C, { each: null, tough: true, max: {}, calls: null, seen: 0, trip: 0, how: null, shot: false, at: 0 }); GAME.G.hero = h; GAME.setHero(h); }, h);
  const i = await host.evaluate(([id, k]) => { const i = GAME.missionById(id).objectives.findIndex(o => o.twist && o.twist.kind === k && !o.twist.after); GAME.G.missionId = id; GAME.startMission(id, i); GAME.G.mode = 'play'; return i; }, [id, kind]);
  await guest.evaluate((id) => Object.assign(GAME.G, { coopGuest: false, coopWasGuest: true, mode: 'play', missionId: id }), id);
  await until(host, `GAME.missionState().i === ${i} && GAME.missionState().o`, 40, id + ' beginning');
  await until(guest, `GAME.G.coopGuest && GAME.missionState().i === ${i} && GAME.missionState().o && GAME.twistState().kind === '${kind}'`, 30, 'the guest following into ' + id);
  await until(host, () => GAME.partnerInfo().here, 10, 'the guest being there on the host\'s screen');
}
// both let it go, and nothing of it is left
async function over(what, win = true){
  await each(host); await each(guest);
  if (win) for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.missionState().won || GAME.G.mode === 'victory', 30, 'the ' + n + '\'s win (' + what + ')');
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]){ const bad = await p.evaluate(() => (GAME.shared.gravMul ?? 1) !== 1 ? 'the gravity is off' : GAME.enemies.some(e => !e.dead && (e.hand || e.echo != null || e.veil)) ? 'a foe is still held' : null); need(!bad, n + ': ' + bad); }
}
const duelOn = async () => { await until(host, () => { const f = GAME.missionState().s.foe; return f && f.state === 'chase'; }, 30, 'the foe'); await until(guest, () => !!C.foe(), 10, 'the foe on the guest\'s screen'); };
const wear = (f) => host.evaluate((f) => { const e = GAME.missionState().s.foe; e.hp = Math.min(e.hp, e.maxHp * f); }, f);
const fell = async (what) => { await host.evaluate(() => GAME.damageEnemy(GAME.missionState().s.foe, 99999, GAME.player.group.position.clone().set(0, 0, 1), 0)); await over(what); };

const PLAYS = {
  // [mission, [host's hero, guest's], play]
  tag: ['trial-acrobat', ['jedi', 'trooper'], async () => {
    await duelOn(); await wear(0.76); await until(guest, () => C.S().phase === 2, 12, 'it breaking away on the guest\'s screen');
    const d = await guest.evaluate(() => Math.hypot(C.S().x - C.foe().group.position.x, C.S().z - C.foe().group.position.z)); need(d < 2, 'the ring is ' + d.toFixed(1) + ' m from it');
    await each(guest, '() => { if (C.S().phase === 2 && C.foe()) C.by(C.foe().group.position, 1.3); }'); await until(host, () => C.S().caught > 0, 8, 'the guest catching it'); await each(guest);
    await fell('tag'); return 'the guest caught it';
  }],
  threecuts: ['trial-knight', ['jedi', 'trooper'], async () => {
    await duelOn(); await each(host, '() => C.put(0, 22)'); await each(guest, '() => { if (C.S().call) C.calls = (C.calls || new Set()).add(C.S().call); }');
    await wear(0.72); await until(host, () => C.S().phase === 3, 14, 'the salute'); await until(host, () => C.S().phase === 0, 20, 'the end of the three');
    const n = await host.evaluate(() => C.S().clean), c = await guest.evaluate(() => (C.calls || new Set()).size); need(c === 3, 'the guest was called ' + c + ' cuts'); need(n < 3, 'the guest stood there and took them, and they counted as clean (' + n + ')');
    await fell('threecuts'); return 'the guest was called all three, and took ' + (3 - n);
  }],
  doorstep: ['trial-wall', ['jedi', 'mando'], async () => {
    await duelOn(); await each(host, '() => { C.put(C.S().x, C.S().z + 14); const e = C.M().s.foe; if (Math.hypot(e.group.position.x - C.S().x, e.group.position.z - C.S().z) < 4) e.group.position.set(C.S().x + 6, 0, C.S().z); }');
    await each(guest, '() => C.put(C.S().x, C.S().z)'); await until(guest, () => C.S().part >= 1, 15, 'the guest taking a third of the door'); need(await host.evaluate(() => C.S().part >= 1), 'the host did not hear of it');
    await fell('doorstep'); return 'the guest took a third of it';
  }],
  voices: ['gate-wake', ['jedi', 'trooper'], async () => {
    await duelOn(); await wear(0.77); await until(guest, () => C.S().phase === 2 && C.live().length >= 3, 14, 'three of it on the guest\'s screen'); await guest.waitForTimeout(400);
    const gap = await guest.evaluate(() => { const S = C.S(), a = S.at[S.who], p = C.foe().group.position; return Math.hypot(a[0] - p.x, a[1] - p.z); }); need(gap < 1.2, 'the ring that sings is ' + gap.toFixed(1) + ' m from the one that does');
    const odd = await guest.evaluate(() => { const three = C.live().filter(e => C.S().at.some(a => Math.hypot(a[0] - e.group.position.x, a[1] - e.group.position.z) < 1.2) && e.type === C.foe().type); C.look(three[0].group.position); return three.length !== 3 ? three.length + ' of them' : three.some(e => !e.veil || (e.formTag && e.formTag.visible) || (e.postBar && e.postBar.visible)) ? 'a badge over one of them' : null; }); need(!odd, 'on the guest\'s screen: ' + odd);
    // the guest strikes a false one, then the true one
    await guest.evaluate(() => { const f = C.live().find(e => e !== C.foe() && e.type === C.foe().type); C.hit(f, 30); }); await until(host, () => C.S().fake.length === 1, 5, 'an echo bursting for the guest'); await guest.waitForTimeout(900);
    await guest.evaluate(() => C.hit(C.foe(), 30)); await until(host, () => C.S().phase === 0, 4, 'the guest finding the true one'); await until(guest, () => C.live().length === 1, 6, 'the echoes going out on the guest\'s screen');
    await fell('voices'); return 'the guest burst an echo and found the true one';
  }],
  magnet: ['gate-yard', ['jedi', 'mando'], async () => {
    await duelOn(); await each(host, '() => C.put(C.P().x, C.P().z)'); await until(guest, () => C.S().phase === 2, 25, 'the magnet on the guest\'s screen');
    await each(host, '() => { const S = C.S(), e = C.M().s.foe; if (S.phase === 2) e.group.position.set(S.x, 0, S.z); }'); await until(guest, () => C.S().off >= 1 && C.S().shown >= 1, 12, 'a plate coming off on the guest\'s screen');
    const d = await guest.evaluate(() => Math.hypot(C.S().mag.position.x - C.S().x, C.S().mag.position.z - C.S().z)); need(d < 2.5, 'the magnet hangs ' + d.toFixed(1) + ' m from its ring'); await fell('magnet'); return 'a plate off on both screens';
  }],
  turned: ['gate-order', ['jedi', 'trooper'], async () => {
    await duelOn(); await until(guest, () => C.S().phase === 2, 40, 'it singing on the guest\'s screen'); await guest.evaluate(() => C.hit(C.foe(), C.foe().maxHp * 0.05)); await until(host, () => C.S().phase === 0, 3, 'the guest stopping it');
    await until(guest, () => C.S().phase === 2, 40, 'it singing again'); await until(guest, () => C.S().at.length > 0, 12, 'somebody turned, on the guest\'s screen'); const n = await guest.evaluate(() => C.S().at.length); await guest.waitForTimeout(1000);
    await each(guest, '() => { const a = C.S().at[0]; if (a) C.put(a[0] + 0.8, a[1]); }'); await until(host, `C.S().at.length < ${n}`, 6, 'the guest shaking one out of it'); await fell('turned'); return 'the guest cut it short once, and shook one of ' + n + ' out of it';
  }],
  nograv: ['gate-warship', ['jedi', 'mando'], async () => {
    await each(host, '() => { const o = C.M().o; if (o && o.at) C.put(o.at[0], o.at[1]); }'); await until(host, () => C.live().filter(e => e.state === 'chase').length >= 3, 40, 'anybody coming'); await host.evaluate(() => { const s = C.M().s, o = C.M().o; s.prog = Math.max(s.prog, o.time * (o.twist.marks[0] + 0.01)); });
    await until(guest, () => GAME.shared.gravMul < 0.4, 10, 'the gravity going on the guest\'s screen'); await each(guest, '() => { C.max.y = Math.max(C.max.y || 0, C.P().y); C.max.foe = Math.max(C.max.foe || 0, ...C.live().map(e => e.group.position.y)); }');
    await guest.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }))); await guest.waitForTimeout(1800); await guest.evaluate(() => document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true })));
    const m = await guest.evaluate(() => C.max); need(m.y > 2.8, 'the guest\'s jump went up ' + m.y); need(m.foe > 0.4, 'nobody is off the deck on the guest\'s screen'); await until(guest, () => GAME.shared.gravMul === 1, 10, 'it coming back');
    await host.evaluate(() => { C.M().s.prog = C.M().o.time * 0.999; }); await over('nograv'); return 'the guest jumped ' + m.y.toFixed(1) + ' m, foes ' + m.foe.toFixed(1) + ' m up';
  }],
  mandown: ['drill', ['trooper', 'jedi'], async () => {
    const line = '() => { const h = C.M().def.objectives[C.M().i]?.twist?.home; if (h) C.put(h[0], h[1]); C.clear(); }';
    await each(host, line); await host.evaluate(() => { const s = C.M().s, o = C.M().o; s.prog = Math.max(s.prog, o.time * (o.twist.marks[0] + 0.01)); }); await until(guest, () => C.S().p === 1, 12, 'the Captain going down on the guest\'s screen'); await guest.waitForTimeout(500);
    await each(guest, '() => { const g = C.S().F && C.S().F.g.position; if (g && C.S().p === 1){ C.put(g.x + 1, g.z); C.work(); } }'); await until(host, () => C.S().p === 2, 14, 'the guest getting him up');
    await each(guest, '() => { const h = C.M().o.twist.home, g = C.S().F.g.position, dx = h[0] - g.x, dz = h[1] - g.z, l = Math.hypot(dx, dz) || 1; if (C.S().p === 2) C.put(g.x + dx / l * 2.4, g.z + dz / l * 2.4); }'); await until(guest, () => C.S().p === 3, 25, 'the guest walking him back');
    const d = await Promise.all([host, guest].map(p => p.evaluate(() => C.S().F.g.position.toArray()))); need(Math.hypot(d[0][0] - d[1][0], d[0][2] - d[1][2]) < 1, 'he is in two places'); await each(guest);
    await host.evaluate(() => { C.M().s.prog = C.M().o.time * 0.999; }); await over('mandown'); return 'the guest got him up and walked him back';
  }],
  transports: ['icefront', ['jedi', 'trooper'], async () => {
    await each(host, '() => { const o = C.M().o; if (o && o.at) C.put(o.at[0], o.at[1]); }'); const prog = (f) => host.evaluate((f) => { const s = C.M().s, o = C.M().o; s.prog = Math.max(s.prog, o.time * f); }, f), m = await host.evaluate(() => C.M().o.twist.marks);
    await prog(m[0] + 0.005); await until(guest, () => C.S().ship, 8, 'the first transport on the guest\'s screen'); const p = await Promise.all([host, guest].map(p => p.evaluate(() => C.S().ship && [C.S().ship.ship.position.z, C.S().ship.age]))); need(Math.abs(p[0][0] - p[1][0]) < 14, 'she is in two places: ' + JSON.stringify(p));
    await prog(m[1] - 0.2); await until(guest, () => C.S().team && C.S().team.up, 15, 'the rocket team on the guest\'s screen'); await guest.waitForTimeout(1500); await guest.evaluate(() => { const t = C.S().team, f = C.live().map(e => [e, Math.hypot(e.group.position.x - t.x, e.group.position.z - t.z + 1.3)]).sort((a, b) => a[1] - b[1])[0]; C.hit(f[0], 9999); });
    await until(host, () => C.S().team && !C.S().team.up, 5, 'the guest dropping the gunner'); await until(guest, () => !C.S().team || !C.S().team.up, 5, 'the guest being told'); await host.evaluate(() => { C.M().s.prog = C.M().o.time * 0.999; }); await each(host); await each(guest); return 'the ship passed over both, and the guest dropped the gunner';
  }],
  draw: ['salthollow', ['mando', 'jedi'], async () => {
    await each(host, '() => { const S = C.S(); if (S.x != null) C.put(S.x + 1, S.z + 9); }'); await each(guest, '() => { const S = C.S(); if (S.x != null) C.put(S.x - 1, S.z + 8); if (S.p === 2 && !C.shot){ C.shot = true; C.press(); } }'); await until(guest, () => C.S().p === 1, 20, 'the gunman getting ready on the guest\'s screen');
    await until(host, () => C.S().p === 3, 12, 'the draw'); need(await host.evaluate(() => C.S().e.dead), 'the guest drew first, and he is still standing'); await each(host); await each(guest); return 'the guest outdrew him';
  }],
  ghost: ['oldkillhouse', ['trooper', 'jedi'], async () => {
    await until(guest, () => C.S().F && C.S().t > 4, 12, 'the record running on the guest\'s screen'); await guest.waitForTimeout(3000); const p = await Promise.all([host, guest].map(p => p.evaluate(() => { const g = C.S().F.g.position; return [g.x, g.z]; }))); need(Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) < 2.5, 'he is in two places: ' + JSON.stringify(p));
    await host.evaluate(() => GAME.skipObjective()); await until(guest, () => GAME.twistState().kind !== 'ghost', 15, 'him going from the guest\'s screen'); return 'he runs the same course on both';
  }],
  lift: ['academy', ['jedi', 'mando'], async () => {
    await each(host, '() => { const v = C.M().vip; if (v){ const p = v.g.position; if (C.S().p === 2) C.put(C.S().x + 8, p.z); else C.put(p.x + 0.5, p.z - 1.5); C.clear(); } }'); await until(guest, () => C.S().p === 2, 60, 'the crane coming down on the guest\'s screen'); await guest.waitForTimeout(700); need(await guest.evaluate(() => !!C.S().sol), 'the guest could walk through it'); const w = await host.evaluate(() => C.S().w);
    await each(guest, '() => { if (C.S().p === 2){ C.put(C.S().x, C.S().z - 2.3); C.work(); } }'); await guest.waitForTimeout(4000); const w1 = await host.evaluate(() => C.S().w); need(w1 - w > 0.32, 'the guest\'s hands did nothing (' + (w1 - w).toFixed(2) + ')');
    await host.evaluate(() => { C.S().w = 1; }); await until(guest, () => C.S().p === 3 && C.S().y > 2.8, 6, 'it going up on the guest\'s screen'); need(await guest.evaluate(() => C.M().vip && C.M().vip.g.userData.kids[0].userData.reach > 0.6), 'their hands are down on the guest\'s screen');
    await each(guest, '() => { const v = C.M().vip; if (v){ const p = v.g.position; C.put(p.x + 1, p.z + 1.5); } }'); await each(host, '() => { const v = C.M().vip; if (v){ const p = v.g.position; C.put(p.x, p.z + 1.5); } C.clear(); }'); await until(guest, () => C.S().p >= 5 || GAME.twistState().kind !== 'lift', 30, 'it coming down behind them'); await each(host); await each(guest); return 'the guest lent a hand: +' + Math.round((w1 - w) * 100) + '% in 4 s';
  }],
  lightsout: ['killhouse', ['trooper', 'jedi'], async () => {
    await each(host, '() => { const o = C.M().o; if (C.M().s.phase !== "clear"){ C.put(o.stack[0], o.stack[1]); if (GAME.work().sites.some(s => s.kind === "call")) C.f(); } else C.put(o.stack[0] - 3, o.stack[1] + 5); }'); await each(guest, '() => { const o = C.M().o; if (o && o.stack) C.put(o.stack[0] - 3, o.stack[1] + 5); }');
    await until(guest, () => C.S().p === 2 && C.S().at.length > 2, 45, 'the lights going out on the guest\'s screen'); const n = await guest.evaluate(() => [C.S().at.length, C.S().T.length]); need(n[0] === n[1], n[1] + ' torches for ' + n[0]);
    await each(guest, '() => { const a = C.S().at.find(a => a[4] !== 2) || C.S().at[0]; if (a) C.put(a[0] + Math.sin(a[3]) * 3, a[2] + Math.cos(a[3]) * 3); }'); await until(host, () => C.S().on > 0, 8, 'the guest being found in a torch'); await each(guest); return n[0] + ' torches on the guest\'s screen, and one found them';
  }],
  throws: ['pursuit', ['jedi', 'jedi'], async () => {
    // both run behind it; the guest cuts each crate that comes, late
    const run = '() => { const q = C.M().quarry; if (!q) return; const p = q.g.position, r = GAME.navRoute(C.P().x, C.P().z, p.x, p.z) || [[p.x, p.z]], d = C.dist(p); if (d > 40){ C.put(p.x, p.z); return; } if (d > SIDE){ const t = r.find(q => Math.hypot(q[0] - C.P().x, q[1] - C.P().z) > 0.4) || [p.x, p.z], l = Math.hypot(t[0] - C.P().x, t[1] - C.P().z) || 1; C.P().x += (t[0] - C.P().x) / l * 0.17; C.P().z += (t[1] - C.P().z) / l * 0.17; } CUT }';
    await each(host, run.replace('SIDE', '26').replace('CUT', 'C.clear(e => e === C.M().s.clash); if (C.M().s.tripT > 0) C.trip = 1;')); await each(guest, run.replace('SIDE', '12').replace('CUT', 'for (const e of GAME.twistState().live) if (e.type === "hurl"){ C.seen = 1; if (e.flew && !e.how && C.dist(e.body.position) < 2.4 && !(C.at > performance.now() - 500)){ C.at = performance.now(); C.look(e.body.position); C.press(); } if (e.how) C.how = e.how; }'));
    await until(guest, () => C.seen, 40, 'a crate on the guest\'s screen'); await until(host, () => C.trip, 60, 'the guest sending one back'); const how = await guest.evaluate(() => C.how);
    // the guest runs right up behind it and strikes: it is caught, on the host's word, and it is one of the foes on both screens
    await each(host, '() => { const q = C.M().quarry, s = C.M().s; if (s && s.stand) s.stand.forEach(t => t.done = true); if (q){ const p = q.g.position; if (C.dist(p) > 24) C.put(p.x, p.z - 18); } C.clear(e => e === s.clash); if (s.clash) C.got = s.clash.nid; }');
    await each(guest, '() => { const q = C.M().quarry; if (!q || !q.e) return; const p = q.g.position, w = q.g.rotation.y; C.put(p.x - Math.sin(w) * 2.5, p.z - Math.cos(w) * 2.5); C.hp = Math.min(C.hp || 1e9, q.e.hp); if (!(C.hitAt > performance.now() - 400)){ C.hitAt = performance.now(); C.nid = q.e.nid; C.hit(q.e, 5); } }');
    await until(host, () => C.got, 40, 'the guest\'s blows catching it'); const nid = [await host.evaluate(() => C.got), await guest.evaluate(() => C.nid)]; need(nid[0] === nid[1], 'the guest struck foe ' + nid[1] + ', and foe ' + nid[0] + ' turned to fight');
    return 'the guest sent one back (' + how + '), then ran it down';
  }],
  convoy: ['iron-road', ['mando', 'jedi'], async () => {
    await until(guest, () => C.S().at.length === 3 && C.S().pos.length === 3 && C.M().quarry, 10, 'the trucks on the guest\'s screen'); await each(guest, '() => { const q = C.M().quarry; if (q){ C.max.y = Math.max(C.max.y || 0, q.g.position.y); const a = C.S().pos[0]; if (a && C.S().on && !C.S().air) C.max.off = Math.max(C.max.off || 0, Math.hypot(a[0] - q.g.position.x, a[1] - q.g.position.z)); } for (const e of GAME.twistState().live) if (e.type === "blast") C.max.shells = (C.max.last === e.id ? C.max.shells : (C.max.shells || 0) + 1), C.max.last = e.id; const p = C.S().pos[0]; if (p && C.S().p === 0) C.put(p[0] - Math.sin(p[2]) * 14, p[1] - Math.cos(p[2]) * 14); }');
    await each(host, '() => { const p = C.S().pos[0]; if (p && C.S().p === 0) C.put(p[0] - Math.sin(p[2]) * 17, p[1] - Math.cos(p[2]) * 17); C.clear(e => e === C.M().s.clash); }'); await guest.waitForTimeout(9000);
    const p = await Promise.all([host, guest].map(p => p.evaluate(() => C.S().pos.map(a => [a[0], a[1]])))), gap = Math.max(...p[0].map((a, i) => Math.hypot(a[0] - p[1][i][0], a[1] - p[1][i][1]))), m = await guest.evaluate(() => C.max); need(gap < 3, 'the trucks are ' + gap.toFixed(1) + ' m apart on the two screens'); need(m.y > 1.2, 'it is not on the bed on the guest\'s screen (' + m.y + ')'); need(m.off < 3.5, 'it slides ' + m.off.toFixed(1) + ' m along the bed'); need(m.shells > 0, 'no shells on the guest\'s screen');
    await host.evaluate(() => { const s = C.M().s; s.stand.forEach(t => t.done = true); s.hold = null; for (const a of s.amb) a.fired = true; s.run.graceT = 99; s.d = C.S().d = Math.max(s.d, s.P.len - 27); }); await until(guest, () => C.S().p === 1 && C.S().hit.every(h => h != null), 15, 'the gunship on the guest\'s screen'); await guest.waitForTimeout(1800);
    const w = await Promise.all([host, guest].map(p => p.evaluate(() => [C.S().pos.map(a => [a[0], a[1]]), GAME.solids.filter(c => c.carrier).length]))), g2 = Math.max(...w[0][0].map((a, i) => Math.hypot(a[0] - w[1][0][i][0], a[1] - w[1][0][i][1]))); need(g2 < 1.5, 'the wrecks are ' + g2.toFixed(1) + ' m apart'); need(w[1][1] === 6, w[1][1] + ' posts for three wrecks on the guest\'s screen');
    await each(host); await each(guest); await host.evaluate(() => GAME.skipObjective()); await duelOn(); await fell('convoy'); return 'the trucks within ' + gap.toFixed(1) + ' m on both, the wrecks within ' + g2.toFixed(1);
  }],
};

let failed = 0; const names = Object.keys(PLAYS).filter(k => !ONLY || ONLY.includes(k));
for (const k of names){
  const [id, pair, play] = PLAYS[k], t0 = Date.now(), e0 = errors.length; let say = '', ok = true;
  try { await together(id, k, pair); say = await play(); } catch(e){ ok = false; say = (e.message || String(e)).slice(0, 700); }
  if (!ok) await part();   // (a fresh pair for the next)
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(11) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]');
}
await browser.close(); server.close?.();
console.log(failed ? '\nCO-OP MOMENTS FAILED: ' + failed + ' of ' + names.length : '\nthe moments play through for two');
process.exit(failed ? 1 : 0);
