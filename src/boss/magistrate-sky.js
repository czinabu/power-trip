// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HE BURNS HIS OWN THRONE ROOM (the Iron Magistrate, once, at the last of his bar) — he sets the floor alight, his own men and all, and
// takes to the air over it, where he thinks nobody can reach him.
//   HIS ROUND   he circles you overhead and drops rockets onto marked ground, and every so often he dives at you
//   THE CORD    X, for the Mandalorian, is the whipcord (a Jedi's Pull does the same): it catches him, he tows you across the floor by
//               it, and you walk back against him until his jets give and he comes down at your feet
//   HIS JETS    or shoot him out of the sky: whatever lands on him up there goes into the same count
//   THE END     he gets up from the first fall. The second breaks his pack, and he is on his knees. The last blow is yours
//               (boss/last-blow.js)
// Nobody is stuck in it: after `most` s his fuel is gone, he comes down by himself, wide open, and the fight goes on.
// With no room to fly (a small arena) he makes his last charge, as before (boss/magistrate.js). The numbers are data/magistrate-sky.js.
//
// CO-OP: the host's move. Each browser burns, throws its cord and is towed for itself, and tells the host what it adds to the count
// ('msh'); everyone hears how it stands, and who has a cord on him ('ms', through hooks.fin).

import * as THREE from 'three';
import { G, shared, player, enemies, bolts, isMando } from '../state.js';
import { keyFor, keyName } from '../engine/rebind.js';
import { V3, clamp, rand } from '../utils.js';
import { SKY as c } from '../data/magistrate-sky.js';
import { CLEAR } from '../data/stand-clear.js';
import { scene, camera } from '../engine/renderer.js';
import { players, huntable, targetable } from '../player/players.js';
import { playerPos, dashSafe } from '../player/helpers.js';
import { heroAim } from '../player/aim.js';
import { gauntletPoint } from '../fx/palms.js';
import { castGesture } from '../player/jedi/force.js';
import { gadgetPose } from '../player/anim/gadgetpose.js';
import { hideIndicators } from '../enemies/cleanup.js';
import { spotBlocked, spotInHazard, groundAt, solidAt } from '../world/collision.js';
import { turnTo, hurtHero, hudSay } from './finale.js';
import { seatOf } from './duo.js';
import { offArmOut } from './free-arm.js';
import { cutClear } from './stand-clear.js';
import { jets, spearArm, edge, cracks, launch, boom, areaHit, vent, above } from './magistrate.js';
import { stageCam, stagedOn, killCamKind, lensSees } from '../engine/killcam.js';
import { tellFx, TELLS } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { storyBeat } from '../game/story.js';
import { hooks } from '../net/run.js';
import { net as link, on, send } from '../net/session.js';
import { S, sfx } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';

const CORD = 0xbfe8ff, FIRE = 0xff7a1a, HOT = 0xffd24a;
// m from (x, z) to the line on the floor from p to q
const toLine = (x, z, p, q) => { const dx = q.x - p.x, dz = q.z - p.z, k = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - p.x - dx * k, z - p.z - dz * k); };
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const damp = (a, b, dt, r) => a + (b - a) * (1 - Math.exp(-r * dt));
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const r2 = n => Math.round(n * 100) / 100;

/* what he is at up there, on this screen, or null
     e: him (or the puppet of him) · host: this screen runs him · at: 'burn' | 'round' | 'tell' | 'run' | 'climb' | 'fall' | 'down' | 'up' | 'end'
     | 'hung' (on his knees, beaten) | 'spent' · age: s of that · all: s of the whole of it · fires: [{ x, z, y }] · lit: how high they burn
     p: 0..1 of the way to bringing him down · n: times he has fallen · on: the seats of everybody with a cord on him
     cord: this hero's own, or null: { t: s since it bit (less than 0: on its way), seen } · cd: s before the next */
let T = null;
const FLIES = { round: 1, tell: 1, run: 1, climb: 1 };

