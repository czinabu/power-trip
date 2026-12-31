// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* JAKKU'S LOOK: how each kind in zones/jakku-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose tools it uses).
   Pictures over the same collision: keep to a piece's own bounds. The wrecks, the sand and the storm are zones/jakku-sets.js. */

import * as THREE from 'three';
import { B, C, block } from './zone-look.js';
import { butte, pennon, rng, turned } from '../shapes.js';
import { bar } from '../craft/kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const turn = (p) => g => p.al ? g : g.rotateY(PI / 2), hide = (L, i) => L.K.M([L.pal.skin, L.pal.skinD, L.pal.skin2, L.pal.hull, L.pal.skin][i % 5]);

export const JAKKU_LOOKS = {
  /* a plate off one of them, frames still on its back, standing where it came down */
  hullfin(p, L){
    const R = rng(p.s), { m } = L, T = g => g.rotateZ(p.lean || 0).rotateY(p.yaw), M = hide(L, p.tone), w = p.w, h = p.h, s = new THREE.Shape(); s.moveTo(-w, -3); s.lineTo(w, -3); s.lineTo(w * (0.8 + R() * 0.2), h * 0.6); s.lineTo(w * (0.3 + R() * 0.3), h * (0.84 + R() * 0.16)); s.lineTo(-w * 0.1, h * 0.8); s.lineTo(-w * (0.4 + R() * 0.2), h * (0.7 + R() * 0.3)); s.lineTo(-w * (0.86 + R() * 0.14), h * 0.42); s.closePath();
    L.body(T(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15)), M, p.x, 0, p.z); const S = L.S; for (let x = -w * 0.8; x < w * 0.85; x += 2.1) S(T(bar([x, -1, -0.36], [x * 0.82, h * (0.6 + R() * 0.12), -0.36], 0.24, 0.34)), m.rust || L.K.M(L.pal.rust)); for (let y = 2; y < h * 0.55; y += 2.8){ S(T(B(w * 1.7, 0.2, 0.2, 0, y, -0.3)), L.K.M(L.pal.rust), flat); S(T(B(w * 1.72, 0.07, 0.05, 0, y + 1.2, 0.17)), m.dark, flat); }
    if (p.tone % 2) S(T(B(w * 1.5, h * 0.16, 0.05, 0, h * 0.3, 0.17)), L.K.M(L.pal.mark), flat); if (p.tone % 3 === 1) for (let i = 0; i < 3; i++) S(T(C(0.4, 0.4, 0.06, 0, 0, 0, 12).rotateX(PI / 2).translate((i - 1) * 1.5, h * 0.5, 0.18)), m.dark, flat);
  },
  /* A HOUSE ON RUNNERS: four people pick it up by the handles when their feet get warm */
  sledhouse(p, L){
    const R = rng(p.s), { m } = L, { hx, hz, h } = p, wall = hide(L, p.tone), cl = m.cloth[p.tone % 4], cl2 = m.cloth[(p.tone + 1 + (R() * 2 | 0)) % 4]; L.body(B(hx * 2 - 0.3, h - 0.9, 0.12, 0, h / 2 + 0.1, -hz + 0.14), wall, p.x, 0, p.z); const S = L.S;
    S(B(hx * 2, 0.16, hz * 2, 0, 0.36, 0), m.wood); for (const s of [-1, 1]){ S(bar([-hx - 0.8, 0.5, s * (hz - 0.2)], [hx + 0.8, 0.5, s * (hz - 0.2)], 0.14), m.woodD, thin); S(B(hx * 2 + 0.3, 0.2, 0.2, 0, 0.12, s * (hz - 0.4)), m.metalD); for (const q of [-1, 1]) S(C(0.07, 0.08, h - 0.3, s * (hx - 0.1), h / 2 + 0.3, q * (hz - 0.1), 6), m.woodD); S(B(0.1, h - 1.2, hz * 2 - 0.3, s * (hx - 0.1), h / 2 + 0.05, 0), s > 0 === R() < 0.5 ? cl2 : wall, thin); }
    const roof = new THREE.PlaneGeometry(hx * 2 + 0.9, hz * 2 + 1.6, 6, 4).rotateX(-PI / 2), a = roof.attributes.position; for (let i = 0; i < a.count; i++){ const x = a.getX(i) / hx, z = a.getZ(i) / hz; a.setY(i, h - 0.24 * (1 - x * x) * (1 - z * z * 0.4) - (z > 1 ? (z - 1) * 0.7 : 0)); } roof.computeVertexNormals(); S(roof, cl);
    for (const s of [-1, 1]) S(bar([s * hx, h, hz], [s * hx * 1.04, h - 0.5, hz + 0.8], 0.05), m.woodD, thin); const dx = (R() - 0.5) * hx; for (const s of [-1, 1]) if (Math.abs(s * hx * 0.6 - dx) > 0.7) S(B(hx * 0.62, h * 0.42, 0.08, s * hx * 0.62, 0.44 + h * 0.21, hz - 0.12), wall); S(B(1, h - 0.8, 0.05, dx, h / 2 + 0.1, hz - 0.3), cl2, flat); S(new THREE.OctahedronGeometry(0.15).scale(1, 1.4, 1).translate(dx + 0.8, h - 0.6, hz + 0.14), m.camp, flat);
    if (R() < 0.6) S(turned([[0.36, 0], [0.42, 0.2], [0.34, 0.62], [0.2, 0.7]], 10).translate(-hx * 0.55, h - 0.1, -hz * 0.4), m.metal); if (R() < 0.5){ S(C(0.03, 0.03, 1.8, hx * 0.6, h + 0.7, -hz * 0.6, 5), m.metalD, thin); S(pennon(0.34, 1, 0.3).rotateY(PI / 2).translate(hx * 0.6, h + 1.4, -hz * 0.6), cl2, thin); } for (let i = 0; i < 3; i++) if (R() < 0.6) S(B(0.5, 0.4 + R() * 0.3, 0.5, -hx * 0.7 + i * 0.7, 0.62, hz - 0.5), i & 1 ? m.wood : m.imp);
  },
  /* the hermits' cells: mud and hull plate, one door, one small window that looks at nothing */
  beehive(p, L){
    const { m } = L, r = p.r, T = g => g.rotateY(p.yaw || 0), H = r * 1.5; L.body(turned([[r, -0.4], [r * 0.99, H * 0.2], [r * 0.9, H * 0.46], [r * 0.68, H * 0.74], [r * 0.36, H * 0.94], [r * 0.12, H], [0, H]], 18), m.clay[p.s % 3], p.x, 0, p.z); const S = L.S; for (const q of [0.24, 0.5, 0.74]) S(new THREE.TorusGeometry(r * (1.005 - q * q * 0.52), 0.07, 5, 22).rotateX(PI / 2).translate(0, H * q, 0), m.clay[(p.s + 1) % 3], flat);
    S(T(B(1.5, 2.2, 0.9, 0, 1, r * 0.92)), m.clay[(p.s + 2) % 3]); S(T(B(0.96, 1.8, 0.1, 0, 0.9, r * 0.92 + 0.44)), m.dark, flat); S(T(B(1.9, 0.18, 0.4, 0, 2.18, r * 0.92 + 0.4)), m.woodD); S(T(C(0.24, 0.24, 0.12, 0, 0, 0, 10).rotateX(PI / 2).translate(r * 0.62, H * 0.5, r * 0.68)), m.camp, flat); S(C(0.16, 0.2, 0.5, 0, H + 0.1, 0, 7), m.metalD);
  },
  pilgrimstone(p, L){ const R = rng(p.s), { m } = L; let y = 0, r = 0.72; L.body(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.6, 1).translate(0, 0.3, 0), m.rock, p.x, 0, p.z); while (y < p.h - 0.3){ r *= 0.86; y += r * 0.82; L.S(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.62, 1).rotateY(R() * 6).translate((R() - 0.5) * 0.14, y, (R() - 0.5) * 0.14), R() < 0.4 ? m.rockD : m.rock); } L.S(pennon(0.24, 0.9, 0.3).translate(0, y + 0.1, 0), m.cloth[p.s % 4], thin); },
  /* what nobody will buy */
  chairpile(p, L){ const R = rng(p.s), { m } = L, chair = (x, y, z) => { const a = R() * 6, b = (R() - 0.5) * 1.8, c = (R() - 0.5) * 1.2, T = g => g.rotateX(b).rotateZ(c).rotateY(a).translate(x, y, z); L.S(T(B(0.52, 0.12, 0.52, 0, 0, 0)), m.metal); L.S(T(B(0.52, 0.7, 0.1, 0, 0.36, -0.24)), R() < 0.4 ? m.red : m.imp); L.S(T(C(0.06, 0.06, 0.5, 0, -0.28, 0, 6)), m.metalD, flat); }; L.body(B(2.6, 0.5, 1.8, 0, 0.25, 0), m.metalD, p.x, 0, p.z); for (let i = 0; i < 16; i++){ const u = i / 16; chair((R() - 0.5) * 2.6 * (1 - u * 0.6), 0.5 + u * 1.1, (R() - 0.5) * 1.8 * (1 - u * 0.6)); } },
  /* where the day's finds are scrubbed before they are weighed */
  washbench(p, L){ const R = rng(p.s), T = turn(p), { m } = L; L.body(T(B(4.2, 0.14, 1.2, 0, 0.86, 0)), m.metal, p.x, 0, p.z); const S = (g, q, o) => L.S(T(g), q, o); for (const x of [-1.9, 1.9]) for (const z of [-0.5, 0.5]) S(bar([x, 0, z], [x * 0.96, 0.86, z], 0.12), m.woodD); for (let i = 0; i < 9; i++){ const x = -1.8 + i * 0.44, h = 0.1 + R() * 0.24; S(R() < 0.5 ? B(0.3, h, 0.4, x, 0.92 + h / 2, (R() - 0.5) * 0.5) : C(0.14, 0.16, h, x, 0.92 + h / 2, (R() - 0.5) * 0.5, 8), [m.gold, m.metalD, m.red, m.imp, m.goldD][R() * 5 | 0]); } S(turned([[0.5, 0], [0.56, 0.4], [0.5, 0.4], [0.44, 0.1]], 12).translate(-1.2, 0, 0.1), m.metalD); if (p.roof){ for (const x of [-2.1, 2.1]) S(C(0.05, 0.06, 2.5, x, 1.25, -0.6, 5), m.woodD, thin); S(B(4.7, 0.05, 2).rotateX(0.2).translate(0, 2.4, 0.1), m.cloth[p.s % 4]); } },
  /* a mast with an arm, and a line down to whatever it is dragging out */
  winchpost(p, L){ const { m } = L, h = p.h, T = g => g.rotateY(p.yaw || 0); L.body(C(0.18, 0.3, h, 0, h / 2, 0, 8), m.metalD, p.x, 0, p.z); const S = L.S; S(T(bar([0, h - 0.4, -1], [0, h + 1, 4.6], 0.24, 0.3)), m.gold); S(T(bar([0, h * 0.6, 0], [0, h + 0.4, 2.6], 0.12)), m.metalD); S(T(C(0.03, 0.03, h - 0.4, 0, h / 2 + 0.6, 4.4, 5)), m.dark, thin); S(T(B(0.5, 0.4, 0.5, 0, 0.6, 4.4)), m.metalD); S(C(0.42, 0.42, 0.7, 0, 0, 0, 10).rotateZ(PI / 2).translate(0, 1, 0), m.red); for (let i = 0; i < 3; i++) S(bar([Math.sin(i * 2.1) * 0.46, 0, Math.cos(i * 2.1) * 0.46], [0, 1.5, 0], 0.12), m.metalD); },
  /* THE DOOR IN THE ROCK, which somebody else put there */
  blackdoor(p, L){
    const { m, K } = L, rock = K.M(L.pal.rock), black = m.dark; L.body(butte(17, 26, 41, { slim: 0.5, seg: 14, flat: 1, skirt: 0.1 }).scale(1.1, 1, 0.52).translate(0, -0.4, -7), rock, p.x, 0, p.z); const S = L.S; for (const s of [-1, 1]) S(butte(7, 19, 60 + s, { slim: 0.4, seg: 10, flat: 1, skirt: 0.12 }).scale(1, 1, 0.66).translate(s * 14, -0.4, 2.6), s > 0 ? rock : K.M(L.pal.rockD));
    S(B(15, 15, 6, 0, 7.5, -1.4), rock); S(B(10, 13, 0.7, 0, 6.5, 1.5), black); for (let i = 0; i < 5; i++) S(B(9.4 - i * 1.5, 12.4 - i * 1.3, 0.2, 0, 6.2 - i * 0.65, 1.86 + (4 - i) * -0.04), i % 2 ? black : m.metalD, flat); for (const s of [-1, 1]) S(bar([s * 5.4, -0.2, 2.2], [s * 4.4, 14, 1.7], 1, 1.4), black); S(bar([-5, 13.8, 1.7], [5, 13.8, 1.7], 1.2, 1.4), black); S(B(11, 0.24, 2.6, 0, 0.04, 3), black, flat);
  },
};
