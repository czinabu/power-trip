// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN DOOR, the Jedi's chapter before Jedha (src/game/open-door.js, src/data/open-door.js, the two fronts in src/data/front.js, the
// place in src/world/arenas/longwater.js), on the BUILT game stepped by hand with the drawing off:
//   ask       the night before: thirty-one men with chips, asked once before the chapter's own card, and it is what you chose
//   hold      two stretches held, their ships away and their men gone to the next, with the chipped men in the line
//   short     the same with them kept aboard: fewer men, and it can still be won
//   lost      a stretch left to itself: you are warned, then whoever led it is lost; a retry puts everybody back
//   stand     the tone, Wick on the road: every prompt on the screen, every line said, the last ship gone
//   keep      the tone, Wick at the top of the ramp, and everybody off it before it goes
//   charge    the call goes with it, the line goes the whole way, the walker comes
//   roll      nobody lost: the saber to Sera, the chapter closing in its own words, the wall at home written
//   names     some lost, the Commander with them: Hinge calls it, and the saber is laid with him
//   nosera    Sera dead since her trial: who comes, who charges, and nothing asked
//   past      F held in both scenes, and SKIP OBJECTIVE from every one of them
//   again     another mission after it has nothing of it left over
//   sandbox   the place by itself, from the map list
// ONLY=hold,stand runs just those.   npm run build && npm run smoke:open-door
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared } = GAME, T = window.T, { P, M, live, step, until, put, hit, need, note } = T, OD = GAME.openDoor, D = OD.D;
  const i = () => M().i, o = () => M().o, q = (x) => document.querySelector(x), H = () => GAME.hand.state(), N = () => OD.openDoorState(), W = () => GAME.front.state(), names = () => GAME.squad.allies.map(a => a.def.name).sort().join();
  const heard = [], hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const tick = (each) => () => { hear(); const h = H(), b = h.id && h.P && h.P.beats[h.i]; T.prompt(b && !h.way && !h.led && b.ask && h.t < b.t1 ? b.ask : null, h.id); return each && each(); };
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const f = () => T.key('f', 'KeyF'), hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
  // the chapter from its card, to objective n
  const chapter = (n = 0, story = {}) => {
    hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ...story }; const list = GAME.chapters(), at = list.findIndex(c => c.id === 'open-door'); need(at > 0 && list[at - 1].id === 'chase' && list[at + 1].id === 'return', 'it isn\'t between the chase and Jedha'); GAME.startChapter(at);
    let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || !M().o ? 0 : calm + 1; return calm > 30; }, 2400), 'it never began');
    for (let k = 0; k < 6 && i() < n; k++){ const w = i(); need(until(() => !!o(), 900), w + ' never begins'); if (w === n - 1){ Object.assign(G.story, story); put(0, -20); } GAME.skipObjective(); need(until(() => i() !== w, 300), 'objective ' + w + ' can\'t be skipped'); } need(i() === n && until(() => !!o() && M().s, 900), 'never got to ' + n); heard.length = 0; if (n !== 1 && n !== 4) step(20, tick());
  };
  const free = (why) => need(!shared.handsFull && !shared.endCam && !player.touch && !H().id && !document.body.classList.contains('handsfull'), why + ': it still has hold of you');
  const lines = (beats) => { for (const say of beats.flatMap(b => Array.isArray(b.say) ? b.say.map(l => l.say) : b.say ? [b.say] : [])) need(heard.some(h => h.startsWith(String(say).slice(0, 24))), 'never said: ' + say + ' · heard: ' + heard.slice(-5).join(' / ')); };
  const through = (id) => { const did = new Set(); let gap = 99; need(until(() => H().id !== id, 60 * 90, tick(() => { if (H().id === id) gap = Math.min(gap, GAME.hand.squadGap()); const b = H().P && H().P.beats[H().i]; if (b && b.ask && GAME.work().at && !did.has(H().i)){ did.add(H().i); f(); } })), id + ' never ends (' + H().i + ')'); need(gap > 0.5, id + ': one of the squad stands inside somebody (' + gap.toFixed(2) + ' m)'); return did.size; };
  const past = (id) => { step(20, tick()); hold(true); need(until(() => H().id !== id, 120, tick()), id + ': F held, and it goes on'); hold(false); step(3); };
  const back = (k) => { if (G.gt % (k || 0.5) < 0.02) T.clear(e => e.line && e.line.post === 'back'); };
  // what a player does about a line: goes to whichever stretch is hit, and cuts down whoever holds one that is lost
  // (as fast as somebody can: six seconds from one stretch to the next, and one foe within reach of him down every second or so)
  let at = null, since = 0, swung = 0;
  const fight = (w, z) => {
    const p = w.sec.find(s => s.push) || w.sec.find(s => s.k < 1) || at; if (!at || G.gt < since){ since = G.gt; at = at || w.sec[1]; } if (p && p !== at && G.gt - since > 6){ at = p; since = G.gt; }
    const x = (at.x[0] + at.x[1]) / 2, q = at.push && live().filter(e => !(e.line && e.line.post === 'back') && Math.abs(e.group.position.x - x) < 22).sort((a, b) => b.group.position.z - a.group.position.z)[0];
    if (at.k < 1){ const b = at.backs[at.k]; put(x, 14); if (b && b.st === 'up' && b.e && G.gt - since > 4) hit(b.e, 99999); } else if (q) put(q.group.position.x, Math.max(q.group.position.z + 1.5, 4)); else put(x, z);
    if (G.gt - swung > 1.1 || G.gt < swung){ swung = G.gt; const e = live().filter(e => T.dist(e.group.position) < 4)[0]; if (e) hit(e, 99999); }
  };
  const down = (s) => { const b = s.backs[s.k]; need(until(() => b.st === 'up' && b.e, 1500), 'nobody holds ' + s.name); hit(b.e, 99999); step(3); return b; };
  const aloft = (j) => { const s = OD.port.ships[j]; return s.t >= 0; };
  const tone = (chips) => { chapter(1, { chips }); const a = OD.openDoorSpot({ kind: 'tone' }); step(140, tick()); put(a[0], a[1] + (chips === 'keep' ? -6.4 : 6.4)); need(until(() => H().id === 'thetone', 240, tick()), 'he isn\'t there'); need(shared.handsFull && shared.endCam, 'it isn\'t in your hands');
    const B = H().P.beats, n = through('thetone'); need(n >= 3, 'it asks ' + n + ' things of you'); lines(B); need(until(() => i() === 2, 300, tick()), 'they never go'); step(40, tick()); need([0, 1, 2].every(aloft), 'a ship is still there'); need(!N().set, 'they are still standing there'); free('the tone'); need(N().leads.length >= 3, 'nobody leads them'); return n; };
  const roll = (story, way) => { chapter(4, story); put(0, 34); need(until(() => H().id === 'theroll', 300, tick()), 'nobody calls it'); const gone = (story.fallen || []).length + ['sexton', 'wick', 'hollis'].filter(k => story[k] === 'lost').length; need(N().row && N().row.n === gone && N().row.g.children.filter(h => h.userData.who).length === gone, 'the helmets on the plank'); const B = H().P.beats; let on = false;
    need(until(() => H().id !== 'theroll', 60 * 90, tick(() => { const b = H().P && H().P.beats[H().i]; if (b && b.wait && !G.story.hilt && H().t > b.t0 + 0.2){ if (way === 'sera') T.press(1); else if (!on){ on = true; hold(true); } } else if (on && G.story.hilt){ on = false; hold(false); } })), 'it never ends'); hold(false); need(G.story.hilt === way, 'the saber went to ' + G.story.hilt); lines(B); const L = D.ROLL.then({ sexton: story.sexton === 'lost' })[way]; lines(L); };

  window.PLAYS = {
    ask(){
      for (const way of ['stand', 'keep']){
        G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ilsa: 'spared' }; const at = GAME.chapters().findIndex(c => c.id === 'chase'); GAME.startChapter(at); let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || !M().o ? 0 : calm + 1; return calm > 30; }, 2400), 'the chase never began');
        G.homeDone = at; GAME.nextChapter(); step(5); const c = q('#chapcard.open'), opts = c ? [...c.querySelectorAll('.cc-opt')].map(b => b.dataset.go) : []; need(opts.join() === 'stand,keep' && G.chapter === at, 'the night before asks nothing: ' + opts); c.querySelector('[data-go="' + way + '"]').click(); need(until(() => G.chapter === at + 1, 300), 'and then nothing'); need(G.story.chips === way, 'it kept ' + G.story.chips);
        calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || !M().o ? 0 : calm + 1; return calm > 30; }, 2400), 'it never began'); need(N().leads.some(l => l.who === 'WICK') === (way === 'stand'), way + ': Wick');
      }
    },
    hold(){
      chapter(0, { chips: 'stand' }); const w = W(); need(w.map === 'longwaterHold' && w.sec.length === 3, 'the line: ' + w.map); need(names() === 'DEADBOLT,HINGE', 'who is beside you: ' + names()); need(N().leads.length === 4, N().leads.length + ' of the leaders are there'); need(![0, 1, 2].some(aloft), 'a ship has gone already');
      const men = w.men.filter(m => m.side === 0).length, t = G.gt; let first = 0; T.tough = true;
      need(until(() => i() === 1, 60 * 260, tick(() => { fight(w, 24); if (!first && w.sec.some((s, j) => aloft(j))) first = G.gt - t; })), 'it can\'t be held: ' + w.sec.map(s => s.k + s.ph + s.left)); need(aloft(0) && aloft(2) && !aloft(1), 'the ships: ' + [0, 1, 2].map(aloft)); note(men + ' men, first ship ' + first.toFixed(0) + ' s, held ' + (G.gt - t).toFixed(0) + ' s, down: ' + ((G.story.fallen || []).length));
    },
    short(){
      chapter(0, { chips: 'keep' }); const w = W(), t = G.gt, men = w.men.filter(m => m.side === 0).length; need(N().leads.length === 3, 'Wick is in the line');
      need(until(() => i() === 1, 60 * 260, tick(() => fight(w, 24))), 'it can\'t be held: ' + w.sec.map(s => s.k + s.ph + s.left)); note(men + ' men, held ' + (G.gt - t).toFixed(0) + ' s, down: ' + ((G.story.fallen || []).length));
    },
    lost(){
      chapter(0, { chips: 'stand' }); GAME.squad.clearSquad(); const w = W(), t = G.gt; let warned = 0; need(until(() => G.story.needle === 'lost', 60 * 240, tick(() => { put(48, 30); if (!warned && N().sec[0].warned) warned = G.gt - t; })), 'left alone, nobody is lost: ' + w.sec.map(s => s.k + s.ph)); need(warned && G.gt - t - warned > 10, 'nobody warned you'); need((G.story.fallen || []).length >= 1, 'no names'); step(30, tick()); need(!N().leads.some(l => l.who === 'NEEDLE'), 'she is still there'); note('lost after ' + (G.gt - t).toFixed(0) + ' s, ' + G.story.fallen.length + ' names');
      T.start('open-door', 0); step(30); need(G.story.needle !== 'lost' && !(G.story.fallen || []).length, 'a retry keeps them dead: ' + JSON.stringify(G.story));
    },
    stand(){ note(tone('stand') + ' asked'); },
    keep(){ note(tone('keep') + ' asked'); },
    charge(){
      chapter(2, { chips: 'stand' }); const w = W(), t = G.gt; need(w.map === 'longwaterCharge', w.map); step(120, tick()); need(GAME.battalion.batOn('with'), 'the call doesn\'t go with it');
      for (const s of w.sec){ down(s); need(until(() => s.k >= 1 && s.ph !== 'break', 900, tick()), s.name + ' is never taken'); }
      need(until(() => i() === 3, 60 * 200, tick(() => { const p = w.sec.find(q => q.k < 2) || w.sec[1], b = p.backs[p.k]; put((p.x[0] + p.x[1]) / 2, -20); if (b && b.st === 'up' && b.e && G.gt % 3 < 0.02) hit(b.e, 99999); back(); })), 'it never goes all the way: ' + w.sec.map(s => s.k + s.ph)); step(60, tick()); need(until(() => GAME.walker.state(), 900, tick()), 'no walker'); note((G.gt - t).toFixed(0) + ' s');
      const near = () => W().men.filter(m => m.side === 0 && Math.hypot(m.x, m.z - 31) < 6).length; GAME.skipObjective(); need(until(() => i() === 4, 300), 'the roll never comes'); need(!near(), near() + ' men of the line in the middle of the roll');
    },
    roll(){
      roll({ chips: 'stand' }, 'sera'); need(until(() => M().won || /aftermath|chapterdone/.test(shared.levelPhase), 60 * 12, tick()), 'it never closes'); const B = GAME.battalionGrows.profile('jedi').battalion; need(B && B.wall && B.wall.join() === 'LATCH,INDEX', 'the wall at home: ' + JSON.stringify(B)); step(60 * 8, tick()); free('its close');
    },
    names(){
      roll({ chips: 'stand', fallen: ['BRACKET', 'LINTEL'], sexton: 'lost', wick: 'lost' }, 'his'); const B = GAME.battalionGrows.profile('jedi').battalion; need(B.wall.join() === 'LATCH,INDEX,BRACKET,LINTEL,WICK,SEXTON' && B.gone.sexton && !B.gone.needle, 'the wall at home: ' + JSON.stringify(B));
    },
    // Sera killed at her own trial: she never comes, the Commander goes with you, and there is nobody to ask about the saber for
    nosera(){
      chapter(2, { chips: 'stand' }); need(names().includes('SERA QUILL'), 'alive, and she doesn\'t come: ' + names());
      chapter(2, { chips: 'stand', sera: 'struck' }); need(!names().includes('SERA QUILL'), 'dead, and she comes'); need(until(() => heard.some(h => /After you, General/.test(h)), 60 * 40, tick()) && !heard.some(h => /Master Quill/.test(h)), 'the charge: ' + heard.join(' / '));
      chapter(4, { chips: 'stand', sera: 'struck' }); put(0, 34); need(until(() => H().id === 'theroll', 300, tick()), 'nobody calls it'); need(until(() => H().id !== 'theroll', 60 * 90, tick()), 'it waits for an answer nobody is asked for'); need(!G.story.hilt, 'it asked'); lines(D.ROLL.then({})['his']); need(until(() => M().won || /aftermath|chapterdone/.test(shared.levelPhase), 60 * 12, tick()), 'it never closes'); step(60 * 8, tick()); need(!/hilt|SERA/i.test((q('#chapcard.open') || {}).textContent || ''), 'the close asks it'); free('its close');
    },
    past(){
      chapter(1, { chips: 'keep' }); const a = OD.openDoorSpot({ kind: 'tone' }); step(140, tick()); put(a[0], a[1] - 6.4); need(until(() => H().id === 'thetone', 240, tick()), 'he isn\'t there'); past('thetone'); need(until(() => i() === 2, 300, tick()), 'they never go'); step(60); need([0, 1, 2].every(aloft) && !N().set, 'the last ship is still there'); free('the tone');
      for (const n of [2, 3]){ need(until(() => !!o(), 900), n + ' never begins'); GAME.skipObjective(); need(until(() => i() === n + 1, 300), 'skipping ' + n); step(40); }
      put(0, 34); need(until(() => H().id === 'theroll', 300), 'nobody calls it'); hold(true); need(until(() => { const b = H().P && H().P.beats[H().i]; return b && b.wait || H().id !== 'theroll'; }, 200, tick()), 'F held, and it goes on'); hold(false); step(6); need(H().id === 'theroll' && !G.story.hilt, 'it is held past the question'); need(until(() => H().id !== 'theroll', 60 * 60, tick(() => { if (!G.story.hilt) T.press(1); })), 'it never ends'); need(until(() => M().won, 60 * 6), 'it never closes');
    },
    again(){
      chapter(1, { chips: 'stand' }); step(120); need(N().set, 'nobody has stopped'); need(T.start('strike', 0), 'the next mission'); step(60); need(!N().on && !N().set && !H().id, 'something of it is still going on'); need(!/longwater/.test(W().map || ''), 'its line is still there');
    },
    sandbox(){ GAME.setSandboxMap('longwater'); GAME.startSandbox(); G.mode = 'play'; step(60); need(OD.port.ships.length === 3, 'no ships'); GAME.spawnEnemy('grunt', P().clone().set(0, 0, 4), {}); step(120); need(isFinite(P().y) && live().length, 'nothing stands there'); GAME.setSandboxMap('room'); },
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
console.log(failed || !ran ? '\nTHE OPEN DOOR SMOKE FAILED: ' + failed + ' of ' + ran : '\nthe door stays open'); process.exit(failed || !ran ? 1 : 0);
