// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A DUELLIST'S PUSH AND PULL (src/enemies/foe-cast.js), on the BUILT game stepped by hand: who uses which, when, what beats it, how far
// it moves you by the gap in Force Level, and only one of them at a time.
//   ONLY=who,crowd,pull,dash,break,barrier,guard,gap,pair,mirror,training,gunner runs just those.
//   npm run build && npm run smoke:foe-force
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player, enemies } = GAME;
  T.empty = () => { for (const o of [...enemies]) o.dead = true; T.step(100); T.put(0, 0); if (GAME.squad && GAME.squad.clearSquad) GAME.squad.clearSquad(); player.blockHeld = false; player.barrierT = 0; G.sbForceLevel = 4; };
  T.foe = (rank, x = 0, z = 2.4, form = 'djemso') => {
    G.sbFoeForm = form; G.sbFoeRank = rank;
    GAME.spawnEnemy('acolyte', T.P().clone().set(x, 0, z)); const e = enemies.at(-1);
    G.sbFoeForm = G.sbFoeRank = null; e.hp = e.maxHp = 1e4; T.until(() => e.state !== 'spawn', 400); return e;
  };
  T.face = (e) => { const p = e.group.position; G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z); };
  // stand `d` m off it for `secs`, wherever it goes, and count what it reaches for
  T.stay = (foes, d, secs, each) => {
    const n = { push: 0, pull: 0, both: 0 }, was = new Map(foes.map(e => [e, e.castN || 0])); let hand = 0;
    T.step(secs * 60, () => {
      T.face(foes[0]); player.stam = 100; player.flinchT = 0; if (!player.thrown && !foes.some(e => e.state === 'cast')) T.by(foes[0], d);
      const p = T.P(); if (Math.hypot(p.x, p.z) > 8 && !player.thrown){ const ox = p.x, oz = p.z; T.put(0, 0); for (const e of foes){ e.group.position.x -= ox; e.group.position.z -= oz; } }
      for (const e of foes){ e.breath = 1e3; e.posture = 0; e.openUntil = e.wideUntil = 0; if ((e.castN || 0) > was.get(e)){ was.set(e, e.castN); if (e.cst) n[e.cst.id]++; } }
      hand = foes.filter(e => e.state === 'cast').length; if (hand > 1 || hand && foes.some(e => e.state === 'strike')) n.both++;
      if (each) each(n);
    });
    return n;
  };
  // one asked for by name, from `d` m · during(k): every frame of the wind-up, k 0 to 1. How far it moved him, away (+) or in (-)
  // (on a clear lane of floor: some rooms have a wall at your back in the middle)
  T.lane = () => { for (let r = 0; r < 24; r += 2) for (const x of [r, -r]) for (const z of [0, 4, -4, 8, -8]){ let ok = true; for (let s = -7; s <= 9 && ok; s++) ok = GAME.navClearance(x, z + s) > 1.2; if (ok) return { x, z }; } return { x: 0, z: 0 }; };
  T.cast = (e, id, d, during) => {
    const O = T.at || (T.at = T.lane());
    T.until(() => e.state === 'chase' && !player.thrown, 900, () => { player.flinchT = 0; }); T.put(O.x, O.z); e.group.position.set(O.x, 0, O.z + d); e.group.rotation.y = Math.PI; T.face(e); player.hp = 100; player.flinchT = 0; T.tough = false; player.dashT = 0;
    GAME.foeCast(e, id, e.hero); const seen = [];
    T.until(() => { if (e.cst && !e.cst.gone && during) during(e.cst.t / e.cst.wind); return e.state !== 'cast'; }, 200, () => { if (seen.at(-1) !== e.state) seen.push(e.state); });
    T.tough = true; const out = { state: e.state, moved: +(O.z - T.P().z).toFixed(2), hurt: +(100 - player.hp).toFixed(1) }; return out;
  };
};
const CASES = {
  who: () => {
    const out = {};
    for (const [rank, d] of [['initiate', 2.4], ['initiate', 7.5], ['adept', 7.5]]){ T.empty(); const e = T.foe(rank, 0, d); const o = out[rank + ' ' + d] = T.stay([e], d, 45); T.need(!o.push && !o.pull, rank + ' at ' + d + ' m should not: ' + JSON.stringify(out)); }
    return out;
  },
  crowd: () => {
    const out = {}; T.empty(); let e = T.foe('adept'); out.adept = T.stay([e], 2.4, 60); T.empty(); e = T.foe('knight'); out.knight = T.stay([e], 2.4, 60);
    for (const k in out){ T.need(out[k].push >= 2 && !out[k].pull, 'stood on, it should shove you off: ' + JSON.stringify(out)); T.need(out[k].push <= 7, 'too often: ' + JSON.stringify(out)); }
    return out;
  },
  pull: () => {
    T.empty(); const e = T.foe('knight', 0, 7.5), out = { much: T.stay([e], 7.5, 60) }; T.need(out.much.pull >= 2 && out.much.pull <= 7, 'stood off from, it should drag you in: ' + JSON.stringify(out));
    out.one = T.cast(e, 'pull', 8); T.need(out.one.moved < -4.5 && out.one.state === 'windup', 'dragged in, and into a cut: ' + JSON.stringify(out)); return out;
  },
  // out of it by a dash as it goes, or by not being where the hand is
  dash: () => {
    T.empty(); const e = T.foe('knight'), out = {}, { keys } = GAME;
    const roll = (at) => { let done = false; return (k) => { if (k >= at && !done){ done = true; keys.a = true; T.key('Shift', 'ShiftLeft'); keys.a = false; } }; };
    for (const [id, d] of [['push', 2.6], ['pull', 8]]){ const o = out[id] = T.cast(e, id, d, roll(0.86)); T.need(o.state === 'recover' && !o.hurt, 'a dash should beat the ' + id + ': ' + JSON.stringify(out)); T.need(e.openUntil > GAME.G.gt || e.wideUntil > GAME.G.gt, 'and leave it open: ' + id); }
    out.aside = T.cast(e, 'pull', 8, (k) => { if (k > 0.72) T.P().x += 0.12; }); T.need(out.aside.state === 'recover' && !out.aside.hurt, 'a few steps aside should beat the pull: ' + JSON.stringify(out));
    return out;
  },
  break: () => {
    const { G, player } = GAME, out = {}; T.empty(); const e = T.foe('master'); G.sbForceLevel = 1; G.unlocked.push = true;
    let done = false; out.push = T.cast(e, 'push', 2.8, (k) => { if (k > 0.4 && !done){ done = true; player.force = 100; player.cds.push = 0; GAME.forcePush(); } }); out.open = e.wideUntil > G.gt;
    T.need(out.push.state === 'recover' && out.open && !out.push.hurt, 'your own push should break it, even from far below him: ' + JSON.stringify(out));
    const hit = (n, o) => { let d = false; return (k) => { if (k > 0.4 && !d){ d = true; GAME.damageEnemy(e, n, T.P().clone().set(0, 0, 1), 1, false, false, o); } }; };
    out.cut = T.cast(e, 'push', 2.8, hit(10, { blade: true })); T.need(out.cut.state === 'recover' && !out.cut.hurt, 'a cut should break it: ' + JSON.stringify(out));
    out.graze = T.cast(e, 'push', 2.8, hit(10)); T.need(out.graze.hurt > 0, 'one small shot should not: ' + JSON.stringify(out));
    out.shots = T.cast(e, 'push', 2.8, hit(e.maxHp * 0.08)); T.need(!out.shots.hurt, 'enough of them should: ' + JSON.stringify(out)); return out;
  },
  barrier: () => { T.empty(); const e = T.foe('knight'), o = T.cast(e, 'push', 2.8, () => { GAME.player.barrierT = 2; }); GAME.player.barrierT = 0; T.need(!o.hurt && Math.abs(o.moved) < 0.5, 'the Barrier should hold it off: ' + JSON.stringify(o)); return o; },
  // a held guard is no answer to it (the red tell says so)
  guard: () => { const { player } = GAME; T.empty(); const e = T.foe('knight'), m = (t) => document.dispatchEvent(new MouseEvent(t, { button: 2, bubbles: true })); let up = 0; const o = T.cast(e, 'push', 2.8, (k) => { if (!up) m('mousedown'); up = player.blockHeld ? 2 : 1; }); m('mouseup'); T.need(up === 2 && o.moved > 1.5, 'a held guard should not stop it: ' + JSON.stringify({ up, ...o }));
    // nor does a parry, and the blade doesn't go to catch what isn't a blade
    let caught = false; const q = T.cast(e, 'push', 2.8, () => { player.parryT = player.parryOpen = 0.3; caught ||= !!(player.deflectAnim && !player.deflectAnim.hold); }); caught ||= !!(player.deflectAnim && !player.deflectAnim.hold); player.parryT = 0; T.need(q.moved > 1.5 && !caught, 'a parry should not turn it: ' + JSON.stringify({ caught, ...q })); const by = GAME.G.readout.lastSrc; T.need(by === 'acolyte', 'put down to ' + by); return { held: o, parry: q, by }; },
  gap: () => {
    const out = {}; T.empty(); const e = T.foe('knight'); for (const lv of [1, 5, 10]){ GAME.G.sbForceLevel = lv; T.until(() => GAME.forceLevel ? GAME.forceLevel() === lv : true, 5); out[lv] = T.cast(e, 'push', 2.6); }
    T.need(out[1].moved > out[5].moved + 0.8 && out[5].moved > out[10].moved + 0.8 && out[10].moved > 0.8, 'the further above you he is, the further you go: ' + JSON.stringify(out)); T.need(out[1].moved < 6.5 && out[1].hurt < 25, 'too much: ' + JSON.stringify(out)); return out;
  },
  pair: () => { T.empty(); const a = T.foe('knight', -1, 2.4), b = T.foe('master', 1, 2.4), o = T.stay([a, b], 2.4, 90); T.need(o.push >= 3 && !o.both, 'one at a time, and nobody cutting meanwhile: ' + JSON.stringify(o)); return o; },
  // the practice ring's mirror: both, moved but never scored on by them, and your own push or a cut breaks it there too
  mirror: () => {
    const { G, player, enemies, duel } = GAME; T.empty(); T.at = null; const O = T.lane(); T.put(O.x, O.z); duel.practice('timed'); T.until(() => G.duel && G.duel.phase === 'fight', 1200); T.need(G.duel && G.duel.phase === 'fight', 'the match never began'); T.step(5);
    const e = enemies.find(o => o.duelMirror), out = {}, R = duel.info().M.ring, hits = () => duel.info().M.hits.join();
    const go = (id, d, during) => {
      T.until(() => e.state === 'chase' && !player.thrown, 600, () => { player.hp = 100; }); e.stunT = 0; T.put(R.x, R.z - (id === 'pull' ? 4 : 1)); const z = T.P().z; e.group.position.set(R.x, 0, z + d); e.group.rotation.y = Math.PI; T.face(e); player.flinchT = 0; const was = hits();
      GAME.foeCast(e, id, e.hero); T.until(() => { if (e.cst && !e.cst.gone && during) during(e.cst.t / e.cst.wind); return e.state !== 'cast'; }, 200); return { state: e.state, moved: +(z - T.P().z).toFixed(2), scored: hits() !== was };
    };
    out.push = go('push', 2.6); T.need(out.push.moved > 2 && !out.push.scored, 'it should shove you and score nothing: ' + JSON.stringify(out));
    out.pull = go('pull', 7); T.need(out.pull.moved < -3 && !out.pull.scored, 'it should drag you in and score nothing: ' + JSON.stringify(out));
    let done = false; out.back = go('push', 2.6, (k) => { if (k > 0.4 && !done){ done = true; player.force = 100; player.cds.push = 0; GAME.forcePush(); } }); T.need(Math.abs(out.back.moved) < 1 && out.back.state !== 'cast', 'your push should break it: ' + JSON.stringify(out));
    { T.until(() => e.state === 'chase' && !player.thrown, 600); T.put(R.x, R.z - R.r + 1.5); e.group.position.set(R.x, 0, R.z - R.r + 4); e.group.rotation.y = Math.PI; GAME.foeCast(e, 'push', e.hero); T.step(80); out.edge = +Math.hypot(T.P().x - R.x, T.P().z - R.z).toFixed(1); T.need(out.edge <= R.r, 'it shoved you out of the ring: ' + JSON.stringify(out)); }
    // left to itself, stood on: it thinks of it on its own
    const n = e.castN || 0; e.castNext = 0; T.until(() => (e.castN || 0) > n || !G.duel, 1500, () => { if (G.duel && G.duel.phase === 'fight' && !player.thrown && e.state === 'chase'){ e.openUntil = e.wideUntil = 0; T.by(e, 2.4); T.face(e); } }); T.need((e.castN || 0) > n, 'it never used it by itself: ' + JSON.stringify(out)); out.own = true; duel.leave(); return out;
  },
  // a lesson's real acolyte has it, its sparring partner never
  training: () => {
    const { G } = GAME; T.empty(); G.training = true; const e = T.foe('adept'), out = { real: T.stay([e], 2.4, 45) }; T.empty(); const s = T.foe('knight'); s.sparring = true; out.partner = T.stay([s], 2.4, 40); G.training = false;
    T.need(out.real.push >= 1, 'the acolyte you meet for real should push: ' + JSON.stringify(out)); T.need(!out.partner.push && !out.partner.pull, 'a sparring partner should not: ' + JSON.stringify(out)); return out;
  },
  gunner: () => {
    T.empty(); const e = T.foe('knight', 0, 7.5), out = { much: T.stay([e], 7.5, 60) }; T.need(out.much.pull >= 1, 'him too: ' + JSON.stringify(out));
    out.push = T.cast(e, 'push', 2.6); T.need(out.push.moved > 2 && out.push.moved < 5, 'shoved like a hero of his own level: ' + JSON.stringify(out)); out.pull = T.cast(e, 'pull', 8); T.need(out.pull.moved < -4, 'dragged in: ' + JSON.stringify(out)); return out;
  },
};
const jobs = Object.keys(CASES).filter(k => !ONLY || ONLY.includes(k)).flatMap(k => k === 'gunner' ? [[k, 'mando'], [k, 'trooper']] : [[k, 'jedi']]);
await Promise.all(Array.from({ length: +(process.env.PAGES || 2) }).map(async () => {
  for (let j; (j = jobs.shift());){
    const [k, hero] = j, name = k + (hero === 'jedi' ? '' : ' ' + hero);
    try {
      const page = await steppedPage(browser, hero, errors); await page.evaluate(setup);
      console.log('ok   ' + name + ' ' + JSON.stringify(await page.evaluate(CASES[k]))); await page.close();
    } catch(e){ bad++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); }
  }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nFOE FORCE SMOKE: FAILED' : '\nFOE FORCE SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
