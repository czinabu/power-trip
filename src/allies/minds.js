// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A SQUADMATE DECIDES FOR ITSELF (the numbers and the idea: data/ally-minds.js). allies/squad.js runs the bodies, the
// orders and the shooting, and asks here: who is most worth fighting, is that ground about to go up, is it time to drop
// back, who gets the one who is down, who is too close. The host's browser decides (allies/squad.js); a co-op guest's
// screen is sent the moves that show (move, playMove).

import { G, enemies, player, shared } from '../state.js';
import { V3, rand, clamp } from '../utils.js';
import { MINDS } from '../data/ally-minds.js';
import { SQUAD } from '../data/allies.js';
import { S } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { burst } from '../fx/particles.js';
import { puff } from '../fx/ink.js';
import { bark } from '../fx/barks.js';
import { players, huntable } from '../player/players.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { grenades, pushGrenades, lobClear } from '../enemies/grenades.js';
import { navOpenAt, navLineClear } from '../enemies/nav.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { damageEnemy } from '../enemies/damage.js';
import { fireBolt } from '../enemies/bolts.js';
import { unaware } from '../enemies/patrol.js';
import { segBlockedBySolids } from '../world/collision.js';
import { allies, isFodder, squadLink } from './squad.js';
import { heroPalm } from './hero-ally.js';

export const kindOf = (a) => a.role.melee ? 'jedi' : a.def.hero === 'mando' || a.t.model === 'mandalorian' ? 'mando' : 'trooper';
const mind = (a) => MINDS[kindOf(a)];
export const paceOf = (a) => mind(a).pace;
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const up = (a) => a.state !== 'down';
const live = (e) => !e.dead && !e.converted && e.state !== 'spawn';
const M = { sayAt: -99, tossAt: null, pickT: 0, moves: 0, last: 0 };

// a line of their own, now and then (never over the ones that answer you)
function call(a, trooper, mando, jedi){
  if (G.gt - M.sayAt < MINDS.sayEvery && G.gt >= M.sayAt) return;
  M.sayAt = G.gt;
  const k = kindOf(a);
  bark(a.group, k === 'jedi' ? jedi : k === 'mando' ? mando : trooper, { who: a.name, color: '#bfe8ff' });
}
// a fresh fight forgets the last one's clocks (allies/squad.js clearSquad)
export function resetMinds(){ M.sayAt = -99; M.tossAt = null; M.pickT = 0; }

/* ---------- once a frame, for all of them ---------- */
export function updateMinds(dt){
  if (!(dt > 0)) return;
  // how each foe is moving, so a shot can lead it
  for (const e of enemies){
    const p = e.group.position, v = e.seenV || (e.seenV = { x: 0, z: 0, px: p.x, pz: p.z });
    const vx = (p.x - v.px) / dt, vz = (p.z - v.pz) / dt, k = Math.min(1, dt * 7);
    if (vx * vx + vz * vz < 225){ v.x += (vx - v.x) * k; v.z += (vz - v.z) * k; }   // (a knock or a teleport is no stride)
    v.px = p.x; v.pz = p.z;
  }
  if (M.tossAt == null) M.tossAt = G.gt + MINDS.toss.first;
}
// where to aim to meet e: its own movement over the bolt's flight
export function leadOn(a, e, from, out){
  const p = e.group.position, v = e.seenV;
  out.set(p.x, p.y, p.z);
  if (!v || e.state !== 'chase') return out;
  const t = Math.min(1, Math.hypot(p.x - from.x, p.z - from.z) / (a.role.boltSpeed || 30)) * MINDS.lead;
  out.x += v.x * t; out.z += v.z * t;
  return out;
}

