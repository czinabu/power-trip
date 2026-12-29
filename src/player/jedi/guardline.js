// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Your guard on their line: the held block meets a duellist's strike where it's coming in, and a clean parry sets the
// riposte up on the side it left open (data/duel.js GUARD_LINE).
//
// THE GUARD TURNS (data/duel-guard.js GUARD_TURN) — the soft directional block. The guard covers one line at a time.
// Held, it goes on its own to the line of the soonest strike winding up at you, a beat late on the first strike of an
// attack (`react`, then `turn`), at once on the cuts that follow it in a string, and too late on a FEINT (the line
// switches mid wind-up: `fooled`): that blow is BEATEN (it still holds, at a heavy cost). Steer it the way you aim a cut:
// flick the mouse or the right stick toward the side the blow comes from, or press that direction (A / D / W / S, the
// left stick) while you hold the guard, and it goes there at once; a blow on a guard you placed is a CLEAN block. THE STRIKE MARK (GUARD_TURN.mark) shows which side that is and when the blow lands. A blow
// THE AIMED BLOCK (GUARD_AIM): a Knight, a Master or a named blade gets no such help. The guard stays where you last put it,
// and a blow on another side goes past it ('open'). It never leaves that foe's strike to go and meet a lesser one's. A blow
// with no line (a trooper's chop, a brute, a bolt) and a guard that has seen nothing coming are judged as before: the
// guard holds whatever the side. Run on every screen for its own hero; the guard's state rides in the pose (net/pose.js).

import * as THREE from 'three';
import { MOVE } from '../../data/movement.js';
import { GUARD_LINE } from '../../data/duel.js';
import { GUARD_TURN, GUARD_AIM, DUEL_PVP } from '../../data/duel-guard.js';
import { parryContact } from './clash.js';
import { comingFrom, watchChambers } from './blockdir.js';
import { matchup } from '../../enemies/foeform.js';
import { CUT_ANGLE, SWING_PATTERNS } from '../../data/stances.js';
import { G, enemies, keys, player, isGunner, isMando } from '../../state.js';
import { scene } from '../../engine/renderer.js';
import { playerPos, fwd } from '../helpers.js';
import { localPlayer } from '../players.js';
import { netStrikeLine, netStrikeSeat, strikeEta, mustAim } from '../../enemies/duel.js';
import { pvpOn } from '../../game/pvp-rules.js';
import { stamDelay } from '../stamina.js';
import { clamp, dampToward } from '../../utils.js';
import { minimalCues } from '../../enemies/guardcue.js';
import { cueLevel } from '../../game/cue-level.js';
import { net } from '../../net/session.js';
import { mandoGuarding } from '../mando/weapons.js';
import { tiredTurn, updateGuardTire } from './guard-tire.js';

const LINES = ['R', 'L', 'H', 'Lo'];   // the lines the guard covers (a thrust, T, is parry-or-dodge: no guard holds it)
const RING_ANG = { R: Math.PI, L: 0, H: Math.PI / 2, Lo: -Math.PI / 2 };   // where the crescent sits for each, in your own frame (+x is your left)

/* where a strike from a foe's side arrives on you, as the catch picker reads it (anim/saber.js pickDeflect): side + is
   your weapon side (right), h against the chest. A line is named as YOU see it, the same way a foe's guard is
   (data/guard-rings.js): R comes in from the right of your screen, L from the left. */
export function lineCatch(line){
  return GUARD_LINE.catch[line] || null;
}

/* ---------------- the guard's state ---------------- */
// line: the line it covers now (null: nothing seen coming, it holds anywhere) · to: the line it is turning to · goT: when
// that turn starts (after the react delay) · dur: how long the turn takes · manual: placed by hand, until `until`
const GD = { line: null, to: null, goT: 0, dur: 0, manual: false, until: 0, flash: 0, flashCol: 0, heldFor: 0, quietT: 0, mRec: null, mSeq: 0 };
const now = () => G.gt;
const reactOf = () => GUARD_TURN.react[G.diff] ?? GUARD_TURN.react.knight;

