// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SABER FINISHERS: a broken guard turns the next attack into the form's finishing move (data/finishers.js). The
// finisher is a run of the form's own cuts played back to back (anim/saber.js poses each one from finBeat), the foe held
// in its stagger until the last blow. It never locks the foe to the hero, so it works the same in co-op and in a crowd.
// Also the cue that shows when one is on: a saber hilt over the foe the next attack would finish.

import { earnForce } from './earn.js';
import * as THREE from 'three';
import { CFG } from '../../data/config.js';
import { FINISHER, FINISHERS, EDGES } from '../../data/finishers.js';
import { FORM_OF } from '../../data/poses.js';
import { CUT_ANGLE, SWING_PATTERNS } from '../../data/stances.js';
import { anglePattern, pickCut } from './cutaim.js';
import { DUEL } from '../../data/duel.js';
import { scene } from '../../engine/renderer.js';
import { sfx, S } from '../../audio/sfx.js';
import { hush } from '../../audio/engine.js';
import { MUSIC } from '../../audio/music.js';
import { V3, clamp } from '../../utils.js';
import { burst } from '../../fx/particles.js';
import { floater, screenFlash } from '../../fx/floaters.js';
import { spawnHitSpark } from '../../fx/vfx.js';
import { sparks, clashFlash, clashSparks } from '../../fx/ink.js';
import { shared, G, enemies, player, isGunner } from '../../state.js';
import { fwd, playerPos, stance, maxStam } from '../helpers.js';
import { damageEnemy, hitReact } from '../../enemies/damage.js';
import { damageBoss } from '../../boss/boss.js';
import { bladeGives } from '../../enemies/duel-ground.js';
import { CONTACT } from '../../data/movement.js';
import { bodyHeight, bodyRadius } from '../../enemies/bodyshape.js';
import { scarBody, severLimbs } from '../../enemies/scars.js';
import { CUTS } from '../../data/cuts.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { hooks } from '../../net/run.js';
import { addFocus, FOCUS } from './focus.js';
import { addFury } from './fury.js';
import { throwOffSaber } from './offthrow.js';
import { addPosture } from '../../enemies/duel.js';
import { killAhead, bigFoe, lastFoe } from '../../engine/killcam.js';
import { woodOn } from '../../game/wood.js';

const FIN = FINISHER;
const isDark = () => isGunner() && player.weapon === 'darksaber';
// the hero can finish with a blade in hand: the Jedi's saber, or the Mando's darksaber
const bladeHero = () => !isGunner() || player.weapon === 'darksaber';
export const finisherForm = () => isDark() ? 'darksaber' : (FORM_OF[G.stance] || 'niman');
export const finisherDef = (form = finisherForm()) => FINISHERS[form] || FINISHERS.niman;

/* WHO CAN BE FINISHED: a blade foe with a posture bar (or the brute), reeling right now, not already being finished */
export const finishType = (e) => !!(e && e.t && !e.t.ranged && !e.t.fly && (FIN.types[e.type] || e.warbringer || e.champion || e.t.staff || e.t.weapon === 'saber'));
export const canFinish = (e) => !!(e && !e.t?.beast && !e.dead && !e.converted && e.state === 'stagger' && finishType(e) && !(e.finUntil > G.gt));
// the tough ones survive it (data/finishers.js FINISHER.survive)
const toughFoe = (e) => !!(e === shared.boss || e.rank === 'master' || e.champion || e.warbringer);
const bossOpen = (b) => !!(b && b.hp > 0 && (b.state === 'vulnerable' || b.state === 'stunned'));

/* the foe the next attack would finish: reeling, in reach (past its body) and square in front of you; the nearest */
export function finishTarget(){
  if (!bladeHero() || G.mode !== 'play' || shared.saberProj || shared.offProj) return null;
  const pp = playerPos(), f = fwd();
  let best = null, bd = 1e9;
  const look = (e, extra) => {
    const dx = e.group.position.x - pp.x, dz = e.group.position.z - pp.z, dy = e.group.position.y - pp.y;
    if (Math.abs(dy) > 1.8) return;
    const d = Math.hypot(dx, dz), gap = d - extra;
    if (gap > FIN.reach || (d > 0.4 && (dx * f.x + dz * f.z) / d < FIN.cone)) return;
    if (gap < bd){ bd = gap; best = e; }
  };
  for (const e of enemies) if (canFinish(e)) look(e, bodyRadius(e));
  if (bossOpen(shared.boss) && !(shared.boss.finUntil > G.gt)) look(shared.boss, 1.0);
  return best;
}

