// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWO PLAYERS WALK THE TEMPLE: two browsers on the BUILT game, a Jedi host and a Mandalorian guest, on foot through every
// room and every passage of the hidden temple. Nobody is ever placed or sent by the map: W is held and the camera turned,
// as a player does it. First they go round together, then each their own way through opposite ends of the temple, which is
// what makes one machine keep rooms its own player isn't in. On both screens, every frame:
//   the walker   no jump, no fall, no menu or load, the same scene throughout, never held up long at a door
//   the partner  where they really are, never through a shut door, never in a room not built here
//   npm run build && npm run smoke:coop-temple-walk      (PARTS=together,apart,again)

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { TEMPLE_LAYOUT as ROOMS, TEMPLE_PASSAGES as WAYS } from '../../src/data/temple-layout.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = 9047, url = pathToFileURL(path.join(root, 'dist/index.html')).href + `?peerhost=127.0.0.1&peerport=${PORT}`;
const PARTS = (process.env.PARTS || 'together,apart,again').split(',');
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], failed = [];
const poll = { timeout: 90000, polling: 200 };
const check = (ok, what, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (more === undefined ? '' : '  ' + JSON.stringify(more))); if (!ok) failed.push(what); };

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_hubwelcome_temple: '1', sw_camp_jedi: '1', sw_camp_mando: '1' })) localStorage.setItem(k, v);
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('smoke test', 'NotSupportedError'));
  });
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && GAME.G, null, poll);
  page.who = name;
  return page;
}

// what each page keeps an eye on, frame by frame
function watch([rooms, ways]){
  const W = window.__walk = { route: null, i: 0, bad: [], n: 0, held: 0, longest: 0, ghosts: {}, visited: [GAME.G.hubWing], root: GAME.shared.arenaGroup, scene: GAME.shared.arenaLevel };
  const note = (k, v) => { if (W.bad.length < 12 && !W.bad.some(b => b.k === k)) W.bad.push({ k, ...v }); };
  const at = (p) => [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)];
  let was = null, gt = GAME.G.gt;
  const frame = () => {
    requestAnimationFrame(frame);
    const { G, player, shared } = GAME, p = player.group.position, dt = G.gt - gt; gt = G.gt;
    W.n++;
    if (shared.arenaGroup !== W.root || shared.arenaLevel !== W.scene) return note('the scene was replaced', { room: G.hubWing });
    if (G.mode !== 'play' || G.paused || G.skillSelect || !G.hub) note('play stopped', { mode: G.mode, paused: !!G.paused, room: G.hubWing });
    const step = was ? Math.hypot(p.x - was.x, p.z - was.z) : 0;
    if (step > 2.5) note('jumped', { step: +step.toFixed(2), at: at(p), room: G.hubWing });
    if (p.y < -0.5) note('fell', { at: at(p), room: G.hubWing });
    if (W.visited.at(-1) !== G.hubWing) W.visited.push(G.hubWing);
    // the way there: turn to the next point, and let go of W at the last (the page does both, so that no point is run past)
    if (W.route){
      let t = W.route[W.i];
      while (t && Math.hypot(t[0] - p.x, t[1] - p.z) < (W.i === W.route.length - 1 ? 1 : 1.6)) t = W.route[++W.i];
      if (!t){ W.route = null; GAME.keys.w = false; W.held = 0; }
      else { G.yaw = Math.atan2(t[0] - p.x, t[1] - p.z); if (dt > 0) W.held = step < 1 * dt ? W.held + dt : 0; if (W.held > W.longest){ W.longest = W.held; W.where = [...at(p), G.hubWing]; } }
    }
    was = { x: p.x, z: p.z };
    // the partner, as this screen shows them
    const q = GAME.partnerMate(GAME.coopNet.slot ? 0 : 1)?.pos, S = shared.templeRooms;
    if (!q || !GAME.partnerShown()) return W.lost = (W.lost || 0) + dt;
    const tell = (k) => { const g = W.ghosts[k] || (W.ghosts[k] = { t: 0, near: 999 }); g.t += dt; g.near = Math.min(g.near, Math.hypot(q.x - p.x, q.z - p.z)); g.me = G.hubWing; };
    for (const c of ways){
      const a = c.axis === 'x' ? q.x : q.z, b = c.axis === 'x' ? q.z : q.x;
      if (Math.abs(b - c.along) > c.half + 0.5) continue;
      const gates = S.shell.passages[c.a + ':' + c.b]?.gates || Object.values(S.shell.passages).find(P => P.gates[c.a] && P.gates[c.b])?.gates;
      if (Math.abs(a - c.lo) < 0.6 && !gates[c.a].open) tell('through the shut ' + c.a + ' door to ' + c.b);
      if (Math.abs(a - c.hi) < 0.6 && !gates[c.b].open) tell('through the shut ' + c.b + ' door to ' + c.a);
    }
    for (const [w, r] of Object.entries(rooms)) if (Math.abs(q.x - r.x) < r.half && Math.abs(q.z - r.z) < r.half && !S.session.ready(w)) tell('in the unbuilt ' + w);
  };
  frame();
}

