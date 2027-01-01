// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ENDINGS SMOKE TEST: the missions that don't end in a duel (game/endings.js, data/endings.js) on the BUILT game, frames
// stepped by hand with the renderer off, so it is quick. The last objective of each is played through on foot.
//   extract    pens, breakout, graveyard: the prize taken, the waves close up, the ship lands on time and is walked onto,
//              the hero rides it up, and the mission is won with the field's bookkeeping put back
//   escape     forge, meltworks: the flood starts when the prize is taken, closes in, burns whoever stands in it; the ship
//   stand      strike, strike-exegol: the clock runs out, the gunships clear the field, the warden with it
//   walker     grassland: the walker marches on the pad, and the mission ends when it falls
//   again      a retry in the middle of each starts it clean; another mission after it has nothing left over
//   aboard     a story chapter that ends on a ship, twice in one sitting: the foes left on the ground go both times (and so does
//              one who turns up late), so the forms and powers it hands over come up and the chapter closes
//   squad      your squad walks up the ramp before it goes, one who was far off and one who was down with them
//   dealt      the arcade deals an extraction and a contract with one starts; remixes and par times build
// HERO=jedi|mando|trooper (all three by turns if not given), ONLY=pens,forge runs just those.
//   npm run build && npm run smoke:endings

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
      P, M: () => GAME.missionState(), twist: () => GAME.twistState(), hurt: 0, tough: true,
      step(n = 1){ for (let i = 0; i < n; i++){ if (G.cutscene) GAME.cutscene.skipScene(); G.paused = false; G.skillSelect = false; if (T.tough) player.hp = Math.max(player.hp, 100); __frame(); } },
      start(id, i){ GAME.startMission(id, i); G.mode = 'play'; G.paused = false; return T.until(() => { const m = T.M(); return m.o && m.s && Object.keys(m.s).length > 0; }, 900); },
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
  });
  return page;
}

