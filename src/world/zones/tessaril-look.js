// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TESSARIL'S LOOK: how each kind in zones/tessaril-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose tools it uses).
   Pictures over the same collision: keep to a piece's own bounds. The steps, the cells and the tower are zones/tessaril-sets.js. */

import * as THREE from 'three';
import { B, C, block, rubble } from './zone-look.js';
import { turned, rng } from '../shapes.js';
import { bar } from '../craft/kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const lamp = (S, m, x, y, z, w = 0.8) => { S(B(w, 0.16, 0.16, x, y, z), m.lamp, flat); S(B(w + 0.16, 0.1, 0.26, x, y + 0.13, z), m.metalD, flat); };
const DOOR = { n: PI, s: 0, e: PI / 2, w: -PI / 2 };

export const TESSARIL_LOOKS = {
  blind(p, L){
    const { m, K } = L, R = rng(p.s), al = p.hx > p.hz, l = al ? p.hx : p.hz, w = al ? p.hz : p.hx, wall = K.M(L.pal.wall), wallD = K.M(L.pal.wallD), T = g => al ? g : g.rotateY(PI / 2);
    L.body(T(block(l, p.h, w, { r: 0.12, batter: 0.05, lip: 0.05 })), wall, p.x, 0, p.z); const S = L.S; S(T(block(l + 0.28, 0.42, w + 0.28, { r: 0.1 })), wallD); S(T(B(l * 2 + 0.16, 0.2, w * 2 + 0.16, 0, p.h - 0.06, 0)), wallD);
    for (const s of [-1, 1]){ for (let t = -l + 0.9; t < l; t += 1.8) S(T(B(0.12, p.h - 0.7, 0.08, t, p.h / 2 + 0.1, s * (w + 0.02))), wallD, flat); if (R() < 0.6) S(T(B(1 + R(), 0.5, 0.05, (R() - 0.5) * l, 1.6, s * (w + 0.05))), K.M(L.pal.stripe), flat); } if (R() < 0.5) rubble(S, m.rock, R, (al ? 1 : 0) * l * 0.8, (al ? 0 : 1) * l * 0.8, 0.9, 4);
  },
  bunker(p, L){
    const { m, K } = L, R = rng(p.s), { hx, hz, h } = p, wall = K.M(L.pal.wall), wallD = K.M(L.pal.wallD); L.body(block(hx, h, hz, { r: 0.2, batter: 0.07, lip: 0.06 }), wall, p.x, 0, p.z); const S = L.S;
    S(block(hx + 0.12, 0.6, hz + 0.12, { r: 0.12 }), wallD); S(B(hx * 2 + 0.3, 0.34, hz * 2 + 0.3, 0, h + 0.13, 0), wallD); for (const a of [-1, 1]) for (const b of [-1, 1]) S(B(0.4, h, 0.4, a * (hx - 0.04), h / 2, b * (hz - 0.04)), wallD);
    for (const f of ['n', 's', 'e', 'w']){ const a = DOOR[f], half = f === 'n' || f === 's' ? hx : hz, o = (half === hx ? hz : hx) + 0.02, T = g => g.translate(0, 0, o).rotateY(a);
      if (f === p.door){ S(T(B(1.7, 2.5, 0.12, 0, 1.25, 0)), m.dark, flat); S(T(B(1.4, 2.2, 0.16, 0, 1.12, 0)), m.metal, flat); for (const s of [-1, 1]) S(T(B(0.2, 2.8, 0.24, s * 0.95, 1.4, 0)), m.metalD); S(T(B(2.1, 0.22, 0.4, 0, 2.86, 0)), m.metalD); if (p.lit) S(T(B(0.9, 0.16, 0.16, 0, 2.62, 0.16)), m.lamp, flat); if (p.hatch){ S(T(B(1.8, 1, 0.2, 2.6, 1.7, 0)), m.dark, flat); S(T(B(2.2, 0.12, 0.6, 2.6, 1.16, 0.2)), m.metal); S(T(B(1.5, 0.12, 0.14, 2.6, 2.3, 0.1)), m.lamp, flat); } }
      else for (let t = -half + 1.6; t < half - 1; t += 2.6){ S(T(B(1.1, 0.5, 0.08, t, h * 0.66, 0)), p.lit && R() < 0.6 ? m.lamp : m.dark, flat); S(T(B(1.4, 0.1, 0.2, t, h * 0.66 + 0.32, 0)), wallD, flat); } }
    if (p.top){ const [x, z, a, b, k] = p.top; S(block(a, k, b, { r: 0.16 }).translate(x, h, z), wallD); S(B(a * 1.4, 0.3, 0.06, x, h + k * 0.6, z + b + 0.02), m.lamp, flat); } if (p.chimney) S(turned([[0.7, 0], [0.6, 4], [0.75, 4.1], [0.75, 4.6], [0, 4.6]], 10).translate(-hx * 0.5, h, -hz * 0.5), m.metalD);
    S(B(1.1, 0.5, 0.9, -hx * 0.4, h + 0.5, hz * 0.3), m.metal);
  },
  vat(p, L){ const { m } = L, { r, h } = p; L.body(turned([[r, 0], [r, h * 0.86], [r * 0.8, h], [0, h]], 18), m.metal, p.x, 0, p.z); const S = L.S; for (const y of [0.3, h * 0.45, h * 0.84]) S(C(r * 1.03, r * 1.03, 0.16, 0, y, 0, 18), m.metalD, flat); for (const a of [-0.16, 0.16]) S(B(0.06, h, 0.06, 0, h / 2, r + 0.1).rotateY(a), m.metalD, thin); for (let y = 0.4; y < h; y += 0.5) S(B(r * 0.32, 0.05, 0.05, 0, y, r + 0.12), m.metalD, thin); S(C(0.4, 0.4, 0.4, 0, h + 0.1, 0, 10), m.metalD); },
  pipe(p, L){ const { m } = L, R = rng(p.s), T = g => p.al ? g.rotateY(PI / 2) : g, y = p.r + 0.36; L.body(T(new THREE.CylinderGeometry(p.r, p.r, p.len, 14).rotateX(PI / 2).translate(0, y, 0)), m.metal, p.x, 0, p.z); const S = L.S; for (let z = -p.len / 2 + 0.2; z <= p.len / 2; z += 4.2){ S(T(new THREE.CylinderGeometry(p.r + 0.14, p.r + 0.14, 0.34, 14).rotateX(PI / 2).translate(0, y, z)), m.metalD); S(T(B(p.r * 2.1, 0.6, 0.6, 0, 0.3, z + 1.4)), m.stoneD); if (R() < 0.3) S(T(new THREE.TorusGeometry(0.46, 0.07, 5, 12).rotateX(PI / 2).translate(0, y + p.r + 0.44, z)), m.red, thin); } },
  lampmast(p, L){ const { m } = L, h = p.h; L.body(turned([[0.34, 0.9], [0.22, h * 0.5], [0.16, h]], 8), m.metalD, p.x, 0, p.z); const S = L.S; S(block(1.05, 1, 1.05, { r: 0.12 }), L.K.M(L.pal.wallD)); S(B(2.2, 0.12, 0.3, 0, h, 0), m.metalD, thin); for (const s of [-1, 1]) lamp(S, m, s * 0.9, h - 0.14, 0, 0.7); },
  grave(p, L){ const { m, K } = L, R = rng(p.s); for (let i = 0; i < p.n; i++){ const x = p.x + (i - (p.n - 1) / 2) * p.dx, k = (R() - 0.5) * 0.12; L.body(block(0.34, 0.92 + R() * 0.14, 0.13, { r: 0.08, batter: 0.02, lip: 0 }).rotateX((R() - 0.5) * 0.1).rotateZ(k), m.stone, x, 0, p.z); L.S(B(0.34, 0.09, 0.02, 0, 0.7, 0.14), m.dark, flat); L.S(B(0.24, 0.07, 0.02, 0, 0.54, 0.14), m.dark, flat); if (R() < 0.18) L.S(C(0.09, 0.12, 0.2, 0.4, 0.1, 0.2, 7), K.M(L.pal.fire), flat); } },
  shelter(p, L){
    const { m, K } = L, R = rng(p.s), { hx, hz } = p, two = THREE.DoubleSide, cl = m.cloth[p.s % 4]; L.body(bar([-hx, 0, -hz], [-hx, 2.6, -hz], 0.12), m.woodD, p.x, 0, p.z, thin); const S = L.S; for (const [a, b, h] of [[1, -1, 2.6], [-1, 1, 2.1], [1, 1, 2.1]]) S(bar([a * hx, 0, b * hz], [a * hx, h, b * hz], 0.12), m.woodD, thin);
    const g = new THREE.PlaneGeometry(hx * 2 + 0.7, hz * 2 + 0.8, 8, 6).rotateX(-PI / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++){ const x = q.getX(i) / (hx + 0.35), z = q.getZ(i) / (hz + 0.4); q.setY(i, 2.42 - z * 0.26 - 0.34 * (1 - x * x) * (1 - z * z) + (Math.abs(x) > 0.98 || Math.abs(z) > 0.98 ? -0.16 : 0)); } g.computeVertexNormals(); S(g, cl, { high: true });
    S(new THREE.PlaneGeometry(hx * 1.9, 1.9, 5, 1).translate(0, 1.4, -hz), m.cloth[(p.s + 1) % 4], thin); S(B(hx * 1.4, 0.3, 0.9, 0, 0.2, -hz * 0.5), m.wood); S(B(hx * 1.36, 0.16, 0.84, 0, 0.42, -hz * 0.5), m.cloth[(p.s + 2) % 4], flat); for (let i = 0; i < 3; i++){ const s = 0.22 + R() * 0.14; S(block(s, s * 1.4, s, { r: 0.06 }).translate((R() - 0.5) * hx * 1.4, 0, hz * 0.5 + (R() - 0.5) * 0.6), [m.wood, m.canvas || m.cloth[3], m.metal][i], flat); }
    S(new THREE.CylinderGeometry(0.1, 0.13, 0.24, 6).translate(hx * 0.6, 1.82, 0), K.G(L.pal.fire), flat); S(bar([hx * 0.6, 1.9, 0], [hx * 0.6, 2.4, 0], 0.02), m.dark, flat);
  },
  pod(p, L){
    const { m, K } = L, { hx, hz } = p, al = hx > hz, l = al ? hx : hz, w = al ? hz : hx, T = g => al ? g.rotateY(PI / 2) : g; L.body(T(block(w - 0.1, 3.7, l - 0.1, { r: 0.4, batter: 0.05, lip: 0.06 }).translate(0, 0.35, 0)), m.impD, p.x, 0, p.z); const S = L.S; for (const s of [-1, 1]) S(T(B(0.5, 0.4, l * 1.9, s * w * 0.66, 0.2, 0)), m.metalD);
    for (let z = -l + 0.6; z < l; z += 1.7) S(T(B(w * 2 + 0.06, 0.2, 0.24, 0, 3.96, z)), m.metalD); for (const s of [-1, 1]) for (let z = -l + 1.4; z < l - 0.6; z += 1.7){ S(T(B(0.06, 0.4, 0.8, s * (w - 0.02), 2.7, z)), m.dark, flat); S(T(B(0.1, 0.05, 0.9, s * w, 2.7, z)), m.metal, flat); }
    S(T(B(w * 1.3, 2.7, 0.14, 0, 1.75, l - 0.04)), m.metal, flat); S(T(B(w * 1.3, 0.22, 0.2, 0, 3.3, l - 0.02)), K.M(L.pal.stripe), flat); S(T(B(0.5, 0.12, 0.16, 0, 3.62, l)), p.k % 2 ? m.red : m.lamp, flat); S(T(new THREE.TorusGeometry(0.5, 0.1, 5, 10).translate(0, 4.25, 0)), m.metalD, thin);
  },
  gantry(p, L){
    const { m } = L, h = p.h, T = g => g.rotateY(p.turn || 0); L.body(block(2.15, 1.4, 2.15, { r: 0.2 }), L.K.M(L.pal.wallD), p.x, 0, p.z); const S = L.S; for (const a of [-1, 1]) for (const b of [-1, 1]) S(bar([a, 1.2, b], [a * 0.8, h, b * 0.8], 0.22), m.metal, thin); for (let y = 2; y < h - 2; y += 2.6) for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) S(bar([a * 0.95, y, b * 0.95], [c * 0.9, y + 2.4, d * 0.9], 0.1), m.metalD, thin);
    S(T(B(1.8, 1.8, 2.4, 0, h + 0.4, 0)), m.impM); S(T(B(1.6, 0.5, 0.08, 0, h + 0.7, 1.2)), m.lamp, flat); for (const s of [-1, 1]) S(T(bar([s * 0.5, h + 1.2, -5], [s * 0.3, h + 1.6, 17], 0.2)), m.metal, thin); for (let z = -4; z < 17; z += 2) S(T(bar([-0.5, h + 1.3, z], [0.5, h + 1.4, z + 2], 0.09)), m.metalD, thin); S(T(B(1.6, 1.4, 1.6, 0, h + 0.6, -5)), m.metalD); S(T(bar([0, h + 1.5, 15], [0, h - 9, 15], 0.07)), m.dark, thin); S(T(B(0.6, 0.6, 0.6, 0, h - 9, 15)), m.red); S(B(0.24, 0.24, 0.24, 0, h + 2, 0), m.beacon, flat);
  },
  cells(p, L){
    const { m, K } = L, { hx, hz, h } = p, R = rng(p.s), wall = K.M(L.pal.wallD); L.body(block(hx - 0.3, h, hz - 0.3, { r: 0.2, batter: 0.01 }), wall, p.x, 0, p.z); const S = L.S, n = Math.floor(h / 3.4);
    for (let i = 0; i < n; i++){ const y = i * 3.4 + 0.3; S(B(hx * 2, 0.2, hz * 2, 0, y - 0.1, 0), m.metalD); for (let f = 0; f < 4; f++) for (let t = -1; t <= 1; t++){ const T = g => g.translate(0, 0, hz - 0.28).rotateY(f * PI / 2); S(T(B(1.7, 2.3, 0.06, t * 3, y + 1.3, 0)), m.dark, flat); S(T(B(0.12, 2.6, 0.2, t * 3 - 1, y + 1.4, 0)), m.metal, flat); if (R() < 0.75) S(T(B(0.9, 2.2, 0.08).rotateY(-1.1 - R() * 0.5).translate(t * 3 + 1.1, y + 1.25, 0.2)), m.metal, thin); } }   // every door open, and left that way
    S(B(hx * 2 + 0.2, 0.4, hz * 2 + 0.2, 0, h + 0.1, 0), m.metalD); for (const a of [-1, 1]) for (const b of [-1, 1]) S(B(0.4, h, 0.4, a * (hx - 0.2), h / 2, b * (hz - 0.2)), m.metalD);
  },
  heap(p, L){
    const { m, K } = L, R = rng(p.s), two = [K.M(L.pal.parcel), K.M(L.pal.parcelD), m.cloth[3]]; L.body(turned([[p.r * 0.92, 0], [p.r * 0.7, 0.7], [p.r * 0.4, 1.4], [0, 1.6]], 11), two[1], p.x, 0, p.z); const S = L.S;
    for (let i = 0; i < p.r * 15; i++){ const a = R() * 6.28, q = Math.sqrt(R()), d = q * p.r * 0.95, s = 0.16 + R() * 0.17; S(B(s * 2.3, s * 1.3, s * 1.7).rotateX((R() - 0.5) * 0.7).rotateY(R() * 3).translate(Math.sin(a) * d, 1.6 * (1 - q) + 0.12 + (q < 0.9 ? 0.14 : 0), Math.cos(a) * d), two[i % 5 === 0 ? 2 : i % 2], flat); }
  },
  tank(p, L){ const { m } = L, { r, y, h } = p; L.body(turned([[0, y], [r * 0.9, y], [r, y + 0.3], [r, y + h - 0.5], [r * 0.6, y + h], [0, y + h]], 16), m.metal, p.x, 0, p.z); const S = L.S; for (const a of [-1, 1]) for (const b of [-1, 1]) S(bar([a * r * 0.75, 0, b * r * 0.75], [a * r * 0.68, y + 0.2, b * r * 0.68], 0.3), m.metalD, thin); for (const k of [0.3, 0.7]) S(C(r * 1.03, r * 1.03, 0.14, 0, y + h * k, 0, 16), m.metalD, flat); S(C(0.2, 0.2, y, 0, y / 2, 0, 8), m.metalD, thin); },
  slab(p, L){
    const { m, K } = L, R = rng(p.s), { hx, hz, h } = p, al = hx > hz, l = al ? hx : hz, w = al ? hz : hx, T = g => al ? g : g.rotateY(PI / 2), wall = K.M(L.pal.wall), wallD = K.M(L.pal.wallD); L.body(T(block(l, h, w, { r: p.fell ? 0.3 : 0.1, batter: 0.04, lip: 0.04 }).rotateZ(p.fell ? (R() - 0.5) * 0.14 : 0)), wall, p.x, 0, p.z); const S = L.S;
    if (p.fell){ S(T(B(l * 1.5, 0.3, w * 2.1, 0, h * 0.7, 0)), wallD); if (h > 2.4) S(T(B(1, 1.9, 0.08, l * 0.3, h * 0.45, w + 0.02)), m.dark, flat); for (let i = 0; i < 4; i++) S(T(bar([-l + i * 0.4, h * 0.6, 0], [-l - 0.8 + i * 0.3, h * 0.6 + R() * 1.4, (R() - 0.5)], 0.05)), m.metalD, thin); rubble(S, m.rock, R, 0, 0, l * 1.2, 6, 0, 1.4); return; }
    S(T(B(l * 2 + 0.2, 0.3, w * 2 + 0.24, 0, h - 0.05, 0)), wallD); S(T(B(l * 2 + 0.1, 0.5, w * 2 + 0.2, 0, 0.25, 0)), wallD); for (let t = -l + 0.4; t <= l; t += 3.4) S(T(B(0.5, h, w * 2 + 0.34, t, h / 2, 0)), wallD); if (p.stripe) for (const s of [-1, 1]) S(T(B(l * 2, 0.7, 0.06, 0, h * 0.72, s * (w + 0.04))), K.M(L.pal.stripe), flat);
  },
  rock(p, L){ const { m } = L, R = rng(p.s); L.body(new THREE.DodecahedronGeometry(p.r, 1).scale(1, 0.95, 1).rotateY(R() * 6).rotateX(R() * 0.4).translate(0, p.r * 0.36, 0), m.rock, p.x, 0, p.z); if (p.r > 1.6) rubble(L.S, m.rockD, R, 0, 0, p.r * 1.3, 4, 0, 1.4); },
  wheel(p, L){ const { m } = L, y = p.r + 0.6; L.body(new THREE.TorusGeometry(p.r - 0.3, 0.34, 7, 26).rotateY(PI / 2).translate(0, y, 0), m.metal, p.x, 0, p.z); const S = L.S; for (let i = 0; i < 8; i++) S(B(0.2, p.r * 1.9, 0.26).rotateX(i * PI / 8).translate(0, y, 0), m.metalD, thin); S(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 12).rotateZ(PI / 2).translate(0, y, 0), m.metalD); for (const s of [-1, 1]) S(B(0.4, y, 1.6, s * 0.95, y / 2, 0), L.K.M(L.pal.wallD)); },
  rail(p, L){ const { m } = L, al = p.hx > p.hz, l = al ? p.hx : p.hz; L.body(al ? B(l * 2, 0.08, 0.08, 0, 1.05, 0) : B(0.08, 0.08, l * 2, 0, 1.05, 0), m.metal, p.x, 0, p.z, thin); for (let t = -l; t <= l + 0.1; t += 1.8) L.S(B(0.08, 1.1, 0.08, al ? t : 0, 0.55, al ? 0 : t), m.metalD, thin); },
};