/* ---------- who to fight ---------- */
const heroHurt = () => player.hp > 0 && player.hp < maxHp() * MINDS.hurtHero;
// after a hero: nobody of ours has it, and it is close or it shoots
function afterHero(e){
  if (e.onAlly || e.allyTgt) return false;
  const t = e.t;
  for (const h of players) if (huntable(h) && flat(h.pos, e.group.position) < (t.ranged ? t.range + 2 : 5)) return true;
  return false;
}
// what a volley from o would take off it before anyone else gets a shot in
const punch = (o) => o.role.dmg * (o.role.burst || 1) * (SQUAD.dmg[G.diff] || 1) * (o.dmgMul || 1);
// metres to take off (or put on) the distance of foe e, for squadmate a
export function weigh(a, e){
  const B = mind(a);
  let s = -(B.want[e.type] || 0) - MINDS.weak * (1 - clamp(e.hp / (e.maxHp || e.hp || 1), 0, 1));
  if (e === a.target) s -= MINDS.stick;
  if (e.state === 'windup' && (e.t.sniper || e.t.grenade)) s -= MINDS.charging;
  if (afterHero(e)) s -= B.threat * (heroHurt() ? 2 : 1);
  let on = 0, due = 0;
  for (const o of allies) if (o !== a && up(o) && !o.net && o.target === e){ on++; due += punch(o); }
  if (on) s += due >= e.hp ? MINDS.enough : B.share * on;
  return s;
}
// a big foe the squad may lend a hand with, once the troops are gone
export const helpable = (e, duel) => live(e) && !isFodder(e) && !e.t.beast && !e.champion && !e.warbringer && !e.fin && e !== shared.boss && e !== shared.finale && e !== duel
  && !e.dummy && !e.aiHold && !e.wanted && !e.ff && !unaware(e) && e.state !== 'yield' && e.state !== 'spared' && e.state !== 'lock' && e.state !== 'grasped' && e.hp > (e.maxHp || e.hp) * MINDS.big.keep + 0.5;
// is there anyone of the rank and file left in this fight, for a (it looks as far as `r` m)?
export function troopsLeft(a, r = 34){
  const p = a.group.position;
  for (const e of enemies) if (live(e) && isFodder(e) && !e.dummy && flat(e.group.position, p) < r) return true;
  return G.spawnQueue.length > 0;
}
// a Jedi in on a big one: it turns to them for a while (allies/squad.js foeAllyTarget reads drawBy), and your back is your own
export function drawBig(a, e){
  const B = MINDS.big;
  if (kindOf(a) !== 'jedi' || flat(a.group.position, e.group.position) - bodyRadius(e) > a.role.reach + 1.5) return;
  if (!(e.mindT > G.gt)){
    if (G.gt < (e.mindRest || 0)) return;
    e.mindT = G.gt + B.hold; e.mindRest = G.gt + B.hold + B.rest;
    call(a, '', '', 'FACE ME.');
  }
  e.drawBy = a; e.drawT = Math.min(e.mindT, G.gt + 0.4);
}

