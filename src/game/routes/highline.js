// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HIGH LINE: the Mandalorian's way through a map (data/routes.js LINE has the numbers, world/routes.js puts the masts
// and cables up). F at a mast's foot winches him up to its deck, no jetpack needed. Off the deck he hangs from the cable by
// his left hand and rides it over the fight with a gun in his right: F, or running off along it. W held carries on to the
// next cable, SPACE lets go, and a slam out of it burns no fuel. In the air near a cable, F catches it.
//
// What it's worth: every shot from the cable or off a fresh deck hits harder (player/parkour.js momentumShot), a ride pays
// jet fuel back, and coming down off it opens a fight (game/routes/arrive.js). What it isn't is a place to stay: shooters
// and jet troopers reach a deck as they reach anything, and one sat on for long gets a detonator lobbed onto it.

import * as THREE from 'three';
import { G, keys, player, shared, enemies, isMando } from '../../state.js';
import { V3, clamp } from '../../utils.js';
import { LINE } from '../../data/routes.js';
import { MOVE } from '../../data/movement.js';
import { cableAt, lookFrom } from '../../world/routes.js';
import { playerPos, fwd } from '../../player/helpers.js';
import { startRide, endRide } from '../../player/ride.js';
import { flowLink } from '../../player/parkour.js';
import { players, targetable } from '../../player/players.js';
import { gauntletPoint } from '../../fx/palms.js';
import { sparks, puff } from '../../fx/ink.js';
import { floater } from '../../fx/floaters.js';
import { S, sfx } from '../../audio/sfx.js';
import { toon, inkify } from '../../world/ink.js';
import { scene } from '../../engine/renderer.js';
import { throwGrenade, grenadeTell, lobClear } from '../../enemies/grenades.js';
import { unaware } from '../../enemies/patrol.js';
import { tutEvent } from '../tutor-bus.js';
import { arrive } from './arrive.js';

export const LINE_COLOR = '#ffb648';
const H = { deck: null, left: new Map(), drop: 0, roost: new Map(), strands: [], hook: null };
const P = new THREE.Vector3(), Q = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const masts = () => shared.routes ? shared.routes.masts : [];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// the mast whose deck these feet are on (or just over), and the one they're at the foot of
export const deckUnder = (p) => masts().find(m => Math.abs(p.x - m.x) < LINE.half + 0.3 && Math.abs(p.z - m.z) < LINE.half + 0.3 && p.y > m.h - 0.3 && p.y < m.h + 1.4) || null;
export function footOf(p, r = LINE.reach){
  let best = null, bd = r;
  if (p.y < 2.2) for (const m of masts()){ const d = flat(m, p); if (d < bd){ bd = d; best = m; } }
  return best;
}
// the cable off mast m that runs nearest the way (dx, dz) points: { c, to, dot }
function cableFrom(m, dx, dz, not){
  let best = null;
  for (const c of shared.routes.cables){
    if (c === not || (c.a !== m && c.b !== m)) continue;
    const to = c.a === m ? c.b : c.a, dot = ((to.x - m.x) * dx + (to.z - m.z) * dz) / (c.len * (Math.hypot(dx, dz) || 1));
    if (!best || dot > best.dot) best = { c, to, dot };
  }
  return best;
}
// a cable within a hand's reach of a body in the air: { c, s (metres along it from c.a) }
function cableBy(p){
  let best = null, bd = 1.8;
  for (const c of shared.routes ? shared.routes.cables : []){
    const dx = c.b.x - c.a.x, dz = c.b.z - c.a.z, t = clamp(((p.x - c.a.x) * dx + (p.z - c.a.z) * dz) / (c.len * c.len), 0.04, 0.96);
    cableAt(c.a, c.b, t, P);
    const d = Math.hypot(P.x - p.x, P.y - LINE.hang - p.y, P.z - p.z);
    if (d < bd){ bd = d; best = { c, s: t * c.len }; }
  }
  return best;
}

