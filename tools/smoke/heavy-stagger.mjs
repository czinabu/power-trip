// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A HEAVY BLOW ON A GUARD (src/data/heavy-stagger.js), on the BUILT game stepped by hand: a light cut on a duellist's guard costs it
// nothing, a heavy one jars it, a string's last longer, a kick longest, and never twice in a row; the same on a co-op guest's screen and
// on your own guard, where you may still block, parry and step; a heavy parried leaves it open; a light cut breaks one off.
//   ONLY=theirs,guest,yours,foe,cutoff runs just those.   npm run build && npm run smoke:heavy-stagger
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player, enemies } = GAME;
  T.form = (f) => { G.loadout = [f, null, null]; GAME.switchStance(f, true); G.stance = f; };
  T.form('niman');
  T.foe = (form, rank, x = 0, z = 2.2) => {
    G.sbFoeForm = form; G.sbFoeRank = rank;
    GAME.spawnEnemy('acolyte', T.P().clone().set(x, 0, z)); const e = enemies.at(-1);
    G.sbFoeForm = G.sbFoeRank = null; e.gearCd = 1e9; e.hp = e.maxHp = 1e5; e.home = { x, z }; T.until(() => e.state !== 'spawn', 400); return e;
  };
  T.empty = () => { for (const o of [...enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0; player.blockHeld = false; player.hp = 100; };
  T.face = (e) => { const p = e.group.position; G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z); };
  // one cut met by its guard, straight to the rule: 0 a light cut, 1 a heavy, 2 the string's last struck heavy
  T.cut = (e, tier, gap = 2) => {
    T.step(Math.round(gap * 60)); player.stam = 100; player.flinchT = 0; e.breath = e.breathMax; e.winded = false; e.posture = 0; e.prAt = -9; e.prN = e.prSame = e.rhyN = 0; e.wideUntil = 0; e.openUntil = e.dodgeT = e.stunT = 0;
    e.state = 'recover'; e.st = 0; e.guard = 'R'; e.counterQueued = true; e.counterAt = G.gt; e.group.position.set(0, 0, 2); e.group.rotation.y = Math.PI; T.put(0, 0);
    if (e.net){ e.ng = GAME.duel.duelRec(Object.assign(Object.create(e), { net: false })); GAME.duel.netProfile(e); }
    player.swing = { t: 0.1, dur: 0.4, step: tier === 2 ? 2 : 0, heavy: tier > 0, weigh: tier ? 'heavy' : 'light', dir: 'left', h: 'mid', pat: { id: 'ang', ang: 0, h: 'mid', line: 'R', yF: 0, yT: 0 } };
    const res = GAME.duel.duelDefend(e, 'R', tier === 2 ? 'finisher' : 'cut', false, null); player.swing = null;
    return { res, st: +(e.st || 0).toFixed(3), answers: !!e.counterQueued };
  };
};
const CASES = {
  theirs: () => {
    const { G } = GAME, out = {}; T.empty(); const e = T.foe('niman', 'knight'); e.aiHold = true; e.dp.dodge = 0;
    for (const [k, t] of [['light', 0], ['heavy', 1], ['last', 2]]) out[k] = T.cut(e, t);
    out.again = T.cut(e, 1, 0.3);
    T.need([out.light, out.heavy, out.last].every(o => o.res === 'block'), 'the covered side should hold: ' + JSON.stringify(out));
    T.need(!out.light.st && out.light.answers, 'a light cut should leave it free to answer: ' + JSON.stringify(out));
    T.need(out.heavy.st > 0.1 && !out.heavy.answers && out.last.st > out.heavy.st * 1.4, 'a heavy should jar it, the last of a string longer: ' + JSON.stringify(out));
    T.need(!out.again.st, 'jarred twice inside a second: ' + JSON.stringify(out));
    // a kick, longest of all
    T.step(120); e.state = 'recover'; e.st = 0; e.posture = 0; e.group.position.set(0, 0, 1.6); e.group.rotation.y = Math.PI; T.put(0, 0); G.yaw = 0; GAME.forceKick ? GAME.forceKick() : T.key('e', 'KeyE'); out.kick = +e.st.toFixed(3);
    T.need(out.kick > out.last.st, 'a kick should hold it longest: ' + JSON.stringify(out));
    // by form
    for (const f of ['djemso', 'ataru']){ T.form(f); out[f] = T.cut(e, 1).st; } T.form('niman'); T.need(out.djemso > out.ataru * 1.3, 'Djem So should hit harder than Ataru: ' + JSON.stringify(out));
    e.dead = true; T.step(60); const m = T.foe('makashi', 'knight'); m.aiHold = true; m.dp.dodge = 0; out.fencer = T.cut(m, 1).st; T.need(out.fencer > 0 && out.fencer < out.heavy.st * 0.7, 'Makashi should be back first: ' + JSON.stringify(out));
    return out;
  },
  guest: () => {
    const out = {}; T.empty(); const e = T.foe('niman', 'knight'); e.aiHold = true; e.dp.dodge = 0; T.step(5); e.net = true; e.netState = 'chase';
    out.light = T.cut(e, 0); out.lightFree = e.rockFree || 0; out.heavy = T.cut(e, 1); T.need(out.heavy.res === 'block' && !out.lightFree && e.rockFree > GAME.G.gt, 'a guest sees no stagger: ' + JSON.stringify(out));
    // ...and the host's own foe takes it
    e.net = false; e.state = 'chase'; e.counterQueued = true; GAME.duel.netGuardHit(e, 'rock', 0.2, 'H', 0, 1); T.need(e.state === 'recover' && e.st >= 0.2 && !e.counterQueued, 'the host did nothing with it: ' + e.state + ' ' + e.st);
    e.state = 'windup'; e.st = 0.6; e.plan = { side: 'H', heavy: true }; out.rec = GAME.duel.duelRec(e)[29]; GAME.duel.netGuardHit(e, 'cutoff', 1, 'H', 0, 1); T.need(out.rec === 1 && e.state === 'recover', 'a guest could not break its heavy off: ' + out.rec + ' ' + e.state);
    return out;
  },
  yours: () => {
    const { G, player } = GAME, out = {}; T.empty(); const e = T.foe('niman', 'knight'); e.aiHold = true;
    const blow = (tier, form = 'niman', wait = 120, parry = false) => {
      T.step(wait); player.blockHeld = true; player.flinchT = player.swingLock = player.atkT = 0; player.guardTire = 0; player.stam = 100; e.ff = form; e.group.position.set(0, 0, 2); T.put(0, 0); G.yaw = 0; if (G.guardSide) G.guardSide = null;
      player.parryT = parry ? 0.3 : 0; player.parryOpen = 0.3;
      const res = GAME.hurtPlayer(5, e.group.position, false, true, false, { line: null, by: e, tier }); return { res, t: +(player.reelT || 0).toFixed(3) };
    };
    out.light = blow(0); out.heavy = blow(1);
    // no cut while it lasts; the guard and a step still there
    player.blockHeld = false; T.press(1); out.cut = player.atkT > 0; player.blockHeld = true; out.held = GAME.hurtPlayer(5, e.group.position, false, true, false, { line: null, by: e, tier: 1 }); out.twice = player.reelT > out.heavy.t;
    player.blockHeld = false; T.step(30); T.press(1); T.step(2); out.after = player.atkT > 0; T.step(60);
    out.last = blow(2); out.parried = blow(2, 'niman', 120, true); out.power = blow(1, 'djemso'); T.form('soresu'); out.soresu = blow(1); T.form('makashi'); out.makashi = blow(1); T.form('niman'); player.blockHeld = false;
    const J = JSON.stringify(out);
    T.need(out.light.res === 'blocked' && !out.light.t && out.heavy.res === 'blocked' && out.heavy.t > 0.15 && out.last.t > out.heavy.t, 'light none, heavy some, the last more: ' + J);
    T.need(!out.cut && out.after, 'a cut should wait for it, and no longer: ' + J); T.need(out.held === 'blocked' && !out.twice, 'the guard should hold, and not be jarred twice: ' + J);
    T.need(out.parried.res === 'parried' && !out.parried.t, 'a parry should cost nothing: ' + J); T.need(out.power.t > out.heavy.t && out.soresu.t < out.heavy.t && out.makashi.t < out.soresu.t, 'the forms: ' + J);
    return out;
  },
  // its own heavies, over some minutes of its turns. (A heavy on every turn that may have one, so that luck has no part in it: how often is a number in the data)
  foe: () => {
    const { G, player } = GAME, out = {}, C = GAME.duel.STAGGER.foe.chance; C.djemso = C.shien = 9;
    const watch = (foes, secs) => { const n = { turns: 0, heavy: 0, tricks: 0, wind: 0, glint: 0, open: 0, parried: 0 }; let last = new Map(); T.step(secs * 60, () => {
      const e0 = foes[0]; T.face(e0); player.stam = 100; player.hp = 100; for (const e of foes){ e.breath = 1e3; e.posture = 0; const p = e.plan; if (p && p !== last.get(e)){ last.set(e, p); n.turns++; if (p.heavy){ n.heavy++; n.wind = Math.max(n.wind, e.wu); if (p.feint || p.hold || p.thrust || p.press || p.chain) n.tricks++; } }
        if (p && p.heavy && e.state === 'windup' && GAME.duelView.glintsUp().includes('heavy')) n.glint = 1;
        // parried: it is open
        if (p && p.heavy && e.state === 'strike' && !e.struck){ player.parryT = 0.3; player.flinchT = 0; e.cutRes = null; e.seenStrike = true; }
        else if (e.seenStrike && e.state !== 'strike'){ e.seenStrike = false; if (e.cutRes === 'parried'){ n.parried++; if (e.wideUntil > G.gt + 0.5) n.open++; } } }
      if (Math.hypot(T.P().x, T.P().z) > 9){ const ox = T.P().x, oz = T.P().z; T.put(0, 0); for (const e of foes){ e.group.position.x -= ox; e.group.position.z -= oz; } }
    }); return n; };
    T.empty(); out.power = watch([T.foe('djemso', 'knight')], 90); T.empty(); out.novice = watch([T.foe('djemso', 'initiate')], 40);
    T.empty(); const three = [T.foe('djemso', 'knight', -3, 4), T.foe('djemso', 'knight', 3, 4), T.foe('shien', 'knight', 0, 5)]; for (const e of three) e.heavyNext = 1e9; T.step(120); for (const e of three) e.heavyNext = 0; out.crowd = watch(three, 30);
    const J = JSON.stringify(out); T.need(out.power.heavy >= 3 && out.power.heavy < out.power.turns * 0.8, 'heavies, with lighter turns between: ' + J); T.need(!out.power.tricks, 'a heavy is an honest cut: ' + J); T.need(out.power.wind > 0.7, 'its wind-up should be long: ' + J);
    T.need(out.power.glint, 'no mark on its blade: ' + J); T.need(out.power.parried >= 2 && out.power.open === out.power.parried, 'a parried heavy should leave it open: ' + J); T.need(!out.novice.heavy && !out.crowd.heavy, 'not from an initiate nor in a crowd: ' + J); return out;
  },
  cutoff: () => {
    const { player } = GAME, out = {}; T.empty(); const e = T.foe('djemso', 'knight'); e.aiHold = true;
    const into = (st, heavy, dir = 'left') => { T.step(60); e.breath = e.breathMax; e.winded = false; e.posture = 0; e.dodgeT = e.stunT = 0; e.wideUntil = 0; e.state = 'windup'; e.wu = 0.8; e.st = st; e.plan = { side: 'H', cut: 'overhead', c: GAME.duel.FOE_CUTS.overhead, heavy, hitK: 0.5, swingMul: 1, dmg: 1 };
      e.group.position.set(0, 0, 2); e.group.rotation.y = Math.PI; T.put(0, 0); player.swing = { t: 0.1, dur: 0.4, step: 0, weigh: 'light', dir, pat: { ang: 0, h: 'mid', line: 'R' } }; const res = GAME.duel.duelDefend(e, 'R', 'cut', false, null); player.swing = null; return { res, state: e.state }; };
    out.early = into(0.5, true); out.late = into(0.05, true); out.plain = into(0.5, false); out.bare = into(0.5, true, 'neutral');
    // its heavy only blocked: one light cut follows, and no more; parried or landed, none
    const then = (res) => { e.breath = e.breathMax; e.state = 'strike'; e.cutRes = res; e.plan = { side: 'H', cut: 'overhead', c: GAME.duel.FOE_CUTS.overhead, heavy: true, chain: 0, n: 0, hitK: 0.5, swingMul: 1, dmg: 1.6 };
      const first = GAME.duel.chainNext(e), light = !e.plan.heavy && !e.plan.fin; e.cutRes = 'blocked'; return [first, light, GAME.duel.chainNext(e)].join(); };
    out.follow = [then('blocked'), then('hit')]; T.need(out.follow[0] === 'true,true,false' && out.follow[1].startsWith('false'), 'one light cut after a heavy you blocked: ' + out.follow);
    T.need(out.early.state === 'recover' && [out.late, out.plain, out.bare].every(o => o.state === 'windup'), 'only an aimed cut in good time breaks off only a heavy: ' + JSON.stringify(out)); return out;
  },
};
const jobs = Object.keys(CASES).filter(k => !ONLY || ONLY.includes(k));
await Promise.all(Array.from({ length: +(process.env.PAGES || 2) }).map(async () => {
  for (let k; (k = jobs.shift());){
    try {
      const page = await steppedPage(browser, 'jedi', errors); await page.evaluate(setup);
      console.log('ok   ' + k + ' ' + JSON.stringify(await page.evaluate(CASES[k]))); await page.close();
    } catch(e){ bad++; console.log('FAIL ' + k + ': ' + e.message.split('\n')[0]); }
  }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nHEAVY STAGGER SMOKE: FAILED' : '\nHEAVY STAGGER SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