// the turn's progress (0 … 1), or 1 when not turning
function turnK(){
  if (!GD.to) return 1;
  if (now() < GD.goT) return 0;
  return GD.dur > 0 ? clamp((now() - GD.goT) / GD.dur, 0, 1) : 1;
}
function startTurn(to, manual, delay = reactOf()){
  if (!to) return;
  // (placed by hand: it answers the strike showing now; the next one hands it back to the automatic guard)
  if (manual){
    GD.manual = true; GD.until = now() + GUARD_TURN.hold; GD.mRec = TH && TH.rec || null; GD.mSeq = TH && TH.rec ? TH.rec.seq : 0;
    GD.flash = Math.max(GD.flash, GUARD_TURN.ring.placed); GD.flashCol = GUARD_TURN.ring.clean;   // the crescent answers your hand: a gold pulse as it goes
  }
  if (!GD.line && !GD.to){ GD.line = to; return; }   // a guard that was waiting on nothing is simply there
  if (GD.to === to){   // already on its way there: a hand on it hurries it
    if (manual){ GD.goT = Math.min(GD.goT, now()); GD.dur = Math.min(GD.dur, GUARD_TURN.manual * tiredTurn(true).slow); }
    return;
  }
  if (GD.line === to){ GD.to = null; return; }   // back to the line it is still on: the turn is called off
  GD.to = to;
  const tired = tiredTurn(manual);   // (a guard that has held too long gets there later: jedi/guard-tire.js)
  GD.goT = now() + (manual ? 0 : delay + tired.late);
  GD.dur = (manual ? GUARD_TURN.manual : GUARD_TURN.turn) * tired.slow;
  if (!manual) GD.manual = false;
}
function settle(){
  if (GD.to && turnK() >= 1){ GD.line = GD.to; GD.to = null; }
}
function dropGuard(){ GD.line = null; GD.to = null; GD.manual = false; GD.heldFor = 0; GD.quietT = 0; }

/* ---------------- what the guard watches ---------------- */
// the soonest strike winding up at this hero, close and in front: { line, foe } or null. A duellist's own (enemies),
// a host's duellist on a co-op guest (its snapshot's wind-up line), and anything a mode adds (addThreatSource: a
// player's opponent in a sparring duel)
const sources = [];
export function addThreatSource(fn){ if (!sources.includes(fn)) sources.push(fn); }
/* what each duellist near you has been doing, so the guard knows what kind of strike this is (GUARD_TURN react / string
   / fooled). Read off its state and its line alone, so it is the same for a host's own foes and a guest's puppets:
     seq     counts the lines it has shown (a new wind-up, the next cut of a string, a feint's switch)
     struck  when it was last seen mid-strike (a wind-up soon after is the next cut of a string, or an exchange's beat)
     feint   when its line last switched in the middle of a wind-up */
