// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE BARRIER AT WORK (numbers: data/force-foes.js barrier, data/config.js). While it is up, every enemy bolt that
   comes near stops dead and hangs trembling in the air (enemies/bolts.js hands each one over). V again, or the end of it,
   throws them all back: into the foe under the crosshair until he has had enough, then the next nearest to the aim.
   A blow that lands on it is mostly soaked and throws an ordinary foe off his stride (player/damage.js).
   A stopped bolt stays in `bolts` with `held` on it. It counts as friendly from the moment it stops.
   Tarn Odo's way (data/teachings.js breath) stops the foes round him as well: teachings/jedi.js. */

import { G, shared, player, enemies, bolts } from '../../state.js';
import { V3, clamp, rand } from '../../utils.js';
import { abil } from '../../data/mastery.js';
import { FORCE_FOES } from '../../data/force-foes.js';
import { stance, playerPos } from '../helpers.js';
import { heroAim } from '../aim.js';
import { chestPos } from '../../enemies/bodyshape.js';
import { cdMul } from '../../data/stances.js';
import { castFrom, castHands, palmPoints } from '../../fx/palms.js';
import { makeWardFx, updateWardFx, wardDrop, wardStop, WARD_BLUE } from '../../fx/ward-fx.js';
import { sparks, inkSprite } from '../../fx/ink.js';
import { grandOf, lookLevel } from '../../data/force-grand.js';
import { grandPush } from '../../fx/force-grand.js';
import { spawnPushWave } from '../../fx/vfx.js';
import { floater } from '../../fx/floaters.js';
import { S } from '../../audio/sfx.js';
import { hooks } from '../../net/run.js';
import { duelHooks } from '../../game/duel-hooks.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { pushGrenades } from '../../enemies/grenades.js';
import { barrierShove, castGesture } from './force.js';

const B = FORCE_FOES.barrier, UP = V3(0, 1, 0);
export const heldBolts = () => bolts.filter(b => b.held);
let fx = null;
export const ensureWardFx = () => fx || (fx = makeWardFx());

/* a bolt stops in the air. True if it did; false once he has as many as he can hold (that one just dies on it) */
export function holdBolt(b){
  const pp = playerPos(), p = b.mesh.position, held = heldBolts();
  wardStop(p, b.dir); S.boltHold(p);
  if (held.length >= B.most) return false;
  const off = V3(p.x - pp.x, p.y - pp.y, p.z - pp.z), r = Math.hypot(off.x, off.z) || 1, to = clamp(r - B.give, B.near, B.reach);
  off.x *= to / r; off.z *= to / r;
  // (a volley down one line: each finds its own bit of air)
  for (let i = 0; i < 6 && held.some(o => o.held.off.distanceTo(off) < 0.4); i++){ const s = rand(-0.7, 0.7); off.x += -b.dir.z * s; off.z += b.dir.x * s; off.y = clamp(off.y + rand(-0.4, 0.4), 0.5, 2.5); }
  b.held = { off, at: p.clone(), t: 0, seed: rand(0, 9), hard: G.gt - (player.barrierAt ?? -9) < B.catch, scale: b.mesh.scale.clone() };
  b.friendly = true;
  return true;
}
// a stopped bolt's frame. False when there is nothing left holding it
export function stepHeld(b, dt){
  if (!(player.barrierT > 0) || player.downed) return false;
  const h = b.held, pp = playerPos(), n = G.gt, k = Math.min(1, (h.t += dt) / 0.12);
  h.at.lerp(V3(pp.x + h.off.x, pp.y + h.off.y, pp.z + h.off.z), 1 - Math.exp(-dt * 13));
  const q = 0.022 + 0.05 * (1 - k);
  b.mesh.position.set(h.at.x + Math.sin(n * 71 + h.seed) * q, h.at.y + Math.sin(n * 83 + h.seed * 2) * q, h.at.z + Math.sin(n * 77 + h.seed * 3) * q);
  // squashed as it stops, then straining to go on
  b.mesh.scale.copy(h.scale).multiplyScalar(1.2); b.mesh.scale.y *= 0.62 + 0.2 * k + Math.sin(n * 39 + h.seed) * 0.07;
  if (Math.random() < dt * 5){ sparks(b.mesh.position, b.mesh.material.color.getHex(), 2, 4, { life: 0.16, grav: 0, size: 0.28 }); S.boltHum(b.mesh.position); }
  return true;
}

