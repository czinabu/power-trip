// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FORCE PATH: the Jedi's way through a map (data/routes.js PATH has the numbers, world/routes.js sets the stones in the
// floor). F at either end tears them up out of the ground in a wave, over everyone's heads, and whoever is stood on one goes
// with it. Hold W and he leaps from each to the next. SPACE, a cut in the air and the jump attack all go out of a leap, and a
// cut off a stone hits harder. Each stone bears him a moment, lets go behind him, and comes down on whoever is under it.
//
// Co-op: both screens run the same stones off the same clock ('rpath': one's raised, 'rdrop': a stone let go), so a partner
// can stand on them too. Whoever raises or leaves a stone does the hurt it does, on their own screen.

import * as THREE from 'three';
import { G, player, shared, enemies, solids } from '../../state.js';
import { CFG } from '../../data/config.js';
import { V3, clamp, rand } from '../../utils.js';
import { PATH } from '../../data/routes.js';
import { stoneTop } from '../../world/routes.js';
import { playerPos, forcePower } from '../../player/helpers.js';
import { startRide, endRide } from '../../player/ride.js';
import { flowLink, hangDrop } from '../../player/parkour.js';
import { castGesture } from '../../player/jedi/force.js';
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
const BLUE = 0x7fd0ff, LIT = 0x2fa8ff, FLUSH = 0.1, DUST = 0x8a7f72;
const F = { runs: [], rest: new Map(), on: null, onT: 0, left: 0, ran: 0, side: 1, t: 0 };
const paths = () => shared.routes ? shared.routes.paths : [];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const live = (e) => !e.dead && !e.converted && e.state !== 'spawn';
const over = (s, p, by = 0) => Math.abs(p.x - s.x) < PATH.half + by && Math.abs(p.z - s.z) < PATH.half + by;

