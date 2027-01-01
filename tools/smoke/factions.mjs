// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SIDES SMOKE TEST: how the Purge, the Hollow Choir, the Turned and the Drill fight (data/ways.js, enemies/ways/;
// docs/enemy-ai.md, "How each side fights"). Played on the BUILT game, frames stepped by hand with the drawing off
// (tools/stepped-page.mjs): each side does its own thing, standing there costs something, every answer to it works, what
// follows their officer's fall is theirs, and nothing of it is left behind. Then every mode: the sandbox's SIDE pick, the
// arenas of Survival, the arcade's contracts and the remixes, the story's missions, the codex.
// ONLY=purge,modes runs just those (HERO=mando too).
//   npm run build && npm run smoke:factions

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

/* ---------- in the page: each check throws what went wrong ---------- */
const install = () => {
  const { G, player, enemies, solids, bolts, sides, camera } = GAME, T = window.T, { P, live, step, until, put, hit, need, note } = T, W = sides.WAYS;
  const wm = (L, m) => L.filter(e => !e.dead && e.wm === m), open = (e) => e.openUntil > G.gt, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const at = (e) => e.group.position, share = (e, f) => Math.ceil(e.maxHp * f), run = (e) => e.panicT > G.gt || !!e.routT || e.flee;
  // what the sides draw in the scene itself: threads, rings, the line under a rank
  const TINTS = [0xb06aff, 0x9a45ff, 0xc266ff, 0xf0e0ff, 0xffa83a, 0xff4a22, 0xffc040, 0x7ad8ff, 0x2aa8ff, 0xff3a2a], drawn = () => GAME.gfx.scene.children.filter(o => o.isMesh && o.visible && o.material.color && TINTS.includes(o.material.color.getHex())).length;
  // everybody gone, whatever is holding them up
  const clear = () => { for (let i = 0; i < 6 && live().length; i++){ for (const e of live()){ e.wayLast = true; e.dmgRule = null; e.hpFloor = 0; hit(e, 9999, 0); } step(6); } for (const b of bolts) b.life = 0; step(150); };
  // these, in a side's uniform, each `at` metres [x, z] from the middle of the room, where the hero stands
  const bring = (side, kinds, spots) => {
    clear(); put(0, 0); G.seenTypes = {}; T.tough = true; player.lockTarget = null; G.yaw = 0; G.pitch = 0.05; const out = [];
    sides.set(side); for (let i = 0; i < kinds.length; i++){ const p = P().clone(); p.set(spots[i][0], 0, spots[i][1]); GAME.spawnEnemy(kinds[i], p); out.push(enemies.at(-1)); } sides.set('empire');
    need(out.every(e => e.way === side), 'they came in without their side\'s way'); step(40); return out;
  };
  // until it happens, the hero stood still in the middle
  const wait = (fn, s, why) => { if (!until(fn, Math.round(s * 60))) throw new Error(typeof why === 'function' ? why() : why); };
  const fell = (e) => { hit(e, 9999, 0); step(1); };
  const hurtIn = (fn, hp = 1000) => { T.tough = false; player.hp = hp; fn(); const lost = hp - player.hp; T.tough = true; return lost; };
  const face = (e) => { const p = at(e); G.yaw = Math.atan2(p.x - P().x, p.z - P().z); G.pitch = 0.05; };
  const LINE = [[-3, 9], [3, 9], [-6, 11], [6, 11], [0, 13]], FIVE = ['grunt', 'grunt', 'blaster', 'blaster', 'officer'];

  window.CHECKS = {
    /* THE PURGE: a pair, from both sides at once */
    purge(){
      const K = W.purge; let L = bring('purge', FIVE, LINE);
      const pair = () => { wait(() => wm(L, 'c').length === 2, 14, 'no pair set off'); wait(() => wm(L, 'p').length === 2 || wm(L, 'c').length === 0, 8, 'they never got there'); return wm(L, 'p'); };
      let two = pair(); for (let i = 0; i < 6 && two.length < 2; i++) two = pair(); need(two.length === 2, 'no pair ever planted');
      const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(at(two[0]).x, at(two[0]).z) - Math.atan2(at(two[1]).x, at(two[1]).z)), Math.cos(Math.atan2(at(two[0]).x, at(two[0]).z) - Math.atan2(at(two[1]).x, at(two[1]).z))));
      need(ang > 1.9, 'they stand ' + (ang * 57.3).toFixed(0) + '° apart round you'); note((ang * 57.3).toFixed(0) + '° apart');
      const lost = hurtIn(() => { put(0, 0); until(() => two.every(e => e.state !== 'lungewind' && e.state !== 'lunge'), 200, () => { player.vel.set(0, 0, 0); }); });
      need(two.some(e => e.lungeHit), 'stood still, and neither of them hit'); need(lost > 5, 'it cost only ' + lost.toFixed(0)); note('standing still costs ' + lost.toFixed(0));
      // off the line as it locks: into each other
      const step1 = () => { two = pair(); if (two.length < 2) return false; const hp = two.map(e => e.hp); if (!until(() => two.every(e => e.lungeLocked), 120)) return false; const p = at(two[0]), q = at(two[1]), x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z); put(P().x - z / l * 3.4, P().z + x / l * 3.4); if (!until(() => two.every(e => e.wm === 'x'), 60)) return false; need(two.every((e, i) => open(e) && hp[i] - e.hp >= e.maxHp * K.crash.hurt * 0.9), 'they ran into each other, and it did nothing to them'); return true; };
      let met = false; for (let i = 0; i < 5 && !met; i++){ for (const e of L) if (!e.dead) e.hp = e.maxHp; met = step1(); if (!met) put(0, 0); } need(met, 'stepped off the line five times, and they never ran into each other'); note('they meet'); put(0, 0);
      // one knocked out of it: the other's nerve goes
      for (const e of L) if (!e.dead) e.hp = e.maxHp; two = pair(); for (let i = 0; i < 6 && two.length < 2; i++) two = pair(); step(8); const [a, b] = two; fell(a); step(3); need(b.wm === 'n' && open(b), 'one put down, and the other came on alone (' + b.wm + ', ' + b.state + ')'); note('one down, the other balks');
      // their officer: nobody runs, they come on wide open
      L = bring('purge', FIVE, LINE); step(60); fell(L[4]); wait(() => wm(L, 'c').length === 2, 4, 'wild, and no hunt'); const left = L.filter(e => !e.dead); need(!left.some(run), 'his fall sent them running'); need(left.every(open) && wm(L, 'w').length === left.length - 2, 'they did not go wild: ' + left.map(e => e.wm + e.state)); note('no retreat');
      // ...nor when he falls with two of them charging already: those done, the next go out
      L = bring('purge', FIVE, LINE); two = pair(); for (let i = 0; i < 6 && two.length < 2; i++) two = pair(); fell(L[4]); wait(() => !wm(L, 'p').length, 4, 'their charge never ended'); wait(() => wm(L, 'c').length === 2, 2, 'he fell as two of them charged, and that was the last of the hunt'); note('and on they hunt');
    },
    // a wall in the way of one of them
    wall(){
      const L = bring('purge', ['grunt', 'grunt'], [[-6, 3], [6, 3]]); let two = [];
      for (let i = 0; i < 6 && two.length < 2; i++){ wait(() => wm(L, 'c').length === 2, 14, 'no pair set off'); wait(() => wm(L, 'p').length === 2 || !wm(L, 'c').length, 8, 'they never got there'); two = wm(L, 'p'); }
      need(two.length === 2 && until(() => two.every(e => e.lungeLocked), 120), 'no pair planted'); const e = two[0], p = at(e), c = { x: p.x + e.lungeDir.x * 2.2, z: p.z + e.lungeDir.z * 2.2, r: 0.8, h: 3, top: 3 }; solids.push(c); put(P().x, P().z);
      const ok = until(() => e.state === 'stagger', 60); solids.splice(solids.indexOf(c), 1); need(ok && open(e), 'it went through a wall (' + e.state + ')'); note('into the wall');
    },
    /* THE CHOIR: nobody falls while one of them sings */
    choir(){
      const C = W.choir.song; let L = bring('choir', FIVE, LINE), s;
      const song = () => { wait(() => wm(L, 's').length === 1, 16, 'nobody sang'); s = wm(L, 's')[0]; wait(() => wm(L, 'h').length >= 2 || s.wm !== 's', 3, () => 'it holds only ' + wm(L, 'h').length); need(s.wm === 's', 'the song stopped by itself'); };
      song(); need(s.t.officer, 'their officer did not lead it'); note(wm(L, 'h').length + ' held');
      // half of a blow, no falling, and up again: once
      const h = wm(L, 'h').find(e => e.type === 'grunt') || wm(L, 'h')[0]; h.openUntil = 0; h.hp = h.maxHp; hit(h, 20); need(h.maxHp - h.hp > 4 && h.maxHp - h.hp <= 20 * C.ward * 1.7, 'one it holds took ' + (h.maxHp - h.hp).toFixed(1) + ' of a blow of 20');
      hit(h, 400); step(2); need(h.wm === 'l' && !h.dead, 'beaten, and it is ' + (h.dead ? 'dead' : h.wm + '/' + h.state)); hit(h, 400); need(until(() => h.flipY > 0.3, 90), 'it does not hang (' + h.flipY + ')'); need(!h.dead, 'hanging in the light, and a blow finished it'); h.state = 'stagger'; h.st = 1.3; step(3); need(!h.dead && h.wm === 'l' && h.state === 'sig', 'a blow that rocks one took it out of the light');
      wait(() => h.wm === 'h', C.rise + 1, 'it never got up'); need(Math.abs(h.hp - h.maxHp * C.riseHp) < 2, 'it got up with ' + h.hp); hit(h, 400); hit(h, 400); step(2); need(h.wm === 'l', 'beaten twice: ' + h.wm); if (s.wm === 's' && !until(() => s.wm !== 's', 60 * 5)) need(h.wm === 'l', 'it got up a second time'); note('up again, once');
      // silenced: the ones hanging drop, the rest reel
      L = bring('choir', FIVE, LINE); song(); const g = wm(L, 'h')[0]; hit(g, 400); hit(g, 400); step(2); need(g.wm === 'l', 'it is not hanging'); const rest = wm(L, 'h'); hit(s, share(s, C.breakAt + 0.04)); step(2); need(s.wm === 'q' && open(s), 'hurt, and it sings on (' + s.wm + ')'); need(g.dead, 'the song broken, and the one hanging did not fall'); need(rest.every(e => e.wm === 'b' && open(e)), 'the rest did not reel'); need(L.every(e => !e.dmgRule && !e.hpFloor), 'something still holds them up'); note('silenced');
      // through the thread, at a run
      song(); const c = wm(L, 'h')[0], p = at(s), q = at(c), mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, l = flat(p, q); if (l > 3){ const nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l; put(mx - nx * 1.5, mz - nz * 1.5); until(() => c.wm !== 'h', 40, () => { player.moveVel.set(nx * 7, 0, nz * 7); P().x += nx * 0.1; P().z += nz * 0.1; }); need(c.wm === 'c' || c.wm === 'l' || c.wm === '', 'ran through its thread, and it held (' + c.wm + ')'); need(s.wm === 's', 'cutting one thread stopped the song'); note('a thread cut'); } else note('too close to cut');
      player.moveVel.set(0, 0, 0);
      // left alone, it runs out of breath
      L = bring('choir', FIVE, LINE); song(); wait(() => s.wm === 'o' || s.wm === '', C.breath + 3, 'it sings for ever'); need(s.wm === 'o' && open(s), 'its breath ran out, and it is not open'); need(L.every(e => !e.dmgRule && !e.hpFloor), 'they are still held'); note('out of breath');
      // their officer, mid-song: another voice, and nobody runs
      L = bring('choir', FIVE, LINE); song(); fell(s); step(10); need(s.dead, 'the singer will not die'); need(!L.some(e => !e.dead && run(e)), 'his fall sent them running'); wait(() => wm(L, 's').length === 1, 8, 'nobody took it up'); note('another voice');
    },
    /* THE TURNED: one covers, the others run, and nobody is left lying */
    turned(){
      const K = W.turned; let L = bring('turned', FIVE, LINE), e;
      const cover = () => { wait(() => wm(L, 'k').length === 1, 14, 'nobody covers'); e = wm(L, 'k')[0]; }, runners = () => { wait(() => wm(L, 'm').length > 0, 3, 'nobody runs while he covers'); return wm(L, 'm'); };
      cover(); need(e.t.ranged && e.kneelOne === 1, 'he is not on a knee with a rifle'); let R = runners(); const from = R.map(o => ({ x: at(o).x, z: at(o).z })), sent = R.map((o, i) => flat(o.waySpot, from[i]) - o.waySpot.near), went = R.map(() => 0); let shots = 0, last = e.shotAt; until(() => e.wm !== 'k', 300, () => { R.forEach((o, i) => { went[i] = Math.max(went[i], flat(at(o), from[i])); }); if (e.shotAt !== last){ last = e.shotAt; shots++; } });
      need(shots >= 5, 'he fired ' + shots); need(went.some((d, i) => d > Math.min(3, sent[i] - 0.2)), 'they got nowhere: ' + went.map((d, i) => d.toFixed(1) + ' m of ' + sent[i].toFixed(1))); need(open(e), 'and he is not open after it'); note(R.length + ' ran, ' + shots + ' shots');
      // got at: his brothers are caught in the open
      cover(); R = runners(); hit(e, share(e, K.bound.breakAt + 0.05)); step(2); need(e.wm === 'x' && open(e), 'hurt, and he covers on (' + e.wm + ')'); need(R.every(open), 'they are not caught in the open'); note('cover broken');
      // a man down, and lifted
      const often = K.down.share, sure = (v) => { K.down.share = v; }; sure(9);   // (every one that would fall goes down on a knee)
      const down = (o) => { hit(o, o.hp + 30); step(1); need(o.wm === 'd' && !o.dead, 'he did not go down on a knee (' + (o.dead ? 'dead' : o.wm) + ')'); };
      L = bring('turned', FIVE, LINE); const m = L[2]; down(m); wait(() => wm(L, 'r').length === 1, 3, 'nobody comes for him'); const o = wm(L, 'r')[0]; wait(() => o.wm === 'u', 6, 'he never got to him'); need(o.kneelOne === 1 && flat(at(o), at(m)) < 1.8, 'he is not kneeling by him'); wait(() => m.wm === '', K.down.kneel + 1, 'he never got him up'); need(Math.abs(m.hp - m.maxHp * K.down.hp) < 2, 'he got up with ' + m.hp); step(40); hit(m, m.hp + 30); step(1); need(m.dead, 'down a second time'); note('lifted, once');
      // the one covering, brought down: on his knee for good, and his brothers caught
      { const Q = bring('turned', FIVE, LINE); L = Q; cover(); R = runners(); down(e); step(3); need(e.wm === 'd', 'brought down as he covered, and he is ' + (e.wm || e.state)); need(R.every(open), 'and the ones running are not caught'); note('down while covering'); }
      L = bring('turned', FIVE, LINE);
      // stopped, and finished
      wait(() => L.some(x => !x.dead && !x.upOnce && !x.t.officer && !x.wm && x.state === 'chase'), 6, 'nobody free'); const n = L.find(x => !x.dead && !x.upOnce && !x.t.officer && !x.wm && x.state === 'chase'); down(n); wait(() => wm(L, 'u').length === 1, 9, 'nobody knelt by the second'); const u = wm(L, 'u')[0]; hit(u, K.down.stop + 3); step(2); need(u.wm !== 'u' && open(u), 'hurt, and he kneels on'); need(n.wm === 'd', 'and the man down is ' + n.wm); until(() => G.gt > n.downG, 60); hit(n, 4); step(2); need(n.dead, 'a blow did not finish the man down'); note('stopped, finished');
      // nobody left to come
      const last2 = L.filter(x => !x.dead); need(last2.length >= 2, 'only ' + last2.length + ' left'); for (const x of last2.slice(0, -2)) fell(x); const [x1, x2] = last2.slice(-2); if (!x1.t.officer){ down(x1); fell(x2); step(60); need(x1.dead, 'the last of them is still down there with nobody to come'); note('nobody left'); }
      // their officer: the nearest takes command. Then he falls too
      sure(0); L = bring('turned', ['blaster', 'blaster', 'grunt', 'grunt', 'blaster', 'officer'], [[-3, 9], [3, 9], [-6, 11], [6, 11], [0, 10], [0, 13]]); sure(often); fell(L[5]); step(5); const c = L.find(x => !x.dead && x.wayLead); need(c && !L.some(x => !x.dead && run(x)), 'nobody took command'); c.wayLast = true; fell(c); step(30); need(c.dead && L.some(x => !x.dead && run(x)), 'the second one fell, and the line held'); note('command passes once');
    },
    /* THE DRILL: a rank, a count, and one with an antenna */
    drill(){
      const K = W.drill.rank, KIN = ['blaster', 'blaster', 'blaster', 'blaster', 'grunt', 'officer'], SP = [[-5, 11], [-1, 12], [2, 11], [5, 12], [0, 9], [0, 14]]; let L = bring('drill', KIN, SP), rank;
      const form = () => { wait(() => wm(L, 'a').length + wm(L, 'g').length >= 2, 14, 'no rank formed'); rank = L.filter(e => e.wm === 'a' || e.wm === 'g').sort((a, b) => a.wa - b.wa); };
      form(); { const a = at(rank[0]), b = at(rank.at(-1)), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); need(rank.every(e => Math.abs((at(e).x - a.x) * dz - (at(e).z - a.z) * dx) / l < 0.9), 'they are not in a line'); }
      const n = rank.length, seen = [], gaps = [], t0 = G.gt; let last = 0;
      until(() => !rank.some(e => e.wm === 'a' || e.wm === 'g'), 1200, () => { for (const e of rank) if (e.shotAt > Math.max(t0, last)){ if (last) gaps.push(e.shotAt - last); last = e.shotAt; seen.push(e); } });
      const order = seen.map(e => rank.indexOf(e)); need(seen.length >= n * 2, 'only ' + seen.length + ' shots from ' + n + ' droids'); const once = order.slice(0, n), back = order.slice(n, n * 2);
      need(once.every((v, i) => v === i) || once.every((v, i) => v === n - 1 - i), 'the first time down the line went ' + once); need(back.every((v, i) => v === once[n - 1 - i]), 'and back up it ' + back); need(gaps.at(-1) < gaps[0], 'the count never sped up'); need(wm(L, 'r').length === n && rank.every(open), 'after it they are not open, reloading'); note(n + ' in rank, ' + seen.length + ' shots, ' + gaps[0].toFixed(2) + ' to ' + gaps.at(-1).toFixed(2) + ' s');
      // one put down: the count breaks
      form(); step(10); fell(rank[1]); step(2); const rest = rank.filter(e => !e.dead); need(rest.length && rest.every(e => e.wm === 'j' && open(e)), 'one put down, and the count goes on: ' + rest.map(e => e.wm)); note('count broken');
      // the one with the antenna
      L = bring('drill', KIN, SP); step(60); fell(L[5]); step(10); const left = L.filter(e => !e.dead); need(!left.some(run), 'droids do not run'); need(left.every(e => e.wm === 'o' && open(e)), 'they did not shut down: ' + left.map(e => e.wm + '/' + e.state)); const cost = hurtIn(() => step(120)); need(cost < 40, 'shut down, and they still did ' + cost.toFixed(0)); wait(() => left.every(e => e.wm !== 'o'), 3, 'they never came back up'); step(60); need(left.every(e => e.wm === '' || e.wm === 'f') && left.every(e => e.state !== 'sig'), 'they did not boot: ' + left.map(e => e.wm + '/' + e.state)); note('shut down, and up again');
      // all on one beat
      L = bring('drill', ['blaster', 'blaster', 'blaster'], [[-8, 20], [0, 21], [8, 20]]); const walks = L.map(() => []); step(90, () => { L.forEach((e, i) => { const p = at(e), w = walks[i]; w.push(w.p ? flat(p, w.p) > 0.02 : false); w.p = { x: p.x, z: p.z }; }); }); let same = 0; for (let i = 20; i < 90; i++) if (walks.every(w => w[i] === walks[0][i])) same++; need(same > 50, 'they do not step together (' + same + ' of 70 frames)'); note('in step');
    },
    /* THE PIRATES: a crowd, a thief, and a captain with a nerve */
    pirate(){
      const K = W.pirate; let L = bring('pirate', FIVE, LINE), th;
      const jeer = () => { wait(() => wm(L, 't').length === 1 && wm(L, 'c').length >= 1, 26, 'nobody jeered'); th = wm(L, 't')[0]; }, grab = () => { jeer(); wait(() => th.wm === 'g' || th.wm === '', 8, 'the thief never got there'); return th.wm === 'g'; }, again = (f, why) => { for (let i = 0; i < 6; i++){ if (f()) return; put(0, 0); step(30); } throw new Error(why); };
      jeer(); wait(() => wm(L, 'r').length >= 1, 3, 'jeered, and nobody came'); note(wm(L, 'r').length + ' rushed');
      // stood still: he has it, runs, and drops it when he is hurt
      const robbed = () => { again(grab, 'no thief ever reached'); const lost = hurtIn(() => until(() => th.wm !== 'g', 90)); return th.wm === 'l' && lost > 1; }; again(robbed, 'stood still, and nothing was ever taken');
      const d0 = flat(at(th), P()); step(70); need(th.dead || th.wm !== 'l' || flat(at(th), P()) > d0 + 1.5, 'he has it, and he does not run'); if (th.wm !== 'l') again(robbed, 'nothing taken again');
      put(at(th).x, at(th).z - 3); T.tough = false; player.hp = 300; const hp = player.hp; hit(th, share(th, K.loot.stop + 0.05), 0); step(3); T.tough = true; need(th.wm === 'd' && open(th), 'hurt, and he runs on with it (' + th.wm + ')'); note('dropped');
      // left alone he is away with it
      put(0, 0); again(robbed, 'nothing taken a third time'); wait(() => th.wm === 'a', K.loot.time + 1, 'he never got away with it'); note('away with it');
      // not there when his hand comes
      again(() => { if (!grab()) return false; const p = at(th); put(p.x + 9, p.z + 9); until(() => th.wm !== 'g', 90); return open(th); }, 'his hand found nothing, and he is not open'); put(0, 0); note('missed');
      // their captain
      L = bring('pirate', FIVE, LINE); step(60); hit(L[4], share(L[4], 1 - K.nerve.at + 0.05), 0); step(12); need(!L[4].dead && L[4].nerveGone && run(L[4]), 'hurt, and their captain stands'); need(L.filter(e => !e.dead && run(e)).length >= 3, 'he ran, and they stayed'); note('they all ran');
    },
    /* THE TRAPPERS: a net, and hounds that remember who held them */
    trapper(){
      const N = W.trapper.net, THREE_ = ['grunt', 'blaster', 'grunt'], AT = [[-3, 8], [3, 8], [0, 10]]; let L = bring('trapper', THREE_, AT), th;
      const whirl = () => { for (const e of L) if (!e.dead) e.hp = e.maxHp; wait(() => wm(L, 'w').length, 26, 'nobody swung a net'); th = wm(L, 'w')[0]; }, thrown = () => { for (let i = 0; i < 6; i++){ whirl(); if (until(() => th.wm === 'f', 150) && th.wm === 'f') return; } throw new Error('swung six times, and never let go'); };
      // stood still: caught, and out again on his own after a while, sooner if he fights
      thrown(); wait(() => sides.netted(), 1.2, 'stood in the ring, and it missed'); need(open(th), 'he threw it, and he is not open'); let n = 0; until(() => { n++; return !sides.netted(); }, 400); need(n > N.hold * 40 && n < N.hold * 75, 'in it for ' + (n / 60).toFixed(1) + ' s'); note('caught for ' + (n / 60).toFixed(1) + ' s');
      // out of the ring as it lands
      put(0, 0); step(60); thrown(); { const p = P().clone(), q = at(th), l = flat(p, q) || 1; put(p.x + (q.z - p.z) / l * 4, p.z - (q.x - p.x) / l * 4); } step(50); need(!sides.netted(), 'four metres off, and caught'); note('stepped out');
      // hit while he swings: no net
      put(0, 0); step(60); whirl(); th.state = 'stagger'; th.st = 1; step(2); need(th.wm !== 'w' && th.wm !== 'f', 'knocked about, and he goes on swinging'); step(60); need(!sides.netted(), 'he never threw it, and it landed'); note('stopped');
      // one of his own in the ring
      put(0, 0); step(60); thrown(); const o = L.find(e => e !== th && !e.dead), p = P(); at(o).set(p.x + 0.8, 0, p.z + 0.6); o.wayBusy = false; until(() => { at(o).set(p.x + 0.8, 0, p.z + 0.6); return th.wm !== 'f'; }, 90); step(2); need(o.wm === 'c' && open(o), 'a net came down on his friend, and nothing (' + o.wm + ' ' + o.state + ')'); note('got his own');
      // the hounds: his while he is up, theirs once he is down
      L = bring('trapper', FIVE, LINE); const dogs = () => enemies.filter(e => e.t.beast && !e.dead); wait(() => L[4].wm === 's', 30, 'nobody whistled'); wait(() => dogs().length >= 2, 4, 'he whistled, and nothing came'); need(sides.trapInfo().led === dogs().length, 'they are not his'); step(120); need(!dogs().some(d => d.b.tgt && d.b.tgt.kind === 'foe'), 'his own hounds go for his men'); note(dogs().length + ' hounds');
      fell(L[4]); step(10); need(sides.trapInfo().freed >= 1 && !sides.trapInfo().led, 'he is down, and still they are held'); for (const e of L) if (!e.dead) e.hp = e.maxHp; const hp = L.map(e => e.hp); const bit = until(() => L.some((e, i) => e !== L[4] && (e.dead || e.hp < hp[i])), 900); need(bit, 'let go, and they never turned on anybody'); need(!dogs().some(d => d.b.tgt && d.b.tgt.kind === 'hero'), 'let go, and they still want you'); note('and they turn');
      // hit as he whistles
      L = bring('trapper', FIVE, LINE); for (const d of dogs()) hit(d, 9999, 0); wait(() => L[4].wm === 's', 30, 'nobody whistled again'); L[4].state = 'stagger'; L[4].st = 1; step(200); need(!sides.trapInfo().led, 'hit with his fingers in his mouth, and they came all the same'); note('whistle cut off'); for (const d of dogs()) hit(d, 9999, 0);
    },
    // every way keeps out of a duel, and out of a foe's hands who has something else to do
    apart(){
      const L = bring('choir', FIVE, LINE); for (const e of L){ e.home = at(e).clone(); e.aiHold = true; } step(600); need(!L.some(e => e.wm), 'one with an errand of its own joined in'); for (const e of L) e.aiHold = false; wait(() => wm(L, 's').length, 12, 'freed, and nobody sings'); wait(() => wm(L, 'h').length, 3, 'and it holds nobody'); step(20); need(drawn() >= 4, 'no thread is drawn (' + drawn() + ')'); clear(); need(!enemies.some(e => e.wm && !e.dead), 'something is left of it'); need(!drawn(), drawn() + ' things of it are left in the scene'); note('errands left alone, nothing left behind');
    },
  };
  /* ---------- the other modes ---------- */
  window.MODES = {
    // one mission of each side: its troops wear it, and do it
    mission([id, side, m]){
      const i = GAME.missionById(id).objectives.findIndex(o => ['clear', 'hold', 'defend', 'survive', 'waves', 'reach', 'extract'].includes(o.kind)); need(T.start(id, Math.max(0, i)), 'it never started'); const kinds = new Set();
      const ok = until(() => { for (const e of live()) if (e.wm) kinds.add(e.wm); return kinds.has(m); }, 60 * 60, () => { for (const e of live()) if (e.hp < e.maxHp) e.hp = e.maxHp; }); need(live().some(e => e.way === side), 'its troops are not theirs'); need(ok, 'a minute among them, and they never did it (' + [...kinds] + ')'); note(id + ': ' + [...kinds].join(' '));
      GAME.startMission('refuge', 0); G.mode = 'play'; step(30);
    },
    arcade(){
      const by = {}; let n = 0; for (let i = 0; i < 60; i++){ const d = GAME.missionById(GAME.arcadeId()); if (!d) continue; n++; const k = d.side || 'empire'; by[k] = (by[k] || 0) + 1; if (k !== 'empire') need(d.foeLook, 'a contract says ' + k + ' and nobody wears it'); } need(Object.keys(by).length >= 3, 'sixty contracts, and only ' + Object.keys(by)); note(JSON.stringify(by));
    },
    remixes(){
      const by = {}, pool = GAME.remixes.pool(); for (let i = 0; i < 60; i++){ const d = GAME.missionById('remix:' + pool[i % pool.length] + (i ? ':' + i : '')); if (!d) continue; const k = d.side || 'empire'; by[k] = (by[k] || 0) + 1; if (k !== 'empire') need(d.foeLook, 'a remix says ' + k + ' and nobody wears it'); } need(Object.keys(by).length >= 4, 'sixty remixes, and only ' + Object.keys(by)); note(JSON.stringify(by));
    },
    // the SIDE pick: what comes in by the panel and by the number keys wears it, and it is remembered
    sandbox(){
      const b = () => T.key('b', 'KeyB'), foes = document.getElementById('sbfoes'); GAME.startSandbox(); G.mode = 'play'; step(10); clear();
      b(); step(3); const chip = document.querySelector('#sbside [data-side="choir"]'); need(chip, 'no SIDE row'); chip.click(); need(/choir/.test(localStorage.getItem('sw_sandbox_side') || ''), 'the pick is not kept'); foes.querySelector('[data-foe="grunt"]').click(); document.getElementById('sbdone').click(); step(20);
      need(live().length && live().every(e => e.way === 'choir'), 'picked the Choir, and in came ' + live().map(e => e.way || 'the Empire')); clear(); b(); step(3); document.querySelector('#sbside [data-side="empire"]').click(); foes.querySelector('[data-foe="grunt"]').click(); document.getElementById('sbdone').click(); step(20); need(live().length && !live().some(e => e.way), 'back to the Empire, and they are not'); clear(); note('picked, kept, put back');
    },
    // every arena of Survival sends its own side (a beast that wanders in is on nobody's)
    survival(){
      GAME.startEndless(); G.mode = 'play'; step(30); const got = [], ranks = () => live().filter(e => !['duelist', 'acolyte', 'bomber'].includes(e.type) && !e.named && !e.t.beast), ways = () => [...new Set(ranks().map(e => e.way || 'empire'))];
      for (let r = 0; r < GAME.ENDLESS_ARENAS.length; r++){ if (r){ G.endlessWave = r * 5; GAME.startEndlessWave(); } need(until(() => ranks().length >= 1, 1800), 'arena ' + r + ': nobody came'); const w = ways(); need(w.length === 1, 'arena ' + r + ' sends ' + w); got.push(w[0]); T.clear(); G.spawnQueue.length = 0; step(30); }
      need(new Set(got).size === Math.min(7, got.length) && got[0] === 'empire', 'the arenas send ' + got); note(got.join(', ')); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(30);
    },
    // (met here: the checks are shared out between two games, and this one may not have come across them)
    codex(){ GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(10); clear(); GAME.spawnEnemy('grunt', P().clone()); step(5); bring('choir', ['grunt'], [[0, 8]]); clear(); const met = JSON.parse(localStorage.getItem('sw_codex') || '{}'); for (const k of ['empire', 'choir']) need(met['side-' + k], 'no page on ' + k + ' after meeting them'); note(Object.keys(met).filter(k => k.startsWith('side-')).join(' ')); },
  };
  const all = { ...window.CHECKS };
  window.runCheck = (name, arg) => { T.notes.length = 0; T.tough = true; try { (all[name] || window.MODES[name])(arg); if (all[name]) clear(); return { ok: true, say: T.notes.join(' · ') }; } catch(e){ T.tough = true; return { ok: false, say: (e.message || e) + '   (' + [...T.notes, live().map(x => x.type + ':' + (x.wm || '-') + '/' + x.state).join(' ')].join(' · ') + ')' }; } };
};

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HERO = process.env.HERO || 'jedi';
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const jobs = ['purge', 'wall', 'choir', 'turned', 'drill', 'pirate', 'trapper', 'apart'].map(n => [HERO, n]).concat([[HERO, 'mission', ['order66', 'turned', 'k']], [HERO, 'mission', ['drill', 'drill', 'a']], [HERO, 'mission', ['gate-yard', 'choir', 's']], [HERO, 'mission', ['killhouse', 'purge', 'p']], [HERO, 'arcade'], [HERO, 'remixes'], [HERO, 'sandbox'], [HERO, 'codex'], [HERO, 'survival']]).filter(([, n, a]) => !ONLY || ONLY.includes(n) || (a && ONLY.includes(a[0])));
await Promise.all([0, 1].map(async (k) => {
  if (k && jobs.length < 3) return;
  const page = await steppedPage(browser, HERO, errors); await page.evaluate(install);
  while (jobs.length){ const [h, n, arg] = jobs.shift(), t0 = Date.now(), e0 = errors.length, r = await page.evaluate(([n, a]) => runCheck(n, a), [n, arg]), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + (n + (arg ? ' ' + arg[0] : '')).padEnd(18) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close();
}));
await browser.close();
console.log(failed || !ran ? '\nSIDES SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' checks of the sides pass');
process.exit(failed || !ran ? 1 : 0);
