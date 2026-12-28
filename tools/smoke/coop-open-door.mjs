// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN DOOR FOR TWO (tools/smoke/open-door.mjs is it alone): the Jedi hosts, another hero is the guest, on the BUILT game with the
// drawing off, in real time. The same line, leaders and ships on both screens, a stretch lost is lost on both, both see the tone and the
// roll through, and the same names are on the row.
// ONLY=hold,tone,charge,roll · GUEST=trooper,mando,jedi · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-open-door
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, GUEST = process.env.GUEST || 'trooper';
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9141), errors, campaign: 'jedi', hero: GUEST, install: () => {
  const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  Object.assign(C, { heard: [], vote(){ const o = document.querySelector('#chapcard.open .cc-opt[data-go="sera"]'), g = document.querySelector('#chapcard.open .cc-vote .go'); if (o && !C.voted){ C.voted = 1; o.click(); } else if (g && !(C.vt > performance.now())){ C.vt = performance.now() + 700; g.click(); } }, f(){ key('keydown'); key('keyup'); }, H: () => GAME.hand.state(), N: () => GAME.openDoor.openDoorState(), W: () => GAME.front.state(), D: GAME.openDoor.D, names: () => GAME.squad.allies.map(a => a.def && a.def.name).sort().join(),
    beat(){ const H = GAME.hand.state(); return (H.P && H.P.beats[H.i]) || {}; }, free: () => !GAME.shared.handsFull && !GAME.shared.endCam && !GAME.player.touch });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
} });
const { until, each } = pair, both = (fn) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn))), names = () => [[pair.host, 'host'], [pair.guest, 'guest']];
const all = async (fn, s, what) => { for (const [p, n] of names()) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
const read = async (lines) => { for (const [p, n] of names()){ const h = await p.evaluate(() => C.heard), miss = lines.filter(l => !h.some(q => q.startsWith(l.slice(0, 22)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-8).join(' / ')); } };
const hands = `() => { const b = C.beat(); if (b.ask && GAME.work().at && C.was !== C.H().i){ C.was = C.H().i; C.f(); } C.vote(); }`;
async function through(id){
  await each(pair.host, hands); await all(`C.H().id === '${id}' && GAME.shared.handsFull && !!GAME.shared.endCam`, 20, id + ' beginning');
  const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.6, 'they are stood in the same place');
  const L = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); await all(`C.H().id !== '${id}'`, 90, 'the end of ' + id); await read(L); await all('C.free()', 10, 'hands back'); await each(pair.host); return L.length;
}
const same = async (map) => { await all(`C.W() && C.W().on && C.W().map === '${map}' && C.W().sec.length === 3`, 40, 'the line of ' + map); await all('C.W().men.filter(m => m.side === 0).length >= 9', 20, 'men on it'); };
const lead = `() => { for (const s of C.W().sec){ const b = s.backs[s.k]; if (s.ph === 'hold' && b && b.st === 'up' && b.e && !b.e.dead && !(C.t > performance.now())){ C.t = performance.now() + 900; C.hit(b.e, 99999); } } }`;
const aloft = 'GAME.openDoor.port.ships.map(s => s.t >= 0).join()', told = (s) => both(`Object.assign(GAME.G.story, ${JSON.stringify(s)})`);

const PLAYS = {
  async hold(){
    await pair.chapter('open-door', 0); await same('longwaterHold'); await all('C.N().leads.length === 4', 15, 'whoever leads them'); await all(aloft + ' === "false,false,false"', 5, 'three ships');
    await pair.host.evaluate(() => { GAME.G.story.fallen = ['BRACKET']; GAME.G.story.needle = 'lost'; }); await all('!C.N().leads.some(l => l.who === "NEEDLE") && (GAME.G.story.fallen || []).join() === "BRACKET"', 15, 'who is lost');
    await each(pair.host, lead); await all('C.M().i === 1', 170, 'it being held'); await each(pair.host); await all(aloft + ' === "true,false,true"', 10, 'two ships away'); return '';
  },
  async tone(){
    await pair.chapter('open-door', 1); await both(() => { C.heard.length = 0; }); await all('!!C.N().set', 20, 'everybody stopping'); await each(pair.guest, '() => { if (!C.H().id){ const a = GAME.openDoor.openDoorSpot({ kind: "tone" }); C.put(a[0] + 1, a[1] + 5); } }');
    const n = await through('thetone'); await each(pair.guest); await all('C.M().i === 2', 25, 'the charge'); await all(aloft + ' === "true,true,true"', 10, 'the last ship away'); await all('!C.N().set', 10, 'the set struck'); return n + ' lines on both screens';
  },
  async charge(){
    await pair.chapter('open-door', 2); await same('longwaterCharge'); await each(pair.host, lead); await all('C.M().i === 3', 170, 'it being taken'); await each(pair.host); await all('!!GAME.walker.state()', 20, 'the walker'); return '';
  },
  async roll(){
    await pair.chapter('open-door', 3); await told({ fallen: ['BRACKET', 'LINTEL'], wick: 'lost' }); await both(() => { C.heard.length = 0; }); await pair.host.evaluate(() => GAME.skipObjective()); await all('C.M().o && C.M().o.kind === "roll"', 30, 'the roll');
    await each(pair.guest, '() => { if (!C.H().id) C.put(1, 34); C.vote(); }'); const n = await through('theroll'); await each(pair.guest); await all('!!GAME.G.story.hilt', 5, 'who has the saber'); const h = await both(() => GAME.G.story.hilt); need(h[0] === h[1], 'they were told different things: ' + h); await all('C.M().won || !C.M().o || /aftermath|chapterdone/.test(GAME.shared.levelPhase)', 40, 'the chapter closing'); return n + ' lines on both screens, to ' + h[0];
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
console.log(failed || !ran ? '\nCO-OP THE OPEN DOOR SMOKE FAILED: ' + failed + ' of ' + ran : '\nthe door is left open by two'); process.exit(failed || !ran ? 1 : 0);
