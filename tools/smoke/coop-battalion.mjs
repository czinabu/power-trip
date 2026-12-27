// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S CALLS IN A SHARED FIGHT (src/allies/battalion.js) on the BUILT game with the drawing off: a guest's call is given on the host's
// side and both screens' men get up for it; and with a trooper in the party the squad is the trooper's, and the line the Jedi's.
//   npm run build && npm run smoke:coop-battalion
import { coopPair, need } from '../coop-pair.mjs';
const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9067), missions: ['strike'], errors, install: () => {
  const W = () => GAME.front.state();
  window.K = { W, now: () => GAME.battalion.batNow(), out: () => { const w = W(), s = w.sec[1]; return Math.max(...w.men.filter(m => m.side === 0 && m.sec === 1 && !m.colours && m.st !== 'fall').map(m => (m.z - w.D.ours[s.at]) * w.D.ahead)); },
    key: (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'h', code: 'KeyH', bubbles: true })), tap(){ K.key('keydown'); K.key('keyup'); } };
} });
let failed = false;
try {
  for (const heroes of [['mando', 'jedi'], ['jedi', 'trooper']]){
    await pair.start('strike', 0, heroes);
    const { host, guest } = pair, jedi = heroes[0] === 'jedi' ? host : guest, other = jedi === host ? guest : host, both = async (fn, s, what) => { await pair.until(host, fn, s, what + ' (host)'); await pair.until(guest, fn, s, what + ' (guest)'); };
    await host.evaluate(() => { GAME.front.FRONT.push.first = 1e6; K.W().pushT = 1e6; C.put(0, 60); }); await guest.evaluate(() => C.put(-6, 60));
    await both(() => K.W().on && K.W().sec.length === 3 && K.W().men.filter(m => m.side === 0).length > 10, 30, 'the front being up');
    await other.evaluate(() => K.tap()); need(await other.evaluate(() => !K.now()), 'somebody who is no Jedi led the line');
    await jedi.evaluate(() => K.tap());
    await both(() => K.now() === 'with', 6, 'the call'); await both(() => K.out() > 5, 12, 'the men getting up');
    if (heroes[1] === 'trooper'){
      need(await host.evaluate(() => GAME.squad.allies.every(a => !a.bat)), 'the squad went with the Jedi, and a trooper has it');
      await guest.evaluate(() => GAME.squad.giveOrder('hold')); await pair.until(host, () => GAME.squad.allies.some(a => a.ord.kind === 'hold') && K.now() === 'with', 6, 'the trooper\'s order and the Jedi\'s call at once');
    }
    await both(() => !K.now(), 25, 'the end of it'); await both(() => GAME.battalion.batWait('with') > 0 && K.out() < 5, 20, 'the men back on their line');
    await jedi.evaluate(async () => { K.key('keydown'); await new Promise(r => setTimeout(r, 900)); K.key('keyup'); }); await both(() => K.now() === 'hold', 6, 'the holding');
    console.log('✓ ' + heroes.join(' and '));
  }
} catch(e){ failed = true; console.log('✗ ' + e.message); }
await pair.close();
if (errors.length){ failed = true; console.log([...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP BATTALION: FAILED' : 'COOP BATTALION: ok'); process.exit(failed ? 1 : 0);
