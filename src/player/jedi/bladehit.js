// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Blade contact: a cut lands on what the blade actually sweeps through, frame by frame, not on a radius around the hero.

import * as THREE from 'three';
import { shared, G, enemies, barrels, player, isGunner } from '../../state.js';
import { stance, playerPos } from '../helpers.js';
import { pointHit, partsOf } from '../../enemies/bodyshape.js';
import { meetBlades, meetOff } from './clash.js';
import { cutWay } from '../anim/saber.js';
import { STAFF, saberIsStaff, saberIsDual, offLen } from '../model/weapons.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { duelHooks } from '../../game/duel-hooks.js';
import { skilled } from '../../enemies/duel.js';
export { bodyRadius } from '../../enemies/bodyshape.js';

/* BODIES — foes use their real hitbox (enemies/bodyshape.js: legs, torso, head, turned and tipped over with the model);
   the boss and barrels are upright capsules. EDGE pads the blade by its glow, so a hit that LOOKS like it touched does. */
export const BODY = { edge: 0.12, bossR: 0.75, bossH: 3.2, barrelR: 0.55, barrelH: 1.3 };
const ALONG = 7, SWEEP = 4;   // points sampled along the blade, and sub-steps between last frame's blade and this one's
const P = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), PB = new THREE.Vector3(), PT = new THREE.Vector3();

// the live blade, base → tip, in world space (the same line the swing trail draws). false when no blade is in hand.
export function bladeSegment(outB, outT){
  const dark = isGunner();
  const node = dark ? (player.darksaberMesh && player.darksaberMesh.visible ? player.darksaberMesh : null)
                    : (player.saberBladeRoot || player.saberHand);
  if (!node) return false;
  const len = dark ? 1.3 : 0.18 + 1.6 * (stance().bladeLen || 1);
  node.updateWorldMatrix(true, false);
  outB.set(0, 0.12 * len, 0); node.localToWorld(outB);
  outT.set(0, len, 0); node.localToWorld(outT);
  return true;
}
// the saber staff's far blade, base → tip, in world space (false unless the staff is in hand: data/forms.js staff)
export function farBladeSegment(outB, outT){
  if (isGunner() || !saberIsStaff(player)) return false;
  const node = player.saberBladeRoot, l2 = 1.6 * (stance().bladeLen || 1);
  node.updateWorldMatrix(true, false);
  outB.set(0, -(STAFF.end + 0.04 + 0.12 * l2), 0); node.localToWorld(outB);
  outT.set(0, -(STAFF.end + l2), 0); node.localToWorld(outT);
  return true;
}
const FB = new THREE.Vector3(), FT = new THREE.Vector3(), FPB = new THREE.Vector3(), FPT = new THREE.Vector3();
// Jar'Kai's off-hand saber, base → tip, in world space (false unless it's in hand: data/forms.js jarkai)
export function offBladeSegment(outB, outT){
  if (isGunner() || !saberIsDual(player) || player.offAway) return false;
  const node = player.offSaber.root, len = 0.18 + 1.6 * (stance().bladeLen || 1) * offLen(player);   // (a shoto cuts as far as it shows)
  node.updateWorldMatrix(true, false);
  outB.set(0, 0.12 * len, 0); node.localToWorld(outB);
  outT.set(0, len, 0); node.localToWorld(outT);
  return true;
}
const OB = new THREE.Vector3(), OT = new THREE.Vector3(), OPB = new THREE.Vector3(), OPT = new THREE.Vector3();
/* JAR'KAI'S FOLLOW-UP — the off blade is swept the same way as the main one, every frame of the swing, and cuts while its
   own stroke runs (`live`: anim/saber.js saberPose.offLive). It keeps its OWN list of who it has cut, so the follow-up
   lands on a foe the lead blade already struck: that is the second beat. Returns the new targets (enemies only). */
