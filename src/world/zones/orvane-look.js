// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SALT FLATS' LOOK: how each kind in zones/orvane-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose tools it
   uses). Pictures over the same collision: keep to a piece's own bounds. The colours are the zone's palette (data/worlds-orvane.js) */

import * as THREE from 'three';
import { B, C, block, rubble } from './zone-look.js';
import { butte, rockArch, archPanel, archFrame, turned, palm, pennon, rng } from '../shapes.js';
import { loft, bar } from '../craft/kit.js';
import { MESA, mesaSeed, HUSK } from './orvane-kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
export const mesaShape = p => butte(p.r, p.h, mesaSeed(p), MESA);
const tone = (L, i) => L.K.M([L.pal.adobe, L.pal.rose, L.pal.clay2, L.pal.adobeD][i % 4]);

/* a WAR SKIFF: a long open deck on a keel, steering vanes at the stern, a gun on the bow, a mast for the pennant. After the Weequay
   skiffs of the Hutts' sail barge, cut down for the flats */
export function warSkiff(S, m, { k = 0, bare = false, cloth } = {}){
  const hull = k === 2 ? m.goldD : k ? m.rock : m.wood;
  S(loft([{ z: -5, w: 0.8, h: 0.2, y: 1.3 }, { z: -4, w: 1.35, h: 0.36, y: 1.2 }, { z: 2.6, w: 1.3, h: 0.34, y: 1.2 }, { z: 5.2, w: 0.3, h: 0.16, y: 1.5 }]), bare ? m.metal : hull);
  S(loft([{ z: -3.6, w: 0.5, h: 0.24, y: 0.72 }, { z: 2, w: 0.55, h: 0.3, y: 0.7 }, { z: 3.8, w: 0.2, h: 0.1, y: 0.9 }]), m.metalD);
  for (const s of [-1, 1]){
    S(bar([s * 1.25, 2.3, -3.8], [s * 1.1, 2.3, 2.8], 0.08), m.metalD, flat); for (const z of [-3.8, -1.6, 0.6, 2.8]) S(bar([s * 1.25, 1.5, z], [s * 1.2, 2.3, z], 0.08), m.metalD, flat);
    if (!bare) for (const z of [-2.7, -0.5, 1.7]) S(B(0.06, 0.62, 1.7, s * 1.27, 1.86, z), z > 0 ? m.red : m.metal, thin);   // plates hung on the rail
    S(C(0.3, 0.4, 2.4, 0, 0, 0, 8).rotateX(PI / 2).translate(s * 1.5, 1.15, -3.4), m.metal); S(C(0.24, 0.24, 0.1, 0, 0, 0, 8).rotateX(PI / 2).translate(s * 1.5, 1.15, -4.64), m.lamp, flat);
    S(new THREE.ConeGeometry(1.0, 2.6, 3).scale(0.1, 1, 1).rotateZ(s * -0.25).translate(s * 0.7, 2.6, -4.5), bare ? m.metalD : m.red, thin);
  }
  if (!bare){ S(C(0.16, 0.22, 1.1, 0, 2, 3, 6), m.metalD, flat); S(bar([0, 2.6, 2.4], [0, 2.7, 5], 0.16), m.metalD); S(B(0.7, 0.6, 0.12, 0, 2.62, 3.1), m.metal, thin); }
  S(C(0.05, 0.08, 4.4, 0, 3.6, -1.2, 5), m.woodD, flat); if (cloth) S(pennon(0.7, 2, 0.5).rotateY(PI / 2).translate(0, 4.7, -1.65), cloth, thin);
}

