// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Mando gadgets: rockets, whistling birds, detonators, grapple, jet slam, boost dash, bacta stim (the E melee kit is in melee.js).

import * as THREE from 'three';
import { scene } from '../../engine/renderer.js';
import { hooks } from '../../net/run.js';
import { sfx, S } from '../../audio/sfx.js';
import { V3, rand, TMP, clamp } from '../../utils.js';
import { burst } from '../../fx/particles.js';
import { throwFx } from '../../fx/dash-fx.js';
import { DASH_LOOK } from '../../data/dash-look.js';
import { floater, screenFlash } from '../../fx/floaters.js';
import { shared, G, rockets, birds, detos, enemies, barrels, solids, keys, player, isMando } from '../../state.js';
import { MANDO } from '../../data/mando.js';
import { flashLight } from '../../fx/lights.js';
import { fwd, rightV, playerPos, maxHp } from '../helpers.js';
import { damageEnemy, flinchEnemy, staggerEnemy } from '../../enemies/damage.js';
import { blastMarks } from '../../enemies/scars.js';
import { damageBoss, bossStagger } from '../../boss/boss.js';
import { spawnGroundShock } from '../../fx/vfx.js';
import { collideSolids, sweepSolids, sweepT } from '../../world/collision.js';
import { lastAim } from '../aim.js';
import { gadgetPose } from '../anim/gadgetpose.js';
import { explosion, inkSprite, sparks, puff, motes, muzzleFlash, screenAngle, dustRing } from '../../fx/ink.js';
import { mandoAimPoint, mandoAimRay, aCost } from './weapons.js';
import { abil } from '../../data/mastery.js';
import { sweepHit, distToBody, chestPos, bodyRadius, bodyHeight } from '../../enemies/bodyshape.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { trainAbility } from '../../game/upgrades.js';
import { gauntletPoint, palmPoints, castFrom } from '../../fx/palms.js';
import { tagTarget, tagMul, isTagged, moveOf, armoured } from '../gun-moves.js';
import { spendJetCharge } from './mobility.js';
import { gunKick } from '../anim/gun-weight.js';
import { tryOpening, dragFire, shotOut, watchThrow } from './pairings.js';
import { addFlow, marks, clearShot } from '../gunner-flow.js';
import { standWatch, flyWatch, setWatch, bootsFly, bootsLand } from '../teachings/mando.js';

