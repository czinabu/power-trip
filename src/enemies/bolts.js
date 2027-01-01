// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Blaster bolts (enemy and player) in flight.

import { finishShot, setOff } from '../player/trooper/setups.js';
import { domeStops } from '../player/trooper/abilities.js';
import { teamDomeStops } from '../fx/team-dome.js';
import { lightStops } from '../fx/front-props.js';
import * as THREE from 'three';
import { CFG } from '../data/config.js';
import { stamDelay } from '../player/stamina.js';
import { abil } from '../data/mastery.js';
import { FORCE_FOES } from '../data/force-foes.js';
import { scene } from '../engine/renderer.js';
import { sfx, S } from '../audio/sfx.js';
import { foeGun } from '../audio/guns.js';
import { V3, clamp, TMP } from '../utils.js';
import { floater, screenFlash } from '../fx/floaters.js';
import { shared, G, enemies, bolts, player, isGunner, isTrooper } from '../state.js';
import { duelHooks } from '../game/duel-hooks.js';
import { heroHitBand, suppressHero } from '../player/trooper/cover.js';
import { TROOPER } from '../data/trooper.js';
import { suppressFoes, foeShotHit, champHeadMul, squadPin } from './coverfight.js';
const SUPP = TROOPER.suppress;
const inBand = (h) => { const B = heroHitBand(); return h > B[0] && h < B[1]; };
import { SQUAD } from '../data/allies.js';
import { HEADSHOT_MULT } from '../data/mando.js';
import { fwd, playerPos, stance } from '../player/helpers.js';
import { damageEnemy, flinchEnemy, nearestEnemyInCone } from './damage.js';
import { markHit } from './marks.js';
import { damageBoss } from '../boss/boss.js';
import { FOCUS, addFocus } from '../player/jedi/focus.js';
import { spawnHitSpark, spawnParryFlash } from '../fx/vfx.js';
import { boltImpact, clashFlash } from '../fx/ink.js';
import { scorchSolid, scorchGround } from '../fx/scorch.js';
import { sweepSolids, sweepT } from '../world/collision.js';
import { matterOf, underfoot } from '../world/matter.js';
import { mandoWeapon, mandoGuarding, beskarBlock, boltDamage, hitMarker, beskarCatch } from '../player/mando/weapons.js';
import { BESKAR_PARRY, BESKAR_GUARD } from '../data/mando.js';
import { hurtPlayer } from '../player/damage.js';
import { deflectAnim, anticipateDeflect } from '../player/jedi/combat.js';
import { stopsBolts } from '../game/wood.js';
import { boltGuard } from '../data/force-level.js';
import { deflectPlayerBolt, guardImpact, isGuarding } from './duel.js';
import { bladePointNear } from '../player/jedi/clash.js';
import { sweepHit, headPos } from './bodyshape.js';
import { tutEvent } from '../game/tutor-bus.js';
import { airGuardLost, airParryOk } from '../player/mobility.js';
import { glideGuard, glideBlock } from '../player/jedi/leap.js';
import { masteryXp } from '../game/progression.js';
import { noteDefense } from '../game/readout.js';
import { pathParry } from '../game/jedi-path.js';
import { allySweep, hurtAlly, isFodder } from '../allies/squad.js';
import { civSweep } from '../game/civilians.js';
import { hooks } from '../net/run.js';
import { addFlow, flowShotHit } from '../player/gunner-flow.js';
import { gunHitDmg, gunHitAfter } from '../player/gun-moves.js';
import { creedHitMul } from '../game/creed.js';
import { guardUp } from '../player/helpers.js';
import { shotOpts, shotFlinch } from './shotreact.js';
import { SHOT_HIT } from '../data/gun-weight.js';
import { beastSweep } from '../beasts/wilds.js';
import { holdBolt, stepHeld, steerSent } from '../player/jedi/ward.js';
import { scorned } from '../game/aura.js';

/* ============================================================
   PROJECTILES — blaster bolts & boss orbs
   ============================================================ */
/* A bolt is drawn like the films' blaster fire, inked: a white-hot core inside a saturated colour sheath, wrapped in a
   thin dusky edge so it reads against bright skies too. b.mesh is the colour sheath, so everything that recolours a
   bolt (reflects, deflects) keeps working through b.mesh.material.color. */