export function sweepOffBlade(sw, live){
  if (!offBladeSegment(OB, OT)) return null;
  if (!sw.opb){ sw.opb = OB.clone(); sw.opt = OT.clone(); }
  OPB.copy(sw.opb); OPT.copy(sw.opt);
  sw.opb.copy(OB); sw.opt.copy(OT);
  if (sw.finBeat) finMeets(sw, sweepPoints(OPB, OB, OPT, OT, []));
  if (!live) return null;
  const cut = sw.offCut || (sw.offCut = new Set()), out = [], pts = [];
  sweepWay(OPB, OB, OPT, OT, cutWay.off, 0.18 + 1.6 * (stance().bladeLen || 1) * offLen(player), pts);
  const at = sw.offAt || (sw.offAt = new Map());
  meetOff(sw, pts, live);   // a guard in this blade's way turns it
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || cut.has(e)) continue;
    if (sw.offMet && sw.offMet.get(e) === 'block') continue;
    for (let k = 0; k < pts.length; k += 3){
      const part = pointHit(e, P.set(pts[k], pts[k + 1], pts[k + 2]), BODY.edge);
      if (part){
        cut.add(e); out.push(e);
        at.set(e, { at: P.clone(), zone: part.head ? 2 : partsOf(e).indexOf(part) === 0 ? 0 : 1, cut: new THREE.Vector3().subVectors(OT, OPT), ...bladeThen(pts, k) });
        break;
      }
    }
  }
  const boss = shared.boss;
  if (boss && boss.hp > 0 && !cut.has(boss)){
    const p = boss.group.position, r = BODY.bossR + BODY.edge;
    for (let k = 0; k < pts.length; k += 3){
      const py = pts[k + 1];
      if (py < p.y || py > p.y + BODY.bossH) continue;
      const dx = pts[k] - p.x, dz = pts[k + 2] - p.z;
      if (dx * dx + dz * dz < r * r){ cut.add(boss); out.push(boss); break; }
    }
  }
  return out;
}

/* the blade swings AROUND the hero, so between two frames it travels along an arc, not a straight chord: the hilt end is
   carried round the hero (angle, distance, height) and the blade turns about it the shortest way round, over the top for a
   chop as well as flat for a sweep. Flat x,y,z samples. A slow frame still can't let a cut skip over a body it visibly
   passed through. */
// …and between two frames that a quick stroke lies between, by the way the cut itself went (`way`: anim/saber.js cutWay), a blade `len` long
const _wb0 = new THREE.Vector3(), _wt0 = new THREE.Vector3(), _wb1 = new THREE.Vector3(), _wt1 = new THREE.Vector3();
function sweepWay(PB, B, PT, T, way, len, pts){
  _wb0.copy(PB); _wt0.copy(PT);
  for (const w of way){
    _wb1.copy(w.h).addScaledVector(w.d, 0.12 * len); _wt1.copy(w.h).addScaledVector(w.d, len);
    sweepPoints(_wb0, _wb1, _wt0, _wt1, pts); _wb0.copy(_wb1); _wt0.copy(_wt1);
  }
  return sweepPoints(_wb0, B, _wt0, T, pts);
}
const _d0 = new THREE.Vector3(), _d1 = new THREE.Vector3(), _dx = new THREE.Vector3(), _dd = new THREE.Vector3();
function sweepPoints(PB, B, PT, T, pts){
  const c = player.group.position;
  const a0 = Math.atan2(PB.z - c.z, PB.x - c.x), r0 = Math.hypot(PB.x - c.x, PB.z - c.z), a1 = Math.atan2(B.z - c.z, B.x - c.x), r1 = Math.hypot(B.x - c.x, B.z - c.z);
  const dB = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
  _d0.subVectors(PT, PB); _d1.subVectors(T, B);
  const l0 = _d0.length(), l1 = _d1.length();
  _d0.normalize(); _d1.normalize();
  const dT = _d0.angleTo(_d1);
  _dx.crossVectors(_d0, _d1);
  if (_dx.lengthSq() < 1e-8) _dx.set(0, 1, 0); else _dx.normalize();
  const steps = Math.max(SWEEP, Math.ceil(Math.max(Math.abs(dB), dT) / 0.2));   // a sample every ~11° of swing
  for (let i = 1; i <= steps; i++){
    const s = i / steps, ab = a0 + dB * s, rb = r0 + (r1 - r0) * s, len = l0 + (l1 - l0) * s;
    const bx = c.x + Math.cos(ab) * rb, by = PB.y + (B.y - PB.y) * s, bz = c.z + Math.sin(ab) * rb;
    _dd.copy(_d0).applyAxisAngle(_dx, dT * s);
    for (let j = 0; j < ALONG; j++){ const a = j / (ALONG - 1) * len; pts.push(bx + _dd.x * a, by + _dd.y * a, bz + _dd.z * a); }
  }
  return pts;
}