/* ---------- out of a blast ---------- */
const spots = [];
// the ground about to go up near p: { x, z, r, t (since when it is there to see), g (the detonator) }
function blasts(p){
  spots.length = 0;
  for (const g of grenades){
    if (g.friendly || g.vel || g.vis) continue;
    const q = g.landed || g.drop ? g.ball.position : g.to;
    if (Math.abs(p.y - (g.base || 0)) < 2.5 && flat(p, q) < g.R + 6) spots.push({ x: q.x, z: q.z, r: g.R, age: g.fuseMax - g.fuse, g });
  }
  for (const e of enemies) if (!e.dead && !e.converted && e.state === 'fuse' && flat(p, e.group.position) < e.t.blastR + 6)
    spots.push({ x: e.group.position.x, z: e.group.position.z, r: e.t.blastR, age: e.t.fuse - e.st, g: null });
  return spots;
}
const inside = (x, z, pad) => spots.some(b => Math.hypot(b.x - x, b.z - z) < b.r + pad);
// the spot to run to, or null: nothing coming, or it hasn't seen it yet
export function dodgeSpot(a){
  const p = a.group.position, B = MINDS.blast;
  if (!grenades.length && !enemies.some(e => e.state === 'fuse')){ a.dodge = null; return null; }
  blasts(p);
  const hit = spots.find(b => Math.hypot(b.x - p.x, b.z - p.z) < b.r + 0.4);
  if (a.dodge){
    if (!spots.length || G.gt > a.dodge.until) a.dodge = null;
    else if (!inside(a.dodge.x, a.dodge.z, 0.3)) return a.dodge;   // (it holds there till it has gone off)
  }
  if (!hit || hit.age < mind(a).react) return null;
  if (hit.g && (sendBack(a, hit.g) || waitsFor(a, hit.g))) return null;
  let best = null, bs = 1e9;
  for (let r = 2; r <= hit.r * 2 + 2; r += 1){
    for (let k = 0; k < 12; k++){
      const an = k / 12 * Math.PI * 2, x = p.x + Math.sin(an) * r, z = p.z + Math.cos(an) * r;
      if (inside(x, z, B.pad) || !navOpenAt(x, z, 0) || !navLineClear(p.x, p.z, x, z, 0)) continue;
      const s = r + rand(0, 0.8) + (flat({ x, z }, playerPos()) < 1.6 ? 4 : 0);
      if (s < bs){ bs = s; best = { x, z }; }
    }
    if (best) break;
  }
  if (!best) return null;
  if (!a.dodge){
    call(a, hit.g ? 'GRENADE! MOVE!' : 'HE\'S LIT! GET CLEAR!', 'DETONATOR. MOVE.', 'GET CLEAR!');
    if (kindOf(a) === 'mando') jump(a);
  }
  a.dodge = { ...best, r: 0.4, run: B.run, chase: true, until: G.gt + 3 };
  return a.dodge;
}
// a Jedi with a throw ready stands its ground while it is still on its way over
const waitsFor = (a, g) => kindOf(a) === 'jedi' && G.gt >= (a.backAt || 0) && !g.landed && g.fuse > 0.4;
// a Jedi close enough throws it back where it came from
function sendBack(a, g){
  const B = MINDS.sendBack, p = a.group.position, q = g.ball.position;
  if (kindOf(a) !== 'jedi' || G.gt < (a.backAt || 0) || !(g.landed || q.y < p.y + 3) || flat(p, q) > B.reach) return false;
  // toward the nearest foe on the far side of it, else straight off
  let to = null, bd = 26;
  for (const e of enemies){ if (!live(e)) continue; const d = flat(e.group.position, q); if (d < bd && d > 2){ bd = d; to = e.group.position; } }
  const f = V3((to ? to.x : q.x) - p.x, 0, (to ? to.z : q.z) - p.z).normalize();
  if (f.lengthSq() < 0.5) return false;
  if (!pushGrenades(p, f, B.reach, -1.5, g)) return false;
  g.foeDmg = B.dmg; g.byAlly = a;
  a.backAt = G.gt + B.every;
  a.group.rotation.y = Math.atan2(f.x, f.z);
  if (a.hb) heroPalm(a); else { S.push(p); burst(V3(p.x + f.x, p.y + 1.3, p.z + f.z), 0xbfe8ff, 12, 8, 3, 0.6); }
  call(a, '', '', 'BACK TO YOU.');
  return true;
}

