// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MEETING TAVI EARLY (data/tavi-meet.js, game/tavi-meet.js), on the BUILT game with the frames stepped by hand and the drawing off:
//   ramp     Act I as the Jedi: the refuge doesn't lift off until Tavi has asked, every line is read, F answers, and it goes on after
//   cell     A NAME IN THE LEDGER: the cell opened, Tavi in it, a hand given, and then the way out with Tavi in the line
//   skip     HOLD F goes past it, and nothing it did is left half done
//   others   the same refuge as another hero, or off the missions page: no scene
// The one between the two is a quiet scene (tools/smoke/quiet.mjs `pipe`); when the mission opens is story-gates.mjs. ONLY=ramp,… runs just those. Two players: coop-tavi.mjs.
//   npm run build && npm run smoke:tavi-early
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies } = GAME, T = window.T, { step, until, need } = T, H = () => GAME.hand.state(), heard = [], frame = window.__frame;
  document.getElementById('overlay').style.display = 'none';
  window.__frame = () => { frame(); const e = document.querySelector('#comms.on .cm-say'), l = e && e.textContent; if (l && heard.at(-1) !== l) heard.push(l); };
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#armory.open [data-go]', '.mx.pre [data-go]']){ const e = document.querySelector(p); if (e) e.click(); } };
  const refuge = () => { G.mode = 'play'; G.storyHero = null; G.story = {}; GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'refuge')); need(until(() => { page(); return !G.cardUp && T.M().o; }, 1500), 'the refuge never began'); step(20); GAME.skipObjective(); };
  const cell = () => { need(T.start('side:ledger-child', 0), 'the ledger never began'); step(20); need(until(() => { const m = T.M(); if (m.s && m.s.marks) for (const k of m.s.marks) if (!k.done){ k.prog = 99; T.put(k.x, k.z + 1); } return !!H().id; }, 1500), 'the cells are open and nobody is in one'); };
  const free = (what) => { need(!H().id && !player.kneel && !player.touch && !document.body.classList.contains('handsfull'), what + ': their hands are still full'); };
  const whole = (id) => {
    need(until(() => H().id === 'tavimeet', 400), 'Tavi never asks'); const B = H().P.beats, L = B.filter(b => b.say), i0 = T.M().i; let n = 0, was = -1; heard.length = 0;
    need(!enemies.some(e => !e.dead), 'somebody is still shooting');
    need(until(() => { const s = H(), b = s.id && s.P.beats[s.i], due = b && b.ask && GAME.work().at && s.t < b.t1 - 0.02; T.prompt(due ? b.ask : null, id); if (due && s.i !== was && s.t > b.t0 + 0.6){ was = s.i; n++; T.key('f', 'KeyF'); } if (s.id && T.M().i !== i0) throw new Error('the mission goes on under it'); return !s.id; }, 60 * 80), 'it never ends');
    need(n === B.filter(b => b.ask).length, 'asked, and answered ' + n + ' times'); let at = -1; for (const b of L){ const k = heard.findIndex((h, j) => j > at && h.startsWith(b.say.slice(0, 16))); need(k > at, 'never read, or out of turn: ' + b.say + ' · ' + heard.join(' / ')); at = k; }
    free(id); need(until(() => T.M().i === i0 + 1 || T.M().won, 600), 'and the mission stays where it was'); return L.length + ' lines';
  };
  const PLAYS = {
    ramp(){ refuge(); return whole('ramp'); },
    cell(){ cell(); const r = whole('cell'); need(until(() => { const s = T.M().s; return s && s.kids && s.kids.length === 1; }, 900), 'nobody to walk out: ' + JSON.stringify([T.M().o && T.M().o.kind, Object.keys(T.M().s || {})])); return r; },
    skip(){ refuge(); need(until(() => H().id === 'tavimeet' && H().t > 2.5, 600), 'Tavi never asks'); const i0 = T.M().i; F('keydown'); need(until(() => !H().id, 300), 'HOLD F, and it goes on'); F('keyup'); step(5); free('skipped'); need(until(() => T.M().i === i0 + 1, 600), 'skipped, and the mission stays where it was'); },
    others(){
      const quiet = (what) => { let came = false; until(() => { came = came || H().id === 'tavimeet'; return came || T.M().i > 0 || T.M().won; }, 900); need(!came, what + ': the scene plays'); need(T.M().i > 0 || T.M().won, what + ': it never ends'); };
      G.storyHero = null; G.chapter = -1; need(T.start('refuge', 0), 'no refuge'); step(20); GAME.skipObjective(); quiet('off the missions page');
      G.hero = 'mando'; GAME.setHero('mando'); refuge(); quiet('the Mandalorian\'s story'); G.hero = 'jedi'; GAME.setHero('jedi');
    },
  };
  window.PARTS = Object.keys(PLAYS);
  window.play = (k) => { try { T.tough = true; return { ok: true, say: PLAYS[k]() || '' }; } catch(e){ return { ok: false, say: (e.message || e) + '  ' + JSON.stringify({ id: H().id, t: H().t, i: T.M().i, mode: G.mode }) }; } };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = [], page = await steppedPage(browser, 'jedi', errors); let failed = 0, ran = 0;
await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(install);
for (const k of (await page.evaluate(() => PARTS)).filter(k => !ONLY || ONLY.includes(k))){
  const t0 = Date.now(), e0 = errors.length, r = await page.evaluate((k) => play(k), k), wrong = errors.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
  console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(8) + (typeof r.say === 'string' ? r.say : JSON.stringify(r.say)) + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900));
}
await browser.close();
console.log(failed || !ran ? '\nTAVI EARLY SMOKE FAILED: ' + failed + ' of ' + ran : '\nTavi is met');
process.exit(failed || !ran ? 1 : 0);