// BACTA STIM (G) — the Mando's mirror of Force Mend: a quick injector channel that restores the same big chunk of
// vitality (reuses the mendT channel + mendComplete). Steep Force + long cooldown; locked against HUNTER'S CREED.
export function bactaStim(){
  const A = abil('bacta');
  if (!G.unlocked.bacta || player.cds.bacta > 0 || player.mendT > 0 || player.force < aCost(A.cost) || G.mode !== 'play') return;
  if (player.hp >= maxHp()){ floater(playerPos(), 'UNHURT', '#7bffae'); return; }
  player.force -= aCost(A.cost); player.cds.bacta = A.cd; trainAbility('bacta');
  player.mendT = player.mendMax = A.channel;   // a FAST stim — quicker than the Jedi channel
  gadgetPose('stim');   // the injector off the belt and in under the pauldron
  const pp = playerPos();
  spawnGroundShock(pp.clone().setY(0.1), 0x6fffc0, 2.0, 0.5, 0.5);
  motes(V3(pp.x, pp.y + 0.3, pp.z), 0x9fffd0, 8, 0.45, { delay: 0.3 });
  S.dash(); sfx(300, 0.4, 'sine', 0.08, 880); sfx(520, 0.4, 'sine', 0.05, 1180);
  floater(V3(pp.x, 1.0, pp.z), 'BACTA STIM…', '#9fffd0');
}
export function mandoRocket(){
  const A = abil('rocket');
  if (!G.unlocked.rocket || player.flaming || player.cds.rocket > 0 || player.force < aCost(A.cost)) return;
  player.force -= aCost(A.cost); player.cds.rocket = A.cd; player.aiming = 0.6; trainAbility('rocket');
  gadgetPose('rocket');
  castFrom(['gauntlet'], MANDO.gadget.rocket.at, launchRocket);   // it leaves once the arm is out and braced
}
function launchRocket([origin]){   // the wrist rocket leaves the launcher on his left vambrace (fx/palms.js)
  if (G.mode !== 'play') return;
  const A = abil('rocket'), pp = playerPos();
  const f = fwd();
  const aim = mandoAimPoint();   // fly the rocket toward the crosshair (with the same slight magnetism)
  const dir = V3(aim.x - origin.x, aim.y - origin.y, aim.z - origin.z).normalize();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 4, 6),
    new THREE.MeshStandardMaterial({ color: 0xb8c2cc, metalness: 0.6, roughness: 0.4 }));
  m.position.copy(origin); m.quaternion.setFromUnitVectors(V3(0,1,0), dir);
  scene.add(m);
  const home = tagTarget(origin, A.speed * 3);   // TAG BURST: it homes onto a tagged foe (player/gun-moves.js)
  rockets.push({ mesh: m, dir: dir.clone(), speed: A.speed, life: 3, home });
  if (hooks.pbolt) hooks.pbolt({ mesh: m, dir, speed: A.speed, voice: 'rocket' }, 0xff8a2a, 2.4);
  if (home) floater(home.group.position.clone().setY(home.group.position.y + 2.9), 'LOCKED', '#ffb84a');   // co-op: the partner sees it fly
  // launch FEEL: muzzle smoke + flash, a back-kick of recoil, a screen punch
  muzzleFlash(origin, dir, 0xffb04a, 0.7);
  for (let n = 0; n < 3; n++) puff(origin.clone().addScaledVector(dir, 0.2 + n*0.3), 0x8a8580, 0.3 + n*0.08, 0.35, V3(rand(-1,1), rand(0.5,1.5), rand(-1,1)), { delay: n*0.03, op: 0.8 });
  player.vel.addScaledVector(f, -3.5);   // the launch shoves you back a touch
  player.recoil = 0.3;
  G.shake = Math.max(G.shake, 0.3);
  S.rocket(); sfx(70, 0.3, 'sawtooth', 0.08, 48);
  floater(pp, 'ROCKET', '#ffd24a');
}
function rocketExplode(pos, big, at){
  const A = at || (big ? abil('jetmissile') : abil('rocket'));   // `at`: a rocket fired with its own stats (the trooper's AT launcher)
  const dmgMul = player.up.dmg * (at ? (player.up.ordnance || 1) : (player.up.rocketDmg || 1)), radius = A.radius * (at ? 1 : (player.up.rocketR || 1));
  const scale = big ? 1.9 : 1;
  S.boom(pos, big ? 1.8 : 1.1);
  G.shake = Math.max(G.shake, big ? 1.7 : 1.0); G.hitstop = Math.max(G.hitstop, big ? 0.1 : 0.05);
  explosion(pos, radius, big);
  blastMarks(pos, radius);   // scorched plates, some torn off (enemies/scars.js)
  if (big) spawnGroundShock(pos.clone().setY(0.1), 0xff7a3a, radius + 9, 0.8, 0.3);
  burst(pos, 0x5a5a5a, 8*scale, 8, 9, 1.2);   // tumbling debris chunks
  flashLight(0xffa040, big ? 18 : 10, radius*2.8, pos, 0.34);
  if (big) screenFlash('radial-gradient(ellipse at center, rgba(255,150,70,.5), rgba(255,90,40,.15) 50%, transparent 70%)', 0.9, 0.4);
  if (shared.blasted) shared.blasted(pos, radius);   // (what isn't a foe, but breaks: boss/kharel-gate.js)
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    const d = distToBody(e, pos);   // the blast reaches the body, not just the feet
    if (d >= radius) continue;
    const kd = TMP.subVectors(e.group.position, pos).setY(0).normalize().clone();
    if (!at) tryOpening(e, big ? 'missile' : 'rocket');   // a boss's wind-up blown apart (pairings.js)
    const mine = !at && !big;   // the wrist rocket's job: a jet trooper's pack goes up, whatever the rocket's rank
    damageEnemy(e, A.dmg * (1 - d/radius*0.4) * dmgMul * (at ? (armoured(e) && at.role ? at.role.armour : 1) : tagMul(e)), kd, mine && e.t.blastKnock ? Math.max(A.knock, e.t.blastKnock) : A.knock);
    flinchEnemy(e, kd, big ? 0.9 : 0.6);
    if (!mine) continue;
    tutEvent('rocketHit', e);
    if (e.dead) continue;
    if (e.t.heavy && !e.fin && !e.finId && !e.champion && !e.warbringer){   // ...and a brute is rocked out of what it was doing
      const again = G.gt - (e.rocketAt ?? -99) < A.again; e.rocketAt = G.gt;
      if (e.state !== 'knockdown'){ staggerEnemy(e, kd.x, kd.z); e.st = again ? 0.6 : A.heavy; }
    } else watchThrow(e, kd);   // into a wall? (WALL SLAM)
  }
  if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(pos) < radius + 1){
    damageBoss(A.dmg * dmgMul);
    // a well-placed rocket during his wind-up BLOWS THE SWING APART — the Mando's opening (like a parry)
    if (shared.boss.hp > 0 && (shared.boss.state === 'windup' || shared.boss.state === 'lightning' || shared.boss.state === 'chase')) bossStagger();
  }
  for (const b of barrels){ if (b.mesh.position.distanceTo(pos) < radius && b.fuse < 0) b.fuse = 0.15; }
}
// the ARC trooper's AT launcher (key 3, the Commando's): a heavy rocket off the rifle, its stats on the weapon
export function launchAtRocket(origin, dir, W){
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 6), new THREE.MeshStandardMaterial({ color: 0x9aa6a0, metalness: 0.5, roughness: 0.5 }));
  m.position.copy(origin); m.quaternion.setFromUnitVectors(V3(0,1,0), dir);
  scene.add(m);
  rockets.push({ mesh: m, dir: dir.clone(), speed: W.speed, life: 3, at: W });
  if (hooks.pbolt) hooks.pbolt({ mesh: m, dir, speed: W.speed, voice: 'launcher' }, 0xff8a2a, 2.6);
  muzzleFlash(origin, dir, 0xffb04a, 1.1);
  for (let n = 0; n < 3; n++) puff(origin.clone().addScaledVector(dir, -0.4 - n*0.3), 0x8a8580, 0.45, 0.4, V3(rand(-1,1), rand(0.5,1.5), rand(-1,1)), { delay: n*0.03, op: 0.8 });
  player.recoil = 0.5; player.recoilKick = 0.5; gunKick(); G.shake = Math.max(G.shake, 0.4);
  S.gun('launcher');
}
/* ===== JETPACK MISSILE (Z) — Boba Fett back-launcher: a slow heavy missile with a HUGE blast ===== */
export function mandoJetMissile(){
  const A = abil('jetmissile');
  if (!G.unlocked.jetmissile || player.cds.missile > 0 || player.force < aCost(A.cost)) return;
  player.force -= aCost(A.cost); player.cds.missile = A.cd; player.aiming = 0.8; trainAbility('jetmissile');
  player.missileT = MANDO.missileLean.time;   // he leans in over the launch (player/animation.js)
  const pp = playerPos(), f = fwd();
  const origin = V3();
  if (player.jetMissileMesh && player.jetMissileMesh.visible) player.jetMissileMesh.getWorldPosition(origin);   // launch from the pack-mounted missile
  else origin.set(pp.x - f.x*0.3, pp.y + 1.9, pp.z - f.z*0.3);
  const aim = mandoAimPoint();
  const dir = V3(aim.x - origin.x, aim.y - origin.y, aim.z - origin.z).normalize();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 5, 8),
    new THREE.MeshStandardMaterial({ color: 0xcdd6e0, metalness: 0.6, roughness: 0.4 }));
  m.position.copy(origin); m.quaternion.setFromUnitVectors(V3(0,1,0), dir);
  scene.add(m);
  rockets.push({ mesh: m, dir: dir.clone(), speed: A.speed, life: 3.4, big: true });
  if (hooks.pbolt) hooks.pbolt({ mesh: m, dir, speed: A.speed, voice: 'rocket' }, 0xff8a2a, 3.4);
  muzzleFlash(origin, dir, 0xffb04a, 1.6);
  for (let n = 0; n < 4; n++) puff(origin.clone().addScaledVector(dir, 0.6 + n*0.4), 0x8a8580, 0.6, 0.4, V3(rand(-1.5,1.5), rand(0.5,2), rand(-1.5,1.5)), { delay: n*0.03, op: 0.8 });
  player.vel.addScaledVector(f, -5);   // a serious kick
  player.recoil = 0.45; G.shake = Math.max(G.shake, 0.5);
  S.rocket(); S.jetIgnite(); sfx(56, 0.4, 'sawtooth', 0.1, 40);
  floater(pp, 'JETPACK MISSILE', '#ff9a4a');
}
export function updateRockets(dt){
  for (let i = rockets.length-1; i >= 0; i--){
    const rk = rockets[i]; rk.life -= dt;
    rk.prev = (rk.prev || new THREE.Vector3()).copy(rk.mesh.position);
    if (rk.home && isTagged(rk.home)){   // a tagged foe draws it in (TAG BURST)
      const tp = chestPos(rk.home);
      TMP.set(tp.x - rk.mesh.position.x, tp.y - rk.mesh.position.y, tp.z - rk.mesh.position.z).normalize();
      rk.dir.lerp(TMP, Math.min(1, dt * moveOf('carbine').turn)).normalize();
      rk.mesh.quaternion.setFromUnitVectors(V3(0,1,0), rk.dir);
    }
    rk.mesh.position.addScaledVector(rk.dir, rk.speed * dt);
    // a hot exhaust trail — a flickering cel flame at the nozzle and a rope of ink-rimmed smoke left hanging
    rk.trailT = (rk.trailT || 0) - dt;
    if (rk.trailT <= 0){
      rk.trailT = 0.022;
      const tail = rk.mesh.position.clone().addScaledVector(rk.dir, rk.big ? -0.45 : -0.28);
      inkSprite({ pos: tail, shape: 'star', points: 2, sharp: 0.2, color: 0xffa13a, size: [rk.big ? 0.95 : 0.7, 0.3], life: 0.07, steps: 2,
                  rot: screenAngle(rk.dir), coreW: 0.45 });
      puff(tail, 0x9a948c, rk.big ? 0.6 : 0.42, rand(0.4, 0.6), V3(rand(-0.4,0.4), rand(0.3,0.9), rand(-0.4,0.4)), { grow0: 0.6, shade: 0.32, op: 0.85 });
    }
    const p = rk.mesh.position;
    let hit = rk.life <= 0 || p.y <= 0.2;
    // contact fuse: it goes off the moment its path touches a body (swept, so a fast rocket can't pass through one)
    if (!hit) for (const e of enemies){ if (e.dead || e.converted) continue; const h = sweepHit(e, rk.prev || p, p, rk.big ? 0.45 : 0.3); if (h){ p.lerpVectors(rk.prev || p, p, h.t); hit = true; break; } }
    if (!hit && shared.boss && shared.boss.hp > 0 && p.distanceTo(shared.boss.group.position.clone().setY(p.y)) < (rk.big ? 2.4 : 1.8) && p.y < shared.boss.group.position.y + 4.2) hit = true;   // (a rocket aimed over his head flies on)
    if (hit){ rocketExplode(p.clone(), rk.big, rk.at); scene.remove(rk.mesh); rockets.splice(i,1); }
  }
}