const inside = (from, to, back = 0) => {   // a spot past the doorway from one room into the next (or short of it)
  const c = WAYS.find(c => (c.a === from && c.b === to) || (c.b === from && c.a === to)), on = c.a === from ? 1 : -1;
  const t = back ? (on > 0 ? c.lo : c.hi) - on * back : (on > 0 ? c.hi : c.lo) + on * 6;
  return c.axis === 'x' ? [t, c.along] : [c.along, t];
};
async function go(page, x, z, what, straight = false){   // (straight: down a passage, whose far door may still be shut)
  const route = await page.evaluate(([x, z, straight]) => {
    const p = GAME.player.group.position, r = straight ? [[x, z]] : GAME.navRoute(p.x, p.z, x, z, 0, 90000);
    if (!r || !r.length) return null;
    const W = window.__walk; W.route = straight ? r : [...r, [x, z]]; W.i = 0; W.longest = 0; W.held = 0; GAME.keys.w = true; return r.length;
  }, [x, z, straight]);
  if (!route){ check(false, `${page.who}: no way to ${what}`); throw new Error('no way to ' + what); }
  await page.waitForFunction(() => !__walk.route, null, { timeout: 60000, polling: 100 }).catch(async () => {
    const s = await page.evaluate(() => { const p = GAME.player.group.position, S = GAME.shared.templeRooms.session.stats(); GAME.keys.w = false; return { at: [p.x, p.z].map(v => +v.toFixed(1)), next: __walk.route?.[__walk.i], room: GAME.G.hubWing, mode: GAME.G.mode, built: S.resident, building: S.inFlight, open: S.open, failed: S.failed, wrong: GAME.shared.templeRooms.streamInfo.failures }; });
    check(false, `${page.who}: never reached ${what}`, s); throw new Error('stuck');
  });
}
// up to the door, through the passage, and in
async function cross(page, from, to){
  await go(page, ...inside(from, to, 9), `the ${from} side of the way to ${to}`);
  const a = await page.evaluate(() => [__walk.longest, __walk.where]);
  await go(page, ...inside(from, to), to, true);
  const r = await page.evaluate(() => ({ room: GAME.G.hubWing, longest: __walk.longest, where: __walk.where }));
  const held = Math.max(a[0], r.longest);
  check(r.room === to, `${page.who} walks ${from} to ${to}`, r.room === to ? undefined : r);
  if (held > 0.2) console.log(`     ${page.who} was held up ${held.toFixed(1)} s`, JSON.stringify(a[0] > r.longest ? a[1] : r.where));
  check(held < 4, `${page.who} is not kept waiting at the door`, +held.toFixed(1));
}
const spot = (page) => page.evaluate(() => { const p = GAME.player.group.position; return { x: p.x, z: p.z, room: GAME.G.hubWing }; });
async function agree(a, b, what){   // each screen has the other where they stand
  for (const [me, other] of [[a, b], [b, a]]){
    const q = await spot(other), slot = other.who === 'host' ? 0 : 1;
    const ok = await me.waitForFunction(([q, slot]) => { const p = GAME.partnerMate(slot)?.pos; return GAME.partnerShown() && p && Math.hypot(p.x - q.x, p.z - q.z) < 1.5 && GAME.shared.templeRooms.session.ready(q.room); }, [q, slot], { timeout: 20000, polling: 200 }).then(() => true, () => false);
    check(ok, `${me.who}'s screen has the ${other.who} in the ${q.room}, and the room built (${what})`, ok ? undefined : await me.evaluate((s) => ({ p: GAME.partnerMate(s)?.pos, S: GAME.shared.templeRooms.session.stats().resident }), slot));
  }
}
const walk = async (page, path) => { for (let i = 1; i < path.length; i++) await cross(page, path[i - 1], path[i]); };

