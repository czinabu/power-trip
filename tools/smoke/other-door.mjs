// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 2: THE OTHER DOOR (src/game/other-door.js, src/data/other-door.js, src/world/arenas/recuts/other-door.js), on the BUILT
// game stepped by hand with the drawing off:
//   door     played through in the campaign: the undercroft, three seals that show once they are set, the book page by page, the lamplighter
//            beaten and out of the fight while you talk, the book taken, and Seven at the gate, every line of it said
//   burned   the other answer: F held gives it and doesn't run on past the rest, the save keeps it, and the last page there is comes after
//   past     SKIP OBJECTIVE out of each part, F held through a scene, the duel outside the campaign, and another mission after: nothing is left
// ONLY=door,past runs just those.   npm run build && npm run smoke:other-door
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.otherDoor, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  // the campaign, gone past as far as this chapter
  const here = () => {
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); GAME.skipObjective(); need(until(() => G.chapter === 1 && !card() && M().o, 60 * 90, () => go()), 'chapter 1');
    for (let k = 0; k < 4; k++){ need(until(() => i() === k && !!M().o && Object.keys(M().s || {}).length > 0, 1500, () => T.clear()), 'chapter 1, ' + k); GAME.skipObjective(); step(5); }
    need(until(() => G.chapter === 2 && !card() && M().def && M().def.id === 'other-door' && M().o, 60 * 120, () => { tidy(); shut(); go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'chapter 2 never begins: ' + [G.chapter, shared.levelPhase, (card() || {}).textContent]);
  };
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-500)); };
  // to the lamplighter's last breath, and on to the answer
  const beaten = () => {
    need(until(() => T.foe() && T.foe().group, 900), 'nobody bars the way'); step(60); need(!T.foe().dead && T.foe().callName === 'THE LAMPLIGHTER', 'not the lamplighter');
    need(until(() => sceneOn('lamplight'), 3000, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'beaten, and nothing comes of it'); step(5); need(!enemies.some(e => !e.dead), 'somebody is still fighting while you talk');
    need(until(() => shared.sceneAsk === 'daybook', 60 * 90, hear), 'nothing is asked'); step(60);
  };
  const last = (key) => {
    at(4, 13, -14); const D = Q.D.SEVEN; need(until(() => sceneOn('seven'), 1800, () => T.walk(3.4, 7.6, 7, 0.6)), 'she isn\'t at the gate'); need(until(() => !sceneOn('seven'), 60 * 90, hear), 'it never ends');
    said([...D.open, ...D.mid[key], ...D.close], 'at the gate'); need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing'); need(!player.touch, 'still reaching for something');
  };

  window.PLAYS = {
    door(){
      here(); step(20); const O = shared.other; need(O && O.seals.length === 3 && O.seals.every(m => !m.visible) && O.fires.every(f => !f.visible), 'the place isn\'t as it was left');
      need(until(() => i() === 1, 60 * 30, () => { hear(); T.walk(0, 13.5, 7, 0.6); }), 'the undercroft never ends'); said(Q.D.ABOVE.flatMap(a => a.lines.map(l => ({ say: Array.isArray(l) ? l[1] : l.say || l.text }))), 'overhead');
      at(1, 0, 11); for (const [k, [x, z]] of Q.D.OTHER_MISSION.objectives[1].marks.map(m => m.at).entries()){ need(until(() => i() > 1 || M().s.marks[k].done, 60 * 40, () => { T.clear(); T.walk(x, z + 1.6, 8, 1); f(!!W().at); }), 'seal ' + k + ' never sets'); f(false); step(10); need(O.seals[k].visible, 'no mark on seal ' + k); }
      at(2); need(until(() => sceneOn('daybook'), 60 * 40, () => { T.clear(); const p = P(); if (p.z > -15.5 && Math.abs(p.x - 13) > 1) T.walk(13, -13, 7, 0.5); else T.walk(p.z > -19 ? 13 : 0, p.z > -19 ? -21 : -33, 7, 0.5); }), 'no way to the lamp: ' + [P().x, P().z]);
      need(until(() => !sceneOn('daybook'), 60 * 120, () => { hear(); }), 'the book is never put down'); said(Q.D.DESK.beats, 'at the desk');
      at(3); beaten(); T.press(4); const D = Q.D.AFTER; need(until(() => !sceneOn('lamplight'), 60 * 90, hear), 'it never ends'); said([...D.beats, ...D.then.took], 'after the fight'); need(N().took === 'took' && O.fires.every(q => q.visible) && !O.lamp.g.visible, 'what it leaves: ' + N().took);
      last('took'); note('three seals, the book taken, ' + heard.length + ' lines');
    },
    burned(){
      here(); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14]]){ at(k, x, z); GAME.skipObjective(); step(5); } at(3, 0, -31); beaten();
      f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); step(150); need(sceneOn('lamplight'), 'F still down from the answer goes past the rest of it'); f(false); step(10);
      need(until(() => !sceneOn('lamplight'), 60 * 90, hear), 'it never ends'); said(Q.D.AFTER.then.burned, 'after the fire'); need(N().took === 'burned', 'not burned: ' + N().took); last('burned');
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter + ' ' + (card() || {}).textContent);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save: ' + JSON.stringify(S && { t: S.tale, c: S.closed, ch: S.chapter })); need(JSON.stringify(S).includes('"daybook":"burned"'), 'the answer isn\'t kept'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode); note('saved, closed, burned');
    },
    past(){
      need(T.start('other-door', 0), 'it never begins'); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14], [3, 0, -31]]){ at(k, x, z); step(30); GAME.skipObjective(); step(5); }
      at(4, 13, -14); T.put(3.4, 8); need(until(() => sceneOn('seven'), 600), 'the scene'); step(40); f(true); need(until(() => !sceneOn('seven'), 600), 'F held, and it goes on'); f(false); need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
      need(T.start('other-door', 3), 'the duel, by itself'); need(until(() => T.foe() && T.foe().group, 900), 'nobody bars the way'); need(until(() => sceneOn('lamplight'), 3000, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'no scene'); need(until(() => !sceneOn('lamplight'), 60 * 120), 'with nothing to ask it never ends');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.other && !N().on, 'something of it is left'); T.press(4); step(4); need(player.atkT > 0, 'the hands aren\'t free');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['door', 'burned', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE OTHER DOOR: all good');
