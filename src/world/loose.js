// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LOOSE THINGS — chunks of stone or metal canisters lying at the foot of the walls. A Push, a Pull, a Repulse or a blast
// sends them flying; one the Force threw stings the foe it meets. Each player's browser moves its own (they are small,
// and a foe one hits is hurt the way any blow of theirs lands), two draw calls in all. Tunables: data/room-react.js LOOSE.

import * as THREE from 'three';
import { G, shared, solids, enemies, player } from '../state.js';
import { V3, rand, clamp } from '../utils.js';
import { LOOSE } from '../data/room-react.js';
import { dressKind } from './dress.js';
import { themeFor } from '../data/worlds.js';
import { toonUnique, inkHull } from './ink.js';
import { collideSolids, groundAt, solidAt, clampToArena } from './collision.js';
import { onBlast } from '../fx/wind.js';
import { puff } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { shovePieces } from '../enemies/scars.js';
import { tossFallen } from '../enemies/flung.js';
import { tossLying } from '../enemies/fallen.js';
import { damageEnemy, flinchEnemy } from '../enemies/damage.js';
import { playerPos } from '../player/helpers.js';
import { S } from '../audio/sfx.js';
import { matterAt, matterOf, underfoot } from './matter.js';
import { qualityLevel } from '../engine/quality.js';

const items = [];
let mesh = null, hull = null, checkT = 0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), OFF = new THREE.Matrix4().makeScale(0, 0, 0);

// a cut stone (its corners knocked about, the same shift wherever a corner is shared) or a ribbed canister
export function chunk(){
  const g = new THREE.BoxGeometry(1.15, 0.9, 0.95, 2, 2, 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++){
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.sin(x * 12.7 + y * 31.1 + z * 7.3) * 0.13, l = Math.hypot(x, y, z) || 1, r = 1 - (l - 0.45) * 0.32 + n;
    P.setXYZ(i, x * r, y * r, z * r);
  }
  g.computeVertexNormals();
  return g;
}
const canister = () => new THREE.LatheGeometry([[0, -0.75], [0.36, -0.75], [0.46, -0.64], [0.46, -0.3], [0.4, -0.26], [0.4, 0.26], [0.46, 0.3], [0.46, 0.64], [0.36, 0.75], [0, 0.75]].map(p => new THREE.Vector2(...p)), 10);

/* a clear spot at the foot of something solid, between r0 and r1 m of (cx, cz) */
function spot(cx, cz, r0, r1){
  const walls = solids.length > 3;   // (an open hall: anywhere on its floor)
  for (let n = 0; n < 24; n++){
    if (!walls){
      const a = Math.random() * Math.PI * 2, d = rand(Math.max(r0, 5), Math.min(r1, 18)), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (Math.abs(x) < shared.arenaHalf - 1.5 && Math.abs(z) < shared.arenaHalfZ - 1.5 && !solidAt(x, 0.35, z)) return [x, z];
      continue;
    }
    const c = solids[Math.floor(Math.random() * solids.length)];
    if (!c || c.mound || c.soft || c.y0 > 0.3 || c.h < 0.8) continue;
    const a = Math.random() * Math.PI * 2;
    let x, z;
    if (c.box){
      const f = Math.floor(Math.random() * 4), u = rand(-0.9, 0.9);
      x = c.x + (f < 2 ? (f ? 1 : -1) * (c.hx + LOOSE.near) : u * c.hx); z = c.z + (f < 2 ? u * c.hz : (f === 2 ? 1 : -1) * (c.hz + LOOSE.near));
    } else { x = c.x + Math.cos(a) * (c.r + LOOSE.near); z = c.z + Math.sin(a) * (c.r + LOOSE.near); }
    const d = Math.hypot(x - cx, z - cz);
    if (d < r0 || d > r1 || Math.abs(x) > shared.arenaHalf - 1.5 || Math.abs(z) > shared.arenaHalfZ - 1.5 || solidAt(x, 0.35, z) || groundAt(x, z, 2) > 0.05) continue;
    if (items.some(o => Math.hypot(o.p.x - x, o.p.z - z) < 1.2)) continue;
    return [x, z];
  }
  return null;
}
function lay(o, x, z){
  const r = LOOSE.radius * o.k;
  o.p.set(x, r, z); o.v.set(0, 0, 0); o.spin.set(0, 0, 0); o.awake = false; o.hot = false; o.on = true;
  o.rot.set(o.metal ? Math.PI / 2 : rand(-0.3, 0.3), rand(0, 6.28), 0);
}
/* a new arena's (world/arena.js, before its shaders are compiled) */
export function buildLoose(){
  items.length = 0; if (mesh) mesh.material.dispose(); mesh = hull = null;
  const L = shared.arenaLevel || {}, g = shared.arenaGroup;
  if (!g || G.hub || shared.auditBuild) return;
  const T = themeFor(L), metal = dressKind(T && T.floor && T.floor.kind, L.layout) === 'metal';
  const n = LOOSE.count[qualityLevel()] || LOOSE.count.medium, pp = player.group ? playerPos() : V3();
  for (let i = 0; i < n; i++){
    const at = spot(pp.x, pp.z, 3, 45);
    if (!at) continue;
    const o = { p: V3(), v: V3(), spin: V3(), rot: V3(), k: rand(0.8, 1.35), metal };
    lay(o, ...at); items.push(o);
  }
  if (!items.length) return;
  const geo = metal ? canister() : chunk();
  mesh = new THREE.InstancedMesh(geo, toonUnique(metal ? 0x8d949c : (T && T.pal && T.pal.dark) || 0x9a8f80), items.length);
  hull = new THREE.InstancedMesh(geo, inkHull(0.075), items.length);
  hull.instanceMatrix = mesh.instanceMatrix;
  for (const m of [mesh, hull]){ m.frustumCulled = false; Object.assign(m.userData, { noBake: true, noAO: true, passThrough: true }); g.add(m); }
  mesh.name = 'loose'; mesh.castShadow = mesh.receiveShadow = true;
  items.forEach(place);
}
function place(o, i){
  const r = LOOSE.radius * o.k * (o.metal ? 1 : 2);
  mesh.setMatrixAt(i, o.on ? _m.compose(o.p, _q.setFromEuler(_e.set(o.rot.x, o.rot.y, o.rot.z, 'YXZ')), _s.set(r, r, r)) : OFF);
  mesh.instanceMatrix.needsUpdate = true;
}
function send(o, dx, dz, sp, up, hot){
  o.v.set(dx * sp, up, dz * sp); o.spin.set(rand(-9, 9), rand(-6, 6), rand(-9, 9));
  o.awake = true; o.hot = hot;
}
/* a Force shove (or, mul < 0, a haul) out of `from` along `dir`, to every loose thing in the cone. dir null: all round.
   mine: this player threw it, so it can hurt */
