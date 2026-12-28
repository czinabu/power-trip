// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CLONE ARC TROOPER's powers: what the run hands over or lets him choose (data/trooper-progression.js).
//   Q  RECON SCAN       marks every foe nearby: they take more damage from everyone, and show a tag
//   V  BUBBLE SHIELD    (fork I)  a dome where he stands that stops enemy bolts
//   F  ION GRENADE      (fork II) stuns and drops shields      ·  F  BREACH CHARGE (fork II) a forward blast that launches
//   Z  ARTILLERY        (Commander) shells walk down round the crosshair
//   3  AT LAUNCHER      (Commando) the rifle's anti-armour module (fired by mando/weapons.js: fireLauncher)
//   X  GUNSHIP STRAFE   (the final power) a gunship lays a line of blasts from him toward the crosshair
// Tuning: data/trooper.js TROOPER (read through abil(), so mastery ranks apply). Every cast spends ability energy.

import { primeFoe } from './setups.js';
import { SETUPS } from '../../data/setups.js';
import * as THREE from 'three';
import { G, shared, enemies, player } from '../../state.js';
import { scene } from '../../engine/renderer.js';
import { V3, clamp, rand, TMP } from '../../utils.js';
import { sfx, S } from '../../audio/sfx.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { spawnGroundShock, spawnHitSpark } from '../../fx/vfx.js';
import { explosion, groundRing, sparks, inkSprite } from '../../fx/ink.js';
import { flashLight } from '../../fx/lights.js';
import { palmPoints } from '../../fx/palms.js';
import { fwd, playerPos, maxHp } from '../helpers.js';
import { TROOPER } from '../../data/trooper.js';
import { mandoAimPoint, mandoAimRay } from '../mando/weapons.js';
import { throwGrenade } from '../../enemies/grenades.js';
import { damageEnemy, flinchEnemy } from '../../enemies/damage.js';
import { guardImpact, isGuarding } from '../../enemies/duel.js';
import { breakShield, dangerZone } from '../../enemies/danger.js';
import { distToBody, bodyRadius, chestPos } from '../../enemies/bodyshape.js';
import { damageBoss } from '../../boss/boss.js';
import { abil } from '../../data/mastery.js';
import { trainAbility } from '../../game/upgrades.js';
import { strikeFx, resetStrikeFx } from '../../fx/strikes.js';
import { hooks } from '../../net/run.js';
import { marks } from '../gunner-flow.js';
import { gadgetPose } from '../anim/gadgetpose.js';
import { tutEvent } from '../../game/tutor-bus.js';

const aCost = (c) => c * (player.up.abilityCostMul || 1);
// ready to cast: owned, off cooldown, enough energy (says why not, once in a while)
function ready(key, cdKey, A){
  if (G.mode !== 'play' || !G.unlocked[key]) return false;
  if ((player.cds[cdKey] || 0) > 0) return false;
  if (player.force < aCost(A.cost)){
    if (G.gt - (player.lastWinded || -9) > 0.5){ player.lastWinded = G.gt; floater(playerPos(), 'NO ENERGY', '#ff9a66'); sfx(140, 0.06, 'square', 0.04, 90); }
    return false;
  }
  player.force -= aCost(A.cost); player.cds[cdKey] = A.cd;
  return true;
}
// the ground point under the crosshair, clamped to reach
function groundAim(reach, minRange = 0){
  const aim = mandoAimPoint(), ray = mandoAimRay(), o = ray.origin, d = ray.direction, pp = playerPos();
  let to;
  if (player.lockOn) to = V3(aim.x, 0, aim.z);
  else if (d.y < -1e-3) to = V3(o.x + d.x * -o.y / d.y, 0, o.z + d.z * -o.y / d.y);
  else to = V3(pp.x + d.x * 1e3, 0, pp.z + d.z * 1e3);
  const dx = to.x - pp.x, dz = to.z - pp.z, dist = Math.hypot(dx, dz) || 1;
  const k = clamp(dist, minRange, reach) / dist;
  return V3(pp.x + dx * k, 0, pp.z + dz * k);
}
// a strike's look and sound, here and on a co-op partner's screen (fx/strikes.js)
function show(d){ for (const k in d) if (typeof d[k] === 'number') d[k] = Math.round(d[k] * 1000) / 1000; strikeFx(d); if (hooks.strike) hooks.strike(d); }
// one blast: damage falling off to the rim, a knock away from the centre, the boss and barrels too
function blast(pos, R, dmg, knock, o = {}){
  const mul = player.up.dmg * (player.up.ordnance || 1);
  let n = 0;
  if (shared.blasted) shared.blasted(pos, R);   // (what isn't a foe, but breaks: boss/kharel-gate.js)
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    const d = distToBody(e, pos);
    if (d >= R) continue;
    n++;
    const kd = TMP.subVectors(e.group.position, pos).setY(0); if (kd.lengthSq() < 0.01) kd.set(rand(-1, 1), 0, rand(-1, 1));
    kd.normalize();
    const k = kd.clone();
    damageEnemy(e, dmg * (1 - d / R * 0.45) * mul, k, knock); flinchEnemy(e, k, 0.7);
    if (o.lift && !e.dead && !e.t.heavy && e.vel) e.vel.y = Math.max(e.vel.y, o.lift);
  }
  if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(pos) < R + 1) damageBoss(dmg * mul * 0.6);
  return n;
}

