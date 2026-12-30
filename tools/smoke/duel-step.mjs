// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S SHIFT IN A FIGHT (src/player/jedi/step.js, data/mobility.js step), on the BUILT game stepped by hand: a tap is a short
// step and holding it the Force dash; a step on the beat and away from the blade opens the foe, the wrong way or a guess does
// not; step after step wears thin; and a strong foe learns the way you always go.   ONLY=feel,clean,forms,read runs just those.
//   npm run build && npm run smoke:duel-step
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player: p } = GAME;
  const key = T.k = (c, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: c, bubbles: true }));
  const mouse = T.rmb = (on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 2, bubbles: true }));
  T.form = (f) => { G.loadout = [f, null, null]; GAME.switchStance(f, true); G.stance = f; };
  T.fresh = () => { for (const k of ['w', 'a', 's', 'd', 'Shift']) key(k, false); mouse(false); p.moveVel.set(0, 0, 0); p.vel.set(0, 0, 0); p.stam = 130; p.force = 100; p.dashCharges = null; p.dodgeRunAt = -99; p.flip = null; p.dashT = 0; p.dashOpen = null; p.riposteT = 0; for (const c in p.cds) p.cds[c] = 0; };
  // a duellist of a rank whose next blow is `cut`
  T.duellist = (rank = 'adept', opts = {}) => {
    G.sbFoeForm = 'niman'; G.sbFoeRank = rank;
    for (const o of [...GAME.enemies]) o.dead = true;
    T.step(100); T.put(0, 0); G.yaw = 0;
    GAME.spawnEnemy('acolyte', T.P().clone().set(0, 0, 2), opts); const e = GAME.enemies.at(-1);
    e.hp = e.maxHp = 1e5; T.until(() => e.state !== 'spawn', 400); e.dp.dodge = e.dp.feint = e.dp.delay = e.dp.thrust = e.dp.chain = 0;
    return e;
  };
  const face = e => { const q = e.group.position; G.yaw = Math.atan2(q.x - T.P().x, q.z - T.P().z); };
  T.face = face;
  // its next cut (made `cut`, unless its own choice is wanted), met by a step `way`, `lead` seconds before it lands
  T.meet = (e, cut, way, lead = 0.1, first) => {
    p.hp = 100; e.breath = e.breathMax; e.posture = 0; e.wideUntil = 0; T.put(0, 0); e.group.position.set(0, 0, 2.2); e.token = null; e.tokenRest = 0; e.measT = 0; T.fresh(); e.aiHold = false; T.tough = false;
    if (!T.until(() => { p.hp = 100; face(e); return e.state === 'windup' && e.plan && e.st > 0.4; }, 900)) return null;
    if (cut){ const c = GAME.duel.FOE_CUTS[cut]; Object.assign(e.plan, { cut, c, side: c.line, hitK: c.hitK || 0.5, swingMul: c.swing || 1, fin: !!c.fin, chain: 0, feint: false, thrust: false }); }
    const side = e.plan.side, read = e.plan.read || null, was = p.lastPerfectT ?? -9; let gone = false;
    const swing = (e.t.swing || 0.16) * (e.plan.swingMul || 1) * (e.plan.hitK || 0.5);
    const hp = p.hp, stamp = G.gt;
    T.until(() => {
      face(e); const eta = e.state === 'windup' ? e.st + swing : e.state === 'strike' && !e.struck ? swing - (e.swDur - e.st) : 0;
      if (!gone && eta <= lead){ gone = true; key(way, true); key('Shift', true); T.step(1); key('Shift', false); key(way, false); }
      return gone && e.struck && e.state !== 'strike' && e.state !== 'windup' || G.gt - stamp > 4;
    }, 400);
    T.tough = true;
    const out = { side, read, hurt: p.hp < hp - 1, clean: (p.lastPerfectT ?? -9) > was, open: G.gt < (e.wideUntil || 0), rip: p.riposteT > 0, crush: !!p.cancelRiposte };
    for (const k of ['Shift', way]) key(k, false);
    T.step(40);
    return out;
  };
};
const PARTS = {
  feel: () => {
    const { G, player: p } = GAME, out = {}; T.form('niman'); for (const o of [...GAME.enemies]) o.dead = true; T.step(100);
    const fight = () => { p.lastHurt = G.gt; }, go = n => { for (let i = 0; i < n; i++){ fight(); T.step(1); } };
    const run = (hold, gap = 0) => { fight(); T.k('d', true); T.k('Shift', true); go(hold); T.k('Shift', false); T.k('d', false); go(gap); };
    const from = () => { T.put(0, 0); T.fresh(); go(3); T.put(0, 0); }, far = () => Math.hypot(T.P().x, T.P().z);
    from(); run(3, 40); out.tap = +far().toFixed(1); T.need(out.tap > 2 && out.tap < 3.2, 'a tap should be a short step: ' + out.tap); T.need(p.force > 99, 'a step cost Force');
    from(); const c0 = GAME.player.dashCharges; run(16, 60); out.hold = +far().toFixed(1); T.need(out.hold > 7.5 && out.hold < 11.5, 'a held one should be the dash: ' + out.hold); T.need(p.force < 100 && c0 == null || p.dashCharges < 2, 'the dash was free');
    // it lands with the guard down for a beat; a guard still held comes back by itself
    from(); run(14); T.k('Shift', false); go(22); T.rmb(true); go(2); out.down = !p.blockHeld; go(26); out.back = p.blockHeld; T.rmb(false);
    T.need(out.down, 'the guard was up where the dash landed'); T.need(out.back, 'the held guard never came back');
    // step after step: shorter, and safe for less
    from(); const d = [], safe = []; for (let i = 0; i < 4; i++){ const x = T.P().x, z = T.P().z; run(2); safe.push(p.dashT); go(26); d.push(Math.hypot(T.P().x - x, T.P().z - z)); }
    out.run = d.map(v => +v.toFixed(1)); T.need(d[3] < d[0] * 0.75 && safe[3] < safe[0] * 0.5, 'spamming it cost nothing: ' + out.run + ' / ' + safe);
    // out of a fight SHIFT is still the free dash
    T.fresh(); p.lastHurt = p.lastStrikeT = -99; T.step(5); T.put(0, 0); T.k('w', true); T.k('Shift', true); T.step(2); T.k('Shift', false); T.k('w', false); T.step(60); out.explore = +far().toFixed(1);
    T.need(out.explore > 7 && p.force > 99, 'the dash out of a fight changed: ' + out.explore);
    return out;
  },
  clean: () => {
    const out = {}; T.form('niman'); const e = T.duellist();
    const say = (n, r, ok) => { out[n] = r && (r.clean ? 'clean' : r.hurt ? 'hurt' : 'safe'); T.need(r && ok(r), n + ': ' + JSON.stringify(r)); };
    const good = r => r.clean && r.open && r.rip && !r.hurt, only = r => !r.clean && !r.open && !r.rip && !r.hurt;
    say('from the left, step right', T.meet(e, 'flatL', 'd'), good);
    say('from the right, step left', T.meet(e, 'flatR', 'a'), good);
    say('overhead, step left', T.meet(e, 'overhead', 'a'), good);
    say('thrust, step right', T.meet(e, 'thrust', 'd'), good);
    say('at the legs, step back', T.meet(e, 'sweepLo', 's'), good);
    say('from the left, step left', T.meet(e, 'flatL', 'a'), only);
    say('from the right, step right', T.meet(e, 'flatR', 'd'), only);
    say('thrust, step back', T.meet(e, 'thrust', 's'), r => !r.clean && !r.open);
    say('too soon', T.meet(e, 'flatL', 'd', 0.42), r => !r.clean && !r.open);
    return out;
  },
  forms: () => {
    const out = {};
    const try1 = (f, cut, way, want, n) => { T.form(f); const e = T.duellist(); const r = T.meet(e, cut, way); out[f + ' ' + cut + ' ' + way] = r; T.need(r && r.clean === want.clean && (want.crush == null || r.crush === want.crush), n + ': ' + JSON.stringify(r)); };
    try1('makashi', 'flatL', 's', { clean: true, crush: true }, 'Makashi\'s half step back should slip a cut');
    try1('djemso', 'flatR', 'w', { clean: true, crush: true }, 'Djem So should step in to a cut');
    try1('djemso', 'flatR', 'a', { clean: true, crush: false }, 'Djem So to the side is an ordinary answer');
    try1('niman', 'flatR', 'w', { clean: false }, 'nobody else steps into a cut');
    return Object.fromEntries(Object.entries(out).map(([k, r]) => [k, (r.clean ? 'clean' : 'no') + (r.crush ? '+crush' : '')]));
  },
  read: () => {
    const out = {}; T.form('niman'); const e = T.duellist('master');
    const drill = (way) => { T.fresh(); e.stepN = 0; e.stepWay = null; T.meet(e, 'overhead', way); T.meet(e, 'overhead', way); };
    drill('d'); let r = T.meet(e, null, 'd'); out.same = r; T.need(r.side === 'R' && r.read === 'R' && r.hurt && !r.clean, 'it should cut where you keep going: ' + JSON.stringify(r));
    drill('d'); r = T.meet(e, null, 'a'); out.other = r; T.need(r.side === 'R' && r.clean && !r.hurt, 'changing sides should beat the read: ' + JSON.stringify(r));
    drill('s'); r = T.meet(e, null, 'a'); out.back = r; T.need(r.side === 'T' && r.clean, 'always back should bring a thrust: ' + JSON.stringify(r));
    // no such thing from the rank and file
    const a = T.duellist('adept'); T.meet(a, 'overhead', 'd'); T.meet(a, 'overhead', 'd'); r = T.meet(a, null, 'd'); T.need(!r.read, 'an adept read the step');
    return out;
  },
};
await Promise.all([0, 1].map(async (lane) => {
  for (const k of (ONLY || Object.keys(PARTS)).filter((_, i) => i % 2 === lane)){
    try {
      const page = await steppedPage(browser, 'jedi', errors);
      await page.evaluate(setup);
      console.log('ok   ' + k + ' ' + JSON.stringify(await page.evaluate(PARTS[k])));
      await page.close();
    } catch(e){ bad++; console.log('FAIL ' + k + ': ' + e.message.split('\n')[0]); }
  }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nDUEL STEP SMOKE: FAILED' : '\nDUEL STEP SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
