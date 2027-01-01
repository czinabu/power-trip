// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Force powers: push, jump attack, saber throw, pull (and the grasp, grasp.js), repulse, barrier, mend, judgement.

import * as THREE from 'three';
import { duelHooks } from '../../game/duel-hooks.js';
import { CFG } from '../../data/config.js';
import { abil, abilAt, masteryRank, healFrac } from '../../data/mastery.js';
import { scene } from '../../engine/renderer.js';
import { sfx, S } from '../../audio/sfx.js';
import { V3, clamp, rand, TMP } from '../../utils.js';
import { burst } from '../../fx/particles.js';
import { floater, screenFlash } from '../../fx/floaters.js';
import { shared, G, enemies, bolts, barrels, vfx, player, isGunner } from '../../state.js';
import { flashLight } from '../../fx/lights.js';
import { bladeCoreGeo, bladeGlowGeo, bladeGlowMat, bladeCoreMat } from '../../fx/blade-glow.js';
import { cdMul } from '../../data/stances.js';
import { forcePower, fwd, playerPos, stance, maxHp, bladeColor } from '../helpers.js';
import { inReach, distToBody, chestPos } from '../../enemies/bodyshape.js';
import { heroAim, aimFrom, inAim, bossInAim, columnInAim, alongAim } from '../aim.js';
import { groundAt, solidAt } from '../../world/collision.js';
import { ensureJudgeLines } from './judgement-fx.js';
import { damageEnemy, flinchEnemy } from '../../enemies/damage.js';
import { batsThrow, catchesStorm } from '../../enemies/brace.js';
import { FORCE_FOES } from '../../data/force-foes.js';
import { damageBoss, bossStun, bossStagger } from '../../boss/boss.js';
import { finalePush } from '../../boss/finale.js';
import { cancelSwing, tryAttack } from './combat.js';
import { rushFlip, endFlip } from '../anim/agility.js';
import { spawnPushWave, spawnGroundShock } from '../../fx/vfx.js';
import { inkSprite, sparks, motes, dustRing } from '../../fx/ink.js';
import { gust } from '../../fx/wind.js';
import { castFrom, castHands } from '../../fx/palms.js';
import { hooks } from '../../net/run.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { pushGrenades } from '../../enemies/grenades.js';
import { pushGrenade } from '../lock-yield.js';
import { flowReady, queuePullStrike } from './palm.js';
import { trainAbility } from '../../game/upgrades.js';
import { pathCost } from '../../game/jedi-path.js';
import { canPay, payForce, forceCol } from './blood.js';
import { floorCost, baseCost, grownUp } from '../../data/force-level.js';
import { gapKnock } from '../../data/foe-force.js';
import { flowCastMul, noteFlowCast } from './flowcast.js';
import { offLen } from '../model/weapons.js';
import { roomShove } from '../../world/loose.js';
import { LOOSE } from '../../data/room-react.js';
import { CASTS } from '../../data/casts.js';
import { breathOut, breathStart, breathing, holdRound, flyRound, spearFx } from '../teachings/jedi.js';
import { heldBolts, sendBack } from './ward.js';
import { stoneMoves } from '../ride.js';
import { holdLightning } from './sith.js';
import { wardRaise, WARD_BLUE } from '../../fx/ward-fx.js';
import { grandOf, lookLevel } from '../../data/force-grand.js';
import { grandBlast, grandGather, grandMend, grandPull, grandPush, grandWake, grandWard } from '../../fx/force-grand.js';
import { severLimbs } from '../../enemies/scars.js';
import { CUTS } from '../../data/cuts.js';

// a Jedi power's Force cost after the survival cost cuts (ATTUNEMENT, DEEP RESERVES, FORCE NEXUS) — the same
// player.up.abilityCostMul the Mando's gadgets already read; before this the Jedi paid full price regardless
// ...and never below the cost floor: every cut together leaves at least half the base cost (data/force-level.js)
// (NIMAN's FLOW CAST: a power thrown mid-roll or mid-dash costs less: jedi/flowcast.js)
// (a path's card cuts one power's cost: player.up.costOf, data/alignment.js ALIGN_TREE)
export const fcost = (raw, id) => floorCost(raw * (player.up.abilityCostMul || 1) * ((player.up.costOf && player.up.costOf[id]) || 1) * flowCastMul() * pathCost(), baseCost(id));

// the body's move for a power (`kind`: data/casts.js, drawn by anim/cast.js) and how long it takes. Gives that back, as it came out
export function castGesture(kind, dur){
  dur *= (stance().castMul || 1);   // ATARU casts snap off faster
  if (noteFlowCast()) dur *= 0.6;   // NIMAN: thrown on the move, the gesture is quicker still (jedi/flowcast.js)
  player.castT = dur; player.castMax = dur; player.castKind = kind;
  return dur;
}
/* A power that gathers before it goes (Repulse): `go` is called `t` seconds on, from wherever he is by then. Paid for and
   on its cooldown from the press; dropped if the play stops under it (a death, a level's end). */
function afterWind(t, go){ player.castWind = { t, go }; }
export function updateCastWind(dt){
  const w = player.castWind; if (!w) return;
  if (G.mode !== 'play' || player.hp <= 0){ player.castWind = null; return; }
  if ((w.t -= dt) <= 0){ player.castWind = null; w.go(); }
}
// turn the Jedi to FACE the direction an ability is aimed — soft-snaps the yaw onto the nearest foe in
// the frontal cone so powers commit toward the threat (the Force equivalent of the Mando squaring up)
function faceAbilityAim(range){
  // NO aim assist — powers fire exactly where you're aiming. (Kept as a no-op so call sites stay simple.)
}

/* how hard Force Push shoves a foe `d` m away: its knock (mastery ranks applied), falling off to half at the edge of its
   range, × the holstered palms' power. The saber lock's Force shove (enemies/duel.js lockPush) throws with this same
   number, so breaking a bind with F sends the foe exactly as far as a push at that range would. */
export function pushKnock(d, A = abil('push')){
  return A.knock * (1 - (d / A.range) * 0.5) * forcePower();
}

/* how hard Force Pull hauls a foe `d` m away in: Push's shove at Pull's own mastery rank (data/mastery.js abilAt), so the
   two move a foe the same distance at the same rank (a skid under the knockdown bar, a floor and a throw over it),
   falling off as a Push's does (to half at the edge of Push's reach, and half beyond). pullRoom is how far it may come: it stops `near` m short of the hero
   instead of flying through them (enemies/damage.js caps the skid or the throw to it). */
