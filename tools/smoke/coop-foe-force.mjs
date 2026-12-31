// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A DUELLIST'S PUSH AND PULL ON THE GUEST (src/enemies/foe-cast.js): he sees the hand come up, is moved on his own screen, and his
// dash and his own push count as they would solo.
//   npm run build && npm run smoke:coop-foe-force
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9067), errors, install: () => {
  const { G, enemies, player } = GAME;
  C.only = () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && e !== C.e && e.nid !== C.id && e.state !== 'spawn'){ e.wayLast = true; GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } };
} });
const { until, each } = pair; let ok = true; const say = [];
try {
  await pair.start('refuge', 0, ['jedi', 'jedi']); const { host, guest } = pair;
  // open ground for the guest, a lane along z; the host well away from it
  const spot = await host.evaluate(() => { const X = GAME.shared.arenaHalf - 4, Z = (GAME.shared.arenaHalfZ || GAME.shared.arenaHalf) - 4; let b = null; for (let x = -X; x <= X; x += 2) for (let z = -Z + 8; z <= Z - 10; z += 2){ let m = 9; for (let s = -7; s <= 9; s++) m = Math.min(m, GAME.navClearance(x, z + s)); if (!b || m > b.m) b = { x, z, m }; }
    let f = null; for (let x = -X; x <= X; x += 3) for (let z = -Z; z <= Z; z += 3){ const d = Math.hypot(x - b.x, z - b.z); if (GAME.navClearance(x, z) > 1 && (!f || d > f.d)) f = { x, z, d }; } return { ...b, hx: f.x, hz: f.z }; });
  await each(host, `() => { C.only(); GAME.G.diff = 'knight'; C.put(${spot.hx}, ${spot.hz}); }`);
  await host.evaluate(({ x, z }) => { const { G, enemies } = GAME; GAME.spawnEnemy('acolyte', C.P().clone().set(x, 0, z + 8), { plain: true }); const e = C.e = enemies.at(-1); e.ff = 'djemso'; e.rank = 'knight'; e.hp = e.maxHp = 5000; }, spot);
  await until(host, () => C.e.nid != null && C.e.state !== 'spawn', 8, 'him on his feet'); const id = await host.evaluate(() => C.id = C.e.nid); await guest.evaluate((id) => { C.id = id; }, id);
  // one go: the guest stands `d` m off, the host's foe reaches for him · act: run on the guest while the hand is up
  const go = async (what, d, act = '') => {
    await guest.evaluate(({ x, z }) => { C.saw = 0; C.did = false; GAME.player.hp = 1000; C.each = null; GAME.G.forceLevel = 5; C.put(x, z); C.at = z; }, spot);   // (level 5: his own, so neither has the edge)
    await until(host, `(() => { const p = C.e.hero; return p && !p.local && Math.hypot(p.pos.x - ${spot.x}, p.pos.z - ${spot.z}) < 0.6; })()`, 20, 'the foe turning to the guest');
    await each(guest, `() => { const e = C.foe(C.id); if (e && e.cv && e.cv.on === 1){ C.saw = Math.max(C.saw, e.castK || 0.01); C.look(e.group.position); if (!C.did && e.cv.t > 0.3){ C.did = true; ${act} } } }`);
    const r = await host.evaluate(([what, d, s]) => new Promise((done) => { const e = C.e; e.group.position.set(s.x, 0, s.z + d); e.group.rotation.y = Math.PI; e.stunT = 0; GAME.foeCast(e, what, e.hero); const iv = setInterval(() => { if (e.state !== 'cast'){ clearInterval(iv); done(e.state); } }, 10); }), [what, d, spot]);
    await guest.waitForTimeout(500);
    return { host: r, ...(await guest.evaluate(() => ({ saw: +C.saw.toFixed(2), moved: +(C.at - C.P().z).toFixed(2) }))) };
  };
  const push = await go('push', 2.8); need(push.saw > 0 && push.moved > 1.5, 'the guest should see it and be shoved: ' + JSON.stringify(push)); say.push('push ' + JSON.stringify(push));
  const pull = await go('pull', 8); need(pull.moved < -3.5 && pull.host === 'windup', 'the guest should be dragged into a cut: ' + JSON.stringify(pull)); say.push('pull ' + JSON.stringify(pull));
  const back = await go('push', 2.8, `const p = GAME.player; p.force = 100; p.cds.push = 0; GAME.G.unlocked.push = true; GAME.forcePush();`); need(back.host === 'recover' && back.moved < 1, 'the guest\'s own push should break it: ' + JSON.stringify(back)); say.push('pushed back ' + JSON.stringify(back));
} catch(e){ ok = false; say.push((e.message || String(e)).slice(0, 900)); }
if (errors.length){ ok = false; say.push([...new Set(errors)].slice(0, 2).join(' | ').slice(0, 800)); }
console.log((ok ? 'ok   ' : 'FAIL ') + say.join(' · ')); await pair.close(); process.exit(ok ? 0 : 1);
