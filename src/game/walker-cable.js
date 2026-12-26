// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WALKER'S CABLE (data/handwork.js CABLE has the numbers): what happens at a leg between the hook going on and the leg
// being tangled. Two halves:
//
//   THE WORK (the host, or alone)   workCable(a, …): whoever hooked it carries it. Running round the leg winds it on. Each
//     time the foot comes up the line goes tight, and a HEAVE on the mark (game/handwork.js, a `pull`) winds on a lot more
//     and drags the step short. Wound on, F held pulls it tight and the leg is tangled. Stay out too far and it slips.
//   THE LOOK (every screen)   drawCables(…): a line that hangs and goes taut from the leg to the hand, the coil growing on
//     the shin, the way round on the ground filling as you go, and a line strung between the legs already caught.
//
// A leg's cable: { leg, hooked, tight (wound on, waiting for the last pull), turn (radians run, signed), best, extra (heaved
// on), start (the angle it was hooked at), seat (whose hands it is in), heaves, prog }.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players, targetable } from '../player/players.js';
import { squadIn } from '../allies/squad.js';
import { net } from '../net/session.js';
import { rope } from '../fx/rope.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { eventAll } from '../audio/events.js';
import { offerWork, takeWork, takeCall } from './handwork.js';
import { LOCK } from './locks.js';
import { ringMesh, dispose } from './twists/kit.js';
import { coilShown, coilEnd } from './walker-mesh.js';
import { HAND, CABLE } from '../data/handwork.js';

const TAU = Math.PI * 2;
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const heroOf = (h) => h.local ? G.hero : h.hero || 'jedi';
const mySeat = () => net.role === 'guest' ? net.slot : 0, seatOf = (h) => h.local ? mySeat() : h.slot;
const up = (h) => targetable(h) && !(h.local && player.hp <= 0);

/* ============================================================
   THE WORK
   ============================================================ */
// the hook is on: it is in the hands of whoever stands nearest it
export function hookCable(a, foot){
  let h = null, bd = 1e9;
  for (const q of players){ if (!up(q)) continue; const d = Math.hypot(q.pos.x - a.x, q.pos.z - a.z); if (d < bd){ bd = d; h = q; } }
  if (!h) return;
  Object.assign(a, { hooked: true, tight: false, turn: 0, best: 0, extra: 0, far: 0, wait: 0, heaves: 0, seat: seatOf(h), px: h.pos.x, pz: h.pos.z,
                     start: Math.atan2(h.pos.x - foot.x, h.pos.z - foot.z), line: null });
}
export const cableShare = (a) => a.tight ? 1 : a.hooked ? Math.min(1, (a.best + a.extra) / CABLE.turn) : 0;
/* one frame of it. foot: where that foot is · lifting: it is off the ground. → 'slip' | 'tight' (done: tangle it) | a heave:
   { clean } or { missed } | null. T: s of work the whole leg is worth */
export function workCable(a, foot, T, dt){
  const h = players.find(q => seatOf(q) === a.seat);
  if (!h || !up(h)) return 'slip';
  const p = h.pos, x = p.x - foot.x, z = p.z - foot.z, d = Math.hypot(x, z);
  a.far = d > CABLE.slack ? a.far + dt : 0; a.d = d;
  if (a.far > CABLE.grace || d > CABLE.slack * 1.7) return 'slip';
  a.line = [p.x, p.y, p.z];
  let out = null;
  if (!a.tight){
    // what HE ran, not what the foot did under him: both ends of his step seen from where the foot is now
    const run = clamp(ang(Math.atan2(a.px - foot.x, a.pz - foot.z), Math.atan2(x, z)), -0.5, 0.5);
    const was = Math.floor(cableShare(a) * 8);
    a.turn += run * (p.y >= LOCK.high ? CABLE.air : 1); a.best = Math.max(a.best, Math.abs(a.turn));
    const id = 'h' + a.leg, w = takeWork(id);
    if (w > 0){
      const men = heroOf(h) === 'trooper' ? Math.min(CABLE.mates, squadIn(foot.x, foot.z, CABLE.reach)) : 0;
      a.extra += w / HAND.give * CABLE.heave * (heroOf(h) === 'jedi' ? CABLE.force : 1 + CABLE.mate * men);
      a.heaves++; out = { clean: w >= HAND.givePerfect - 0.01 };
    } else if (w < 0){ a.extra = Math.max(-a.best, a.extra - CABLE.slip); out = { missed: true }; }
    const u = cableShare(a), now = Math.floor(u * 8);
    if (now > was) eventAll('wind', V3(foot.x, 1.6, foot.z), { u });
    if (u >= 1){ a.tight = true; a.wait = 0; }
    else offerWork({ id, x: foot.x, z: foot.z, r: CABLE.slack * 1.7, kind: 'pull', what: 'heave', seat: a.seat });
  }
  if (a.tight){
    const id = 'c' + a.leg;
    if (takeCall(id) || (a.wait += dt) > CABLE.alone) return 'tight';
    offerWork({ id, x: foot.x, z: foot.z, r: CABLE.slack * 1.7, kind: 'hold', what: 'cinch', time: CABLE.cinch, seat: a.seat });
  }
  a.px = p.x; a.pz = p.z;
  a.prog = T * (CABLE.hook + (1 - CABLE.hook) * cableShare(a) * 0.98);
  return out;
}
// it goes: the work left at the point is what a dropped cable keeps
export function dropCable(a, T){ Object.assign(a, { hooked: false, tight: false, line: null, prog: T * CABLE.hook * CABLE.keep }); }

