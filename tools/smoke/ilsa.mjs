// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ILSA'S STORY: the parts of the Jedi's story that are about her, and the ones that are in your own hands (game/her-run.js,
// steps.js, pages.js, last-ship.js, dock.js, friend-opens.js, roll-call.js, dawn.js), played on the BUILT game with the frames
// stepped by hand and the drawing off (tools/stepped-page.mjs). Each does what it says, each goes on by itself when nobody
// does anything about it, each can be held past, and none of them leaves anything behind it: the lens, the hero's hands, the
// calm, a figure, a marker. The words around the chapters are in tools/smoke/closes.mjs.
// ONLY=steps,dock,… runs just those. Two players: tools/smoke/coop-ilsa.mjs.
//   npm run build && npm run smoke:ilsa

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared, enemies } = GAME, T = window.T, { P, M, live, step, until, put, hit, need, note } = T;
  const i = () => M().i, s = () => M().s, o = () => M().o, q = (x) => document.querySelector(x), H = () => GAME.hand.state(), D = () => GAME.dawn.state(), allies = () => GAME.squad.allies, mate = (n) => allies().find(a => a.def.name === n);
  const ILSA = 'ILSA VENN', VAEL = 'MASTER VAEL', KAST = 'GENERAL KAST';
  const heard = [], hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); }, tick = (each) => () => { hear(); asked(); return each && each(); };
  // whatever a scene in your hands is waiting for has its prompt on the screen
  const asked = () => { const h = H(), b = h.id && h.P && h.P.beats[h.i]; T.prompt(b && !h.way && !h.led && (b.ask && h.t < b.t1 ? b.ask : b.wait !== 'say' && b.wait) || null, h.id); };
  const said = (re, why) => need(heard.some(l => re.test(l)), why + ' · heard: ' + heard.slice(-6).join(' / ')), plain = (x) => new RegExp(x.slice(0, 26).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  // the game's own timers on the stepped clock too
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
  const closing = () => /aftermath|chapterdone/.test(shared.levelPhase), f = () => T.key('f', 'KeyF'), hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  // a chapter of hers, from its card (story: what has been chosen by then) to objective n
  const chapter = (id, n = 0, story = {}) => {
    hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ...story }; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id));
    let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || G.mission && !M().o ? 0 : calm + 1; return calm > 30; }, 2400), id + ' never began');
    for (let k = 0; k < 20 && G.mission && i() < n; k++){ const at = i(); if (o()) GAME.skipObjective(); until(() => i() !== at, 200); step(6); }
    if (G.mission) need(until(() => i() === n && o() && s() && Object.keys(s()).length, 900), id + ' never got to ' + n);
  };
  const free = (why) => need(!shared.handsFull && !shared.endCam && !shared.riding && !player.kneel && !player.touch && !H().id, why + ': it still has hold of him');
  const lines = (beats) => { for (const b of beats) if (b.say) said(plain(b.say), 'never said: ' + b.say); };
  // through a scene in your hands: what it asks for is done as it is asked (each: in between)
  const through = (id, why, each) => { const asked = new Set(); need(until(() => H().id !== id, 60 * 90, tick(() => { const b = H().P && H().P.beats[H().i]; if (b && b.ask && GAME.work().at && !asked.has(H().i)){ asked.add(H().i); f(); } return each && each(b); })), why + ': it never ends (' + H().i + ')'); return asked.size; };
  const past = (id, why) => { step(3, tick()); hold(true); need(until(() => H().id !== id, 100, tick()), why + ': F held, and it goes on'); hold(false); step(3, tick()); };

  // BEFORE THE BOOK: he climbs out to you, you build your own lightsaber if you have none (by hand: the four pieces as they lie), and he
  // makes a Knight of you. Kept a Padawan until then: the rank is the chapter's (data/profile.js)
  const knighted = (how) => {
    need(until(() => H().id === 'knighting', 60 * 40, tick()), how + ': he never comes up (' + H().id + ')'); const due = !GAME.keepsakes.saberBuilt(); need(Math.abs(P().y - 4.05) < 0.3, 'out on the terrace he stands at ' + P().y.toFixed(2));
    if (how === 'hands') through('knighting', 'his coming up'); else past('knighting', 'his coming up');
    if (due){ need(until(() => GAME.ceremony.on(), 120), 'nothing to build it from'); need(G.cardUp && !H().id, 'the field isn\'t held for it'); need(GAME.ceremony.stage.vael && GAME.ceremony.stage.open, 'nobody by him'); q('#ceremony [data-leave]').click(); need(!GAME.ceremony.on() && !G.skillSelect && !G.cardUp, 'it is built, and the field is still held'); need(GAME.keepsakes.saberBuilt(), 'left as the pieces lie, there is no saber'); }
    else need(!GAME.ceremony.on(), 'he is asked to build a second one');
    need(until(() => H().id === 'knighting', 200, tick()), 'no knighting after it'); const asks = how === 'hands' ? through('knighting', 'the knighting') : (past('knighting', 'the knighting'), 2); need(asks === 2, 'you kneel and you rise, and it asked ' + asks);
    if (how === 'hands'){ said(/harder than that one/, 'not a word about her'); said(/By the right of the Council/, 'he never said it'); said(/Rise, Knight/, 'nor that'); said(/for both of us/, 'and where is she?'); if (due) said(/a little of each/, 'whose the pieces were'); } need(GAME.MOOD ? GAME.MOOD.k === 0 : true, 'the smoke stayed');
  };
  // THE LAST LESSON: she yields and walks out, nobody is asked whether she lives, and Vael has three things for you to do. how: by hand, left alone, or held past
  const lesson = (how) => {
    const K = () => GAME.knighting(), over = (why) => { need(until(() => M().won || closing(), 60 * 20, tick()), why + ', and the chapter never ends'); free(why); need(!K().R.rem.some(r => !r.dead), 'a remote is still up'); };
    chapter('last-lesson', 0); need(until(() => T.foe() && T.foe().state !== 'spawn', 900, tick()), 'she never came'); const e = T.foe(); hit(e, e.hp * 0.9, 0); step(4, tick()); need(e.state !== 'yield', 'you are asked whether she lives'); hit(e, 99999, 0);
    need(e.state === 'spared' && !e.rag, 'she fell (' + e.state + ')'); need(until(() => i() === 1 && K().her, 60 * 12, tick()), 'she never got up'); need(K().vael, 'where is he?');
    if (how === 'past'){ for (const n of [1, 2]){ need(i() === n, 'at ' + i()); if (!o()) until(o, 400, tick()); GAME.skipObjective(); until(() => i() !== n, 60, tick()); } until(o, 400, tick()); K().n = 3; K().st = 'close'; K().t = 30; return over('past it'); }
    // the remotes
    need(until(() => K().st === 'fly', 60 * 40, tick()), 'nothing to turn (' + K().st + ')'); said(/I have somewhere to be/, 'she didn\'t say so'); const hp0 = player.hp, t0 = G.gt;
    const guard = () => { const B = GAME.bolts.filter(b => !b.friendly && b.life > 0).sort((a, b) => T.dist(a.mesh.position) - T.dist(b.mesh.position))[0], R = K().R.rem.find(r => !r.dead && r.hot > 0) || K().R.rem.find(r => !r.dead), at = B ? B.mesh.position : R; if (at) G.yaw = Math.atan2(at.x - P().x, at.z - P().z); const near = how === 'hands' && !!B && T.dist(B.mesh.position) < 4; if (near !== !!K().tap){ K().tap = near; document.dispatchEvent(new MouseEvent(near ? 'mousedown' : 'mouseup', { button: 2, bubbles: true })); } };
    need(until(() => i() === 2, 60 * 150, tick(guard)), 'the remotes never end (' + K().st + ' ' + K().n + ')'); document.dispatchEvent(new MouseEvent('mouseup', { button: 2, bubbles: true })); note(how + ': remotes ' + (G.gt - t0).toFixed(0) + ' s'); if (how === 'hands'){ need(G.gt - t0 < 60, 'turning every bolt takes ' + (G.gt - t0).toFixed(0) + ' s'); said(/without the lamps/, 'the lamps stayed on'); } need(player.hp > 0, 'they put you down');
    // the stones
    need(until(() => K().st === 'lift', 60 * 20, tick()), 'no stones'); const t1 = G.gt; until(() => i() === 3, 60 * 260, tick(() => { if (how !== 'hands' || K().st !== 'lift') return hold(false); const d = K().stones[K().n].d.at; if (T.dist({ x: d[0], z: d[1] }) > 2) put(d[0] - 1.6, d[1] - 0.8); hold(true); })); hold(false);
    need(i() === 3, 'the stones never end (' + K().st + ' ' + K().n + ')'); note(how + ': stones ' + (G.gt - t1).toFixed(0) + ' s'); need(!player.touch, 'his hand is still out'); if (how === 'hands') said(/heavier than I look/, 'he never sat on it');
    // his blade
    need(until(() => K().st === 'arm', 60 * 20, tick()), 'he never asks'); const t2 = G.gt; if (how === 'hands'){ if (G.arm !== 'none'){ step(80, tick()); need(K().st === 'arm', 'he swings at a lit blade'); T.key('z', 'KeyZ'); } need(until(() => K().st === 'tell', 60 * 12, tick()), 'he never comes (' + K().st + ')'); put(P().x + 1.2, P().z); step(4, tick()); need(K().n === 0 && K().st === 'rest', 'you moved, and it counts'); }
    need(until(() => M().won || closing(), 60 * 130, tick()), 'his last trial never ends (' + K().st + ' ' + K().n + ')'); note(how + ': still ' + (G.gt - t2).toFixed(0) + ' s'); if (how === 'hands'){ said(/You decided I would/, 'what it was for'); said(/I have asked her to be/, 'and the two of you, tomorrow night'); } need(!H().id, 'a scene after it'); over(how);
    need(!enemies.length, 'somebody is still on the floor'); need(until(() => shared.levelPhase === 'chapterdone', 60 * 10, tick()), 'a walk after it (' + shared.levelPhase + ')');
  };

  window.PLAYS = {
    // HER RUN, IN THE DOJO: one, two, a wait, three, called as they come, and there is an answer to it
    run(){
      T.start('last-lesson', 0); const R = GAME.herRun(); need(until(() => T.foe() && T.foe().state !== 'spawn', 900, tick()), 'she never came'); const e = T.foe(), cuts = []; let k0 = '';
      need(until(() => R.n >= 1 && R.st !== 'idle', 60 * 40, tick(() => { T.by(e, 3.4); G.yaw = Math.atan2(e.group.position.x - P().x, e.group.position.z - P().z); })), 'she never does it');
      until(() => R.st === 'idle', 60 * 12, tick(() => { const k = R.st + R.k; if (k !== k0){ k0 = k; if (R.st === 'cut') cuts.push(G.gt); } G.yaw = Math.atan2(e.group.position.x - P().x, e.group.position.z - P().z); player.blockHeld = true; }));
      player.blockHeld = false; need(cuts.length >= 3, 'three cuts, and there were ' + cuts.length); const [a, b, c] = cuts; note('one, two in ' + (b - a).toFixed(2) + ' s, and the third ' + (c - b).toFixed(2) + ' s after'); need(c - b > (b - a) * 1.25, 'she doesn\'t wait for the third');
      need(!e.dead, 'she is dead of it'); hit(e, 99999, 0); need(until(() => M().won || i() > 0 || G.mode !== 'play', 60 * 20, tick()), 'beaten, and the lesson goes on'); need(R.st === 'off' || R.st === 'idle', 'her run outlived it');
    },
    // THE LAST LESSON, ALL OF IT: done by hand, left alone (each lets you by), and held past
    lesson: () => lesson('hands'), lessonlate: () => lesson('alone'), lessonpast: () => lesson('past'),
    // BEFORE HE HAS A LIGHTSABER: wood for the bout, Vael's for the bolts, a vibrosword for the siege and the archive, which breaks. And
    // one who has built his keeps it, but for the bout
    blades(){
      const arm = (want, why) => { step(3, tick()); need(G.arm === want, why + ': he holds "' + G.arm + '", not "' + want + '"'); need(player.saberHand.visible === (want !== 'none') || player.stowed, why + ': the blade in his hand is ' + (player.saberHand.visible ? 'there' : 'gone')); };
      // a bolt at a raised guard, and at a tap as it comes: does it go back?
      const back = (tap) => {
        for (const b of GAME.bolts) b.life = 0; step(2); const p = P(), a = player.group.rotation.y = player.faceYaw = G.yaw = 0, d = new p.constructor(Math.sin(a), 0, Math.cos(a)), hp = player.hp; player.stam = player.maxStam || 100;
        document.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true })); if (!tap) step(50);
        const from = p.clone().addScaledVector(d, tap ? 3.2 : 8); from.y += 1.3; GAME.fireBolt(from, d.clone().negate(), 22, 8, false, true, { nid: 0, remote: true }); const b = GAME.bolts.at(-1); let sent = false; for (let k = 0; k < 40; k++){ step(1); sent = sent || !!b.friendly && b.life > 0; }
        document.dispatchEvent(new MouseEvent('mouseup', { button: 2, bubbles: true })); step(20); return { sent, hurt: hp - player.hp };
      };
      const fresh = () => { GAME.PROFILE.profileOf('jedi').tales = null; need(!GAME.keepsakes.saberBuilt(), 'he has built one already'); };
      fresh(); chapter('last-lesson', 0); arm('wood', 'the bout'); need(GAME.wood.woodOn(), 'the bout isn\'t in wood'); GAME.skipObjective(); need(until(() => GAME.knighting().st === 'open' && G.arm === 'none', 60 * 12, tick()), 'the wood is never put down');
      need(until(() => GAME.knighting().st === 'call' || GAME.knighting().st === 'fly', 60 * 40, tick()), 'no bolts to turn'); arm('lent', 'the bolts'); need(!GAME.knighting().vael.S.state.saberHand.visible, 'Vael has lent it, and has it'); said(/Take mine/, 'he never gave it'); need(!player.holstered && !player.unlit, 'lent, and not lit');
      GAME.skipObjective(); until(() => i() === 2 && o(), 400, tick()); arm('none', 'the stones'); T.key('z', 'KeyZ'); step(10, tick()); arm('none', 'the stones, and Z'); need(GAME.knighting().vael.S.state.saberHand.visible, 'handed back, and he hasn\'t got it');
      chapter('siege'); arm('vibro', 'the siege'); need(!GAME.wood.woodOn(), 'the siege is in wood'); let r = back(false); need(!r.sent && r.hurt <= 0, 'a guard: sent ' + r.sent + ', hurt ' + r.hurt); r = back(true); need(!r.sent && r.hurt <= 0, 'a tap: sent ' + r.sent + ', hurt ' + r.hurt);
      const from = player.saberHand.parent; T.key('4', 'Digit4'); step(40, tick()); need(player.holstered && player.saberHand.parent !== from && player.saberHand.visible, 'it can\'t be put on his back'); T.key('4', 'Digit4'); step(40, tick()); need(!player.holstered && player.saberHand.parent === from, 'nor drawn again'); arm('vibro', 'drawn again');
      chapter('archive', 0); arm('vibro', 'the archive'); const at = M().def.objectives.findIndex(q => q.kind === 'duel'); for (let k = 0; k < 20 && i() < at; k++){ const w = i(); if (o()) GAME.skipObjective(); until(() => i() !== w, 200); step(6); }
      need(until(() => T.foe() && T.foe().state !== 'spawn' && T.foe().state !== 'wait', 60 * 30, tick()), 'she never came'); arm('vibro', 'the vault'); until(() => G.arm !== 'vibro', 60 * 30, tick(() => { const e = T.foe(); if (e && e.hp > 1) hit(e, 99999, 0); })); need(GAME.firstBlade().broke && GAME.firstBlade().shards === 3, 'she went, and it is whole'); arm('none', 'it broke'); need(until(() => i() > at, 60 * 40, tick()), 'the chapter stops there'); arm('none', 'the climb'); said(/broken my sword/, 'he didn\'t notice');
      // a try again at the vault has it whole
      chapter('archive', 0); arm('vibro', 'the archive again'); need(!GAME.firstBlade().shards, 'the pieces are still there');
      GAME.keepsakes.noteSaberBuilt(); need(GAME.keepsakes.saberBuilt(), 'staged wrong'); arm('', 'built'); chapter('siege'); arm('', 'built, the siege'); r = back(true); need(r.sent, 'a lightsaber doesn\'t send it back');
      chapter('last-lesson', 0); arm('wood', 'built, the bout'); GAME.skipObjective(); need(until(() => i() === 1 && o(), 400, tick()), 'no trials'); arm('', 'built, the trials'); fresh();
      for (const go of [() => { GAME.setSandboxMap('room'); GAME.startSandbox(); }]){ go(); G.mode = 'play'; step(20); arm('', 'the sandbox'); }
    },
    // THE TEMPLE STEPS: she is beside you, leaves you the third of a big one, and goes in at the gate that opens
    steps(){
      chapter('siege'); const X = GAME.steps(); need(until(() => X.st === 'first' && mate(ILSA), 600, tick()), 'it is at ' + X.st); need(mate(ILSA) && mate(VAEL), 'she isn\'t here'); const w0 = G.wave;
      need(until(() => X.st === 'yours', 60 * 90, tick(() => { T.clear((e) => e === X.big); })), 'she never leaves you one (' + X.st + ')'); step(20, tick()); said(/The third one is yours/, 'she didn\'t say so'); const e = X.big; hit(e, 20, 0); need(until(() => e.dead, 30, tick()), 'yours, and one blow won\'t do it');
      need(until(() => X.st === 'pass' || X.st === 'quiet', 60 * 40, tick(() => { T.clear(); })), 'nobody sends her to the gate (' + X.st + ')'); need(until(() => !mate(ILSA), 60 * 30, tick()), 'she never goes in'); need(X.gate < 1 || X.st === 'opening', 'it was open before she got there');
      need(until(() => X.st === 'second', 60 * 20, tick()), 'the gate never opened (' + X.st + ')'); need(until(() => G.wave > w0, 60 * 12, tick()), 'and nobody came through it'); until(() => closing(), 60 * 100, tick(() => { T.clear(); })); need(closing(), 'the steps are never held'); need(!mate(ILSA), 'she came back'); said(/The gate\. Ilsa!/, 'nobody said a word about it');
    },
    // …and with her on the ground when it is her turn, it all goes on without her
    without(){
      chapter('siege'); const X = GAME.steps(); need(until(() => { const a = mate(ILSA); if (a){ a.hp = 0; a.state = 'down'; a.t = 999; } T.clear(); return closing(); }, 60 * 200, tick()), 'she fell, and it waits for her for ever (' + X.st + ')');
    },
    // THE NAMES: open in front of you before anybody asks, and the card after
    pages(){
      GAME.PROFILE.profileOf('jedi').tales = null; need(!GAME.keepsakes.saberBuilt(), 'he has built one already');
      for (const how of ['hands', 'past']){
        chapter('archive'); for (let k = 0; k < 60 && shared.levelPhase === 'mission'; k++){ if (o()) GAME.skipObjective(); step(40, tick()); }
        knighted(how); need(until(() => H().id === 'pages', 60 * 40, tick()), 'the book was never opened'); if (how === 'hands') need(GAME.keepsakes.saberBuilt(), 'no lightsaber of his own'); need(!q('#chapcard.open'), 'the card is up already'); need(shared.handsFull && shared.endCam, 'you aren\'t down there with it');
        if (how === 'hands'){ need(through('pages', 'the book') === 2, 'two leaves to turn'); lines(GAME.hand.book.pages ? [{ say: 'They are only children.' }, { say: 'Ilsa is the first one in it.' }, { say: 'I found her on the pilgrim steps.' }] : []); } else past('pages', 'the book');
        need(until(() => q('#chapcard.open'), 60 * 12, tick()), 'and nobody asks you about it'); need(!player.kneel && !shared.handsFull, 'he is still knelt over it'); G.mode = 'play';
      }
    },
    // THE PAGES WHERE THE CHAPTER REALLY ENDS: up on the terrace, four metres above the ground, wherever he has wandered to by the time
    // they come. A scene that breaks can't hold up the choice
    terrace(){
      const X = GAME.hand.book.pages, out = (x, z, y) => {
        chapter('archive', 5); put(0, -73); until(() => s().phase !== 'take', 200, tick(() => { put(0, -73); f(); })); put(0, -126, 4.05);
        need(until(() => shared.levelPhase !== 'mission', 900, tick(() => { T.walk(0, -132, 5, 0.5); })), 'he never got out'); need(P().y > 4, 'the way out ends at ' + P().y.toFixed(2)); put(x, z, y);
      };
      const asked = () => { knighted('past'); return until(() => H().id === 'pages' || q('#chapcard.open'), 60 * 40, tick()); };
      out(0, -135.5, 4.05); need(asked() && H().id === 'pages', 'at the far edge of it the book is never opened'); need(Math.abs(P().y - 4.05) < 0.3, 'he reads it at ' + P().y.toFixed(2)); past('pages', 'the book'); need(until(() => q('#chapcard.open'), 60 * 12, tick()), 'and nobody asks you about it'); G.mode = 'play';
      const D = { shots: { a: { from: [2.3, 1.75, 1.3] }, b: { from: [-0.5, 0.95, -0.42] } }, you: [0, null, 1.3], party: [[-1.5, null, 1.5], [1.6, null, 1.4], [0.7, null, 2.4]] };
      for (let x = -13; x <= 13; x += 2) for (let z = -136; z <= -125; z += 1) for (const y of [4.05, 6]){ const at = GAME.hand.room(D, { x, y, z }, x + z); need(at && Math.abs(at[1] - 4.05) < 0.1 && Math.hypot(at[0] - x, at[2] - z) < 8, 'no room for it from ' + [x, y, z] + ': ' + at); }
      need(GAME.hand.room(D, { x: 0, y: 4.05, z: -132 }, 0, { r: 40 }) === null, 'there is room for a scene as big as the map');
      out(0, -132, 4.05); GAME.hand.book.pages = () => { throw new Error('staged by the test'); };
      try { need(asked() && !H().id && !shared.handsFull && q('#chapcard.open'), 'a scene that breaks holds up the choice'); } finally { GAME.hand.book.pages = X; } G.mode = 'play';
    },
    // THE LAST SHIP: the door is on you, you hold it until he has said it, and let it go
    ship(){
      chapter('mustafar', 0); const n = M().def.objectives.length - 1; need(M().def.objectives[n].kind === 'lastship', 'the chapter ends in ' + M().def.objectives[n].kind);
      // (and then the ship takes you: up in its hatch over the field, with your hands your own, until the chapter has closed: game/endings.js)
      const aboard = (why) => { step(5, tick()); const E = GAME.endings(); need(!H().id && !shared.handsFull && !player.touch, why + ': it still has hold of him'); need(E.st === 3 && shared.riding && P().y > 15, why + ', and he is not on the ship (' + E.st + ', ' + P().y.toFixed(1) + ')'); };
      const run = () => { for (let k = 0; k < 20 && i() < n; k++){ const at = i(); if (o()) GAME.skipObjective(); until(() => i() !== at, 200); step(6); } need(until(() => H().id === 'door', 60 * 60, tick(() => { T.walk(4.5, 33, 7, 1); })), 'you never got to it'); };
      run(); let up = 0, down = 1, was = 0; const V = 'MASTER VAEL'; through('door', 'the door', (b) => { const on = !!(b && b.wait === 'say'), full = H().fill; if (on && was === H().i) up = Math.max(up, full); if (b && b.wait === 'let') down = Math.min(down, full); was = H().i; hold(on); }); hold(false); need(up > 0.8, 'held, and it only comes up ' + up.toFixed(2)); need(down < up - 0.05, 'let go of, and it stays up (' + down.toFixed(2) + ')'); said(/It only shuts from this side/, 'he didn\'t say it'); said(/Let go/, 'he didn\'t ask you to'); aboard('the door shut'); need(!mate(V), 'he is out here with you');
      need(until(() => M().won || closing(), 60 * 30, tick()), 'and the chapter goes on');
      chapter('mustafar', 0); run(); past('door', 'the door'); aboard('past it'); need(until(() => shared.levelPhase === 'chapterdone', 60 * 40, tick()), 'past it, and the chapter never closes (' + shared.levelPhase + ')');
    },
    // THE DOCK: what you do is the answer
    dock(){
      const down = () => { chapter('chase', 0); const n = M().def.objectives.length - 1; for (let k = 0; k < 20 && i() < n; k++){ const at = i(); if (o()) GAME.skipObjective(); until(() => i() !== at, 200); step(6); } need(until(() => H().id === 'dock', 60 * 60, tick(() => { const e = T.foe(); if (e && e.state !== 'spawn' && e.hp > 1) hit(e, 99999, 0); })), 'she never went to her knees'); need(until(() => { const b = H().P.beats[H().i]; return b && b.wait === 'answer'; }, 60 * 30, tick()), 'nobody asks'); step(75, tick()); };
      for (const how of ['spare', 'strike']){
        down(); need(!G.story.ilsa, 'answered before you did anything'); step(60 * 45, tick()); need(H().id === 'dock' && !H().way && !G.story.ilsa, 'nobody did anything, and it is answered');
        const want = how === 'strike' ? 'struck' : 'spared'; if (how === 'spare'){ hold(true); step(80, tick()); hold(false); } else T.press(3);
        need(until(() => H().way, 60 * 4, tick()) && H().way === want, how + ', and it is ' + H().way);
        need(until(() => H().id !== 'dock', 60 * 40, tick()), 'the dock never ends'); need(G.story.ilsa === want, 'and what the run remembers is ' + G.story.ilsa);
        // and the second thing that is asked there: in her place, or not (data/dock.js CROSS)
        need(until(() => H().id === 'dockcross', 60 * 4, tick()), 'nobody calls'); need(until(() => { const b = H().P.beats[H().i]; return b && b.wait === 'answer'; }, 60 * 90, tick()), 'he never asks it'); need(!G.story.cross, 'answered before you did anything'); step(60 * 3, tick());
        const go = how === 'strike'; if (go){ hold(true); step(80, tick()); hold(false); } else T.press(3); need(until(() => H().way, 60 * 4, tick()) && H().way === (go ? 'went' : 'stay'), 'asked in her place, and it is ' + H().way); need(until(() => H().id !== 'dockcross', 60 * 60, tick()), 'the call never ends'); step(4, tick()); free('the dock');
        need(G.story.cross === (go ? 'went' : 'stay'), 'and the run remembers ' + G.story.cross); need(GAME.chapters()[G.chapter + 1].id === (go ? 'knight-stays' : 'open-door'), 'what comes after it is ' + GAME.chapters()[G.chapter + 1].id); said(go ? /I had wondered which of you/ : /He calls when I/, 'not what he says to this one');
        if (want === 'spared') said(/You dropped your guard/, 'she had nothing to say to that'); need(until(() => closing(), 60 * 40, tick()), 'the chapter never ends'); heard.length = 0;
      }
    },
    // HER NAME: heard before she is seen, and she comes to it. Anybody else's story: a child, and no name
    pell(){
      const near = () => put(0.4, -27.4), R = GAME.roll(); chapter('lothal', 3); need(o().prize.name === 'pell' && s().phase === 'take', 'she isn\'t the last one out'); step(60, tick(() => { T.clear(); })); near(); step(120, tick(() => { near(); T.clear(); })); need(s().phase === 'take', 'she came without it');
      need(until(() => GAME.work().at === 'pell', 60 * 12, tick(() => { near(); T.clear(); })), 'no way to call her'); f(); need(until(() => H().id === 'pell', 60, tick()), 'called, and nothing came of it'); through('pell', 'her name'); said(/Pell Andry, from Garel/, 'you didn\'t say it'); said(/How do you know my name/, 'she didn\'t ask'); said(/wrote it down/, 'you didn\'t tell her');
      step(4, tick()); free('Pell'); need(s().phase === 'run' && GAME.endings().taken, 'she isn\'t with you (' + s().phase + ')'); need(Math.cos(G.yaw) > 0.9, 'you aren\'t looking the way out');
      chapter('lothal', 3); need(until(() => H().id === 'pell', 60 * 40, tick(() => { near(); T.clear(); })), 'stood there with her, and you never think of it'); past('pell', 'her name'); need(s().phase === 'run', 'past it, and she stays'); free('past it');
      T.start('pens', 3); need(until(() => s().phase === 'run', 60 * 12, tick(() => { put(0, -29.6); T.clear(); })), 'not the Jedi\'s story, and she won\'t come'); need(!R.called && !H().id, 'not the Jedi\'s story, and he knows her name');
    },
    // HIS NAME: called, or Vael does it. He is gone by the end of it either way
    joss(){
      for (const how of ['you', 'vael']){
        chapter('chains', 1, { ilsa: how === 'you' ? 'spared' : 'struck' }); const R = GAME.roll(); need(until(() => R.joss, 60), 'he isn\'t there'); const hold1 = tick(() => { const at = s() && s().at; if (at) put(at[0], at[1]); T.clear(); });
        need(until(() => R.joss.seen, 60 * 40, hold1), 'nobody sees him'); if (how === 'you'){ need(until(() => GAME.work().at === 'joss', 60 * 5, tick(() => { put(4.4, -13.4); })), 'no way to call him'); f(); need(until(() => R.st === 2, 60, tick()), 'called, and he sits there'); }
        else need(until(() => R.st === 2, 60 * 60, hold1), 'nobody calls him, and he sits there for ever'); need(until(() => R.st === 3, 60 * 30, hold1), 'he never gets there'); need(!R.joss, 'he is through the gate, and still here'); said(how === 'you' ? /You are Joss Tarrin/ : /I wrote that name down/, 'nobody said it'); said(/I was not scared/, 'he had nothing to say'); heard.length = 0;
      }
      T.start('chains', 1); step(60 * 3); need(!GAME.roll().joss, 'not the Jedi\'s story, and he is there');
    },
    // SOMEBODY OPENS HIM UP: Ilsa, or Kast if she is gone
    friend(){
      for (const [ilsa, who] of [['spared', ILSA], ['struck', KAST]]){
        hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ilsa }; const list = GAME.chapters(), pos = list.length - 1; G.checkpoint = { idx: list[pos].level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true });
        need(until(() => { const b = page(); if (b) b.click(); return shared.finale && shared.finale.fin && !G.cardUp && !G.cutscene; }, 3000), 'no Vexis'); const e = shared.finale, F = e.fin, W = GAME.friend();
        for (const p of [2, 3]){ e.hp = Math.min(e.hp, Math.ceil(e.maxHp * F.def.phaseAt[p - 2])); need(until(() => F.phase >= p && !F.sig, 1500, tick()), 'he never got to his ' + p); }
        let open = 0; need(until(() => { if (F.sig && F.sig.id === 'friend' && F.sig.open) open = 1; return open; }, 60 * 60, tick(() => { T.by(e, 7); })), 'nobody opens him up'); need(W.name === who, 'it was ' + W.name); need(mate(who), 'and nobody is there'); note(who.split(' ')[0].toLowerCase());
        need(until(() => !F.sig, 60 * 20, tick()), 'he stays open for ever'); G.mode = 'play';
      }
    },
    // ...and nobody does, if you killed them both
    nobody(){
      hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.story = { ilsa: 'struck', general: 'struck' }; heard.length = 0; const list = GAME.chapters(), pos = list.length - 1; G.checkpoint = { idx: list[pos].level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true });
      need(until(() => { const b = page(); if (b) b.click(); return shared.finale && shared.finale.fin && !G.cardUp && !G.cutscene; }, 3000), 'no Vexis'); const e = shared.finale, F = e.fin, W = GAME.friend();
      for (const p of [2, 3]){ e.hp = Math.min(e.hp, Math.ceil(e.maxHp * F.def.phaseAt[p - 2])); need(until(() => F.phase >= p && !F.sig, 1500, tick()), 'he never got to his ' + p); }
      let came = ''; until(() => { came ||= W.name; return came; }, 60 * 40, tick(() => { T.by(e, 7); })); need(!came && W.t > 20, 'somebody came: ' + came + ', after ' + W.t); said(/Nobody is coming/, 'he doesn\'t say so'); G.mode = 'play'; heard.length = 0;
    },
    // A YEAR LATER: in through the gate with her blade, and what comes of it by who is left. Both all the way to the last card
    dawn(){
      for (const [ilsa, vexis] of [['spared', 'vael'], ['struck', 'ended']]){
        end(ilsa, vexis); const A = D().A, S = GAME.dawn.data.scenes[ilsa]; need(shared.placeLayout === 'temple' || shared.pilgrimGate !== undefined || A, 'it is somewhere else'); need(!live().length && !G.spawnQueue.length, 'there is a fight on'); need(!shared.handsFull && !shared.endCam, 'the view was taken off you'); need(D().hilt, 'her blade isn\'t in your hand'); need(q('#homeplace'), 'nothing says when it is');
        const C = D().C, holds = (F) => { const h = F.target.saberHand, B = F.target.blade; return h.visible && B.blade.visible && h.parent === h.userData.held.by; }; need(holds(C.teacher), 'who teaches has their blade lit, and not in their hand'); need(C.kids.every(k => holds(k.F)), 'a youngling whose blade isn\'t in their hand');
        const names = D().C.folk.map(x => x.who); need(names.includes(ilsa === 'spared' ? ILSA : 'SERA QUILL') && names.includes(KAST), 'who is there: ' + names); const m = GAME.calmTarget(); need(m && Math.hypot(m.x - A.x, m.z - A.z) < 4, 'the marker is somewhere else');
        need(until(() => T.walk(A.x, A.z - 2.6, 6.4, 0.5), 60 * 30, tick()), 'no way to them'); need(until(() => GAME.work().at === 'dawn', 60, tick()), 'nothing to do there'); f(); need(until(() => H().id === 'dawn', 60, tick()), 'and nothing comes of it');
        const n = through('dawn', 'the class', (b) => { if (b && b.act === 'wait' && b.ask) need(0, 'x'); if (b && b.ask === 'two') need(!player.unlit, 'her blade isn\'t lit'); }); need(n === (ilsa === 'spared' ? 3 : 3), 'three things to do, and there were ' + n); lines(S.beats);
        if (ilsa === 'spared'){   // she has the class again, with you beside her: every one of you on the same move
          need(C.teacher.g.visible && !mate(ILSA), 'she isn\'t there, or there are two of her'); need(holds(C.teacher), 'her blade isn\'t in her hand');
          for (const t of [0.5, 1.4, 2.8]){ need(until(() => C.t < 0.3, 600, tick()) && until(() => C.t >= t, 600, tick()), 'the class has stopped'); const arm = (R) => R.armR.sh.rotation.x, a = arm(C.teacher.target.rig); need(Math.abs(arm(player.rig) - a) < 0.2, 'you aren\'t doing it with them at ' + t); need(C.kids.every(k => Math.abs(arm(k.F.target.rig) - a) < 0.3), 'one of the class is on another move at ' + t); }
        } else { need(!mate(ILSA), 'she is there'); need(!C.teacher.target.blade.blade.visible, 'Sera stands aside with a blade lit at her belt'); } need(until(() => q('#chapcard.open'), 60 * 10, tick()), 'the last card never came'); need(D().st === 4 && shared.endCam, 'the morning is gone from behind it'); need(/YEAR LATER/.test(q('#chapcard').textContent), 'it is another card'); step(60);
        G.mode = 'menu'; step(3); need(!D().st && !shared.endCam && !shared.handsFull && !G.calm && !q('#homeplace') && !mate(ILSA), 'left, and something of it is still going on'); G.mode = 'play'; heard.length = 0;
      }
    },
    // ...with Sera and Tarn dead too: nobody has the class. Pell shouts the count, and you are who they stop for
    dawnalone(){
      end('struck', 'ended', { sera: 'struck', tarn: 'struck' }); const C = D().C, A = D().A, S = GAME.dawn.data.scenes.struck; need(!C.teacher, 'somebody teaches them'); const names = C.folk.map(x => x.who); need(names.includes('PELL') && !names.includes('SERA QUILL') && !names.includes('TARN ODO'), 'who is there: ' + names);
      need(until(() => T.walk(A.x, A.z - 2.6, 6.4, 0.5), 60 * 30, tick()), 'no way to them'); said(/Nobody is saying stop/, 'nobody calls the count'); need(until(() => GAME.work().at === 'dawn', 60, tick()), 'nothing to do there'); f(); need(until(() => H().id === 'dawn', 60, tick()), 'and nothing comes of it');
      need(through('dawn', 'the class') === 3, 'not three things to do'); lines(S.beats); need(until(() => q('#chapcard.open'), 60 * 10, tick()), 'the last card never came'); G.mode = 'menu'; step(3); need(!D().st && !G.calm && !q('#homeplace'), 'left, and something of it is still going on'); G.mode = 'play'; heard.length = 0;
    },
    // ...with General Kast dead: the gate is kept by the Commander, or by Hinge
    dawngate(){
      for (const [sexton, who] of [['kept', 'COMMANDER SEXTON'], ['lost', 'HINGE']]){ end('spared', 'ended', { general: 'struck', sexton }); step(30, tick()); const names = D().C.folk.map(x => x.who); need(names.includes(who) && !names.includes(KAST), 'who is there: ' + names); said(/I post two guards/, 'the gate says nothing'); G.mode = 'menu'; step(3); G.mode = 'play'; heard.length = 0; }
    },
    // …and past all of it, or with nobody doing anything
    dawnpast(){
      end('spared', 'ended'); step(30, tick()); hold(true); need(until(() => D().st === 3, 100, tick()), 'F held on the way, and you still have to walk'); hold(false); step(20, tick()); past('dawn', 'the class'); need(D().st === 4, 'past it, and it is at ' + D().st); need(until(() => q('#chapcard.open'), 60 * 10), 'no card'); G.mode = 'menu'; step(3); G.mode = 'play';
      end('struck', 'vael'); need(!D().C.folk.some(x => x.who === VAEL), 'Vael took him away, and he is here'); D().t = 900; need(until(() => D().st === 3, 60, tick()), 'it waits for you for ever'); need(until(() => D().st === 4, 60 * 120, tick()), 'nobody does anything, and it never ends'); need(until(() => q('#chapcard.open'), 60 * 10), 'no card'); G.mode = 'menu'; step(3); G.mode = 'play';
    },
  };
  // the last chapter is won, and this is what the run remembers
  const end = (ilsa, vexis, more = {}) => { hold(false); G.mode = 'play'; chapter('exegol', 0, { ilsa, vexis, ledger: 'saved', ...more }); for (const e of [...enemies]) e.dead = true; G.spawnQueue.length = 0; shared.levelPhase = 'bossfight'; GAME.campaignWon(() => {}); need(until(() => D().st > 0, 60 * 6, tick()), 'it never began'); need(until(() => D().st === 2, 60 * 12, tick()), 'the morning never came'); };
  const away = (r) => { hold(false); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(20); return r; };
  window.play = async (k) => {
    heard.length = 0; T.notes.length = 0;
    try { await PLAYS[k](); } catch(e){ const m = M(); return away({ ok: false, say: e.message + '  ' + JSON.stringify({ i: m.i, o: m.o && m.o.kind, mode: G.mode, ph: shared.levelPhase, hand: [H().id, H().i], dawn: D().st, at: P().toArray().map(v => +v.toFixed(1)), heard: heard.slice(-3) }) }); }
    away();
    if (H().id || shared.endCam || shared.handsFull || player.kneel || player.touch || document.body.classList.contains('handsfull')) return { ok: false, say: 'something of it still has hold of him' };
    if (D().st || G.calm || GAME.roll().joss || GAME.steps().st !== 'off' || q('#homeplace')) return { ok: false, say: 'something of it is still going on' };
    if (allies().some(a => a.story)) return { ok: false, say: 'somebody followed you out of it' };
    return { ok: true, say: T.notes.filter(Boolean).join(', ') };
  };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const open = async () => { const p = await steppedPage(browser, 'jedi', errors); await p.setViewportSize({ width: 1280, height: 720 }); await p.evaluate(install); return p; };
const first = await open(), list = (await first.evaluate(() => Object.keys(PLAYS))).filter(k => !ONLY || ONLY.includes(k));
// two at once, no more: each has a browser page of its own
await Promise.all([first, list.length > 1 ? open() : null].map(async (p) => { const page = await p; if (!page) return;
  while (list.length){ const k = list.shift(), t0 = Date.now(), e0 = errors.length, r = await page.evaluate(k => play(k), k), wrong = errors.slice(e0).filter(e => !/staged by the test/.test(e)), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(9) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close(); }));
await browser.close();
console.log(failed || !ran ? '\nILSA SMOKE FAILED: ' + failed + ' of ' + ran : '\nher story plays through');
process.exit(failed || !ran ? 1 : 0);
