// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH KHAREL, THE END OF IT: what only his fight has (boss/kharel-finale.js, boss/kharel-gate.js), on the BUILT game with the drawing
// off and its clock in the test's hands (tools/boss-page.mjs):
//   turns     the blow that ends a phase puts him on his knee clear of you, and you see it
//   tear      in the sandbox he tears a gate open. It drags you, and each hero breaks his three chains with what they fight with: his bar
//             falls a step for each, and with the last he is on his knees before it
//   push      a Force Push breaks a chain too, and so does a rocket or a charge
//   blows     blows on him instead don't end it, however hard
//   spent     nobody touches the chains: he can't hold it open, lies open himself, and can be finished
//   mouth     dragged into it, it burns and throws you back out
//   nofloor   nowhere to open it: his last stand, as ever
//   room      the story's own room: the great ring, his Choir gone, the last blow and the gate takes him. Nothing of it is left behind
//   raid      the raid on him ends the same way
//   maps      on every other map: he either opens it with all three chains somewhere you can walk to, or makes his last stand
//   npm run build && npm run smoke:kharel [turns|tear|push|blows|spent|mouth|nofloor|room|raid|maps]     (maps: only when asked for, or MAPS=1)

import { launchSimBrowser } from '../sim-browser.mjs';
import { bossPage, play } from '../boss-page.mjs';

