// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NO GRAVITY (The Warship, holding the shuttle): the guns' couplings fed the deck plates too, and with those cut the
// ship can't hold its gravity. A klaxon and the lights stutter, and then everything that isn't bolted down lifts off the
// deck for a few seconds: a jump goes up and up, bodies sail when they're hit, and the garrison hangs there kicking.
// Their rifles still fire, and every shot shoves them back. Three beeps, and it all comes down at once: they hit the
// deck hard, and so does a hero who is still up there.
//   Ways to use it: cut them down while they can't stand · knock them clean out of the hangar's mouth · stay low, and
//   be the only one on your feet when it comes back.
//   marks: [frac…] how far into the hold each one comes · secs: how long it lasts · pull: what is left of the gravity (×) ·
//   mouth: [[x0, z], [x1, z]] the open side: a loose foe knocked past z there is gone · drop: { me, foe } what the landing costs ·
//   line: { … }
import * as THREE from 'three';
import { TW, prop, line, smooth, hurtMe, puffAt, pickHero } from './kit.js';
import { G, player, enemies, shared } from '../../state.js';
import { V3, rand, dampToward } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { collideSolids } from '../../world/collision.js';
import { damageEnemy } from '../../enemies/damage.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';

const WARN = 2.2, BACK = 1.4;                    // seconds of klaxon before it goes, and what the landing gets after
const TIED = { ragdoll: 1, knockdown: 1, getup: 1, fade: 1, spawn: 1, grasped: 1, leap: 1, yield: 1, spared: 1, held: 1 };   // (something else has the body)
const IDLE = 0, WARNING = 1, FLOAT = 2, LAND = 3;

// a foe off the deck: it drifts, bobs and turns. A blow (or its own rifle's kick) sends it off, and nothing stops it
function drift(e, dt, tw){
  const g = e.group, p = g.position;
  const F = e.loose || (e.loose = { vx: 0, vz: 0, y: 0, h: rand(0.8, 1.9), ph: rand(0, 6.28), hp: e.hp, kick: 0 });
  if (e.hp < F.hp - 0.5){
    const h = pickHero(p.x, p.z), ax = p.x - h.pos.x, az = p.z - h.pos.z, l = Math.hypot(ax, az) || 1, pow = Math.min(8, 3 + (F.hp - e.hp) * 0.08);
    F.vx += ax / l * pow; F.vz += az / l * pow; F.h = Math.min(3.2, F.h + 0.4);
  }
  F.hp = e.hp;
  if (e.t.ranged){   // it can still shoot, and it goes the other way when it does
    e.rooted = true;
    if ((e.kick || 0) > F.kick + 0.3){ F.vx -= Math.sin(g.rotation.y) * 2.2; F.vz -= Math.cos(g.rotation.y) * 2.2; }
    F.kick = e.kick || 0;
  } else e.stunT = Math.max(e.stunT || 0, 0.15);
  F.y = dampToward(F.y, F.h + Math.sin(TW.t * 1.3 + F.ph) * 0.25, dt, 1.6);
  e.flipY = F.y; e.legMode = 'air';
  const slow = Math.exp(-0.35 * dt), x = p.x, z = p.z;
  F.vx *= slow; F.vz *= slow;
  p.x += F.vx * dt; p.z += F.vz * dt;
  const wx = p.x, wz = p.z, y = p.y;
  collideSolids(p, 0.5 * (e.t.scale || 1), false); p.y = y;
  if (Math.abs(p.x - wx) > 0.01) F.vx *= -0.5;
  if (Math.abs(p.z - wz) > 0.01) F.vz *= -0.5;
  if (!(e.stunT > 0) && Math.hypot(p.x - x, p.z - z) < 0.001) return;
  g.rotation.z = Math.sin(TW.t * 0.9 + F.ph) * 0.4;
}
// out through the mouth and gone
function overboard(e, tw){
  const m = tw.mouth, p = e.group.position;
  if (!m || p.x < m[0][0] || p.x > m[1][0] || p.z > m[0][1]) return false;
  burst(V3(p.x, p.y + 1, p.z), 0xc8d0d8, 16, 9, 3, 0.8);
  floater(V3(p.x, p.y + 2, p.z + 2), 'SPACED', '#bfe8ff', 'key');
  SFX.whoosh(V3(p.x, p.y, p.z), true);
  untie(e);
  damageEnemy(e, e.hp + 1, V3(0, 0, -1), 14, true);
  return true;
}
function untie(e){ e.loose = null; e.rooted = false; e.flipY = 0; e.legMode = null; e.group.rotation.z = 0; }
// down it all comes
function fall(e, tw){
  const F = e.loose, p = e.group.position, y = F.y;
  untie(e);
  if (e.dead || TIED[e.state]) return;
  e.state = 'knockdown'; e.st = 1.5; e.vel.set(F.vx * 0.5, -1, F.vz * 0.5); p.y = Math.max(p.y, y);
  damageEnemy(e, tw.drop ? tw.drop.foe : 16, V3(0, 0, 1), 0, false, true);
}