/* ---------- the wire: [stage (0 nothing, 1 running, 2 the last pull), share, which way round, where from, heaves, seat, its end] ---------- */
const r2 = (n) => Math.round(n * 100) / 100;
export const cableSnap = (a) => a.hooked ? [a.tight ? 2 : 1, r2(cableShare(a)), a.turn < 0 ? -1 : 1, r2(a.start), a.heaves, a.seat, ...(a.line || [a.x, 0, a.z]).map(r2)] : 0;
const lookOf = (a) => a.hooked ? { stage: a.tight ? 2 : 1, u: cableShare(a), way: a.turn < 0 ? -1 : 1, start: a.start, heaves: a.heaves, seat: a.seat, end: a.line || [a.x, 0, a.z] } : null;
export const cableLook = (a) => Array.isArray(a.w) ? { stage: a.w[0], u: a.w[1], way: a.w[2], start: a.w[3], heaves: a.w[4], seat: a.w[5], end: a.w.slice(6) } : lookOf(a);

/* ============================================================
   THE LOOK
   ============================================================ */
const V = { legs: new Map(), ties: new Map(), loose: [] };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _col = new THREE.Color(), _hot = new THREE.Color(CABLE.hot), _cool = new THREE.Color(CABLE.color);
// the hand it is in: this hero's own left hand, or about where a partner's is
function handAt(look, out){
  if (look.seat === mySeat()){
    const S = player.rig && player.rig.sockets;
    if (S && S.handL) return S.handL.getWorldPosition(out);
    const p = playerPos(); return out.set(p.x, p.y + 1.25, p.z);
  }
  const m = players.find(q => !q.local && q.slot === look.seat), [x, y, z] = m ? [m.pos.x, m.pos.y, m.pos.z] : look.end;
  return out.set(x, y + 1.25, z);
}
/* the way round: a ring on the ground that fills from where you started, and three arrowheads running ahead of you */
const ARROW = (() => { const s = new THREE.Shape(); s.moveTo(0, 0.42); s.lineTo(0.4, -0.3); s.lineTo(0, -0.08); s.lineTo(-0.4, -0.3); s.closePath(); return new THREE.ShapeGeometry(s); })();
function guide(){
  const g = new THREE.Group(), glow = (op) => new THREE.MeshBasicMaterial({ color: CABLE.color, transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const back = ringMesh(CABLE.color, 0.05, 0.3); back.scale.setScalar(CABLE.ring);
  const fill = new THREE.Mesh(new THREE.RingGeometry(CABLE.ring - 0.42, CABLE.ring + 0.06, 72, 1), glow(0.95)); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.09; fill.renderOrder = 3;
  const heads = [0, 1, 2].map(() => { const m = new THREE.Mesh(ARROW.clone().rotateX(-Math.PI / 2), glow(0.9)); m.position.y = 0.1; m.renderOrder = 3; g.add(m); return m; });
  g.add(back, fill); g.traverse(o => { o.userData.noBake = true; o.frustumCulled = false; }); scene.add(g);
  return { g, fill, heads };
}
function layGuide(q, look, foot, dt){
  const { g, fill, heads } = q.guide;
  g.position.set(foot.x, 0, foot.z);
  q.u += (look.u - q.u) * Math.min(1, dt * 8);
  // (a RingGeometry laid on the floor starts at +x and runs toward -z: turned so it starts at the hook, mirrored for the other way round)
  fill.geometry.setDrawRange(0, Math.round(clamp(q.u, 0, 1) * 72) * 6);
  fill.rotation.set(-Math.PI / 2, 0, look.start - Math.PI / 2); fill.scale.y = 1;
  if (look.way < 0){ fill.rotation.z = look.start - Math.PI / 2; fill.scale.y = -1; }
  const th = Math.atan2(_a.x - foot.x, _a.z - foot.z), t = (G.gt * 1.6) % 1;
  heads.forEach((m, k) => {
    const on = look.stage === 1, at = th + look.way * (0.45 + (k + t) * 0.34); m.visible = on;
    m.position.x = Math.sin(at) * CABLE.ring; m.position.z = Math.cos(at) * CABLE.ring; m.rotation.y = at + look.way * Math.PI / 2 + Math.PI;
    m.material.opacity = 0.9 * Math.sin(Math.PI * clamp((k + t) / 3, 0, 1));
  });
}
const clearLeg = (q) => { q.line.dispose(); scene.remove(q.guide.g); dispose(q.guide.g); };
// a line that has come off: it falls where it is, and is gone in a moment
function letFall(line){ V.loose.push({ line, t: 1.4 }); }

/* every frame. legs: the walker's (walker-mesh.js) · looks: leg → cableLook · bound: the legs caught, as bits · on: false once it is
   a wreck. → the legs somebody has just heaved on */
export function drawCables(legs, looks, bound, dt, scale, on = true){
  const heaved = [];
  for (const g of legs){
    const look = on ? looks.get(g.i) : null, tied = on && !!(bound & (1 << g.i));
    let q = V.legs.get(g.i);
    if (!look){ if (q){ letFall(q.line); scene.remove(q.guide.g); dispose(q.guide.g); V.legs.delete(g.i); } }
    else {
      if (!q){ V.legs.set(g.i, q = { line: rope({ n: 16, r: CABLE.r, color: CABLE.color }), guide: guide(), u: 0, heaves: look.heaves, fresh: true }); }
      if (look.heaves > q.heaves) heaved.push(g.i);
      q.heaves = look.heaves;
      g.low.localToWorld(coilEnd(look.u, _b)); handAt(look, _a);
      if (q.fresh){ q.fresh = false; q.line.lay(_b, _a); }
      const d = _a.distanceTo(_b), out = clamp((Math.hypot(_a.x - g.pos.x, _a.z - g.pos.z) - CABLE.taut) / (CABLE.slack - CABLE.taut), 0, 1);
      const pull = g.swing || look.stage === 2 || out > 0;   // (the foot has it, or you do)
      q.line.step(dt, _b, _a, pull ? d : d * 1.1 + 0.25);
      q.line.mesh.material.color.copy(_col.copy(_cool).lerp(_hot, out));
      layGuide(q, look, g.pos, dt);
      if (pull && Math.random() < dt * 9) sparks(_b, CABLE.color, 1, 5, { life: 0.25 });
    }
    g.wound = tied ? 1 : look ? q.u * 0.92 : 0; coilShown(g, g.wound);
  }
  // the legs already caught are tied to each other: that is what brings it down
  const caught = legs.filter(g => on && bound & (1 << g.i));
  for (let k = 0; k + 1 < caught.length; k++){
    const a = caught[k], b = caught[k + 1], key = a.i + ':' + b.i;
    a.low.localToWorld(coilEnd(0.5, _a)); b.low.localToWorld(coilEnd(0.5, _b));
    let t = V.ties.get(key);
    if (!t){ V.ties.set(key, t = { line: rope({ n: 14, r: CABLE.r * 1.3, color: CABLE.color }) }); t.line.lay(_a, _b); }
    t.line.step(dt, _a, _b, Math.max(4 * scale, _a.distanceTo(_b)) * 1.02); t.seen = G.gt;
  }
  for (const [key, t] of V.ties) if (t.seen !== G.gt && dt > 0){
    V.ties.delete(key);
    if (on){ const p = t.line.P[7]; sparks(p, CABLE.color, 10, 12, { life: 0.4 }); burst(p, CABLE.color, 6, 6, 4, 0.5); t.line.cut(0.5); letFall(t.line); } else t.line.dispose();
  }
  for (let i = V.loose.length - 1; i >= 0; i--){ const l = V.loose[i]; l.line.step(dt, null, null); if ((l.t -= dt) <= 0){ l.line.dispose(); V.loose.splice(i, 1); } }
  return heaved;
}
export function clearCables(){
  for (const q of V.legs.values()) clearLeg(q);
  for (const t of V.ties.values()) t.line.dispose();
  for (const l of V.loose) l.line.dispose();
  V.legs.clear(); V.ties.clear(); V.loose.length = 0;
}