const boltGeo = new THREE.CapsuleGeometry(0.075, 0.72, 3, 6);
const BOLT_R = 0.08;                               // a bolt's own thickness when it meets a body
const PREV = new THREE.Vector3(), HIT = new THREE.Vector3();
const boltCoreGeo = new THREE.CapsuleGeometry(0.034, 0.66, 3, 6);
const boltInkGeo = new THREE.CapsuleGeometry(0.1, 0.76, 3, 6);
const boltCoreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), toneMapped: false });   // over 1.0 → blooms
const boltInkMat = new THREE.MeshBasicMaterial({ color: 0x2a1a20, side: THREE.BackSide, transparent: true, opacity: 0.4, depthWrite: false });
export function boltMesh(color){
  const m = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  m.add(new THREE.Mesh(boltCoreGeo, boltCoreMat), new THREE.Mesh(boltInkGeo, boltInkMat));
  return m;
}
// src: who fired it (a foe, or the boss), so a deflect can send it back down the line (see redirect below)
export function fireBolt(pos, dir, speed, dmg, friendly, quiet, src){
  const m = boltMesh(friendly ? 0x66ccff : 0xff3322);
  m.position.copy(pos);
  m.quaternion.setFromUnitVectors(V3(0,1,0), dir.clone().normalize());
  scene.add(m);
  const b = { mesh: m, dir: dir.clone().normalize(), speed, dmg, friendly, life: 4, src };
  bolts.push(b);
  if (!friendly && src && src.nid != null && hooks.bolt) hooks.bolt(b);   // co-op: the other browser sees it too
  if (!quiet) S.foeShot(pos, foeGun(src, dmg > 20), comesAtMe(pos, b.dir));   // (the hero's, the squad's and a partner's shots play their own gun's sound instead)
  return b;
}
// a shot whose line runs past this hero, near enough to have been meant for them
function comesAtMe(from, dir){
  const pp = playerPos(), x = pp.x - from.x, z = pp.z - from.z, l = Math.hypot(dir.x, dir.z) || 1, t = (x * dir.x + z * dir.z) / l;
  return t > 0 && Math.abs(x * dir.z - z * dir.x) / l < 3;
}
/* REDIRECT — where a bolt off the blade goes. A timed parry sends it straight back at whoever fired it; a deflect off
   a moving blade goes back down the same line, scattered by how much the form trains for blaster fire (STANCES
   deflectScatter: Shien, the Form V variant built for it, sends it home dead on, Ataru is built for the duel and sprays
   it). A shooter that is gone, or behind you, gives way to the nearest foe ahead; with nobody there it flies back the
   way it came. The boss is never auto-aimed at: his own fire simply goes back the way it came. */
function redirect(b, parried){
  const s = b.src, pp = playerPos(), f = fwd();
  let tgt = s && s !== shared.boss && !s.dead && !s.converted && enemies.includes(s) ? s : null;
  if (tgt){ TMP.subVectors(tgt.group.position, pp).setY(0); if (TMP.lengthSq() > 0.01 && TMP.normalize().dot(f) < -0.2) tgt = null; }
  if (!tgt && s !== shared.boss){ const n = nearestEnemyInCone(40, 0.3); if (n && n !== shared.boss) tgt = n; }
  if (tgt){
    const g = tgt.group.position;
    b.dir.set(g.x, g.y + 1.3 * (tgt.t.scale || 1), g.z).sub(b.mesh.position).normalize();
  } else b.dir.negate();
  const sc = parried ? 0 : (stance().deflectScatter ?? 0.05);
  if (sc){
    const a = (Math.random() * 2 - 1) * sc, c = Math.cos(a), sn = Math.sin(a), x = b.dir.x;
    b.dir.x = x * c - b.dir.z * sn; b.dir.z = x * sn + b.dir.z * c;
    b.dir.y += (Math.random() * 2 - 1) * sc * 0.3; b.dir.normalize();
  }
  b.mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), b.dir);
}
// a body this bolt's step (a → z) reaches before the wall it ends on: a foe (or a duel's other fighter, or the boss) for a
// friendly bolt, which then stops at the wall's face (its body sweep runs up to there); the hero for a hostile one, which
// is put at its nearest point to the hero so the guard and the hit below judge it there
const _seg = new THREE.Vector3();
function bodyBefore(b, a, z){
  if (b.ghost) return false;
  if (b.friendly){
    for (const e of enemies) if (!e.dead && !e.converted && sweepHit(e, a, z, BOLT_R)) return true;
    if (b.pvpOut && G.duel && duelHooks.bodies) for (const o of duelHooks.bodies()) if (segCylinder(a, z, o.pos, o.r + BOLT_R, o.pos.y, o.pos.y + o.h) >= 0) return true;
    const B = shared.boss;
    return !!(B && B.hp > 0 && !b.ally && segCylinder(a, z, B.group.position, 1.6, B.group.position.y, B.group.position.y + 3.4) >= 0);
  }
  const pp = playerPos(), hx = pp.x, hy = pp.y + 1.4, hz = pp.z;
  _seg.subVectors(z, a);
  const L2 = _seg.lengthSq();
  if (L2 < 1e-6) return false;
  const t = clamp(((hx - a.x) * _seg.x + (hy - a.y) * _seg.y + (hz - a.z) * _seg.z) / L2, 0, 1);
  if (t <= 0.001 || t >= 1) return false;   // (the hero is behind this step, or the wall is nearer: the bolt is stopped there)
  const cx = a.x + _seg.x * t, cy = a.y + _seg.y * t, cz = a.z + _seg.z * t;
  if (Math.hypot(cx - hx, cz - hz) > 1.2 || Math.abs(cy - hy) > 1.7) return false;
  z.set(cx, cy, cz);
  return true;
}
// floor under a spot? Not down a hole in it (game/journey.js), nor past the arena's edge, where a deck ends over nothing
const overFloor = (x, z) => Math.abs(x) < shared.arenaHalf + 1 && Math.abs(z) < (shared.arenaHalfZ || shared.arenaHalf) + 1
  && !(shared.pit && Math.hypot(x - shared.pit.x, z - shared.pit.z) < shared.pit.r);