/* ===== WHISTLING BIRDS — a swarm of homing micro-missiles (V) ===== */
export function whistlingBirds(){
  const A = abil('birds');
  if (!G.unlocked.birds || player.cds.birds > 0 || player.force < aCost(A.cost)) return;
  if (!A.watch && !birdMarks(A).length){ if (G.gt - player.lastWinded > 0.4){ player.lastWinded = G.gt; floater(playerPos(), 'NO MARK', '#ff9a66'); sfx(160, 0.08, 'square', 0.03, 120); } return; }
  player.force -= aCost(A.cost); player.cds.birds = A.cd; player.aiming = 0.6; trainAbility('birds');
  gadgetPose('birds');
  sfx(1400, 0.16, 'sine', 0.025, 2300);   // the tubes charge as the wrist comes level
  castFrom(['gauntlet'], MANDO.gadget.birds.at, launchBirds);   // a still beat, then the flock leaves
}
function launchBirds([gp]){
  if (G.mode !== 'play') return;
  const A = abil('birds'), pp = playerPos();
  // the marked foes, a bird each in turn: they pile onto one only if it's the only one marked
  // BRAKKA's (data/teachings.js): V still held, or nobody marked, and they stay and circle him. A tap sends them hunting as ever
  const all = birdMarks(A), watch = !!A.watch && (!!keys['v'] || !all.length), foes = watch ? [] : all;
  if (watch) gadgetPose('watch');
  for (const e of foes){ const c = chestPos(e); inkSprite({ pos: V3(c.x, c.y, c.z), shape: 'ring', inner: 0.86, color: 0xbfe8ff, size: [1.5, 0.7], life: 0.3, steps: 3, coreW: 0.3, inkW: 0.2 }); }
  // the swarm leaves the launcher on his left vambrace (fx/palms.js) in a fan, then each bird finds its mark
  for (let i = 0; i < A.count; i++){
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: 0xbfe8ff }));
    m.position.set(gp.x + rand(-0.05,0.05), gp.y + rand(0,0.05), gp.z + rand(-0.05,0.05));
    scene.add(m);
    const a = Math.random()*Math.PI*2;
    birds.push({ mesh: m, vel: V3(Math.cos(a)*7, rand(7,11), Math.sin(a)*7), life: 2.6, armed: 0.28, tgt: foes.length ? foes[i % foes.length] : null });
    if (watch) standWatch(birds[birds.length - 1], i, A.count, A);
  }
  inkSprite({ pos: gp, shape: 'star', points: 6, sharp: 0.2, color: 0xbfe8ff, size: [0.15, 0.5], life: 0.1, steps: 2, coreW: 0.45 });
  S.zap(); sfx(2200, 0.18, 'sine', 0.05, 1400); sfx(1700, 0.22, 'sine', 0.04, 900);
  floater(pp, watch ? 'THE WATCH' : 'WHISTLING BIRDS', '#bfe8ff');
}
/* THE MARKS — sweep the reticle over foes in clear sight and the birds will know them for a few seconds (data/mando.js
   birds: sweep, keep, range); the pips on the slot count them (ui/hud.js). Nothing swept: whoever is nearest the reticle. */
