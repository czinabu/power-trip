// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FORCE PATH: the Jedi's way through a map (data/routes.js PATH has the numbers, world/routes.js sets the old stones in
// the floor). F at either end of a line of them tears the first up under him. From there the way is his own: with W held a
// stone tears out of the ground just ahead of his feet, wherever he's heading, and he leaps to it as it comes; look up and
// they climb. It bends round what's in the way, uses an old stone where it passes one, and throws whoever is stood there.
// SPACE, a cut in the air, a dive and the jump attack all go out of a leap. Each stone bears him a moment, lets go behind
// him, and comes down on whoever is under it.
//
// He fights with them too: E kicks the one under him at a foe, a Force Push bowls one through all of them, and the jump
// attack takes one down with him.
//
// Co-op: both screens have the same stones off the same clock ('rpath': one's raised, 'rdrop': one's let go, 'rfly': one's
// sent at somebody), so a partner can stand on them and follow. Whoever raises, leaves or sends a stone does the hurt it
// does, on their own screen.

import * as THREE from 'three';
import { G, player, shared, enemies, solids } from '../../state.js';
import { CFG } from '../../data/config.js';
import { V3, clamp, rand } from '../../utils.js';
import { PATH } from '../../data/routes.js';
import { stoneTop, stoneSpot, clearHop } from '../../world/routes.js';
import { sweepSolids } from '../../world/collision.js';
import { playerPos, forcePower, fwd } from '../../player/helpers.js';
import { aimPoint, lastAim } from '../../player/aim.js';
import { startRide, endRide, stoneMoves } from '../../player/ride.js';
import { flowLink, hangDrop } from '../../player/parkour.js';
import { castGesture } from '../../player/jedi/force.js';
import { markDive } from '../../player/jedi/leap.js';
import { chestPos } from '../../enemies/bodyshape.js';
import { forceCostMul, floorCost } from '../../data/force-level.js';
import { damageEnemy } from '../../enemies/damage.js';
import { damageBoss } from '../../boss/boss.js';
import { puff, sparks, motes, dustRing, groundRing } from '../../fx/ink.js';
import { floater } from '../../fx/floaters.js';
import { S, sfx } from '../../audio/sfx.js';
import { event, going } from '../../audio/events.js';
import { toon, inkHull, hullGeo } from '../../world/ink.js';
import { scene } from '../../engine/renderer.js';
import { net, on, send, connected } from '../../net/session.js';
import { tutEvent } from '../tutor-bus.js';
import { arrive } from './arrive.js';

export const PATH_COLOR = '#7fd0ff';
const BLUE = 0x7fd0ff, LIT = 0x2fa8ff, LAST = 0xffa52a, FLUSH = 0.1, DUST = 0x8a7f72;
/* run: the one he raised himself · next: the stone waiting ahead of him · touch: the one a leap has just come down on · tried: when one was last looked for · lift: how much
   higher than usual looking up has taken it · boot: E pressed in the air, for the stone he's coming to · kicks, pushes: how
   often he's done each, till he needs no telling */
const F = { runs: [], rest: new Map(), on: null, onT: 0, left: 0, ran: 0, side: 1, arc: 1, t: 0, run: null, next: null, touch: null, tried: -9, lift: 0, boot: false, booted: -9, kicks: 0, pushes: 0 };
const paths = () => shared.routes ? shared.routes.paths : [];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const live = (e) => !e.dead && !e.converted && e.state !== 'spawn';
const over = (s, p, by = 0) => Math.abs(p.x - s.x) < PATH.half + by && Math.abs(p.z - s.z) < PATH.half + by;

/* ---------- the stones, off one clock ----------
   a run is one hero's way: { p: the old line of stones it began at, t: its clock, st: its stones in the order they came }.
   A stone: x, z · base the floor there · top how high it comes · y now · at, go: when it leaves the floor, and lets go */
