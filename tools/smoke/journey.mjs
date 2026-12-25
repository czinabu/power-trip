// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JOURNEY SMOKE TEST: The Burning Archive (data/missions.js vault, game/journey.js) on the BUILT game, frames stepped by
// hand with the renderer off, so it is quick. The hero is walked with the keys, so every gap, step and ledge has to work.
//   jedi, mando, trooper   the whole mission, start to end: the court and its doors, the stacks, the hall, the seals and
//                          the fall, the duel, and the run out with the roof coming in behind
//   story                  the same as chapter 2 of the Jedi's story, which has its own way of picking the map
//   retries                a retry of each objective starts where it should, and one past the fall doesn't fall again
//   caught                 standing still in the collapse hurts, and it never starts before the Ledger is taken
//   others                 the great hall still builds on its own; the arcade and the remix deal it
// ONLY=jedi,retries runs just those.
//   npm run build && npm run smoke:journey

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
    const { G, player, enemies } = GAME, P = () => player.group.position;
    const key = (type, code, k) => document.dispatchEvent(new KeyboardEvent(type, { key: k, code, bubbles: true }));
    const down = {}, hold = (code, k, on) => { if (!!down[code] !== on){ down[code] = on; key(on ? 'keydown' : 'keyup', code, k); } };
    window.T = {
      P, M: () => GAME.missionState(), hurt: 0, tough: true,
      step(n = 1){ for (let i = 0; i < n; i++){ if (G.cutscene) GAME.cutscene.skipScene(); G.paused = false; G.skillSelect = false; if (T.tough) player.hp = Math.max(player.hp, 100); __frame(); } },
      start(id, i){ GAME.startMission(id, i); G.mode = 'play'; G.paused = false; return T.until(() => { const m = T.M(); return m.o && m.s && Object.keys(m.s).length > 0; }, 900); },
      // the same mission as its chapter of the story (game/campaign.js), its card put away
      chapter(id){
        GAME.startCampaign(); G.mode = 'play'; G.storyHero = G.hero; T.step(5);
        GAME.startChapter(GAME.chapters().findIndex(c => c.id === id));
        document.getElementById('chapcard').classList.remove('open'); G.cardUp = false; G.mode = 'play'; G.paused = false;
        return T.until(() => { const m = T.M(); return m.o && m.s && Object.keys(m.s).length > 0; }, 1500);
      },
      until(fn, n){ for (let i = 0; i < n; i++){ if (fn()) return true; T.step(); } return !!fn(); },
      put(x, z, y = 0){ P().set(x, y, z); player.vel.set(0, 0, 0); },
      clear(){ for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 99999, P().clone().set(0, 0, 1), 0); G.spawnQueue.length = 0; },
      f(){ key('keydown', 'KeyF', 'f'); key('keyup', 'KeyF', 'f'); },
      stop(){ hold('KeyW', 'w', false); hold('Space', ' ', false); hold('ShiftLeft', 'Shift', false); },
      // walk to each point with the keys: forward, and a jump when it's stuck. Returns where it gave up, or null
      walk(points, each){
        for (const [x, z] of points){
          let stuck = 0, from = P().clone(), n = 0;
          for (; Math.hypot(P().x - x, P().z - z) > 0.8; n++){
            if (n > 1500) { T.stop(); return [x, z, 'from', +P().x.toFixed(1), +P().y.toFixed(1), +P().z.toFixed(1)]; }
            G.yaw = Math.atan2(x - P().x, z - P().z); hold('KeyW', 'w', true);
            if (n % 20 === 19){ stuck = P().distanceTo(from) < 0.5 ? stuck + 1 : 0; from = P().clone(); }
            hold('Space', ' ', stuck > 0 && n % 20 < 6);
            T.step(); if (each && each()){ T.stop(); return null; }
          }
        }
        T.stop(); return null;
      },
      // work a spot by hand, pressing on the mark
      work(at, stop, n = 1800){
        for (let i = 0; i < n && !stop(); i++){ T.clear(); const p = at(); if (p) T.put(...p); T.step(); const w = GAME.work(); if (w.at && w.rest <= 0 && !w.crowd && Math.abs(w.needle - w.mark) < 0.04) T.f(); }
        return stop();
      },
      say: [],
    };
    // the way through each place
    window.WAY = { court: [[0, 100], [4, 92], [4, 80], [0, 75]], stacks: [[0, 64.2], [9.2, 64], [9.2, 59], [-9.4, 58.8], [-9.4, 53.4], [3, 53.4], [3, 48.4], [-10.8, 48], [-10.8, 43.2], [7, 42.8], [7, 38], [0, 36.8]], out: [[0, -71.8], [2.2, -72], [2.2, -76], [0, -78.2], [0, -96], [0, -100], [0, -110.8], [0, -117], [0, -126], [0, -131]] };
  });
  return page;
}