/* ---------- the keys (player/trooper/kit.js hands them over) ---------- */
export function trooperPowerKey(k, repeat){
  if (repeat || G.mode !== 'play') return;
  if (k === 'q') reconScan();
  if (k === 'v') bubbleShield();
  if (k === 'f' && blowCharge()) return;   // (a breach charge already down: F again sets it off)
  if (k === 'f'){ if (G.unlocked.ion) ionGrenade(); else if (G.unlocked.breach) breachCharge(); }
  if (k === 'z') artillery();
  if (k === 'x') strafingRun();
}

/* ---------- RECON SCAN (Q) ---------- */
const scanTags = [];
export function reconScan(){
  const A = abil('scan');
  if (!ready('scan', 'scan', A)) return;
  trainAbility('scan');
  const pp = playerPos(), until = G.gt + A.time * (player.up.scanTime || 1);   // (scanTime: the armory locker's SCAN RELAY pack)
  groundRing(V3(pp.x, 0.1, pp.z), 0x7fd0ff, A.range, 0.7, 0.8);
  spawnGroundShock(V3(pp.x, 0.1, pp.z), 0x7fd0ff, A.range, 0.6, 0.35);
  sfx(1400, 0.25, 'sine', 0.05, 500); sfx(700, 0.4, 'sine', 0.04, 1600);
  let n = 0;
  for (const e of enemies){
    if (e.dead || e.converted) continue;
    if (Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) > A.range) continue;
    primeFoe(e, 'scan', until - G.gt); e.scanMul = A.mark; n++;
    tagFoe(e, 1);
  }
  if (A.chain && n && killOrder(A, until - G.gt)) return;   // SGT. VANT's: and one of them named (data/teachings.js)
  floater(pp, n ? 'SCAN · ' + n + ' MARKED' : 'SCAN · ALL CLEAR', '#9fd4ff');
}
function tagFoe(e, size){
  if (!e.scanTag){
    const tag = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xff5a4a, toneMapped: false, depthTest: false, transparent: true }));
    tag.renderOrder = 998; scene.add(tag); e.scanTag = tag; scanTags.push(e);
  }
  e.scanTag.scale.setScalar(size);
}
/* KILL ORDER (data/teachings.js) — the scan marks them all as ever, and he names one: the foe nearest the crosshair, else the
   nearest marked. It takes `mark` more again from everyone. When it falls with the order still on it, the order goes to the
   next foe within `near` m, for `time` s more, up to `most` times */