const back = (u) => 1 + 2.3 * (u - 1) ** 3 + 1.3 * (u - 1) ** 2;   // up fast, a little past its place, and settle
function heightAt(s, t){
  if (t <= s.at) return s.low;
  if (t >= s.go) return s.from + (s.low - s.from) * Math.min(1, (t - s.go) / PATH.fall) ** 2;
  const u = Math.min(1, (t - s.at) / s.up), dip = t - s.trod;
  return s.low + (s.top - s.low) * back(u) + (u < 1 ? 0 : 0.03 * Math.sin((t - s.at - s.up) * 2.1)) - (dip < 0.3 ? 0.13 * Math.sin(Math.PI * dip / 0.3) : 0);
}
const newRun = (p) => { const run = { p, t: 0, st: [] }; F.runs.push(run); return run; };
/* one more stone of a run. o: { x, z, base, top, k, last } · mine: by this browser's hero */
function raise(run, o, mine){
  const low = o.base + FLUSH, s = { ...o, hx: o.x, hz: o.z, low, y: low, at: run.t, go: run.t + PATH.life, up: o.k ? PATH.rush : PATH.up, trod: -9, shake: 0, from: 0, mine, a: o.k * 2.4 };
  run.st.push(s);
  if (mine && connected()) send({ t: 'rpath', i: run.p.i, k: s.k, x: +s.x.toFixed(2), z: +s.z.toFixed(2), b: +s.base.toFixed(2), h: +s.top.toFixed(2), l: s.last ? 1 : 0 });
  return s;
}
/* stone s lets go a beat from now (online, once whoever's following has had time to come to it). mine: this browser's hero left it */
function letGo(run, s, mine, soon){
  const at = run.t + (connected() && !soon ? PATH.wake : PATH.drop);
  if (s.done || s.fly || s.go <= at) return;
  s.go = at; s.mine = mine;
  event('crack', V3(s.x, s.y, s.z), { k: 0.35 });
  if (mine && connected()) send({ t: 'rdrop', i: run.p.i, k: s.k, s: soon ? 1 : 0 });
}
function step(run, dt){
  const p = playerPos();
  let up = 0, near = null, nd = 1e9;
  run.t += dt;
  for (const s of run.st){
    if (s.done) continue;
    up++;
    if (s.fly){ for (let left = dt; left > 0 && !s.done; left -= 0.017) flying(s, Math.min(left, 0.017)); continue; }   // (in small steps: a long frame would carry it past whoever it's meant for)
    if (run.t >= s.at && !s.out) tear(run, s);
    if (!s.shake && run.t > s.go - PATH.drop) s.shake = run.t;
    if (run.t >= s.go && !s.gone){ s.gone = true; s.from = s.y; drop(s); }   // nothing holds it now
    const was = s.y, d = Math.hypot(p.x - s.x, p.z - s.z);
    s.y = heightAt(s, run.t);
    if (s.driven){   // under his feet, all the way down with him
      const k = 1 - Math.exp(-16 * dt), to = player.slamming ? Math.max(s.low, p.y - 0.06) : s.low;
      s.x += (p.x - s.x) * k; s.z += (p.z - s.z) * k;
      s.y = player.slamWind > 0 ? was + (to - was) * k : Math.min(was, to);
      if (s.y <= s.low){ land(s); continue; }
    }
    if (d < nd){ nd = d; near = s; }
    if (s.solid){
      s.solid.h = s.y; s.solid.y0 = s.y - PATH.thick;
      // a leap that has just come down on it is on it, however far it rose or he fell in the frame between (a slow machine's are long)
      if (F.touch === s && !player.ride && !player.slamming && player.vy <= 0 && over(s, p, 0.2) && Math.abs(p.y - s.y) < 2) p.y = s.y;
      if (s.y > was && over(s, p, 0.2) && player.grounded && !player.ride && p.y > was - 0.3 && p.y < s.y) p.y = s.y;   // (whoever's stood on it comes up with it)
    }
    if (s.gone && !s.driven && run.t >= s.go + PATH.fall) land(s);
  }
  if (near && !near.gone) going('lifted', near, 0.35, 0.55, 'path' + run.p.i);
  return up > 0;
}
/* a blow struck from over a stone goes through it. A cut in the air leaves it to fall; the jump attack drives it into the
   ground under him, so what's below gets both */
function through(p){
  const slam = player.slamming || player.stomp;
  if (!slam && !player.airCut) return;
  for (const run of F.runs) for (const s of run.st){
    if (!s.out || s.done || s.fly || s.driven || p.y < s.y - 0.5 || !over(s, p, slam ? 0.9 : 0.6)) continue;
    if (slam) drive(run, s); else goNow(run, s);
  }
}
/* nothing holds it from here on */
function goNow(run, s){
  if (s.solid) drop(s);
  if (s.gone) return;
  s.go = run.t; s.mine = true;
  if (connected()) send({ t: 'rdrop', i: run.p.i, k: s.k, s: 1 });
}
function drive(run, s){ goNow(run, s); s.driven = true; s.mine = true; }
/* out of the floor */
function tear(run, s){
  s.out = true;
  s.solid = { x: s.x, z: s.z, hx: PATH.half, hz: PATH.half, h: s.low, y0: s.low - PATH.thick, box: true, route: true, stone: true };
  solids.push(s.solid);
  const at = V3(s.x, s.base + 0.2, s.z);
  event('upheave', at, { u: Math.min(1, s.k / 6) });
  for (let i = 0; i < 4; i++){ const a = i * 1.57 + s.a, c = Math.cos(a), n = Math.sin(a); puff(V3(s.x + c, s.base + 0.35, s.z + n), DUST, rand(0.9, 1.3), rand(0.4, 0.6), V3(c * 2.6, rand(0.8, 1.6), n * 2.6), { drag: 3, op: 0.75 }); }
  sparks(at, DUST, 5, 7, { dir: V3(0, 1, 0), cone: 0.6, life: 0.4, size: 0.4 });
  motes(at, BLUE, 2, 0.8, { h: 1.2 });
  if (dist(playerPos(), s) < 14) G.shake = Math.max(G.shake, s.k ? 0.18 : 0.4);
  if (s.mine && hurt(s, PATH.throwR, PATH.throwDmg, 9)) tutEvent('stoneHit');
}
const drop = (s) => {
  const i = s.solid ? solids.indexOf(s.solid) : -1; if (i >= 0) solids.splice(i, 1);
  if (s.solid && player.hang && player.hang.c === s.solid) hangDrop();
  s.solid = null;
};
/* back down where it came from */
function land(s){
  s.done = true;
  const at = V3(s.x, s.base + 0.12, s.z);
  event('slab', at, { k: 0.5 + (s.top - s.base) * 0.12 });
  dustRing(at, 1.5, DUST); groundRing(at, BLUE, PATH.landR + 0.4, 0.3, 0.7);
  if (dist(playerPos(), s) < 16) G.shake = Math.max(G.shake, 0.32);
  if (s.mine && hurt(s, PATH.landR, PATH.landDmg, 4)) tutEvent('stoneHit');
}
/* everyone within r of a stone, on the floor it came from (or `y`, where it burst): off their feet, and thrown `up`. not:
   whoever has already had it. Returns how many */
