// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EVERYBODY ON BOARD: whoever fights beside you goes up the ramp before a ship that takes you away leaves the ground
// (game/endings.js: every mission that ends on one). You stand at the foot of it, and they come: run to it, pass you on the
// side you aren't on, and go up one behind another. The last of them wait for you in the hatch, either side of where you will
// stand, and ride up beside you; the rest are inside. Nobody is left behind: a squadmate who is down is got up first, and one
// who can't find the way in `most` seconds is counted in.
//
// Co-op: the host walks them and the guests' puppets follow (a man who is inside stands in the hull, on every screen), and each
// screen places the ones in the hatch on its own ship as it climbs.

import * as THREE from 'three';
import { allies, handWalk, reinforceSquad } from '../allies/squad.js';
import { unstation } from '../allies/stations.js';
import { players } from '../player/players.js';
import { PICKUP, ABOARD as D } from '../data/endings.js';

const HINGE = 4.2, FLOOR = 1.22, SLOPE = 0.36;   // (the gunship's ramp, world/arenas/outpost.js: how far back its hinge is, how high a boot stands there, how steep it lies)
const FRESH = () => ({ t: 0, men: new Map(), seats: null });
let B = FRESH();
const tail = (P) => (P.yaw ? 1 : -1), _v = new THREE.Vector3();
// how high a boot stands on the ramp, `back` m behind the ship's middle (lie: how steep it lies now)
const step = (back, lie = SLOPE) => Math.max(0, FLOOR - Math.max(0, back - HINGE) * Math.sin(lie));
// the places in the hatch that no hero (endings.js HATCH) and no child got out of there has: [across, back]
const places = (child) => D.hatch.filter(([x]) => x < 0 ? players.length < 2 : players.length < 3 && !child);
const turnTo = (g, yaw, dt) => { g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 8); };
const inside = (a, on) => { a.aboard = on; a.group.visible = !on; };   // (aboard: no marker on him, and nothing to say to him: allies/squad.js)

// the host, every frame somebody is at the ramp: true once they are all in. P: the ship's { at, yaw } · child: somebody has the place on the right
export function squadAboard(P, dt, child){
  if (!B.t) reinforceSquad();
  B.t += dt; B.P = P; B.child = child;
  for (const a of allies) if (!a.net && !B.men.has(a) && !(a.hand && a.story)){ unstation(a); const m = { leg: 0, side: 0, at: null }; B.men.set(a, m); a.hand = (a, h) => walk(a, m, h); }
  for (const a of B.men.keys()) if (!allies.includes(a)) B.men.delete(a);
  return B.t > D.most || [...B.men.values()].every(m => m.leg === 2);
}
export const boardingOn = () => B.t > 0;
function walk(a, m, dt){
  const P = B.P, p = a.group.position, f = tail(P), back = (p.z - P.at[1]) * f;
  if (m.leg === 0){
    const z = P.at[1] + f * (PICKUP.foot + 0.3); if (!m.side){ const h = players.reduce((n, q) => Math.hypot(q.pos.x - P.at[0], q.pos.z - z) < Math.hypot(n.pos.x - P.at[0], n.pos.z - z) ? q : n, players[0]); m.side = h.pos.x > P.at[0] + 0.05 ? -1 : h.pos.x < P.at[0] - 0.05 ? 1 : p.x < P.at[0] ? -1 : 1; }
    const x = P.at[0] + m.side * D.lane, far = Math.hypot(x - p.x, z - p.z);
    if (far < 0.4) m.leg = 1; else if (!held(a, m, back, far)) handWalk(a, x, z, Math.max(D.run, far / Math.max(0.5, D.most - 2.2 - B.t)), dt);
    return { still: false };
  }
  // up it: the last of them stop in the hatch, and the rest go in
  if (m.leg === 1 && !m.at){
    const left = [...B.men.values()].filter(q => q.leg < 2 && !q.at && q !== m).length, free = places(B.child).filter(s => ![...B.men.values()].some(q => q.at === s));
    if (back < HINGE + 2.4 || free.length > left) m.at = free.length > left ? free.length > 1 ? free.find(([x]) => -f * x * m.side < 0) : free[0] : D.inside;
  }
  const [ax, ab] = m.at || [0, HINGE + 1.2], x = m.at && m.at !== D.inside ? P.at[0] - f * ax : P.at[0] + m.side * D.lane, z = P.at[1] + f * ab;
  if (m.leg === 1 && !held(a, m, back, 0)){ if (handWalk(a, back > ab + 0.5 ? P.at[0] + m.side * D.lane : x, z, D.up, dt, true) < 0.15 && m.at) m.leg = 2; }
  p.y = step((p.z - P.at[1]) * f);
  if (m.leg === 2){ if (m.at === D.inside){ p.set(P.at[0], FLOOR, P.at[1] + f * 1.5); inside(a, true); } else turnTo(a.group, f > 0 ? 0 : Math.PI, dt); }
  return { still: m.leg === 2, face: a.group.rotation.y };
}
// one behind another: whoever is just ahead of him on his own side goes first
function held(a, m, back, far){
  const p = a.group.position;
  for (const [o, n] of B.men) if (o !== a && n.leg === 1 && n.side === m.side && (m.leg === 1 || far < 1.5)){ const q = o.group.position, d = back - (q.z - B.P.at[1]) * tail(B.P); if (d > 0 && d < D.gap && Math.hypot(q.x - p.x, q.z - p.z) < D.gap) return true; }
  return false;
}