// keep the foe reeling until the finisher is through (on a co-op guest, the host is asked to: net/foefire.js hooks.hold)
function hold(e, t){
  e.finUntil = G.gt + t;
  if (e === shared.boss){ if (!e.net) e.st = Math.max(e.st || 0, t); return; }
  if (e.net){ if (hooks.hold) hooks.hold(e, t, 0, true); return; }
  e.state = 'stagger'; e.st = Math.max(e.st || 0, t); e.stumble = 0;
}

/* a duellist of high rank may slip the window before the blade arrives (data/finishers.js FINISHER.escape) */
function slipChance(e){
  if (e.net || e === shared.boss) return 0;   // (the host's foes decide their own fate)
  const E = FIN.escape;
  return Math.max(e.champion ? E.champion : 0, E[e.rank] || 0);
}
function slip(e){
  const g = e.group, pp = playerPos();
  const dx = g.position.x - pp.x, dz = g.position.z - pp.z, l = Math.hypot(dx, dz) || 1;
  g.position.x += dx / l * 1.6; g.position.z += dz / l * 1.6;
  e.state = 'recover'; e.st = 0.35; g.rotation.x = 0;
  e.finUntil = G.gt + 1.2;   // (no second try off the same break)
  floater(V3(g.position.x, g.position.y + 2, g.position.z), 'SLIPPED FREE', '#ffb36a');
  burst(V3(g.position.x, 0.4, g.position.z), 0xbfb6a8, 6, 4, 3);
  sfx(520, 0.08, 'triangle', 0.05, 260);
}

// practice blades (game/wood.js): nobody is run through, so a beat that would stab is a cut across instead (the open hand's stays)
const blunt = (D) => ({ ...D, beats: D.beats.map(b => b.pat === 'thrust' && b.fx !== 'palm' ? { ...b, pat: 'diagR', keys: undefined, travel: Math.min(b.travel || 0, 0.25) } : b) });
let lastFinCam = -1e9;
/* START — called by tryAttack (jedi/combat.js) before a plain cut. Returns true when the attack became a finisher.
   `target`: a team-up's PIN & FINISH (game/teamup.js) names the foe the trooper pinned: no reach check, no slipping
   free (the fire holds it), the first beat closes the gap. */
export function tryFinisher(target, input = null){
  if (player.fin) return !target;
  if (target && (target.dead || target.converted || !finishType(target) || !bladeHero())) return false;
  // Only the accepted, explicit press selects a directional final blow.
  // Neutral, team-up and scripted boss finishers keep the authored choreography.
  let cut = !target && input && (input.w || input.a || input.s || input.d || input.fa != null) ? pickCut(2, false, input) : null;
  // S alone is a rear strike in the regular controls. Never play a front
  // execution on a foe the player intended to strike away from.
  if (cut?.dir === 'back') return false;
  if (woodOn() && cut?.pat.id === 'thrust') cut = { ...cut, pat: anglePattern(CUT_ANGLE.keys.forward, cut.h) };
  const e = target || finishTarget();
  if (!e) return false;
  if (e.spar && cut?.pat.id === 'thrust') cut = { ...cut, pat: anglePattern(CUT_ANGLE.keys.forward, cut.h) };
  if (!target && Math.random() < slipChance(e)){ slip(e); return false; }
  const form = finisherForm(), D = woodOn() || e.spar ? blunt(finisherDef(form)) : finisherDef(form);
  const at = e.group.position, from = playerPos();
  const far = Math.hypot(at.x - from.x, at.z - from.z) - (e === shared.boss ? CONTACT.boss : bodyRadius(e, from)) - (D.beats[0].gap ?? FIN.rail.gap);
  const open = D.beats[0].travel === 'past' ? 1 : 1 + Math.max(0, far - FIN.rail.near) * FIN.rail.stride;
  const total = D.beats.reduce((s, b, i) => s + b.dur * (i ? 1 : open), 0);
  // THE FINISHER CAMERA (the push in and the slow motion on the killing blow) is kept for the big ones: a big foe or the
  // last of the fight, and never two back to back (data/finishers.js FINISHER.camCd). An ordinary one plays in the normal view
  const cam = (bigFoe(e) || lastFoe(e)) && G.gt - lastFinCam >= FIN.camCd;
  if (cam) lastFinCam = G.gt;
  player.fin = { e, form, def: D, cut, i: 0, tough: toughFoe(e), total, open, at: G.gt, cam };
  hold(e, total + FIN.hold);
  // the string is spent: the next attack after it starts a fresh one; a riposte waiting is folded into it
  player.comboStep = 2; player.queuedAtk = false; player.riposteT = 0; player.flowRun = 0;
  const pp = playerPos();
  floater(V3(pp.x, pp.y + 0.4, pp.z), D.name, '#ffd98a', 'minor');
  G.hitstop = Math.max(G.hitstop, 0.05);
  sfx(880, 0.12, 'sine', 0.04, 1500); sfx(220, 0.18, 'triangle', 0.05, 120);
  startBeat(0);
  // THE KILL CAM is there from the first cut, when the last one is going to kill (a tough one may live through it: no shot then)
  const F = player.fin;
  if (e !== shared.boss && !e.test && (!F.tough || e.hp <= (e.maxHp || e.hp) * FIN.survive * (D.beats.some(b => b.edge === 'duel') ? EDGES.duel.mul : 1) * 0.9))
    killAhead('duel', e, () => player.fin === F && !F.spent, { frame: D.beats.some(b => b.travel === 'past') ? { shots: ['profile'], ...(D.beats.some(b => b.hop > 1) && { size: 1.45, look: 0.5 }) } : {} });   // (one that goes past them: square on, or it runs into the lens; over them: high enough to hold the leap)
  return true;
}

