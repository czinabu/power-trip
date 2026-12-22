// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HEART OF THE GATE'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/sith-gate.js): a tomb of
   carved black stone adrift in a violet storm, the void turning inside the great ring, braziers burning at the pillars' feet. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, flame, rng } from '../shapes.js';

const fire = (r, h, seed) => flame(r, h, seed).translate(0, h / 2, 0);   // (stood on its foot)
const PI = Math.PI, flat = { flat: true }, both = { flat: true, high: true };

export function remodelSithGate(group, at, T){
  if (!T.surf || !at.gate) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(73);
  const stone = M(pal.stone), stoneD = M(pal.stoneD), dark = M(pal.dark), metal = M(pal.metal), rock = M(pal.rock), cut = M(pal.recess);
  const glow = G(pal.gate), pale = G(pal.pale), deep = G(pal.deep), mid = G(pal.void), ember = G(pal.ember), hot = G(pal.hot);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const bake = l => { for (const m of l) m.userData.noBake = false; };
  /* a cut rune: a few strokes in a hand's height, facing +z */
  const rune = (S, x, y, z, k, m = glow) => { S(B(0.07 * k, 0.8 * k, 0.04, x, y, z), m, flat); for (let i = 0; i < 2 + R() * 2; i++) S(new THREE.BoxGeometry(0.4 * k, 0.07 * k, 0.04).rotateZ((R() - 0.5) * 2).translate(x + (R() - 0.5) * 0.24 * k, y + (R() - 0.5) * 0.7 * k, z), m, flat); };
  const brazier = (x, z, k = 1) => { const S = K.sheaf(); S(turned([[0.42, 0], [0.42, 0.1], [0.14, 0.24], [0.14, 0.8], [0.5, 1.02], [0.56, 1.2], [0, 1.1]], 10).scale(k, k, k), metal, flat); S(fire(0.34 * k, 0.95 * k, Math.round(x * 7 + z)).translate(0, 1.1 * k, 0), ember, flat); S(fire(0.18 * k, 0.6 * k, z).translate(0, 1.12 * k, 0.04), hot, flat); S.done(x, 0, z); K.pool(x, z, 4.4, pal.ember, 0.4); };

  // ---- THE GATE: a ring built of wedges, carved and lit, the void turning in it ----
  { const [ring, edge, veil, f1, s1, f2, s2] = at.gate, y = ring.position.y, z = ring.position.z, r = ring.geometry.parameters.radius, S = K.sheaf(); K.host = null; drop([edge, veil, s1, s2]); drop(at.runes);
    redraw(ring, new THREE.TorusGeometry(r, 0.95, 6, 40), dark);
    for (let k = 0; k < 20; k++){ const a = k / 20 * PI * 2; if (r + 0.6 + Math.sin(a) * (r + 1) < 1) continue; const g = roundBlock(1.02, 2.5, 1.35, { r: 0.2, batter: 0.04, lip: 0.08, seg: 1 }).rotateZ(0).translate(0, r + 0.15, 0).rotateZ(a - PI / 2); S(g, k % 2 ? stone : stoneD, { high: true });
      const q = K.sheaf(); rune(q, 0, 0, 1.4, 1.5, k % 3 ? glow : pale); q.done(Math.cos(a) * (r + 0.15), y + Math.sin(a) * (r + 0.15), z, { ...both, rz: a - PI / 2 }); }
    S(new THREE.TorusGeometry(r - 1.0, 0.13, 6, 56).translate(0, 0, 0.7), pale, both); S(new THREE.CircleGeometry(r - 0.95, 48), deep, both);
    for (let k = 0; k < 7; k++){ const arm = new THREE.Shape(), n = 16, P = (i, o) => { const u = i / n, a = k * PI * 2 / 7 + u * 3.4 + o * (0.32 - u * 0.2), q = 0.5 + u * (r - 1.6); return [Math.cos(a) * q, Math.sin(a) * q]; }; arm.moveTo(...P(0, 0)); for (let i = 1; i <= n; i++) arm.lineTo(...P(i, 1)); for (let i = n; i >= 0; i--) arm.lineTo(...P(i, 0)); S(new THREE.ShapeGeometry(arm).translate(0, 0, 0.03 + k * 0.003), k % 3 === 0 ? glow : mid, both); }
    S(new THREE.CircleGeometry(1.0, 24).translate(0, 0, 0.08), glow, both); S(new THREE.CircleGeometry(0.55, 24).translate(0, 0, 0.1), pale, both); S.done(0, y, z);
    for (const m of [f1, f2]){ const p = size(m), Q = K.sheaf(); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.24, batter: 0.12, lip: 0.1, seg: 2 }), stone); for (const u of [-0.8, 0, 0.8]) rune(Q, u, 1.7, p.depth / 2 - 0.12, 1.5); Q(B(p.width + 0.06, 0.4, p.depth + 0.06, 0, 0.2, 0), stoneD, flat); Q.done(m.position.x, 0, m.position.z); }
    K.host = null; K.pool(0, z + 6, 11, pal.gate, 0.34); K.pool(0, z + 3, 6, pal.pale, 0.2); }

  // ---- the VESSEL'S DAIS ----
  { const [a, b, ring] = at.dais, x = a.position.x, z = a.position.z, S = K.sheaf(); K.host = null; drop([ring]); bake([a, b]);
    redraw(a, turned([[5.45, -0.18], [5.45, 0.02], [5.3, 0.175], [0, 0.175]], 40), stoneD); redraw(b, turned([[3.6, -0.35], [3.6, 0.22], [3.42, 0.35], [0, 0.35]], 32), stone);
    S(new THREE.RingGeometry(4.0, 4.2, 48).rotateX(-PI / 2).translate(0, 0.36, 0), glow, flat); S(new THREE.RingGeometry(2.5, 2.62, 40).rotateX(-PI / 2).translate(0, 0.712, 0), glow, flat); S(new THREE.RingGeometry(1.1, 1.3, 6).rotateX(-PI / 2).translate(0, 0.712, 0), pale, flat);
    for (let k = 0; k < 16; k++){ const q = K.sheaf(); rune(q, 0, 0, 0, 0.8); q.done(x + Math.sin(k * PI / 8) * 4.75, 0.37, z + Math.cos(k * PI / 8) * 4.75, { ...flat, rx: -PI / 2, rz: k * PI / 8 }); }
    for (let k = 0; k < 12; k++) S(new THREE.PlaneGeometry(0.06, 1.0).rotateX(-PI / 2).translate(0, 0.712, 3.0).rotateY(k * PI / 6), cut, flat); S.done(x, 0, z); K.pool(x, z, 7.5, pal.gate, 0.3); }
  bake(at.chains); for (const m of at.chains) m.material = metal;

  // ---- the FORCE SEAL, the high lock's TOWER ----
  { const c = at.seal.at(-1), p = size(c), S = K.sheaf(); K.host = c; redraw(c, new THREE.CylinderGeometry(p.radiusTop * 0.9, p.radiusBottom, p.height, 4), stone); for (let k = 0; k < 4; k++){ const Q = g => g; for (const y of [1.2, 2.2, 3.1]) { const q = K.sheaf(); rune(q, 0, y, p.radiusBottom * 0.7 - y * 0.03, 0.8); q.done(c.position.x, 0, c.position.z, { ...flat, ry: k * PI / 2 + PI / 4 }); } } S(roundBlock(0.85, 0.3, 0.85, { r: 0.1, batter: 0.06, lip: 0.05, seg: 1 }).translate(0, 0.15, 0), stoneD, flat); S.done(c.position.x, 0, c.position.z); K.host = null; K.pool(c.position.x + 3.4, c.position.z + 2.6, 4.4, pal.gate, 0.34); }
  { const [m, deck, ...rest] = at.tower, p = size(m), hx = p.width / 2, h = p.height, S = K.sheaf(), steps = rest.slice(0, 3), [post, orb] = rest.slice(3); K.host = m; redraw(m, roundBlock(hx, h, hx, { r: 0.24, batter: 0.03, lip: 0.08, seg: 2 }), stone); redraw(deck, roundBlock(2.5, 0.12, 2.5, { r: 0.24, batter: 0, lip: 0.03, seg: 1 }), stoneD);
    for (const s of steps){ const q = size(s); redraw(s, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.14, batter: 0.03, lip: 0.06, seg: 1 }), stoneD); }
    for (let k = 0; k < 4; k++){ const T2 = g => g.rotateY(k * PI / 2); S(T2(B(3.2, 0.24, 0.1, 0, 3.4, hx)), stoneD, flat); for (const u of [-2.05, 2.05]) S(T2(B(0.5, h - 0.1, 0.12, u, h / 2, hx - 0.02)), stoneD, flat); if (k !== 3){ S(T2(new THREE.PlaneGeometry(1.5, 2.2).translate(0, 1.5, hx + 0.01)), cut, flat); const q = K.sheaf(); for (const u of [-0.4, 0.4]) for (const y of [1.0, 2.0]) rune(q, u, y, hx + 0.04, 1.0); q.done(m.position.x, 0, m.position.z, { ...flat, ry: k * PI / 2 }); } }
    S(new THREE.RingGeometry(1.2, 1.36, 28).rotateX(-PI / 2).translate(0, h + 0.13, 0), glow, flat); S.done(m.position.x, 0, m.position.z);
    const pp = size(post); redraw(post, turned([[0.35, -pp.height / 2], [0.35, -pp.height / 2 + h], [0.24, -pp.height / 2 + h + 0.4], [0.2, pp.height / 2 - 0.3], [0.42, pp.height / 2 - 0.1], [0.42, pp.height / 2], [0, pp.height / 2]], 8), dark); drop([orb]); const F = K.sheaf(); F(fire(0.4, 1.1, 5), ember, both); F(fire(0.2, 0.7, 3).translate(0, 0.02, 0.05), hot, both); F.done(post.position.x, pp.height, post.position.z); K.host = null; K.pool(m.position.x - 1, m.position.z + 4, 5, pal.ember, 0.24); }

  // ---- broken walls, pillars bound in metal, rubble ----
  const wall = m => { const p = size(m); if (!p.width) return; const S = K.sheaf(), hx = p.width / 2, hz = p.depth / 2, h = p.height, ax = hx > hz, L = ax ? hx : hz, W = ax ? hz : hx; K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.14, batter: 0.05, lip: 0.06, seg: 1 }), stone); S(B(L * 2 + 0.08, 0.2, W * 2 + 0.12, 0, h - 0.12, 0), stoneD, flat); S(B(L * 2 + 0.08, 0.24, W * 2 + 0.1, 0, 0.12, 0), stoneD, flat); for (const s of [-1, 1]) for (let u = -L + 0.6; u < L - 0.3; u += 0.9) rune(S, u, 0.72, s * (W + 0.01), 0.62, R() < 0.3 ? pale : glow); S.done(m.position.x, 0, m.position.z, { ry: ax ? 0 : PI / 2 }); };
  for (const m of [...at.line, ...at.low]){ if (m.geometry.type === 'BoxGeometry' && size(m).height > 1) wall(m); else if (m.geometry.type === 'BoxGeometry') redraw(m, roundBlock(0.4, 0.35, 0.3, { r: 0.1, batter: 0.08, lip: 0.04, seg: 1 }), stoneD); }
  at.pillars.forEach(([col, base, strip], i) => { const p = size(col), h = p.height, S = K.sheaf(), x = col.position.x, z = col.position.z, tall = h > 6; K.host = col; if (strip) drop([strip]);
    redraw(base, roundBlock(1.35, 0.45, 1.35, { r: 0.16, batter: 0.06, lip: 0.06, seg: 1 }), stoneD);
    redraw(col, tall ? turned([[1.0, -h / 2], [1.0, -h / 2 + 0.9], [0.86, -h / 2 + 1.1], [0.8, h / 2 - 1.2], [1.15, h / 2 - 0.5], [1.15, h / 2], [0, h / 2]], 8) : turned([[1.0, -h / 2], [1.0, -h / 2 + 0.9], [0.88, -h / 2 + 1.1], [0.84, h / 2 - 0.5], [0.5, h / 2 - 0.1], [0.2, h / 2], [0, h / 2 - 0.3]], 8), stone);
    for (const y of tall ? [2.4, h * 0.55] : [1.7]) S(new THREE.CylinderGeometry(0.96, 0.96, 0.32, 8).translate(0, y, 0), metal, y > 4 ? both : flat); S.done(x, 0, z);
    if (tall) for (let k = 0; k < 4; k++){ const q = K.sheaf(); for (let y = 3.4; y < h * 0.5; y += 1.0) rune(q, 0, y, 0.84, 0.95, (k + i) % 4 ? glow : pale); q.done(x, 0, z, { ...flat, ry: (k + 0.25) * PI / 2 }); }
    K.host = null; const a = Math.atan2(z, x); if (i % 2 === 0) brazier(x - Math.cos(a + 0.12) * 2.1, z - Math.sin(a + 0.12) * 2.1); });
  for (const m of at.rubble){ const p = size(m); redraw(m, new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, 7), stoneD); }

  // ---- the EDGE: shards of the floor lifting off into the dark ----
  for (const m of at.edge){ const S = K.sheaf(), x = m.position.x, z = m.position.z, a = Math.atan2(z, x), k = 1 + R() * 0.8, h = 1.6 + R() * 2.6; drop([m]); S(roundBlock(1.9 * k, h, 1.3, { r: 0.4, batter: 0.3, lip: 0.12, seg: 1 }).rotateZ((R() - 0.5) * 0.3).translate(0, h * 0.3, 0), R() < 0.5 ? rock : stoneD); if (R() < 0.45) S(roundBlock(0.9, 0.8 + R(), 0.7, { r: 0.2, batter: 0.3, lip: 0.1, seg: 1 }).rotateZ(R()).rotateX(R()).translate(R(), 6 + R() * 6, -3 - R() * 3), rock, { high: true }); S.done(x, 0, z, { ry: -a - PI / 2 }); }
}
