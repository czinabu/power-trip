// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WALKER'S CABLE (data/handwork.js CABLE has the numbers): what happens at a leg between the hook going on and the leg
// being tangled. Two halves:
//
//   THE WORK (the host, or alone)   workCable(a, …): whoever hooked it carries it. Running round the leg winds it on. Each
//     time the foot comes up the line goes tight, and a HEAVE on the mark (game/handwork.js, a `pull`) winds on a lot more
//     and drags the step short. Wound on, F held pulls it tight and the leg is tangled. Stay out too far and it slips.
//     Then the same cable is still in that hero's hands: carried to the next leg it goes on by itself, and from there it is
//     run round that leg AND every leg already caught. The feet are dragged together as it winds on (walker.js drawIn).
//   THE LOOK (every screen)   drawCables(…): a line that hangs and goes taut from the leg to the hand, the coil growing on
//     the shin, the way round on the ground filling as you go, and the loops that hold the caught legs together.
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
import { toonUnique } from '../world/ink.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { eventAll } from '../audio/events.js';
import { offerWork, takeWork, takeCall } from './handwork.js';
import { LOCK } from './locks.js';
import { ringMesh, dispose } from './twists/kit.js';
import { BODY, coilShown, coilEnd } from './walker-mesh.js';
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
export function hookCable(a, foot, seat = null){
  let h = null, bd = 1e9;
  for (const q of players){ if (!up(q) || (seat != null && seatOf(q) !== seat)) continue; const d = Math.hypot(q.pos.x - a.x, q.pos.z - a.z); if (d < bd){ bd = d; h = q; } }
  if (!h) return;
  Object.assign(a, { hooked: true, tight: false, turn: 0, best: 0, extra: 0, far: 0, wait: 0, heaves: 0, seat: seatOf(h), px: h.pos.x, pz: h.pos.z,
                     start: Math.atan2(h.pos.x - foot.x, h.pos.z - foot.z), line: null, need: CABLE.turn, out: 0 });
}
export const cableShare = (a) => a.tight ? 1 : a.hooked ? Math.min(1, (a.best + a.extra) / a.need) : 0;
/* where a cable is run: round one foot, or round all of `feet` → { x, z, ring } */
export function wayRound(feet){
  let x = 0, z = 0, r = 0; for (const f of feet){ x += f.x / feet.length; z += f.z / feet.length; }
  if (feet.length < 2) return { x, z, ring: CABLE.ring };
  for (const f of feet) r = Math.max(r, Math.hypot(f.x - x, f.z - z));
  return { x, z, ring: r + CABLE.room };
}
// the hero who has it in his hands, if he is on his feet
export const holder = (seat) => players.find(q => seatOf(q) === seat && up(q)) || null;
/* one frame of it. foot: the way round (wayRound), many: it goes round more than one leg. → 'slip' | 'tight' (done: tangle it) | a heave:
   { clean } or { missed } | null. T: s of work the whole leg is worth */
export function workCable(a, foot, many, T, dt){
  const h = holder(a.seat), slack = foot.ring + CABLE.slack, reach = slack * 1.5;
  a.need = many ? CABLE.loop : CABLE.turn;
  if (!h) return 'slip';
  const p = h.pos, x = p.x - foot.x, z = p.z - foot.z, d = Math.hypot(x, z);
  a.far = d > slack ? a.far + dt : 0; a.out = d - foot.ring;
  if (a.far > CABLE.grace || d > reach) return 'slip';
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
      a.extra += w / HAND.give * CABLE.heave * a.need / CABLE.turn * (heroOf(h) === 'jedi' ? CABLE.force : 1 + CABLE.mate * men);
      a.heaves++; out = { clean: w >= HAND.givePerfect - 0.01 };
    } else if (w < 0){ a.extra = Math.max(-a.best, a.extra - CABLE.slip); out = { missed: true }; }
    const u = cableShare(a), now = Math.floor(u * 8);
    if (now > was) eventAll('wind', V3(foot.x, 1.6, foot.z), { u });
    if (u >= 1){ a.tight = true; a.wait = 0; }
    else offerWork({ id, x: foot.x, z: foot.z, r: reach, kind: 'pull', what: 'heave', seat: a.seat });
  }
  if (a.tight){
    const id = 'c' + a.leg;
    if (takeCall(id) || (a.wait += dt) > CABLE.alone) return 'tight';
    offerWork({ id, x: foot.x, z: foot.z, r: reach, kind: 'hold', what: 'cinch', time: CABLE.cinch, seat: a.seat });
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
const V = { legs: new Map(), loops: [], held: null, loose: [] };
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
  const { g, fill, heads } = q.guide, k0 = foot.ring / CABLE.ring;
  g.position.set(foot.x, 0, foot.z); g.scale.set(k0, 1, k0);
  q.u += (look.u - q.u) * Math.min(1, dt * 8);
  // (a RingGeometry laid on the floor starts at +x and runs toward -z: turned so it starts at the hook, mirrored for the other way round)
  fill.geometry.setDrawRange(0, Math.round(clamp(q.u, 0, 1) * 72) * 6);
  fill.rotation.set(-Math.PI / 2, 0, look.start - Math.PI / 2); fill.scale.y = 1;
  if (look.way < 0){ fill.rotation.z = look.start - Math.PI / 2; fill.scale.y = -1; }
  const th = Math.atan2(_a.x - foot.x, _a.z - foot.z), t = (G.gt * 1.6) % 1;
  heads.forEach((m, k) => {
    const on = look.stage === 1, at = th + look.way * (0.45 + (k + t) * 0.34); m.visible = on; m.scale.setScalar(1 / k0);
    m.position.x = Math.sin(at) * CABLE.ring; m.position.z = Math.cos(at) * CABLE.ring; m.rotation.y = at + look.way * Math.PI / 2 + Math.PI;
    m.material.opacity = 0.9 * Math.sin(Math.PI * clamp((k + t) / 3, 0, 1));
  });
}
const clearLeg = (q) => { q.line.dispose(); scene.remove(q.guide.g); dispose(q.guide.g); };
// a line that has come off: it falls where it is, and is gone in a moment
function letFall(line){ V.loose.push({ line, t: 1.4 }); }

