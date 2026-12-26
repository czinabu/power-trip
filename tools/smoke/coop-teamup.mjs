// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP TEAM-UP SMOKE TEST (game/teamup.js) — two browsers on the BUILT game with the drawing off. For a foe the fight
// hasn't opened up nothing is offered; once it reels both screens offer the move, ONE press by either hero sets it off on
// both, the partner keeps hold of their hero, the key never holsters by mistake, and the host's foes take it. A move that
// carries its caller lands them where it said; a sparring duel has none of it.
//   npm run build && npm run smoke:coop-teamup        ONLY=pin runs just that; PEER_PORT=… the signalling port
import { coopPair, need } from '../coop-pair.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9023), errors, install: () => {
  const { G, player, enemies } = GAME;
  const key = (type, k) => document.body.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));
  C.hold = (k) => key('keydown', k); C.free = (k) => key('keyup', k); C.tap = (k) => { C.hold(k); C.free(k); };
  C.T = () => GAME.teamup.info();
  C.face = (yaw) => { G.yaw = yaw; G.pitch = 0.1; player.faceYaw = yaw; };
  // the host: nobody on the field but these, standing where they are put
  C.mine = [];
  C.bring = (type, spots, hp) => { for (const e of [...enemies]) if (!e.dead) GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0);
    C.mine = spots.map(([x, z]) => { GAME.spawnEnemy(type, C.P().clone().set(x, 0, z)); const e = enemies.at(-1); e.hp = e.maxHp = hp; e.dummy = true; e.home = { x, z }; return e; }); return C.mine.map(e => e.nid); };
  C.only = () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !C.mine.includes(e)) { e.dead = true; e.state = 'fade'; e.st = 0; } };
} });
const { until, each } = pair, X = 4, Z = 2;
const stand = async (page, x, z, yaw = 0) => page.evaluate(([x, z, yaw]) => { GAME.teamup.reset(); C.put(x, z); C.face(yaw); C.each = () => { C.face(yaw); if (C.only && GAME.net !== 'guest' && !GAME.G.coopGuest) C.only(); }; }, [x, z, yaw]);
const offered = (page, k) => until(page, `(() => { const c = C.T().cand; return !!c && c.k === '${k}'; })()`, 12, k + ' being offered');
const quiet = async () => { await pair.host.waitForTimeout(900); for (const p of [pair.host, pair.guest]) need(!(await p.evaluate(() => C.T().cand)), 'a team-up was offered before the fight had set one up'); };
const did = async (n = 1) => { for (const p of [pair.host, pair.guest]) await until(p, `C.T().runs.length > 0 || C.T().cd > 0`, 5, 'the move playing on both screens'); };