export function throwLoose(from, dir, range, cosLim, speed, mine = true){
  for (const o of items){
    const dx = o.p.x - from.x, dz = o.p.z - from.z, d = Math.hypot(dx, dz);
    if (!o.on || d > range || d < 0.05 || Math.abs(o.p.y - from.y) > 3) continue;
    if (dir && (dx * dir.x + dz * dir.z) / d < cosLim) continue;
    const s = LOOSE.spread, a = rand(-s, s), c = Math.cos(a), n = Math.sin(a), k = (1 - 0.45 * d / range) / Math.sqrt(o.k);
    // (hauled in: only as far as the caster's feet)
    const sp = speed < 0 ? -Math.min(-speed, d * 1.7) * k : speed * k;
    send(o, (dx * c - dz * n) / d * sp, (dx * n + dz * c) / d * sp, LOOSE.lift * rand(0.8, 1.25), mine && !G.duel);
  }
}
/* THE ROOM ANSWERS a power: the loose things, the fallen, the dropped blasters and the dust on the floor. speed < 0 hauls in */
export function roomShove(from, dir, range, cosLim, speed, mine = true){
  throwLoose(from, dir, range, cosLim, speed, mine);
  const inWay = (x, z) => {
    const dx = x - from.x, dz = z - from.z, d = Math.hypot(dx, dz);
    if (d > range || d < 0.3 || dir && (dx * dir.x + dz * dir.z) / d < cosLim) return null;
    const sp = speed < 0 ? -Math.min(-speed, d * 1.5) : speed * (1 - 0.5 * d / range);
    return [dx / d, dz / d, sp];
  };
  shovePieces((x, z) => { const w = inWay(x, z); if (w) w[2] *= 0.7; return w; });
  if (mine) for (const e of enemies){ if (e.state !== 'fade') continue; const w = inWay(e.group.position.x, e.group.position.z); if (w) tossFallen(e, w[0], w[1], w[2] / LOOSE.push); }
  tossLying(inWay);   // (and whoever has lain there longer: enemies/fallen.js)
  if (dir && speed > 0){   // the floor's dust goes ahead of it
    const half = Math.acos(clamp(cosLim, -1, 1)) * 0.8, y0 = Math.atan2(dir.x, dir.z);
    for (let i = 0; i < 7; i++){
      const a = y0 + rand(-half, half), r = rand(1.4, range * 0.45), x = from.x + Math.sin(a) * r, z = from.z + Math.cos(a) * r, y = groundAt(x, z, from.y + 0.5);
      if (from.y - y < 1.2) puff(V3(x, y + 0.2, z), 0xa89c8c, rand(0.7, 1.2), rand(0.35, 0.5), V3(Math.sin(a) * 9, rand(0.3, 0.8), Math.cos(a) * 9), { delay: r * 0.018, drag: 3.2, grow0: 0.4, shade: 0.15, op: 0.28, inkW: 0 });
    }
  }
}
// what it hits it with, and what it hits (null: a foe, whose own armour has been heard): a small thing sounds higher
function knock(o, on, k){ const v = Math.min(1, k) * 0.7; S.knock(o.p, o.metal ? 'metal' : 'stone', v, 1.35 - o.k * 0.2); if (on) S.knock(o.p, on, v * 0.7, 1.1); }
onBlast((x, y, z, r) => throwLoose(_v.set(x, y, z), null, r, -1, LOOSE.blast, false));