/* ---------- up the mast ---------- */
export function winch(m){
  const p = playerPos(), dx = p.x - m.x, dz = p.z - m.z;
  // up past whichever edge of the deck he's nearest, then in over it
  const ux = Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) || 1 : 0, uz = ux ? 0 : Math.sign(dz) || 1, o = LINE.half + 0.5, i = LINE.half - 0.5;
  startRide({ kind: 'winch', m, x0: p.x, y0: p.y, z0: p.z, line: V3(m.x, m.h + LINE.cable, m.z), jump: () => true, off: winched,
    step(r, dt, pp){
      const k = r.t / LINE.winch, out = smooth(k / 0.2), inn = smooth((k - 0.8) / 0.2), up = smooth((k - 0.04) / 0.8);
      pp.x = r.x0 + (m.x + ux * o - r.x0) * out - ux * (o - i) * inn;
      pp.z = r.z0 + (m.z + uz * o - r.z0) * out - uz * (o - i) * inn;
      pp.y = r.y0 + (m.h + 0.35 - r.y0) * up - 0.35 * inn;
      return k >= 1;
    } });
  tutEvent('winch');
  sfx(520, 0.05, 'square', 0.05, 240); S.dash();
  sparks(r3(m.x, m.h + LINE.cable, m.z), 0xffd28a, 5, 6, { life: 0.18, size: 0.3 });
}
const r3 = (x, y, z) => Q.set(x, y, z).clone();
function winched(r, why){
  player.moveVel.set(0, 0, 0);
  if (why === 'done') onDeck(r.m);
}
// a deck he's just come to is high ground for a while: his shots hit harder (player/parkour.js momentumShot)
function onDeck(m){
  S.land(0.25); puff(V3(playerPos().x, m.h + 0.15, playerPos().z), 0xb8a88e, 0.7, 0.3);
  if (G.gt - (H.left.get(m.i) ?? -99) < LINE.roost.again) return;
  player.highT = G.gt + LINE.roost.fresh;
  floater(playerPos(), 'HIGH GROUND', LINE_COLOR);
}

/* ---------- along the cable ---------- */
export function ride(from, to, c, s = 0){
  const p = playerPos(), dx = (to.x - from.x) / c.len, dz = (to.z - from.z) / c.len;
  cableAt(from, to, s / c.len, P);
  startRide({ kind: 'line', from, to, c, s, rode: 0, dx, dz, v: clamp(player.moveVel.x * dx + player.moveVel.z * dz, 4, LINE.speed), sway: 0, swayV: 0,
    ox: p.x - P.x, oy: p.y - (P.y - LINE.hang), oz: p.z - P.z,   // (from wherever he took hold of it onto the line, over a beat)
    line: P.clone(), jump: letGo, off: rideOver, step: rideLine });
  tutEvent('line');
  sfx(1500, 0.07, 'square', 0.05, 700); S.dash();
}
function rideLine(r, dt, pp){
  const left = r.c.len - r.s, on = keys['w'] ? onward(r) : null, was = r.v;
  r.v = Math.min(on ? LINE.speed : Math.min(LINE.speed, 3 + Math.sqrt(36 * Math.max(0, left - 0.8))), r.v + LINE.accel * dt);
  r.s += r.v * dt; r.rode += r.v * dt;
  if (r.s >= r.c.len){
    if (!on){   // the far mast: down onto its deck
      pp.set(r.to.x, r.to.h + 0.02, r.to.z);
      r.line.set(r.to.x, r.to.h + LINE.cable, r.to.z);
      return true;
    }
    pay(r);
    r.s -= r.c.len; r.from = r.to; r.to = on.to; r.c = on.c; r.rode = 0;
    r.dx = (r.to.x - r.from.x) / r.c.len; r.dz = (r.to.z - r.from.z) / r.c.len;
    sfx(1100, 0.05, 'square', 0.04, 600);
  }
  cableAt(r.from, r.to, r.s / r.c.len, P);
  r.line.copy(P);
  const k = 1 - smooth(r.t / 0.2);
  pp.set(P.x + r.ox * k, P.y - LINE.hang + r.oy * k, P.z + r.oz * k);
  // he swings from the hand: trailing with speed, thrown back by the start and forward by the stop (player/animation.js)
  const want = 0.3 * r.v / LINE.speed + clamp((r.v - was) / Math.max(dt, 1e-3) / LINE.accel, -1, 1) * 0.22;
  r.swayV += ((want - r.sway) * 60 - r.swayV * 7) * dt; r.sway += r.swayV * dt;
  player.momentum = { kind: 'line', until: G.gt + MOVE.flow.strikeWindow };   // a shot from it hits harder, and for a beat after
  player.freeSlam = G.gt + 0.7;   // (mando/gadgets.js jetSlam)
  if (Math.random() < dt * r.v * 1.6) sparks(P, 0xffd28a, 1, 4, { dir: V3(-r.dx, -0.2, -r.dz), cone: 0.5, life: 0.16, size: 0.22 });
  return false;
}
// the cable past the next mast, for a rider holding on: the one nearest his way, or the way he's looking
function onward(r){
  const f = fwd();
  const n = cableFrom(r.to, r.dx + f.x * 0.6, r.dz + f.z * 0.6, r.c);
  return n && n.dot > -0.35 ? n : null;
}
function pay(r){
  if (r.rode < 3) return;
  player.jet = Math.min(player.jetMax, player.jet + LINE.fuel * Math.min(1, r.rode / 12));
  flowLink('line');
}
function letGo(r){
  if (r.t < 0.12) return true;
  endRide('jump');
  return true;
}
function rideOver(r, why){
  pay(r);
  if (why === 'done'){ player.moveVel.set(r.dx * 2, 0, r.dz * 2); onDeck(r.to); return; }
  H.drop = G.gt;
  if (player.slamming) return;   // (the slam has already taken its speed from him)
  player.moveVel.set(r.dx * r.v * LINE.letGo, 0, r.dz * r.v * LINE.letGo);
  if (why === 'jump'){ player.vy = 3.4; sfx(700, 0.06, 'square', 0.04, 1200); }
}