export function pullKnock(d, A = abil('pull')){
  const P = abilAt('push', masteryRank('pull'));   // (falling off over Push's reach, so a foe at the same distance moves the same; past it, half)
  return P.knock * Math.max(0.5, 1 - (d / P.range) * 0.5) * forcePower();
}
export const pullRoom = (d, A = abil('pull')) => Math.max(0.05, d - A.near);

export function forcePush(){
  const A = abil('push');
  const st = stance();
  // PALM PUSH: thrown right on the back of a landed unarmed blow it costs less and hits the near foes hard (jedi/palm.js)
  const flow = flowReady(), FL = CFG.holster.flow;
  const cost = fcost(A.cost * ((st.costMult && st.costMult.push) || 1) * (st.powerCostMul || 1) * (flow ? FL.costMul : 1), 'push');
  if (!G.unlocked.push || player.cds.push > 0 || !canPay(cost) || G.mode !== 'play') return;
  if (player.atkT > 0) cancelSwing();   // flow straight out of a saber swing into the shove
  if (flow){ player.palmT = 0; player.palm = null; player.palmQueued = false; player.lastPalmHit = -9; floater(playerPos(), 'PALM PUSH', '#7fd4ff'); tutEvent('palmPush'); }
  payForce(cost); player.cds.push = A.cd * (st.cdMult || 1); trainAbility('push');
  const spear = A.lance;   // (GENERAL KAST's: the whole push, and a long narrow thrust down the middle of it: data/teachings.js)
  const thrust = spear && { ...A, range: A.range * spear.range, knock: A.knock * spear.knock }, cosThrust = spear ? Math.cos(spear.angle) : 2;
  if (hooks.power) hooks.power(spear ? 'spear' : 'push', forceCol(), A.range * 0.5);   // co-op: the partner sees the shove
  faceAbilityAim(A.range);                          // square up to the threat before the shove
  let f = fwd();
  const pp = playerPos();
  const aim = heroAim();                           // the shove goes where the crosshair points, up or down
  // locked on, a live detonator close by comes first: the shove goes at it, not the locked foe (player/lock-yield.js)
  const gren = pushGrenade(A.range);
  if (gren){
    const gp = gren.ball.position;
    aim.dir.set(gp.x - aim.origin.x, 0, gp.z - aim.origin.z);
    if (aim.dir.lengthSq() < 1e-4) aim.dir.copy(f);
    aim.dir.normalize(); f = aim.dir.clone();
    aim.point = gp.clone(); aim.target = aim.past = null; aim.floor = false;
  }
  const col = forceCol();
  const lv = lookLevel(), big = grandOf(lv);   // (the stronger the Force, the bigger the sight of it: data/force-grand.js)
  S.push();
  G.shake = Math.max(G.shake, 0.3 + 0.3 * big);
  castGesture(spear ? 'spear' : 'push', spear ? 0.52 : 0.44);   // the body behind it (data/casts.js)
  gust(pp.clone().addScaledVector(aim.dir, 1.4).setY(pp.y + 1), 4, 14, 0.35);   // the air kicks back off the shove: his robes blow (fx/wind.js)
  if (spear) spearFx(aim.dir.clone(), thrust.range, col, null, player, lv);
  grandPush(pp, aim.dir, col, spear ? thrust.range : A.range, A.angle, lv, spear);
  spawnPushWave(pp.clone(), aim.dir.clone(), col, 0.6, null, player, big);  // a modest shove out of the palm (both palms, holstered)
  const cosLim = Math.cos(A.angle);
  let pushed = 0, run = 0;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    TMP.subVectors(e.group.position, pp); TMP.y = 0;
    const d = TMP.length();
    const through = !!spear && inAim(e, aim, thrust.range, cosThrust, 0.34);   // (the Spear goes on through whoever is behind the one aimed at)
    if (!through && !inAim(e, aim, A.range, cosLim, 0.14)) continue;   // any of the body in the cone; a foe in the air only when aimed up at
    if (d < 0.05) TMP.copy(f);
    TMP.normalize();
    const close = flow && d < FL.near;
    damageEnemy(e, ((through ? spear.dmg : A.dmg) + (close ? FL.dmg : 0)) * forcePower(), TMP.clone(), gapKnock(e, pushKnock(d, through ? thrust : A) * (close ? 1 + (FL.knockMul - 1) * grownUp('push') : 1)), false, false, { slide: true, power: 'push' });   // (too light to floor it: it skids back, damage.js shoveSlide)
    pushed++; if (through) run++;
    tutEvent('pushHit', e);
  }
  stoneMoves.push(aim);   // on the Force path, one of its stones goes with it (game/routes/forcepath.js)
  roomShove(pp, aim.dir, A.range, cosLim, LOOSE.push);   // the room goes with them (world/loose.js)
  gust(pp.clone().addScaledVector(aim.dir, A.range * 0.45), A.range * 0.6, 16, 0.5, f);
  // launch barrels
  for (const b of barrels){
    const bp = b.mesh.position;
    if (!columnInAim(aim, bp, bp.y - 0.6, bp.y + 0.6, 0.5, A.range, cosLim, 0.14) && !(spear && columnInAim(aim, bp, bp.y - 0.6, bp.y + 0.6, 0.5, thrust.range, cosThrust, 0.14))) continue;
    TMP.subVectors(bp, pp); TMP.y = 0; TMP.normalize();
    b.flying = true;
    b.vel.set(TMP.x*26, 5, TMP.z*26);
  }
  // reflect enemy bolts in cone
  for (const b of bolts){
    if (b.friendly) continue;
    TMP.subVectors(b.mesh.position, pp); TMP.y = 0;
    if (TMP.length() < A.range && TMP.normalize().dot(f) > cosLim - 0.2){
      b.friendly = true; b.dir.negate(); b.dmg = 20; b.mesh.material.color.setHex(0x66ccff);
    }
  }
  // live THERMAL DETONATORS in the cone fly back at the squad that threw them
  if (pushGrenades(pp, f, A.range, cosLim)) floater(pp, 'RETURNED', '#7fd4ff');
  // a final boss's move with an answer to a Push (Vexis's lightning goes back into him, his choke breaks: boss/vexis.js)
  finalePush(pp, f);
  // PUSH the Sith's force lightning back into him
  if (shared.boss && shared.boss.hp > 0 && shared.boss.lightT > 0){
    if (bossInAim(aim, A.range + 5, cosLim - 0.25, 0.3)){
      shared.boss.lightT = 0;
      if (shared.bossLight) shared.bossLight.visible = false;
      floater(pp, 'REFLECTED!', '#ffd24a');
      bossStun();
    }
  }
  // boss resists the push itself
  else if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(pp) < A.range && pushed === 0)
    floater(shared.boss.group.position, 'RESISTED', '#aa7788');
  if (G.duel && duelHooks.power) duelHooks.power('push', aim, A);   // DUEL MODE: the other fighter, if the cone has them (net/pvp.js)
  if (pushed >= 4) floater(pp, 'CROWD CLEARED', '#7fd4ff');
  if (run) tutEvent('speared', { n: run });
}