let paintT = 0;
export function paintBirds(dt){
  if (!isMando() || !G.unlocked.birds || player.cds.birds > 0.5 || G.mode !== 'play' || (paintT -= dt) > 0) return;
  paintT = 0.05;
  const A = abil('birds');
  for (const { e } of marks(A.range, A.sweep, A.count)) e.birdT = G.gt;
}
const seen = (e) => { const p = playerPos(); return clearShot(V3(p.x, p.y + 1.6, p.z), chestPos(e, V3())); };
export function birdMarks(A = abil('birds')){
  const p = playerPos(), ok = e => !e.dead && !e.converted && e.state !== 'spawn' && e.group.position.distanceTo(p) < A.range;
  let l = enemies.filter(e => ok(e) && (G.gt - (e.birdT ?? -99) < A.keep || isTagged(e)) && seen(e));   // (TAG BURST marks too)
  if (!l.length) l = marks(A.range, A.loose, 1).map(m => m.e).filter(ok);
  l.sort((a, b) => (isTagged(b) - isTagged(a)) || a.group.position.distanceTo(p) - b.group.position.distanceTo(p));
  if (shared.boss && shared.boss.hp > 0) l.push(shared.boss);
  return l.slice(0, A.count);
}
export function updateBirds(dt){
  paintBirds(dt);
  const W = birds.length && abil('birds'); if (W && W.watch) setWatch(dt, W);
  for (let i = birds.length-1; i >= 0; i--){
    const bd = birds[i]; bd.life -= dt; bd.armed -= dt;
    if (bd.watch && W.watch && flyWatch(bd, dt, W)) continue;   // on its round (player/teachings/mando.js)
    if (bd.armed <= 0){
      // pick / keep a living target, steer toward it
      if (!bd.tgt || bd.tgt.dead || bd.tgt.converted){
        let best = null, bdd = 1e9;
        for (const e of enemies){ if (e.dead || e.converted || e.state === 'spawn') continue; const d = e.group.position.distanceTo(bd.mesh.position); if (d < bdd && d < 14 && clearShot(bd.mesh.position, chestPos(e, V3()))){ bdd = d; best = e; } }   // (its own mark fell: the next one it can see)
        if (!best && shared.boss && shared.boss.hp > 0) best = shared.boss;
        bd.tgt = best;
      }
      if (bd.tgt){
        const tp = bd.tgt === shared.boss ? bd.tgt.group.position.clone().setY(bd.tgt.group.position.y + 1.2) : chestPos(bd.tgt);
        TMP.set(tp.x - bd.mesh.position.x, tp.y - bd.mesh.position.y, tp.z - bd.mesh.position.z).normalize();
        bd.vel.lerp(TMP.multiplyScalar(abil('birds').speed), Math.min(1, dt*6));
      }
    }
    bd.prev = (bd.prev || new THREE.Vector3()).copy(bd.mesh.position);
    bd.mesh.position.addScaledVector(bd.vel, dt);
    // each bird whistles along on a thin cel contrail
    bd.trailT = (bd.trailT || 0) - dt;
    if (bd.trailT <= 0){ bd.trailT = 0.03;
      inkSprite({ pos: bd.mesh.position, shape: 'disc', color: 0x9fd6ff, size: [0.32, 0.08], life: 0.22, steps: 3, coreW: 0.5, inkW: 0.2 }); }
    // detonate on contact (or expiry)
    let hit = bd.life <= 0 || bd.mesh.position.y < 0.15;
    let victim = null;
    if (!hit) for (const e of enemies){ if (e.dead || e.converted) continue; const h = sweepHit(e, bd.prev, bd.mesh.position, 0.2); if (h){ bd.mesh.position.lerpVectors(bd.prev, bd.mesh.position, h.t); hit = true; victim = e; break; } }
    if (!hit && shared.boss && shared.boss.hp > 0 && bd.mesh.position.distanceTo(shared.boss.group.position.clone().setY(bd.mesh.position.y)) < 1.7){ hit = true; victim = shared.boss; }
    if (hit && bd.fizz){ sparks(bd.mesh.position, 0x9fd6ff, 3, 4, { life: 0.2 }); scene.remove(bd.mesh); birds.splice(i, 1); continue; }   // (spent on its round: no blast)
    if (hit){
      if (bd.guard && victim) tutEvent('birdWatch', { foe: victim });
      const A = abil('birds'), p = bd.mesh.position.clone();
      explosion(p, abil('birds').radius * 0.45, false);
      blastMarks(p, abil('birds').radius * 0.45);   // scorched plates, some torn off (enemies/scars.js)
      sfx(rand(1600,2200), 0.06, 'sine', 0.04, 700); S.boom(p, 0.25);
      const bdmg = A.dmg * player.up.dmg * (player.up.rocketDmg || 1) * (bd.guard && A.watch ? A.watch.hit : 1);
      for (const e of enemies){ if (e.dead || e.converted || e.state === 'spawn') continue; const d = distToBody(e, p); if (d < A.radius){ const kd = TMP.subVectors(e.group.position, p).setY(0).normalize().clone(); damageEnemy(e, bdmg * tagMul(e), kd, A.knock); flinchEnemy(e, kd, 0.3); } }
      if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(p) < A.radius) damageBoss(bdmg);
      scene.remove(bd.mesh); birds.splice(i,1);
    }
  }
}

/* ===== THERMAL DETONATOR — a sticky grenade that arms, then blows (V) ===== */
/* THERMAL DETONATOR — thrown where the reticle is: onto the foe it's over, else the spot on the floor it points at,
   held between minRange and range (aimed at the sky, it goes as far as it can). */
