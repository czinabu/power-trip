// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CANYON'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/canyon.js): wind-cut walls and an arch in
   place of the flat ones, banded spurs with scrub on their ledges, and the Marshal's camps under sagging red tarps. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, butte, rockArch, awning, agave, flame, jar, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true };

export function remodelCanyon(group, at, T){
  if (!T.surf || !at.spurs) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(113);
  const rock = M(pal.rock), rockD = M(pal.rockD), wood = M(pal.wood), cloth = M(pal.tarp, THREE.DoubleSide), leaf = M(pal.leaf), clay = M(pal.clay), ash = M(pal.ash), ember = G(pal.ember), hot = G(pal.hot);
  const scrub = (x, y, z, r, seed) => K.put(agave(r, seed, 8), leaf, x, y, z, flat);

  // ---- the WALLS: rows of buttes shouldering up behind the edge, an arch across the top of the riverbed ----
  if (at.sides.length){ const big = at.sides.filter(m => K.span(m)[1] > 12); let n = 0; K.host = null;
    for (const m of big){ const [w, , d] = K.span(m), ax = w > d, L = ax ? w : d, x = m.position.x, z = m.position.z, s = ax ? Math.sign(z) : Math.sign(x);
      for (let u = -L / 2 + 3; u < L / 2; u += 9.5){ if (ax && Math.abs(u) < 9) continue; const r = 6.4 + R() * 1.8, o = s * (4.6 + R() * 2), h = 13 + R() * 11; n++; K.put(butte(r, h, 20 + n * 3, { slim: 0.62, skirt: 0.2, seg: 20 }), n % 3 ? rock : rockD, x + (ax ? u : o), -0.2, z + (ax ? o : u)); }
      if (ax) K.put(rockArch(24, 15, 3.4, 7), rock, x, -0.4, z + 4); }
    drop(at.sides); }
  // ---- SPURS, steps and shelves: soft banded blocks, scrub on top, scree at the foot ----
  const S = K.sheaf();
  for (const m of [...at.spurs, ...at.shelves]){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, x = m.position.x, z = m.position.z; K.host = m; redraw(m, roundBlock(hx, h, hz, { r: Math.min(hx, hz) * 0.42, batter: h > 2 ? 0.2 : 0.1, lip: 0.12, seg: 2 }), h > 2 ? rock : rockD);
    if (h > 2){ const q = roundBlock(hx * 0.98, 0.34, hz * 0.98, { r: hz * 0.42, batter: 0.02, lip: 0.12, seg: 2 }); K.put(q, rockD, x, h * 0.62, z, flat); scrub(x + hx * 0.4, h, z + hz * 0.3, 0.6, Math.round(x)); }
    K.host = null; for (let k = 0; k < 7; k++){ const a = R() * 6.28, q = 0.14 + R() * 0.24; S(new THREE.DodecahedronGeometry(q, 0).scale(1.2, 0.8, 1).translate(x + Math.cos(a) * (hx + 0.2), q * 0.4, z + Math.sin(a) * (hz + 0.2)), k % 2 ? rock : rockD, flat); } }
  for (const m of at.rocks){ const p = size(m), r = p.radiusBottom; K.host = m; redraw(m, roundBlock(r * 0.86, p.height, r * 0.82, { r: r * 0.52, batter: 0.24, lip: 0.12, seg: 3 }), rockD); K.host = null; const a = R() * 6; scrub(m.position.x + Math.cos(a) * r * 1.15, 0, m.position.z + Math.sin(a) * r * 1.15, 0.7, Math.round(r * 40)); }
  // ---- the RIVERBED: the flat sheets go (the ground plan paints it), pebbles stay along the banks ----
  for (const m of at.bed){ const p = size(m), a = m.rotation.z; for (let k = 0; k < 16; k++){ const u = (k % 2 ? 1 : -1) * p.width * (0.46 + R() * 0.12), v = (R() - 0.5) * p.height, q = 0.1 + R() * 0.17; S(new THREE.DodecahedronGeometry(q, 0).scale(1.3, 0.6, 1).translate(m.position.x + Math.cos(a) * u - Math.sin(a) * v, q * 0.3, m.position.z - Math.sin(a) * u - Math.cos(a) * v), k % 3 ? clay : rockD, flat); } }
  drop(at.bed); drop(at.dust);

  // ---- the CAMPS ----
  at.camps.forEach((l, i) => { const [p0, p1, p2, p3, tarp, , , wall, fire] = l, x = tarp.position.x, z = tarp.position.z, warm = i === at.camps.length - 1, q = size(wall), fx = fire.position.x, fz = fire.position.z;
    for (const m of [p0, p1, p2, p3]) redraw(m, new THREE.CylinderGeometry(0.07, 0.11, 2.5, 6), wood); K.put(awning(4.4, 3.6, 0.32, 0.4), cloth, x, 2.52, z, {}); drop([tarp, fire]);
    K.host = wall; redraw(wall, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.24, batter: 0.1, lip: 0.08, seg: 2 }), rock); K.host = null;
    for (let k = 0; k < 9; k++){ const a = k / 9 * PI * 2; S(new THREE.DodecahedronGeometry(0.17, 0).translate(fx + Math.cos(a) * 0.62, 0.08, fz + Math.sin(a) * 0.62), rockD, flat); } for (let k = 0; k < 4; k++) S(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 5).rotateZ(1.35).rotateY(k * 0.8).translate(fx, 0.12, fz), ash, flat);
    S(new THREE.CircleGeometry(0.55, 10).rotateX(-PI / 2).translate(fx, 0.035, fz), warm ? ember : ash, flat); if (warm){ S(flame(0.26, 0.9, 5).translate(fx, 0.55, fz), ember, flat); S(flame(0.14, 0.5, 8).translate(fx, 0.4, fz + 0.12), hot, flat); K.pool(fx, fz, 5, pal.ember, 0.4); }
    S(roundBlock(0.42, 0.16, 0.95, { r: 0.14, batter: 0.03, lip: 0.05, seg: 1 }).translate(x - 0.8, 0.09, z), cloth, flat); S(roundBlock(0.3, 0.22, 0.2, { r: 0.12, batter: 0.03, lip: 0.05, seg: 1 }).translate(x - 0.8, 0.2, z + 0.75), clay, flat); S(jar(0.22, 0.6).translate(x + 1.1, 0, z + 0.9), clay, flat); });
  S.done();
}
