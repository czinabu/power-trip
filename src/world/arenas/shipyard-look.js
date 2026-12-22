// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SHIPYARD'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/shipyard.js): a plated freighter in its
   cradle with the lights on, lattice cranes, ribbed containers, and amber lamps in the rain on the deck. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, lattice } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true };

export function remodelShipyard(group, at, T){
  if (!T.surf || !at.ship) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K;
  const hull = M(pal.hull), hullD = M(pal.hullD), metal = M(pal.metal), metalD = M(pal.metalD), yellow = M(pal.yellow), paint = M(pal.paint), dark = M(pal.recess);
  const lamp = G(pal.lamp), glow = G(pal.glow), hot = G(pal.hot);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  // ---- the FREIGHTER: a soft-edged hull with a painted band, engines aft, a wrapped bridge, a blunt plated nose ----
  if (at.ship.length){ const [body, roof, bridge, view, nose, , ...rest] = at.ship, arms = rest.slice(0, 3), p = size(body), hx = p.width / 2, hz = p.depth / 2, h = p.height, x = body.position.x, z = body.position.z, S = K.sheaf(); K.host = body; drop([view, ...rest.slice(3)]);
    redraw(body, roundBlock(hx, h, hz, { r: 0.7, batter: 0.1, lip: 0.06, seg: 3 }), hull); redraw(roof, roundBlock(hx + 0.05, 0.32, hz + 0.05, { r: 0.7, batter: 0.03, lip: 0.08, seg: 3 }), hullD);
    for (const s of [-1, 1]){ S(B(hx * 2 - 1.2, 0.42, 0.08, 0, 2.05, s * (hz + 0.0)), paint, flat); for (let i = 0; i < 6; i++) S(B(0.12, h - 0.4, 0.1, -hx + 1.2 + i * 2.7, h / 2, s * (hz + 0.01)), hullD, flat); for (let i = 0; i < 5; i++){ S(B(1.1, 0.4, 0.09, -5.4 + i * 2.7, 2.72, s * (hz - 0.02)), dark, flat); S(B(0.9, 0.24, 0.11, -5.4 + i * 2.7, 2.72, s * (hz - 0.02)), i % 3 ? lamp : glow, flat); } for (let i = 0; i < 4; i++) S(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12).rotateX(PI / 2).translate(-5.4 + i * 3.6, 1.15, s * (hz + 0.01)), metalD, flat); }
    for (const s of [-1, 1]){ S(turned([[1.0, 0], [1.25, 0.3], [1.15, 1.1], [0.8, 1.5], [0, 1.5]], 14).rotateZ(-PI / 2).translate(-hx - 1.2, 1.7, s * 1.5), metalD); S(new THREE.CircleGeometry(0.88, 16).rotateY(-PI / 2).translate(-hx - 1.21, 1.7, s * 1.5), glow, flat); S(new THREE.CircleGeometry(0.45, 12).rotateY(-PI / 2).translate(-hx - 1.23, 1.7, s * 1.5), hot, flat); }
    S.done(x, 0, z); K.pool(x - hx - 3, z, 4.4, pal.glow, 0.3); K.pool(x, z - hz - 2.4, 6, pal.lamp, 0.24);
    const q = size(bridge), V = K.sheaf(), bx = q.width / 2, bz = q.depth / 2; K.host = bridge; redraw(bridge, roundBlock(bx, q.height, bz, { r: 0.5, batter: 0.14, lip: 0.07, seg: 2 }), hullD); for (let k = 0; k < 4; k++){ V(B(3.3, 0.72, 0.1, 0, 4.5, bz - 0.08).rotateY(k * PI / 2), dark, flat); for (const u of [-1.05, 0, 1.05]) V(B(0.9, 0.5, 0.12, u, 4.5, bz - 0.07).rotateY(k * PI / 2), glow, flat); } V(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5).translate(-1, 6.2, 1), metalD, high); V(turned([[0, 0], [0.5, 0.1], [0.85, 0.36], [0, 0.12]], 12).rotateX(-0.6).translate(0.6, 5.3, -0.6), metal, high); V.done(bridge.position.x, 0, bridge.position.z);
    K.host = nose; redraw(nose, turned([[3.15, -2], [3.1, -1], [2.6, 0.5], [1.5, 1.7], [0.7, 2], [0, 2]], 18), hull); K.put(new THREE.TorusGeometry(2.95, 0.12, 5, 26).rotateY(PI / 2), paint, nose.position.x - 0.6, nose.position.y, nose.position.z, flat); K.host = null;
    for (const m of arms){ const a = size(m), C = K.sheaf(); K.host = m; redraw(m, roundBlock(a.width / 2, a.height, a.depth / 2, { r: 0.1, batter: 0.02, lip: 0.02, seg: 1 }), yellow); for (const s of [-1, 1]){ C(new THREE.BoxGeometry(0.4, 2.2, 0.3).rotateX(s * 0.18).translate(0, 1.1, s * (hz + 0.12)), yellow, flat); } C.done(m.position.x, 0, m.position.z); } K.host = null; }

  // ---- the CRANE's beam: a deep lattice, a lit cab, the hook on its cables ----
  if (at.crane.length){ const [beam, block] = at.crane, S = K.sheaf(), y = beam.position.y, [w] = K.span(beam), bx = block.position.x - beam.position.x; S(lattice(w + 2, 2.0, 1.7, 0.2).translate(0, y, 0), yellow, high); S(B(2, 1.8, 2, bx - 4, y - 1.7, 0), metalD, high); S(B(1.7, 0.8, 2.06, bx - 4, y - 1.6, 0), lamp, { flat: true, high: true }); for (const u of [-0.5, 0.5]) S(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 4).translate(bx + u, y - 1.8, 0), metalD, { flat: true, high: true });
    S(roundBlock(0.8, 1.0, 0.5, { r: 0.2, batter: 0.05, lip: 0.05, seg: 1 }).translate(bx, y - 3.6, 0), yellow, high); S(new THREE.TorusGeometry(0.45, 0.13, 6, 14, PI * 1.5).rotateZ(-PI * 0.9).translate(bx, y - 4.6, 0), metalD, high); S.done(beam.position.x, 0, beam.position.z); drop(at.crane); K.pool(beam.position.x + bx, beam.position.z - 6, 5, pal.lamp, 0.2); }

  // ---- the half-height CONTAINERS: ribbed sides, dark corner posts, a lip ----
  for (const m of at.low){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, ax = hx > hz, L = ax ? hx : hz, W = ax ? hz : hx, S = K.sheaf(), own = M(m.material.color.getHex()); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.06, batter: 0, lip: 0.02, seg: 1 }), own);
    for (const s of [-1, 1]){ for (let u = -L + 0.45; u < L - 0.3; u += 0.42) S(B(0.16, h - 0.4, 0.09, u, h / 2, s * (W + 0.01)), own, flat); S(B(L * 2, 0.16, 0.12, 0, h - 0.09, s * W), metalD, flat); S(B(L * 2, 0.16, 0.12, 0, 0.09, s * W), metalD, flat); for (const e of [-1, 1]) S(B(0.2, h, 0.2, e * (L - 0.08), h / 2, s * (W - 0.08)), metalD, flat); }
    S(B(0.7, 0.34, 0.12, -L * 0.45, h * 0.62, W + 0.02), yellow, flat); S.done(m.position.x, 0, m.position.z, { ry: ax ? 0 : PI / 2 }); }
  K.host = null; K.towers(at.gantry, metal, metalD, yellow);

  // ---- LAMPS: a hooded head on an arm, amber on the wet deck ----
  { const S = K.sheaf(); for (const m of at.lamps){ const x = m.position.x, z = m.position.z, F = g => g.translate(x, 0, z); S(F(turned([[0.12, 0], [0.62, 0.12], [0.6, 0.24], [0.16, 0.5], [0, 0.5]], 12).translate(0, 4.36, 0)), metalD, flat); S(F(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12).translate(0, 4.36, 0)), lamp, flat); S(F(turned([[0.34, 0], [0.3, 0.3], [0.15, 0.5], [0, 0.5]], 8)), yellow, flat); K.pool(x, z, 5.4, pal.lamp, 0.42); } drop(at.lamps); S.done(); }
  drop(at.wet);
}