const DETO_G = 26;
function detoTarget(A, from, mark){
  const tg = tagTarget(from, A.range);   // TAG BURST: a tagged foe in range is where it lands (player/gun-moves.js)
  if (tg){ const c = chestPos(tg); return V3(c.x, Math.max(0.16, c.y - 0.6), c.z); }
  const aim = mandoAimPoint(), ray = mandoAimRay();
  // off everything at the release, but on a foe as he wound up: that foe is who it was meant for
  if (!player.lockOn && mark && mark.group && !mark.dead && from.distanceTo(chestPos(mark)) < A.range){ const c = chestPos(mark); return V3(c.x, Math.max(0.16, c.y - 0.6), c.z); }
  const o = ray.origin, d = ray.direction, floor = 0;   // (the floor it rests on: updateDetos)
  let to;
  if (player.lockOn) to = V3(aim.x, Math.max(floor + 0.16, aim.y - 0.6), aim.z);
  else if (d.y < -1e-3) to = V3(o.x + d.x * (floor - o.y) / d.y, floor + 0.16, o.z + d.z * (floor - o.y) / d.y);
  else to = V3(from.x + d.x * 1e3, floor + 0.16, from.z + d.z * 1e3);
  const dx = to.x - from.x, dz = to.z - from.z, dist = Math.hypot(dx, dz) || 1;
  const k = clamp(dist, A.minRange, A.range) / dist;
  if (k !== 1){ to.x = from.x + dx * k; to.z = from.z + dz * k; if (!player.lockOn) to.y = floor + 0.16; }
  return to;
}
export function thermalDetonator(){
  const A = abil('deto');
  if (!G.unlocked.deto || player.cds.deto > 0 || player.force < aCost(A.cost)) return;
  player.force -= aCost(A.cost); player.cds.deto = A.cd; player.aiming = 0.6; trainAbility('deto');
  // a real throw: it rides in his left hand through the wind-up and leaves it at the release (updateDetos); over the
  // arm, or under it to a spot close by
  const from = palmPoints(['L'])[0], to = detoTarget(A, from), mark = player.lockOn ? lastAim.target : null;
  const near = Math.hypot(to.x - from.x, to.z - from.z) < MANDO.gadget.deto.under;
  gadgetPose(near ? 'lob' : 'deto');
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.6, roughness: 0.4 }));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), new THREE.MeshBasicMaterial({ color: 0xff5a2a }));
  band.rotation.x = Math.PI/2; m.add(band);
  m.position.copy(from); m.scale.setScalar(0.6); scene.add(m);
  detos.push({ mesh: m, band, vel: V3(0, 0, 0), fuse: A.fuse, stuck: null, stuckOff: null, held: MANDO.gadget.deto.at, mark });
  sfx(900, 0.05, 'square', 0.03, 1300);   // the thumb arms it
  floater(playerPos(), 'DETONATOR', '#ff8a3a');
}
function throwDeto(g){
  const A = abil('deto'), from = palmPoints(['L'])[0], to = detoTarget(A, from, g.mark);   // where the reticle is as it leaves the hand
  // lobbed to land on it: a short flight up close, a longer arc far out (all inside the fuse)
  const dx = to.x - from.x, dz = to.z - from.z, dist = Math.hypot(dx, dz);
  const T = A.flight[0] + (A.flight[1] - A.flight[0]) * clamp((dist - A.minRange) / (A.range - A.minRange), 0, 1);
  g.vel.set(dx / T, (to.y - from.y + 0.5 * DETO_G * T * T) / T, dz / T);
  g.mesh.position.copy(from); g.prev = from.clone();
  S.jump(); sfx(300, 0.1, 'square', 0.04, 160);
}
export function updateDetos(dt){
  for (let i = detos.length-1; i >= 0; i--){
    const g = detos[i];
    if (g.held > 0){   // still in his hand
      g.held -= dt;
      g.mesh.position.copy(palmPoints(['L'])[0]);
      if (g.held > 0) continue;
      throwDeto(g);
    }
    if (g.mesh.scale.x < 1) g.mesh.scale.setScalar(Math.min(1, g.mesh.scale.x + dt * 3));
    g.fuse -= dt;
    if (!g.stuck && g.fuse > 0 && shotOut(g, dt)){ g.fuse = 0; g.air = true; }   // shot out of the air: early, and bigger (AIRBURST)
    if (g.stuck){
      // ride the enemy it stuck to
      if (g.stuck.dead) g.stuck = null;
      else g.mesh.position.copy(g.stuck.group.position).add(g.stuckOff);
    } else {
      g.vel.y -= DETO_G*dt;
      g.prev = (g.prev || new THREE.Vector3()).copy(g.mesh.position);
      g.mesh.position.addScaledVector(g.vel, dt);
      if (g.mesh.position.y <= 0.16){ g.mesh.position.y = 0.16; g.vel.set(0,0,0); }
      // stick to the first enemy it touches, where it touches
      for (const e of enemies){ if (e.dead || e.converted) continue; const h = sweepHit(e, g.prev, g.mesh.position, 0.15); if (h){ g.mesh.position.lerpVectors(g.prev, g.mesh.position, h.t); g.stuck = e; g.stuckOff = g.mesh.position.clone().sub(e.group.position); floater(e.group.position, 'STUCK!', '#ff8a3a'); break; } }
      collideSolids(g.mesh.position, 0.2, false);
    }
    // blink faster as the fuse runs out
    const blink = Math.sin(G.gt * (10 + (1.15 - g.fuse)*30)) > 0;
    g.band.material.color.setHex(blink ? 0xffd24a : 0xff3a1a);
    if (g.fuse <= 0){
      const A = abil('deto'), p = g.mesh.position.clone(), up = g.air ? MANDO.pairing.air : { dmg: 1, radius: 1 }, rad = A.radius * up.radius;
      S.boom(p, g.air ? 1.7 : 1.3); G.shake = Math.max(G.shake, 0.9); G.hitstop = Math.max(G.hitstop, 0.05);
      explosion(p, rad, !!g.air);
      blastMarks(p, rad);   // scorched plates, some torn off (enemies/scars.js)
      burst(p, 0x6a6a6a, 8, 8, 8, 1.1);
      flashLight(0xffa040, 9, rad*2.6, p, 0.3);
      const ddmg = A.dmg * up.dmg * player.up.dmg * (player.up.rocketDmg || 1);
      for (const e of enemies){ if (e.dead || e.converted || e.state === 'spawn') continue; const d = distToBody(e, p); if (d < rad){ const kd = TMP.subVectors(e.group.position, p).setY(0).normalize().clone(); tryOpening(e, 'deto'); damageEnemy(e, ddmg * (1 - d/rad*0.4) * tagMul(e), kd, A.knock); flinchEnemy(e, kd, 0.6); } }
      if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(p) < A.radius + 1){ damageBoss(ddmg); if (shared.boss.hp > 0 && (shared.boss.state === 'windup' || shared.boss.state === 'lightning' || shared.boss.state === 'chase')) bossStagger(); }
      for (const b of barrels){ if (b.mesh.position.distanceTo(p) < rad && b.fuse < 0) b.fuse = 0.15; }
      scene.remove(g.mesh); detos.splice(i,1);
    }
  }
}