let order = null, orderNo = 0;   // { e, until, n, id, mark, A, at }
const callable = (e) => !e.dead && !e.converted && e.state !== 'spawn' && !(e.boss && e.hp <= 0);
function putOrder(e, secs){
  secs = Math.max(secs, (e.scanT || 0) - G.gt);
  primeFoe(e, 'scan', secs, false, order.mark); e.scanMul = order.mark; tagFoe(e, 1.9);
  order.e = e; order.until = G.gt + secs; order.at = e.group.position.clone();
  const c = chestPos(e, V3());
  inkSprite({ pos: c, shape: 'ring', inner: 0.84, color: 0xff5a4a, size: [2.6, 0.9], life: 0.32, steps: 3, coreW: 0.3, inkW: 0.2 });
}
function killOrder(A, secs){
  const pp = playerPos(), hit = marks(A.range, 0.45, 1)[0];
  let e = hit && callable(hit.e) ? hit.e : null;
  if (!e) e = enemies.filter(o => callable(o) && o.scanT > G.gt).sort((a, b) => a.group.position.distanceTo(pp) - b.group.position.distanceTo(pp))[0];
  if (!e) return false;
  const was = order && order.e;
  if (was && was !== e && !was.dead && was.scanT > G.gt){ primeFoe(was, 'scan', was.scanT - G.gt, false, A.mark); was.scanMul = A.mark; tagFoe(was, 1); }   // (one name at a time: the last is only marked now)
  order = { e: null, until: 0, n: 0, id: ++orderNo, mark: A.mark + A.chain.mark, A };
  putOrder(e, secs); gadgetPose('order');
  floater(pp, 'KILL ORDER', '#ff8a7a'); sfx(1400, 0.12, 'square', 0.045, 700); sfx(700, 0.18, 'square', 0.04, 1050);
  return true;
}
function updateOrder(){
  if (!order) return;
  const e = order.e, C = order.A.chain;
  if (!e.dead && e.group.parent){ order.at.copy(e.group.position); if (!(e.scanT > G.gt)) order = null; return; }
  if (G.gt > order.until || order.n >= C.most){ order = null; return; }
  let best = null, bd = C.near;
  for (const o of enemies){ if (o === e || !callable(o)) continue; const d = o.group.position.distanceTo(order.at); if (d < bd){ bd = d; best = o; } }
  order.n++; tutEvent('orderNext', { n: order.n, id: order.id });
  if (!best){ order = null; return; }
  const from = V3(order.at.x, order.at.y + 1.4, order.at.z), to = chestPos(best, V3());
  sparks(from, 0xff7a6a, 7, from.distanceTo(to) * 5, { dir: to.clone().sub(from).normalize(), cone: 0.02, life: 0.2, grav: 0, stretch: 9, size: 0.5 });
  putOrder(best, Math.max(order.until - G.gt, C.time));
  floater(V3(best.group.position.x, best.group.position.y + 2.7, best.group.position.z), 'NEXT', '#ff8a7a', 'key'); sfx(1050, 0.09, 'square', 0.045, 1500);
}
function updateScan(){
  updateOrder();
  for (let i = scanTags.length - 1; i >= 0; i--){
    const e = scanTags[i];
    if (e.dead || !(e.scanT > G.gt) || !e.group.parent){ scene.remove(e.scanTag); e.scanTag = null; scanTags.splice(i, 1); continue; }
    const p = e.group.position;
    e.scanTag.position.set(p.x, p.y + 2.5 * (e.t.scale || 1) + Math.sin(G.gt * 5) * 0.05, p.z);
    e.scanTag.rotation.y += 0.05;
  }
}