/* THE LAST BLOW (boss/last-blow.js) — a final boss on his knees: the form's own killing cut, the last beat of its finisher,
   alone and `slow` × as long. A blow that is meant. `onStrike` is called where it lands, in place of any damage */
export function lastCut(e, slow, onStrike){
  if (player.fin) endFinisher();
  const form = finisherForm(), D = finisherDef(form), b = D.beats[D.beats.length - 1], beat = { ...b, dur: b.dur * slow };
  player.fin = { e, form, def: { ...D, beats: [beat] }, i: 0, tough: true, total: beat.dur, at: G.gt, cam: false, last: onStrike, scripted: true };
  player.comboStep = 2; player.queuedAtk = false; player.riposteT = 0; player.flowRun = 0;
  startBeat(0);
}

/* THE HELD STRIKE (game/held-strike.js) — whoever was testing you, beaten: one plain high cut to the neck that stops short of it, and
   waits there (player/animation.js: sw.stay). Let go, it finishes and `onStrike` is called; taken back (cancelSwing), nobody is touched.
   C: its numbers (data/held-strike.js swing) · neck(side): the point it is brought to, on whichever side it comes from */
export function heldCut(e, C, neck, onStrike){
  if (player.fin) endFinisher();
  const pat = SWING_PATTERNS.leftHigh, beat = { pat: 'leftHigh', dur: C.dur, share: 1, gap: C.gap }, side = Math.sign(pat.yF);
  player.fin = { e, form: finisherForm(), def: { name: '', beats: [beat] }, i: 0, tough: true, total: beat.dur, at: G.gt, cam: false, last: onStrike, quiet: true, neck: () => neck(side) };
  player.comboStep = 2; player.queuedAtk = false; player.riposteT = 0; player.flowRun = 0;
  startBeat(0);
  Object.assign(player.swing, { stay: true, held: false, noHit: true });
}

