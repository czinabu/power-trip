// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HANDWORK SMOKE TEST — the objectives a hero works with their hands (game/handwork.js) on the BUILT game, frames stepped by
// hand with the renderer off, so it is quick: a console (a good press, a miss, a foe on top of you), a door opened in each
// hero's way, a post taken by beating its guard, trouble partway through a hold, and the walker's cable run round a leg.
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
  cable: ['jedi', () => {
    if (!T.start('icefront', 1)) return 'the mission did not start';
    const W = () => GAME.walker.state();
    let hooked = 0, th = 0, n = 0;
    const left = () => W().anchors.findIndex(a => !a.done), first = left();
    for (; n < 3000 && !W().anchors[first].done; n++){
      const a = W().anchors[first];
      if (a.hooked){ hooked++; th += 0.022; const f = W().feet[a.leg]; T.put(f[0] + Math.sin(th) * 4.5, f[2] + Math.cos(th) * 4.5); T.step(); T.clear(); }
      else { T.put(a.x, a.z); T.step(); T.clear(); const w = GAME.work(); const f = W().feet[a.leg]; th = Math.atan2(a.x - f[0], a.z - f[2]); if (w.at && w.rest <= 0 && !w.crowd && Math.abs(w.needle - w.mark) < 0.03) T.f(); }
    }
    return { ok: hooked > 20 && W().anchors[first].done, say: 'hooked, run round and tangled in ' + (n / 60).toFixed(1) + ' s' + (W().anchors[first].done ? '' : ' (NOT done: ' + JSON.stringify(W().anchors[first]) + ')') };
  }],
};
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