/* ---------- the stones, off one clock ---------- */
const back = (u) => 1 + 2.3 * (u - 1) ** 3 + 1.3 * (u - 1) ** 2;   // up fast, a little past its place, and settle
function heightAt(s, t){
  if (t <= s.at) return FLUSH;
  if (t >= s.go) return s.from + (FLUSH - s.from) * Math.min(1, (t - s.go) / PATH.fall) ** 2;
  const u = Math.min(1, (t - s.at) / PATH.up), dip = t - s.trod;
  return FLUSH + (s.top - FLUSH) * back(u) + (u < 1 ? 0 : 0.03 * Math.sin((t - s.at - PATH.up) * 2.1)) - (dip < 0.3 ? 0.13 * Math.sin(Math.PI * dip / 0.3) : 0);
}
/* path p torn up from its end e (0 its first stone, 1 its last). mine: by this browser's hero */
function raise(p, e, mine){
  const list = e ? [...p.stones].reverse() : p.stones;
  const run = { p, e, t: 0, st: list.map(([x, z], k) => ({ x, z, k, top: stoneTop(k, p.top), y: FLUSH, at: k * PATH.wave, go: PATH.life + k * PATH.wave, trod: -9, shake: 0, from: 0, mine, a: k * 2.4 })) };
  F.runs.push(run);
  return run;
}
/* stone s lets go a beat from now. mine: this browser's hero left it */
function letGo(run, s, mine){
  const at = run.t + PATH.drop;
  if (s.done || s.go <= at) return;
  s.go = at; s.shake = run.t; s.mine = mine;
  event('crack', V3(s.x, s.y, s.z), { k: 0.35 });
  if (mine && connected()) send({ t: 'rdrop', i: run.p.i, e: run.e, k: s.k });
}
function step(run, dt){
  const p = playerPos();
  let up = 0, near = null, nd = 1e9;
  run.t += dt;
  for (const s of run.st){
    if (s.done) continue;
    up++;
    if (run.t >= s.at && !s.out) tear(run, s);
    if (!s.shake && run.t > s.go - PATH.drop) s.shake = run.t;
    if (run.t >= s.go && !s.gone){ s.gone = true; s.from = s.y; drop(s); }   // nothing holds it now
    const was = s.y, d = Math.hypot(p.x - s.x, p.z - s.z);
    s.y = heightAt(s, run.t);
    if (s.driven){ s.y = Math.max(FLUSH, Math.min(s.y, player.slamming ? p.y - 0.06 : FLUSH)); if (s.y <= FLUSH){ land(s); continue; } }
    if (d < nd){ nd = d; near = s; }
    if (s.solid){
      s.solid.h = s.y; s.solid.y0 = s.y - PATH.thick;
      if (s.y > was && over(s, p, 0.2) && player.grounded && !player.ride && p.y > was - 0.3 && p.y < s.y) p.y = s.y;   // (whoever's stood on it comes up with it)
    }
    if (s.gone && run.t >= s.go + PATH.fall) land(s);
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
    if (!s.out || s.done || p.y < s.y - 0.5 || !over(s, p, slam ? 0.9 : 0.6)) continue;
    if (s.solid) drop(s);
    if (slam && player.slamWind > 0) continue;   // (it goes as he comes down)
    if (slam) s.driven = true;
    if (s.gone) continue;
    s.go = run.t; s.mine = true;
    if (connected()) send({ t: 'rdrop', i: run.p.i, e: run.e, k: s.k });
  }
}
/* out of the floor */
function tear(run, s){
  s.out = true;
  s.solid = { x: s.x, z: s.z, hx: PATH.half, hz: PATH.half, h: FLUSH, y0: FLUSH - PATH.thick, box: true, route: true };
  solids.push(s.solid);
  const at = V3(s.x, 0.2, s.z);
  event('upheave', at, { u: s.k / Math.max(1, run.st.length - 1) });
  for (let i = 0; i < 4; i++){ const a = i * 1.57 + s.a, c = Math.cos(a), n = Math.sin(a); puff(V3(s.x + c, 0.35, s.z + n), DUST, rand(0.9, 1.3), rand(0.4, 0.6), V3(c * 2.6, rand(0.8, 1.6), n * 2.6), { drag: 3, op: 0.75 }); }
  sparks(at, DUST, 5, 7, { dir: V3(0, 1, 0), cone: 0.6, life: 0.4, size: 0.4 });
  motes(at, BLUE, 2, 0.8, { h: 1.2 });
  if (dist(playerPos(), s) < 14) G.shake = Math.max(G.shake, s.k ? 0.18 : 0.4);
  if (s.mine) hurt(s, PATH.throwR, PATH.throwDmg, 9);
}
const drop = (s) => {
  const i = s.solid ? solids.indexOf(s.solid) : -1; if (i >= 0) solids.splice(i, 1);
  if (s.solid && player.hang && player.hang.c === s.solid) hangDrop();
  s.solid = null;
};
/* back down where it came from */
function land(s){
  s.done = true;
  const at = V3(s.x, 0.12, s.z);
  event('slab', at, { k: 0.5 + s.top * 0.12 });
  dustRing(at, 1.5, DUST); groundRing(at, BLUE, PATH.landR + 0.4, 0.3, 0.7);
  if (dist(playerPos(), s) < 16) G.shake = Math.max(G.shake, 0.32);
  if (s.mine && hurt(s, PATH.landR, PATH.landDmg, 4)) tutEvent('stoneHit');
}
/* everyone within r of a stone, on the ground: off their feet, and thrown `up`. Returns how many */
function hurt(s, r, dmg, up){
  let n = 0;
  dmg *= forcePower();
  for (const e of [...enemies]){
    const g = e.group.position, d = dist(g, s);
    if (!live(e) || d > r || g.y > 1.6) continue;
    n++;
    const a = d > 0.15 ? Math.atan2(g.z - s.z, g.x - s.x) : s.a;
    damageEnemy(e, dmg, V3(Math.cos(a), 0, Math.sin(a)), e.t.heavy ? 28 : 18, false, false, { slide: 3 });
    if (!e.net && e.vel && e.state === 'knockdown') e.vel.y = Math.max(e.vel.y, up);
  }
  const B = shared.boss;
  if (B && B.hp > 0 && dist(B.group.position, s) < r + 0.6){ damageBoss(dmg); n++; }
  return n;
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
  const run = raise(n.p, n.e, true);
  if (connected()) send({ t: 'rpath', i: n.p.i, e: n.e });
  groundRing(V3(p.x, p.y + 0.05, p.z), BLUE, 3.4, 0.35, 0.9);
  G.shake = Math.max(G.shake, 0.4);
  F.ran = 0;
  tutEvent('path');
  leap(run, run.st[0], 0.32);   // onto the first of them, as it comes up under him
}
/* from where he stands to stone n, over the higher of the two */
function leap(run, n, least = 0.26){
  const p = playerPos(), d = dist(p, n);
  F.side = -F.side;
  startRide({ kind: 'leap', run, n, x0: p.x, y0: p.y, z0: p.z, T: clamp(d / PATH.hop, least, 0.55), u: 0, side: F.side, step: leaping, off: leapt,
    jump: () => { endRide('jump'); return false; } });   // (and the press goes on to be the jump it always is)
  S.jump();
  puff(V3(p.x, p.y + 0.15, p.z), DUST, 0.7, 0.3);
}
function leaping(r, dt, pp){
  const n = r.n, u = r.u = Math.min(1, r.t / r.T), arc = PATH.arc + Math.abs(n.y - r.y0) / 2;
  pp.set(r.x0 + (n.x - r.x0) * u, r.y0 + (n.y - r.y0) * u + 4 * arc * u * (1 - u), r.z0 + (n.z - r.z0) * u);
  return u >= 1;
}
function leapt(r, why){
  F.left = G.gt;
  if (why === 'cut'){ if (player.airCut) player.moveVel.set(0, 0, 0); return; }   // (its speed is in the cut's own: jedi/aerial.js)
  player.vy = r.vy;
  if (why !== 'done') return;
  player.vy = -8;   // (a touchdown: player/locomotion.js)
  player.wallRunUsed = true;   // (...and beside a wall it's still a touchdown, not a run along the wall: it lands him, and that hands the run back)
  player.moveVel.multiplyScalar(Math.hypot(player.wishX, player.wishZ) > 0.1 ? 0.7 : 0.12);
  player.force = Math.min(CFG.player.maxForce, player.force + PATH.force);
  if (++F.ran > 2 && r.n.k === r.run.st.length - 1) tutEvent('pathEnd');
  r.n.trod = r.run.t;
  flowLink('path');
}
// the stone he'd go to next: the one before or after this, whichever he's heading for
function onward(run, s, p){
  const w = Math.hypot(player.wishX, player.wishZ);
  let best = null, ba = PATH.steer;
  if (w < 0.1) return null;
  for (const n of [run.st[s.k - 1], run.st[s.k + 1]]){
    if (!n || n.gone || run.t < n.at + PATH.up * 0.35 || run.t > n.go - PATH.drop) continue;
    const dx = n.x - p.x, dz = n.z - p.z, a = Math.acos(clamp((dx * player.wishX + dz * player.wishZ) / (w * (Math.hypot(dx, dz) || 1)), -1, 1));
    if (a < ba){ ba = a; best = n; }
  }
  return best;
}
const footloose = () => player.grounded && !player.ride && !player.fin && !player.flip && !player.saberLock && !player.airCut && !player.blockHeld && !(player.judgeT > 0) && !(player.mendT > 0) && !(player.flinchT > 0);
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
  if (!F.on){ F.on = { run, s }; F.onT = 0; }
  F.onT += dt;
  if (F.onT > PATH.hold) letGo(run, s, true);
  if (F.onT < PATH.wait || !footloose()) return;
  const n = onward(run, s, p);
  if (n) leap(run, n);
}

