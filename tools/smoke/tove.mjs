// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 6: TOVE (src/game/tove.js, src/data/tove.js, src/world/arenas/recuts/tove.js), on the BUILT game stepped by hand with
// the drawing off:
//   hunt     played through in the campaign, after the clerk: every set of tracks looked at, a false one followed at each fork, the Empire,
//            the duel and the sand in it, Tove let go, the lamp lit, and the last page there is
//   first    Tove picked before the clerk (Act II's card): she is brought home, and Tessaril comes after her
//   past     SKIP OBJECTIVE out of each part, a retry from each, and nothing of it left in another mission
// ONLY=hunt,past runs just those.   npm run build && npm run smoke:tove
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.tove, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  let PICK = 'lothal'; const heard = [], hear = () => { const e = document.querySelector('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const i = () => M().i, begun = (n) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 1500, () => T.clear()), 'objective ' + n + ' never begins, at ' + i());

  const q = (s) => document.querySelector(s), up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; }, shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };

  const card = () => document.querySelector('#chapcard.open'), go = (sel = '[data-go]') => { const b = card() && (card().querySelector('.cc-pick [data-go="' + PICK + '"]') || card().querySelector(sel)); if (b) b.click(); }, sceneOn = (id) => H().id === id;
  const at = (n, x, z) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 2500, () => { T.clear(); if (x != null) T.put(x, z); }), 'objective ' + n + ' never begins, at ' + i());
  const onward = (n, id) => need(until(() => G.chapter === n && !card() && M().def && M().def.id === id && M().o, 60 * 120, () => { tidy(); shut(); go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'chapter ' + n + ' never begins: ' + [G.chapter, shared.levelPhase, (card() || {}).textContent]);
  // the campaign, gone past as far as this chapter (the daybook taken, and Bex: `key`)
  const here = (first = 'lothal') => {
    const key = 'carried';
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); GAME.skipObjective(); need(until(() => G.chapter === 1 && !card() && M().o, 60 * 90, () => { tidy(); go(); }), 'chapter 1');
    for (let k = 0; k < 4; k++){ at(k); GAME.skipObjective(); step(5); }
    onward(2, 'other-door'); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14]]){ at(k, x, z); GAME.skipObjective(); step(5); }
    at(3, 0, -31); need(until(() => T.foe() && T.foe().group, 900), 'the lamplighter'); need(until(() => shared.sceneAsk === 'daybook', 60 * 90, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'the daybook'); step(60); T.press(4); need(until(() => !H().id, 60 * 60), 'the lamplighter goes on');
    at(4, 13, -14); GAME.skipObjective(); onward(3, 'ash-road'); at(0); GAME.skipObjective(); at(1, 2, -15.5); const R = GAME.ashRoad; for (let k = 0; k < 3; k++) R.raise(k, true); step(3); R.state().st = 'scene';
    need(GAME.hand.play('ashbex'), 'the scene on the stone'); need(until(() => shared.sceneAsk === 'bex', 60 * 90), 'nothing is asked of Bex'); step(60); if (key === 'taught') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); f(false); }
    need(until(() => !H().id, 60 * 90), 'the stone never ends'); for (const [k, x, z] of [[2, 0, -39], [3, 0, -38]]){ at(k, x, z); GAME.skipObjective(); step(5); } onward(4, 'seven'); at(0); GAME.skipObjective(); at(1); GAME.skipObjective(); at(2, 0, 20); GAME.skipObjective();
    PICK = first; if (first === 'hoth') return onward(5, 'tove'); onward(5, 'wardens-clerk'); for (const [k, x, z] of [[0], [1, 0, 12], [2, 0, 5], [3, 0, -4]]){ at(k, x, z); GAME.skipObjective(); step(5); } onward(6, 'tove');
  };
  window.HERE = here;
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-600)); };
  const quiet = (n = 60 * 14) => until(() => !document.querySelector('#comms.on'), n, hear), endOf = (n, k) => Q.spots.forks[n].ways[k].at(-1);
  // every set of tracks looked at, one that isn't hers followed to its end, and then hers
  const hunt = () => {
    const H = Q.D.HUNT.forks; at(0);
    for (let n = 0; n < 3; n++){
      need(until(() => N().fork === n, 600, hear), 'never at fork ' + n); quiet();
      for (let k = 0; k < H[n].look.length; k++){ const [x, z] = Q.signs[n][k]; need(until(() => N().looked.includes(k), 60 * 20, () => { hear(); T.walk(x, z, 5, 0.5); f(!!W().at); }), 'tracks ' + n + k + ' can\'t be looked at: ' + [P().x, P().z]); f(false); quiet(); }
      const hp = player.hp, [x, z] = endOf(n, 1); T.put(x, z + 1); need(until(() => N().gone.includes(1), 60), 'the false ones end in nothing: ' + n); need(player.hp < hp && !shared.tove.trails[n][1].mesh.visible && N().fork === n, 'nothing comes of it: ' + n);
      need(until(() => enemies.length, 600, hear), 'nobody heard it'); need(until(() => { T.clear(); return !enemies.length; }, 900, hear), 'they never go'); T.put(...Q.spots.forks[n].at); step(20); need(!N().back, 'still sent back'); T.put(...endOf(n, 0)); step(3);
    }
    said([...Q.D.WORDS.start, ...Q.D.WORDS.forks.flat().filter(Boolean), ...H.flatMap(q => [...q.look, q.coin[1]].map(say => ({ say })))], 'in the field');
    T.put(0, -14); need(until(() => i() === 1, 60 * 20, hear), 'never at her door'); said(Q.D.WORDS.mouth, 'at the door');
  };
  const hunters = () => { at(1, 0, -11); let most = 0; need(until(() => i() === 2, 60 * 60, () => { hear(); most = Math.max(most, enemies.length); if (N().sentT > 3) T.clear(); }), 'the hunters never end: ' + [N().sent, enemies.length]); need(N().sent === 2 && most >= 5, 'too few of them: ' + most); said([...Q.D.WORDS.hunters, ...Q.D.WORDS.last], 'in the yard'); };
  const duel = (sand) => {
    at(2, 0, -20.5); need(until(() => T.foe() && T.foe().group, 1500, hear), 'nobody comes out'); need(!N().lit, 'the lamp is lit already');
    if (sand) need(until(() => T.foe().group.visible === false, 60 * 30, () => { player.hp = player.maxHp; T.foe().hp = T.foe().maxHp; }), 'she never goes behind the sand');
    need(until(() => sceneOn('tovetalk'), 60 * 40, () => { player.hp = player.maxHp; const e = T.foe(); if (e && !e.dead && e.state !== 'spawn') e.hp = Math.min(e.hp, 1); }), 'never beaten');
  };
  const talk = (key) => {
    const D = Q.D.TALK; need(until(() => shared.sceneAsk === 'tove', 60 * 200, hear), 'nothing is asked'); step(60);
    if (key === 'back') T.press(4); else { f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); step(150, hear); need(sceneOn('tovetalk'), 'F still down goes past the rest'); f(false); step(10); }
    let n = 0; need(until(() => !sceneOn('tovetalk'), 60 * 200, () => { hear(); if (W().at) f(++n % 12 < 6); else f(false); }), 'it never ends'); f(false);
    said([...D.beats, ...D.then[key]], 'under the window'); need(N().took === key && N().lit === (key === 'run'), 'not ' + key + ': ' + [N().took, N().lit]); need(!player.touch && !shared.sceneAsk, 'still in it');
  };
  const kept = (a) => JSON.stringify(GAME.six.saved()).includes(a);

  window.PLAYS = {
    hunt(){
      here(); need(G.actTwo === 'lothal', 'which came first: ' + G.actTwo); hunt(); hunters(); duel(true); talk('run');
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); need(kept('"tove":"run"'), 'the answer isn\'t kept'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    first(){
      here('hoth'); need(G.actTwo === 'hoth', 'the pick isn\'t kept'); for (const [k, x, z] of [[0], [1, 0, -11]]){ at(k, x, z); GAME.skipObjective(); step(5); } duel(); talk('back');
      PICK = 'none'; onward(6, 'wardens-clerk'); need(kept('"tove":"back"') && GAME.six.saved().actTwo === 'hoth', 'what is kept: ' + JSON.stringify(GAME.six.saved()).slice(0, 300));
      for (const [k, x, z] of [[0], [1, 0, 12], [2, 0, 5], [3, 0, -4]]){ at(k, x, z); GAME.skipObjective(); step(5); }
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page after the clerk: ' + shared.levelPhase + ' ' + G.chapter);
    },
    past(){
      for (const k of [1, 2]){ need(T.start('tove', k), 'part ' + k + ', by itself'); step(60); need(!N().marks.length && !N().lit && shared.tove, 'something of the hunt is left: ' + k); }
      need(T.start('tove', 0), 'it never begins'); for (const [k, x, z] of [[0], [1, 0, -11], [2, 0, -20.5]]){ at(k, x, z); step(20); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.tove && !N().on && !N().marks.length, 'something of it is left'); T.press(4); step(4); need(player.atkT > 0, 'the hands aren\'t free');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['hunt', 'first', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('TOVE: all good');
