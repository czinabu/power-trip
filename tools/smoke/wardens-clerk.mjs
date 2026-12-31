// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 5: THE WARDEN'S CLERK (src/game/wardens-clerk.js, src/data/wardens-clerk.js, src/world/arenas/recuts/wardens-clerk.js),
// on the BUILT game stepped by hand with the drawing off:
//   count    played through in the campaign: five cells looked in at, Sera in the last, the three grates, the Turnkey, the two who go down
//            the drain, the clerk dragged from his desk, and the last page there is
//   left     the desk again, and F held leaves him at it
//   past     SKIP OBJECTIVE out of each part, a retry from each, and nothing of it left in another mission
// ONLY=count,past runs just those.   npm run build && npm run smoke:wardens-clerk
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.wardensClerk, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  const heard = [], hear = () => { const e = document.querySelector('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const i = () => M().i, begun = (n) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 1500, () => T.clear()), 'objective ' + n + ' never begins, at ' + i());

  const q = (s) => document.querySelector(s), up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; }, shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };

  const card = () => document.querySelector('#chapcard.open'), go = (sel = '[data-go]') => { const b = card() && card().querySelector(sel); if (b) b.click(); }, sceneOn = (id) => H().id === id;
  const at = (n, x, z) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 2500, () => { T.clear(); if (x != null) T.put(x, z); }), 'objective ' + n + ' never begins, at ' + i());
  const onward = (n, id) => need(until(() => G.chapter === n && !card() && M().def && M().def.id === id && M().o, 60 * 120, () => { tidy(); shut(); go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'chapter ' + n + ' never begins: ' + [G.chapter, shared.levelPhase, (card() || {}).textContent]);
  // the campaign, gone past as far as this chapter (the daybook taken, and Bex: `key`)
  const here = (key = 'carried') => {
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); GAME.skipObjective(); need(until(() => G.chapter === 1 && !card() && M().o, 60 * 90, () => { tidy(); go(); }), 'chapter 1');
    for (let k = 0; k < 4; k++){ at(k); GAME.skipObjective(); step(5); }
    onward(2, 'other-door'); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14]]){ at(k, x, z); GAME.skipObjective(); step(5); }
    at(3, 0, -31); need(until(() => T.foe() && T.foe().group, 900), 'the lamplighter'); need(until(() => shared.sceneAsk === 'daybook', 60 * 90, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'the daybook'); step(60); T.press(4); need(until(() => !H().id, 60 * 60), 'the lamplighter goes on');
    at(4, 13, -14); GAME.skipObjective(); onward(3, 'ash-road'); at(0); GAME.skipObjective(); at(1, 2, -15.5); const R = GAME.ashRoad; for (let k = 0; k < 3; k++) R.raise(k, true); step(3); R.state().st = 'scene';
    need(GAME.hand.play('ashbex'), 'the scene on the stone'); need(until(() => shared.sceneAsk === 'bex', 60 * 90), 'nothing is asked of Bex'); step(60); if (key === 'taught') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); f(false); }
    need(until(() => !H().id, 60 * 90), 'the stone never ends'); for (const [k, x, z] of [[2, 0, -39], [3, 0, -38]]){ at(k, x, z); GAME.skipObjective(); step(5); } onward(4, 'seven'); at(0); GAME.skipObjective(); at(1); GAME.skipObjective(); at(2, 0, 20); GAME.skipObjective(); onward(5, 'wardens-clerk');
  };
  window.HERE = here;
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-600)); };
  const over = () => need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
  const cells = () => {
    const D = Q.D, d0 = (k) => Q.spots.doors[k]; at(0); step(30, hear); need(N().folk.length >= 2 && N().sera, 'nobody is in');
    for (let k = 0; k < 5; k++){ const [s, z] = d0(k); need(until(() => N().looked.includes(k), 60 * 20, () => { hear(); T.walk(s * (Q.spots.row - 2), z, 5, 0.5); f(!!W().at); }), 'cell ' + k + ' can\'t be looked in at: ' + [P().x, P().z]); f(false); until(() => !document.querySelector('#comms.on'), 60 * 14, hear); }
    need(until(() => sceneOn('clerkcell'), 60 * 30, () => { hear(); const [s, z] = Q.spots.sera; T.walk(s * (Q.spots.row - 1.7), z, 5, 0.5); }), 'nobody in the last cell'); need(until(() => !sceneOn('clerkcell'), 60 * 150, hear), 'it never ends');
    said([...D.WORDS.start, ...D.EMPTY.flat(), ...D.DOORS.flatMap(d => d.lines || []), ...D.WORDS.sera, ...D.CELL.beats], 'in the row');
  };
  const grates = () => {
    at(1); for (let k = 0; k < 3; k++){ const [x, z] = Q.spots.grates[k]; need(until(() => i() > 1 || M().s.marks[k].done, 60 * 20, () => { T.clear(); T.put(x + 1.2, z + 1.2); }), 'grate ' + k + ' never opens'); step(60); need(N().open[k] === 1 && shared.clerk.grates[k].rotation.z > 1.5, 'grate ' + k + ' is still down'); }
  };
  const turnkey = () => { at(2, 0, 5); need(!N().sera && !N().folk.length, 'the row is still full'); need(until(() => T.foe() && T.foe().group, 1500, hear), 'nobody comes out'); need(until(() => i() === 3, 60 * 40, () => { const e = T.foe(); if (e && !e.dead && e.state !== 'spawn') T.hit(e, 9999); }), 'never beaten'); };
  // past the two of them, and in: `key` is what is done with him
  const desk = (key) => {
    const D = Q.D.DESK; at(3); need(N().him && N().kids.length === 2, 'who is about'); T.put(1, -4); need(until(() => N().kids.every(q => q.gone), 60 * 40, hear), 'they never get away: ' + N().kids.map(q => [q.k, q.m.position.x.toFixed(1), q.m.position.z.toFixed(1)])); said(Q.D.WORDS.child, 'by the grate');
    need(until(() => sceneOn('clerkdesk'), 60 * 30, () => T.walk(0, -20.4, 5, 0.5)), 'nobody at the desk: ' + [P().x, P().z]); let wrote = false; need(until(() => shared.sceneAsk === 'clerk', 60 * 150, () => { hear(); wrote = wrote || N().him.write === 1; }), 'nothing is asked'); need(wrote, 'he never writes'); step(60);
    if (key === 'dragged') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); step(150, hear); need(sceneOn('clerkdesk'), 'F still down goes past the rest'); f(false); step(10); }
    need(until(() => !sceneOn('clerkdesk'), 60 * 120, hear), 'it never ends'); said([...D.beats, ...D.then[key]], 'at the desk'); need(N().took === key, 'not ' + key + ': ' + N().took); need(!!N().him === (key === 'left'), 'who is at the desk'); need(!player.touch && !shared.sceneAsk, 'still in it');
  };

  window.PLAYS = {
    count(){
      here(); cells(); grates(); turnkey(); desk('dragged');
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); need(JSON.stringify(S).includes('"clerk":"dragged"'), 'the answer isn\'t kept'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    left(){ here(); for (const [k, x, z] of [[0], [1, 0, 12], [2, 0, 5]]){ at(k, x, z); GAME.skipObjective(); step(5); } desk('left'); need(JSON.stringify(GAME.six.saved()).includes('"clerk":"left"') || until(() => JSON.stringify(GAME.six.saved()).includes('"clerk":"left"'), 60 * 60, () => { tidy(); shut(); go(); }), 'the answer isn\'t kept'); },
    past(){
      for (const k of [1, 2, 3]){ need(T.start('wardens-clerk', k), 'part ' + k + ', by itself'); step(60); need(!!N().folk.length === (k < 2) && !!N().him === (k === 3), 'the wrong people about: ' + k); need(N().open.every(o => (o > 0.9) === (k > 1)), 'the grates: ' + k); }
      need(T.start('wardens-clerk', 0), 'it never begins'); for (const [k, x, z] of [[0], [1, 0, 12], [2, 0, 5], [3, 0, -4]]){ at(k, x, z); step(20); GAME.skipObjective(); step(5); } over();
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.clerk && !N().on && !N().kids.length && !N().him, 'something of it is left'); T.press(4); step(4); need(player.atkT > 0, 'the hands aren\'t free');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['count', 'left', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE WARDEN\'S CLERK: all good');