const seen = new WeakMap();
function track(e, line, striking){
  let r = seen.get(e);
  if (!r) seen.set(e, r = { line: null, wind: false, seq: 0, struck: -9, feint: -9 });
  const t = now();
  if (striking) r.struck = t;
  if (line !== r.line){
    if (line){ r.seq++; r.feint = r.wind && !striking && r.line ? t : -9; }
    r.line = line;
  }
  r.wind = !!line && !striking;
  return r;
}
const kindOf = r => !r ? 'first' : now() - r.feint < 0.9 ? 'feint' : now() - r.struck < 1.2 ? 'string' : 'first';
const delayOf = th => { const k = kindOf(th.rec); return k === 'string' ? GUARD_TURN.string : k === 'feint' ? (GUARD_TURN.fooled[G.diff] ?? GUARD_TURN.fooled.knight) : reactOf(); };
// { line, rec, eta } of the soonest strike in front (eta: s until it lands, null when only its line is known), or null
let TH = null;
function threat(){
  const pp = playerPos(), f = fwd();
  let best = null, bt = Infinity, R = GUARD_TURN.range;
  const take = (line, x, z, t, rec, eta, aim = false, by = null, dir = null) => {
    if (!line) return;
    const dx = x - pp.x, dz = z - pp.z, d = Math.hypot(dx, dz);
    if (d > R || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.2)) return;
    if (best && best.aim && !aim) return;   // (one you must aim at comes first, however soon the other)
    if (t < bt || (aim && !best.aim)){ bt = t; best = { line, rec: rec || null, eta: eta ?? null, x, z, aim, by, dir }; }
  };
  for (const e of enemies){
    if (e.dead || e.converted) continue;
    const striking = e.state === 'strike';
    if (e.net){
      if (!e.ng) continue;
      const seat = netStrikeSeat(e), L = seat == null || seat === net.slot ? netStrikeLine(e) : null;   // (one swinging at your partner is theirs to guard)
      const rec = track(e, L, striking), eta = L ? strikeEta(e) : null;
      if (L) take(L, e.group.position.x, e.group.position.z, striking ? -1 : eta ?? 0, rec, eta, mustAim(e), e);
      continue;
    }
    if (!e.dp || e.dp.brace) continue;
    const mine = e.plan && (e.state === 'windup' || striking) && !(e.hero && e.hero !== localPlayer);
    const rec = track(e, mine ? e.plan.side : null, striking);
    if (!mine) continue;
    take(e.plan.side, e.group.position.x, e.group.position.z, striking ? -1 : e.st, rec, strikeEta(e), mustAim(e), e);
  }
  R = GUARD_TURN.rangePvp;   // (another player's cut is called as it starts, before their step in)
  for (const fn of sources){
    const list = fn() || [];
    for (const s of list) take(s.line, s.x, s.z, s.t ?? 0, null, s.t != null ? Math.max(0, s.t) : null, false, null, s.dir);   // (a duel's incoming cut knows when it lands: net/pvp.js)
  }
  return best;
}
// the line of the soonest strike in front (any kind: the old held-catch's read, kept for anyone who asks)
export const threatLine = () => { const t = threat(); return t ? t.line : null; };

/* ---------------- steering it by hand ---------------- */
// a hard flick of the mouse or the right stick while the guard is held (engine/input.js and engine/gamepad.js feed
// every look move through cutaim.js noteFlick; this reads the same motion, whatever the CUT AIM setting)
const FL = { x: 0, y: 0, at: -9 };
export function noteGuardFlick(dx, dy){
  const t = performance.now() / 1000, k = Math.exp(-(t - FL.at) / CUT_ANGLE.flick.tau);
  FL.x = FL.x * k + dx; FL.y = FL.y * k + dy; FL.at = t;
  if (!player.blockHeld || isGunner() || player.saberLock || G.mode !== 'play') return;
  if (Math.hypot(FL.x, FL.y) < CUT_ANGLE.flick.min * GUARD_TURN.flick) return;
  if (!duellistNear()) return;   // looking round a crowd with the guard up isn't steering it
  // the blade goes the way the hand went: left covers your left (L), up covers the head
  const line = Math.abs(FL.x) >= Math.abs(FL.y) * 0.8 ? (FL.x < 0 ? 'L' : 'R') : FL.y < 0 ? 'H' : 'Lo';
  FL.x = FL.y = 0;
  startTurn(line, true);
}
/* THE SAME KEYS AS A CUT — a direction pressed while the guard is held (or just as it goes up: within `keyLead` s)
   places it the way a flick does: A your left, D your right, W overhead, S the legs. The left stick does the same on
   a pad (engine/gamepad.js feeds it as these keys). A direction already held as the guard goes up is only you
   moving: the guard stays automatic until you press one. */