/* ---------- BUBBLE SHIELD (V) — enemies/bolts.js asks domeStops() for every enemy bolt ---------- */
const domes = [];
export function bubbleShield(){
  const A = abil('bshield');
  if (!ready('bshield', 'bshield', A)) return;
  trainAbility('bshield');
  const pp = playerPos();
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.position.set(pp.x, 0, pp.z); m.scale.setScalar(0.01); scene.add(m);
  domes.push({ mesh: m, x: pp.x, y: A.walk ? pp.y : 0, z: pp.z, R: A.radius, t: 0, life: A.time, walk: !!A.walk, way: 0 });   // (walk: BRISK's goes with him, data/teachings.js)
  groundRing(V3(pp.x, 0.1, pp.z), 0x7fd0ff, A.radius, 0.4, 0.9);
  if (A.walk) gadgetPose('march');
  S.dash(); sfx(500, 0.3, 'sine', 0.06, 900);
  floater(pp, A.walk ? 'WALKING SHIELD' : 'BUBBLE SHIELD', '#9fd4ff');
}
export function domeStops(p){
  for (const d of domes) if (Math.hypot(p.x - d.x, p.z - d.z) < d.R && p.y < d.y + d.R + 0.3 + (d.walk ? 0.5 : 0)){ d.flash = 0.12; if (d.walk && d.way > 2) tutEvent('walkStop'); sparks(p, 0x9fd4ff, 4, 5, { life: 0.2 }); S.shieldHit(p); return true; }
  return false;
}
function updateDomes(dt){
  for (let i = domes.length - 1; i >= 0; i--){
    const d = domes[i]; d.t += dt;
    if (d.walk){ const p = playerPos(); player.march = d.life - d.t > 0.6; d.way += Math.hypot(p.x - d.x, p.z - d.z); d.x = p.x; d.y = p.y; d.z = p.z; d.mesh.position.set(p.x, p.y, p.z); }
    const grow = clamp(d.t / 0.25, 0, 1), fade = clamp((d.life - d.t) / 0.5, 0, 1);
    d.mesh.scale.setScalar(d.R * grow); if (d.walk) d.mesh.scale.y = (d.R + 0.5) * grow;
    d.flash = Math.max(0, (d.flash || 0) - dt);
    d.mesh.material.opacity = (0.14 + (d.flash > 0 ? 0.2 : 0) + Math.sin(G.gt * 6) * 0.02) * fade;
    if (d.t >= d.life){ scene.remove(d.mesh); domes.splice(i, 1); if (d.walk) player.march = false; }
  }
}

/* ---------- ION GRENADE (F) ---------- */
export function ionGrenade(){
  const A = abil('ion');
  if (!ready('ion', 'ion', A)) return;
  trainAbility('ion');
  player.aiming = 0.6;
  const from = palmPoints(['L'])[0], to = groundAim(A.reach, A.minRange);
  throwGrenade({ t: { blastR: A.radius, fuse: A.fuse, dmg: 0, foeDmg: 0, color: 0x7fd0ff, noFire: true, onBlast: (pos) => ionBurst(pos, A) } }, from, to, true);
  S.jump(); floater(playerPos(), 'ION OUT', '#9fd4ff');
}
function ionBurst(pos, A){
  show({ k: 'ion', x: pos.x, y: pos.y, z: pos.z, r: A.radius });
  for (const e of enemies){
    if (e.dead || e.converted) continue;
    if (distToBody(e, pos) > A.radius || e.state === 'spawn') continue;
    breakShield(e); primeFoe(e, 'ion', SETUPS.setOff.ion.time);   // set up: the bash or an ordered shot sets the charge off (setups.js)
    damageEnemy(e, A.dmg * player.up.dmg * (player.up.ordnance || 1), null, 0);   // (no way to it: a shove would take a brute out of the stun)
    if (e.dead || e.hyper || e.state === 'lock' || e.state === 'grasped') continue;
    const mech = e.t.fly || /^(b1|magna)$/.test(e.group.userData.model);   // (the body it wears: a Mandalorian with a staff is no droid)
    e.state = 'stagger'; e.st = A.stun * (mech ? 2 : 1) * (e.champion || e.fin ? A.champ : e.t.heavy ? A.heavy : 1); e.stumble = 0.2; e.flash = 0.2;
    if (e.aimLine) e.aimLine.visible = false;
    spawnHitSpark(V3(e.group.position.x, 1.5, e.group.position.z), 0x9fe8ff, 1);
  }
}