function more(){
  const { G, player } = GAME;
  Object.assign(T, {
    gate: () => GAME.gateInfo(), left: () => { const o = T.gate(); return o ? o.chains.filter(c => !c.gone) : []; }, 
    // (a gunner puts the crosshair on it, which is the lens's line and not the hero's)
    look(q){ const p = G.hero === 'jedi' ? T.P() : GAME.camera.position; G.yaw = Math.atan2(q.x - p.x, q.z - p.z); G.pitch = G.hero === 'jedi' ? 0 : 0.05; },
    fight(){ GAME.sandboxClear(); T.step(30); T.put(0, 5); const e = GAME.spawnFinale('kharel', { x: 0, z: -4 }); T.step(60, () => T.face(e)); GAME.finaleMove(null); return e; },
    toGate(e){ GAME.finaleMove(null, 3); T.step(5); GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; T.until(() => e.fin.sig && e.fin.sig.mv.once, 300); },
    toPull(e){ T.toGate(e); T.need(T.until(() => T.gate() && T.gate().at === 'pull', 400), 'he never opened it: ' + (e.fin.sig && e.fin.sig.id)); },
    // the nearest chain, with whatever this hero has in hand: up to it, or from across the floor. → s it took
    cut(until = () => false){
      let n = 0, hp = 9, still = 0, close = -1; const far = G.hero === 'jedi' ? 2 : G.hero === 'mando' ? 4 : 7;
      while (T.gate() && T.gate().at === 'pull' && T.left().length && n < 60 * 30 && !until()){
        const q = T.left().sort((a, b) => T.dist(a) - T.dist(b))[0], near = close === T.left().length ? 2 : far;   // (nothing for a while: there is something in the way, so in close)
        if (T.dist(q) > near) T.walk(q.x, q.z, 6.5, near * 0.9);
        const now = T.left().reduce((t, c) => t + c.hp, 0); still = now < hp ? 0 : still + 1; hp = now; if (still > 90) close = T.left().length;
        T.look(q); if (n % 24 === 0) T.down(); if (n % 24 === 12) T.up(); T.step(1); n++;
      }
      T.up(); return n / 60;
    },
    knees(e){ T.need(T.until(() => T.stage() === 'wait', 600), 'he never went to his knees: ' + JSON.stringify([e.state, e.hp, T.gate() && T.gate().at, e.fin.sig && e.fin.sig.id])); T.need(e.beaten && !e.dead, 'he is not beaten'); },
    // the gate's own art still in the scene
    art(){ let n = 0; GAME.gfx.scene.traverseVisible(o => { if (o.isInstancedMesh && o.geometry.type === 'DodecahedronGeometry' && o.count === 34) n++; }); return n; },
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
  tear(){
    const e = T.fight(); T.toPull(e); const o = T.gate(), hp = [e.hp]; T.need(o.chains.length === 3 && !o.room, 'three chains');
    const d0 = Math.hypot(o.gx - T.P().x, o.gz - T.P().z); T.step(60); const d1 = Math.hypot(o.gx - T.P().x, o.gz - T.P().z); T.need(d0 - d1 > 0.6, 'it does not drag: ' + (d0 - d1).toFixed(2) + ' m in a second');
    let n = 3; const s = T.cut(() => { const l = T.left().length; if (l < n){ n = l; T.step(1); hp.push(e.hp); } return false; });
    T.need(T.until(() => T.gate().at !== 'pull', 30), 'after ' + s.toFixed(1) + ' s there were ' + T.left().length + ' left: ' + JSON.stringify(T.left()));
    T.need(T.gate().at === 'taken' && hp.length >= 3 && hp.every((h, i) => !i || h < hp[i - 1]), 'his bar went ' + hp.join(' ')); T.knees(e);
    T.need(T.gate() && T.gate().at === 'hung' && T.gate().dist - T.gate().s < 4, 'he is not at the mouth of it'); return s.toFixed(1) + ' s for the three';
  },
  push(){
    const { G } = GAME, e = T.fight(); T.toPull(e); let q = T.left()[0];
    T.put(q.x + 2, q.z); T.look(q);
    if (G.hero === 'jedi'){ GAME.player.force = 100; T.key('f', 'KeyF'); T.step(40); T.need(T.gate().chains[0].hp < 0.7, 'a push left it at ' + T.gate().chains[0].hp); }
    else { GAME.shared.blasted({ x: q.x, y: 0, z: q.z }, 3); T.step(3); T.need(T.gate().chains[0].hp < 0.7 && T.gate().chains[1].hp === 1, 'a blast left it at ' + T.gate().chains.map(c => c.hp)); }
  },
  blows(){
    const e = T.fight(); T.toPull(e); for (let i = 0; i < 20; i++){ T.hit(e, 400); T.step(6); }
    T.need(!e.fin.over && T.gate().at === 'pull' && e.hp > 60, 'blows on him left ' + e.hp + ', ' + (T.gate() && T.gate().at)); T.cut(); T.knees(e);
  },
  spent(){
    const { G, player } = GAME, e = T.fight(); T.toPull(e); T.tough = false; player.hp = 100; let low = 0;
    T.need(T.until(() => T.gate() && T.gate().at === 'spent', 60 * 40, () => { low += Math.max(0, 100 - player.hp); player.hp = 100; T.walk(...(() => { const o = T.gate(); return [o.x - o.ux * 3, o.z - o.uz * 3]; })(), 6.5); }), 'he held it open for good'); T.tough = true;
    T.need(low > 20 && low < 400, 'it cost ' + low.toFixed(0) + ' health'); T.need(e.openUntil > G.gt + 2, 'he does not lie open');
    T.need(T.until(() => !e.fin.sig, 400), 'he never got up'); T.need(!T.gate() && !T.art() && !GAME.shared.blasted, 'something of it is left'); T.need(!e.fin.over && e.fin.used.openGate, 'it is not spent');
    GAME.finaleMove(null); T.need(T.until(() => e.fin.over, 900, (i) => { if (i % 10 === 0) T.hit(e, 200); }), 'he cannot be finished: ' + [e.hp, e.hpFloor, e.state, e.fin.sig && e.fin.sig.id]); return low.toFixed(0) + ' health lost standing in it';
  },
  mouth(){
    const { player } = GAME, e = T.fight(); T.toPull(e); T.step(60); const o = T.gate(); T.tough = false; player.hp = 100; T.put(o.gx - o.ux * 1.5, o.gz - o.uz * 1.5);
    T.step(4); T.need(player.hp < 100 && player.hp > 50, 'it did ' + (100 - player.hp)); T.tough = true; T.step(50); const d = Math.hypot(T.P().x - o.gx, T.P().z - o.gz); T.need(d > 4, 'it left them ' + d.toFixed(1) + ' m from it');
  },
  nofloor(){
    const e = T.fight(); GAME.finaleMove(null, 3); const half = GAME.shared.arenaHalf, halfZ = GAME.shared.arenaHalfZ; GAME.shared.arenaHalf = 6; GAME.shared.arenaHalfZ = 6;
    T.step(5); GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; T.until(() => e.fin.sig && e.fin.sig.mv.once, 300);
    T.need(!T.gate() && e.fin.sig && e.fin.sig.id === 'lastStand', 'he made ' + (e.fin.sig && e.fin.sig.id)); GAME.shared.arenaHalf = half; GAME.shared.arenaHalfZ = halfZ;
    T.until(() => !e.fin.sig, 900); T.need(!e.fin.over, 'it ended him'); e.hp = 1; T.knees(e);
  },
  room(){
    const { G } = GAME; GAME.startMission('gate-heart', GAME.missionById('gate-heart').objectives.findIndex(o => o.finale)); G.mode = 'play'; const e = T.toBoss();
    T.need(e.fin.id === 'kharel' && GAME.shared.gateWards.length === 3, 'it is not Kharel in his room'); for (let i = 0; i < 3; i++) GAME.spawnEnemy('blaster', { x: 6 + i, y: 0, z: 4 }); T.step(20);
    T.toPull(e); const o = T.gate(); T.need(o.room, 'he did not use the ring'); T.step(90); T.need(T.live().every(x => x === e), 'his Choir still stand: ' + T.live().map(x => x.type));
    const s = T.cut(); T.knees(e); T.need(T.live().every(x => x === e), 'more of them came');
    T.until(() => GAME.lastBlowState().armed, 200); GAME.lastBlow('strike'); let had = false; T.need(T.until(() => G.mode === 'victory' || e.dead, 1500, () => { const g = T.gate(); if (g && g.has) had = true; T.pops(); }), 'he never fell'); T.need(had, 'the gate never took him');
    T.until(() => G.mode === 'victory', 2400, T.pops); T.need(G.mode === 'victory', 'the mission was never won'); T.need(!T.art(), 'the gate is still there'); return s.toFixed(1) + ' s for the three';
  },
  raid(){
    const { G } = GAME, id = GAME.raids.raidIdFor('kharel'); GAME.startMission(id, GAME.missionById(id).objectives.findIndex(o => o.finale)); G.mode = 'play'; const e = T.toBoss(); T.need(e.fin.raid, 'it is not the raid');
    T.toPull(e); T.step(60); T.need(T.live().every(x => x === e), 'his Choir still stand'); const s = T.cut(); T.knees(e); T.until(() => GAME.lastBlowState().armed, 200); GAME.lastBlow('strike');
    T.need(T.until(() => G.mode === 'victory', 3000, T.pops), 'the raid was never won'); return s.toFixed(1) + ' s for the three';
  },
  maps(i, of){
    const L = GAME.mapLevels(), names = Object.keys(L).filter((k, n) => n % of === i && !['room', 'sithGate'].includes(k)), none = [], got = []; let e;
    for (const k of names){
      GAME.sandboxClear(); GAME.buildArena(L[k]); T.step(5); const at = GAME.findClearSpawn(0, 6, 1.5); T.put(at.x, at.z); T.step(20);
      const a = GAME.findClearSpawn(at.x, at.z - 7, 1.5); e = GAME.spawnFinale('kharel', { x: a.x, z: a.z }); T.step(30); T.toGate(e); const o = T.gate();
      if (!o){ T.need(e.fin.sig && e.fin.sig.id === 'lastStand', k + ': he made ' + (e.fin.sig && e.fin.sig.id)); none.push(k); continue; }
      T.need(T.until(() => T.gate().at === 'pull', 400), k + ': it never opened'); const s = T.cut(); T.need(T.gate() && T.gate().at !== 'pull', k + ': ' + T.left().length + ' chains left after ' + s.toFixed(0) + ' s: ' + JSON.stringify([T.P(), T.left()])); got.push(k); T.knees(e);
    }
    return got.length + ' with the gate' + (none.length ? ', his last stand on ' + none.join(' ') : '');
  },
};
const WHAT = { turns: 'he is shown clear of you as each phase ends', tear: 'it drags, and three broken chains bring him to his knees', push: 'a push, or a blast, breaks a chain too', blows: 'blows on him don\'t end it',
  spent: 'left to it he runs dry, and the fight goes on', mouth: 'its mouth burns and throws you out', nofloor: 'with no floor for it he makes his last stand', room: 'the story\'s own room, and the gate takes him', raid: 'the raid ends in it too', maps: 'the other maps' };
const HERO = process.env.HERO, all = [];
for (const k of Object.keys(WHAT)){
  if (k === 'maps') for (let i = 0; i < 4; i++) all.push([k, HERO || 'jedi', i, 4]);
  else if (k === 'tear' || k === 'push') for (const h of HERO ? [HERO] : ['jedi', 'mando', 'trooper']) all.push([k, h]);
  else all.push([k, HERO || 'jedi']);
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
if (failed){ console.log('\nKHAREL SMOKE: FAILED'); process.exit(1); }
console.log('\nKHAREL SMOKE: PASSED');
