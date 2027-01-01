// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET SCENES (data/quiet.js, game/quiet.js): every one of them, each way it can go, played on the BUILT game with the frames
// stepped by hand and the drawing off (tools/stepped-page.mjs). Nobody is there to fight, every line is read in order, what it asks
// for is on the screen and F answers it, and it leaves the hero, the lamps and the sky as it found them. Then what a player does
// that the script doesn't: nothing at all, HOLD F, leaving for the menu, coming back to a saved run.
// ONLY=tea,skip,… runs just those. Two players: tools/smoke/coop-quiet.mjs.
//   npm run build && npm run smoke:quiet

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies } = GAME, T = window.T, { step, until, need } = T, q = (x) => document.querySelector(x), Q = () => GAME.quiet.state(), H = () => GAME.hand.state(), heard = [];
  // the game's own timers on the stepped clock too
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); const e = q('#comms.on .cm-say'); const l = e && q('#comms .cm-who').textContent.trim() + '|' + e.textContent; if (l && heard.at(-1) !== l) heard.push(l); };
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open [data-fork]', '#meditate.open .go', '.mx.pre [data-go]', '.howto-panel.mx [data-go]']){ const b = q(p); if (b && b.offsetParent){ b.click(); return true; } } return false; };
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })), veil = () => +((document.getElementById('doorfade') || { style: {} }).style.opacity || 0);
  const chapter = (id, story = {}) => {
    F('keyup'); GAME.quiet.clear(); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ...story }; G.cardUp = G.skillSelect = false; heard.length = 0; GAME.clearComms(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === id));
    need(until(() => !page() && !G.cardUp && (T.M().o || !G.mission), 1500), id + ' never began'); step(10);
  };
  const begin = () => { need(GAME.quiet.start(), 'it doesn\'t begin'); need(until(() => H().id === 'quiet', 400), 'it never comes up'); heard.length = 0; return H().P.beats.filter(b => b.say); };
  const rested = (what) => {
    need(Q().st === 0 && !H().id, what + ': it is still going'); need(!player.sit && !player.touch, what + ': still sat down'); need(player.rig.back.scale.x > 0.99, what + ': what was on their back is gone');
    need(!q('#homeplace'), what + ': its caption is still up'); need(!document.body.classList.contains('handsfull'), what + ': their hands are still full');
  };
  // one of them, from the dark to the dark. hands: whether anybody answers what it asks
  const whole = (hands = true) => {
    const L = begin(), asks = H().P.beats.filter(b => b.ask).length, t0 = G.gt; let n = 0, was = -1, lit = false, held = false;
    need(!enemies.length && !GAME.squad.allies.length, 'somebody else is there');
    need(until(() => {
      const T0 = H(), b = T0.P && T0.P.beats[T0.i], due = T0.id && b && b.ask && T0.t < b.t1 - 0.02 && GAME.work().at; if (T0.id) T.prompt(due ? b.ask : null, 'the scene'); if (veil() < 0.05) lit = true;
      if (hands && due && T0.i !== was && T0.t > b.t0 + 0.8){ if (b.hold){ if (!held){ held = true; F('keydown'); } } else { was = T0.i; n++; T.key('f', 'KeyF'); } } else if (held && !due){ held = false; was = T0.i; n++; F('keyup'); }
      return !Q().st;
    }, 60 * 140), 'it never ends'); F('keyup');
    need(lit, 'it never came up out of the dark'); need(veil() > 0.95, 'it isn\'t dark after it (' + veil() + ')'); if (hands) need(n === asks, 'it asked ' + asks + ' times and was answered ' + n);
    let at = -1; for (const b of L){ const i = heard.findIndex((h, k) => k > at && h.startsWith(b.who + '|' + b.say.slice(0, 16))); need(i > at, 'never read, or out of turn: ' + b.say + ' · heard ' + heard.join(' / ')); at = i; }
    rested('after it'); need(G.quietDone === G.chapter && !GAME.quiet.start(), 'it would come again'); return L.length + ' lines, ' + asks + ' for your hands';
  };
  const PLAYS = {
    jedi: {
      tea(){ chapter('trial-first'); return whole(); }, hilt(){ chapter('jakku'); return whole(); }, names(){ chapter('mustafar'); return whole(); }, pipe(){ chapter('trial-acrobat'); return whole(); },
      steps(){ chapter('return', { ilsa: 'spared' }); return whole(); }, 'steps-alone'(){ chapter('return', { ilsa: 'struck' }); const r = whole(); need(!heard.some(h => /I was six/.test(h)), 'she is there'); return r; },
      // the same two with Tarn dead by your hand: Vael has more to say, and Sera is the one who sits down
      'tea-dark'(){ chapter('trial-first', { tarn: 'struck' }); const r = whole(); need(heard.some(h => /Tarn on his knees/.test(h)), 'Vael says nothing of it'); return r; },
      'steps-sera'(){ chapter('return', { ilsa: 'struck', tarn: 'struck' }); const r = whole(); need(heard.some(h => /^SERA QUILL/.test(h)) && !heard.some(h => /^TARN/.test(h)), 'Tarn is there, or Sera isn\'t'); return r; },
      // Sera dead by your hand: a child brings you to the grate, and the Commander asks after her. Both of them dead: General Kast sits down
      'pipe-child'(){ chapter('trial-acrobat', { sera: 'struck' }); const r = whole(); need(heard.some(h => /^A CHILD/.test(h)) && !heard.some(h => /^SERA/.test(h)), 'Sera is there'); return r; },
      'hilt-asked'(){ chapter('jakku', { sera: 'struck' }); const r = whole(); need(heard.some(h => /What did you have/.test(h)) && !heard.some(h => /^SERA/.test(h)), 'Sera is there'); return r; },
      'steps-sexton'(){ chapter('return', { ilsa: 'struck', tarn: 'struck', sera: 'struck', general: 'struck' }); const r = whole(); need(heard.some(h => /^COMMANDER SEXTON/.test(h)) && !heard.some(h => /^TARN|^SERA|KAST/.test(h)), 'somebody dead is there'); return r; },
      'steps-hinge'(){ chapter('return', { ilsa: 'struck', tarn: 'struck', sera: 'struck', general: 'struck', sexton: 'lost' }); const r = whole(); need(heard.some(h => /^HINGE/.test(h)) && !heard.some(h => /^COMMANDER|KAST/.test(h)), 'somebody dead is there'); return r; },
      'steps-kast'(){ chapter('return', { ilsa: 'struck', tarn: 'struck', sera: 'struck' }); const r = whole(); need(heard.some(h => /^GENERAL KAST/.test(h)) && !heard.some(h => /^TARN|^SERA/.test(h)), 'somebody dead is there'); return r; },
      // nobody touches a key: it does it for them
      idle(){ chapter('trial-first'); return whole(false); },
      // HOLD F, early: past all of it, and nothing it did is left half done
      skip(){ chapter('trial-first'); begin(); step(150); F('keydown'); need(until(() => !Q().st, 300), 'HOLD F, and it goes on'); F('keyup'); step(2); rested('skipped'); need(veil() > 0.95, 'skipped, and it isn\'t dark'); need(G.quietDone === G.chapter, 'it would come again'); },
      // the menu, in the middle of it
      leave(){ chapter('mustafar'); begin(); step(400); G.mode = 'menu'; __frame(); __frame(); G.mode = 'play'; rested('left for the menu'); need(G.quietDone == null, 'it counts as seen'); },
      // the run picked up at that close: seen already, it doesn't come again. Not seen, it does
      saved(){
        chapter('trial-first'); G.chapterClosed = G.chapter; const before = JSON.parse(JSON.stringify(GAME.captureRun())); whole(); const after = JSON.parse(JSON.stringify(GAME.captureRun())), back = (r) => { G.resumeRun = r; GAME.resumeRun(); G.mode = 'play'; G.paused = false; step(5); let came = false; until(() => { page(); came = came || Q().st > 0; return came || G.skillSelect || q('#skilltree').style.display === 'flex'; }, 60 * 30); GAME.quiet.clear(); const b = q('#continueBtn'); if (q('#skilltree').style.display === 'flex') b.click(); return came; };
        need(after.quiet, 'the run doesn\'t know it was seen'); need(!back(after), 'seen, saved, and it comes again'); need(back(before), 'saved before it, and it never comes');
      },
      // the chapter really finished: after its last words, before the upgrade page, and the next one begins in the light
      close(){
        chapter('mustafar'); const n = T.M().def.objectives.length, at0 = G.chapter; until(() => { if (!G.cutscene && T.M().o && !T.M().won && !page()) GAME.skipObjective(); step(20); return T.M().won || /aftermath|chapterdone/.test(GAME.shared.levelPhase); }, 60 * 20 + n);
        G.spawnQueue.length = 0; for (const e of [...enemies]){ e.dead = true; e.state = 'fade'; e.st = 0.1; } heard.length = 0; let said = 0, k = 0; const tree = () => q('#skilltree').style.display === 'flex';
        need(until(() => { if (++k % 45 === 0) page(); const c = GAME.calmTarget(); if (c && !GAME.commsBusy()) T.walk(c.x, c.z, 9); if (H().id && H().id !== 'quiet' && GAME.work().at && k % 20 === 0) T.key('f', 'KeyF'); if (Q().st) said = said || heard.length; return H().id === 'quiet' || tree(); }, 60 * 150), 'the close never gets to it'); need(H().id === 'quiet', 'the upgrade page came first'); need(said > 0, 'it came before the last words'); step(200);
        F('keydown'); need(until(() => !Q().st, 300), 'HOLD F, and it goes on'); F('keyup'); let paged = false, t = null;   // (a mission that ends a stretch of the story ends aboard your ship: straight on, and past the flight)
        need(until(() => { page(); paged = tree(); t = GAME.flight.on() && GAME.flight.trip(); if (t && ++k % 30 === 0) T.key('g', 'KeyG'); return paged || G.chapter !== at0; }, 60 * 20), 'nothing comes after it'); if (paged) q('#continueBtn').click();
        need(until(() => { page(); return G.chapter === at0 + 1 && !G.cardUp && (T.M().o || !G.mission) && veil() < 0.05; }, 60 * 40), 'the next chapter doesn\'t begin, or begins in the dark (' + veil() + ')'); rested('the next chapter'); return paged ? 'then the upgrade page' : 'then the road on (nothing to spend)';
      },
      // a chapter that has none: nothing happens
      none(){ chapter('lothal'); need(!GAME.quiet.start() && !Q().st, 'one that isn\'t written'); },
    },
    mando: { bowls(){ chapter('trial-first'); return whole(); }, hull(){ chapter('mustafar', { ossik: 'trusted' }); const r = whole(); need(heard.some(h => /flying behind us/.test(h)), 'trusted, and he isn\'t with them'); return r; }, 'hull-marked'(){ chapter('mustafar', { ossik: 'marked' }); const r = whole(); need(!heard.some(h => /flying behind us/.test(h)), 'marked, and he is with them'); return r; }, dent(){ chapter('chase'); return whole(); } },
    trooper: { bar(){ chapter('archive'); return whole(); }, rifle(){ chapter('mustafar'); return whole(); }, beds(){ chapter('spearhead'); return whole(); } },
  };
  window.PARTS = Object.fromEntries(Object.entries(PLAYS).map(([h, p]) => [h, Object.keys(p)]));
  window.play = (hero, k) => { try { T.tough = true; const r = PLAYS[hero][k](); return { ok: true, say: r || '' }; } catch(e){ return { ok: false, say: (e.message || e) + '  ' + JSON.stringify({ st: Q().st, id: H().id, i: H().i, t: H().t, mode: G.mode, phase: GAME.shared.levelPhase }) }; } };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(); let failed = 0, ran = 0;
// a page for each hero, two at once and no more
const heroes = ['jedi', 'mando', 'trooper'];
await Promise.all([0, 1].map(async () => {
  while (heroes.length){
    const hero = heroes.shift(), mine = [], page = await steppedPage(browser, hero, mine); await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(install);
    for (const k of (await page.evaluate((h) => PARTS[h], hero)).filter(k => !ONLY || ONLY.includes(k))){
      const t0 = Date.now(), e0 = mine.length;
      // (a run picked up again puts the loading screen on, and it only goes between parts: a part plays in one go, and nothing awaited moves on meanwhile. Left up, no card can open in the next part, and the road on waits for it)
      if (!await page.evaluate(async () => { const b = document.getElementById('boot'), turn = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); for (let i = 0; i < 1500 && !b.hidden; i++){ T.step(1); await turn(); } return b.hidden; })) mine.push('the loading screen never goes');
      const r = await page.evaluate(([h, k]) => play(h, k), [hero, k]), wrong = mine.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
      console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(13) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900));
    }
    await page.close();
  }
}));
await browser.close();
console.log(failed || !ran ? '\nQUIET SMOKE FAILED: ' + failed + ' of ' + ran : '\nall quiet');
process.exit(failed || !ran ? 1 : 0);
