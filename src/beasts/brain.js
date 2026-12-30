// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW A BEAST THINKS (data/beasts.js has the numbers, docs/level-design.md what it is for). A beast sits in the `enemies` list so
   whatever can hurt a foe can hurt it, but none of the foes' mind runs for it: enemies/ai.js hands its frame to updateBeast() and
   damage.js its wounds to beasts/hurt.js. e.state is 'beast' for as long as it's in charge of itself (or 'stasis' in the
   Force); anything else a power puts there (a stagger, a knockdown) is read as a REEL and handed back. What it's doing is e.b.do:

     come     run in from the edge              graze    nothing in particular (the greathorn eats, the longarm sits)
     hunt     after somebody (e.b.tgt)          go       to a noise, to see
     coil leap bite land                        the hound's
     paw charge skid toss daze                  the greathorn's
     roar swipe slam grab hurl                  the longarm's
     reel     knocked off its stride            flee leave   away from a fire, or off the field for good

   Nobody's side: it picks from heroes, their squad and the troops alike, the nearest or whoever hurt it last (pick). */

import * as THREE from 'three';
import { V3, clamp, rand } from '../utils.js';
import { G, enemies, player, shared, barrels } from '../state.js';
import { WILD, isBeast } from '../data/beasts.js';
import { S } from '../audio/sfx.js';
import { posture, flinch } from './pose.js';
import { lastBlast } from './ears.js';
import { players, huntable } from '../player/players.js';
import { allies, hurtAlly } from '../allies/squad.js';
import { hurtPlayer } from '../player/damage.js';
import { throwHero } from '../player/thrown.js';
import { damageEnemy } from '../enemies/damage.js';
import { enemyDmgScale } from '../game/survival.js';
import { diffTellMul } from '../data/difficulty.js';
import { paintLungeLine, dropLungeLine } from '../enemies/tactics.js';
import { navLineClear, navRoute, navNearestOpen, navClass } from '../enemies/nav.js';
import { collideSolids, clampToArena, groundAt, segBlockedBySolids } from '../world/collision.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { tellFx } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { groundRing } from '../fx/ink.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { hooks } from '../net/run.js';

export const CRASH = { on: null };   // (e, x, z): a greathorn has just run into something solid, there (game/thane-hunt.js)
const P = {   // the poses (beasts/pose.js): only what differs from standing easy
  easy: {}, eat: { neck: 0.95, head: 0.45, wag: 1.4 }, look: { neck: -0.18, wag: 0.4 }, prowl: { low: 0.22, neck: 0.25, head: -0.2, jaw: 0.12, wag: 0.3 },
  run: { neck: 0.1, tail: 0.3 }, flee: { neck: 0.15, low: 0.1, tail: -0.7 },
  coil: { low: 0.62, neck: 0.2, head: -0.3, jaw: 0.35, tail: 0.5, wag: 0.1 }, leap: { rear: 0.1, pitch: -0.18, neck: 0.12, jaw: 0.8, tail: 0.6, k: 1, L: [0.2, 0.75, 1.75], R: [-0.2, 0.75, 1.75] },
  snap: { low: 0.12, neck: -0.3, jaw: 0.6 }, bite: { neck: 0.4, jaw: 0.1, pitch: 0.12 }, land: { low: 0.35, neck: 0.3, jaw: 0.3 }, over: { roll: 1, jaw: 0.4, wag: 2 },
  paw: { neck: 0.62, head: 0.35, pitch: 0.1, tail: 0.6 }, charge: { neck: 0.55, head: 0.3, pitch: 0.06, tail: 0.7 }, daze: { low: 0.4, neck: 0.5, head: 0.2, jaw: 0.35, wag: 0.2 },
  gather: { neck: 0.75, head: 0.45, low: 0.18, pitch: 0.14 }, toss: { neck: -0.75, head: -0.4, pitch: -0.12, rear: 0.22 },
  sit: { low: 0.2, neck: 0.1, wag: 1 }, roar: { rear: 1.05, neck: -0.3, head: -0.25, jaw: 0.95, k: 1, L: [0.75, 1.5, 0.35], R: [-0.75, 1.5, 0.35] },
  swipeUp: { rear: 0.45, yaw: 0.4, jaw: 0.4, k: 1, L: [0.25, 0.25, 0.7], R: [-1.05, 1.15, 0.05] }, swipe: { rear: 0.35, yaw: -0.5, jaw: 0.6, k: 1, L: [0.4, 0.1, 0.5], R: [0.75, 0.65, 1.1] },
  slamUp: { rear: 1.1, neck: -0.2, jaw: 0.7, k: 1, L: [0.35, 2.15, 0.2], R: [-0.35, 2.15, 0.2] }, slam: { low: 0.3, neck: 0.35, jaw: 0.8, k: 1, L: [0.32, 0.04, 1.15], R: [-0.32, 0.04, 1.15] },
  grab: { low: 0.15, jaw: 0.5, k: 1, L: [0.3, 0.1, 0.5], R: [-0.1, 0.45, 1.25] }, hoist: { rear: 0.8, jaw: 0.8, k: 1, L: [0.4, 0.8, 0.5], R: [-0.35, 1.95, -0.1] }, hurl: { rear: 0.25, jaw: 0.9, k: 1, L: [0.3, 0.2, 0.5], R: [-0.1, 0.8, 1.35] },
  reel: { low: 0.25, neck: -0.35, head: -0.2, jaw: 0.6, pitch: -0.12 }, dead: { roll: 1, neck: 0.1, head: -0.3, jaw: 0.4, wag: 0, breath: 0, tail: -0.2 },
};
const floor = (x, z, y) => groundAt(x, z, (y || 0) + 0.8), TAU = Math.PI * 2;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const _v = new THREE.Vector3();

/* what is kept for one: made on its first frame */
export function mind(e){
  if (e.b) return e.b;
  const k = e.t.k, g = e.group;
  return (e.b = { do: 'graze', t: 0, T: 1, n: 0, v: { x: 0, z: 0 }, pose: P.easy, rate: 7, tgt: null, look: 0, grudge: null, grudgeT: -9, mad: -9, cd: rand(0.4, 1.4), side: Math.random() < 0.5 ? 1 : -1, r: k.r * (g.scale.x || 1),
    cls: navClass(k.r), home: { x: g.position.x, z: g.position.z }, spot: null, path: null, pathT: 0, heardT: G.gt, crowd: 0, poise: 0, hits: new Set(), at: V3(0, 0, 0), dir: { x: 0, z: 1 }, up: 0, seen: 0 });
}
const set = (M, what, secs = 0) => { M.do = what; M.t = M.T = secs; M.n = 0; M.hits.clear(); };
const pose = (M, p, rate = 7) => { M.pose = p; M.rate = rate; };
export const BUSY = { coil: 1, leap: 1, bite: 1, paw: 1, charge: 1, toss: 1, roar: 1, swipe: 1, slam: 1, grab: 1, hurl: 1 };   // mid-blow
const WINDS = { coil: 1, bite: 1, paw: 1, charge: 1, toss: 1, swipe: 1, slam: 1 };

