// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GARRISON'S LOOK: how each kind in zones/kesh-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose tools it uses).
   Everything the clones have here is the old war's, white gone to bone and red gone to rust. The colours are the zone's (data/worlds-kesh.js) */

import * as THREE from 'three';
import { B, C, block, rubble } from './zone-look.js';
import { archPanel, turned, pennon, rng } from '../shapes.js';
import { loft, bar } from '../craft/kit.js';
import { FEET } from './kesh-kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
// the ridge tent: two leaning sheets, a back, and flaps tied open at the front (+z)
const tri = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); };
const FRONT = [[-1.5, 0], [0, 2.1], [1.5, 0], [0.62, 0], [0.05, 1.5], [-0.62, 0]], BACK = [[-1.5, 0], [0, 2.1], [1.5, 0]];
const lean = (s, l) => new THREE.BoxGeometry(2.58, 0.05, l).rotateZ(-s * Math.atan2(2.1, 1.5)).translate(s * 0.75, 1.05, 0);

export const KESH_LOOKS = {
  ridgetent(p, L){
    const { m, K } = L, c = K.M([L.pal.canvas, L.pal.canvasD, L.pal.canvas][p.s % 3], THREE.DoubleSide), T = g => g.rotateY(p.yaw);
    L.body(T(lean(1, 3.9)), c, p.x, 0, p.z); const S = L.S; S(T(lean(-1, 3.9)), c, thin); S(T(tri(BACK).translate(0, 0, -1.95)), c, thin); S(T(tri(FRONT).translate(0, 0, 1.9)), c, thin);
    S(T(C(0.04, 0.04, 4.5, 0, 0, 0, 5).rotateX(PI / 2).translate(0, 2.13, 0)), m.woodD, flat); for (const s of [-1, 1]) S(T(B(0.9, 0.14, 2.6, s * 0.6, 0.1, -0.2)), m.cloth[1], flat);
    if (p.s % 4 === 0) S(T(C(0.1, 0.12, 0.26, 0.95, 0.16, 2.3, 7)), m.camp, flat); if (p.s % 3 === 0) S(T(B(0.7, 0.42, 0.5, -1.2, 0.21, 2.5)), m.imp);
  },
  campfire(p, L){
    const { m } = L, R = rng(p.s); L.body(C(0.5, 0.62, 0.16, 0, 0.05, 0, 9), m.dark, p.x, 0, p.z); const S = L.S; for (let i = 0; i < 9; i++){ const a = i / 9 * PI * 2; S(new THREE.DodecahedronGeometry(0.17 + R() * 0.07, 0).translate(Math.cos(a) * 0.7, 0.09, Math.sin(a) * 0.7), m.rockD); }
    for (const a of [0.3, 1.4, 2.5]) S(C(0.07, 0.09, 1.05, 0, 0, 0, 6).rotateX(PI / 2 - 0.25).rotateY(a).translate(0, 0.2, 0), m.woodD);
    if (p.sit) for (let i = 0; i < p.sit; i++){ const a = (p.a || 0) + i / p.sit * PI * 2; S((i & 1 ? B(1.3, 0.5, 0.6) : C(0.24, 0.26, 1.8, 0, 0, 0, 8).rotateZ(PI / 2)).rotateY(a).translate(Math.sin(a) * 2.7, 0.2, Math.cos(a) * 2.7), i & 1 ? m.imp : m.wood); }
  },
  barrack(p, L){
    const { m } = L, al = p.hx > p.hz, w = al ? p.hz : p.hx, l = al ? p.hx : p.hz, T = g => al ? g.rotateY(PI / 2) : g, R = rng(p.s);
    L.body(T(new THREE.CylinderGeometry(w, w, l * 2 - 0.4, 16, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).scale(1, (p.h - 0.9) / w, 1).translate(0, 0.9, 0)), m.imp, p.x, 0, p.z); const S = L.S;
    S(T(B(w * 2, 1, l * 2, 0, 0.5, 0)), m.impD); for (let i = 0; i <= 4; i++) S(T(new THREE.TorusGeometry(w + 0.05, 0.13, 5, 14, PI).scale(1, (p.h - 0.9) / w, 1).translate(0, 0.9, -l + 0.3 + i * (l * 2 - 0.6) / 4)), i % 2 ? m.impM : m.red);
    for (const s of [-1, 1]){ S(T(B(1.5, 2.3, 0.14, 0, 1.15, s * (l - 0.14))), s > 0 ? m.dark : m.impD, flat); S(T(B(1.8, 0.2, 0.3, 0, 2.42, s * (l - 0.05))), m.impD); S(T(C(0.24, 0.24, 0.1, 0, 0, 0, 8).rotateX(PI / 2).translate(0, p.h * 0.76, s * (l - 0.14))), s > 0 && R() < 0.7 ? m.camp : m.dark, flat); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S(T(B(0.1, 0.34, 0.8, s * (w + 0.01), 0.62, -l * 0.6 + i * l * 0.6)), R() < 0.5 ? m.camp : m.dark, flat);
    S(T(C(0.18, 0.18, 1, w * 0.4, p.h + 0.1, -l * 0.5, 7)), m.metalD); rubble(S, m.rockD, R, 0, 0, Math.max(w, l) + 0.8, 4);
  },
  command(p, L){
    const { m } = L; L.body(block(8, 6.4, 5, { r: 0.8, batter: 0.35, lip: 0.2 }), m.imp, p.x, 0, p.z); let S = L.S;
    L.sides(8, 5, (i, F, half) => { F(B(half * 2 - 1.6, 0.5, 0.2), m.red, 0, 4.9, -0.2); for (let t = -half + 1.6; t < half - 1; t += 2.4) F(B(1.3, 0.5, 0.12), (t * 7 + i) % 3 > 1 ? m.camp : m.dark, t, 3.7, -0.14); F(B(half * 2, 0.9, 0.3), m.impD, 0, 0.45, 0.02); });
    S(B(3, 3, 0.4, 2, 1.5, 4.95), m.impD); S(B(2.3, 2.7, 0.5, 2, 1.35, 4.98), m.dark, flat); for (const s of [-1, 1]) S(B(0.24, 0.24, 0.3, 2 + s * 1.7, 3.1, 5.1), m.camp, flat);
    L.body(block(4, 3, 4, { r: 0.5, batter: 0.3, lip: 0.15 }), m.impM, p.x - 3.4, 6.4, p.z); S = L.S; for (let i = 0; i < 4; i++) S(B(6.2, 0.9, 0.14, 0, 1.7, 3.86).rotateY(i * PI / 2), m.dark, flat); S(B(8.3, 0.3, 8.3, 0, 3.05, 0), m.impD);
    S(turned([[0.7, 3], [0.6, 4], [0.24, 4.4], [0.2, 9], [0.5, 9.3], [0.5, 9.8], [0.16, 10], [0.1, 15.6]], 8), m.metalD); for (const [y, r] of [[6.4, 1.5], [8, 1.1]]) S(new THREE.TorusGeometry(r, 0.1, 5, 14).rotateX(PI / 2).translate(0, y, 0), m.metal, flat);
    for (const a of [0.6, 2.7, 4.8]) S(bar([0, 11, 0], [Math.cos(a) * 3.6, 3, Math.sin(a) * 3.6], 0.06), m.metalD, flat); S(B(3.2, 0.12, 0.12, 0, 13, 0), m.metalD, flat);
  },
  watch(p, L){
    const { m } = L, h = p.h; L.body(B(3.9, 0.3, 3.9, 0, h + 0.15, 0), m.impD, p.x, 0, p.z); const S = L.S;
    for (const a of [-1, 1]) for (const b of [-1, 1]){ S(bar([a * 1.5, 0, b * 1.5], [a * 1.4, h + 2.6, b * 1.4], 0.24), m.metalD, thin); S(C(0.4, 0.5, 0.3, a * 1.5, 0.15, b * 1.5, 7), m.rockD); }
    for (let i = 0; i < 4; i++){ const T = g => g.rotateY(i * PI / 2); S(T(bar([-1.5, 0.8, 1.5], [1.5, h * 0.72, 1.5], 0.1)), m.metalD, flat); S(T(B(3.8, 0.9, 0.12, 0, h + 0.85, 1.85)), i === 1 ? m.red : m.imp, thin); }
    S(new THREE.ConeGeometry(3.1, 1, 4, 1).rotateY(PI / 4).translate(0, h + 3.1, 0), m.cloth[0], { high: true }); S(C(0.16, 0.2, 0.4, 0, h + 2.3, 0, 7), m.camp, flat);
  },
  atte(p, L){
    const { m } = L, T = g => g.rotateY(p.yaw); L.body(T(loft([{ z: -6.2, w: 1.2, h: 0.8, y: 3.9 }, { z: -5.4, w: 1.7, h: 1.15, y: 3.9 }, { z: 4, w: 1.7, h: 1.15, y: 3.9 }, { z: 5, w: 1.5, h: 0.9, y: 3.8 }])), m.imp, p.x, 0, p.z); const S = L.S;
    for (const s of [-1, 1]){ S(T(B(0.34, 1.1, 4.2, s * 1.72, 4.1, -3)), m.impM); S(T(B(0.34, 1.1, 4.2, s * 1.72, 4.1, 2)), m.impM); S(T(B(0.12, 0.44, 8.6, s * 1.92, 4.3, -0.5)), m.red, flat); }
    S(T(B(3.5, 2.3, 0.4, 0, 3.9, -0.5)), m.dark); S(T(loft([{ z: 4.8, w: 0.9, h: 0.7, y: 3.7 }, { z: 6, w: 1.1, h: 0.75, y: 3.6 }, { z: 7.4, w: 0.55, h: 0.34, y: 3.3 }])), m.imp); for (const s of [-1, 1]) S(T(B(0.12, 0.34, 0.9, s * 0.98, 3.9, 6.3).rotateY(0)), m.dark, flat);
    for (const [x, z] of FEET){ const s = Math.sign(x); S(T(bar([s * 1.5, 3.3, z * 0.86], [x + s * 0.3, 2.3, z], 0.8)), m.impD); S(T(bar([x + s * 0.3, 2.6, z], [x, 0.4, z], 0.62)), m.imp); S(T(C(0.62, 0.86, 0.5, x, 0.25, z, 8)), m.metalD); S(T(C(0.5, 0.5, 0.5, 0, 0, 0, 9).rotateZ(PI / 2).translate(x + s * 0.32, 2.4, z)), m.red, flat); }
    S(T(C(0.9, 1.1, 0.7, 0, 5.3, -1, 10)), m.impD); S(T(B(1.1, 0.8, 1.6, 0, 5.9, -1)), m.imp); S(T(C(0.16, 0.22, 5, 0, 0, 0, 8).rotateX(PI / 2 - 0.12).translate(0, 6.2, 2)), m.metalD); S(T(C(0.3, 0.3, 0.7, 0, 0, 0, 8).rotateX(PI / 2 - 0.12).translate(0, 6.5, 4.4)), m.metal);
    rubble(S, m.rockD, rng(p.s), 0, 0, 5, 10, 0, 1.2);
  },
  larty(){},   // (zones/kesh-sets.js hangs the real gunship here)
  pen(p, L){
    const { m } = L, post = (x, z) => S(B(0.36, 3.6, 0.36, x, 1.8, z), m.metalD); L.body(B(0.5, 3.8, 0.5, 0, 1.9, 0), m.impD, p.x + p.hx, 0, p.z + p.hz, { noSolid: true }); L.end(); L.S = L.K.sheaf(); L.at = [p.x, 0, p.z]; const S = L.S;
    [[p.hx, 0, false], [-p.hx, 0, false], [0, p.hz, true], [0, -p.hz, true]].forEach(([x, z, al], i) => { const h = al ? p.hx : p.hz, n = Math.max(2, Math.round(h / 1.6)); for (let k = 0; k <= n; k++){ const t = -h + k * h * 2 / n; if (i === p.gate && Math.abs(t) < 1.9) continue; post(al ? t : x, al ? z : t); }
      for (const [a, b] of i === p.gate ? [[-h, -2], [2, h]] : [[-h, h]]) for (const y of [0.7, 1.5, 2.3, 3.1]) S(al ? B(b - a, 0.06, 0.06, (a + b) / 2, y, z) : B(0.06, 0.06, b - a, x, y, (a + b) / 2), m.hot, flat); });
  },
  dwelling(p, L){
    const { m, K } = L, R = rng(p.s), wall = K.M([L.pal.adobe, L.pal.rose, L.pal.adobeD][p.s % 3]), y0 = p.y || 0, f = p.f, a = Math.atan2(f[0], f[1]), T = g => g.rotateY(a), hz = Math.abs(f[1]) > 0.7 ? p.hz : p.hx, hx = Math.abs(f[1]) > 0.7 ? p.hx : p.hz;
    L.body(T(block(hx, p.h, hz, { r: 0.3, batter: 0.14, lip: 0.18, seg: 2 })), wall, p.x, y0, p.z, y0 ? { high: true } : undefined); const S = L.S;
    for (let t = -hx + 0.7; t < hx - 0.5; t += 1.2) S(T(C(0.09, 0.1, 0.8, 0, 0, 0, 5).rotateX(PI / 2).translate(t, p.h * 0.86, hz)), m.woodD, flat);
    const F = (g, mt, x, y) => S(T(g.translate(x, y, hz * 0.99 - 0.02)), mt, flat), lit = () => R() < 0.55 ? m.camp : m.dark;
    if (!y0) F(archPanel(1.1, 2), m.dark, hx * 0.3 * (R() < 0.5 ? 1 : -1), 0); for (let y = y0 ? 0.7 : 2.7; y < p.h - 1; y += 2) for (let t = -hx + 1; t < hx - 0.6; t += 1.7) if (R() < 0.62) F(B(0.62, 0.8, 0.1), lit(), t, y + 0.4);
    if (R() < 0.6){ const x = (R() - 0.5) * hx; for (const s of [-1, 1]) S(T(bar([x + s * 0.3, -Math.min(y0, 5), hz + 1], [x + s * 0.3, p.h + 0.8, hz + 0.1], 0.1)), m.wood, flat); for (let y = 0.4; y < p.h; y += 0.5) S(T(B(0.6, 0.06, 0.06, x, y, hz + 1 - 0.9 * y / p.h)), m.wood, flat); }
    if (R() < 0.4) S(T(turned([[0.36, 0], [0.42, 0.24], [0.22, 0.5], [0.28, 0.62]], 8).translate(hx * 0.5, p.h, 0)), m.goldD);
  },
  standard(p, L){ const { m } = L, T = g => g.rotateY(p.yaw || 0); L.body(C(0.07, 0.1, p.h, 0, p.h / 2, 0, 6), m.metalD, p.x, 0, p.z, thin); L.S(turned([[0.5, 0], [0.4, 0.25], [0.12, 0.5]], 6), m.rockD); L.S(T(pennon(1.1, 3.4, 0.3).translate(0.62, p.h - 1.9, 0)), m.cloth[p.c || 0], thin); L.S(T(B(1.4, 0.08, 0.08, 0.6, p.h - 0.12, 0)), m.metalD, flat); },
  helmets(p, L){
    const { m } = L; L.body(B(p.hx * 2, 0.12, 0.2, 0, 0.95, 0), m.wood, p.x, 0, p.z, thin); const S = L.S, n = Math.round(p.hx * 2 / 0.62), R = rng(p.s); for (const s of [-1, 1]) S(B(0.14, 0.95, 0.14, s * (p.hx - 0.2), 0.47, 0), m.woodD, thin);
    for (let i = 0; i < n; i++){ const x = -p.hx + 0.34 + i * 0.62, T = g => g.rotateY((R() - 0.5) * 0.5).translate(x, 1.0, 0); S(T(turned([[0.15, 0], [0.16, 0.12], [0.16, 0.2], [0.11, 0.3], [0, 0.34]], 9)), R() < 0.8 ? m.imp : m.impM); S(T(B(0.24, 0.05, 0.04, 0, 0.18, 0.145)), m.dark, flat); S(T(B(0.05, 0.12, 0.04, 0, 0.1, 0.15)), m.dark, flat); if (R() < 0.6) S(T(B(0.05, 0.05, 0.26, 0, 0.33, 0)), m.cloth[0], flat); }
  },
};
