#!/usr/bin/env node
// A KILL ENDS ONE FOE, NOT THE GROUP, on the BUILT game stepped by hand: a foe is killed in front of four others, and only
// what the Force threw may touch them. Elites never go off, a body dropped by a burn, an echo or a cut bowls nobody over,
// and THE WRECKERS' TOLL's erupting foes hurt the hero alone. Push, Repulse and the Jump Attack still throw the crowd.
//   npm run build && npm run smoke:no-shockwaves
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const errors = [], browser = await launchSimBrowser(); let rows;
try {
  const page = await steppedPage(browser, 'jedi', errors);
  rows = await page.evaluate(() => {
    const { G, player: h, enemies } = GAME, V = h.group.position.constructor, out = [], F = () => new V(0, 0, 1);
    G.sandboxGod = true;
    const step = (n = 1) => { for (let i = 0; i < n; i++){ h.hp = 999; h.stam = 999; h.force = 999; T.step(1); } };
    const SPOTS = [[0, 1.7], [0, 3.6], [1.2, 4.6], [-1.2, 4.6], [0, 5.6]];
    const crowd = () => {
      GAME.sandboxClear(); G.spawnQueue.length = 0; step(120); G.hitstop = 0; G.slowmo = 1; G.slowmoT = 0; G.yaw = 0; G.pitch = 0.08;
      const L = SPOTS.map(([x, z]) => { GAME.spawnEnemy('grunt', new V(x, 0, z), {}); return enemies.at(-1); });
      for (let i = 0; i < 400 && L.some(e => e.state === 'spawn'); i++) step();
      T.put(0, 0);
      L.forEach((e, i) => { e.maxHp = 60; e.hp = i ? 60 : 1; e.group.position.set(SPOTS[i][0], 0, SPOTS[i][1]); e.state = 'chase'; e.vel.set(0, 0, 0); e.stunT = 9; });
      return L;
    };
    // `from` 2: the blade itself may reach the one right behind, so only the three past it count
    const run = (what, blow, { force, from = 1, set } = {}) => {
      const L = crowd(); if (set) set(L[0]); blow(L[0]); let moved = 0; const rest = L.slice(from), at = rest.map(e => e.group.position.clone());
      for (let i = 0; i < 70; i++){ step(); rest.forEach((e, k) => { moved = Math.max(moved, e.group.position.distanceTo(at[k])); }); }
      out.push({ what, force: !!force, dead: L[0].dead, hurt: rest.filter(e => e.hp < 60).length, felled: rest.filter(e => e.dead).length, moved: +moved.toFixed(2) });
    };
    const hit = (o, k, dir = F(), tick = false) => (e) => GAME.damageEnemy(e, 5, dir, k, false, tick, o);
    run('a saber cut', () => T.press(), { from: 2 });
    G.forceElite = true; const kinds = new Set();
    for (let i = 0; i < 4; i++) run('a saber cut on an elite', () => T.press(), { from: 2, set: (e) => kinds.add(e.elite) });
    G.forceElite = false;
    run('a burn', hit(undefined, 0, null, true));
    run('a blow with no knock', hit(undefined, 0));
    h.boon = { ...(h.boon || {}), echo: true }; run('a cut whose echo kills', hit({ blade: true, shove: 8 }, 6), { set: (e) => { e.hp = 6; } }); h.boon.echo = false;
    G.ngMuts = ['volatile']; run('a foe of THE WRECKERS\' TOLL', hit({ blade: true, shove: 8 }, 6)); G.ngMuts = [];
    run('a Force Push', () => GAME.forcePush(), { force: true });
    G.unlocked.repulse = true; h.cds.repulse = 0; run('a Force Repulse', () => { h.cds.repulse = 0; GAME.forceRepulse(); }, { force: true });
    G.unlocked.jslam = true; run('a Jump Attack', () => { h.cds.jslam = 0; h.cds.slam = 0; GAME.forceSlam(); }, { force: true });
    return { out, kinds: [...kinds], elites: Object.keys(GAME.ELITES), deals: [1, 2, 3].flatMap(t => ['siege', 'gate', 'trial-first', 'spearhead', 'refuge'].flatMap(c => GAME.NGPLUS.chapterMutators(c, t))) };
  });
} finally { await browser.close(); }

let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
for (const r of rows.out) check(r.force ? r.moved > 1 : r.dead && !r.hurt && !r.felled, `${r.what}: ${r.hurt} of the others hurt, ${r.felled} felled, moved ${r.moved} m${r.dead ? '' : ' (the foe it was meant for lives)'}`);
check(!rows.elites.includes('volatile') && !rows.kinds.includes('volatile'), 'elites come as ' + rows.elites.join(' and '));
check(!rows.deals.includes('volatile'), 'no NEW GAME+ chapter is dealt erupting foes');
for (const e of errors) console.log('ERROR ' + e);
console.log('\nNO SHOCKWAVES SMOKE: ' + (bad || errors.length ? 'FAILED' : 'PASSED'));
process.exit(bad || errors.length ? 1 : 0);
