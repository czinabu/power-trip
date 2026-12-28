// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LIGHT OR DARK, SEEN ON A PARTNER (game/lean-aura.js) on the BUILT game with the drawing off: a Jedi far to the light and a
// trooper far to the dark each see the other wearing it.   npm run build && npm run smoke:coop-lean-aura
import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9177), errors, missions: ['warcamp'] });
let failed = false;
try {
  await pair.start('warcamp', 1, ['jedi', 'trooper']);
  const { host, guest, until } = pair;
  await host.evaluate(() => GAME.PROFILE.shiftAlign(90, 'jedi', 'test', true)); await guest.evaluate(() => GAME.PROFILE.shiftAlign(-90, 'trooper', 'test', true));
  await until(host, () => { const t = GAME.leanAura.theirs()[0]; return t && t.soot > 0.5; }, 30, 'the host seeing the trooper\'s soot');
  await until(guest, () => { const t = GAME.leanAura.theirs()[0]; return t && t.aurora > 0.4 && t.mode === 0; }, 30, 'the guest seeing the Jedi\'s light');
  need(!errors.length, errors.join('\n')); console.log('ok: each sees the side the other leans to');
} catch(e){ failed = true; console.error('FAIL: ' + e.message); }
process.exit(failed ? 1 : 0);
