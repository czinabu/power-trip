// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE IRON MAGISTRATE, THE END OF IT: what only his fight has (boss/magistrate-finale.js, boss/magistrate-sky.js), on the BUILT game with
// the drawing off and its clock in the test's hands (tools/boss-page.mjs):
//   turns     the blow that ends a phase puts him on his knee clear of you, and you see it
//   haul      he burns the floor and goes up, and each hero brings him down twice with what they have: the cord, a Pull, a gun
//   cord      it tows you, slips if you only stand there, and pulling back is what counts
//   slam      a Mandalorian who took the slam instead of the grapple has the cord as well, and the slam everywhere else
//   floor     the fires burn, are none of them under anybody as they are lit, and are gone after him
//   dive      he comes down at you: it hurts if you stand there, and a roll goes through it
//   spent     nobody touches him: his fuel runs out, he lies open, and can be finished
//   nofloor   no room to fly: his last charge, as ever
//   room      the story's own throne room, Rook in it: his guard gone, down he comes, the last blow, and the way on is open
//   maps      on every other map: he either flies and can be brought down, or makes his last charge
//   npm run build && npm run smoke:magistrate [turns|haul|cord|slam|floor|dive|spent|nofloor|room|maps]     (maps: only when asked for, or MAPS=1; PART=0 to 3 for a quarter of them)

import { launchSimBrowser } from '../sim-browser.mjs';
import { bossPage, play } from '../boss-page.mjs';

function more(){
  const { G, player } = GAME, UP = ['round', 'climb', 'tell', 'run'];
  Object.assign(T, {
    sky: () => GAME.skyInfo(), flying: () => !!T.sky() && UP.includes(T.sky().at),
    fight(){ GAME.sandboxClear(); T.step(30); T.put(0, 5); const e = GAME.spawnFinale('magistrate', { x: 0, z: -4 }); T.step(60, () => T.face(e)); GAME.finaleMove(null); return e; },
    toEnd(e){ GAME.finaleMove(null, 3); T.step(5); GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; T.until(() => e.fin.sig && e.fin.sig.mv.once, 300); },
    toSky(e){ T.toEnd(e); T.need(T.until(() => T.sky() && T.sky().at === 'round', 400), 'he never went up: ' + (e.fin.sig && e.fin.sig.id)); },
    // the crosshair on him (it is the lens's line, not the hero's)
    // (turned till the lens itself is on him, as a player does: how far it tips for a given pitch is the camera's business)
    aim(e){
      const c = GAME.camera.position, q = e.group.position, d = GAME.camera.getWorldDirection(q.clone()), y = q.y + 1.6, by = Math.atan2(q.x - c.x, q.z - c.z) - Math.atan2(d.x, d.z);
      G.yaw += Math.atan2(Math.sin(by), Math.cos(by)) * 0.6; G.pitch = Math.max(-0.62, Math.min(1.2, G.pitch + (Math.asin(d.y) - Math.atan2(y - c.y, Math.hypot(q.x - c.x, q.z - c.z))) * 0.6));
    },
    throwCord(){ if (G.hero === 'mando') T.key('x', 'KeyX'); else { player.force = 100; T.key('c', 'KeyC'); } },
    back(on){ document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 's', code: 'KeyS', bubbles: true })); },
    // brings him down once, with whatever this hero has. → s it took
    bring(e){
      const n0 = T.sky().n; let n = 0, was = false;
      while (T.sky() && T.sky().n === n0 && T.sky().at !== 'spent' && n < 60 * 30){
        T.aim(e); const o = T.sky();
        if (G.hero === 'trooper'){ if (n % 40 === 0) T.down(); if (n % 40 === 24) T.up(); if (n % 240 === 200) T.put(T.P().x > 0 ? -4 : 4, T.P().z); }
        else { if (o.cord == null && n % 12 === 0) T.throwCord(); const on = o.cord != null && o.cord >= 0; if (on !== was) T.back(was = on); }
        T.step(1); n++;
      }
      T.back(false); T.up(); T.need(T.sky() && T.sky().n > n0, 'he was still up after ' + (n / 60).toFixed(0) + ' s: ' + JSON.stringify([T.sky() && T.sky().at, T.sky() && T.sky().p, player.hp, player.downed, player.weapon, player.heat, player.overheat, G.pitch, T.P(), GAME.camera.position, e.group.position])); return n / 60;
    },
    knees(e){ T.need(T.until(() => T.stage() === 'wait', 600), 'he never went to his knees: ' + JSON.stringify([e.state, e.hp, T.sky() && T.sky().at, e.fin.sig && e.fin.sig.id])); T.need(e.beaten && !e.dead && !(e.flipY > 0.05), 'he is not beaten'); },
    both(e){ const a = T.bring(e); T.need(T.until(() => T.flying(), 500), 'he never went up again'); const b = T.bring(e); T.knees(e); return a.toFixed(1) + ' s, then ' + b.toFixed(1) + ' s'; },
    clean(){ let n = 0; GAME.gfx.scene.traverseVisible(o => { if (o.isInstancedMesh && o.geometry.type === 'ConeGeometry' && o.count % 7 === 0 && o.renderOrder === 3) n++; }); return !n && !GAME.shared.cordAt && !player.leash; },
  });
}