/* ===== GRAPPLING HOOK — reel toward cover/big foes, or yank a light foe to you (C) ===== */
// WHAT THE HOOK BITES: the body the reticle is on, else the one whose edge is nearest it (inside `near`, in clear
// reach), else the solid under the reticle, at the spot it is hit. Returns { tgt, pt } or null.
const _gv = new THREE.Vector3();
function grappleTarget(A){
  const pp = playerPos(), aim = mandoAimPoint(), o = V3(pp.x, pp.y + 1.4, pp.z), on = lastAim.target;
  const open = (p, slack) => !sweepSolids(o.x, o.y, o.z, p.x, p.y, p.z) || sweepT * o.distanceTo(p) > o.distanceTo(p) - slack;
  const hookable = e => !e.dead && !e.converted && e.state !== 'spawn';
  if (on && on === shared.boss) return o.distanceTo(aim) < A.range ? { tgt: on, pt: on.group.position.clone().setY(on.group.position.y + 1.4) } : null;
  if (on && hookable(on) && o.distanceTo(chestPos(on)) - bodyRadius(on) < A.range && open(chestPos(on), 0.6)) return { tgt: on, pt: chestPos(on).clone() };
  const ro = lastAim.o, rd = lastAim.d;
  let best = null, off = A.near;
  for (const e of enemies){
    if (!hookable(e)) continue;
    const c = chestPos(e), gy = e.group.position.y;
    if (o.distanceTo(c) > A.range) continue;
    const along = (c.x - ro.x) * rd.x + (c.y - ro.y) * rd.y + (c.z - ro.z) * rd.z;
    if (along < 1) continue;
    _gv.copy(rd).multiplyScalar(along).add(ro);
    const y = clamp(_gv.y, gy + 0.2, gy + bodyHeight(e));   // anywhere up the body counts
    const a = Math.atan2(Math.max(0, Math.hypot(_gv.x - c.x, _gv.y - y, _gv.z - c.z) - bodyRadius(e)), along);
    if (a < off && open(c, 0.6)){ off = a; best = e; }
  }
  if (best) return { tgt: best, pt: chestPos(best).clone() };
  // a wall, a pillar or a crate: a line from his chest through the spot under the reticle, a little past it
  _gv.copy(aim).sub(o).normalize();
  const L = Math.min(A.range, o.distanceTo(aim) + 1), ex = o.x + _gv.x * L, ey = o.y + _gv.y * L, ez = o.z + _gv.z * L;
  for (const pad of [0, 0.5]) if (sweepSolids(o.x, o.y, o.z, ex, ey, ez, pad)){
    const t = sweepT * L;
    return t > 1.5 ? { tgt: null, pt: V3(o.x + _gv.x * t, o.y + _gv.y * t, o.z + _gv.z * t) } : null;
  }
  return null;
}
// too big to haul: these reel HIM in
const anchored = e => e === shared.boss || !!(e.t.heavy || e.t.boss || e.fin || e.finId || e.champion || e.warbringer || e.hyper);
export function grappleHook(){
  const A = abil('grapple');
  if (!G.unlocked.grapple || player.cds.grapple > 0 || player.force < aCost(A.cost) || player.grappleActive) return;
  const pp = playerPos(), hit = grappleTarget(A);
  if (!hit){ if (G.gt - player.lastWinded > 0.4){ player.lastWinded = G.gt; floater(pp, 'NO ANCHOR', '#ff9a66'); } return; }
  player.force -= aCost(A.cost); player.cds.grapple = A.cd; player.aiming = 0.6; trainAbility('grapple');
  const yank = !!hit.tgt && !anchored(hit.tgt);
  // light foes get yanked TO you; heavy/boss/cover reel YOU in
  // `wait`: the wrist's flick, then the line's flight, before anything is hauled
  player.grappleActive = { tgt: hit.tgt, tgtPt: hit.pt, yank, t: -(A.snap + hit.pt.distanceTo(pp) / A.line), snap: A.snap, fly: hit.pt.distanceTo(pp) / A.line, at: G.gt,
    choose: yank && !!A.kick, boots: !yank && !!A.kick && !!hit.tgt };   // SKYE's (data/teachings.js): X still held when it bites, and he goes to them. What can't be hauled always gets the boots
  gadgetPose(yank ? 'yank' : 'reel');
  sfx(900, 0.06, 'square', 0.05, 320);
  floater(pp, yank ? 'YANK!' : 'GRAPPLE', '#9fd6ff');
}

/* THE HAUL'S OPENING — a foe just hauled in is open to one strong follow-up: the next blow, shot or spear from close by
   lands with a bonus (data/mando.js grapple.bonus). The takedown (E) works on it too, since it is reeling. */
export function hauledBlow(e, dmg){
  const A = abil('grapple');
  if (!(e.hauledT > G.gt) || !(dmg > 0)) return dmg;
  const p = e.group.position, pp = playerPos();
  if (Math.hypot(p.x - pp.x, p.z - pp.z) > A.bonusReach) return dmg;
  e.hauledT = 0;
  floater(V3(p.x, p.y + 2.3, p.z), 'REELED IN', '#9fd6ff');
  inkSprite({ pos: chestPos(e).clone(), shape: 'star', points: 7, sharp: 0.18, color: 0xbfe8ff, size: [0.6, 1.5], life: 0.14, steps: 2, coreW: 0.4 });
  sfx(240, 0.12, 'square', 0.07, 90); G.hitstop = Math.max(G.hitstop, 0.06);
  return dmg + A.bonus * (player.up.dmg || 1);
}
function endHaul(G2, A){
  const e = G2.tgt;
  e.clinched = false;
  // hauled in again so soon it keeps its feet better: no bonus blow, a short reel (so the hook can't hold one foe for good)
  const again = G.gt - (e.hauledAt ?? -99) < A.again; e.hauledAt = G.gt;
  e.state = 'stagger'; e.st = again ? 0.45 : A.open; e.stumble = 0.2; e.hauledT = again ? 0 : G.gt + A.open + 0.25;
  player.grappleActive = null;
  if (!again) addFlow('catch');   // HUNTER'S EYE (player/gunner-flow.js)
}