function hurt(s, r, dmg, up, y = s.base, not = null){
  let n = 0;
  dmg *= forcePower();
  for (const e of [...enemies]){
    const g = e.group.position, d = dist(g, s);
    if (!live(e) || d > r || Math.abs(g.y - y) > 1.6 || (not && not.has(e))) continue;
    n++;
    const a = d > 0.15 ? Math.atan2(g.z - s.z, g.x - s.x) : s.a;
    damageEnemy(e, dmg, V3(Math.cos(a), 0, Math.sin(a)), e.t.heavy ? 28 : 18, false, false, { slide: 3 });
    if (!e.net && e.vel && e.state === 'knockdown') e.vel.y = Math.max(e.vel.y, up);
  }
  const B = shared.boss;
  if (B && B.hp > 0 && !(not && not.has(B)) && dist(B.group.position, s) < r + 0.6){ damageBoss(dmg); n++; }
  return n;
}

/* ---------- a stone sent at somebody ----------
   kicked (E) it flies straight at one foe and breaks on them, and what's next to them has the pieces. Pushed (F) it comes down
   to the floor and bowls on along it through everyone in its way */
const HEAVY = 0.95, _w = new THREE.Vector3();   // how far a stone's top is over the floor as it ploughs along it
function flying(s, dt){
  const f = s.fly, x = s.x, z = s.z, y = s.y;
  f.t += dt;
  if (f.at && !f.at.dead){   // (it bends after the one it was kicked at, who may well have moved)
    const q = f.at.group.position;
    _w.set(q.x - s.x, q.y + 1.5 - s.y, q.z - s.z).setLength(PATH.kick.speed);
    f.v.lerp(_w, 1 - Math.exp(-PATH.kick.bend * dt)).setLength(PATH.kick.speed);
  }
  s.x += f.v.x * dt; s.y += f.v.y * dt; s.z += f.v.z * dt;
  const low = s.base + HEAVY;
  if (s.y < low){
    s.y = low;
    if (f.push){ if (f.v.y < 0){ f.v.y = 0; const h = Math.hypot(f.v.x, f.v.z) || 1; f.v.x *= PATH.push.speed / h; f.v.z *= PATH.push.speed / h; event('slab', V3(s.x, s.base, s.z), { k: 0.6 }); } }
    else return burst(s);
  }
  if (f.push && s.y <= low + 0.05 && Math.random() < dt * 40) puff(V3(s.x, s.base + 0.3, s.z), DUST, rand(0.8, 1.2), 0.45, V3(rand(-1, 1), 1.4, rand(-1, 1)), { drag: 3, op: 0.7 });
  const wall = sweepSolids(x, y - 0.4, z, s.x, s.y - 0.4, s.z, 0.5, true);
  if ((wall && !wall.thin) || Math.abs(s.x) > shared.arenaHalf - 0.8 || Math.abs(s.z) > shared.arenaHalfZ - 0.8) return burst(s);
  const R = f.push ? PATH.push.r : 1.3, met = (q, up, by = 0) => Math.hypot(q.x - s.x, q.z - s.z) < R + by && s.y > q.y - 0.3 && s.y - 1.4 < q.y + up;
  for (const e of [...enemies]){
    if (!live(e) || f.hit.has(e) || !met(e.group.position, 2)) continue;
    f.hit.add(e);
    strike(s, e);
    if (!f.push) return burst(s);
  }
  const B = shared.boss;
  if (B && B.hp > 0 && met(B.group.position, 3.4, 0.6)){ f.hit.add(B); if (s.mine) damageBoss((f.push ? PATH.push.dmg : PATH.kick.dmg) * forcePower()); return burst(s); }
  if (f.t > (f.push ? PATH.push.far / PATH.push.speed : PATH.kick.range * 1.25 / PATH.kick.speed)) burst(s);
}
function strike(s, e){
  const f = s.fly, N = f.push ? PATH.push : PATH.kick, g = e.group.position, at = V3(g.x, g.y + 1.1, g.z);
  sparks(at, DUST, 7, 9, { dir: V3(f.v.x, 3, f.v.z).normalize(), cone: 0.8, life: 0.35, size: 0.42 });
  if (dist(playerPos(), s) < 24){ G.shake = Math.max(G.shake, 0.35); G.hitstop = Math.max(G.hitstop, f.push ? 0.03 : 0.06); }
  if (!s.mine) return;
  // straight on with it, and a little to whichever side of it they stood
  _w.set(f.v.x, 0, f.v.z).normalize();
  const side = f.push ? clamp((g.x - s.x) * -_w.z + (g.z - s.z) * _w.x, -1, 1) * 0.7 : 0;
  damageEnemy(e, N.dmg * forcePower(), V3(_w.x - _w.z * side, 0, _w.z + _w.x * side).normalize(), N.knock, false, false, { slide: true });
  if (!e.net && e.vel && e.state === 'knockdown') e.vel.y = Math.max(e.vel.y, 5);
  tutEvent(f.push ? 'stonePush' : 'stoneKick');
}
/* in pieces, where it is */
function burst(s){
  const f = s.fly, at = V3(s.x, s.y - 0.4, s.z);
  s.done = true;
  event('slab', at, { k: 1 });
  sparks(at, DUST, 14, 10, { dir: V3(0, 1, 0), cone: 1.4, life: 0.5, size: 0.5 });
  for (let i = 0; i < 5; i++){ const a = i * 1.26 + s.a; puff(at, DUST, rand(0.9, 1.4), rand(0.4, 0.6), V3(Math.cos(a) * 4, rand(1, 2.4), Math.sin(a) * 4), { drag: 3, op: 0.75 }); }
  if (s.y - s.base < 1.6) groundRing(V3(s.x, s.base + 0.12, s.z), BLUE, PATH.kick.r + 0.4, 0.3, 0.7);
  if (dist(playerPos(), s) < 18) G.shake = Math.max(G.shake, 0.4);
  if (s.mine && !f.push && hurt(s, PATH.kick.r, PATH.kick.splash, 5, s.y - 1, f.hit)) tutEvent('stoneKick');
}
// a stone of a run sent at the point `to`, or after foe `at`
function sendAt(run, s, to, push, at = null){
  const N = push ? PATH.push : PATH.kick, v = V3(to.x - s.x, to.y + 0.4 - s.y, to.z - s.z);
  if (push && Math.hypot(v.x, v.z) < 3){ const f = fwd(); v.x = f.x * 6; v.z = f.z * 6; }   // (never into the floor at his own feet)
  if (at){   // out to one side of him and up, and round onto them: straight ahead he'd hide it from you
    // (on whichever side there's nothing in the way out there, turn about; straight at them if there's something on both)
    const far = Math.hypot(v.x, v.z), free = (k) => {
      const mx = s.x + v.x * 0.45 - v.z * 0.3 * k, mz = s.z + v.z * 0.45 + v.x * 0.3 * k, y = s.y - 0.4, ey = to.y;
      return !sweepSolids(s.x, y, s.z, mx, y, mz, 0.9, true) && !sweepSolids(mx, y, mz, s.x + v.x, ey, s.z + v.z, 0.7, true);
    }, arc = [-F.arc, F.arc].find(free) || 0;
    if (arc) F.arc = arc;
    const a = N.wide * arc * clamp(far / 8 - 0.4, 0, 1), c = Math.cos(a), n = Math.sin(a), x = v.x;
    v.x = x * c - v.z * n; v.z = x * n + v.z * c; v.y = Math.max(v.y, 0) + Math.abs(n) * 3;
  }
  v.setLength(N.speed);
  if (s.solid) drop(s);
  fling(s, v, push, true, at);
  if (F.next === s) F.next = null;
  if (F.on && F.on.s === s){ F.on = null; F.left = G.gt; }
  if (connected()) send({ t: 'rfly', i: run.p.i, k: s.k, p: push ? 1 : 0, n: (at && at.nid) ?? null, x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2), v: [v.x, v.y, v.z].map(n => +n.toFixed(2)) });
}
function fling(s, v, push, mine, foe){
  s.fly = { v, push, at: foe, t: 0, hit: new Set() }; s.mine = mine; s.gone = true; s.driven = false;
  const at = V3(s.x, s.y, s.z), dir = v.clone().normalize();
  event('crack', at, { k: 1 });
  sparks(at, DUST, 9, 9, { dir: dir.clone().negate(), cone: 0.7, life: 0.35, size: 0.42 });
  motes(at, BLUE, 3, 0.8, { h: 0.6 });
}
/* who a kick from `s` is meant for: whoever he's locked onto or has the crosshair on, else the nearest to the middle of his
   view with nothing in between; and with nobody there, wherever the crosshair is */
