// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AFTER YOU FOR TWO (tools/smoke/after-you.mjs is it alone): the Jedi hosts, another hero is the guest, on the BUILT game with the drawing
// off, in real time. The guest can do the looking, both read the same scenes, the same wall stands on both screens and the guest holds half
// of it, and the ship leaves both.
// ONLY=search,wall,landing,ramp · GUEST=trooper,mando,jedi · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-after-you
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, GUEST = process.env.GUEST || 'mando';
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9131), errors, campaign: 'jedi', hero: GUEST, install: () => {
  const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  Object.assign(C, { heard: [], f(){ key('keydown'); key('keyup'); }, H: () => GAME.hand.state(), N: () => GAME.afterYou.state(), W: () => GAME.front.state(), D: GAME.afterYou.D, names: () => GAME.squad.allies.map(a => a.def && a.def.name).sort().join(),
    beat(){ const H = GAME.hand.state(); return (H.P && H.P.beats[H.i]) || {}; }, free: () => !GAME.shared.handsFull && !GAME.shared.endCam && !GAME.player.touch });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
} });
const { until, each } = pair, both = (fn) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn))), names = () => [[pair.host, 'host'], [pair.guest, 'guest']];
const all = async (fn, s, what) => { for (const [p, n] of names()) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
const read = async (lines) => { for (const [p, n] of names()){ const h = await p.evaluate(() => C.heard), miss = lines.filter(l => !h.some(q => q.startsWith(l.slice(0, 22)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-8).join(' / ')); } };
const hands = `() => { const b = C.beat(); if (b.ask && GAME.work().at && C.was !== C.H().i){ C.was = C.H().i; C.f(); } }`;
async function through(id){
  await each(pair.host, hands); await all(`C.H().id === '${id}' && GAME.shared.handsFull && !!GAME.shared.endCam`, 20, id + ' beginning');
  const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.6, 'they are stood in the same place');
  const L = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); await all(`C.H().id !== '${id}'`, 90, 'the end of ' + id); await read(L); await all('C.free()', 10, 'hands back'); await each(pair.host); return L.length;
}
const same = async (map) => { await all(`C.W() && C.W().on && C.W().map === '${map}' && C.W().sec.length === 2`, 40, 'the line of ' + map); await all('C.W().men.filter(m => m.side === 0).length >= 5', 20, 'men on it'); };
const lead = `() => { for (const s of C.W().sec){ const b = s.backs[s.k]; if (s.ph === 'hold' && b && b.st === 'up' && b.e && !b.e.dead && !(C.t > performance.now())){ C.t = performance.now() + 900; C.hit(b.e, 99999); } } }`;

const PLAYS = {
  async search(){
    await pair.chapter('after-you', 0); await all('C.M().o && C.M().o.kind === "reach"', 30, 'the search'); await both(() => { C.heard.length = 0; }); await all('C.N().things && C.N().lit === 0', 10, 'the prints, and no lamps');
    for (let k = 0; k < 3; k++){ await until(pair.guest, () => C.M().markers.some(m => m.visible), 12, 'the guest being shown where to'); await pair.guest.evaluate(k => { C.put(...C.D.SEARCH.signs[k].at); }, k); await pair.guest.waitForTimeout(900);
      await each(pair.guest, `() => { if (!(C.t > performance.now()) && !C.H().id){ C.t = performance.now() + 500; C.f(); } }`); await until(pair.host, k < 2 ? `C.N().k > ${k}` : 'C.H().id === "doorkeepers"', 15, 'the guest looking at ' + k); await each(pair.guest); }
    const n = await through('doorkeepers'); await all('C.M().i === 1', 25, 'the wall'); await all('C.names() === "HINGE,WICK"', 20, 'the two beside you'); await all('C.N().lit === 1', 10, 'the lamps'); await same('sallowYard'); return n + ' lines on both screens';
  },
  async wall(){
    await pair.chapter('after-you', 1); await same('sallowYard'); await each(pair.guest, '() => C.put(16, -8.4)'); await each(pair.host, lead); await until(pair.host, 'C.W().sec.some(s => s.left < 3)', 40, 'an attack fewer');
    await all('C.M().i === 2', 150, 'it being held'); await same('sallowLanding'); await each(pair.host); await each(pair.guest); const m = await both(() => C.W().men.filter(m => m.side === 0).length); need(Math.abs(m[0] - m[1]) <= 3, 'not the same men: ' + m); return 'then the landing, ' + m + ' men';
  },
  async landing(){
    await pair.chapter('after-you', 2); await same('sallowLanding'); await all('C.W().sec.map(s => s.backs[0].kind).sort().join() === "gun,shield"', 10, 'a gun and a shield'); await each(pair.host, lead); await all('C.M().i === 3', 150, 'it being taken'); await each(pair.host); return '';
  },
  async ramp(){
    await pair.chapter('after-you', 3); await all('C.M().o && C.M().o.kind === "ramps"', 30, 'the ramp'); await both(() => { C.heard.length = 0; }); await each(pair.guest, '() => { if (!C.H().id) C.put(C.D.RAMP.at.x, C.D.RAMP.at.z); }'); const n = await through('sixteen'); await each(pair.guest);
    await all('!GAME.shared.refugeShip || !GAME.shared.refugeShip.group.visible || GAME.shared.refugeShip.group.position.y > 6', 20, 'the ship gone'); await all('C.M().won || !C.M().o || /aftermath|chapterdone/.test(GAME.shared.levelPhase)', 40, 'the chapter closing'); return n + ' lines on both screens';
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
console.log(failed || !ran ? '\nCO-OP AFTER YOU SMOKE FAILED: ' + failed + ' of ' + ran : '\nthe door is held by two'); process.exit(failed || !ran ? 1 : 0);
