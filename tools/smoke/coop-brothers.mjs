// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BROTHERS FOR TWO (tools/smoke/brothers.mjs is it alone): the ARC trooper hosts, a Jedi is the guest, on the BUILT game with the
// drawing off. The host's hands do what a scene asks, and both screens see it and read the same words; everywhere else the guest
// counts as much: following his brother to the wall, reaching the ramp, going up to the lift door, walking down the docks.
// ONLY=night,ramp,… runs just those; GUEST=trooper for two troopers; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-brothers
import { coopPair, need } from '../coop-pair.mjs';

const BRO = 'YOUR BROTHER', CAPT = 'THE CAPTAIN', errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, GUEST = process.env.GUEST || 'jedi';
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9091), errors, campaign: 'trooper', hero: GUEST, install: () => {
  const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  Object.assign(C, { heard: [], f(){ key('keydown'); key('keyup'); }, hold(on){ key(on ? 'keydown' : 'keyup'); }, H: () => GAME.hand.state(), mate: (n) => GAME.squad.allies.find(a => a.def && a.def.name === n), done: () => /aftermath|chapterdone/.test(GAME.shared.levelPhase),
    // what the scene asks of the hands on this screen
    beat(){ const H = GAME.hand.state(); return (H.P && H.P.beats[H.i]) || {}; }, free: () => !GAME.shared.handsFull && !GAME.shared.endCam && !GAME.player.kneel && !GAME.player.touch });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
} });
const { until, each } = pair, both = (fn) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn))), names = () => [[pair.host, 'host'], [pair.guest, 'guest']];
const all = async (fn, s, what) => { for (const [p, n] of names()) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
const forget = () => both(() => { C.heard.length = 0; });
// both of them have read every one of these
const read = async (lines) => { for (const [p, n] of names()){ const h = await p.evaluate(() => C.heard), miss = lines.filter(l => !h.some(q => q.startsWith(l.slice(0, 22)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-8).join(' / ')); } };
// a scene in the host's hands: up on both screens, the guest stood to one side with nothing to do, and the two of them at the same moment of it
async function inIt(id){
  await all(`C.H().id === '${id}' && GAME.shared.handsFull && !!GAME.shared.endCam`, 20, id + ' beginning');
  const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.8, 'they are stood in the same place');
  let gap = 9; for (let n = 0; n < 40 && gap > 0.6; n++){ const [a, b] = await both(() => C.H().t); gap = Math.abs(a - b); await pair.host.waitForTimeout(80); } need(gap <= 0.6, 'the two screens stay ' + gap.toFixed(2) + ' s apart');
}
const hands = `() => { const b = C.beat(); if (b.ask && GAME.work().at && C.was !== C.H().i){ C.was = C.H().i; C.f(); } }`;   // (once for each thing it asks)
async function vote(pick, what){
  await all(() => !!document.querySelector('#chapcard.open .cc-choice'), 40, 'being asked ' + what); await both(`document.querySelector('#chapcard.open [data-go="${pick}"]').click()`);
  await all(() => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return !document.querySelector('#chapcard.open .cc-choice'); }, 40, 'their pick settling');
}
const lines = () => pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say));
// a scene that has begun, played to its end by the host's hands and read by both
async function through(id, s = 90){ await each(pair.host, hands); await inIt(id); const L = await lines(); await all(`C.H().id !== '${id}'`, s, 'the end of ' + id); await read(L); return L.length; }
// both of them stood by a spot of the frame it is played in, the guest nearer
const stand = (x, z) => Promise.all([each(pair.host, `() => { if (!C.H().id) C.put(${x} + 1.4, ${z}); }`), each(pair.guest, `() => { if (!C.H().id) C.put(${x}, ${z}); }`)]);

