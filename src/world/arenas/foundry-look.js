// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE MUSTAFAR FORGE'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/foundry.js, in the worlds that
   paint it): a black furnace fed by a fall of lava, six iron ribs meeting over it, machines with fire behind their grilles,
   organ-pipe basalt round the floor with the lava coming down through it. */

import { inBay } from '../last-door.js';
import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, turned, pennon, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelForgeworks(group, at, T){
  if (!T.surf) return;   // the older worlds that share this plan keep their own look
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, size } = K, R = rng(47);
  const metal = M(pal.metal), metalD = M(pal.metalD), gold = M(pal.stripe), iron = M(pal.iron), rock = M(pal.basalt), rockD = M(pal.basaltD), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(0xd8c4bc, THREE.DoubleSide);
  const molten = G(pal.molten), hot = G(pal.hot), flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

  // ---- the FURNACE: fire in its ports, the melt open at the top, a rope of lava falling into it from the crucible above ----
  if (at.stack){
    const x = at.stack.position.x, z = at.stack.position.z, S = K.sheaf(); K.host = at.stack;
    redraw(at.stack, turned([[2, -3], [2, -1.6], [1.7, -1.3], [1.78, 0.2], [2, 1.0], [2, 2.3], [1.75, 2.7], [1.75, 3], [0, 3]], 16), iron);
    for (let k = 0; k < 8; k++){ const a = (k + 0.5) / 8 * PI * 2;
      S(archPanel(0.66, 1.3).translate(0, 1.85, 1.86).rotateY(a), molten, flat); S(archPanel(0.34, 0.8).translate(0, 1.9, 1.88).rotateY(a), hot, flat); S(archFrame(0.66, 1.3, 0.13, 0.16).translate(0, 1.85, 1.8).rotateY(a), gold);
      S(roundBlock(0.16, 2.2, 0.3, { r: 0.06, batter: 0.08, lip: 0.04, seg: 1 }).translate(0, 4.5, 1.86).rotateY(a + PI / 8), metalD); }
    S(new THREE.CircleGeometry(1.6, 20).rotateX(-PI / 2).translate(0, 6.03, 0), molten, flat); S(new THREE.CircleGeometry(1.0, 16).rotateX(-PI / 2).translate(0, 6.05, 0), hot, flat);
    S.done(x, 0, z); K.host = null;
    const C = K.sheaf();
    C(turned([[0.35, 0], [0.42, 1.6], [0.36, 3.4], [0.5, 5.4], [0.7, 6]], 9), molten, both); C(turned([[0.2, 0], [0.2, 6]], 7).scale(1, 1, 1.1).translate(0.12, 0, 0.12), hot, both);
    C(turned([[0.7, 6], [1.3, 5.9], [2.6, 7.2], [3.3, 9.2], [3.5, 9.3], [3.5, 9.9], [3.0, 9.9]], 16), iron, high); C(new THREE.CircleGeometry(3.05, 20).rotateX(-PI / 2).translate(0, 9.7, 0), molten, both);
    for (const [y, r] of [[7.4, 2.85], [8.6, 3.2]]) C(new THREE.TorusGeometry(r, 0.14, 5, 22).rotateX(PI / 2).translate(0, y, 0), gold, high);
    C.done(x, 6, z);
    K.pool(x, z, 8, pal.molten, 0.36);
  }

  // ---- the RIBS: each girder carries on up and over in a black iron arm, down to the ring that holds the crucible ----
  const ribs = K.sheaf(), Y = 18.5;
  (at.girders || []).forEach((g, i) => {
    const d = Math.hypot(g.x, g.z), ux = g.x / d, uz = g.z / d, P = (r, y) => new THREE.Vector3(ux * r, y, uz * r);
    const path = new THREE.CatmullRomCurve3([P(d, g.h - 0.4), P(d * 1.02, g.h + 2.5), P(d * 0.86, g.h + 6), P(d * 0.5, Y + 0.6), P(3.3, Y - 1.6)]);
    ribs(new THREE.TubeGeometry(path, 14, 0.52, 5), iron, high); ribs(roundBlock(1.0, 0.7, 1.0, { r: 0.2, batter: 0.1, lip: 0.1, seg: 1 }).translate(g.x, g.h + 0.1, g.z), gold, high);
    for (const u of [0.35, 0.55, 0.75]){ const p = path.getPoint(u), q = path.getTangent(u); ribs(new THREE.ConeGeometry(0.34, 1.5, 4).translate(0, 0.9, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-q.y * ux, Math.hypot(q.x, q.z), -q.y * uz).normalize())).translate(p.x, p.y, p.z), iron, high); }
    // a banner down the inner face of every other girder, a brazier's light at the foot of the rest
    const ry = Math.atan2(-ux, -uz), F = (geo, out, y) => geo.translate(0, y, out).rotateY(ry).translate(g.x, 0, g.z);
    if (i % 2){ ribs(F(pennon(1.15, 3.8, 0.6), 0.84, 5.6), cloth, both); ribs(F(new THREE.RingGeometry(0.24, 0.4, 6), 0.87, 6.4), bone, both); ribs(F(new THREE.BoxGeometry(1.4, 0.14, 0.2), 0.82, 7.55), gold, high); }
    K.pool(g.x, g.z, 3.6, pal.molten, 0.16);
  });
  ribs(new THREE.TorusGeometry(3.4, 0.4, 6, 24).rotateX(PI / 2).translate(0, Y - 2, 0), iron, high);
  ribs.done();

  // ---- the MACHINES: fire behind the grilles ----
  for (const b of at.blocks || []){
    const S = K.sheaf(), s = Math.sign(b.z) || 1, tall = b.h > 2; K.host = b.m;
    for (const e of [-1, 1]){
      const F = (g, u, y, out) => g.rotateY(e > 0 ? 0 : PI).translate(u, y, e * (b.hz + out)), w = b.hx * 1.1, hh = b.h * (tall ? 0.3 : 0.36), y = b.h * (tall ? 0.7 : 0.5);
      S(F(new THREE.PlaneGeometry(w, hh), 0, y, 0.09), molten, flat); for (let k = -2; k <= 2; k++) S(F(new THREE.BoxGeometry(0.09, hh + 0.1, 0.06), k * w / 5, y, 0.11), metalD, flat);
      S(F(new THREE.BoxGeometry(w + 0.3, 0.14, 0.16), 0, y + hh / 2 + 0.05, 0.1), gold, flat);
    }
    S(roundBlock(b.hx * 0.98, 0.2, b.hz * 0.98, { r: 0.2, batter: 0.06, lip: 0.08, seg: 1 }).translate(0, b.h + 0.02, 0), metal);
    S.done(b.x, 0, b.z); K.pool(b.x, b.z - s * (b.hz + 1), 2.6, pal.molten, 0.2);
  }

  // ---- the catwalk PLATFORMS and the corner BASTIONS in cut basalt ----
  for (const m of (at.decks || []).concat(...(at.bastions || []).map(b => b.steps))){ const p = size(m); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.18, batter: 0.05, lip: 0.08, seg: 1 }), p.height > 0.8 ? rock : rockD); }
  for (const b of at.bastions || []) for (const m of b.walls){ const p = size(m); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.12, batter: 0.08, lip: 0.1, seg: 1 }), rock); }
  K.host = null;

  // ---- the CHANNELS: broken basalt along the banks, the light of the melt on the floor ----
  const banks = K.sheaf();
  for (const c of at.channels || []){
    const ux = Math.cos(c.a), uz = Math.sin(c.a);
    for (let u = -c.len / 2 + 0.4; u < c.len / 2; u += 0.62) for (const s of [-1, 1]){ const q = 0.14 + R() * 0.17, o = s * (0.56 + R() * 0.14); banks(new THREE.DodecahedronGeometry(q, 0).rotateY(R() * 3).scale(1.2, 0.75, 1.2).translate(c.x + ux * u - uz * o, 0.05, c.z + uz * u + ux * o), R() < 0.5 ? rock : rockD, flat); }
    for (let u = -c.len / 2 + 1; u < c.len / 2; u += 2.2) K.pool(c.x + ux * u, c.z + uz * u, 2.6, pal.molten, 0.26);
  }
  banks.done();

  // ---- the BASALT past the edge: walls of six-sided columns stepping up from the floor, lava coming down between them ----
  const H = 34, far = K.sheaf();
  for (let i = 0; i < 26; i++){
    const a = (i + 0.5) / 26 * PI * 2, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), fall = i % 5 === 2;
    for (let j = 0; j < 9; j++){
      const row = Math.floor(j / 3), d = (H + 5.5 + row * 4.4) * k + R() * 1.6, b = a + ((j % 3) - 1 + (row % 2) * 0.5) * 0.075, r = 1.9 + R() * 0.7, h = (3.5 + row * 6 + R() * 5 + 5 * Math.sin(i * 1.7) ** 2) * (fall ? 0.72 : 1);
      if (fall && row < 2 && Math.abs(b - a) < 0.09) continue;   // (a gap for the lava to come down)
      const ry = R() * 0.5, rx = (R() - 0.5) * 0.05; if (inBay(Math.cos(b) * d, Math.sin(b) * d, r)) continue;
      far(new THREE.CylinderGeometry(r, r * 1.04, h, 6).rotateY(ry).rotateX(rx).translate(Math.cos(b) * d, h / 2 - 0.4, Math.sin(b) * d), (i + j) % 3 ? rock : rockD);
    }
    if (fall){ const d = (H + 10.5) * k, F = (w, h, out, m) => far(new THREE.PlaneGeometry(w, h, 1, 1).translate(0, h / 2 - 0.3, out).rotateY(Math.atan2(-Math.cos(a), -Math.sin(a))).translate(Math.cos(a) * d, 0, Math.sin(a) * d), m, flat);
      F(3.4, 10, 0, molten); F(1.2, 10, 0.1, hot); far(new THREE.CircleGeometry(3.4, 16).rotateX(-PI / 2).translate(Math.cos(a) * (d - 3), 0.06, Math.sin(a) * (d - 3)), molten, flat); K.pool(Math.cos(a) * (H - 1), Math.sin(a) * (H - 1), 5, pal.molten, 0.24); }
  }
  far.done();
}
