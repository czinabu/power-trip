// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE MANDALORIAN'S TEACHINGS (data/teachings.js), where the gadget does something the ordinary one never does:
     SCORCHED GROUND  the flamethrower's fire sticks to the ground and burns whoever crosses it (mando/weapons.js updateFlame)
     BOOTS FIRST      with the key held, the hook carries him to them, and he lands with both boots (mando/gadgets.js updateGrapple)
     THE WATCH        with the key held, the whistling birds circle him and strike whoever comes close (mando/gadgets.js launchBirds, updateBirds) */

import * as THREE from 'three';
import { G, enemies, birds, shared, player } from '../../state.js';
import { scene } from '../../engine/renderer.js';
import { MANDO } from '../../data/mando.js';
import { V3, rand, clamp } from '../../utils.js';
import { S, sfx } from '../../audio/sfx.js';
import { floater } from '../../fx/floaters.js';
import { puff, inkSprite, sparks, dustRing } from '../../fx/ink.js';
import { spawnGroundShock } from '../../fx/vfx.js';
import { scorchGround } from '../../fx/scorch.js';
import { groundAt } from '../../world/collision.js';
import { playerPos } from '../helpers.js';
import { damageEnemy, flinchEnemy } from '../../enemies/damage.js';
import { setAlight } from '../../enemies/burning.js';
import { chestPos, distToBody, bodyRadius } from '../../enemies/bodyshape.js';
import { damageBoss } from '../../boss/boss.js';
import { gadgetPose } from '../anim/gadgetpose.js';
import { clearShot } from '../gunner-flow.js';
import { hooks } from '../../net/run.js';
import { tutEvent } from '../../game/tutor-bus.js';

