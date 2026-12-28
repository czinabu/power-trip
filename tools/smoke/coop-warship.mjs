// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARSHIP FOR TWO (tools/smoke/warship.mjs is it alone): Act IV with the host's hero and another's, on the BUILT game with the
// drawing off, in real time. The guns fire on both screens, the same number of them; the guest walks up to the empty hold and both
// read what it says to the host's hero; both stand on the steps with Kast, and both runs remember what she gave.
// ONLY=guns,hold,steps · HOST=jedi,mando,trooper · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-warship
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HOST = process.env.HOST || 'trooper', GUEST = { jedi: 'mando', mando: 'trooper', trooper: 'jedi' }[HOST];
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9171), errors, campaign: HOST, hero: GUEST, install: () => {
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  Object.assign(C, { heard: [], fired: [], F, H: () => GAME.hand.state(), N: () => GAME.warship.state(), Q: () => GAME.quiet.state(), D: GAME.warship.D, free: () => !GAME.shared.handsFull && !GAME.shared.endCam && !GAME.player.touch });
  let was = null; setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); const S = C.N().shot; if (S && S !== was){ was = S; C.fired.push(S.n); } }, 15);
} });
const { until, each } = pair, names = () => [[pair.host, 'host'], [pair.guest, 'guest']], both = (fn) => Promise.all(names().map(([p]) => p.evaluate(fn)));
const all = (fn, s, what) => Promise.all(names().map(([p, n]) => until(p, fn, s, 'on the ' + n + '\'s screen: ' + what)));
const read = async (lines) => { for (const [p, n] of names()){ const h = await p.evaluate(() => C.heard), miss = lines.filter(l => !h.some(q => q.startsWith(l.slice(0, 20)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-9).join(' / ')); } };
// whatever the scene asks, answered on every screen that is asked: held down for as long as it is wanted, or a press
const hands = `() => { const h = C.H(), b = h.P && h.P.beats[h.i]; if (b && b.ask && GAME.work().at){ if (b.hold){ if (C.down !== h.i){ C.down = h.i; C.F('keydown'); } } else if (C.was !== h.i){ C.was = h.i; C.F('keydown'); C.F('keyup'); } } else if (C.down != null){ C.down = null; C.F('keyup'); } }`;
const chapter = async (i, story = {}) => { if (!pair.host) await pair.meet(); await pair.host.evaluate(() => { GAME.G.storyHero = 'gate'; GAME.G.actTwo = null; }); await pair.chapter('gate-warship', i, story); };

const PLAYS = {
  async guns(){
    await chapter(1); await both(() => { C.fired.length = 0; GAME.squad.clearSquad(); }); await each(pair.host, '() => C.clear()'); await all('C.fired.length >= 1', 45, 'the first of them'); await pair.host.evaluate(() => { const c = C.M().s.cons[0]; c.prog = 99; C.put(c.x, c.z, c.def.y || 0); });
    await until(pair.host, () => C.M().s.cons.filter(c => c.done).length >= 1, 20, 'one coupling cut'); await all('C.fired.at(-1) < 3', 60, 'one gun fewer'); await pair.host.waitForTimeout(400); const f = await both(() => C.fired.join()); need(f[0] === f[1], 'not the same guns: ' + f.join(' / ')); await each(pair.host); return 'salvos of ' + f[0];
  },
  async hold(){
    await chapter(2); await all('C.M().o && C.M().o.kind === "cradle"', 20, 'the hold'); await both(() => { C.heard.length = 0; }); await each(pair.host, hands); await each(pair.guest, `() => { if (!C.H().id && !C.met) C.put(-17, 26.4); else C.met = 1; (${hands})(); }`);
    await all('C.H().id === "cradle" && !!GAME.shared.endCam', 20, 'it beginning, with the guest at it'); const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.6, 'they are stood in the same place');
    const L = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)), own = await pair.guest.evaluate((h) => C.D.CRADLE.says[h].map(l => l.say), HOST); need(own.every(l => L.includes(l)), 'he talks to somebody else: ' + L.join(' / '));
    await all('C.H().id !== "cradle"', 90, 'the end of it'); await read(L); await all('C.free()', 10, 'hands back'); await all('C.M().i === 3 && C.M().o && C.M().o.kind === "hold"', 30, 'the shuttle'); await all('!C.N().mood', 15, 'the light coming back'); await each(pair.host); await each(pair.guest); return L.length + ' lines on both screens';
  },
  async steps(){
    await chapter(0); await both(() => { C.leave = true; }); await all('GAME.G.cutscene || GAME.G.cardUp ? (C.still = 0, false) : (C.still = (C.still || 0) + 1) > 20', 60, 'the chapter settling'); await both(() => { GAME.clearComms(); C.heard.length = 0; });
    need(await pair.host.evaluate(() => GAME.quiet.start()), 'it doesn\'t begin'); await all('C.H().id === "quiet"', 40, 'it coming up'); const L = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); await each(pair.host, hands);
    await all('!C.Q().st && !C.H().id', 100, 'it ending'); await read(L); await all('GAME.G.story.kast === "held" && GAME.G.quietDone === GAME.G.chapter', 5, 'what she gave'); const w = await both(() => { GAME.G.story.gate = 'kept'; return GAME.gate.epilogue().parts[0].t; }); need(w.every(t => /lightsaber/.test(t)), 'the endings: ' + w.join(' / ')); await each(pair.host); return L.length + ' lines on both screens';
  },
};
let failed = 0, ran = 0;
for (const k of Object.keys(PLAYS)) if (!ONLY || ONLY.includes(k)){
  const t0 = Date.now(), e0 = errors.length; let say = '', ok = true; ran++;
  try { say = await PLAYS[k](); } catch(e){ ok = false; say = e.message; }
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok){ failed++; await pair.part(); } console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(8) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
}
await pair.close();
console.log(failed || !ran ? '\nCO-OP WARSHIP SMOKE FAILED: ' + failed + ' of ' + ran : '\nthe two of you are off that ship'); process.exit(failed || !ran ? 1 : 0);