/* the whole mission, start to end (chapter: as that chapter of the hero's story) */
const whole = (chapter) => {
  const { G, player } = GAME, M = T.M, out = [], fail = (s) => ({ ok: false, say: out.concat(s + ' (objective ' + M().i + ', at ' + T.P().toArray().map(v => v.toFixed(1)) + ')').join(' · ') });
  if (!(chapter ? T.chapter(chapter) : T.start('vault', 0))) return fail('it did not start');
  if (M().def.id !== 'vault') return fail('it is another mission: ' + M().def.id);
  if (GAME.shared.arenaLevel.layout !== M().def.level.layout) return fail('it is on another map: ' + GAME.shared.arenaLevel.layout);
  // the court: three groups in turn, then the doors
  let seen = 0; const s0 = M().s, fight = () => { if (GAME.enemies.some(e => !e.dead)){ seen++; T.step(20); T.clear(); } return false; };
  let bad = T.walk([[0, 120], [0, 107]], fight); if (bad) return fail('could not go out of the gate behind the start and back, to ' + bad);
  bad = T.walk(WAY.court, fight); if (bad) return fail('stuck in the court on the way to ' + bad);
  if (!T.until(() => { fight(); return M().s.clear; }, 1500)) return fail('the court never cleared');
  if (s0.k !== 3) return fail('only ' + s0.k + ' groups came');
  T.walk([[0, 71.4]]); if (T.P().z < 69.5) return fail('walked through a shut door');
  const st = M().o.stack; T.work(() => [st[0], st[1]], () => s0.b.phase !== 'stack', 900);
  if (s0.b.phase === 'call'){ T.put(st[0] + 5, st[1] + 5); T.step(8); T.f(); }
  if (!T.until(() => M().i === 1 && M().o, 900)) return fail('the doors never opened: ' + s0.b.phase);
  out.push('court');
  // the stacks: on foot, nobody in there
  bad = T.walk([[0, 72], ...WAY.stacks], () => M().i > 1); if (bad) return fail('stuck in the stacks on the way to ' + bad);
  if (!T.until(() => M().i === 2 && M().o, 400)) return fail('the stacks never ended');
  if (!(GAME.journey.state().top >= 1)) return fail('the shelf never came down');
  out.push('stacks');
  bad = T.walk([[0, 35], [0, 24]]); if (bad) return fail('could not get into the hall: ' + bad);
  GAME.skipObjective(); T.tough = true;
  if (!T.until(() => { T.clear(); return M().i === 3 && M().o; }, 6000)) return fail('the archivists never got out');
  out.push('hall');
  // the seals, and down
  const cs = M().s.cons; for (const c of cs) if (!T.work(() => [c.x ?? c.at[0], c.z ?? c.at[1]], () => c.done, 1500)) return fail('a seal would not cut');
  if (!T.until(() => GAME.shared.pit, 200)) return fail('the floor never opened');
  let low = 9; if (!T.until(() => { low = Math.min(low, T.P().y); return T.P().z < -36; }, 400)) return fail('never went down');
  if (low > -1) return fail('set down below without falling (lowest ' + low.toFixed(1) + ')');
  if (!T.until(() => M().i === 4 && M().o && player.grounded, 900)) return fail('the duel never began');
  if (Math.abs(T.P().x) > 6 || T.P().y > 1.6) return fail('landed badly');
  out.push('fall');
  if (!T.until(() => M().s.foe && !M().s.foe.dead, 900)) return fail('no Inquisitor');
  T.step(300); const e = M().s.foe.group.position; if (Math.abs(e.x) > 17 || e.z > -38 || e.z < -78) return fail('the Inquisitor is out of the vault at ' + e.toArray());
  if (!T.until(() => { const f = M().s && M().s.foe; if (f && !f.dead && !f.fleeing) GAME.damageEnemy(f, f.maxHp * 0.02, T.P().clone().set(0, 0, 1), 0); return M().i === 5 && M().o; }, 3000)) return fail('the duel never ended');
  out.push('duel');
  // the Ledger, and out
  if (T.twist().s.run) return fail('the roof went before the Ledger was taken');
  bad = T.walk([[0, -71.8]]); if (bad) return fail('no way up to the Ledger');
  if (!T.until(() => M().s.phase === 'run', 200)) return fail('the Ledger could not be taken');
  const t0 = G.gt; T.tough = false; player.hp = 100; let least = 99, gone = false;
  bad = T.walk(WAY.out.slice(1), () => { if (T.twist().s.front != null) least = Math.min(least, T.twist().s.front - T.P().z); return (gone = gone || M().won || !M().o); });
  T.tough = true;
  if (bad) return fail('stuck on the way out, going for ' + bad);
  if (!gone && !T.until(() => M().won || !M().o, 700)) return fail('got out and it did not end');
  out.push('out in ' + (G.gt - t0).toFixed(1) + ' s, the roof ' + least.toFixed(1) + ' m behind at the closest, ' + Math.round(player.hp) + ' health left');
  if (!T.until(() => chapter ? G.chapterClosed === G.chapter : G.mode === 'victory', 900)) return fail(chapter ? 'the chapter never closed' : 'no victory');
  return { ok: true, say: out.join(' · ') };
};
const TESTS = {
  jedi: ['jedi', whole], story: ['jedi', whole, 'archive'], mando: ['mando', whole], trooper: ['trooper', whole],
  retries: ['jedi', () => {
    const { G } = GAME, bad = [];
    const O = GAME.MISSIONS.vault.objectives;
    for (let i = 0; i < O.length; i++){
      if (!T.start('vault', i)){ bad.push(i + ' did not start'); continue; }
      T.step(40);
      const s = O[i].start || GAME.MISSIONS.vault.start, p = T.P();
      if (Math.hypot(p.x - s[0], p.z - s[1]) > 3 || p.y > 1.5 || p.y < -0.5) bad.push(i + ' began at ' + p.toArray().map(v => v.toFixed(1)) + ', not ' + s);
      if (GAME.journey.state().fall) bad.push(i + ' is falling');
      if (GAME.shared.pit) bad.push(i + ' has a hole in the floor');
      const open = GAME.doorsOpen(); if (open < (O[i].doors || 0)) bad.push(i + ' has ' + open + ' doors open');
    }
    // lost partway down the hole: the next try starts clean
    T.start('vault', 3); for (const c of T.M().s.cons) T.work(() => [c.x ?? c.at[0], c.z ?? c.at[1]], () => c.done, 1500);
    if (!T.until(() => GAME.shared.pit, 200)) bad.push('no fall on a retry of the seals');
    T.start('vault', 3); T.step(30); if (GAME.shared.pit || GAME.journey.state().fall || GAME.journey.state().bits.length) bad.push('the hole was left behind');
    return { ok: !bad.length, say: bad.join(' · ') || O.length + ' starts, each where it should be' };
  }],
  caught: ['jedi', () => {
    const { player } = GAME;
    if (!T.start('vault', 5)) return { ok: false, say: 'did not start' };
    T.step(300); if (T.twist().s.run) return { ok: false, say: 'it started before the Ledger was taken' };
    T.put(0, -70.8); if (!T.until(() => T.M().s.phase === 'run', 200)) return { ok: false, say: 'could not take the Ledger' };
    T.put(0, -86); T.tough = false; player.hp = 100; let n = 0;
    for (; n < 1500 && player.hp > 40; n++) { T.step(); if (GAME.G.mode !== 'play') break; }
    T.tough = true;
    return { ok: player.hp <= 40, say: 'standing still costs ' + Math.round(100 - player.hp) + ' health in ' + (n / 60).toFixed(1) + ' s' };
  }],
  others: ['jedi', () => {
    const bad = [];
    // the hall on its own keeps its dais and has none of the route
    GAME.buildArena(GAME.mapLevels().archive); T.step(5);
    if (GAME.shared.archive) bad.push('the hall alone was built as the route');
    T.put(0, 0, 3); T.step(60); if (T.P().y < 0.5) bad.push('no dais in the hall alone (' + GAME.shared.arenaGroup.children.length + ' pieces, at ' + T.P().toArray().map(v => v.toFixed(1)) + ', ' + JSON.stringify(GAME.solids.filter(s => Math.hypot(s.x, s.z) < 3)) + ')');
    // the arcade and the remix
    const seen = {}; for (let k = 1; k < 700; k++){ const d = GAME.missionById('arcade:' + k); if (d.source !== 'vault') continue;
      const o = d.objectives; if (o[0].kind === 'advance' && !o[0].groups) bad.push('contract ' + k + ' opens on the quiet stretch');
      if (o[o.length - 1].kind === 'advance' && !o[o.length - 1].groups) bad.push('contract ' + k + ' ends on the quiet stretch');
      for (const q of o) seen[q.kind] = k; }
    for (const kind of ['advance', 'flee']) if (!seen[kind]) bad.push('no contract with ' + kind); else if (!T.start('arcade:' + seen[kind], 0)) bad.push('contract ' + seen[kind] + ' did not start');
    const rid = GAME.remixes.idFor('vault'); if (!GAME.missionById(rid)) bad.push('no remix'); else { if (!T.start(rid, 0)) bad.push('the remix did not start'); T.step(120); if (!GAME.shared.archive) bad.push('the remix has another map'); }
    return { ok: !bad.length, say: bad.join(' · ') || 'the hall alone, contracts ' + Object.values(seen).join(', ') + ' and the remix' };
  }],
};

try {
  let page = null, hero = null;
  for (const [name, [h, run, arg]] of Object.entries(TESTS)){
    if (ONLY && !ONLY.includes(name)) continue;
    if (hero !== h){ if (page) await page.close(); page = await open(h); hero = h; await page.evaluate(() => { T.twist = () => GAME.twistState(); }); }
    const r = await page.evaluate(run, arg);
    console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ': ' + r.say);
    if (!r.ok) failed = true;
  }
} catch(e){ errors.push(e.stack || e.message); }
await browser.close();
if (errors.length) console.error('\n' + [...new Set(errors)].slice(0, 20).join('\n'));
if (failed || errors.length){ console.error('\nJOURNEY FAILED'); process.exit(1); }
console.log('\nthe journey plays through');
process.exit(0);
