// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWO BLADES ON GUARD (data/two-blades.js), on the BUILT game stepped by hand: with the saber staff's guard up, blows from behind are taken on
// the far blade, for more stamina, and bolts, thrusts and blasts still land; Jar'Kai among several cuts with one saber (its cuts land) while the
// other takes the next one's blows, and with one foe, or in another form, RMB + LMB is the saber throw. Neither arm jumps on the way.
// A form switched in the middle of a block hands the block over to the new form.
//   npm run build && npm run smoke:two-blades     (ONLY=back,split,rules,switched)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : ['back', 'split', 'rules', 'switched'], errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player: P } = GAME, V = P.group.position.constructor;
  G.sandboxGod = false; G.diff = 'knight';
  T.mouse = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  T.click = () => { T.mouse(0, true); T.step(1); T.mouse(0, false); };
  T.fresh = () => { P.hp = P.stam = 100; P.flinchT = P.gbT = 0; P.exhausted = false; };
  T.form = f => { T.mouse(2, false); for (const o of [...GAME.enemies]){ o.dead = true; o.group.position.y = -50; } T.step(100, T.fresh); T.put(0, 0); G.yaw = 0; GAME.setLoadout([f, 'soresu', null]); G.stanceCd = 0; GAME.switchStance(f, true); T.step(30, T.fresh); };
  // a foe `deg` round from dead ahead (+: to the right), kept to its place but for its strikes; `cut`: the blow it always comes with
  T.foe = (type, deg, dist, cut) => { G.sbFoeForm = 'niman'; G.sbFoeRank = 'adept'; const a = deg * Math.PI / 180; GAME.spawnEnemy(type, new V(-Math.sin(a) * dist, 0, Math.cos(a) * dist), {}); const e = GAME.enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => { T.fresh(); return e.state !== 'spawn'; }, 400); e.spot = [e.group.position.x, e.group.position.z]; e.home = e.group.position.clone(); e.only = cut; return e; };
  T.hold = e => { e.breath = 100; e.posture = 0; if (e.state !== 'strike') e.group.position.set(e.spot[0], 0, e.spot[1]); const C = e.only && GAME.duel.FOE_CUTS[e.only]; if (C && e.plan && e.state === 'windup') Object.assign(e.plan, { cut: e.only, c: C, side: C.line, hitK: C.hitK || 0.5, swingMul: 1, fin: false, feint: false }); };
  T.guard = () => { if (!P.blockHeld && P.atkT <= 0){ T.mouse(2, false); T.mouse(2, true); } };
  T.hands = () => [P.rig.armR.wr, P.rig.armL.wr].map(j => { j.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(j.matrixWorld).sub(P.group.position); });
};
/* blows from every side of the back, and which were taken */
const BACK = [[140, 'diagR'], [-140, 'flatL'], [180, 'overhead'], [160, 'sweepLo'], [-165, 'riseL']], SPLIT = [[80, 'diagR'], [-80, 'flatL'], [60, 'overhead'], [-70, 'riseL']];
const back = (cases) => {
  const { player: P, G } = GAME, out = {};
  for (const [deg, cut] of cases){
    T.form('staff'); const e = T.foe('duelist', deg, 2, cut); let hitAt = -9, held = 0, landed = 0, last = null, jump = 0, n = 0; T.mouse(2, true);
    T.step(60 * 14, () => {
      const d = P.deflectAnim, now = d && d.rear ? d.hitAt : -9, took = now > 0 && now !== hitAt; if (took){ held++; hitAt = now; }
      if (P.hp < 88 && !took) landed++;
      T.fresh(); T.put(0, 0); G.yaw = 0; T.guard(); T.hold(e);
      const h = T.hands(); if (last && n++ > 60 && P.atkT <= 0 && !(G.hitstop > 0)) jump = Math.max(jump, h[0].distanceTo(last[0]), h[1].distanceTo(last[1])); last = h;
    });
    out[deg + ' ' + cut] = [held, landed, +jump.toFixed(2)];
  }
  const all = Object.values(out), s = JSON.stringify(out);
  T.need(all.every(o => o[0] >= 2), 'too few blows from behind were taken [taken, landed, jump]: ' + s);
  T.need(all.every(o => !o[1]), 'a blow from behind got past the staff: ' + s);
  T.need(all.every(o => o[2] < 0.3), 'a hand jumped: ' + s);
  return out;
};
/* one ahead to cut at, one to a side who strikes as the cut is made */
const split = (cases) => {
  const { player: P, G } = GAME, out = {};
  for (const [deg, cut] of cases){
    T.form('jarkai'); const t = T.foe('grunt', 0, 2.1), e = T.foe('grunt', deg, 2.1, cut); t.aiHold = true; let hitAt = -9, held = 0, landed = 0, cuts = 0, thrown = 0, hand = '', wait = 0; const hp = t.hp; T.mouse(2, true);
    T.step(60 * 16, () => {
      const s = P.atkT > 0 && P.swing && P.swing.split, took = s && s.hitAt > 0 && s.hitAt !== hitAt; if (took){ held++; hitAt = s.hitAt; }
      if (P.hp < 88 && !took && s && !P.swing.recoil) landed++;
      if (GAME.shared.saberProj || GAME.shared.offProj) thrown++;
      T.fresh(); T.put(0, 0); G.yaw = 0; T.guard(); T.hold(e); t.group.position.set(t.spot[0], 0, t.spot[1]); wait--;
      if (e.state === 'windup' && e.st < 0.16 && P.atkT <= 0 && P.blockHeld && wait < 0){ wait = 40; T.mouse(0, true); T.mouse(0, false); if (P.swing && P.swing.split){ cuts++; hand = P.swing.split.hand; } }
    });
    out[deg + ' ' + cut] = [cuts, held, landed, Math.round(hp - t.hp)];
    T.need(hand === (deg > 0 ? 'main' : 'off'), 'the wrong saber was held out against one at ' + deg + ': ' + hand); T.need(!thrown, 'the saber was thrown among several');
  }
  const all = Object.values(out), sum = i => all.reduce((a, o) => a + o[i], 0), s = JSON.stringify(out);
  T.need(all.every(o => o[0] >= 2 && o[1] >= 1), 'too few cuts behind the guard, or blows taken in one [cuts, taken, landed, damage]: ' + s);
  T.need(!sum(2), 'a blow got past the saber on guard: ' + s);
  T.need(all.every(o => o[3] > 0), 'the cuts did nothing: ' + s);
  return out;
};
const rules = () => {
  const { player: P, G } = GAME, V = P.group.position.constructor, rear = new V(0, 0, -2), out = {};
  const blow = (opts, melee = true) => { T.fresh(); P.parryT = 0; P.deflectAnim = null; T.guard(); const st = P.stam, res = GAME.hurtPlayer(12, opts.from || rear, false, melee, false, opts); const r = [res, Math.round(100 - P.hp), +(st - P.stam).toFixed(1)]; T.step(30, T.fresh); return r; };
  T.form('staff'); T.mouse(2, true); T.step(20);
  out.front = blow({ from: new V(0, 0, 2), line: 'R' }); out.behind = blow({ line: 'R' }); out.bolt = blow({}, false); out.blast = blow({ blast: true });
  T.need(out.behind[1] < 6 && out.behind[2] > out.front[2] * 1.3, 'from behind: taken, and dearer than in front: ' + JSON.stringify(out));
  T.need(out.bolt[1] >= 8 && out.blast[1] >= 8, 'a bolt and a blast from behind land: ' + JSON.stringify(out));
  T.form('soresu'); T.mouse(2, true); T.step(20); out.soresu = blow({ line: 'R' }); T.need(out.soresu[1] >= 8, 'only the staff guards the back: ' + JSON.stringify(out));
  // RMB + LMB: a throw, unless Jar'Kai has two about him
  G.unlocked.throw = true;
  const both = (form, n) => { T.form(form); const l = [T.foe('grunt', 0, 2.1), n > 1 && T.foe('grunt', 80, 2.1)].filter(Boolean); for (const e of l) e.aiHold = true; T.fresh(); P.force = 100; P.cds.throw = 0; T.mouse(2, true); T.step(10, T.fresh); T.click(); let threw = false; T.step(30, () => { T.fresh(); threw ||= !!(GAME.shared.saberProj || GAME.shared.offProj); }); const s = !!(P.swing && P.swing.split && G.gt - P.swing.at < 1); T.step(200, T.fresh); return threw ? 'throw' : s ? 'split' : 'none'; };
  out.press = [both('jarkai', 2), both('jarkai', 1), both('soresu', 2)];
  T.need(out.press.join() === 'split,throw,throw', 'RMB + LMB [Jar\'Kai with two, with one, Soresu with two]: ' + out.press);
  // a co-op guest: the foe is a puppet, its blow comes over the wire
  T.form('staff'); const e = T.foe('acolyte', 180, 2); e.aiHold = true; T.mouse(2, true); T.step(10, T.fresh); const F = GAME.duel.FOE_CUTS.diagR; e.group.position.set(0, 0, -2); e.state = 'windup'; e.plan = { cut: 'diagR', c: F, side: F.line, n: 1 }; const rec = GAME.duel.duelRec(e); e.plan = null; e.net = true; e.ng = rec; e.ngAt = G.gt; GAME.duel.netProfile(e);
  T.fresh(); GAME.hurtPlayer(12, e.group.position, false, true, false, { by: e, line: F.line }); out.guest = [Math.round(100 - P.hp), !!(P.deflectAnim && P.deflectAnim.rear)]; T.need(out.guest[0] < 6 && out.guest[1], 'a guest\'s staff did not take it: ' + JSON.stringify(out));
  return out;
};
/* the form switched with a Jar'Kai block up, waiting on a side and just struck: the next frames are drawn, and a guard still held is the new form's */
const switched = (forms) => {
  const { player: P, G } = GAME, V = P.group.position.constructor, out = {};
  const turn = (key, to) => {
    const was = P.deflectAnim; if (!was || !was.pose || !was.pose.off){ out[key] = 'no block was up'; return; }
    G.stanceCd = 0; GAME.switchStance(to);
    try { T.step(30, T.fresh); } catch(e){ out[key] = e.message; P.deflectAnim = null; return; }
    if (P.deflectAnim === was) out[key] = 'still the old form\'s block';
  };
  for (const to of forms){
    for (const dir of ['L', 'H', 'R']){
      T.form('jarkai'); GAME.setLoadout(['jarkai', to, null]); T.mouse(2, true); T.step(20, T.fresh);
      GAME.hurtPlayer(12, new V(0, 0, 2), false, true, false, { line: dir }); T.step(1, T.fresh); turn(to + ' struck ' + dir, to);
    }
    T.form('jarkai'); GAME.setLoadout(['jarkai', to, null]); const e = T.foe('duelist', 0, 2.4, 'overhead'); T.mouse(2, true);
    T.until(() => { const d = P.deflectAnim; return d && d.hold && d.pose; }, 600, () => { T.fresh(); T.put(0, 0); G.yaw = 0; T.guard(); T.hold(e); }); turn(to + ' held', to);
  }
  T.need(!Object.keys(out).length, 'a form switched in a block: ' + JSON.stringify(out));
  return forms.join();
};
// a fresh page for each few cases, two at a time: a page stepped for minutes on end grows by gigabytes
const RUN = { back, split, rules, switched }, JOBS = [['back', BACK.slice(0, 2)], ['back', BACK.slice(2, 4)], ['back', BACK.slice(4)], ['split', SPLIT.slice(0, 2)], ['split', SPLIT.slice(2)], ['rules'], ['switched', ['soresu', 'djemso', 'staff']], ['switched', ['shiicho', 'vaapad', 'makashi']]].filter(([k]) => ONLY.includes(k));
const work = async () => { for (let job; (job = JOBS.shift());){
  const [k, cases] = job; let page;
  try {
    page = await steppedPage(browser, 'jedi', errors); await page.evaluate(setup);
    const died = new Promise((_, no) => page.on('crash', () => no(new Error('the page ran out of memory'))));
    console.log('ok   ' + k + ' ' + JSON.stringify(await Promise.race([page.evaluate(RUN[k], cases), died])));
  } catch(e){ bad++; console.log('FAIL ' + k + ': ' + (e.message || e).split('\n')[0]); }
  if (page) await page.close().catch(() => {});
} };
await Promise.all([work(), work()]);
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log('\nTWO BLADES SMOKE: ' + (bad || errors.length ? 'FAILED' : 'PASSED'));
process.exit(bad || errors.length ? 1 : 0);
