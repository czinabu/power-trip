// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CELL UNDER THE ACADEMY where Master Vael is kept (chapter 11, game/thirtieth-night.js): one of the rooms that were built for the
// thirty, and the passage outside its bars, shut in on every side. It stands behind the farmhouse and is only there while it is played:
// show(true) puts it up, walls and all, and show(false) takes it away.

import * as THREE from 'three';
import { solids } from '../../state.js';
import { solidsChanged } from '../collision.js';

export const CELL = {
  hall: { x: 0, z: -16.3, hx: 12, hz: 3.4 }, room: { x: 0, z: -23.0, hx: 4, hz: 3.2 }, high: 3.9, gap: 1.05,   // · the passage, the cell, how high, and half the way in
  bench: { x: -1.3, z: -25.35, h: 0.58 }, crate: { x: 0.75, z: -23.0, h: 0.58 }, lamp: [0.95, 0.72, -25.2], jug: [3.35, 0.9, -20.7],
  ends: 11.2,   // (how far along the passage its two doors are)
};
export function buildVaelCell(parent){
  const g = new THREE.Group(), own = [], strips = [], doors = [], H = CELL.high, h = CELL.hall, r = CELL.room; parent.add(g);
  const mat = (color, rough = 0.85, metal = 0.2, emissive = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive });
  const wall = mat(0x7a6e7c, 0.9, 0.05, 0x1c1720), dark = mat(0x50485a, 0.9, 0.1, 0x141118), floor = mat(0x665c66, 0.95, 0.05, 0x17131a), steel = mat(0xa8b0bc, 0.6, 0.2, 0x20242c), warn = mat(0xb08a34, 0.7), wood = mat(0x6e5238), tin = mat(0x9a9fa4, 0.5, 0.5);
  const box = (w, y, d, m, x, cy, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, y, d), m); o.position.set(x, cy, z); o.castShadow = o.receiveShadow = true; o.userData.noBake = true; g.add(o); return o; };
  const solid = (x, z, hx, hz, top = H) => own.push({ x, z, hx, hz, h: top, box: true });
  const block = (x0, x1, z0, z1, m = wall) => { box(x1 - x0, H, z1 - z0, m, (x0 + x1) / 2, H / 2, (z0 + z1) / 2); solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2); };
  const t = 0.4, hz0 = h.z - h.hz, hz1 = h.z + h.hz, rz0 = r.z - r.hz, bars = r.z + r.hz;
  box(h.hx * 2 + 1, 0.1, h.hz * 2 + 1, floor, h.x, 0.0, h.z); box(r.hx * 2 + 1, 0.1, r.hz * 2 + 1, floor, r.x, 0.005, r.z); box(h.hx * 2 + 1, 0.3, h.hz * 2 + 1, dark, h.x, H + 0.15, h.z); box(r.hx * 2 + 1, 0.3, r.hz * 2 + 1, dark, r.x, H + 0.15, r.z);
  block(-h.hx - t, h.hx + t, hz1, hz1 + t); for (const s of [-1, 1]) block(s > 0 ? h.hx : -h.hx - t, s > 0 ? h.hx + t : -h.hx, hz0 - t, hz1 + t);
  block(-h.hx - t, -r.hx, hz0 - t, hz0); block(r.hx, h.hx + t, hz0 - t, hz0); block(-r.hx - t, r.hx + t, rz0 - t, rz0); for (const s of [-1, 1]) block(s > 0 ? r.hx : -r.hx - t, s > 0 ? r.hx + t : -r.hx, rz0, hz0);
  // ribs along the passage, a kerb and the pipes over it
  for (let x = -10; x <= 10; x += 4) for (const z of [hz0 + 0.12, hz1 - 0.12]) if (z > h.z || Math.abs(x) > r.hx) box(0.34, H, 0.26, dark, x, H / 2, z);
  for (const z of [hz1 - 0.08]) box(h.hx * 2, 0.3, 0.2, dark, 0, 0.15, z); for (const [y, z] of [[3.45, hz1 - 0.35], [3.2, hz1 - 0.28]]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, h.hx * 2, 10), steel); p.rotation.z = Math.PI / 2; p.position.set(0, y, z); p.userData.noBake = true; g.add(p); }
  // the bars, and the way in between them, which stands open: he has nowhere to go
  for (let x = -r.hx + 0.25; x < r.hx; x += 0.42) if (Math.abs(x) > CELL.gap){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, H, 8), steel); p.position.set(x, H / 2, bars); p.castShadow = true; p.userData.noBake = p.userData.passThrough = true; g.add(p); }
  for (const y of [0.12, 1.5, 3.1]) for (const s of [-1, 1]){ const b = box(r.hx - CELL.gap, 0.12, 0.12, steel, s * (r.hx + CELL.gap) / 2, y, bars); b.userData.passThrough = true; }
  for (const s of [-1, 1]) solid(s * (r.hx + CELL.gap) / 2, bars, (r.hx - CELL.gap) / 2, 0.12);
  box(CELL.gap * 2 + 0.3, 0.3, 0.3, warn, 0, 3.2, bars);
  // the two doors at the ends, and a light over each
  for (const s of [-1, 1]){ const d = box(0.14, 3.0, 2.6, steel, s * (h.hx - 0.06), 1.5, h.z); for (const y of [0.6, 1.5, 2.4]) box(0.2, 0.12, 2.6, dark, s * (h.hx - 0.08), y, h.z); const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 1.2), new THREE.MeshBasicMaterial({ color: 0xff5a30 })); l.position.set(s * (h.hx - 0.1), 3.3, h.z); l.userData.noBake = true; g.add(l); doors.push({ d, l, s }); }
  // light, while there is any
  for (const x of [-8, 0, 8]){ const l = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd8b0 })); l.position.set(x, H - 0.06, h.z); l.userData.noBake = true; g.add(l); strips.push(l); }
  // what is in the cell: thirty were meant to sleep in rooms like this, so the benches are low
  const B = CELL.bench, C = CELL.crate, L = CELL.lamp; box(2.8, 0.12, 0.8, wood, B.x, B.h - 0.06, B.z); for (const x of [-1.1, 1.1]) box(0.14, B.h - 0.1, 0.6, dark, B.x + x, (B.h - 0.1) / 2, B.z); solid(B.x, B.z, 1.4, 0.4, B.h);
  box(0.8, C.h, 0.8, wood, C.x, C.h / 2, C.z); box(0.86, 0.08, 0.86, dark, C.x, C.h - 0.2, C.z);
  box(0.7, L[1], 0.7, dark, L[0], L[1] / 2, L[2]); solid(L[0], L[2], 0.35, 0.35, L[1]);
  { const J = CELL.jug; box(0.7, 0.08, 0.6, wood, J[0], J[1] - 0.04, J[2]); box(0.1, J[1], 0.1, dark, J[0] + 0.2, J[1] / 2, J[2]); solid(J[0], J[2], 0.35, 0.3, J[1]); const q = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.36, 12), tin); q.position.set(J[0] + 0.1, J[1] + 0.18, J[2] + 0.1); q.userData.noBake = true; g.add(q); }
  // a ring in the wall, and the chain from it to where his hands are
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 18), steel); ring.position.set(B.x - 0.75, 1.75, rz0 + 0.06); ring.userData.noBake = true; g.add(ring);
    for (let i = 0; i < 13; i++){ const u = i / 12, k = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.013, 6, 10), steel); k.position.set(B.x - 0.75 + u * 0.5, 1.64 - u * 0.62 - Math.sin(u * Math.PI) * 0.2, rz0 + 0.08 + u * 0.72); k.rotation.set(0.4, i % 2 ? Math.PI / 2 : 0, 0.5); k.userData.noBake = true; g.add(k); } }
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.12, 12), tin); cup.position.set(CELL.jug[0] - 0.18, CELL.jug[1] + 0.06, CELL.jug[2]); cup.userData.noBake = true; g.add(cup);
  g.visible = false; let up = false;
  return { g, cup, doors, strips, over: [],   // (over: what of the fields lies on its floor)
    lights(on, red = false){ for (const l of strips) l.material.color.setHex(on ? 0xffd8b0 : 0x171419); for (const q of doors) q.l.material.color.setHex(on || red ? 0xff5a30 : 0x241210); },
    show(on){ if (up === on) return; up = on; g.visible = on; for (const m of this.over) m.visible = !on; if (on) solids.push(...own); else for (const s of own){ const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); } solidsChanged(); } };
}
