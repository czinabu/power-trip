// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST FERRY, the joint mission after a hero's own story (src/game/last-ferry.js, src/data/last-ferry.js, the two fronts in
// src/data/front.js, the place in src/world/arenas/marrowmere.js), on the BUILT game stepped by hand with the drawing off:
//   lock      shut until a story is won, then open on the list, and it pays
//   hands     what turns a winch: the line's men, a hero stood at it, one man of the trooper's sent to it, the Jedi's call, and nobody
//             while that end of the wall is pushed
//   jedi · mando · trooper   the wall held and two boats over, each in the hero's own way, and how long it takes
//   lane      the line goes up the lane, and the boat is on the far side
//   down      the last three brought down to the landing
//   back      the landing held until the boat is in, as fast as the winches turn
//   aboard    the scene on the deck: every line said, everybody carried out over the water, and it is won
//   gone      the same where the Commander died at Longwater: Hinge is there in his place
//   past      F held in the scene, and SKIP OBJECTIVE from every one of them
//   again     another mission after it has nothing of it left over
//   sandbox   the place by itself, from the map list
// ONLY=hands,jedi runs just those.   npm run build && npm run smoke:last-ferry
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared } = GAME, T = window.T, { P, M, live, step, until, put, hit, need, note } = T, LF = GAME.lastFerry, D = LF.D, ID = 'side:last-ferry';
  const i = () => M().i, q = (x) => document.querySelector(x), H = () => GAME.hand.state(), N = () => LF.ferryState(), W = () => GAME.front.state(), mates = () => GAME.squad.allies, WIN = [[-34, 48.6], [34, 48.6]];
  const heard = [], tick = (each) => () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); return each && each(); };
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  const go = (n = 0, hero = 'jedi', story = {}) => { hold(false); G.mode = 'play'; if (G.hero !== hero){ G.hero = hero; GAME.setHero(hero); } G.story = { ...story }; need(T.start(ID, n), 'objective ' + n + ' never began'); heard.length = 0; step(10, tick()); need(i() === n, 'it is at ' + i()); };
  const free = (why) => need(!shared.handsFull && !shared.endCam && !player.touch && !H().id && !document.body.classList.contains('handsfull'), why + ': it still has hold of you');
  const calm = () => { GAME.front.FRONT.push.first = 1e6; W().pushT = 1e6; for (const s of W().sec) s.push = null; };
  // (his own order, pointed at the winch: the man walks there)
  const send = (a, k) => { const [x, z] = WIN[k]; if (a && a.state !== 'down' && a.ord.kind === 'follow') need(GAME.squad.giveOrder('move', mates().indexOf(a), { at: [x, z - 0.6] }), 'he won\'t go'); }, man = (a, k) => { send(a, k); need(until(() => N().who[k] === 'man', 900, tick()), a.def.name + ' never gets to the winch: ' + a.group.position.toArray().map(Math.round) + ' ' + a.ord.kind); };
  // what a player does about the wall: goes to whichever stretch is hit, cuts one down every second or so, and whoever holds a stretch that is lost
  let swung = 0; const wall = () => { const w = W(), p = w.sec.find(s => s.push) || w.sec.find(s => s.k < 1); if (!p) return put(0, 32); const x = (p.x[0] + p.x[1]) / 2, b = p.backs[p.k];
    const f = live().filter(e => !(e.line && e.line.post === 'back') && Math.abs(e.group.position.x - x) < 24 && e.group.position.z > 2).sort((a, c) => c.group.position.z - a.group.position.z)[0]; put(f ? f.group.position.x : x, f ? Math.max(f.group.position.z + 1.5, 6) : 24);
    if (G.gt - swung > 1.2 || G.gt < swung){ swung = G.gt; if (f && T.dist(f.group.position) < 5) hit(f, 99999); else if (p.k < 1 && b && b.st === 'up' && b.e) hit(b.e, 99999); } };
  const boats = (hero, each) => { go(0, hero); put(0, 34); const t = G.gt; need(until(() => i() === 1, 60 * 260, tick(() => { wall(); each && each(); })), 'the boats never get over: ' + JSON.stringify([N().st, N().n, N().u, N().hands]) + W().sec.map(s => s.k + s.ph)); need(N().n === 2, N().n + ' boats'); note(Math.round(G.gt - t) + ' s'); };
  const scene = (story, lead) => { go(4, 'jedi', story); need(N().u === 0, 'the boat is not in'); const [x, z] = LF.ferrySpot(); put(0, 54); need(until(() => H().id === 'lastferry', 600, tick(() => T.walk(x, z, 5, 0.5))), 'nothing happens aboard'); need(shared.handsFull && shared.endCam, 'it isn\'t in your hands'); const B = H().P.beats; need(B.some(b => b.who === lead), lead + ' is not there'); let far = 0; need(until(() => H().id !== 'lastferry', 60 * 90, tick(() => { far = Math.max(far, P().z - z); })), 'it never ends');
    for (const b of B) if (b.say) need(heard.some(h => h.startsWith(b.say.slice(0, 22))), 'never said: ' + b.say); need(far > 6, 'he isn\'t carried: ' + far.toFixed(1)); need(until(() => M().won || /aftermath|chapterdone/.test(shared.levelPhase), 60 * 12, tick()), 'it never closes'); note('carried ' + far.toFixed(1) + ' m'); };

  window.PLAYS = {
    lock(){ const Q = GAME.SIDE_QUESTS.find(q => q.slug === 'last-ferry'), J = GAME.PROFILE; need(Q, 'not on the list'); for (const h of ['jedi', 'mando', 'trooper']){ const p = GAME.battalionGrows.profile(h), was = p.won; p.won = 0; need(J.sideLock(Q, h), h + ': open before a story is won'); p.won = 1; need(!J.sideLock(Q, h), h + ': shut after it: ' + J.sideLock(Q, h)); p.won = was; }
      go(4); GAME.skipObjective(); need(until(() => J.sideWon(ID, 'jedi'), 1200, tick()), 'winning it isn\'t kept'); },
    hands(){
      go(0); calm(); put(0, 30); const at = (n) => { step(8, tick()); return N().hands[n]; }, line = D.BOAT.line;
      need(at(0) === line && N().hands[1] === line, 'the line\'s own men: ' + N().hands); put(WIN[0][0], WIN[0][1]); need(at(0) === 1 && N().hands[1] === line, 'a hero at one: ' + N().hands); put(0, 30); need(at(0) === line, 'he has gone, and it still thinks he is there');
      GAME.battalion.startCall('hold'); need(at(0) === 1 && at(1) === 1, 'the Jedi\'s call: ' + N().hands); GAME.battalion.resetBattalion(); need(GAME.front.frontPush(0), 'no push'); need(at(0) === 0 && N().hands[1] === line, 'one end pushed: ' + N().hands);
      go(0, 'trooper'); calm(); put(0, 30); const A = mates(); need(A.length >= 3, A.length + ' men'); step(20); need(at(0) === line, 'men who follow you turn nothing: ' + N().hands); man(A[0], 0); step(300, tick()); need(at(0) === 1 && N().who[0] === 'man' && N().hands[1] === line, 'one man sent: ' + N().hands); man(A[1], 1); need(at(1) === 1, 'the other: ' + N().hands);
      need(W().sec[0].push || GAME.front.frontPush(0), 'no push'); need(at(0) === 1, 'a man sent there leaves it when they push'); note(A.length + ' men with the trooper');
    },
    jedi(){ boats('jedi', () => { if (!GAME.battalion.batWait('hold')) GAME.battalion.startCall('hold'); }); },
    mando(){ boats('mando'); },
    trooper(){ boats('trooper', () => { const A = mates(); send(A[0], 0); send(A[1], 1); }); },
    lane(){ go(1); need(W().map === 'ferryLane', W().map); need(N().u === 1 && N().st === 'far', 'the boat is at ' + N().u); need(until(() => i() === 2, 60 * 200, tick(() => { const w = W(), p = w.sec.find(s => s.k < 2) || w.sec[1], b = p.backs[p.k]; put((p.x[0] + p.x[1]) / 2, 0); if (b && b.st === 'up' && b.e && G.gt % 3 < 0.02) hit(b.e, 99999); if (G.gt % 0.7 < 0.02) T.clear(e => e.line && e.line.post === 'back'); })), 'never open: ' + W().sec.map(s => s.k + s.ph)); note(Math.round(G.gt) + ' s'); },
    down(){ go(2); const t = G.gt; need(until(() => i() === 3, 60 * 180, tick(() => { const p = M().vip && M().vip.g.position; if (p) put(p.x + 2, p.z + 1); if (G.gt % 2.2 < 0.02) T.clear(); })), 'they never get there'); note(Math.round(G.gt - t) + ' s'); },
    back(){ const run = (each) => { go(3); const t = G.gt; put(0, 51); need(N().u > 0.95, 'the boat is at ' + N().u); need(until(() => i() === 4, 60 * 200, tick(() => { put(0, 51); each && each(); if (G.gt % 2.2 < 0.02) T.clear(); })), 'it never comes: ' + N().u); return Math.round(G.gt - t); }; const a = run(), b = run(() => { if (!GAME.battalion.batWait('hold')) GAME.battalion.startCall('hold'); }); need(b < a, 'the call makes no odds: ' + a + ' and ' + b); note(a + ' s, ' + b + ' s with the call'); },
    aboard(){ scene({}, 'COMMANDER SEXTON'); },
    gone(){ const p = GAME.battalionGrows.profile('jedi'), was = p.battalion; p.battalion = { ...(was || {}), wall: ['SEXTON'], gone: { sexton: 1 } }; try { scene({}, GAME.battalionGrows.roll().gone.sexton ? 'HINGE' : 'COMMANDER SEXTON'); note(GAME.battalionGrows.roll().gone.sexton ? 'Hinge' : 'NOT TAKEN'); } finally { p.battalion = was; } },
    past(){ go(0); for (let n = 0; n < 4; n++){ step(30, tick()); GAME.skipObjective(); need(until(() => i() === n + 1, 400), 'skipping ' + n); need(until(() => !!M().o, 900), n + 1 + ' never begins'); }
      const [x, z] = LF.ferrySpot(); put(0, 54); need(until(() => H().id === 'lastferry', 600, tick(() => T.walk(x, z, 5, 0.5))), 'nothing happens'); step(30, tick()); hold(true); need(until(() => H().id !== 'lastferry', 200, tick()), 'F held, and it goes on'); hold(false); step(3); free('F held'); go(4); step(20); GAME.skipObjective(); need(until(() => M().won || !M().o || /aftermath|chapterdone/.test(shared.levelPhase), 900), 'skipping it'); free('skipped'); },
    again(){ go(0); step(120); need(N().on && N().folk, 'nobody at the boat'); need(T.start('strike', 0), 'the next mission'); step(60); need(!N().on && !N().folk && !H().id, 'something of it is still going on'); need(!/ferry/.test(W().map || ''), 'its line is still there'); },
    sandbox(){ GAME.setSandboxMap('marrowmere'); GAME.startSandbox(); G.mode = 'play'; step(60); need(LF.boat.g && LF.boat.g.parent, 'no boat'); GAME.spawnEnemy('grunt', P().clone().set(0, 0, 4), {}); step(120); need(isFinite(P().y) && live().length, 'nothing stands there'); GAME.setSandboxMap('room'); },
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
console.log(failed || !ran ? '\nTHE LAST FERRY SMOKE FAILED: ' + failed + ' of ' + ran : '\neverybody is over'); process.exit(failed || !ran ? 1 : 0);
