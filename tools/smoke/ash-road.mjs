// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, chapter 3: THE ASH ROAD (src/game/ash-road.js, src/data/ash-road.js, src/world/arenas/recuts/ash-road.js), on the BUILT
// game stepped by hand with the drawing off:
//   road     played through in the campaign: nobody moves in the ash until the blade is lit, a patrol gets them down, three stones come up,
//            eight go over and Bex doesn't, Bex taught (a press) and walking with other eyes, the yard, and the gate with its window lit
//   carried  the other answer: F held gives it, and it isn't also a skip; the save keeps it, and the last page there is comes after
//   past     SKIP OBJECTIVE out of each part, a retry from each part, a blade never lit (they come on in the end), and another mission after
// ONLY=road,past runs just those.   npm run build && npm run smoke:ash-road
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, step, until, need, note } = T, Q = GAME.ashRoad, N = () => Q.state(), H = () => GAME.hand.state(), W = () => GAME.work();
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
  // the campaign, gone past as far as this chapter (the daybook taken)
  const here = () => {
    GAME.six.start(); G.mode = 'play'; need(until(() => GAME.lamp.state().st === 'do', 3000, () => go()), 'The Lamp'); GAME.skipObjective(); need(until(() => G.chapter === 1 && !card() && M().o, 60 * 90, () => go()), 'chapter 1');
    for (let k = 0; k < 4; k++){ at(k); GAME.skipObjective(); step(5); }
    onward(2, 'other-door'); for (const [k, x, z] of [[0], [1, 0, 11], [2, 13, -14]]){ at(k, x, z); GAME.skipObjective(); step(5); }
    at(3, 0, -31); need(until(() => T.foe() && T.foe().group, 900), 'the lamplighter'); need(until(() => shared.sceneAsk === 'daybook', 60 * 90, () => { const e = T.foe(); if (e && !e.dead) e.hp = 1; }), 'the daybook'); step(60); T.press(4); need(until(() => !H().id, 60 * 60), 'the lamplighter goes on');
    at(4, 13, -14); GAME.skipObjective(); onward(3, 'ash-road'); window.shut = shut;
  };
  window.HERE = here;
  const said = (l, what) => { for (const b of l) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 12))), what + ': never said: ' + b.say + ' of ' + heard.join(' / ').slice(-500)); };
  const kids = () => N().kids, bex = () => kids().find(q => q.K.id === 'bex'), hd = () => Q.nearest(P().x, P().z);
  // ahead of them down the road as far as d, as a player walks: not so far that they lose you
  const lead = (d, n = 60 * 60, each) => until(() => hd() > d - 0.6, n, () => { hear(); const h = hd(), q = Q.along(Math.min(d, h + 2.5, N().d + 11)); T.walk(q.x, q.z, 5, 0.3); G.yaw = Math.atan2(q.x - P().x, q.z - P().z); if (each) each(); });
  const lit = () => !player.unlit && !player.holstered, blade = (on) => { if (lit() !== on){ T.key('z', 'KeyZ'); step(40); } need(lit() === on, 'the blade won\'t ' + (on ? 'light' : 'go out')); };
  const river = () => {
    at(1, 0, -15); for (let k = 0; k < 3; k++){ const [x, z] = k ? shared.ash.stones[k - 1] && [shared.ash.stones[k - 1].x, shared.ash.stones[k - 1].z] : [0, -18.2]; need(until(() => N().up > k, 60 * 20, () => { hear(); T.walk(x, z, 5, 0.6); f(!!W().at); }), 'stone ' + k + ' never comes up: ' + [P().x, P().y, P().z]); f(false); step(25); need(shared.ash.stones[k].g.position.y > -0.05, 'stone ' + k + ' stays down'); }
    const hurt = player.hp; T.tough = false; need(until(() => N().st === 'bex', 60 * 40, () => { hear(); T.walk(4, -36, 6, 0.5); }), 'they never get over: ' + N().st + ' ' + kids().filter(q => q.to).length); T.tough = true;
    step(60, hear); need(player.hp >= hurt - 1, 'the stones burn you'); need(kids().filter(q => q !== bex()).every(q => q.m.position.z < -30), 'somebody is still on the far side: ' + kids().map(q => q.K.id + ' ' + q.m.position.toArray().map(v => v.toFixed(1))).join(' / ')); need(Math.abs(bex().m.position.z + 26) < 1 && bex().m.position.y > 0.3, 'Bex isn\'t on the middle stone');
    need(until(() => sceneOn('ashbex'), 60 * 20, () => { hear(); T.walk(0, -27.5, 5, 0.8); }), 'nobody goes back for Bex'); need(until(() => shared.sceneAsk === 'bex', 60 * 90, hear), 'nothing is asked'); step(60);
  };
  const crossed = (key) => { need(until(() => !sceneOn('ashbex'), 60 * 90, hear), 'it never ends'); said([...Q.D.BEX.beats, ...Q.D.BEX.then[key]], 'on the stone'); need(!!bex().eyes === (key === 'taught'), 'Bex\'s eyes: ' + key); need(!player.touch, 'still carrying somebody'); };
  const last = (key) => {
    at(3, 0, -38); const D = Q.D.GATE; need(until(() => sceneOn('ashgate'), 1800, () => T.walk(0, -47.5, 5, 0.6)), 'nobody at the gate'); need(kids().every(q => q.m.visible), 'not all nine are at the gate'); need(until(() => !sceneOn('ashgate'), 60 * 120, hear), 'it never ends');
    said([...D.open, ...D.mid[key], ...D.beds.took, ...D.close], 'at the gate'); need(shared.ash.lamp.pane.visible, 'the window is still dark'); need(kids().every(q => !q.m.visible), 'somebody is left outside'); need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
  };

  window.PLAYS = {
    road(){
      here(); step(40); blade(false); lead(30, 3000, () => T.clear()); step(100); need(N().ash > 0.9, 'no ash: ' + N().ash); const d = N().d; need(N().lost, 'they can see you with the blade out: ' + hd()); step(150, hear); need(N().d - d < 0.2, 'they walk blind');
      blade(true); step(120, hear); need(N().d > d + 1, 'a lit blade, and nobody follows it'); lead(52, 3000, () => T.clear()); need(until(() => T.live().length > 0, 60 * 20, () => { hear(); lead(Math.min(hd() + 1, 74), 2); }), 'nobody lies in wait'); T.clear();
      lead(Q.bank, 60 * 120, () => T.clear()); need(until(() => i() === 1, 900, () => { hear(); T.clear(); T.walk(0, -14.6, 5, 0.3); }), 'the river never comes: ' + [N().d, Q.bank, T.M().o && T.M().o.kind, enemies.map(e => [e.type, e.state, e.dead, e.converted, e.group.position.x.toFixed(1), e.group.position.z.toFixed(1)].join(' ')).join(' / ')]);
      said([...Q.D.WORDS.start, ...Q.D.WORDS.ash[0], ...Q.D.WORDS.seen, ...Q.D.WORDS.walked, ...Q.D.WORDS.bank], 'on the road');
      river(); T.press(4); crossed('taught'); at(2); need(until(() => i() === 3, 60 * 150, () => { hear(); T.clear(); T.walk(0, -39.5, 6, 1); }), 'the yard is never theirs'); last('taught'); note('nine to the gate, ' + heard.length + ' lines');
    },
    carried(){
      here(); at(0); GAME.skipObjective(); river(); f(true); need(until(() => !shared.sceneAsk, 600), 'F held answers nothing'); step(150, hear); need(sceneOn('ashbex'), 'F still down from the answer goes past the rest of it'); f(false); crossed('carried');
      at(2); GAME.skipObjective(); last('carried');
      need(until(() => card() && /To be continued/i.test(card().textContent), 60 * 120, () => { tidy(); shut(); if (card() && !/To be continued/i.test(card().textContent)) go(); if (GAME.calmTarget()){ const c = GAME.calmTarget(); T.walk(c.x, c.z, 6, 0.5); } }), 'no last page: ' + shared.levelPhase + ' ' + G.chapter);
      const S = GAME.six.saved(); need(S && S.tale === 'six' && S.closed && GAME.six.over(), 'its save'); need(JSON.stringify(S).includes('"bex":"carried"'), 'the answer isn\'t kept'); go(); step(30); need(G.mode === 'menu', 'the way out goes nowhere: ' + G.mode);
    },
    past(){
      for (const k of [1, 2, 3]){ need(T.start('ash-road', k), 'part ' + k + ', by itself'); step(30); need(N().kids.length === 9 && (k < 2 || N().up === 3), 'not where they had got to: ' + k); }
      need(T.start('ash-road', 0), 'it never begins'); step(30); blade(false); lead(30, 3000, () => T.clear()); const d = N().d; step(60 * 23, () => T.clear()); need(N().d > d + 0.5, 'a blade never lit, and they are stuck in the ash');
      for (const [k, x, z] of [[0], [1], [2, 0, -39], [3, 0, -38]]){ at(k, x, z); step(20); GAME.skipObjective(); step(5); } need(until(() => M().won || M().over || G.mode !== 'play', 900), 'and then nothing');
      need(T.start('refuge', 0), 'the next mission'); step(60); need(!shared.ash && !N().on, 'something of it is left'); blade(true); T.press(4); step(4); need(player.atkT > 0, 'the hands aren\'t free');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['road', 'carried', 'past']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.stack.split('\n').slice(0, 3).join(' | ') }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 400) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 600); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE ASH ROAD: all good');