/* JUMP ATTACK (X) — the Jedi's plunging saber strike (it took over the old Force Slam's unlock and mastery). In the
   air it fires at once; on the ground it LEAPS first. Either way there is a beat of WIND-UP at the top (the climb
   stalls, the body arches back, the blade goes up overhead in both hands), then the blade comes down and the landing
   is a strike on whoever is under you plus a ground shockwave. Once mastered to rank II (bigWave), a dive out of a
   DOUBLE JUMP lands a far bigger shockwave. */
const SLAM_WIND = { air: 0.18, leap: 0.32 };   // wind-up before the plunge: from the air, and after a leap off the ground
export function forceSlam(){
  const A = abil('jslam');
  const st = stance();
  const slamCost = fcost(A.cost * (st.powerCostMul || 1), 'jslam');
  if (!G.unlocked.slam || G.mode !== 'play' || player.slamming || player.mantle || player.hang || player.saberLock || shared.saberProj || player.holstered) return false;
  if (player.cds.slam > 0 || !canPay(slamCost)){ sfx(220, 0.06, 'sine', 0.04, 160); return false; }   // a soft "not yet"
  if (player.landStagT > 0) player.landStagT = 0;   // the Force picks you up out of a buckled landing
  payForce(slamCost); player.cds.slam = A.cd * (st.cdMult || 1); trainAbility('jslam');
  if (hooks.power) hooks.power('slam', forceCol(), 6);
  if (player.atkT > 0) cancelSwing();   // a swing turns into the jump attack
  player.airCut = null; player.gliding = false;
  const leap = player.grounded;
  if (leap){
    // off the ground: a Force leap straight up into the wind-up, carrying a little toward the foe you face
    player.grounded = false; player.lastJumpT = G.gt;
    player.vy = CFG.player.jumpVel * 1.35;
    player.vel.addScaledVector(fwd(), 3);
  } else player.vy = Math.max(player.vy * 0.3, 3);   // in the air: the climb stalls and hangs a beat
  // a dive out of a double jump arms the big wave (rank II); read now, since landing clears doubleJumped
  player.slamBig = (!!player.doubleJumped || !!player.leap || !!player.stoneLeap) && A.bigWave > 0;   // (or out of a held Force jump: jedi/leap.js, or off the Force path)
  player.slamming = true;
  player.slamWind = leap ? SLAM_WIND.leap : SLAM_WIND.air;
  if (leap) player.flip = null;
  else player.slamWind = Math.max(player.slamWind, rushFlip(player.slamWind * 0.9) / 0.9);   // mid-flip: the somersault finishes into the plunge
  player.vel.multiplyScalar(0.6); player.moveVel.multiplyScalar(0.4);
  const sp = playerPos();
  sparks(V3(sp.x, sp.y + 2.4, sp.z), forceCol(), 6, 5, { dir: V3(0, 1, 0), cone: 0.6, life: 0.24, grav: 0 });   // the blade goes up
  sfx(160, 0.22, 'sawtooth', 0.045, 480);
  tutEvent('jumpAttack');
  return true;
}
// the wind-up, then the plunge
export function updateJumpAttack(dt){
  if (!(player.slamWind > 0)) return;
  if (!player.slamming){ player.slamWind = 0; return; }
  player.slamWind -= dt;
  player.vel.multiplyScalar(Math.pow(0.15, dt));
  if (player.vy < 1.2) player.vy = 1.2;   // hang at the top while the blade is up
  if (player.slamWind > 0) return;
  player.slamWind = 0;
  if (player.flip) endFlip();   // (any rushed flip has landed its turn by now)
  player.vel.multiplyScalar(0.5);        // keep some of the carry so the strike lands on the foe you jumped at
  player.vy = -32;                       // drive straight down
  S.dash();
  const sp = playerPos();
  sparks(V3(sp.x, sp.y + 1.2, sp.z), forceCol(), player.slamBig ? 14 : 8, 10, { dir: V3(0, 1, 0), cone: 0.5, life: 0.25, grav: 0 });   // the air tears as you drop
}
export function slamImpact(){
  const A = abil('jslam'), st = stance();
  const big = !!player.slamBig; player.slamBig = false;
  const sc = big ? A.bigScale : 1;                        // the double-jump dive: everything about the wave is bigger
  const radius = A.radius * sc, knock = A.knock * (big ? 1.35 : 1) * forcePower(), dmg = A.dmg * (st.powerDmg || 1) * (big ? 1.6 : 1) * forcePower();
  const strike = A.strike * (st.powerDmg || 1) * (player.up.dmg || 1);
  const pp = playerPos();
  const col = forceCol();
  S.slam(); S.boom(null, big ? 1.4 : 1);
  grandBlast(pp, col, radius + 1, lookLevel(), big);   // (data/force-grand.js)
  if (hooks.power) hooks.power('slamhit', col, radius + 1);   // co-op: the partner sees it land
  G.shake = Math.max(G.shake, big ? 1.7 : 1.35); G.hitstop = Math.max(G.hitstop, big ? 0.14 : 0.1);   // a heavy CRACK of camera shake on landing
  G.slowmo = Math.min(G.slowmo, 0.6); G.slowmoT = Math.max(G.slowmoT, big ? 0.16 : 0.1);   // a brief beat on landing
  // a clean pair of ground shockwaves — weight without the fireworks (a third, wider one on the big wave)
  spawnGroundShock(pp, col, radius + 3,  0.42, 0.5);    // core ring
  spawnGroundShock(pp, col, radius + 9,  0.72, 0.28);   // wide trailing wave
  if (big){
    spawnGroundShock(pp, 0xffffff, radius + 14, 0.9, 0.35);
    screenFlash('radial-gradient(ellipse at center, rgba(150,210,255,.4), transparent 60%)', 0.6, 0.3);
    floater(pp, 'SHOCKWAVE', '#bfe8ff');
  }
  // the impact: a cel starburst at the feet, a soft short-lived light, a ring of dust puffs and a little debris
  inkSprite({ pos: V3(pp.x, pp.y + 0.5, pp.z), shape: 'star', points: 8, sharp: 0.15, color: col, size: [1.6, big ? 6 : 4.4], life: 0.16, steps: 2, coreW: 0.4 });
  flashLight(col, big ? 7 : 5, radius*1.8, V3(pp.x, 1.0, pp.z), 0.3);
  dustRing(pp, radius);
  burst(V3(pp.x, 0.35, pp.z), 0x9a9a9a, big ? 18 : 10, 9, 7, 1.1);   // tumbling debris
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    TMP.subVectors(e.group.position, pp); TMP.y = 0;
    if (!inReach(e, pp, radius)) continue;
    // the blade itself: whoever you came down on (or right beside) takes the saber strike on top of the wave
    const hitDmg = inReach(e, pp, A.core) ? dmg + strike : dmg;
    damageEnemy(e, hitDmg, TMP.normalize().clone(), knock);
  }
  for (const b of barrels){
    if (b.mesh.position.distanceTo(pp) < radius && b.fuse < 0) b.fuse = 0.2;
  }
  if (shared.boss && shared.boss.hp > 0){
    const bd = shared.boss.group.position.distanceTo(pp);
    if (bd < radius) damageBoss(bd < A.core + 1.5 ? dmg + strike : dmg);
  }
}
// the repulse front: a waist-high ink ring racing out from the body (driven by the VFX loop, so it respects slow-mo)
function spawnPlayerRing(pos, maxR, color){
  inkSprite({ pos: V3(pos.x, pos.y + 1.0, pos.z), normal: V3(0, 1, 0), shape: 'ring', inner: 0.9, color, size: [1.5, (maxR + 2) * 2],
              ease: 3, life: 0.42, fadeAt: 0.3, coreW: 0.25, inkW: 0.3 });
  inkSprite({ pos: V3(pos.x, pos.y + 1.0, pos.z), normal: V3(0, 1, 0), shape: 'ring', inner: 0.93, color, size: [1.2, (maxR + 2) * 1.6],
              ease: 3, life: 0.5, delay: 0.06, op: 0.6, fadeAt: 0.3, coreW: 0.25, inkW: 0.3 });
}