const neither = () => { GAME.G.unlocked.artillery = GAME.G.unlocked.launcher = false; };
const PLAYS = {
  // he is on both screens, he leads both of them, and it is the same midnight on both
  async night(){
    await pair.chapter('order', 0); await forget(); await all(`!!C.mate('${BRO}')`, 30, 'your brother'); await until(pair.guest, () => GAME.missionState().markers.some(m => m.visible), 12, 'the guest being shown where to'); await pair.guest.evaluate(() => { C.wait = false; setTimeout(() => { C.wait = true; }, 12000); });   // (and further on the guest stops following: he goes on with whoever comes)
    await each(pair.guest, `() => { const m = GAME.missionState().markers.find(m => m.visible); if (m && !C.H().id && !C.wait) C.put(m.position.x, m.position.z); }`);
    await each(pair.host, `() => { const N = GAME.trooper.midnight(), m = N.mark; if (C.H().id) return (${hands})(); if (N.st === 'fight') C.clear(); else if (m) C.put(m.position.x + 0.8, m.position.z); if (/stack|front/.test(N.st) && !(C.t > performance.now())){ C.t = performance.now() + 400; C.f(); } }`);
    await until(pair.host, () => C.H().id === 'midnight', 150, 'the last wall'); await pair.guest.evaluate(() => { C.wait = false; }); await each(pair.host, hands); await inIt('midnight'); const n = await lines(); await all('C.H().id === "ruin"', 60, 'the ruin'); await all(`!C.mate('${BRO}')`, 6, 'him being gone'); await read(n);
    const m = await lines(); await all('!C.H().id', 60, 'the end of it'); await read(m); await all('C.free()', 10, 'hands back'); await until(pair.guest, () => C.M().i === 1, 25, 'the guest going on'); return n.length + m.length + ' lines on both screens';
  },
  // he kneels for both, and the guest is the one who makes the ramp
  async ramp(){
    await pair.chapter('mustafar', 3); await forget(); await each(pair.host, '() => { const f = C.M().s && C.M().s.foe; if (f && f.state !== "spawn" && !C.H().id){ if (f.hpFloor) f.hp = f.hpFloor; else C.hit(f, 200, 0); } }'); await until(pair.host, () => C.H().id === 'knee', 60, 'his knee'); await through('knee');
    await all('GAME.trooper.ramp().st === "run"', 20, 'the run'); await each(pair.host); await pair.guest.evaluate(() => { C.t0 = performance.now(); C.way = null; }); await each(pair.guest, '() => { const d = GAME.trooper.ramp().def, now = performance.now(), s = Math.min(0.2, (now - C.t0) / 1000); C.t0 = now; if (!d || C.H().id) return; const p = C.P(), to = [d.at[0], d.at[1] + 7.6]; if (!C.way) C.way = GAME.navRoute(p.x, p.z, to[0], to[1], 0, 60000) || [to]; let w = C.way[0] || to, l = Math.hypot(w[0] - p.x, w[1] - p.z); if (l < 0.3 && C.way.length > 1){ C.way.shift(); w = C.way[0]; l = Math.hypot(w[0] - p.x, w[1] - p.z); } const v = Math.min(l, 8 * s) / (l || 1); C.put(p.x + (w[0] - p.x) * v, p.z + (w[1] - p.z) * v); if (!(C.t > now)){ C.t = now + 300; C.f(); } }');
    await until(pair.host, () => C.H().id === 'onramp', 40, 'the ramp'); await each(pair.host, hands); await all('!C.H().id', 60, 'the end of it'); await all('C.free()', 10, 'hands back'); await all('GAME.missionState().won || !GAME.missionState().o || C.done()', 40, 'the chapter closing'); return 'the guest made the ramp';
  },
  // cut loose on both
  async loose(){
    await pair.chapter('chase', -2); await forget(); await all('C.M().o && C.M().o.kind === "loose"', 20, 'him on his knees'); const [x, z] = await pair.host.evaluate(() => C.M().o.at); await stand(x, z); await until(pair.host, () => C.H().id === 'loose', 25, 'going up to him'); const n = await through('loose'); await all('C.free()', 10, 'hands back'); await until(pair.host, () => (C.M().o || {}).kind === 'corps' || C.done(), 40, 'what comes after it'); return n + ' lines on both screens';
  },
  // WHO DO YOU WANT TO BE: the host's to answer, and both see who comes, who stands where and what he takes. A guest's own trooper is asked on their own card
  async corps(){
    await pair.chapter('chase', 3); await forget(); await both(neither); await pair.host.evaluate(() => GAME.skipObjective()); await all('C.M().o && C.M().o.kind === "corps"', 30, 'the Captain asking'); await all('GAME.trooper.corps().X && GAME.trooper.corps().X.men.length === 3', 15, 'three men off the ridge');
    await all('GAME.trooper.corps().open', 90, 'both places being open'); need(await pair.guest.evaluate(() => { const { men } = GAME.trooper.corps().X, a = men.map(m => m.F.g.position); return Math.hypot(a[0].x - a[2].x, a[0].z - a[2].z) < 5; }), 'they aren\'t in their line on the guest\'s screen');
    const [x, z] = await pair.host.evaluate(() => { const A = GAME.trooper.corps().A, c = Math.cos(A.yaw), n = Math.sin(A.yaw); return [A.x + 3.9 * c + 0.4 * n, A.z - 3.9 * n + 0.4 * c]; });
    await pair.guest.evaluate(([x, z]) => { C.put(x, z); C.f(); }, [x, z]); await pair.host.waitForTimeout(1500); need(!(await pair.host.evaluate(() => C.H().id)), 'the guest answered for him');
    await each(pair.host, `() => { if (!C.H().id && !GAME.trooper.corps().way){ C.put(${x}, ${z}); if (!(C.t > performance.now())){ C.t = performance.now() + 500; C.f(); } } }`); await until(pair.host, () => C.H().id === 'corps', 20, 'taking the place'); const n = await through('corps'); await all('C.free()', 10, 'hands back');
    need(await pair.host.evaluate(() => GAME.G.unlocked.launcher && !GAME.G.unlocked.artillery && GAME.G.story.corps === 'commando'), 'the host isn\'t one of them'); need(!(await pair.guest.evaluate(() => GAME.G.unlocked.launcher)), 'it gave the guest his power'); await all('GAME.missionState().won || !GAME.missionState().o || C.done()', 40, 'the chapter closing'); return n + ' lines on both screens';
  },
  // THE WORD: his to give, the same three beside both of them, and it goes up on both screens
  async word(){
    await pair.chapter('spearhead', 0, { corps: 'commando' }, { artillery: false, launcher: true }); await each(pair.host, hands); await inIt('word'); await all('["STAVE", "RUNG", "COG"].every(n => !!C.mate(n))', 20, 'Harrow Squad'); need(await pair.guest.evaluate(() => ['STAVE', 'RUNG', 'COG'].every(n => C.mate(n).def.hero === 'trooper')), 'the guest sees somebody else in their armour');
    await all('C.H().id !== "word"', 60, 'the end of it'); await all('C.free()', 10, 'hands back'); await all('C.M().o && C.M().o.kind === "front"', 30, 'the front'); const k = await pair.host.evaluate(() => GAME.front.state().sec.map(s => s.k + s.ph).join()); need(k === '0hold,0hold,0hold', 'the guns fell by themselves: ' + k); return 'three with them';
  },
  // the secret is for both, and he goes in with both
  async door(){
    await pair.chapter('exegol', 2); await forget(); const [x, z] = await pair.host.evaluate(() => { const m = GAME.shared.signalMast; return [m.x - 0.55, m.z - 5.4]; }); await until(pair.host, () => GAME.trooper.liftDoor().st === 'go', 20, 'the stack'); await stand(x, z); await until(pair.host, () => C.H().id === 'liftdoor', 25, 'the stack forming');
    const n = await through('liftdoor'); await all('C.M().o && C.M().o.kind === "duel"', 30, 'the last fight'); await all(`!!C.mate('${CAPT}')`, 20, 'the Captain beside them'); await all('C.free()', 10, 'hands back'); return n + ' lines on both screens';
  },
  // the order is the troopers' own: on each trooper's screen, and never on anybody else's
  async order(){
    await pair.chapter('exegol', 3); await forget(); await until(pair.host, () => !!GAME.finale && !GAME.G.cutscene, 40, 'the Marshal'); await until(pair.guest, () => !!GAME.finale, 20, 'the Marshal on the guest\'s screen'); await stand(3, 6);
    await each(pair.host, '() => { const e = GAME.finale; C.put(4, 6); if (e && !GAME.orderInfo() && !(C.t > performance.now())){ C.t = performance.now() + 120; if (e.hpFloor) e.hp = Math.min(e.hp, e.hpFloor + 2); C.hit(e, 60); } }');
    await until(pair.host, () => GAME.orderInfo() && GAME.orderInfo().at === 'hold', 90, 'his last order'); await pair.host.evaluate(() => { for (const m of GAME.orderInfo.now().men) m.k = 5; }); await until(pair.host, () => !!GAME.reach(), 25, 'it turning on the host');
    const two = GUEST === 'trooper'; if (two) await until(pair.guest, () => !!GAME.reach(), 12, 'it turning on the other trooper'); else need(!(await pair.guest.evaluate(() => { const r = GAME.reach(); return !!r && document.body.classList.contains('ordered'); })), 'a Jedi has an order in their head');
    await all('!GAME.reach()', 60, 'it letting go'); await until(pair.host, () => !GAME.orderInfo(), 30, 'the end of it'); await all('!document.body.classList.contains("ordered") && !GAME.shared.heldPace', 10, 'nothing left of it'); return two ? 'on both troopers\' screens' : 'the trooper\'s alone';
  },
  // whoever was warned is there on both
  async list(){
    await pair.chapter('spearhead', 2, { halcyon: 'warned' }); await forget(); const [x, z] = await pair.host.evaluate(() => C.M().o.at); await stand(x, z - 2); await pair.host.evaluate(() => { C.M().s.prog = C.M().o.time * 0.3; }); await all('!!C.mate("ODDS") && !!C.mate("HALF") && !!C.mate("TIN")', 60, 'the three of them'); await all('C.heard.some(l => /Somebody sent us a warning/.test(l))', 20, 'them saying why'); return 'three more on both screens';
  },
  // the guest walks down with him, and both see the last of it
  async docks(){
    await pair.chapter('exegol', 3, { halcyon: 'warned', vorn: 'took' }); await forget(); await until(pair.host, () => !!GAME.finale && !GAME.G.cutscene, 40, 'the Marshal'); await until(pair.guest, () => !!GAME.finale, 20, 'the Marshal on the guest\'s screen');
    await pair.host.evaluate(() => { for (const e of C.live()) if (e !== GAME.finale) C.hit(e, 99999); GAME.finaleMove('defeat', 3); }); await all(() => !!GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait', 40, 'him on his knees'); await vote('home', 'what becomes of him');
    await all('GAME.docks.state().st === 2', 45, 'the morning a year later'); const A = await pair.host.evaluate(() => { const a = GAME.docks.state().A; return [a.x, a.z]; });
    await each(pair.host, `() => { if (GAME.docks.state().st === 2) C.put(${A[0]} - 3, ${A[1]} - 9); }`); await each(pair.guest, `() => { if (GAME.docks.state().st === 2) C.put(${A[0]} - 0.4, ${A[1]} - 1.1); }`); await all('C.H().id === "docks"', 30, 'the door'); await both(() => { C.leave = true; }); await each(pair.host, hands); await inIt('docks'); const L = await lines();
    await all(() => /YEAR LATER/.test((document.querySelector('#chapcard.open') || {}).textContent), 90, 'the last page'); await read(L); await both(() => { C.leave = false; }); await all(() => GAME.G.mode === 'victory', 25, 'the win'); await pair.part(); return L.length + ' lines on both screens, and the guest got there first';
  },
};
let failed = 0, ran = 0;
for (const k of Object.keys(PLAYS)) if (!ONLY || ONLY.includes(k)){
  const t0 = Date.now(), e0 = errors.length; let say = '', ok = true; ran++;
  try { say = await PLAYS[k](); } catch(e){ ok = false; say = e.message; }
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok){ failed++; await pair.part(); } console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(7) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
}
await pair.close();
console.log(failed || !ran ? '\nCO-OP BROTHERS SMOKE FAILED: ' + failed + ' of ' + ran : '\nhis story plays through for two');
process.exit(failed || !ran ? 1 : 0);