function kickAt(s){
  const K = PATH.kick, p = playerPos(), f = fwd(), at = aimPoint().clone(), t = lastAim.target;
  if (t && dist(t.group.position, p) < K.range) return { to: at, e: t };
  let best = null, foe = null, bs = -1e9;
  const look = (e, q) => {
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, c = (dx * f.x + dz * f.z) / d, sc = c * 3 - d / K.range;
    if (d > K.range || c < K.cone || sc <= bs) return;
    if (!sweepSolids(s.x, s.y + 0.3, s.z, q.x, q.y, q.z, 0, true)){ bs = sc; best = q; foe = e; }
  };
  for (const e of enemies) if (live(e)) look(e, chestPos(e).clone());
  const B = shared.boss;
  if (B && B.hp > 0) look(B, B.group.position.clone().setY(B.group.position.y + 1.6));
  return { to: best || at, e: foe };
}

/* ---------- him ---------- */
const busy = (p) => F.runs.some(r => r.p === p) || G.gt < (F.rest.get(p) ?? 0);
// the end stone nearest `at` of a path that's lying ready, within r of him
function endBy(at, r){
  let best = null, bd = r;
  for (const p of paths()){
    if (busy(p)) continue;
    for (const e of [0, 1]){
      const [x, z] = p.stones[e ? p.stones.length - 1 : 0], d = Math.hypot(x - at.x, z - at.z);
      if (d < bd){ bd = d; best = { p, e, x, z, d }; }
    }
  }
  return best;
}
function tearUp(n){
  const p = playerPos(), cost = floorCost(PATH.cost * (player.up.abilityCostMul || 1) * forceCostMul('path'), PATH.cost);
  if (player.force < cost){ sfx(220, 0.06, 'sine', 0.04, 160); floater(p, 'NOT ENOUGH FORCE', PATH_COLOR); return; }
  player.force -= cost;
  castGesture('raise', 0.55);
  groundRing(V3(p.x, p.y + 0.05, p.z), BLUE, 3.4, 0.35, 0.9);
  G.shake = Math.max(G.shake, 0.4);
  F.ran = F.lift = 0; F.next = null; F.boot = false; F.tried = -9;
  tutEvent('path');
  const run = F.run = newRun(n.p), at = stoneSpot(n.x, n.z);
  leap(run, raise(run, { x: n.x, z: n.z, base: at ? at.y : 0, top: (at ? at.y : 0) + stoneTop(0, n.p.top), k: 0 }, true), 0.32);   // onto the first of them, as it comes up under him
}
/* THE WAY AHEAD: a stone wanted at PATH.reachOut[0] from stone `from` the way he's heading: an old one if there's one about
   there, else the nearest thing to it that the floor has room for */
