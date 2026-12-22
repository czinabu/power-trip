// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE TRAINING HALL'S LOOK (world/remodel.js runs it over the finished terrace of world/arenas/hall.js): ivory stone and gold in
   the first light, a turned balustrade over the clouds, fluted columns, a gold sunburst in the gate, a blossom tree by the pool. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, flame, archPanel, rng } from '../shapes.js';

const fire = (r, h, seed) => flame(r, h, seed).translate(0, h / 2, 0);   // (stood on its foot)
const PI = Math.PI, flat = { flat: true }, both = { flat: true, high: true };

export function remodelHall(group, at, T){
  if (!T.surf || !at.dais) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(31);
  const stone = M(pal.stone), stoneD = M(pal.stoneD), gold = M(pal.trim), ivory = M(pal.ivory), cut = M(pal.recess), wood = M(pal.wood), blossom = M(pal.blossom), blossomL = M(pal.blossomL), leaf = M(pal.leaf), blue = M(pal.blue);
  const kyber = G(pal.kyber), pale = G(pal.pale), water = G(pal.water), waterL = G(pal.waterL);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), box = m => m.geometry && m.geometry.type === 'BoxGeometry', tall = (l, h) => l.filter(m => box(m) && size(m).height >= h);
  const block = (m, mat, r = 0.12, batter = 0.02) => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r, batter, lip: 0.05, seg: 1 }), mat); return p; };
  /* a sunburst: a disc, a ring and rays, facing +z */
  const sun = (S, x, y, z, r, o = flat, n = 16) => { S(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.08, 20).rotateX(PI / 2).translate(x, y, z), gold, o); S(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.1, 20).rotateX(PI / 2).translate(x, y, z), blue, o); S(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.12, 4).rotateX(PI / 2).translate(x, y, z), kyber, o);
    for (let k = 0; k < n; k++){ const l = k % 2 ? 0.36 : 0.52; S(new THREE.ConeGeometry(r * 0.06, r * l, 4).translate(0, r * (0.46 + l / 2), 0).rotateZ(k / n * PI * 2).translate(x, y, z), gold, o); } };

  // ---- the DUELLING CIRCLE: ringed paving round the dais, gold at its lip ----
  { const [base, lip, top] = at.dais, p = size(base), S = K.sheaf(); K.host = null; redraw(base, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.3, batter: 0, lip: 0.03, seg: 2 }), stoneD); lip.material = gold; top.material = ivory;
    for (let k = 0; k < 28; k++) S(new THREE.RingGeometry(5.02, 5.56, 3, 1, k / 28 * PI * 2, PI / 14.8).rotateX(-PI / 2).translate(0, 0.022, 0), k % 2 ? ivory : stoneD, flat); S(new THREE.RingGeometry(6.0, 6.2, 56).rotateX(-PI / 2).translate(0, 0.022, 0), gold, flat);
    for (let k = 0; k < 4; k++) S(new THREE.CircleGeometry(1.5, 12, 0, PI / 2).rotateX(-PI / 2).translate(-3.05, 0.354, 3.05).rotateY(k * PI / 2), blue, flat); for (let k = 0; k < 4; k++) S(new THREE.RingGeometry(1.5, 1.62, 12, 1, 0, PI / 2).rotateX(-PI / 2).translate(-3.05, 0.356, 3.05).rotateY(k * PI / 2), gold, flat); S.done(0, 0, 0); K.pool(0, 0, 8, pal.kyber, 0.2); }

  // ---- the TEMPLE GATE: panelled piers, a curved head, the sunburst hung in it ----
  { const piers = tall(at.gate, 5), rest = at.gate.filter(m => box(m) && !piers.includes(m)), S = K.sheaf(), z = piers[0].position.z, x = Math.abs(piers[0].position.x);
    for (const m of piers){ const p = size(m), h = p.height, hx = p.width / 2, Q = K.sheaf(); K.host = m; block(m, stone, 0.2); for (let k = 0; k < 4; k++){ const f = g => g.rotateY(k * PI / 2); for (const u of [-0.82, 0.82]) Q(f(B(0.2, h - 1.2, 0.1, u, h / 2, hx - 0.02)), ivory, flat); Q(f(B(p.width + 0.1, 0.18, 0.12, 0, 3.0, hx)), gold, flat); Q(f(archPanel(1.2, 2.0).translate(0, 0.75, hx + 0.02)), cut, flat); } Q.done(m.position.x, 0, m.position.z); }
    K.host = null; for (const m of rest) block(m, size(m).height < 0.45 && size(m).width > 10 ? gold : size(m).height > 1 ? stone : size(m).height === 0.6 ? gold : stoneD, 0.14, 0);
    const w = x - 1.1, arc = new THREE.Shape(); arc.moveTo(-w, 9.5); arc.lineTo(-w, 6.6); arc.absarc(0, 6.6, w * 0.96, PI, 0, true); arc.lineTo(w, 6.6); arc.lineTo(w, 9.5); const g = new THREE.Shape([new THREE.Vector2(-w, 9.5), new THREE.Vector2(-w, 6.2), ...Array.from({ length: 21 }, (_, i) => new THREE.Vector2(-Math.cos(i / 20 * PI) * (w - 0.3), 6.2 + Math.sin(i / 20 * PI) * 2.9)), new THREE.Vector2(w, 6.2), new THREE.Vector2(w, 9.5)]);
    S(new THREE.ExtrudeGeometry(g, { depth: 1.2, bevelEnabled: false }).translate(0, 0, -0.6), ivory, { high: true });
    for (const s of [-1, 1]){ const q = K.sheaf(); sun(q, 0, 7.4, 0.72, 1.7, both, 20); q.done(0, 0, z, { ry: s > 0 ? 0 : PI }); } S(B(0.08, 1.4, 0.08, 0, 8.9, 0), gold, both);
    for (let i = -6; i <= 6; i++) S(B(0.5, 0.5, 0.14, i * 1.05, 10.72, -1.36), gold, both); S.done(0, 0, z); K.pool(0, z - 4, 6, pal.sun, 0.24); }
  { const [post, plate] = at.holo, h = size(post).height; redraw(post, turned([[0.5, -h / 2], [0.5, -h / 2 + 0.16], [0.26, -h / 2 + 0.3], [0.22, h / 2 - 0.3], [0.44, h / 2], [0, h / 2]], 10), ivory); redraw(plate, turned([[0, -0.05], [0.62, -0.05], [0.66, 0.02], [0.5, 0.06], [0, 0.06]], 12), gold); K.pool(post.position.x, post.position.z, 3, pal.kyber, 0.3); }

  // ---- VAULTING BLOCKS, the WATCHTOWER, the RUNNING WALL, the BOLT RANGE ----
  for (const m of tall(at.vault, 1)){ const p = block(m, stone, 0.1), S = K.sheaf(); K.host = m; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S(B(0.66, 0.36, 0.05, -1.26 + i * 0.84, 0.26, s * (p.depth / 2)), stoneD, flat); S.done(m.position.x, 0, m.position.z); }
  { const tiers = tall(at.tower, 2); drop(at.tower.filter(m => box(m) && !tiers.includes(m) && size(m).height < 0.06)); K.host = null;
    for (const m of tiers){ const p = size(m), h = p.height, hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(); K.host = m; block(m, stone, 0.18, 0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) for (let y = 0.3, k = 0; y < h - 0.3; y += 0.56, k++) S(B(k % 2 ? 0.7 : 0.44, 0.44, k % 2 ? 0.44 : 0.7, a * (hx - (k % 2 ? 0.32 : 0.19)), y, b * (hz - (k % 2 ? 0.19 : 0.32))), ivory, flat);
      for (let k = 0; k < 2; k++){ const f = g => g.rotateY(k * PI), y = Math.max(0.5, h - 2.9); S(f(archPanel(1.1, 1.9).translate(0, y, hz + 0.02)), cut, flat); S(f(B(1.5, 0.14, 0.2, 0, y - 0.04, hz)), gold, flat); if (h > 4) sun(S, 0, y + 1.0, k ? -hz - 0.03 : hz + 0.03, 0.6, flat, 12); } S(B(p.width + 0.05, 0.16, p.depth + 0.05, 0, h - 0.32, 0), gold, flat); S.done(m.position.x, 0, m.position.z); } K.host = null; }
  { const m = tall(at.wall, 3)[0], p = size(m), h = p.height, hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(), thin = at.wall.filter(o => box(o) && size(o).width < 0.2); drop(thin); K.host = m; block(m, stone, 0.14, 0);
    for (const s of [-1, 1]){ const q = K.sheaf(); for (const y of [1.3, 3.75]) q(B(hz * 2 - 0.1, 0.12, 0.05, 0, y, hx + 0.01), gold, flat); q(B(hz * 2 - 0.1, 0.5, 0.06, 0, 0.25, hx + 0.01), stoneD, flat); for (let i = 0; i < 5; i++){ const u = -hz + (i + 0.5) * hz * 0.4; q(archPanel(1.9, 2.0).translate(u, 1.52, hx + 0.03), blue, flat); if (s < 0 || i % 2) sun(q, u, 2.45, hx + 0.02, 0.72, flat, 12); } q.done(m.position.x, 0, m.position.z, { ry: s * PI / 2 }); }
    const cap = at.wall.find(o => box(o) && size(o).width > 1.3 && o !== m); if (cap) block(cap, ivory, 0.1, 0); K.host = null; K.pool(m.position.x - 3, m.position.z, 5, pal.sun, 0.2); }
  { const m = tall(at.range, 1)[0], p = size(m), hz = p.depth / 2, S = K.sheaf(); K.host = m; block(m, stone, 0.14); for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) S(roundBlock(0.72, 0.8, 0.04, { r: 0.04, batter: 0, lip: 0.02, seg: 1 }).translate(-6.5 + i * 1.86, 0.66, hz), i % 2 ? ivory : blue, flat); S(B(p.width + 0.04, 0.1, p.depth + 0.04, 0, 0.1, 0), stoneD, flat); S.done(m.position.x, 0, m.position.z); K.host = null; }

  // ---- the MEDITATION GARDEN: lit water, stones, a tree in blossom shedding on the paving ----
  { const l = at.garden, rims = l.filter(m => box(m) && size(m).height === 0.3), pond = l.find(m => m.geometry && m.geometry.type === 'PlaneGeometry' && size(m).width > 4), crown = l.filter(m => m.geometry && m.geometry.type === 'IcosahedronGeometry'), trunk = l.find(m => m.geometry && m.geometry.type === 'CylinderGeometry' && size(m).height > 3), planter = l.find(m => m.geometry && m.geometry.type === 'CylinderGeometry' && size(m).height === 0.55), S = K.sheaf(), x = pond.position.x, z = pond.position.z;
    for (const m of rims) block(m, ivory, 0.1, 0); redraw(pond, new THREE.PlaneGeometry(4.6, 4.2), water); for (let i = 0; i < 9; i++){ const w = 0.5 + R() * 1.1; S(new THREE.PlaneGeometry(w, 0.05).rotateX(-PI / 2).translate((R() - 0.5) * 3, 0.03, (R() - 0.5) * 3.4), waterL, flat); }
    for (const [u, v, r] of [[-1.5, -1.4, 0.5], [-1.0, -1.7, 0.32], [1.6, 1.3, 0.42]]) S(roundBlock(r, r * 1.1, r * 0.8, { r: r * 0.5, batter: 0.3, lip: 0.08, seg: 2 }).translate(u, r * 0.3, v), stoneD, flat); S.done(x, 0.12, z); K.pool(x, z, 4.4, pal.kyber, 0.16);
    const tx = trunk.position.x, tz = trunk.position.z, Q = K.sheaf(), P = K.sheaf(); drop(crown); K.host = null; redraw(planter, turned([[1.1, -0.275], [1.1, 0.12], [1.0, 0.275], [0.82, 0.275], [0.8, 0.16], [0, 0.16]], 16), ivory); redraw(trunk, turned([[0.42, -1.7], [0.28, -1.0], [0.2, 0.4], [0.16, 1.7], [0, 1.7]], 7), wood);
    for (const [a, r, y, d] of [[0.3, 0.09, 2.7, 1.5], [2.3, 0.08, 2.9, 1.4], [4.3, 0.08, 2.6, 1.5]]) Q(new THREE.CylinderGeometry(r * 0.6, r * 1.3, d, 5).translate(0, d / 2, 0).rotateZ(-0.9).rotateY(a).translate(0, y, 0), wood, { high: true });
    for (let i = 0; i < 15; i++){ const a = i * 2.4, d = i < 4 ? 0.5 : 0.8 + R() * 1.0, r = 0.55 + R() * 0.5; Q(new THREE.IcosahedronGeometry(r, 1).scale(1.15, 0.72, 1.15).translate(Math.cos(a) * d, 3.5 + R() * 1.3 - d * 0.25, Math.sin(a) * d), i % 3 ? blossom : blossomL, { high: true }); } Q.done(tx, 0, tz);
    for (let i = 0; i < 44; i++){ const a = R() * 6.28, d = 1.2 + R() * 3.4; P(new THREE.CircleGeometry(0.05 + R() * 0.05, 5).rotateX(-PI / 2).translate(Math.cos(a) * d, 0.024, Math.sin(a) * d), i % 3 ? blossom : blossomL, flat); } P.done(tx, 0, tz); }
  for (const m of tall(at.racks, 1)){ const p = block(m, wood, 0.08), S = K.sheaf(); K.host = m; for (const s of [-1, 1]) for (const u of [-1.2, 0, 1.2]) S(B(1.0, 0.7, 0.04, u, 0.58, s * p.depth / 2), cut, flat); S.done(m.position.x, 0, m.position.z); } K.host = null;

  // ---- the BALUSTRADE: turned posts under a gold-capped rail, lamps on the newels ----
  { const S = {}; for (const m of at.rail){ if (!box(m)) continue; const p = size(m), h = p.height; if (Math.abs(h - 0.95) < 0.01){ const ax = p.width > p.depth, L = ax ? p.width : p.depth, Q = K.sheaf(); K.host = m; redraw(m, B(ax ? L : 0.4, 0.2, ax ? 0.4 : L, 0, -h / 2 + 0.1, 0), stoneD); for (let u = -L / 2 + 0.35; u < L / 2; u += 0.62) Q(turned([[0.13, 0.2], [0.07, 0.32], [0.15, 0.5], [0.08, 0.72], [0.13, 0.84]], 6).translate(ax ? u : 0, 0, ax ? 0 : u), ivory, flat); Q(B(ax ? L : 0.44, 0.12, ax ? 0.44 : L, 0, 0.87, 0), stone); Q.done(m.position.x, 0, m.position.z); }
      else if (h > 1.2){ redraw(m, roundBlock(0.31, h, 0.31, { r: 0.06, batter: 0.03, lip: 0.05, seg: 1 }), stone); } } K.host = null; }

  // ---- fluted COLUMNS, kyber BRAZIERS ----
  for (const l of at.columns){ const [col, base, cap, band] = l, p = size(col), h = p.height, S = K.sheaf(), x = col.position.x, z = col.position.z; K.host = col; drop([band]); redraw(col, turned([[0.65, -h / 2], [0.65, -h / 2 + 0.7], [0.52, -h / 2 + 0.95], [0.46, h / 2 - 1.3], [0.62, h / 2 - 0.9], [0.62, h / 2], [0, h / 2]], 14), stone);
    redraw(base, roundBlock(0.9, 0.35, 0.9, { r: 0.12, batter: 0.05, lip: 0.05, seg: 1 }), stoneD); redraw(cap, roundBlock(1.0, 0.4, 1.0, { r: 0.12, batter: -0.14, lip: 0.06, seg: 1 }), ivory);
    for (let k = 0; k < 10; k++) S(B(0.09, h - 3.4, 0.06, 0, h / 2 - 0.1, 0.5).rotateY(k * PI / 5), ivory, flat); for (const y of [1.0, h - 1.4]) S(new THREE.TorusGeometry(0.57, 0.08, 5, 18).rotateX(PI / 2).translate(0, y, 0), gold, flat); S.done(x, 0, z); }
  K.host = null;
  for (const l of at.braziers){ const [post, bowl] = l, x = post.position.x, z = post.position.z, h = size(post).height, S = K.sheaf(); drop(l.slice(2)); K.host = post; redraw(post, turned([[0.4, -h / 2], [0.4, -h / 2 + 0.14], [0.18, -h / 2 + 0.3], [0.16, h / 2 - 0.3], [0.36, h / 2], [0, h / 2]], 10), ivory); redraw(bowl, turned([[0.24, -0.15], [0.56, 0.02], [0.64, 0.15], [0.5, 0.12], [0, 0.04]], 14), gold);
    S(fire(0.36, 1.0, x + z).translate(0, 1.26, 0), kyber, flat); S(fire(0.18, 0.62, 3).translate(0, 1.28, 0.06), pale, flat); S.done(x, 0, z); K.host = null; K.pool(x, z, 3.2, pal.kyber, 0.22); }
}