const KEY_LINE = { w: 'H', s: 'Lo', a: 'L', d: 'R' };   // (a pad's diagonal presses two at once: the side wins)
const KD = { w: false, s: false, a: false, d: false, last: null, at: -9, wasUp: false };
function keySteer(up){
  let fresh = null;
  for (const k in KEY_LINE){
    const on = !!keys[k];
    if (on && !KD[k]){ fresh = k; KD.last = k; KD.at = now(); }
    KD[k] = on;
  }
  const raised = up && !KD.wasUp;
  KD.wasUp = up;
  if (!up || G.mode !== 'play') return;
  const aim = aimNear();
  // (one that must be aimed at: the direction you already hold counts as the guard goes up. S is mostly a step back, so it
  // drops the guard only when a low cut is on its way: a flick down does it any time)
  let k = fresh || (raised && KD.last && keys[KD.last] && (aim || now() - KD.at < GUARD_TURN.keyLead) ? KD.last : null);
  if (k === 's' && aim && !(TH && TH.line === 'Lo')) k = null;
  if (k && duellistNear()) startTurn(KEY_LINE[k], true);
}
// one you must aim your block at, near enough to matter
function aimNear(){
  const pp = playerPos(), R = GUARD_TURN.range + 1.5;
  return enemies.some(e => !e.dead && mustAim(e) && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < R);
}
let AIM = false;   // ...this frame
// a duellist (or a sparring partner) close in front: only then does a flick or a key steer the guard
function duellistNear(){
  const pp = playerPos(), f = fwd(), R = GUARD_TURN.range + 1;
  for (const e of enemies){
    if (e.dead || e.converted) continue;
    if (!(e.dp || (e.net && e.ng))) continue;
    const dx = e.group.position.x - pp.x, dz = e.group.position.z - pp.z, d = Math.hypot(dx, dz);
    if (d < R && (d < 0.5 || (dx * f.x + dz * f.z) / d > 0.2)) return true;
  }
  for (const fn of sources) if ((fn() || []).length) return true;
  return !!player.lockTarget;
}

/* ---------------- a blow meets it ---------------- */
/* how the guard meets a blow on `line`: 'clean' (on the line you placed it on), 'covered' (on its line, or no line to
   judge), 'beaten' (it is on another side, or still on its way), or 'open' (the same, against a foe `by` you must aim at:
   the blow goes past it). Called by player/damage.js as a held guard takes a
   duellist's (or a sparring partner's) strike. */
export function guardMeets(line, by){
  if (!line || !LINES.includes(line) || isGunner()) return 'covered';
  settle();
  const aim = mustAim(by);
  if (!aim && TH && TH.aim) return 'covered';   // (busy with a better blade: a lesser one's blow is held as it comes)
  const on = GD.line, to = GD.to, k = turnK();
  if (!on && !to) return 'covered';   // it saw nothing coming: it holds wherever, as it always has
  const covers = (to ? (to === line && k >= GUARD_TURN.catchAt) || (on === line && k < 0.25) : on === line);
  if (!covers) return aim ? GUARD_AIM.wrong[G.diff] ?? GUARD_AIM.wrong.knight : 'beaten';
  return GD.manual ? 'clean' : 'covered';
}
// the crescent flares for a beat when a blow meets it (the colour says how: clean gold, beaten red)
export function guardFlash(kind){
  GD.flash = 1;
  GD.flashCol = kind === 'clean' ? GUARD_TURN.ring.clean : kind === 'beaten' ? GUARD_TURN.ring.beaten : GUARD_TURN.ring.colour;
  GD.quietT = 0;
}

/* the guard as the HUD's dial draws it round the crosshair (ui/hud.js, beside the cut dial): the line the blade is on or
   going to, whether it is still turning, whether you placed it by hand, and the pulse as it is placed or struck. Null:
   no guard up, or no duellist near to guard against. */