/* ---------------- HIS SIDE (the host, or a solo fight) ---------------- */
const net = (e, s, extra) => { if (hooks.fin) hooks.fin({ k: 'ms', n: e.nid, s, ...extra }); };
const half = () => Math.min(shared.arenaHalf, shared.arenaHalfZ || shared.arenaHalf);
const clearAt = (x, z, y, m) => Math.abs(x) < shared.arenaHalf - m - 1 && Math.abs(z) < (shared.arenaHalfZ || shared.arenaHalf) - m - 1 && !spotBlocked(x, z, m, true) && !spotInHazard(x, z, m) && Math.abs(groundAt(x, z, y + 0.6) - y) < 0.4;
export const burnSky = {
  id: 'burnSky', once: true, alone: true,   // (alone: nobody else is sent in while it runs, game/mission.js)
  // (he never reaches for it himself: it is what the blow that takes him to its share of his bar brings on, boss/finale.js lastMoves)
  can: () => false,
  able: () => half() >= c.half,
  start(e, C, M){
    e.hyper = true; M.hp = e.hp;
    // (the floor they are on, if he takes off from the steps of his throne: off the steps' height not one fire found level ground)
    const at = (p) => groundAt(p.x, p.z, p.y + 1); M.y = Math.min(at(e.group.position), ...players.filter(targetable).map(p => at(p.pos)));
    const m = { f: fires(e, M.y), y: r2(M.y) };
    begin(e, m, true); net(e, 'on', m);
    sweepFoes(e); storyBeat('sky');
    e.vel && e.vel.set && e.vel.set(0, 0, 0);
  },
  update(e, C, M, dt){
    if (!T || T.e !== e) return true;
    const g = e.group, t = T.age, q = g.position;
    T.all += dt; e.flyY = T.at === 'down' || T.at === 'end' ? null : T.y + (e.flipY || 0);   // (one height, whatever he passes over: enemies/ai.js)
    if (T.at !== 'down' && T.at !== 'spent') M.open = false;
    if (players.every(p => !p.here || p.down)) return true;   // (nobody left standing in it)
    if (T.on.length) T.on = T.on.filter(s => players.some(p => p.here && !p.down && seatOf(p) === s));   // (nobody holds him who has gone)
    if (FLIES[T.at]){
      e.hpFloor = Math.min(e.hp, M.hp);
      T.budget = Math.min(c.pace * 0.4, (T.budget ?? 0) + c.pace * dt);
      if ((T.tick = (T.tick || 0) - dt) <= 0){ T.tick = 0.15; net(e, 'k', { p: r2(T.p), c: T.on }); }
      if (T.p >= 1){ to('fall', e); aimFall(e, C, M); return false; }
      if (T.all > c.most){ M.y0 = e.flipY; to('spent', e); return false; }
    }
    if (T.at === 'burn'){ turnTo(e, C, dt, 3); e.flipY = damp(e.flipY || 0, c.round.alt * ss(0, c.rise, t), dt, 4); if (t >= c.burn){ M.dive = c.round.first - 2; M.rk = c.rocket.first; to('round', e); } return false; }
    if (T.at === 'round'){
      turnTo(e, C, dt, 6); round(e, C, M, dt);
      M.rk -= dt; if (M.rk <= 0){ M.rk = c.rocket.every; rocket(e, C); }
      M.dive -= dt; if (M.dive <= 0 && !T.on.length && C.dist > 4){ to('tell', e); tellFx('dodge', q, 3, c.dive.tell); S.windup(q, true); }
      return false;
    }
    if (T.at === 'tell'){
      turnTo(e, C, dt, 9); e.flipY = damp(e.flipY, c.dive.alt + 1.2, dt, 3);
      if (T.on.length){ M.dive = 2; to('round', e); return false; }   // (caught as he gathers himself: he doesn't get to)
      if (t < c.dive.tell) return false;
      M.dx = C.tx; M.dz = C.tz; M.go = 0; M.len = C.dist + c.dive.over; M.hit = false; to('run', e); S.whoosh(q, true); S.rocket(q);
      return false;
    }
    if (T.at === 'run'){
      const v = c.dive.speed * dt, nx = q.x + M.dx * (v + 0.8), nz = q.z + M.dz * (v + 0.8), over = walled(e, nx, nz), stop = over && walled(e, nx, nz, 2.2);
      if (!stop){ q.x += M.dx * v; q.z += M.dz * v; } M.go += v; g.rotation.y = Math.atan2(M.dx, M.dz); e.flipY = over ? e.flipY + 14 * dt : damp(e.flipY, c.dive.alt, dt, 9);   // (up over whatever is low enough)
      for (const p of players) if (p.here && !p.down && !M.hit && flat(q, p.pos) < c.dive.hit && Math.abs(p.pos.y - T.y - e.flipY) < 2){
        if (p.local && dashSafe()) continue;
        M.hit = true;
        if (hurtHero(e, p, c.dive.dmg, q.clone(), { melee: true, unblockable: true, noClash: true }) === 'hit' && p.local){ player.vel.x += M.dx * c.dive.knock; player.vel.z += M.dz * c.dive.knock; player.vel.y = Math.max(player.vel.y, 4); }
      }
      if (M.go < M.len && !stop && Math.abs(q.x) < shared.arenaHalf - 2 && Math.abs(q.z) < (shared.arenaHalfZ || shared.arenaHalf) - 2) return false;
      to('climb', e); return false;
    }
    if (T.at === 'climb'){ turnTo(e, C, dt, 4); e.flipY = damp(e.flipY, c.round.alt, dt, 2.6); if (t > c.dive.climb){ M.dive = rand(...c.round.every); to('round', e); } return false; }
    if (T.at === 'fall'){
      const k = clamp(t / c.drop, 0, 1);
      q.x = M.fx + (M.lx - M.fx) * k; q.z = M.fz + (M.lz - M.fz) * k; e.flipY = M.y0 * (1 - k * k); e.hpFloor = Math.min(e.hp, M.hp);
      if (k < 1) return false;
      e.flipY = 0; T.n++;
      const last = T.n >= c.falls;
      if (!last){ e.hp = Math.min(e.hp, share(M, 1)); e.hpFloor = share(M, 2); e.openUntil = G.gt + c.down; M.open = true; e.hyper = false; }
      to(last ? 'end' : 'down', e);
      if (!last) vent(e, c.down / 2.4);
      return false;
    }
    if (T.at === 'down'){ if (t < c.down) return false; M.hp = Math.min(M.hp, e.hp); e.hyper = true; T.p = 0; T.all = 0; to('up', e); return false; }
    if (T.at === 'up'){ turnTo(e, C, dt, 5); e.hpFloor = Math.min(e.hp, M.hp); e.flipY = damp(e.flipY, c.round.alt, dt, 4); if (t > c.up){ M.dive = c.round.first - 2; M.rk = 1; to('round', e); } return false; }
    if (T.at === 'end'){
      e.hpFloor = 2; e.hp = Math.max(2, Math.min(e.hp, M.hp * (1 - ss(0.1, c.end * 0.8, t))));
      if (t < c.end) return false;
      e.hp = 1; T.done = true; net(e, 'done'); return true;   // (and he is on his knees: boss/finale.js DEFEAT)
    }
    // his fuel is gone
    const k = clamp(t / 0.6, 0, 1); e.flipY = (M.y0 || 0) * (1 - k * k);
    if (k >= 1 && !M.landed){ M.landed = true; e.hyper = false; e.hpFloor = 1; e.openUntil = G.gt + c.spent; vent(e, c.spent / 2.4); boom(q, 3.2, 1.2); }
    M.open = k >= 1;
    return t > c.spent + 0.6;
  },
  end(e){
    e.flipY = 0; e.flyY = null; e.legMode = null; e.kneel = 0; jets(e, 0);
    if (!T || T.e !== e) return;
    e.hpFloor = 1;
    if (T.done){ hang(); return; }
    net(e, 'off'); skyDrop();
  },
};
// what his bar can fall to: by the first fall, and by the end of his lying there after it
const share = (M, k) => Math.max(2, Math.ceil(M.hp * (1 - k * 0.3)));
function to(at, e){ net(e, 's', { a: at, c: T.on, x: T.last }); stage(at); }
// does something stand as high as he flies, there?
function walled(e, x, z, up = 0){
  const y = T.y + (e.flipY || 0) + up;
  for (const [a, b] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) for (const h of [0.5, 1.8]) if (solidAt(x + a, y + h, z + b)) return true;
  return false;
}
// round the hero he is after, as high as whoever has him lets him be
function round(e, C, M, dt){
  const q = e.group.position, r = c.round, held = T.on.length > 0;
  if (held){
    // he strains against it, away from whoever has him, and it brings him lower
    const p = players.find(o => seatOf(o) === T.on[0]) || players[0], dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz) || 1, v = d < 10 ? 2.2 * dt : -(d - 10) * 3 * dt;   // (...and is dragged along by whoever walks off with him)
    const lim = shared.arenaHalf - 2.5, nx = clamp(q.x + dx / d * v, -lim, lim), nz = clamp(q.z + dz / d * v, -lim, lim); if (!walled(e, nx, nz)){ q.x = nx; q.z = nz; }
  } else {
    if (M.a == null){ M.a = Math.atan2(q.x - C.pp.x, q.z - C.pp.z); M.turn = Math.random() < 0.5 ? 1 : -1; }
    M.a += M.turn * r.turn * dt;
    const wx = C.pp.x + Math.sin(M.a) * r.out - q.x, wz = C.pp.z + Math.cos(M.a) * r.out - q.z, d = Math.hypot(wx, wz) || 1, v = Math.min(d, r.pace * dt);
    const lim = shared.arenaHalf - 2.5, limZ = (shared.arenaHalfZ || shared.arenaHalf) - 2.5, nx = clamp(q.x + wx / d * v, -lim, lim), nz = clamp(q.z + wz / d * v, -limZ, limZ);
    if (!walled(e, nx, nz) || walled(e, q.x, q.z)){ q.x = nx; q.z = nz; }
    else if (G.gt > (M.shy || 0)){ M.shy = G.gt + 1; M.turn *= -1; }   // (a pillar in his way: he goes back round the other side)
  }
  const y = r.alt * (1 - 0.22 * T.p) + r.bob * Math.sin(G.gt * 2.1) + (held ? 0.18 * Math.sin(G.gt * 23) : 0);
  e.flipY = damp(e.flipY || 0, y, dt, 4);
}
function rocket(e, C){
  const k = c.rocket, x = C.pp.x + (C.hero.local ? player.vel.x * 0.3 : 0), z = C.pp.z + (C.hero.local ? player.vel.z * 0.3 : 0), at = V3(x, 0, z), from = above(e, 1.8);
  tellFx('area', at, k.r, k.tell);
  launch(from, at, k.tell, 2, (p) => { boom(p, k.r); areaHit(e, p, k.r, k.dmg, 5); });
  net(e, 'rk', { q: [r2(from.x), r2(from.y), r2(from.z)], b: [r2(x), r2(z)] });
}
// down at the feet of whoever caught him, or straight down
function aimFall(e, C, M){
  const q = e.group.position, p = T.last != null && players.find(o => seatOf(o) === T.last && o.here) || null;
  M.fx = q.x; M.fz = q.z; M.y0 = e.flipY; M.lx = q.x; M.lz = q.z;
  if (p){ const dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, Math.max(c.near, d - 7)); M.lx = p.pos.x + dx / d * r; M.lz = p.pos.z + dz / d * r; }
  // (on clear floor: the nearest there is to that)
  for (let i = 0; i < 90; i++){ const a = i * 2.4, r = i * 0.12, x = M.lx + Math.sin(a) * r, z = M.lz + Math.cos(a) * r; if (clearAt(x, z, T.y, 0.8) && !T.fires.some(f => flat(f, { x, z }) < c.fire.r * f.s + 1.6) && !players.some(o => o.here && flat(o.pos, { x, z }) < 1.6)){ M.lx = x; M.lz = z; return; } }
}
// where the floor burns: clear of him and of everybody else as it is lit, with room to walk between
function fires(e, y){
  const k = c.fire, q = e.group.position, out = [], from = players.filter(targetable);
  const mx = (q.x + from.reduce((s, p) => s + p.pos.x, 0) / (from.length || 1)) / (from.length ? 2 : 1), mz = (q.z + from.reduce((s, p) => s + p.pos.z, 0) / (from.length || 1)) / (from.length ? 2 : 1);
  for (let i = 0; i < 160 && out.length < k.n; i++){
    const a = rand(0, Math.PI * 2), r = rand(...k.out), x = mx + Math.sin(a) * r, z = mz + Math.cos(a) * r;
    if (Math.hypot(x - q.x, z - q.z) < k.off || from.some(p => Math.hypot(x - p.pos.x, z - p.pos.z) < k.off) || out.some(f => Math.hypot(x - f[0], z - f[1]) < k.apart) || !clearAt(x, z, y, k.r * 0.7)) continue;
    out.push([r2(x), r2(z)]);
  }
  return out;
}
export const skyHigh = (e) => !!(T && T.e === e && FLIES[T.at]);
// what a blow on him is worth while it runs (his look's damage): up there it goes into his jets
export function skyArmour(e, dmg){
  if (!T || !T.host || T.e !== e || T.at === 'spent' || T.at === 'down' || T.at === 'hung') return dmg;
  if (!FLIES[T.at] || !(dmg > 0)) return null;
  const n = Math.min(dmg / c.jets, Math.max(0, T.budget || 0)); T.budget -= n; T.p = Math.min(1, T.p + n);
  if (G.gt > (T.spat || 0)){ T.spat = G.gt + 0.12; sparks(above(e, 1.5), HOT, 5, 8, { up: 1 }); }
  return 0.01;
}
// his own men are the first of it to burn. (In the sandbox you put them there: they stay)
function sweepFoes(e){
  for (let i = bolts.length - 1; i >= 0; i--) if (!bolts[i].friendly){ scene.remove(bolts[i].mesh); bolts.splice(i, 1); }
  if (G.sandbox) return;
  G.spawnQueue.length = 0;
  for (const o of enemies) if (o !== e && !o.dead && !o.converted){ o.dead = true; o.state = 'fade'; o.st = 1; hideIndicators(o); burst(V3(o.group.position.x, 1.2, o.group.position.z), FIRE, 14, 6, 4, 0.9); }
}

