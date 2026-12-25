// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUNTER'S SHIP: what the Magistrate sends to fetch VX-7 and whatever it has caught (game/snatch.js). Narrow and dark,
// its wings hung low like a bird about to drop, and at its tail a hold you can see right into, lit red. The floor of the
// hold is HOLD.y up while it stands on its skids; the ramp is hinged there and comes down toward -z.
//
// Built as the other ships are (world/arenas/outpost.js buildGunship), but with no collision of its own: whoever flies it
// says what is solid. Returns { group, ramp, glow, hold (the light inside), jets: [[x, y, z]…] }.

import * as THREE from 'three';
import { toon, toonUnique, inkify } from './ink.js';

export const HOLD = { y: 1.15, z: -4.2, ramp: 3.4, w: 2.7, h: 2.9, down: -0.345, shut: 1.42 };   // the hold's floor, where it ends, how long the ramp is, the way in · the ramp's turn lowered and closed
const poly = (pts) => new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
// a side profile [z, y] made w wide, across the ship
function across(pts, w, bevel = 0.06){
  const g = new THREE.ExtrudeGeometry(poly(pts), { depth: w - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 }); g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
}
// a flat plan [x, z], t thick
function slab(pts, t){ const g = new THREE.ExtrudeGeometry(poly(pts), { depth: t, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g; }

export function buildHunterShip(c = {}){
  const g = new THREE.Group(); g.userData.noBake = true;
  const hull = toon(c.hull ?? 0x737c8a), dark = toon(c.dark ?? 0x484e5a), plate = toon(c.plate ?? 0x99a2b0), trim = toon(c.trim ?? 0xd23c2c);
  const glow = new THREE.MeshBasicMaterial({ color: 0xff8a4a, toneMapped: false }), glass = new THREE.MeshBasicMaterial({ color: 0xff4a2a, toneMapped: false });
  const hold = new THREE.MeshBasicMaterial({ color: 0x8a2a1c, toneMapped: false }), bar = new THREE.MeshBasicMaterial({ color: 0xffb080, toneMapped: false });
  const part = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ink = 0.05, into = g) => {
    const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; q.receiveShadow = true; into.add(q); if (ink) inkify(q, ink); return q;
  };
  const B = HOLD.y, W = HOLD.w / 2, T = 0.3, L = 3.7;   // the hold: its floor, its half width, how thick its walls are, how deep it goes
  // ---- the hold: a floor, a roof, two walls, and a bulkhead at the far end with the light on it ----
  part(new THREE.BoxGeometry(HOLD.w + T * 2, T, L), dark, 0, B - T / 2, HOLD.z + L / 2);
  part(new THREE.BoxGeometry(HOLD.w + T * 2 + 0.1, 0.42, L + 0.2), hull, 0, B + HOLD.h + 0.2, HOLD.z + L / 2);
  for (const s of [-1, 1]){
    part(new THREE.BoxGeometry(T, HOLD.h + T, L), hull, s * (W + T / 2), B + HOLD.h / 2 - T / 2, HOLD.z + L / 2);
    part(across([[-L / 2 - 0.05, -1.5], [L / 2, -1.3], [L / 2, 0.9], [-L / 2 + 0.9, 1.5], [-L / 2 - 0.05, 0.7]], 0.22, 0.03), plate, s * (W + T + 0.1), B + 1.55, HOLD.z + L / 2 + 0.1);   // the armour over it
    part(new THREE.BoxGeometry(0.06, 0.16, L - 0.2), trim, s * (W + T + 0.24), B + 1.15, HOLD.z + L / 2 + 0.2, 0, 0, 0, 0);
    // inside: ribs, and a strip of light along the foot of each wall
    for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(0.1, HOLD.h - 0.1, 0.16), dark, s * (W - 0.05), B + HOLD.h / 2, HOLD.z + 0.6 + i * 1.15, 0, 0, 0, 0);
    part(new THREE.BoxGeometry(0.05, 0.06, L - 0.3), bar, s * (W - 0.06), B + 0.12, HOLD.z + L / 2, 0, 0, 0, 0);
  }
  const back = part(new THREE.PlaneGeometry(HOLD.w, HOLD.h), hold, 0, B + HOLD.h / 2, HOLD.z + L - 0.02, 0, Math.PI, 0, 0); back.castShadow = false;
  // its own red light on everything in there, whatever the sun is doing outside
  const lit = (col, geo, x, y, z, rx, ry) => { const q = part(geo, new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), x, y, z, rx, ry, 0, 0); q.castShadow = q.receiveShadow = false; };
  for (const s of [-1, 1]) lit(0x5c2016, new THREE.PlaneGeometry(L, HOLD.h), s * (W - 0.01), B + HOLD.h / 2, HOLD.z + L / 2, 0, -s * Math.PI / 2);
  lit(0x7a2c1c, new THREE.PlaneGeometry(HOLD.w, L), 0, B + 0.01, HOLD.z + L / 2, -Math.PI / 2, 0); lit(0x3e140e, new THREE.PlaneGeometry(HOLD.w, L), 0, B + HOLD.h - 0.02, HOLD.z + L / 2, Math.PI / 2, 0);
  part(new THREE.BoxGeometry(1.1, 2.2, 0.08), dark, 0, B + 1.1, HOLD.z + L - 0.1, 0, 0, 0, 0);                    // the way through to the cockpit, shut
  for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.1, 2.0, 0.06), bar, s * 0.82, B + 1.25, HOLD.z + L - 0.12, 0, 0, 0, 0);
  for (const z of [0.75, 2.2]) part(new THREE.BoxGeometry(1.5, 0.05, 0.14), bar, 0, B + HOLD.h - 0.04, HOLD.z + z, 0, 0, 0, 0);
  part(new THREE.BoxGeometry(HOLD.w + 0.5, 0.2, 0.16), trim, 0, B + HOLD.h + 0.1, HOLD.z - 0.1);   // the lintel over the ramp
  // ---- the fore hull: long, falling away to a beak ----
  const z0 = HOLD.z + L;
  part(across([[z0 - 0.1, 0.85], [z0 + 3.2, 0.95], [z0 + 5.4, 1.75], [z0 + 5.7, 2.15], [z0 + 3.9, 3.05], [z0 + 1.9, 4.2], [z0 - 0.1, 4.45]], HOLD.w + T * 2, 0.16), hull);
  part(across([[z0 + 0.2, 4.1], [z0 + 1.8, 4.05], [z0 + 3.6, 3.1], [z0 + 3.5, 3.4], [z0 + 1.7, 4.45], [z0 + 0.2, 4.6]], 1.3, 0.04), dark);
  for (const s of [-1, 1]){
    part(across([[z0 + 0.2, 1.5], [z0 + 3.6, 1.55], [z0 + 5.1, 1.95], [z0 + 3.5, 2.6], [z0 + 0.2, 3.1]], 0.2, 0.03), plate, s * (W + T + 0.06));
    const eye = part(new THREE.BoxGeometry(0.08, 0.13, 1.25), glass, s * 0.86, 3.02, z0 + 4.05, 0.46, s * 0.2, 0, 0); eye.castShadow = false;   // its canopy: a slit down each side of the beak, and a red light behind it
  }
  part(across([[z0 + 4.2, 1.2], [z0 + 6.4, 1.55], [z0 + 5.5, 1.85], [z0 + 4.2, 1.6]], 0.34, 0.03), trim);     // the beak's lower lip
  // ---- the wings: out, back and down ----
  const wing = slab([[0, 1.9], [1.5, 0.9], [4.3, -2.6], [4.0, -3.3], [1.9, -1.9], [0, -2.0]], 0.2), edge = slab([[1.5, 0.98], [1.72, 0.72], [4.42, -2.62], [4.3, -2.6]], 0.26);
  for (const s of [-1, 1]){
    const w = new THREE.Group(); w.position.set(s * (W + 0.2), 3.75, -0.9); w.rotation.z = -s * 0.42; w.scale.x = s; g.add(w);
    const m = part(wing, s > 0 ? hull : toonUnique(c.hull ?? 0x737c8a), 0, 0.1, 0, 0, 0, 0, 0.05, w), e = part(edge, trim, 0, 0.13, 0, 0, 0, 0, 0, w);
    if (s < 0) for (const q of [m, e]) q.material.side = THREE.DoubleSide;
    // an engine in the crook of each
    part(new THREE.CylinderGeometry(0.62, 0.74, 3.1, 12), dark, s * (W + 1.05), 3.35, -1.5, Math.PI / 2);
    part(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 12), plate, s * (W + 1.05), 3.35, -0.5, Math.PI / 2);
    const n = new THREE.Mesh(new THREE.CircleGeometry(0.62, 14), glow); n.position.set(s * (W + 1.05), 3.35, -3.07); n.rotation.y = Math.PI; g.add(n);
    for (const z of [-3.1, 2.4]){ part(new THREE.BoxGeometry(0.22, B - 0.1, 0.3), dark, s * 1.15, (B - 0.1) / 2 + 0.05, z, 0, 0, s * 0.12); part(new THREE.BoxGeometry(0.4, 0.12, 0.9), dark, s * 1.2, 0.06, z); }   // the skids
  }
  // ---- the ramp ----
  const ramp = new THREE.Group(); ramp.position.set(0, B - 0.08, HOLD.z); ramp.rotation.x = HOLD.down; g.add(ramp);
  part(new THREE.BoxGeometry(HOLD.w - 0.1, 0.14, HOLD.ramp), dark, 0, 0, -HOLD.ramp / 2, 0, 0, 0, 0.05, ramp);
  for (let i = 0; i < 6; i++) part(new THREE.BoxGeometry(HOLD.w - 0.6, 0.04, 0.1), plate, 0, 0.08, -0.4 - i * 0.5, 0, 0, 0, 0, ramp);
  for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.08, 0.05, HOLD.ramp - 0.2), bar, s * (W - 0.14), 0.08, -HOLD.ramp / 2, 0, 0, 0, 0, ramp);
  return { group: g, ramp, glow, hold, solids: [], jets: [[-(W + 1.05), 3.35, -3.1], [W + 1.05, 3.35, -3.1]] };
}
// a point on the ramp or in the hold, k m out from the hinge (below 0: inside), in the ship's own space
export function onRamp(sh, k, x = 0, out = new THREE.Vector3()){
  if (k <= 0) return out.set(x, HOLD.y, HOLD.z - k);
  const a = sh.ramp.rotation.x; return out.set(x, HOLD.y - 0.08 + Math.sin(a) * k + 0.1, HOLD.z - Math.cos(a) * k);
}