export function updateBolts(dt){
  const pp = playerPos();
  const BG = boltGuard(), RD = 2.6 + BG.reach;   // the blade's front and reach against fire, this frame
  for (let i = bolts.length-1; i >= 0; i--){
    const b = bolts[i];
    if (b.held){ if (!stepHeld(b, dt)){ scene.remove(b.mesh); bolts.splice(i, 1); } continue; }   // stopped in the air by a FORCE BARRIER (player/jedi/ward.js)
    if (b.to) steerSent(b);
    b.life -= dt;
    PREV.copy(b.mesh.position);   // where it was last frame: friendly bolts sweep the whole step for bodies
    b.mesh.position.addScaledVector(b.dir, b.speed * dt);
    let kill = b.life <= 0;
    // COVER — a bolt (either side) that meets a real wall/pillar/crate on this frame's step is stopped there, same
    // convention as segBlockedBySolids (shallow climbable steps don't block). The whole step is swept, not just where
    // the bolt ends up: a fast bolt covers a metre a frame and used to skip straight through a thin wall. Makes cover
    // matter for fire, not just movement.
    if (!kill){
      const p = b.mesh.position, c = sweepSolids(PREV.x, PREV.y, PREV.z, p.x, p.y, p.z, 0);
      if (c){
        p.lerpVectors(PREV, p, sweepT);
        // ...unless a body stands between the bolt and the wall on this same step (a fast bolt on a slow frame crosses both
        // at once): then it stops where that body is, for the checks below, and meets the wall next frame if it misses
        if (!bodyBefore(b, PREV, p)){
          kill = true;
          const at = V3(p.x, p.y, p.z);
          spawnHitSpark(at, b.friendly ? 0x6fd0ff : 0xff5a3a, 0.8);
          S.boltImpact(at, matterOf(c));
          scorchSolid(c, at);   // a burn on the cover it struck
        }
      }
      const bx = b.mesh.position.x, bz = b.mesh.position.z, by = b.mesh.position.y;
      // a walled room (the sandbox rooms): a bolt stops on the wall it reaches, never flies on through it
      if (!kill && shared.arenaWalled){
        const wx = shared.arenaHalf + 0.6, wz = (shared.arenaHalfZ || shared.arenaHalf) + 0.6;
        if (Math.abs(bx) > wx || Math.abs(bz) > wz){
          kill = true;
          const ix = clamp(bx, -wx, wx), iz = clamp(bz, -wz, wz);
          spawnHitSpark(V3(ix, by, iz), b.friendly ? 0x6fd0ff : 0xff5a3a, 0.8);
          S.boltImpact(V3(ix, by, iz));
        }
      }
      // THE FLOOR: a shot that comes down short bursts on it (unless a body stood in the way: the checks below)
      if (!kill && by < 0 && PREV.y >= 0 && overFloor(bx, bz)){
        const p = b.mesh.position; p.lerpVectors(PREV, p, PREV.y / Math.max(1e-4, PREV.y - by)); p.y = 0.02;
        if (!bodyBefore(b, PREV, p)){
          kill = true;
          const at = p.clone();
          spawnHitSpark(at, b.friendly ? 0x6fd0ff : 0xff5a3a, 0.7);
          S.boltImpact(at, underfoot(at));
          scorchGround(at, 0.55, { heat: 0.6, strength: 0.6, reach: 0.3 });
        }
      }
    }
    // a hostile bolt that meets one of the hero's squadmates on the way stops in it (allies/squad.js)
    if (!kill && !b.friendly && domeStops(b.mesh.position)) kill = true;   // the ARC trooper's bubble shield (player/trooper/abilities.js)
    if (!kill && !b.friendly && teamDomeStops(b.mesh.position)) kill = true;   // a team-up's SHIELD DOME (fx/team-dome.js)
    if (!kill && b.friendly && lightStops(PREV, b.mesh.position)) kill = true;   // the wall of light in front of a row of theirs (fx/front-props.js)
    // HUMAN SHIELD — a foe hanging in a hero's Force grasp (or a Mando's clinch) is a body in the line of fire: the bolt
    // stops in it and burns it, whoever's side fired it (shieldSweep below)
    if (!kill && !b.friendly){
      const sh = shieldSweep(PREV, b.mesh.position, b);
      if (sh){
        b.mesh.position.lerpVectors(PREV, b.mesh.position, sh.t);
        if (sh.mine) shieldHit(sh.e, b);
        else b.bxd = true;   // co-op: the partner holds it, so their copy of this bolt lands the hit; this one only stops in it
        kill = true;
        boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir);
      }
    }
    if (!kill && !b.friendly){
      const ah = allySweep(PREV, b.mesh.position, BOLT_R);
      if (ah){
        b.mesh.position.lerpVectors(PREV, b.mesh.position, ah.t);
        hurtAlly(ah.ally, b.dmg, b.mesh.position, b); kill = true;
        boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir); S.boltImpact(b.mesh.position, 'armor');
      }
    }
    // ...or a beast, which it wasn't meant for as often as not: it stops in it, and the beast knows who fired (beasts/wilds.js)
    if (!kill && !b.friendly){
      const w = beastSweep(PREV, b.mesh.position, BOLT_R, b.src);
      if (w){
        b.mesh.position.lerpVectors(PREV, b.mesh.position, w.t); kill = true;
        if (!w.e.net) damageEnemy(w.e, b.dmg, b.dir.clone(), 3, false, false, { ally: true, foe: b.src && !b.src.dead && b.src.group ? b.src : null, wild: !(b.src && b.src.group) });
        boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir); S.boltImpact(b.mesh.position, 'robe');
      }
    }
    // ...and one that meets someone being got out (a hold's evacuees) stops in them: they go down (game/civilians.js)
    if (!kill && !b.friendly && !b.ghost){
      const ch = civSweep(PREV, b.mesh.position, BOLT_R);
      if (ch){
        b.mesh.position.lerpVectors(PREV, b.mesh.position, ch.t);
        ch.c.hit(b, 'bolt'); kill = true;
        boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir); S.boltImpact(b.mesh.position, 'robe');
      }
    }
    if (!kill && !b.friendly){
      const d = b.mesh.position.distanceTo(V3(pp.x, b.mesh.position.y, pp.z));
      // VERTICAL proximity to your torso — a bolt sailing past the BASE of a ledge you're standing on
      // must NOT touch you up top (and you can't block/deflect one that isn't at your height).
      const dy = Math.abs(b.mesh.position.y - (pp.y + 1.4));
      const near = dy < 1.7;
      // (the Jedi's front against fire widens, and his blade reaches further out, with his Force Level and the form's
      // mastery: data/force-level.js GUARD_GROWTH)
      const facing = TMP.subVectors(b.mesh.position, pp).setY(0).lengthSq() > 0.001 && TMP.normalize().dot(fwd()) > BG.arc;
      // DEFLECT requires either an active swing (the blade is moving) or a freshly-timed parry click.
      // Holding block only ABSORBS the bolt — it does not send it back.
      // MID-AIR in a fight the guard can't hold a bolt (Ataru keeps its timed parry), but for a guard held up in a
      // glide (jedi/leap.js glideGuard): player/mobility.js
      const airOk = airParryOk();
      // SORESU's held guard sends bolts home too, over a wider front, walking or standing (STANCES.soresu guardDeflect)
      const gd = !isGunner() ? stance().guardDeflect : 0;
      const guardSend = !!gd && near && guardUp() && (!airGuardLost() || glideGuard()) && player.stam > 0
        && TMP.subVectors(b.mesh.position, pp).setY(0).lengthSq() > 0.001 && TMP.normalize().dot(fwd()) > -gd;
      // SHIEN's SPIN ADVANCE: the wheeling blade catches a bolt from any side and sends it home (player/mobility.js)
      const spinSend = near && !isGunner() && player.spinGuardUntil > G.gt;
      // (practice wood, and a vibrosword, stop one and can't send it back: a timed tap stops it like a held guard, for nothing)
      const stops = stopsBolts(), tapped = stops && near && facing && player.parryT > 0 && airOk;
      const deflecting = !stops && near && ((facing && (player.atkT > 0 || player.parryT > 0) && airOk) || guardSend || spinSend);
      const parried = !stops && near && facing && player.parryT > 0 && airOk;
      // THE BESKAR GUARD — the vambrace held up (mando/weapons.js mandoGuarding) STOPS a bolt from the front: no return
      // (that is the timed tap just below). Each one costs stamina; run dry and it goes through the arm.
      const guarding = near && mandoGuarding() && player.stam > 0   // lowered while the blaster fires
        && TMP.subVectors(b.mesh.position, pp).setY(0).lengthSq() > 0.001 && TMP.normalize().dot(fwd()) > BESKAR_GUARD.bolts;
      // BESKAR PARRY — a freshly-timed RMB tap (mando/weapons.js beskarPress): the bare vambrace RICOCHETS the bolt
      // straight back at its shooter, free of stamina. Any gun, in the air too.
      const beskar = near && facing && G.hero === 'mando' && player.beskarT > 0;
      // bolt-ABSORB (no reflect) is the other defensive guard — Jedi (any stance) or the Mando DARKSABER. DUAL/DISRUPTOR
      // bracing is offensive-only and lets bolts straight through.
      const blocking = tapped || near && facing && guardUp() && (!airGuardLost() || glideGuard()) && player.stam > 0 && (!isGunner() || player.weapon === 'darksaber');
      // a certain catch is about to land: let the blade start its flourish early (jedi/combat.js anticipateDeflect)
      if (!b.anticip && near && facing && d > RD && d < RD + b.speed * 0.14){ b.anticip = true; anticipateDeflect(b.mesh.position, (d - RD + 0.1) / b.speed); }
      // a perfect parry is about to land (the window will still be open when it arrives): the reward's implosion rises
      // into the hit so it peaks on the exact frame (audio/saber.js parryRise)
      if (!stops && !b.rise && near && facing && airOk && d > RD && d < RD + b.speed * 0.2){
        const eta = (d - RD) / b.speed;
        if (eta > 0.04 && (player.parryT >= eta || (G.hero === 'mando' && player.beskarT >= eta))){ b.rise = true; S.parryRise(b.mesh.position, eta); }
      }
      if (d < FORCE_FOES.barrier.reach && near && player.barrierT > 0){
        // FORCE BARRIER: it stops in the air, from any side, and waits to be thrown back (player/jedi/ward.js)
        if (!holdBolt(b)){ kill = true; b.pvpRes = 'blocked'; }
      } else if (d < RD && deflecting){
        deflectAnim(b.mesh.position);   // the blade moves to meet it (skipped mid-swing: the cut is already there)
        if (parried) player.parryT = 0;
        // the guard pays for the catch: Soresu's held guard a little, Makashi (no answer to blasters) dearly
        const dsm = stance().deflectStamMul || 0;
        if (spinSend && !parried) tutEvent('spinSend');
        if (guardSend && player.stepGuardUntil > G.gt) tutEvent('guardStep');   // SORESU's step (jedi/form-dodge.js)
        if (!parried && !spinSend && (guardSend || dsm)){ player.stam = Math.max(0, player.stam - (guardSend ? 7 * (stance().blockStamMul || 1) : 0) - 3 * dsm); player.stamDelay = stamDelay(); }
        b.friendly = true; b.deflected = true; b.speed *= 1.4; b.dmg = parried ? 42 : 22 * (stance().deflectDmg || 1);   // (Shien sends its deflects home harder)
        b.pvpRes = parried ? 'parried' : 'deflected';
        // it leaves from the blade itself (it was caught a touch early, so the catch reads at the saber, not in the air)
        if (bladePointNear(b.mesh.position, HIT)) b.mesh.position.copy(HIT);
        redirect(b, parried);
        b.mesh.material.color.setHex(stance().blade);
        if (parried){
          player.force = clamp(player.force + 8 + player.up.parryForce + (stance().parryRefund || 0), 0, CFG.player.maxForce);
          pathParry();   // GUARDIAN (game/jedi-path.js)
          G.hitstop = Math.max(G.hitstop, 0.05);
          G.shake = Math.max(G.shake, 0.15);
          spawnParryFlash(V3(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z), 0xffd24a);
          screenFlash('radial-gradient(ellipse at center, rgba(255,230,150,.1), transparent 40%)', 0.3, 0.12);
          S.boltParry(b.mesh.position); floater(pp, 'PARRY!', '#ffe27a'); if (G.stats) G.stats.parries++; noteDefense('parries', null, { src: b.src }); masteryXp('boltParry');
        } else { if (!glideBlock(b.mesh.position)) clashFlash(b.mesh.position.clone(), stance().blade, false); S.deflect(b.mesh.position); floater(pp, 'DEFLECT', '#7fd4ff'); if (G.stats) G.stats.deflects++; noteDefense('deflects', null, { src: b.src }); }
        tutEvent('deflect');
        addFocus(parried ? FOCUS.gainParry : FOCUS.gainDeflect);   // deflecting fire feeds the flow
      } else if (d < 2.5 && beskar){
        b.friendly = true; b.speed *= BESKAR_PARRY.speed; b.dmg = Math.max(BESKAR_PARRY.min, Math.round(b.dmg * BESKAR_PARRY.dmg));
        b.beskar = true; b.flinch = 1.2; b.pvpRes = 'parried';   // a ricochet staggers whoever it hits
        redirect(b, true);   // home to the shooter (or the nearest foe ahead)
        b.mesh.material.color.setHex(0xffd08a);
        beskarCatch(b);
        S.boltParry(b.mesh.position); floater(pp, 'RICOCHET!', '#ffd08a');
        if (G.stats) G.stats.parries++; noteDefense('parries', null, { src: b.src }); masteryXp('boltParry');
        addFocus(FOCUS.gainParry);
        addFlow('ricochet');   // HUNTER'S EYE (player/gunner-flow.js)
      } else if (d < 2.2 && guarding){
        // stopped dead on the vambrace: gold sparks off the beskar, nothing sent back
        player.stam = Math.max(0, player.stam - BESKAR_GUARD.bolt * player.up.blockStam);
        player.stamDelay = stamDelay();
        beskarBlock(); b.pvpRes = 'blocked';
        floater(pp, 'BLOCK', '#ffd08a'); noteDefense('blocks', null, { src: b.src });
        tutEvent('guardBlock');
        kill = true;
      } else if (d < 2.2 + BG.reach && blocking){
        // absorbed on the guard — costs stamina, no reflection
        deflectAnim(b.mesh.position);
        if (!tapped){ player.stam = Math.max(0, player.stam - 7 * player.up.blockStam * (stance().blockStamMul || 1) * (stance().deflectStamMul || 1)); player.stamDelay = stamDelay(); }
        if (!glideBlock(b.mesh.position)) spawnHitSpark(b.mesh.position.clone(), stance().blade, 0.8);
        G.shake = Math.max(G.shake, 0.12);
        S.block(b.mesh.position); floater(pp, 'BLOCK', '#9cc8e8'); noteDefense('blocks', null, { src: b.src }); b.pvpRes = 'blocked';
        kill = true;
      } else if (d < 1.2 && inBand(b.mesh.position.y - pp.y) && !(player.slideT > 0 && b.mesh.position.y > pp.y + 0.8)){   // a slide ducks under fire · ducked behind low cover, it flies over (trooper/cover.js)
        b.pvpRes = !b.pvp && scorned(b.mesh.position, b.dir) ? 'blocked' : hurtPlayer(b.dmg, b.mesh.position, false, false, false, { src: b.src, arc: BG.arc }); kill = true;   // (the Mandalorian walking at them: game/aura.js)
        boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir);
        if (isTrooper()){ suppressHero(SUPP.onHero.perHit); b.suppd = true; }
      }
      // SUPPRESSION (the ARC trooper): fire tearing past him shakes him (trooper/cover.js)
      if (!kill && !b.suppd && d < SUPP.onHero.near && near && isTrooper()){ b.suppd = true; suppressHero(SUPP.onHero.perBolt); }
      // a near miss tears past your ear, as it goes by (never one that lands, or that the blade sends back)
      if (!kill && !b.friendly && !b.whiz && d < 3.4 && near && (pp.x - b.mesh.position.x) * b.dir.x + (pp.z - b.mesh.position.z) * b.dir.z <= 0){ b.whiz = true; S.whiz(b.mesh.position); }
    } else if (!kill && b.friendly && !b.ghost){   // (a ghost is the partner's shot, only drawn here: their browser does the damage)
      // the bolt hits the FIRST body along its flight this frame, exactly where that body is (bodyshape.js): legs, arms
      // and shoulders count, the gap beside a foe doesn't, and only the head itself is a headshot
      let foe = null, hit = null, onBody = false;
      // DUEL MODE: a shot sent to the other fighters stops on their body here (it only flies on this screen: theirs judges it)
      if (b.pvpOut && G.duel && duelHooks.bodies){
        for (const o of duelHooks.bodies()){
          const t = segCylinder(PREV, b.mesh.position, o.pos, o.r + BOLT_R, o.pos.y, o.pos.y + o.h);
          if (t >= 0){ b.mesh.position.lerpVectors(PREV, b.mesh.position, t); boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir); kill = onBody = true; break; }
        }
      }
      if (b.playerShot && isTrooper()) suppressFoes(b);   // the ARC trooper's fire pins what it tears past (enemies/coverfight.js)
      for (const e of enemies){
        if (onBody) break;   // (stopped on a duel fighter's body, above)
        if (e.dead || e.converted) continue;
        if (b.ally && !isFodder(e) && b.mark !== e) continue;
        if (b.hitSet && b.hitSet.has(e)) continue;   // a piercing shot is already through this one (player/gun-moves.js)   // a squadmate's fire leaves the duellists to you, unless you ordered it on one (data/allies.js)
        const h = sweepHit(e, PREV, b.mesh.position, BOLT_R);
        if (h && (!hit || h.t < hit.t)){ hit = h; foe = e; }
      }
      const bp = shared.boss && shared.boss.hp > 0 && (!b.ally || b.mark === shared.boss) && !onBody ? shared.boss.group.position : null;
      const bossT = bp ? segCylinder(PREV, b.mesh.position, bp, 1.6, bp.y, bp.y + 3.4) : -1;
      if (foe && !(bossT >= 0 && bossT < hit.t)){
        const e = foe;
        b.mesh.position.lerpVectors(PREV, b.mesh.position, hit.t);   // the impact shows where it struck
        if (b.ally && squadBoltTurned(e, b)){ kill = true;   // SUPPRESS on a saber: turned on its blade, but it has to stand there and do it
        } else if (b.ally){
          // a squadmate's bolt: plain damage, a small rock, nothing for the hero's streak or Focus (enemies/damage.js)
          damageEnemy(e, b.dmg, b.dir, 3, false, false, { ally: true, by: b.ally, keep: b.keep, pin: b.pin || !!(b.ally && (b.ally.spec ? b.ally.spec.pins : b.ally.def && b.ally.def.pins)) }); kill = true;   // (pin: the ARC trooper's heavy, or anyone on a GUN LINE: allies/stations.js)
          if (b.marked) setOff(e, b.dir, b);   // SET OFF: the trooper's clones on the foe he put them on (player/trooper/setups.js)
          if (b.guard && !e.dead && isGuarding(e)) guardImpact(e, b.guard);   // a flanker wears its guard down (data/trooper.js flank)
          markHit(e.group, b.mesh.position, b.dir, 'scorch');   // the bolt leaves its scorch (enemies/scars.js)
          if (b.src && b.src.group && !b.src.guardian && !e.dead){ e.avenge = b.src; e.avengeT = G.gt + SQUAD.avengeFor; e.allyCheck = 0; }   // the trooper it hit may turn on whoever shot it (allies/squad.js foeAllyTarget)
          boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir);
        } else if (!deflectPlayerBolt(e, b)){   // a saber duellist bats it straight back at you (duel.js)
          let dmg = boltDamage(b);   // range falloff
          const isHead = hit.head;
          if (isHead){
            dmg *= (b.breath ? null : champHeadMul(e)) ?? HEADSHOT_MULT;   // (STEADY BREATH finds the head even of a gunman keeping it down)   // (a named gunman against the trooper keeps his head down: enemies/coverfight.js)
            const hp = headPos(e, HIT);
            spawnHitSpark(V3(hp.x, hp.y + 0.1, hp.z), 0xffd24a, 1.5);
            floater(V3(hp.x, hp.y + 0.45, hp.z), 'HEADSHOT', '#ffd24a');
            if (b.playerShot){ tutEvent('headshot'); addFlow('head'); }   // HUNTER'S EYE (player/gunner-flow.js; the Mando's table only)
            sfx(1900, 0.08, 'square', 0.05, 420); S.blastHit(b.mesh.position, 1.4); G.hitstop = Math.max(G.hitstop, 0.04); G.shake = Math.max(G.shake, 0.18);
          }
          if (b.playerShot) dmg = gunHitDmg(b, e, isHead, dmg) * creedHitMul(e);   // the gun's signature move (player/gun-moves.js: QUICKDRAW); NO QUARTER, NO PRISONERS (game/creed.js)
          damageEnemy(e, dmg, b.dir, 6, false, false, SHOT_HIT[b.gun] ? shotOpts(e, b, hit) : b.deflected || b.playerShot ? { deflected: !!b.deflected, shot: !!b.playerShot } : undefined); flinchEnemy(e, b.dir, SHOT_HIT[b.gun] ? shotFlinch(b) : b.flinch || 0.4); kill = true;   // (deflected, shot: what a raid boss's sunder bar reads, boss/roles.js)
          if (isHead && b.playerShot && (e.dead || e.netKillT === G.gt)) addFlow('headKill');
          if (b.pierce > 0){ b.pierce--; (b.hitSet || (b.hitSet = new Set())).add(e); kill = false; }   // OVERCHARGE, PLANT, STEADY BREATH: on into the next body   // bolts make foes recoil (a heavy gun's, or a ricochet, harder)
          if (b.playerShot && isTrooper()){ foeShotHit(e, b); flowShotHit(e, b.dir); finishShot(e, b.dir); }   // (BATTLE RHYTHM: a flank)
          markHit(e.group, b.mesh.position, b.dir, 'scorch', { heavy: dmg >= 30 });   // a scorch where it struck; a helmet cracks (enemies/scars.js)
          if (!isHead) boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir);
          if (b.playerShot){ if (G.stats) G.stats.shotsHit++; hitMarker(e.dead ? 'kill' : (isHead ? 'head' : 'hit')); gunHitAfter(b, e, isHead); }
        }
      } else if (bossT >= 0){
        b.mesh.position.lerpVectors(PREV, b.mesh.position, bossT);
        let dmg = boltDamage(b);   // range falloff
        if (b.ally && b.keep) dmg = shared.boss.hp > shared.boss.maxHp * b.keep ? dmg : 0;   // (the trooper's squad: the last of it is the hero's)
        const isHead = !b.ally && b.mesh.position.y >= bp.y + 2.4;
        if (isHead){ dmg *= 1.8; floater(V3(bp.x, 3.0, bp.z), 'HEADSHOT', '#ffd24a'); sfx(1900,0.08,'square',0.06,420); }
        if (dmg > 0) damageBoss(dmg); kill = true;
        markHit(shared.boss.group, b.mesh.position, b.dir, 'scorch');
        boltImpact(b.mesh.position, b.mesh.material.color.getHex(), b.dir);
        if (b.playerShot){ if (G.stats) G.stats.shotsHit++; hitMarker(shared.boss.hp <= 0 ? 'kill' : (isHead ? 'head' : 'hit')); }
      }
    }
    if (b.bid && !b.bxd && (kill || b.friendly) && hooks.bx) hooks.bx(b);   // co-op: spent or turned here, so the other copy goes
    if (b.pvp && b.pvpRes && duelHooks.boltDone) duelHooks.boltDone(b, b.pvpRes);   // DUEL MODE: a foe's bolt, judged here (net/pvp.js)
    if (kill){ scene.remove(b.mesh); bolts.splice(i,1); }
  }
}
// the trooper's SUPPRESS on a saber duellist: a squadmate's bolt is turned on the blade (harmless: it goes wide), and
// turning them keeps it standing there (enemies/coverfight.js squadPin). True when it was
function squadBoltTurned(e, b){
  if (!(b.hold || b.help) || !e.dp || !e.dp.deflect || !isGuarding(e)) return false;
  if (b.hold) squadPin(e);   // (help: covering fire of their own accord, allies/minds.js: turned, and that is all)
  e.arcFlash = 0.4;
  spawnHitSpark(b.mesh.position.clone(), e.t.eye, 0.6); S.deflect(b.mesh.position);
  return true;
}
/* HUMAN SHIELD — the first held body along a hostile bolt's step this frame: { e, t, mine }, or null. A body counts while
   it is 'grasped': a Jedi's Force grasp (player/jedi/grasp.js) or a Mando's clinch (player/mando/melee.js), this hero's or
   the co-op partner's. Only the browser that holds it lands the damage (mine), so a bolt both browsers fly never hurts it
   twice: the host's own holds carry no heldAt stamp (net/foes.js), and on the guest a puppet it holds is e.held. */