/* ---------- hurt, and dropping back ---------- */
// cover(a): the squad's own search for a spot (allies/squad.js findCover), or null
export function fallBack(a, cover){
  const F = MINDS.fall, k = a.hp / a.maxHp, f = a.fall;
  if (f){
    if (k >= F.until || G.gt > f.until || (!troopsLeft(a) && !(G.gt - a.hitAt < 2))){ a.fall = null; a.fallRest = G.gt + F.rest; return null; }
    if (flat(f, playerPos()) > 16){ a.fall = null; return null; }   // (you have moved on: so do they)
    return f;
  }
  if (k >= mind(a).fallAt || G.gt < (a.fallRest || 0) || !(G.gt - a.hitAt < 3) || !troopsLeft(a)) return null;
  const c = cover(a);
  let at = c;
  if (!at){   // nowhere to hide: behind you, off the line of whoever hit them
    const pp = playerPos(), fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), side = (a.slot % 2 ? 1 : -1) * 2.6;
    at = V3(pp.x - fx * F.behind - fz * side, 0, pp.z - fz * F.behind + fx * side);
    if (!navOpenAt(at.x, at.z, 0)){ a.fallRest = G.gt + 2; return null; }
  }
  a.fall = { x: at.x, z: at.z, r: 0.7, cover: !!c, until: G.gt + F.most };
  call(a, "I'M HIT! FALLING BACK!", 'HIT. FALLING BACK.', 'I NEED A MOMENT.');
  return a.fall;
}

/* ---------- getting each other up ---------- */
// who should go to whom: { by, who } or null
export function pickUp(dt, free){
  const P = MINDS.pickUp;
  if ((M.pickT -= dt) > 0) return null;
  M.pickT = P.every;
  if (player.downed || allies.some(a => up(a) && a.ord.kind === 'revive')) return null;
  for (const v of allies){
    if (up(v) || v.net || !v.body || v.body.t < P.after) continue;
    const q = v.group.position;
    if (v.body.selfUp - v.body.t < 2.5 || enemies.some(e => live(e) && !e.dummy && !unaware(e) && !e.t.ranged && flat(e.group.position, q) < P.clear)) continue;
    let by = null, bd = P.reach;
    for (const a of allies){
      if (a === v || !up(a) || a.net || a.fall || a.dodge || a.rush || !free(a)) continue;
      const d = flat(a.group.position, q);
      if (d < bd){ bd = d; by = a; }
    }
    if (by){ bark(by.group, kindOf(by) === 'mando' ? 'UP, ' + v.name + '.' : 'HOLD ON, ' + v.name + '!', { who: by.name, color: '#bfe8ff' }); return { by, who: v }; }
  }
  return null;
}

/* ---------- too close ---------- */
// the blade coming for this rifle, or null
export function tooClose(a){
  if (a.role.melee) return null;
  const p = a.group.position;
  let best = null, bd = MINDS.close.near;
  for (const e of enemies){
    if (!live(e) || e.t.ranged || e.dummy || e.allyTgt !== a) continue;
    const d = flat(e.group.position, p) - bodyRadius(e);
    if (d < bd){ bd = d; best = e; }
  }
  return best;
}
// a step back from it, or to the side with a wall behind; or null
export function giveGround(a, e){
  const p = a.group.position, q = e.group.position, d = flat(p, q) || 1, ux = (p.x - q.x) / d, uz = (p.z - q.z) / d, L = MINDS.close.back;
  for (const an of [0, 0.7, -0.7, 1.4, -1.4]){
    const c = Math.cos(an), s = Math.sin(an), x = p.x + (ux * c - uz * s) * L, z = p.z + (ux * s + uz * c) * L;
    if (navOpenAt(x, z, 0) && navLineClear(p.x, p.z, x, z, 0)) return { x, z, r: 0.4 };
  }
  return null;
}

/* ---------- a detonator of their own ---------- */
// is this the moment, and is a the one? The spot to throw it at, or null
export function tossAt(a){
  const T = MINDS.toss;
  if (M.tossAt == null || G.gt < M.tossAt) return null;
  if (a.role.melee || a.role.heal || a.role.noFire || a.throwAt || a.fall || a.dodge) return null;
  const p = a.group.position, pack = enemies.filter(e => live(e) && isFodder(e) && !e.t.fly && !e.dummy);
  if (pack.length < T.min) return null;
  let best = null, bn = T.min - 1;
  for (const e of pack){
    const q = e.group.position, d = flat(p, q);
    if (d < T.near || d > T.far || players.some(h => h.here && flat(h.pos, q) < 4)) continue;
    let n = 0, x = 0, z = 0;
    for (const o of pack) if (flat(o.group.position, q) < T.r){ n++; x += o.group.position.x; z += o.group.position.z; }
    if (n > bn){ bn = n; best = V3(x / n, 0, z / n); }
  }
  if (!best || !lobClear(V3(p.x, p.y + 1.7, p.z), best)){ M.tossAt = G.gt + 0.5; return null; }
  M.tossAt = G.gt + rand(T.every[0], T.every[1]);
  call(a, 'THEY\'RE BUNCHED UP! FRAG OUT!', 'TOO CLOSE TOGETHER. DETONATOR.', '');
  return best;
}