const CASES = {
  turns(){
    const e = T.fight(), near = [];
    for (const p of [2, 3]){
      T.by(e, 1.6); T.face(e); GAME.finaleMove(null); e.hp = Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2]);
      T.need(T.until(() => e.fin.sig && e.fin.sig.id === 'beat', 60), 'no turn into phase ' + p); let d = 99, seen = false;
      T.until(() => e.fin.phase === p, 400, () => { T.face(e); if (GAME.killcam.KC.w){ seen = true; d = Math.min(d, T.dist(e.group.position)); } });
      T.need(e.fin.phase === p, 'phase ' + p + ' never came'); if (seen) near.push(d.toFixed(1)); T.step(80);
    }
    T.need(near.length === 2 && near.every(d => d > 3.9), 'the shots had them ' + near.join(' and ') + ' m apart'); return 'shown at ' + near.join(' and ') + ' m';
  },
  haul(){
    const e = T.fight(); T.toSky(e); const o = T.sky(), hp = e.hp; T.need(o.fires.length >= 6, 'only ' + o.fires.length + ' fires'); T.need(T.live().includes(e) && e.flipY > 2, 'he is not in the air');
    T.step(30); for (let i = 0; i < 3; i++) T.hit(e, 400); T.need(e.hp >= hp - 1, 'a blow up there took ' + (hp - e.hp) + ' off his bar'); T.need(T.sky().p > 0 && T.sky().p < 0.5, 'and gave ' + T.sky().p);
    T.bring(e); T.need(T.until(() => T.sky().at === 'down', 60) && e.hp < hp, 'his bar did not fall with him'); T.need(e.openUntil > GAME.G.gt + 2, 'he does not lie open'); T.need(T.sky().fires.every(f => Math.hypot(f.x - e.group.position.x, f.z - e.group.position.z) > 2.4), 'he came down in a fire');
    T.need(T.until(() => T.flying(), 500), 'he never went up again'); const s = T.bring(e); T.knees(e); T.step(200); T.need(!T.sky() && T.clean(), 'something of it is left'); return 'the second in ' + s.toFixed(1) + ' s';
  },
  cord(){
    const e = T.fight(); T.toSky(e); T.step(30, () => T.aim(e)); T.throwCord(); T.need(T.until(() => T.sky().cord > 0, 60, () => T.aim(e)), 'it never caught him'); const p0 = { x: T.P().x, z: T.P().z }, d0 = T.dist(e.group.position);
    T.step(60, () => T.aim(e)); const moved = Math.hypot(T.P().x - p0.x, T.P().z - p0.z); T.need(d0 < 4 || moved > 0.8, 'it does not tow them: ' + moved.toFixed(2) + ' m'); T.need(T.sky().p < 0.05 && T.sky().on.length === 1, 'standing there gave ' + T.sky().p);
    T.need(T.until(() => T.sky().cord == null, 400, () => T.aim(e)), 'it never slips'); T.need(T.flying() && !T.sky().on.length, 'he is held by nothing'); T.step(80); return moved.toFixed(1) + ' m towed in a second';
  },
  slam(){
    const { G } = GAME, had = [G.unlocked.slam, G.unlocked.grapple]; G.unlocked.slam = true; G.unlocked.grapple = false;
    const e = T.fight(); T.toSky(e); T.step(30, () => T.aim(e)); T.throwCord(); T.need(T.until(() => T.sky().cord != null, 10), 'X threw no cord'); T.both(e); [G.unlocked.slam, G.unlocked.grapple] = had;
  },
  floor(){
    const { player } = GAME, e = T.fight(); T.toEnd(e); const f = T.sky().fires; T.need(f.every(q => T.dist(q) > 4), 'one of them is under the hero'); T.until(() => T.sky().at === 'round', 400);
    T.tough = false; player.hp = 100; T.put(f[0].x, f[0].z); T.step(60); const cost = 100 - player.hp; T.need(cost > 6 && cost < 45, 'a second in it cost ' + cost.toFixed(0)); T.tough = true; player.hp = 100; T.put(0, 5); return cost.toFixed(0) + ' health for a second in it';
  },
  dive(){
    const { player } = GAME, e = T.fight(); T.toSky(e); T.tough = false; const cost = [];
    for (const roll of [false, true]){
      let from = 0; T.need(T.until(() => T.sky() && T.sky().at === 'run', 60 * 14, () => { player.hp = 100; T.put(0, 5); T.face(e); }), 'he never dives'); from = player.hp = 100; let went = false, low = 100;
      T.until(() => T.sky().at !== 'run', 200, () => { const d = T.dist(e.group.position); if (roll && !went && d < 4){ went = true; T.key('Shift', 'ShiftLeft'); } low = Math.min(low, player.hp); }); cost.push(from - low); T.step(60);
    }
    T.need(cost[0] > 10 && cost[0] < 50, 'it did ' + cost[0].toFixed(0)); T.need(cost[1] < 8, 'a roll through it still cost ' + cost[1].toFixed(0)); return cost.map(c => c.toFixed(0)).join(' standing, ') + ' rolling';
  },
  spent(){
    const { G } = GAME, e = T.fight(); T.toSky(e); T.need(T.until(() => T.sky() && T.sky().at === 'spent', 60 * 50), 'he stays up for good'); T.step(60); T.need(e.openUntil > G.gt + 2 && !(e.flipY > 0.05), 'he does not lie open on the floor');
    T.need(T.until(() => !e.fin.sig, 500), 'he never got up'); T.need(!T.sky() && T.clean(), 'something of it is left'); T.need(!e.fin.over && e.fin.used.burnSky, 'it is not spent');
    GAME.finaleMove(null); T.need(T.until(() => e.fin.over, 1200, (i) => { if (i % 10 === 0) T.hit(e, 200); }), 'he cannot be finished: ' + [e.hp, e.hpFloor, e.state, e.fin.sig && e.fin.sig.id]);
  },
  nofloor(){
    const e = T.fight(); GAME.finaleMove(null, 3); const half = GAME.shared.arenaHalf, halfZ = GAME.shared.arenaHalfZ; GAME.shared.arenaHalf = 9; GAME.shared.arenaHalfZ = 9;
    T.step(5); GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; T.until(() => e.fin.sig && e.fin.sig.mv.once, 300);
    T.need(!T.sky() && e.fin.sig && e.fin.sig.id === 'lastCharge', 'he made ' + (e.fin.sig && e.fin.sig.id)); GAME.shared.arenaHalf = half; GAME.shared.arenaHalfZ = halfZ;
    T.until(() => !e.fin.sig, 900); T.need(!e.fin.over, 'it ended him'); e.hp = 1; T.knees(e);
  },
  room(){
    const { G } = GAME, e = T.throne(); T.need(e.fin.id === 'magistrate', 'it is not the Magistrate in his room'); for (let i = 0; i < 3; i++) GAME.spawnEnemy('blaster', { x: 6 + i, y: 0, z: 4 }); T.step(20);
    T.toSky(e); T.need(T.live().every(x => x === e), 'his guard still stand: ' + T.live().map(x => x.type)); const s = T.both(e); T.need(T.live().every(x => x === e), 'more of them came');
    T.until(() => GAME.lastBlowState().armed, 200); GAME.lastBlow('strike'); T.need(T.until(() => e.dead || G.mode !== 'play' || GAME.shared.levelPhase !== 'boss', 1500, T.pops), 'he never fell'); T.step(200, T.pops); T.need(T.clean(), 'something of it is left'); return s;
  },
  maps(i, of){
    const L = GAME.mapLevels(), names = Object.keys(L).filter((k, n) => n % of === i && !['room', 'citadel'].includes(k)), none = [], got = []; let e;
    for (const k of names){
      GAME.sandboxClear(); GAME.buildArena(L[k]); T.step(5); const at = GAME.findClearSpawn(0, 6, 1.5); T.put(at.x, at.z); T.step(20);
      const a = GAME.findClearSpawn(at.x, at.z - 7, 1.5); e = GAME.spawnFinale('magistrate', { x: a.x, z: a.z }); T.step(30); T.toEnd(e); const o = T.sky();
      if (!o){ T.need(e.fin.sig && e.fin.sig.id === 'lastCharge', k + ': he made ' + (e.fin.sig && e.fin.sig.id)); none.push(k); continue; }
      try { T.need(T.until(() => T.sky().at === 'round', 400), 'he never went up'); T.both(e); } catch(err){ throw new Error(k + ': ' + err.message + ' ' + JSON.stringify([T.P(), e.group.position])); } got.push(k);
    }
    return got.length + ' in the air' + (none.length ? ', his last charge on ' + none.join(' ') : '');
  },
};
const WHAT = { turns: 'he is shown clear of you as each phase ends', haul: 'he burns the floor, and is brought down twice', cord: 'it tows, it slips, and only pulling back counts', slam: 'X is the cord for whoever took the slam', floor: 'the fires', dive: 'his dive hurts, and a roll goes through it',
  spent: 'left to it his fuel runs out, and the fight goes on', nofloor: 'with no room to fly he makes his last charge', room: 'the story\'s own throne room', maps: 'the other maps' };