function shieldSweep(a, c, b){
  let best = null;
  for (const e of enemies){
    if (e.dead || e.converted || e.state !== 'grasped' || e === b.src) continue;   // (never the shooter's own body)
    const h = sweepHit(e, a, c, BOLT_R + CFG.abilities.grasp.shieldPad);   // (dangling arms and a swinging body cover a little more than it stands in)
    if (h && (!best || h.t < best.t)) best = { e, t: h.t, mine: e.net ? !!e.held : e.heldAt == null };
  }
  return best;
}
// a hostile bolt burns the body held up in its way: real damage (at least shieldMin, so a training dummy's soft shots
// still bite), a scorch, a rock in the hold, and the kill is the holder's. It stays in the grasp (no knockdown).
function shieldHit(e, b){
  const A = CFG.abilities.grasp, pos = b.mesh.position;
  const dmg = Math.max(A.shieldMin, b.dmg * A.shieldMul);
  if (!e.shieldShown){ e.shieldShown = true; floater(V3(e.group.position.x, e.group.position.y + 2.1, e.group.position.z), 'HUMAN SHIELD', '#ffb37a'); }
  damageEnemy(e, dmg, b.dir, 6, false, false, { bodyShield: true, at: pos.clone() });
  markHit(e.group, pos, b.dir, 'scorch');
  S.blastHit(pos, 1);
}
// where segment a→b first enters an upright cylinder (centre c, radius r, y0..y1): 0..1, or -1 if it doesn't
function segCylinder(a, b, c, r, y0, y1){
  const ax = a.x - c.x, az = a.z - c.z, dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y;
  const qa = dx * dx + dz * dz, qb = 2 * (ax * dx + az * dz), qc = ax * ax + az * az - r * r;
  let t0 = 0, t1 = 1;
  if (qa < 1e-9){ if (qc > 0) return -1; }
  else { const disc = qb * qb - 4 * qa * qc; if (disc < 0) return -1; const q = Math.sqrt(disc); t0 = Math.max(0, (-qb - q) / (2 * qa)); t1 = Math.min(1, (-qb + q) / (2 * qa)); }
  if (Math.abs(dy) < 1e-9){ if (a.y < y0 || a.y > y1) return -1; }
  else { let s0 = (y0 - a.y) / dy, s1 = (y1 - a.y) / dy; if (s0 > s1){ const k = s0; s0 = s1; s1 = k; } t0 = Math.max(t0, s0); t1 = Math.min(t1, s1); }
  return t0 <= t1 ? t0 : -1;
}
export function updateOrbs(dt){ /* orbs retired in favor of force lightning */ }
