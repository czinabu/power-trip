// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GALLOWS' LOOK (world/remodel.js runs it over the finished layout of world/arenas/barge.js): the warden's tower as a
   ship's bridge, ribbed cell blocks, a lattice crane, and floodlight falling on a wet deck. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, lattice } from '../shapes.js';

const PI = Math.PI;

export function remodelBarge(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, size, face } = K;
  const steel = M(pal.metal), steelD = M(pal.metalD), rust = M(pal.rust), hull = M(pal.hullM), dark = M(pal.bar), gold = M(pal.stripe), lamp = G(pal.lamp), alarm = G(pal.alarm);
  const pipe = (r, len) => new THREE.CylinderGeometry(r, r, len, 7);

  // ---- the CELL BLOCKS: buttress ribs, a walkway's rail along the roof, vents, alarm lamps ----
  for (const b of at.blocks || []){
    const p = size(b.wall), x = b.wall.position.x, z = b.wall.position.z, hz = p.depth / 2, hx = p.width / 2, h = p.height; K.host = b.wall;
    const F = face(x, z, -b.sx, 0, hx), ribs = [];
    for (let t = -hz + 0.35; t <= hz; t += 3) ribs.push(new THREE.BoxGeometry(0.4, h, 0.24).translate(t, 0, 0));
    F(mergeGeometries(ribs), hull, 0, h / 2, 0.08);
    F(new THREE.BoxGeometry(hz * 2 + 0.4, 0.5, 0.5), gold, 0, h + 0.1, 0.1);
    const rail = []; for (let t = -hz; t <= hz + 0.01; t += hz / 6) rail.push(new THREE.BoxGeometry(0.07, 0.8, 0.07).translate(t, 0.4, 0)); rail.push(new THREE.BoxGeometry(hz * 2, 0.08, 0.08).translate(0, 0.8, 0));
    F(mergeGeometries(rail), steelD, 0, h + 0.4, -0.3);
    for (const t of [-hz * 0.6, 0, hz * 0.6]){ put(roundBlock(1.1, 1.0, 1.4, { r: 0.3, batter: 0.1, lip: 0.2, seg: 2 }), steel, x + b.sx * 0.8, h + 0.9, z + t); put(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 12), dark, x + b.sx * 0.8, h + 1.45, z + t); }
    for (const t of [-hz * 0.5, hz * 0.5]){ F(new THREE.SphereGeometry(0.2, 8, 6), alarm, t, h - 0.35, 0.3, { flat: true }); K.pool(x - b.sx * (hx + 1.6), z + t, 3.4, pal.alarm, 0.2); }
  }

  // ---- the WARDEN'S TOWER ----
  if (at.tower){
    const t = at.tower, p = size(t), x = t.position.x, z = t.position.z, hx = p.width / 2, hz = p.depth / 2, h = p.height; K.host = t;
    redraw(t, roundBlock(hx, h, hz, { r: 0.8, batter: 0.12, lip: 0.35, seg: 3 }));
    put(roundBlock(hx * 0.8, 1.5, hz * 0.8, { r: 0.8, batter: 0.35, lip: 0.3, seg: 3 }), hull, x, h + 1.0, z);                    // the bridge's roof house
    const F = face(x, z, 0, 1, hz), mull = [];
    for (let u = -hx + 0.3; u <= hx; u += 1.55) mull.push(new THREE.BoxGeometry(0.16, 1.1, 0.14).translate(u, 0, 0));
    F(mergeGeometries(mull), dark, 0, 4.8, 0.08);
    F(new THREE.BoxGeometry(hx * 2 + 0.6, 0.22, 0.9), steelD, 0, 5.5, 0.35); F(new THREE.BoxGeometry(hx * 2 + 0.3, 0.3, 0.3), gold, 0, 4.1, 0.1);
    F(new THREE.BoxGeometry(3.0, 0.3, 0.4), gold, 0, 3.2, 0.1); for (const s of [-1, 1]) F(new THREE.BoxGeometry(0.3, 3.1, 0.4), gold, s * 1.35, 1.55, 0.1);
    for (const u of [-5.2, -4.8]) F(pipe(0.1, 4.0), rust, u, 2, 0.08);
    put(pipe(0.12, 5.5), dark, x - 2.6, h + 3.6, z - 1); for (const y of [2.6, 4.2]) put(new THREE.BoxGeometry(2.6, 0.1, 0.1), dark, x - 2.6, h + y, z - 1);
    put(new THREE.SphereGeometry(0.2, 8, 6), alarm, x - 2.6, h + 6.4, z - 1, { flat: true });
    put(new THREE.SphereGeometry(1.15, 14, 6, 0, PI * 2, 0, PI * 0.42), steel, x + 0.4, h + 2.9, z - 0.6, { rx: PI * 0.72 }); put(pipe(0.14, 1.4), dark, x + 0.4, h + 2.2, z - 0.6);   // the dish
    K.pool(x, z + hz + 2.5, 7, pal.lamp, 0.24);
  }

  // ---- the CRANE ----
  if (at.jib){ const p = size(at.jib); K.host = null; redraw(at.jib, lattice(p.width, 0.8, 0.9, 0.09), gold);
    if (at.crane){ const c = at.crane.position, h = size(at.crane).height; K.host = at.crane; put(roundBlock(1.0, 1.5, 1.0, { r: 0.25, batter: 0.1, lip: 0.2, seg: 2 }), gold, c.x, h - 1.4, c.z); put(new THREE.BoxGeometry(1.5, 0.6, 2.05), lamp, c.x + 0.3, h - 1.25, c.z, { flat: true });
      for (const y of [2, 4.5, 7]) put(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 10), dark, c.x, y, c.z); } }

  // ---- the FLOODLIGHTS: their light in the rain and on the deck ----
  const shafts = [];
  for (const f of at.floods || []){ const x = f.pole.position.x, z = f.pole.position.z + f.dir * 2.2; K.host = f.pole; put(new THREE.CylinderGeometry(0.42, 0.55, 0.8, 8), gold, f.pole.position.x, 0.4, f.pole.position.z); shafts.push([x, 7, z, 4.2]); K.pool(x, z, 5.2, pal.lamp, 0.34); }
  if (shafts.length) K.shafts(shafts, pal.lamp, 0.045);
  K.host = null;
}
