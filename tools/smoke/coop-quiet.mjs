// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET SCENES FOR TWO (tools/smoke/quiet.mjs is each of them alone): whoever's story it is hosts, another hero is the guest, on
// the BUILT game with the drawing off, in real time. Both screens build the same place and read the same words, the host's hero sits
// in the seat on both of them, only the host is asked for anything, and it ends on both. HOLD F by the host goes past it for both,
// and a guest whose host is gone isn't left in the dark.
// HOST=jedi,mando,trooper runs just those · ONLY=whole,skip,gone · CHAPTER=jakku another of that story's scenes · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-quiet
import { coopPair, need } from '../coop-pair.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HOSTS = (process.env.HOST || 'jedi,mando,trooper').split(','), errors = [];
const install = () => {
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })), Q = () => GAME.quiet.state(), H = () => GAME.hand.state();
  Object.assign(C, { heard: [], F, Q, H, veil: () => +((document.getElementById('doorfade') || { style: {} }).style.opacity || 0),
    asked: () => { const p = document.querySelector('#handp.on'); return !!p && H().id === 'quiet' && !!(H().P.beats[H().i] || {}).ask; },
    // the figure of the host's hero on this screen, and how high its hips are
    host: () => { const d = GAME.G.coopGuest ? Q().C && Q().C.S && Q().C.S.doer : GAME.player; const v = GAME.player.group.position.clone(); if (!d || !d.rig) return null; d.rig.hips.getWorldPosition(v); return [v.x, v.y - Q().A.y, v.z]; } });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
};
const ACTS = { jedi: ['trial-first', {}], mando: ['mustafar', { ossik: 'trusted' }], trooper: ['archive', {}] }; if (process.env.CHAPTER) for (const h of HOSTS) ACTS[h] = [process.env.CHAPTER, {}];
let pair = null, hero = '';
const until = (...a) => pair.until(...a), both = (fn, s, what) => Promise.all([[pair.host, 'host'], [pair.guest, 'guest']].map(([p, n]) => until(p, fn, s, 'on the ' + n + '\'s screen: ' + what)));
const begin = async () => {
  await pair.chapter(ACTS[hero][0], 0, ACTS[hero][1]); for (const p of [pair.host, pair.guest]) await p.evaluate(() => { C.heard.length = 0; GAME.clearComms(); });
  // (its opening over on both, as it is by the time a chapter closes)
  await both('GAME.G.cutscene || GAME.G.cardUp ? (C.still = 0, false) : (C.still = (C.still || 0) + 1) > 20', 60, 'the chapter settling');
  for (const p of [pair.host, pair.guest]) await p.evaluate(() => { C.leave = true; });   // (only now: an unlock card can come up late on a slow machine, and waits to be pressed)
  await pair.host.evaluate(() => { GAME.clearComms(); C.heard.length = 0; }); need(await pair.host.evaluate(() => GAME.quiet.start()), 'it doesn\'t begin'); await both('C.H().id === "quiet"', 40, 'it coming up');
};
const PLAYS = {
  async whole(){
    await begin(); const want = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say.slice(0, 16)));
    await both('C.H().id === "quiet" && C.H().t > 4 && C.veil() < 0.1', 20, 'the light coming up');
    const [h, g] = await Promise.all([pair.host, pair.guest].map(p => p.evaluate(() => C.host()))); need(h && g, 'nobody in the seat: ' + h + ' / ' + g); need(Math.hypot(h[0] - g[0], h[2] - g[2]) < 0.6, 'the host\'s hero is in two places: ' + h + ' / ' + g); need(Math.abs(h[1] - g[1]) < 0.25, 'sat on one screen and not on the other: ' + h[1] + ' / ' + g[1]);
    let asked = 0; for (const t0 = Date.now(); Date.now() - t0 < 100e3;){
      if (await pair.guest.evaluate(() => C.asked())) throw new Error('the guest is asked for the host\'s hands'); if (await pair.host.evaluate(() => { if (!C.asked() || C.t > performance.now()) return false; C.t = performance.now() + 700; C.F('keydown'); C.F('keyup'); return true; })) asked++;
      if (!(await pair.host.evaluate(() => C.Q().st))) break; await pair.host.waitForTimeout(80);
    }
    await both('!C.Q().st && !C.H().id', 15, 'it ending'); await both('GAME.G.quietDone === GAME.G.chapter', 3, 'it being over for good');
    for (const [p, n] of [[pair.host, 'host'], [pair.guest, 'guest']]){ const heard = await p.evaluate(() => C.heard); const miss = want.filter(w => !heard.some(l => l.startsWith(w))); need(!miss.length, 'never read by the ' + n + ': ' + miss.join(' / ') + ' · ' + heard.join(' / ')); need(await p.evaluate(() => !GAME.player.sit && !document.querySelector('#homeplace')), 'the ' + n + ' is still sat there'); }
    return want.length + ' lines on both';
  },
  async skip(){ await begin(); await both('C.H().t > 3', 20, 'it going on'); await pair.host.evaluate(() => C.F('keydown')); await both('!C.Q().st && !C.H().id', 8, 'it being passed over'); await pair.host.evaluate(() => C.F('keyup')); await both('GAME.G.quietDone === GAME.G.chapter', 3, 'it being over for good'); },
  // the host's page closes in the middle of it
  async gone(){ await begin(); await both('C.H().t > 3', 20, 'it going on'); const g = pair.guest; await pair.host.close(); for (const t0 = Date.now(); ; await g.waitForTimeout(200)){ const s = await g.evaluate(() => ({ st: C.Q().st, id: C.H().id, sit: !!GAME.player.sit, mode: GAME.G.mode })); if (!s.st && s.id !== 'quiet' && !s.sit) break; need(Date.now() - t0 < 100e3, 'the guest is still in it: ' + JSON.stringify(s)); } pair.host = null; await pair.part(); },
};
let failed = 0, ran = 0;
for (const h of HOSTS){
  hero = h; const mine = Object.keys(PLAYS).filter(k => ONLY ? ONLY.includes(k) : h === 'jedi' || k === 'whole'); if (!mine.length) continue;
  pair = await coopPair({ port: +(process.env.PEER_PORT || 9111) + ran, errors, campaign: h, hero: { jedi: 'mando', mando: 'trooper', trooper: 'jedi' }[h], install });
  for (const k of mine){
    const t0 = Date.now(), e0 = errors.length; let say = '', ok = true; ran++;
    try { say = await PLAYS[k]() || ''; } catch(e){ ok = false; say = e.message; }
    if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
    if (!ok){ failed++; await pair.part(); } console.log((ok ? 'ok   ' : 'FAIL ') + (h + ' ' + k).padEnd(16) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
  }
  await pair.close();
}
console.log(failed || !ran ? '\nCO-OP QUIET SMOKE FAILED: ' + failed + ' of ' + ran : '\nall quiet for two');
process.exit(failed || !ran ? 1 : 0);