// every screen, every frame the ship is climbing: who is in the hatch rides in it, and everybody else is inside. ship: world/arenas/outpost.js buildGunship
export function squadRides(ship, P, dt, child){
  const f = tail(P), yaw = f > 0 ? 0 : Math.PI;
  if (!B.seats){   // (where each of them stood as it left the ground: a guest goes by that alone, by the host's last word on it: his puppets are a step behind. By name: somebody can be put back on his feet by the chapter's close)
    B.seats = new Map(); const free = places(child);
    for (const a of allies){ const p = a.net ? a.want : a.group.position, m = B.men.get(a), back = (p.z - P.at[1]) * f, ax = (P.at[0] - p.x) * f; let s = a.net ? Math.abs(back - D.hatch[0][1]) < 1.1 && free.find(([x]) => Math.abs(x - ax) < 0.8 && ![...B.seats.values()].some(q => q && q[0] === x)) : m && free.includes(m.at) && m.leg === 2 && m.at; if ([...B.seats.values()].includes(s)) s = null; B.seats.set(a.name, s || null); }
  }
  ship.group.updateMatrixWorld();
  for (const a of allies){
    const s = B.seats.get(a.name); if (!s){ inside(a, true); continue; }
    inside(a, false); a.aboard = true;
    const at = ship.group.localToWorld(_v.set(s[0], step(s[1], -ship.ramp.rotation.x), -s[1])).clone();
    a.group.position.copy(at); a.group.rotation.y = yaw; if (a.net){ a.want.copy(at); a.wantYaw = yaw; } else a.hand = (a) => { a.group.position.copy(at); return { still: true, face: yaw }; };
  }
}
// a guest, while the ship stands there: whoever the host has put in the hull is not seen, nor his marker
export function puppetsAboard(P){ const f = tail(P); for (const a of allies) if (a.net){ const p = a.group.position; inside(a, Math.abs(p.x - P.at[0]) < 2.2 && (p.z - P.at[1]) * f < HINGE - 0.2 && (p.z - P.at[1]) * f > -HINGE && p.y > 0.8); } }
export function clearAboard(){
  for (const a of allies){ if (B.men.has(a) || B.seats && B.seats.get(a.name)) a.hand = null; if (a.aboard) inside(a, false); }
  B = FRESH();
}
// tests: how each of them is getting on
export const aboardState = () => ({ t: B.t, men: [...B.men].map(([a, m]) => ({ name: a.name, leg: m.leg, hatch: !!m.at && m.at !== D.inside })), seats: B.seats ? [...B.seats.values()].filter(Boolean).length : 0 });