export function guardDial(){
  if (!GD.shown || !player.blockHeld) return null;
  const line = GD.to && now() >= GD.goT ? GD.to : GD.line || GD.to;
  return line ? { line, turning: !!GD.to && turnK() < 1, placed: GD.manual, flash: GD.flash } : null;
}

/* the guard's state for the pose sync (net/pose.js): [line (0 R · 1 L · 2 H · 3 Lo, −1 none), turning to (the same, −1
   none), turn progress 0 … 100, placed by hand 0 / 1]. Null: no guard up. */
export function guardState(){
  if (!player.blockHeld || isGunner()) return null;
  return [LINES.indexOf(GD.line), LINES.indexOf(GD.to), Math.round(turnK() * 100), GD.manual ? 1 : 0];
}

/* A PARRY GOES TO MEET THE CUT — a timed parry catches any side, wherever the guard is, but the blade only set off for the
   right one once the blow had been judged. The line of a strike your parry is about to catch (null: none), so the blade is
   on its way there `lead` s before. A press the form counter makes too early (player/damage.js) is no parry, and shows none. */
function parryLine(th){
  if (!th || th.eta == null || th.eta > GUARD_TURN.lead || !(player.parryT > 0) || player.parryT < th.eta) return null;
  if ((isGunner() && player.weapon !== 'darksaber') || player.holstered || player.atkT > 0 || player.saberLock) return null;
  const w = th.by && th.by.ff ? matchup(th.by).window : 1;
  if (w < 1 && player.parryOpen > 0 && player.parryOpen - player.parryT + th.eta > player.parryOpen * w) return null;
  return lineCatch(th.line) ? th.line : null;
}

/* the blade kept on the foe's: on the way in, and as the blow holds where they met */
function followBlade(by){
  const d = player.deflectAnim;
  if (!d) return;
  if (d.hold) d.by = by || d.by;
  if (!d.by || !(d.hold ? by : G.hitstop > 0 || d.snap)) return;
  const c = parryContact(d.by);
  if (c){ d.contact = c; d.refit = !!d.pose; }
}

/* ---------------- each frame ---------------- */
/* Holding the guard: it follows the soonest strike's line (a beat late), or stays where you placed it for a moment; the
   blade goes to meet that line (a held catch on the deflect poses) and the crescent shows where it is. A sparring duel
   charges a little stamina for a guard held with nothing hitting it (DUEL_PVP.upkeep). */
