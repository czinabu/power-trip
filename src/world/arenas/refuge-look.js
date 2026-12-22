// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HIDDEN REFUGE'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/refuge.js): a turf-roofed stone
   lodge with its lamps lit, a marked landing pad, mossy walls and boulders, and what the Empire planted: ribbed blast walls,
   uplink masts with their dishes turned to the sky. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared } from '../../state.js';
import { remodelKit } from '../remodel-kit.js';
import { toon } from '../ink.js';
import { roundBlock, archPanel, archFrame, butte, turned, agave, jar, pennon, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelRefuge(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size, face } = K, R = rng(83);
  const stone = M(pal.stone), stoneD = M(pal.stoneD), moss = M(pal.moss), leaf = M(pal.leaf), wood = M(pal.wood), dark = M(pal.recess), metal = M(pal.metal), imp = M(pal.imperial), stripe = M(pal.stripe),
    clay = M(pal.clay), glow = G(pal.lamp), red = G(0xff3a2a), cloth = pal.cloth.map(c => M(c, THREE.DoubleSide));
  const fern = (x, z, k = 1) => put(agave((0.5 + R() * 0.35) * k, Math.floor(R() * 99), 9), leaf, x, 0, z, { flat: true });

  // ---- the LODGE ----
  if (at.house){
    const h = at.house, a = size(h.walls), s = size(h.slab), u = size(h.upper), { x, z } = h; K.host = h.walls;
    redraw(h.walls, roundBlock(a.width / 2, a.height, a.depth / 2, { r: 0.5, batter: 0.08, lip: 0.05, seg: 3 }));
    redraw(h.slab, roundBlock(s.width / 2, s.height, s.depth / 2, { r: 0.5, batter: 0.08, lip: 0.15, seg: 3 }), moss);
    redraw(h.upper, roundBlock(u.width / 2, u.height, u.depth / 2, { r: 0.6, batter: 0.12, lip: 0.2, seg: 3 }), stone);
    put(roundBlock(u.width / 2 + 0.02, 0.3, u.depth / 2 + 0.02, { r: 0.7, batter: 0.2, lip: 0.2, seg: 3 }), moss, h.upper.position.x, 6.3, z, { flat: true });
    drop([h.lintel]); redraw(h.door, archPanel(1.8, 2.7).translate(0, -1.25, 0));
    const E = face(x, z, 1, 0, a.width / 2), W = face(x, z, -1, 0, a.width / 2), N = face(x, z, 0, 1, a.depth / 2), S = face(x, z, 0, -1, a.depth / 2), up = face(h.upper.position.x, z, 1, 0, u.width / 2);
    E(archFrame(1.8, 2.7, 0.34, 0.34), stone, 0, 0, -0.04); E(archFrame(2.48, 3.04, 0.1, 0.2), wood, 0, 0, -0.04);
    const win = (F, t, y, r) => { F(new THREE.CircleGeometry(r, 18), glow, t, y, 0.03, { flat: true }); F(new THREE.TorusGeometry(r, 0.1, 5, 18), wood, t, y, 0.02); const b = [new THREE.BoxGeometry(r * 2, 0.07, 0.06), new THREE.BoxGeometry(0.07, r * 2, 0.06)]; F(mergeGeometries(b), wood, t, y, 0.05, { flat: true }); };
    for (const t of [-3.1, 3.1]) win(E, t, 2.0, 0.55); for (const F of [N, S]) for (const t of [-1.6, 1.6]) win(F, t, 2.1, 0.5); for (const t of [-2.4, 0, 2.4]) win(W, t, 2.2, 0.5); for (const t of [-2.2, 0, 2.2]) win(up, t, 5.55, 0.36);
    const beams = []; for (let t = -4.2; t <= 4.21; t += 1.05) beams.push(new THREE.BoxGeometry(0.24, 0.24, 0.7).translate(t, 0, 0)); E(mergeGeometries(beams), wood, 0, 4.02, 0.05);
    put(new THREE.CylinderGeometry(0.4, 0.5, 2.0, 8), stoneD, x - 1.8, 7.2, z + 2.2); put(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 8), stone, x - 1.8, 8.2, z + 2.2);
    for (const t of [-2.05, 2.05]){ E(pennon(0.6, 1.9, 0.35), cloth[t < 0 ? 0 : 2], t, 2.7, 0.06, { flat: true }); }
    for (const [t, k] of [[-3.9, 1.1], [-2.5, 0.8], [2.6, 0.8], [3.9, 1.1]]) fern(x + a.width / 2 + 0.4, z + t, k);
    put(jar(0.34, 0.8), clay, x + a.width / 2 + 0.5, 0, z + 3.2); K.pool(x + a.width / 2 + 2.2, z, 4.2, pal.lamp, 0.4);
    // prayer flags from the lodge's roof to the gate in the barricade
    const g = at.gates.find(m => m.position.x < 0);
    if (g) K.strings([[new THREE.Vector3(x + 2.2, 6.6, z - 2.6), new THREE.Vector3(g.position.x, 5.4, g.position.z)], [new THREE.Vector3(x + 2.2, 6.6, z - 3.2), new THREE.Vector3(x + 5.5, 5.2, g.position.z)]], { cloth, dark: wood, glow, size: 1.1 });
    if (g) for (const [px, h0, h1] of [[g.position.x, 3.4, 5.5], [x + 5.5, 2.6, 5.3]]) put(new THREE.CylinderGeometry(0.06, 0.08, h1 - h0, 6), wood, px, (h0 + h1) / 2, g.position.z);
  }
  K.host = null;
  // little lanterns set in the ground along the path to the ramp
  for (const [ax, az, bx, bz] of at.path){ const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 2.4), nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]){ const t = (i + 0.5) / n, x = ax + (bx - ax) * t + nx * s * 1.05, z = az + (bz - az) * t + nz * s * 1.05; put(new THREE.CylinderGeometry(0.1, 0.14, 0.2, 6), stoneD, x, 0.1, z, { flat: true }); put(new THREE.SphereGeometry(0.1, 7, 5), glow, x, 0.25, z, { flat: true }); K.pool(x, z, 0.9, pal.lamp, 0.25); } }

  // ---- the LANDING PAD: plates, a painted ring and its bearing marks ----
  if (at.pad){ const m = at.pad, p = size(m), x = m.position.x, z = m.position.z, y = p.height, a = [], b = []; m.material = M(pal.pad);
    for (let i = -2; i <= 2; i++) a.push(new THREE.BoxGeometry(0.06, 0.02, p.depth - 0.8).translate(i * 3, y + 0.005, 0)); for (let j = -1; j <= 1; j++) a.push(new THREE.BoxGeometry(p.width - 0.8, 0.02, 0.06).translate(0, y + 0.005, j * 3.7));
    b.push(new THREE.RingGeometry(5.6, 6.0, 44).rotateX(-PI / 2).translate(0, y + 0.02, 0)); for (let k = 0; k < 8; k++) b.push(new THREE.PlaneGeometry(0.4, 0.9).rotateX(-PI / 2).translate(0, y + 0.02, 6.5).rotateY(k / 8 * PI * 2 + 0.39));
    put(mergeGeometries(a), dark, x, 0, z, { flat: true }); put(mergeGeometries(b), stripe, x, 0, z, { flat: true });
    const lip = []; for (const s of [-1, 1]) for (let t = -p.width / 2 + 0.75; t < p.width / 2; t += 1.5) lip.push(new THREE.BoxGeometry(0.7, y * 0.7, 0.05).translate(t, y * 0.45, s * p.depth / 2)); put(mergeGeometries(lip), stripe, x, 0, z, { flat: true }); }

  // ---- the BARRICADE and its gate posts ----
  for (const m of at.line){ const p = size(m), hx = p.width / 2, x = m.position.x, z = m.position.z, h = p.height; K.host = m;
    for (const s of [-1, 1]){ const F = face(x, z, 0, s, p.depth / 2), a = [], b = [], c = [];
      for (let t = -hx + 1.1; t < hx - 0.6; t += 2.25){ a.push(roundBlock(0.85, 1.35, 0.05, { r: 0.05, batter: 0, lip: 0.02, seg: 1 }).translate(t, 1.55, 0)); b.push(new THREE.BoxGeometry(0.9, 0.1, 0.06).translate(t, 1.9, 0.05), new THREE.BoxGeometry(0.9, 0.1, 0.06).translate(t, 1.6, 0.05)); }
      for (let t = -hx + 0.4; t < hx; t += 0.8) c.push(new THREE.PlaneGeometry(0.34, 0.42).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.6, 0, 0, 0)).translate(t, 0.36, 0.02));
      F(mergeGeometries(a), metal, 0, 0, 0.02, { flat: true }); F(mergeGeometries(b), dark, 0, 0, 0.02, { flat: true }); F(mergeGeometries(c), stripe, 0, 0, 0, { flat: true }); }
    for (let k = 0; k < 4; k++) fern(x + (R() - 0.5) * hx * 1.8, z + (R() < 0.5 ? -1 : 1) * 0.85, 0.8); }
  for (const m of at.gates){ const { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z; K.host = m;
    for (const [y, c] of [[0.5, stripe], [1.7, metal], [2.9, stripe]]) put(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.22, 12), c, x, y, z, { flat: true });
    put(turned([[r * 0.9, 0], [r * 1.02, 0.12], [r * 0.5, 0.34], [0, 0.36]], 12), metal, x, h, z); K.pool(x, z - 1, 3.4, pal.lamp, 0.26); }

  // ---- the UPLINK MASTS ----
  for (const s of at.masts){ const { x, z, a } = s; K.host = s.m; const l = [];
    redraw(s.foot, roundBlock(1.0, 0.5, 1.0, { r: 0.25, batter: 0.12, lip: 0.06, seg: 2 }));
    for (const y of [1.2, 2.4, 4.6, 6.9, 8.2]) l.push(new THREE.CylinderGeometry(0.5 - y * 0.026, 0.52 - y * 0.026, 0.16, 8).translate(0, y, 0)); put(mergeGeometries(l), stripe, x, 0, z, { flat: true });
    for (const [y, t, k] of [[5.8, 1.05, 0.62], [3.5, -1.05, 0.5]]){ const d = turned([[0, 0], [k * 0.5, 0.05], [k, 0.3], [k * 0.94, 0.32], [0, 0.1]], 14).rotateX(-0.9); put(d, metal, x + Math.cos(a) * t, y + 0.1, z - Math.sin(a) * t, { ry: a }); put(new THREE.SphereGeometry(0.08, 6, 5), red, x + Math.cos(a) * t, y + 0.42, z - Math.sin(a) * t, { flat: true }); }
    K.pool(x, z, 3, 0xff3a2a, 0.2); }

  // ---- the old WALLS and the BOULDERS, moss on their tops ----
  for (const m of at.walls){ const p = size(m); if (!p || !p.width) continue; const hx = p.width / 2, hz = p.depth / 2, h = p.height, x = m.position.x, z = m.position.z, ax = hx > hz; K.host = m;
    put(roundBlock(hx * 0.98, 0.16, hz * 1.02, { r: 0.2, batter: 0.02, lip: 0.1, seg: 2 }), moss, x, h + 0.04, z, { flat: true });
    for (let k = 0; k < 4; k++) fern(x + (ax ? (R() - 0.5) * hx * 2 : (R() < 0.5 ? -1 : 1) * (hx + 0.3)), z + (ax ? (R() < 0.5 ? -1 : 1) * (hz + 0.3) : (R() - 0.5) * hz * 2)); }
  at.rocks.forEach((m, i) => { const { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z; K.host = m;
    redraw(m, butte(r * 0.9, h, i * 9 + 4, { slim: 0.5, seg: 16, flat: 0.95, skirt: 0.06 }).translate(0, -h / 2, 0));
    put(roundBlock(r * 0.52, 0.28, r * 0.5, { r: r * 0.4, batter: 0.15, lip: 0.15, seg: 2 }), moss, x, h + 0.02, z, { flat: true });
    for (let k = 0; k < 2; k++){ const a = R() * 6.28; fern(x + Math.cos(a) * (r + 0.1), z + Math.sin(a) * (r + 0.1), 1.1); } });
  K.host = null;

  // ---- the TRANSPORT: ribs, panel lines, cowls and a painted flash (they lift off with it) ----
  const ship = shared.refugeShip;
  if (ship){ const add = (l, c, y = 0) => { const m = new THREE.Mesh(mergeGeometries(l), toon(c)); m.position.y = y; m.castShadow = true; m.userData.passThrough = true; ship.group.add(m); };
    const ribs = [], cowl = [], flash = []; for (let z = -4; z <= 4; z += 1.6) ribs.push(new THREE.BoxGeometry(4.5, 3.06, 0.12).translate(0, 2.6, z));
    for (const s of [-1, 1]){ for (const z of [-6.35, -4.6, -2.95]) cowl.push(new THREE.TorusGeometry(0.97, 0.08, 6, 18).translate(s * 3, 2, z)); flash.push(new THREE.BoxGeometry(0.06, 0.7, 2.2).translate(s * 2.22, 2.3, 2.4), new THREE.BoxGeometry(0.06, 0.4, 1.0).translate(s * 2.22, 1.7, 2.9)); }
    add(ribs, 0xb0aca8); add(cowl, 0xb8bcc4); add(flash, 0xe0a640); }
  void stoneD; void imp;
}