/* ---------- who it is after ---------- */
const packOf = (e) => enemies.filter(o => !o.dead && o.t === e.t && o.pack === e.pack);
const fair = (o) => !o.dead && !o.converted && o.state !== 'spawn' && !o.t.beast && !o.t.fly && !o.champion && !o.fin && !o.warbringer && !o.yielding && o.ward == null && !o.dmgRule && !o.veil;
// a trapper's own (enemies/ways/trapper.js): while he is up it goes for heroes and theirs, and leaves his people be
const led = (e) => !!e.solo || (!!e.master && !e.master.dead);   // (solo: it has eyes for a hero and nobody else, game/thane-hunt.js)
const alive = (T) => !!T && (T.kind === 'hero' ? huntable(T.o) : T.kind === 'ally' ? T.o.hp > 0 && T.o.state !== 'down' && allies.includes(T.o) : fair(T.o) && enemies.includes(T.o));
const soothed = (e) => (e.sootheT || 0) > G.gt;
const as = (kind, o) => ({ kind, o, pos: kind === 'hero' ? o.pos : o.group.position, r: 0.45 });
/* the nearest of everybody within `sight` of `from` (the greathorn and the longarm only look when something has set them off) */
function pick(e, sight, from = e.group.position){
  const M = e.b, soft = soothed(e);
  let best = null, bs = sight;
  const see = (kind, o, pos, extra) => {
    let s = flat(from, pos) + extra;
    if (M.grudge === o && G.gt - M.grudgeT < WILD.grudgeFor) s -= WILD.grudge;
    if (M.tgt && M.tgt.o === o) s -= 2.5;
    if (s < bs && Math.abs(pos.y - e.group.position.y) < 2.6){ bs = s; best = kind + ''; who = o; }
  };
  let who = null;
  if (!soft){
    for (const p of players) if (huntable(p)) see('hero', p, p.pos, WILD.hero);
    for (const a of allies) if (a.hp > 0 && a.state !== 'down' && !a.held && !a.up) see('ally', a, a.group.position, WILD.hero * 0.5);
  }
  if (!led(e)) for (const o of enemies) if (fair(o)) see('foe', o, o.group.position, 0);
  return best ? as(best, who) : null;
}
/* somebody did this to it: remember him (beasts/hurt.js) */
export function wrong(e, kind, o){
  const M = mind(e); if (kind !== 'foe' && e.freed) return; if (kind === 'foe' && led(e)) return;   // (one let out of a cage knows who did it)
  if (kind !== 'foe') e.sootheT = 0;
  M.grudge = o; M.grudgeT = G.gt; M.mad = G.gt; M.look = 0;
  if (e.t.body !== 'hound' && (!M.tgt || M.tgt.o !== o) && !BUSY[M.do] && o) M.tgt = as(kind, o);
  if (M.do === 'graze' || M.do === 'go'){ set(M, 'hunt'); M.cd = Math.min(M.cd, 0.4); }
}

/* ---------- getting about ---------- */
// turn toward `yaw`, and go (wx, wz) at `speed`: straight ahead of itself if it isn't told to keep facing something else
function step(e, dt, wx, wz, speed, face){
  const M = e.b, K = e.t.k, g = e.group, l = Math.hypot(wx, wz);
  const want = face ?? (l > 0.01 ? Math.atan2(wx, wz) : g.rotation.y), d = wrap(want - g.rotation.y);
  g.rotation.y += clamp(d, -K.turn * dt, K.turn * dt);
  let vx = 0, vz = 0;
  if (l > 0.01 && speed > 0){
    if (face === undefined){ const sp = speed * Math.max(0.12, Math.cos(wrap(want - g.rotation.y))); vx = Math.sin(g.rotation.y) * sp; vz = Math.cos(g.rotation.y) * sp; }
    else { vx = wx / l * speed; vz = wz / l * speed; }
  }
  const ax = vx - M.v.x, az = vz - M.v.z, al = Math.hypot(ax, az), a = al > 1e-3 ? Math.min(al, K.accel * dt) / al : 0;
  M.v.x += ax * a; M.v.z += az * a;
}
// make for (x, z), round whatever is in the way; true once within `near`
function toward(e, dt, x, z, speed, near = 0.8){
  const M = e.b, p = e.group.position, d = Math.hypot(x - p.x, z - p.z);
  if (d < near){ step(e, dt, 0, 0, 0); return true; }
  if ((M.pathT -= dt) <= 0){
    M.pathT = rand(0.45, 0.65);
    M.path = navLineClear(p.x, p.z, x, z, M.cls, 1.4) ? null : navRoute(p.x, p.z, x, z, M.cls, 2600);
  }
  let tx = x, tz = z;
  if (M.path && M.path.length){
    if (Math.hypot(M.path[0][0] - p.x, M.path[0][1] - p.z) < 1.1) M.path.shift();
    if (M.path.length){ tx = M.path[0][0]; tz = M.path[0][1]; }
  }
  let wx = tx - p.x, wz = tz - p.z; const l = Math.hypot(wx, wz) || 1; wx /= l; wz /= l;
  for (const o of enemies) if (o !== e && !o.dead && o.t.beast){   // (room for the rest of the pack)
    const ox = p.x - o.group.position.x, oz = p.z - o.group.position.z, od = Math.hypot(ox, oz), room = (M.r + o.t.k.r) * 1.7;
    if (od < room && od > 0.01){ const s = (1 - od / room) * 1.4; wx += ox / od * s; wz += oz / od * s; }
  }
  step(e, dt, wx, wz, speed);
  return false;
}
const faceTo = (e, dt, q) => { const p = e.group.position; step(e, dt, 0, 0, 0, Math.atan2(q.x - p.x, q.z - p.z)); };
const ahead = (e, q) => { const p = e.group.position, d = flat(p, q) || 1; return ((q.x - p.x) * Math.sin(e.group.rotation.y) + (q.z - p.z) * Math.cos(e.group.rotation.y)) / d; };
const sees = (e, q) => !segBlockedBySolids(e.group.position.x, e.group.position.z, q.x, q.z);
/* the nearest way off the field: a point past the edge */
export function wayOut(p){
  const h = shared.arenaHalf, hz = shared.arenaHalfZ || h, out = 13;
  const L = [[Math.abs(h - p.x), h + out, p.z], [Math.abs(h + p.x), -h - out, p.z], [Math.abs(hz - p.z), p.x, hz + out], [Math.abs(hz + p.z), p.x, -hz - out]].sort((a, b) => a[0] - b[0]);
  return { x: L[0][1], z: L[0][2] };
}
const offField = (p) => Math.abs(p.x) > shared.arenaHalf + 11 || Math.abs(p.z) > (shared.arenaHalfZ || shared.arenaHalf) + 11;

