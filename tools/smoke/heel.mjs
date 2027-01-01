// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CHILD STAYS BEHIND YOU (game/heel.js): the last child out of the pens, walked through a fight on the BUILT game, frames
// stepped by hand. The hero fights, strafes round and backs off; she has to be out of the blades nearly all of it.
//   duel    one foe in front of you, you circle it and give ground     crowd    five of them, from two sides
//   wall    your back to the prison wall: she still finds a place       calm     nobody left: at your heels again, and solid
//   npm run build && npm run smoke:heel      (GAME_DIST=/path/index.html plays another build)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const errors = [], browser = await launchSimBrowser();
let failed = false;
for (const hero of (process.env.HERO || 'jedi,mando').split(',')){
  const page = await steppedPage(browser, hero, errors);
  const out = await page.evaluate(() => {
    const { G, player, enemies } = GAME, E = GAME.endings(), rows = [];
    if (!T.start('pens', 3)) return [{ n: 'start', ok: false, say: 'it did not start' }];
    const at = T.M().o.prize.at; T.clear(); T.put(at[0] + 1, at[1] + 1);
    if (!T.until(() => E.taken, 900, () => T.clear())) return [{ n: 'start', ok: false, say: 'she was never taken' }];
    const kid = E.prize.m.position, wrap = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    const fight = (n, x, z, foes, move, most) => {
      T.clear(); G.spawnQueue.length = 0; T.put(x, z); T.step(150, () => { T.clear(); T.put(x, z); });
      for (const [fx, fz] of foes){ const e = GAME.spawnEnemy('grunt', T.P().clone().set(x + fx, 0, z + fz)); }
      T.step(40, () => { T.put(x, z); });
      let all = 0, front = 0, near = 0, through = 0, jump = 0, px = kid.x, pz = kid.z, gt = G.gt;
      T.step(600, (i) => {
        T.M().s.t = Math.min(T.M().s.t, 5);   // (neither the ship nor the jailer yet)
        for (const e of enemies) if (!e.dead) e.hp = e.maxHp || e.hp;
        move(i); const p = T.P(), L = T.live().filter(e => e.state !== 'spawn').sort((a, b) => a.group.position.distanceTo(p) - b.group.position.distanceTo(p));
        const f = L[0]; if (!f || f.group.position.distanceTo(p) > 6 || i < 60){ px = kid.x; pz = kid.z; gt = G.gt; return; }
        all++; const q = f.group.position, d = Math.hypot(kid.x - p.x, kid.z - p.z);
        if (wrap(Math.atan2(kid.x - p.x, kid.z - p.z) - Math.atan2(q.x - p.x, q.z - p.z)) < 1.05) front++;
        if (L.some(e => Math.hypot(e.group.position.x - kid.x, e.group.position.z - kid.z) < 1.1)) near++;
        if (d < 0.7) through++; jump = Math.max(jump, Math.hypot(kid.x - px, kid.z - pz) / Math.max(0.016, G.gt - gt)); px = kid.x; pz = kid.z; gt = G.gt;
      });
      const pc = (k) => Math.round(100 * k / Math.max(1, all));
      rows.push({ n, ok: all > 100 && pc(front) <= most && pc(near) <= most && pc(through) <= 2 && jump < 25, say: 'of ' + all + ' frames, on the foe\'s side ' + pc(front) + '%, a foe on top of her ' + pc(near) + '%, in the hero ' + pc(through) + '%, at most ' + jump.toFixed(0) + ' m/s' });
    };
    // round the nearest foe, in and out, turned to face it
    const circle = (i) => { const p = T.P(), f = T.live().sort((a, b) => a.group.position.distanceTo(p) - b.group.position.distanceTo(p))[0]; if (!f) return;
      const q = f.group.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, s = Math.sin(i / 90) > 0 ? 1 : -1, w = (d - 2.2 - 1.2 * Math.sin(i / 40)) * 2;
      p.x += (dz / d * 3.4 * s + dx / d * w) / 60; p.z += (-dx / d * 3.4 * s + dz / d * w) / 60; player.faceYaw = Math.atan2(dx, dz); if (i % 50 < 2) T.press(1); };
    fight('duel', 0, 6, [[0, 3]], circle, 14);
    fight('crowd', 0, 6, [[0, 3], [2, 3], [-2, 4], [5, 0], [6, 1]], circle, 15);
    fight('wall', 12, -11.5, [[0, 3.5], [1.5, 4]], () => { const p = T.P(); p.x = 12; p.z = -11.5; player.faceYaw = 0; T.live().forEach((e, k) => { const q = e.group.position; if (Math.hypot(q.x - p.x, q.z - p.z) > 5) q.set(p.x + k * 1.5, q.y, p.z + 3.5); }); }, 15);
    T.clear(); T.step(200, () => { T.clear(); }); let d = 0;
    T.step(90, () => { T.clear(); T.P().x += 0.05; }); T.step(30, () => T.clear()); d = Math.hypot(kid.x - T.P().x, kid.z - T.P().z);
    rows.push({ n: 'calm', ok: d < 1.8 && !E.prize.m.userData.ghost, say: d.toFixed(2) + ' m from you' });
    return rows;
  });
  for (const r of out){ console.log((r.ok ? 'ok   ' : 'FAIL ') + hero + ' · ' + r.n + ': ' + r.say); if (!r.ok) failed = true; }
  await page.close();
}
await browser.close();
if (errors.length){ failed = true; console.log('errors:\n' + [...new Set(errors)].slice(0, 5).join('\n')); }
console.log(failed ? 'HEEL SMOKE FAILED' : 'heel smoke passed');
process.exit(failed ? 1 : 0);
