// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SITH'S FOUR POWERS (data/force-sides.js), on the BUILT game stepped by hand in the sandbox:
//   · the SIDE switch hands every pair over and back, and V, X, R and C then do the other half
//   · DREAD: the rank and file run, a weaker duellist falters, one as strong stands; nobody who runs gives up
//   · DRAIN: heals by what it takes, costs nothing without a victim, ends when he swings
//   · LIGHTNING: only for as long as R is down, burns him past its safe time and never kills him; Judgement still never costs him health
//   · CHOKE: one held where he stood and hurt, the others backing off; F still throws him
//   npm run build && npm run smoke:sith-powers
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

let failed = false;
const errors = [], check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
const browser = await launchSimBrowser();
try {
  const page = await steppedPage(browser, 'jedi', errors);
  const r = await page.evaluate(() => {
    const { G, player: p, enemies } = GAME, V = (x, z) => T.P().clone().set(x, 0, z), out = {};
    const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true }));
    const side = (s) => document.querySelector(`#sbpside [data-pside="${s}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const own = () => ['barrier', 'mend', 'slam', 'judge', 'dread', 'drain', 'lightning'].filter(k => G.unlocked[k]).join(' ') + (p.up.graspMulti ? ' multi' : '') + (p.up.choke ? ' choke' : '');
    const ready = (lv = 6) => {
      G.sbForceLevel = G.forceLevel = lv; G.mastery = {}; G.stance = 'shiicho'; for (const k of 'vxrcf') key(k, false); GAME.sandboxClear(); T.step(4);
      T.put(0, 0); G.yaw = p.faceYaw = Math.PI; G.pitch = 0.1; p.force = 100; p.hp = 100; p.holstered = false; p.manualDraw = true; for (const k in p.cds) p.cds[k] = 0;
    };
    const foe = (type, x, z, dummy) => { GAME.spawnEnemy(type, V(x, z)); const e = enemies.at(-1); e.hp = e.maxHp = 4000; e.dummy = !!dummy; e.home = V(x, z); return e; };
    const settle = (L, n = 35) => { const at = L.map(e => [e.group.position.x, e.group.position.z]); T.step(n); L.forEach((e, i) => e.group.position.set(at[i][0], e.group.position.y, at[i][1])); T.put(0, 0); G.yaw = p.faceYaw = Math.PI; p.hp = 100; p.force = 100; p.flinchT = 0; };
    const far = (e) => Math.hypot(e.group.position.x - T.P().x, e.group.position.z - T.P().z);
    T.tough = false; G.sandboxGod = false;
    ready(); side('jedi'); out.jedi = own(); side('sith'); out.sith = own();

    // DREAD
    ready(6); let L = [foe('grunt', -2, -4), foe('grunt', 2, -4), foe('grunt', 0, -6)]; settle(L);
    const d0 = L.map(far); p.hp = 100; key('v', true); key('v', false);
    let ran = new Set(), quit = 0; T.step(110, () => { p.hp = 100; L.forEach(e => { if (e.routT > G.gt || e.state === 'rout') ran.add(e); if (e.state === 'yield') quit++; }); });
    out.dread = { paid: Math.round(100 - p.force), from: d0.map(x => +x.toFixed(1)), to: L.map(e => +far(e).toFixed(1)), quit, lasting: p.dreadT > 0, bubble: p.barrierT > 0 };
    out.duel = {};
    for (const [nm, lv, rank] of [['weaker', 9, 'adept'], ['stronger', 4, 'master']]){
      ready(lv); G.sbFoeRank = rank; const e = foe('acolyte', 0, -5); settle([e], 40); let shook = false;
      key('v', true); key('v', false); T.step(30, () => { p.hp = 100; if (e.state === 'stagger') shook = true; }); out.duel[nm] = shook; G.sbFoeRank = null;
    }

    // DRAIN
    const drain = (each) => { ready(6); const e = foe('grunt', 0, -5, true); settle([e]); p.hp = 40; const h = e.hp, f = p.force; key('x', true); key('x', false); let n = 0; T.step(130, (i) => { if (p.drainT > 0) n++; if (each) each(i); }); return { healed: Math.round(p.hp - 40), took: Math.round(h - e.hp), frames: n, max: GAME.player.hp > 100 }; };
    out.drain = drain();
    out.cut = drain((i) => { if (i === 20) T.press(2); });
    ready(6); p.hp = 40; const f0 = p.force; key('x', true); key('x', false); T.step(5); out.empty = { force: p.force >= f0 - 0.01, cd: p.cds.drain, on: p.drainT > 0 };

    // LIGHTNING
    const storm = (secs, hp = 100) => { ready(8); const M = [foe('grunt', -1.5, -6, true), foe('grunt', 1.5, -6, true)]; settle(M); p.hp = hp; const h = M.reduce((s, e) => s + e.hp, 0); let n = 0, low = hp; key('r', true); T.step(200, (i) => { if (i === Math.round(secs * 60)) key('r', false); if (p.judgeT > 0) n++; low = Math.min(low, p.hp); }); key('r', false); return { secs: +(n / 60).toFixed(2), took: Math.round(h - M.reduce((s, e) => s + e.hp, 0)), low: Math.round(low) }; };
    out.short = storm(0.7); out.long = storm(4); out.weak = storm(4, 14);

    // CHOKE
    ready(7); L = [foe('grunt', 0, -5), foe('grunt', -3, -6.5), foe('grunt', 3, -6.5)]; settle(L);
    const at = L[0].group.position.clone(), rest = L.slice(1), c0 = rest.map(e => e.group.position.distanceTo(at)); const h0 = L[0].hp;
    key('c', true); let up = 0, drift = 0, wide = 0; T.step(100, (i) => { p.hp = 100; if (i > 40 && p.grasp){ up = Math.max(up, L[0].group.position.y - at.y); drift = Math.max(drift, Math.hypot(L[0].group.position.x - at.x, L[0].group.position.z - at.z)); G.yaw += 0.004; } });
    wide = p.grasp ? p.grasp.bodies.length : 0;
    out.choke = { held: wide, up: +up.toFixed(2), drift: +drift.toFixed(2), took: Math.round(h0 - L[0].hp), awed: rest.filter(e => e.aweT > G.gt).length, c0: c0.map(x => +x.toFixed(1)), c1: rest.map(e => +e.group.position.distanceTo(at).toFixed(1)) };
    key('f', true); key('f', false); key('c', false); T.step(40); out.choke.thrown = +L[0].group.position.distanceTo(at).toFixed(1);

    // and back
    side('jedi'); out.back = own(); out.judge = storm(0.2);
    ready(6); key('v', true); key('v', false); T.step(5); out.barrier = p.barrierT > 0 && !(p.dreadT > 0);
    return out;
  });
  console.log(JSON.stringify(r));
  check(r.jedi.includes('barrier') && !/dread|drain|lightning|choke/.test(r.jedi) && /dread drain lightning choke/.test(r.sith) && !/barrier|mend|slam|judge|multi/.test(r.sith), 'the SIDE switch hands every pair over');
  check(r.back === 'barrier mend judge multi' && r.barrier, 'and back again');
  check(r.dread.lasting && !r.dread.bubble && r.dread.to.every((d, i) => d > r.dread.from[i] + 2) && !r.dread.quit, 'DREAD: the rank and file run from him, and nobody gives up');
  check(r.duel.weaker && !r.duel.stronger, 'DREAD: a weaker duellist falters, a stronger one stands');
  check(r.drain.healed >= 20 && r.drain.healed <= 45 && r.drain.took > 15, 'DRAIN: heals him and hurts them');
  check(r.cut.frames < r.drain.frames * 0.6 && r.cut.healed < r.drain.healed, 'DRAIN: a swing lets go of it');
  check(r.empty.force && !(r.empty.cd > 0) && !r.empty.on, 'DRAIN: nothing is spent with nobody in reach');
  check(r.short.secs < 0.9 && r.short.low === 100 && r.short.took > 0, 'LIGHTNING: only while R is down, and a short one is free');
  check(r.long.secs > 1.8 && r.long.low < 95 && r.long.low > 60 && r.long.took > r.short.took, 'LIGHTNING: held on to, it does more and burns him');
  check(r.weak.low >= 9 && r.weak.secs < r.long.secs, 'LIGHTNING: it never kills him');
  check(r.judge.low === 100 && r.judge.secs > 0.8, 'JUDGEMENT is as it was: a tap runs its course and costs no health');
  check(r.choke.held === 1 && r.choke.up > 0.4 && r.choke.drift < 0.7 && r.choke.took > 8, 'CHOKE: one, held where he stood, and hurt');
  check(r.choke.awed > 0 || r.choke.c1.some((d, i) => d > r.choke.c0[i] + 1), 'CHOKE: the others back away');
  check(r.choke.thrown > 3, 'CHOKE: F still throws him');
} finally { await browser.close(); }
check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
process.exit(failed ? 1 : 0);
