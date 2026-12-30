// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOMENTS SMOKE TEST: the one thing each plain mission is remembered by (docs/level-design.md, "A moment for every
// mission"; game/twists/). Each is played through on the BUILT game by every hero who can play its mission, frames stepped by hand with the drawing
// off (tools/stepped-page.mjs): it comes when it should, each way of answering it works, getting it wrong costs something, a
// restart in the middle starts it clean, the objective is still won, and nothing of it is left for the next mission.
// HERO=jedi,mando runs just those heroes; ONLY=tag,convoy just those kinds (or missions).
//   npm run build && npm run smoke:moments

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

/* ---------- how each is played (in the page): throws what went wrong ---------- */
const install = () => {
  const { G, player, enemies, shared, solids } = GAME, T = window.T, { P, M, S, foe, live, step, until, put, by, dist, hit, need, note } = T;
  const tw = () => GAME.twistState(), D = () => M().o.twist, secs = (t0) => (G.gt - t0).toFixed(1) + ' s';
  const open = (e) => e.openUntil > G.gt, rest = () => until(() => !(S().next > G.gt), 1500);
  const wear = (e, f) => { e.hp = Math.min(e.hp, e.maxHp * (f - 0.02)); };
  const soft = (hp = 100) => { T.tough = false; player.hp = hp; }, hurt = (hp = 100) => { const h = player.hp; T.tough = true; return h < hp - 0.5; };
  // (nothing brings him below a tenth till fell() does: a squad would have beaten him while the test is still busy with him)
  let floor = 0;
  const duel = () => { need(until(() => foe() && foe().state === 'chase', 1200), 'the foe never came'); const e = foe(); floor = e.hpFloor ? 0 : e.maxHp * 0.1; if (floor) e.hpFloor = floor; return e; };
  // (once it's done, whoever is left has to be seen off before what comes next: game/mopup.js)
  const tidy = () => { const s = M().s; if (s && s.over) T.clear(); };
  // …and the duel is won as ever, whatever the twist was in the middle of
  const fell = (e) => { const i = M().i; if (e.hpFloor === floor) e.hpFloor = 0; hit(e, 99999, 0); need(until(() => M().won || G.mode !== 'play' || M().i !== i, 900, tidy), 'the duel was not won'); };
  // a hold's clock, moved on to a share of it; a hold's end
  const clock = (f) => { const s = M().s; s.prog = Math.max(s.prog || 0, M().o.time * f); };
  const won = (why, n = 900) => { const i = M().i; need(until(() => M().won || G.mode !== 'play' || M().i !== i, n, tidy), why); };
  const saw = (type, since) => (tw().live || []).some(e => e.type === type && e.id > since);

  window.PLAYS = {
    tag(){
      const e = duel(), d = D(), air = !!d.air, marks = d.marks || [0.78, 0.5, 0.25];
      wear(e, marks[0]); need(until(() => S().phase === 2, 900), 'it never broke away');
      note((air ? 'up ' + e.flipY.toFixed(1) : 'sprang ' + dist(e.group.position).toFixed(0)) + ' m'); if (air) need(e.flipY > 3, 'it is not in the air'); else need(dist(e.group.position) > 5, 'it did not go anywhere');
      step(20); if (air) hit(e, e.maxHp * 0.06); else by(e, 1.5);
      step(4); need(S().phase === 0 && open(e), 'catching it did not leave it open');
      rest(); wear(e, marks[1]); need(until(() => S().phase === 3, 2400), 'too slow, and it never came down'); soft(); until(() => S().phase !== 3, 240); need(hurt(), 'standing on its mark cost nothing');
      need(until(() => S().phase === 3, 1500), 'it did not go again'); step(10); put(P().x + 6, P().z + 5); need(until(() => S().phase === 0, 240) && open(e), 'a miss did not leave it open');
      fell(e);
    },
    threecuts(){
      const e = duel(), marks = D().marks || [0.74, 0.4]; let was = '';
      wear(e, marks[0]); need(until(() => S().phase >= 2, 900), 'no salute');
      need(until(() => S().phase === 0, 2400, () => { if (e.state === 'strike' && was !== 'strike') by(e, 6.5); was = e.state; }), 'the three cuts never ended');
      need(S().clean >= 3 && open(e), 'slipped all three, and it says ' + S().clean); note('slipped 3');
      rest(); wear(e, marks[1]); need(until(() => S().phase >= 2, 900), 'no second salute'); soft(900); need(until(() => S().phase === 0, 2400), 'the second three never ended'); need(hurt(900) && S().clean < 3, 'took them all standing, and it cost nothing (' + S().clean + ')'); note('stood: ' + S().clean + ' clean');
      // a post between the two of you, and you standing still: it comes round it
      const post = solids.filter(c => !c.y0 && !c.step && !c.mound && (c.box ? Math.max(c.hx, c.hz) < 3 : c.r < 2.5)).map(c => { const r = c.box ? Math.hypot(c.hx, c.hz) : c.r; return { me: [c.x, c.z + r + 0.8], it: [c.x, c.z - r - 2] }; }).find(c => (GAME.navRoute(...c.me, ...c.it, 0, 60000) || []).length > 1);
      if (post){ rest(); S().mark = 0; need(until(() => S().phase === 3, 1500), 'no third salute'); e.group.position.set(post.it[0], 0, post.it[1]); put(...post.me); until(() => S().phase !== 3, 240); need(S().phase === 4, 'it cannot get round a post to you, ' + dist(e.group.position).toFixed(1) + ' m off'); note('came round a post'); }
      fell(e);
    },
    remotes(){
      const e = duel(), marks = D().marks || [0.62];
      wear(e, marks[0]); need(until(() => S().phase === 2, 900), 'no remotes'); need(S().rem.length === 2, S().rem.length + ' remotes');
      soft(); step(420); need(hurt(), 'seven seconds among them, and not a sting');
      const n = () => S().rem.filter(r => r.dead).length;
      // one bolt sent back, and only one: two at once would down them both, and end it
      let sent = null; need(until(() => n() > 0 || S().phase === 0, 1500, () => { if (!sent) for (const b of GAME.bolts) if (!sent && !b.friendly && b.remote && b.mesh.position.distanceTo(P()) < 3){ b.friendly = b.deflected = true; sent = b; } }) && n() === 1, 'a bolt sent back did nothing'); note('one sent home');
      let k = 0; need(until(() => S().phase === 0, 900, () => { const r = S().rem.find(r => !r.dead); if (!r) return; if (k % 30 === 0){ G.yaw = 0; put(r.x, r.z - 1.2); player.group.rotation.y = 0; } if (k % 30 === 6) T.down(); if (k % 30 === 9) T.up(); k++; }), 'the other could not be cut'); T.up(); need(open(e), 'both down, and she is not open'); note('the other cut');
      fell(e);
    },
    doorstep(){
      const e = duel(), s = S(), r = D().r ?? 3.5, off = () => Math.hypot(e.group.position.x - s.x, e.group.position.z - s.z);
      put(s.x, s.z + 13); step(300); need(off() < r + 1, 'he left his door, ' + off().toFixed(1) + ' m from it'); need(e.ward < 1, 'he is no safer on it');
      for (let k = 1; k <= (D().parts ?? 3); k++){
        const h0 = e.hp, t0 = G.gt; need(until(() => s.part >= k, 1500, () => { put(s.x, s.z); if (off() < r + 0.4) e.group.position.set(s.x + r + 2.5, 0, s.z); }), 'the door was not taken (' + k + ')'); need(e.hp < h0 && open(e), 'it cost him nothing'); if (k === 1) note('a third in ' + secs(t0));
      }
      need(!e.aiHold && e.ward == null, 'he still holds to a door he has lost'); fell(e);
    },
    voices(){
      const e = duel(), marks = D().marks || [0.8, 0.56], echoes = () => live().filter(x => x.echo != null);
      player.lockTarget = e; wear(e, marks[0]); need(until(() => S().phase === 2, 900), 'it never went out'); need(!player.lockTarget, 'the lock gives it away');
      need(echoes().length === 2 && S().at.length === 3, echoes().length + ' echoes'); step(20);
      // the three of them side by side, near enough to be squared up to: nothing about one says which it is
      { const three = [e, ...echoes()], face = (x) => { put(x.group.position.x + 3, x.group.position.z); step(8); const u = x.group.userData, c = (m) => m && m.color ? m.color.getHexString() : '-'; return [x.veil, x.state, c(u.bodyMat), u.bladeGlow ? c(u.bladeGlow.material) : '-', x.group.scale.x.toFixed(2), !!(x.postBar && x.postBar.visible), !!(x.formTag && x.formTag.visible), !!(u.guardArc && u.guardArc.visible)].join(' '); };
        const say = three.map(face); need(new Set(say).size === 1, 'one of them looks different: ' + say.join(' | ')); }
      const id = tw().events; hit(S().fake[0], 30); step(3); need(echoes().length === 1 && saw('blast', id), 'an echo struck did not burst'); note('struck an echo'); step(60);
      hit(e, 30); step(3); need(S().phase === 0 && open(e) && !echoes().length, 'the true one struck, and nothing came of it');
      rest(); wear(e, marks[1]); need(until(() => S().phase === 2, 900), 'it did not go again'); soft(); need(until(() => S().phase === 3, 900), 'it sings for ever'); until(() => S().phase === 0, 300); need(hurt(), 'too slow, and it cost nothing');
      fell(e); need(!echoes().length, 'echoes left standing');
    },
    turned(){
      const e = duel(), al = GAME.squad.allies;
      need(until(() => S().phase === 2, 2400), 'it never sang'); step(20); hit(e, e.maxHp * 0.05); step(3); need(S().phase === 0 && open(e), 'a hit did not stop it');
      // (16 s by its own clock, which the freeze on every blow holds up: well over twice that here)
      const n0 = tw().events; need(until(() => S().phase === 2, 6000), 'it did not sing again'); until(() => S().phase === 0, 400, () => put(P().x, P().z)); need(tw().events > n0, 'it finished, and nothing came of it');
      step(200); note(al.length + ' in the squad, ' + S().at.length + ' turned');
      if (al.filter(a => a.state !== 'down').length){
        need(S().at.length, 'nobody turned'); const a = al.find(x => x.sung), n = S().at.length; until(() => !a.sung, 60, () => put(a.group.position.x + 1, a.group.position.z)); need(!a.sung && S().at.length < n + 1, 'he was not shaken out of it');
        until(() => !al.some(x => x.sung), 1200, () => { if (S().phase === 2) hit(e, e.maxHp * 0.02); }); need(!al.some(x => x.turnT > G.gt), 'it never wears off');
      }
      fell(e);
    },
    magnet(){
      const e = duel(); let missed = 0, was = 0, off = 0;
      need(until(() => S().phase === 2, 1500), 'the magnet never came'); need(e.ward < 1, 'his plates do nothing');
      // the first with him nowhere near it, then each with the ring between him and you
      const s = S(); until(() => s.phase === 0, 700, () => { const a = Math.atan2(e.group.position.x - s.x, e.group.position.z - s.z); put(e.group.position.x + Math.sin(a) * 2, e.group.position.z + Math.cos(a) * 2); if (dist({ x: s.x, z: s.z }) < 7) e.group.position.set(s.x + Math.sin(a) * 7, 0, s.z + Math.cos(a) * 7); }); need(s.off === 0, 'it took a plate off him from across the yard');
      need(until(() => s.off >= 3 && s.phase === 0, 60 * 90, () => { if (s.phase === 2){ const p = e.group.position, dx = s.x - p.x, dz = s.z - p.z, l = Math.hypot(dx, dz) || 1; put(s.x + dx / l * 1.6, s.z + dz / l * 1.6); } if (s.phase === 0 && was === 3) missed++; was = s.phase; }), 'he kept ' + (3 - s.off) + ' plates'); note('bare after ' + (missed + 1) + ' bites');
      need(e.ward >= 1, 'bare, and still warded'); fell(e);
    },
    nograv(){
      const o = M().o, d = D(), [x, z] = o.at, up = () => live().filter(e => e.loose);
      put(x, z); need(until(() => live().filter(e => e.state === 'chase' && !e.t.fly).length >= 3, 2400, () => put(x, z)), 'nobody came');
      clock(d.marks[0] + 0.005); need(until(() => S().p === 1, 400), 'no warning'); need(until(() => S().p === 2, 300), 'it never went'); step(30);
      T.down(); T.up(); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); step(3); document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true }));
      let top = 0; step(90, () => { top = Math.max(top, P().y); }); need(top > 3, 'a jump went up only ' + top.toFixed(1) + ' m'); need(up().length, 'nobody left the deck'); note(up().length + ' afloat, a jump of ' + top.toFixed(1) + ' m');
      const f = up()[0], m = d.mouth; f.group.position.set((m[0][0] + m[1][0]) / 2, f.group.position.y, m[0][1] + 0.6); f.loose.vz = -5; step(30); need(f.dead, 'one knocked out of the mouth lived');
      soft(); put(x, z, 7); until(() => S().p === 3, 700, () => { if (S().t > d.secs - 0.6) put(x, z, 7); }); const laid = up().length; step(100); need(hurt(), 'falling from up there cost nothing'); need(shared.gravMul === 1, 'the gravity did not come back'); need(!up().length, 'somebody is still up there');
      clock(d.marks[1] + 0.005); need(until(() => S().n === 2 && S().p === 2, 900), 'it did not go a second time'); step(30);
      clock(0.999); won('the hold was not won', 1200); need(shared.gravMul === 1, 'won in the air, and the gravity stayed off');
    },
    mandown(){
      const s = M().s, o = M().o, d = D(), [hx, hz, hr] = d.home, g = () => S().F.g.position, busy = () => T.clear(e => Math.hypot(e.group.position.x - P().x, e.group.position.z - P().z) > 9);
      need(S().F, 'no captain'); clock(d.marks[0] + 0.01); need(until(() => S().p === 1, 400, () => { put(hx, hz); busy(); }), 'he never went down');
      const f0 = s.prog; step(120, () => { busy(); }); need(s.prog - f0 < 0.2, 'the clock runs on without him');
      need(until(() => S().p === 2, 900, () => { busy(); put(g().x + 1, g().z); }), 'he could not be got up');
      put(g().x + 14 * Math.sign(-g().x || 1), g().z); step(40, busy); need(GAME.squad.allies.length || S().alone, 'he walks by himself'); let p0 = s.prog, t0 = G.gt;
      need(until(() => S().p === 3, 1500, () => { busy(); const dx = hx - g().x, dz = hz - g().z, l = Math.hypot(dx, dz) || 1; put(g().x + dx / l * 2.5, g().z + dz / l * 2.5); }), 'he was never brought back'); note('walked back in ' + secs(t0)); need(s.prog >= p0 + (d.bonus || 0) - 0.5, 'nothing for bringing him back');
      until(() => S().p === 4 || S().p === 0, 400, busy); clock(d.marks[1] + 0.01); need(until(() => S().p === 1 && S().i === 2, 900, () => { put(hx, hz); busy(); }), 'he did not go down again');
      need(until(() => S().p === 2, 900, () => { busy(); put(g().x + 1, g().z); }), 'he could not be got up again'); need(until(() => S().p === 3, 1500, () => { busy(); const dx = hx - g().x, dz = hz - g().z, l = Math.hypot(dx, dz) || 1; put(g().x + dx / l * 2.5, g().z + dz / l * 2.5); }), 'he was not brought back again');
      s.prog = o.time * 0.999; won('the hold was not won', 1200);
    },
    transports(){
      const s = M().s, o = M().o, d = D(), [hx, hz] = o.at, near = () => { put(hx, hz); T.clear(e => e.aiHold || Math.hypot(e.group.position.x - hx, e.group.position.z - hz) > 9); };
      need(until(() => live().filter(e => e.state === 'chase').length >= 2, 1500, () => put(hx, hz)), 'nobody came'); clock(d.marks[0] + 0.005); need(until(() => S().n === 1, 300, near), 'the first never lifted'); need(S().ship, 'no ship');
      let locked = 0; until(() => false, 280, () => { near(); locked = Math.max(locked, live().filter(e => e.stunT > 0).length); }); note(locked + ' locked up by the first');
      clock(d.marks[1] - 0.2); need(until(() => S().team, 600, near), 'no rocket team'); need(S().team.up, 'nobody at the launcher');
      clock(d.marks[1] + 0.002); need(until(() => S().n === 2, 300, near), 'the second never lifted'); let p0 = s.prog; until(() => !S().ship || S().ship.age > 4.6, 400, () => { p0 = Math.max(p0, s.prog); near(); }); need(s.prog < p0 - 1, 'left standing, they cost nothing'); need(S().ship && S().ship.hit, 'she was not hit');
      need(until(() => !S().team, 400, near), 'the first team is still there'); clock(d.marks[2] - 0.2); need(until(() => S().team, 900, near), 'no second team'); step(30, near); hit(S().team.e, 9999); step(4, near); need(!S().team.up, 'its gunner is down and it is still up');
      clock(d.marks[2] + 0.002); need(until(() => S().n === 3, 300, near), 'the third never lifted'); p0 = s.prog; until(() => !S().ship || S().ship.age > 4.6, 400, near); need(s.prog > p0 + 5, 'a clean one gained nothing');
      s.prog = o.time * 0.999; won('the hold was not won', 1500);
    },
    draw(){
      const id = M().def.id, i = M().i, again = () => need(T.start(id, i), 'it did not start again'), men = () => live().filter(e => e !== S().e);
      const face = () => { need(S().e, 'no gunman'); need(until(() => S().p === 1, 1500), 'he never got ready'); };
      // too soon
      face(); step(40); soft(); T.press(); step(70); need(S().p === 3 && !S().e.dead && hurt(), 'a shot too soon was let go'); need(!men().some(f => f.aiHold), 'his men are still waiting');
      // too slow
      again(); face(); until(() => S().p === 2, 500); soft(); step(90); need(S().p === 3 && !S().e.dead && hurt(), 'he let you be too slow');
      // nobody waits for it: a plain fight
      again(); step(30); hit(men()[0], 20); step(3); need(S().p === 3 && !men().some(f => f.aiHold), 'a shot at his men did not start it');
      // and in time
      again(); face(); const n = men().length; until(() => S().p === 2, 500); step(10); T.press(); step(20); need(S().e.dead, 'outdrawn, and still standing'); note(men().filter(f => f.routT > G.gt).length + ' of ' + n + ' ran');
      need(men().some(f => f.routT > G.gt), 'nobody ran'); G.slowmoT = 0;
      need(until(() => M().i !== i || M().won, 3000, () => { T.clear(); const c = M().s.cur; if (c) put(c.x, c.z); }), 'the post was not taken');
    },
    ghost(){
      const i = M().i, id = M().def.id, t0 = G.gt; let n = 0, was = [S().x, S().z], went = 0;
      need(S().F, 'no figure'); need(until(() => M().i !== i, 60 * 150, () => { tidy(); const s = M().s, c = s && s.cur; n++; went = Math.max(went, Math.hypot(S().x - was[0], S().z - was[1])); if (c && T.walk(c.x, c.z, 6.4) && n % 90 === 0) T.clear(e => Math.hypot(e.group.position.x - c.x, e.group.position.z - c.z) > 6.5); }), 'the course never ended');
      note('ran it in ' + secs(t0) + ', he had ' + S().his.length + ' posts'); need(went > 8, 'he never set off'); need(M().carry.edge, 'beaten, and nothing came of it'); const e = duel(); need(e.hp < e.maxHp * 0.99, 'the next one is not shaken');
      // and left to it, he finishes: the record stands
      const d = GAME.missionById(id).objectives[i].twist, work = d.work; d.work = 2; const on = T.start(id, i); d.work = work;   // (a quick day for him, to keep this short)
      need(on, 'it did not start again'); need(until(() => S().p === 2, 60 * 200, () => put(P().x, P().z)), 'he never finished'); note('his time ' + S().his.at(-1) + ' s'); M().carry.edge = null; GAME.skipObjective(); step(30); need(!(M().carry && M().carry.edge), 'he won, and the next one is shaken all the same');
    },
    lift(){
      const V = () => M().vip.g.position, i = M().i, kid = () => M().vip.g.userData.kids[0], tidy = (r) => T.clear(e => Math.hypot(e.group.position.x - V().x, e.group.position.z - V().z) > r);
      need(until(() => S().p === 2, 2400, () => { T.walk(V().x + 0.5, V().z - 1.5, 7, 0.6); tidy(8); }), 'it never came down'); need(solids.includes(S().sol), 'they could walk through it');
      let w0 = S().w; step(120, () => { put(S().x + 8, V().z); T.clear(); }); need(S().w > w0 + 0.04, 'they cannot lift it alone'); need(kid().userData.reach > 0.8, 'their hands are down');
      GAME.spawnEnemy('grunt', V().clone().add(P().clone().set(1.5, 0, -1.5))); const f = enemies.at(-1); f.aiHold = true; f.home = f.group.position.clone(); w0 = S().w; step(120, () => put(S().x + 8, V().z)); need(S().w < w0, 'somebody at them, and it still goes up'); hit(f, 999);
      w0 = S().w; let n = 0, k = 0; until(() => n > 1, 900, () => { k++; put(S().x, S().z - 2.3); T.clear(); if (T.work()) n++; }); const alone = k / 60 / (D().time ?? 22); need(n > 1 && S().w - w0 > alone * 1.4, 'a hand with it is no quicker (' + (S().w - w0).toFixed(2) + ' from ' + n + ' presses, ' + alone.toFixed(2) + ' without)'); note(n + ' presses: +' + Math.round((S().w - w0) * 100) + '%');
      S().w = 1; need(until(() => S().p === 3, 60), 'it never got to the top');
      need(until(() => V().z > S().z + 2.3 || M().i !== i, 900, () => { G.spawnQueue.length = 0; T.clear(); T.walk(V().x, V().z + 1.5, 7, 0.6); }), 'they did not go under'); const own = S();
      for (let k = 0; k < 3; k++) GAME.spawnEnemy('grunt', P().clone().set(own.x - 3 + k * 3, 0, own.z - 1.2)); const mine = enemies.slice(-3); for (const e of mine){ e.state = 'chase'; e.st = 0; }
      need(until(() => own.p >= 4, 700, () => T.walk(own.x, own.z + 6, 7, 0.6)), 'they never let it go'); until(() => own.p >= 5, 300); step(3); note(mine.filter(e => e.dead).length + ' of 3 under it'); need(mine.some(e => e.dead), 'nobody was under it'); need(!own.sol, 'it is still in the way');
      need(until(() => M().i !== i || M().won, 2400, () => { T.clear(); if (M().vip) T.walk(V().x, V().z + 1, 7, 0.6); }), 'they never got to the ships');
    },
    lightsout(){
      const o = M().o, v = P().clone().set(1, 0, 0), i = M().i, al = () => (S().foes || []).filter(e => !e.dead), out = [o.stack[0] - 3, o.stack[1] + 5];
      need(until(() => M().s.phase === 'clear', 2400, () => { put(o.stack[0], o.stack[1]); if (GAME.work().sites.some(s => s.kind === 'call')) T.key('f', 'KeyF'); }), 'the door never opened');
      need(until(() => S().p === 2, 300), 'the lights stayed on'); step(10); need(S().at.length === al().length && al().length > 2, S().at.length + ' torches for ' + al().length);
      soft(); step(240, () => put(...out)); need(!hurt() && !S().on, 'found round the corner in the dark');
      const f = al().find(e => e.patrol && !e.patrol.alert), h0 = f.hp; hit(f, 5); need(h0 - f.hp > 6, 'a blow from the dark is only a blow'); step(2, () => put(...out)); need(f.dead || f.patrol.look, 'hit, and he does not look');
      const g = al().find(e => e.patrol && !e.patrol.alert), q = g.group.position; let n = 0; need(until(() => g.patrol && g.patrol.alert, 300, () => { n++; const y = g.group.rotation.y; put(q.x + Math.sin(y) * 3, q.z + Math.cos(y) * 3); }), 'in his torch, and not seen'); note('seen after ' + (n / 60).toFixed(1) + ' s'); step(30, () => { const y = g.group.rotation.y; put(q.x + Math.sin(y) * 3, q.z + Math.cos(y) * 3); }); need(S().on > 0, 'seen, and nobody comes');
      n = 0; need(until(() => S().on === 0, 1200, () => { n++; put(...out); }), 'they never lose you'); note('lost in ' + (n / 60).toFixed(1) + ' s');
      need(until(() => M().i !== i || M().won, 1500, () => { put(...out); T.clear(); }), 'the room was not cleared');
    },
    throws(){
      // keeping up with it down the street, an answer to each crate as it comes; then a run with no answer at all
      const jedi = G.hero === 'jedi', i = M().i;
      const run = (answer, secs) => {
        let n = 0, trips = 0, was = 0, loads = 0, hits = 0, last = 100, held = false, at = -99; const seen = new Set(), how = {}; soft();
        const spot = (d) => { const R = M().s.P; d = Math.max(0, Math.min(R.len - 0.01, d)); let k = 0; while (k < R.pts.length - 2 && d > R.cum[k + 1]) k++; const a = R.pts[k], b = R.pts[k + 1], t = (d - R.cum[k]) / (R.cum[k + 1] - R.cum[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
        until(() => M().i !== i || !M().s.P || (answer ? trips > 1 : hits > 1 && loads > 0), 60 * secs, () => {
          const s = M().s; if (M().i !== i || !s || !s.P) return; n++;
          const d = s.d - 13; if (d > 0 || n < 5){ const [x, z] = spot(Math.max(0, d)), dx = x - P().x, dz = z - P().z, l = Math.hypot(dx, dz), v = Math.min(l, 0.2); if (l > 6) put(x, z); else if (l > 0.01){ P().x += dx / l * v; P().z += dz / l * v; } }
          T.clear(e => e === s.clash); if (s.clash && s.clashT > 1) s.clash.hp = 1;
          if (held){ T.up(); held = false; }
          for (const e of tw().live){ if (!seen.has(e.id)){ seen.add(e.id); if (e.type === 'topple') loads++; } if (e.type !== 'hurl') continue; if (e.how){ if (!e.counted){ e.counted = true; how[e.how] = (how[e.how] || 0) + 1; } continue; } if (!answer) continue; const b = e.body.position, dd = dist(b); G.yaw = Math.atan2(b.x - P().x, b.z - P().z); G.pitch = 0; if (jedi ? e.flew && dd < 2.4 && n - at > 30 : dd < 26 && n - at > 7){ T.down(); held = true; at = n; } }
          if (s.tripT > 0 && !(was > 0)) trips++; was = s.tripT;
          if (player.hp < last - 1) hits++; last = player.hp; if (player.hp < 45) last = player.hp = 100;
        });
        T.up(); T.tough = true; return { trips, hits, loads, how };
      };
      need(M().s.P && M().quarry, 'no quarry'); const a = run(true, 40); need(a.trips > 0, 'no answer trips it: ' + JSON.stringify(a)); note('tripped it ' + a.trips + '×, ' + JSON.stringify(a.how));
      need(T.start(M().def.id, i), 'it did not start again'); const b = run(false, 45); need(b.hits > 0, 'nothing it throws does any harm: ' + JSON.stringify(b)); need(b.loads > 0, 'it never pulled a load down'); note('no answer: hit ' + b.hits + '×, ' + b.loads + ' loads'); GAME.skipObjective(); step(180); need(!(tw().live || []).some(e => e.type === 'hurl'), 'its crates are still coming');
    },
    convoy(){
      const id = M().def.id, i = M().i, sol = () => solids.filter(c => c.carrier).length, q = () => M().quarry.g.position; let s, R, wp, last, hits = 0, shells = 0;
      const begin = () => { if (s) need(T.start(id, i), 'it did not start again'); s = M().s; R = s.P; wp = 0; last = tw().events; };
      const prog = () => { let best = 1e9, at = 0; for (let k = 0; k < R.pts.length - 1; k++){ const [ax, az] = R.pts[k], [bx, bz] = R.pts[k + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((P().x - ax) * dx + (P().z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + dx * t - P().x, az + dz * t - P().z); if (d < best){ best = d; at = R.cum[k] + t * (R.cum[k + 1] - R.cum[k]); } } return at; };
      // down the road after it at sp m/s, never past it (a hero who has run on to the gate can't catch it any more)
      const chase = (sp) => () => { const at = prog(); while (wp < R.pts.length - 1 && at > R.cum[wp] - 1.5) wp++; if (at < s.d - 1) T.walk(R.pts[wp][0], R.pts[wp][1], sp, 0.5); for (const e of tw().live) if (e.type === 'blast' && e.id > last){ last = e.id; shells++; } if (player.hp < 99){ hits++; player.hp = 100; } };
      begin(); step(5); need(S().at.length === 3 && S().on && q().y > 1.2, 'it is not riding'); need(sol() > 0, 'the trucks are not solid');
      soft(); need(until(() => shells > 3 || s.hold, 900, chase(8.4)) && shells > 3, 'the gun is silent'); T.tough = true;
      // the gun, shot out by a hero with one
      if (G.hero !== 'jedi'){ const g = () => { const a = S().at[0]; return { x: a[0] - Math.sin(a[2]) * 2.35, z: a[1] - Math.cos(a[2]) * 2.35 }; }; let k = 0; const ok = until(() => S().out > 0, 900, () => { const t = g(), at = Math.max(0, s.d - 15); if (dist(t) > 20){ let j = 0; while (j < R.pts.length - 2 && at > R.cum[j + 1]) j++; const a = R.pts[j], b = R.pts[j + 1], u = (at - R.cum[j]) / (R.cum[j + 1] - R.cum[j]); put(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); } G.yaw = Math.atan2(t.x - P().x, t.z - P().z); G.pitch = 0; if (k % 9 === 0) T.down(); if (k % 9 === 4) T.up(); k++; }); T.up(); need(ok, 'its gun cannot be shot out'); note('gun out in ' + (k / 60).toFixed(1) + ' s'); need(until(() => !S().out, 600, chase(8.4)), 'it never came back'); }
      // from the start again, to its first stand: its guard falls, and it is caught where it stood, with the road still ahead of it
      begin(); soft(); need(until(() => s.hold, 1500, chase(8.4)), 'it never made a stand'); note(shells + ' shells, hit ' + hits + '×'); const come = chase(8.4);
      need(until(() => !s.hold, 1500, () => { T.clear(e => e === s.clash); come(); }), 'the stand never broke'); need(until(() => s.clash, 900, chase(13)), 'it could not be caught'); const e = s.clash;
      step(90); need(e.flipY < 0.1 && !S().on, 'caught, and it is still up there'); T.tough = true; e.hp = 1; need(until(() => !s.clash, 600), 'it never broke away'); need(until(() => S().on && !S().air && q().y > 1.2, 1500, () => put(P().x, P().z)), 'it never got back on');
      // short of the gate: the gunship
      s.stand.forEach(t => t.done = true); s.hold = null; for (const a of s.amb) a.fired = true; T.clear(); s.d = S().d = Math.max(s.d, R.len - (D().stop ?? 24) - 3); put(...R.pts.at(-3)); s.run.graceT = 99;
      need(until(() => S().p === 1, 600), 'nobody found them'); const own = S(); until(() => own.hit.every(h => h != null), 400); need(own.hit.every(h => h != null), 'not all three were hit'); step(90); need(!own.on && sol() === 6, sol() + ' posts for three wrecks');
      GAME.skipObjective(); need(until(() => foe() && foe().state === 'chase', 1500), 'no duel at the gate'); need(tw().kind === 'convoy' && sol() === 6, 'the wrecks are gone'); need(GAME.solids.filter(c => c.carrier).every(c => GAME.navClearance(c.x, c.z) === 0), 'foes and clan have no way round the wrecks: the path-finding does not know they are there'); fell(foe());
    },
  };

  /* ---------- one run: [mission, kind, objective] ---------- */
  const settle = () => { GAME.startMission('refuge', 0); G.mode = 'play'; T.tough = true; step(20); };
  const lost = (kind) => {   // what it left behind, if anything
    if (tw().kind === kind) return 'it is still running'; if ((shared.gravMul ?? 1) !== 1) return 'the gravity is off'; if (solids.some(c => c.carrier || c.fallen)) return 'something of its is still solid';
    if (enemies.some(e => (e.hand && !e.rails) || e.echo != null || e.loose || e.veil)) return 'a foe is still in its hands'; if (GAME.squad.allies.some(a => a.sung)) return 'a squadmate is still turned'; return null;
  };
  window.playMoment = ([id, kind]) => {
    T.notes.length = 0; T.way = null; const n0 = tw().props;
    try {
      const def = GAME.missionById(id), i = def.objectives.findIndex(o => o.twist && o.twist.kind === kind && !o.twist.after); if (i < 0) throw new Error('no such objective');
      if (!T.start(id, i)) throw new Error('it never started'); if (tw().kind !== kind) throw new Error('running: ' + tw().kind);
      // a restart a few seconds in: clean
      step(240); if (!T.start(id, i)) throw new Error('a restart never started'); if (tw().kind !== kind || tw().t > 1.5) throw new Error('a restart kept the old one'); { const l = lost(null); if (l) throw new Error('after a restart, ' + l); }
      PLAYS[kind](); settle(); const l = lost(kind); if (l) throw new Error('afterwards ' + l);
      return { ok: true, say: T.notes.join(' · ') };
    } catch(e){ T.up(); T.tough = true; const m = M(), s = tw().s || {}; return { ok: false, say: (e.message || e) + '   (' + [...T.notes, 'phase ' + (s.phase ?? s.p), 'me ' + P().toArray().map(v => v.toFixed(1)), 'objective ' + m.i, m.s && m.s.foe ? 'foe ' + m.s.foe.state + ' ' + Math.round(m.s.foe.hp) + '/' + Math.round(m.s.foe.maxHp) : live().length + ' foes'].join(' · ') + ')' }; }
  };
};

/* ---------- who plays what ---------- */
// every mission with one of them, for every hero who can play it: read from the game, so a new one is covered the day it's added
const list = () => {
  const out = [], own = Object.keys(PLAYS), OWN = { 'iron-road': 'mando' };   // (a story-only mission with no hero named is one of the trooper's, or this one)
  for (const h of ['jedi', 'mando', 'trooper']){ GAME.G.hero = h; GAME.setHero(h);
    for (const id of Object.keys(GAME.missionDefs())){ const d = GAME.missionById(id); if (!d || !d.objectives || !(d.heroes || (d.campaignOnly ? [OWN[id] || 'trooper'] : [h])).includes(h)) continue;

      for (const k of new Set(d.objectives.filter(o => o.twist && own.includes(o.twist.kind) && !o.twist.after).map(o => o.twist.kind))) out.push([h, id, k]); } }
  // …and the ones that travel (data/twist-deck.js), on a remix that deals each
  const pool = GAME.remixes.pool();
  for (const k of own.filter(k => GAME.TWIST_DECK[k])) find: for (let w = 0; w < 300; w++) for (const m of pool){ const id = w ? 'remix:' + m + ':' + w : 'remix:' + m, d = GAME.missionById(id); if (d.sig.includes(GAME.TWIST_DECK[k].name)){ out.push([d.heroes ? d.heroes[0] : 'jedi', id, k]); break find; } }
  return out;
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HERO = process.env.HERO ? process.env.HERO.split(',') : null;
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
const open = async (h) => { const p = await steppedPage(browser, h, errors); await p.evaluate(install); return p; };
const first = await open('jedi'); let all = (await first.evaluate(list)).filter(([h, id, k]) => (!HERO || HERO.includes(h)) && (!ONLY || ONLY.includes(k) || ONLY.includes(id))); await first.close();
// no hero named: each mission once, the heroes taking turns, and the trials the Mandalorian's story stages elsewhere twice
if (!HERO){ const seen = {}; let n = 0; for (const [, id, k] of all) seen[id + k] ??= n++; const turn = (id, k) => { const hs = all.filter(w => w[1] === id && w[2] === k).map(w => w[0]); return hs[seen[id + k] % hs.length]; }; all = all.filter(([h, id, k]) => h === turn(id, k) || (h === 'mando' && id.startsWith('trial-'))); }
// two heroes at once, no more: each has a browser page of its own
const by = {}; for (const w of all) (by[w[0]] = by[w[0]] || []).push(w);
const lists = Object.values(by).sort((a, b) => b.length - a.length);
await Promise.all([0, 1].map(async () => { while (lists.length){ const mine = lists.shift(), page = await open(mine[0][0]);
  for (const [h, id, k] of mine){ const t0 = Date.now(), e0 = errors.length, r = await page.evaluate(w => playMoment(w), [id, k]), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(11) + (id + ' (' + h + ')').padEnd(28) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900)); }
  await page.close(); } }));
await browser.close();
console.log(failed || !ran ? '\nMOMENTS SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' moments play through');
process.exit(failed || !ran ? 1 : 0);
