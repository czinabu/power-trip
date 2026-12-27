// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MEETING TAVI, FOR TWO (tools/smoke/tavi-early.mjs is it alone): the Jedi's story hosted, another hero the guest, on the BUILT game
// with the drawing off, in real time. At the foot of the ramp both screens play the same scene and read the same words, only the host
// is asked for a hand, and both go on after it. PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-tavi
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], install = () => {
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })), H = () => GAME.hand.state();
  Object.assign(C, { heard: [], F, H, asked: () => { const p = document.querySelector('#handp.on'); return !!p && H().id === 'tavimeet' && !!(H().P.beats[H().i] || {}).ask; } });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
};
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9141), errors, campaign: 'jedi', hero: 'mando', install });
const both = (fn, s, what) => Promise.all([[pair.host, 'host'], [pair.guest, 'guest']].map(([p, n]) => pair.until(p, fn, s, 'on the ' + n + '\'s screen: ' + what)));
let bad = '';
try {
  await pair.chapter('refuge', 0); for (const p of [pair.host, pair.guest]) await p.evaluate(() => { GAME.clearComms(); C.heard.length = 0; });
  await pair.host.evaluate(() => GAME.skipObjective()); await both('C.H().id === "tavimeet"', 40, 'Tavi asking');
  const want = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say.slice(0, 16))); let asked = 0;
  for (const t0 = Date.now(); Date.now() - t0 < 100e3;){
    need(!(await pair.guest.evaluate(() => C.asked())), 'the guest is asked for the host\'s hand');
    if (await pair.host.evaluate(() => { if (!C.asked() || C.t > performance.now()) return false; C.t = performance.now() + 900; C.F('keydown'); C.F('keyup'); return true; })) asked++;
    if (process.env.DBG) console.log(await pair.host.evaluate(() => JSON.stringify([C.H().id, C.H().i, C.H().t, (C.H().P||{beats:[]}).beats[C.H().i]?.ask, !!document.querySelector('#handp.on'), GAME.work().at, GAME.G.mode, GAME.G.paused])));
    if (!(await pair.host.evaluate(() => C.H().id))) break; await pair.host.waitForTimeout(80);
  }
  need(asked > 0, 'the host is never asked'); await both('!C.H().id && !GAME.shared.handsFull && !GAME.player.kneel', 15, 'it ending'); await both('GAME.missionState().i === 1', 40, 'the mission going on');
  for (const [p, n] of [[pair.host, 'host'], [pair.guest, 'guest']]){ const heard = await p.evaluate(() => C.heard), miss = want.filter(w => !heard.some(l => l.startsWith(w))); need(!miss.length, 'never read by the ' + n + ': ' + miss.join(' / ') + ' · ' + heard.join(' / ')); }
  need(!errors.length, [...new Set(errors)].slice(0, 2).join('\n').slice(0, 900)); console.log('ok   ramp    ' + want.length + ' lines on both');
} catch(e){ bad = e.message; console.log('FAIL ramp    ' + bad); }
await pair.close(); console.log(bad ? '\nCO-OP TAVI SMOKE FAILED' : '\nTavi is met by two'); process.exit(bad ? 1 : 0);