/* ---------------- SCORCHED GROUND ---------------- */
const RAMP = [[0, 0xfff1b8], [0.15, 0xffd34a], [0.4, 0xff8a2a], [0.68, 0xc8461e], [0.86, 0x4a3c36]];
const fires = [];   // { x, y, z, r, t, life, mine, dps, tick, glow }
const glowGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
let layT = 0, k = 0;
// a patch of it. `mine`: laid here, so its burns are dealt here (a co-op partner's is only drawn: fx/strikes.js 'fire')
export function groundFire(x, z, r, life, mine, dps = 0, y = groundAt(x, z, playerPos().y + 1)){
  const near = fires.find(f => f.mine === mine && Math.hypot(f.x - x, f.z - z) < r * 0.55 && Math.abs(f.y - y) < 0.6);
  if (near){ near.life = Math.max(near.life, near.t + life); return false; }
  const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  glow.position.set(x, y + 0.05, z); glow.scale.set(r, 1, r); glow.renderOrder = 3; scene.add(glow);
  fires.push({ x, y, z, r, t: 0, life, mine, dps, tick: 0, emit: rand(0, 1), glow });
  scorchGround(V3(x, y, z), r * 1.5, { heat: 0.6, strength: 0.7 });
  return true;
}
// he sweeps the fire from side to side over the ground, low, his whole body swinging with it (-1..1; its pose: anim/gadgetpose.js 'scorch')
export const scorchSweep = (A) => player.sweep = Math.sin(G.gt * A.ground.swing);
// the stream pouring this frame: a patch under where it reaches, walked up and down its length
export function layFire(A, aim, range, dt){
  if ((layT -= dt) > 0) return;
  const D = A.ground; layT = D.gap;
  k = (k + 0.37) % 1;
  const f = aim.dir, flat = Math.hypot(f.x, f.z) || 1, pp = playerPos();
  // (aimed at the floor it burns where it meets it, else along the front half of its reach)
  const meets = f.y < -0.05 ? clamp(1.4 / -f.y * flat, 1.6, range) : range;
  const d = Math.max(1.6, meets * (0.45 + 0.55 * k)), side = (player.sweep || 0) * D.wide + rand(-0.35, 0.35);   // (it goes where his arm is swinging: scorchSweep)
  const x = pp.x + f.x / flat * d + f.z / flat * side, z = pp.z + f.z / flat * d - f.x / flat * side, y = groundAt(x, z, pp.y + 1);
  if (pp.y - y > 6) return;   // (from high up it never gets there)
  if (!groundFire(x, z, D.r, D.time, true, D.dps, y)) return;
  if (hooks.strike) hooks.strike({ k: 'fire', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: Math.round(y * 100) / 100, r: D.r, t: D.time });
  const mine = fires.filter(q => q.mine);
  if (mine.length > D.most) mine[0].life = Math.min(mine[0].life, mine[0].t + 0.3);
}
const TICK = 0.25;
export function updateGroundFire(dt){
  if (!fires.length) return;
  const rate = Math.min(15, 130 / fires.length);
  for (let i = fires.length - 1; i >= 0; i--){
    const f = fires[i]; f.t += dt;
    if (f.t >= f.life){ scene.remove(f.glow); f.glow.material.dispose(); fires.splice(i, 1); continue; }
    const on = clamp(f.t / 0.2, 0, 1) * clamp((f.life - f.t) / 0.7, 0, 1);
    f.glow.material.opacity = on * (0.3 + 0.08 * Math.sin(G.gt * 13 + i));
    for (f.emit += dt * rate * on; f.emit >= 1; f.emit--){
      const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * f.r * 0.85;
      puff(V3(f.x + Math.cos(a) * q, f.y + 0.15, f.z + Math.sin(a) * q), RAMP[0][1], rand(0.55, 1), rand(0.32, 0.5), V3(rand(-0.3, 0.3), rand(1.6, 3.4), rand(-0.3, 0.3)), { ramp: RAMP, grow0: 0.4, shade: 0.3, inkW: 0.12 });
    }
  }
  burnThose(dt);
}
// whoever stands in it burns, once a tick however many patches they are in
let tick = 0;
function burnThose(dt){
  if ((tick += dt) < TICK) return;
  const t = tick; tick = 0;
  const mine = fires.filter(f => f.mine); if (!mine.length) return;
  const mul = player.up.flameDmg || 1;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    const g = e.group.position, r = bodyRadius(e) * 0.6;
    const f = mine.find(q => Math.abs(g.y - q.y) < 1.1 && Math.hypot(g.x - q.x, g.z - q.z) < q.r + r);
    if (!f) continue;
    const fresh = !(e.groundT > G.gt - 1.5); e.groundT = G.gt;
    damageEnemy(e, f.dps * mul * t, null, 0, false, true);
    if (!e.dead && !(e.fireMine && e.fireT > G.gt + MANDO.flame.burn - 0.5)) setAlight(e, MANDO.flame.burn, fresh ? MANDO.flame.panic : 0);
    if (fresh) tutEvent('groundFire', { foe: e });
  }
  const B = shared.boss;
  if (B && B.hp > 0){ const g = B.group.position, f = mine.find(q => Math.hypot(g.x - q.x, g.z - q.z) < q.r + 1 && Math.abs(g.y - q.y) < 1.5); if (f) damageBoss(f.dps * mul * t, true); }
}
export function resetTeachings(){
  for (const f of fires){ scene.remove(f.glow); f.glow.material.dispose(); } fires.length = 0; layT = 0;
  player.sweep = null; player.boots = null;
}
export const groundFires = () => fires;   // (tests)

