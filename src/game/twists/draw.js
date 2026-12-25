// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DRAW (A Job in Salt Hollow, the street outside the cantina): they sent a gunman, and he wants it done the old way.
// He stands in the middle of the street and his men stay out of it. Face him, and wait: when he goes for it there is
// less than a second to shoot first. Beat him and he drops where he stands, and half of his men run for it.
//   Ways to answer: outdraw him · don't play (put a shot into any of them first, and it is a plain fight from there) ·
//   or lose it: a shot too soon or too late is one he answers, and he is still standing when his men come in.
//   name, kicker · near: m he will start it at · wait: [least, most] s before he goes for it · window: s you have ·
//   dmg: his shot · grit: × his health if the draw goes his way · line: { … }
import * as THREE from 'three';
import { TW, ev, defineEvent, prop, line, words, ringMesh, beamMesh, layBeam, pickHero, puffAt, tell } from './kit.js';
import { G, player, enemies } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { damageEnemy } from '../../enemies/damage.js';
import { spawnEnemy } from '../../enemies/spawn.js';
import { fireBolt } from '../../enemies/bolts.js';
import { breakLine } from '../../enemies/rout.js';
import { findClearSpawn, segBlockedTall, groundAt } from '../../world/collision.js';
import { diffDmgMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { S as SFX } from '../../audio/sfx.js';
import { gust } from '../../audio/director.js';
import { heard } from '../../audio/voices.js';
import { eventAll } from '../../audio/events.js';
import { players } from '../../player/players.js';

const FACE = 0, WAIT = 1, DRAW = 2, OVER = 3;
const alive = (e) => e && !e.dead && !e.converted && enemies.includes(e);
// the shot that settles it, seen on both screens: p: { a: x, y, z from, b: x, y, z to, win }
defineEvent('quickshot', {
  late: () => 0.3,
  start(e){
    const p = e.p; e.m = prop(beamMesh(p.win ? 0xffe08a : 0xff4a3a, 0.05, 1)); e.meshes.push(e.m);
    layBeam(e.m, V3(...p.f), V3(...p.t)); burst(V3(...p.f), 0xffc060, 8, 6, 2, 0.4); burst(V3(...p.t), p.win ? 0xffe08a : 0xff6a4a, 14, 8, 4, 0.6);
    if (p.win) SFX.gun('single', { pos: V3(...p.f), k: 1.3 }); else SFX.foeShot(V3(...p.f), 'marshal', true);
    SFX.blastHit(V3(...p.t), 1.4);
  },
  update(e){ e.m.material.opacity *= 0.86; return e.age < 0.5; },
});

export default {
  mood: { fill: 0.96, sun: 1.12, fog: 0xe2b070 },
  begin(tw, ctx){
    const S = TW.s = { p: FACE, t: 0, e: null, face: 0, at: 0, ring: null, weed: null };
    if (ctx.guest) return;
    // he takes the middle of the street, out of the post's own light (spot: how far from it); his men go to the walls and
    // leave him to it
    const post = ctx.o.posts[0].at, off = tw.spot || [0, 0], c = findClearSpawn(post[0] + off[0], post[1] + off[1], 1.2), { x, z } = c;
    let k = 0;
    for (const e of enemies){
      if (e.dead) continue;
      const side = k % 2 ? 1 : -1, h = findClearSpawn(x + side * (6 + (k >> 1) * 1.4), z + 1.5 + (k >> 1) * 2.4, 0.9); k++;
      e.aiHold = true; e.home = V3(h.x, 0, h.z);
      e.group.position.x = h.x; e.group.position.z = h.z;
    }
    spawnEnemy('blaster', V3(c.x, 0, c.z), { keep: true });
    const e = S.e = enemies[enemies.length - 1];
    e.callName = words(tw.name, 'THE QUICK HAND'); e.group.scale.multiplyScalar(1.06); e.aiHold = true; e.home = V3(c.x, 0, c.z); e.marker = true;
    e.group.userData.bodyMat.color.lerp(new THREE.Color(tw.tint ?? 0x3a2a22), 0.55);
  },
  update(tw, dt, ctx){
    const S = TW.s;
    S.t += dt;
    TW.k = clamp(TW.k + (S.p === WAIT || S.p === DRAW ? dt * 1.5 : -dt), 0, 1);
    // a weed blowing down the street while nobody moves
    if (S.p === WAIT && !S.weed){
      S.weed = prop(new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: 0x8a6a3a, wireframe: true }))); S.wx = -9; gust('dust');
    }
    if (S.weed && S.weed.visible){
      S.wx += dt * 4.2; const bx = S.x ?? 0, bz = S.z ?? 0, x = bx + S.wx, z = bz - 3.4 + Math.sin(S.wx) * 0.5;
      S.weed.position.set(x, groundAt(x, z, 3) + 0.42 + Math.abs(Math.sin(S.wx * 1.7)) * 0.5, z); S.weed.rotation.z -= dt * 8; S.weed.visible = S.wx < 11;
    }
    if (S.ring){ S.ring.visible = S.p === WAIT || S.p === DRAW; S.ring.material.color.setHex(S.p === DRAW ? 0xffffff : 0xffb050); S.ring.position.set(S.x, groundAt(S.x, S.z, 3) + 0.08, S.z); S.ring.scale.setScalar(S.p === DRAW ? 1.9 : 1.2 + 0.12 * Math.sin(S.t * 5)); }
    else if (S.x != null) S.ring = prop(ringMesh(0xffb050, 0.12, 0.85));
    if (S.p !== S.was){ S.was = S.p; if (ctx.guest) S.from = G.gt - (S.p === WAIT ? -0.2 : 0.02); if (S.p === DRAW){ SFX.drawNow(V3(S.x, 1.4, S.z)); G.shake = Math.max(G.shake, 0.15); } }
    // this screen's own trigger, told to whoever runs it (a partner's counts as much as yours)
    if ((S.p === WAIT || S.p === DRAW) && S.sent !== player.atkPressAt && (player.atkPressAt ?? -9) >= S.from && player.hp > 0 && !player.downed && !G.cutscene){ S.sent = player.atkPressAt; tell(['draw', S.p]); }
    if (ctx.guest || S.p === OVER) return;
    const e = S.e;
    if (!alive(e)){ this.over(tw, S, 'rude'); return; }
    const p = e.group.position, h = pickHero(p.x, p.z), d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z);
    S.x = p.x; S.z = p.z;
    for (const f of enemies) if (!f.dead && !f.aiHold && f.state !== 'spawn'){ f.aiHold = true; f.home = f.group.position.clone(); }   // (nobody else moves)
    e.group.rotation.y = Math.atan2(h.pos.x - p.x, h.pos.z - p.z);
    if (S.hp == null) S.hp = enemies.reduce((a, f) => a + (f.dead ? 0 : f.hp), 0);
    const hp = enemies.reduce((a, f) => a + (f.dead ? 0 : f.hp), 0), shot = hp < S.hp - 0.5; S.hp = hp;
    if (G.cutscene) return;
    if (S.p === FACE){
      if (shot){ this.over(tw, S, 'rude'); return; }
      if (!S.said && S.t > 2){ S.said = true; showBanner(e.callName, line(tw), 4.2, { twist: 1, kicker: words(tw.kicker, 'HE WANTS TO DRAW') }); eventAll('moan', V3(p.x, 3, p.z)); heard(e.group, line(tw), e.callName); }
      const clear = d < (tw.near ?? 17) && d > 3 && !segBlockedTall(h.pos.x, h.pos.z, p.x, p.z, 1.45);
      S.face = clear ? S.face + dt : 0;
      if (S.face > 1.6 && S.t > 4.4){ S.p = WAIT; S.t = 0; S.go = rand(...(tw.wait || [1.7, 3.6])); S.from = G.gt + 0.2; }
      else if (S.t > (tw.bored ?? 24)){ this.over(tw, S, 'bored'); return; }
    } else if (S.p === WAIT){
      if (shot){ this.over(tw, S, 'soon', h); return; }
      if (S.t > S.go){ S.p = DRAW; S.t = 0; S.from = G.gt; S.win = (tw.window ?? 0.75) / clamp(diffDmgMul(), 0.75, 1.5) + (players.length > 1 ? 0.25 : 0); floater(V3(p.x, p.y + 2.5, p.z), 'DRAW!', '#ffffff', 'key'); e.kick = 0.6; }
    } else if (S.p === DRAW){
      if (shot) this.over(tw, S, 'won', h);
      else if (S.t > S.win) this.over(tw, S, 'late', h);
    }
  },
  heard(tw, a, mine){
    const S = TW.s;
    if (a[0] !== 'draw' || (S.p !== WAIT && S.p !== DRAW) || !alive(S.e)) return;
    this.over(tw, S, a[1] === DRAW && S.p === DRAW ? 'won' : 'soon', (!mine && players.find(q => !q.local)) || players[0]);
  },
  over(tw, S, how, h){
    const e = S.e;
    S.p = OVER; S.t = 0;
    for (const f of enemies) f.aiHold = false;
    if (how === 'won'){
      const p = e.group.position, dx = p.x - h.pos.x, dz = p.z - h.pos.z, l = Math.hypot(dx, dz) || 1;
      ev('quickshot', { f: [h.pos.x + dx / l * 0.7, h.pos.y + 1.35, h.pos.z + dz / l * 0.7], t: [p.x, p.y + 1.35, p.z], win: 1 });
      G.slowmo = 0.28; G.slowmoT = 1.5; G.shake = Math.max(G.shake, 0.4);
      damageEnemy(e, e.hp + 1, V3(dx / l, 0, dz / l), 13, true, false, { launch: true });
      const n = breakLine(p, e, 30);
      for (const f of enemies) if (!f.dead && !(f.routT > G.gt)) f.stunT = Math.max(f.stunT || 0, 1.6);
      showBanner('OUTDRAWN', n ? words(tw.won, 'His men have seen enough.') : '', 2.6); SFX.reward(2);
    } else if (how === 'soon' || how === 'late'){
      const p = e.group.position, from = V3(p.x, p.y + 1.4, p.z), dir = V3(h.pos.x, h.pos.y + 1.2, h.pos.z).sub(from).normalize();
      fireBolt(from, dir, 46, (tw.dmg ?? 22) * diffDmgMul(), false, false, e); e.kick = 1;
      e.maxHp = e.hp = Math.round(e.maxHp * (tw.grit ?? 2.2)); puffAt(p.x, p.z, 0xd9b47c, 8);
      showBanner(how === 'soon' ? 'TOO SOON' : 'TOO SLOW', how === 'soon' ? 'He saw it coming. Now it is all of them.' : 'He got there first. Now it is all of them.', 2.4);
      SFX.uiDeny();
    } else if (how === 'rude') showBanner('', words(tw.rude, 'NOBODY WAITED FOR THE DRAW'), 1.8);
    else showBanner('', words(tw.bored2, 'HE IS TIRED OF WAITING'), 1.8);
  },
  status(tw){ const S = TW.s; return S.p === FACE ? words(tw.name, 'THE QUICK HAND') + ' · FACE HIM' : S.p === WAIT ? 'WAIT FOR HIM TO GO FOR IT' : S.p === DRAW ? 'SHOOT!' : null; },
  target(){ const S = TW.s; return S.p === FACE && S.x != null ? V3(S.x, 0, S.z) : null; },
  snap(){ const S = TW.s; return S.x == null ? null : [S.p, Math.round(S.x * 10) / 10, Math.round(S.z * 10) / 10]; },
  sync(tw, w){ const S = TW.s; if (S.p !== w[0]) S.t = 0; S.p = w[0]; S.x = w[1]; S.z = w[2]; },
  done(){ for (const f of enemies) f.aiHold = false; },
  end(){ for (const f of enemies) f.aiHold = false; },
};
