// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BATTALION GROWS (src/game/battalion-grows.js, src/data/battalion-grows.js, src/allies/kit.js), on the BUILT game stepped by hand:
//   pens     the east block opens on clones too: six walk out with nothing in their hands, two of them take rifles and are your squad,
//            four walk the children out and go aboard with them; the same from a retry of the hold, and nothing of it outside the story
//   jakku    the crate in the cruiser: said, opened on F, its banner up; and left alone it is open by the time you leave
//   front    Hoth in the Jedi's story: a stretch of the Doorkeepers, two of Kast's, two flags; in a lone battle there one look throughout
//   kit      what they wear: their old paint until Jakku, one colour after it, in the squad, in a scene and in every other mode; chosen, it changes
//   wall     the door with the names on it, who isn't there any more, and what the others say of it; Wick's tent
//   captain  what the ARC trooper of the same save did is in it: the voice on the channel, and the Captain sat with Wick once his story is over
//   channel  the Broadcast: Sexton on the open channel while the signal is held, and the lift door hearing Wick put his rifle down
//   orders   the trooper's wheel says a man can be picked by himself, and whose turn it is once one is
//   yard     the camp by the stair on Tython: who is there by how far the story is, what they say, and both colours changed there
// ONLY=pens,kit runs just those · SHOTS=dir takes pictures.   npm run build && npm run smoke:battalion-grows
import { writeFileSync } from 'fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared } = GAME, T = window.T, { P, M, live, step, until, put, hit, need, note } = T, R = () => GAME.battalionGrows.state(), names0 = 0;
  const i = () => M().i, o = () => M().o, q = (x) => document.querySelector(x), H = () => GAME.hand.state(), W = () => GAME.front.state(), names = () => GAME.squad.allies.map(a => a.def.name).sort().join();
  const heard = [], hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const tick = (each) => () => { hear(); const h = H(), b = h.id && h.P && h.P.beats[h.i]; T.prompt(b && !h.way && !h.led && b.ask && h.t < b.t1 ? b.ask : null, h.id); return each && each(); };
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const f = () => T.key('f', 'KeyF'), hold = (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open .go', '.mx.pre [data-go]']){ const b = q(p); if (b && b.offsetParent) return b; } return null; };
  // a chapter from its card, to objective n. done: which of Act II's two came first
  const chapter = (id, n = 0, first = 'lothal') => {
    hold(false); G.mode = 'play'; G.storyHero = null; G.actTwo = first; G.story = {}; const at = GAME.chapters().findIndex(c => c.id === id); need(at > 0, 'no chapter ' + id); GAME.startChapter(at);
    let calm = 0; need(until(() => { const b = page(); if (b) b.click(); calm = b || G.cardUp || G.cutscene || !M().o ? 0 : calm + 1; return calm > 30; }, 2400), id + ' never began');
    for (let k = 0; k < 8 && i() < n; k++){ const w = i(); need(until(() => !!o(), 900), w + ' never begins'); GAME.skipObjective(); need(until(() => i() !== w, 300), 'objective ' + w + ' can\'t be skipped'); step(6); } need(i() === n && until(() => !!o() && M().s, 900), 'never got to ' + n); step(20, tick()); heard.length = 0;
  };
  const said = (L, secs = 60) => { for (const [, say] of L){ const k = String(say).slice(0, 14); need(until(() => heard.some(h => h.startsWith(k)), 60 * secs, tick(() => { if (G.gt % 1 < 0.02) T.clear(); })), 'never said: ' + say + ' · heard: ' + heard.slice(-6).join(' / ')); } };
  const profile = (o) => { const p = GAME.battalionGrows.profile('jedi'); GAME.battalionGrows.profile('trooper').won = 0; Object.assign(p, { cleared: {}, won: 0, battalion: null }, o); };
  const shot = async (name, from, to, fov = 50) => { if (!window.SHOTS) return; const { gfx } = GAME, c = GAME.camera; if (from){ c.position.set(...from); c.lookAt(...to); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true); } let url; __drawn(() => { gfx.composer.render(); gfx.composer.render(); url = gfx.renderer.domElement.toDataURL('image/jpeg', 0.9); }); await snap(name, url); };

  window.PLAYS = {
    async pens(){
      for (const first of ['lothal', 'hoth']){
        chapter('lothal', 1, first); GAME.squad.clearSquad(); need(!R().block && !R().men, 'they are out already'); const c = M().s.cons[1]; put(c.x, c.z + 6); step(30);
        c.prog = 99; put(c.x, c.z + 1.4); need(until(() => R().block === 1, 120, tick()), 'the block opens and nobody comes'); step(150, tick()); T.clear();
        need(R().men.filter(m => m.F).length === 6, 'men out: ' + R().men.length); need(R().men.every(m => !m.F.g.userData.rifle || !m.F.g.userData.rifle.visible), 'one of them is armed');
        const [x, z] = [c.x, c.z]; await shot('pens-out-' + first, [x - 5, 2.4, z + 7.5], [x + 0.5, 1.2, z + 1], 46);
        need(until(() => R().block === 2, 60 * 50, tick()), 'none of them takes a rifle'); need(names().split(',').filter(n => n === 'TALLY' || n === 'LINTEL').length === 2, 'squad: ' + names()); need(R().men.filter(m => m.F).length === 4, 'and four are left');
        said(GAME.battalionGrows.B.lines[first]);
      }
      for (const q of M().s.cons) q.prog = 99; for (const q of M().s.cons){ put(q.x, q.z + 1.2); step(30); } need(until(() => i() === 2 && M().s && M().s.kids, 900, tick()), 'the children never run'); const men = R().men.filter(m => m.F); let hand = 0, worst = 0, went = 0;
      for (let n = 0; n < 60 * 110 && i() === 2; n++){ step(1, tick()); if (n % 30 === 0){ T.clear(); const L = GAME.battalionGrows.line(); if (L) put(L.kids[0].m.position.x + 2, L.kids[0].m.position.z + 1); }
        for (const m of men) if (m.F && m.k > 0.9){ hand++; } const L = GAME.battalionGrows.line(); for (const m of men) if (m.F && L && m.near){ const k = L.kids[GAME.battalionGrows.B.walk[m.i - 2]]; if (k) worst = Math.max(worst, Math.hypot(k.m.position.x - m.F.g.position.x, k.m.position.z - m.F.g.position.z)); }
        const w = men.find(m => m.F && m.k > 0.95), k = window.SHOTS && n === 60 * 12 && w && L && L.kids[GAME.battalionGrows.B.walk[w.i - 2]];
        if (k){ const a = w.F.g.position, b = k.m.position, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = k.m.rotation.y; await shot('pens-walk', [x + Math.sin(y + w.side * 1.1) * 3.0, 1.4, z + Math.cos(y + w.side * 1.1) * 3.0], [x, 1.0, z], 46); } }
      went = men.filter(m => !m.F).length; need(hand > 200, 'nobody holds a hand: ' + hand); need(went === 4, 'still here: ' + (4 - went)); need(worst < 1.6, 'one of them wanders off: ' + worst.toFixed(2)); note('hands ' + hand + ' frames, never more than ' + worst.toFixed(2) + ' m off');
      chapter('lothal', 2); step(120, tick()); need(R().block === 2 && R().men.filter(m => m.F).length === 4 && names().includes('TALLY'), 'from the hold: ' + R().block + ' ' + names());
      G.chapter = -1; need(T.start('pens', 1), 'the mission'); const c = M().s.cons[1]; put(c.x, c.z + 1.4); c.prog = 99; step(200); need(c.done && !R().block && !names().includes('TALLY'), 'they are in the lone mission too');
    },
    async jakku(){
      const C = GAME.battalionGrows.C; chapter('jakku', 0); need(!R().crate, 'it is there already'); step(3); const c = M().s.cons[2]; c.prog = 99; put(c.x, c.z + 1.4); need(until(() => c.done, 60), 'the core'); need(until(() => R().crate === 1, 900, tick(() => T.clear())), 'nobody sees it'); said(C.seen);
      const [x, z] = R().at, b = R().box; await shot('jakku-shut', [x + 3, 2, z + 4.5], [x, 0.7, z], 46); put(x, z + 1.6); step(20, tick()); need(GAME.work().at, 'no prompt on it'); f(); need(until(() => R().crate === 2, 60, tick()), 'F does nothing'); step(120, tick()); need(b.k === 1 && b.flag && !b.mk, 'it isn\'t open'); await shot('jakku-open', [x + 2.4, 3.0, z + 3.4], [x + 0.6, 1.5, z - 0.3], 62);
      said(C.open);
      chapter('jakku', 0); M().s.cons.forEach(q => { q.done = false; }); GAME.skipObjective(); need(until(() => i() === 1 && M().s, 600), 'the crawler'); need(until(() => R().crate === 2, 60 * 90, tick(() => T.clear())), 'left shut, it stays shut'); const n = GAME.solids.length; need(T.start('strike', 0), 'the next mission'); step(10); need(!R().box, 'the crate came along');
    },
    async front(){
      const W = () => GAME.front.state(), kinds = () => W().looks.map(l => l.flag[2]).join(), at = (id) => { for (const k of [0, 1, 2, 3]){ if (W() && W().on) return; const was = i(); GAME.skipObjective(); until(() => i() !== was && M().s, 600); step(20); } need(W() && W().on, id + ': no line'); };
      for (const hero of ['jedi', 'trooper']){
        G.hero = hero; GAME.setHero(hero); profile({}); chapter('hoth', 0); at(hero); step(200, tick()); need(W().map === 'icefront' && kinds() === 'door,legion,' + 'legion' || hero === 'trooper' && kinds().startsWith('door,'), hero + ': whose they are: ' + kinds());
        const mine = W().men.filter(m => m.side === 0); need(mine.some(m => m.cr === 2) && mine.some(m => m.cr === 0) && mine.every(m => (m.cr === 2) === (m.sec === 0)), hero + ': the men are mixed up'); need(W().looks[0].t.door && !W().looks[1].t.door, hero + ': the line on the wrong helmets');
        const all = W().crowd.filter(Boolean).length; need(all === 3, 'crowds: ' + all); await shot('hoth-' + hero, [-22, 5.5, 45], [-14, 1.5, 24], 52);
      }
      G.hero = 'jedi'; GAME.setHero('jedi'); G.chapter = -1; G.actTwo = null; need(T.start(M().def.id, 0), 'the lone battle'); at('alone'); step(60); need(W().looks.every(l => l === W().look) && W().crowd.filter(Boolean).length === 2, 'the lone battle is split too: ' + kinds());
    },
    async kit(){
      const kitOf = () => GAME.battalionGrows.kit(), box = () => { GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(20); };
      profile({}); G.chapter = -1; box(); need(!kitOf(), 'before Jakku they match'); profile({ cleared: { jakku: 1, lothal: 1, 'trial-knight': 1 }, battalion: { first: 'hoth' } }); need(kitOf().join() === '0,0', 'after it they don\'t'); need(GAME.battalionGrows.roll().men === 12 + 60 + 18, 'men: ' + GAME.battalionGrows.roll().men);
      GAME.battalionGrows.choose('paint'); GAME.battalionGrows.choose('line'); need(kitOf().join() === '1,1', 'chosen: ' + kitOf()); const D = GAME.afterYou.D.SQUAD || null; note('');
      chapter('after-you', 1); need(!kitOf(), 'in the story they match before Jakku'); need(GAME.squad.allies.filter(a => a.t.door).every(a => a.t.door === true), 'and on them'); chapter('chains', 0); need(kitOf().join() === '1,1', 'after it, in the story, they don\'t');
      for (let n = 0; n < 7; n++) GAME.battalionGrows.choose('paint'); need(kitOf()[0] === 0, 'it doesn\'t come round');
    },
    async yard(){
      const Y = () => GAME.zone.valleyNow().yard, [fx, fz] = GAME.battalionGrows.camp.fire, view = (n, a, b, fov) => shot(n, [fx + a[0], a[1], fz + a[2]], [fx + b[0], b[1], fz + b[2]], fov), go = (o) => { profile(o); G.chapter = -1; G.actTwo = null; GAME.zone.startZone('tython'); G.mode = 'play'; step(10); }, prompt = () => { const e = q('#zoneqp'); return e && e.classList.contains('on') ? e.textContent : ''; };
      go({}); need(!Y().on, 'it is there before they are');
      const STAGES = [['one', { 'after-you': 1 }, 12, 4, false], ['two', { 'after-you': 1, hoth: 1, 'trial-knight': 1 }, 72, 5, false, 'hoth'], ['all', { 'after-you': 1, lothal: 1, hoth: 1, 'trial-knight': 1, jakku: 1 }, 102 - 12, 6, true, 'hoth']];
      for (const [name, cleared, men, who, kit, first] of STAGES){
        go({ cleared, battalion: first ? { first } : null }); need(Y().on && Y().men === men, name + ': ' + Y().men + ' men'); need(Y().people.length === who && Y().kit === kit && Y().flag === kit && Y().pots === (kit ? 2 : 0), name + ': ' + JSON.stringify(Y()));
        put(fx, fz + 4.5); step(60, tick()); need(Y().people.every(p => p.up), name + ': somebody is missing'); need(!live().length, 'foes in the camp'); if (window.SHOTS) for (const e of document.querySelectorAll('canvas')) e.style.visibility = 'visible'; await view('yard-' + name, [-11, 5.2, -13], [3, 1.2, 2], 58); if (kit) await view('yard-close', [-1.5, 2.4, -2.4], [3, 1.6, 1], 66);
        for (const p of Y().people){ put(p.x + 0.9, p.z - 0.9); step(6, tick()); const w = prompt(); need(w.includes('TALK'), name + ': ' + p.who + ' has no prompt: ' + w); heard.length = 0; f(); need(until(() => heard.length, 200, tick()), p.who + ' says nothing'); GAME.clearComms(); }
      }
      const kitOf = () => GAME.battalionGrows.kit().join(), [px, pz] = GAME.battalionGrows.camp.pots[0], [lx, lz] = GAME.battalionGrows.camp.pots[1];
      put(px, pz - 1.2); step(6); need(/COLOUR/.test(prompt()), 'no paint: ' + prompt()); f(); step(6); need(kitOf() === '1,0', 'paint: ' + kitOf()); put(lx, lz - 1.2); step(6); need(/LINE/.test(prompt()), 'no line: ' + prompt()); f(); step(60, tick()); need(kitOf() === '1,1', 'line: ' + kitOf()); await view('yard-blue', [-1.5, 2.4, -8], [3, 1.6, 0], 60);
      put(fx, fz + 3); step(3); need(Math.hypot(P().x - fx, P().z - fz) > 0.5, 'you stand in the fire');
    },
    async captain(){
      const Y = () => GAME.zone.valleyNow().yard, tro = GAME.battalionGrows.profile('trooper'), was = { won: tro.won, tales: tro.tales }, ALL = { 'after-you': 1, lothal: 1, hoth: 1, 'trial-knight': 1, jakku: 1 };
      const go = (o, t = {}) => { profile(o); Object.assign(tro, { won: 0, tales: { trooper: { did: {}, picks: {}, got: {} } } }, t); G.chapter = -1; G.actTwo = null; GAME.zone.startZone('tython'); G.mode = 'play'; step(10); }, prompt = () => { const e = q('#zoneqp'); return e && e.classList.contains('on') ? e.textContent : ''; }, who = () => Y().people.map(p => p.who).join(), talk = (w) => { const p = Y().people.find(p => p.who.includes(w)); need(p, w + ' is not there: ' + who()); put(p.x - 0.9, p.z + 0.9); step(6, tick()); GAME.clearComms(); step(6, tick()); heard.length = 0; f(); step(60 * 4, tick()); return heard.join(' / '); };
      try { go({ cleared: ALL }); need(!/CAPTAIN/.test(who()), 'he is there before his own story is over'); need(!GAME.battalionGrows.roll().heard, 'they heard a warning nobody gave');
      go({ cleared: ALL }, { won: 1, tales: { trooper: { did: {}, picks: { halcyon: 'warned' }, got: {} } } }); need(GAME.battalionGrows.roll().heard && GAME.battalionGrows.roll().captain, 'it doesn\'t know: ' + JSON.stringify(GAME.battalionGrows.roll())); heard.length = 0;
      const p = Y().people.find(p => /CAPTAIN/.test(p.who)); put(p.x + 0.9, p.z - 0.9); step(6, tick()); need(/WICK/.test(prompt()), 'the nearer of the two: ' + prompt()); f(); need(until(() => heard.some(h => /That is all there is to it|Tonight we will/.test(h)), 60 * 40, tick()), 'the two of them never say it: ' + heard.join(' / ')); if (window.SHOTS) for (const e of document.querySelectorAll('canvas')) e.style.visibility = 'visible'; await shot('captain', [p.x + 3.4, 2.1, p.z + 2.9], [p.x - 0.3, 1.35, p.z + 0.1], 48);
      need(/say no once/.test(talk('CAPTAIN')), 'and afterwards: ' + heard.join(' / ')); let rec = ''; for (let n = 0; n < 6 && !/on a list/.test(rec); n++) rec = talk('SEXTON'); need(/on a list/.test(rec), 'the Commander never says what he heard: ' + rec);
      go({ cleared: { ...ALL, 'open-door': 1 }, battalion: { first: 'hoth', wall: ['LATCH', 'INDEX', 'WICK'], gone: { wick: true } } }, { won: 1 }); need(/too late for him/.test(talk('CAPTAIN')), 'with Wick gone: ' + heard.join(' / ')); } finally { Object.assign(tro, was); }
    },
    async channel(){
      G.hero = 'trooper'; GAME.setHero('trooper'); G.chapter = -1; const O = GAME.MISSIONS.broadcast.objectives, n = O.findIndex(o => o.kind === 'hold'); need(T.start('broadcast', n), 'the broadcast'); const [x, z] = M().o.at; heard.length = 0; let k = 0;
      need(until(() => heard.some(h => /thirty-one men/.test(h)), 60 * 60, tick(() => { put(x, z); if (++k % 60 === 0) T.clear(); })), 'nobody on the channel: ' + heard.join(' / ')); G.hero = 'jedi'; GAME.setHero('jedi');
    },
    orders(){
      G.hero = 'trooper'; GAME.setHero('trooper'); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(20); GAME.squad.spawnSquad(3); step(30); const key = (on, k, code) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code, bubbles: true }));
      key(true, 'h', 'KeyH'); step(40); need(GAME.squad.wheelOpen(), 'no wheel'); const h = () => q('.sw-h').textContent, a = h(); need(/PRESS HIS NUMBER/.test(a), 'it says ' + a); key(true, '2', 'Digit2'); key(false, '2', 'Digit2'); step(6); const name = GAME.squad.allies[1].name; need(h().includes('ONLY ' + name) && q('.sw-t').textContent, 'picked: ' + h()); key(false, 'h', 'KeyH'); step(6); need(!GAME.squad.wheelOpen(), 'it stays open'); G.hero = 'jedi'; GAME.setHero('jedi'); note(name);
    },
    async wall(){
      const Y = () => GAME.zone.valleyNow().yard, C = GAME.battalionGrows.camp, [wx, wz] = C.wall.at, a = C.wall.yaw, ALL = { 'after-you': 1, lothal: 1, hoth: 1, 'trial-knight': 1, jakku: 1 }, go = (o) => { profile(o); G.chapter = -1; G.actTwo = null; GAME.zone.startZone('tython'); G.mode = 'play'; step(10); }, prompt = () => { const e = q('#zoneqp'); return e && e.classList.contains('on') ? e.textContent : ''; };
      const look = async (n) => { if (window.SHOTS) for (const e of document.querySelectorAll('canvas')) e.style.visibility = 'visible'; await shot(n, [wx + Math.sin(a) * 3.6 + 1, 1.9, wz + Math.cos(a) * 3.6 + 1.4], [wx, 1.35, wz], 52); const [, tx, tz, ty] = C.tents[C.shut]; await shot(n + '-tent', [tx - Math.sin(ty) * 5 + 1.6, 2, tz - Math.cos(ty) * 5], [tx, 0.9, tz], 50); };
      const read = () => { put(wx + Math.sin(a) * 1.5, wz + Math.cos(a) * 1.5); step(6, tick()); need(/READ/.test(prompt()), 'nothing to read: ' + prompt()); f(); step(20, tick()); };
      go({ cleared: { 'after-you': 1 } }); need(Y().wall.join() === 'LATCH,INDEX', 'the first two: ' + Y().wall); put(wx + 4, wz); step(60, tick()); read(); await look('wall-first');
      const lost = ['BRACKET', 'LINTEL', 'PIN'], names = ['LATCH', 'INDEX', ...lost, 'NEEDLE', 'SEXTON']; go({ cleared: { ...ALL, 'open-door': 1 }, battalion: { first: 'hoth', wall: names, gone: { sexton: true, needle: true, wick: false, hollis: false } } });
      need(Y().men === 90 - 5, Y().men + ' men'); put(wx + 4, wz); step(90, tick()); const who = Y().people.map(p => p.who).join(); need(!/SEXTON|NEEDLE/.test(who) && /WICK/.test(who) && /HINGE/.test(who), 'who is there: ' + who); read(); await look('wall-later');
      for (const [w, re] of [['HINGE', /whole company/], ['WICK', /Tally how/]]){ const p = Y().people.find(p => p.who.includes(w)); GAME.clearComms(); step(30, tick()); put(p.x + 0.9, p.z - 0.9); step(6, tick()); heard.length = 0; f(); need(until(() => heard.some(h => re.test(h)), 200, tick()), w + ' says ' + heard.join('/')); }
    },
  };
  window.play = async (k) => {
    heard.length = 0; T.notes.length = 0; T.tough = true;
    try { await PLAYS[k](); } catch(e){ const m = M(); hold(false); return { ok: false, say: e.message + '  ' + JSON.stringify({ i: m.i, mode: G.mode, ph: shared.levelPhase, hand: [H().id, H().i], at: P().toArray().map(v => +v.toFixed(1)) }) + (/is not|undefined|null/.test(e.message) ? e.stack : '') }; }
    return { ok: true, say: T.notes.filter(Boolean).join(', ') };
  };
};
const SHOTS = process.env.SHOTS, ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const open = async () => { const p = await steppedPage(browser, 'jedi', errors, SHOTS ? (p) => p.addInitScript(() => { window.SHOTS = 1; localStorage.setItem('jpt_quality', 'high'); }) : null); if (SHOTS) await p.exposeFunction('snap', (n, url) => writeFileSync(SHOTS + '/' + n + '.jpg', Buffer.from(url.split(',')[1], 'base64'))); await p.setViewportSize({ width: 1280, height: 720 }); await p.evaluate(install); return p; };
const first = await open(), list = (await first.evaluate(() => Object.keys(PLAYS))).filter(k => !ONLY || ONLY.includes(k));
await Promise.all([first, list.length > 1 && !SHOTS ? open() : null].map(async (p) => { const page = await p; if (!page) return;
  while (list.length){ const k = list.shift(), t0 = Date.now(), e0 = errors.length, r = await page.evaluate(k => play(k), k), wrong = errors.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(9) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close(); }));
await browser.close();
console.log(failed || !ran ? '\nBATTALION GROWS SMOKE FAILED: ' + failed + ' of ' + ran : '\nthey are one battalion'); process.exit(failed || !ran ? 1 : 0);