/* ---------- landing a blow ---------- */
/* one body, struck once. B: the move's row (data/beasts.js), (dx, dz) the way it goes. Returns what a hero made of it */
function strike(e, kind, o, B, dx, dz, hard){
  const p = e.group.position;
  if (kind === 'hero'){
    const dmg = B.dmg * enemyDmgScale(), push = B.knock * 0.55, big = B.knock > 20, far = B.knock / 6;
    if (!o.local){ if (hooks.hurt) hooks.hurt(e, dmg, p, big ? 'shove' : 'lunge', hard, dx * (big ? far : push / 9), dz * (big ? far : push / 9), o); return 'sent'; }
    const res = hurtPlayer(dmg, p, false, true, false, { unblockable: hard, by: e, noClash: true });
    if (res === 'hit'){ if (big) throwHero(dx, dz, far); else { player.vel.x += dx * push; player.vel.z += dz * push; } G.shake = Math.max(G.shake, 0.4); }
    return res;
  }
  if (kind === 'ally'){ hurtAlly(o, B.ally || B.dmg * 1.4, p); return 'hit'; }
  o.beast = e; o.beastT = G.gt + WILD.grudgeFor;   // (he knows what did that: beasts/wilds.js beastFor)
  damageEnemy(o, B.foe, V3(dx, 0, dz), B.knock, false, false, { ally: true, wild: true });
  return 'hit';
}
/* everybody whose body is where `test(pos, r)` says, once each this move: strikes them. Returns the hero's answer, if one was there */
function sweep(e, B, hard, test, dirOf){
  const M = e.b; let res = null;
  const go = (kind, o, pos, r) => {
    if (M.hits.has(o) || Math.abs(pos.y - e.group.position.y) > 2.2 || !test(pos, r)) return;
    M.hits.add(o); const d = dirOf(pos), a = strike(e, kind, o, B, d.x, d.z, hard); if (kind === 'hero' && a !== 'sent') res = a;
  };
  for (const p of players) if (huntable(p)) go('hero', p, p.pos, 0.4);
  for (const a of [...allies]) if (a.hp > 0 && a.state !== 'down') go('ally', a, a.group.position, 0.45);
  for (const o of [...enemies]) if (o !== e && !o.dead && !o.converted && o.state !== 'spawn' && !(isBeast(o) && o.pack === e.pack) && !(o.t.fly && o.group.position.y > 1.8)) go('foe', o, o.group.position, isBeast(o) ? o.t.k.r : 0.5);
  return res;
}
const lineTest = (x0, z0, x1, z1, R) => { const sx = x1 - x0, sz = z1 - z0, sl = sx * sx + sz * sz || 1; return (q, r) => { const k = clamp(((q.x - x0) * sx + (q.z - z0) * sz) / sl, 0, 1); return Math.hypot(q.x - x0 - sx * k, q.z - z0 - sz * k) < R + r; }; };
const arcTest = (e, B) => (q, r) => flat(e.group.position, q) < B.reach + r + e.b.r * 0.5 && ahead(e, q) > B.arc;
const outFrom = (e) => (q) => { const p = e.group.position, d = flat(p, q) || 1; return { x: (q.x - p.x) / d, z: (q.z - p.z) / d }; };

/* knocked off its stride: s seconds of nothing. over: right over on its back */
export function reel(e, s, over){
  const M = mind(e); dropLungeLine(e); drop(M);
  if (e.dead) return;
  set(M, 'reel', s); M.over = !!over; e.openUntil = G.gt + s; pose(M, over ? P.over : P.reel, 12);
  S.beast(e, over ? 'yelp' : 'hurt');
}
function drop(M){ const o = M.held; if (!o) return; M.held = null; if (!o.dead && o.state === 'knockdown'){ o.st = 0.5; o.vel.set(0, 0, 0); } }
export const quitField = (e) => { const M = mind(e); if (!e.dead && M.do !== 'leave'){ dropLungeLine(e); drop(M); set(M, 'leave', 30); M.out = false; M.path = null; M.pathT = 0; M.to = wayOut(e.group.position); } };