const _throwLight = new THREE.PointLight(0xffffff, 0, 8);   // in the scene from load (a light added mid-fight recompiles every shader)
scene.add(_throwLight);
function throwLight(){ return _throwLight; }
// the thrown blade is built once and hidden between throws: building meshes and materials on the throw is the first-use hitch
const thrownSaber = new THREE.Group();
const thrownGlow = new THREE.Mesh(bladeGlowGeo(0.12, 0.09, 1.75, 0), bladeGlowMat(0xffffff, 0.5));   // (the blade's look: fx/blade-glow.js)
const thrownBlade = new THREE.Mesh(bladeCoreGeo(0.045, 0.03, 1.7), bladeCoreMat(thrownGlow.material));
thrownSaber.add(thrownBlade, thrownGlow);
thrownGlow.userData.saberTrail = { hilt: -1 }; thrownSaber.userData.trailAlways = thrownSaber.userData.yours = true;   // a streak the whole flight (fx/trail.js)
thrownSaber.visible = false;
scene.add(thrownSaber);
// JAR'KAI: the off-hand saber has a flyer of its own, so each blade can be thrown on its own (no light: see above)
const offThrown = new THREE.Group();
const offThrownGlow = new THREE.Mesh(thrownGlow.geometry, bladeGlowMat(0xffffff, 0.5));
offThrown.add(new THREE.Mesh(thrownBlade.geometry, bladeCoreMat(offThrownGlow.material)), offThrownGlow);
offThrownGlow.userData.saberTrail = { hilt: -1 }; offThrown.userData.trailAlways = offThrown.userData.yours = true;
offThrown.visible = false;
scene.add(offThrown);
export function hideThrownSaber(){
  thrownSaber.visible = false; _throwLight.intensity = 0;
  if (shared.offProj){ offThrown.visible = false; shared.offProj = null; player.offAway = false; }
}
const dualHeld = () => !!(player.saberBladeRoot && player.saberBladeRoot.userData.dual && player.offSaber);
// the hilt in the hand goes while the blade is in flight. Shrunk and dimmed, NOT hidden: its blade light is part of the
// scene's light count, and hiding it (like adding one) makes three.js recompile every material, the throw hitch
let _handLight = 0;
export function stowHandSaber(away){
  const h = player.saberHand, B = player.blade;
  if (!h) return;
  h.scale.setScalar(away ? 1e-4 : 1);
  player.mainAway = away;   // (Jar'Kai: the left saber stays in its hand while the right one flies: model/weapons.js syncOffSaber)
  if (!B) return;
  if (away){ if (B.light.intensity > 0) _handLight = B.light.intensity; B.light.intensity = 0; }
  else if (_handLight && !(player.holstered && !isGunner())){ B.light.intensity = _handLight; }
}
export function saberThrow(){
  const A = abil('throw');
  const cost = fcost(A.cost, 'throw');
  const held = A.taught === 'circle' && !!player.atkHeld;   // SERA QUILL's: kept held, the blade is drawn into a ring round him (teachings/jedi.js holdRound)
  if (!G.unlocked.throw || !canPay(cost) || shared.saberProj || G.mode !== 'play') return;
  // JAR'KAI throws one saber at a time: the left one first while the right fights on, then the right one too
  // (the left one still cooling down from its own throw: the right one goes instead)
  if (dualHeld() && !player.offAway && !shared.offProj && !player.holstered && !(player.cds.throwOff > 0)){
    payForce(cost); player.cds.throwOff = A.cd * (stance().cdMult || 1); trainAbility('throw');
    player.cds.throw = Math.max(player.cds.throw, 0.3);   // (a beat before the right one can follow it)
    faceAbilityAim(A.range);
    castGesture('throwOff', 0.45);
    const n = player.offSaber.node, start = new THREE.Vector3();
    n.updateWorldMatrix(true, false); start.setFromMatrixPosition(n.matrixWorld);
    const aim = aimFrom(start);
    offThrownGlow.material.color.setHex(bladeColor());
    offThrown.rotation.set(0, 0, Math.PI/2); offThrown.position.copy(start); offThrown.scale.set(1, offLen(player), 1); offThrown.visible = true;
    player.offAway = true;
    shared.offProj = { mesh: offThrown, dir: aim.dir.clone(), traveled: 0, returning: false, hitSet: new Set(), off: true, at: G.gt, held };
    S.swing();
    return;
  }
  if (player.cds.throw > 0) return;
  payForce(cost); player.cds.throw = A.cd * (stance().cdMult || 1); trainAbility('throw');
  faceAbilityAim(A.range);   // line the throw up on the nearest target
  castGesture('throw', 0.45);
  const f = fwd(), pp = playerPos();
  // it leaves the hand at chest height and flies down the crosshair: up at a foe in the air, down onto one below
  const start = V3(pp.x + f.x, pp.y + 1.5, pp.z + f.z), aim = aimFrom(start);
  const m = thrownSaber;
  thrownGlow.material.color.setHex(bladeColor());
  // one light that lives in the scene for good and only fades (adding a light per throw recompiles every material)
  const l = throwLight();
  l.color.setHex(bladeColor()); l.intensity = 8;
  m.rotation.set(0, 0, Math.PI/2);
  m.position.copy(start);
  m.visible = true;
  stowHandSaber(true);
  shared.saberProj = { mesh: m, dir: aim.dir.clone(), traveled: 0, returning: false, hitSet: new Set(), at: G.gt, held };
  S.swing();
}
export function updateSaberThrow(dt){
  if (shared.saberProj) flyThrown(shared.saberProj, dt);
  if (shared.offProj) flyThrown(shared.offProj, dt);
}
/* CAUGHT ON THE RUN (data/force-foes.js catch) — a roll or a dash that carries you to your own thrown blade takes it out of the
   air into a rising cut. True once it is back in the hand */