export function updateGrapple(dt){
  const G2 = player.grappleActive;
  if (!shared._grappleLine){ const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); shared._grappleLine = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xbfe8ff })); shared._grappleLine.frustumCulled = false; scene.add(shared._grappleLine); }
  if (!G2){ shared._grappleLine.visible = false; return; }
  const was = G2.t; G2.t += dt;
  const A = abil('grapple'), pp = playerPos(), live = G2.tgt && !G2.tgt.dead;
  const anchor = live ? (G2.tgt === shared.boss ? G2.tgt.group.position.clone().setY(G2.tgt.group.position.y + 1.4) : chestPos(G2.tgt).clone()) : G2.tgtPt;
  // the cable, out of the launcher on his left wrist
  const line = shared._grappleLine, a = line.geometry.attributes.position, w = gauntletPoint();
  const out = G2.t >= 0 ? 1 : clamp(1 + G2.t / G2.fly, 0, 1);
  line.visible = out > 0;
  a.setXYZ(0, w.x, w.y, w.z); a.setXYZ(1, w.x + (anchor.x - w.x) * out, w.y + (anchor.y - w.y) * out, w.z + (anchor.z - w.z) * out); a.needsUpdate = true;
  if (G2.t < 0) return;
  if (G2.choose){
    if (keys['x'] && G.gt - G2.at < A.kick.hold){ G2.t = Math.min(was, -1e-4); return; }   // (a near one bites before a tap is over)
    G2.choose = false;
    if (keys['x']){ G2.yank = false; G2.boots = true; }
  }
  if (was < 0){   // it bites
    S.dash(); sfx(160, 0.12, 'sawtooth', 0.06, 70); sparks(anchor, 0xbfe8ff, 6, 8, { life: 0.18, size: 0.35 });
    G.shake = Math.max(G.shake, 0.12);
    if (G2.boots && live) bootsFly();
  }
  if (G2.yank){
    if (!live){ player.grappleActive = null; return; }
    // pull the foe toward the player; it can't swing on the way in. (A foe a co-op host owns is held the way the
    // clinch holds one, so the host moves the real foe too: net/foes.js sendCtl)
    const e = G2.tgt, g = e.group.position;
    TMP.set(pp.x - g.x, 0, pp.z - g.z); const d = TMP.length();
    if (d < 2.2 || G2.t > 0.6){ endHaul(G2, A); return; }
    if (e.net){ e.state = 'grasped'; e.clinched = true; } else { e.state = 'stagger'; e.st = 0.25; e.stumble = 0; }
    TMP.normalize(); g.addScaledVector(TMP, Math.min(d - 2, A.pullSpeed * 0.6 * dt));
    dragFire(e);   // burning, it lights whoever it passes (FIRE LINE)
    if (Math.random() < 0.5) burst(chestPos(e).clone(), 0x9fd6ff, 1, 3, 2, 0.5);
  } else {
    // reel the player toward the anchor
    TMP.set(anchor.x - pp.x, 0, anchor.z - pp.z); const d = TMP.length();
    if (G2.boots && live){
      if (player.boots) player.boots.near = d < 5;
      if (d < 2.4 && Math.abs(anchor.y - pp.y - 1.2) < 2.6){ player.grappleActive = null; bootsLand(G2.tgt, A); return; }
      if (anchor.y - pp.y > 2.2) player.vy = Math.max(player.vy, A.kick.up);   // (up at one in the air)
    }
    if (d < 2.2 || G2.t > (G2.boots ? 1.3 : 0.7)){ player.boots = null; player.grappleActive = null; player.vel.multiplyScalar(0.4); return; }
    TMP.normalize(); player.vel.addScaledVector(TMP, A.pullSpeed * dt * 4);
    player.vy = Math.max(player.vy, 3.5);   // a little lift so you clear ledges
    if (Math.random() < 0.5) burst(V3(pp.x, pp.y+1.2, pp.z), 0x9fd6ff, 1, 3, 2, 0.5);
  }
}