/* ---------- BREACH CHARGE (F) ---------- */
const charges = [];
export function breachCharge(){
  const A = abil('breach');
  if (!ready('breach', 'breach', A)) return;
  trainAbility('breach');
  const pp = playerPos(), f = fwd();
  const at = V3(pp.x + f.x * 1.2, 0.08, pp.z + f.z * 1.2);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.22), new THREE.MeshBasicMaterial({ color: 0x2a2c30 }));
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.6, 0.2), toneMapped: false }));
  led.position.y = 0.05; m.add(led);
  m.position.copy(at); m.rotation.y = Math.atan2(f.x, f.z); scene.add(m);
  charges.push({ mesh: m, led, f: f.clone(), t: A.fuse, life: A.life, A });
  sfx(900, 0.05, 'square', 0.04, 900);
  floater(pp, 'BREACH CHARGE', '#ffb46a');
}
// F with one down: it blows now (or the moment it is armed). True when there was one
function blowCharge(){
  if (!charges.length) return false;
  for (const c of charges) c.now = true;
  return true;
}
// is a foe on the trap: close, and on the side it blows to?
function tripped(c){
  const p = c.mesh.position, cosLim = Math.cos(c.A.arc);
  const on = (g, r) => { TMP.subVectors(g, p); TMP.y = 0; const d = TMP.length() - r; return d < c.A.trip && (d < 1 || TMP.normalize().dot(c.f) > cosLim); };
  return enemies.some(e => !e.dead && !e.converted && e.state !== 'spawn' && !e.t.fly && on(e.group.position, bodyRadius(e))) || !!(shared.boss && shared.boss.hp > 0 && on(shared.boss.group.position, 1));
}
function updateCharges(dt){
  for (let i = charges.length - 1; i >= 0; i--){
    const c = charges[i], wasT = c.t; c.t -= dt;
    c.led.visible = Math.sin(G.gt * (c.t > 0 ? 30 : 9)) > 0;
    if (c.t > 0) continue;
    if (wasT > 0) sfx(1500, 0.05, 'square', 0.035, 1500);   // armed
    c.life -= dt;
    if (!c.now && c.life > 0 && !tripped(c)) continue;
    const A = c.A, p = c.mesh.position, cosLim = Math.cos(A.arc);
    scene.remove(c.mesh); charges.splice(i, 1);
    show({ k: 'br', x: p.x, z: p.z, fx: c.f.x, fz: c.f.z, r: A.range, a: A.arc });
    const mul = player.up.dmg * (player.up.ordnance || 1);
    for (const e of enemies){
      if (e.dead || e.converted || e.state === 'spawn') continue;
      TMP.subVectors(e.group.position, p); TMP.y = 0;
      const d = TMP.length();
      if (d > A.range || (d > 1 && TMP.normalize().dot(c.f) < cosLim)) continue;
      const k = c.f.clone(), armoured = e.t.heavy || e.t.shield;
      breakShield(e);
      if (isGuarding(e)) guardImpact(e, A.guard);   // a duellist's guard takes it (enemies/duel.js)
      damageEnemy(e, A.dmg * (1 - d / A.range * 0.4) * (armoured ? A.armour : 1) * mul, k, A.knock); flinchEnemy(e, k, 0.9);
      if (!e.dead && !e.t.heavy && e.vel) e.vel.y = Math.max(e.vel.y, A.lift);
    }
    if (shared.boss && shared.boss.hp > 0){
      TMP.subVectors(shared.boss.group.position, p); TMP.y = 0;
      if (TMP.length() < A.range && TMP.normalize().dot(c.f) > cosLim) damageBoss(A.dmg * mul * 0.6);
    }
  }
}

/* ---------- ARTILLERY BARRAGE (Z, Commander) ---------- */
const strikes = [];   // { x, z, t, R, dmg, knock, mark }
const shots = (n) => strikes.slice(-n).map(s => [+s.x.toFixed(2), +s.z.toFixed(2), +s.t.toFixed(3)]);   // the ones just called in, for the picture
function markAt(x, z, R, color){
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.07, z); ring.scale.setScalar(R); ring.renderOrder = 4; scene.add(ring);
  return ring;
}
export function artillery(){
  const A = abil('artillery');
  if (!ready('artillery', 'artillery', A)) return;
  trainAbility('artillery');
  const c = groundAim(A.reach, 4);
  const late = A.one ? hammer(A, c) : 0;   // HAMMER's: a huge one first, and the barrage on whoever it threw (data/teachings.js)
  const mark = markAt(c.x, c.z, A.spread + A.clear, 0xff9a4a);
  dangerZone(c.x, c.z, A.spread + A.clear, A.delay + late + A.shells * A.gap);   // the foes run from it, and stay out (enemies/danger.js)
  for (let i = 0; i < A.shells; i++){
    const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * A.spread;
    strikes.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, t: A.delay + late + i * A.gap, R: A.radius, dmg: A.dmg, knock: A.knock,
                   mark: i === A.shells - 1 ? mark : null });
  }
  show({ k: 'art', r: A.radius, s: shots(A.shells) });
  sfx(300, 0.2, 'square', 0.05, 200); sfx(600, 0.15, 'square', 0.04, 600);
  floater(playerPos(), A.one ? 'HAMMERFALL' : 'ARTILLERY INBOUND', '#ffb46a');
}