export function updateGuardLine(dt = 0){
  updateGuardTire(dt);
  const d = player.deflectAnim;
  const held = d && d.hold;
  // RMB still down after a cut made from behind the guard (a riposte, the real cut after a feint: engine/input.js): the
  // guard comes back up on its own once the cut is done
  // A reply queued during the recovery lock is already accepted. Don't raise
  // the guard again before the buffer can actually launch it (which would
  // reject its LMB). Expired replies still restore the guard normally.
  const pendingReply = player.atkBuf != null && G.gt - player.atkBuf >= 0 && G.gt - player.atkBuf < MOVE.buffer;
  if (player.guardBack && !player.blockHeld && player.atkT <= 0 && !pendingReply){
    if (player.guardKey && (!isGunner() || player.weapon === 'darksaber') && !player.exhausted && !(player.gbT > 0) && G.mode === 'play'){ player.blockHeld = true; player.blockT = 0; }
    player.guardBack = false;
  }
  const up = !isGunner() && player.blockHeld && player.atkT <= 0 && !player.saberLock;
  // (a gunner steers no guard, but he sees the same strike mark: a dodge, a parry and the beskar all need the beat)
  const th = threat(); TH = isGunner() ? null : th; AIM = !isGunner() && aimNear();
  // about to meet a strike, by a parry or on the side the guard is on: the blade goes out to theirs as it comes
  const meet = parryLine(th) || (up && th && th.by && th.eta != null && th.eta <= GUARD_TURN.lead && lineCatch(th.line) && th.line !== 'T' && covers(th.line) ? th.line : null);
  if (meet && (!d || (held && (d.line !== meet || d.dir !== dirOn(meet, th))))) waitOn(meet, th);
  followBlade(meet && th.by);
  if (held && d.by && !meet) player.deflectAnim = null;   // (it never came: back on guard)
  if (!up){
    keySteer(false);
    if (held && !meet) player.deflectAnim = null;
    // let go a moment (a re-press for a parry) and the guard is still where it was: it doesn't snap to the new line
    if (!player.blockHeld && (GD.downT = (GD.downT || 0) + dt) > 0.5) dropGuard();
    drawRing(dt, false, th); return;
  }
  GD.downT = 0;
  GD.heldFor += dt; GD.quietT += dt;
  keySteer(true);
  const want = th && th.line;
  // (a guard placed by hand stays put for the strike it was placed against; a new strike or a switch of line is the automatic guard's again)
  const placed = GD.manual && now() < GD.until && th && GD.mRec === th.rec && GD.mSeq === (th.rec ? th.rec.seq : 0);
  if (AIM && !GD.line && !GD.to) GD.line = GUARD_AIM.start;   // (pointed nowhere: it is somewhere all the same)
  if (want && LINES.includes(want) && !placed && !th.aim) startTurn(want, false, delayOf(th));
  if (GD.manual && now() >= GD.until) GD.manual = false;
  settle();
  if (pvpOn() && GD.heldFor > DUEL_PVP.upkeepAfter && GD.quietT > 0.5 && player.stam > 0){   // a sparring duel: turtling costs
    player.stam = Math.max(0, player.stam - DUEL_PVP.upkeep * dt); player.stamDelay = Math.max(player.stamDelay || 0, stamDelay() * 0.5);
  }
  drawRing(dt, true, th);
  if (meet) return;
  // where the blade waits: the line it is on, or (turning) the line it is going to once the turn has begun
  const line = GD.to && now() >= GD.goT ? GD.to : GD.line;
  if (!line){   // (a lesser foe's blow has no line to guard, but the blade goes to the side it is coming from all the same)
    const dir = watchChambers(fwd());
    if (dir && (!d || (held && d.dir !== dir))) player.deflectAnim = { t: 0, dur: 99, pose: null, side: 0, h: 0, hold: true, line: null, dir };
    else if (held && !dir) player.deflectAnim = null;
    return;
  }
  if (d && !held) return;   // a real catch (a bolt, a blow) is playing out: it hands back to the held line after
  if (held && d.line === line && d.dir === dirOn(line, th)) return;
  if (lineCatch(line)) waitOn(line, th);
}
// the block held on `line`: the form's cover for the way the cut on it is really coming (data/blocks.js), or for that side while nothing is
const dirOn = (line, th) => th && th.line === line ? th.dir || comingFrom(th.by, line) : line;
function waitOn(line, th){
  const c = lineCatch(line);
  player.deflectAnim = { t: 0, dur: 99, pose: null, side: c.side, h: c.h, hold: true, line, dir: dirOn(line, th) };
}

/* ---------------- the crescent on your guard ----------------
   A pale arc in front of the hero on the covered side (the same shape a duellist's guard shows), only while a
   duellist is close: dim while it is still turning, gold while placed by hand, flaring as a blow meets it. */
let ring = null;
const additive = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0,
  side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = 6; return m; };
