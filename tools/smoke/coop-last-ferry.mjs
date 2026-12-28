// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST FERRY FOR TWO (tools/smoke/last-ferry.mjs is it alone): a Jedi hosts and an ARC trooper is the guest, or the other way round, on
// the BUILT game with the drawing off, in real time. The boat is in the same place on both screens, either of them can turn a winch, the
// trooper's one man and the Jedi's call each do it, and both are aboard for the last crossing.
// ONLY=wall,back,aboard · HOST=jedi,trooper · GUEST=trooper,jedi,mando · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-last-ferry
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HOST = process.env.HOST || 'jedi', GUEST = process.env.GUEST || 'trooper';
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9143), errors, missions: ['refuge'], install: () => {
  Object.assign(C, { heard: [], H: () => GAME.hand.state(), N: () => GAME.lastFerry.ferryState(), W: () => GAME.front.state(), free: () => !GAME.shared.handsFull && !GAME.shared.endCam && !GAME.player.touch,
    calm(){ GAME.front.FRONT.push.first = 1e6; C.W().pushT = 1e6; C.N().calm = -1e6; for (const s of C.W().sec) s.push = null; }, whole(){ for (const p of [GAME.player]) p.hp = Math.max(p.hp, 100); } });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
} });
const { until, each } = pair, both = (fn) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn))), names = () => [[pair.host, 'host'], [pair.guest, 'guest']], ID = 'side:last-ferry';
const all = async (fn, s, what) => { for (const [p, n] of names()) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
const same = async () => { for (let k = 0; k < 12; k++){ const u = await both(() => [C.N().u, C.N().st, C.N().n]); need(Math.abs(u[0][0] - u[1][0]) < 0.06 || u[0][1] !== u[1][1], 'the boat is in two places: ' + JSON.stringify(u)); await pair.host.waitForTimeout(150); } };
const begin = async (n, z) => { await pair.start(ID, n, [HOST, GUEST]); await pair.host.evaluate((z) => C.put(-2, z), z); await pair.guest.evaluate((z) => C.put(2, z), z); };
const jedi = () => HOST === 'jedi' ? pair.host : GUEST === 'jedi' ? pair.guest : null, troop = () => HOST === 'trooper' ? pair.host : GUEST === 'trooper' ? pair.guest : null;

const PLAYS = {
  async wall(){
    await begin(0, 30); await all('C.W() && C.W().on && C.W().map === "ferryWall"', 40, 'the wall'); await all('C.N().on && !!C.N().folk && C.N().men.filter(Boolean).length === 2', 20, 'the boat and its men'); await pair.host.evaluate(() => C.calm());
    await pair.guest.evaluate(() => C.put(-34, 48.6)); await all('C.N().hands[0] === 1 && C.N().hands[1] < 1', 10, 'the guest at a winch'); await pair.guest.evaluate(() => C.put(2, 30)); await all('C.N().hands[0] < 1', 10, 'the guest leaving it');
    const t = troop(), j = jedi(); let said = [];
    if (t){ await t.evaluate(() => { GAME.G.yaw = 0; C.t0 = GAME.squad.allies.length; }); const n = await t.evaluate(() => C.t0); need(n >= 2, 'the trooper has ' + n + ' men'); await pair.host.evaluate(({ guest }) => GAME.squad.giveOrder('move', 0, { at: [-34, 48], partner: guest }), { guest: t === pair.guest }); await all('C.N().who[0] === "man" && C.N().hands[0] === 1 && C.N().hands[1] < 1', 25, 'one man of the trooper\'s at a winch'); said.push('one man'); }
    if (j){ await j.evaluate(() => GAME.battalion.callBattalion('hold')); await all('C.N().hands[0] === 1 && C.N().hands[1] === 1', 10, 'the Jedi\'s call'); said.push('the call'); }
    await all('C.N().st === "over"', 20, 'the boat leaving'); await same(); await all('C.N().n === 1', 40, 'the first of them over'); await all('C.heard.some(h => /dry ground/.test(h))', 12, 'the Commander saying so'); return said.join(', ');
  },
  async back(){ await begin(3, 50); await all('C.N().st === "back"', 20, 'it coming back'); for (const p of [pair.host, pair.guest]) await p.evaluate(() => { C.put(0, 51); }); await each(pair.host, '() => { if (!(C.t > performance.now())){ C.t = performance.now() + 1500; C.clear(); } }'); await same(); await all('C.M().i === 4', 90, 'it being in'); await each(pair.host); await all('C.N().u === 0', 10, 'the boat at the landing'); return ''; },
  async aboard(){
    await begin(4, 54); await all('C.N().on && C.N().u === 0', 20, 'the boat at the landing'); await both(() => { C.heard.length = 0; }); await pair.guest.evaluate(() => { const p = GAME.lastFerry.ferrySpot(); C.put(p[0], p[1], 0.5); });
    await all('C.H().id === "lastferry" && GAME.shared.handsFull && !!GAME.shared.endCam', 20, 'the scene beginning'); const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.6, 'they are stood in the same place');
    const L = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); await all('C.H().id !== "lastferry"', 90, 'the end of it'); for (const [p, n] of names()){ const h = await p.evaluate(() => C.heard), miss = L.filter(l => !h.some(q => q.startsWith(l.slice(0, 22)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-6).join(' / ')); }
    await all('C.free()', 10, 'hands back'); await all('GAME.G.mode === "victory" || C.M().won || !C.M().o || /aftermath|chapterdone/.test(GAME.shared.levelPhase)', 30, 'it being won'); return L.length + ' lines on both screens';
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
console.log(failed || !ran ? '\nCO-OP THE LAST FERRY SMOKE FAILED: ' + failed + ' of ' + ran : '\ntwo of them, and one boat'); process.exit(failed || !ran ? 1 : 0);