const PLAYS = {
  // a Jedi (host) and a Mando (guest): the GUEST calls it, and the host runs on through it
  lift: [['jedi', 'mando'], async () => {
    const { host, guest } = pair;
    await stand(host, X, Z); await stand(guest, X + 3, Z - 1);
    await host.evaluate(([x, z]) => C.bring('grunt', [[x, z + 8]], 4000), [X, Z]);
    await until(guest, () => GAME.enemies.some(e => !e.dead), 8, 'the guest seeing the foe'); await quiet();
    await host.evaluate(() => { const e = C.mine[0]; e.state = 'stagger'; e.st = 6; });
    await Promise.all([offered(host, 'lift'), offered(guest, 'lift')]);
    const z0 = await host.evaluate(() => { C.hold('s'); return C.P().z; }), held = await guest.evaluate(() => { const h = !!GAME.player.holstered; C.tap('4'); C.tap('4'); return h; });
    await did();
    await until(host, () => C.mine[0].dead || C.mine[0].hp < 3950, 6, 'the rocket landing on the host\'s foe');
    const z1 = await host.evaluate(() => { C.free('s'); return C.P().z; });
    need(Math.abs(z1 - z0) > 1, 'the partner was held in place (moved ' + (z1 - z0).toFixed(2) + ' m)');
    need((await guest.evaluate(() => !!GAME.player.holstered)) === held, 'the key holstered his weapon as well');
    for (const p of [host, guest]) need(await p.evaluate(() => C.T().cd > 0 && !C.T().cand), 'both heroes should be waiting for the next one, with nothing on the screen');
  }],
  // four in a knot: only the Jedi can call the drop, and lands among them
  vault: [['mando', 'jedi'], async () => {
    const { host, guest } = pair;
    await stand(host, X, Z); await stand(guest, X + 2, Z);
    await host.evaluate(([x, z]) => C.bring('grunt', [[x, z + 11], [x + 2, z + 11], [x, z + 13], [x + 2, z + 13]], 4000), [X, Z]);
    await offered(guest, 'vault'); need(!(await host.evaluate(() => C.T().cand)), 'the Mando was offered a throw that is the Jedi\'s to call');
    await guest.evaluate(() => { C.top = 0; const was = C.each; C.each = () => { was(); C.top = Math.max(C.top, C.P().y); }; C.tap('4'); });
    await until(host, () => C.mine.filter(e => e.dead || e.hp < 3990).length >= 3, 8, 'the slam landing on the crowd');
    const [top, d] = await guest.evaluate(([x, z]) => [C.top, Math.hypot(C.P().x - x, C.P().z - z)], [X + 1, Z + 12]);
    need(top > 2.5 && d < 4, 'the Jedi flew ' + top.toFixed(1) + ' m high and came down ' + d.toFixed(1) + ' m off');
  }],
  // a duellist with the fight half out of him: the Jedi calls it and goes in to finish; the trooper calling it leaves the finish to the Jedi
  pin: [['trooper', 'jedi'], async () => {
    const { host, guest } = pair;
    for (const by of ['guest', 'host']){
      await stand(host, X - 4, Z - 3); await stand(guest, X, Z);
      await host.evaluate(([x, z]) => { C.bring('duelist', [[x, z + 6]], 4000); }, [X, Z]); await quiet();
      await host.evaluate(() => { C.mine[0].hp = 2400; });
      await Promise.all([offered(host, 'pin'), offered(guest, 'pin')]);
      const z0 = await guest.evaluate(() => { C.fin = false; const was = C.each; C.each = () => { was(); if (GAME.player.fin) C.fin = true; }; return C.P().z; });
      await pair[by].evaluate(() => C.tap('4'));
      await until(host, () => C.mine[0].dead || C.mine[0].state === 'stagger', 5, 'the duellist being pinned');
      if (by === 'guest') await until(guest, () => C.fin, 5, 'the Jedi\'s finisher');
      else { await guest.waitForTimeout(900); need(await guest.evaluate((z) => !C.fin && Math.abs(C.P().z - z) < 0.5, z0), 'the trooper\'s call moved the Jedi'); }
      await guest.waitForTimeout(1500);
    }
  }],
  duel: [['jedi', 'mando'], async () => {
    const { host, guest } = pair;
    await stand(host, X, Z); await stand(guest, X + 3, Z - 1);
    await host.evaluate(([x, z]) => { C.bring('grunt', [[x, z + 8]], 4000); C.mine[0].state = 'stagger'; C.mine[0].st = 9; GAME.G.pvp = true; }, [X, Z]);
    await host.waitForTimeout(1500);
    const c = await host.evaluate(() => { const c = C.T().cand; GAME.G.pvp = false; return c; }); need(!c, 'a sparring duel should have no team-ups');
  }],
};
for (const [k, [heroes, play]] of Object.entries(PLAYS)){
  if (ONLY && !ONLY.includes(k)) continue;
  try { await pair.start('refuge', 0, heroes); await play(); console.log('ok   ' + k); }
  catch (e){ errors.push(k + ': ' + e.message + '\n' + JSON.stringify(await Promise.all([pair.host, pair.guest].filter(Boolean).map(p => p.evaluate(() => ({ t: C.T(), mode: GAME.G.mode, hero: GAME.G.hero, at: C.P().toArray(), foes: GAME.enemies.filter(e => !e.dead).map(e => [e.type, e.nid, e.state, e.hp, e.group.position.x, e.group.position.z]) })).catch(() => null))))); }
}
await pair.close();
if (errors.length){ console.error('FAIL co-op team-up\n' + errors.join('\n')); process.exit(1); }
process.exit(0);
