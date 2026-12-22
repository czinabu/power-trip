// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JUNGLE FIREBASE'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/jungle.js): great leafy crowns
   over mossy trunks, glowing shelves of fungus, a temple floor the forest has taken back, and the company's camp lit amber. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, agave, lattice, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true };

/* a mass of leaves: a squashed ball with a lumpy underside, r wide */
function clump(r, seed){ const R = rng(seed), g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, a = R() * 6, b = R() * 6;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.atan2(z, x), k = 1 + 0.13 * Math.sin(t * 5 + a) + 0.09 * Math.sin(t * 9 + b + y * 3 / r); p.setXYZ(i, x * k, (y > 0 ? y * 0.5 : y * 0.26) * (1 + 0.16 * Math.sin(t * 7 + b)), z * k); }
  g.computeVertexNormals(); return g; }

export function remodelJungle(group, at, T){
  if (!T.surf || !at.trees) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(67);
  const leaf = M(pal.leaf), leafD = M(pal.leafD), leafL = M(pal.leafL), stone = M(pal.stone), stoneD = M(pal.stoneD), moss = M(pal.moss), metal = M(pal.metal), metalD = M(pal.metalD), stripe = M(pal.stripe);
  const lamp = G(pal.lamp), fungus = G(pal.fungus), dark = M(pal.recess);

  // ---- the TREES ----
  at.trees.forEach((t, i) => {
    const { m, r, h } = t, x = m.position.x, z = m.position.z, S = K.sheaf(); K.host = m; drop(t.crown);
    for (let k = 0; k < 6; k++){ const a = k / 6 * PI * 2 + R(), d = k ? r * 2.0 : 0, q = r * (k ? 1.7 : 2.5) * (0.85 + R() * 0.3); S(clump(q, i * 7 + k).translate(Math.cos(a) * d, h + (k ? R() * 1.2 : 2.0), Math.sin(a) * d), k === 0 ? leafL : k % 2 ? leaf : leafD, high); }
    // shelves of fungus climbing one side of the trunk, moss up the other
    const a0 = R() * 6.28; for (let k = 0; k < 5; k++){ const y = 0.9 + k * 0.62 + R() * 0.25, a = a0 + (R() - 0.5) * 1.1, q = r * (1 - 0.3 * y / h) * 0.93, w = 0.42 - k * 0.045; S(turned([[0, 0.02], [w * 0.7, 0], [w, 0.09], [w * 0.5, 0.15], [0, 0.16]], 9).translate(Math.cos(a) * q, y, Math.sin(a) * q), fungus, flat); }
    S.done(x, 0, z); K.pool(x + Math.cos(a0) * r * 1.5, z + Math.sin(a0) * r * 1.5, 2.6, pal.fungus, 0.24);
  });
  K.host = null;

  // ---- the FLOOR: ferns, glowing caps ----
  { const S = K.sheaf(); at.ferns.forEach((m, i) => { const s = size(m).radius / 0.7; S(agave(0.95 * s, i + 3, 8).translate(m.position.x, 0, m.position.z), i % 3 === 0 ? leafL : i % 3 === 1 ? leaf : leafD, flat); }); drop(at.ferns);
    at.fungus.forEach((m, i) => { const x = m.position.x, z = m.position.z; for (let k = 0; k < 3; k++){ const q = 0.17 - k * 0.04, dx = k * 0.24 - 0.2, dz = (k % 2) * 0.22, y = 0.34 - k * 0.09; S(new THREE.CylinderGeometry(0.03, 0.045, y, 5).translate(x + dx, y / 2, z + dz), stone, flat); S(turned([[q, 0], [q * 0.85, q * 0.5], [q * 0.4, q * 0.85], [0, q * 0.95]], 8).translate(x + dx, y - 0.03, z + dz), fungus, flat); } K.pool(x, z, 1.7, pal.fungus, 0.3); }); drop(at.fungus); S.done(); }
  for (const s of at.rocks){ const m = s.parts[0], x = m.position.x, z = m.position.z, { r, h } = s; drop(s.parts); K.host = null;   // boulders: one worn block under a cap of moss
    const a = put(roundBlock(r * 0.86, h, r * 0.82, { r: r * 0.5, batter: 0.2, lip: 0.1, seg: 2 }), stoneD, x, h / 2, z, { ry: 0 }); K.host = a; put(roundBlock(r * 0.72, 0.2, r * 0.68, { r: r * 0.45, batter: 0.1, lip: 0.1, seg: 2 }), moss, x, h, z, flat); }
  K.host = null;

  // ---- the RUIN: cut steps, a tiled ring the moss is eating, carved capitals ----
  if (at.platform){ const m = at.platform, p = size(m), x = m.position.x, z = m.position.z, y = p.height, S = K.sheaf(); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.12, batter: 0.03, lip: 0.05, seg: 1 }), stone);
    for (let i = -2; i <= 2; i++) S(new THREE.PlaneGeometry(0.05, p.depth - 0.4).rotateX(-PI / 2).translate(i * 2.4, y + 0.008, 0), dark, flat); for (let i = -2; i <= 2; i++) S(new THREE.PlaneGeometry(p.width - 0.4, 0.05).rotateX(-PI / 2).translate(0, y + 0.008, i * 2), dark, flat);
    for (let k = 0; k < 24; k++) if (R() > 0.2) S(new THREE.RingGeometry(1.9, 2.5, 3, 1, k / 24 * PI * 2, PI / 12.6).rotateX(-PI / 2).translate(0, y + 0.016, 0), k % 2 ? stripe : M(pal.tile), flat); S(new THREE.RingGeometry(0.7, 0.9, 24).rotateX(-PI / 2).translate(0, y + 0.016, 0), stripe, flat);
    for (let k = 0; k < 6; k++) S(new THREE.CircleGeometry(0.4 + R() * 0.6, 9).rotateX(-PI / 2).translate((R() - 0.5) * 10, y + 0.022, (R() - 0.5) * 8), moss, flat); S.done(x, 0, z); if (at.mosaic) drop([at.mosaic]); K.pool(x, z, 5, pal.fungus, 0.1); }
  for (const m of at.caps){ const S = K.sheaf(), h = m.position.y; redraw(m, roundBlock(0.75, 0.35, 0.75, { r: 0.1, batter: -0.06, lip: 0.05, seg: 1 }), stoneD); K.host = m;
    for (let k = 0; k < 5; k++){ const a = R() * 6.28, l = 0.7 + R() * 1.5; S(new THREE.ConeGeometry(0.09, l, 4).rotateX(PI).translate(Math.cos(a) * 0.68, -l / 2, Math.sin(a) * 0.68), leaf, flat); } S(roundBlock(0.6, 0.1, 0.6, { r: 0.2, batter: 0.05, lip: 0.05, seg: 1 }).translate(0, 0.2, 0), moss, flat); S.done(m.position.x, h, m.position.z); }
  for (const w of at.field) if (w.kind === 'jag'){ const p = size(w.body); if (!p || !p.width) continue; const S = K.sheaf(), hx = p.width / 2, hz = p.depth / 2; K.host = w.body;   // vines over the old walls
    for (let k = 0; k < (w.ax ? hx : hz) * 5; k++){ const s = R() < 0.5 ? -1 : 1, t = (R() - 0.5) * 2, l = 0.4 + R() * p.height * 0.6; S(new THREE.ConeGeometry(0.12, l, 4).rotateX(PI).translate(w.ax ? t * hx : s * (hx + 0.06), p.height / 2 - l / 2, w.ax ? s * (hz + 0.06) : t * hz), k % 3 ? leaf : leafL, flat); } S.done(w.body.position.x, w.body.position.y, w.body.position.z); }

  // ---- the CAMP: ribbed huts with lit doors, lanterns, the relay masts ----
  for (const h of at.huts){ const [box, roof, ...rest] = h.parts, x = box.position.x, z = box.position.z, { hx, hz } = h, S = K.sheaf(); K.host = box; drop(rest);
    redraw(box, roundBlock(hx, 2.8, hz, { r: 0.35, batter: 0.03, lip: 0.05, seg: 2 }), metal); redraw(roof, roundBlock(hx + 0.12, 0.25, hz + 0.12, { r: 0.4, batter: 0.02, lip: 0.08, seg: 2 }), metalD);
    for (const s of [-1, 1]){ for (let t = -hx + 0.5; t < hx - 0.2; t += 0.9) if (s < 0 || Math.abs(t) > 1.0) S(new THREE.BoxGeometry(0.14, 2.6, 0.1).translate(t, 1.3, s * (hz + 0.01)), metalD, flat); for (let t = -hz + 0.6; t < hz - 0.2; t += 0.9) S(new THREE.BoxGeometry(0.1, 2.6, 0.14).translate(s * (hx + 0.01), 1.3, t), metalD, flat); }
    S(new THREE.BoxGeometry(hx * 2 + 0.06, 0.3, hz * 2 + 0.06).translate(0, 2.3, 0), stripe, flat); S(new THREE.BoxGeometry(1.5, 2.1, 0.1).translate(0, 1.05, hz + 0.02), dark, flat); S(new THREE.PlaneGeometry(1.1, 1.8).translate(0, 0.95, hz + 0.08), lamp, flat); for (const y of [0.55, 1.1]) S(new THREE.BoxGeometry(1.1, 0.06, 0.04).translate(0, y, hz + 0.1), dark, flat);
    S(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10).translate(-hx * 0.5, 3.15, 0), metalD); S(new THREE.BoxGeometry(0.9, 0.3, 0.7).translate(hx * 0.4, 3.15, 0), metalD); S.done(x, 0, z); K.pool(x, z + hz + 2, 4.2, pal.lamp, 0.42); }
  K.host = null;
  { const S = K.sheaf(); for (const m of at.posts){ const x = m.position.x, z = m.position.z, F = g => g.translate(x, 0, z); S(F(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 8).translate(0, 2.5, 0)), lamp, flat); for (const y of [2.26, 2.74]) S(F(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 8).translate(0, y, 0)), metalD, flat); S(F(new THREE.ConeGeometry(0.3, 0.22, 8).translate(0, 2.88, 0)), metalD, flat); S(F(new THREE.CylinderGeometry(0.2, 0.28, 0.2, 8).translate(0, 0.1, 0)), metalD, flat); K.pool(x, z, 4.4, pal.lamp, 0.44); } drop(at.posts); S.done(); }
  for (const l of at.relays){ const [foot, mast] = l, x = mast.position.x, z = mast.position.z, S = K.sheaf(); K.host = mast; drop(l.slice(2, 5));
    redraw(foot, roundBlock(1.1, 0.6, 1.1, { r: 0.2, batter: 0.1, lip: 0.06, seg: 1 }), metalD);
    for (const a of [0, PI / 2]) S(lattice(9.6, 0.62, 0.62, 0.06).rotateZ(PI / 2).rotateY(a).translate(0, 5.6, 0), metal, high);
    for (const [y, a, q] of [[7.6, 0.4, 0.95], [6.2, 3.3, 0.75], [9.1, 2.0, 0.6]]) S(turned([[0, 0], [q * 0.55, 0.08], [q, 0.34], [q * 0.94, 0.36], [0, 0.12]], 14).rotateX(1.2).translate(0, y, 0.5).rotateY(a), metal, high); for (const y of [1.6, 3.4]) S(new THREE.BoxGeometry(0.9, 0.12, 0.9).translate(0, y, 0), stripe, flat);
    S.done(x, 0, z); K.pool(x, z + 2, 3.6, pal.red, 0.24); }
  K.host = null;

  // ---- the LANDING ZONE: plates, a painted ring, lamps round the edge ----
  if (at.pad.length){ const m = at.pad[0], p = size(m), x = m.position.x, z = m.position.z, y = p.height, S = K.sheaf(); redraw(m, roundBlock(p.width / 2, y, p.depth / 2, { r: 0.4, batter: 0.03, lip: 0.04, seg: 2 }), metal);
    for (let i = -1; i <= 1; i++){ S(new THREE.PlaneGeometry(0.06, p.depth - 0.5).rotateX(-PI / 2).translate(i * 3, y + 0.008, 0), metalD, flat); S(new THREE.PlaneGeometry(p.width - 0.5, 0.06).rotateX(-PI / 2).translate(0, y + 0.008, i * 2.5), metalD, flat); }
    S(new THREE.RingGeometry(3.4, 3.75, 40).rotateX(-PI / 2).translate(0, y + 0.018, 0), stripe, flat); for (let k = 0; k < 4; k++) S(new THREE.PlaneGeometry(0.4, 1.1).rotateX(-PI / 2).translate(0, y + 0.018, 2.6).rotateY(k * PI / 2), stripe, flat); S.done(x, 0, z); K.pool(x, z - 6.5, 5, pal.lamp, 0.24); K.pool(x - 7.5, z, 4, pal.lamp, 0.24); }
}
