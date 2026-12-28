// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RUN-IN SMOKE TEST (game/run-in.js): each of the Jedi's missions that walks straight into its trial, on the BUILT game with its frames
// stepped by hand. For each: whoever gives the trial is in the mission (Tarn keeps the ramp, Sera comes out of the cells, Kast is in the
// trench) · with no marker and no prompt they come over to you · that brings up the duel's entrance with no card and no page before it,
// the trial's talk said in it, on the trial's own field · the old picture is gone once it's up · what the mission handed over is shown at the trial's close · a fall in the
// trial comes back to its start with no card · and the trial begun any other way (a loaded save) opens on its card.
// ONLY=refuge,lothal,hoth runs just those; SHOTS=dir saves a picture of each moment.
//   npm run build && npm run smoke:runin
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { mkdirSync } from 'fs';

const SHOTS = process.env.SHOTS, ONLY = process.env.ONLY && process.env.ONLY.split(','), errs = [], fails = [];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const browser = await launchSimBrowser(), page = await steppedPage(browser, 'jedi', errs);
if (SHOTS) await page.addStyleTag({ content: '#overlay{display:none!important}' });
await page.evaluate(() => {
  const timers = new Map(); let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  const { G, player } = GAME, q = (s) => document.querySelector(s), frame = window.__frame;
  window.__frame = () => R.draw ? __drawn(frame) : frame();
  const R = window.R = {
    pages: [], look(){ for (const [k, s] of [['card', '#chapcard.open'], ['power', '#abilitycard.open'], ['form', '#meditate.open'], ['upgrades', '#skilltree[style*="flex"]']]) if (q(s) && R.pages.at(-1) !== k) R.pages.push(k); },
    // a frame, scenes left to play unless told to skip them
    step(n = 1, skip = false){ for (let i = 0; i < n; i++){ if (skip && G.cutscene) GAME.cutscene.skipScene(); G.paused = false; if (!R.hurt) player.hp = Math.max(player.hp, 100); __frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); R.look(); } },
    until(fn, n, skip){ for (let i = 0; i < n; i++){ if (fn()) return true; R.step(1, skip); } return !!fn(); },
    tidy(){ for (const s of ['#chapcard.open [data-go]', '#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn']){ const b = q(s); if (b){ b.click(); return; } } if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); },
    id: () => GAME.chapters()[G.chapter].id, mate: (n) => GAME.squad.allies.find(a => a.name === n),
    at: (i) => { const m = GAME.missionState(); return m.i === i && m.o; },
    begin(id){ G.storyHero = null; G.actTwo = 'lothal'; G.story = {}; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id)); },
    now: () => ({ id: R.id(), phase: GAME.shared.levelPhase, scene: G.cutscene, calm: GAME.calmTarget(), at: [T.P().x, T.P().y, T.P().z].map(v => +v.toFixed(1)), M: GAME.missionState().i, o: (GAME.missionState().o || {}).kind, pages: R.pages.join() }),
  };
});
let n = 0;
async function shot(name, face){ if (!SHOTS) return; await page.setViewportSize({ width: 960, height: 540 }); await page.evaluate((who) => { const a = who && R.mate(who); window.dispatchEvent(new Event('resize')); if (a){ GAME.G.yaw = Math.atan2(a.group.position.x - T.P().x, a.group.position.z - T.P().z) + 0.3; GAME.G.pitch = 0.05; R.step(20); } __drawn(() => R.step(2)); }, face); await page.screenshot({ path: SHOTS + '/' + String(++n).padStart(2, '0') + '-' + name + '.jpg', type: 'jpeg', quality: 85 }); }
const need = async (ok, why) => { if (!ok) throw new Error(why + ' · ' + JSON.stringify(await page.evaluate(() => R.now()))); };
const go = (fn, a) => page.evaluate(fn, a);