function caughtOnTheRun(sp, pp){
  const C = FORCE_FOES.catch, m = sp.mesh.position, dx = m.x - pp.x, dz = m.z - pp.z, d = Math.hypot(dx, dz);
  sp.far = Math.max(sp.far || 0, d);
  if (!(player.dashT > 0 || G.gt - (player.rollAt ?? -9) < (player.rollT || 0)) || (player.dashStartT ?? -9) < (sp.at ?? 0) || sp.far < C.min || d > C.reach || Math.abs(m.y - pp.y - 1.2) > 2) return false;
  const vx = player.vel.x + player.moveVel.x, vz = player.vel.z + player.moveVel.z;
  if (vx * dx + vz * dz < 0 || Math.hypot(vx, vz) < 4) return false;   // (it has to be your run that meets it)
  sp.mesh.visible = false;
  if (sp.off){ shared.offProj = null; player.offAway = false; player.cds.throwOff *= C.cd; }
  else { shared.saberProj = null; throwLight().intensity = 0; stowHandSaber(false); player.cds.throw *= C.cd; }
  sparks(m.clone(), forceCol(), 10, 8, { life: 0.25 });
  S.deflect(m.clone());
  G.hitstop = Math.max(G.hitstop, 0.05);
  player.momentum = { kind: 'catch', until: G.gt + 0.9 };
  player.swingLock = 0;   // (no waiting out the roll: the catch is the draw)
  tryAttack();
  return true;
}
// one thrown blade: out down its line to the end of its reach (or the floor, or a prop), then back to the hand
function flyThrown(sp, dt){
  const A = abil('throw');
  const pp = playerPos();
  if (!sp.orbit && caughtOnTheRun(sp, pp)) return;
  // JAR'KAI: the left one drawn into its ring, the right one follows it out (the button is busy, so that hand has nothing to cut with)
  if (holdRound(sp) && sp.off && !shared.saberProj && player.cds.throw <= 0.3){ player.cds.throw = 0; saberThrow(); }
  if (sp.orbit) flyRound(sp, dt);
  else if (!sp.returning){
    sp.mesh.position.addScaledVector(sp.dir, A.speed * dt);
    sp.traveled += A.speed * dt;
    // it turns back at the end of its reach, or where it meets the floor or a prop (thrown down at the deck, it skips back)
    // (only what's under the blade counts as floor: under an overhead girder the old test lifted it to the ceiling)
    const mp = sp.mesh.position, floor = groundAt(mp.x, mp.z, mp.y + 0.5);
    if (mp.y < floor + 0.3){ mp.y = floor + 0.3; sp.returning = true; sp.hitSet.clear(); }
    else if (solidAt(mp.x, mp.y, mp.z)){ sp.returning = true; sp.hitSet.clear(); }   // flew into a pillar or a crate
    if (sp.traveled >= A.range){ sp.returning = true; sp.hitSet.clear(); }
  } else {
    TMP.set(pp.x, pp.y + 1.5, pp.z).sub(sp.mesh.position);
    const d = TMP.length();
    if (d < 1.2){
      sp.mesh.visible = false;
      if (sp.off){ shared.offProj = null; player.offAway = false; }   // (caught in the left hand)
      else { shared.saberProj = null; throwLight().intensity = 0; stowHandSaber(false); }
      return;
    }
    TMP.normalize();
    sp.mesh.position.addScaledVector(TMP, A.speed * 1.3 * dt);
  }
  sp.mesh.rotation.y += dt * 22;
  if (!sp.off) throwLight().position.copy(sp.mesh.position);
  // the spinning blade smears into a disc of light: short-lived flat echoes laid down along its flight
  const lv = lookLevel(), way = sp.orbit ? V3(Math.cos(sp.orbit.a) * (sp.off ? -1 : 1), 0, -Math.sin(sp.orbit.a) * (sp.off ? -1 : 1)) : sp.returning ? V3(pp.x - sp.mesh.position.x, 0, pp.z - sp.mesh.position.z).normalize() : sp.dir;
  grandWake(sp, dt, sp.mesh.position, way, forceCol(), lv);
  sp.echoT = (sp.echoT || 0) - dt;
  if (sp.echoT <= 0){
    sp.echoT = 0.03;
    inkSprite({ pos: sp.mesh.position, normal: V3(0, 1, 0), shape: 'ring', inner: 0.12, color: forceCol(), size: [1.8, 1.8 + 0.7 * grandOf(lv)],
                life: 0.09 + 0.07 * grandOf(lv), steps: 2, op: 0.55, coreW: 0.2, inkW: 0.1 });
  }
  if (sp.orbit) return;   // (its cuts are its own: flyRound)
  for (const e of enemies){
    if (e.dead || e.converted || sp.hitSet.has(e)) continue;
    if (distToBody(e, sp.mesh.position) < 1.0){   // the spinning blade's disc touches the body
      sp.hitSet.add(e);
      // a skilled blade standing ready bats it home (past it, coming back at its unguarded back, it lands)
      const back = sp.returning ? -1 : 1;
      if (batsThrow(e, back > 0 ? sp.dir.x : pp.x - sp.mesh.position.x, back > 0 ? sp.dir.z : pp.z - sp.mesh.position.z)){ sp.returning = true; sp.held = false; continue; }
      damageEnemy(e, A.dmg, sp.dir.clone(), sp.held ? A.shove : 12, false, false, { gash: true, at: sp.mesh.position, travel: way });   // (gash: it goes through a sentinel's shield; held: not knocked out of the ring it is about to be drawn into)
      if (e.dead) severLimbs(e, sp.dir, CUTS.odds.thrown, { flat: true, at: sp.mesh.position, travel: way });   // (it spins flat: what is at its height comes off)
    }
  }
  const bp = shared.boss && shared.boss.group.position, my = sp.mesh.position.y;
  if (shared.boss && shared.boss.hp > 0 && !sp.hitSet.has(shared.boss) && my > bp.y - 0.6 && my < bp.y + 4.2 &&
      Math.hypot(sp.mesh.position.x - bp.x, sp.mesh.position.z - bp.z) < 2.4){
    sp.hitSet.add(shared.boss); damageBoss(A.dmg);
  }
}

