// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW YOUR FRIENDS THINK (src/allies/minds.js, src/data/ally-minds.js), on the BUILT game stepped by hand: each kind does what
// it is for, everyone looks after themselves and each other, and an order still comes first.   ONLY=mando runs just that
//   npm run build && npm run smoke:allies
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, squad, enemies } = GAME, V = (x, y, z) => T.P().clone().set(x, y, z);
  window.A = {
    V, all: () => squad.allies,
    // the hero in the middle of an empty room, looking up it, with `n` friends at his sides
    ready(n, cls, spots = [[-3, -1], [3, -1], [-5, -2], [5, -2]]){
      T.clear(); squad.clearSquad(); G.spawnQueue.length = 0; T.step(30); T.put(0, 10); G.yaw = Math.PI; T.tough = true;
      for (let i = 0; i < n; i++) squad.addSquadmate({ x: spots[i][0], z: 10 + spots[i][1] }, cls ? { def: squad.heroAllyDef(cls), cap: 99 } : undefined);
      T.step(20); T.need(squad.allies.length === n, 'the squad came up short: ' + squad.allies.length); return squad.allies;
    },
    foe(type, x, z, hp){ GAME.spawnEnemy(type, V(x, 0, z), {}); const e = enemies.at(-1); if (hp) e.hp = e.maxHp = hp; return e; },
    near: (a, p) => Math.hypot(a.group.position.x - p.x, a.group.position.z - p.z),
    // a Jedi the mission walks: cuts who comes, catches what is shot
    guard(a){
      const p = a.group.position, fx = Math.sin(a.wantYaw), fz = Math.cos(a.wantYaw); T.clear(); GAME.G.spawnQueue.length = 0;
      const e = A.foe('grunt', p.x - fx * 2, p.z - fz * 2, 30); T.need(T.until(() => e.dead, 900, () => T.put(p.x + fz * 5, p.z - fx * 5)), 'nobody was cut down (' + a.cuts + ' cuts)');
      const g = A.foe('blaster', p.x - fx * 6, p.z - fz * 6, 9e3), n = a.bolts; T.step(20);
      const q = g.group.position, d = V(p.x - q.x, 0, p.z - q.z).normalize(); GAME.fireBolt(V(q.x + d.x, 1.3, q.z + d.z), d, 26, 10, false, true, g);
      T.need(T.until(() => a.bolts > n, 120), 'the bolt went by'); T.clear();
    },
    grenade(x, z){ GAME.tactics.throwGrenade(A.foe0, V(x + 6, 1.6, z), V(x, 0, z), false); return GAME.tactics.grenades.at(-1); },
  };
};
const PLAYS = {
  trooper: ['jedi', {
    'runs from a detonator': () => { const [a] = A.ready(1); A.foe0 = A.foe('grenadier', 0, -14, 9e3); T.step(60); const p = a.group.position.clone(), g = A.grenade(p.x, p.z); T.need(T.until(() => a.dodge, 200), 'it never saw it'); T.until(() => g.fuse <= 0.05, 300); T.need(A.near(a, g.ball.position) > g.R * 0.9, 'still beside it: ' + A.near(a, g.ball.position).toFixed(1) + ' m'); },
    'drops back when hurt': () => { const [a] = A.ready(1); const e = A.foe('blaster', 0, -6, 9e3); T.step(60); a.hp = a.maxHp * 0.36; GAME.squad.hurtAlly(a, 1, e.group.position); T.need(T.until(() => a.fall, 120), 'it fought on'); T.need(GAME.squad.engageCode(a) === 3, 'the HUD says something else'); },
    'picks a friend up': () => { const [a, b] = A.ready(2); A.foe('blaster', 0, -12, 9e3); T.step(30); GAME.squad.hurtAlly(a, 9e4, A.V(0, 0, 0)); T.need(a.state === 'down', 'not down'); T.need(T.until(() => b.ord.kind === 'revive', 600, () => { b.hp = b.maxHp; }), 'nobody went'); T.need(T.until(() => a.state !== 'down', 900, () => { b.hp = b.maxHp; }), 'nobody got him up'); },
    'a hand with a big one, never the last of it': () => { A.ready(4); const e = A.foe('brute', 0, 0); T.step(30); const h = e.hp; T.step(1500); T.need(!e.dead && e.hp < h, 'health ' + h + ' to ' + e.hp + (e.dead ? ' (dead)' : '')); T.need(e.hp > e.maxHp * 0.15, 'they took it too low: ' + (e.hp / e.maxHp).toFixed(2)); },
    'troopers before the big one': () => { A.ready(3); A.foe('brute', 0, 2, 9e3); const e = A.foe('blaster', 2, -4, 9e3); T.step(120); T.need(A.all().every(a => !a.target || a.target === e), 'one is on the brute with a trooper up'); },
  }],
  // (the orders are the trooper's alone)
  orders: ['trooper', {
    'an order comes before dropping back': () => { const [a] = A.ready(1); const e = A.foe('blaster', 0, -6, 9e3); GAME.squad.giveOrder('hold'); T.step(60); T.need(a.ord.kind === 'hold', 'no HOLD: ' + a.ord.kind); a.hp = a.maxHp * 0.36; GAME.squad.hurtAlly(a, 1, e.group.position); T.step(120); T.need(!a.fall, 'it left its post'); },
  }],
  unasked: ['jedi', {
    'takes no orders from a Jedi': () => { const [a] = A.ready(1); T.need(GAME.squad.giveOrder('hold') === false && a.ord.kind === 'follow', 'it took one: ' + a.ord.kind); T.key('h', 'KeyH'); T.step(30); T.need(!GAME.squad.wheelOpen() && a.ord.kind === 'follow', 'the wheel opened'); },
    'holds a post nobody is on': () => { A.ready(3); const at = [8, 2]; const stand = () => A.all().filter(a => A.near(a, { x: 8, z: 2 }) < 3).length; T.need(T.until(() => stand() === 2, 900, () => GAME.squad.squadWanted(at[0], at[1], 3)), stand() + ' on it'); T.put(8, 2); T.step(200, () => { GAME.squad.squadWanted(at[0], at[1], 3); }); T.put(-2, 12); T.need(T.until(() => stand() === 0, 900), 'they stayed on it'); },
  }],
  mando: ['mando', {
    'burns whoever is in its face': () => { const [a] = A.ready(1); a.flameAt = 0; const e = A.foe('grunt', a.group.position.x, a.group.position.z - 3, 900); /* (it steps back from whoever closes in: they stay in its face) */ T.need(T.until(() => a.flameT > 0, 500, () => { const p = a.group.position, y = a.group.rotation.y; a.hp = a.maxHp; e.group.position.set(p.x + Math.sin(y) * 2, 0, p.z + Math.cos(y) * 2); }), 'no flame'); const h = e.hp; T.step(40); T.need(e.hp < h, 'the fire does nothing'); },
    'jumps, and lands': () => { const [a] = A.ready(1); a.jumpAt = 0; T.put(0, -14); T.need(T.until(() => a.jetY > 0.8, 400), 'it stayed on the floor'); T.need(T.until(() => !a.jet, 200), 'it never came down'); T.step(5); T.need(a.group.position.y < 0.3, 'left hanging at ' + a.group.position.y); },
  }],
  jedi: ['jedi', {
    'throws a detonator back': () => { const [a] = A.ready(1, 'hero-jedi'); A.foe0 = A.foe('grenadier', 0, -10, 9e3); T.step(40); const p = a.group.position, g = A.grenade(p.x + 0.4, p.z - 0.6); T.need(T.until(() => g.byAlly === a, 300), 'it let it lie'); },
    'goes out for a lone gunman': () => { const [a] = A.ready(1, 'hero-jedi'); const e = A.foe('blaster', 0, -11, 9e3); e.t = { ...e.t, speed: 0 }; T.need(T.until(() => a.target === e && A.near(a, e.group.position) < 4, 900, () => { a.hp = a.maxHp; }), 'it stood by, ' + A.near(a, e.group.position).toFixed(1) + ' m off'); },
    'a big one turns to it': () => { const [a] = A.ready(1, 'hero-jedi'); const e = A.foe('brute', 0, 4, 9e3); T.need(T.until(() => e.drawBy === a, 900, () => { a.hp = a.maxHp; }), 'it never drew it'); },
  }],
  // one code poses you, whoever you change into and the heroes the game plays beside you (player/stand-in.js): what it remembers of one is no use to the next
  body: ['jedi', {
    'whole after every change of hero': () => {
      const { G, player } = GAME, N = { jedi: '1', mando: '2', trooper: '3' }, turn = h => { T.key(N[h], 'Digit' + N[h]); T.step(2); T.need(G.hero === h, 'still the ' + G.hero); };
      A.ready(0); for (const [a, b] of [['mando', 'jedi'], ['jedi', 'trooper'], ['trooper', 'jedi'], ['jedi', 'mando'], ['mando', 'trooper'], ['trooper', 'mando'], ['mando', 'jedi']]) for (const busy of [false, true]){
        turn(a); T.step(20); if (busy){ T.press(3); T.step(6); } turn(b); T.step(30); let bad = 0; player.rig.hips.traverse(o => { if (!Number.isFinite(o.position.y + o.quaternion.w)) bad++; }); T.need(!bad, a + ' to ' + b + (busy ? ' in a blow' : '') + ': ' + bad + ' of his joints are nowhere');
      }
    },
    'stands on your own feet with a Jedi beside you': () => {
      const { G, player } = GAME, R = player.rig, random = Math.random, on = (k, d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: k, code: 'KeyW', bubbles: true })); Math.random = () => 0.5;
      const run = n => { const [a] = A.ready(n, 'hero-jedi', [[1.3, 0.2]]), rec = []; T.put(0, 0); G.gt = 5e3; player.faceYaw = G.yaw = 0; const look = () => { const p = T.P(); if (a) a.group.position.set(p.x + 1.3, a.group.position.y, p.z + 0.2); rec.push([R.legL, R.legR].map(l => l.ank.getWorldPosition(A.V(0, 0, 0)).sub(p))); }; T.step(30, look); on('w', true); T.step(40, look); on('w', false); T.step(50, look); return rec; };
      try { run(0); const alone = run(0), beside = run(1); let far = 0; alone.forEach((f, i) => f.forEach((v, k) => { far = Math.max(far, v.distanceTo(beside[i][k])); })); T.need(far < 0.05, 'your foot goes ' + far.toFixed(2) + ' m off because he is there'); } finally { Math.random = random; }
    },
  }],
  // the Jedi a mission walks across the field fight too (src/allies/guardian.js), and Vael at the academy
  guardian: ['jedi', {
    'Vael guards the children': () => { T.start('chains', 1); T.until(() => T.S().A, 300); A.guard(T.S().A); GAME.G.spawnQueue.length = 0; const s = T.M().s; T.need(s.kids.every(k => !(k.down > 0)), 'a child is down'); },
    'Kast fights her way out': () => { T.start('order66', 2); const v = T.M().vip; T.need(v.guard, 'she has no blade'); T.step(30); A.guard(v.guard); const d = T.M().s.d; T.clear(); T.need(T.until(() => T.M().s.d > d + 1, 900, () => { T.clear(); GAME.G.spawnQueue.length = 0; T.by(v.g.position, 3); }), 'she never walked on'); },
    'Kast is gone with the mission': () => { const g = T.M().vip.g; T.start('refuge', 0); T.need(!T.M().vip && !g.parent, 'she is still on the field'); },
    'Vael fights at the academy': () => {
      const { G, squad } = GAME; GAME.startCampaign(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'mustafar')); G.mode = 'play'; T.step(60);
      const V = () => squad.allies.find(a => a.name === 'MASTER VAEL'), a = V(); T.need(a && a.role.melee && a.hb, 'he is not at your side');
      GAME.G.reviveLeft = 3; T.need(!squad.heroCanGoDown(), 'he gives you a second chance the mission never had');
      T.put(0, 12); T.step(120); T.clear(); const p = a.group.position, e = A.foe('grunt', p.x + 3, p.z); e.hp = 1; T.need(T.until(() => e.dead, 600), 'he let it be');
      T.need(V(), 'he left before the last ship');   // (where he goes from here: smoke:ilsa, the last ship)
    },
  }],
};
for (const [kind, [hero, tests]] of Object.entries(PLAYS)){
  if (ONLY && !ONLY.includes(kind)) continue;
  const page = await steppedPage(browser, hero, errors); await page.evaluate(setup);
  for (const [name, fn] of Object.entries(tests)){
    const err = await page.evaluate(`(() => { try { (${fn})(); return null; } catch(e){ return e.message; } })()`);
    if (err) bad++;
    console.log((err ? 'FAIL ' : 'ok   ') + kind + ': ' + name + (err ? ' · ' + err : ''));
  }
  await page.close();
}
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nALLIES SMOKE: FAILED' : '\nALLIES SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