function makeRing(){
  const grp = new THREE.Group();
  const m = new THREE.Mesh(new THREE.RingGeometry(0.955, 1.0, 24, 1, -0.75, 1.5), new THREE.MeshBasicMaterial({ color: GUARD_TURN.ring.colour,
    transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.renderOrder = 5;
  // THE STRIKE MARK: a wedge outside the crescent (a blow on a line), a small ring on the middle (a thrust)
  // The wedge's central tooth points IN along its incoming line. Left, right,
  // overhead and low cuts read by shape as well as hue; the thrust stays a ring.
  const tooth = new THREE.Shape();
  const addArc = (radius, start, end, first = false) => {
    for (let i = 0; i <= 10; i++){ const a = start + (end - start) * i / 10;
      const x = radius * Math.cos(a), y = radius * Math.sin(a);
      if (first && i === 0) tooth.moveTo(x, y); else tooth.lineTo(x, y);
    }
  };
  addArc(1 + GUARD_TURN.mark.thick, -0.42, 0.42, true);
  addArc(1, 0.42, 0.13); tooth.lineTo(0.73, 0); addArc(1, -0.13, -0.42); tooth.closePath();
  const mark = additive(new THREE.ShapeGeometry(tooth), GUARD_TURN.mark.open);
  const pip = additive(new THREE.RingGeometry(0.26, 0.34, 28), GUARD_TURN.mark.thrust);
  const at = new THREE.Group(); at.add(mark, pip); scene.add(at); grp.userData.at = at;   // (it hangs on the foe, not on you)
  grp.add(m); grp.userData.arc = m; grp.userData.mark = mark; grp.userData.pip = pip; grp.visible = false;
  scene.add(grp);
  return grp;
}
// the strike mark follows the DUEL CUES setting (data/guard-rings.js): none on MINIMAL; Master reads the blade unless it is on FULL
// (a duel between players always shows it: the cut is announced as it starts, so the link doesn't cost you the read)
// (against one you must aim at, GUIDED keeps them: the blow lands if you get it wrong)
const cues = () => AIM && G.diff !== 'master' && G.guardRings !== 'minimal' ? Math.max(cueLevel(), GUARD_AIM.cue) : cueLevel();
const bare = () => minimalCues() && cues() <= 0.02;
const markOn = () => pvpOn() || (!bare() && (G.diff !== 'master' || G.guardRings === 'always'));
// is the guard on `line` right now (as guardMeets would judge a blow landing this instant)?
function covers(line){
  if (isGunner()) return player.stam > 0 && (mandoGuarding() || (player.blockHeld && player.weapon === 'darksaber'));   // (the beskar and the Darksaber hold every side)
  if (!player.blockHeld || player.atkT > 0) return false;
  const k = turnK();
  return GD.to ? (GD.to === line && k >= GUARD_TURN.catchAt) || (GD.line === line && k < 0.25) : GD.line === line;
}
const _c = new THREE.Color();
function drawRing(dt, up, th){
  GD.flash = Math.max(0, GD.flash - dt * 3);
  const show = up && !player.holstered && (GD.line || GD.to) && duellistNear() && !bare();   // (MINIMAL: your blade is the guard's only sign)
  GD.shown = !!show && cues() > 0.4;   // (the dial goes first)
  const marked = !!th && !(isMando() && player.zoom) && markOn() && G.mode === 'play' && !player.downed && !player.saberLock && !G.cutscene;
  if (!ring){ if (!show && !marked) return; ring = makeRing(); }
  const arc = ring.userData.arc, mat = arc.material, mark = ring.userData.mark, pip = ring.userData.pip;
  const faint = GUARD_TURN.ring.faint * (AIM ? 2 : 1), want = show ? (faint + GD.flash * (1 - faint)) * cues() : 0;   // (your own guard: a thin faint arc that only brightens on a blow, so it never hides the blade coming in)
  mat.opacity = dampToward(mat.opacity, want, dt, 12);
  drawMark(dt, marked ? th : null, mark, pip); MARKED = marked && (mark.visible || pip.visible) ? { line: th.line, eta: th.eta } : null;
  arc.visible = mat.opacity > 0.01;
  const at = ring.userData.at; at.visible = mark.visible || pip.visible;
  if (at.visible){   // just this side of the foe that is swinging, square to you
    const p = playerPos(), M = GUARD_TURN.mark;
    if (marked){ const dx = p.x - th.x, dz = p.z - th.z, d = Math.hypot(dx, dz) || 1, o = Math.min(M.fwd, d * 0.4); at.position.set(th.x + dx / d * o, p.y + M.up, th.z + dz / d * o); at.rotation.set(0, Math.atan2(-dx, -dz), 0); }
  }
  ring.visible = arc.visible;
  if (!ring.visible) return;
  const pp = playerPos(), f = fwd(), T = GUARD_TURN.ring;
  ring.position.set(pp.x + f.x * T.fwd, pp.y + T.up, pp.z + f.z * T.fwd);
  ring.rotation.set(0, Math.atan2(f.x, f.z), 0);
  // the arc's side: the covered line's, swinging across toward the line it is turning to
  const from = RING_ANG[GD.line] ?? RING_ANG[GD.to] ?? Math.PI / 2, to = RING_ANG[GD.to] ?? from, k = GD.to ? turnK() : 1;
  const a = GD.to ? from + wrap(to - from) * k : from;
  arc.rotation.z = dampToward(arc.rotation.z, a, dt, 18);
  _c.setHex(GD.flash > 0.05 ? GD.flashCol : GD.to && k < 1 ? T.turning : GD.manual ? T.clean : T.colour);
  mat.color.lerp(_c, Math.min(1, dt * 14));
}
/* the strike mark for threat `th` (null: fade it out): on the line's side, closing from `from`× the crescent's radius to
   `rest`× as the blow nears (a line known without its timing, a guest's puppet or a sparring partner, sits part way and
   pulses); orange while that side is open, pale once the guard covers it; a feint's switch flashes it white and throws
   it out (the double tick is the blade's own: enemies/blade-glint.js) */
function drawMark(dt, th, mark, pip){
  const M = GUARD_TURN.mark, thrust = !!th && th.line === 'T', on = !!th && !thrust && RING_ANG[th.line] != null;
  const m = thrust ? pip : mark, other = thrust ? mark : pip;
  other.material.opacity = dampToward(other.material.opacity, 0, dt, 20); other.visible = other.material.opacity > 0.01;
  if (!on && !thrust){ m.material.opacity = dampToward(m.material.opacity, 0, dt, 20); m.visible = m.material.opacity > 0.01; return; }
  const sinceFeint = th.rec ? now() - th.rec.feint : 9;
  const pop = Math.max(0, 1 - sinceFeint / 0.22);
  const near = th.eta == null ? 0.35 + 0.08 * Math.sin(now() * 14) : clamp(th.eta / M.lead, 0, 1);
  const s = thrust ? 1 + near * 2.2 : M.rest + (M.from - M.rest) * near + M.pop * pop;
  m.scale.setScalar(s);
  if (!thrust) m.rotation.z = pop > 0 || m.material.opacity < 0.05 ? RING_ANG[th.line] : dampToward(m.rotation.z, m.rotation.z + wrap(RING_ANG[th.line] - m.rotation.z), dt, 30);
  _c.setHex(pop > 0 ? M.feint : thrust ? M.thrust : covers(th.line) ? M.covered : M.open);
  m.material.color.lerp(_c, Math.min(1, dt * 22));
  m.material.opacity = dampToward(m.material.opacity, (M.dim + (1 - M.dim) * Math.max(1 - near, pop)) * (pvpOn() ? 1 : cues()), dt, 24);
  m.visible = true;
}
// what the strike mark is showing (tests and tools): { line, eta } or null
export const strikeMark = () => MARKED;
let MARKED = null;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* the riposte after a clean parry of a duellist's strike from `line`: cut back in on the side it came from (its weapon
   has gone across and left that side open), or under an overhead with a thrust */
export function ripostePattern(line){
  const id = GUARD_LINE.riposte[line];
  return id ? SWING_PATTERNS[id] : null;
}