/* ---------------- ON EVERY SCREEN ---------------- */
function begin(e, m, host){
  skyDrop();
  T = { e, host, at: 'burn', age: 0, all: 0, y: m.y || 0, fires: m.f.map(([x, z]) => ({ x, z, y: groundAt(x, z, (m.y || 0) + 0.7), s: rand(0.8, 1.15), a: rand(0, 6) })), lit: 0, p: 0, n: 0, on: [], cord: null, cd: 0, last: null, burnt: 0, drawn: 0 };
  shared.cordAt = cordAt;
  MUSIC.bossBeat(c.burn);
  hudSay('HE BURNS IT ALL');
  S.roar(e.group.position); S.rocket(e.group.position);
  cutClear(e, CLEAR.turn, () => stageCam('sky', e, hisShot(e)), 'low');
}
function stage(at){
  T.at = at; T.age = 0; const e = T.e, p = e.group.position;
  if (at === 'fall'){ T.held = T.cord ? 1 : 0; T.cord = null; T.on = []; hudSay(null); S.boom(p, 0.9); sparks(above(e, 1.6), HOT, 18, 11, { up: 1 }); burst(above(e, 1.6), 0x3a3a3a, 16, 5, 3, 1.3); G.hitstop = Math.max(G.hitstop, 0.06); }
  else if (at === 'down' || at === 'end') landed(at === 'end');
  else if (at === 'up'){ T.p = 0; S.rocket(p); S.whoosh(p, true); }
  else if (at === 'spent'){ T.cord = null; T.on = []; floater(above(e, 3.0), 'OUT OF FUEL', '#ffe27a', 'key'); }
  if (at === 'run' || at === 'fall' || at === 'spent') T.cord = null;
  T.said = null;
}
function landed(last){
  const e = T.e, p = e.group.position;
  boom(p, last ? 5 : 3.6, 1.6); S.slam(p); G.shake = Math.max(G.shake, 0.8);
  floater(above(e, 2.8), last ? 'HIS PACK IS GONE' : 'DOWN — OPEN', '#ffe27a', 'key'); S.reward(1);
  T.n = last ? c.falls : Math.max(1, T.n);
  if (!last) return;
  hudSay(null); T.out = true;   // (and the fires die down round him)
  for (let i = 0; i < 3; i++) burst(above(e, 1.4), i ? FIRE : 0x2a2a2a, 20, 10, 6, 1.1);
  player.camKickT = null;
  cutClear(e, CLEAR.turn, () => stageCam('torn', e, endShot(e)), 'low');
}
function hang(){ stage('hung'); T.done = true; T.out = true; T.e.upperMode = null; if (!T.host) T.e.legMode = null; }
export function skyDrop(){
  if (T){ const e = T.e; if (T.at !== 'hung'){ hudSay(null); if (!T.host){ e.legMode = null; e.upperMode = null; e.kneel = 0; } e.group.rotation.x = 0; } }
  T = null; shared.cordAt = null; player.leash = null; dropArt();
}