/* ---------- what each does ---------- */
const DO = {
  come(e, M, dt){   // in from beyond the edge, until it is well on the field
    if (M.wait > 0){ M.wait -= dt; M.v.x = M.v.z = 0; return; }
    if (M.rim){ e.group.visible = true; if (!M.air){ M.air = { h: M.rim, v: 2.5 }; S.beast(e, 'leap'); } }   // (down off the wall)
    pose(M, M.air ? P.leap : P.run, M.air ? 16 : 7); const to = M.out && M.in || M.to || { x: 0, z: 0 };
    const p = e.group.position, inside = Math.abs(p.x) < shared.arenaHalf - 3 && Math.abs(p.z) < (shared.arenaHalfZ || shared.arenaHalf) - 3;
    if (inside) M.out = false;
    const d = Math.hypot(to.x - p.x, to.z - p.z) || 1;
    if (M.air){ M.air.v -= 17 * dt; M.air.h += M.air.v * dt; const s = 8.5; M.v.x = (to.x - p.x) / d * Math.min(s, d * 4); M.v.z = (to.z - p.z) / d * Math.min(s, d * 4); if (M.air.h <= 0){ M.air = null; M.rim = 0; M.out = false; M.lift = 0; burst(V3(p.x, p.y + 0.1, p.z), 0xb0a48a, 6, 4, 2, 0.6); } return; }
    if (M.out) step(e, dt, (to.x - p.x) / d, (to.z - p.z) / d, e.spd); else if (toward(e, dt, to.x, to.z, e.spd * 0.8, 2.5)) return calm(e, M);
    if (!M.out && (M.t -= 0) <= 0 && e.t.body === 'hound' && pick(e, e.t.k.sight)) set(M, 'hunt');
  },
  graze(e, M, dt){ GRAZE[e.t.body](e, M, dt); },
  go(e, M, dt){   // to see what that was
    pose(M, P.run); M.look -= dt;
    if (M.t <= 0 || toward(e, dt, M.spot.x, M.spot.z, e.spd * 0.62, 4)) calm(e, M);
    else if (e.t.body === 'hound' && noticed(e, M)) set(M, 'hunt');
  },
  hunt(e, M, dt){
    if ((M.look -= dt) <= 0){ M.look = rand(0.3, 0.5); M.tgt = HUNTS[e.t.body](e, M); }
    if (!alive(M.tgt)){ M.tgt = null; M.look = Math.min(M.look, 0.12); if ((M.idle = (M.idle || 0) + dt) > 0.6) return calm(e, M); return step(e, dt, 0, 0, 0); }
    M.idle = 0; HUNT[e.t.body](e, M, dt, M.tgt);
  },
  reel(e, M, dt){
    step(e, dt, 0, 0, 0, e.group.rotation.y);
    if (M.t < 0.35) pose(M, P.land, 9);
    if (M.t <= 0){ M.over = false; M.cd = Math.max(M.cd, 0.6); set(M, e.quits ? 'leave' : 'hunt'); if (e.quits) quit(e, M); }
  },
  flee(e, M, dt){   // from a fire, or whoever lit it
    pose(M, P.flee); const p = e.group.position, dx = p.x - M.from.x, dz = p.z - M.from.z, d = Math.hypot(dx, dz) || 1;
    if (!M.spot || Math.hypot(M.spot.x - p.x, M.spot.z - p.z) < 1.5){ const a = Math.atan2(dx / d, dz / d) + rand(-0.8, 0.8), h = shared.arenaHalf - 3, hz = (shared.arenaHalfZ || h + 3) - 3; M.spot = { x: clamp(p.x + Math.sin(a) * 11, -h, h), z: clamp(p.z + Math.cos(a) * 11, -hz, hz) }; M.pathT = 0; }
    toward(e, dt, M.spot.x, M.spot.z, e.spd * 1.15, 1);
    if (M.t <= 0){ M.spot = null; calm(e, M); }
  },
  leave(e, M, dt){   // off the field, for good
    pose(M, P.flee); const p = e.group.position, h = shared.arenaHalf - 1.5, hz = (shared.arenaHalfZ || shared.arenaHalf) - 1.5;
    if (Math.abs(p.x) > h || Math.abs(p.z) > hz) M.out = true;
    if (M.out && shared.wildRim){ M.air = M.air || { h: 0, v: 9 }; M.air.v -= 17 * dt; M.air.h += M.air.v * dt; pose(M, P.leap, 16); if (M.air.v < 0) e.gone = true; }   // (a walled map: back up the wall they came down)
    if (M.out){ const d = Math.hypot(M.to.x - p.x, M.to.z - p.z) || 1; step(e, dt, (M.to.x - p.x) / d, (M.to.z - p.z) / d, e.spd); }
    else toward(e, dt, clamp(M.to.x, -h - 0.4, h + 0.4), clamp(M.to.z, -hz - 0.4, hz + 0.4), e.spd, 0.6) && (M.out = true);
    if (offField(p) || M.t <= 0) e.gone = true;
  },

  /* the hound */
  coil(e, M, dt){
    const L = e.t.k.leap, T = M.tgt; pose(M, P.coil, 11);
    if (alive(T) && M.t > M.T * (1 - L.lock)) M.at.copy(T.pos);
    faceTo(e, dt * 1.6, M.at); glow(e, 1 - M.t / M.T);
    if (M.t > 0) return;
    const p = e.group.position, d = flat(p, M.at) || 1; M.dir.x = (M.at.x - p.x) / d; M.dir.z = (M.at.z - p.z) / d;
    set(M, 'leap', clamp(d + L.over, 3, L.max + L.over) / L.speed); S.beast(e, 'leap');
  },
  leap(e, M, dt){
    const L = e.t.k.leap, g = e.group, ox = g.position.x, oz = g.position.z; pose(M, P.leap, 18);
    M.v.x = M.dir.x * L.speed; M.v.z = M.dir.z * L.speed; M.up = Math.sin(Math.PI * clamp(1 - M.t / M.T, 0, 1)) * L.up;
    const res = sweep(e, L, false, lineTest(ox, oz, ox + M.v.x * dt, oz + M.v.z * dt, L.r), () => M.dir);
    if (res === 'parried' || res === 'clashed'){ M.v.x = -M.dir.x * 7; M.v.z = -M.dir.z * 7; M.up = 0; M.slide = 0.35; return reel(e, e.t.k.reel, true); }
    if (res === 'blocked') M.t = Math.min(M.t, 0.06);
    if (M.t <= 0){ M.up = 0; M.slide = 0.2; set(M, 'land', 0.5); burst(V3(g.position.x, g.position.y + 0.1, g.position.z), 0xb0a48a, 5, 4, 2, 0.6); }
  },
  land(e, M, dt){ pose(M, P.land, 14); step(e, dt, 0, 0, 0, e.group.rotation.y); if (M.t <= 0) rest(e, M); },
  bite(e, M, dt){
    const B = e.t.k.bite; pose(M, M.n ? P.bite : P.snap, M.n ? 26 : 12); if (alive(M.tgt) && !M.n) faceTo(e, dt, M.tgt.pos); else step(e, dt, 0, 0, 0, e.group.rotation.y);
    if (M.t > 0) return;
    if (M.n++) return rest(e, M);
    S.beast(e, 'bite'); M.v.x = Math.sin(e.group.rotation.y) * 5; M.v.z = Math.cos(e.group.rotation.y) * 5; M.t = 0.32;
    const res = sweep(e, B, false, arcTest(e, B), outFrom(e)); if (res === 'parried' || res === 'clashed') reel(e, e.t.k.reel, true);
  },

  /* the greathorn */
  paw(e, M, dt){   // head down, a hoof at the ground, and the lane it will come down drawn on it
    const C = e.t.k.charge, g = e.group, p = g.position, k = clamp(1 - M.t / M.T, 0, 1), lock = k > C.lock; pose(M, P.paw, 8);
    if (alive(M.tgt) && !lock) M.at.copy(M.tgt.pos);
    faceTo(e, lock ? 0 : dt * 1.7, M.at); glow(e, k);
    M.pawT = (M.pawT || 0) - dt; if (M.pawT <= 0){ M.pawT = 0.34; const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y); burst(V3(p.x + s * 1.5 + c * 0.5, p.y + 0.15, p.z + c * 1.5 - s * 0.5), 0x9a8a70, 6, 4, 3, 0.7); S.beast(e, 'paw'); }
    paintLungeLine(e, p.x, p.z, g.rotation.y, C.len, lock, k); e.lungeLine.scale.x = C.r * 2 / 0.7 * 0.72;
    if (hooks.lunge) hooks.lunge(e, p, g.rotation.y, C.len, lock, k);
    if (M.t > 0) return;
    dropLungeLine(e); M.dir.x = Math.sin(g.rotation.y); M.dir.z = Math.cos(g.rotation.y); set(M, 'charge', C.len / C.speed + 0.3); M.run = 0; S.beast(e, 'charge');
  },
  charge(e, M, dt){
    const C = e.t.k.charge, g = e.group, p = g.position; pose(M, P.charge, 12);
    const sp = Math.min(C.speed, Math.hypot(M.v.x, M.v.z) + 60 * dt), nx = p.x + M.dir.x * (sp * dt + 2.3), nz = p.z + M.dir.z * (sp * dt + 2.3);
    M.v.x = M.dir.x * sp; M.v.z = M.dir.z * sp; M.run += sp * dt;
    // through everybody, off to whichever side of it they stood
    const res = sweep(e, C, true, lineTest(p.x, p.z, nx, nz, C.r), (q) => { const s = (q.x - p.x) * M.dir.z - (q.z - p.z) * M.dir.x > 0 ? 1 : -1, x = M.dir.x * 0.8 + M.dir.z * s * 0.6, z = M.dir.z * 0.8 - M.dir.x * s * 0.6, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; });
    if (res === 'parried'){ M.v.x = M.v.z = 0; return reel(e, 1.4); }   // (turned aside by a blade, point first)
    for (const b of barrels) if (b.fuse < 0 && Math.hypot(b.mesh.position.x - nx, b.mesh.position.z - nz) < 1.8) b.fuse = 0.05;
    G.shake = Math.max(G.shake, 0.22 * clamp(1 - flat(p, player.group.position) / 22, 0, 1));
    // a wall, or the edge of the field: it finds out the hard way
    const wall = segBlockedBySolids(p.x + M.dir.x, p.z + M.dir.z, nx, nz), h = shared.arenaHalf - 2.2, hz = (shared.arenaHalfZ || shared.arenaHalf) - 2.2;
    if (wall && wall.h - p.y > 1.1){
      M.v.x = -M.dir.x * 4; M.v.z = -M.dir.z * 4; set(M, 'daze', e.t.k.daze); e.openUntil = G.gt + e.t.k.daze; G.shake = Math.max(G.shake, 0.55);
      burst(V3(nx, p.y + 1.3, nz), 0xb8ac98, 22, 10, 6); groundRing(V3(nx, p.y + 0.05, nz), 0xcbb894, 5, 0.4, 0.8); S.beast(e, 'crash');
      damageEnemy(e, C.wall, null, 0, false, false, { ally: true, wild: true, self: true }); if (CRASH.on) CRASH.on(e, nx, nz);
      return;
    }
    if (M.t <= 0 || M.run > C.len || Math.abs(nx) > h || Math.abs(nz) > hz) set(M, 'skid', 0.7);
  },
  skid(e, M, dt){ pose(M, P.reel, 7); step(e, dt, 0, 0, 0, e.group.rotation.y); if (Math.hypot(M.v.x, M.v.z) > 3 && Math.random() < 0.5) dust(e); if (M.t <= 0) rest(e, M); },
  daze(e, M, dt){ pose(M, P.daze, 5); step(e, dt, 0, 0, 0, e.group.rotation.y); if (Math.random() < dt * 5) burst(V3(e.group.position.x + Math.sin(e.group.rotation.y) * 2, e.group.position.y + 3, e.group.position.z + Math.cos(e.group.rotation.y) * 2), 0xffe27a, 1, 1.5, 1, 0.7); if (M.t <= 0) rest(e, M); },
  toss(e, M, dt){
    const B = e.t.k.toss; pose(M, M.n ? P.toss : P.gather, M.n ? 20 : 9); if (alive(M.tgt) && !M.n) faceTo(e, dt, M.tgt.pos); else step(e, dt, 0, 0, 0, e.group.rotation.y);
    if (!M.n) glow(e, 1 - M.t / M.T);
    if (M.t > 0) return;
    if (M.n++) return rest(e, M);
    M.t = 0.5; S.beast(e, 'swing'); const res = sweep(e, B, false, arcTest(e, B), outFrom(e)); if (res === 'parried') reel(e, 1.3);
  },

  /* the longarm */
  roar(e, M, dt){ pose(M, P.roar, 7); if (alive(M.tgt)) faceTo(e, dt, M.tgt.pos); if (!M.n && M.t < M.T * 0.72){ M.n = 1; S.beast(e, 'roar'); G.shake = Math.max(G.shake, 0.25 * clamp(1 - flat(e.group.position, player.group.position) / 20, 0, 1)); } if (M.t <= 0){ M.roared = G.gt; set(M, 'hunt'); } },
  swipe(e, M, dt){
    const B = e.t.k.swipe; pose(M, M.n ? P.swipe : P.swipeUp, M.n ? 22 : 9); if (alive(M.tgt) && !M.n) faceTo(e, dt, M.tgt.pos); else step(e, dt, 0, 0, 0, e.group.rotation.y);
    if (!M.n) glow(e, 1 - M.t / M.T);
    if (M.t > 0) return;
    if (M.n++) return rest(e, M);
    M.t = 0.45; S.beast(e, 'swing'); const res = sweep(e, B, false, arcTest(e, B), outFrom(e)); if (res === 'parried') reel(e, e.t.k.reel);
  },
  slam(e, M, dt){
    const B = e.t.k.slam, p = e.group.position; pose(M, M.n ? P.slam : P.slamUp, M.n ? 26 : 8); if (alive(M.tgt) && M.t > M.T * 0.35 && !M.n) faceTo(e, dt * 0.7, M.tgt.pos); else step(e, dt, 0, 0, 0, e.group.rotation.y);
    if (!M.n) glow(e, 1 - M.t / M.T);
    if (M.t > 0) return;
    if (M.n++) return rest(e, M);
    M.t = 0.7; const s = Math.sin(e.group.rotation.y), c = Math.cos(e.group.rotation.y), at = V3(p.x + s * 1.8, p.y + 0.05, p.z + c * 1.8);
    spawnGroundShock(at, 0xffb070, B.r, 0.4, 0.9); burst(V3(at.x, p.y + 0.3, at.z), 0xa09a90, 18, 9, 5); G.shake = Math.max(G.shake, 0.6 * clamp(1 - flat(p, player.group.position) / 24, 0, 1)); S.beast(e, 'slam');
    sweep(e, B, true, (q, r) => q.y - p.y < 1 && Math.hypot(q.x - at.x, q.z - at.z) < B.r + r * 0.5, outFrom(e));   // (over it, if you jump)
  },
  grab(e, M, dt){   // a trooper by the leg
    const B = e.t.k.hurl, T = M.tgt; pose(M, P.grab, 14); if (alive(T)) faceTo(e, dt * 1.5, T.pos);
    if (M.t > 0) return;
    if (!alive(T) || T.kind !== 'foe' || T.o.t.heavy || flat(e.group.position, T.pos) > B.reach + 1) return rest(e, M);
    M.held = T.o; T.o.beast = null; T.o.state = 'knockdown'; T.o.st = 3; T.o.vel.set(0, 0, 0); set(M, 'hurl', B.hold); S.beast(e, 'swing');
  },
  hurl(e, M, dt){
    const B = e.t.k.hurl, g = e.group, o = M.held;
    if (M.n){ pose(M, P.hurl, 22); step(e, dt, 0, 0, 0, g.rotation.y); if (M.t <= 0) rest(e, M); return; }
    pose(M, P.hoist, 9);
    if (!o || o.dead || o.state !== 'knockdown'){ M.held = null; return rest(e, M); }
    // whoever is nearest that isn't him: his own side, you, anybody
    if (!M.aim || !alive(M.aim) || M.aim.o === o){ M.aim = null; const keep = M.tgt; let bd = B.range; M.tgt = null; for (const q of enemies) if (q !== o && fair(q)){ const d = flat(g.position, q.group.position); if (d < bd && d > 3){ bd = d; M.aim = as('foe', q); } } if (!soothed(e)) for (const h of players) if (huntable(h)){ const d = flat(g.position, h.pos); if (d < bd && d > 3){ bd = d; M.aim = as('hero', h); } } M.tgt = keep; }
    if (M.aim) faceTo(e, dt * 1.6, M.aim.pos);
    const hand = g.userData.fRlow; if (hand){ hand.getWorldPosition(_v); o.group.position.set(_v.x, Math.max(g.position.y, _v.y - 0.9), _v.z); o.vel.set(0, 0, 0); o.st = 1; o.group.rotation.x = -1.2; }
    if (M.t > 0) return;
    const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y); M.held = null; M.n = 1; M.t = 0.55; S.beast(e, 'swing');
    o.state = 'ragdoll'; o.st = 0; o.beast = e; o.beastT = G.gt + WILD.grudgeFor; o.vel.set(s * 21, 4.5, c * 21); damageEnemy(o, B.foe, null, 0, false, false, { ally: true, wild: true }); if (!o.dead) o.state = 'ragdoll';
    if (M.aim && M.aim.kind === 'hero') M.thrown = { o, t: 0.9 }; M.aim = null;
  },
};
function quit(e, M){ M.to = wayOut(e.group.position); M.out = false; M.t = M.T = 30; M.pathT = 0; }
function rest(e, M){ M.cd = rand(...e.t.k.rest); set(M, 'hunt'); }
function calm(e, M){ M.tgt = null; M.idle = 0; M.spot = null; set(M, 'graze', rand(2, 5)); M.look = rand(0.4, 0.9); }
const dust = (e) => { const p = e.group.position; burst(V3(p.x + rand(-0.8, 0.8), p.y + 0.15, p.z + rand(-0.8, 0.8)), 0xa3977f, 2, 3, 2, 0.8); };
/* the wind-up shown on the hide, as every foe's is: it warms as the blow comes */
function glow(e, k){ const m = e.group.userData.bodyMat; m.emissive.setHex(0xff5a22); m.emissiveIntensity = 0.1 + k * 0.75; }
const begin = (e, M, what, secs, kind, r) => { set(M, what, secs * diffTellMul()); tellFx(kind, e.group.position, r, M.t); };

