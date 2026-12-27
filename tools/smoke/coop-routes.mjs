// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HERO ROUTES FOR TWO: the high line, the Force path and the squad positions (game/routes/, tools/smoke/routes.mjs) with
// a guest on them, on the BUILT game with the drawing off. Each of you sees the other on their own way, one's stones bear
// the other, a guest can send a squad the host's browser runs, and what a guest does on one counts among the host's foes.
// ONLY=path runs just that; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-routes

import { coopPair, need } from '../coop-pair.mjs';

const PORT = +(process.env.PEER_PORT || 9063), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const pair = await coopPair({ port: PORT, errors, install: () => {
  const { G, player, enemies, shared, solids, squad, routes } = GAME;
  const key = (type, k) => document.body.dispatchEvent(new KeyboardEvent(type, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true, cancelable: true }));
  C.R = () => shared.routes; C.offer = () => GAME.routesInfo().offer; C.mate = () => GAME.partnerMate(GAME.partnerInfo().all[0].slot);
  C.hold = (k) => key('keydown', k); C.free = (k) => key('keyup', k); C.tap = (k) => { C.hold(k); C.free(k); };
  C.face = (x, z) => { if (Math.hypot(x - C.P().x, z - C.P().z) > 0.6) G.yaw = Math.atan2(x - C.P().x, z - C.P().z); G.pitch = 0.1; };
  // the crosshair onto a point: a correction every time it's called (the lens sits off the shoulder)
  C.aim = (x, y, z) => { const c = GAME.camera.position, d = GAME.camera.getWorldDirection(c.clone()), a = Math.atan2(x - c.x, z - c.z) - Math.atan2(d.x, d.z), h = Math.hypot(x - c.x, z - c.z); G.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * 0.6; G.pitch -= (Math.atan2(y - c.y, h) - Math.atan2(d.y, Math.hypot(d.x, d.z))) * 0.6; };
  // the stones that are up on this screen
  C.stones = () => solids.filter(c => c.route && c.box && c.hx === routes.PATH.half && c.h > 1.2 && c.h - c.y0 < 1);
  // the host: nobody on the field but these, and the objective going nowhere
  C.mine = new Set(); C.only = () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !C.mine.has(e) && e.state !== 'spawn') GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); };
  C.bring = (kinds, spots, hp = 4000) => { C.mine = new Set(); kinds.forEach((k, i) => { const p = C.P().clone(); p.set(spots[i][0], 0, spots[i][1]); GAME.spawnEnemy(k, p); const e = enemies.at(-1); e.hp = e.maxHp = hp; C.mine.add(e); }); return [...C.mine].map(e => e.nid); };
  // somewhere on this map well away from (x, z)
  C.off = (x, z) => { let b = null; for (const s of C.R().stops){ const d = Math.hypot(s.x - x, s.z - z); if (!b || d > b.d) b = { d, x: s.x, z: s.z }; } C.put(b.x, b.z); };
  C.seen = {};
} });
const { until, each } = pair;
const alone = async () => { await pair.host.evaluate(() => { C.mine = new Set(); setInterval(() => C.only(), 60); }); };
const ground = (page) => until(page, () => !GAME.player.ride && GAME.player.grounded, 6, 'coming down');