export const forcepath = {
  color: PATH_COLOR,
  told: { title: 'THE FORCE PATH', text: (key) => key('F') + ' raises the stones. Hold ' + key('W') + ' to run across them.' },
  offer(p){
    const n = player.grounded && p.y < 0.6 ? endBy(p, PATH.reach) : null;
    if (!n || enemies.some(e => live(e) && dist(e.group.position, p) < 3.2)) return null;   // (with somebody on top of him, F stays Force Push)
    return { words: 'RAISE THE PATH', act: () => tearUp(n) };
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
    F.runs = F.runs.filter(r => { if (step(r, dt)) return true; F.rest.set(r.p, G.gt + (G.training ? 0.5 : PATH.rest)); return false; });
    if (him) stand(dt); else F.on = null;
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
    F.runs = []; F.rest.clear(); F.on = null; F.left = 0; F.ran = 0;
    if (player.ride && player.ride.kind === 'leap') player.ride = null;
    draw();
  },
};
const told = (m) => shared.routes && shared.routes.paths[m.i];
on('rpath', (m) => {
  const p = told(m); if (!p) return;
  const mine = F.runs.find(r => r.p === p);
  if (mine && (net.role === 'host' || mine.t > 1)) return;   // (both raised it at once: the host's is the one that counts)
  if (mine){ for (const s of mine.st) if (s.solid) drop(s); F.runs.splice(F.runs.indexOf(mine), 1); if (F.on && F.on.run === mine) F.on = null; }
  raise(p, m.e ? 1 : 0, false);
});
on('rdrop', (m) => {
  const p = told(m), run = p && F.runs.find(r => r.p === p && r.e === m.e), s = run && run.st[m.k];
  if (s) letGo(run, s, false);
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
  const light = (x, y, z, k, turn) => { if (r < MOST){ put(K.ring, r, x, y, z, turn); K.ring.setColorAt(r++, _c.set(LIT).multiplyScalar(k)); } };
  for (const run of F.runs) for (const s of run.st){
    if (!s.out || s.done || n >= MOST) continue;
    const letting = s.shake && !s.gone, u = s.gone ? Math.min(1, (run.t - s.go) / PATH.fall) : 0;
    const j = letting ? (Math.floor(run.t * 24) % 2 ? 0.035 : -0.035) : 0, tip = s.gone ? Math.sin(Math.PI * u) * 0.2 : letting ? 0.03 : 0;
    _q.setFromEuler(_e.set(Math.cos(s.a) * tip, 0, Math.sin(s.a) * tip));
    const turn = _q.clone();
    for (const k of ['slab', 'root', 'hull']) put(K[k], n, s.x + j, s.y, s.z - j, turn);
    put(K.hole, n, s.x, 0.112, s.z);
    n++;
    light(s.x + j, s.y, s.z - j, s.gone ? 0.25 : letting ? 0.5 : 1, turn);
  }
  if (hint){   // a path lying ready: its rings light one after another, the way it runs
    const list = hint.e ? [...hint.p.stones].reverse() : hint.p.stones, at = Math.floor(F.t * 8) % (list.length + 5);
    list.forEach(([x, z], k) => light(x, 0.12, z, k === at ? 1 : k === at - 1 ? 0.7 : 0.38));
  }
  for (const k of PARTS){ const m = K[k], c = k === 'ring' ? r : n; m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; }
  K.ring.instanceColor.needsUpdate = true;
}
