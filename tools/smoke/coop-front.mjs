// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOVING FRONT FOR TWO (game/front.js) on the BUILT game with the drawing off: the guest sees the host's lines, its rows and
// what holds them; what the guest brings down moves the line on both screens; a far row turns up in person for the guest
// too; a push the guest holds is held; and the men are in their places on both screens once it is over.
//   npm run build && npm run smoke:coop-front

import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9063), missions: ['strike'], errors, install: () => {
  const W = () => GAME.front.state();
  window.K = { W, line: () => W().sec.map(s => s.k + s.ph[0]).join(' '), figs: () => W().men.filter(m => m.side === 1 && m.st !== 'fall' && !m.e && !m.leave).length,
    holder: (i) => { const s = W().sec[i], b = s.backs[s.k], p = GAME.enemies.filter(e => !e.dead).map(e => [Math.hypot(e.group.position.x - b.x, e.group.position.z - b.z), e]).sort((a, b) => a[0] - b[0]); return (p.filter(q => q[1].type === GAME.front.FRONT.kinds[b.kind].type)[0] || [])[1]; } };
} });
let failed = false;
try {
  await pair.start('strike', 0, ['jedi', 'mando']);
  const { host, guest } = pair, both = async (fn, s, what) => { await pair.until(host, fn, s, what + ' (host)'); await pair.until(guest, fn, s, what + ' (guest)'); };
  await host.evaluate(() => { K.W().pushT = 1e6; GAME.front.FRONT.push.first = 1e6; C.put(0, 60); }); await guest.evaluate(() => C.put(-6, 60));
  await both(() => K.W().on && K.W().sec.length === 3 && K.line() === '0h 0h 0h', 20, 'the front being up');
  await pair.until(guest, () => K.figs() > 5 && K.W().men.filter(m => m.side === 0).length > 10, 10, 'the rows on the guest\'s screen');
  console.log('  figures of theirs: host ' + await host.evaluate(() => K.figs()) + ', guest ' + await guest.evaluate(() => K.figs()));
  need(await guest.evaluate(() => K.W().sec.every(s => s.backs[0].st === 'up')), 'the guest sees nobody holding them');
  // the guest walks up: they turn up in person for it, kneeling, and it brings the officer down
  await guest.evaluate(() => { const b = K.W().sec[1].backs[0]; C.put(b.x, b.z + 14); });
  await pair.until(guest, () => GAME.enemies.filter(e => !e.dead && e.kneels).length > 0, 20, 'a man kneeling on the guest\'s screen');
  await guest.evaluate(() => { C.each = () => { const e = K.holder(1); if (e && K.W().sec[1].k === 0) C.hit(e, 9999); }; });
  await both(() => K.W().sec[1].k >= 1 && K.W().sec[1].ph === 'hold', 40, 'the centre moving up for the guest\'s blow');
  await guest.evaluate(() => { C.each = null; C.put(-6, 60); });
  await pair.until(guest, () => K.W().men.filter(m => m.side === 0 && m.sec === 1 && m.line === 1).length >= 3, 20, 'the guest\'s men going with it');
  // the wall of light stops the guest's bolts too
  need(await guest.evaluate(() => { const b = K.W().sec.flatMap(s => s.backs).find(b => b.kind === 'shield' && b.line === 0); return !!b.light; }), 'no wall of light for the guest');
  // a push, met by the guest
  await host.evaluate(() => { K.W().pushT = 0; });
  await both(() => !!K.W().sec.find(s => s.push), 20, 'the push');
  await guest.evaluate(() => { C.each = () => { const s = K.W().sec.find(s => s.push); if (!s) return; C.put(s.xc, K.W().D.ours[s.k] + 2); for (const e of C.live()) if (C.dist(e.group.position) < 14) C.hit(e, 999); }; });
  await host.evaluate(() => { K.W().pushT = 1e6; });
  await both(() => K.W().sec[1].k >= 2, 60, 'the line going on after it');
  await guest.evaluate(() => { C.each = null; });
  // over: both screens' men take up the gate
  await host.evaluate(() => GAME.skipObjective());
  await both(() => GAME.missionState().i === 1 && K.W().stage === 'after' && K.W().men.length >= 8 && K.W().men.every(m => m.side === 0), 40, 'the men at the gate');
  // the leg again: it starts over on both
  await host.evaluate(() => GAME.startMission('strike', 0));
  await both(() => K.W().on && K.W().stage === 'front' && K.line() === '0h 0h 0h', 40, 'starting over');
  // a line they hold (Hoth): left alone a stretch of it falls back on both, and the guest wins it back
  await pair.start('icefront', 0, ['jedi', 'mando']);
  await host.evaluate(() => { const w = K.W(); w.pushT = 1e6; C.put(0, 40); C.each = () => { C.put(0, 40); }; }); await guest.evaluate(() => C.put(4, 42));
  await both(() => K.W().on && K.W().D.hold && K.line() === '1h 1h 1h', 40, 'the trench being manned');
  await host.evaluate(() => { const w = K.W(); GAME.squad.clearSquad(); w.pushes = 3; w.D.hold.stand = 3; w.pushT = 0; });
  await both(() => !!K.W().sec.find(s => s.push), 20, 'them coming at the trench');
  await host.evaluate(() => { K.W().pushT = 1e6; });
  await both(() => K.W().sec.some(s => s.k === 0), 60, 'a stretch falling back');
  const lost = await host.evaluate(() => K.W().sec.findIndex(s => s.k === 0));
  await guest.evaluate((i) => { window.LOST = i; }, lost);
  await pair.until(guest, () => K.W().men.some(m => m.side === 0 && m.sec === LOST && m.z > 25), 30, 'the guest\'s men back at the rear trench');
  await guest.evaluate((i) => { C.each = () => { const b = K.W().sec[i].backs[0]; if (K.W().sec[i].k > 0) return; C.put(b.x + 2, b.z - 3); const e = K.holder(i); if (e) C.hit(e, 9999); }; }, lost);
  await both(() => K.W().sec.every(s => s.k >= 1 && s.ph === 'hold'), 40, 'the guest taking it back');
  await guest.evaluate(() => { C.each = null; C.put(4, 42); }); await host.evaluate(() => { C.each = null; GAME.skipObjective(); });
  await both(() => GAME.missionState().i === 1 && K.W().stage === 'after' && K.W().men.length >= 8, 40, 'the men in the trench for the walker');
  await pair.start('refuge', 0, ['jedi', 'mando']);
  await both(() => !K.W().on && !GAME.front.men.length, 20, 'the front being gone');
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP FRONT: FAILED' : 'COOP FRONT: ok'); process.exit(failed ? 1 : 0);