/* the loose gear on the deck: crates and canisters that go up with everything else, and come down */
function gear(tw){
  const [cx, cz] = (TW.o && TW.o.at) || [0, 0], out = [];
  for (let i = 0; i < 14; i++){
    const a = i * 2.4, r = 3.5 + (i % 5) * 2.3, s = 0.28 + (i % 4) * 0.09, can = i % 3 === 0;
    const m = new THREE.Mesh(can ? new THREE.CylinderGeometry(s * 0.7, s * 0.7, s * 2.2, 10) : new THREE.BoxGeometry(s * 2, s * 1.5, s * 1.7),
                             new THREE.MeshStandardMaterial({ color: [0x8a9098, 0x5a6068, 0xa8743a, 0x4a6a88][i % 4], roughness: 0.6, metalness: 0.3 }));
    const p = V3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r); collideSolids(p, 0.5, false);
    m.position.set(p.x, s * (can ? 1.1 : 0.75), p.z); m.rotation.y = a; m.castShadow = true;
    out.push({ m: prop(m), y0: m.position.y, h: 1.2 + (i * 0.37) % 2.6, ph: i, y: m.position.y, vy: 0 });
  }
  return out;
}
// the horn over the middle of the deck
const horn = (y = 7) => { const [x, z] = (TW.o && TW.o.at) || [0, 0]; return { x, y, z }; };
function floatGear(S, dt, up){
  for (const b of S.gear){
    if (up){ b.vy = 0; b.y = dampToward(b.y, b.y0 + b.h + Math.sin(TW.t * 0.8 + b.ph) * 0.3, dt, 0.9); b.m.rotation.x += dt * 0.5 * Math.sin(b.ph); b.m.rotation.z += dt * 0.6 * Math.cos(b.ph); }
    else if (b.y > b.y0){
      b.vy -= 24 * dt; b.y = Math.max(b.y0, b.y + b.vy * dt);
      if (b.y <= b.y0){ b.m.rotation.x = b.m.rotation.z = 0; puffAt(b.m.position.x, b.m.position.z, 0x9aa0a8, 3); event('tumble', b.m.position, { stuff: 'metal', k: 0.5 }); }
    }
    b.m.position.y = b.y;
  }
}

