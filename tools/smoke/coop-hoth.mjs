// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// UNDER THE ICE AND THE WHITE FIELD FOR TWO (data/missions-hoth.js) on the BUILT game with the drawing off: the door hangs at the
// same height on both screens and needs one of you on each side; the teacher and the wounded are there for both; a group crossing the
// snow is seen and counted by both; and she comes to the guest's side for the duel too.
//   npm run build && npm run smoke:coop-hoth

import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9071), missions: ['refuge'], errors, install: () => {
  window.K = { hd: () => GAME.shared.heavyDoor && GAME.shared.heavyDoor.g.position.y, W: () => GAME.front.state(), S: () => GAME.missionState().s, st: () => GAME.twistState().s.st, folk: () => GAME.hothHome.crossed().length };
} });
let failed = false;
try {
  await pair.start('side:never-up', 1, ['jedi', 'mando']);
  const { host, guest } = pair, both = async (fn, s, what) => { await pair.until(host, fn, s, what + ' (host)'); await pair.until(guest, fn, s, what + ' (guest)'); };
  await both(() => K.hd() != null && K.hd() < 1, 30, 'the door being down');
  await host.evaluate(() => { C.each = () => { C.put(0, -13); const s = K.S(); if (s && !s.up && s.lift != null) s.lift = 5; for (const e of C.live()) C.hit(e, 9999); }; }); await guest.evaluate(() => C.put(2, -11));
  await both(() => K.hd() > 4, 30, 'the door coming up');
  await guest.evaluate(() => { C.each = () => C.put(6.6, -22.4); });
  await both(() => GAME.missionState().i === 2, 60, 'one under it and one at the lock');
  await guest.evaluate(() => { C.each = null; }); need(await guest.evaluate(() => K.hd() > 4), 'it is shut for the guest');
  await pair.start('side:white-field', 0, ['jedi', 'mando']);
  await both(() => K.W().on && K.W().sec.length === 3, 40, 'the front');
  await host.evaluate(() => { const w = K.W(); w.pushT = 1e6; C.each = () => { C.put(0, 40); const s = w.sec[1], b = s.backs[s.k]; if (s.k < 2 && s.ph === 'hold' && b.st === 'up' && b.e) C.hit(b.e, 99999); for (const e of C.live()) if (C.dist(e.group.position) < 16 && !e.line) C.hit(e, 999); const q = s.push; if (q) q.hold = 13; }; });
  await guest.evaluate(() => { C.each = () => C.put(4, 40); });
  await pair.until(host, () => K.st()[1] === 'out', 60, 'the wounded coming up');
  await pair.until(guest, () => GAME.twistState().live.some(e => e.type === 'cross' && e.F.filter(Boolean).length === 3), 20, 'the guest seeing them');
  await pair.until(host, () => K.st()[1] === 'home', 90, 'them getting aboard'); await both(() => K.folk() === 1, 20, 'both counting them');
  await host.evaluate(() => { C.each = null; }); await guest.evaluate(() => { C.each = null; });
  // THE RISE for two: both on their knees, one pair of hands, and the ring gone on both screens
  await host.evaluate(() => { const w = K.W(), S = GAME.twistState().s; for (const q of w.sec){ q.k = q.at = 3; q.ph = 'hold'; q.push = null; } S.st = ['home', 'home', 'home']; S.out = null; S.riseT = 0; });
  await both(() => GAME.hand.state().id === 'rise' && GAME.player.rise && GAME.hand.state().me, 40, 'both beaten down'); need(await guest.evaluate(() => GAME.enemies.filter(e => !e.dead).length >= 12), 'the guest sees no ring');
  await pair.until(host, () => GAME.hand.state().shot === 'up', 40, 'his turn'); await host.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', bubbles: true })));
  await both(() => GAME.hand.state().shot === 'go', 40, 'both getting up'); await host.evaluate(() => document.dispatchEvent(new KeyboardEvent('keyup', { key: 'f', code: 'KeyF', bubbles: true })));
  await both(() => !GAME.hand.state().id && !GAME.player.rise && !GAME.shared.endCam && !GAME.shared.handsFull && GAME.player.momentumT > 0, 40, 'both their own again'); await both(() => K.W().fin, 20, 'the army going');
  await pair.start('side:white-field', 2, ['jedi', 'mando']);
  await both(() => GAME.squad.allies.some(a => a.def.name === 'MASTER THREL'), 40, 'her coming to the duel');
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP HOTH: FAILED' : 'COOP HOTH: ok'); process.exit(failed ? 1 : 0);