// one beat: a saber cut struck from the form's keyframes (anim/saber.js swingPose reads finBeat)
function startBeat(i){
  const F = player.fin, b = F.def.beats[i], last = i === F.def.beats.length - 1;
  F.i = i;
  const cut = last && F.cut, pat = cut ? cut.pat : SWING_PATTERNS[b.pat] || SWING_PATTERNS.forward;
  const dur = b.dur * (i ? 1 : F.open || 1);
  player.atkT = dur;
  player.swing = { t: 0, applied: false, step: last ? 2 : 1, dur, flowCut: false, pat, dir: cut ? cut.dir : 'neutral', h: cut ? cut.h : pat.h || null,
                   flick: !!cut?.flick, back: false, riposte: false, ripLine: false, cancelRip: false, fluid: false, flow: true, mom: null,
                   finBeat: b, fin: F, finLast: last, finDirection: !!cut };
  F.rail = !F.scripted && !!F.e;   // (a staged last blow has its marks of its own: boss/last-blow.js)
  // a turning beat comes round BEFORE it strikes, so the cut is made facing the foe (as the string's own spins do: data/poses.js SWING_SPINS)
  if (F.rail && b.spin) player.swing.spin = { turns: b.spin, fin: true };
  player.deflectAnim = null;
  // the beat's travel: toward the foe (root motion on the ground), or right past it and out behind
  const e = F.e, pp = playerPos();
  let dx = fwd().x, dz = fwd().z, d = 0;
  if (e && !e.dead){
    const ex = e.group.position.x - pp.x, ez = e.group.position.z - pp.z;
    d = Math.hypot(ex, ez);
    if (d > 0.2){ dx = ex / d; dz = ez / d; }
  }
  const reach = e && e !== shared.boss && !e.dead ? bodyRadius(e) : 1;
  // (the first beat closes whatever gap the stagger opened, so the blade meets the body at its own length; one who is nearer than that reels back to it)
  if (!i && !(b.hop > CONTACT.over) && e && e !== shared.boss) bladeGives(e);
  const m = b.travel === 'past' ? d + reach + FIN.rail.gap : F.rail ? d - reach - gapFor(e, b, d, pp) : (b.travel || 0) + (i === 0 ? Math.max(0, d - reach - CONTACT.blade) : 0);
  if (F.rail && b.travel !== 'past' && player.grounded){ player.swing.travel = { x: dx * m, z: dz * m, done: 0, rail: true }; S.swing(isGunner() ? 'dark' : G.stance); if (last && !i) hush(b.dur + 0.1, F.cam || F.tough ? 0.07 : 0.3); return; }
  if (m > 0.01){
    if (player.grounded) player.swing.travel = { x: dx * m, z: dz * m, done: 0 };
    else player.vel.set(dx * m * 4, player.vel.y, dz * m * 4);
  }
  S.swing(isGunner() ? 'dark' : G.stance);
  if (last && !i) hush(b.dur + 0.1, F.cam || F.tough ? 0.07 : 0.3);   // everything but the blade falls away until it lands (one with more beats: from the blow before, below)
}

/* ON RAILS — a finisher has already beaten the guard, so nothing about it is left to chance: from its first beat to its last the
   hero is squared to the foe whatever the view does (finisherFace), each beat's step ends with the foe at the blade's own length
   however he has been knocked about since (finisherRail), the cut is brought onto his body (anim/saber.js steerCut) and the blow
   falls as the blade meets it (jedi/bladehit.js finMeets). A plain cut, the third of a string too, has none of this. */
const _at = new THREE.Vector3();
// the middle of his body that high up: a staggered foe reels, and a big one's chest is most of a metre behind his feet
const leaned = (e, high) => _at.set(0, high, 0).applyQuaternion(e.group.quaternion).add(e.group.position);
// how far the hero is to stand from his edge as this beat strikes: the blade's length, less what he leans away by, never nearer than FINISHER.rail.least
function gapFor(e, b, d, p){
  const gap = b.gap ?? FIN.rail.gap, q = leaned(e, (e.t ? bodyHeight(e) : 2.4) * 0.55);
  return Math.max(Math.min(gap, FIN.rail.least), gap - Math.max(0, Math.hypot(q.x - p.x, q.z - p.z) - d));
}
export function finisherFace(){
  const F = player.fin;
  if (!F || !F.rail || !(player.atkT > 0)) return null;
  const e = F.e, p = playerPos(), q = e.group && e.group.position;
  if (q && !e.dead && !F.spent){
    const dx = q.x - p.x, dz = q.z - p.z;
    if (Math.hypot(dx, dz) > FIN.rail.over) F.face = Math.atan2(dx, dz);   // (right over his head there is no way to face)
  }
  return F.face ?? null;
}
// what is left of the beat's step, measured again from where the two of them stand now (player/locomotion.js)
export function finisherRail(sw){
  const tr = sw.travel, F = sw.fin, e = F && F.e;
  if (!tr || !tr.rail || tr.done >= 0.98 || !e || e.dead || F.spent) return;
  const p = playerPos(), q = e.group.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
  if (d < 0.2) return;
  const m = clamp(d - (e === shared.boss ? CONTACT.boss : bodyRadius(e, p)) - gapFor(e, sw.finBeat, d, p), -FIN.rail.back, FIN.reach + 1) / (1 - tr.done);
  tr.x = dx / d * m; tr.z = dz / d * m;
}