/* ---------- THE GUARDIAN ---------- */
// a bolt it has caught goes home to whoever fired it (the squad's hit). at: where the blade met it
export function boltHome(a, src, at){
  const T = MINDS.guard;
  if (!src || !src.group || !live(src) || !isFodder(src) || !enemies.includes(src) || Math.random() > T.home) return;
  const q = src.group.position, dir = V3(q.x - at.x, q.y + 1.3 * (src.t.scale || 1) - at.y, q.z - at.z).normalize();
  const b = fireBolt(at.clone(), dir, T.speed, T.dmg * (SQUAD.dmg[G.diff] || 1) * (player.up.squadDmg || 1), true, true, a);
  b.ally = a; b.mark = null; b.mesh.material.color.setHex(a.t.eye);
  if (squadLink.shot) squadLink.shot(at, dir, T.speed, null);
}
// you are badly hurt: the ground between you and whoever is nearest after you, or null
export function shieldSpot(){
  if (!heroHurt() || player.downed) return null;
  const pp = playerPos();
  let best = null, bd = MINDS.guard.reach;
  for (const e of enemies){ if (!live(e) || e.dummy || unaware(e) || !afterHero(e)) continue; const d = flat(e.group.position, pp); if (d < bd){ bd = d; best = e; } }
  if (!best) return null;
  const q = best.group.position, k = Math.min(2.4, bd * 0.5) / (bd || 1);
  return { x: pp.x + (q.x - pp.x) * k, z: pp.z + (q.z - pp.z) * k, r: 0.5 };
}