export default {
  mood: { fill: 0.55, sun: 0.35, rim: 1.35, sky: 0.7, fog: 0x18243a },
  begin(tw){ TW.s = { p: IDLE, t: 0, n: 0, beep: 0, gear: gear(tw), falling: false, vy: 0 }; shared.gravMul = 1; },
  update(tw, dt, ctx){
    const S = TW.s, secs = tw.secs ?? 6, f = ctx.frac || 0;
    S.t += dt;
    if (!ctx.guest){
      if (S.p === IDLE && S.n < tw.marks.length && f >= tw.marks[S.n] && S.t > 1){ S.n++; S.p = WARNING; S.t = 0; }
      else if (S.p === WARNING && S.t > WARN){ S.p = FLOAT; S.t = 0; }
      else if (S.p === FLOAT && S.t > secs){ S.p = LAND; S.t = 0; }
      else if (S.p === LAND && S.t > BACK){ S.p = IDLE; S.t = 0; }
    }
    if (S.p !== S.was) this.turn(tw, S, ctx);
    // the klaxon, the lights stuttering
    if (S.p === WARNING){
      TW.k = Math.random() < 0.3 ? rand(0.1, 0.9) : TW.k;
      if ((S.horn = (S.horn || 0) - dt) <= 0){ S.horn = 0.55; S.hi = !S.hi; event('klaxon', horn(), { n: 1, hz: S.hi ? 392 : 311, gap: 0.5 }); }
    } else TW.k = dampToward(TW.k, S.p === FLOAT ? 1 : 0.15, dt, S.p === LAND ? 10 : 3);
    const up = S.p === FLOAT, pp = playerPos();
    shared.gravMul = up ? 1 - (1 - (tw.pull ?? 0.22)) * smooth(S.t / 0.5) : 1;
    floatGear(S, dt, up);
    if (up){
      if (pp.y > 8 && player.vy > 0) player.vy *= Math.max(0, 1 - dt * 6);   // (not through the roof)
      if (Math.random() < dt * 10) burst(V3(pp.x + rand(-9, 9), rand(0.2, 3), pp.z + rand(-9, 9)), 0xbfd8ff, 1, 0.4, 0.7, 1.6);
      const left = secs - S.t;
      if (left < 3 && Math.ceil(left) !== S.beep){ S.beep = Math.ceil(left); event('klaxon', horn(), { n: 1, hz: 466, gap: 0.26, k: 0.7 }); floater(V3(pp.x, pp.y + 2.1, pp.z), 'GRAVITY IN ' + S.beep, '#ffd45a'); }
    }
    // a hero still up there when it comes back comes down like everything else (a jet, a glide or a roll takes the edge off)
    if (S.falling){
      if (player.grounded){
        S.falling = false;
        if (S.vy < -15 && !(G.gt - (player.rollReqT ?? -9) < 0.4) && player.hp > 0){ hurtMe((tw.drop && tw.drop.me) || 12, pp.x, pp.z + 0.1); floater(V3(pp.x, 2, pp.z), 'HARD LANDING', '#ff9a5a'); }
      } else S.vy = player.vy;
    }
    if (ctx.guest || G.cutscene) return;
    if (up) for (let i = enemies.length - 1; i >= 0; i--){
      const e = enemies[i];
      if (e.dead || e.converted || e.t.fly || e.champion) continue;
      if (overboard(e, tw)) continue;
      if (!TIED[e.state]) drift(e, dt, tw);
    }
  },
  // a new turn of it: said and heard on both screens
  turn(tw, S, ctx){
    S.was = S.p; S.horn = 0; S.beep = 0;
    if (S.p === WARNING){
      if (!ctx.guest) if (S.n === 1) showBanner('THE GRAVITY IS GOING', line(tw), 3.6, { twist: 1, kicker: 'WARNING' }); else showBanner('', 'THE GRAVITY IS GOING', 1.6);
    } else if (S.p === FLOAT){
      event('float', horn(3));
      if (player.grounded && player.hp > 0) player.vy = Math.max(player.vy, 1.6);   // your own feet leave the deck
    } else if (S.p === LAND){
      SFX.heavy(); event('settle', horn(0)); G.shake = Math.max(G.shake, 0.7);
      S.falling = !player.grounded; S.vy = 0;
      let n = 0;
      if (!ctx.guest) for (const e of [...enemies]) if (e.loose){ fall(e, tw); n++; }
      if (n > 2) floater(V3(playerPos().x, 2.4, playerPos().z), 'THEY ALL COME DOWN', '#ffe27a', 'key');
    }
  },
  gate(){
    const S = TW.s;
    return S.p === WARNING ? { rate: 1, status: 'THE GRAVITY IS GOING', warn: true } : S.p === FLOAT ? { rate: 1, status: 'NO GRAVITY · JUMP' } : null;
  },
  snap(){ return [TW.s.p, Math.round(TW.s.t * 10) / 10, TW.s.n]; },
  sync(tw, w){ const S = TW.s; if (S.p !== w[0] || Math.abs(S.t - w[1]) > 0.5) S.t = w[1]; S.p = w[0]; S.n = w[2]; },
  // it's over (the shuttle is lifting): the deck plates hold from here on
  done(){ this.end(); },
  end(){ shared.gravMul = 1; for (const e of enemies) if (e.loose) untie(e); },
};
