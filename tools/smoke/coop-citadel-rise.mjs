// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RISE ON THE CITADEL ROAD FOR TWO (game/twists/getup.js) on the BUILT game with the drawing off: two Jedi are beaten down together,
// the host's hands bring both up, and each keeps the strength of it on their own screen; the stand goes on for both.
//   npm run build && npm run smoke:coop-citadel-rise
import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9077), missions: ['refuge'], errors, install: () => {} });
let failed = false;
try {
  await pair.start('strike-exegol', 2, ['jedi', 'jedi']);
  const { host, guest } = pair, both = async (fn, s, what) => { await pair.until(host, fn, s, what + ' (host)'); await pair.until(guest, fn, s, what + ' (guest)'); };
  await host.evaluate(() => { GAME.G.forceLevel = 7; C.each = () => C.put(-2, -30); }); await guest.evaluate(() => { GAME.G.forceLevel = 7; C.each = () => C.put(1, -29); });
  await both(() => GAME.hand.state().id === 'rise' && GAME.player.rise && GAME.hand.state().me, 60, 'both beaten down');
  await host.evaluate(() => { C.each = null; }); await guest.evaluate(() => { C.each = null; });
  need(await guest.evaluate(() => GAME.enemies.filter(e => !e.dead).length >= 12), 'the guest sees no ring');
  const F = (type) => host.evaluate((t) => document.dispatchEvent(new KeyboardEvent(t, { key: 'f', code: 'KeyF', bubbles: true })), type);
  await pair.until(host, () => GAME.hand.state().shot === 'up', 40, 'the host\'s turn'); await F('keydown');
  await both(() => GAME.hand.state().shot === 'go', 40, 'both getting up'); await F('keyup');
  await both(() => !GAME.hand.state().id && !GAME.player.rise && !GAME.shared.handsFull && GAME.G.forceLevel === 10, 40, 'both their own again, at Force Level 10');
  await both(() => /FORCE LEVEL 10/.test((document.getElementById('forcetoast') || {}).textContent || ''), 20, 'both being told');
  const t = await host.evaluate(() => GAME.missionState().s.prog); await host.evaluate(() => { C.each = () => C.put(-2, -30); });
  await host.evaluate((t) => { window.__was = t; }, t); await pair.until(host, () => GAME.missionState().s.prog > window.__was + 2, 40, 'the stand going on');
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP CITADEL RISE: FAILED' : 'COOP CITADEL RISE: ok'); process.exit(failed ? 1 : 0);