export function updateLoose(dt){
  if (!mesh || !(dt > 0)) return;
  const pp = playerPos(), run = Math.hypot(player.moveVel.x + player.vel.x, player.moveVel.z + player.vel.z);
  // on a big map they keep to the ground the fight is on: the ones left far behind turn up by a wall ahead
  if ((checkT -= dt) <= 0){
    checkT = 1.5;
    items.forEach((o, i) => { if (Math.hypot(o.p.x - pp.x, o.p.z - pp.z) > 60){ const at = spot(pp.x, pp.z, 24, 50); if (at) lay(o, ...at); else o.on = false; place(o, i); } });
  }
  items.forEach((o, i) => {
    if (!o.on) return;
    const r = LOOSE.radius * o.k;
    if (!o.awake){   // a foot catches it, or a body flung into it
      const kick = (x, y, z, vx, vz, sp) => {
        const dx = o.p.x - x, dz = o.p.z - z, d = Math.hypot(dx, dz);
        if (sp > LOOSE.kick && d < 0.6 && d > 0.01 && Math.abs(o.p.y - y) < 0.8 && dx * vx + dz * vz > 0) send(o, dx / d, dz / d, 0, false), o.v.set(dx / d * sp * LOOSE.kickMul, 1.6, dz / d * sp * LOOSE.kickMul);
      };
      if (run > LOOSE.kick) kick(pp.x, pp.y, pp.z, player.moveVel.x + player.vel.x, player.moveVel.z + player.vel.z, run);
      for (const e of enemies) if ((e.state === 'ragdoll' || e.state === 'knockdown') && e.legs) kick(e.group.position.x, e.group.position.y, e.group.position.z, e.legs.vx, e.legs.vz, Math.hypot(e.legs.vx, e.legs.vz));
      return;
    }
    o.v.y -= 22 * dt;
    const ox = o.p.x, oz = o.p.z;
    o.p.addScaledVector(o.v, dt);
    o.rot.addScaledVector(o.spin, dt);
    const sp = Math.hypot(o.v.x, o.v.z);
    if (o.hot && sp > LOOSE.hot) for (const e of enemies){
      if (e.dead || e.converted || e.state === 'spawn') continue;
      const g = e.group.position, y = o.p.y - g.y;
      if (y < -0.2 || y > 2.2 * e.group.scale.x || Math.hypot(o.p.x - g.x, o.p.z - g.z) > LOOSE.reach) continue;
      const dir = V3(o.v.x / sp, 0, o.v.z / sp);
      damageEnemy(e, LOOSE.dmg * o.k, dir, 0); if (!e.dead) flinchEnemy(e, dir, 0.6);
      burst(o.p, 0xb8b0a4, 5, 5, 3); S.punch(o.p, 1, e); knock(o, null, 0.8); o.hot = false; o.v.x *= -0.25; o.v.z *= -0.25; o.v.y = 2.5;
      break;
    }
    // off a wall (from the side only), then the floor
    const bx = o.p.x, by = o.p.y, bz = o.p.z;
    _v.set(bx, by - r, bz); collideSolids(_v, r, false); clampToArena(_v, null, null);
    const mx = _v.x - bx, mz = _v.z - bz, l = Math.hypot(mx, mz);
    if (l > 1e-4){
      const nx = mx / l, nz = mz / l, vn = o.v.x * nx + o.v.z * nz;
      o.p.x = _v.x; o.p.z = _v.z;
      if (vn < 0){ o.v.x -= nx * vn * 1.4; o.v.z -= nz * vn * 1.4; if (vn < -5){ burst(o.p, 0xb8b0a4, 4, 4, 2); knock(o, matterAt(o.p, r + 0.3) || matterOf(null), -vn / 14); } }
      if (l > 1.5){ o.p.x = ox; o.p.z = oz; }   // (never carried through to a big block's far side)
    }
    const floor = groundAt(o.p.x, o.p.z, o.p.y + 0.3) + r;
    if (o.p.y <= floor){
      o.p.y = floor;
      if (o.v.y < -2.5){ o.v.y *= -0.35; o.v.x *= 0.7; o.v.z *= 0.7; o.spin.multiplyScalar(0.6); burst(o.p, 0x9a9080, 2, 2, 1.2, 0.4); knock(o, underfoot(_v.set(o.p.x, floor - r, o.p.z)), -o.v.y / 5); }
      else { o.v.y = 0; const k = Math.max(0, 1 - dt * 5); o.v.x *= k; o.v.z *= k; o.spin.multiplyScalar(k); }
      if (o.v.y === 0 && Math.hypot(o.v.x, o.v.z) < 0.3){ o.awake = o.hot = false; }
    }
    if (o.metal && o.v.y === 0) o.rot.x += (Math.round((o.rot.x - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2 - o.rot.x) * Math.min(1, dt * 14), o.rot.z *= Math.max(0, 1 - dt * 14);   // a canister settles on its side
    place(o, i);
  });
}
export const looseInfo = () => items.map(o => ({ x: o.p.x, y: o.p.y, z: o.p.z, awake: o.awake, on: o.on }));