/* ---------- what F would do from here ---------- */
export const highline = {
  color: LINE_COLOR,
  told: { title: 'THE HIGH LINE', text: (key) => key('F') + ' winches you up. Hold ' + key('W') + ' to ride the cable, ' + key('SPACE') + ' lets go.' },
  offer(p){
    const m = deckUnder(p);
    if (m){ const f = fwd(), l = cableFrom(m, f.x, f.z); return l && { words: 'RIDE THE LINE', act: () => ride(m, l.to, l.c, along(m, l, p)) }; }
    if (!player.grounded){
      const n = cableBy(p);
      if (!n) return null;
      return { words: 'CATCH THE LINE', act: () => {   // the way he's looking along it
        const f = fwd(), fwdWay = (n.c.b.x - n.c.a.x) * f.x + (n.c.b.z - n.c.a.z) * f.z >= 0;
        ride(fwdWay ? n.c.a : n.c.b, fwdWay ? n.c.b : n.c.a, n.c, fwdWay ? n.s : n.c.len - n.s);
      } };
    }
    const b = footOf(p);
    return b && { words: 'WINCH UP', act: () => winch(b) };
  },
  // the nearest way on, for its mark: a mast's foot
  mark(p){
    if (p.y > 2.5) return null;
    const m = footOf(p, 26);
    return m && { x: m.x, y: 2.35, z: m.z, up: true };
  },
  update(dt){
    const p = playerPos(), mine = isMando() && G.mode === 'play', m = mine && !player.ride ? deckUnder(p) : null;
    if (m){
      H.left.set(m.i, G.gt);
      // running off a deck along its cable takes hold of it
      const v = player.moveVel, sp = Math.hypot(v.x, v.z);
      if (keys['w'] && sp > 3 && !player.jetActive && !player.slamming && !player.flip){
        const l = cableFrom(m, v.x, v.z), off = Math.max(Math.abs(p.x - m.x), Math.abs(p.z - m.z));
        if (l && l.dot > 0.8 && off > LINE.half - 0.3 && (p.x - m.x) * v.x + (p.z - m.z) * v.z > 0) ride(m, l.to, l.c, along(m, l, p));
      }
    } else if (!player.ride) player.highT = 0;
    // down off the line, into the fight
    if (H.drop && player.grounded && !player.ride){ if (G.gt - H.drop < 4.5 && p.y < 3) arrive(p.x, p.z, LINE_COLOR); H.drop = 0; }
    if (!G.coopGuest) roost(dt);
    strands();
  },
  // where a lesson on it starts: a few steps from the mast nearest the middle · foes: three beside the cable off it
  lesson(){
    const m = [...masts()].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0], c = m && shared.routes.cables.find(c => c.a === m || c.b === m);
    if (!c) return null;
    const to = c.a === m ? c.b : c.a, dx = (to.x - m.x) / c.len, dz = (to.z - m.z) / c.len, mx = (m.x + to.x) / 2, mz = (m.z + to.z) / 2;
    const side = Math.sign(-mx * -dz + -mz * dx) || 1;   // (on the middle's side of it, where there's room)
    return { ...lookFrom(m.x, m.z, 6), foes: [-4, 0, 4].map(o => [mx + dx * o - dz * side * 6, mz + dz * o + dx * side * 6]) };
  },
  reset(){ H.left.clear(); H.roost.clear(); H.drop = 0; player.highT = 0; if (player.ride && (player.ride.kind === 'line' || player.ride.kind === 'winch')) player.ride = null; },
};
// how far along the cable his place on the deck is
const along = (m, l, p) => clamp(((p.x - m.x) * (l.to.x - m.x) + (p.z - m.z) * (l.to.z - m.z)) / l.c.len, 0, LINE.half + 0.4);