/* a frame of it, on every screen (boss/magistrate-finale.js) */
export function skyFrame(e, dt){
  if (player.leash && !(T && T.cord && T.cord.t >= 0)) player.leash = null;
  if (!T || T.e !== e) return;
  T.age += dt; T.cd = Math.max(0, T.cd - dt); T.burnt = Math.max(0, T.burnt - dt);
  if (T.out) T.lit = Math.max(0, T.lit - dt / 1.6);
  else T.lit = T.at === 'burn' ? ss(c.lit, c.lit + 0.5, T.age) : 1;
  if (T.at === 'burn' && !T.set && T.age > c.lit){ T.set = true; for (const f of T.fires){ burst(V3(f.x, f.y + 0.4, f.z), FIRE, 14, 7, 6, 1); spawnGroundShock(V3(f.x, f.y + 0.1, f.z), FIRE, c.fire.r + 0.8, 0.4, 0.8); } S.boom(e.group.position, 1); G.shake = Math.max(G.shake, 0.5); }
  if (T.at !== 'hung') pose(e, dt);
  shown(dt); scorch(dt); cord(dt); draw(e, dt);
  if (T.at === 'hung' && T.lit <= 0) skyDrop();
}
// how it stands, over his bar
function shown(){
  const n = FLIES[T.at] ? Math.round(T.p * 20) * 5 : -1, held = !!(T.cord && T.cord.t >= 0), key = n + (held ? 'h' : '');
  if (n < 0 || key === T.said) return;
  T.said = key; hudSay((held ? 'PULL BACK' : isMando() ? keyName(keyFor('x')) + ' · CATCH HIM' : G.hero === 'jedi' && G.unlocked.pull ? keyName(keyFor('c')) + ' · PULL HIM' : 'SHOOT HIM DOWN') + ' · ' + n + '%');
}
// his body: flame poured over the floor as he goes up; forward over it as he flies; the spear out as he dives; torn at by the cord; down in the
// wreck of it, and on his knees
function pose(e, dt){
  const g = e.group, t = T.age, at = T.at, held = T.on.length > 0;
  let lean = 0, k = 0, one = 0;
  if (!T.host && at !== 'hung') e.upperMode = 'off';
  if (at === 'burn'){ const p = ss(0.3, 0.7, t) * (1 - ss(c.burn - 0.5, c.burn, t)); offArmOut(e, 0.75 * p, 0, dt, 9); spearArm(e, -0.9 * p, dt); lean = 0.22 * p; if (p > 0.4) pour(e); jets(e, 1, dt); }
  else if (at === 'round' || at === 'climb' || at === 'up'){ jets(e, held ? 0.6 + 0.4 * Math.random() : 1, dt); spearArm(e, held ? -1.1 + 0.3 * Math.sin(G.gt * 13) : -0.5, dt); offArmOut(e, held ? 0.7 : 0.15, held ? 0.5 * Math.sin(G.gt * 9) : 0, dt, 9); lean = held ? -0.25 + 0.12 * Math.sin(G.gt * 17) : 0.14; }
  else if (at === 'tell'){ jets(e, 1, dt); spearArm(e, -0.1, dt); edge(e, t / c.dive.tell); lean = -0.2; }
  else if (at === 'run'){ jets(e, 1, dt); spearArm(e, -0.6, dt, 22); edge(e, 1); lean = 0.55; if (Math.random() < 0.9) burst(above(e, 0.6), 0xffa23a, 2, 3, 1, 0.9); }
  else if (at === 'fall'){ jets(e, 0.4 * Math.random(), dt); offArmOut(e, 0.6, 1, dt, 16); spearArm(e, -1.4, dt, 16); lean = -0.55; if (Math.random() < 0.9) burst(above(e, 1.3), 0x2e2e2e, 2, 2, 1, 1.4); }
  else if (at === 'down' || at === 'spent'){ const len = at === 'down' ? c.down : c.spent + 0.6; jets(e, 0, dt); k = at === 'spent' && t < 0.6 ? 0 : ss(at === 'spent' ? 0.6 : 0, at === 'spent' ? 0.9 : 0.25, t) * (1 - ss(len - 0.45, len, t)); lean = 0.32 * k; spearArm(e, 0.5, dt); k *= 0.75; }
  else if (at === 'end'){ jets(e, 0, dt); k = ss(0, 0.3, t); one = 0.6 * k; lean = 0.42 * k * (1 - 0.5 * ss(0.5, c.end, t)); spearArm(e, 0.6, dt); offArmOut(e, 0.35 * k * (1 - ss(0.7, c.end, t)), 0, dt, 9); if (Math.random() < dt * 30) burst(above(e, 1.5), Math.random() < 0.5 ? FIRE : 0x3a3a3a, 1, 3, 3, 1); }
  if (at !== 'burn' && at !== 'run' && at !== 'tell') edge(e, 0);
  e.legMode = at === 'end' || at === 'down' || at === 'spent' && t > 0.6 ? 'off' : 'air'; e.kneel = k; e.kneelOne = one;
  cracks(e, at === 'down' || at === 'end' || held ? 0.6 + 0.4 * Math.random() : 0.35);
  g.rotation.x = damp(g.rotation.x, lean, dt, 12);
}
function pour(e){
  const u = e.group.userData, tip = u.flameTip ? (u.flameTip.updateWorldMatrix(true, false), u.flameTip.getWorldPosition(_a)) : above(e, 1.3);
  _b.set(Math.sin(e.group.rotation.y + Math.sin(T.age * 5) * 0.9), -1.7, Math.cos(e.group.rotation.y + Math.sin(T.age * 5) * 0.9)).normalize();
  sparks(tip, Math.random() < 0.5 ? HOT : FIRE, 5, 17, { dir: _b, cone: 0.25, life: 0.55, size: 0.8, grav: 4 });
}