/* A FINISHER'S BLADE MEETS ITS FOE (sw.finMet): the stroke, not the wind-up, has reached the body it is for. The beat's blow falls then
   (player/animation.js, jedi/finisher.js) */
function finMeets(sw, pts){
  const A = sw.anim, e = sw.fin && sw.fin.e, k = sw.t / sw.dur;
  if (sw.finMet || !A || !e || !e.group || k < A.wind + (A.ts - A.wind) * 0.5 || k > A.tf) return;
  for (let i = 0; i < pts.length && !sw.finMet; i += 3){
    P.set(pts[i], pts[i + 1], pts[i + 2]);
    if (e !== shared.boss) sw.finMet = !!pointHit(e, P, 0);
    else { const q = e.group.position; sw.finMet = P.y > q.y && P.y < q.y + BODY.bossH && Math.hypot(P.x - q.x, P.z - q.z) < BODY.bossR; }
  }
}

/* the blade as it stood at the moment it met something (sample k of a sweep): its base, its line to the tip, and which way the tip was
   going just then. With the cut that is the plane it sliced along, and how far along it reached (enemies/scars.js) */
function bladeThen(pts, k, from = 0){   // (from: where this blade's samples start)
  const row = ALONG * 3, i = k - (k - from) % row, v = q => new THREE.Vector3(pts[q], pts[q + 1], pts[q + 2]);
  const base = v(i), tip = v(i + row - 3), blade = tip.clone().sub(base);
  const cut = i > from ? tip.sub(v(i - 3)) : i + row * 2 <= pts.length ? v(i + row * 2 - 3).sub(tip) : null;
  return cut && cut.lengthSq() > 1e-8 ? { base, blade, cut } : { base, blade };
}

/* Sweep the blade from where it was last frame to where it is now; return the targets it passed through for the first
   time this swing (enemies, the boss, barrels). The swing remembers who it has already cut. `live` is false outside
   the stroke: the blade is still tracked, so the stroke's first frame sweeps from where it really was. */