/* the beat's swing has run out (player/animation.js): the next beat, or the end. Returns true while it goes on. */
// Aim the selected final cut at the original staggered target, not a new
// crosshair target. Limit the point to the same reach as a normal aimed cut.
export function finisherCutPoint(sw){
  if (sw.fin?.neck) return sw.fin.neck();
  const e = sw.fin?.e;
  if (!e?.group || e.dead) return sw.finAim || null;
  const p = playerPos(), rail = sw.fin.rail, high = (e.t ? bodyHeight(e) : 2.4) * (sw.h === 'high' ? .82 : sw.h === 'low' ? .30 : .55);
  const q = rail ? leaned(e, high) : _at.copy(e.group.position).setY(e.group.position.y + high), d = Math.hypot(q.x - p.x, q.z - p.z);
  if (d < 0.1) return null;
  const k = (rail ? Math.max(0.6, d - (e.t ? bodyRadius(e, p) : 1) * 0.35) : clamp(d, 1.1, 2)) / d;
  const aim = sw.finAim || (sw.finAim = new THREE.Vector3());
  aim.set(p.x + (q.x - p.x) * k, clamp(q.y, p.y+.35, p.y+2.7), p.z + (q.z - p.z) * k);
  return aim;
}

export function finisherNext(){
  const F = player.fin;
  if (!F) return false;
  if (F.i + 1 < F.def.beats.length){ startBeat(F.i + 1); return true; }
  endFinisher();
  return false;
}
// the foe it is on has just gone down on his knees (a final boss: the end of a phase, or of the fight): the string stops with this blow
export function finisherSpent(e){ const F = player.fin; if (F && F.e === e && !F.last) F.def = { ...F.def, beats: F.def.beats.slice(0, F.i + 1) }; }
export function endFinisher(){
  const F = player.fin;
  if (!F) return;
  player.fin = null; hush(0);
  // a boss isn't floored by it: he stays open for the rest of the window, so it's one finisher per opening (else a
  // posture break was three finishers back to back, half his bar)
  if (F.e === shared.boss) F.e.finUntil = G.gt + Math.max(FIN.hold, (F.e.st || 0) + 0.1);
  else if (F.e) F.e.finUntil = Math.min(F.e.finUntil || 0, G.gt + FIN.hold);
  player.lastAtkEnd = G.gt;
}

/* THE BLOW — at each beat's strike point (jedi/combat.js applySwingDamage, once per beat): what it does to the foe being
   finished, and the beat's edge. The foe is struck here, not by the blade's sweep, so the finisher always lands where
   it was aimed; everything else the blade passes through is cut as usual. */