const HERO = process.env.HERO, all = [];
for (const k of Object.keys(WHAT)){
  if (k === 'maps'){ for (let i = 0; i < 4; i++) if (!process.env.PART || +process.env.PART === i) all.push([k, HERO || 'mando', i, 4]); }
  else if (k === 'haul') for (const h of HERO ? [HERO] : ['jedi', 'mando', 'trooper']) all.push([k, h]);
  else all.push([k, HERO || 'mando']);
}
const only = process.argv.slice(2).filter(k => WHAT[k]), queue = all.filter(([k]) => only.length ? only.includes(k) : k !== 'maps' || process.env.MAPS), browser = await launchSimBrowser();
let failed = false;
const run = async ([name, hero, ...args]) => {
  const errs = [], page = await bossPage(browser, hero, errs), what = hero + ' ' + name + ': ' + WHAT[name];
  try {
    await page.evaluate(more);
    const r = await play(page, CASES[name], ...args);
    if (errs.length) throw new Error('errors: ' + [...new Set(errs)].slice(0, 4).join(' | '));
    console.log('ok   ' + what + (r ? ' (' + r + ')' : ''));
  } catch(e){ failed = true; console.log('FAIL ' + what + '\n     ' + String(e.message).split('\n')[0] + (errs.length ? '\n     ' + [...new Set(errs)].slice(0, 3).join(' | ').slice(0, 900) : '')); }
  await page.close();
};
// (a few at a time: each is a whole game)
await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
await browser.close();
if (failed){ console.log('\nMAGISTRATE SMOKE: FAILED'); process.exit(1); }
console.log('\nMAGISTRATE SMOKE: PASSED');
