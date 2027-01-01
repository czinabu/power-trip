// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SITH'S POWERS, FOR TWO (data/force-sides.js) on the BUILT game with the drawing off. The host runs the foes, the guest is the one with the powers:
// his DREAD sends the host's foes running on both screens, his DRAIN hurts them and heals him, his LIGHTNING reaches the host's screen in red.
//   npm run build && npm run smoke:coop-sith
import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9087), errors, missions: ['warcamp'], install: () => {
  const { G, enemies } = GAME;
  window.K = { mine: new Set(), ids: [], of: (i) => C.foe(K.ids[i]),
    only: () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !K.mine.has(e) && e.state !== 'spawn'){ e.dmgRule = null; e.hpFloor = 0; GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } },
    bring: (spots) => { K.mine = new Set(); return spots.map(([x, z]) => { const v = C.P().clone(); v.set(x, 0, z); GAME.spawnEnemy('grunt', v); const e = enemies.at(-1); e.hp = e.maxHp = 900; e.wayLead = false; K.mine.add(e); return e.nid; }); },
    flat: () => { const X = GAME.shared.arenaHalf - 3, Z = (GAME.shared.arenaHalfZ || X) - 3, ok = (x, z) => { const p = GAME.findClearSpawn(x, z, 1); return Math.hypot(p.x - x, p.z - z) < 0.01; }; let best = null;
      for (let x = -X; x <= X; x += 3) for (let z = -Z + 3; z <= Z - 18; z += 3){ let bad = 0; for (let u = -6; u <= 6; u += 2) for (let v = -2; v <= 16; v += 2) if (Math.abs(x + u) > X || !ok(x + u, z + v)) bad++; if (!best || bad < best[2]) best = [x, z, bad]; } return best; },
    sith: () => { Object.assign(G.unlocked, { barrier: false, mend: false, slam: false, judge: false, repulse: false, dread: true, drain: true, lightning: true }); const p = GAME.player; p.force = 100; for (const k in p.cds) p.cds[k] = 0; G.yaw = 0; G.pitch = 0.1; },
    key: (k, d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })) };
} });
let failed = false;
try {
  await pair.start('warcamp', 1, ['jedi', 'jedi']);
  const { host, guest, until } = pair, [X, Z] = await host.evaluate(() => K.flat());
  await host.evaluate(() => { K.host = true; });
  await pair.each(host, `() => { C.put(${X + 6}, ${Z - 2}); K.host && K.only(); }`); await pair.each(guest, `() => { C.put(${X}, ${Z}); K.sith(); }`); await host.waitForTimeout(700);
  const bring = async (spots) => {
    const ids = await host.evaluate((L) => K.bring(L), spots.map(([x, z]) => [X + x, Z + z]));
    for (const p of [host, guest]) await p.evaluate((ids) => { K.ids = ids; }, ids);
    await until(host, () => [...K.mine].every(e => e.state !== 'spawn'), 8, 'their feet on the ground'); await until(guest, () => K.ids.every(id => C.foe(id) && C.foe(id).state !== 'spawn'), 8, 'the guest seeing them on their feet');
    await host.evaluate(() => { for (const e of K.mine) e.way = ''; });   // (the Purge, whose camp this is, never runs)
  };
  await bring([[0, 5]]);
  await guest.evaluate(() => { GAME.player.hp = 30; K.h0 = 30; K.key('x', 1); K.key('x', 0); });
  await until(guest, () => GAME.player.drainT > 0, 2, 'the drain taking hold');
  await until(host, () => [...K.mine].some(e => e.hp < 890), 4, 'the guest\'s drain hurting the host\'s foe'); console.log('✓ drain');
  await guest.evaluate(() => K.key('r', 1));
  await until(guest, () => GAME.player.judgeT > 0 && GAME.player.judgeKind === 'lightning', 2, 'the lightning');
  await until(host, () => GAME.partnerLines().some(l => l.visible && l.material.color.getHex() === 0xff2a3c), 4, 'red lightning on the host\'s screen');
  await guest.evaluate(() => K.key('r', 0)); console.log('✓ lightning');
  await bring([[-2, 4], [2, 4], [0, 6]]);
  await guest.evaluate(() => { K.key('v', 1); K.key('v', 0); });
  await until(host, () => [...K.mine].filter(e => e.routT > GAME.G.gt).length >= 2, 4, 'the host\'s foes running from the guest\'s dread');
  await until(guest, () => K.ids.filter(id => { const e = C.foe(id), p = C.P(); return e && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) > 9; }).length >= 2, 5, 'the guest seeing them run'); console.log('✓ dread');
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP SITH: FAILED' : 'COOP SITH: ok'); process.exit(failed ? 1 : 0);
