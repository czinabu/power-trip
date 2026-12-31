// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SKILL IN A DUEL (src/enemies/duel.js judge, missedYou; ENGAGE.commit), on the BUILT game stepped by hand: where you put a cut
// decides whether it is turned, bare presses earn little and are parried, a duellist that misses is open, and a step to the
// side beats its straight cuts and not its wide ones. The same on a co-op guest's screen.   ONLY=cuts,guest,step,wide runs just those.
//   npm run build && npm run smoke:duel-skill
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player } = GAME;
  G.loadout = ['niman', null, null]; GAME.switchStance('niman', true); G.stance = 'niman';
  // always the same foe: left to chance it may be a Soresu one, whose guard two cuts don't tire
  G.sbFoeForm = 'niman'; G.sbFoeRank = 'adept';
  T.duellist = (opts = {}) => {
    for (const o of [...GAME.enemies]) o.dead = true;
    T.step(100); T.put(0, 0); G.yaw = 0;
    GAME.spawnEnemy('acolyte', T.P().clone().set(0, 0, 2), opts); const e = GAME.enemies.at(-1); T.need(e.ff === 'niman', 'the duellist came in another form: ' + e.ff);
    e.hp = e.maxHp = 1e5; T.until(() => e.state !== 'spawn', 400); e.aiHold = true; e.home = { x: 0, z: 2 };
    return e;
  };
  const ANG = { a: 0, d: 180, w: 90 };
  // one cut met by its guard, straight to the rule (no blades to steer): what came of it
  T.cut = (e, key, { guard, gap = 1.2 } = {}) => {
    T.step(Math.round(gap * 60)); player.stam = 100; player.flinchT = 0; e.breath = e.breathMax; e.winded = false; e.state = 'recover'; e.st = 2; e.openUntil = 0; e.dodgeT = 0; e.stunT = 0;
    e.group.position.set(0, 0, 2); e.group.rotation.y = Math.PI; T.put(0, 0); if (guard) e.guard = guard;
    if (e.net){ e.ng = GAME.duel.duelRec(Object.assign(Object.create(e), { net: false })); GAME.duel.netProfile(e); if (guard) e.ng[0] = ['L', 'R', 'H', 'Lo'].indexOf(guard); }
    const ang = key ? ANG[key] : [135, 0, 225, 90, 315][T.bare = ((T.bare ?? -1) + 1) % 5], side = Math.abs(Math.cos(ang * Math.PI / 180)) > 0.38;
    const line = side ? (Math.cos(ang * Math.PI / 180) > 0 ? 'R' : 'L') : 'H', was = e.posture, stam = player.stam;
    player.swing = { t: 0.1, dur: 0.4, step: 0, dir: key ? { a: 'left', d: 'right', w: 'forward' }[key] : 'neutral', h: 'mid', pat: { id: 'ang', ang, h: 'mid', line, yF: 0, yT: 0 } };
    const res = GAME.duel.duelDefend(e, line, 'cut', false, null);
    player.swing = null;
    return { res, strain: +(e.posture - was).toFixed(1), parried: player.flinchT > 0.3 && player.stam < stam - 15, wide: G.gt < (e.wideUntil || 0) };
  };
};
const cuts = (guest) => {
  const e = T.duellist(), out = {}; e.dp.dodge = 0; let sent = 0;
  if (guest){ e.net = true; e.netState = 'chase'; }   // (as a puppet: the host would put the strain on the real one)
  const fresh = () => { e.posture = 0; e.prAt = -9; e.prN = 0; e.prSame = 0; e.rhyN = 0; e.wideUntil = 0; e.wideNext = 0; e.cvAt = -9; e.slipSum = 0; T.step(5); };   // (slipSum: a tired guard's share of cuts that slip in past it, enemies/duel.js tooSlow)
  // the covered side is always turned, and a cut into it never opens anything
  let n = 0;
  for (let i = 0; i < 12; i++){ fresh(); const r = T.cut(e, 'a', { guard: 'R' }); if (r.res === 'block' && !r.parried) n++; out.covered = r; }
  T.need(n === 12, 'a cut into the covered side got through: ' + n + ' of 12 turned');
  // the open side strains it more
  if (!guest){ n = 0; for (let i = 0; i < 12; i++){ fresh(); const r = T.cut(e, 'd', { guard: 'R' }); if (r.res === 'block' && r.strain > out.covered.strain * 1.4) n++; out.open = r; } T.need(n === 12, 'the open side did not pay every time: ' + n + ' of 12 ' + JSON.stringify(out)); }
  // three reads in a row knock a named one wide (two, the rank and file), every time, and the next cut lands
  e.champion = true;
  for (let i = 0; i < 4; i++){
    fresh(); T.cut(e, 'a', { guard: 'H' }); T.cut(e, 'd', { guard: 'R' }); const r = T.cut(e, 'w', { guard: 'L' });
    T.need(r.wide, 'three right reads did not open its guard'); T.need(T.cut(e, 'a', { guard: 'R', gap: 0.2 }).res === null, 'the opening was not one');
  }
  // the third read slips in past a tired guard: it lands there and then, and the run is not lost, the next read opens it
  if (!guest){
    fresh(); T.cut(e, 'a', { guard: 'H' }); T.cut(e, 'd', { guard: 'R' }); e.slipSum = 1; const r = T.cut(e, 'w', { guard: 'L' });
    T.need(r.res === null && !r.wide, 'a tired guard let nothing in: ' + JSON.stringify(r)); T.need(T.cut(e, 'a', { guard: 'H' }).wide, 'a third read that landed cost you the opening');
  }
  e.champion = false; fresh(); T.cut(e, 'a', { guard: 'H' }); T.need(T.cut(e, 'd', { guard: 'R' }).wide, 'two right reads did not open the rank and file');
  // the same cut again and again: turned, then parried
  fresh(); T.cut(e, 'a', { guard: 'H' }); T.cut(e, 'a', { guard: 'R' }); T.need(T.cut(e, 'a', { guard: 'R' }).parried, 'the same cut three times was not parried');
  // bare presses: no run, hardly any strain, and mashed they are parried
  fresh(); let strain = 0; for (let i = 0; i < 6; i++){ const r = T.cut(e, null, { guard: ['H', 'L', 'R'][i % 3] }); strain += r.strain; T.need(!r.wide, 'bare presses knocked its guard wide'); T.need(!r.parried, 'spaced bare presses were parried'); }
  out.bare = +(strain / 6).toFixed(1); if (!guest) T.need(out.bare < out.open.strain * 0.5, 'bare presses strain it as much as aimed cuts: ' + JSON.stringify(out));
  fresh(); let parried = 0; for (let i = 0; i < 6; i++) if (T.cut(e, null, { gap: 0.3 }).parried) parried++;
  T.need(parried === 2, 'six mashed presses should be parried twice, not ' + parried);
  return out;
};
const step = (moves) => {
  const { G, player } = GAME, out = {};
  T.tough = false;
  for (const [cut, how] of moves){
    const n = { swings: 0, hit: 0, open: 0, landed: 0 };
    const e = T.duellist({ hpMul: 1 }); e.aiHold = false; e.dp.dodge = e.dp.feint = e.dp.delay = e.dp.thrust = e.dp.chain = 0; e.champion = true;
    for (let i = 0; i < 6; i++){
      // (whole again, or the punishing kills it before its six are done; and facing him: still turning, its aim can lock on the very spot he steps to)
      e.hp = e.maxHp; e.group.rotation.y = Math.PI;
      player.hp = 100; e.breath = e.breathMax; e.posture = 0; T.put(0, 0); e.group.position.set(0, 0, 2.2); e.token = null; e.tokenRest = 0; e.measT = 0; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0);
      T.tough = true; const on = T.until(() => { player.hp = 100; const p = e.group.position; G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z); return e.state === 'windup' && e.plan && e.st > 0.4; }, 900); T.tough = false;
      if (!on) continue;
      // its next blow is this one
      const c = GAME.duel.FOE_CUTS[cut]; Object.assign(e.plan, { cut, c, side: c.line, hitK: c.hitK || 0.5, swingMul: c.swing || 1, fin: !!c.fin, chain: 0, feint: false, thrust: false, press: false });   // (a plain cut: one that presses you strides after you, smoke:duel-intent)
      const hp = player.hp; let done = false; n.swings++;
      T.until(() => {
        const p = e.group.position; G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z);
        GAME.keys.a = how === 'step' && e.st < 0.42; GAME.keys.s = how === 'back'; if (how === 'roll' && e.state === 'strike' && !e.struck) player.dashT = 0.1; if (e.state === 'strike' && e.struck) done = true;
        return done && e.state !== 'strike';
      }, 200);
      GAME.keys.a = GAME.keys.s = false;
      if (player.hp < hp) n.hit++; else if (G.gt < (e.wideUntil || 0)){
        n.open++; const h = e.hp;
        T.until(() => { const p = e.group.position, d = T.dist(p); G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z); player.stam = 100; GAME.keys.w = d > 2.4; if (d < 3.2 && !(player.atkT > 0)) T.press(2); return e.hp < h; }, 70);
        GAME.keys.w = false; if (e.hp < h) n.landed++;
      }
      T.step(60);
    }
    out[cut + ' ' + how] = n;
  }
  for (const k in out){
    const n = out[k], o = k + ': ' + JSON.stringify(n);
    if (/stand/.test(k)) T.need(n.hit >= 5, 'standing still under it should hurt: ' + o);
    else if (k === 'flatR step') T.need(n.hit >= 4, 'a wide cut should still catch a step to the side: ' + o);
    else T.need(n.hit <= 1 && n.open >= 4 && n.landed >= 3, 'it should miss, and be punished: ' + o);
  }
  return out;
};
const MOVES = { step: [['overhead', 'step'], ['thrust', 'step'], ['slam', 'step']], wide: [['overhead', 'roll'], ['overhead', 'stand'], ['flatR', 'step'], ['flatR', 'back']] };
await Promise.all((ONLY || ['cuts', 'guest', 'step', 'wide']).map(async (k) => {
  try {
    const page = await steppedPage(browser, 'jedi', errors);
    await page.evaluate(setup);
    console.log('ok   ' + k + ' ' + JSON.stringify(MOVES[k] ? await page.evaluate(step, MOVES[k]) : await page.evaluate(cuts, k === 'guest')));
    await page.close();
  } catch(e){ bad++; console.log('FAIL ' + k + ': ' + e.message.split('\n')[0]); }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nDUEL SKILL SMOKE: FAILED' : '\nDUEL SKILL SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