export const ORVANE_LOOKS = {
  mesa(p, L){ L.body(mesaShape(p), L.K.M([L.pal.mesa, 0x94463a, 0xb26048][mesaSeed(p) % 3]), p.x, -0.2, p.z); const R = rng(mesaSeed(p)), S = L.S; for (let i = 0; i < 9; i++){ const a = R() * 6.28, d = p.r * (1.24 + R() * 0.12), k = 0.8 + R() * p.r * 0.03; S(new THREE.DodecahedronGeometry(k, 0).scale(1.2, 0.7, 1).translate(Math.cos(a) * d, k * 0.3, Math.sin(a) * d), L.m.rockD); } },
  rockarch(p, L){ const b = L.body(rockArch(p.w * 2 + 9, p.h, 5, mesaSeed(p)), L.K.M(L.pal.mesa), p.x, -0.4, p.z, { ry: p.yaw }); b.userData.noLens = true; },
  adobe(p, L){
    const { m, K } = L, R = rng(p.s), wall = tone(L, p.tone), { hx, hz, h } = p, dome = K.M([L.pal.teal, L.pal.dome, L.pal.adobe][p.tone % 3]);
    L.body(block(hx, h, hz, { r: 0.7, batter: 0.16, lip: 0.25, seg: 3 }), wall, p.x, 0, p.z); const S = L.S, tl = K.M(L.pal.teal);
    S(B(hx * 2 - 0.9, 0.12, hz * 2 - 0.9, 0, h - 0.02, 0), K.M(L.pal.adobeD), flat);
    if (p.dome){ const r = Math.min(hx, hz) * 0.78; S(turned([[r, 0], [r * 1.02, 0.3], [r * 0.96, r * 0.24], [r * 0.7, r * 0.46], [r * 0.3, r * 0.58], [0, r * 0.61]], 18).translate(0, h, 0), dome); S(turned([[0.16, 0], [0.24, 0.18], [0, 0.7]], 6).translate(0, h + r * 0.6, 0), m.goldD, flat); }
    else for (const [x, z] of [[-0.5, -0.4], [0.2, 0.5]]) if (R() < 0.7) S(turned([[0.36, 0], [0.4, 0.2], [0.24, 0.3], [0.22, 0.9], [0.44, 1.0], [0.3, 1.25]], 8).translate(x * hx, h, z * hz), m.metal, flat);
    if (p.tower){ S(block(1.2, p.tower, 1.2, { r: 0.4, batter: 0.1, lip: 0.15 }).translate(p.hx * 0.45, h - 0.1, p.hz * 0.4), wall); for (let i = 0; i < 4; i++) S(archPanel(0.7, 1.4).translate(0, h + p.tower * 0.42, 1.13).rotateY(i * PI / 2).translate(p.hx * 0.45, 0, p.hz * 0.4), m.dark, flat); }
    const way = p.f[0] ? (p.f[0] > 0 ? 0 : 1) : p.f[1] > 0 ? 2 : 3;
    L.sides(hx, hz, (i, F, half) => {
      for (let t = -half + 0.9; t < half - 0.6; t += 1.3) F(C(0.1, 0.11, 0.7, 0, 0, 0, 6).rotateX(PI / 2), m.woodD, t, h * 0.82, 0.12);   // the ends of the roof beams
      if (i === way){ const w = p.big ? 2 : 1.3, dh = p.big ? 2.9 : 2.1; F(archPanel(w, dh), p.lit ? m.lamp : tl, 0, 0, 0.06); F(archFrame(w, dh, 0.26, 0.2), K.M(L.pal.clay), 0, 0, 0); F(archFrame(w + 0.52, dh + 0.26, 0.1, 0.16), tl, 0, 0, 0); }
      for (const t of i === way ? [-half * 0.62, half * 0.62] : [-half * 0.4, half * 0.45]){ if (R() < 0.3) continue; F(archPanel(0.7, 0.95), p.lit && R() < 0.5 ? m.lamp : m.dark, t, h * 0.42, 0.02); F(archFrame(0.7, 0.95, 0.12, 0.14), wall, t, h * 0.42, -0.02); F(B(1.1, 0.1, 0.24), m.wood, t, h * 0.42 - 0.05, 0.08); }
      if (i === way && R() < 0.6){ const c = m.cloth[(R() * 3) | 0]; F(new THREE.PlaneGeometry(2.6, 1.5).rotateX(-1.1), c, 0, p.big ? 3.7 : 2.75, 0.6); }
    });
    rubble(S, m.rockD, R, 0, 0, Math.max(hx, hz) * 1.45, 4, 0, 0.8);
  },
  palm(p, L){ const g = palm(p.h, p.s % 97 + 1); L.body(g.trunk, L.m.bark, p.x, 0, p.z); L.S(g.crown, L.K.M(L.pal.leaf, THREE.DoubleSide), thin); },
  longshed(p, L){
    const { m, K } = L, al = p.hx > p.hz, w = al ? p.hz : p.hx, l = al ? p.hx : p.hz, wall = tone(L, 3), T = g => al ? g.rotateY(PI / 2) : g;
    for (const s of [-1, 1]){ const x = al ? 0 : s * (p.hx - 0.4), z = al ? s * (p.hz - 0.4) : 0; L.body(block(al ? p.hx : 0.4, p.h * 0.6, al ? 0.4 : p.hz, { r: 0.16, batter: 0.05, lip: 0.08 }), wall, p.x + x, 0, p.z + z); }
    L.end(); L.S = K.sheaf(); L.at = [p.x, 0, p.z]; const S = L.S, hot = { high: true };
    const shell = new THREE.CylinderGeometry(w, w, l * 2, 18, 1, true, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).scale(1, p.h * 0.4 / w, 1);
    S(T(shell).translate(0, p.h * 0.58, 0), K.M(L.pal.rust, THREE.DoubleSide), hot);
    for (let i = 0; i <= 5; i++) S(T(new THREE.TorusGeometry(w, 0.14, 5, 16, PI).scale(1, p.h * 0.4 / w, 1).translate(0, 0, -l + i * l * 0.4)).translate(0, p.h * 0.58, 0), m.woodD, hot);
  },
  gantry(p, L){
    const { m } = L; for (const s of [-1, 1]){ L.body(C(0.26, 0.36, p.h, 0, p.h / 2, 0, 7), m.wood, p.x + s * p.w, 0, p.z); for (const q of [-1, 1]) L.S(bar([0, p.h * 0.7, 0], [0, 0, q * 2.2], 0.22), m.woodD, thin); L.S(C(0.6, 0.75, 0.5, 0, 0.25, 0, 8), m.stone); }
    L.end(); L.S = L.K.sheaf(); L.at = [p.x, 0, p.z]; const S = L.S, hi = { high: true };
    S(B(p.w * 2 + 2, 0.7, 0.6, 0, p.h + 0.2, 0), m.wood, hi); for (const s of [-1, 1]) S(bar([s * p.w, p.h * 0.72, 0], [s * p.w * 0.55, p.h, 0], 0.24), m.woodD, hi);
    if (p.wheel){ S(new THREE.TorusGeometry(1.7, 0.16, 6, 20).translate(0, p.h + 2.1, 0), m.metalD, hi); for (let i = 0; i < 4; i++) S(B(3.3, 0.14, 0.14).rotateZ(i * PI / 4).translate(0, p.h + 2.1, 0), m.wood, hi); }
    else { S(C(0.05, 0.05, p.h * 0.45, 1, p.h * 0.75, 0, 4), m.dark, hi); S(B(1.2, 0.8, 1.2, 1, p.h * 0.5, 0), m.metal, hi); }
  },
  warskiff(p, L){ L.body(B(0.6, 0.5, 6, 0, 0.45, 0), L.m.woodD, p.x, 0, p.z, { ry: p.yaw }); L.end(); L.S = L.K.sheaf(); const S = L.S; warSkiff((g, mt, o) => S(g.rotateY(p.yaw), mt, o), L.m, { k: p.k, bare: p.bare, cloth: L.m.cloth[p.k] }); L.at = [p.x, 0, p.z]; },
  spoil(p, L){ const R = rng(p.s); L.body(new THREE.SphereGeometry(1, 16, 7, 0, PI * 2, 0, PI / 2).scale(p.r, p.h, p.r), L.K.M(p.scrap ? L.pal.rust : L.pal.mesa), p.x, -0.05, p.z); if (p.scrap) for (let i = 0; i < 14; i++){ const a = R() * 6.3, d = R() * p.r * 0.8, y = p.h * Math.sqrt(1 - (d / p.r) ** 2); L.S(B(0.3 + R() * 1.6, 0.12 + R() * 0.3, 0.3 + R() * 0.9).rotateY(R() * 3).rotateX((R() - 0.5) * 1.4).translate(Math.cos(a) * d, y, Math.sin(a) * d), [L.m.metal, L.m.metalD, L.m.goldD][i % 3]); } else rubble(L.S, L.m.rock, R, 0, 0, p.r * 1.15, 9, 0, 2); },
  orecart(p, L){ const { m } = L; L.body(loft([{ z: -1.15, w: 0.78, h: 0.5, y: 0.95, b: 0.6 }, { z: 1.15, w: 0.78, h: 0.5, y: 0.95, b: 0.6 }]), m.metal, p.x, 0, p.z); for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) L.S(C(0.3, 0.3, 0.12, 0, 0, 0, 10).rotateZ(PI / 2).translate(s * 0.62, 0.32, z), m.metalD); L.S(new THREE.DodecahedronGeometry(0.72, 0).scale(1, 0.5, 1.4).translate(0, 1.42, 0), L.K.M(L.pal.mesa)); },
  minehead(p, L){
    const { m, K } = L, rock = K.M(L.pal.mesa), R = rng(p.s);
    for (const s of [-1, 1]) L.body(block(3, 9.6, 7, { r: 1.2, batter: 0.5, lip: 0.6 }), rock, p.x + s * 6, 0, p.z);
    L.body(B(6.6, 4.4, 13.6, 0, 7.6, 0), rock, p.x, 0, p.z); L.body(B(6.4, 6, 0.3, 0, 3, 0), m.dark, p.x, 0, p.z + 2.1); const S = L.S;
    for (const z of [-9.2, -6.6, -4]){ for (const s of [-1, 1]) S(B(0.5, 5, 0.5, s * 2.7, 2.5, z), m.wood); S(B(6.6, 0.6, 0.6, 0, 5.1, z), m.wood); }   // the timbers
    S(B(8, 0.7, 0.8, 0, 5.7, -9.3), m.woodD); S(B(3.4, 1, 0.16, 0, 6.6, -9.5), K.M(L.pal.adobeD), thin); for (let i = 0; i < 3; i++) S(B(0.8 - i * 0.1, 0.12, 0.06, -0.9 + i * 0.9, 6.6, -9.62), m.red, flat);
    rubble(S, rock, R, 0, -1.2, 2.6, 16, 0, 3.4); S(turned([[0.12, 0], [0.24, 0.1], [0.2, 0.5], [0.05, 0.6]], 6).translate(1.7, 4, -8.9), m.camp, flat);
  },
  husk(p, L){
    const { m, K } = L, R = rng(p.s), soot = K.M(0x5c4644), wall = K.M(L.pal.stoneD);
    for (const [a0, a1, k] of HUSK){   // a length of round wall, its top eaten away
      const n = 9, P = [], I = [], hs = []; for (let i = 0; i <= n; i++) hs.push(p.h * k * (0.62 + 0.38 * Math.abs(Math.sin(i * 1.9 + p.s % 7))));
      for (let i = 0; i <= n; i++){ const a = p.a + a0 + (a1 - a0) * i / n; for (const [r, y] of [[p.r + 0.5, 0], [p.r + 0.4, hs[i]], [p.r - 0.35, hs[i] - 0.12], [p.r - 0.45, 0]]) P.push(Math.sin(a) * r, y, Math.cos(a) * r); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++){ const b = i * 4 + j; I.push(b, b + 4, b + 1, b + 1, b + 4, b + 5); } for (const i of [0, n]){ const b = i * 4; i ? I.push(b, b + 2, b + 1, b, b + 3, b + 2) : I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); L.body(f, k > 0.8 ? wall : soot, p.x, 0, p.z);
    }
    const S = L.S; S(new THREE.CircleGeometry(p.r * 0.86, 20).rotateX(-PI / 2).translate(0, 0.03, 0), soot, flat); for (let i = 0; i < 4; i++) S(C(0.14, 0.18, p.r * (0.9 + R() * 0.6), 0, 0, 0, 6).rotateZ(1.2 + R() * 0.3).rotateY(R() * 6.3).translate((R() - 0.5) * p.r, 0.5, (R() - 0.5) * p.r), m.dark);
    rubble(S, wall, R, 0, 0, p.r * 1.3, 9, 0, 1.5);
  },
  waymark(p, L){ const { m } = L, T = g => g.rotateY(p.yaw + PI / 2); L.body(C(0.07, 0.12, p.h, 0, p.h / 2, 0, 6), m.wood, p.x, 0, p.z, thin); L.S(turned([[0.55, 0], [0.4, 0.3], [0.1, 0.55]], 6), m.rock); L.S(T(pennon(0.55, 1.6, 0.35).translate(0.33, p.h - 0.9, 0)), m.cloth[p.c], thin); },
  mast(p, L){ const { m } = L, h = p.h; L.body(turned([[0.9, 0], [0.8, 0.5], [0.3, 0.8], [0.26, h * 0.62], [0.5, h * 0.66], [0.5, h * 0.8], [0.22, h * 0.84], [0.16, h]], 8), m.metal, p.x, 0, p.z); for (const y of [0.42, 0.52]) L.S(C(0.95, 0.95, 0.12, 0, h * y, 0, 8), m.metalD, flat); },
};
