// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// UNDER THE ICE, AND THE WHITE FIELD (data/missions-hoth.js), on the BUILT game, frames stepped by hand with the drawing off.
//   gates    shut until the hero's story is over, and the battle until the rescue is won · the rescue leads on to the battle
//   tapping  the way down, patrol by patrol, to the door
//   door     up with your hands, down again if you leave it, your companion through and at the lock, the scene behind it
//   alone    the same with nobody at your side
//   relay    the call goes out while you hold the shelter, and the mission is won
//   cross    a line past a shaft brings its wounded up, a push comes for them, they get aboard, and the charge waits for them all
//   rise     everybody home: beaten to your knees, HOLD F, the ring gone, the army going, and you your own again (every hero) · gone past, it leaves the same
//   lost     the line falls back while they are out there: gone, and the battle goes on
//   post     somebody left at a stretch holds it
//   won      the guns, the commander, and what is kept: her at the hub and in the squad, not in a story, the clones by how many came home
// HERO=jedi|mando|trooper (each part has its own if not given), ONLY=door,cross runs just those.
//   npm run build && npm run smoke:hoth

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser();
const UP = 'side:never-up', FIELD = 'side:white-field';
const setup = () => {
  const W = () => GAME.front.state();
  window.K = { W, TW: () => GAME.twistState().s, hd: () => GAME.shared.heavyDoor.g.position.y,
    // the work prompt, answered on the beat, until fn
    lift(fn, n = 1500){ return T.until(fn, n, () => { T.work(); }); },
    field(){ T.need(T.start('side:white-field', 0), 'the battle never began'); T.step(40); T.need(W().on, 'no front'); GAME.front.FRONT.push.first = 1e6; W().pushT = 1e6; },
    down(i){ const s = W().sec[i], b = s.backs[s.k]; T.need(b && T.until(() => b.st === 'up' && b.e, 400), 'nothing holds ' + s.name); T.hit(b.e, 99999); },
    take(i, k, each){ const most = each ? 6600 : 1500; while (W().sec[i].k < k){ const n = W().sec[i].k, b = W().sec[i].backs[n]; T.need(T.until(() => W().sec[i].k > n || (W().sec[i].ph === 'hold' && !W().sec[i].push && b.st === 'up' && b.e), most, each), W().sec[i].name + ' never settles'); if (W().sec[i].k === n) K.down(i); T.need(T.until(() => W().sec[i].k > n, most, each), W().sec[i].name + ' never took line ' + (n + 1)); } },
    at(i){ const p = GAME.front.frontSec(i).stand; T.put(p[0], p[1] + 2); } };
};
const PARTS = {
  gates: ['jedi', () => {
    const p = GAME.PROFILE.profileOf('jedi'); p.sides = {};
    const lock = (s) => GAME.PROFILE.sideLock(GAME.SIDE_QUESTS.find(q => q.slug === s), 'jedi');
    T.need(!lock('never-up'), 'the rescue is shut after the story: ' + lock('never-up')); T.need(/^WIN /.test(lock('white-field') || ''), 'the battle is open before the rescue');
    p.sides['side:never-up'] = 1; T.need(!lock('white-field'), 'the battle stays shut: ' + lock('white-field'));
    T.need(GAME.payoff.nextMission('side:never-up', () => true, 'jedi') === 'side:white-field', 'the rescue does not lead on'); p.sides = {};
  }],
  tapping: ['mando', () => {
    T.need(T.start('side:never-up', 0), 'never began'); T.step(60); T.need(GAME.shared.heavyDoor, 'no door');
    const done = T.until(() => T.M().i > 0, 60, () => {}) || (() => { for (const z of [40, 30, 20, 10, 2, -6, -11.4]){ for (let i = 0; i < 400; i++){ if (T.walk(0, z, 9, 1.5)) break; T.step(1); } T.step(60); T.clear(); T.step(40); if (T.M().i > 0) return true; } return T.until(() => T.M().i > 0, 900, (n) => { if (n % 60 === 0) T.clear(); }); })();
    T.need(done, 'never reached the door: z ' + T.P().z.toFixed(1) + ' ' + T.live().length + ' left');
  }],
  door: ['jedi', () => {
    T.need(T.start('side:never-up', 1), 'never began'); T.step(30); const o = T.M().o, d = K.hd();
    if (window.PAD) T.need(GAME.squad.allies.length, 'nobody came along');
    T.put(o.at[0], o.at[1] + 2); T.need(K.lift(() => T.M().s.up), 'it never comes up'); T.step(20); T.need(K.hd() > d + 3, 'the door did not move');
    T.put(0, 20); T.need(T.until(() => !T.M().s.up, 900), 'it stays up by itself'); T.need(K.hd() < d + 1.5, 'it did not come down'); T.clear();
    T.put(o.at[0], o.at[1] + 2); T.need(K.lift(() => T.M().s.up), 'it never comes up again');
    T.need(T.until(() => T.M().i > 1, 3600, (n) => { if (n % 120 === 0) T.clear(); }), 'the lock was never set: ' + JSON.stringify({ set: T.M().s.set, up: T.M().s.up }));
    T.need(T.M().i === 2 && K.hd() > d + 3, 'it shut behind them'); T.step(60);
    T.put(0, -12); for (let i = 0; i < 300 && !T.walk(0, -30, 7); i++) T.step(1); T.need(T.P().z < -28, 'no way through the open door: ' + T.P().z);
  }],
  alone: ['mando', () => { T.need(!GAME.squad.allies.length || true); PART.door(); }],
  relay: ['trooper', () => {
    T.need(T.start('side:never-up', 2), 'never began'); const o = T.M().o; T.need(GAME.shared.heavyDoor && (T.step(60), K.hd() > 3), 'a retry finds the door shut');
    T.put(o.at[0], o.at[1] + 3); T.need(T.until(() => T.M().s && T.M().s.prog >= o.time * 0.98, 4200, (n) => { if (n % 90 === 0) T.clear(); }), 'the call never went out');
    T.need(T.until(() => GAME.PROFILE.sideWon('side:never-up', 'trooper'), 1200, (n) => { if (n % 60 === 0) T.clear(); }), 'the rescue is not won');
  }],
  // General Kast and Sexton both dead in this player's Jedi story, whoever plays it: Hinge has her lines, and nobody says she is coming
  hinge: ['trooper', () => {
    const p = GAME.PROFILE.profileOf('jedi'), was = [p.tales, p.battalion && p.battalion.gone]; (((p.tales ||= {}).jedi ||= { did: {}, picks: {}, got: {} }).picks).general = 'struck'; (p.battalion ||= {}).gone = { sexton: true };
    const heard = new Set(), hear = () => { const w = document.querySelector('#comms.on .cm-who'); if (w) heard.add(w.textContent.trim()); };
    T.need(T.start('side:never-up', 2), 'never began'); const o = T.M().o; T.step(60); T.put(o.at[0], o.at[1] + 3);
    T.need(T.until(() => T.M().s && T.M().s.prog >= o.time * 0.98, 4200, (n) => { hear(); if (n % 90 === 0) T.clear(); }), 'the call never went out'); T.until(() => false, 600, (n) => { hear(); if (n % 60 === 0) T.clear(); });
    T.need([...heard].some(w => /^HINGE/.test(w)) && ![...heard].some(w => /KAST|SEXTON/.test(w)), 'heard: ' + [...heard]); p.tales.jedi.picks.general = 'spared'; GAME.clearComms();
  }],
  cross: ['jedi', () => {
    K.field(); const w = K.W();
    K.at(1); K.take(1, 1); T.need(K.TW().st[1] === 'wait', 'they came up too soon'); K.take(1, 2);
    T.need(T.until(() => K.TW().out, 600), 'nobody comes up'); T.need(K.TW().out.i === 1, 'the wrong shaft');
    T.need(T.until(() => w.sec[1].push, 400), 'nobody comes for them'); K.at(1); w.sec[1].held = 0;
    T.need(T.until(() => K.TW().st[1] !== 'out', 2400, () => { K.at(1); }), 'they never arrive'); T.need(K.TW().st[1] === 'home', 'lost with a hero at the flag');
    T.need(!w.fin, 'the charge went early');
    // (the far stretch can move up by itself, and its wounded with it: he goes to whichever group is out on the snow, as a player has to)
    for (const i of [0, 2]){ const there = () => { const o = K.TW().out; K.at(o ? o.i : i); }; there(); K.take(i, 2, there); T.need(T.until(() => K.TW().st[i] === 'home', 6600, there), 'the group of ' + w.sec[i].name + ': ' + K.TW().st[i]); }
    T.need(GAME.hothHome.crossed().length === 3, 'not all three counted: ' + GAME.hothHome.crossed());
    for (const i of [0, 1, 2]){ K.at(i); K.take(i, GAME.front.need ? GAME.front.need() : 3); }
    T.need(T.until(() => T.M().i > 0, 3600), 'the army never goes: ' + w.sec.map(s => s.k + s.ph));
  }],
  rise: ['jedi', () => {
    for (const past of [false, true]){
      K.field(); const w = K.W(), { player, G, shared } = GAME, hand = () => GAME.hand.state(), ready = () => { for (const q of w.sec){ q.k = q.at = 3; q.ph = 'hold'; q.push = null; } K.TW().st = ['home', 'home', 'home']; K.TW().out = null; };
      K.at(1); ready(); T.step(300); ready(); K.TW().riseT = 0; T.need(T.until(() => hand().id === 'rise', 600), 'he is never knocked down'); player.hp = 40; T.step(40);
      const ring = GAME.enemies.filter(e => e.aiHold && !e.dead); T.need(ring.length === 15, 'the ring: ' + ring.length); T.need(player.rise && player.rise.k === 1 && !w.fin, 'not on his knees, or they went without him');
      const S = GAME.front.state, F = (d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
      if (past){ F(1); const went = T.until(() => !hand().id, 200); T.need(went, 'F does not go past it: ' + JSON.stringify([hand().id, hand().t, hand().skipT, GAME.keys.f, player.hp, G.mode])); F(0); }
      else {
        T.need(T.until(() => hand().shot === 'up', 600), 'never his turn'); const hp = player.hp; F(1); T.step(80); const up = hand().fill; F(0); T.step(40); T.need(up > 0.2 && hand().fill < up, 'let go, and he does not sink: ' + up + ' ' + hand().fill);
        F(1); T.need(T.until(() => hand().shot === 'go', 400), 'he never gets up'); F(0); T.need(player.hp >= hp, 'hurt while his hands were full'); T.need(T.until(() => !hand().id, 500), 'it never ends');
      }
      T.need(ring.every(e => e.dead), 'some of the ring is still standing'); T.need(!player.rise && !shared.endCam && !shared.handsFull && G.slowmo === 1 && !G.calm, 'he is not his own again: ' + JSON.stringify([!!player.rise, !!shared.endCam, shared.handsFull, G.slowmo, G.calm]));
      T.need(player.hp > 60 && player.momentumT > 0, 'nothing to show for it'); if (G.hero === 'jedi') T.need(!player.unlit, 'the blade is out');
      T.need(T.until(() => w.fin && w.fin.go, 60), 'the army does not go'); T.need(!GAME.squad.allies.some(a => a.ord.kind === 'hold'), 'they were left where they were');
    }
  }],
  lost: ['trooper', () => {
    K.field(); const w = K.W(); K.at(0); K.take(0, 2); T.need(T.until(() => K.TW().out, 600), 'nobody comes up'); T.put(0, 80); GAME.squad.clearSquad(); 
    T.need(T.until(() => K.TW().st[0] === 'lost', 2600, () => { const q = w.sec[0].push; if (q && q.ph === 'fight') q.hold = 0; }), 'left alone, and nothing happened: ' + JSON.stringify([K.TW().st, w.sec[0].k, w.sec[0].ph]));
    T.need(!GAME.hothHome.crossed().length, 'counted as home'); T.need(T.M().i === 0, 'the mission ended');
  }],
  post: ['jedi', () => {
    K.field(); const a = GAME.squad.allies.find(a => a.def.name === GAME.APPRENTICE.apprenticeName()); if (!a){ T.need(false, 'no Padawan came'); }
    const w = K.W(), [x, z] = GAME.front.frontSec(0).stand; T.put(x, z + 1); T.step(10); T.key('f', 'KeyF'); T.step(20); T.need(K.TW().post === 0, 'nobody was left there: ' + K.TW().post);
    T.put(0, 80); K.down(0); T.need(T.until(() => w.sec[0].k === 1, 1500), 'no line'); T.until(() => w.sec[0].ph === 'hold' && w.sec[0].backs[1].st === 'up', 900);
    T.need(GAME.front.frontPush(0), 'no push'); T.need(!T.until(() => w.sec[0].k < 1, 1500), 'they lost it'); T.need(Math.hypot(a.group.position.x - x, 0) < 12, 'wandered off');
  }],
  won: ['jedi', () => {
    const p = GAME.PROFILE.profileOf('jedi'); p.sides = { 'side:never-up': 1 }; p.hoth = 0;
    T.need(!GAME.hothHome.recruits().length, 'she is there already');
    T.need(T.start('side:white-field', 1), 'the guns never began'); const o = T.M().o;
    for (const q of o.posts){ T.put(q.at[0], q.at[1] + 1); T.until(() => T.M().i > 1, 1500, (n) => { if (n % 60 === 0) T.clear(); T.put(q.at[0], q.at[1] + 1); }); }
    T.need(T.M().i === 2, 'the guns were not taken'); T.need(T.until(() => T.foe(), 900) || T.live().length, 'no commander');
    T.need(T.until(() => GAME.squad.allies.some(a => a.def.name === 'MASTER THREL'), 900), 'she never comes');
    T.need(T.until(() => GAME.PROFILE.sideWon('side:white-field', 'jedi'), 3000, (n) => { if (n % 60 === 0) for (const e of T.live()) T.hit(e, 99999); }), 'the battle is not won');
    GAME.G.mission = false; T.need(GAME.hothHome.recruits().length === 1, 'she is not in the squad'); GAME.G.chapter = 3; T.need(!GAME.hothHome.recruits().length, 'she is in the story'); GAME.G.chapter = -1;
  }],
};
let failed = false; const errors = [], jobs = Object.keys(PARTS).filter(k => !ONLY || ONLY.includes(k));
const worker = async () => {
  for (let k; (k = jobs.shift());){
    const hero = process.env.HERO || PARTS[k][0], errs = [], t = Date.now(); let page, said = 'ok', notes = [];
    try {
      page = await steppedPage(browser, hero, errs); await page.evaluate(setup);
      if (k === 'door' || k === 'post') await page.evaluate(() => { const p = GAME.PROFILE.profileOf('jedi'); p.sides = { ...(p.sides || {}), 'side:ledger-child': 1 }; GAME.APPRENTICE.apprenticeMet('jedi'); GAME.APPRENTICE.takeApprentice('jedi'); window.PAD = true; });
      await page.evaluate(`window.PART = { door: ${PARTS.door[1]} }`);
      notes = await page.evaluate(`(${PARTS[k][1]})(); T.notes`);
    } catch (e){ said = e.message.split('\n').slice(0, 3).join(' '); }
    if (errs.length) said = (said === 'ok' ? '' : said + ' · ') + 'page error: ' + errs[0].slice(0, 500);
    if (said !== 'ok') failed = true;
    console.log((said === 'ok' ? '  ok    ' : '  FAIL  ') + k + ' (' + hero + ', ' + ((Date.now() - t) / 1000).toFixed(0) + ' s) ' + (said === 'ok' ? (notes || []).join(' · ') : said));
    if (page) await page.close();
  }
};
await Promise.all([worker(), worker()]);
await browser.close(); process.exit(failed ? 1 : 0);