const PLAYS = {
  // the Mandalorian guest goes up a mast and along the cable, lets go over the host's foes, and can't sit up there for good
  line: [['jedi', 'mando'], async () => {
    const { host, guest } = pair;
    const [mx, mz, mh, cx, cz] = await guest.evaluate(() => { const r = C.R(), c = [...r.cables].sort((a, b) => b.len - a.len)[0]; C.c = c; C.m = c.a; C.to = c.b; C.put(c.a.x + 1.8, c.a.z + 0.6); return [c.a.x, c.a.z, c.a.h, (c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2]; });
    await host.evaluate(([x, z]) => { C.off(x, z); C.seen = { winch: 0, line: 0, top: 0 }; C.each = () => { const h = C.mate(); if (!h || !h.line) return; C.seen[h.line[3] ? 'line' : 'winch']++; C.seen.top = Math.max(C.seen.top, h.pos.y); }; }, [mx, mz]);
    await until(guest, () => C.offer() === 'WINCH UP', 5, 'the mast offering the guest a way up'); await guest.evaluate(() => C.tap('f'));
    await until(guest, () => !GAME.player.ride && Math.abs(C.P().y - C.m.h) < 0.1, 5, 'the guest getting up it'); await until(host, `Math.abs(C.mate().pos.y - ${mh}) < 0.35`, 3, 'the guest being up there on the host\'s screen');
    need(await host.evaluate(() => C.seen.winch > 2), 'the host never saw a line on the way up');
    // three of the host's foes under the middle of the cable, and the guest comes down among them
    await host.evaluate(([x, z]) => { C.bring(['grunt', 'blaster', 'grunt'], [[x - 2, z], [x + 2, z + 1], [x, z - 2]]); C.seen.stun = new Set(); const go = C.each; C.each = () => { go(); for (const e of C.mine) if (e.state === 'stagger') C.seen.stun.add(e); }; }, [cx, cz]);
    await until(host, () => [...C.mine].every(e => e.state !== 'spawn'), 4, 'the foes on their feet');
    await guest.evaluate(() => { C.each = () => { C.face(C.to.x, C.to.z); }; }); await until(guest, () => C.offer() === 'RIDE THE LINE', 4, 'the deck offering the cable'); await guest.evaluate(() => { C.tap('f'); C.each = () => { const r = GAME.player.ride; if (r && r.kind === 'line' && r.s > C.c.len * 0.4){ C.each = null; C.tap(' '); } }; });
    await until(guest, () => !C.each, 6, 'the ride'); await ground(guest); need(await host.evaluate(() => C.seen.line > 3 && C.seen.top > 2.5), 'the host never saw the guest on the cable'); await until(host, () => C.seen.stun.size > 0, 3, 'the host\'s foes being caught out by the guest');
    // sat on a deck: one comes up, and it hurts
    await guest.evaluate(() => { C.put(C.m.x, C.m.z, C.m.h); C.tough = false; GAME.player.hp = 1000; C.seen.up = 0; C.each = () => { C.seen.up = Math.max(C.seen.up, GAME.tactics.grenades.length); GAME.player.hp = Math.max(GAME.player.hp, 500); }; });
    await until(guest, () => C.seen.up > 0, 16, 'one lobbed up at the guest, on the guest\'s screen'); await guest.evaluate(() => { C.tough = true; C.each = null; });
    return (await host.evaluate(() => C.seen.stun.size)) + ' caught as the guest landed';
  }],

  // the guest's stones come up, bear the host, and fall and fly on the host's screen too, at the host's foes; and the host's bear the guest
  path: [['jedi', 'jedi'], async () => {
    const { host, guest } = pair, took = [];
    for (const [me, other, who, them] of [[guest, host, 'guest', 'host'], [host, guest, 'host', 'guest']]){
      const st = await me.evaluate((i) => { const st = C.R().paths[i].stones; GAME.G.unlocked.path = true; GAME.player.force = 100; C.put(...st[0]); C.face(...st[1]); return st; }, who === 'guest' ? 0 : 1);
      // the other hero is stood where the second stone will come up: how high it takes them
      await other.evaluate((st) => { C.put(...st[1]); C.seen.top = C.seen.last = 0; C.each = () => { C.seen.top = Math.max(C.seen.top, C.P().y); C.seen.last = Math.max(C.seen.last, C.stones().length); }; }, st);
      await until(me, () => C.offer() === 'RAISE THE PATH', 5, `the path offering itself to the ${who}`);
      await me.evaluate((st) => { C.seen.far = 0; C.each = () => { const r = GAME.player.ride; if (r && r.n) C.seen.far = Math.max(C.seen.far, r.n.k); C.face(...(st[C.seen.far + 1] || [0, 0])); if (C.seen.far >= 2 && !r) C.free('w'); }; C.tap('f'); C.hold('w'); }, st);
      await until(other, () => C.seen.top > 1.8, 5, `the ${them} going up with one of the ${who}'s`); await other.evaluate((st) => { C.face(...st[2]); C.hold('w'); }, st);
      await until(me, () => C.seen.far >= 2, 12, `the ${who} running on`);
      await until(other, `C.P().y > 1.5 && Math.hypot(C.P().x - ${st[1][0]}, C.P().z - ${st[1][1]}) > 2.4`, 5, `the ${them} leaping on after the ${who}`); await other.evaluate(() => C.free('w')); need(await other.evaluate(() => C.seen.last >= 2), `the ${them} saw only one stone`);
      await each(me, null); await me.evaluate(() => C.free('w')); await until(me, () => !C.stones().length, 14, 'the stones going back down'); await until(other, () => !C.stones().length, 6, `...and on the ${them}'s screen`);
      await each(other, null); await ground(guest); await ground(host);
      // stood on the first, one kicked at a foe of the host's: it flies on both screens, and hurts the one the host owns
      await host.evaluate(() => { C.mine = new Set(); }); const at = [st[0][0] + (st[1][0] - st[0][0]) * 2.4, st[0][1] + (st[1][1] - st[0][1]) * 2.4]; await other.evaluate(() => C.off(C.P().x, C.P().z));
      await me.evaluate((st) => { GAME.player.force = 100; C.each = () => { if (!GAME.player.ride && C.P().y < 0.6) C.put(...st[0]); }; }, st); await until(me, () => C.offer() === 'RAISE THE PATH', 10, 'the path being ready again');
      await host.evaluate((at) => { C.bring(['grunt'], [at]); C.seen.low = 9e9; C.busy = setInterval(() => { for (const e of C.mine){ if (e.state !== 'spawn' && e.state !== 'knockdown') e.group.position.set(at[0], e.group.position.y, at[1]); C.seen.low = Math.min(C.seen.low, e.hp); } }, 15); }, at); await until(host, () => [...C.mine].every(e => e.state !== 'spawn'), 4, 'the foe on its feet');
      await me.evaluate(() => { C.each = null; C.tap('f'); }); await until(me, () => !GAME.player.ride && GAME.player.grounded && C.P().y > 0.8, 4, `the ${who} up on the first stone`);
      await me.evaluate((at) => { C.each = () => { const e = GAME.enemies.find(e => !e.dead); if (e) C.face(e.group.position.x, e.group.position.z); }; }, at); await until(me, () => !!GAME.enemies.find(e => !e.dead), 2, 'the foe on this screen'); await me.evaluate(() => C.tap('e'));
      await until(host, () => C.seen.low < 4000 - 30, 4, `the ${who}'s stone hitting the host's foe`); took.push(4000 - await host.evaluate(() => { clearInterval(C.busy); return C.seen.low; })); await each(me, null); await ground(guest); await ground(host);
    }
    return 'each bore the other; a foe took ' + took.map(n => n.toFixed(0)).join(' and ');
  }],

  // the host's men, sent by either of you, and posed on both screens
  posts: [['trooper', 'trooper'], async () => {
    const { host, guest } = pair, al = (i) => `GAME.squad.allies[${i}]`;
    await until(guest, () => GAME.squad.allies.length >= 2, 10, 'the squad on the guest\'s screen');
    const [hi, lo, sx, sz] = await host.evaluate(() => { const r = C.R(), s = r.stops.findIndex((_, i) => ['high', 'lane'].every(k => r.posts.some(p => p.stop === i && p.kind === k))); return [...['high', 'lane'].map(k => r.posts.find(p => p.stop === s && p.kind === k).i), r.stops[s].x, r.stops[s].z]; });
    for (const p of [host, guest]) await p.evaluate(([x, z]) => C.put(x, z), [sx + (await p.evaluate(() => GAME.G.coopGuest) ? 1.5 : -1.5), sz]);
    // the host sends one up a mast: on the guest's screen he goes up on a line, and kneels
    await guest.evaluate(() => { C.seen = { line: 0 }; C.each = () => { if (GAME.squad.allies.some(a => a.line)) C.seen.line++; }; });
    const w = await host.evaluate((i) => { const p = C.R().posts[i], a = GAME.squad.bestFor(p, GAME.squad.allies), k = GAME.squad.allies.indexOf(a); return GAME.squad.giveOrder('post', k, null, p) ? k : -1; }, hi); need(w >= 0, 'the host\'s order was refused');
    await until(host, `GAME.squad.onPost(${al(w)})`, 25, 'the host\'s man getting up there'); await until(guest, `GAME.squad.onPost(${al(w)}) && ${al(w)}.kneelOne > 0.9 && Math.abs(${al(w)}.group.position.y - C.R().posts[${hi}].y) < 0.3`, 4, 'him kneeling up there on the guest\'s screen');
    need(await guest.evaluate(() => C.seen.line > 3), 'the guest never saw his line'); need(await guest.evaluate((w) => GAME.squad.orderLabel(GAME.squad.allies[w]), w) === 'OVERWATCH', 'the guest\'s label for him is ' + await guest.evaluate((w) => GAME.squad.orderLabel(GAME.squad.allies[w]), w));
    // the guest looks at the gun line and taps the orders button: another of the host's men goes
    await guest.evaluate((i) => { const p = C.R().posts[i]; C.each = () => C.aim(p.x, 0.8, p.z); }, lo); await until(guest, `GAME.routes.posts().aimed === ${lo} && !!GAME.routes.posts().man`, 6, 'the guest picking the gun line by looking at it');
    const name = await guest.evaluate(() => { const n = GAME.routes.posts().man; C.tap('h'); C.each = null; return n; }); const g = await until(host, `GAME.squad.allies.findIndex(a => a.ord.kind === 'post' && a.ord.p.i === ${lo}) + 1`, 4, 'the guest\'s order reaching ' + name) - 1;
    need(g !== w, 'it took the man off the mast'); need(await host.evaluate((g) => !!GAME.squad.allies[g].ord.partner, g), 'the host thinks the order is their own');
    await until(guest, `GAME.squad.onPost(${al(g)}) && ${al(g)}.kneelOne > 0.9`, 20, name + ' kneeling there on the guest\'s screen'); need(await guest.evaluate((i) => !GAME.routes.posts().figs.some(f => f.p === i && f.show > 0.3), lo) || await until(guest, `!GAME.routes.posts().figs.some(f => f.p === ${lo} && f.show > 0.05)`, 2, 'the figure going once he is there'), 'x');
    // the guest walks off, and the man the guest sent comes along; the host's stays where the host put him
    await guest.evaluate(([x, z]) => C.off(x, z), [sx, sz]); await until(host, `${al(g)}.ord.kind === 'follow' && !!${al(g)}.ord.partner`, 8, 'the guest\'s man coming after the guest'); need(await host.evaluate((w) => GAME.squad.allies[w].ord.kind === 'post', w), 'the host\'s own man left with him');
    // called back by the host, he comes down
    await host.evaluate((w) => { GAME.squad.giveOrder('follow', w); }, w); await until(guest, `${al(w)}.group.position.y < 0.3 && !GAME.squad.onPost(${al(w)}) && !${al(w)}.line`, 8, 'him coming down on the guest\'s screen');
    return name + ' went for the guest';
  }],
};

let failed = 0; const names = Object.keys(PLAYS).filter(k => !ONLY || ONLY.includes(k));
let timer = false;
for (const k of names){
  const [heroes, play] = PLAYS[k], t0 = Date.now(), e0 = errors.length; let say = '', ok = true;
  try { await pair.start('refuge', 1, heroes); if (!timer){ await alone(); timer = true; } say = await play(); }
  catch(e){ ok = false; say = (e.message || String(e)).slice(0, 900); }
  if (!ok){ await pair.part(); timer = false; }
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(7) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]');
}
await pair.close();
console.log(failed ? '\nCO-OP ROUTES FAILED: ' + failed + ' of ' + names.length : '\neach hero\'s way holds for two');
process.exit(failed ? 1 : 0);