/* THE LOOPS that tie legs together: a cable wound round all of them at once, drawn as short lengths on the line a string pulled
   round their shins would take: for each way out, the shin that reaches furthest that way */
const LOOP = { turns: 3, per: 30, lo: 0.74, hi: 0.5, step: 0.2, r: 0.98 };
const LEN = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _w = new THREE.Vector3();
function loopOf(mask, tier){
  const n = LOOP.turns * LOOP.per, make = (mat) => { const m = new THREE.InstancedMesh(LEN, mat, n); m.count = 0; m.frustumCulled = false; m.userData.noBake = true; scene.add(m); return m; };
  const L = { mask, tier, u: 0, at: 0, way: 1, mesh: make(toonUnique(CABLE.color)), rim: make(new THREE.MeshBasicMaterial({ color: 0x140e0a, side: THREE.BackSide })) };
  L.mesh.castShadow = true;
  return L;
}
const freeLoop = (L) => { for (const m of [L.mesh, L.rim]){ scene.remove(m); m.material.dispose(); m.dispose(); } };
// the point of the loop out toward `th` (a heading), k (0..1) of the way up it
function loopAt(legs, L, th, k, scale, out){
  const x = Math.sin(th), z = Math.cos(th), f = LOOP.lo + (LOOP.hi - LOOP.lo) * k - L.tier * LOOP.step; let best = -1e9;
  for (const g of legs){
    if (!(L.mask & (1 << g.i))) continue;
    g.low.localToWorld(_w.set(0, -BODY.lower * f, 0)); const d = _w.x * x + _w.z * z;
    if (d > best){ best = d; out.copy(_w); }
  }
  out.x += x * LOOP.r * scale; out.z += z * LOOP.r * scale; return out;
}
// wound on as far as u, its running end out toward `at` → that end, in out
function layLoop(legs, L, scale, out){
  const N = LOOP.turns * LOOP.per, n = Math.round(clamp(L.u, 0, 1) * N), r = CABLE.r * 1.35;
  const spot = (i, o) => loopAt(legs, L, L.at - L.way * (n - i) / LOOP.per * TAU, i / N, scale, o);
  spot(0, _p);
  for (let i = 0; i < n; i++){
    spot(i + 1, _d); _s.copy(_d).add(_p).multiplyScalar(0.5); const mid = _w.copy(_s); _s.subVectors(_d, _p); const l = _s.length() || 1e-3;
    _q.setFromUnitVectors(UP, _s.multiplyScalar(1 / l)); _p.copy(_d);
    L.mesh.setMatrixAt(i, _m.compose(mid, _q, _s.set(r, l * 1.04, r))); L.rim.setMatrixAt(i, _m.compose(mid, _q, _s.set(r + 0.02, l * 1.04, r + 0.02)));
  }
  L.mesh.count = L.rim.count = n; L.mesh.instanceMatrix.needsUpdate = L.rim.instanceMatrix.needsUpdate = true;
  return out.copy(_p);
}
const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };

/* every frame. legs: the walker's (walker-mesh.js) · looks: leg → cableLook · bound: the legs caught, as bits · lead: the cable on
   its way from a caught leg to the next ({ leg, seat, end }) · on: false once it is a wreck. → the legs somebody has just heaved on */