/* FORCE PULL — yank the crowd toward your blade */
export function forcePull(){
  const A = abil('pull');
  const st = stance();
  // PULL-IN: thrown right on the back of a landed unarmed blow it costs less, and the next strike meets them (jedi/palm.js)
  const flow = flowReady();
  const cost = fcost(A.cost * ((st.costMult && st.costMult.pull) || 1) * (flow ? CFG.holster.flow.costMul : 1), 'pull');
  if (!G.unlocked.pull || player.cds.pull > 0 || !canPay(cost) || G.mode !== 'play') return;
  if (player.atkT > 0) cancelSwing();   // flow straight out of a saber swing into the pull
  if (flow) player.lastPalmHit = -9;
  payForce(cost); player.cds.pull = A.cd * (st.cdMult || 1); trainAbility('pull');
  if (hooks.power) hooks.power('pull', forceCol(), A.range * 0.5);
  faceAbilityAim(A.range);     // face the crowd you're about to yank
  castGesture('pull', 0.5);   // reach out, then haul it in
  const f = fwd(), pp = playerPos(), aim = heroAim();
  S.pull(); if (shared.cordAt) shared.cordAt('pull');   // (at somebody in the air: boss/magistrate-sky.js)
  const lv = lookLevel(), big = grandOf(lv);   // (data/force-grand.js)
  G.shake = Math.max(G.shake, 0.3 + 0.2 * big);
  grandPull(pp, aim.dir, forceCol(), A.range, A.angle, lv);
  const cosLim = Math.cos(A.angle);
  roomShove(pp, aim.dir, A.range, cosLim, -LOOSE.pull);
  let n = 0;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || e.state === 'stasis') continue;
    TMP.subVectors(e.group.position, pp); TMP.y = 0;
    const d = TMP.length();
    if (d < 2.5 || !inAim(e, aim, A.range, cosLim, 0.14)) continue;   // a foe up on a ledge or in the air: aim up at it
    TMP.normalize();
    const ep = e.group.position;
    sparks(V3(ep.x, ep.y + 1.5, ep.z), forceCol(), 4, d * 2.4, { dir: TMP.clone().negate(), cone: 0.15, life: 0.3, grav: 0, stretch: 4 });   // yanked: streaks toward you
    // hauled in exactly as hard as a Push at this rank shoves it away, only never past you (pullKnock, pullRoom)
    damageEnemy(e, 0, TMP.clone().negate(), gapKnock(e, pullKnock(d, A)), false, false, { slide: pullRoom(d, A), power: 'pull' });
    n++;
  }
  // the Force reaching out and closing: ripple rings collapsing back into the reaching palm (both, holstered), which
  // flares as the pull lands in it
  const ad = aim.dir.clone(), pcol = forceCol();
  castFrom(castHands(), 0.04, pts => {
    const n = pts.length;
    for (const hand of pts){
      for (let i = 0; i < 3; i++){
        const at = A.range * (0.6 - i*0.12), life = 0.3;
        inkSprite({ pos: hand.clone().addScaledVector(ad, at), normal: ad, shape: 'ring', inner: 0.86, color: pcol,
                    size: [(3 - i*0.4) * (1 + 0.6 * big) / (n > 1 ? 1.4 : 1), 0.15], ease: 2, life, delay: i*0.05, op: 0.9 - i*0.2, fadeAt: 0.5, coreW: 0.2, inkW: 0.22,
                    vel: ad.clone().multiplyScalar(-at / life) });
      }
      inkSprite({ pos: hand, shape: 'star', points: 6, sharp: 0.3, color: pcol, size: [0.12, 0.42], life: 0.12, delay: 0.26, steps: 2, coreW: 0.45 });
    }
  });
  if (G.duel && duelHooks.power) duelHooks.power('pull', aim, A);
  if (n && flow){ queuePullStrike(); floater(pp, 'PULL-IN', '#7fd4ff'); tutEvent('pullStrike'); }
  else if (n) floater(pp, 'PULL', '#7fd4ff');
}