/* the ground they cross, from the prize to the ship's ramp */
const PLAN = {
  pens:      { kind: 'extract', i: 3, way: [[0, -20], [0, -9], [-3, 0], [-3, 14], [0, 24]] },
  breakout:  { kind: 'extract', i: 3, way: [[-26, -50], [-13.5, -47], [-13.5, -38], [-10, -24], [-2, -24], [1, -19], [1, -14], [13, -14]] },
  graveyard: { kind: 'extract', i: 3, way: [[3, -8], [3, 10], [-3, 17], [-3, 28], [0, 33]] },
  forge:     { kind: 'flee', i: 2, way: [[3, 22], [3, 11], [8, 7], [8, 4], [4.5, 4.5], [-4, 6], [-8.5, 4], [-9, -4], [-9.5, -10], [-16, -13], [-17, -20], [-16, -24]] },
  meltworks: { kind: 'flee', i: 2, way: [[3, 22], [3, 11], [8, 7], [8, 4], [4.5, 4.5], [-4, 6], [-8.5, 4], [-9, -4], [-9.5, -10], [-16, -13], [-17, -20], [-16, -24]] },
  strike:    { kind: 'hold', i: 2 }, 'strike-exegol': { kind: 'hold', i: 2 },
  grassland: { kind: 'walker', i: 3 },
};
const run = ([id, p]) => {
  const { G, player, shared, enemies, solids } = GAME, M = T.M, E = GAME.endings(), out = [];
  const fail = (s) => ({ ok: false, say: out.concat(s + ' (at ' + T.P().toArray().map(v => v.toFixed(1)) + ', phase ' + (M().s && M().s.phase) + ', ship ' + E.st + ' ' + E.t.toFixed(1) + ')').join(' · ') });
  const named = () => enemies.filter(e => !e.dead && e.callName).map(e => e.callName);
  T.tough = true;
  if (!T.start(id, p.i)) return fail('it did not start');
  const o = M().o, s = M().s, won = (n) => T.until(() => M().won || G.mode === 'victory', n);
  if (o.kind !== p.kind) return fail('it ends in a ' + o.kind);
  const n0 = solids.length;
  if (o.kind === 'extract' || o.kind === 'flee'){
    const at = o.prize.at;
    if (!E.prize) return fail('no prize to be seen');
    T.put(at[0] + 1, at[1]); if (!T.until(() => s.phase === 'run', 200)) return fail('the prize could not be taken');
    const t0 = G.gt; let most = 0, burned = 0;
    if (o.kind === 'flee'){
      const f0 = T.twist().s.front; T.step(30); if (!(T.twist().s.run)) return fail('the ground did not go');
      let least = 99; const hp = () => {}; T.tough = false; player.hp = GAME.player.maxHp || 100; const bad = T.walk(p.way, () => { least = Math.min(least, s.front - Math.hypot(T.P().x - p.way.at(-1)[0], T.P().z + 24.8)); if (player.hp < 40) player.hp = 100; return s.phase === 'lift'; }); T.tough = true;
      if (bad) return fail('stuck on the way to ' + bad);
      out.push('out in ' + (G.gt - t0).toFixed(1) + ' s, ' + least.toFixed(0) + ' m ahead at the least');
      if (s.front >= f0) return fail('the flood never moved');
    } else {
      const bad = T.walk(p.way); if (bad) return fail('stuck on the way to ' + bad);
      out.push('back in ' + (G.gt - t0).toFixed(1) + ' s');
      if (!T.until(() => { most = Math.max(most, enemies.filter(e => !e.dead).length); if (named().length) out.who = named()[0]; return E.st === 2; }, 5000)) return fail('the ship never came');
      out.push('ship down at ' + (G.gt - t0).toFixed(1) + ' s of ' + o.time + ', ' + most + ' foes at most, after it ' + (out.who || 'nobody'));
      if (Math.abs(G.gt - t0 - o.time) > 8) return fail('the ship is not on its clock');
      if (most < 5) return fail('hardly anyone came'); if (!out.who) return fail('nobody came in person');
    }
    if (!T.until(() => E.st >= 2, 700)) return fail('the ship never landed');
    T.step(2); if (E.st === 2 && solids.length <= n0) return fail('the ship is not solid');
    const f = o.pickup.yaw ? 1 : -1; if (E.st === 2){ const bad = T.walk([[o.pickup.at[0], o.pickup.at[1] + f * 7.4]], () => E.st === 3); if (bad) return fail('could not get on: ' + bad); }
    if (o.clear && GAME.enemies.some(e => !e.dead)){ T.step(200); if (E.st !== 2 || E.kid) return fail('it left, or she boarded, with foes still up'); T.clear(); }   // (the field first: game/mopup.js)
    // (the last grenade of the fight can knock him off the ramp: he steps back onto it, as anybody would)
    const ramp = [o.pickup.at[0], o.pickup.at[1] + f * 7.4], back = () => { if (E.st === 2 && Math.hypot(T.P().x - ramp[0], T.P().z - ramp[1]) > 2) T.put(...ramp); };
    if (!T.until(() => E.st === 3, 600, back)) return fail('it never left');
    T.step(60); if (!shared.riding || T.P().y < 1) return fail('the hero is not aboard');
    T.tough = false; const h0 = player.hp = 77; T.step(90); T.tough = true; if (player.hp < h0) return fail('hurt while aboard');
    if (T.P().y < 6) return fail('it is not climbing');
    if (!won(400)) return fail('it was never won');
  } else if (o.kind === 'hold'){
    T.put(o.at[0], o.at[1], 1);
    if (o.twist && o.twist.kind === 'getup'){   // (the crowd comes first, and he gets up from it: game/twists/getup.js)
      const st = () => T.twist().s.st, F = (d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })), hand = () => GAME.hand.state().id === 'rise'; s.prog = o.time * 0.21;
      if (!T.until(hand, 1500, () => { if (!hand()) T.put(o.at[0], o.at[1], 1); })) return fail('the crowd never brought him down (' + st() + ')');
      F(true); const up = T.until(() => st() === 'done' && !GAME.hand.state().id, 2400); F(false); if (!up) return fail('he never got up');
    }
    s.prog = o.time * 0.46; T.step(40);
    const w = enemies.find(e => /WARDEN/.test(e.callName || '')); if (!w) return fail('the warden did not come');
    s.prog = o.time - 0.2; let c = 0;
    if (!T.until(() => { T.put(o.at[0], o.at[1], 1); s.prog = Math.max(s.prog, o.time - 0.2); return !!E.rel; }, 400)) return fail('no gunships');
    const n = enemies.filter(e => !e.dead).length; if (M().won) return fail('won before they came');
    if (!T.until(() => M().won, 600)) return fail('never won'); const left = enemies.filter(e => !e.dead).length;
    out.push('gunships took ' + n + ' foes, ' + left + ' left'); if (left || !w.dead) return fail('they left some standing');
  } else {
    if (!T.until(() => GAME.enemies.length || M().s, 200)) return fail('nothing');
    // nobody touches it: it walks its whole path to the pad, stood on the ground, and the mission starts it again
    const W = () => GAME.walker.state(), x0 = W().x, z0 = W().z, end = o.path.at(-1); let far = 0, near = 99, t0 = G.gt;
    T.until(() => { T.put(40, 60); const w = W(); if (w){ far = Math.max(far, Math.hypot(w.x - x0, w.z - z0)); near = Math.min(near, Math.hypot(w.x - end[0], w.z - end[1])); } return near < 2; }, 60 * 200);
    if (near >= 2) return fail('the walker stopped short, ' + near.toFixed(0) + ' m from the pad after ' + far.toFixed(0));
    out.push('the walker is at the pad in ' + (G.gt - t0).toFixed(0) + ' s'); if (!T.until(() => M().s && W() && Math.hypot(W().x - x0, W().z - z0) < 6, 900)) return fail('it did not start again');
    GAME.skipObjective(); if (!won(400)) return fail('never won');
  }
  if (!T.until(() => G.mode === 'victory', 500)) return fail('no victory');
  // again, from the middle: nothing left over
  if (!T.start(id, p.i)) return fail('a retry did not start');
  if (E.st || E.taken || E.rel || E.sea || shared.riding || shared.endCam) return fail('a retry kept something');
  if (o.kind === 'extract' || o.kind === 'flee'){
    T.put(M().o.prize.at[0], M().o.prize.at[1]); T.until(() => M().s.phase === 'run', 200); if (o.kind === 'extract') M().s.t = o.time - 1; T.step(330);
    if (!E.ship) return fail('no ship the second time');
    if (!T.start(id, p.i)) return fail('a retry in the middle did not start'); if (E.ship || E.sea || E.taken) return fail('a retry in the middle kept something');
  }
  GAME.startMission('refuge', 0); G.mode = 'play'; T.step(20); if (E.prize || E.ship || E.sea || shared.riding) return fail('left something for the next mission');
  return { ok: true, say: out.join(' · ') };
};
const caught = () => {   // standing still in the flood hurts, and a foe in it dies
  const { G, player, enemies } = GAME, M = T.M; if (!T.start('forge', 2)) return { ok: false, say: 'no start' };
  T.put(14, 25); T.until(() => M().s.phase === 'run', 200); T.tough = false; player.hp = 100; T.put(24, 21); const foe = enemies.length;
  let t = 0; while (player.hp > 60 && t < 1500){ T.put(24, 21); T.step(); t++; } T.tough = true;
  return { ok: player.hp <= 60, say: 'burned after ' + (t / 60).toFixed(1) + ' s' };
};
const aboard = () => {
  const { G, shared, enemies, player } = GAME, M = T.M, E = GAME.endings(), q = (s) => document.querySelector(s), out = [], live = () => enemies.filter(e => !e.dead).length;
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '#chapcard.open [data-go]']){ const b = q(s); if (b && b.offsetParent) return void b.click(); } };
  const until = (fn, n) => { for (let i = 0; i < n; i++){ if (fn()) return true; T.step(); if (i % 20 === 19) tidy(); } return !!fn(); };
  G.storyHero = null; G.actTwo = 'lothal'; G.story = {}; T.tough = true;
  const at = GAME.chapters().findIndex(c => c.id === 'jakku');
  for (const go of ['first', 'second']){
    const fail = (s) => ({ ok: false, say: 'the ' + go + ' time ' + s + ' (phase ' + shared.levelPhase + ', ' + live() + ' foes)' });
    GAME.startChapter(at); if (!until(() => M().o && !G.cardUp, 1500)) return fail('it did not start');
    while (M().i < M().def.objectives.length - 1){ const i = M().i; GAME.skipObjective(); if (!until(() => M().i !== i && M().o, 900)) return fail('objective ' + (i + 1) + ' never ended'); }
    G.stanceUnlocked = { niman: true }; G.formFork = null; G.forceLevel = 6; G.unlocked = {};   // (so the chapter has a form and a Force Level to hand over)
    const o = M().o, s = M().s; T.put(o.prize.at[0] + 1, o.prize.at[1]); if (!until(() => s.phase === 'run', 300)) return fail('the prize could not be taken');
    s.t = o.time - 9; if (!until(() => { T.put(0, 26); return E.st === 2; }, 900)) return fail('no ship');
    if (!until(() => { T.put(0, 34.6); return E.st === 3; }, 600)) return fail('it never left');
    const n = live(); if (!n) return fail('nobody was left on the ground');
    until(() => E.t > 6.6, 500); if (live()) return fail('they were still there');
    GAME.spawnEnemy('grunt', T.P().clone().set(0, 0, 0)); T.step(3); if (live()) return fail('a late one stayed');
    // (Jakku's close ends on a quiet scene of about a minute, data/quiet.js: sat through the first time, and moved on from with F held the second)
    let quiet = 0, held = false; const f = (on) => { if (on !== held){ held = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); } };
    const closed = until(() => { const at = GAME.hand.state().id === 'quiet'; if (at) quiet++; f(at && go === 'second' && quiet > 60); return shared.levelPhase === 'travel'; }, 60 * 120); f(false);
    if (!closed) return fail('the chapter never closed'); if (!quiet) return fail('its quiet scene never came'); if (go === 'second' && quiet > 60 * 8) return fail('F held doesn\'t move on from its quiet scene');
    if (!G.stanceUnlocked.shien) return fail('no form was handed over'); out.push(n + ' left behind');
  }
  return { ok: true, say: out.join(', then ') + ', and it closed both times' };
};
// everybody who fights beside you is on the ship before it goes (game/all-aboard.js): one far off, one down, and the Mandalorian in chapter ten
const squad = () => {
  const { G, shared } = GAME, M = T.M, E = GAME.endings(), A = GAME.squad.allies, B = GAME.aboard, out = [];
  for (const id of ['graveyard', 'pens']){
    const fail = (s) => ({ ok: false, say: id + ': ' + s + ' ' + JSON.stringify(B()) });
    if (!T.start(id, 3)) return fail('no start'); const o = M().o, [x, z] = o.pickup.at, f = o.pickup.yaw ? 1 : -1, foot = z + f * 7.4;
    while (A.length < 3){ const n = A.length; GAME.squad.addSquadmate({ x: T.P().x + n, z: T.P().z }, { cap: 3 }); if (A.length === n) return fail('only ' + n + ' came'); }
    T.put(o.prize.at[0] + 1, o.prize.at[1]); if (!T.until(() => M().s.phase === 'run', 300)) return fail('the prize could not be taken');
    M().s.t = o.time - 6; if (!T.until(() => { T.clear(); T.put(x, foot + f * 8); return E.st === 2; }, 900)) return fail('no ship');
    A.forEach((a, n) => a.group.position.set(x + (n - 1) * 3, 0, foot + f * (6 + n * 4))); GAME.squad.hurtAlly(A[2], 99999); if (A[2].state !== 'down') return fail('he would not go down');
    T.put(x, foot + f * 5); T.step(60); if (B().men.length) return fail('they go without you');
    const t0 = G.gt; let seen = 0, near = 9; if (!T.until(() => { T.clear(); T.put(x, foot); for (const a of A) if (a.group.visible){ const p = a.group.position; near = Math.min(near, Math.hypot(p.x - x, p.z - foot)); if (p.y > 0.3) seen++; } return E.st === 3; }, 900)) return fail('it never left');
    if (B().men.length < 3 || B().men.some(m => m.leg !== 2)) return fail('it left without somebody'); if (!seen) return fail('nobody was seen on the ramp'); if (near < 0.55) return fail('one of them walked through you (' + near.toFixed(2) + ' m)');
    const secs = G.gt - t0; T.step(120); const up = A.filter(a => a.group.visible), S = E.ship.group.position; if (up.length !== 2 || up.some(a => a.group.position.distanceTo(T.P()) > 1.2)) return fail(up.length + ' beside you in the hatch'); if (A.some(a => !a.aboard)) return fail('a marker is still on them');
    out.push(id + ' ' + secs.toFixed(1) + ' s'); if (!T.until(() => M().won || G.mode === 'victory', 400)) return fail('it was never won');
    GAME.startMission('refuge', 0); G.mode = 'play'; T.step(20); if (A.some(a => a.hand || a.aboard || !a.group.visible)) return fail('the next mission has them still aboard');
  }
  return { ok: true, say: 'all in: ' + out.join(', ') };
};
const dealt = () => {
  let id = null, kinds = {}; for (let k = 1; k < 900; k++){ const d = GAME.missionById('arcade:' + k); d.kinds.forEach(q => kinds[q] = (kinds[q] || 0) + 1); if (!id && d.kinds[0] === 'extract') id = d.id; }
  if (!id) return { ok: false, say: 'no contract opens with one' };
  if (!T.start(id, 0) || T.M().o.kind !== 'extract') return { ok: false, say: id + ' did not start' };
  const T2 = ['pens', 'breakout', 'graveyard', 'forge', 'strike', 'grassland'].map(m => { const r = GAME.missionById('remix:' + m); return m + ' ' + (r ? r.sig.join('+') : 'NONE') + ' ' + GAME.MEDAL_DATA.parTime(GAME.missionById(m), 'jedi') + 's'; });
  return { ok: !T2.some(x => /NONE/.test(x)), say: JSON.stringify(kinds) + ' · ' + T2.join(' · ') };
};

