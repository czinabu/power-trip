// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A DUELLIST DOES WITH ITS TURN (src/enemies/duel-intent.js), on the BUILT game stepped by hand: it presses you for a reason and
// leaves itself open for it, swings round to the side your guard isn't on and cuts from there, and keeps out of a crowd's way.
//   ONLY=press,parry,circle,wait,pair,crowd,gunner runs just those.
//   npm run build && npm run smoke:duel-intent
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player, enemies } = GAME;
  T.empty = () => { for (const o of [...enemies]) o.dead = true; T.step(100); T.put(0, 0); if (GAME.squad && GAME.squad.clearSquad) GAME.squad.clearSquad(); player.blockHeld = false; };
  T.foe = (form, rank, x = 0, z = 4) => {
    G.sbFoeForm = form; G.sbFoeRank = rank;
    GAME.spawnEnemy('acolyte', T.P().clone().set(x, 0, z)); const e = enemies.at(-1);
    G.sbFoeForm = G.sbFoeRank = null; e.gearCd = 1e9; e.hp = e.maxHp = 1e5; T.until(() => e.state !== 'spawn', 400); return e;
  };
  /* `secs` of it. move(t): how fast the hero walks away from the first foe (m/s) · each(e): every frame. What the foes did: */
  T.watch = (foes, secs, move, each) => {
    const n = { turns: 0, press: 0, cuts: [], tricks: 0, open: 0, ended: 0, round: 0, same: 0, other: 0, most: 0, both: 0 }, st = new Map(foes.map(e => [e, { p: e.pressN || 0, c: e.circleN || 0 }]));
    T.step(secs * 60, (i) => {
      const a = foes[0].group.position, p = T.P(), dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1;
      G.yaw = Math.atan2(dx, dz); player.stam = 100; let on = 0;
      for (const e of foes){
        const s = st.get(e), pl = e.plan;
        e.breath = 1e3; e.posture = 0;
        if ((e.pressN || 0) > s.p){ s.p = e.pressN; n.press++; }
        if (e.press && e.press.until > G.gt && e.press.cuts || pl && pl.press) on++;
        if (pl && pl !== s.any){ s.any = pl; n.turns++; }
        // a press, cut by cut
        if (pl && pl.press && pl !== s.pl && pl !== s.was){ s.pl = s.was = pl; s.n = 0; if (pl.feint || pl.hold || pl.side === 'T' && pl.n === 1 && e.ff !== 'makashi') n.tricks++; }
        if (s.pl) s.n = Math.max(s.n, s.pl.n);
        if (s.pl && pl !== s.pl || s.pl && e.state === 'recover'){ n.cuts.push(s.n); n.ended++; if (e.wideUntil > G.gt) n.open++; s.pl = null; }
        // a swing round: how far, and where the cut then came from
        const P = e.plot && e.plot.kind === 'circle' ? e.plot : null;
        if (P){ if (P !== s.r){ s.r = P; n.round++; } n.most = Math.max(n.most, P.swept * 180 / Math.PI); s.want = P.s > 0 ? 'L' : 'R'; }
        else if (s.r && e.state === 'windup' && pl){ if (!pl.read) pl.side === s.want ? n.same++ : n.other++; s.r = null; }
        else if (s.r && !e.press) s.r = null;   // (you struck first)
        if (each) each(e, n);
      }
      if (on > 1) n.both++;
      const v = move ? move(i / 60) / 60 : 0;
      T.put(p.x - dx / d * v, p.z - dz / d * v);
      if (Math.hypot(p.x, p.z) > 9){ const ox = p.x, oz = p.z; T.put(0, 0); for (const e of foes){ e.group.position.x -= ox; e.group.position.z -= oz; } }   // (back to the middle, all of them)
    });
    return n;
  };
};
const backing = '(t) => 2.8';   // a steady walk backwards
const CASES = {
  press: (backing) => {
    const out = {}, back = eval(backing);
    T.empty(); const e = T.foe('ataru', 'knight');
    const eager = (o) => { o.plotNext = 0; };   // (no rest between ideas: more of them to count)
    out.still = T.watch([e], 60, null, eager); out.back = T.watch([e], 60, back, eager);
    const over = () => T.until(() => !e.press && !(e.plan && e.plan.press) && e.state === 'chase', 900); over();   // (one begun under the old rules is seen out)
    GAME.G.diff = 'padawan'; out.padawan = T.watch([e], 60, back, eager); GAME.G.diff = 'knight';
    for (const k of ['still', 'back', 'padawan']){ const o = out[k]; T.need(!o.tricks, k + ': a press with a trick in it ' + JSON.stringify(o)); T.need(k !== 'still' || o.ended - o.open <= 1, k + ': a press that left no opening ' + JSON.stringify(o)); }
    T.need(out.back.press >= 4 && out.back.press / out.back.turns > out.still.press / out.still.turns, 'giving ground should bring it on: ' + JSON.stringify(out));
    T.need(Math.max(...out.padawan.cuts) <= 2, 'Padawan should be gentler: ' + JSON.stringify(out));
    // sitting behind a guard all the while earns nothing
    over(); out.shut = T.watch([e], 40, null, (o) => { o.plotNext = 0; GAME.player.blockHeld = true; GAME.player.siegeT = 9; GAME.G.siegeAt = GAME.G.gt; }); GAME.player.blockHeld = false; GAME.player.siegeT = 0;
    T.need(out.shut.ended >= 3 && !out.shut.open, 'a guard held all the while should earn nothing: ' + JSON.stringify(out.shut));
    return out;
  },
  // a press you parry is over, and the foe is open there and then
  parry: () => {
    const { G, player } = GAME; T.empty(); const e = T.foe('djemso', 'knight'); let met = 0, open = 0;
    player.hp = 100;
    for (let i = 0; i < 12 && met < 4; i++){
      if (!T.until(() => e.plan && e.plan.press && e.state === 'strike' && !e.struck, 3600, () => { e.breath = 1e3; e.posture = 0; const p = e.group.position; G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z); T.put(0, 0); })) break;
      player.parryT = 0.5; let res = null; T.until(() => { player.parryT = 0.3; player.flinchT = 0; return e.state !== 'strike'; }, 60);
      if (e.cutRes === 'parried'){ met++; if (e.wideUntil > G.gt && e.state === 'recover') open++; e.cutRes = null; }
      player.parryT = 0;
    }
    T.need(met >= 2 && open === met, 'a parried press should leave it open: ' + JSON.stringify({ met, open })); return { met, open };
  },
  circle: () => {
    const out = {}; T.empty(); const e = T.foe('makashi', 'knight');
    out.fencer = T.watch([e], 90);
    T.need(out.fencer.round >= 4, 'the fencer hardly went round: ' + JSON.stringify(out));
    T.need(out.fencer.same >= 3 && !out.fencer.other, 'it should cut from the side it went to: ' + JSON.stringify(out));
    T.need(out.fencer.most < 62, 'it went too far round: ' + JSON.stringify(out));
    // and to the side the guard isn't on
    const { player } = GAME, sides = { L: 0, R: 0 }; let last = null;
    T.watch([e], 60, null, () => { const P = e.plot && e.plot.kind === 'circle' ? e.plot : null; if (P && P !== last) sides[P.s > 0 ? 'L' : 'R']++; last = P; player.blockHeld = true; player.siegeT = 0; GAME.keys.d = true; });
    GAME.keys.d = false; player.blockHeld = false; out.sides = sides;
    return out;
  },
  wait: (backing) => {
    const out = {}; T.empty(); const e = T.foe('soresu', 'master');
    out.still = T.watch([e], 60); out.back = T.watch([e], 60, eval(backing));
    T.need(!out.still.press && !out.back.press, 'Soresu should wait: ' + JSON.stringify(out));
    // until you cut at nothing
    const { G, player } = GAME; let t = 0; out.miss = T.watch([e], 60, null, () => { if (e.token && e.measT > 0 && !(player.atkT > 0) && G.gt - t > 1.5){ t = G.gt; G.yaw += Math.PI; T.down(); T.up(); } });
    T.need(out.miss.press >= 2, 'a miss should bring it on: ' + JSON.stringify(out)); return out;
  },
  pair: (backing) => { T.empty(); const a = T.foe('ataru', 'knight', -2, 4), b = T.foe('juyo', 'knight', 2, 4); GAME.G.diff = 'master'; const o = T.watch([a, b], 90, eval(backing)); GAME.G.diff = 'knight'; T.need(o.press >= 3 && !o.both, 'one at a time: ' + JSON.stringify(o)); return o; },
  crowd: (backing) => { T.empty(); const f = [T.foe('ataru', 'knight', -3, 4), T.foe('juyo', 'knight', 3, 4), T.foe('makashi', 'knight', 0, 5)]; T.step(120); const o = T.watch(f, 45, eval(backing)); T.need(o.press + o.round <= 1, 'three of them keep the crowd\'s order: ' + JSON.stringify(o)); return o; },
};
CASES.gunner = (backing) => { T.empty(); const e = T.foe('ataru', 'knight'), o = T.watch([e], 90, eval(backing)); T.need(o.press >= 2, 'it should press him too: ' + JSON.stringify(o)); return o; };
const jobs = Object.keys(CASES).filter(k => !ONLY || ONLY.includes(k)).flatMap(k => k === 'gunner' ? [[k, 'mando'], [k, 'trooper']] : [[k, 'jedi']]);
await Promise.all(Array.from({ length: +(process.env.PAGES || 2) }).map(async () => {
  for (let j; (j = jobs.shift());){
    const [k, hero] = j, name = k + (hero === 'jedi' ? '' : ' ' + hero);
    try {
      const page = await steppedPage(browser, hero, errors); await page.evaluate(setup);
      console.log('ok   ' + name + ' ' + JSON.stringify(await page.evaluate(CASES[k], backing))); await page.close();
    } catch(e){ bad++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); }
  }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nDUEL INTENT SMOKE: FAILED' : '\nDUEL INTENT SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
