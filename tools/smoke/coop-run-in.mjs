// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RUN-IN FOR TWO (tools/smoke/run-in.mjs is it alone): the Jedi hosts and somebody else is the guest, on the BUILT game with the
// drawing off. The end of each mission that walks straight into its trial: whoever gives the trial is on the guest's screen too, waiting
// where the host's has them · the host walks over · the entrance plays on both screens with no card, page or old picture left up on
// either · both stand near the duel, on its field, and the guest is off the ship.
// ONLY=refuge,lothal,hoth runs just those; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-runin
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, fails = [];
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9093), errors, campaign: 'jedi', hero: 'trooper', install: () => {
  const q = (s) => document.querySelector(s);
  Object.assign(C, { pages: [], scene: false, mate: (n) => GAME.squad.allies.find(a => (a.def && a.def.name === n) || a.name === n), id: () => (GAME.chapters()[GAME.G.chapter] || {}).id });
  setInterval(() => { for (const [k, s] of [['card', '#chapcard.open'], ['power', '#abilitycard.open'], ['form', '#meditate.open'], ['upgrades', '#skilltree[style*="flex"]']]) if (q(s) && C.pages.at(-1) !== k) C.pages.push(k); }, 15);
  let on = GAME.G.cutscene; Object.defineProperty(GAME.G, 'cutscene', { configurable: true, enumerable: true, get: () => on, set(v){ on = v; if (v) C.scene = true; } });   // (skipped within a frame or two of beginning)
} });
const both = (fn, a) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn, a)));
const WAYS = [{ id: 'refuge', who: 'TARN ODO', trial: 'trial-first' }, { id: 'lothal', who: 'SERA QUILL', trial: 'trial-acrobat' }, { id: 'hoth', who: 'GENERAL KAST', trial: 'trial-knight' }];
async function way(w){
  await pair.chapter(w.id, -1);
  const { host, guest } = pair, until = pair.until;
  await until(guest, `!!C.mate('${w.who}')`, 20, w.who + ' on the guest\'s screen');
  // (Sera's ends on a ship: really flown, with both aboard, or there is none to come down from)
  if (w.id === 'lothal'){
    await pair.each(host, '() => { C.clear(); if (GAME.endings().taken) return; if (!GAME.hand.state().id) C.put(0.4, -27.4); if (GAME.work().at && !(C.t > performance.now())){ C.t = performance.now() + 400; for (const k of ["keydown", "keyup"]) document.dispatchEvent(new KeyboardEvent(k, { key: "f", code: "KeyF", bubbles: true })); } }');   // (called by her name, and helped up)
    await until(host, () => GAME.endings().taken, 60, 'the child being found');
    await host.evaluate(() => { const M = GAME.missionState(); M.s.t = Math.max(M.s.t || 0, M.o.time - 6); });
    for (const p of [host, guest]) await pair.each(p, '() => { GAME.G.spawnQueue.length = 0; if (GAME.endings().st < 3 && GAME.shared.levelPhase === "mission") C.put(0, 26.6); if (!GAME.G.coopGuest) C.clear(); }');
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.shared.riding, 45, 'the ship taking up the ' + n);
    await pair.each(guest);
  } else await pair.each(host, '() => { if (GAME.shared.levelPhase === "mission" && !(C.t > performance.now())){ C.t = performance.now() + 700; GAME.skipObjective(); C.clear(); } }');
  await until(host, () => GAME.shared.levelPhase === 'aftermath', 60, 'the walk after it'); await pair.each(host);
  await both(() => { C.pages.length = 0; C.scene = false; C.leave = true; });
  await until(host, () => !!GAME.calmTarget(), 30, 'the marker');
  await pair.each(host, '() => { const t = GAME.calmTarget(); if (t && C.dist(t) > 1.5){ const p = C.P(), d = C.dist(t), k = Math.min(1, 0.12 / d); C.put(p.x + (t.x - p.x) * k, p.z + (t.z - p.z) * k, p.y); } }');
  await until(host, `(() => { const t = GAME.calmTarget(); return t && C.dist(t) < 2; })()`, 30, 'the host getting there');
  const [a, b] = await both((n) => { const g = C.mate(n); return g && [g.group.position.x, g.group.position.z]; }, w.who);
  need(a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.5, w.who + ' is somewhere else on the guest\'s screen: ' + a + ' / ' + b);
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, `C.id() === '${w.trial}' && C.scene`, 40, 'the entrance on the ' + n + '\'s screen');
  await pair.each(host);
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => !GAME.G.cutscene && C.live().length > 0, 30, 'the duel on the ' + n + '\'s screen');
  await host.waitForTimeout(1000);   // (a frame or two for the old picture to go, well short of the 5 s it may stay at most)
  const s = await both(() => ({ pages: C.pages.join(), veil: +(document.querySelector('#doorfade') || { style: {} }).style.opacity || 0, d: C.dist(C.live()[0].group.position), y: C.P().y, seen: GAME.player.group.visible, cam: !!GAME.shared.endCam }));
  s.forEach((o, i) => { const n = i ? 'guest' : 'host'; need(!o.pages, 'on the ' + n + '\'s screen something came up between the two: ' + o.pages); need(o.veil < 0.05, 'the ' + n + '\'s picture is still dark'); need(o.d < 20 && o.seen && !o.cam, 'the ' + n + ' is not at the duel: ' + JSON.stringify(o)); });
  await both(() => { C.leave = false; });
  console.log('✓ ' + w.id + ' into ' + w.trial + ': ' + w.who + ' and the entrance on both screens, nothing between');
}
for (const w of WAYS) if (!ONLY || ONLY.includes(w.id)) try { await way(w); } catch(e){ fails.push(w.id + ': ' + e.message); console.log('✗ ' + w.id + ': ' + e.message); await pair.part(); }
if (errors.length) fails.push([...new Set(errors)].slice(0, 4).join('\n'));
await pair.close();
console.log(fails.length ? 'CO-OP RUN-IN FAILED\n' + fails.join('\n') : 'CO-OP RUN-IN OK');
process.exit(fails.length ? 1 : 0);