// a noise worth a look, or somebody in sight
function noticed(e, M){ if ((M.look -= 0) > 0) return false; M.look = 0.4; M.tgt = pick(e, e.t.k.sight); return !!M.tgt; }
const GRAZE = {
  // sniffing about: anybody at all will do
  hound(e, M, dt){
    M.look -= dt; if (noticed(e, M)){ set(M, 'hunt'); if (G.gt > (M.howl || 0)){ M.howl = G.gt + 9; S.beast(e, 'howl'); } return; }
    if (!M.spot){ const a = rand(0, TAU), q = { x: M.home.x + Math.sin(a) * rand(3, 9), z: M.home.z + Math.cos(a) * rand(3, 9) }; if (navNearestOpen(q.x, q.z, M.cls, 4, q)) M.spot = q; }
    pose(M, P.prowl); if (M.spot && toward(e, dt, M.spot.x, M.spot.z, e.t.k.trot * 0.5, 1)){ if (M.t <= 0){ M.spot = null; M.t = rand(1, 3); } }
  },
  // eating, and moving on a few steps now and then. Leave it be and it leaves you be
  horn(e, M, dt){
    const p = e.group.position, K = e.t.k;
    if (M.t <= 0){ M.t = rand(3, 7); const a = rand(0, TAU), q = { x: M.home.x + Math.sin(a) * rand(2, 8), z: M.home.z + Math.cos(a) * rand(2, 8) }; M.spot = Math.random() < 0.6 && navNearestOpen(q.x, q.z, M.cls, 4, q) ? q : null; }
    // crowded: it looks up, and if they don't take the hint it goes for them
    let near = null, nd = K.crowd + M.r;
    if (!soothed(e)) for (const h of players) if (huntable(h)){ const d = flat(p, h.pos); if (d < nd){ nd = d; near = as('hero', h); } }
    for (const o of enemies) if (fair(o)){ const d = flat(p, o.group.position) + 1; if (d < nd){ nd = d; near = as('foe', o); } }
    if (near){
      M.crowd += dt; pose(M, P.look, 5); faceTo(e, dt * 0.6, near.pos); if (!M.warned){ M.warned = true; S.beast(e, 'snort'); }
      if (M.crowd > K.crowdT){ M.crowd = 0; M.warned = false; wrong(e, near.kind, near.o); M.tgt = near; set(M, 'hunt'); M.cd = 0; }
      return;
    }
    M.crowd = Math.max(0, M.crowd - dt * 0.5); if (!M.crowd) M.warned = false;
    if (M.spot){ pose(M, P.easy, 4); if (toward(e, dt, M.spot.x, M.spot.z, K.trot, 1.2)) M.spot = null; } else { pose(M, P.eat, 2.4); step(e, dt, 0, 0, 0); }
  },
  // sitting on its patch
  longarm(e, M, dt){
    M.look -= dt; pose(M, P.sit, 4);
    if (Math.hypot(e.group.position.x - M.home.x, e.group.position.z - M.home.z) > 3){ pose(M, P.easy); toward(e, dt, M.home.x, M.home.z, e.t.k.trot, 2); } else step(e, dt, 0, 0, 0);
    if (noticed(e, M)){ set(M, 'hunt'); M.mad = G.gt; }
  },
};
const HUNTS = {   // who it goes on hunting: null and it has had enough
  hound: (e, M) => pick(e, e.t.k.sight),
  horn: (e, M) => G.gt - M.mad > e.t.k.mad ? null : alive(M.tgt) && flat(e.group.position, M.tgt.pos) < 40 ? M.tgt : pick(e, 14),
  longarm: (e, M) => { const T = pick(e, G.gt - M.grudgeT < WILD.grudgeFor ? e.t.k.lose : e.t.k.sight + 3); return T && flat(M.home, T.pos) < e.t.k.lose ? T : null; },
};
const HUNT = {
  hound(e, M, dt, T){
    const K = e.t.k, p = e.group.position, d = flat(p, T.pos), pack = packOf(e); pose(M, d > 9 ? P.run : P.prowl);
    M.cd -= dt;
    if (d > K.ring + 3.5){ toward(e, dt, T.pos.x, T.pos.z, e.spd, 1); return; }
    // whose turn it is: no more than `slots` of them at anyone at once
    let on = 0, i = 0, n = 0; for (const o of pack){ if (o === e) i = n; if (o.b && o.b.tgt && o.b.tgt.o === T.o){ n++; if (BUSY[o.b.do]) on++; } }
    if (M.cd <= 0 && on < K.slots && sees(e, T.pos) && ahead(e, T.pos) > 0.6){
      if (d < K.bite.reach + 0.8){ set(M, 'bite', K.bite.tell * diffTellMul()); return; }
      if (d > K.leap.min && d < K.leap.max){ M.at.copy(T.pos); begin(e, M, 'coil', K.leap.tell, 'parry', 1.8); S.beast(e, 'growl'); return; }
    }
    // round it, spread out, looking at it the whole time
    if ((M.turnT = (M.turnT || 0) - dt) <= 0){ M.turnT = rand(1.6, 3.4); M.side *= Math.random() < 0.4 ? -1 : 1; }
    const a = Math.atan2(p.x - T.pos.x, p.z - T.pos.z), slot = a + M.side * 0.55, want = M.cd <= 0.2 && d > K.leap.max ? K.leap.max - 1 : K.ring + (i % 2) * 0.9;
    let wx = T.pos.x + Math.sin(slot) * want - p.x, wz = T.pos.z + Math.cos(slot) * want - p.z; const l = Math.hypot(wx, wz) || 1; wx /= l; wz /= l;
    for (const o of pack) if (o !== e){ const ox = p.x - o.group.position.x, oz = p.z - o.group.position.z, od = Math.hypot(ox, oz) || 1; if (od < 3){ wx += ox / od * (1 - od / 3) * 1.6; wz += oz / od * (1 - od / 3) * 1.6; } }
    if (!navLineClear(p.x, p.z, p.x + wx * 1.6, p.z + wz * 1.6, M.cls)) M.side *= -1, M.turnT = 1;
    step(e, dt, wx, wz, K.trot, Math.atan2(T.pos.x - p.x, T.pos.z - p.z));
  },
  horn(e, M, dt, T){
    const K = e.t.k, p = e.group.position, d = flat(p, T.pos), f = ahead(e, T.pos); pose(M, P.look); M.cd -= dt;
    if (d < K.toss.reach + 0.4 && f > 0.4 && M.cd <= 0.5){ begin(e, M, 'toss', K.toss.tell, 'parry', 3); S.beast(e, 'snort'); return; }
    if (d < 6 && f < 0.4){ toward(e, dt, p.x + Math.sin(e.group.rotation.y) * 6, p.z + Math.cos(e.group.rotation.y) * 6, e.spd * 0.8, 1); if (M.cd <= 0) faceTo(e, dt * 1.3, T.pos); return; }   // (it wants a run at you)
    if (d > K.charge.len - 3 || !navLineClear(p.x, p.z, T.pos.x, T.pos.z, M.cls, 2)){ toward(e, dt, T.pos.x, T.pos.z, e.spd, 5); return; }
    if (M.cd > 0 || f < 0.8){ faceTo(e, dt, T.pos); return; }
    M.at.copy(T.pos); begin(e, M, 'paw', K.charge.tell, 'area', 4); S.beast(e, 'snort');
  },
  longarm(e, M, dt, T){
    const K = e.t.k, p = e.group.position, d = flat(p, T.pos), f = ahead(e, T.pos); pose(M, P.easy); M.cd -= dt;
    if (G.gt - (M.roared ?? -99) > 14){ M.roared = G.gt; set(M, 'roar', K.roar); return; }
    if (d > K.swipe.reach + 0.2){ toward(e, dt, T.pos.x, T.pos.z, e.spd, K.swipe.reach); return; }
    if (M.cd > 0 || f < 0.55){ faceTo(e, dt, T.pos); return; }
    let near = 0; for (const o of enemies) if (fair(o) && flat(p, o.group.position) < K.slam.r) near++; for (const h of players) if (huntable(h) && flat(p, h.pos) < K.slam.r) near++;
    if (T.kind === 'foe' && !T.o.t.heavy && T.o.state !== 'knockdown' && T.o.state !== 'grasped' && Math.random() < 0.6){ M.aim = null; set(M, 'grab', K.hurl.tell); S.beast(e, 'growl'); return; }
    if (near > 1 || Math.random() < 0.4){ begin(e, M, 'slam', K.slam.tell, 'area', K.slam.r); S.beast(e, 'growl'); }
    else { begin(e, M, 'swipe', K.swipe.tell, 'parry', 3); S.beast(e, 'growl'); }
  },
};

