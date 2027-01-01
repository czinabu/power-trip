// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARSHIP (data/warship.js, game/warship.js), chapter 5 of Act IV, on the BUILT game with the frames stepped by hand and the
// drawing off (tools/stepped-page.mjs). It stands before the last chapter; its guns fire on the temple, fewer for each coupling cut,
// and stop; the empty hold speaks, differently to each hero; Kast hands over her lightsaber on the steps, and the last words of the
// story know it. Then what a player does that the script doesn't: HOLD F, the menu in the middle, a retry, a run that was already past
// it, and the mission alone.
// HERO=jedi,mando,trooper · ONLY=order,film,guns,hold,past,steps,steps-clone,close,old,alone,leave. Two players: tools/smoke/coop-warship.mjs.
//   npm run build && npm run smoke:warship

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { M, step, until, put, need, note } = T, D = GAME.warship.D, ID = 'gate-warship';
  const N = () => GAME.warship.state(), H = () => GAME.hand.state(), Q = () => GAME.quiet.state(), q = (x) => document.querySelector(x), i = () => M().i, heard = [];
  // the game's own timers on the stepped clock too
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const tick = (each) => () => { hear(); const h = H(), b = h.id && h.P && h.P.beats[h.i]; T.prompt(b && b.ask && h.t < b.t1 ? b.ask : null, h.id); return each && each(); };
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })), veil = () => +((document.getElementById('doorfade') || { style: {} }).style.opacity || 0);
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open [data-fork]', '#meditate.open .go', '.mx.pre [data-go]', '.howto-panel.mx [data-go]']){ const b = q(p); if (b && b.offsetParent){ b.click(); return true; } } return false; };
  const list = () => GAME.chapters(), gate = (story = {}) => { F('keyup'); G.mode = 'play'; G.storyHero = 'gate'; G.actTwo = null; G.story = { ...story }; G.cardUp = G.skillSelect = false; GAME.clearComms(); };
  const on = (n) => { for (let k = 0; k < 8 && i() < n; k++){ const w = i(); need(until(() => !!M().o, 900), w + ' never begins'); GAME.skipObjective(); need(until(() => i() !== w, 300), 'objective ' + w + ' can\'t be skipped'); step(6); } need(i() === n && until(() => !!M().o && M().s && Object.keys(M().s).length, 900), 'never got to ' + n); heard.length = 0; };
  const chapter = (n = 0, story) => { gate(story); GAME.startChapter(list().findIndex(c => c.id === ID)); need(until(() => !page() && !G.cardUp && !G.cutscene && M().o, 2400), 'it never began'); on(n); step(10, tick()); };
  const free = (why) => need(!shared.handsFull && !shared.endCam && !player.touch && !H().id && !document.body.classList.contains('handsfull'), why + ': it still has hold of you');
  const read = (beats) => { let at = -1; for (const b of beats.filter(b => b.say)){ const k = heard.findIndex((h, j) => j > at && h.startsWith(b.say.slice(0, 20))); need(k > at, 'never read, or out of turn: ' + b.say + ' · heard ' + heard.join(' / ')); at = k; } };
  // a scene in your hands to its end, whatever it asks answered as a player would: a press, or held down for as long as it is wanted
  const through = (id, over) => {
    let n = 0, was = -1, held = false;
    need(until(over, 60 * 120, tick(() => { const h = H(), b = h.id === id && h.P && h.P.beats[h.i], due = b && b.ask && GAME.work().at && h.t < b.t1 - 0.02;
      if (due && b.hold){ if (!held){ held = true; F('keydown'); } } else if (held){ held = false; n++; F('keyup'); } else if (due && h.i !== was && h.t > b.t0 + 0.8){ was = h.i; n++; T.key('f', 'KeyF'); } })), id + ' never ends (' + H().i + ')'); F('keyup'); return n;
  };
  const toHold = () => { on(2); need(M().o.kind === 'cradle', 'it is ' + M().o.kind); put(-14, 12); step(30, tick()); need(!H().id, 'it begins from the other end of the deck'); put(-17, 26.4); need(until(() => H().id === 'cradle', 200, tick()), 'nobody is in it'); };
  const lit = () => shared.arenaGroup.children.filter(m => m.visible).length;

  window.PLAYS = {
    order(){
      gate(); const l = list(), at = l.findIndex(c => c.id === ID); need(l.length === 6 && at === 4 && l[3].id === 'gate-trooper' && l[5].id === 'gate-heart', 'it stands at ' + at + ' of ' + l.map(c => c.id));
      const talk = l[at].talk; need(talk && talk.lines.length >= 3, 'nobody says anything before it'); note('5 of 6');
    },
    film(){
      gate(); GAME.startChapter(4); let shown = false, deck = 0;
      // (the frames by hand here: T.step goes past every scene)
      for (let k = 0; k < 60 * 40 && !(shown && !G.cutscene); k++){ G.paused = false; G.skillSelect = false; __frame(); if (G.cutscene){ shown = true; deck = Math.max(deck, k); } else page(); }
      need(shown, 'nothing is filmed'); need(!G.cutscene, 'it never ends'); step(20); const whole = lit(); need(whole > 20, 'the deck is not there after it (' + whole + ')');
      chapter(0); need(lit() === whole, 'gone past, and some of the deck is missing: ' + lit() + ' of ' + whole); note(whole + ' things on deck');
    },
    guns(){
      chapter(1); GAME.squad.clearSquad(); /* (they cut the line by themselves) */ const s = M().s, seen = [], hp = player.hp; let was = null; need(s.cons.length === 3, 'three couplings');
      const salvo = () => { need(until(() => N().shot && N().shot !== was, 60 * 45, tick(() => { T.clear(); put(0, 2); })), 'they stop, with ' + s.cons.filter(c => !c.done).length + ' left'); was = N().shot; seen.push(was.n); step(60 * 6, tick(() => T.clear())); };
      for (let k = 0; k < 3; k++){ const told = () => heard.some(h => h.startsWith(D.GUNS.lines[k].slice(0, 20))); for (let n = 0; n < 4 && !told(); n++) salvo(); need(heard.some(h => h.startsWith(D.GUNS.lines[k].slice(0, 20))), 'never said: ' + D.GUNS.lines[k] + ' · ' + heard.join(' / ')); if (k < 2){ const c = s.cons.find(c => !c.done); c.prog = 99; put(c.x, c.z, c.def.y || 0); need(until(() => c.done, 200, () => { put(c.x, c.z, c.def.y || 0); T.clear(); }), 'coupling ' + k + ' is never cut'); } }
      need([...new Set(seen)].join() === D.GUNS.shots.join(), 'salvos of ' + seen); need(player.hp >= hp - 1, 'they hurt you');
      const c = s.cons.find(c => !c.done); c.prog = 99; need(until(() => i() === 2, 600, () => { put(c.x, c.z, c.def.y || 0); T.clear(); }), 'all cut, and it goes on'); step(60 * 5); was = N().shot; step(60 * 20, () => { need(!N().shot || N().shot === was, 'they still fire'); }); need(!N().shot, 'one hangs in the air'); note('salvos of ' + seen.join(', '));
    },
    hold(){
      chapter(2); toHold(); const B = H().P.beats, own = D.CRADLE.says[G.hero]; need(shared.handsFull && shared.endCam, 'it isn\'t in your hands'); need(B.some(b => b.say === own[0].say), 'he doesn\'t know who you are');
      const n = through('cradle', () => H().id !== 'cradle'); need(n === 1, 'asked ' + n + ' times'); read(B); need(until(() => i() === 3 && M().o && M().o.kind === 'hold', 400, tick()), 'the shuttle never comes'); step(60 * 4); free('after it'); need(!N().mood, 'the light never comes back'); note(B.filter(b => b.say).length + ' lines');
    },
    past(){
      chapter(2); toHold(); step(90, tick()); F('keydown'); need(until(() => H().id !== 'cradle', 200, tick()), 'HOLD F, and it goes on'); F('keyup'); need(until(() => i() === 3, 300), 'and nothing comes after it'); step(60 * 4); free('gone past'); need(!N().mood, 'the light never comes back');
      chapter(2); toHold(); step(60, tick()); GAME.skipObjective(); need(until(() => i() === 3, 300), 'skipped in the middle of it, and nothing comes after'); step(60 * 4); free('skipped');
    },
    steps(){
      chapter(0); need(GAME.quiet.start(), 'it doesn\'t begin'); need(until(() => H().id === 'quiet', 400), 'it never comes up'); heard.length = 0; const B = H().P.beats; need(!enemies.length && !GAME.squad.allies.length, 'somebody else is there'); need(!G.story.kast, 'she has given it already');
      const n = through('quiet', () => !Q().st); need(n === 1, 'asked ' + n + ' times'); read(B); need(veil() > 0.95, 'it isn\'t dark after it'); need(G.story.kast === 'held' && G.quietDone === G.chapter, 'nothing is left of it'); free('after it'); need(!GAME.quiet.start(), 'it would come again');
      const words = () => GAME.gate.epilogue().parts[0].t, a = {}; for (const w of ['sealed', 'kept']){ G.story = { gate: w, kast: 'held' }; a[w] = words(); G.story = { gate: w }; need(typeof a[w] === 'string' && /lightsaber/.test(a[w]), 'the ending forgot it: ' + a[w]); need(typeof words() === 'string' && !/lightsaber/.test(words()), 'a run without it is told of it: ' + words()); }
      // ...and gone past, it is still in your hand
      chapter(0); need(GAME.quiet.start(), 'not again'); need(until(() => H().id === 'quiet', 400), 'it never comes up'); step(100); F('keydown'); need(until(() => !Q().st, 300), 'HOLD F, and it goes on'); F('keyup'); need(G.story.kast === 'held', 'gone past, and she kept it'); note(B.filter(b => b.say).length + ' lines');
    },
    // the same steps with General Kast dead by the Jedi's hand: whoever has her place hands you hers, and the ending has nobody ask for it in her name
    'steps-clone'(){
      for (const [sexton, who] of [['kept', 'COMMANDER SEXTON'], ['lost', 'HINGE']]){
        chapter(0, { general: 'struck', sexton }); need(GAME.quiet.start(), 'it doesn\'t begin'); need(until(() => H().id === 'quiet', 400), 'it never comes up'); heard.length = 0; const B = H().P.beats; need(B.some(b => b.who === who) && !B.some(b => b.who === 'GENERAL KAST'), 'who is there: ' + B.map(b => b.who));
        const n = through('quiet', () => !Q().st); need(n === 1, 'asked ' + n + ' times'); read(B); need(G.story.kast === 'held', 'nothing is left of it'); free('after it');
        for (const gate of ['sealed', 'kept']){ G.story = { gate, kast: 'held', general: 'struck', sexton }; const t = GAME.gate.epilogue().parts[0].t; need(/lightsaber/.test(t) && !/Kast (had|keeps)|she came/.test(t), 'the ending: ' + t); }
      }
    },
    // the chapter really finished: its last words, then the steps, then the upgrade page, and Kharel's chapter begins in the light
    close(){
      chapter(3); GAME.skipObjective(); need(until(() => M().won, 900, tick()), 'never won'); let quiet = false, paged = false, card = '', n = 0; const at = G.chapter;
      need(until(() => { quiet ||= Q().st > 0; return quiet; }, 60 * 90, () => { hear(); const e = q('.tt-say'); if (e && e.closest('.on')) card = e.textContent; T.clear(); if (++n % 45 === 0) page(); const c = GAME.calmTarget(); if (c && !GAME.commsBusy()) T.walk(c.x, c.z, 9); }), 'Kast never comes'); need(/never fire on anybody again.*Then we finish this/.test(card), 'nobody closes it: ' + card);
      need(until(() => H().id === 'quiet', 600), 'it never comes up'); step(30); F('keydown'); need(until(() => !Q().st, 300), 'HOLD F, and it goes on'); F('keyup');
      need(until(() => { page(); if (q('#skilltree').style.display === 'flex'){ paged = true; q('#continueBtn').click(); } return G.chapter === at + 1 && !G.cardUp && M().o && veil() < 0.05; }, 60 * 60), 'the last chapter never begins'); need(M().def.id === 'gate-heart' && G.story.kast === 'held', 'on to ' + M().def.id); note(paged ? 'the upgrade page, then the last stair' : 'the last stair');
    },
    // a run saved on the last chapter, from before this one was there
    old(){
      gate(); GAME.startChapter(5); need(until(() => !page() && !G.cardUp && M().o, 2400), 'the last chapter never began'); const r = JSON.parse(JSON.stringify(GAME.captureRun())); need(r.chapterId === 'gate-heart', 'saved as ' + r.chapterId); r.chapter = 4; if (r.checkpoint) r.checkpoint.ch = 4;
      gate(); G.resumeRun = r; GAME.resumeRun(); need(until(() => !page() && !G.cardUp && M().o, 2400), 'it doesn\'t come back'); need(G.chapter === 5 && M().def.id === 'gate-heart' && !G.story.kast, 'back in ' + G.chapter + ' ' + M().def.id);
      // ...and one saved at the close of the chapter before it goes on to this one
      gate(); GAME.startChapter(3); need(until(() => !page() && !G.cardUp && M().o, 2400), 'the trooper\'s never began'); G.chapterClosed = G.chapter; G.quietDone = G.chapter; const c = JSON.parse(JSON.stringify(GAME.captureRun())); need(c.closed, 'not at its close'); G.chapterClosed = null; gate(); G.resumeRun = c; GAME.resumeRun();
      need(until(() => { page(); if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); const m = GAME.calmTarget(); if (m) T.walk(m.x, m.z, 9); return G.chapter === 4 && M().o; }, 60 * 60), 'it never goes on to the warship (' + G.chapter + ')'); need(M().def.id === ID, 'on to ' + M().def.id);
    },
    // from the Missions page: the guns and the hold, and nobody on the steps
    alone(){
      gate(); G.chapter = -1; G.storyHero = null; G.story = {}; need(T.start(ID, 1), 'it never begins'); need(until(() => !!N().shot, 60 * 20, () => T.clear()), 'the guns are quiet'); need(T.start(ID, 2), 'the hold'); toHold(); through('cradle', () => H().id !== 'cradle'); need(until(() => i() === 3 && M().o, 400), 'the shuttle never comes');
      GAME.skipObjective(); need(until(() => M().won, 900), 'never won'); step(60 * 12, () => { T.clear(); need(!Q().st, 'Kast is on the steps'); }); need(!G.story.kast, 'she gave it away'); need(!GAME.quiet.start(), 'a quiet scene, alone');
    },
    // the menu, a retry and another mission, in the middle of a salvo and in the middle of the scene
    leave(){
      chapter(1); need(until(() => N().shot && N().shot.t > 0.5, 60 * 20, () => T.clear()), 'nothing fires'); need(T.start('gate-wake', 0), 'the next one'); step(30); need(!N().on && !N().shot && !N().mood, 'the guns came along');
      chapter(2); toHold(); step(300, tick()); G.mode = 'menu'; __frame(); __frame(); G.mode = 'play'; need(T.start('gate-wake', 0), 'the next one'); step(60 * 3); free('left'); need(!N().mood, 'and it is still dark');
      chapter(2); toHold(); GAME.startChapter(4, { retry: true }); need(until(() => !page() && !G.cardUp && M().o, 2400), 'it never begins again'); step(60 * 3); free('begun again'); need(i() < 3, 'begun again, at ' + i());
    },
  };
  window.play = (k) => {
    heard.length = 0; T.notes.length = 0; T.tough = true;
    try { PLAYS[k](); } catch(e){ const m = M(); F('keyup'); return { ok: false, say: e.message + '  ' + JSON.stringify({ i: m.i, o: m.o && m.o.kind, mode: G.mode, ph: shared.levelPhase, ch: G.chapter, hand: [H().id, H().i], quiet: Q().st }) + (/is not|undefined|null/.test(e.message) ? e.stack.slice(0, 500) : '') }; }
    return { ok: true, say: T.notes.filter(Boolean).join(', ') };
  };
};
// (what is the same whoever plays it, one hero plays)
const PARTS = { jedi: ['order', 'film', 'guns', 'hold', 'steps', 'steps-clone', 'close'], mando: ['hold', 'steps', 'past', 'leave'], trooper: ['hold', 'steps', 'alone', 'old'] };
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, heroes = (process.env.HERO || 'jedi,mando,trooper').split(','), browser = await launchSimBrowser(); let failed = 0, ran = 0;
await Promise.all([0, 1].map(async () => {   // (a page for each hero, two at once and no more)
  while (heroes.length){
    const hero = heroes.shift(), mine = PARTS[hero].filter(k => !ONLY || ONLY.includes(k)); if (!mine.length) continue;
    const errors = [], page = await steppedPage(browser, hero, errors); await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(install);
    for (const k of mine){
      const t0 = Date.now(), e0 = errors.length, r = await page.evaluate(k => play(k), k), wrong = errors.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
      console.log((bad ? 'FAIL ' : 'ok   ') + (hero + ' ' + k).padEnd(14) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900));
    }
    await page.close();
  }
}));
await browser.close();
console.log(failed || !ran ? '\nWARSHIP SMOKE FAILED: ' + failed + ' of ' + ran : '\nthe guns are dead, and somebody is humming'); process.exit(failed || !ran ? 1 : 0);