/* ===== JETPACK SLAM — dive from the air for a ground shockwave (X) ===== */
export function jetSlam(){
  const free = G.gt < (player.freeSlam || 0);   // out of a ride on the high line: the drop does the work (game/routes/highline.js)
  if (G.mode !== 'play' || !G.unlocked.slam || player.grounded || player.slamming || !free && player.jet < abil('mslam').cost) return;
  const A = abil('mslam');
  player.freeSlam = 0;
  if (!free) player.jet -= A.cost;
  trainAbility('mslam');
  player.aiming = 0.5;
  player.slamming = true; player.flip = null; player.slamWind = A.wind; player.slamTop = playerPos().y;
  player.slamV = Math.hypot(player.moveVel.x + player.vel.x, player.moveVel.z + player.vel.z, Math.min(0, player.vy));   // the speed he brings to it (mandoSlamImpact)
  player.vel.multiplyScalar(0.3); player.moveVel.multiplyScalar(0.3);
  player.vy = Math.max(player.vy * 0.2, A.rise);   // the pack fires up: a short rise into the wind-up
  const pp = playerPos();
  sparks(V3(pp.x, pp.y + 0.9, pp.z), 0x88ddff, 10, 9, { dir: V3(0, -1, 0), cone: 0.4, life: 0.25, grav: 0 });
  S.jetIgnite(); sfx(140, 0.3, 'sawtooth', 0.05, 420);   // spooling up
}
/* the slam's wind-up hang, then the plunge: jets reversed, exhaust streaming up past the helmet */
export function updateJetSlam(dt){
  if (!player.slamming){ player.slamWind = 0; return; }
  const A = abil('mslam'), pp = playerPos();
  if (player.slamWind > 0){
    player.slamWind -= dt;
    player.vel.multiplyScalar(Math.pow(0.1, dt)); player.moveVel.multiplyScalar(Math.pow(0.1, dt));
    player.vy = Math.max(player.vy * Math.pow(0.02, dt), 0.6);   // the rise stalls and hangs at the top
    player.slamTop = Math.max(player.slamTop, pp.y);
    if (Math.random() < dt * 30) sparks(V3(pp.x, pp.y + 1.0, pp.z), 0x66c6ff, 2, 6, { dir: V3(0, -1, 0), cone: 0.3, life: 0.12, grav: 0 });
    if (player.slamWind > 0) return;
    player.slamWind = 0;
    player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0);
    player.vy = -A.diveVel;                          // the jets flip: straight down
    S.dash(); sfx(70, 0.35, 'sawtooth', 0.08, 30); G.shake = Math.max(G.shake, 0.3);
    puff(V3(pp.x, pp.y + 2.2, pp.z), 0xb8c2c8, 1.2, 0.45, V3(0, 4, 0));
    return;
  }
  player.vy = Math.min(player.vy, -A.diveVel);       // nothing slows the drop
  if (Math.random() < dt * 40) sparks(V3(pp.x + rand(-0.2, 0.2), pp.y + 1.6, pp.z + rand(-0.2, 0.2)), 0x9fe0ff, 2, 14, { dir: V3(0, 1, 0), cone: 0.15, life: 0.16, grav: 0, size: 0.4 });
}
export function mandoSlamImpact(){
  const A = abil('mslam'), pp = playerPos();
  // the drop pays: from fallFull up, the full boost to damage and reach
  const fall = clamp(((player.slamTop ?? pp.y) - pp.y) / A.fallFull, 0, 1), rush = clamp(((player.slamV || 0) - A.speedFrom) / (A.speedFull - A.speedFrom), 0, 1), k = 1 + (A.boost - 1) * fall + A.rush * rush;   // ...and so does the speed he came in with
  const radius = A.radius * k, dmg = A.dmg * player.up.dmg * k;
  player.slamTop = null; player.slamV = 0;
  if (rush > 0.6){ floater(V3(pp.x, pp.y + 0.4, pp.z), 'FULL SPEED', '#9ad8ff'); addFlow('dive'); }
  S.slam(pp); S.boom(pp, 1.0 + 0.4 * fall); S.heavy();
  G.shake = Math.max(G.shake, 1.5 + 0.3 * fall + 0.3 * rush); G.hitstop = Math.max(G.hitstop, 0.13);
  G.slowmo = Math.min(G.slowmo, 0.55); G.slowmoT = Math.max(G.slowmoT, 0.14);   // a beat on the impact
  player.landDip = 0.45 + 0.2 * fall;                                          // the view drops with him
  screenFlash('radial-gradient(ellipse at center, rgba(140,210,255,.35), transparent 60%)', 0.45, 0.22);
  spawnGroundShock(pp, 0xffffff, 3.2, 0.22, 0.8);           // the white crack at the fist
  spawnGroundShock(pp, 0x9ad8ff, radius + 2, 0.4, 0.6);
  spawnGroundShock(pp, 0x66c6ff, radius + 7, 0.7, 0.35);
  inkSprite({ pos: V3(pp.x, pp.y + 0.6, pp.z), shape: 'star', points: 8, sharp: 0.16, color: 0x9ad8ff, size: [1.8, 4.6 + fall + 1.2 * rush], life: 0.18, steps: 2, coreW: 0.4 });
  // the exhaust blast rolls out along the deck
  for (let n = 0; n < 8; n++){ const a = n / 8 * Math.PI * 2;
    puff(V3(pp.x + Math.sin(a) * 0.8, pp.y + 0.3, pp.z + Math.cos(a) * 0.8), 0xb8c2c8, 0.7, 0.45, V3(Math.sin(a) * 10, 0.5, Math.cos(a) * 10), { delay: 0.02, op: 0.7 }); }
  dustRing(pp, radius);
  burst(V3(pp.x, 0.4, pp.z), 0x9a9a9a, 16, 10, 9, 1.2);     // deck plating and grit thrown up
  burst(V3(pp.x, 0.4, pp.z), 0x9ad8ff, 8, 8, 6, 0.8);
  flashLight(0x88ccff, 10, radius*2.4, V3(pp.x, 1, pp.z), 0.35);
  for (const e of enemies){ if (e.dead || e.converted || e.state === 'spawn') continue; const d = distToBody(e, pp); if (d < radius){
    const kd = TMP.subVectors(e.group.position, pp).setY(0).normalize().clone();
    damageEnemy(e, dmg * (1 - d / radius * 0.35), kd, A.knock * k); flinchEnemy(e, kd, 0.9);
    if (!e.dead && d < A.core){ e.state = 'stagger'; e.st = A.stun; e.stumble = 0.3; }   // right under him: knocked flat
  } }
  if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(pp) < radius) damageBoss(dmg);
  for (const b of barrels){ if (b.mesh.position.distanceTo(pp) < radius && b.fuse < 0) b.fuse = 0.15; }
}

/* ===== ROCKET BOOST (ground) — spends jetpack fuel ===== */
export function mandoBoostDash(onGround = player.grounded){
  // the ROCKET BOOST on the ground: a long thruster shove with i-frames. A second SHIFT
  // early in a dive (mando/mobility.js mandoShift). In the AIR, SHIFT is the air dodge, and held, the flight boost.
  const A = MANDO.boostDash;
  if (G.mode !== 'play' || !onGround || player.cds.dash > 0 || player.jet < A.fuel || !spendJetCharge()) return;
  player.cds.dash = A.cd; player.dashT = A.time; player.dashStartT = G.gt;   // i-frames (+ the perfect-dodge clock)
  player.dodgeKind = 'boost'; player.slideT = 0;
  tutEvent('dash');
  player.jet = Math.max(0, player.jet - A.fuel);
  const dir = V3(0,0,0);
  if (keys['w']) dir.add(fwd());
  if (keys['s']) dir.sub(fwd());
  if (keys['d']) dir.add(rightV());
  if (keys['a']) dir.sub(rightV());
  if (dir.lengthSq() < 0.01) dir.copy(fwd());
  dir.normalize();
  player.vel.addScaledVector(dir, A.speed);
  const bp = playerPos();
  sparks(V3(bp.x - dir.x*0.4, bp.y + 1.2, bp.z - dir.z*0.4), 0x66c6ff, 8, 12, { dir: V3(-dir.x, -0.3, -dir.z), cone: 0.35, life: 0.22, grav: 0 });
  throwFx(bp, dir.x, dir.z, DASH_LOOK.dash.push);   // (the jets and his boots throw the floor back: fx/dash-fx.js)
  S.dash(); sfx(rand(220,300), 0.12, 'triangle', 0.05, 120);
}