const TRIES = PATH.bend.flatMap(a => PATH.reachOut.flatMap(d => (a ? [a, -a] : [0]).map(b => ({ a: b, d, off: Math.abs(b) * 4 + Math.abs(d - PATH.reachOut[0]) * (d > 6 ? 1.6 : 1) })))).sort((a, b) => a.off - b.off);
function spotAhead(from, wx, wz, k){
  const yaw = Math.atan2(wx, wz), X = from.x + wx * PATH.reachOut[0], Z = from.z + wz * PATH.reachOut[0];
  const old = paths().flatMap(p => p.stones).map(([x, z]) => ({ x, z, d: Math.hypot(x - X, z - Z) })).filter(q => q.d < PATH.snap && dist(q, from) > 3).sort((a, b) => a.d - b.d);
  for (const q of [...old, ...TRIES]){
    const x = q.a == null ? q.x : from.x + Math.sin(yaw + q.a) * q.d, z = q.a == null ? q.z : from.z + Math.cos(yaw + q.a) * q.d;
    if (F.runs.some(r => r.st.some(s => !s.done && !s.fly && Math.abs(s.x - x) < 2.2 && Math.abs(s.z - z) < 2.2))) continue;
    const at = stoneSpot(x, z);
    if (!at) continue;
    const top = Math.min(at.y + Math.max(PATH.rise[0], stoneTop(k, 99) + F.lift), at.roof - PATH.head);
    if (top - at.y < PATH.rise[0] || !clearHop(from.x, from.z, from.top, x, z, top)) continue;
    return { x, z, base: at.y, top, k };
  }
  return null;
}
/* the next one, from the stone he's on or coming to. One that's up already is kept while he goes on heading for it */
function lookAhead(run, from){
  const w = Math.hypot(player.wishX, player.wishZ), n = F.next;
  if (n && (n.done || n.gone || n.fly || run.t > n.go - PATH.drop)) F.next = null;
  if (w < 0.1 || run !== F.run || !F.runs.includes(run)) return;
  const wx = player.wishX / w, wz = player.wishZ / w;
  { const f = fwd(); if (wx * f.x + wz * f.z < -0.5) return; }   // (backing off is how he steps down)
  if (F.next && wx * F.next.wx + wz * F.next.wz > Math.cos(PATH.turn)) return;
  if (F.ran + (player.ride ? 1 : 0) >= PATH.most || G.gt - F.tried < PATH.again) return;
  F.tried = G.gt;
  if (F.next){ letGo(run, F.next, true, true); F.next = null; }
  const C = PATH.climb, lift = F.lift;
  if (G.pitch < C.up) F.lift = Math.min(C.most[1], F.lift + C.by); else if (G.pitch > C.down) F.lift = Math.max(C.most[0], F.lift - C.by);
  const o = spotAhead(from, wx, wz, run.st.length);
  if (!o){ F.lift = lift; return; }
  o.last = F.ran + (player.ride ? 2 : 1) >= PATH.most;
  F.next = Object.assign(raise(run, o, true), { wx, wz });
}
/* from where he stands to stone n, over the higher of the two */
function leap(run, n, least = 0.26){
  const was = F.on && F.on.s;
  F.touch = null;
  if (n === F.next) F.next = null;
  const p = playerPos(), d = dist(p, n);
  F.side = -F.side;
  startRide({ kind: 'leap', run, n, was, x0: p.x, y0: p.y, z0: p.z, T: clamp(d / PATH.hop, least, 0.55), u: 0, side: F.side, step: leaping, off: leapt,
    jump: () => { endRide('jump'); return false; } });   // (and the press goes on to be the jump it always is)
  S.jump();
  puff(V3(p.x, p.y + 0.15, p.z), DUST, 0.7, 0.3);
}
function leaping(r, dt, pp){
  r.dt = dt;
  const n = r.n, u = r.u = Math.min(1, r.t / r.T), arc = PATH.arc + Math.abs(n.y - r.y0) / 2;
  pp.set(r.x0 + (n.x - r.x0) * u, r.y0 + (n.y - r.y0) * u + 4 * arc * u * (1 - u), r.z0 + (n.z - r.z0) * u);
  if (u > PATH.look) lookAhead(r.run, n);
  return u >= 1;
}
function leapt(r, why){
  F.left = G.gt;
  if (why !== 'done') F.boot = false;
  if (why === 'cut'){
    if (player.airCut) player.moveVel.set(0, 0, 0);   // (its speed is in the cut's own: jedi/aerial.js)
    // the jump attack takes a stone down with him: the one he was coming to, or the one he'd left
    else if (player.slamming){ const s = [r.n, r.was].find(q => q && q.out && !q.done && !q.fly); if (s) drive(r.run, s); }
    return;
  }
  player.vy = r.vy;
  if (why !== 'done') return;
  F.touch = r.n;
  player.vy = -Math.min(8, 0.2 / r.dt);   // (a touchdown: player/locomotion.js. On a slow machine's long frames 8 took him down past the stone's edge, and out through its side)
  player.wallRunUsed = true;   // (...and beside a wall it's still a touchdown, not a run along the wall: it lands him, and that hands the run back)
  player.moveVel.multiplyScalar(Math.hypot(player.wishX, player.wishZ) > 0.1 ? 0.7 : 0.12);
  player.force = Math.min(CFG.player.maxForce, player.force + PATH.force);
  if (++F.ran === PATH.learn) tutEvent('pathEnd');
  r.n.trod = r.run.t;
  flowLink('path');
}
// the stone he'd go to next. On his own run it's the one he has raised ahead of him; on a partner's, whichever he's heading for
function onward(run, s, p){
  const w = Math.hypot(player.wishX, player.wishZ), ready = (n) => !n.gone && !n.fly && run.t >= n.at + n.up * 0.35 && run.t <= n.go - 0.1;
  if (w < 0.1) return null;
  if (run === F.run){ lookAhead(run, s); return F.next && ready(F.next) ? F.next : null; }
  let best = null, ba = PATH.steer;
  for (const n of run.st){
    if (n === s || !ready(n)) continue;
    const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz) || 1, a = Math.acos(clamp((dx * player.wishX + dz * player.wishZ) / (w * d), -1, 1));
    if (d < 8.2 && a < ba){ ba = a; best = n; }
  }
  return best;
}
const footloose = () => player.grounded && !player.ride && !player.fin && !player.flip && !player.saberLock && !player.airCut && !player.blockHeld && !(player.judgeT > 0) && !(player.mendT > 0) && !(player.flinchT > 0);
/* up here a dive can be made on whoever is ringed below (player/jedi/leap.js), and the jump attack counts as one out of a leap */
function aloft(dt, him){
  const up = him && ((player.ride && player.ride.kind === 'leap') || F.on || (F.left && !player.grounded && G.gt - F.left < 1.2));
  if (!up){ player.stoneLeap = null; return; }
  markDive(dt, playerPos(), player.stoneLeap || (player.stoneLeap = { mark: null, look: 0 }));
}
function stand(dt){
  const p = playerPos();
  let run = null, s = null;
  if (player.grounded && !player.ride) for (const r of F.runs){ s = r.st.find(q => q.solid && over(q, p, CFG.player.radius) && Math.abs(p.y - q.y) < 0.35); if (s){ run = r; break; } }
  if (F.on && F.on.s !== s){ letGo(F.on.run, F.on.s, true); F.left = G.gt; F.on = null; }
  if (!s){
    // down off it, into the fight
    if (F.left && player.grounded){ if (F.ran > 1 && G.gt - F.left < 4.5 && p.y < 1.2) arrive(p.x, p.z, PATH_COLOR); F.left = 0; F.ran = 0; }
    return;
  }
  F.touch = null;
  if (!F.on){ F.on = { run, s }; F.onT = 0; }
  F.onT += dt;
  if (F.boot){ F.boot = false; kickOff(run, s); return; }
  if (F.onT > (run === F.run ? PATH.hold : PATH.follow)) letGo(run, s, true, true);
  if (F.onT < PATH.wait || !footloose()) return;
  const n = onward(run, s, p);
  if (n) leap(run, n);
  else if (run === F.run && F.next){ player.moveVel.set(0, 0, 0); player.vel.set(0, 0, 0); }   // (one's on its way up: he waits for it, and doesn't run off the edge)
}