/* FORCE REPULSE — a 360° concussive blast that hurls everything around you away (high-tier) */
export function forceRepulse(){
  const A = abil('repulse'), st = stance();
  const cost = fcost(A.cost * (st.powerCostMul || 1), 'repulse');    // DJEM SO casts cost more...
  if (!G.unlocked.repulse || player.cds.repulse > 0 || !canPay(cost) || G.mode !== 'play') return;
  const up = !!player.up.repulseUp;                        // the FINAL upgrade supercharges it
  const psc = st.powerScale || 1;                          // ...but erupt with BRUTE scale
  const radius = A.radius * (up ? 1.4 : 1) * psc, dmg = A.dmg * (up ? 1.9 : 1) * (player.up.dmg || 1) * forcePower(), knock = A.knock * (up ? 1.35 : 1) * psc * forcePower();
  payForce(cost); player.cds.repulse = A.cd * cdMul(st, 'repulse'); trainAbility('repulse');
  // he folds in round it and it goes off as he opens out: a beat to read it by, for him and for them
  const gather = castGesture('repulse', 0.62) * CASTS.kinds.repulse.hit, at0 = playerPos();
  for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, r = 2.6;   // the air drawn in to him first
    sparks(V3(at0.x + Math.sin(a) * r, at0.y + 1.1, at0.z + Math.cos(a) * r), forceCol(), 1, r / gather, { dir: V3(-Math.sin(a), 0, -Math.cos(a)), cone: 0.05, life: gather, grav: 0, stretch: 4, size: 0.35 }); }
  grandGather(at0, lookLevel(), 3, gather);
  sfx(110, gather, 'sine', 0.07, 260);
  afterWind(gather, () => repulseBlast(radius, dmg, knock, up));
}
function repulseBlast(radius, dmg, knock, up){
  const pp = playerPos(), col = forceCol();
  if (hooks.power) hooks.power('repulse', col, radius);
  spawnPlayerRing(pp.clone(), radius, col);
  grandBlast(pp, col, radius, lookLevel(), up);   // (data/force-grand.js)
  gust(pp, radius, 24, 0.45);   // the burst throws the robes out all round (fx/wind.js)
  spawnGroundShock(pp.clone().setY(0.1), col, radius + 1, 0.4, 0.7);
  spawnGroundShock(pp.clone().setY(0.1), 0xffffff, radius + (up ? 6 : 3), up ? 0.7 : 0.5, 0.4);
  // the cast: a hot starburst in the thrown palm(s), a radial spray of streaks off them and dust thrown out along the floor
  castFrom(castHands(), 0.05, pts => {
    for (const at of pts){
      inkSprite({ pos: at, shape: 'star', points: 10, sharp: 0.15, color: col, size: [0.25, up ? 1.3 : 1.0], life: 0.16, steps: 2, coreW: 0.4, spin: 1.5 });
      sparks(at, col, Math.round((up ? 24 : 18) / pts.length), 22, { up: 0.1, life: 0.3, grav: 2, stretch: 4, size: 0.45 });
    }
  });
  dustRing(pp, radius * 0.8);
  screenFlash('radial-gradient(ellipse at center, rgba(150,210,255,'+(up?0.55:0.4)+'), transparent 60%)', up ? 0.9 : 0.6, 0.32);
  G.shake = Math.max(G.shake, up ? 1.5 : 1.1); G.hitstop = Math.max(G.hitstop, 0.1);
  S.repulse(null, up);
  roomShove(pp, null, radius, -1, LOOSE.push);
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    TMP.subVectors(e.group.position, pp);
    if (Math.abs(TMP.y) > radius*0.7) continue;   // the blast bursts from YOU — it can't reach foes far below mid-air
    TMP.y = 0;
    if (!inReach(e, pp, radius)) continue;
    const kd = TMP.clone().normalize();
    damageEnemy(e, dmg, kd, gapKnock(e, knock), false, false, { slide: true, power: 'repulse' }); flinchEnemy(e, kd, 0.8);
  }
  if (shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(pp) < radius){
    damageBoss(dmg);
    if (shared.boss.hp > 0 && (shared.boss.state === 'windup' || shared.boss.state === 'lightning' || shared.boss.state === 'chase')) bossStagger();
  }
}

/* FORCE BARRIER — the kit's defensive power: the hand comes up, and what is shot at him stops in the air until he throws it
   back (jedi/ward.js). It soaks most of what does get through. */
// a ring of CONTROL knockback from the barrier (low/no damage) — shoves the swarm off you
export function barrierShove(power, knock){
  const A = abil('barrier'), pp = playerPos();
  spawnGroundShock(pp.clone().setY(pp.y + 0.1), WARD_BLUE, A.knockR, 0.4, power * 0.6);
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    TMP.subVectors(e.group.position, pp); TMP.y = 0;
    if (!inReach(e, pp, A.knockR)) continue;
    if (e.state === 'strike' && !e.struck && player.barrierT > 0) continue;   // its blow is already on the way: let it come and be thrown back (player/damage.js)
    const kd = TMP.normalize().clone();
    damageEnemy(e, 1, kd, knock, false, false, { slide: true, power: 'barrier' });   // pure shove: a stagger and a skid, nobody floored
  }
}
export function forceBarrier(){
  const A = abil('barrier');
  if (breathing() && G.mode === 'play'){ if (G.gt - player.barrierAt > 0.3) breathOut(true); return; }   // TARN ODO's: pressed again, he lets go of everything he stopped
  if (player.barrierT > 0 && G.mode === 'play'){ if (G.gt - player.barrierAt > 0.3 && heldBolts().length) sendBack(true); return; }   // pressed again: thrown back (with nothing stopped yet, it stays up)
  const cost = fcost(A.cost, 'barrier');
  if (!G.unlocked.barrier || player.cds.barrier > 0 || player.force < cost || G.mode !== 'play') return;
  // the cooldown only starts once the bubble drops, so uptime can never reach 100% (Ataru's −35% cooldown plus
  // mastery used to let a 4.5s, 80% bubble come back every 4.6s — permanent near-immunity)
  player.force -= cost; player.cds.barrier = A.cd * cdMul(stance(), 'barrier') + A.dur; trainAbility('barrier');
  player.barrierT = A.dur; player.barrierAt = G.gt; player.hush = false;   // (a blow in the first beat is thrown back: player/damage.js)
  const still = A.still;   // (TARN ODO's: everything near him stops, data/teachings.js)
  castGesture(still ? 'hush' : 'barrier', still ? 0.42 : 0.3);
  const pp = playerPos(), f = fwd();
  castFrom(castHands(), 0.06, pts => wardRaise(playerPos(), pts, f, A.radius, grandOf(lookLevel())));
  grandWard(pp, still ? 0xffd98a : WARD_BLUE, still ? still.r : A.radius, lookLevel());
  if (hooks.power) hooks.power('ward', still ? 0xffd98a : WARD_BLUE, still ? still.r : A.radius);   // co-op: the partner sees it go up
  G.shake = Math.max(G.shake, 0.3);
  if (still) breathStart();
  else { barrierShove(0.7, A.castKnock); S.push(); }   // CAST — a firm shove clears space around you as it goes up
  S.barrier();
  floater(pp, still ? 'HELD BREATH' : 'FORCE BARRIER', '#bfe8ff');
}