try {
  const host = await open('host'), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  const inHall = (p) => p.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && GAME.G.hubWing === 'hall' && GAME.G.templeStream === 'full', null, poll);
  await host.$eval('#hero-jedi', el => el.click()); await host.click('#mode-temple'); await host.click('#goText'); await inHall(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-mando', el => el.click()); await guest.click('#coopjointemple'); await inHall(guest);
  for (const p of [host, guest]){ await p.waitForFunction(() => GAME.partnerShown(), null, poll); await p.evaluate(watch, [ROOMS, WAYS]); }
  const t0 = Date.now(); console.log('ok   both in the hall');

  // ROUND THE TEMPLE TOGETHER: every room, and seven of the eight passages
  if (PARTS.includes('together')){
    const round = ['hall', 'archives', 'trophies', 'council', 'landing', 'council', 'forge', 'training', 'hall'];
    for (let i = 1; i < round.length; i++){
      await Promise.all([cross(host, round[i - 1], round[i]), cross(guest, round[i - 1], round[i])]);
      await agree(host, guest, 'together');
    }
  }
  // EACH THEIR OWN WAY, by opposite sides, crossing over at the far end
  if (PARTS.includes('apart')){
    const A = ['hall', 'council', 'landing', 'council', 'trophies', 'archives', 'hall'], B = ['hall', 'training', 'forge', 'training', 'hall', 'archives', 'hall'];
    for (let i = 1; i < A.length; i++){
      await Promise.all([cross(host, A[i - 1], A[i]), cross(guest, B[i - 1], B[i])]);
      await agree(host, guest, 'apart');
    }
  }
  // THE GUEST LEAVES AND COMES BACK while the host is far from the hall
  if (PARTS.includes('again')){
    await walk(host, ['hall', 'training', 'forge']);
    await guest.close();
    await host.waitForFunction(() => !GAME.partnerShown(), null, poll);
    const back = await open('guest');
    await back.click('#mode-coop'); await back.fill('#coopcode', code); await back.click('#coopjoin');
    await back.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
    await back.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
    await back.$eval('#hero-mando', el => el.click()); await back.click('#coopjointemple'); await inHall(back);
    await back.evaluate(watch, [ROOMS, WAYS]);
    await agree(host, back, 'back again');
    await walk(back, ['hall', 'training', 'forge']);
    await agree(host, back, 'met in the forge');
    host.other = back;
  }
  for (const p of [host, host.other || guest]){
    const r = await p.evaluate(() => ({ bad: __walk.bad, ghosts: __walk.ghosts, frames: __walk.n, visited: [...new Set(__walk.visited)].length, S: GAME.shared.templeRooms.session.stats(), wrong: GAME.shared.templeRooms.streamInfo.failures }));
    console.log('     ' + p.who, JSON.stringify({ frames: r.frames, rooms: r.visited, maxMs: +r.S.maxMs.toFixed(1), maxStepMs: +r.S.maxStepMs.toFixed(1), overruns: r.S.overruns, ticks: r.S.ticks, resident: r.S.resident }));
    console.log(`     walked in ${Math.round((Date.now() - t0) / 1000)} s, ghosts ` + JSON.stringify(r.ghosts));
    check(!r.bad.length, `${p.who}: no jump, fall, stop or new scene on the way`, r.bad.length ? r.bad : undefined);
    // (a room far off is allowed to come a moment late: its door and walls are out of sight)
    const seen = Object.entries(r.ghosts).filter(([, g]) => g.near < 40);
    check(!seen.length, `${p.who}: the partner never came through a shut door or stood in an unbuilt room in sight`, seen.length ? seen : undefined);
    check(!r.wrong.length, `${p.who}: every room could be built`, r.wrong.length ? r.wrong : undefined);
  }
} catch (e){ failed.push(e.message); console.error('FAIL ' + (e.stack || e)); }
finally { await browser.close(); server.close?.(); }
if (errors.length){ failed.push('page errors'); console.error('page errors:', errors.slice(0, 8)); }
console.log(failed.length ? `COOP TEMPLE WALK FAILED: ${failed.length}` : 'COOP TEMPLE WALK OK');
process.exit(failed.length ? 1 : 0);
