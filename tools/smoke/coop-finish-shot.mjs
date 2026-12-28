// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FINISHER'S SHOT, FOR TWO (src/engine/killcam.js killAhead) on the BUILT game with the drawing off: whoever is finishing a brute has the
// shot before he is dead, once, on their own screen only, and he falls on both, cut in the same places.   GUEST=mando: the guest's is the vibroblade takedown.
//   npm run build && npm run smoke:coop-finish-shot

import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9087), errors, missions: ['warcamp'], install: () => {
  const { G, enemies } = GAME, off = (e) => { e.wayLast = true; e.wayLead = false; e.dmgRule = null; e.hpFloor = 0; if (e.t.officer) e.t = { ...e.t, officer: false }; };
  window.K = { A: GAME.aura, S: () => GAME.aura.state().still, mine: new Set(), ids: [], of: (i) => C.foe(K.ids[i]),
    turn: (e, away) => { const p = e.group.position, q = C.P(); G.yaw = Math.atan2(p.x - q.x, p.z - q.z) + (away ? Math.PI : 0); GAME.player.group.rotation.y = G.yaw; },
    // (the host) only these are on the field, plain rank and file
    only: () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !K.mine.has(e) && e.state !== 'spawn'){ off(e); GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } },
    bring: (spots) => { K.mine = new Set(); return spots.map(([x, z]) => { const v = C.P().clone(); v.set(x, 0, z); GAME.spawnEnemy('brute', v); const e = enemies.at(-1); e.way = ''; e.wayLead = false; K.mine.add(e); return e.nid; }); },
    up: () => [...K.mine].every(e => e.dead || e.state !== 'spawn'),
    flat: () => { const X = GAME.shared.arenaHalf - 3, Z = (GAME.shared.arenaHalfZ || X) - 3, ok = (x, z) => { const p = GAME.findClearSpawn(x, z, 1); return Math.hypot(p.x - x, p.z - z) < 0.01; }; let best = null;
      for (let x = -X; x <= X; x += 3) for (let z = -Z + 3; z <= Z - 18; z += 3){ let bad = 0; for (let u = -6; u <= 6; u += 2) for (let v = -2; v <= 16; v += 2) if (Math.abs(x + u) > X || !ok(x + u, z + v)) bad++; if (!best || bad < best[2]) best = [x, z, bad]; } return best; },
    key: (d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 'w', code: 'KeyW', bubbles: true })) };
} });
const GUEST = process.env.GUEST || 'jedi';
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
  for (const [name, me, other, h, g] of [['host', host, guest, [0, 0], [6, 0]], ['guest', guest, host, [6, 0], [0, 0]]]){
    await bring([[0, 2.4]], h, g); await until(host, () => C.live().length === 1, 10, name + ': him alone');
    await host.evaluate(() => { const e = K.of(0); e.hp = 40; K.reel = setInterval(() => { if (!e.dead && !(e.finUntil > GAME.G.gt)){ e.state = 'stagger'; e.st = 2; } }, 15); });
    await until(me, () => K.of(0).state === 'stagger' && K.of(0).hp <= 40, 5, name + ': him reeling');
    for (const p of [me, other]) await p.evaluate(() => {
      const e = K.of(0); K.R = { lead: 0, cuts: 0, dead: false }; let was = false; clearInterval(K.w);
      K.w = setInterval(() => { const on = GAME.killcam.KC.w > 0; if (e.dead || e.netKillT > 0) K.R.dead = true; if (on && !was) K.R.cuts++; if (on && !K.R.dead) K.R.lead += 15; was = on; if (e.cut) K.R.took = [e.cut, ...(e.cutAt || []).flatMap(c => [c.bit, +c.s.toFixed(1), +c.n.y.toFixed(1)])].join(' '); }, 15);
    });
    await me.evaluate((mando) => { K.turn(K.of(0)); K.hold = false; if (mando) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'e', code: 'KeyE', bubbles: true })); else GAME.tryAttack(); }, me === guest && GUEST === 'mando');
    for (const [w, p] of [['host', host], ['guest', guest]]) await until(p, () => !K.of(0) || K.of(0).dead, 8, name + ': his death on the ' + w + "'s screen");
    await me.waitForTimeout(1500);
    const mine = await me.evaluate(() => K.R), theirs = await other.evaluate(() => K.R);
    await host.evaluate(() => clearInterval(K.reel));
    console.log('  ' + name + ' ' + JSON.stringify(mine) + ' · the other ' + JSON.stringify(theirs));
    need(mine.cuts === 1, name + ': the view cut ' + mine.cuts + ' times'); need(mine.lead >= 60, name + ': the shot came ' + mine.lead + ' ms before the blow'); need(theirs.cuts === 0, name + "'s shot took the other's view");
    if (me === host || GUEST === 'jedi') need(mine.took && theirs.took && mine.took.split(' ').every((v, i, a) => Math.abs(v - theirs.took.split(' ')[i]) < 0.15 && a.length === theirs.took.split(' ').length), name + ': cut at ' + mine.took + ' on their own screen, at ' + theirs.took + " on the other's");   // (a saber's cut falls in the same place for both: enemies/scars.js)
    await me.waitForTimeout(8500);   // (the kill cam's own rest between two)
  }
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP FINISH SHOT: FAILED' : 'COOP FINISH SHOT: ok'); process.exit(failed ? 1 : 0);
