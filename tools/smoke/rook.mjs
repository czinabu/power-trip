// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK'S STORY (game/finding.js, game/rook.js, twists/calls.js and plates.js): the parts of the Mandalorian's story that are
// about him, played on the BUILT game with the frames stepped by hand and the drawing off (tools/stepped-page.mjs). Each does
// what it says: a knock is heard before it can be answered, what he calls is worth hitting, the Breaker can't be hurt shut
// and can be open, his line stays cut. Each can be picked up from the middle, and leaves nothing behind it. What he leaves in
// the places he has been (data/trail.js): the two told in the middle of an escape are played here, and walking past any of it.
// The four found in the quiet after a chapter are in tools/smoke/closes.mjs, with the words around them.
// ONLY=night,plates,… runs just those. Two players: tools/smoke/coop-rook.mjs.
//   npm run build && npm run smoke:rook

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, S, live, step, until, put, hit, need, note } = T;
  const R = () => GAME.finding.rook(), F = () => GAME.finding.state(), i = () => M().i, s = () => M().s, o = () => M().o;
  const near = (x, z) => Math.hypot(P().x - x, P().z - z), rookAt = (x, z) => R() ? Math.hypot(R().x - x, R().z - z) : 99;
  const heard = []; const words = () => { const e = document.querySelector('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const tick = (each) => () => { words(); { const h = GAME.home.state(), b = (h.st === 2 || h.st === 4) && h.P && h.P.beats[h.i]; T.prompt(b && b.ask && h.t < b.t1 ? b.ask : null, 'the way home'); } return each && each(); };
  const over = (n, why, each) => need(until(() => i() !== n || M().won || G.mode !== 'play', 60 * 60, tick(each)), why);
  const said = (re, why) => need(heard.some(l => re.test(l)), why + ' · heard: ' + heard.slice(-6).join(' / '));
  const f = () => T.key('f', 'KeyF');
  // the game's own timers on the stepped clock too: a card is gone when it should be
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  // a chapter of the campaign, from its card to its last objective (done: past that too, to where it closes)
  const Q = GAME.trail.state(), q = (s) => document.querySelector(s), closing = () => /aftermath|chapterdone/.test(shared.levelPhase);
  const chapter = (id, done) => {
    G.storyHero = null; G.actTwo = 'lothal'; G.story = {}; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id));
    // (its card, and whatever page it hands over before it begins)
    const open = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
    need(until(() => { const b = open(); if (b) b.click(); return !b && !G.cardUp && M().o; }, 1500), id + ' never began (' + [G.cardUp, !!q('#chapcard.open'), !!M().o] + ')');
    const n = M().def.objectives.length; for (let k = 0; k < 40 && !closing() && (done || i() < n - 1); k++){ const at = i(); if (at === n - 1 && o() && (o().foe || o().quarry)) until(() => s() && s().foe && s().foe.state !== 'spawn', 700) && step(8); GAME.skipObjective(); until(() => closing() || i() !== at, 90); step(6); }
    need(done ? closing() : i() === n - 1, id + ' never got that far');
  };
  const holdF = (n = 90) => { const e = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })); e('keydown'); const ok = until(() => Q.st === 4, n, tick()); e('keyup'); return ok; };
  const loose = (why, ride) => need(!shared.handsFull && (ride || !shared.endCam && !shared.riding) && !player.kneel && !player.touch && !player.grip && !Q.me, why + ': it still has hold of him');
  const toldAll = (id) => { for (const b of GAME.trail.book[id].beats) if (b.say) said(new RegExp(b.say.slice(0, 26).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'never said: ' + b.say); };

  window.PLAYS = {
    // THE NIGHT: find him by ear, open it by hand, and get him out ahead of the fire
    night(){
      T.start('finding', 1); need(!s().heard && !s().mark, 'the marker is up before anybody has knocked');
      need(until(() => F().n > 0, 600, tick()), 'nobody knocked'); need(until(() => s().heard, 300, tick()), 'you never heard it');
      put(20.6, -27); G.yaw = Math.PI / 2; need(until(() => s().open != null, 60 * 14, tick(() => { T.work(); })), 'the door never opened');
      need(F().open === 1 && shared.wreck.door, 'it is still shut'); over(1, 'they never met'); said(/knocking/, 'you said nothing about it'); said(/Stand back/, 'you did not tell him to stand back');
      need(until(() => i() === 2 && s() && s().phase === 'take', 900, tick()), 'the run never began');
      put(20.6, -27); need(until(() => s().phase === 'run', 300, tick()), 'he never took your hand'); need(GAME.endings().taken, 'he is still in the locker');
      const t0 = G.gt; need(until(() => s().phase === 'lift' || M().won, 60 * 40, tick(() => { T.walk(9, 23.7, 6.4, 0.5); })), 'the ship never took you up'); note('out in ' + (G.gt - t0).toFixed(0) + ' s');
      over(2, 'the night never ended'); need(M().won || G.mode === 'victory', 'it was not won'); said(/unaccounted/, 'the hunter did not count him');
      // from the last part again: the door is off, and nobody is in there twice
      T.start('finding', 2); need(F().open === 1, 'picked up from the run, and the door is shut'); step(30);
    },
    // THE DAY: a race to the plate, his line, and what he remembers
    day(){
      T.start('finding-day', 0); need(R(), 'he is not there'); step(60, tick()); const x0 = R().x, z0 = R().z; step(90, tick()); need(Math.hypot(R().x - x0, R().z - z0) > 2, 'he is not running');
      need(until(() => s().st === 'act', 60 * 20, tick(() => { T.walk(-7.6, -1.9, 6.4, 0.6); })), 'you never got to the plate'); need(rookAt(-8.1, -3.75) < 0.6, 'he is ' + rookAt(-8.1, -3.75).toFixed(1) + ' m from his mark'); need(R().pose === 'tall', 'he is not standing tall for it'); need(!F().cut, 'his line is cut already');
      const W = GAME.word.state; step(30, tick()); need(until(() => W().k === 0, 600, tick(() => { f(); })), 'you pressed it, and nothing came of it'); need(shared.handsFull && shared.endCam && near(-8.1, -4) < 1.6, 'you are not there with him for it');
      need(until(() => F().cut, 600, tick()), 'his line would not cut'); need(player.touch && player.touch.at && player.touch.at.y > 1.5, 'it cut itself'); need(until(() => s().k === 1, 60 * 40, tick()), 'he never had his say about it'); said(/Four. I measured/, 'he did not measure'); need(!shared.handsFull && !shared.endCam && W().k < 0, 'it is over, and you never got your hands back');
      need(until(() => s().k === 1 && s().st === 'act', 60 * 30, tick(() => { T.walk(18.5, -27, 6.4, 0.6); })), 'the wreck was never reached'); need(until(() => W().k === 1, 600, tick(() => { f(); })), 'you never got down to him'); step(90, tick()); need((player._kneel || 0) > 0.9, 'you are not on one knee');
      over(0, 'the talk in the wreck never ended'); said(/I still do it/, 'he did not say it'); said(/walls are thin/, 'you did not answer him');
      // …and it can be walked away from
      T.start('finding-day', 0); need(!F().cut, 'started over, and his line is still cut'); need(until(() => s().st === 'act', 60 * 20, tick(() => { T.walk(-7.6, -1.9, 6.4, 0.6); })), 'the second time round he never got there');
      put(-7.6, 28); need(until(() => s().k === 1, 60 * 20, tick(() => { put(-7.6, 28); })), 'you walked off, and he stood there for ever'); note('it can be walked away from');
      // …or held past, and his line is there all the same
      T.start('finding-day', 0); need(until(() => s().st === 'act', 60 * 20, tick(() => { T.walk(-7.6, -1.9, 6.4, 0.6); })), 'the third time round he never got there'); need(until(() => W().k === 0, 600, tick(() => { f(); })), 'the third time, nothing came of it'); step(20, tick());
      const t0 = G.gt; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', bubbles: true })); need(until(() => s().k === 1, 150, tick()), 'F held, and it went on all the same'); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'f', code: 'KeyF', bubbles: true })); need(F().cut && !shared.handsFull, 'held past, and it is not how it should be'); note('and held past in ' + (G.gt - t0).toFixed(1) + ' s');
    },
    // HIS CALLS: up on the wing, an arrow on one of them, worth more than any other
    // (the one that is to get away is kept on his feet: their own grenades kill some of them round a hero who stands still)
    calls(){
      T.start('finding-day', 1); need(until(() => R() && R().pose === 'sit' && R().y > 3.6, 60 * 12, tick()), 'he never got up on the wing');
      const all = tick(() => { put(-6.4, 11.5); }); need(until(() => S().n > 0 && S().e, 60 * 30, all), 'he called nobody'); need(until(() => S().arrow && S().arrow.visible, 60, all), 'no arrow');
      const e = S().e, other = live().find(q => q !== e && q.type === e.type && q.state !== 'spawn'); const drop = (q) => { q.hp = q.maxHp = 900; q.openUntil = 0; const h = q.hp; hit(q, 20, 0); return h - q.hp; };
      const a = drop(e), b = other ? drop(other) : 20; need(a > b * 1.4, 'a blow on the one he called does ' + a.toFixed(0) + ', on another ' + b.toFixed(0)); note('x' + (a / b).toFixed(1)); hit(e, 9999, 0); need(until(() => S().got === 1, 120, all), 'it was not counted');
      const n0 = S().n; need(until(() => S().n > n0 && S().e, 60 * 20, all), 'he called one, and no more'); const late = S().late; need(until(() => S().late > late || !S().e, 60 * 14, () => { all(); if (S().e) S().e.hp = S().e.maxHp; }), 'the arrow never goes'); need(S().got === 1, 'the one that got away was counted');
      over(1, 'the ship never started', () => { put(-6.4, 11.5); for (const q of live()) if (q.state !== 'spawn' && (q.spotT > G.gt || Math.random() < 0.02)) hit(q, 9999, 0); }); note(S() && M().i === 2 ? '' : ''); step(200, tick()); said(/\d+ of|All of|every|ALL|of \d+/i, 'he did not keep score');
    },
    // THE BREAKER: shut it can't be hurt, his three knocks come before every slam, and open it can
    plates(){
      T.start('finding-day', 2); need(until(() => s().foe && s().foe.state === 'chase', 1500, tick()), 'the Breaker never came'); const e = s().foe;
      const blow = () => { const h = e.hp; hit(e, 20, 0); return h - e.hp; }; step(10); const shut = blow(); need(shut < 8, 'shut, a blow of 20 does ' + shut.toFixed(1));
      const n0 = S().n; need(until(() => S().n > n0 && S().phase === 1 && S().knocked, 60 * 20, tick()), 'he never knocked'); const t0 = G.gt; need(S().phase === 1, 'he knocked, and it isn\'t about to slam'); put(P().x + 12, P().z + 6);
      need(until(() => S().phase === 2, 240, tick()), 'the slam never came'); const beat = G.gt - t0; need(beat > 0.7 && beat < 1.9, 'it came ' + beat.toFixed(2) + ' s after the knock'); note('down ' + beat.toFixed(1) + ' s after his knock');
      step(6); const wide = blow(); need(wide > shut * 3, 'open, a blow of 20 does ' + wide.toFixed(1)); note(shut.toFixed(0) + ' shut, ' + wide.toFixed(0) + ' open');
      need(until(() => S().phase === 0, 60 * 8, tick()), 'it never shut again'); e.hp = e.maxHp * 0.6; need(until(() => S().shown >= 1, 200, tick()), 'no plate came off'); e.hp = e.maxHp * 0.28; need(until(() => S().shown >= 2, 400, tick()), 'the last plate stayed on'); step(120, tick());
      hit(e, 99999, 0); over(2, 'it fell, and the fight went on'); need(!e.ward, 'its ward outlived it');
    },
    // WHAT HE MADE: a bucket with eye holes, and somebody to say who he is through it
    bucket(){
      T.start('finding-day', 3); need(until(() => R() && s() && s().st === 'act', 60 * 20, tick(() => { T.walk(-2.9, 13.3, 6.4, 0.6); })), 'he never got down to you'); need(R().wear, 'he is not wearing it');
      step(90, tick()); need(until(() => GAME.word.state().k === 0, 600, tick(() => { f(); })), 'you could not knock on it'); need(until(() => document.getElementById('helmview'), 300, tick()), 'nobody saw you from in there'); need(!R().F.g.visible, 'he is in the way of his own eyes'); need(until(() => !document.getElementById('helmview'), 600, tick()), 'and nobody ever came out of it'); over(3, 'the day never ended'); need(!shared.handsFull, 'the day is over, and your hands are full'); said(/Who is it/, 'he did not ask'); said(/Me too/, 'he did not say it'); said(/supposed to be/, 'you did not say it');
      need(M().won || G.mode === 'victory', 'the day was not won');
    },
    // HE CAN SEE IT COMING: up on the blast wall, three knocks before it comes through you, and past you it can't stop
    tells(){
      T.start('covert', 2); need(until(() => s().foe && s().foe.state === 'chase', 1500, tick()), 'VX-7 never came'); const e = s().foe, start = [P().x, P().z];
      need(!R(), 'he is out there before it is hurt'); e.hp = e.maxHp * 0.7; need(until(() => S().up === 2, 60 * 9, tick()), 'he never got up on the wall'); need(R().pose === 'sit' && R().y > 1.6 && R().wear, 'he isn\'t sat up there with it on');
      const drop = () => { const h = e.hp; hit(e, 12, 0); const d = h - e.hp; e.hp = Math.max(e.hp, e.maxHp * 0.6); return d; }, wind = (why) => need(until(() => S().phase === 1, 60 * 16, tick()), why);
      const shut = drop(); wind('it never wound up'); need(until(() => S().knocked, 200, tick()), 'he never knocked'); const t0 = G.gt; player.hp = 100; T.tough = false; need(until(() => S().phase === 2, 200, tick()), 'it never went'); note('gone ' + (G.gt - t0).toFixed(1) + ' s after his first knock');
      until(() => S().phase === 3, 60, tick()); need(player.hp < 95, 'it went through you, and you never felt it'); T.tough = true;
      need(until(() => S().phase === 0, 60 * 5, tick()), 'it never got its feet back'); put(...start);   // (back out in the open: it only goes with floor to go to past you, and the first one can throw you up against something)
      wind('it did it once, and never again'); until(() => S().phase === 2, 200, tick()); T.tough = false; player.hp = 100; const [x0, z0, x1, z1] = S().a, l = Math.hypot(x1 - x0, z1 - z0); put(P().x - (z1 - z0) / l * 4, P().z + (x1 - x0) / l * 4);
      need(until(() => S().phase === 3, 60, tick()), 'it never got there'); need(player.hp > 99, 'you were out of its way, and it cost you ' + (100 - player.hp).toFixed(0)); T.tough = true; step(4); const wide = drop(); need(wide > shut * 1.4, 'it can\'t stop, and a blow does ' + wide.toFixed(0) + ' against ' + shut.toFixed(0)); note(shut.toFixed(0) + ' on its feet, ' + wide.toFixed(0) + ' when it can\'t stop');
      need(until(() => S().phase === 0, 60 * 5, tick()), 'it never got its feet back again'); said(/SPINS before it jumps/, 'he did not tell you'); said(/Triangulating/, 'it did not hear him');
      hit(e, 9999, 0); need(until(() => GAME.snatch.state().st === 1, 120, tick()), 'worn down, and it did not go for him'); need(!live().some(q => q.name === 'VX-7'), 'there are two of it');
    },
    // THE LOSS: it has him. After it on foot, a line on him, and however hard you pull it is cut
    loss(){
      const N = GAME.snatch.state(), at = () => GAME.snatch.hunter() && GAME.snatch.hunter().F.g.position;
      T.start('covert', 2); need(until(() => s().foe && s().foe.state === 'chase', 1500, tick()), 'VX-7 never came'); s().foe.hp = s().foe.maxHp * 0.7; need(until(() => S().up === 2, 60 * 9, tick()), 'he never got up on the wall'); hit(s().foe, 9999, 0);
      need(until(() => N.st === 1, 120, tick()), 'it did not go for him'); need(until(() => N.st === 2, 60 * 8, tick()), 'it never got him'); need(R() && R().held, 'it is running, and he isn\'t on its shoulder');
      const t0 = G.gt; let far = 0; need(until(() => N.st === 3, 60 * 40, tick(() => { const p = at(); if (p){ far = Math.max(far, T.dist(p)); T.walk(p.x, p.z, 6.4, 2.5); } })), 'it never got to its ship'); note('there in ' + (G.gt - t0).toFixed(0) + ' s, never more than ' + far.toFixed(0) + ' m off');
      need(N.S && N.S.group.visible, 'no ship'); need(until(() => GAME.work().at === 'line', 60 * 8, tick(() => { T.walk(0.4, 13.5, 6.4, 0.6); })), 'near enough, and no line to throw'); f(); need(until(() => N.st === 4, 60, tick()), 'thrown, and nothing on the end of it');
      step(20, tick()); need(shared.handsFull && shared.endCam && player.haul, 'his hands aren\'t on it'); const x = P().x; for (const k of ['a', 'd']) document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); step(40, tick()); need(Math.abs(P().x - x) < 0.3, 'he can walk about with the line in his hands'); for (const k of ['a', 'd']) document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true }));
      let top = 0; need(until(() => N.st === 5, 60 * 16, tick(() => { T.work(); top = Math.max(top, N.pull); })), 'it was never cut'); need(top > 0.6, 'pulled all the way, and he came no nearer (' + top.toFixed(2) + ')'); note('pulled to ' + top.toFixed(2)); need(!R().wear, 'it is still on his head');
      need(until(() => !shared.handsFull, 60 * 5, tick()), 'he never gets his hands back'); need(!shared.endCam && !player.kneel && !player.haul, 'he is still in it'); need(!R() && !GAME.snatch.hunter(), 'they are still here'); need(until(() => N.st === 6, 60 * 8, tick()), 'nothing after it'); said(/COME AND GET ME/, 'he did not say it');
      need(until(() => GAME.work().at === 'bucket', 60 * 12, tick(() => { T.walk(2.2, 16.2, 6.4, 0.5); })), 'his bucket can\'t be picked up'); f(); need(until(() => N.taken > 0, 60, tick()), 'F, and it is still lying there'); step(60, tick()); need(player.kneel && shared.endCam, 'he is not down there with it');
      need(until(() => GAME.keepsake.on(), 60 * 6, tick()), 'it never got onto his belt'); step(6); const K = GAME.keepsake.state(); need(K.hang && K.hang.visible && K.hang.parent === player.rig.hips, 'it is on his belt, and nobody can see it');
      over(3, 'he has it, and the chapter goes on'); need(M().won || G.mode === 'victory', 'it was not won'); need(!shared.endCam && !shared.handsFull && !player.kneel, 'it still has hold of him');
    },
    // …and with nobody doing anything about it: it all goes on by itself, and there is still something to pick up
    left(){
      const N = GAME.snatch.state(); T.start('covert', 3); need(until(() => N.st === 2, 600, tick()), 'taken up from here, and it never ran'); const stay = tick(() => { put(-30, -20); });
      need(until(() => N.st === 3, 60 * 30, stay), 'it waits for you for ever'); need(until(() => N.st === 5, 60 * 14, stay), 'its ship waits for you for ever'); need(!shared.handsFull && !player.haul, 'you were nowhere near, and you are on the line'); need(until(() => N.st === 6, 60 * 10, stay), 'it never left');
      // the charges it leaves are real
      T.start('covert', 3); T.tough = false; player.hp = 100; need(until(() => N.shells.length, 60 * 12, tick()), 'it left nothing behind it'); const q = N.shells[0]; until(() => q.hit, 200, tick(() => { put(q.x, q.z); })); need(player.hp < 92 && player.hp > 50, 'stood on one, and it did ' + (100 - player.hp).toFixed(0)); T.tough = true;
    },
  };
  Object.assign(PLAYS, {
    // THE ARROW FROM THE AIR: only from up there, once the closing words are over, and nothing handed over before it
    arrow(){
      chapter('jakku'); need(until(() => s() && s().phase, 600), 'no core to take'); const at = o().prize ? o().prize.at : o().take, P0 = o().pickup, foot = [P0.at[0], P0.at[1] + (P0.yaw ? 1 : -1) * 6.4], E = GAME.endings();
      until(() => { put(...at); T.clear(); return s().phase !== 'take'; }, 400, tick()); if (o().kind === 'extract') s().t = o().time - 5; need(until(() => { put(...foot); T.clear(); return E.st === 3; }, 1500, tick()), 'the ship never took you up');
      need(!Q.st, 'told before you were up there'); need(until(() => Q.st === 3, 60 * 24, tick()), 'nobody told you to look down'); need(shared.levelPhase === 'chapterdone', 'told in ' + shared.levelPhase); need(shared.endCam && shared.handsFull && E.edge, 'you aren\'t out on the ramp'); need(P().y > 12, 'you are ' + P().y.toFixed(0) + ' m up');
      let page = false; need(until(() => Q.st === 4, 60 * 40, tick(() => { page = page || G.skillSelect || shared.levelPhase !== 'chapterdone'; })), 'it is never over'); need(!page, 'the chapter went on over it'); toldAll('jakku'); step(2, tick()); loose('told', true); need(!E.edge, 'he is still out on the lip of the ramp');
      need(until(() => shared.levelPhase !== 'chapterdone', 60 * 20, tick()), 'and the chapter never goes on');
      // up there again, and past it by hand
      chapter('jakku'); until(() => s() && s().phase, 600); until(() => { put(...at); T.clear(); return s().phase !== 'take'; }, 400); if (o().kind === 'extract') s().t = o().time - 5; until(() => { put(...foot); T.clear(); return E.st === 3; }, 1500); need(until(() => Q.st === 3, 60 * 24), 'nothing the second time'); step(40); need(holdF(), 'F held, and it goes on'); step(3); loose('past it', true);
    },
    // THE ONE FACING THE WALL: before the run, not after it. Whoever falls on the way out has heard it
    shelf(){
      chapter('mustafar'); need(until(() => s() && s().phase === 'take', 600), 'nothing to take'); const E = GAME.endings(), n0 = GAME.solids.length, at = o().prize.at; need(!E.prize.m.visible, 'what is on that rack is up in the air in front of it'); need(!live().length, 'there is somebody there already');
      need(until(() => s().phase === 'find' && Q.st === 3, 400, tick(() => { put(...at); })), 'taken, and there was nothing to find'); step(2, tick()); need(shared.riding && shared.handsFull, 'he can be hurt in it'); step(60, tick()); need(!live().length && !E.st, 'the run has begun already');
      need(until(() => Q.st === 4, 60 * 40, tick()), 'it is never over'); toldAll('mustafar'); step(3, tick()); need(s().phase === 'run' && E.taken && E.prize.m.visible, 'told, and no helmets on his back (' + s().phase + ')'); loose('told'); need(live().length > 0 && E.st === 1, 'nobody is coming, and no ship is');
      need(Math.cos(G.yaw - Q.at.yaw) > 0.99, 'he is looking back at the rack'); const back = Q.at.z - P().z; need(back > 4, 'he has ' + back.toFixed(1) + ' m behind him, and the view needs 4');
      const foot = o().pickup.at; need(until(() => { put(foot[0], foot[1] + 7.4 * (o().pickup.yaw ? 1 : -1)); T.clear(); return E.st === 3; }, 1500, tick()), 'the ship never took you up'); step(30, tick()); need(E.rider && E.rider.m.visible, 'Nell isn\'t in the hatch'); need(GAME.solids.length <= n0 + 8, 'solids left behind: ' + (GAME.solids.length - n0));
      need(until(() => heard.some(l => /like it was the weather/.test(l)), 60 * 30, tick()), 'she never said it');
      // down on the way out, and from there again: the rack is bare, and it isn't told twice
      chapter('mustafar'); until(() => s() && s().phase === 'take', 600); until(() => Q.st === 3, 400, () => { put(...at); }); step(30); need(holdF(), 'F held, and it goes on'); step(3); loose('past it'); need(s().phase === 'run', 'past it, and no run');
      GAME.startMission(M().def.id, 2, false, { chapter: M().chapter, retry: true }); G.mode = 'play'; need(until(() => s() && s().phase === 'take', 900), 'nothing to take the second time'); until(() => s().phase !== 'take', 400, () => { put(...at); }); need(s().phase === 'run' && !Q.st, 'told a second time (' + s().phase + ')'); step(3); need(E.prize.m.visible, 'no helmets on his back the second time');
    },
    // A WORD OF IT IN THE FIGHT: some of them turn and run, saying why, and somebody wonders aloud. What sent them is found afterwards
    hint(){
      const D = GAME.trail.book.hoth.hint; T.start('holdfast', D.i); need(!Q.D, 'the trail is on outside his story'); chapter('hoth'); GAME.startMission(M().def.id, D.i, false, { chapter: M().chapter, retry: true }); G.mode = 'play'; need(until(() => i() === D.i && s() && s().prog != null, 1500), 'never got to it');
      need(until(() => live().filter(e => e.state === 'chase').length >= 4, 60 * 60), 'nobody came'); need(!Q.hinted, 'said too early'); s().prog = o().time * D.frac + 0.1; need(until(() => Q.hinted, 10, tick()), 'never said'); const run = live().filter(e => e.routT > G.gt); need(run.length > 0 && run.length <= D.off, run.length + ' of them run');
      const at = run.map(e => [e, e.group.position.clone()]); step(150, tick()); need(at.some(([e, p]) => e.dead || !GAME.enemies.includes(e) || e.group.position.distanceTo(p) > 5), 'they stand there'); need(until(() => !Q.gone.length, 60 * 12, tick()), 'they never get away'); need(until(() => D.lines.every(l => heard.some(h => (l.say || l[1]).startsWith(h.slice(0, 20)))), 60 * 20, tick()), 'nobody wonders: ' + heard.slice(-4).join(' / ')); note(run.length + ' of them ran');
    },
    // …and past any of the quiet ones: from the walk to it, from in front of it, and in the middle of it
    past(){
      chapter('lothal', true); need(until(() => Q.st === 1, 900, tick()), 'nobody sends you to it'); const t = GAME.calmTarget(); need(Math.abs(t.x - Q.at.x) < 5, 'the marker is somewhere else'); step(60, tick()); need(holdF(120), 'F held on the way there, and it still waits'); loose('past it from afar'); step(10);
      chapter('chase', true); need(until(() => Q.st === 1, 900, tick()), 'nobody sends you to it'); const c = GAME.calmTarget(); need(until(() => T.walk(c.x, c.z, 9), 60 * 30, tick()), 'no way to it'); need(until(() => GAME.work().at, 60 * 14, tick()), 'no prompt'); f(); need(until(() => Q.st === 3, 60, tick()), 'F, and nothing'); need(shared.handsFull, 'his hands are free'); step(50, tick());
      need(holdF(), 'F held in the middle of it, and it goes on'); step(3, tick()); loose('past it'); const d = GAME.calmTarget(); need(!d || Math.hypot(d.x - c.x, d.z - c.z) > 0.5 || G.mode !== 'play', 'the marker is still on it');
    },
  });
  /* ---------- his story's last chapter: a level of waves, not a mission ---------- */
  const N = GAME.throne(), H = GAME.home.state(), HOME = GAME.home.data, KEEP = GAME.keepsake.state(), C = () => GAME.throneCalls();
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
  const hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  // from its card (boss: from the Magistrate, the way a fall to him comes back)
  const last = (smiths, boss) => {
    hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { smiths }; const pos = GAME.chapters().length - 1, c = GAME.chapters()[pos];
    if (boss){ G.checkpoint = { idx: c.level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true }); } else GAME.startChapter(pos);
    let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || !N.wall || !/between|fighting|bossfight/.test(shared.levelPhase) ? 0 : calm + 1; return calm > 45; }, 1500), 'the throne never began');   // (a page it hands over can come up a moment after its card)
  };
  const toBoss = () => { need(until(() => { T.clear((e) => e === GAME.finale); return GAME.finale && GAME.finale.fin; }, 60 * 100, tick()), 'the Magistrate never came down to you'); step(60, tick()); };
  // on his knees, and then what you do about it
  const ended = (how) => { GAME.finaleMove('defeat'); need(until(() => { const b = GAME.lastBlowState(); return b && b.stage === 'wait' && b.armed; }, 1500, tick()), 'he never went to his knees'); step(20, tick()); GAME.lastBlow(how); need(until(() => H.st === 1, 60 * 20, tick()), 'he is beaten, and nobody sends you to the boy'); };
  const lines = (part) => { for (const b of HOME[part].beats) if (b.say) said(new RegExp(b.say.slice(0, 26).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), part + ', never said: ' + b.say); };
  const asked = (what, why) => need(until(() => GAME.work().at && H.P.beats[H.i] && H.P.beats[H.i].ask === what, 60 * 45, tick()), why);
  const byHand = () => { const i = H.i; hold(true); const ok = until(() => H.i !== i || H.st > 4, 200, tick()); hold(false); need(ok, 'F held, and it never came'); };
  Object.assign(PLAYS, {
    // THE LAST FIGHT: he is up there from the first of it, nobody gets through to him, and three knocks of his are the beat before that armour opens
    throne(){
      last('buried'); need(R() && R().wear && R().hatIs === 'helm' && rookAt(N.x + 2.85, N.z - 0.4) < 0.6 && R().y > 1, 'Rook isn\'t stood beside the throne with that on his head'); need(N.mag && N.mag.g.visible && N.up < 0, 'nobody is sat on it');
      const w = N.wall.position, r = N.solid.r; put(w.x, w.z + r - 1); step(20, tick()); need(T.dist(w) > r - 0.05, 'you can walk in through the shield (' + T.dist(w).toFixed(1) + ' of ' + r + ')');
      put(w.x, w.z + r + 3); need(until(() => C().heard.includes('near'), 60 * 12, tick()), 'up at the shield, and he says nothing'); for (let k = 0; k < 3; k++){ const from = P().clone(), to = from.clone().set(0, 0, -1); from.y = 1.5; GAME.fireBolt(from, to, 40, 1, true); need(until(() => N.flash > 0.5, 40, tick()), 'a bolt goes in through it'); until(() => N.flash < 0.1, 60, tick()); }
      need(until(() => C().heard.includes('shot'), 60 * 24, tick()), 'three bolts on it, and he has nothing to say'); step(60 * 7, tick()); said(/My other shoe/, 'he did not say what with');
      toBoss(); need(!N.mag && N.gone, 'he is on the throne, and in front of you'); need(N.solid, 'the shield went with him'); need(until(() => rookAt(N.x + 1.7, N.z + 1.02) < 0.3 && Math.abs(R().y - 0.8) < 0.1, 60 * 6, tick()), 'the boy never came down to the edge of it');
      // each of his big moves, shut and open: how long from the first knock to the armour giving (-1: he never knocked, 0: it never gave)
      const e = GAME.finale, move = (id, ph) => {
        for (const f of live()) if (f !== e) hit(f, 9999, 0); until(() => !e.fin.sig && !C().open, 900); e.hp = e.maxHp * (ph === 3 ? 0.3 : 0.62); const b = e.group.position; put(b.x, b.z + (id === 'flame' ? 5 : 15)); step(3); const n = C().n; GAME.finaleMove(id, ph); let t0 = -1, t1 = 0;
        until(() => { const c = C(); if (c.n > n && t0 < 0) t0 = G.gt; if (c.open && !t1) t1 = G.gt; return t1 || !e.fin.sig; }, 900, tick()); until(() => !C().open, 400, tick()); return t0 < 0 ? -1 : t1 ? t1 - t0 : 0;
      };
      need(move('leap', 2) < 0, 'he knocks before that armour has split'); const got = {}; for (const id of ['leap', 'homing', 'barrage']){ const d = got[id] = move(id, 3); need(d > 1.05 && d < 1.35, id + ': ' + (d < 0 ? 'he never knocked' : d ? 'it opened ' + d.toFixed(2) + ' s after his first knock' : 'he knocked, and it never opened')); }
      note('open ' + Object.values(got).map(d => d.toFixed(2)).join(', ') + ' s after his first knock'); said(/it OPENS/, 'he never told you what he knows'); said(/It WORKED/, 'he said nothing when it worked');
      // from him again: up already, the boy at the edge of it, and none of it explained twice. The smiths you cut loose: a phase sooner
      heard.length = 0; last('freed', true); need(until(() => GAME.finale && GAME.finale.fin, 900, tick()), 'no Magistrate to try again'); need(!N.mag && rookAt(N.x + 1.7, N.z + 1.02) < 0.3 && N.solid, 'the throne isn\'t as you left it'); step(60);
      const E = GAME.finale; for (const f of live()) if (f !== E) hit(f, 9999, 0); until(() => !E.fin.sig, 900); E.hp = E.maxHp * 0.62; put(E.group.position.x, E.group.position.z + 15); step(3); const n = C().n; GAME.finaleMove('leap', 2); need(until(() => C().n > n, 600, tick()), 'the smiths are free, and it doesn\'t split a phase sooner');
    },
    // THE WAY HOME: the view is yours until you have gone to him and knelt, and what matters is done with your own hands
    home(){
      last('freed', true); toBoss(); ended('strike'); const A = { ...H.A }; need(!shared.handsFull && !shared.endCam && !shared.riding, 'the view was taken off you'); need(!N.solid, 'the shield is still shut'); need(!live().filter(e => e !== GAME.finale).length, 'there is somebody left to fight');
      const c = GAME.calmTarget(); need(c && Math.hypot(c.x - A.x, c.z - A.z) < 2, 'the marker isn\'t on him'); step(120, tick()); said(/Come on, Rook/, 'nobody said it'); need(H.st === 1, 'it began without you'); need(until(() => T.walk(A.x, A.z + 2.6, 6.4, 0.6), 60 * 20, tick()), 'no way to him'); need(until(() => GAME.work().at, 60, tick()), 'no prompt'); f(); need(until(() => H.st === 2, 30, tick()), 'F, and you are still on your feet');
      step(40, tick()); need(shared.handsFull && shared.endCam && player.kneel, 'you aren\'t down there with him'); need(KEEP.hang && KEEP.hang.visible, 'his bucket isn\'t on your belt');
      // it sticks: let go of half way, and it is back on his head
      asked('helmoff', 'nobody asks for your hands'); hold(true); until(() => H.fill > 0.5, 120, tick()); hold(false); step(50, tick()); need(H.fill < 0.2, 'let go of, and it stays up there'); need(!R().wear || H.fill < 0.05, 'and it is on his head as well'); byHand(); need(!R().wear, 'it is off him, and still on his head');
      need(until(() => { const A = R().F.target.acting; return A && A.speaking && A.feel === 'sad' && A.E.tilt > 0.2; }, 60 * 40, tick()), 'you missed his finding day, and his face says nothing');
      need(until(() => H.st > 2, 60 * 70, tick()), 'it never ends at the throne'); lines('throne'); need(!GAME.keepsake.on(), 'his bucket is back, and still on your belt'); need(R() && R().hatIs === 'bucket' && R().wear || H.st > 3, 'he never put it on');
      need(until(() => H.st === 4, 60 * 5, tick()), 'the forge never came'); step(4, tick()); need(shared.placeLayout === 'mfForge' && !N.wall && !GAME.finale, 'and it is ' + shared.placeLayout); need(q('#homeplace'), 'nothing says where, or when'); const t0 = G.gt;
      asked('helmon', 'nobody asks you to put it on him'); need(!R().wear, 'it is on him already'); byHand(); need(until(() => q('#helmview.on, #helmview'), 5), 'you never saw it from in there');
      asked('knock', 'nothing to knock on'); need(R().wear && R().hatIs === 'mine', 'it isn\'t his own on his head (' + R().hatIs + ')'); need(!q('#helmview') || !q('#helmview').offsetParent && !q('#helmview').classList.contains('on'), 'you are still in there'); f();
      need(until(() => H.st === 5, 60 * 40, tick()), 'the forge never ends'); lines('forge'); note('the forge takes ' + (G.gt - t0).toFixed(0) + ' s');
      need(until(() => q('#chapcard.open'), 60 * 8), 'the story\'s last card never came'); need(/THE CLAN IS WHOLE/.test(q('#chapcard').textContent), 'it is another card'); step(120); need(H.st === 5 && R() && R().wear, 'the forge is gone from behind it'); page().click(); step(30); need(!q('#chapcard.open'), 'the card came twice'); need(until(() => G.mode === 'victory', 400), 'and it was never won'); step(120); need(R() && H.st === 5, 'the forge is gone from behind the results');
    },
    // …and past it, a part at a time: F held on the walk, in front of him, and at the forge. A Magistrate let live is out of the way
    homeward(){
      last('buried', true); toBoss(); ended('spare'); const A = { ...H.A }; step(40, tick()); hold(true); need(until(() => H.st === 3, 90, tick()), 'F held on the way to him, and you still have to walk'); need(until(() => H.st === 4, 60 * 6, tick()), 'no forge'); step(120, tick()); need(H.st === 4, 'one press took you past both'); hold(false); step(30, tick());
      hold(true); need(until(() => H.st === 5, 90, tick()), 'F held at the forge, and it goes on'); hold(false); need(R().wear && R().hatIs === 'mine', 'past it, and it isn\'t on his head'); need(until(() => q('#chapcard.open'), 60 * 8), 'no card'); step(5); page().click(); need(until(() => G.mode === 'victory', 400), 'never won');
      // left in the middle of it: another chapter has nothing of it in it
      last('buried', true); need(!H.st && !G.calm && !shared.endCam && !shared.handsFull && !q('#homeplace') && KEEP.hang.visible, 'something of the way home is still going on'); toBoss(); ended('spare'); put(A.x, A.z + 2, 0.4); step(4, tick()); f(); need(until(() => H.st === 2, 60, tick()), 'F, and nothing'); step(60, tick());
      const e = GAME.finale; need(e && !e.dead || e && e.st > 10, 'he was let live, and he is gone'); need(Math.abs(e.group.position.x - A.x) > 5, 'he is knelt in the middle of it'); hold(true); need(until(() => H.st === 3, 90, tick()), 'F held in front of him, and it goes on'); hold(false); need(until(() => H.st === 4, 60 * 6, tick()), 'no forge the second time');
      // nobody's hand comes: it is done anyway, in the end
      asked('helmon', 'nobody asks'); H.t = H.P.beats[H.i].t1 - 2; need(until(() => H.P.beats[H.i].act === 'on', 200, tick()), 'it waits for you for ever'); need(H.fill > 0.9, 'and it is ' + H.fill.toFixed(2) + ' on'); G.mode = 'play';
    },
  });
  window.play = async (k) => {
    heard.length = 0; T.notes.length = 0;
    try { await PLAYS[k](); } catch(e){ const m = M(); return { ok: false, say: e.message + '  ' + JSON.stringify({ i: m.i, o: m.o && m.o.kind, mode: G.mode, at: P().toArray().map(v => +v.toFixed(1)), s: Object.fromEntries(Object.entries({ ...(m.s || {}), ...(S() || {}) }).filter(([, v]) => typeof v !== 'object').slice(0, 20)) }) }; }
    // nothing of him is left on the next field
    GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(20);
    if (R()) return { ok: false, say: 'he followed you out of it' };
    if (player.kneel) return { ok: false, say: 'still down on one knee' };
    if (H.st || N.wall || q('#homeplace') || G.calm) return { ok: false, say: 'something of the way home is still going on' };
    if (GAME.snatch.state().st || GAME.snatch.hunter() || shared.endCam || shared.handsFull || player.haul || GAME.keepsake.on() || document.body.classList.contains('handsfull')) return { ok: false, say: 'something of the loss is still going on' };
    return { ok: true, say: T.notes.filter(Boolean).join(', ') };
  };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const open = async () => { const p = await steppedPage(browser, 'mando', errors); await p.setViewportSize({ width: 1280, height: 720 }); await p.evaluate(install); return p; };
const first = await open(), list = (await first.evaluate(() => Object.keys(PLAYS))).filter(k => !ONLY || ONLY.includes(k));
// two at once, no more: each has a browser page of its own
await Promise.all([first, list.length > 1 ? open() : null].map(async (p) => { const page = await p; if (!page) return;
  while (list.length){ const k = list.shift(), t0 = Date.now(), e0 = errors.length, r = await page.evaluate(k => play(k), k), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(9) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close(); }));
await browser.close();
console.log(failed || !ran ? '\nROOK SMOKE FAILED: ' + failed + ' of ' + ran : '\nhis story plays through');
process.exit(failed || !ran ? 1 : 0);
