// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE COVERT'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/covert.js): the canyon's walls as
   banded cliffs, the clan's clay houses, the hangar's gate, and firelight on the floor. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, butte, jar, agave, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelCovert(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size, face } = K, R = rng(61);
  const rock = M(pal.rock), rockD = M(pal.rockD), clay = M(pal.clay), clayD = M(pal.clayD), char = M(pal.char), wood = M(pal.wood), blue = M(pal.blue), dark = M(pal.recess), beskar = M(pal.beskar),
    gold = M(pal.stripe), leaf = M(pal.leaf), glow = G(pal.lamp), fire = G(pal.fire);
  const cloth = pal.cloth.map(c => M(c, THREE.DoubleSide));

  // ---- the CANYON WALLS ----
  (at.cliffs || []).forEach((m, i) => {
    const { width: w, height: h, depth: d } = size(m), long = Math.max(w, d), thin = Math.min(w, d), alongX = w > d, tall = h * (1.05 + (i % 3) * 0.22);
    const g = butte(long * 0.8, tall, i * 13 + 3, { slim: 0.1 + (i % 4) * 0.12, seg: 18, flat: thin / long * 0.95, skirt: 0.04 }); if (!alongX) g.rotateY(PI / 2);
    redraw(m, g, i % 3 ? rock : rockD); m.position.y = -0.2;
    const s = thin * 0.35; if (alongX) m.position.z += Math.sign(m.position.z) * s; else m.position.x += Math.sign(m.position.x) * s;
  });
  K.buttes(rock, 21, 0.6);
  (at.boulders || []).forEach((m, i) => { const { radiusBottom: r, height: h } = size(m); redraw(m, butte(r * 0.86, h, i * 5 + 2, { slim: 0, seg: 12, flat: 1, skirt: 0.06 }).translate(0, -h / 2, 0)); });
  if (at.spur){ const [a, b] = at.spur;
    for (const [m, r] of [[a, 0.9], [b, 1.4]]){ const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r, batter: 0.25, lip: 0.8, seg: 3 }), rock); } }

  // ---- the HANGAR'S GATE: carved jambs, the clan's banners, lamps ----
  if (at.mouth && at.mouth.length === 3){
    const [top, l, r] = at.mouth, z = top.position.z - 1.7;
    redraw(top, roundBlock(10.4, 3.4, 1.6, { r: 0.5, batter: 0.2, lip: 0.5, seg: 2 }), clayD);
    for (const m of [l, r]){ redraw(m, roundBlock(1.3, 13, 1.7, { r: 0.4, batter: 0.15, lip: 0.4, seg: 2 }), clayD);
      K.host = m; const x = m.position.x;
      for (const y of [0.5, 6.4, 12.2]) put(new THREE.BoxGeometry(2.9, 0.5, 3.8), gold, x, y, m.position.z);
      put(new THREE.PlaneGeometry(1.7, 4.6), cloth[0], x, 9, z - 0.25, { ry: PI, flat: true }); put(new THREE.RingGeometry(0.36, 0.56, 18), M(pal.bone, THREE.DoubleSide), x, 9.6, z - 0.29, { ry: PI, flat: true });
      put(new THREE.SphereGeometry(0.3, 8, 6), glow, x, 4.4, z - 0.4, { flat: true }); K.pool(x, z - 3, 5, pal.lamp, 0.22); }
    K.host = top; put(new THREE.TorusGeometry(1.15, 0.2, 5, 20), gold, 0 + top.position.x, 14.6, z - 0.1); put(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 6), beskar, top.position.x, 14.6, z - 0.1, { rx: PI / 2 });
  }

  // ---- the DWELLINGS ----
  (at.huts || []).forEach((s, i) => {
    const { radiusBottom: r, height: h } = size(s.hut), x = s.hut.position.x, z = s.hut.position.z, a = s.a, wall = s.burning ? char : clay;
    K.host = s.hut;
    redraw(s.hut, new THREE.LatheGeometry([[r * 0.995, -h / 2], [r * 0.985, 0], [r * 0.95, h * 0.36], [r * 0.93, h / 2]].map(p => new THREE.Vector2(...p)), 22), wall);
    s.dome.material = s.burning ? char : i % 2 ? blue : clayD; drop([s.door]);
    const F = face(x, z, Math.cos(a), Math.sin(a), r * Math.cos(0.36) - 0.04);
    F(archFrame(1.1, 1.95, 0.32, 0.5), s.burning ? clayD : gold, 0, 0, 0); F(archPanel(1.1, 1.95), s.burning ? fire : glow, 0, 0, 0.3, { flat: true });
    for (const o of [1.2, -1.2, 2.6]){ const g = face(x, z, Math.cos(a + o), Math.sin(a + o), r * 0.975); g(new THREE.CircleGeometry(0.28, 12), s.burning ? fire : dark, 0, 1.55, 0.03, { flat: true }); g(new THREE.TorusGeometry(0.33, 0.09, 4, 10), clayD, 0, 1.55, 0); }
    put(new THREE.TorusGeometry(r * 0.94, 0.12, 4, 20).rotateX(PI / 2), wood, x, h, z);
    if (s.burning) for (let k = 0; k < 5; k++){ const q = k / 5 * 6.28 + i; put(new THREE.CylinderGeometry(0.05, 0.09, 1.5, 4), dark, x + Math.cos(q) * r * 0.55, h + 0.9, z + Math.sin(q) * r * 0.55, { rx: Math.sin(q) * 0.5, rz: -Math.cos(q) * 0.5 }); }   // the roof's ribs, burned bare
    else { const p = a + 0.75; put(jar(0.34, 0.9), clayD, x + Math.cos(p) * (r + 0.2), 0, z + Math.sin(p) * (r + 0.2)); put(agave(0.8, i + 4), leaf, x + Math.cos(a - 0.8) * (r + 0.2), 0, z + Math.sin(a - 0.8) * (r + 0.2)); }
    K.pool(x + Math.cos(a) * (r + 0.8), z + Math.sin(a) * (r + 0.8), s.burning ? r + 3.4 : 2.6, s.burning ? pal.fire : pal.lamp, s.burning ? 0.34 : 0.26);
  });

  // ---- the FORGE: a hood on four posts over the hearth, its glow on the ground ----
  if (at.forge){
    const x = at.forge.position.x, z = at.forge.position.z; K.host = null;
    K.pool(x, z, 6, pal.fire, 0.36);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), wood, x + sx * 1.15, 2.6, z + sz * 1.15);
    put(new THREE.ConeGeometry(2.5, 1.5, 4, 1).rotateY(PI / 4), clayD, x, 5.0, z, { high: true }); put(new THREE.CylinderGeometry(0.4, 0.5, 1.8, 8), beskar, x, 6.2, z, { high: true });
  }
  K.host = null;

  // ---- the clan's pennants, from the hangar's gate out over the yard ----
  if (at.mouth && at.huts){
    const [, l, r] = at.mouth, V = (x, y, z) => new THREE.Vector3(x, y, z), live = at.huts.filter(s => !s.burning), near = (m) => live.slice().sort((a, b) => Math.hypot(a.hut.position.x - m.position.x, a.hut.position.z - m.position.z) - Math.hypot(b.hut.position.x - m.position.x, b.hut.position.z - m.position.z))[0];
    K.strings([l, r].filter(near).map(m => { const h = near(m).hut.position; return [V(m.position.x, 11, m.position.z - 2), V(h.x, 3.9, h.z)]; }), { cloth, dark, glow, size: 1.2 });
  }
}