/* HAMMERFALL — one huge shell ahead of the barrage, on the same spot: it throws them up, and the rest comes down on them.
   The ranks count for it too: heavier shells make it heavier, wider ones wider. Returns how much later the barrage starts */
function hammer(A, c){
  const O = A.one, B = TROOPER.artillery, R = O.radius * A.radius / B.radius;
  const mark = markAt(c.x, c.z, R, 0xffd08a);
  strikes.push({ x: c.x, z: c.z, t: A.delay, R, dmg: O.dmg * A.dmg / B.dmg, knock: O.knock, lift: O.lift, mark, one: true });
  show({ k: 'art', r: R, s: shots(1), big: 1 });
  gadgetPose('callin'); sfx(180, 0.3, 'square', 0.06, 120);
  return O.after;
}

/* ---------- GUNSHIP STRAFING RUN (X) ---------- */
export function strafingRun(){
  const A = abil('strafe');
  if (!ready('strafe', 'strafe', A)) return;
  trainAbility('strafe');
  const pp = playerPos(), to = groundAim(A.length, 8);
  const dx = to.x - pp.x, dz = to.z - pp.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  for (let i = 0; i < A.blasts; i++){
    const s = 4 + (A.length - 4) * i / Math.max(1, A.blasts - 1);
    strikes.push({ x: pp.x + ux * s + rand(-1, 1), z: pp.z + uz * s + rand(-1, 1), t: A.delay + i * A.gap, R: A.radius, dmg: A.dmg, knock: A.knock,
                   mark: null });
  }
  // (the ship flies ahead of where its guns are hitting, so he sees it over the line and not only its shadow)
  show({ k: 'gun', x: pp.x - ux * 13, z: pp.z - uz * 13, ux, uz, T: A.delay + A.blasts * A.gap + 1.6, len: A.length + 68, r: A.radius, s: shots(A.blasts) });
  floater(pp, 'GUNSHIP ON THE LINE', '#ffb46a');
}

function updateStrikes(dt){
  for (let i = strikes.length - 1; i >= 0; i--){
    const s = strikes[i]; s.t -= dt;
    if (s.t > 0) continue;
    strikes.splice(i, 1);
    const p = V3(s.x, 0, s.z);
    const n = blast(p, s.R, s.dmg, s.knock, s);
    if (s.one && n) tutEvent('hammerfall', { n });
    if (s.mark) scene.remove(s.mark);
  }
}

/* ---------- FIELD MEDIC: the squad and the hero knit slowly once clear of a hit ---------- */
function updateMedic(dt){
  if (!G.unlocked.medic) return;
  if (G.gt - (player.lastHurt || -9) > 3 && player.hp > 0) player.hp = Math.min(player.hp + TROOPER.medic.regen * dt, maxHp());
}

export function updateTrooperPowers(dt){
  updateScan(); updateDomes(dt); updateCharges(dt); updateStrikes(dt); updateMedic(dt);
}
export function resetTrooperPowers(){
  for (const d of domes) scene.remove(d.mesh); domes.length = 0; player.march = false;
  for (const c of charges) scene.remove(c.mesh); charges.length = 0;
  for (const s of strikes) if (s.mark) scene.remove(s.mark); strikes.length = 0;
  for (const e of scanTags) if (e.scanTag){ scene.remove(e.scanTag); e.scanTag = null; } scanTags.length = 0; order = null;
  resetStrikeFx();
}
