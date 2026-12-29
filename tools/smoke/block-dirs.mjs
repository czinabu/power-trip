// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BLOCK FITS THE CUT (data/blocks.js), on the BUILT game stepped by hand: in real exchanges with duellists of every
// string, each blow you block or parry is met by the block for the way that cut comes in, on the host's screen and a
// co-op guest's; a brute's or a trooper's blow gets one too; another player's cut brings its own; a bolt keeps its catch.
// The two blades touch as the blow holds, and the block is still the block it was.
//   npm run build && npm run smoke:block-dirs     (ONLY=fight,parry,guest,rest)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : ['fight', 'parry', 'guest', 'rest'], errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G } = GAME; G.sandboxGod = true; G.diff = 'knight'; GAME.setLoadout(['soresu', null, null]); GAME.switchStance('soresu', true); T.step(30);
  T.guard = (on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 2, bubbles: true }));
  T.clean = () => { for (const o of [...GAME.enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0; };
  T.foe = (type, form) => { G.sbFoeForm = form; G.sbFoeRank = 'adept'; GAME.spawnEnemy(type, T.P().clone().set(0, 0, 2.2), {}); const e = GAME.enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400); return e; };
  T.fresh = () => { const p = GAME.player; p.hp = 100; p.stam = 100; p.flinchT = p.gbT = 0; };
};
const fight = (parry) => {
  const { G, player: P, duel } = GAME, FROM = GAME.CUT_FROM, seen = {}, wrong = [], held = [], V = P.group.position.constructor, B = [0, 0, 0, 0, 0].map(() => new V());
  // how far apart the two blades are
  const gap = (e) => { let m = 9; if (!duel.foeBlade(e, B[0], B[1])) return m; for (const f of [duel.bladeSegment, duel.farBladeSegment, duel.offBladeSegment]) if (f(B[2], B[3])) for (let i = 0; i <= 20; i++){ B[4].lerpVectors(B[2], B[3], i / 20); const d = B[1].clone().sub(B[0]), t = Math.max(0, Math.min(1, B[4].clone().sub(B[0]).dot(d) / d.lengthSq())); m = Math.min(m, B[4].distanceTo(d.multiplyScalar(t).add(B[0]))); } return m; };
  for (const form of ['makashi', 'ataru', 'staff', 'juyo']){
    T.clean(); const e = T.foe('acolyte', form); let was = false, rec = null;
    if (!parry) T.guard(true);
    T.step(60 * 40, () => {
      T.fresh(); e.breath = 100; e.posture = 0; T.put(0, 0); G.yaw = Math.atan2(e.group.position.x, e.group.position.z);
      if (!parry && !P.blockHeld && P.atkT <= 0){ T.guard(false); T.guard(true); }
      const cut = e.plan && e.plan.cut; if (parry && cut && (e.state === 'strike' || e.st < 0.06)){ P.parryT = P.parryOpen = 0.3; }
      if (e.state === 'strike' && e.plan) e._now = e.plan.cut;
      const d = P.deflectAnim, hit = !!d && !d.hold;
      if (hit && !was && e._now && !d.lock){ seen[e._now] = (seen[e._now] || 0) + 1; if (d.dir !== FROM[e._now]) wrong.push(e._now + ' met by ' + d.dir); rec = { cut: e._now, n: 0, gap: 9, turn: 0, hand: 0 }; if (parry || e._now !== 'thrust') held.push(rec); }
      // (while the blow holds: do the blades touch, and is the block still the block it was?)
      if (rec && d && rec.n++ < 5){ rec.gap = Math.min(rec.gap, gap(e)); const p = d.pose; if (p && p.base){ rec.turn = Math.max(rec.turn, p.blade.angleTo(p.base.blade) * 57.3); rec.hand = Math.max(rec.hand, p.hand.distanceTo(p.base.hand)); } } else rec = null;
      was = hit;
    });
    T.guard(false);
  }
  T.need(Object.values(seen).reduce((a, b) => a + b, 0) > 40, 'too few blows were met: ' + JSON.stringify(seen));
  T.need(Object.keys(seen).length >= 7, 'too few kinds of cut were met: ' + JSON.stringify(seen));
  T.need(!wrong.length, wrong.length + ' met the wrong way: ' + wrong.slice(0, 4).join(', ') + ' of ' + JSON.stringify(seen));
  const by = {}, mid = (l, k) => +l.map(x => x[k]).sort((a, b) => a - b)[l.length >> 1].toFixed(2);
  for (const c in seen){ const l = held.filter(x => x.cut === c); if (!l.length) continue;   // (a thrust goes through a held guard)
    by[c] = [l.length, mid(l, 'gap'), Math.round(mid(l, 'turn')), mid(l, 'hand')]; }
  by.all = [held.length, mid(held, 'gap'), Math.round(mid(held, 'turn')), mid(held, 'hand'), 'touching ' + Math.round(held.filter(x => x.gap < 0.15).length / held.length * 100) + '%'];
  T.need(held.filter(x => x.gap < 0.15).length > held.length * 0.8, 'the blades don\'t touch: ' + JSON.stringify(by));
  T.need(held.every(x => x.turn < 30 && x.hand < 0.2), 'a block lost its shape on the blade it met: ' + JSON.stringify(by));
  return by;
};
const guest = () => {
  const { player: P, duel } = GAME, FROM = GAME.CUT_FROM, out = {};
  T.clean(); const e = T.foe('acolyte', 'niman'); e.home = e.group.position.clone(); e.aiHold = true; T.step(5);
  for (const cut in FROM){
    e.net = false; e.state = 'chase'; T.guard(false); P.deflectAnim = null; T.step(40); T.fresh(); e.group.position.set(0, 0, 2.2); e.state = 'windup';
    const F = duel.FOE_CUTS[cut]; e.net = false; e.plan = { cut, c: F, side: F.line, n: 1 }; const rec = duel.duelRec(e); e.plan = null; e.net = true; e.ng = rec; e.ngAt = GAME.G.gt; duel.netProfile(e);
    P.parryT = P.parryOpen = 0.3; const res = GAME.hurtPlayer(10, e.group.position, false, true, false, { by: e, line: F.line });
    T.need(res === 'parried' && P.deflectAnim && P.deflectAnim.dir === FROM[cut], 'a guest met ' + cut + ' with ' + (P.deflectAnim && P.deflectAnim.dir) + ' (' + res + ')'); out[cut] = P.deflectAnim.dir;
    // (an older host doesn't say which cut: the line's own block)
    rec.length = 28; P.deflectAnim = null; T.fresh(); P.parryT = P.parryOpen = 0.3; GAME.hurtPlayer(10, e.group.position, false, true, false, { by: e, line: F.line });
    T.need(P.deflectAnim && P.deflectAnim.dir === F.line, 'an older host: ' + cut + ' met with ' + (P.deflectAnim && P.deflectAnim.dir));
  }
  return out;
};
const rest = () => {
  const { G, player: P } = GAME, out = {};
  for (const type of ['grunt', 'brute']){
    T.clean(); const e = T.foe(type), dirs = {}; let was = false; T.guard(true);
    T.step(60 * 14, () => { T.fresh(); T.put(0, 0); G.yaw = Math.atan2(e.group.position.x, e.group.position.z); if (!P.blockHeld){ T.guard(false); T.guard(true); }
      const d = P.deflectAnim, hit = !!d && !d.hold; if (hit && !was) dirs[d.dir] = (dirs[d.dir] || 0) + 1; was = hit; });
    T.guard(false); out[type] = dirs; T.need(Object.keys(dirs).length && !dirs.null && !dirs.undefined, 'a ' + type + ' was blocked with no direction: ' + JSON.stringify(dirs));
  }
  T.clean(); T.fresh(); T.step(40); const from = T.P().clone().set(0, 0, 2);
  for (const [line, dir] of [['L', 'HL'], ['R', 'LR'], ['H', 'H']]){ P.deflectAnim = null; P.parryT = P.parryOpen = 0.3; GAME.hurtPlayer(5, from, false, true, false, { pvp: true, line, dir, noClash: true }); T.need(P.deflectAnim && P.deflectAnim.dir === dir, 'another player\'s cut from ' + dir + ' met with ' + (P.deflectAnim && P.deflectAnim.dir)); }
  P.deflectAnim = null; T.step(20); P.parryT = P.parryOpen = 0.3; GAME.hurtPlayer(5, from.clone().setY(1.4), false, false, false, {}); T.need(P.deflectAnim && !P.deflectAnim.dir, 'a bolt should keep its catch');
  return out;
};
await Promise.all(ONLY.map(async (k) => {
  try {
    const page = await steppedPage(browser, 'jedi', errors); await page.evaluate(setup);
    console.log('ok   ' + k + ' ' + JSON.stringify(k === 'guest' ? await page.evaluate(guest) : k === 'rest' ? await page.evaluate(rest) : await page.evaluate(fight, k === 'parry')));
    await page.close();
  } catch(e){ bad++; console.log('FAIL ' + k + ': ' + (e.message || e).split('\n')[0]); }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e);
console.log('\nBLOCK DIRECTIONS SMOKE: ' + (bad || errors.length ? 'FAILED' : 'PASSED'));
process.exit(bad || errors.length ? 1 : 0);