export function finisherStrike(sw){
  const F = sw.fin, b = sw.finBeat, last = !!sw.finLast, e = F && F.e;
  if (!F || sw.finStruck) return;
  sw.finStruck = true;
  if (last){ hush(0); F.spent = true; } else if (F.i === F.def.beats.length - 2) hush(b.dur + F.def.beats[F.i + 1].dur, F.cam || F.tough ? 0.07 : 0.3, false, 0.09);   // (this blow is heard first)
  const st = stance(), pp = playerPos();
  if (F.last){   // the last blow on a beaten boss: no numbers to it, only the end of him (lastCut above)
    const f = V3(e.group.position.x - pp.x, 0, e.group.position.z - pp.z); if (f.lengthSq() > 1e-4) f.normalize(); else f.copy(fwd());
    const done = F.last; F.last = null;
    scarBody(e.group, f, sw.dir, true);
    beatFx(e, f, b, true, st, false); S.saberCut(V3(e.group.position.x - f.x * 0.4, e.group.position.y + 1.2, e.group.position.z - f.z * 0.4), 1.4, null, e);
    done();
    return;
  }
  let landed = false;
  if (e && !(e === shared.boss ? e.hp <= 0 : e.dead)){
    const gp = e.group.position, dx = gp.x - pp.x, dz = gp.z - pp.z, d = Math.hypot(dx, dz) || 1;
    const reach = e === shared.boss ? 1.5 : bodyRadius(e);
    if (d - reach < FIN.reach + 2.2){   // (it can't have got away, it's held, but never cut across the room)
      landed = true;
      const f = V3(dx / d, 0, dz / d);
      const maxHp = e.maxHp || e.hp || 100;
      const share = b.share || 0, duel = b.edge === 'duel' ? EDGES.duel.mul : 1;
      if (e === shared.boss){
        damageBoss(maxHp * FIN.survive * share * duel);
        scarBody(e.group, f, 'neutral', true);
      } else {
        const tough = F.tough;
        // a foe reeling takes ×1.5 already (enemies/damage.js): the shares are set against that
        const dmg = tough ? maxHp * FIN.survive * share * duel / 1.5 : last ? maxHp * 4 : maxHp * FIN.minor;
        if (last){
          damageEnemy(e, dmg, f.clone(), tough ? 30 : 22, true, false, { shove: CFG.player.saberShove.max, blade: true });
          if (e.dead) severLimbs(e, f, CUTS.odds.finisher);
          if (e.dead && b.travel !== 'past') sw.travel = null;   // (he is falling: nothing carries the hero on over him)
        } else {
          damageEnemy(e, Math.min(dmg, Math.max(0, e.hp - 1) / 3), null, 0, false, false);   // (never the end of it: that is the last blow's, or the rest would be struck at nobody)
          hitReact(e, f, 0.55);
          bladeGives(e);
          if (!e.dead) hold(e, F.total - (G.gt - F.at) + FIN.hold);
        }
        if (b.fx === 'kneel' && !e.t.heavy && !e.dead) e.buckle = 0.4;   // the blow drives its knees down (enemies/gait.js)
        scarBody(e.group, f, sw.dir, true);
      }
      beatFx(e, f, b, last, st, F.cam);
    }
  }
  edge(b, sw, e, st);
  if (last && landed){
    MUSIC.hit(0.7);   // the score lands with it
    tutEvent('saberFinisher', e);
    if (G.stats) G.stats.finishers = (G.stats.finishers || 0) + 1;
    earnForce('finisher');
    addFocus(FOCUS.gainFin * 2);
  }
}

function beatFx(e, f, b, last, st, cam){
  const gp = e.group.position, ip = V3(gp.x - f.x * 0.4, gp.y + (last ? 1.2 : 1.4), gp.z - f.z * 0.4);
  const col = isDark() ? 0xc9a6ff : (st.blade || 0x9fd8ff);
  if (b.fx === 'bind'){
    clashSparks(ip, 0xffe27a, 7, { dir: f, cone: 0.9 }); clashFlash(ip, 0xffd24a, false); S.clash(ip, false);
  }
  if (b.fx === 'palm'){
    burst(ip, 0x9fd8ff, 12, 8, 4, 0.8);
    if (!e.net && e !== shared.boss){ e.group.position.x += f.x * 0.7; e.group.position.z += f.z * 0.7; }
    S.punch(ip, 1.1); sfx(320, 0.14, 'sine', 0.06, 120);
  }
  if (!woodOn()) spawnHitSpark(ip, last ? 0xffffff : col, last ? 1.9 : 1.1);
  if (!woodOn()) sparks(ip, col, last ? 16 : 8, last ? 16 : 10, { life: 0.35, size: 0.5 });
  if (!last){
    G.hitstop = Math.max(G.hitstop, 0.06); G.shake = Math.max(G.shake, 0.35);
    S.heavy();
    return;
  }
  // the killing blow: a held breath, a white flash, and on a big one the camera in close and the slow motion
  G.hitstop = Math.max(G.hitstop, 0.15); G.shake = Math.max(G.shake, 1.0);
  if (cam && G.finSlow !== false){ G.slowmo = Math.min(G.slowmo, FIN.slowmo.k); G.slowmoT = Math.max(G.slowmoT, FIN.slowmo.t); }
  clashFlash(ip, 0xffffff, true);
  if (!woodOn()) inkBurst(ip, col);
  if (!woodOn()) screenFlash('radial-gradient(ellipse at center, rgba(255,240,200,.28), transparent 60%)', 0.6, 0.25);
  S.heavy(); S.slam(ip);
}
function inkBurst(ip, col){ burst(ip, col, 14, 10, 5, 1.0); burst(ip, 0xffffff, 6, 12, 4, 0.6); }