/* ---------- THE HUNTER ---------- */
export function jump(a){
  const J = MINDS.jump;
  if (a.hb || a.jet || a.up || G.gt < (a.jumpAt || 0)) return;   // (a hero-class one has its own hop: allies/hero-ally.js)
  a.jumpAt = G.gt + rand(J.every[0], J.every[1]);
  a.jet = { vy: J.vy, y: 0 };
  move(a, 2);
}
// more than a few steps to go: over it, not through it
export function mayJump(a, dist){
  if (kindOf(a) !== 'mando' || a.hb || dist < MINDS.jump.over || a.burstLeft > 0) return;
  if (a.jumpAt == null) a.jumpAt = G.gt + rand(1, 4);
  jump(a);
}
// how high the jump has it this frame (added to its feet, and taken off again next frame: allies/squad.js)
export function jumpStep(a, dt){
  const j = a.jet;
  if (!j) return 0;
  j.vy -= MINDS.jump.gravity * dt; j.y += j.vy * dt;
  if (j.y <= 0){ a.jet = null; S.land(0.5, a.group.position); return 0; }
  if (j.vy > -2) exhaust(a);
  return j.y;
}
function exhaust(a){
  const p = a.group.position, fy = a.group.rotation.y;
  if (Math.random() < 0.6) puff(V3(p.x - Math.sin(fy) * 0.35, p.y + 1.1, p.z - Math.cos(fy) * 0.35), 0x59c6ff, 0.35, 0.22, V3(0, -6, 0), { grow0: 0.6, shade: 0.2 });
}
const FIRE = [[0, 0xfff1b8], [0.14, 0xffd34a], [0.36, 0xff8a2a], [0.6, 0xc8461e], [0.78, 0x4a3c36]];
// the stream itself, as it looks
function stream(a, dt){
  const F = MINDS.flame, p = a.group.position, fy = a.group.rotation.y, fx = Math.sin(fy), fz = Math.cos(fy), h = 1.25 * (a.t.scale || 1);
  a.flameEmit = (a.flameEmit || 0) + dt * 42;
  for (; a.flameEmit >= 1; a.flameEmit--){
    const an = rand(-0.4, 0.4), c = Math.cos(an), s = Math.sin(an), sp = F.range * rand(2.2, 2.9);
    puff(V3(p.x + fx * 0.6 - fz * -0.25, p.y + h, p.z + fz * 0.6 + fx * -0.25), FIRE[0][1], rand(0.8, 1.3), rand(0.3, 0.42),
      V3((fx * c - fz * s) * sp, rand(0.2, 1.6), (fx * s + fz * c) * sp), { ramp: FIRE, drag: 2.2, grav: -3, grow0: 0.08, shade: 0.3, inkW: 0.12 });
  }
}
// a foe in its face: fire. True while it burns (its rifle waits)
export function flameStep(a, dt, scale){
  const F = MINDS.flame;
  if (kindOf(a) !== 'mando' || a.role.noFire) return false;
  if (!(a.flameT > 0)){
    if (a.flameAt == null) a.flameAt = G.gt + rand(1, 5);
    if (G.gt < a.flameAt || !inCone(a, F.range * 0.8, F.cone).length) return false;
    a.flameAt = G.gt + rand(F.every[0], F.every[1]); a.flameT = F.time;
    move(a, 1); event('fire', a.group.position, { secs: F.time, k: 1.6 });
    call(a, '', 'BURN.', '');
  }
  a.flameT -= dt;
  stream(a, dt);
  for (const e of inCone(a, F.range, F.cone)) damageEnemy(e, F.dmg * scale * dt, null, 0, false, true, { ally: true, by: a });
  return true;
}
function inCone(a, r, cone){
  const p = a.group.position, fy = a.group.rotation.y, fx = Math.sin(fy), fz = Math.cos(fy), out = [];
  for (const e of enemies){
    if (!live(e) || !isFodder(e) || e.dummy) continue;
    const q = e.group.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d - bodyRadius(e) < r && Math.abs(q.y - p.y) < 2.5 && (dx * fx + dz * fz) / d > cone && !segBlockedBySolids(p.x, p.z, q.x, q.z)) out.push(e);
  }
  return out;
}

/* ---------- THE FIRE TEAM ---------- */
// may this clone leave its spot for another now, or are enough of them on the move already?
export function mayMove(a){
  if (kindOf(a) !== 'trooper') return true;
  const team = allies.filter(o => up(o) && !o.net && kindOf(o) === 'trooper');
  if (team.length < 3) return true;
  const moving = team.filter(o => o !== a && o.eng && flat(o.group.position, o.eng) > 2).length;
  return moving < Math.ceil(team.length * MINDS.bound);
}

/* ---------- co-op: the moves a guest's screen has to be told of (allies/squad.js squadSnap, updatePuppet) ---------- */
// 1 the flame · 2 a jump (its height comes over with where it stands)
function move(a, code){ a.did = [(a.did ? a.did[0] + 1 : 1) % 1000, code]; if (code === 2) event('jet', a.group.position); }
export function playMove(a, did, dt){
  if (did && did[0] !== a.didSeen){
    a.didSeen = did[0];
    if (did[1] === 1){ a.flameT = MINDS.flame.time; event('fire', a.group.position, { secs: MINDS.flame.time, k: 1.6 }); }
    if (did[1] === 2){ a.jetT = 0.8; event('jet', a.group.position); }
  }
  if (a.flameT > 0){ a.flameT -= dt; stream(a, dt); }
  if (a.jetT > 0){ a.jetT -= dt; if (a.jetT > 0.3) exhaust(a); }
  return a.jetT > 0;
}