// a thrown one stays on the foe it was thrown at (the shove it left with is moving him), and flies on straight once past him
const _to = V3();
export function steerSent(b){
  const e = b.to, X = e === shared.boss;
  if (e.dead || (X && e.hp <= 0)){ b.to = null; return; }
  if (X) _to.copy(e.group.position).setY(e.group.position.y + 1.8); else _to.copy(chestPos(e));
  if (_to.sub(b.mesh.position).dot(b.dir) <= 0){ b.to = null; return; }
  b.dir.copy(_to.normalize()); b.mesh.quaternion.setFromUnitVectors(UP, b.dir);
}
// who the bolts go to: whoever is under the crosshair first, then by how far off the aim they stand
function targets(aim){
  const pp = playerPos(), l = Math.hypot(aim.dir.x, aim.dir.z) || 1, out = [];
  const see = (o, at, hp) => {
    const x = at.x - pp.x, z = at.z - pp.z, d = Math.hypot(x, z) || 0.01, c = (x * aim.dir.x + z * aim.dir.z) / (d * l);
    if (o !== aim.target && (d > B.far || c < B.cone)) return;
    out.push({ o, at, hp, k: o === aim.target ? -1 : Math.acos(clamp(c, -1, 1)) * 12 + d * 0.3 });
  };
  for (const e of enemies) if (!e.dead && !e.converted && e.state !== 'spawn') see(e, chestPos(e).clone(), e.hp);
  const X = shared.boss; if (X && X.hp > 0) see(X, X.group.position.clone().setY(X.group.position.y + 1.8), X.hp);
  if (G.duel && duelHooks.bodies) for (const o of duelHooks.bodies()) see(o, V3(o.pos.x, o.pos.y + 1.3, o.pos.z), 1e6);
  return out.sort((a, b) => a.k - b.k);
}
/* LET GO: every stopped bolt thrown at once, and the shove that ends it. `early`: V pressed, not run out · `breath`: the end
   of a Held Breath, which has its own gesture and shoves nobody (the foes it held are left where they stand) */
export function sendBack(early, breath){
  const A = abil('barrier'), pp = playerPos(), held = heldBolts(), aim = heroAim(), foes = held.length ? targets(aim) : [];
  if (early) player.cds.barrier = Math.min(player.cds.barrier, A.cd * cdMul(stance(), 'barrier'));   // (the wait counts from when it drops)
  player.barrierT = 0;
  const point = aim.point;
  held.forEach((b, i) => {
    const h = b.held, dmg = h.hard ? Math.max(B.bolt, A.sendDmg) : A.sendDmg;
    const t = foes.find(f => f.hp > 0) || foes[i % (foes.length || 1)];
    if (t) t.hp -= dmg;
    b.held = null; b.mesh.scale.copy(h.scale); b.mesh.position.copy(h.at);
    b.dir.copy(t ? t.at : point).sub(h.at); if (b.dir.lengthSq() < 0.01) b.dir.copy(aim.dir); b.dir.normalize();
    b.mesh.quaternion.setFromUnitVectors(UP, b.dir);
    b.friendly = b.deflected = b.sent = true; b.speed = B.speed; b.dmg = dmg; b.life = 3; b.to = t && t.o.group ? t.o : null; b.flinch = 0.9; b.pvpRes = 'deflected';
    b.mesh.material.color.setHex(0x6fd0ff);
    sparks(h.at, WARD_BLUE, 4, 14, { dir: b.dir, cone: 0.25, life: 0.2, grav: 0, stretch: 4, size: 0.4 });
    if (hooks.pbolt && !G.duel) hooks.pbolt(b, 0x6fd0ff, 1);   // co-op: the partner sees them go
  });
  const n = held.length, back = pushGrenades(pp, V3(aim.dir.x, 0, aim.dir.z).normalize(), B.reach + 3, B.cone);
  if (!breath) barrierShove(0.45, A.expireKnock);
  if (n){
    if (!breath && !(player.atkT > 0)) castGesture('sendback', 0.42);
    const hs = castHands(), col = WARD_BLUE;
    castFrom(hs, 0.04, pts => { for (const at of pts) inkSprite({ pos: at, shape: 'star', points: 8, sharp: 0.2, color: col, size: [0.2, 0.9 + n * 0.05], life: 0.14, steps: 2, coreW: 0.4 }); });
    spawnPushWave(null, aim.dir, col, 0.5, hs, player, grandOf(lookLevel()));
    if (!breath) grandPush(pp, aim.dir, col, 7, 0.5, lookLevel());
    G.shake = Math.max(G.shake, Math.min(0.7, 0.25 + n * 0.05)); G.hitstop = Math.max(G.hitstop, 0.05);
    S.sendBack(n);
    if (hooks.power) hooks.power('sendback', col, 3);
    if (n >= 3) floater(pp, 'RETURNED', '#bfe8ff');
    tutEvent('sentBack', { n });
  } else if (back) floater(pp, 'RETURNED', '#7fd4ff');
  if (fx) wardDrop(fx, n ? aim.dir : null);
}
// a blow has landed on it (player/damage.js): the air dents there, and an ordinary foe is thrown off his stride
export function wardStruck(from){
  const pp = playerPos(), d = V3(from.x - pp.x, 0, from.z - pp.z); if (d.lengthSq() < 1e-4) return;
  d.normalize(); const at = V3(pp.x + d.x * 0.95, pp.y + 1.4, pp.z + d.z * 0.95);
  wardStop(at, d.negate()); S.boltHold(at);
}
const _dir = V3();
export function updateWard(dt, color, wide = 1){
  const up = player.barrierT > 0;
  if (!up && !(fx && fx.mesh.visible)) return;
  _dir.set(Math.sin(player.faceYaw), Math.sin(player.aimPitch || 0), Math.cos(player.faceYaw)).normalize();
  if (up){ ensureWardFx().wide = wide; fx.grand = grandOf(lookLevel()); }
  updateWardFx(ensureWardFx(), dt, up, playerPos(), up ? palmPoints(castHands()) : [], _dir, color);
}
