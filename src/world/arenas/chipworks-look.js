// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CHIP FOUNDRY'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/chipworks.js): black Imperial presses
   with the melt behind their grilles, trays of green chips riding the belts, slag running in stone gutters under a dead volcano. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true };

export function remodelChipworks(group, at, T){
  if (!T.surf || !at.presses) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(83);
  const rock = M(pal.rock), rockD = M(pal.rockD), metal = M(pal.metal), metalD = M(pal.metalD), imp = M(pal.imperial), belt = M(pal.belt), stripe = M(pal.stripe), dark = M(pal.recess);
  const glow = G(pal.glow), hot = G(pal.hot), red = G(pal.red), screen = G(pal.screen), chip = G(pal.chip);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const chevrons = (S, len, y, z, n, h = 0.2) => { for (let i = 0; i < n; i++) S(B(len / n * 0.62, h, 0.05, 0, 0, 0).rotateZ(0.6).translate(-len / 2 + (i + 0.5) * len / n, y, z), i % 2 ? stripe : dark, flat); };

  // ---- the CHIP PRESSES: fire behind the grille, twin rams, a crown of pipes ----
  for (const l of at.presses){ const [body, cap, line, scr, ...chips] = l, p = size(body), hx = p.width / 2, hz = p.depth / 2, h = p.height, x = body.position.x, z = body.position.z, S = K.sheaf(); K.host = body; drop([line, ...chips]);
    redraw(body, roundBlock(hx, h, hz, { r: 0.22, batter: 0.06, lip: 0.06, seg: 2 }), imp); redraw(cap, roundBlock(1.8, 0.6, 1.1, { r: 0.2, batter: 0.06, lip: 0.08, seg: 2 }), metalD);
    for (const s of [-1, 1]){ const F = g => s < 0 ? g : g.rotateY(PI);
      S(F(B(3.4, 1.0, 0.05, 0, 3.0, -hz - 0.02)), glow, flat); S(F(B(3.0, 0.36, 0.06, 0, 2.85, -hz - 0.03)), hot, flat); for (let k = -4; k <= 4; k++) S(F(B(0.12, 1.1, 0.1, k * 0.41, 3.0, -hz - 0.05)), metalD, flat); for (const y of [2.42, 3.58]) S(F(B(3.8, 0.16, 0.16, 0, y, -hz - 0.04)), metal, flat);
      S(F(B(4.2, 0.34, 0.08, 0, 0.18, -hz - 0.01)), metalD, flat); const c = K.sheaf(); chevrons(c, 4.0, 0.62, -hz - 0.03, 9, 0.18); c.done(x, 0, z, { ry: s < 0 ? 0 : PI }); }
    S(B(1.6, 0.95, 0.12, 0, 1.5, -hz - 0.0), metalD, flat); scr.position.z = z - hz - 0.08;
    for (const s of [-1, 1]){ S(new THREE.CylinderGeometry(0.2, 0.2, h - 0.5, 10).translate(s * (hx + 0.02), h / 2, 0), metal, flat); for (const y of [0.9, 2.2, 3.5]) S(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 10).translate(s * (hx + 0.02), y, 0), stripe, flat); }
    for (let i = 0; i < 7; i++) for (let j = -1; j <= 1; j++) S(B(0.24, 0.06, 0.24, -1.2 + i * 0.4, 4.84, j * 0.45), chip, flat);
    S.done(x, 0, z); K.pool(x, z - hz - 1.6, 4.2, pal.glow, 0.4); K.pool(x, z + hz + 1.2, 3, pal.glow, 0.24); }

  // ---- the CONVEYORS: a ribbed belt, rollers down the sides, trays of chips riding along ----
  for (const [m, top] of at.belts){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, ax = hx > hz, L = ax ? hx : hz, W = ax ? hz : hx, h = p.height, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.12, batter: 0.05, lip: 0.04, seg: 1 }), imp); drop([top]);
    S(B(L * 2 - 0.2, 0.08, W * 2 - 0.24, 0, h + 0.02, 0), belt, flat); for (let u = -L + 0.4; u < L - 0.2; u += 0.42) S(B(0.05, 0.03, W * 2 - 0.3, u, h + 0.07, 0), metalD, flat);
    for (const s of [-1, 1]){ S(B(L * 2, 0.14, 0.1, 0, h - 0.04, s * (W - 0.02)), metal, flat); for (let u = -L + 0.35; u < L; u += 0.7) S(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10).rotateX(PI / 2).translate(u, h - 0.42, s * (W + 0.01)), metal, flat); S(B(L * 2 - 0.4, 0.07, 0.05, 0, 0.55, s * (W + 0.01)), glow, flat); }
    for (let u = -L + 0.8; u < L - 0.3; u += 1.4){ S(B(0.8, 0.1, W * 1.3, u, h + 0.12, 0), metal, flat); for (let i = 0; i < 6; i++) S(B(0.16, 0.05, 0.18, u - 0.25 + (i % 3) * 0.25, h + 0.19, i < 3 ? -W * 0.32 : W * 0.32), chip, flat); }
    S.done(m.position.x, 0, m.position.z, { ry: ax ? 0 : PI / 2 }); K.pool(m.position.x + (ax ? 0 : W + 1), m.position.z - (ax ? W + 1 : 0), 2.8, pal.glow, 0.2); }

  // ---- the COOLING TANKS: hooped drums with a domed lid, a gauge, the crossing pipe ----
  for (const [m, band] of at.tanks){ const x = m.position.x, z = m.position.z, S = K.sheaf(); K.host = m; drop([band]); redraw(m, turned([[1.5, -2.75], [1.5, -2.3], [1.4, -2.2], [1.4, 2.1], [1.5, 2.2], [1.5, 2.45], [1.1, 2.75], [0, 2.75]], 18), metal);
    for (const y of [1.2, 2.5, 3.8]) S(new THREE.TorusGeometry(1.42, 0.08, 5, 22).rotateX(PI / 2).translate(0, y, 0), metalD, flat); for (let k = 0; k < 24; k++) S(B(0.38, 0.26, 0.05, 0, 0, 0).translate(0, 3.15, 1.41).rotateY(k * PI / 12), k % 2 ? stripe : dark, flat);
    for (let k = 0; k < 4; k++){ S(B(0.34, 1.0, 0.1, 0, 1.85, 1.42).rotateY(k * PI / 2), dark, flat); S(B(0.18, 0.62, 0.12, 0, 1.7, 1.43).rotateY(k * PI / 2), screen, flat); } S.done(x, 0, z); K.pool(x, z, 3.4, pal.screen, 0.24); }
  if (at.pipe){ const m = at.pipe, a = at.tanks.map(t => t[0].position), S = K.sheaf(), P = [[a[0].x, 5.4], [a[0].x, 6.6], [a[0].x + 0.8, 7.2], [a[1].x - 0.8, 7.2], [a[1].x, 6.6], [a[1].x, 5.4]]; K.host = null; S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.2), 26, 0.34, 9), metalD, high); for (const u of [-1, 1]) S(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 10).rotateZ(PI / 2).translate((a[0].x + a[1].x) / 2 + u, 7.2, 0), stripe, high); S.done(0, 0, a[0].z); drop([m]); }

  // ---- the DOCK's guard post, the toppled carts, the tower, the store ----
  if (at.post.length){ const [booth, low, cap] = at.post, S = K.sheaf(), x = booth.position.x, z = booth.position.z; K.host = booth; drop([cap]); redraw(booth, roundBlock(1.2, 2.6, 1.2, { r: 0.2, batter: 0.05, lip: 0.08, seg: 2 }), imp); S(B(2.44, 0.1, 2.44, 0, 2.4, 0), red, flat); for (let k = 0; k < 4; k++){ S(B(1.6, 0.6, 0.06, 0, 1.75, 1.19).rotateY(k * PI / 2), dark, flat); S(B(1.4, 0.42, 0.07, 0, 1.75, 1.2).rotateY(k * PI / 2), k % 2 ? screen : hot, flat); } S.done(x, 0, z); K.pool(x, z, 3.6, pal.hot, 0.3);
    const p = size(low), q = K.sheaf(), r = K.sheaf(); K.host = low; redraw(low, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.14, batter: 0.08, lip: 0.05, seg: 1 }), metalD); chevrons(q, p.width - 0.3, 1.1, p.depth / 2 - 0.02, 9); chevrons(r, p.width - 0.3, 1.1, p.depth / 2 - 0.02, 9); q.done(low.position.x, 0, low.position.z); r.done(low.position.x, 0, low.position.z, { ry: PI }); }
  for (const m of at.carts){ const x = m.position.x, z = m.position.z, S = K.sheaf(); K.host = m; for (const u of [-1.15, 0, 1.15]) S(new THREE.TorusGeometry(0.52, 0.05, 4, 14).rotateY(PI / 2).translate(u, 0.4, 0), stripe, flat); for (let i = 0; i < 9; i++) S(new THREE.DodecahedronGeometry(0.1 + R() * 0.16, 0).translate(1.5 + R() * 0.9, 0.08, (R() - 0.5) * 1.3), i % 3 ? rockD : glow, flat); S.done(x, 0, z); K.pool(x + 1.8, z, 1.8, pal.glow, 0.24); }
  K.towers(at.gantry, imp, metalD, stripe);
  if (at.block){ const m = at.block, p = size(m), S = K.sheaf(); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.2, batter: 0.05, lip: 0.07, seg: 2 }), imp); for (let i = -1; i <= 1; i++) for (const s of [-1, 1]){ S(B(0.06, 1.3, 1.1, s * (p.width / 2 + 0.01), 1.4, i * 1.4), metalD, flat); S(B(0.07, 0.1, 0.8, s * (p.width / 2 + 0.02), 2.2, i * 1.4), red, flat); } S.done(m.position.x, 0, m.position.z); }
  K.host = null;

  // ---- the SLAG in its gutters, and the volcano's foot: broken six-sided columns stepping up behind the floor ----
  { const S = K.sheaf(); for (const m of at.slag){ const p = size(m), w = p.width * m.scale.x, d = p.height * m.scale.y, ax = w > d, L = ax ? w : d, W = ax ? d : w, x = m.position.x, z = m.position.z, F = (g, u, v) => ax ? g.translate(x + u, 0, z + v) : g.translate(x + v, 0, z + u);
      S(ax ? new THREE.PlaneGeometry(L, W * 0.4).rotateX(-PI / 2).translate(x, 0.045, z) : new THREE.PlaneGeometry(W * 0.4, L).rotateX(-PI / 2).translate(x, 0.045, z), hot, flat);
      for (let u = -L / 2; u < L / 2; u += 0.6) for (const s of [-1, 1]) S(F(new THREE.DodecahedronGeometry(0.15 + R() * 0.14, 0).rotateY(R() * 3).scale(1.2, 0.7, 1.2).translate(0, 0.05, 0), u, s * (W / 2 + 0.1)), R() < 0.5 ? rock : rockD, flat); for (let u = -L / 2 + 1; u < L / 2; u += 3) K.pool(ax ? x + u : x, ax ? z : z + u, 3, pal.glow, 0.3); } S.done(); }
  drop(at.ash);
  { const S = K.sheaf(); for (const m of at.edge){ const [w, h, d] = K.span(m), ax = w > d, L = ax ? w : d, x = m.position.x, z = m.position.z, out = ax ? [0, Math.sign(z)] : [Math.sign(x), 0];
      for (let row = 0; row < 3; row++) for (let u = -L / 2 - row; u < L / 2 + row; u += 2.1){ const r = 1.15 + R() * 0.35, y = h * (0.6 + row * 0.55) + R() * 3.2, o = 0.6 + row * 2.3 + R() * 0.7; S(new THREE.CylinderGeometry(r, r * 1.05, y, 6).rotateY(R()).translate(x + (ax ? u : out[0] * o), y / 2 - 0.2, z + (ax ? out[1] * o : u)), (row + Math.round(u)) % 3 ? rock : rockD); }
      for (let u = -L / 2 + 7; u < L / 2 - 4; u += 17){ const g = new THREE.PlaneGeometry(2.6, h * 0.62).translate(0, h * 0.31, 0.72), q = new THREE.PlaneGeometry(0.9, h * 0.62).translate(0.2, h * 0.31, 0.78), ry = Math.atan2(-out[0], -out[1]), e = 0.8; S(g.rotateY(ry).translate(x + (ax ? u : -out[0] * e), 0, z + (ax ? -out[1] * e : u)), glow, flat); S(q.rotateY(ry).translate(x + (ax ? u : -out[0] * e), 0, z + (ax ? -out[1] * e : u)), hot, flat); K.pool(x + (ax ? u : -out[0] * 3), z + (ax ? -out[1] * 3 : u), 4.6, pal.glow, 0.34); } }
    S.done(); }
}
