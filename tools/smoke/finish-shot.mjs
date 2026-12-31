// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KILL CAM IS THERE FOR THE BLOW (src/engine/killcam.js killAhead), on the BUILT game stepped by hand: every saber form's finisher,
// the darksaber's, both takedowns, DEAD EYE and COORDINATED FIRE have their shot up before the foe is dead, and never a second one
// after it. A plain last kill by hand gets none at all. One a foe lives through, or that the hero drops, gives the view straight back.
// And a foe who is beaten goes down on the blow, whoever is looking at him: he never stands there dead (`gives`: frames on the screen,
// slow motion and all, from the blow till his knees or his back go).
//   HERO=jedi, mando or trooper runs just that one · npm run build && npm run smoke:finish-shot
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const browser = await launchSimBrowser(), errors = [];
let failed = false;
const setup = () => {
  const { G, squad, enemies, player } = GAME, V = (x, z) => T.P().clone().set(x, 0, z);
  window.K = {
    room(){ GAME.startSandbox(); G.mode = 'play'; T.step(30); T.clear(); T.step(700); G.spawnQueue.length = 0; if (G.hero !== 'trooper') squad.clearSquad(); T.put(0, 6); G.yaw = Math.PI; G.pitch = 0; T.step(60); },
    foe(kind, x, z, state = 'stagger'){ GAME.spawnEnemy(kind, V(x, z), {}); const e = enemies.at(-1); T.until(() => e.state !== 'spawn', 200); e.group.position.set(x, 0, z); T.put(0, 6); G.yaw = Math.PI; if (state){ e.state = state; e.st = 2; } return e; },
    // nothing standing between the two of them (whatever the practice floor has there today)
    lane(){ const L = GAME.solids; for (let i = L.length - 1; i >= 0; i--) if (Math.abs(L[i].x) < 3 && L[i].z > -4 && L[i].z < 8) L.splice(i, 1); },
    // from the press on: how many frames the shot was up before the blow that killed, and how many times the view cut to one
    watch(e, n = 150){
      const on = () => GAME.killcam.KC.w > 0; let was = on(), lead = 0, cuts = was ? 1 : 0, died = null, back = null, gives = null, at = null;
      T.step(n, (i) => { const k = on(); if (k && !was) cuts++; if (!k && was) back = i; was = k; if (e.dead && died === null){ died = i; at = e.group.position.clone(); } if (died !== null && gives === null && K.giving(e, at)) gives = i - died; if (k && died === null) lead++; });
      return { lead, cuts, died, back, gives, on: was };
    },
    // (a limp body, enemies/ragdoll.js, says it by its own joints: its hips a hand's breadth lower than they stood, or its trunk leaning)
    limp: e => { const S = e.rag; if (!S) return false; const h = S.p[0], c = S.p[1]; S.stood ??= h.y; return S.stood - h.y > 0.12 * S.s || Math.hypot(c.x - h.x, c.z - h.z) > 0.34 * (c.y - h.y); },
    giving: (e, at) => K.limp(e) || Math.max(Math.abs(e.group.rotation.x), Math.abs(e.group.rotation.z)) > 0.35 || (e.kneel || 0) > 0.4 || e.group.position.distanceTo(at) > 0.5,
    // (shot down he gives after 27 to 41 frames, by how long his legs hold: 134 kills timed)
    // a last kill that was no finishing move: he turns away and about, and the view never cuts to him after it
    late(name, x, z, kind = 'grunt'){ K.room(); const e = K.foe(kind, x, z, null); GAME.aura.clear(); e.hp = 1; T.hit(e, 50); T.step(1); T.need(e.dead, name + ': not killed'); const n = GAME.killcam.KC.w > 0 ? 1 : 0, at = e.group.position.clone(); let gives = null;
      let cuts = 0, was = n > 0; T.step(300, (i) => { if (gives === null && K.giving(e, at)) gives = i; G.yaw = Math.PI + Math.min(Math.max(0, i - 60) / 30, Math.PI); const on = GAME.killcam.KC.w > 0; if (on && !was) cuts++; was = on; }); T.need(cuts === 0, name + ': a cut long after the kill'); T.need(gives !== null && gives <= 45, name + ': dead on his feet for ' + gives + ' frames'); T.note(name + ' none late, gives ' + gives + 'f'); return n; },
    good(name, r){ T.note(name + ' ' + r.lead + 'f ahead, gives ' + r.gives + 'f'); T.need(r.died !== null, name + ': nobody died'); T.need(r.cuts === 1, name + ': the view cut ' + r.cuts + ' times'); T.need(r.lead >= 8, name + ': the shot came ' + r.lead + ' frames before the blow'); T.need(r.gives !== null && r.gives <= 60, name + ': dead on his feet for ' + r.gives + ' frames'); },
  };
};
const PARTS = {
  jedi: () => {
    const { G, player } = GAME;
    for (const form of ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'staff', 'jarkai']){
      K.room(); G.stance = form; T.step(5); const e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.need(player.fin, form + ': no finisher'); K.good(form, K.watch(e));
    }
  },
  jedi2: () => {
    const { G, player } = GAME;
    for (const k of ['grunt', 'brute']) T.need(!K.late('plain ' + k, 0, 3.4, k), 'a cut to a kill that is over');
    // a foe who lives through it gets no shot of it, and one the hero breaks off gives the view back
    K.room(); G.stance = 'djemso'; let e = K.foe('grunt', 0, 3.8); e.champion = true; GAME.tryAttack();
    if (player.fin){ const r = K.watch(e); T.need(!e.dead && r.cuts === 0, 'a shot of a kill that never was'); }
    K.room(); e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.step(4); T.need(GAME.killcam.on(), 'no shot to break off'); player.atkT = 0; player.fin = null; T.step(3); T.need(GAME.killcam.KC.w === 0 && !e.dead, 'the view is kept after the move is lost');
    // guard pressed on the way to the blow waits for it, tapped or held, early or late: the view goes out once and comes back once, after the kill
    const guard = (on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 2, bubbles: true }));
    for (const [form, at, held] of [['djemso', 4, false], ['djemso', 30, true], ['niman', 5, true], ['ataru', 12, false]]){
      const name = form + ', guard ' + (held ? 'held' : 'tapped') + ' ' + at + ' frames in';
      K.room(); G.stance = form; T.step(5); e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.step(at); T.need(GAME.killcam.on(), name + ': no shot');
      guard(true); T.need(player.fin, name + ': the finisher was broken off'); if (!held) guard(false);
      const r = K.watch(e, 240), up = !!player.blockHeld; guard(false); T.step(5);
      T.need(r.died !== null, name + ': he lived'); T.need(r.cuts === 1 && r.back > r.died && !r.on, name + ': the view came and went (' + r.cuts + ' cuts, back at ' + r.back + ', the blow at ' + r.died + ')');
      T.need(up === held, name + ': guard ' + (up ? 'up' : 'down') + ' after it');
    }
    T.note('guard waits for the blow');
    // a card or a pause over it is the end of it: it isn't cut back to
    K.room(); e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.until(() => e.dead, 200); T.step(8); T.need(GAME.killcam.KC.w > 0, 'no shot to put a card over'); G.skillSelect = true; __frame(); T.need(K.watch(e, 60).cuts === 0, 'cut back to after a card');
    // not with somebody else close
    K.room(); const o = K.foe('brute', 5, 0, null); e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.need(K.watch(e, 60).cuts === 0, 'a shot with a brute close by'); void o;
    // the saber on the belt: the Force's own takedown
    K.room(); if (!player.holstered) T.key('4', 'Digit4'); T.step(90); T.need(player.holstered, 'the saber is still out'); e = K.foe('grunt', 0, 3.8); T.press(1); K.good('Force takedown', K.watch(e));
  },
  mando: () => {
    const { G, player } = GAME;
    K.late('gun', 0, -2); K.room(); let e = K.foe('grunt', 0, 4); T.key('e', 'KeyE'); K.good('takedown', K.watch(e));
    K.room(); e = K.foe('grunt', 0, 4, 'knockdown'); T.key('e', 'KeyE'); K.good('takedown, floored', K.watch(e));
    K.room(); e = K.foe('grunt', 0, -2, null); player.flow = 1e3; T.step(2); player.flow = 1e3; T.key('t', 'KeyT'); T.need(player.flowSig, 'no DEAD EYE'); K.good('DEAD EYE', K.watch(e));
    K.room(); player.weapon = 'darksaber'; T.step(90); e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.need(player.fin, 'no darksaber finisher'); K.good('darksaber', K.watch(e));
  },
  trooper: () => {
    const { player } = GAME;
    K.late('gun', 0, -2); K.room(); K.lane(); const e = K.foe('grunt', 0, -2, null); e.hp = 30; player.flow = 1e3; T.step(2); player.flow = 1e3; T.key('y', 'KeyY'); T.need(player.flowSig, 'no COORDINATED FIRE'); K.good('COORDINATED FIRE', K.watch(e));
  },
};
const jobs = Object.keys(PARTS).filter(k => !process.env.HERO || k.startsWith(process.env.HERO));
await Promise.all([0, 1].map(async () => {
  while (jobs.length){
    const part = jobs.shift(), page = await steppedPage(browser, part.replace(/\d/, ''), errors), t = Date.now();
    await page.evaluate(setup);
    const why = await page.evaluate(`(() => { try { (${PARTS[part]})(); return ''; } catch(e){ return e.message + (/is not|undefined/.test(e.message) ? e.stack : ''); } })()`);
    console.log((why ? '✗ ' : '✓ ') + part + (why ? ': ' + why : '') + ' · ' + ((Date.now() - t) / 1000).toFixed(1) + ' s\n   ' + (await page.evaluate(() => T.notes.join(' · ')))); if (why) failed = true;
    await page.close();
  }
}));
await browser.close();
if (errors.length){ console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); failed = true; }
console.log(failed ? 'FINISH SHOT: FAILED' : 'FINISH SHOT: ok'); process.exit(failed ? 1 : 0);