const heroes = process.env.HERO ? process.env.HERO.split(',') : ['jedi', 'mando', 'trooper'], names = [...Object.keys(PLAN), 'caught', 'aboard', 'squad', 'dealt'].filter(n => !ONLY || ONLY.includes(n));
let k = 0;
const work = names.flatMap(n => PLAN[n] && process.env.HERO ? heroes.map(h => [n, h]) : [[n, n === 'meltworks' ? 'mando' : n === 'pens' || n === 'aboard' || n === 'squad' ? 'jedi' : heroes[k++ % heroes.length]]]);
const pages = {};
async function lane(list){
  for (const [n, h] of list){
    const page = pages[h] || (pages[h] = await open(h));
    const r = n === 'caught' ? await page.evaluate(caught) : n === 'aboard' ? await page.evaluate(aboard) : n === 'squad' ? await page.evaluate(squad) : n === 'dealt' ? await page.evaluate(dealt) : await page.evaluate(run, [n, PLAN[n]]);
    console.log((r.ok ? 'ok   ' : 'FAIL ') + n + ' (' + h + '): ' + r.say); if (!r.ok) failed = true;
  }
}
// two heroes at once, no more: each has a browser page of its own
const by = {}; for (const w of work) (by[w[1]] = by[w[1]] || []).push(w);
const lists = Object.values(by); await Promise.all([0, 1].map(async () => { while (lists.length) await lane(lists.shift()); }));
await browser.close();
if (errors.length){ failed = true; console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'ENDINGS SMOKE FAILED' : 'endings smoke passed');
process.exit(failed ? 1 : 0);
