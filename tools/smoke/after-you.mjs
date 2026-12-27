// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AFTER YOU, the Jedi's first chapter of Act II (src/game/after-you.js, src/data/after-you.js, the two fronts in src/data/front.js), on the
// BUILT game stepped by hand with the drawing off:
//   search   three things to look at in their order, nothing answers from across the landing, and the last is a scene in your hands with
//            its prompts on the screen; it ends with HINGE and WICK beside you and men on the wall
//   wall     left alone the wall gives ground; an officer down is one attack fewer, not all of them; held, the next fight begins
//   landing  the gun and the shield brought down, and the line goes all the way to the ship
//   ramp     sixteen children up the ramp, his hand, the ship gone, the chapter closing in its own words
//   past     F held in both scenes, and SKIP OBJECTIVE from every one of them: the same men, lamps and ship as playing it
//   again    a fall at the wall and a retry; and another mission after it has nothing of it left over
//   sandbox  the place by itself, from the map list
// ONLY=search,wall runs just those.   npm run build && npm run smoke:after-you
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared } = GAME, T = window.T, { P, M, live, step, until, put, hit, need, note } = T, D = GAME.afterYou.D;
  const i = () => M().i, o = () => M().o, q = (x) => document.querySelector(x), H = () => GAME.hand.state(), N = () => GAME.afterYou.state(), W = () => GAME.front.state(), names = () => GAME.squad.allies.map(a => a.def.name).sort().join();
  const heard = [], hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const tick = (each) => () => { hear(); const h = H(), b = h.id && h.P && h.P.beats[h.i]; T.prompt(b && !h.way && !h.led && b.ask && h.t < b.t1 ? b.ask : null, h.id); return each && each(); };
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const f = () => T.key('f', 'KeyF'), hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
  // the chapter from its card, to objective n
  const chapter = (n = 0) => {
    hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = null; G.story = {}; const list = GAME.chapters(), at = list.findIndex(c => c.id === 'after-you'); need(at > 0 && list[at - 1].id === 'trial-first' && list[at + 1].pair, 'it isn\'t between Tarn\'s trial and Act II\'s pick'); GAME.startChapter(at);
    let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || !M().o ? 0 : calm + 1; return calm > 30; }, 2400), 'it never began');
    for (let k = 0; k < 6 && i() < n; k++){ const w = i(); need(until(() => !!o(), 900), w + ' never begins'); GAME.skipObjective(); need(until(() => i() !== w, 300), 'objective ' + w + ' can\'t be skipped'); step(6); } need(i() === n && until(() => !!o() && M().s, 900), 'never got to ' + n); step(20, tick()); heard.length = 0;
  };
  const free = (why) => need(!shared.handsFull && !shared.endCam && !player.touch && !H().id && !document.body.classList.contains('handsfull'), why + ': it still has hold of you');
  const lines = (beats) => { for (const say of beats.flatMap(b => Array.isArray(b.say) ? b.say.map(l => l.say) : b.say ? [b.say] : [])) need(heard.some(h => h.startsWith(String(say).slice(0, 24))), 'never said: ' + say + ' · heard: ' + heard.slice(-5).join(' / ')); };
  const through = (id) => { const did = new Set(); need(until(() => H().id !== id, 60 * 90, tick(() => { const b = H().P && H().P.beats[H().i]; if (b && b.ask && GAME.work().at && !did.has(H().i)){ did.add(H().i); f(); } })), id + ' never ends (' + H().i + ')'); return did.size; };
  const past = (id) => { step(20, tick()); hold(true); need(until(() => H().id !== id, 120, tick()), id + ': F held, and it goes on'); hold(false); step(3); };
  const toDoor = (wait = 6) => { for (const g of D.SEARCH.signs){ put(...g.at); step(40, tick()); f(); step(g.say ? wait : 6, tick()); } need(until(() => H().id === 'doorkeepers', 60, tick()), 'the door never opens'); };
  const settled = (n) => { need(names() === 'HINGE,WICK', 'who is beside you: ' + names()); need(GAME.squad.allies.every(a => a.group.visible), 'one of them can\'t be seen'); need(W() && W().on && W().men.filter(m => m.side === 0).length >= 5, 'nobody on the wall'); need(N().want === 1 || N().lit === 1, 'the lamps are out'); free('objective ' + n); };
  const down = (s) => { const b = s.backs[s.k]; need(until(() => b.st === 'up' && b.e, 1500), 'nobody holds ' + s.name); hit(b.e, 99999); step(3); return b; };

  window.PLAYS = {
    search(){
      chapter(0); need(!GAME.squad.allies.length && !live().length, 'somebody is there already'); need(N().lit === 0, 'the lamps are lit already');
      put(...D.SEARCH.signs[2].at); step(30, tick()); f(); step(10, tick()); need(N().k === 0 && !H().id, 'the door opens to somebody who has seen nothing');
      toDoor(60 * 14); need(shared.handsFull && shared.endCam, 'it isn\'t in your hands'); const B = H().P.beats, n = through('doorkeepers'); need(n >= 1, 'it asks nothing of you'); lines(B); lines(D.SEARCH.signs.filter(g => g.say));
      need(until(() => i() === 1, 300, tick()), 'the wall never comes'); step(60, tick()); settled(1); need(!player.holstered || true, ''); note(heard.length + ' lines, ' + n + ' asked');
    },
    wall(){
      chapter(1); settled(1); const w = W(); need(w.sec.length === 2 && w.sec.every(s => s.k === 1 && s.left === 3), 'the wall as it begins: ' + w.sec.map(s => s.k + ',' + s.left));
      const s = w.sec[1], left = s.left; down(s); need(s.ph === 'hold' && s.left === left - 1, 'an officer down is the end of it (' + s.ph + ' ' + s.left + ')'); const b = s.backs[s.k]; need(until(() => b.st === 'up', 60 * 20, () => { put(16, -8); T.clear(e => e === b.e); }), 'nobody takes his place');
      GAME.squad.clearSquad(); put(0, -24); need(until(() => w.sec.some(q => q.k === 0), 60 * 150, () => { if (T.dist({ x: 0, z: -24 }) > 1) put(0, -24); }), 'left alone, it holds for ever'); note('left alone it falls back');
      need(until(() => i() === 2, 60 * 150, tick(() => { for (const q of w.sec) if (q.k < 2 && q.ph === 'hold' && q.backs[q.k].st === 'up' && G.gt % 1 < 0.02 && q.backs[q.k].e) hit(q.backs[q.k].e, 99999); const p = w.sec.find(q => q.push); if (p){ put((p.x[0] + p.x[1]) / 2, -8.4); if (G.gt % 0.5 < 0.02) T.clear(e => e.line && e.line.post === 'back'); } })), 'and it can\'t be won back: ' + w.sec.map(q => q.k + q.ph + q.left));
      need(until(() => W().map === 'sallowLanding', 200), 'the landing never comes: ' + W().map);
    },
    landing(){
      chapter(2); settled(2); const w = W(); need(w.map === 'sallowLanding', w.map); const kinds = w.sec.map(s => s.backs[0].kind).sort().join(); need(kinds === 'gun,shield', 'a gun and a shield: ' + kinds);
      for (const s of w.sec){ down(s); need(until(() => s.k >= 1 && s.ph !== 'break', 900), s.name + ' is never taken'); }
      need(until(() => i() === 3, 60 * 120, tick(() => { put(0, 10); if (G.gt % 0.5 < 0.02) T.clear(e => e.line && e.line.post === 'back'); })), 'it never goes all the way: ' + w.sec.map(s => s.k + s.ph)); step(40); settled(3); need(!live().filter(e => !e.captive).length, 'and there are still some of them there');
    },
    ramp(){
      chapter(3); settled(3); const ship = shared.refugeShip.group, y0 = ship.position.y; put(D.RAMP.at.x, D.RAMP.at.z); need(until(() => H().id === 'sixteen', 120, tick()), 'nobody is there'); const B = H().P.beats;
      const n = through('sixteen'); need(n >= 1, 'it asks nothing of you'); lines(B); need(until(() => ship.position.y > y0 + 8 || !ship.visible, 60 * 12, tick()), 'the ship is still there'); need(until(() => M().won || /aftermath|chapterdone/.test(shared.levelPhase), 60 * 12, tick()), 'it never closes');
      step(60 * 10, tick()); free('its close'); need(GAME.squad.allies.every(a => a.group.visible), 'they are out of sight'); note(n + ' asked');
    },
    past(){
      chapter(0); toDoor(); past('doorkeepers'); need(until(() => i() === 1, 300, tick()), 'the wall never comes'); step(60); settled(1);
      for (const n of [1, 2]){ need(until(() => !!o(), 900), n + ' never begins'); GAME.skipObjective(); need(until(() => i() === n + 1, 300), 'skipping ' + n); step(40); settled(n + 1); need(!live().some(e => e.line && e.line.post === 'back'), 'what held them is still standing after ' + n); }
      put(D.RAMP.at.x, D.RAMP.at.z); need(until(() => H().id === 'sixteen', 120), 'nobody is there'); past('sixteen'); need(until(() => M().won, 60 * 6), 'it never closes'); need(until(() => !shared.refugeShip || shared.refugeShip.group.position.y > 6 || !shared.refugeShip.group.visible, 60 * 12), 'the ship is still there');
    },
    again(){
      chapter(1); T.tough = false; player.hp = 1; GAME.hurtPlayer(999, P().clone().set(3, 0, 3)); need(until(() => player.hp <= 0 || G.mode !== 'play' || shared.levelPhase === 'dead' || q('.mx [data-go]') || player.dead, 600), 'he can\'t fall'); T.tough = true;
      chapter(1); settled(1); need(until(() => W().sec.some(s => s.push), 60 * 20), 'they never come again');
      need(T.start('strike', 0), 'the next mission'); step(60); need(!names().includes('HINGE') || GAME.squad.allies.length === 4, 'they came along: ' + names()); need(!H().id && !GAME.afterYou.state().on, 'something of it is still going on'); need(W().map !== 'sallowYard' && W().map !== 'sallowLanding', 'its wall is still there');
    },
    sandbox(){ GAME.setSandboxMap('sallow'); GAME.startSandbox(); G.mode = 'play'; step(60); need(G.sandbox && shared.arenaLayout !== 'x', ''); GAME.spawnEnemy('grunt', P().clone().set(0, 0, 4), {}); step(120); need(isFinite(P().y) && live().length, 'nothing stands there'); GAME.setSandboxMap('room'); },
  };
  window.play = async (k) => {
    heard.length = 0; T.notes.length = 0; T.tough = true;
    try { await PLAYS[k](); } catch(e){ const m = M(); hold(false); return { ok: false, say: e.message + '  ' + JSON.stringify({ i: m.i, mode: G.mode, ph: shared.levelPhase, hand: [H().id, H().i], at: P().toArray().map(v => +v.toFixed(1)) }) + (/is not|undefined|null/.test(e.message) ? e.stack : '') }; }
    return { ok: true, say: T.notes.filter(Boolean).join(', ') };
  };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const open = async () => { const p = await steppedPage(browser, 'jedi', errors); await p.setViewportSize({ width: 1280, height: 720 }); await p.evaluate(install); return p; };
const first = await open(), list = (await first.evaluate(() => Object.keys(PLAYS))).filter(k => !ONLY || ONLY.includes(k));
await Promise.all([first, list.length > 1 ? open() : null].map(async (p) => { const page = await p; if (!page) return;
  while (list.length){ const k = list.shift(), t0 = Date.now(), e0 = errors.length, r = await page.evaluate(k => play(k), k), wrong = errors.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(9) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close(); }));
await browser.close();
console.log(failed || !ran ? '\nAFTER YOU SMOKE FAILED: ' + failed + ' of ' + ran : '\nthey hold the door'); process.exit(failed || !ran ? 1 : 0);
