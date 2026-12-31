// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT as far as it goes (src/data/campaign-six.js, src/game/six-run.js) and its first chapter, THE QUIET SHIP (src/game/quiet-ship.js,
// src/data/quiet-ship.js, src/world/arenas/recuts/quiet-ship.js), on the BUILT game stepped by hand with the drawing off:
//   ship     played through: three locks, each opening its own cells; nine children who come only with the blade away and nobody near, run
//            back from a lit one and from the guards, and are never touched; the keeper; the ramp, every line of it said
//   lit      the blade never put away: they are slower to trust you, and nobody is stuck
//   past     SKIP OBJECTIVE out of each part, F held through the ramp's scene, and another mission after: nothing of it is left
//   run      the campaign: The Lamp opens it and goes on by itself, Six grown, the Sith's powers in the Jedi's places, no apprentice, nobody can join,
//            the save, on to chapter 2 (the last page there is belongs to the last chapter's own test), and the Jedi's own record as it was
// ONLY=ship,run runs just those.   npm run build && npm run smoke:quiet-ship
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.quietShip, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  const heard = [], hear = () => { const e = document.querySelector('#comms.on .cm-say, #storysub.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const i = () => M().i, begun = (n) => need(until(() => i() === n && M().o && M().s && Object.keys(M().s).length > 0, 1500, () => T.clear()), 'objective ' + n + ' never begins, at ' + i());
  const away = (on) => { const off = player.unlit || player.holstered; if (off !== on){ T.key('z', 'KeyZ'); step(30); } need((player.unlit || player.holstered) === on, 'the blade ' + (on ? 'won\'t go out' : 'won\'t light')); };
  const locks = [[-26.6, 15.5], [26.6, 15.5], [7.6, 26.6]], cell = (b) => Q.along(b, 5), begin = () => need(T.start('quiet-ship', 0), 'it never begins');
  const open = (b) => { need(until(() => M().s.cons[b].done || i() > 0, 60 * 40, () => { T.clear(); T.walk(locks[b][0], locks[b][1], 8, 1); f(!!W().at); }), 'lock ' + b + ' never opens'); f(false); };
  const walkDown = (each) => { const k = N().kids.filter(q => !q.gone && q.d > 0).sort((a, b) => b.d - a.d)[0]; if (k){ const p = k.m.position; T.walk(p.x, p.z, 7, 3.4); } each && each(); };

  const q = (s) => document.querySelector(s), up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; }, shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };

  window.PLAYS = {
    ship(){
      begin(); step(40); need(N().kids.length === 9 && N().kids.every(q => q.m.visible && q.cower > 0.5), 'nine of them, down, from the start');
      for (const b of [0, 1, 2]){ need(!N().fields[b].down, 'field ' + b + ' is open already'); open(b); step(10); need(N().fields[b].down && N().fields[b].meshes.every(m => !m.visible), 'field ' + b + ' stays up'); for (let k = b + 1; k < 3; k++) need(!N().fields[k].down, 'and ' + k + ' with it'); }
      begun(1); let back = 0, fled = 0, asked = 0;
      for (const b of [0, 1, 2]){
        T.clear(); away(false); const [x, z] = GAME.quietShip.P.blocks[b], c = cell(b); need(until(() => T.walk(c.x, c.z, 8, 1), 60 * 30, () => T.clear()), 'no way to cell ' + b); step(90, () => { T.clear(); });
        need(!W().at, 'they\'d come to a lit blade ' + JSON.stringify([b, player.unlit, player.holstered, N().nag, W().at])); need(N().kids.filter(q => q.K.block === b).every(q => q.cower > 0.6), 'nobody is afraid of it');
        away(true); need(until(() => W().at, 200, () => T.clear()), 'nothing to do at cell ' + b + JSON.stringify([P().x, P().z, player.unlit, player.holstered, N().nag, N().st, W(), enemies.filter(e => !e.dead).map(e => [e.group.position.x | 0, e.group.position.z | 0, e.state]), N().blocks])); asked++; need(until(() => N().blocks[b].called, 200, () => { hear(); f(!!W().at); }), 'they aren\'t asked'); f(false);
        const mine = N().kids.filter(q => q.K.block === b); need(until(() => Math.min(...mine.map(q => q.d)) > 3, 60 * 12, () => { hear(); walkDown(); }), 'they don\'t come');
        if (b === 0){ const was = mine.map(q => q.d); away(false); step(80); if (mine.every((q, n) => q.d < was[n])) back++; away(true); }
        need(until(() => N().blocks[b].sent, 60 * 30, () => { hear(); walkDown(); }), 'nobody comes down on them'); let low = 0; need(until(() => enemies.some(e => !e.dead), 400), 'the guards never land');
        const at = mine.map(q => q.d); until(() => low > 0.6 || mine.some((q, n) => q.d < at[n] - 0.2), 1500, () => { hear(); low = Math.max(low, ...mine.map(q => q.cower)); }); if (low > 0.6 || mine.some((q, n) => q.d < at[n])) fled++;
        need(until(() => mine.every(q => q.gone), 60 * 60, () => { T.clear(); hear(); walkDown(); }), 'cell ' + b + ' never gets aboard: ' + mine.map(q => q.d.toFixed(0)));
      }
      need(back === 1, 'a lit blade doesn\'t send them back'); need(fled === 3, 'the guards don\'t: ' + fled); need(N().aboard === 9, 'aboard: ' + N().aboard); note(asked + ' cells asked, all nine aboard');
      begun(2); need(until(() => T.foe() && T.foe().group, 900), 'no keeper'); step(120); need(T.foe().isBoss !== undefined || T.foe().hp > 0, 'the keeper has nothing to him'); need(until(() => i() === 3, 60 * 30, () => T.clear()), 'he never falls');
      need(until(() => N().st === 'scene', 60 * 40, () => T.walk(0, -34.2, 7, 1)), 'the ramp asks nothing'); need(until(() => N().st === 'over' || M().won || M().over, 60 * 90, hear), 'the ramp never ends');
      const B = GAME.quietShip.D.RAMP_SCENE.beats.filter(b => b.say); need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing'); for (const b of B) need(heard.some(h => h.startsWith(b.say.slice(0, 22))), 'never said: ' + b.say + ' · heard: ' + heard.slice(-6).join(' / '));
      need(!player.kneel && !player.touch, 'still on a knee');
    },
    lit(){
      begin(); GAME.skipObjective(); begun(1); let t = 0; T.press(4); step(20); need(!player.unlit && !player.holstered, 'the blade is away already');
      need(until(() => N().aboard === 9, 60 * 60 * 5, () => { t++; T.clear(); const b = N().blocks.findIndex(q => !q.called); const out = N().kids.some(q => !q.gone && N().blocks[q.K.block].called); if (out) walkDown(); else if (b >= 0){ const c = cell(b); T.walk(c.x, c.z, 7, 1); } f(!!W().at); }), 'stuck with ' + N().aboard + ' aboard, ' + JSON.stringify([P().x|0, P().z|0, N().nag|0, N().st, N().blocks, W().at, enemies.length]) + JSON.stringify(N().kids.map(q => +q.d.toFixed(0)))); f(false);
      note('all aboard after ' + Math.round(t / 60) + ' s with it lit');
    },
    past(){
      begin(); for (const n of [0, 1, 2]){ begun(n); step(30); GAME.skipObjective(); }
      begun(3); T.put(0, -33.5); need(until(() => H().id === 'quiet-ramp', 600), 'the scene'); step(40); f(true); need(until(() => H().id !== 'quiet-ramp', 600), 'F held, and it goes on'); f(false); need(until(() => M().won || M().over || G.mode !== 'play', 900), 'then nothing');
      begin(); GAME.skipObjective(); begun(1); need(T.start('refuge', 0), 'the next mission'); step(60); need(!N().kids.length && !shared.quiet, 'something of it is left'); T.press(4); step(4); need(player.atkT > 0, 'the saber does nothing');
    },
    run(){
      const own = JSON.stringify(GAME.profileOf ? GAME.profileOf('jedi').skills || 0 : 0), chap = () => G.chapter, card = () => document.querySelector('#chapcard.open'), go = (sel = '[data-go]') => { const b = card() && card().querySelector(sel); if (b) b.click(); };
      GAME.six.start(); G.mode = 'play'; step(30); need(chap() === 0 && G.storyHero === 'six', 'not its own story'); need(card() && /THE LAMP/i.test(card().textContent), 'no card for The Lamp'); go(); need(until(() => shared.child, 300, () => go()), 'not a child');
      need(until(() => GAME.lamp.state().st === 'do', 3000), 'the lamp'); GAME.skipObjective(); need(until(() => chap() === 1, 60 * 60, () => { tidy(); if (!card()) return; go(); }), 'The Lamp doesn\'t go on to the next: ' + [G.mode, G.chapter, shared.levelPhase, shared.phaseT, M().won, M().over, i(), !!M().o, G.skillSelect, H().id, JSON.stringify(GAME.lamp.state().st)].join());
      need(until(() => !card() && M().o, 1200, () => go()), 'chapter 1 never begins'); need(!shared.child && G.playAs !== null, 'still a child'); need(!GAME.six.kind(), 'somebody could join'); need(GAME.six.store().some(x => x.id === 'dread') && !GAME.six.store().some(x => x.id === 'barrier'), 'the Jedi\'s powers in it');
      for (let k = 0; k < 4; k++){ const w = i(); need(until(() => i() === w && !!M().o, 1200, () => T.clear()), w + ' never begins'); GAME.skipObjective(); need(until(() => i() !== w || M().over || M().won, 600), 'can\'t skip ' + w); }
      need(until(() => chap() === 2 && card() && /THE OTHER DOOR/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/THE OTHER DOOR/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'it doesn\'t go on to chapter 2: ' + shared.levelPhase + ' ' + G.chapter + ' ' + (card() || {}).textContent);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.chapter === 1 && S.closed && !GAME.six.over(), 'its save: ' + JSON.stringify(S && { t: S.tale, c: S.closed, ch: S.chapter }));
      GAME.six.play(); G.mode = 'play'; need(until(() => G.storyHero === 'six' && chap() === 2 && M().def && M().def.id === 'other-door' && M().o, 60 * 60, () => { tidy(); shut(); go(); }), 'the save of somebody who waited here doesn\'t go on: ' + [G.mode, chap(), shared.levelPhase, (card() || {}).textContent]);
      need(!GAME.six.jediRun(), 'the Jedi has a run of it'); need(own === JSON.stringify(GAME.profileOf ? GAME.profileOf('jedi').skills || 0 : 0), 'the Jedi learned something'); note('saved at chapter ' + S.chapter);
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['ship', 'lit', 'past', 'run']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE QUIET SHIP: all good');