/* ---------------- THE FLOOR (this screen's own hero) ---------------- */
function scorch(){
  if (T.lit < 0.6 || T.burnt > 0 || player.downed || G.mode !== 'play' || stagedOn()) return;
  const p = playerPos();
  for (const f of T.fires) if (Math.hypot(p.x - f.x, p.z - f.z) < c.fire.r * f.s && p.y - f.y < 1.1){
    if (dashSafe()) return;
    T.burnt = c.fire.tick; hurtHero(T.e, players[0], c.fire.dmg, V3(f.x, p.y, f.z), { blast: true, unblockable: true }); burst(V3(p.x, p.y + 0.6, p.z), FIRE, 6, 4, 3, 0.7); return;
  }
}

/* ---------------- THE CORD (this screen's own hero) ----------------
   kind: 'cord' (X: engine/input.js) · 'pull' (a Force Pull: player/jedi/force.js). → true when it went for him, and the press is spent */
function cordAt(kind){
  if (!T || !FLIES[T.at] || T.at === 'run' || T.cord || player.downed || G.mode !== 'play') return false;
  const at = above(T.e, 1.2), o = playerPos(), d = Math.hypot(at.x - o.x, at.y - o.y - 1.4, at.z - o.z), aim = heroAim(), to = at.clone().sub(aim.origin).normalize();
  // (the reticle near him will do: with a pillar or a crate close behind it, what the reticle lies on is that)
  const off = Math.min(aim.dir.angleTo(to), camera.getWorldDirection(_a).angleTo(_b.copy(at).sub(camera.position)));
  if (d > c.cord.range || off > c.cord.aim) return false;
  if (kind === 'cord' && (!isMando() || T.cd > 0)) return isMando();
  T.cord = { t: -(0.08 + d / 150), kind }; T.cd = c.cord.cd;
  if (kind === 'cord'){ gadgetPose('reel'); sfx(900, 0.06, 'square', 0.05, 320); player.aiming = 0.6; }
  return true;
}
function cord(dt){
  const L = T.cord; if (!L) return;
  if (player.downed || G.mode !== 'play'){ off(); return; }
  const was = L.t; L.t += dt; if (L.t < 0) return;
  const e = T.e, q = e.group.position, p = playerPos(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
  if (was < 0){
    tell(0, 1); S.dash(); sfx(160, 0.12, 'sawtooth', 0.06, 70); sparks(above(e, 1.2), CORD, 9, 9, { life: 0.2, size: 0.4 }); G.shake = Math.max(G.shake, 0.2);
    floater(p, 'PULL BACK', '#bfe8ff', 'key'); L.sent = 0; L.got = 0;
  }
  if (L.t > c.cord.hold || d > c.cord.range + 4){ floater(p, 'IT SLIPS', '#ff9a66'); off(); return; }
  if (stagedOn()) return;
  // he tows you, unless you are rolling or in the air over it
  if (!(player.dashT > 0)){ const v = c.cord.tow * (d > 4 ? 1 : 0) * dt; p.x += dx / d * v; p.z += dz / d * v; if (Math.random() < dt * 24) burst(V3(p.x, p.y + 0.08, p.z), 0x9a9288, 1, 2, 0.8, 0.8); }
  const m = player.moveVel, back = m ? -(m.x * dx + m.z * dz) / d : 0;
  L.taut = damp(L.taut || 0, back > c.cord.lean ? 1 : 0, dt, 10);
  player.leash = { face: Math.atan2(dx, dz), k: L.taut };
  if (!isMando() && !(player.castT > 0)) castGesture('pull', 0.36);
  if (back > 0 && player.grounded){ p.x += dx / d * back * c.cord.weight * dt; p.z += dz / d * back * c.cord.weight * dt; }   // (he is a weight to walk with)
  if (back > c.cord.lean){ L.got += dt / c.cord.pull; if (Math.random() < dt * 9) sfx(rand(120, 170), 0.09, 'sawtooth', 0.035, 60); }
  if ((L.sent += dt) > 0.12 || L.got > 0.5){ L.sent = 0; if (L.got > 0) tell(L.got, 1); L.got = 0; }
}
function off(){ if (T.cord && T.cord.t >= 0) tell(0, 0); T.cord = null; T.cd = c.cord.cd; }
function tell(d, on){ if (T.host) hauled(link.slot || 0, d, on); else send({ t: 'msh', d: r2(d), c: on, s: link.slot || 0 }); }
function hauled(seat, d, on){
  if (!T || !FLIES[T.at]) return;
  const i = T.on.indexOf(seat); if (on && i < 0) T.on.push(seat); else if (!on && i >= 0) T.on.splice(i, 1);
  if (on) T.last = seat;
  if (d > 0) T.p = Math.min(1, T.p + d);
}
on('msh', (m) => { if (T && T.host && link.role === 'host') hauled(m.s | 0, clamp(+m.d || 0, 0, 0.4), !!m.c); });

/* ---------------- THE LOOK OF IT: the fires, and every cord on him ---------------- */
const art = { group: null };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const TONGUES = 7, SEGS = 14;
const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending });
function makeArt(){
  const g = art.group = new THREE.Group(), n = Math.max(1, T.fires.length * TONGUES);
  // each fire: tongues of it, dark orange outside and pale within, on a red ring that says how far it reaches
  art.out = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false }), n);
  art.inn = new THREE.InstancedMesh(new THREE.ConeGeometry(0.28, 0.72, 5, 1, true).translate(0, 0.36, 0), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), n);
  for (const m of [art.out, art.inn]){ m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.renderOrder = 3; }
  art.rings = T.fires.map(f => {
    const o = new THREE.Group(), r = c.fire.r * f.s, ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 36).rotateX(-Math.PI / 2), glow(TELLS.dodge.color, 0.8)), bed = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), glow(FIRE, 0.4));
    ring.position.y = 0.07; bed.position.y = 0.05; o.add(ring, bed); o.position.set(f.x, f.y, f.z); o.userData = { ring, bed }; return o;
  });
  art.cords = [0, 1, 2, 3].map(() => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: CORD, toneMapped: false }), SEGS); m.frustumCulled = false; m.visible = false; return m; });
  g.add(art.out, art.inn, ...art.rings, ...art.cords); g.traverse(o => { o.userData.noBake = true; }); scene.add(g);
}
function dropArt(){
  if (!art.group) return;
  scene.remove(art.group); art.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); art.group = null;
}
function draw(e, dt){
  if (!art.group) makeArt();
  const lit = T.lit, t = G.gt; let i = 0;
  T.fires.forEach((f, fi) => {
    const R = art.rings[fi].userData, warn = T.at === 'burn' ? ss(0.2, 0.6, T.age) : 1;
    const low = stagedOn() ? 1 : 0.22 + 0.78 * ss(c.fire.r, c.fire.r + 2, toLine(f.x, f.z, camera.position, playerPos()));   // (low between the lens and the hero: a fire there hid them both)
    R.ring.material.opacity = 0.75 * (T.out ? lit : warn); R.bed.material.opacity = (0.34 + 0.08 * Math.sin(t * 9 + fi)) * lit; art.rings[fi].visible = !T.out || lit > 0.01;
    for (let k = 0; k < TONGUES; k++, i++){
      const a = f.a + k * 2.4, r = k ? c.fire.r * f.s * (0.35 + 0.42 * ((k * 0.37) % 1)) : 0, fl = 0.72 + 0.28 * Math.sin(t * (7 + k * 1.3) + fi * 2 + k), h = c.fire.tall * (k ? 0.45 + 0.35 * ((k * 0.61) % 1) : 1) * fl * lit * low;
      _a.set(f.x + Math.sin(a) * r, f.y, f.z + Math.cos(a) * r); _q.setFromAxisAngle(_b.set(Math.cos(t * 3 + k), 0, Math.sin(t * 2.6 + fi)).normalize(), 0.13);
      _m.compose(_a, _q, _s.set(1.5 * (0.6 + 0.4 * lit), Math.max(0.001, h), 1.5)); art.out.setMatrixAt(i, _m); art.inn.setMatrixAt(i, _m);
    }
    if (lit > 0.3 && Math.random() < dt * 3) burst(V3(f.x + rand(-1, 1), f.y + rand(0.8, 2), f.z + rand(-1, 1)), Math.random() < 0.7 ? HOT : 0x3a3a3a, 1, 1.5, 3.5, 1.4);
  });
  art.out.visible = art.inn.visible = lit > 0.01 && i > 0; art.out.instanceMatrix.needsUpdate = art.inn.instanceMatrix.needsUpdate = true;
  // every cord on him: this hero's from the moment it leaves the wrist, a partner's once it has bitten
  const me = link.slot || 0, his = above(e, 1.25); let n = 0;
  for (const p of players){
    const L = p.local ? T.cord : null, seat = seatOf(p); if (n >= art.cords.length || !(p.local ? L : T.on.includes(seat) && seat !== me && FLIES[T.at])) continue;
    const m = art.cords[n++], from = p.local ? gauntletPoint() : V3(p.pos.x, p.pos.y + 1.2, p.pos.z), out = L && L.t < 0 ? clamp(1 + L.t / 0.2, 0.05, 1) : 1, sag = c.cord.sag * (L ? 1 - (L.taut || 0) : 0.3) * (L && L.t < 0 ? 0 : 1) * 0.5;
    m.visible = true; m.material.color.setHex(L && L.kind === 'pull' ? 0x7fd4ff : CORD);
    const pt = (k, o) => { o.lerpVectors(from, his, k * out); o.y -= Math.sin(k * Math.PI) * sag; o.x += Math.sin(t * 40 + k * 9) * 0.03 * (L ? L.taut || 0 : 0); return o; };
    for (let s = 0; s < SEGS; s++){ pt(s / SEGS, _a); pt((s + 1) / SEGS, _b); const len = _a.distanceTo(_b); _q.setFromUnitVectors(UP, _b.sub(_a).normalize()); _m.compose(_a, _q, _s.set(1, len, 1)); m.setMatrixAt(s, _m); }
    m.instanceMatrix.needsUpdate = true;
  }
  for (; n < art.cords.length; n++) art.cords[n].visible = false;
}

