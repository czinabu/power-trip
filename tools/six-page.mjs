// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// What the tests of CROSSED OUT's later chapters share (tools/smoke/twenty-seven.mjs and on): window.K, put on a stepped page
// (tools/stepped-page.mjs) by `sixPage`, and `runPlays`, which runs a file's PLAYS one page each. A chapter is reached by going on with a saved run of
// it, `K.resume(id, story)`, not by playing every one before it: that whole way through is smoke:whoever-stays and smoke:black-ships.
import { launchSimBrowser } from './sim-browser.mjs';
import { steppedPage } from './stepped-page.mjs';

const kit = () => {
  const { G, player, shared } = GAME, T = window.T, { M, step, until, need } = T, H = () => GAME.hand.state(), W = () => GAME.work(), q = (s) => document.querySelector(s);
  // (what is put off is put off by the game's own clock)
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  const heard = [], hear = () => { const e = q('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; }, shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };
  const card = () => q('#chapcard.open'), go = (sel = '[data-go]') => { const b = card() && card().querySelector(sel); if (b) b.click(); }, i = () => M().i, sceneOn = (id) => H().id === id;
  const at = (n, x, z) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 2500, () => { T.clear(); if (x != null) T.put(x, z); }), 'objective ' + n + ' never begins, at ' + i());
  const road = () => { tidy(); shut(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } };
  const onward = (n, id) => need(until(() => G.chapter === n && !card() && M().def && M().def.id === id && M().o, 60 * 120, () => { road(); go(); }), 'chapter ' + n + ' never begins: ' + [G.chapter, shared.levelPhase, (card() || {}).textContent]);
  const STORY = { daybook: 'took', bex: 'carried', clerk: 'dragged', tove: 'back', wall: 'back' };
  const resume = (id, n, story) => {
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); const d = JSON.parse(localStorage.getItem('sw_save_auto')), run = d && d.run; need(run && run.tale === 'six', 'no save of it');
    Object.assign(run, { chapter: n, chapterId: id, story: { ...STORY, ...story }, actTwo: 'lothal', closed: false }); if (run.checkpoint) run.checkpoint.ch = n; if (d.kept) for (const k of Object.values(d.kept)) if (k.run.tale === 'six') k.run = run; localStorage.setItem('sw_save_auto', JSON.stringify(d)); G.resumeRun = null; GAME.six.play(); onward(n, id);
  };
  // the same chapter for a Knight who went to Vexis (src/data/knight-road.js)
  const knight = (id, story) => {
    GAME.startCampaign(); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { cross: 'went', ...story }; const n = GAME.chapters().findIndex(c => c.id === id); need(n > 0, id + ' isn\'t in the story'); GAME.startChapter(n);
    need(until(() => M().def && M().def.id === id && M().o && !card(), 60 * 60, () => go()), id + ' never begins'); step(60); return n;
  };
  const lastPage = (END = /To be continued/i) => {
    need(until(() => card() && END.test(card().textContent), 60 * 120, () => { road(); if (card() && !END.test(card().textContent)) go(); }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
    const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
  };
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-600)); };
  const seen = (id, l, max = 200) => { let n = 0; need(until(() => !sceneOn(id), 60 * max, () => { hear(); if (W().at) f(++n % 170 < 160); else { f(false); n = 0; } }), id + ' never ends'); f(false); if (l) said(l, id); need(!player.touch && !player.sit, 'still in ' + id); };
  const work = (what, ok, max = 900, each) => { let n = 0; need(until(ok, max, () => { hear(); if (each) each(); if (W().at) f(++n % 170 < 160); else f(false); }), what); f(false); step(3); };
  const well = () => { player.hp = 100; player.stam = 100; hear(); };
  const ends = () => need(until(() => M().won || M().over || G.mode !== 'play' || !M().def, 60 * 40), 'it never ends');
  window.K = { H, W, tidy, f, heard, hear, card, go, i, sceneOn, at, road, onward, resume, knight, lastPage, said, seen, work, well, ends };
};
export async function sixPage(browser, errors){ const page = await steppedPage(browser, 'jedi', errors); await page.evaluate(kit); return page; }

/* `install` puts window.PLAYS on the page: { name(){ … } }, run in the order of `names`; ONLY=a,b runs just those */
export async function runPlays(title, names, install){
  const only = (process.env.ONLY || '').split(',').filter(Boolean), browser = await launchSimBrowser(); let failed = 0;
  const jobs = names.filter(n => !only.length || only.includes(n));   // (two pages at a time)
  await Promise.all([0, 1].map(async () => { while (jobs.length){
    const name = jobs.shift();
    const mine = [], page = await sixPage(browser, mine), t = Date.now(); let r;
    try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
    if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
    console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
  } }));
  await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log(title + ': all good');
}