/* EDGES (data/finishers.js EDGES): what a beat does besides its blow */
function edge(b, sw, target, st){
  const k = b.edge;
  if (!k) return;
  const pp = playerPos(), f = fwd();
  // The actual blade sweep already handles other foes. No proximity-only shock or radial strikes.
  if (k === 'guard'){
    player.cancelDR = Math.max(player.cancelDR || 0, EDGES.guard.soak);
  } else if (k === 'stam'){
    player.stam = Math.min(maxStam(), player.stam + EDGES.stam.n);
  } else if (k === 'force'){
    player.force = clamp(player.force + EDGES.force.n, 0, CFG.player.maxForce);
  } else if (k === 'fury'){
    addFury(EDGES.fury.n);
  } else if (k === 'parry'){
    player.finParryT = G.gt + EDGES.parry.t;
    floater(playerPos(), 'SHATTERPOINT · PARRY WIDE', '#d08bff');
  } else if (k === 'throw'){
    // JAR'KAI: the off-hand saber thrown on to the nearest other foe in reach, and back (jedi/offthrow.js)
    const E = EDGES.throw;
    let o = null, bd = E.r;
    for (const c of enemies){
      if (c === target || c.dead || c.converted || c.state === 'spawn') continue;
      const d = Math.hypot(c.group.position.x - pp.x, c.group.position.z - pp.z) - bodyRadius(c);
      if (d < bd && Math.abs(c.group.position.y - pp.y) < 2.5){ bd = d; o = c; }
    }
    if (o){
      const dx = o.group.position.x - pp.x, dz = o.group.position.z - pp.z, d = Math.hypot(dx, dz) || 1, dir = V3(dx / d, 0, dz / d);
      throwOffSaber(o, E.dur, () => {
        if (o.dead) return;
        damageEnemy(o, CFG.player.comboDamage[2] * st.dmg * (player.up.dmg || 1) * E.dmg, dir, 10, false, false, { shove: CFG.player.saberShove.max, blade: true });
        if (!o.dead && o.dp && !o.net){
          const amt = o.dp.posture * E.posture, room = o.dp.posture - (o.posture || 0) - 1;
          addPosture(o, toughFoe(o) ? Math.max(0, Math.min(amt, room)) : amt, dir.x, dir.z);
        }
      });
    }
  } else if (k === 'clang'){
    const ip = V3(pp.x + f.x * 1.4, 1.4, pp.z + f.z * 1.4);
    S.clash(ip, true);
  }
}
// Vaapad's Shatterpoint: seconds added to a parry window for a while after it (engine/input.js)
export const finParry = () => player.finParryT > G.gt ? EDGES.parry.bonus : 0;

/* THE CUE — a saber hilt over the foe the next attack would finish, pulsing gold while the window is open */
let cue = null;
function makeCue(){
  const W = 128, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.translate(W / 2, H / 2); x.rotate(-Math.PI / 4);
  // the glow
  const g = x.createRadialGradient(0, 0, 4, 0, 0, 58); g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,200,80,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 58, 0, Math.PI * 2); x.fill();
  // the blade, then the hilt with its emitter and grip
  x.lineCap = 'round';
  x.strokeStyle = 'rgba(255,236,170,0.95)'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, -6); x.lineTo(0, -52); x.stroke();
  x.strokeStyle = '#ffffff'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, -50); x.stroke();
  x.fillStyle = '#1a1712'; x.fillRect(-8, -8, 16, 50);
  x.fillStyle = '#ffd24a'; x.fillRect(-6.5, -6, 13, 46);
  x.fillStyle = '#1a1712'; for (let i = 0; i < 4; i++) x.fillRect(-6.5, 8 + i * 7, 13, 2.5);
  x.fillRect(-9, -10, 18, 5);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  s.renderOrder = 1000; s.visible = false;
  s.raycast = () => {};   // a label, not a body: aim and hit rays pass through it
  scene.add(s);
  return s;
}
export function updateFinisherCue(){
  if (player.fin && player.atkT <= 0) endFinisher();   // (a swing cut short by anything else ends the finisher too)
  const t = !player.fin && G.mode === 'play' && !G.paused ? finishTarget() : null;
  if (!t){ if (cue) cue.visible = false; return; }
  if (!cue) cue = makeCue();
  const gp = t.group.position, sc = (t.group.scale && t.group.scale.y) || 1, top = t === shared.boss ? 3.6 : 2.95 * sc;
  cue.position.set(gp.x, gp.y + top, gp.z);
  const p = 0.5 + 0.5 * Math.sin(G.gt * 12);
  cue.scale.setScalar(0.75 + 0.1 * p);
  cue.material.opacity = 0.75 + 0.25 * p;
  cue.visible = true;
}
