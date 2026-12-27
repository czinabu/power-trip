// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// COOL WITHOUT TRYING, FOR TWO (game/aura.js) on the BUILT game with the drawing off: a squad gives ground to either of you, and is
// seen to on both screens; the last of a fight stands for whoever killed him, host (a Jedi) or guest (a Mandalorian), and falls when that
// one turns away, or lowers the gun.   GUEST=trooper: the guest is the trooper (a charge over the shoulder, and they give up to him).
//   npm run build && npm run smoke:coop-aura

import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9083), errors, missions: ['warcamp'], install: () => {
  const { G, enemies } = GAME, off = (e) => { e.wayLast = true; e.wayLead = false; e.dmgRule = null; e.hpFloor = 0; if (e.t.officer) e.t = { ...e.t, officer: false }; };
  window.K = { A: GAME.aura, S: () => GAME.aura.state().still, mine: new Set(), ids: [], of: (i) => C.foe(K.ids[i]),
    turn: (e, away) => { const p = e.group.position, q = C.P(); G.yaw = Math.atan2(p.x - q.x, p.z - q.z) + (away ? Math.PI : 0); GAME.player.group.rotation.y = G.yaw; },
    // (the host) only these are on the field, plain rank and file
    only: () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !K.mine.has(e) && e.state !== 'spawn'){ off(e); GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } },
    bring: (spots) => { K.mine = new Set(); return spots.map(([x, z]) => { const v = C.P().clone(); v.set(x, 0, z); GAME.spawnEnemy('grunt', v); const e = enemies.at(-1); e.way = ''; e.wayLead = false; K.mine.add(e); return e.nid; }); },
    up: () => [...K.mine].every(e => e.dead || e.state !== 'spawn'),
    flat: () => { const X = GAME.shared.arenaHalf - 3, Z = (GAME.shared.arenaHalfZ || X) - 3, ok = (x, z) => { const p = GAME.findClearSpawn(x, z, 1); return Math.hypot(p.x - x, p.z - z) < 0.01; }; let best = null;
      for (let x = -X; x <= X; x += 3) for (let z = -Z + 3; z <= Z - 18; z += 3){ let bad = 0; for (let u = -6; u <= 6; u += 2) for (let v = -2; v <= 16; v += 2) if (Math.abs(x + u) > X || !ok(x + u, z + v)) bad++; if (!best || bad < best[2]) best = [x, z, bad]; } return best; },
    key: (d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 'w', code: 'KeyW', bubbles: true })) };
} });
const GUEST = process.env.GUEST || 'mando', ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
let failed = false;
try {
  await pair.start('warcamp', 1, ['jedi', GUEST]);
  const { host, guest, until } = pair, [X, Z] = await host.evaluate(() => K.flat());
  // `n` of them come in at `spots` from the open floor's corner, the heroes put by them and everybody else gone
  const bring = async (spots, h, g) => {
    const put = ([x, z]) => `() => { if (window.K.hold !== false) C.put(${X + x}, ${Z + z}); K.host && K.only(); }`;
    await host.evaluate(() => { K.host = true; K.hold = true; K.mine = new Set(); }); await guest.evaluate(() => { K.hold = true; });
    await pair.each(host, put(h)); await pair.each(guest, put(g)); await host.waitForTimeout(700);
    const ids = await host.evaluate((L) => K.bring(L), spots.map(([x, z]) => [X + x, Z + z]));
    for (const p of [host, guest]) await p.evaluate((ids) => { K.ids = ids; }, ids);
    await until(host, () => K.up(), 8, 'their feet on the ground'); await until(guest, () => K.ids.every(id => C.foe(id)), 8, 'the guest seeing them');
    for (const p of [host, guest]) await p.evaluate(() => { K.A.clear(); for (const id of K.ids) if (C.foe(id)) C.foe(id).way = ''; });   // (the Purge, whose camp this is, never runs)
  };
  const PARTS = {
    // the last of them, killed by `me`: he stands on both screens until that one turns away
    still: async () => {
      for (const [name, me, h, g] of [['host', host, [0, 0], [6, 0]], ['guest', guest, [6, 0], [0, 0]]]){
        // (the objective can send another foe in at that very moment, and then he wasn't the last: again)
        for (let go = 0; ; go++){
          await bring([[0, me === guest ? 7 : 3]], h, g); await until(host, () => C.live().length === 1, 10, name + ': him alone'); await me.evaluate(() => { K.turn(K.of(0)); C.hit(K.of(0), 9999, 6); });
          try { await until(me, () => K.S() && K.S().t > 0.3, 4, name + ': his own kill standing'); break; } catch(e){ if (go > 1) throw e; console.log('  ' + name + ': again'); }
        }
        const up = () => { const e = K.of(0); return e.dead && Math.abs(e.group.rotation.x) < 0.3; };
        need(await host.evaluate(up), name + ': down already for the host'); need(await guest.evaluate(up), name + ': down already for the guest');
        await me.evaluate(() => { K.hold = false; K.turn(K.of(0), true); K.back = setInterval(() => K.of(0) && K.turn(K.of(0), true), 15); });
        await until(me, () => (GAME.killCam?.kind?.() || '') in { still: 1, standoff: 1, lookback: 1 } || !K.S(), 3, name + ': the picture or the fall');
        for (const [w, p] of [['host', host], ['guest', guest]]) await until(p, () => { const e = K.of(0); return !e || Math.abs(e.group.rotation.x) > 1; }, 4, name + ': his fall on the ' + w + '\'s screen');
        await me.evaluate(() => clearInterval(K.back)); need(!(await host.evaluate(() => !!K.S())), name + ': held for ever');
      }
    },
    // three down by `me`, then a walk at the rest: they give ground on both screens
    dread: async () => {
      for (const [name, me, h, g] of [['host', host, [0, 0], [6, -1]], ['guest', guest, [6, -1], [0, 0]]]){
        await bring([[-2, 2], [0, 2], [2, 2], [-3, 9], [-1, 9], [1, 9], [3, 9]], h, g);
        await host.evaluate(() => { const L = [...K.mine].slice(3).map(e => [e, e.group.position.x, e.group.position.z]); K.pin = setInterval(() => { for (const [e, x, z] of L) if (!K.A.awed(e) && !(e.routT > GAME.G.gt)) e.group.position.set(x, 0, z); else K.ran = true; }, 15); K.ran = false; });
        await me.evaluate(() => { for (const i of [0, 1, 2]) C.hit(K.of(i), 9999, 6); });
        await until(me, () => K.A.state().open > 0, 5, name + ': three down');
        await me.evaluate(() => { K.hold = false; K.key(1); K.fwd = setInterval(() => { GAME.G.yaw = 0; GAME.player.lastStrikeT = -9; }, 15); });
        await until(host, () => K.ran, 7, name + ': them backing off'); const z0 = await guest.evaluate(() => Math.max(...[3, 4, 5, 6].map(i => K.of(i) ? K.of(i).group.position.z : -99)));
        await until(guest, `Math.max(...[3, 4, 5, 6].map(i => K.of(i) ? K.of(i).group.position.z : -99)) > ${z0} + 1`, 5, name + ': the guest seeing it');
        if (me === guest) need(await guest.evaluate((g) => g === 'mando' ? GAME.player.scornT > GAME.G.gt - 6 && GAME.player.hp > 0 : [3, 4, 5, 6].some(i => K.of(i) && K.of(i).state === 'spared'), GUEST), 'guest: not the ' + GUEST + '\'s own way');
        await me.evaluate(() => { K.key(0); clearInterval(K.fwd); }); await host.evaluate(() => clearInterval(K.pin));
      }
    },
  };
  for (const k of Object.keys(PARTS)) if (!ONLY || ONLY.includes(k)){ await PARTS[k](); console.log('✓ ' + k); }
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP AURA: FAILED' : 'COOP AURA: ok'); process.exit(failed ? 1 : 0);
