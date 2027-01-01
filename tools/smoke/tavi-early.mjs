// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MEETING TAVI EARLY (data/tavi-meet.js, game/tavi-meet.js), on the BUILT game with the frames stepped by hand and the drawing off:
//   ramp     Act I as the Jedi: the refuge doesn't lift off until Tavi has asked, every line is read, F answers, and it goes on after
//   cell     A NAME IN THE LEDGER: the cell opened, Tavi in it, a hand given, and then the way out with Tavi in the line
//   fight    foes still up as the line is in: Tavi waits until they are down, nobody else is sent, and a fall meanwhile comes back to Tavi
//   alarm    the cell, with the alarm up: the same
//   skip     HOLD F goes past it, and nothing it did is left half done
//   others   the same refuge as another hero, or off the missions page: no scene
// The one between the two is a quiet scene (tools/smoke/quiet.mjs `pipe`); when the mission opens is story-gates.mjs. `alone`: the three missions Tavi sits out. ONLY=ramp,… runs just those. Two players: coop-tavi.mjs.
//   npm run build && npm run smoke:tavi-early
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies } = GAME, T = window.T, { step, until, need } = T, H = () => GAME.hand.state(), heard = [], frame = window.__frame;
  document.getElementById('overlay').style.display = 'none';
  window.__frame = () => { frame(); const e = document.querySelector('#comms.on .cm-say'), l = e && e.textContent; if (l && heard.at(-1) !== l) heard.push(l); };
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#armory.open [data-go]', '.mx.pre [data-go]']){ const e = document.querySelector(p); if (e) e.click(); } };
  const crowd = (n) => { for (let i = 0; i < n; i++){ GAME.spawnEnemy('grunt', T.P().clone().set(T.P().x + 5 + i * 1.5, 0, T.P().z + 3)); const e = enemies[enemies.length - 1]; e.hp = e.maxHp = 1e6; } }, hud = () => { const c = GAME.missionHud.list(), it = c && c.items.find(i => i.now); return it ? it.text + ' ' + (it.sub || []).join(' ') : ''; };
  { const was = T.clear; T.clear = (k) => { for (const e of T.live()) e.hp = Math.min(e.hp, 50); was(k); }; }   // (the crowd's are more than a squad gets through)
  const refuge = (done = true) => { G.mode = 'play'; G.storyHero = null; G.story = {}; GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'refuge')); need(until(() => { page(); return !G.cardUp && T.M().o; }, 1500), 'the refuge never began'); step(20); if (done) GAME.skipObjective(); };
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
    fight(){
      const over = () => { refuge(false); need(until(() => T.M().s && T.M().s.kids, 300), 'no line'); T.clear(); const s = T.M().s; s.prog = T.M().o.time; for (const k of s.kids) k.d = s.len; crowd(3); step(300);
        need(!H().id, 'the scene starts with three still up'); need(T.live().length === 3, 'more were sent, or some went: ' + T.live().length); need(T.M().i === 0 && T.M().o, 'the mission went on without Tavi'); need(/3 LEFT/.test(hud()), 'the count: ' + hud()); };
      over(); GAME.missionHud.retry(); need(until(() => H().id === 'tavimeet', 900), 'fell while clearing, and Tavi never asks'); need(T.M().i === 0, 'the retry is at ' + T.M().i);
      over(); T.clear(); return whole('ramp');
    },
    alarm(){
      need(T.start('side:ledger-child', 0), 'the ledger never began'); step(20); T.clear(); crowd(2); const m = T.M(); for (const k of m.s.marks) k.prog = 99;
      for (const k of m.s.marks){ T.put(k.x, k.z + 1); step(30); } step(200); need(!H().id, 'the scene starts with the guard still up'); need(/LEFT/.test(hud()), 'not clearing: ' + hud());
      GAME.missionHud.retry(); need(until(() => H().id === 'tavimeet', 900), 'fell while clearing, and Tavi never asks'); need(T.M().i === 0, 'the retry is at ' + T.M().i);
      need(until(() => T.M().i === 1, 60 * 90, () => { const s = H(), b = s.id && s.P.beats[s.i]; if (b && b.ask && GAME.work().at) T.key('f', 'KeyF'); }), 'and the mission stays where it was');
    },
    skip(){ refuge(); need(until(() => H().id === 'tavimeet' && H().t > 2.5, 600), 'Tavi never asks'); const i0 = T.M().i; F('keydown'); need(until(() => !H().id, 300), 'HOLD F, and it goes on'); F('keyup'); step(5); free('skipped'); need(until(() => T.M().i === i0 + 1, 600), 'skipped, and the mission stays where it was'); },
    others(){
      const quiet = (what) => { let came = false; until(() => { came = came || H().id === 'tavimeet'; return came || T.M().i > 0 || T.M().won; }, 900); need(!came, what + ': the scene plays'); need(T.M().i > 0 || T.M().won, what + ': it never ends'); };
      G.storyHero = null; G.chapter = -1; need(T.start('refuge', 0), 'no refuge'); step(20); GAME.skipObjective(); quiet('off the missions page');
      G.hero = 'mando'; GAME.setHero('mando'); refuge(); quiet('the Mandalorian\'s story'); G.hero = 'jedi'; GAME.setHero('jedi');
    },
    // the three you walk into alone (data/apprentices.js ALONE): the card says so, Tavi says why once, and nobody comes
    alone(){
      const A = GAME.APPRENTICE, st = GAME.PROFILE.apprenticeOf('jedi'), text = () => (document.querySelector('#chapcard.open') || {}).textContent || '', SAYS = /stays at the temple/, now = () => A.apprenticeNow(), out = [];
      const p = GAME.PROFILE.profileOf('jedi'); p.sides = { ...(p.sides || {}), 'side:ledger-child': 1 }; A.takeApprentice('jedi'); GAME.PROFILE.apprenticeOf('jedi').grown = 0;
      const card = (id) => { G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = {}; heard.length = 0; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id)); need(until(() => text(), 900), id + ': no card'); return text(); };
      const off = (id) => need(until(() => { page(); if (G.cutscene) GAME.cutscene.skipScene(); return !G.cardUp && !G.cutscene && T.M().o; }, 1500), id + ' never began');
      const said = () => heard.filter(h => /like me in there|If this goes wrong|before it burned/.test(h)).length, TAVI = () => GAME.squad.allies.some(a => a.apprentice);
      for (const id of ['mustafar', 'chase', 'return']){
        need(SAYS.test(card(id)), id + ': the card never says so'); off(id); let came = false; until(() => { came = came || TAVI() || now().due; T.tough = true; return came || said(); }, 1500);
        need(!came, id + ': Tavi comes along'); need(said() === 1, id + ': Tavi says nothing: ' + heard.join(' / ')); step(200); need(!TAVI(), id + ': Tavi turns up late');
        heard.length = 0; { const m = T.M(); GAME.startMission(m.def.id, m.i, false, { chapter: m.chapter, retry: true }); } step(500); need(!TAVI() && !said() && !now().word, id + ': a retry says it again, or brings them'); out.push(id);
      }
      need(!SAYS.test(card('spearhead')), 'spearhead: the card says Tavi stays'); off('spearhead'); need(until(TAVI, 300), 'spearhead: Tavi doesn\'t come');
      st.home = 1; need(!SAYS.test(card('chase')), 'left at home already, and the card says it anyway'); off('chase'); step(300); need(!said(), 'left at home, and says it anyway'); st.home = 0;
      G.chapter = -1; need(T.start('pursuit', 0), 'no chase off the missions page'); step(300); need(!TAVI(), 'off the missions page, Tavi comes');
      need(A.staysHome('pursuit') && !A.staysHome('pursuit', 'mando') && !A.staysHome('remix:pursuit') && !A.staysHome('stays'), 'who stays, and where');
      return out.join(', ');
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