/* ONE FRAME of a beast (enemies/ai.js). False once it is off the field and can go */
export function updateBeast(e, dt){
  const g = e.group, u = g.userData, M = mind(e), t = e.t;
  if (soothed(e) && !e.dead && !(e.flash > 0)){ u.bodyMat.emissive.setHex(0x66c8ff); u.bodyMat.emissiveIntensity = 0.12 + 0.06 * Math.sin(G.gt * 3); }   // (the flash of a blow, and the glow of a Force hold: enemies/ai.js, before this)
  if (e.dead) return fallen(e, M, dt);
  if (e.state === 'spawn'){ if (e.st > 0 && !M.out){ posture(g, dt, P.look, 7, floor); return true; } e.state = 'beast'; }
  if (e.state === 'stasis'){ if (e.st > 0) return true; e.state = 'beast'; }   // (held in the Force: not a hair of it moves)
  if (e.state !== 'beast'){   // a power's own word for it: read as a reel
    const over = e.state === 'knockdown' || e.state === 'ragdoll' || e.state === 'getup' || (t.body === 'hound' && M.do === 'leap'), s = clamp(e.st || 0, 0.5, t.k.reel);
    if (over && t.body === 'hound'){ M.v.x = e.vel.x * 0.7; M.v.z = e.vel.z * 0.7; M.slide = 0.4; } else if (over){ M.v.x = e.vel.x * 0.25; M.v.z = e.vel.z * 0.25; M.slide = 0.25; }
    e.vel.set(0, 0, 0); e.state = 'beast'; g.rotation.x = g.rotation.z = 0; if (M.do !== 'reel' && M.do !== 'daze') reel(e, over && t.body === 'hound' ? t.k.reel : s, over && t.body === 'hound');
  }
  if (e.dummy){ M.v.x = M.v.z = 0; M.lift = M.up = 0; e.riled = 0; e.coming = false; if (BUSY[M.do]){ dropLungeLine(e); drop(M); set(M, 'graze', 2); } pose(M, P.easy); place(e, M, dt); posture(g, dt, M.pose, M.rate, floor); return true; }   // (the sandbox's: it stands and takes it)
  M.t -= dt; M.poise = Math.max(0, M.poise - dt * 14);
  // a blast near by: the hounds come to see, the greathorn wants to know who did it, the longarm is up
  if (!BUSY[M.do] && M.do !== 'reel' && M.do !== 'daze' && M.do !== 'leave' && M.do !== 'come' && M.do !== 'flee'){
    const b = lastBlast(g.position.x, g.position.z, t.k.blast || 40, M.heardT);
    if (b){
      M.heardT = b.t;
      if (t.body === 'hound'){ if (M.do === 'graze'){ M.spot = { x: b.x, z: b.z }; set(M, 'go', 6); } }
      else if (M.do !== 'hunt'){ const T = pick(e, t.k.blast + 6); if (T){ M.tgt = T; M.mad = G.gt; M.grudge = T.o; M.grudgeT = G.gt; set(M, 'hunt'); M.cd = 0.3; } }
    }
  } else M.heardT = G.gt;
  // on fire: nothing else matters
  if (e.fireT > G.gt && !M.burnt){
    M.burnt = true; M.burns = (M.burns || 0) + 1; dropLungeLine(e); drop(M); M.from = { x: player.group.position.x, z: player.group.position.z }; M.spot = null; M.up = 0;
    if (t.body === 'hound' && M.burns > 1) quitField(e); else { set(M, 'flee', WILD.fire); M.path = null; }
    S.beast(e, 'yelp');
  } else if (!(e.fireT > G.gt)) M.burnt = false;
  if (M.slide > 0){ M.slide -= dt; const k = Math.exp(-5 * dt); M.v.x *= k; M.v.z *= k; } else if (DO[M.do]) DO[M.do](e, M, dt);
  if (e.dead) return true;
  if (e.gone) return false;
  if (e.freezeT > 0){ M.v.x *= 0.5; M.v.z *= 0.5; }
  e.riled = BUSY[M.do] || M.do === 'hunt' ? (M.tgt && M.tgt.kind !== 'foe' ? 2 : 1) : 0;   // (2: after a hero's side, so the squad shoots it: allies/squad.js)
  e.coming = !!WINDS[M.do] && !M.n && !!M.tgt && M.tgt.kind === 'hero' && !!M.tgt.o.local;   // (at this hero, now: ui/threats.js points at it)
  place(e, M, dt);
  thuds(e, posture(g, dt, M.pose, M.rate, floor));
  if (M.thrown && (M.thrown.t -= dt) > 0) thrownAt(e, M); else M.thrown = null;
  return true;
}
const AFOOT = { chase: 1, windup: 1, strike: 1, recover: 1, stagger: 1 };
/* where it stands after this frame's step */
function place(e, M, dt){
  const p = e.group.position;
  p.x += M.v.x * dt; p.z += M.v.z * dt;
  if (e.nudge){ const n = e.nudge, k = 1 - Math.exp(-20 * dt), w = e.t.body === 'hound' ? 1 : 0.25; p.x += n.x * k * w; p.z += n.z * k * w; n.x *= 1 - k; n.z *= 1 - k; if (Math.abs(n.x) + Math.abs(n.z) < 0.01) e.nudge = null; }
  if (e.skid){ if (e.t.body === 'hound'){ M.v.x += (e.skid.x || 0) * 0.6; M.v.z += (e.skid.z || 0) * 0.6; M.slide = 0.35; } e.skid = null; }
  let y = floor(p.x, p.z, p.y - M.lift || 0);
  if (!M.out){
    for (const o of enemies) if (o !== e && !o.dead && o.t.beast && o.b){ const dx = p.x - o.group.position.x, dz = p.z - o.group.position.z, d = Math.hypot(dx, dz), r = M.r + o.b.r; if (d < r && d > 0.01){ const s = (r - d) * (o.b.r / r); p.x += dx / d * s; p.z += dz / d * s; } }
    p.y -= M.lift || 0; y = Math.max(0, collideSolids(p, M.r, true)); clampToArena(p, null, null);
  }
  // the troops make room for it (a hero does for himself: player/contact.js)
  if (e.t.body !== 'hound' && M.do !== 'charge') for (const o of enemies) if (!o.dead && !o.t.beast && !o.t.fly && o !== M.held && AFOOT[o.state]){
    const q = o.group.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), r = bodyRadius(e, q) + 0.4;
    if (d < r && d > 0.01){ const s = Math.min(r - d, 6 * dt); q.x += dx / d * s; q.z += dz / d * s; }
  }
  M.gy = M.gy === undefined ? y : M.gy + (y - M.gy) * (1 - Math.exp(-14 * dt));
  M.lift = M.do === 'leap' ? M.up : M.air ? M.air.h : (M.lift || 0) * Math.exp(-16 * dt);
  p.y = M.gy + M.lift;
}
/* its feet, for those that have the weight for it (beasts/pose.js says when one comes down) */
export function thuds(e, fell){
  if (!fell.length || e.t.body === 'hound') return;
  const p = e.group.position, d = flat(p, player.group.position); if (d > 34) return;
  for (const f of fell){ S.beast(e, f.run ? 'gallop' : 'step'); if (f.run && Math.random() < 0.7) dust(e); if (f.run) G.shake = Math.max(G.shake, 0.1 * clamp(1 - d / 16, 0, 1)); }
}
// a trooper thrown at a hero: he's hit by him if he's still in the way
function thrownAt(e, M){
  const o = M.thrown.o, B = e.t.k.hurl; if (!o || !o.group.parent) return void (M.thrown = null);
  for (const h of players) if (huntable(h) && flat(h.pos, o.group.position) < 1.3 && Math.abs(h.pos.y - o.group.position.y) < 2){ const l = Math.hypot(o.vel.x, o.vel.z) || 1; strike(e, 'hero', h, { dmg: B.hit, knock: 14 }, o.vel.x / l, o.vel.z / l, false); M.thrown = null; return; }
}
/* down: over on its side, a while there, and into the ground */
function fallen(e, M, dt){
  const g = e.group; drop(M); M.pose = P.dead; M.rate = 6; const k = Math.exp(-4 * dt); M.v.x *= k; M.v.z *= k; g.position.x += M.v.x * dt; g.position.z += M.v.z * dt;
  M.down = (M.down || 0) + dt;
  if (M.down < 3){ collideSolids(g.position, M.r * 0.6, true); if (!M.out) clampToArena(g.position, null, null); M.lift = (M.lift || 0) * Math.exp(-9 * dt); const y = Math.max(0, floor(g.position.x, g.position.z, (M.gy || 0))); M.gy = (M.gy ?? y) + (y - (M.gy ?? y)) * (1 - Math.exp(-9 * dt)); g.position.y = M.gy + M.lift; }
  else g.position.y -= dt * (0.5 + M.r * 0.7);
  posture(g, dt, M.pose, M.rate, floor);
  return M.down < 4.6;
}
export { P as POSES, flinch };