/* KICK (E): the stone under him goes at a foe, and he goes on to the next, or up off it if there's nowhere to go. Pressed in
   the air it's for the one he's coming to; just out of a leap, for the one he has only now left */
const able = () => G.hero === 'jedi' && G.mode === 'play' && !player.saberLock && !player.slamming && !player.airCut && !player.fin && !(player.judgeT > 0) && !(player.mendT > 0) && !(player.flinchT > 0);
const mineToUse = (s) => s && s.out && !s.done && !s.fly && !s.driven;
function boot(run, s){
  player.kickT = player.kickMax = 0.36; player.kickKind = 'front'; player.spinLanded = true;
  F.booted = G.gt; F.kicks++;
  const { to, e } = kickAt(s);
  sendAt(run, s, to, false, e);
  S.dash(); S.punch(V3(s.x, s.y, s.z), 1.1);
  G.shake = Math.max(G.shake, 0.3);
}
function kickOff(run, s){
  const n = onward(run, s, playerPos());
  boot(run, s);
  offIt(run, n);
}
// what he stood on is on its way: on to stone n, or up into the air
function offIt(run, n){
  if (n) leap(run, n);
  else { player.vy = PATH.kick.spring; player.grounded = false; player.wallRunUsed = true; }
}
stoneMoves.kick = () => {
  const r = player.ride && player.ride.kind === 'leap' ? player.ride : null;
  if (!able() || (!r && !(F.on && player.grounded))) return false;
  if (G.gt - F.booted < PATH.kick.every) return true;
  if (!r) kickOff(F.on.run, F.on.s);
  else if (r.u < PATH.kick.back && mineToUse(r.was)) boot(r.run, r.was);
  else F.boot = true;
  return true;
};
/* PUSH: the stone waiting ahead goes with the shove (another comes up in its place), or the one he's just left, or the one
   he's on */
stoneMoves.push = (aim) => {
  const r = player.ride && player.ride.kind === 'leap' ? player.ride : null, on = !r && player.grounded ? F.on : null, run = r ? r.run : on && on.run;
  if (!run || !able()) return;
  const n = F.run === run ? F.next : null, s = [n, r && r.was, on && on.s].find(q => mineToUse(q) && q.y > q.base + 0.9);
  if (!s) return;
  F.pushes++; F.tried = -9;
  const under = on && on.s === s;
  sendAt(run, s, aim.target ? aim.target.group.position.clone().setY(aim.target.group.position.y + 0.6) : aim.point, true);
  if (under) offIt(run, null);
};
const foesBy = (p) => enemies.some(e => live(e) && dist(e.group.position, p) < 24) || (shared.boss && shared.boss.hp > 0);

