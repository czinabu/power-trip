// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HANDWORK SMOKE TEST — the objectives a hero works with their hands (game/handwork.js) on the BUILT game, frames stepped by
// hand with the renderer off, so it is quick: a console (a good press, a miss, a foe on top of you), a door opened in each
// hero's way, a post taken by beating its guard, trouble partway through a hold, and the walker's cable run round a leg, heaved on and pulled tight.
// ONLY=console,door-jedi,… runs just those.
//   npm run build && npm run smoke:handwork

import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await launchSimBrowser(), errors = [];
let failed = false;

async function open(hero){
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_sandbox_map', 'room');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    let vt = 1000; const q = [];
    performance.now = () => vt;
    window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
    window.__frame = () => { vt += 16.67; for (const cb of q.splice(0)){ try { cb(vt); } catch(e){ console.error('frame: ' + (e.stack || e.message)); } } };
    const pump = setInterval(() => window.__frame(), 30); window.__own = () => clearInterval(pump);
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 90000, polling: 200 });
  await page.evaluate((h) => {
    const { G, gfx } = GAME;
    gfx.composer.render = () => {}; gfx.renderer.render = () => {};
    G.hero = h; GAME.setHero(h); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; G.paused = false;
  }, hero);
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    __own();
    const { G, player, enemies } = GAME;
    window.T = {
      M: () => GAME.missionState(),
      step(n = 1){ for (let i = 0; i < n; i++){ if (G.cutscene) GAME.cutscene.skipScene(); G.paused = false; G.skillSelect = false; player.hp = 100; __frame(); } },
      start(id, i){ GAME.startMission(id, i); G.mode = 'play'; G.paused = false; for (let k = 0; k < 900; k++){ T.step(); const m = T.M(); if (m.o && m.s && Object.keys(m.s).length) return true; } return false; },
      put(x, z, y = 0){ player.group.position.set(x, y, z); },
      clear(){ for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 9999, player.group.position.clone().set(0, 0, 1), 0); G.spawnQueue.length = 0; },
      f(){ for (const type of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })); },
      // work the spot for up to n frames, pressing on the mark (or far off it: miss)
      work(n, stop, miss, at){
        let presses = 0, frames = 0;
        for (; frames < n && !stop(); frames++){
          T.step(); T.clear(); if (at){ const p = at(); if (p) T.put(...p); }
          const w = GAME.work();
          if (w.at && w.rest <= 0 && !w.crowd && (miss ? Math.abs(w.needle - w.mark) > 0.25 && w.needle > 0.02 : Math.abs(w.needle - w.mark) < 0.03)){ T.f(); presses++; }
        }
        return { presses, frames };
      },
    };
  });
  return page;
}
const TESTS = {
  console: ['jedi', () => {
    if (!T.start('refuge', 1)) return 'the mission did not start';
    const c = T.M().s.cons[0], o = T.M().o;
    T.clear(); T.put(c.x + 1, c.z); T.step(3); T.clear(); T.step(3);
    if (!GAME.work().at) return 'no prompt at the console';
    // a miss loses work; a clean press jumps it
    T.step(80); let was = c.prog, slipped = false; T.work(150, () => { const d = c.prog < was - 0.2; was = c.prog; return slipped = d; }, true);
    const r = T.work(1200, () => c.done, false, () => [c.x + 1, c.z]);
    if (!c.done) return 'the console never finished';
    if (!r.presses) return 'no press landed';
    // standing alone still works, slower
    const d = T.M().s.cons[1]; let n = 0;
    for (; n < 1800 && !d.done; n++){ T.put(d.x + 1, d.z); T.step(); T.clear(); }
    if (!d.done) return 'standing on it never finished it';
    if (r.frames >= n) return 'working it (' + r.frames + ' frames) was no faster than standing (' + n + ')';
    // a foe on top of you: F is the hero's own again
    const e = T.M().s.cons[2]; T.put(e.x + 1, e.z); T.step(5); GAME.spawnEnemy('brute', GAME.player.group.position.clone().set(e.x + 2, 0, e.z)); T.step(50);
    const crowd = GAME.work().crowd;
    return { ok: slipped && crowd, say: 'worked in ' + (r.frames / 60).toFixed(1) + ' s with ' + r.presses + ' presses, stood on in ' + (n / 60).toFixed(1) + ' s, a miss slips: ' + slipped + ', a foe takes your hands off it: ' + crowd + ' (' + o.time + ' s job)' };
  }],
  post: ['trooper', () => {
    if (!T.start('killhouse', 0)) return 'the mission did not start';
    const s = T.M().s, P = s.cur, o = T.M().o; T.put(P.x, P.z); T.step(90);
    let kills = 0; const from = P.prog;
    for (const e of [...GAME.enemies]) if (!e.dead && Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < o.r){ GAME.damageEnemy(e, 9999, GAME.player.group.position.clone().set(0, 0, 1), 0); kills++; T.step(4); }
    const got = (P.prog - from) / o.time;
    return { ok: kills > 0 && got > 0.12 * kills, say: kills + ' guards beaten took ' + Math.round(got * 100) + '% of the post' };
  }],
  trouble: ['jedi', () => {
    if (!T.start('refuge', 0)) return 'the mission did not start';
    const { o, s } = T.M(); s.prog = o.time * 0.45; T.put(o.at[0], o.at[1]); T.step(5); T.clear(); T.step(5);
    const t = s.trouble; if (!t || t.done) return 'nothing went wrong';
    const off = Math.hypot(t.x - o.at[0], t.z - o.at[1]), a = s.prog; T.step(60); const slow = s.prog - a;
    const r = T.work(900, () => t.done, false, () => [t.x + 0.8, t.z]);
    T.put(o.at[0], o.at[1]); T.step(5); T.clear(); T.step(5); const b = s.prog; T.step(60);
    return { ok: t.done && slow < 0.5 && s.prog - b > 0.8, say: 'the ramp jammed ' + off.toFixed(0) + ' m off, the hold went at ' + slow.toFixed(2) + ' until it was freed (' + (r.frames / 60).toFixed(1) + ' s), then ' + (s.prog - b).toFixed(2) };
  }],
};
// the walker's cable, by each hero: run round and nothing else, then on the next leg heaving as the foot comes up and pulling
// it tight by hand, which has to be quicker. First of all one carried off too far, which has to slip
for (const h of ['jedi', 'mando', 'trooper']) TESTS['cable-' + h] = [h, () => {
  if (!T.start('icefront', 1)) return 'the mission did not start';
  const W = () => GAME.walker.state(), hold = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  for (let n = 0; n < 600 && !(W() && W().d > 1); n++) T.step();
  const mark = () => { const w = GAME.work(); if (w.at && w.rest <= 0 && !w.crowd && Math.abs(w.needle - w.mark) < 0.05) T.f(); };
  const hook = (k) => { for (let n = 0; n < 900 && !W().anchors[k].hooked; n++){ const a = W().anchors[k]; T.put(a.x, a.z); T.step(); T.clear(); mark(); } return W().anchors[k].hooked; };
  const leg = (k, hands) => {
    if (!hook(k)) return null;
    let n = 0, held = false; const c0 = W().anchors[k].way; let th = Math.atan2(GAME.player.group.position.x - c0.x, GAME.player.group.position.z - c0.z);
    for (; n < 1500 && !W().anchors[k].done; n++){
      const c = W().anchors[k].way; th += 0.1 / c.ring; T.put(c.x + Math.sin(th) * c.ring, c.z + Math.cos(th) * c.ring); T.step(); T.clear();
      if (!hands) continue;
      if (W().anchors[k].tight){ if (!held){ held = true; hold('keydown'); } } else mark();
    }
    if (held) hold('keyup');
    return { s: n / 60, done: W().anchors[k].done, heaves: W().anchors[k].heaves };
  };
  // how far apart the two front feet stand, side to side (the walk's own to and fro left out)
  const apart = () => { let s = 0; for (let n = 0; n < 240; n++){ T.step(); T.clear(); const w = W(), [a, b] = w.feet, c = Math.cos(w.yaw), q = Math.sin(w.yaw); s += Math.abs((b[0] - a[0]) * c - (b[2] - a[2]) * q) / 240; } return s; };
  // (the slip first: left to themselves, the squad may winch the last leg before the hero gets to it)
  const on = hook(0); for (let n = 0; on && n < 200 && W().anchors[0].hooked; n++){ const c = W().anchors[0].way; T.put(c.x, c.z - c.ring - 9); T.step(); }
  const slipped = on && !W().anchors[0].hooked && !W().anchors[0].done;
  const wide = apart(), slow = leg(0, false), v0 = W().bound, lead = !!W().lead; T.step(20);
  const quick = leg(1, true), narrow = apart();
  if (!slow || !quick) return 'a hook never went on';
  return { ok: slow.done && quick.done && v0 > 0 && quick.heaves > 0 && quick.s < slow.s && slipped && lead && narrow < wide * 0.75,
           say: GAME.G.hero + (lead ? '' : ' (the cable did NOT stay in hand)') + ': front feet ' + wide.toFixed(1) + ' m apart, ' + narrow.toFixed(1) + ' m tied; a leg run round in ' + slow.s.toFixed(1) + ' s, ' + quick.s.toFixed(1) + ' s with ' + quick.heaves + ' heave(s) and the last pull' + (slipped ? '; too far off, it slips' : ' (it never SLIPPED)') };
}];
// ROOM TO WORK (data/duel-bubble.js ROOM): the same field with its troops left standing. While the cable is round a leg nobody
// steps in to swing at him, and they come back at him once he has had time to cross to the next and hasn't
for (const h of ['jedi', 'mando', 'trooper']) TESTS['room-' + h] = [h, () => {
  if (!T.start('grassland', 3)) return 'the mission did not start';
  const W = () => GAME.walker.state(), on = () => GAME.bubble.on, a = () => W().anchors[0];
  const swings = () => GAME.enemies.filter(e => !e.dead && !e.converted && !e.onAlly && !e.t.ranged && e.state === 'windup' && Math.hypot(e.group.position.x - GAME.player.group.position.x, e.group.position.z - GAME.player.group.position.z) < 5).length;
  for (let n = 0; n < 900 && !(W() && W().d > 6); n++) T.step();
  const free = on(); let n = 0, th = null, at = 0, foes = 0, off = 0;
  for (; n < 900 && !a().hooked; n++){ T.put(a().x, a().z); T.step(); const w = GAME.work(); if (w.at && w.rest <= 0 && !w.crowd && Math.abs(w.needle - w.mark) < 0.05) T.f(); }
  if (!a().hooked) return 'the hook never went on with troops about';
  for (n = 0; n < 1500 && a().hooked; n++){
    const c = a().way, P = GAME.player.group.position; th = (th ?? Math.atan2(P.x - c.x, P.z - c.z)) + 0.1 / c.ring; T.put(c.x + Math.sin(th) * c.ring, c.z + Math.cos(th) * c.ring); T.step();
    if (n > 60){ if (swings()) at++; if (!on()) off++; foes = Math.max(foes, GAME.enemies.filter(e => !e.dead).length); }
  }
  // the cable in hand and going nowhere with it: the room runs out
  let kept = 0; for (n = 0; n < 720 && W().lead; n++){ const f = W().feet[a().leg]; T.put(f[0] - 9, f[2]); T.step(); if (on()) kept++; }
  return { ok: a().done && !free && !off && !at && foes > 2 && kept > 200 && kept < 600, say: GAME.G.hero + ': ' + foes + ' troops about, a swing coming at him in ' + at + ' frames of the run round, room lost in ' + off + '; carrying it, ' + (kept / 60).toFixed(1) + ' s of room' + (free ? ' (it was there BEFORE he touched the cable)' : '') };
}];
for (const h of ['jedi', 'mando', 'trooper']) TESTS['door-' + h] = [h, () => {
  if (!T.start('killhouse', 1)) return 'the mission did not start';
  const { o, s } = T.M(), hero = GAME.G.hero; T.clear();
  const r = T.work(900, () => s.phase !== 'stack', false, () => [o.stack[0], o.stack[1]]);
  if (s.phase === 'stack') return 'the door was never worked open';
  const first = s.phase; let backed = null;
  if (first === 'call'){
    if (hero === 'mando'){ T.step(5); backed = !GAME.work().sites.length; const d = 7; T.put(o.stack[0] + d * 0.7, o.stack[1] + d * 0.7); }
    T.step(5); T.f(); T.step(6);
  }
  const called = s.phase; T.step(60);
  return { ok: s.phase === 'clear' && s.n > 0 && (hero === 'jedi' ? first === 'fuse' : first === 'call' && called !== 'call') && backed !== false,
           say: hero + ': ' + (r.frames / 60).toFixed(1) + ' s at the door, then ' + first + (backed ? ' (only from a way off)' : '') + ', and the room reels ×' + (s.stun || 1).toFixed(2) };
}];

try {
  let page = null, hero = null;
  for (const [name, [h, run]] of Object.entries(TESTS).sort((a, b) => a[1][0] < b[1][0] ? -1 : 1)){
    if (ONLY && !ONLY.includes(name)) continue;
    if (h !== hero){ if (page) await page.close(); page = await open(h); hero = h; }
    const r = await page.evaluate(`(${run})()`).catch(e => String(e.message));
    const ok = typeof r === 'object' && r.ok;
    if (!ok) failed = true;
    console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(13) + (typeof r === 'string' ? r : r.say));
  }
} finally { await browser.close(); }
if (errors.length){ console.log('page errors:\n' + [...new Set(errors)].slice(0, 5).join('\n')); failed = true; }
console.log(failed ? 'handwork smoke FAILED' : 'handwork smoke ok');
process.exit(failed ? 1 : 0);
