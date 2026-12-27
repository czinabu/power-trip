// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BROTHERS: the parts of the ARC trooper's story that are played on the field and in your own hands (game/midnight.js, ramp.js,
// no-answer.js, corps.js, the-word.js, lift-door.js, the-list.js, docks.js and boss/order-reach.js), played on the BUILT game with the frames stepped by
// hand and the drawing off (tools/stepped-page.mjs). Each does what it says, each goes on by itself when nobody does anything
// about it, each can be held past, and none of them leaves anything behind it: the lens, the hero's hands, the calm, a figure, a
// marker. The words around the chapters are in tools/smoke/closes.mjs, and the Marshal's own fight in tools/smoke/marshal.mjs.
// ONLY=night,ramp,… runs just those. Two players: tools/smoke/coop-brothers.mjs.
//   npm run build && npm run smoke:brothers

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, live, step, until, put, hit, need, note } = T;
  const i = () => M().i, s = () => M().s, o = () => M().o, q = (x) => document.querySelector(x), H = () => GAME.hand.state(), D = () => GAME.docks.state(), allies = () => GAME.squad.allies, mate = (n) => allies().find(a => a.def.name === n);
  const BRO = 'YOUR BROTHER', CAPT = 'THE CAPTAIN', X = GAME.trooper;
  const heard = [], hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); }, tick = (each) => () => { hear(); asked(); return each && each(); };
  // whatever a scene in your hands is waiting for has its prompt on the screen
  const asked = () => { const h = GAME.hand.state(), b = h.id && h.P && h.P.beats[h.i]; T.prompt(b && !h.way && !h.led && b.ask && h.t < b.t1 ? b.ask : null, h.id); };
  const said = (re, why) => need(heard.some(l => re.test(l)), why + ' · heard: ' + heard.slice(-6).join(' / ')), plain = (x) => new RegExp(x.slice(0, 26).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  // the game's own timers on the stepped clock too
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
  const closing = () => /aftermath|chapterdone/.test(shared.levelPhase), f = () => T.key('f', 'KeyF'), hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  // a chapter of his, from its card (story: what has been chosen by then) to objective n
  // (corps: which of the signature pair is his: 'arc', 'commando', 'none', or as the page has it, which is both)
  const chapter = (id, n = 0, story = {}, corps = null) => {
    hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ...story }; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id));
    if (corps){ G.unlocked.artillery = corps === 'arc'; G.unlocked.launcher = corps === 'commando'; for (const k of ['sw_camp_trooper', 'sw_camp_forks_trooper', 'sw_camp_fork_trooper']) localStorage.removeItem(k); }
    let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || G.mission && !M().o ? 0 : calm + 1; return calm > 30; }, 2400), id + ' never began');
    for (let k = 0; k < 20 && G.mission && i() < n; k++){ const at = i(); if (o()) GAME.skipObjective(); until(() => i() !== at, 200); step(6); }
    if (G.mission) need(until(() => i() === n && o() && s() && Object.keys(s()).length, 900), id + ' never got to ' + n);
  };
  const free = (why) => need(!shared.handsFull && !shared.endCam && !shared.riding && !player.kneel && !player.touch && !H().id, why + ': it still has hold of him');
  const lines = (beats) => { for (const b of beats) if (b.say) said(plain(b.say), 'never said: ' + b.say); };
  // through a scene in your hands: what it asks for is done as it is asked (each: in between)
  const through = (id, why, each) => { const asked = new Set(); need(until(() => H().id !== id, 60 * 90, tick(() => { const b = H().P && H().P.beats[H().i]; if (b && b.ask && GAME.work().at && !asked.has(H().i)){ asked.add(H().i); f(); } return each && each(b); })), why + ': it never ends (' + H().i + ')'); return asked.size; };
  const past = (id, why) => { step(3, tick()); hold(true); need(until(() => H().id !== id, 100, tick()), why + ': F held, and it goes on'); hold(false); step(3, tick()); };

  // to a mark on the ground, until fn
  // (a way for the squad can lead over low cover, which they climb: held up by some, he jumps it as a player would)
  const go = (x, z, fn, why, sp = 7) => { let n = 0, px = 1e9, pz = 1e9; need(until(() => { if (fn()) return true; n = Math.hypot(P().x - px, P().z - pz) < 0.02 ? n + 1 : 0; px = P().x; pz = P().z; if (n > 30 && !T.walk(x, z, 0, 0.4)){ n = 0; T.key(' ', 'Space'); } T.walk(x, z, sp, 0.4); return false; }, 60 * 40, tick()), why); };
  const onto = (kind) => need(until(() => o() && o().kind === kind && s(), 60 * 20, tick()), 'it never came to ' + kind + ' (' + (o() && o().kind) + ')');
  // the prologue up to the scene: from cover to cover behind him
  const toTheRuin = () => {
    chapter('order'); const N = X.midnight(); need(until(() => mate(BRO), 300, tick()), 'he isn\'t here');
    need(until(() => { const m = N.mark && N.mark.position; if (N.st === 'fight') T.clear(); else if (m && N.st !== 'scene') T.walk(m.x, m.z, 7, 0.4); if ((N.st === 'stack' || N.st === 'front') && G.gt % 0.5 < 0.02) f(); if (H().id && H().id !== 'midnight'){ const b = H().P.beats[H().i]; if (b && b.ask && GAME.work().at) f(); } return H().id === 'midnight'; }, 60 * 200, tick()), 'they never get to the last wall (' + N.st + ' ' + N.k + ')');
  };
  const duelOver = () => { need(until(() => T.foe() && T.foe().state !== 'spawn', 900, tick()), 'he never came'); step(20, tick()); need(until(() => { const e = T.foe(); if (e && e.hpFloor) e.hp = e.hpFloor; else if (e && G.gt % 1 < 0.02) hit(e, 200, 0); return H().id || !o() || o().kind !== 'duel'; }, 60 * 30, tick()), 'the duel goes on for ever'); };

  window.PLAYS = {
    // TEN MINUTES BEFORE MIDNIGHT: he leads, you follow, a hand on your shoulder, and then it is somebody else's hand
    night(){
      toTheRuin(); need(shared.handsFull && shared.endCam, 'it isn\'t in your hands'); const N = X.midnight();
      need(through('midnight', 'the last wall') >= 1, 'and he never asks you to turn round'); said(/sleeping for a week/, 'he never says what he will do when it is over'); said(/Execute Order 66/, 'the order never came'); said(/Good soldiers follow orders/, 'he never says it');
      need(!mate(BRO), 'he is still beside you'); need(until(() => H().id === 'ruin', 60 * 6, tick()), 'the ruin never comes'); need(through('ruin', 'the ruin') >= 1, 'nobody asks who you stand with'); said(/We stand with her/, 'you never say it');
      step(60, tick()); free('after the ruin'); need(until(() => i() === 1, 300, tick()), 'it never goes on (' + i() + ')'); need(!allies().some(a => a.def.name === BRO), 'he came back');
    },
    // …and nobody touches a key in either of them, or holds F to be past them
    nightpast(){ toTheRuin(); need(until(() => H().id === 'ruin', 60 * 90, tick()), 'it waits for you for ever'); past('ruin', 'the ruin'); need(until(() => i() === 1, 300, tick()), 'it never goes on'); free('after it'); },
    // THE WAR CAMP: he argues, he gets away, and you run for the ramp although you are told not to
    ramp(){
      chapter('mustafar', 3); const N = X.ramp(); duelOver(); need(H().id === 'knee', 'he never takes a knee (' + H().id + ')'); through('knee', 'the knee'); need(until(() => N.st === 'run', 300, tick()), 'the run never begins (' + N.st + ')'); need(!T.live().length, 'and there is a fight round it');
      const d = N.def; let stood = ''; need(until(() => { stood = stood || (/STAND DOWN/i.test(q('#objective') ? q('#objective').textContent : '') ? 'yes' : ''); T.walk(d.at[0], d.at[1] + 7.6, 7, 0.5); if (G.gt % 0.4 < 0.02) f(); return H().id === 'onramp'; }, 60 * 40, tick()), 'you never get to it (' + N.st + ')'); note(stood ? 'told to stand down' : '');
      through('onramp', 'the ramp'); need(until(() => M().won || closing() || G.mode !== 'play', 60 * 20, tick()), 'he is gone and it never ends'); need(!mate(CAPT), 'he is still here');
    },
    // …or you do as you are told
    stay(){ chapter('mustafar', 3); const N = X.ramp(); duelOver(); past('knee', 'the knee'); need(until(() => N.st === 'run', 300, tick()), 'the run never begins'); const p0 = P().clone(); need(until(() => M().won || closing(), 60 * 60, tick()), 'told to stay, stood still, and it waits for ever (' + N.st + ')'); need(P().distanceTo(p0) < 3, 'it moved you'); said(/Good sol/, 'he never heard himself say it'); },
    // THE HUNT: you report at every camp, and nobody answers
    calls(){
      chapter('chase', 1); const n = s().k; let asked = 0, c = 0; heard.length = 0;
      need(until(() => { if (i() > 1) return true; const A = s().cur; if (A) T.walk(A.x, A.z, 9, 1); for (const e of live()) if (T.dist(e.group.position) < 14) hit(e, 9999, 0); const r = X.noAnswer().r; if (r && r.st === 'ask' && c < G.gt){ asked++; c = G.gt + 1; f(); } return false; }, 60 * 220, tick()), 'the camps never end');
      need(asked >= 1, 'nobody ever asks you to report'); note(asked + ' calls'); said(/Camp|camp|clear/, 'you never report it');
    },
    // …and cut him loose at the end of it
    loose(){ chapter('chase', 2); GAME.skipObjective(); onto('loose'); const [x, z] = o().at; go(x, z, () => H().id === 'loose', 'you are there and nothing happens'); through('loose', 'the Captain'); said(/You took your time/, 'he never says it'); said(/Wind, mostly/, 'and never says what he hears'); need(until(() => M().won || closing(), 60 * 20, tick()), 'he is free and it never ends'); free('after him'); },
    // WHO DO YOU WANT TO BE: he asks, and you walk up to one of two places (data/corps.js). What you take you wear, and it is the power that goes with it
    arc(){ asks(); takes('arc'); through('corps', 'his kit'); said(/Will it fit/, 'you never ask'); is('arc'); need(until(() => M().won || closing(), 60 * 30, tick()), 'it is on and it never ends'); free('after it'); },
    commando(){ asks(); takes('commando'); through('corps', 'the line'); for (const l of [/count off\. One/i, /^Two\.$/, /^Three\.$/, /^Four\.$/, /All present/]) said(l, 'the count is short of ' + l); is('commando'); need(until(() => M().won || closing(), 60 * 30, tick()), 'it is on and it never ends'); free('after it'); },
    // …held past, it is on you all the same · …and passed over, the card at the chapter's close asks instead
    corpspast(){ asks(); takes('commando'); past('corps', 'the line'); is('commando'); free('after it'); },
    corpscard(){ asks(); GAME.skipObjective(); let card = false, n = 0; need(until(() => { const b = q('#abilitycard.open [data-pick="1"]'), p = page(), at = GAME.calmTarget(); if (b){ card = true; b.click(); } else if (p && ++n % 30 === 0) p.click(); else if (at && !GAME.commsBusy()) T.walk(at.x, at.z, 9); return card && (!!G.unlocked.launcher || !!G.unlocked.artillery); }, 60 * 90, tick()), 'nobody asks (' + shared.levelPhase + ')'); need(!!G.unlocked.artillery !== !!G.unlocked.launcher, 'it gave him ' + (G.unlocked.artillery ? 'both' : 'neither')); },
    // …and somebody who has one of them already is not asked again
    had(){ chapter('chase', 3, {}, 'arc'); GAME.skipObjective(); onto('corps'); need(!X.corps().X || !X.corps().X.men.length, 'they came down off the ridge for him'); need(until(() => M().won || closing(), 60 * 30, tick()), 'it never ends'); said(/looks better on you/, 'he has no word for it'); is('arc'); },
    // THE WORD: the last assault waits for him to say so, with three beside him, and the same gun is hit as hard whichever he is
    word(){ gives('arc', ['TALLY', 'LONG', 'DROP'], /So we came/); },
    count(){ gives('commando', ['STAVE', 'RUNG', 'COG'], /Three\. Two\. One/); },
    wordpast(){ chapter('spearhead', 0, {}, 'commando'); need(until(() => H().id === 'word', 300, tick()), 'it never begins'); past('word', 'the word'); const n = near(); need(n.length && n.every(k => k < 0.5), 'held past, and nothing went up: ' + n); free('after it'); },
    // BEFORE THE LAST FIGHT: his hand is on your shoulder, and nobody switched his off
    door(){
      chapter('exegol', 2); onto('liftdoor'); const m = shared.signalMast, N = X.liftDoor(); go(m.x - 0.55, m.z - 5.4, () => H().id === 'liftdoor', 'the stack never forms (' + N.st + ')'); through('liftdoor', 'the lift door'); said(/Nobody switched mine off/, 'he never tells you'); said(/Hands still/, 'nor how');
      onto('duel'); need(mate(CAPT), 'he said he was right behind you'); free('at the door');
    },
    doorpast(){ chapter('exegol', 2); onto('liftdoor'); const m = shared.signalMast; go(m.x - 0.55, m.z - 5.4, () => H().id === 'liftdoor', 'the stack never forms'); past('liftdoor', 'the lift door'); onto('duel'); need(mate(CAPT), 'held past, and he isn\'t there'); },
    // THE LAST ORDER, AND IT IS YOURS: fight it and it comes back, keep your hands still and it runs out of words
    order(){ reach(true); },
    ordertime(){ reach(false); },
    // THE HALCYON'S LIST: who comes to the lift door, and on which side
    // (in the same sitting as THE HUNT, whose ship flew off with the Marshal in it: the next one still has to come down)
    warned(){
      chapter('chase', 3); need(until(() => X.ramp().st === 'gone', 60 * 30, tick()), 'the hunt: his ship never goes up'); need(until(() => X.ramp().st === 'off', 60 * 20, tick()), 'the hunt: his ship never gets away');
      chapter('spearhead', 2, { halcyon: 'warned' }); const N = X.list(); hold1(); need(until(() => N.out >= 3, 60 * 40, tick(() => { cap(); T.clear(); })), 'the ship put down nobody (' + N.st + ' ' + N.out + ')'); for (const n of ['ODDS', 'HALF', 'TIN']) need(mate(n), n + ' never came'); need(until(() => heard.some(l => /Somebody sent us a warning/.test(l)), 60 * 12, tick(() => { cap(); T.clear(); })), 'they never say why');
    },
    left(){
      chapter('spearhead', 2, { halcyon: 'left' }); const N = X.list(); hold1(); need(until(() => N.marks.length >= 4, 60 * 40, tick(cap)), 'they never came (' + N.st + ')'); said(/batch numbers/, 'nobody sees what they are wearing'); const n0 = allies().length;
      need(until(() => N.down >= 4, 60 * 40, tick(() => { cap(); T.clear(); })), 'they won\'t go down (' + N.down + ')'); need(allies().length <= n0, 'somebody joined you'); 
    },
    // ONE YEAR LATER: past whoever is left, to the big door, and it is his hand, or Vant's
    home(){ end({ marshal: 'home', halcyon: 'warned', vorn: 'took' }); walkIt(); through('docks', 'the door'); said(/I heard it again last night/, 'he never says it'); said(/Right behind you, brother/, 'and never says that'); over(); },
    ended(){ end({ marshal: 'ended', halcyon: 'left', vorn: 'left' }); need(D().C.helm, 'his helmet isn\'t there'); walkIt(); through('docks', 'the door'); said(/Brisk cleans it/, 'nobody says whose it was'); over(); },
    docksstill(){ end({ marshal: 'home' }); step(5); hold(true); need(until(() => H().id === 'docks', 120, tick()), 'F held, and the walk goes on'); hold(false); step(20); past('docks', 'the door'); over(); },
  };
  // the end of THE HUNT, with neither of them his yet
  const asks = () => { chapter('chase', 3, {}, 'none'); GAME.skipObjective(); onto('corps'); const N = X.corps(); need(N.X && N.X.men.length === 3, 'there is nowhere for them to stand'); need(until(() => N.open, 60 * 60, tick()), 'they never get to it (' + N.k + ')'); said(/You skipped three/, 'you never count them'); };
  const takes = (w) => { const { A, X: S } = X.corps(), c = Math.cos(A.yaw), n = Math.sin(A.yaw), [x, z] = w === 'arc' ? [-2.2, 0.75] : [3.9, 0.4]; void S; go(A.x + x * c + z * n, A.z - x * n + z * c, () => { if (G.gt % 0.4 < 0.02) f(); return H().id === 'corps'; }, 'you stand at it, and nothing happens', 5); };
  const is = (w) => { need(!!G.unlocked.artillery === (w === 'arc') && !!G.unlocked.launcher === (w === 'commando'), 'the wrong power, or both: ' + [G.unlocked.artillery, G.unlocked.launcher]); need(G.story.corps === w, 'the story has it as ' + G.story.corps); };
  // (the gun they hit: how much is left of whoever is at it)
  const near = () => live().filter(e => { const [x, z] = gun(), p = e.group.position; return Math.hypot(p.x - x, p.z - z) < 7; }).map(e => +(e.hp / e.maxHp).toFixed(2)), gun = () => { const b = GAME.front.state().sec[0].backs[0]; return [b.x, b.z]; };
  const gives = (w, names, re) => {
    chapter('spearhead', 0, {}, w); need(o().kind === 'word', 'that isn\'t the word'); need(until(() => H().id === 'word', 300, tick()), 'it never begins'); for (const n of names) need(mate(n), n + ' isn\'t there'); const sec = () => GAME.front.state().sec;
    need(through('word', 'the word') >= 1, 'it never waits for you'); said(re, 'they never say it'); free('after it'); const n = near(); note('left at the gun: ' + n.join(' ')); need(n.length && n.every(k => k < 0.5), 'nothing went up'); onto('front'); need(sec().every(q => q.k === 0 && q.ph === 'hold'), 'the guns fell by themselves');
    GAME.skipObjective(); onto('hold'); need(until(() => !names.some(mate), 60 * 14, tick(cap)), 'they never go back to the guns'); said(/guns/, 'and never say so');
    chapter('spearhead', 1, {}, w); need(until(() => names.every(mate), 120, tick()), 'started from the front, and they aren\'t in it');
  };
  const over = () => { need(until(() => D().st === 4, 60 * 10, tick()), 'the last card never comes (' + D().st + ')'); need(!H().id, 'the scene outlived it'); need(until(() => q('#chapcard.open'), 60 * 10, tick()), 'no last page after it'); };
  const walkIt = () => { heard.length = 0; const A = D().A; need(until(() => { if (!H().id) T.walk(A.x - 0.4, A.z - 1.1, 2.9, 0.6); return H().id === 'docks'; }, 60 * 40, tick()), 'he never gets to the door'); need(heard.length >= 2, 'nobody on the docks had a word for you: ' + heard.join(' / ')); };
  const hold1 = () => { need(o().kind === 'hold', 'that isn\'t the hold'); const [x, z] = o().at; put(x, z - 2); s().prog = o().time * 0.3; }, cap = () => { if (s() && s().prog > 30) s().prog = 30; };
  // the last chapter won, the way it is won: his last blow, the choice, and the morning after it
  const end = (story) => {
    chapter('exegol', 3, story); const way = story.marshal; GAME.skipObjective();
    need(until(() => { const b = [...document.querySelectorAll('#chapcard.open .cc-opt')]; if (b.length) (b.find(x => x.dataset.go === way) || b[0]).click(); return D().st > 0; }, 60 * 40, tick()), 'it never began'); need(D().way === way, 'it is the other ending');
    need(until(() => D().st === 2, 60 * 12, tick()), 'the morning never came (' + D().st + ')'); need(!T.live().length, 'the fight came along'); step(90, tick()); need(!T.live().length, 'and more of them come');
  };
  function reach(still){
    chapter('exegol', 3); const O = () => GAME.orderInfo(); need(until(() => shared.finale, 900, tick()), 'he never came'); step(30, tick()); need(until(() => { const e = shared.finale; if (e && !O() && G.gt % 0.2 < 0.02){ if (e.hpFloor) e.hp = Math.min(e.hp, e.hpFloor + 2); hit(e, 60); } return O() && O().at === 'hold'; }, 60 * 60, tick()), 'he never gives his last order');
    step(90, tick()); need(!GAME.reach(), 'it is on you already'); need(O().men.every(m => (m.a || m).def ? (m.a || m).def.name !== CAPT : true), 'it took the Captain'); for (const m of GAME.orderInfo.now().men) m.k = 5; need(until(() => GAME.reach(), 120, tick()), 'they are out of it, and it never turns on you'); const R = GAME.reach(), hp = allies().map(a => a.hp); need(document.body.classList.contains('ordered'), 'nothing says so');
    let shots = 0; const t0 = G.gt; need(until(() => { const r = GAME.reach(); if (r && !(r.no >= 0) && (still ? shots < 1 && r.t > 2 : G.gt % 0.8 < 0.02)){ shots++; T.down(); T.up(); } return !r || O() && O().at === 'volley'; }, 60 * 60, tick()), 'it never lets go of you'); note((G.gt - t0).toFixed(1) + ' s, ' + shots + ' shots');
    if (still) said(/^No\.$/, 'you never say it'); need(allies().every((a, k) => a.hp >= hp[k] - 0.01), 'you shot one of your own'); need(!document.body.classList.contains('ordered'), 'it is still on the screen'); need(until(() => !GAME.reach() && !O(), 60 * 30, tick()), 'his last order never ends'); need(!shared.heldPace, 'you are still walking as it had you');
  }
  // the chapter's answer to all of it, and nothing left behind
  const away = (r) => { hold(false); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(20); return r; };
  window.play = async (k) => {
    heard.length = 0; T.notes.length = 0;
    try { await PLAYS[k](); } catch(e){ const m = M(); return away({ ok: false, say: e.message + '  ' + JSON.stringify({ i: m.i, o: m.o && m.o.kind, mode: G.mode, ph: shared.levelPhase, hand: [H().id, H().i], docks: D().st, at: P().toArray().map(v => +v.toFixed(1)), heard: heard.slice(-3) }) }); }
    away();
    if (H().id || shared.endCam || shared.handsFull || player.kneel || player.touch || document.body.classList.contains('handsfull')) return { ok: false, say: 'something of it still has hold of him' };
    if (D().st || G.calm || GAME.reach() || shared.heldPace || q('#homeplace')) return { ok: false, say: 'something of it is still going on' };
    if (allies().some(a => a.def.name === BRO || a.def.own)) return { ok: false, say: 'somebody followed you out of it' };
    return { ok: true, say: T.notes.filter(Boolean).join(', ') };
  };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const open = async () => { const p = await steppedPage(browser, 'trooper', errors); await p.setViewportSize({ width: 1280, height: 720 }); await p.evaluate(install); return p; };
const first = await open(), list = (await first.evaluate(() => Object.keys(PLAYS))).filter(k => !ONLY || ONLY.includes(k));
// two at once, no more: each has a browser page of its own
await Promise.all([first, list.length > 1 ? open() : null].map(async (p) => { const page = await p; if (!page) return;
  while (list.length){ const k = list.shift(), t0 = Date.now(), e0 = errors.length, r = await page.evaluate(k => play(k), k), wrong = errors.slice(e0).filter(e => !/staged by the test/.test(e)), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(11) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close(); }));
await browser.close();
console.log(failed || !ran ? '\nBROTHERS SMOKE FAILED: ' + failed + ' of ' + ran : '\nhis story plays through');
process.exit(failed || !ran ? 1 : 0);