const WAYS = [
  { id: 'refuge', who: 'TARN ODO', trial: 'trial-first', seen: 0, post: [3.4, 11.4] },
  { id: 'lothal', who: 'SERA QUILL', trial: 'trial-acrobat', seen: 2 },
  { id: 'hoth', who: 'GENERAL KAST', trial: 'trial-knight', seen: 0, door: true },
];
async function way(w){
  await go((id) => { R.pages.length = 0; R.begin(id); }, w.id);
  await need(await go(() => R.until(() => { R.tidy(); return !document.querySelector('#chapcard.open') && !GAME.G.cardUp && GAME.missionState().o; }, 1500, true)), 'the mission never began');
  // with you in the mission
  const last = await go(() => GAME.missionState().def.objectives.length - 1);
  for (let i = 0; i <= last; i++){
    await need(await go((i) => R.until(() => { R.tidy(); if (GAME.hand.state().id === 'tavimeet') GAME.skipObjective(); return R.at(i); }, 2400, true), i), 'objective ' + i + ' never began');
    await go(() => R.step(60, true));
    const m = await go((who) => { const a = R.mate(who); return a && { x: a.group.position.x, z: a.group.position.z }; }, w.who);
    await need(!!m === i >= w.seen, w.who + (m ? ' is there already' : ' is not there') + ' at objective ' + i);
    if (m && w.post) await need(Math.hypot(m.x - w.post[0], m.z - w.post[1]) < 9, 'Tarn left the ramp: ' + JSON.stringify(m));
    if (m && i === w.seen) await shot(w.id + '-with-you', w.who);
    // Sera's ends on a ship: really flown, or there is no ship to come down from
    if (w.id === 'lothal' && i === last) await go(() => { const o = GAME.missionState().o; GAME.G.spawnQueue.length = 0; T.clear(); T.put(o.prize.at[0], o.prize.at[1]);
      R.until(() => { T.clear(); GAME.G.spawnQueue.length = 0; const M = GAME.missionState(); if (M.s && M.s.phase === 'run') { M.s.t = Math.max(M.s.t, o.time - 5); T.put(0, 28); } if (M.s && M.s.phase === 'board') T.put(0, 26.5); return M.won || M.over; }, 3600, true); });
    else await go(() => { const o = GAME.missionState().o; if (o.foe) R.until(() => (GAME.missionState().s || {}).foe, 600, true); GAME.skipObjective(); });
  }
  await need(await go(() => R.until(() => { GAME.G.spawnQueue.length = 0; if (GAME.shared.levelPhase === 'mission') T.clear(); return GAME.shared.levelPhase === 'aftermath'; }, 1500, true)), 'no walk after it');
  await go(() => { R.pages.length = 0; });
  // no marker and no prompt; they put the blade away and come to you, wherever you go
  await go(() => R.step(70)); await shot(w.id + '-over', w.who);
  const met = await go(([who, t, draw]) => { const a = performance.now(), o = { near: 99, mark: false, line: '', lit: 0 };
    o.ok = R.until(() => { const m = R.mate(who);  if (GAME.shared.levelPhase === 'aftermath'){ if (m) o.near = Math.min(o.near, T.dist(m.group.position)); o.mark = o.mark || !!GAME.calmTarget(); const p = /.{0,40}(WALK TO|HOLD F).{0,40}/.exec([...document.body.children].filter(e => e.id !== 'moveon' || e.classList.contains('on')).map(e => e.innerText).join(' ')); if (p) o.line = p[0]; } else R.draw = draw; return R.id() === t && GAME.G.cutscene; }, 1500);
    R.draw = false; o.took = (performance.now() - a) / 1000; return o; }, [w.who, w.trial, !!SHOTS]);
  if (process.env.SHOW) console.log(w.id, JSON.stringify(met));
  await need(!met.mark && !met.line, 'a marker or a prompt came up between the two: ' + met.line);
  if (w.id !== 'lothal') await need(met.near < 5, w.who + ' never came over: ' + met.near);
  const took = met.ok && met.took;
  await need(took !== false, 'the trial never came');
  await shot(w.trial + '-cut');
  await go(() => R.step(60)); await shot(w.trial + '-entrance');
  if (SHOTS) for (let i = 0; i < 9 && await go(() => GAME.G.cutscene); i++){ await go(() => R.step(110)); await shot(w.trial + '-talk'); }
  const s = await go(() => ({ pages: R.pages.join(), veil: (document.querySelector('#doorfade') || { style: {} }).style.opacity, ill: GAME.runState ? 0 : 0 }));
  await need(!s.pages, 'something came up between the two: ' + s.pages);
  if (!w.door) await need(!+s.veil, 'the old picture is still up');
  await need(await go(() => R.until(() => (GAME.missionState().s || {}).foe && !GAME.G.cutscene, 3000)), 'its duel never began');
  const gap = await go(() => T.dist(GAME.missionState().s.foe.group.position)); await need(gap < 13, 'the duel starts too far apart: ' + gap);
  await go(() => R.step(20)); await shot(w.trial + '-duel');
  const d = await go(() => ({ foe: GAME.missionState().s.foe.group.position.toArray(), pages: R.pages.join() }));
  await need(!d.pages, 'a page came up in it: ' + d.pages);
  // a fall comes back to its start, with no card
  await go(() => { GAME.retryChapter ? GAME.retryChapter() : GAME.startChapter(GAME.G.chapter, { retry: true }); });
  await need(await go(() => R.until(() => (GAME.missionState().s || {}).foe && !GAME.G.cutscene, 1500, true)), 'the duel never came back');
  await need(!(await go(() => R.pages.join())), 'a page came up on the retry');
  // its close shows what both have handed over
  await go(() => GAME.skipObjective());
  await need(await go(() => R.until(() => { GAME.G.spawnQueue.length = 0; T.clear(); const c = GAME.calmTarget(); if (c && !GAME.G.cardUp) T.walk(c.x, c.z, 9); R.tidy(); return GAME.shared.levelPhase === 'travel' || GAME.shared.levelPhase === 'idle'; }, 6000, true)), 'its close never ended');
  const p = await go(() => R.pages.slice()); await need(p.length > 0, 'nothing was handed over at the close');
  // any other way in, it has its card
  await go((t) => { R.pages.length = 0; R.begin(t); R.step(5); }, w.trial);
  await need((await go(() => R.pages.join())).startsWith('card'), 'begun on its own it has no card');
  console.log('✓ ' + w.id + ' into ' + w.trial + ': ' + took.toFixed(1) + ' s from the end of the fight to the entrance · handed over at its close: ' + p.join(', '));
}
for (const w of WAYS) if (!ONLY || ONLY.includes(w.id)) try { await way(w); } catch(e){ fails.push(w.id + ': ' + e.message); console.log('✗ ' + w.id + ': ' + e.message); await shot(w.id + '-FAIL').catch(() => {}); }
if (errs.length) fails.push(errs.slice(0, 4).join('\n'));
await browser.close();
console.log(fails.length ? 'RUN-IN FAILED\n' + fails.join('\n') : 'RUN-IN OK');
process.exit(fails.length ? 1 : 0);
