// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAR CAMP'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/warcamp.js): a stockade of plate and
   timber braces under the last light, snow on every ledge, lit windows, and the Marshal's post under a lattice mast. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, lattice, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelWarcamp(group, at, T){
  if (!T.surf || !at.barracks) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(97);
  const wall = M(pal.wall), wallD = M(pal.wallD), metal = M(pal.metal), metalD = M(pal.metalD), rock = M(pal.rock), snow = M(pal.snow), stripe = M(pal.stripe), dark = M(pal.recess), trim = M(pal.cloth);
  const lamp = G(pal.lamp), red = G(pal.red), screen = G(pal.screen);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const drift = (S, hx, hz, y, k = 0.16) => S(roundBlock(hx, k, hz, { r: Math.min(hx, hz) * 0.7, batter: 0.06, lip: 0.05, seg: 2 }).translate(0, y, 0), snow, flat);

  // ---- ROCKS under snow ----
  for (const m of at.rocks){ const p = size(m), r = p.radiusBottom, S = K.sheaf(); K.host = m; redraw(m, roundBlock(r * 0.86, p.height, r * 0.82, { r: r * 0.5, batter: 0.24, lip: 0.1, seg: 2 }), rock); drift(S, r * 0.62, r * 0.58, p.height); S.done(m.position.x, 0, m.position.z); }

  // ---- the CAMP WALL: plates between braces, a walk along the top, stakes leaning out ----
  for (const [m, cap, ...merlons] of at.wall){ const p = size(m), hx = p.width / 2, h = p.height, hz = p.depth / 2, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.14, batter: 0.03, lip: 0.05, seg: 1 }), wall);
    for (const q of merlons) redraw(q, roundBlock(0.5, 0.6, 0.6, { r: 0.12, batter: 0.06, lip: 0.05, seg: 1 }), wallD);
    for (const s of [-1, 1]){ for (let u = -hx + 0.4; u <= hx - 0.3; u += 2.35) S(B(0.3, h, 0.22, u, h / 2, s * (hz + 0.02)), wallD, flat); for (const y of [0.3, 2.1]) S(B(p.width, 0.24, 0.14, 0, y, s * (hz + 0.01)), metalD, flat); S(B(p.width, 0.14, 0.1, 0, 3.2, s * (hz + 0.02)), trim, flat); }
    for (let u = -hx + 1.6; u < hx - 1; u += 4.7){ S(new THREE.ConeGeometry(0.12, 1.7, 5).rotateX(PI / 2 + 0.7).translate(u, 3.6, -hz - 0.6), wallD, flat); S(new THREE.ConeGeometry(0.12, 1.7, 5).rotateX(PI / 2 + 0.7).translate(u + 0.7, 3.6, -hz - 0.6), wallD, flat); }
    S(B(p.width - 0.4, 0.1, 0.8, 0, h + 0.24, 0), snow, flat); S.done(m.position.x, 0, m.position.z); }
  for (const m of at.towers){ const p = size(m), h = p.height, q = p.width / 2, S = K.sheaf(), x = m.position.x, z = m.position.z; K.host = m; redraw(m, roundBlock(q, h, q, { r: 0.2, batter: 0.08, lip: 0.08, seg: 1 }), wallD); for (const a of [-1, 1]) for (const b of [-1, 1]) S(B(0.28, h - 0.1, 0.28, a * (q - 0.1), h / 2, b * (q - 0.1)), metalD, flat); for (const y of [1.6, 3.1, 4.6]) S(B(p.width + 0.04, 0.16, p.depth + 0.04, 0, y, 0), y > 4 ? stripe : metalD, flat); S.done(x, 0, z); K.pool(x, z - 2.6, 4, pal.red, 0.3); K.pool(x, z + 3, 4, pal.lamp, 0.24); }
  K.host = null;
  for (const m of at.lintel){ const S = K.sheaf(); S(lattice(10.4, 0.9, 0.9, 0.1).translate(0, 5.0, 0), metalD, high); S(B(3.4, 1.0, 0.24, 0, 5.1, -0.5), wallD, high); S(B(2.8, 0.1, 0.06, 0, 5.1, -0.65), red, both); S.done(m.position.x, 0, m.position.z); drop([m]); }

  // ---- the BARRACKS: half-round roofs under snow, lit windows, a door with a hood ----
  for (const [m, roof, ...lamps] of at.barracks){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(), x = m.position.x, z = m.position.z; K.host = m; drop(lamps);
    redraw(m, roundBlock(hx, h, hz, { r: 0.24, batter: 0.03, lip: 0.05, seg: 2 }), wall); redraw(roof, roundBlock(hx + 0.2, 0.34, hz + 0.2, { r: 0.4, batter: 0.03, lip: 0.08, seg: 2 }), wallD); drift(S, hx - 0.1, hz - 0.1, h + 0.36, 0.22);
    for (const s of [-1, 1]){ for (let i = 0; i < 6; i++) S(B(0.2, h - 0.2, 0.16, -hx + 0.3 + i * (p.width - 0.6) / 5, h / 2, s * (hz + 0.01)), wallD, flat); for (const u of [-2.6, 2.6]){ S(B(1.2, 0.8, 0.1, u, 2.1, s * (hz + 0.01)), metalD, flat); S(B(1.0, 0.6, 0.12, u, 2.1, s * (hz + 0.015)), lamp, flat); S(B(0.07, 0.6, 0.14, u, 2.1, s * (hz + 0.02)), metalD, flat); } S(B(1.4, 2.2, 0.12, 0, 1.1, s * (hz + 0.02)), dark, flat); S(B(1.7, 0.14, 0.5, 0, 2.35, s * (hz + 0.2)), metalD, flat); S(B(0.5, 0.1, 0.14, 0, 2.6, s * (hz + 0.03)), red, flat); K.pool(x, z + s * (hz + 1.8), 4.4, pal.lamp, 0.38); S(B(p.width, 0.3, 0.12, 0, 0.15, s * (hz + 0.02)), metalD, flat); }
    S(new THREE.CylinderGeometry(0.22, 0.22, 1.0, 8).translate(hx - 1, h + 0.8, 0), metalD, high); S.done(x, 0, z); }

  // ---- the walker's REPAIR FRAME ----
  if (at.frame.length){ const [a, b, beam, leg] = at.frame, S = K.sheaf(), z = beam.position.z, x = beam.position.x; K.host = null; for (const m of [a, b]) redraw(m, turned([[0.5, -3], [0.5, -2.5], [0.34, -2.3], [0.34, 2.6], [0.5, 2.8], [0.5, 3], [0, 3]], 8), metalD);
    S(lattice(7.4, 0.9, 0.9, 0.1).rotateY(PI / 2).translate(0, 6.4, 0), stripe, high); S(turned([[0.3, 1.6], [0.6, 1.8], [0.6, 2.4], [0.4, 2.6], [0.36, 4.2], [0.55, 4.4], [0.55, 5.0], [0, 5.0]], 10), metal, high); S(new THREE.TorusGeometry(0.62, 0.1, 5, 14).rotateY(PI / 2).translate(0, 3.4, 0), metalD, high); S(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 4).translate(0, 5.6, 0), metalD, both); S.done(x, 0, z); drop([beam, leg]); K.pool(x + 2, z, 4, pal.lamp, 0.24); }

  // ---- the COMMAND POST ----
  if (at.post.length){ const [deck, c1, c2, mast, ...bars] = at.post, p = size(deck), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(), x = deck.position.x, z = deck.position.z; K.host = null; redraw(deck, roundBlock(hx, h, hz, { r: 0.24, batter: 0.03, lip: 0.05, seg: 1 }), metal);
    for (let i = 0; i < 24; i++) S(B(p.width / 24, 0.2, 0.05, -hx + (i + 0.5) * p.width / 24, h - 0.2, -hz - 0.01), i % 2 ? stripe : dark, flat); S(B(p.width - 0.6, 0.08, 0.06, 0, 0.5, -hz - 0.02), red, flat); S(new THREE.RingGeometry(1.5, 1.75, 6).rotateX(-PI / 2).translate(0, h + 0.012, 0), trim, flat); S(new THREE.CircleGeometry(0.7, 6).rotateX(-PI / 2).translate(0, h + 0.012, 0), trim, flat); S.done(x, 0, z);
    for (const c of [c1, c2]){ const q = size(c), D = K.sheaf(); K.host = c; redraw(c, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.1, batter: 0.06, lip: 0.05, seg: 1 }), metalD); for (let i = 0; i < 5; i++) D(B(0.3, 0.22, 0.06, -0.8 + i * 0.4, 1.15 - (i % 2) * 0.02, -q.depth / 2), [screen, red, lamp][i % 3], flat); D.done(c.position.x, c.position.y - q.height / 2, c.position.z); }
    const L = K.sheaf(), mx = mast.position.x, mz = mast.position.z; K.host = mast; for (const a of [0, PI / 2]) L(lattice(12.6, 0.9, 0.9, 0.07).rotateZ(PI / 2).rotateY(a).translate(0, 7.4, 0), metal, high); for (const [y, a, q] of [[9, 0.5, 1.2], [11, 2.9, 0.9], [7, 4.4, 0.8]]) L(turned([[0, 0], [q * 0.55, 0.08], [q, 0.34], [q * 0.94, 0.36], [0, 0.12]], 14).rotateX(1.2).translate(0, y, 0.6).rotateY(a), wall, high); L.done(mx, 0, mz); drop(bars.slice(0, 3)); K.host = null; K.pool(x, z - hz - 1.6, 6, pal.lamp, 0.34); K.pool(mx, mz, 4, pal.red, 0.24); }

  // ---- the plateau's RIM: broken rock under snow ----
  { for (const m of at.rim){ const S = K.sheaf(), [w, , d] = K.span(m), ax = w > d, L = ax ? w : d, x = m.position.x, z = m.position.z, s = ax ? Math.sign(z) : Math.sign(x); for (let u = -L / 2; u < L / 2; u += 2.6){ const r = 1.6 + R() * 0.9, h = 2.4 + R() * 2.6, o = s * R() * 1.6, X = x + (ax ? u : o), Z = z + (ax ? o : u), a = R() * 3; S(roundBlock(r, h, r * 0.8, { r: r * 0.5, batter: 0.4, lip: 0.1, seg: 2 }).rotateY(a).translate(X, h / 2 - 0.2, Z), rock); S(roundBlock(r * 0.66, 0.24, r * 0.5, { r: r * 0.35, batter: 0.06, lip: 0.05, seg: 2 }).rotateY(a).translate(X, h - 0.2, Z), snow, flat); } S.done(); } drop(at.rim); }
  drop(at.snow);
}
