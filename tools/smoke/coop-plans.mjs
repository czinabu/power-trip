// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GROUP PLANS FOR TWO: a group of the Empire's that has a guest to itself (enemies/plans.js, tools/smoke/plans.mjs) plans against
// the guest, the guest reads the shout and sees it carried out on their own screen, and what the guest does to it counts.
//   npm run build && npm run smoke:coop-plans

import { coopPair, need } from '../coop-pair.mjs';

const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9063), errors, install: () => {
  const { G, enemies } = GAME; C.ids = []; C.all = () => C.ids.map(C.foe).filter(e => e && !e.dead);
  C.said = new Set(); setInterval(() => { for (const b of document.querySelectorAll('.bark .bk-say')) C.said.add(b.textContent); }, 40);
  C.only = () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !C.ids.includes(e.nid) && e.state !== 'spawn'){ e.wayLast = true; if (e.t.officer) e.t = { ...e.t, officer: false }; GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } };
  C.bring = (kinds, spots, x, z) => { const L = kinds.map((k, i) => { GAME.spawnEnemy(k, C.P().clone().set(x + spots[i][0], 0, z + spots[i][1]), { plain: true }); const e = enemies.at(-1); e.hp = e.maxHp = 400; return e; }); C.mine = L; };
} });
const { until, each } = pair; let ok = true, say = [];
try {
  await pair.start('refuge', 0, ['jedi', 'jedi']); const { host, guest } = pair;
  const spot = await host.evaluate(() => { const X = GAME.shared.arenaHalf - 4, Z = (GAME.shared.arenaHalfZ || GAME.shared.arenaHalf) - 4; let b = null; for (let x = -X; x <= X; x += 3) for (let z = -Z; z <= Z; z += 3){ let bad = 0; for (let u = -9; u <= 9; u += 3) for (let v = -9; v <= 12; v += 3){ const p = GAME.findClearSpawn(x + u, z + v, 0.8); if (Math.hypot(p.x - x - u, p.z - z - v) > 0.01 || Math.abs(x + u) > X || Math.abs(z + v) > Z) bad++; } if (!b || bad < b.bad) b = { x, z, bad }; }
    let f = null; for (let x = -X; x <= X; x += 3) for (let z = -Z; z <= Z; z += 3){ const d = Math.hypot(x - b.x, z - b.z); if (!f || d > f.d) f = { x, z, d }; } return { ...b, hx: f.x, hz: f.z }; });
  await each(host, `() => { C.only(); GAME.G.diff = 'knight'; GAME.G.waveTotal = 9; C.put(${spot.hx}, ${spot.hz}); }`); await each(guest, `() => C.put(${spot.x}, ${spot.z})`);
  const go = async (kinds, spots, id, words, part) => {
    await host.evaluate(([k, s, x, z]) => { C.ids = []; C.only(); C.bring(k, s, x, z); C.ids = C.mine.map(e => e.nid); }, [kinds, spots, spot.x, spot.z]);
    await until(host, () => C.mine.every(e => e.nid != null && e.state !== 'spawn'), 6, 'them on their feet'); const ids = await host.evaluate(() => C.ids = C.mine.map(e => e.nid)); await guest.evaluate((ids) => { C.ids = ids; C.said.clear(); GAME.G.seenTypes = {}; }, ids);
    await until(guest, `C.said.has('${words}')`, 45, 'the guest reading "' + words + '"'); await until(host, `C.mine.some(e => e.groupPart && e.groupPart.role === '${part}')`, 4, 'it being carried out, for ' + id); say.push(id + ' read by the guest');
  };
  await go(['blaster', 'blaster', 'grunt', 'grunt'], [[-3, 9], [3, 9], [-2, 6], [2, 6]], 'pin', 'PIN THEM DOWN!', 'gun');
  const g = await until(guest, () => { const e = C.all().find(e => e.pl === 'k' && e.kneelOne > 0.8); return e && e.nid; }, 6, 'a gunner kneeling on the guest\'s screen');
  await guest.evaluate((id) => C.hit(C.foe(id), 9999), g); await until(host, () => !C.mine.some(e => e.groupPart && e.groupPart.role === 'gun'), 4, 'the guest breaking it'); need(await host.evaluate(() => C.mine.some(e => !e.dead && e.openUntil > GAME.G.gt - 1)), 'nobody stands open for the guest'); say.push('broken by the guest');
  await until(guest, () => C.said.has('BACK! REGROUP!'), 6, 'the guest reading the order to fall back');
  await go(['brute', 'grunt', 'grunt', 'blaster'], [[0, 9], [-3, 11], [3, 11], [0, 12]], 'wedge', 'STAY BEHIND HIM!', 'behind');
} catch(e){ ok = false; say.push((e.message || String(e)).slice(0, 900)); }
if (errors.length){ ok = false; say.push([...new Set(errors)].slice(0, 2).join(' | ').slice(0, 800)); }
console.log((ok ? 'ok   ' : 'FAIL ') + say.join(' · ')); await pair.close(); process.exit(ok ? 0 : 1);