export function drawCables(legs, looks, bound, lead, dt, scale, on = true){
  const heaved = [];
  for (const g of legs){
    const look = on ? looks.get(g.i) : null, tied = on && !!(bound & (1 << g.i)), mask = bound | (1 << g.i), many = bits(mask) > 1;
    let q = V.legs.get(g.i);
    if (!look){
      // (caught: the loop it was winding stays on, with whatever it caught)
      if (q){ if (q.loop){ if (tied){ q.loop.u = 1; q.loop.mask = bound; V.loops.push(q.loop); } else freeLoop(q.loop); } letFall(q.line); scene.remove(q.guide.g); dispose(q.guide.g); V.legs.delete(g.i); }
    } else {
      if (!q){ V.legs.set(g.i, q = { line: rope({ n: 16, r: CABLE.r, color: CABLE.color }), guide: guide(), u: 0, heaves: look.heaves, fresh: true, loop: null }); }
      if (look.heaves > q.heaves) heaved.push(g.i);
      q.heaves = look.heaves; handAt(look, _a);
      const way = wayRound(many ? legs.filter(l => mask & (1 << l.i)).map(l => l.pos) : [g.pos]);
      if (many){
        const L = q.loop ||= loopOf(mask, Math.min(1, V.loops.length)); L.mask = mask; L.u = q.u; L.way = look.way; L.at = Math.atan2(_a.x - way.x, _a.z - way.z);
        layLoop(legs, L, scale, _b);
      } else g.low.localToWorld(coilEnd(look.u, _b));
      if (q.fresh){ q.fresh = false; q.line.lay(_b, _a); }
      const d = _a.distanceTo(_b), out = clamp((Math.hypot(_a.x - way.x, _a.z - way.z) - way.ring - CABLE.taut) / (CABLE.slack - CABLE.taut), 0, 1);
      const pull = g.swing || look.stage === 2 || out > 0;   // (the foot has it, or you do)
      q.line.step(dt, _b, _a, pull ? d : d * 1.1 + 0.25);
      q.line.mesh.material.color.copy(_col.copy(_cool).lerp(_hot, out));
      layGuide(q, look, way, dt);
      if (pull && Math.random() < dt * 9) sparks(_b, CABLE.color, 1, 5, { life: 0.25 });
    }
    g.wound = tied ? 1 : look && !many ? q.u * 0.92 : 0; coilShown(g, g.wound);
  }
  // on its way to the next leg: from the coil on the last one to the hand
  if (on && lead && legs[lead.leg]){
    legs[lead.leg].low.localToWorld(coilEnd(0.5, _b)); handAt(lead, _a);
    if (!V.held) (V.held = rope({ n: 22, r: CABLE.r, color: CABLE.color })).lay(_b, _a);
    const d = _a.distanceTo(_b), out = clamp(d / CABLE.lead * 3 - 2, 0, 1);
    V.held.step(dt, _b, _a, out > 0 ? d : d * 1.06 + 0.3); V.held.mesh.material.color.copy(_col.copy(_cool).lerp(_hot, out));
  } else if (V.held){ letFall(V.held); V.held = null; }
  // the loops on the caught legs. Two or more caught with none on them (a squad's winch, a guest just in): one goes on
  if (dt > 0 || !on) for (let i = V.loops.length - 1; i >= 0; i--){
    const L = V.loops[i]; if (on && (L.mask & bound) === L.mask) continue;
    V.loops.splice(i, 1);
    if (on){ loopAt(legs, L, L.at, 0.5, scale, _a); sparks(_a, CABLE.color, 14, 12, { life: 0.4 }); burst(_a, CABLE.color, 8, 6, 4, 0.5); }
    freeLoop(L);
  }
  if (on && bits(bound) > 1 && !V.loops.some(L => L.mask === bound)) V.loops.push(loopOf(bound, Math.min(1, V.loops.length)));
  for (const L of V.loops){ L.u = Math.min(1, L.u + dt * 2.5); layLoop(legs, L, scale, _a); }
  for (let i = V.loose.length - 1; i >= 0; i--){ const l = V.loose[i]; l.line.step(dt, null, null); if ((l.t -= dt) <= 0){ l.line.dispose(); V.loose.splice(i, 1); } }
  return heaved;
}
export function clearCables(){
  for (const q of V.legs.values()){ clearLeg(q); if (q.loop) freeLoop(q.loop); }
  for (const L of V.loops) freeLoop(L);
  for (const l of V.loose) l.line.dispose();
  if (V.held) V.held.dispose();
  V.legs.clear(); V.loops.length = V.loose.length = 0; V.held = null;
}