export function sweepBlade(sw, live){
  if (!bladeSegment(B, T)) return null;
  if (!sw.pb){ sw.pb = B.clone(); sw.pt = T.clone(); }
  PB.copy(sw.pb); PT.copy(sw.pt);
  sw.pb.copy(B); sw.pt.copy(T);
  // the saber staff's far blade is tracked the same way (it cuts on the same beats as the near one)
  const far = farBladeSegment(FB, FT);
  if (far){
    if (!sw.fpb){ sw.fpb = FB.clone(); sw.fpt = FT.clone(); }
    FPB.copy(sw.fpb); FPT.copy(sw.fpt);
    sw.fpb.copy(FB); sw.fpt.copy(FT);
  }
  if (sw.finBeat) finMeets(sw, sweepPoints(PB, B, PT, T, []));
  if (far && sw.finBeat) finMeets(sw, sweepPoints(FPB, FB, FPT, FT, []));
  if (!live) return null;   // the chamber and the follow-through only track the blade; the stroke between them cuts
  const cut = sw.cutSet || (sw.cutSet = new Set());
  const out = [];
  const pts = [];
  sweepPoints(PB, B, PT, T, pts);
  const nearN = pts.length;   // (samples past this one are the far blade's)
  // a READY blade in the way (a guard that holds, a strike in flight) stops the cut before it reaches any body
  // (THE WIND-UP CAN'T BE BLOCKED: on its way to the chamber the blade is on the wrong side of the cut or going the wrong way,
  // and a guard that caught it there turned a cut from the left on the right. Nor does it cut a skilled blade: the stroke does both)
  const drawing = !!sw.anim && sw.t / sw.dur < (sw.anim.wind ?? sw.anim.tc), farDrawing = far && sw.anim && sw.t / sw.dur < sw.anim.ts;   // (the staff's far end swings through the other side until the strike)
  if (meetBlades(sw, pts, false, drawing)) return out;
  // the staff's far blade meets blades on its own: one it meets turns that end only, unless it is a duellist's guard in front (jedi/clash.js meetBlades `far`)
  if (far){ const fp = []; sweepPoints(FPB, FB, FPT, FT, fp); if (meetBlades(sw, fp, true, farDrawing)) return out; for (const v of fp) pts.push(v); }
  const test = (obj, x, z, y0, y1, r) => {
    if (cut.has(obj)) return;
    r += BODY.edge;
    for (let k = 0; k < pts.length; k += 3){
      const py = pts[k + 1];
      if (py < y0 || py > y1) continue;
      const dx = pts[k] - x, dz = pts[k + 2] - z;
      if (dx * dx + dz * dz < r * r){ cut.add(obj); out.push(obj); at.set(obj, { at: new THREE.Vector3(pts[k], py, pts[k + 2]), cut: new THREE.Vector3().subVectors(T, PT) }); return; }
    }
  };
  // WHERE it landed: the point the blade first met the body, which part (0 legs · 1 torso · 2 head, data/bodyshape.js) and
  // which way the tip was travelling (the foe reels with the cut: enemies/damage.js hitReact)
  const at = sw.hitAt || (sw.hitAt = new Map());
  // the far end comes round in front while the near one is still winding up. A skilled blade facing it isn't cut by that (nobody
  // could answer it so soon): the stroke that follows is the cut, and it can be met (enemies/meet.js)
  const pp = playerPos();
  const early = (e, on) => on && skilled(e) && Math.sin(G.yaw) * (e.group.position.x - pp.x) + Math.cos(G.yaw) * (e.group.position.z - pp.z) > 0;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || cut.has(e)) continue;
    if (sw.nearStop && sw.nearStop.has(e)) continue;   // its guard turned the sweep (Shii-Cho: jedi/clash.js meetBlades)
    if (early(e, drawing)) continue;
    const stopped = (sw.farStop && sw.farStop.has(e)) || early(e, farDrawing);   // its weapon turned the far end: only the near blade can reach it
    for (let k = 0; k < (stopped ? nearN : pts.length); k += 3){
      const part = pointHit(e, P.set(pts[k], pts[k + 1], pts[k + 2]), BODY.edge);
      if (part){
        const back = k >= nearN;   // the staff's far blade found it
        cut.add(e); out.push(e);
        at.set(e, { at: P.clone(), zone: part.head ? 2 : partsOf(e).indexOf(part) === 0 ? 0 : 1, cut: back ? new THREE.Vector3().subVectors(FT, FPT) : new THREE.Vector3().subVectors(T, PT), ...bladeThen(pts, k, back ? nearN : 0), far: back });
        if (back) tutEvent('farBlade', e);   // (the training's saber staff lesson)
        break;
      }
    }
  }
  const boss = shared.boss;
  if (boss && boss.hp > 0){ const p = boss.group.position; test(boss, p.x, p.z, p.y, p.y + BODY.bossH, BODY.bossR); }
  for (const b of barrels){ const p = b.mesh.position; test(b, p.x, p.z, p.y - BODY.barrelH / 2, p.y + BODY.barrelH / 2, BODY.barrelR); }
  // DUEL MODE: the other fighter's body, an upright capsule where their puppet stands (game/duel-mode.js)
  if (G.duel && duelHooks.bodies) for (const d of duelHooks.bodies()) test(d, d.pos.x, d.pos.z, d.pos.y, d.pos.y + d.h, d.r);
  return out;
}