/* ---------------- THE SHOTS ---------------- */
const _l = new THREE.Vector3();
// low, before him as he goes up, with the floor catching light under him
function hisShot(e){
  const V = c.view, q = e.group.position, x = q.x, z = q.z, y = T.y, a0 = e.group.rotation.y; let best = null;
  for (const o of [0.35, -0.35, 0.75, -0.75, 0, 1.2, -1.2]) for (const b of V.back) for (const s of V.side) if (!best){
    const a = a0 + o, ux = Math.sin(a), uz = Math.cos(a);
    _l.set(x + ux * b + uz * s, y + V.up, z + uz * b - ux * s);
    if (Math.abs(_l.x) > shared.arenaHalf - 0.6 || Math.abs(_l.z) > (shared.arenaHalfZ || shared.arenaHalf) - 0.6 || players.some(p => p.here && toLine(p.pos.x, p.pos.z, _l, q) < (flat(p.pos, _l) < 3.5 ? 1.5 : 0.8)) || T.fires.some(f => Math.hypot(f.x - _l.x, f.z - _l.z) < c.fire.r + 0.7)) continue;
    if (lensSees(_l, x, y + 2, z) && lensSees(_l, x, y + c.round.alt + 1.5, z)) best = { ux, uz, b, s };
  }
  return (k, a, KC) => {
    if (!best || !T || T.at !== 'burn') return false;
    const b = best.b - V.in * ss(0, 1, k);
    KC.lens.set(x + best.ux * b + best.uz * best.s, y + V.up, z + best.uz * b - best.ux * best.s);
    KC.look.set(x, y + V.look[0] + (V.look[1] - V.look[0]) * ss(0, 0.45, k), z); KC.fov = V.fov;
    return true;
  };
}
// low and side-on to where he came down, on through his fall
function endShot(e){
  const V = c.shot, q = e.group.position, x = q.x, z = q.z, y = T.y, pp = playerPos(), a0 = Math.atan2(pp.x - x, pp.z - z); let best = null;
  for (const o of [0.9, -0.9, 1.3, -1.3, 0.6, -0.6, 2, -2]) for (const off of V.off) if (!best){
    _l.set(x + Math.sin(a0 + o) * off, y + V.up, z + Math.cos(a0 + o) * off);
    if (Math.abs(_l.x) > shared.arenaHalf - 0.6 || Math.abs(_l.z) > (shared.arenaHalfZ || shared.arenaHalf) - 0.6 || players.some(p => p.here && Math.hypot(p.pos.x - _l.x, p.pos.z - _l.z) < 1.6)) continue;
    if (lensSees(_l, x, y + 1.6, z) && lensSees(_l, x, y + 0.7, z)) best = _l.clone();
  }
  return (k, a, KC) => {
    if (!best || !(T ? T.at === 'end' || T.at === 'hung' : false)) return false;
    KC.lens.copy(best); KC.look.set(x, y + V.look - 0.35 * (e.kneel || 0) * ss(0.4, 1, k), z); KC.fov = V.fov;
    return true;
  };
}
// is the shot of it still up as he goes down? Then he goes down in it (his look's `fall`: boss/finale.js)
export const skyFall = () => stagedOn() && killCamKind() === 'torn';