/* ---------- never a safe seat: a hero sat on one deck gets a detonator lobbed onto it (the host's foes throw it) ---------- */
function roost(dt){
  for (const h of players){
    const m = targetable(h) ? deckUnder(h.pos) : null;
    let r = H.roost.get(h);
    if (!r) H.roost.set(h, r = { m: null, t: 0, e: null });
    if (r.m !== m){ r.m = m; r.t = 0; r.e = null; }
    if (!m) continue;
    r.t += dt;
    const R = LINE.ranged;
    if (r.t < R.after) continue;
    if (!r.e){   // someone below reaches for one: the pin is heard a beat before it flies
      r.e = thrower(m); r.at = r.t + 0.55;
      if (r.e) grenadeTell(r.e, h); else r.t = R.after - 1.5;
    } else if (r.t > r.at){
      const g = r.e.group.position;
      if (!r.e.dead) throwGrenade({ t: { blastR: R.blastR, fuse: R.fuse, dmg: R.dmg } }, V3(g.x, g.y + 1.9, g.z), V3(m.x, m.h, m.z));
      r.e = null; r.t = R.after - R.every;
    }
  }
}
function thrower(m){
  let best = null, bd = 1e9;
  for (const e of enemies){
    if (e.dead || e.converted || e.net || e.yielding || e.state === 'spawn' || e.state === 'stagger' || e.state === 'grasped' || e.stunT > 0 || unaware(e) || (e.t && e.t.boss)) continue;
    const g = e.group.position, d = flat(g, m);
    if (d < 3 || d > 24) continue;
    const off = Math.abs(d - 11);
    if (off < bd && lobClear(V3(g.x, g.y + 1.9, g.z), V3(m.x, m.h, m.z))){ bd = off; best = e; }
  }
  return best;
}

/* ---------- the line itself: from each rider's left hand to the cable, with the grip he hangs from ---------- */
function strand(i){
  if (H.strands[i]) return H.strands[i];
  const g = new THREE.Group(), dark = toon(0x2a2d33), steel = toon(0x8f8a80);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 5), dark); rope.name = 'rope';
  const grip = new THREE.Group(); grip.name = 'grip';
  const wheel = (x) => { const w = inkify(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 9), steel), 0.02); w.rotation.z = Math.PI / 2; w.position.set(0, 0.05, x); return w; };
  grip.add(wheel(-0.1), wheel(0.1), inkify(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.34), dark), 0.02));
  g.add(rope, grip); scene.add(g);
  g.traverse(o => { o.userData.noBake = true; });
  return H.strands[i] = { g, rope, grip };
}
export function strands(){
  let n = 0;
  const show = (hand, at, dx, dz, grip) => {
    const s = strand(n++), len = hand.distanceTo(at);
    s.g.visible = true; s.grip.visible = grip;
    s.grip.position.copy(at); if (grip) s.grip.rotation.y = Math.atan2(dx, dz);
    s.rope.position.copy(hand).add(at).multiplyScalar(0.5); s.rope.scale.set(1, Math.max(0.01, len), 1);
    s.rope.quaternion.setFromUnitVectors(UP, P.copy(at).sub(hand).normalize());
  };
  const r = player.ride;
  if (r && r.line && player.rig) show(gauntletPoint(), r.line, r.dx || 0, r.dz || 1, r.kind === 'line');
  for (const h of players) if (!h.local && h.here && h.line && h.puppet && h.puppet.rig) show(gauntletPoint(h.puppet), Q.set(h.line[0], h.line[1], h.line[2]), h.vel.x, h.vel.z, !!h.line[3]);
  for (let i = n; i < H.strands.length; i++) H.strands[i].g.visible = false;
}