export const forcepath = {
  flying: () => F.runs.flatMap(r => r.st).filter(s => s.fly).map(s => ({ x: s.x, y: s.y, z: s.z, push: s.fly.push, done: !!s.done, hit: s.fly.hit.size })),   // (tests)
  color: PATH_COLOR,
  told: { title: 'THE FORCE PATH', text: (key) => key('F') + ' raises the first stone. Hold ' + key('W') + ' and the next comes up wherever you look.' },
  offer(p){
    const n = player.grounded && p.y < 0.6 ? endBy(p, PATH.reach) : null;
    if (!n || enemies.some(e => live(e) && dist(e.group.position, p) < 3.2)) return null;   // (with somebody on top of him, F stays Force Push)
    return { words: 'RAISE THE PATH', act: () => tearUp(n) };
  },
  // up on it with foes about: what else he can do with a stone, the first few times
  tip(p){
    if (!F.on && !(player.ride && player.ride.kind === 'leap') || !foesBy(p)) return null;
    return F.kicks < 2 ? { words: 'KICK THE STONE', key: 'E' } : F.pushes < 2 && G.unlocked.push ? { words: 'PUSH A STONE', key: 'F' } : null;
  },
  mark(p){
    if (p.y > 2.5) return null;
    const n = endBy(p, 26);
    return n && { x: n.x, y: 1.3, z: n.z };
  },
  update(dt){
    F.t += dt;
    const him = G.hero === 'jedi' && G.mode === 'play';
    if (him) through(playerPos());
    F.runs = F.runs.filter(r => { if (step(r, dt)) return true; F.rest.set(r.p, G.gt + (G.training ? 0.5 : PATH.rest)); if (F.on && F.on.run === r) F.on = null; return false; });
    if (F.run && !F.runs.includes(F.run)) F.run = F.next = null;
    if (him) stand(dt); else F.on = null;
    aloft(dt, him);
    draw();
  },
  // where a lesson on it starts: a few steps short of an end stone, looking along the path (the straightest there is, from
  // the end furthest from any other's) · foes: beside the stones after it, clear of them as they come up and under them
  // as they come down
  lesson(){
    let best = null, bs = -1e9;
    for (const p of paths()) for (const l of [p.stones, [...p.stones].reverse()]){
      const turn = (i) => { const a = Math.atan2(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) - Math.atan2(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
      const bend = Math.max(...l.slice(2).map((_, i) => turn(i + 1))), far = Math.min(9, ...paths().filter(o => o !== p).flatMap(o => [o.stones[0], o.stones[o.stones.length - 1]]).map(([x, z]) => Math.hypot(x - l[0][0], z - l[0][1])));
      if (far - bend * 8 > bs){ bs = far - bend * 8; best = l; }
    }
    if (!best) return null;
    const l = best, [a, b] = l, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d, off = (PATH.throwR + PATH.landR) / 2;
    return { x: a[0] - ux * 4, z: a[1] - uz * 4, yaw: Math.atan2(ux, uz), foes: [1, 2].flatMap(k => l[k] ? [[l[k][0] - uz * off, l[k][1] + ux * off]] : []) };
  },
  reset(){
    for (const r of F.runs) for (const s of r.st) if (s.solid) drop(s);
    F.runs = []; F.rest.clear(); F.on = F.run = F.next = F.touch = null; F.left = F.ran = F.lift = 0; F.boot = false; player.stoneLeap = null;
    if (player.ride && player.ride.kind === 'leap') player.ride = null;
    draw();
  },
};
const told = (m) => shared.routes && shared.routes.paths[m.i];
const runOn = (p) => F.runs.find(r => r.p === p);
on('rpath', (m) => {
  const p = told(m); if (!p || ![m.x, m.z, m.b, m.h, m.k].every(Number.isFinite)) return;
  let run = runOn(p);
  if (run && run === F.run){   // (both raised it at once: the host's is the one that counts)
    if (net.role === 'host') return;
    for (const s of run.st) if (s.solid) drop(s);
    F.runs.splice(F.runs.indexOf(run), 1); F.run = F.next = null; if (F.on && F.on.run === run) F.on = null;
    run = null;
  }
  if (run && run.st.some(s => s.k === m.k)) return;
  raise(run || newRun(p), { x: m.x, z: m.z, base: m.b, top: m.h, k: m.k, last: !!m.l }, false);
});
const theirs = (m) => { const p = told(m), run = p && runOn(p), s = run && run.st.find(q => q.k === m.k); return s ? [run, s] : null; };
on('rdrop', (m) => { const q = theirs(m); if (q) letGo(q[0], q[1], false, !!m.s); });
on('rfly', (m) => {
  const q = theirs(m); if (!q || q[1].done || q[1].fly || ![m.x, m.y, m.z, ...(m.v || [])].every(Number.isFinite) || (m.v || []).length !== 3) return;
  const s = q[1]; if (s.solid) drop(s);
  if (F.on && F.on.s === s) F.on = null;
  if (F.next === s) F.next = null;
  s.out = true; s.x = m.x; s.y = m.y; s.z = m.z;
  fling(s, V3(...m.v), !!m.p, false, m.n != null && enemies.find(e => e.nid === m.n));
});

/* ---------- what's drawn: every stone that's up, in five draws ----------
   the slab and the root of rock under it, their outline, the hole each came out of, and the ring on top, lit while it bears */
const MOST = 40, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
let K = null;
/* a ragged root: three rings of eight points drawn in to a tip, and what broke off it hanging underneath */
function rootGeo(){
  const H = PATH.half, pos = [];
  const ring = (y, k, j) => Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), m = H * k * (1 + j * Math.sin(i * 2.7 + y * 9)) / Math.max(Math.abs(c), Math.abs(s)); return new THREE.Vector3(c * m, y + j * 0.4 * Math.sin(i * 4.1 + y * 5), s * m); });
  const n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  const tri = (a, b, c) => {   // (each face turned to look out from the middle of it)
    n.crossVectors(u.subVectors(b, a), v.subVectors(c, a));
    const out = n.dot(u.copy(a).add(b).add(c).multiplyScalar(1 / 3).add(v.set(0, 0.6, 0))) > 0;
    for (const q of out ? [a, b, c] : [a, c, b]) pos.push(q.x, q.y, q.z);
  };
  const R = [ring(-0.28, 0.97, 0), ring(-0.62, 0.78, 0.14), ring(-0.95, 0.42, 0.26)], tip = new THREE.Vector3(0.12, -1.3, -0.08);
  for (let i = 0; i < 8; i++){
    const j = (i + 1) % 8;
    for (const q of [0, 1]){ tri(R[q][i], R[q][j], R[q + 1][i]); tri(R[q][j], R[q + 1][j], R[q + 1][i]); }
    tri(R[2][i], R[2][j], tip);
  }
  for (const [x, y, z, r] of [[0.75, -1.05, 0.3, 0.14], [-0.6, -1.2, -0.45, 0.17], [0.1, -1.62, 0.2, 0.11]]){
    const o = new THREE.OctahedronGeometry(r, 0).toNonIndexed().rotateX(x * 3).translate(x, y, z).attributes.position;
    for (let i = 0; i < o.count * 3; i++) pos.push(o.array[i]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
function ringGeo(){
  const pos = [], col = [], idx = [];
  for (const [r0, r1, y, c] of [[0.34, 0.66, 0.012, 0.03], [0.42, 0.57, 0.024, 1]]) for (let i = 0, n = pos.length / 3; i < 6; i++){
    for (const r of [r0, r1]){ const a = i * Math.PI / 3; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); col.push(c, c, c); }
    const a = n + i * 2, b = n + (i + 1) % 6 * 2; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
function kit(){
  if (K) return K;
  const slab = new THREE.BoxGeometry(PATH.half * 2, 0.3, PATH.half * 2).translate(0, -0.15, 0), root = rootGeo(), whole = new THREE.BufferGeometry();
  const a = slab.toNonIndexed().attributes.position.array, b = root.attributes.position.array, pos = new Float32Array(a.length + b.length);
  pos.set(a); pos.set(b, a.length); whole.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flat = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
  const make = (geo, mat, solid) => { const m = new THREE.InstancedMesh(geo, mat, MOST); m.frustumCulled = false; m.castShadow = m.receiveShadow = !!solid; m.userData.noBake = true; m.count = 0; m.visible = false; scene.add(m); return m; };
  K = { slab: make(slab, toon(0x6a6a70), true), root: make(root, toon(0x4a4a50), true), hull: make(hullGeo(whole), inkHull(0.04)),
        hole: make(new THREE.BoxGeometry(PATH.half * 2 + 0.12, 0.03, PATH.half * 2 + 0.12), flat({ color: 0x0b090d })), ring: make(ringGeo(), flat({ vertexColors: true, side: THREE.DoubleSide })), map: null };
  K.ring.setColorAt(0, _c.set(LIT));
  return K;
}
const PARTS = ['slab', 'root', 'hull', 'hole', 'ring'];
// (built with the map, so the first path torn up doesn't hitch: engine/prewarm.js)
export const ensureStones = () => paths().length ? PARTS.map(k => kit()[k]) : [];
function draw(){
  const hint = G.hero === 'jedi' && G.mode === 'play' && !player.ride ? endBy(playerPos(), 9) : null;
  if (!F.runs.length && !hint){ if (K) for (const k of PARTS) K[k].visible = false; return; }
  kit();
  if (K.map !== shared.routes && shared.routes){ K.map = shared.routes; const L = shared.routes.look; K.slab.material = toon(L.top); K.root.material = toon(L.body); }
  let n = 0, r = 0;
  const put = (m, i, x, y, z, turn) => m.setMatrixAt(i, _m.compose(_p.set(x, y, z), turn || _q.identity(), _one));
  const light = (x, y, z, k, turn, c = LIT) => { if (r < MOST){ put(K.ring, r, x, y, z, turn); K.ring.setColorAt(r++, _c.set(c).multiplyScalar(k)); } };
  for (const run of F.runs) for (const s of run.st){
    if (!s.out || s.done || n >= MOST) continue;
    const letting = !s.fly && s.shake && !s.gone, u = s.gone ? Math.min(1, (run.t - s.go) / PATH.fall) : 0;
    const j = letting ? (Math.floor(run.t * 24) % 2 ? 0.035 : -0.035) : 0, tip = s.gone ? Math.sin(Math.PI * u) * 0.2 : letting ? 0.03 : 0;
    if (s.fly){ const h = Math.hypot(s.fly.v.x, s.fly.v.z) || 1, roll = s.fly.t * (s.fly.push ? 7 : 11); _q.setFromAxisAngle(_p.set(s.fly.v.z / h, 0, -s.fly.v.x / h), roll); }   // (end over end, the way it's going)
    else _q.setFromEuler(_e.set(Math.cos(s.a) * tip, 0, Math.sin(s.a) * tip));
    const turn = _q.clone();
    for (const k of ['slab', 'root', 'hull']) put(K[k], n, s.x + j, s.y, s.z - j, turn);
    put(K.hole, n, s.hx ?? s.x, s.base + 0.112, s.hz ?? s.z);
    n++;
    light(s.x + j, s.y, s.z - j, s.fly ? 0.9 : s.gone ? 0.25 : letting ? 0.5 : 1, turn, s.last ? LAST : LIT);
  }
  if (hint){   // a path lying ready: its rings light one after another, the way it runs
    const list = hint.e ? [...hint.p.stones].reverse() : hint.p.stones, at = Math.floor(F.t * 8) % (list.length + 5);
    list.forEach(([x, z], k) => light(x, 0.12, z, k === at ? 1 : k === at - 1 ? 0.7 : 0.38));
  }
  for (const k of PARTS){ const m = K[k], c = k === 'ring' ? r : n; m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; }
  K.ring.instanceColor.needsUpdate = true;
}