/* ---------------- BOOTS FIRST ---------------- */
// the line has bitten and he goes: knees up, laid back on it (the legs: player/anim/boots.js)
export function bootsFly(){
  player.boots = { t: 0, near: false, hit: -1 }; gadgetPose('fly');
  const p = playerPos(); dustRing(V3(p.x, p.y, p.z), 1.3); sfx(240, 0.3, 'sawtooth', 0.05, 620);
}
// the line has brought him to them: both boots, and off the top of them
export function bootsLand(e, A){
  const K = A.kick, pp = playerPos(), g = e.group.position, d = V3(g.x - pp.x, 0, g.z - pp.z);
  if (d.lengthSq() < 0.01) d.set(Math.sin(G.yaw), 0, Math.cos(G.yaw)); d.normalize();
  const at = e === shared.boss ? V3(g.x, g.y + 1.5, g.z) : chestPos(e, V3()), dmg = K.dmg * (player.up.dmg || 1);
  if (e === shared.boss) damageBoss(dmg * K.boss);
  else {
    damageEnemy(e, dmg, d, K.knock); flinchEnemy(e, d, 1.2);
    if (!e.dead && !e.hyper && e.state !== 'knockdown' && e.state !== 'ragdoll' && !e.champion && !e.fin && !e.ff){ e.state = 'stagger'; e.st = K.reel; e.stumble = 0.3; }
  }
  inkSprite({ pos: at, shape: 'star', points: 8, sharp: 0.18, color: 0xbfe8ff, size: [0.7, 2.3], life: 0.16, steps: 2, coreW: 0.45 });
  sparks(at, 0xffd9a0, 10, 14, { dir: d, cone: 0.6, life: 0.25 });
  spawnGroundShock(V3(g.x, g.y + 0.1, g.z), 0x9fd6ff, 2.6, 0.28, 0.7); dustRing(V3(g.x, g.y, g.z), 1.8);
  floater(V3(g.x, g.y + 2.4, g.z), 'BOOTS FIRST', '#9fd6ff', 'key');
  S.heavy(); sfx(120, 0.16, 'square', 0.09, 55);
  G.hitstop = Math.max(G.hitstop, 0.09); G.shake = Math.max(G.shake, 0.5);
  // kicked off them: up and a step back, free to look for the next one
  player.vel.set(-d.x * 4, 0, -d.z * 4); player.moveVel.multiplyScalar(0.2); player.vy = K.lift;
  player.boots = { ...(player.boots || { t: 0 }), hit: 0 }; gadgetPose('stomp');
  tutEvent('bootsFirst', { foe: e, type: e.type });
}

/* ---------------- THE WATCH ---------------- */
let watchT = 0;
export const watching = () => birds.some(b => b.watch);
export function standWatch(bd, i, n, A){ bd.watch = { a: i / n * Math.PI * 2, until: G.gt + A.watch.time + i * 0.05 }; bd.tgt = null; bd.life = 99; }
// where the birds on watch are this frame, and who they go for: true when `bd` is still on its round
export function flyWatch(bd, dt, A){
  const w = bd.watch; if (!w) return false;
  const W = A.watch, pp = playerPos(), m = bd.mesh.position;
  if (G.gt > w.until){ bd.watch = null; bd.life = 0; bd.fizz = true; return false; }   // (its little motor is spent)
  w.a += W.turn * dt;
  const y = pp.y + 1.55 + Math.sin(w.a * 3) * 0.18, k = Math.min(1, dt * 9);
  m.x += (pp.x + Math.sin(w.a) * W.r - m.x) * k; m.y += (y - m.y) * k; m.z += (pp.z + Math.cos(w.a) * W.r - m.z) * k;
  bd.trailT = (bd.trailT || 0) - dt;
  if (bd.trailT <= 0){ bd.trailT = 0.05; inkSprite({ pos: m, shape: 'disc', color: 0x9fd6ff, size: [0.3, 0.06], life: 0.3, steps: 3, coreW: 0.5, inkW: 0.2 }); }
  return true;
}
// one at a time, a bird leaves its round for whoever has come close (nearest first, one bird a foe until it lands)
export function setWatch(dt, A){
  if ((watchT -= dt) > 0) return;
  const W = A.watch, pp = playerPos(), from = V3(pp.x, pp.y + 1.55, pp.z);
  let best = null, bd = W.see;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || birds.some(b => !b.watch && b.tgt === e)) continue;
    const d = distToBody(e, from); if (d < bd && clearShot(from, chestPos(e, V3()))){ bd = d; best = e; }
  }
  if (!best && shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(pp) < W.see + 1 && !birds.some(b => !b.watch && b.tgt === shared.boss)) best = shared.boss;
  if (!best){ watchT = 0.08; return; }
  const c = best.group.position, b = birds.filter(q => q.watch).sort((p, q) => p.mesh.position.distanceToSquared(c) - q.mesh.position.distanceToSquared(c))[0];
  if (!b) return;
  b.watch = null; b.tgt = best; b.life = 1.6; b.armed = 0; b.guard = true;
  b.vel.set(c.x - b.mesh.position.x, 0.4, c.z - b.mesh.position.z).normalize().multiplyScalar(A.speed * 0.7);
  watchT = W.gap;
  sfx(rand(1900, 2300), 0.1, 'sine', 0.045, 900);
}