/* FORCE MEND — CHANNEL the Force inward to knit your wounds. A ~0.7s wind-up (a clear, committed "patch up in
   a safe window" beat) with a BLUE force glow + green healing motes, then a big restorative pulse on completion.
   Steep cost + long cooldown: deliberate, never a spammable regen. */
const MEND_CHANNEL = 0.7;
export function forceMend(){
  const A = abil('mend');
  const cost = fcost(A.cost, 'mend');
  if (!G.unlocked.mend || player.cds.mend > 0 || player.mendT > 0 || player.force < cost || G.mode !== 'play') return;
  if (player.hp >= maxHp()){ floater(playerPos(), 'UNHURT', '#7bffae'); return; }   // don't waste it at full health
  player.force -= cost; player.cds.mend = A.cd * cdMul(stance(), 'mend'); trainAbility('mend');
  player.mendT = player.mendMax = MEND_CHANNEL;   // begin the channel — the heal lands when it completes
  const pp = playerPos();
  spawnGroundShock(pp.clone().setY(0.1), 0x6fd0ff, 2.4, 0.55, 0.5);   // a BLUE force ring blooms as you start
  grandGather(pp, lookLevel(), 2.4, MEND_CHANNEL, 0.7);
  S.mend();   // the channel turns inward: a riser, a bowl, a heartbeat, and the world goes muffled (audio/force.js)
  floater(V3(pp.x, 1.0, pp.z), 'MENDING…', '#bfe8ff');
}
// the channel succeeded — knit the wound and erupt in green light
export function mendComplete(){
  if (!isGunner()) castGesture('mended', 0.5);   // up out of it, open-handed
  const pp = playerPos();
  const healed = Math.min(maxHp() - player.hp, Math.round(maxHp() * healFrac()));
  player.hp += healed;
  player.lastHurt = G.gt;   // mending resets the passive-regen delay window
  spawnGroundShock(pp.clone().setY(0.1), 0x53ff8c, 3.0, 0.5, 0.55);
  inkSprite({ pos: V3(pp.x, pp.y + 1.3, pp.z), shape: 'star', points: 4, sharp: 0.12, color: 0x53ff8c, size: [1.4, 3.6], life: 0.24, steps: 3, coreW: 0.4, rot: 0 });
  motes(V3(pp.x, pp.y, pp.z), 0x7bffae, 14, 0.6, { h: 2.2, delay: 0.25 });
  grandMend(pp, 0x53ff8c, lookLevel());   // (a gunner's is 1: nothing)
  sparks(V3(pp.x, pp.y + 1.2, pp.z), 0x7bffae, 10, 7, { dir: V3(0, 1, 0), cone: 0.8, life: 0.4, grav: -2 });
  screenFlash('radial-gradient(ellipse at center, rgba(80,255,140,.32), transparent 60%)', 0.5, 0.36);
  floater(V3(pp.x, 1.0, pp.z), '+' + healed, '#7bffae');
  if (isGunner()){ sfx(440, 0.35, 'sine', 0.13, 980); sfx(880, 0.3, 'sine', 0.08, 1500); }   // the Mando's bacta: a bright restorative chime
  else S.mendDone();   // the Jedi's Mend: a bowl and a choir bloom, and the world comes back in
}

/* FORCE JUDGEMENT — channel chain lightning through the front cone */
export function forceJudgement(){
  const A = abil('judge');
  const cost = fcost(A.cost, 'judge');
  if (!G.unlocked.judge || player.cds.judge > 0 || player.force < cost || G.mode !== 'play' || player.judgeT > 0) return;
  player.force -= cost;
  faceAbilityAim(A.range);   // aim the storm at the nearest foe
  player.cds.judge = A.cd * (stance().cdMult || 1); trainAbility('judge');
  player.judgeKind = 'judge'; player.judgeT = A.time;
  player.judgeTick = 0;
  player.judgeTargets = [];
  ensureJudgeLines();
  S.zap();
  G.shake = Math.max(G.shake, 0.25);
}
export function updateJudgement(dt){
  if (player.judgeT <= 0) return;
  const dark = player.judgeKind === 'lightning', A = abil(dark ? 'lightning' : 'judge');   // (a Sith's runs down the same channel: jedi/sith.js)
  player.judgeT -= dt;
  player.judgeTick -= dt;
  if (dark){ holdLightning(dt, A); if (player.judgeT <= 0) return; }
  if (player.judgeTick > 0) return;
  player.judgeTick = A.tick;
  const pp = playerPos(), aim = heroAim();   // re-read every tick: sweep the storm up and down as well as across
  const cosLim = Math.cos(A.angle);
  const found = [];
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    const d = e.group.position.distanceTo(pp);
    if (d < 0.01 || !inAim(e, aim, A.range, cosLim, 0.16)) continue;   // the arcs follow the crosshair: up into the air, down from it
    found.push({ e, d });
  }
  found.sort((a,b) => a.d - b.d);
  const up = !!(dark ? player.up.lightningUp : player.up.judgeUp);                                  // the FINAL upgrade — STORM OF JUDGEMENT
  const dmg = A.dmg * (stance().powerDmg || 1) * (up ? 1.9 : 1) * forcePower();
  const maxT = A.targets + (up ? 3 : 0);
  const tpos = [];
  const J = FORCE_FOES.judge;
  for (const { e } of found.slice(0, maxT)){
    // the nearest takes it whole, the links less; a skilled guard catches most of it and wears out; the rest lock up
    const part = (tpos.length ? J.link : 1) * (catchesStorm(e, pp.x, pp.z) ? J.through : 1) * (e.t.heavy ? J.heavy : 1);
    damageEnemy(e, dmg * part, null, 0, false, false, { power: 'judge' });
    tpos.push(chestPos(e));
  }
  if (tpos.length < maxT && bossInAim(aim, A.range, cosLim, 0.16)){
    damageBoss(dmg * (tpos.length ? J.link : 1));
    const bp = shared.boss.group.position;
    tpos.push(V3(bp.x, bp.y + 2.2, bp.z));
  }
  if (!tpos.length){   // nothing to chain to: the bolt lashes out along the aim (into the floor, or the open air), flickering about it
    const f = aim.dir, side = new THREE.Vector3(-f.z, 0, f.x).normalize();
    const end = alongAim(aim, A.range * 0.6);
    tpos.push(V3(end.x + side.x*rand(-1.2, 1.2), end.y + rand(-0.4, 0.5), end.z + side.z*rand(-1.2, 1.2)));
  }
  player.judgeTargets = tpos;
  S.arc(tpos[0], true);
}