/* ---------------- CO-OP: a partner's screen (boss/finale.js finaleNet) ---------------- */
export function skyNet(m, e){
  if (m.k !== 'ms' || !e) return;
  if (m.s === 'on'){ begin(e, m, false); return; }
  if (!T || T.e !== e) return;
  if (m.s === 's'){ T.on = m.c || []; T.last = m.x; stage(m.a); }
  else if (m.s === 'k'){ T.p = m.p; T.on = m.c || []; }
  else if (m.s === 'rk'){ const at = V3(m.b[0], 0, m.b[1]); tellFx('area', at, c.rocket.r, c.rocket.tell); launch(V3(...m.q), at, c.rocket.tell, 2, (p) => boom(p, c.rocket.r)); }
  else if (m.s === 'done') hang();
  else if (m.s === 'off') skyDrop();
}
// ...and for one who comes in in the middle of it, or takes the fight over (his look's state and arrive)
export const skyState = () => T && T.at !== 'spent' ? { at: T.at, y: r2(T.y), f: T.fires.map(f => [f.x, f.z]), p: r2(T.p), k: T.n, o: T.out ? 1 : 0 } : null;
export function skyArrive(st, e){
  if (!st || !st.f || !e.net) return;   // (whoever takes the fight over has him make it again: boss/finale.js floorOf)
  T = null; begin(e, st, false); T.set = true; T.lit = 1; T.at = st.at === 'burn' ? 'round' : st.at; T.age = 0; T.p = st.p; T.n = st.k; T.out = !!st.o;
}
// (he is on a knee already as the last blow takes hold of him: he goes on from there, boss/last-blow.js)
export function skyBeaten(e){ if (T && T.e === e && T.at === 'hung' && shared.lastBlow){ shared.lastBlow.age = 0.5; e.kneel = 1; e.kneelOne = 0.6; e.legMode = 'off'; } }
// tests and the scripted heroes (tools/): how it stands
export const skyInfo = () => T && { at: T.at, t: T.age, all: T.all, p: T.p, n: T.n, on: T.on.slice(), cord: T.cord ? T.cord.t : null, lit: T.lit, r: c.fire.r, fires: T.fires.map(f => ({ x: f.x, z: f.z })) };
skyInfo.now = () => T;   // (the thing itself: tools/smoke/coop-magistrate.mjs holds it up)
