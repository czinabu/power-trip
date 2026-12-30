// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW YOUR FRIENDS THINK, FOR TWO (src/allies/minds.js): the host's browser decides, and the guest sees the squad jump, burn
// and drop back.   PEER_PORT=… the signalling port
//   npm run build && npm run smoke:coop-allies
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9087), errors });
let bad = 0;
try {
  await pair.start('refuge', 0, ['mando', 'jedi']); const { host, guest, until } = pair;
  await host.evaluate(() => {
    const { G, squad, enemies } = GAME, s = GAME.missionState().s;
    C.keep = new Set(); setInterval(() => { G.spawnQueue.length = 0; if (s && s.prog != null) s.prog = 0; C.clear(e => C.keep.has(e)); }, 60);
    if (!squad.allies.length) squad.spawnSquad(2);
    C.A = squad.allies[0]; C.foe1 = (d) => { const p = C.A.group.position, a = C.A.group.rotation.y; GAME.spawnEnemy('grunt', p.clone().set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d), {}); const e = enemies.at(-1); e.hp = e.maxHp = 9e3; C.keep.add(e); return e; };
  });
  await until(guest, () => GAME.squad.allies.length > 0 && GAME.squad.allies[0].net, 15, 'the guest seeing the squad');
  // the guest's screen stands still for longer than the host may be silent: the squad on it stays as it is, and isn't built again
  const [had, have] = await guest.evaluate(async () => {
    const was = [...GAME.squad.allies], still = (ms) => { for (const t = performance.now(); performance.now() - t < ms;); };
    for (let i = 0; i < 3; i++){ still(2600); await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 60))); }
    return [was.length, was.filter(a => GAME.squad.allies.includes(a)).length]; });
  need(had > 0 && have === had, 'after a stall ' + have + ' of ' + had + ' of the squad are still the same men'); console.log('ok   a stall on the guest\'s screen leaves the squad be');
  await guest.evaluate(() => { C.saw = {}; C.each = () => { for (const a of GAME.squad.allies){ if (a.flameT > 0) C.saw.flame = 1; if (a.jetT > 0) C.saw.jet = 1; if (GAME.squad.engageCode(a) === 3) C.saw.fall = GAME.squad.orderLabel(a); } }; });
  await host.evaluate(() => { C.A.hp = C.A.maxHp; C.A.flameAt = 0; C.foe1(3); });
  await until(guest, () => C.saw.flame, 25, 'the flame on the guest\'s screen'); console.log('ok   the guest sees the flame');
  await host.evaluate(() => { C.keep.clear(); for (const a of GAME.squad.allies) a.jumpAt = 0; const p = C.P(); C.at0 = p.clone(); const r = GAME.navRoute ? [[14, 0], [-14, 0], [0, 14], [0, -14]].map(([x, z]) => GAME.navRoute(p.x, p.z, p.x + x, p.z + z, 0, 60000)).find(q => q && q.length) : null; const e = r ? r.at(-1) : [p.x + 12, p.z]; C.put(e[0], e[1]); });
  // (there and back again until one is seen: a jump is over in under a second, and a slow machine can miss the only one)
  await host.evaluate(() => { const far = C.P().clone(); let n = 0; C.hops = setInterval(() => { for (const a of GAME.squad.allies) a.jumpAt = 0; const to = n++ % 2 ? far : C.at0; C.put(to.x, to.z); }, 5000); });
  await until(guest, () => C.saw.jet, 25, 'the jump on the guest\'s screen'); await host.evaluate(() => { clearInterval(C.hops); }); console.log('ok   the guest sees the jump');
  await host.evaluate(() => { const e = C.foe1(8); const a = C.A; a.hp = a.maxHp * 0.29; a.fallRest = 0; GAME.squad.hurtAlly(a, 1, e.group.position); });
  await until(guest, () => C.saw.fall, 10, 'dropping back on the guest\'s screen'); const l = await guest.evaluate(() => C.saw.fall);
  need(l === 'FALLING BACK', 'the guest\'s HUD says ' + l); console.log('ok   the guest reads FALLING BACK');
  // a Jedi the mission walks (src/allies/guardian.js): the host's cuts, on the guest's screen
  for (const [id, who, name, i] of [['chains', () => GAME.twistState().s.A, 'Vael', 1], ['order66', () => GAME.missionState().vip.guard, 'Kast', 2]]){
    await pair.start(id, i, ['jedi', 'jedi']);
    const has = `!!(${who})()`; await until(host, has, 30, name + ' on the host\'s field'); await until(guest, `(() => { try { return ${has}; } catch(e){ return false; } })()`, 20, name + ' on the guest\'s field');
    await guest.evaluate(`C.saw = 0, C.each = () => { const a = (${who})(); if (a && a.hb && a.hb.S.state.atkT > 0) C.saw++; }`);
    await host.evaluate(`(() => { const a = (${who})(), p = a.group.position; GAME.spawnEnemy('grunt', p.clone().set(p.x - Math.sin(a.wantYaw) * 2, 0, p.z - Math.cos(a.wantYaw) * 2), {}); C.keep.clear(); C.keep.add(GAME.enemies.at(-1)); })()`);
    await until(host, `(${who})().cuts > 0`, 40, name + '\'s cut'); await until(guest, () => C.saw > 0, 20, name + '\'s cut on the guest\'s screen');
    const [h, g] = [await host.evaluate(`(${who})().group.position.toArray()`), await guest.evaluate(`(${who})().group.position.toArray()`)];
    need(Math.hypot(h[0] - g[0], h[2] - g[2]) < 3, name + ' stands ' + Math.hypot(h[0] - g[0], h[2] - g[2]).toFixed(1) + ' m apart on the two screens'); console.log('ok   the guest sees ' + name + ' fight');
  }
} catch(e){ bad = 1; console.log('FAIL ' + e.message); }
await pair.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nCO-OP ALLIES SMOKE: FAILED' : '\nCO-OP ALLIES SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
