// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* KHEL DAR AT STREET LEVEL: how each kind in zones/kheldar-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose tools it
   uses). The building over your head is one great draw for the whole city (kheldar-sets.js); this is the six metres of it you walk past: a plinth, a
   lit shopfront under its awning, shutters, pipes, coolers and steps on every side with a street in front of it, and bare wall on the ones without */

import * as THREE from 'three';
import { B, C } from './zone-look.js';
import { archPanel, rng, turned } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { BOXH, bayWall, stackBoxes } from './kheldar-kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const wide = b => { b.userData.noLens = true; return b; };   // (the building's own walls hold the lens: kheldar-sets.js)
export const FRONT = 5.6;   // how far up the street's own dressing goes

/* one shopfront: a lit window behind bars or glass, a door, an awning, whatever is stacked outside */
function shop(F, L, R, half, H){
  const { m, K, pal } = L, n = Math.max(1, Math.round(half * 2 / 4.6)), w = half * 2 / n;
  for (let i = 0; i < n; i++){
    const t = -half + (i + 0.5) * w, k = R(), sw = w - 0.9, lit = [m.shopA, m.shopB, m.shopC][R() * 3 | 0];
    if (k < 0.56){   // open: a counter's width of light, goods on hooks in it, a cloth over the street
      F(B(sw, 2.5, 0.12), lit, t, 1.95, 0.02); F(B(sw + 0.3, 0.2, 0.3), m.metalD, t, 3.3, 0.1); F(B(sw, 0.08, 0.14), m.woodD, t, 1.7, 0.1); if (sw > 2) F(B(0.12, 2.5, 0.16), m.woodD, t + (R() - 0.5) * sw * 0.5, 1.95, 0.1); F(B(sw + 0.2, 0.75, 0.46), m.woodD, t, 0.4, 0.2);
      for (let q = -sw / 2 + 0.4; q < sw / 2; q += 0.62) { if (R() < 0.85) F(B(0.2 + R() * 0.26, 0.3 + R() * 0.8, 0.1), R() < 0.6 ? m.dark : m.cloth[R() * 4 | 0], t + q, 2.5 + R() * 0.3, 0.16); if (R() < 0.8) F(B(0.26 + R() * 0.26, 0.24 + R() * 0.5, 0.2), R() < 0.4 ? m.woodD : m.cloth[R() * 4 | 0], t + q, 1.05 + R() * 0.2, 0.2); }
      if (R() < 0.8){ const c = m.cloth[R() * 4 | 0]; F(B(sw + 0.5, 0.07, 1.7).rotateX(0.24), c, t, 3.12, 0.92, thin); F(B(sw + 0.5, 0.36, 0.05), c, t, 2.74, 1.74); }
    } else if (k < 0.76){   // shut: ribs of a rolled shutter, something painted on it
      F(B(sw, 3, 0.1), m.metalD, t, 1.6, 0.02); for (let y = 0.4; y < 3; y += 0.42) F(B(sw, 0.08, 0.06), m.metal, t, y, 0.09); if (R() < 0.6) F(B(sw * 0.6, 0.5, 0.02), m.cloth[R() * 4 | 0], t, 1.7, 0.13);
    } else {   // a stair door with one lamp over it
      F(B(1.7, 3, 0.16), m.impD, t, 1.5, 0.02); F(B(1.25, 2.5, 0.1), m.dark, t, 1.3, 0.08); F(B(1.9, 0.16, 0.7), m.metalD, t, 3.1, 0.34); F(B(0.5, 0.12, 0.2), lit, t, 2.96, 0.4); F(B(2, 0.2, 0.7), m.stoneD, t, 0.1, 0.3);
      if (R() < 0.6) F(B(0.7, 1, 0.5), m.metal, t + 1.3, 0.5, 0.3);
    }
    F(B(0.34, H, 0.26), m.metalD, t + w / 2, H / 2, 0.06);
  }
  // over the shops: a ledge, coolers on brackets, a run of pipe
  F(B(half * 2, 0.24, 0.42), m.trim, 0, 3.72, 0.1); for (let i = 0; i < half * 0.55; i++){ const t = (R() * 2 - 1) * (half - 0.8); F(B(1, 0.72, 0.52), m.impM, t, 4.6 + R() * 0.5, 0.26); F(C(0.24, 0.24, 0.05, 0, 0, 0, 8).rotateX(PI / 2), m.dark, t, 4.62 + R() * 0.4, 0.54); }
  if (R() < 0.7) F(C(0.1, 0.1, H, 0, 0, 0, 6), m.metal, (R() < 0.5 ? -1 : 1) * (half - 0.45), H / 2, 0.16);
}

export const KHELDAR_LOOKS = {
  block(p, L){
    const R = rng(p.s), { m, K } = L; m.shopA ||= K.G(L.pal.shop1); m.shopB ||= K.G(L.pal.shop2); m.shopC ||= K.G(L.pal.shop3); const H = Math.min(FRONT, p.h);
    wide(L.body(B(p.hx * 2 + 0.24, H, p.hz * 2 + 0.24, 0, H / 2, 0), K.M([L.pal.wallA, L.pal.wallB, L.pal.wallC][p.tone % 3]), p.x, 0, p.z)); const hx = p.hx + 0.12, hz = p.hz + 0.12, S = L.S;
    S(B(hx * 2 + 0.2, 0.5, hz * 2 + 0.2, 0, 0.25, 0), m.stoneD, thin); S(B(hx * 2 + 0.24, 0.3, hz * 2 + 0.24, 0, H - 0.1, 0), m.trim, thin);
    L.sides(hx, hz, (i, F, half) => {
      if (p.f >> i & 1) return shop(F, L, R, half - 0.2, H);
      for (let k = 0; k < half * 0.5; k++){ const t = (R() * 2 - 1) * (half - 0.7), q = R(); if (q < 0.4) F(B(0.9, 0.66, 0.5), m.impM, t, 2.6 + R() * 2, 0.24); else if (q < 0.7) F(C(0.09, 0.09, H, 0, 0, 0, 5), m.metal, t, H / 2, 0.12); else F(B(1, 1.1, 0.06), R() < 0.4 ? m.shopA : m.dark, t, 3.6, 0.02); }
    });
  },
  shanty(p, L){
    const R = rng(p.s), { m, K } = L; m.shopA ||= K.G(L.pal.shop1); const w = [m.wood, m.woodD, m.metal, m.wood, m.red, m.tile][p.tone]; L.body(B(p.hx * 2, p.h - 0.7, p.hz * 2, 0, (p.h + 0.7) / 2, 0), w, p.x, 0, p.z); const S = L.S;
    S(B(p.hx * 2 - 0.5, 0.8, p.hz * 2 - 0.5, 0, 0.4, 0), m.dark); for (const a of [-1, 1]) for (const b of [-1, 1]) S(C(0.16, 0.2, 1.1, a * (p.hx - 0.2), 0.5, b * (p.hz - 0.2), 6), m.woodD);
    const tilt = (R() - 0.5) * 0.12; S(B(p.hx * 2 + 0.9, 0.16, p.hz * 2 + 0.9).rotateZ(tilt).translate(0, p.h + 0.02, 0), R() < 0.5 ? m.metalD : m.impM); if (R() < 0.6) S(B(p.hx, 0.12, p.hz * 1.2).rotateZ(-tilt).translate(p.hx * 0.3, p.h + 0.24, 0), m.red);
    L.sides(p.hx, p.hz, (i, F, half) => {
      for (let t = -half + 0.5; t < half; t += 0.9) F(B(0.07, p.h - 0.9, 0.06), m.woodD, t, (p.h + 0.7) / 2, 0.02);
      const on = p.f >> i & 1; F(B(half * 2 + 0.3, 0.14, on ? 1 : 0.3), m.wood, 0, 0.72, on ? 0.5 : 0.1, thin);
      if (on || R() < 0.5){ const t = (R() - 0.5) * half; F(B(1.05, 1.9, 0.1), R() < 0.55 ? m.shopA : m.dark, t, 1.75, 0.04); F(B(1.35, 0.14, 0.2), m.woodD, t, 2.75, 0.08); }
      for (let y = 3.5; y < p.h - 0.8; y += 2.2) for (let t = -half + 1; t < half - 0.6; t += 1.9) if (R() < 0.45){ F(B(0.8, 0.8, 0.08), R() < 0.6 ? m.shopA : m.dark, t, y, 0.03); F(B(1, 0.1, 0.16), m.woodD, t, y - 0.45, 0.06); }
      if (R() < 0.4) F(B(1.4, 0.9, 0.04), m.cloth[R() * 4 | 0], (R() - 0.5) * half, 2.6, 0.5);
    });
    if (R() < 0.4) S(C(0.5, 0.5, 1.2, p.hx * 0.4, p.h + 0.7, -p.hz * 0.3, 9), m.metal);
  },
  shed(p, L){
    const R = rng(p.s), { m, K } = L; m.shopB ||= K.G(L.pal.shop2); L.body(B(p.hx * 2, p.h, p.hz * 2, 0, p.h / 2, 0), [m.wallB || (m.wallB = K.M(L.pal.wallB)), m.impM, m.metal][p.tone % 3], p.x, 0, p.z); const S = L.S;
    S(B(p.hx * 2 + 0.3, 1, p.hz * 2 + 0.3, 0, 0.5, 0), m.stoneD, thin); S(B(p.hx * 2 + 0.5, 0.4, p.hz * 2 + 0.5, 0, p.h, 0), m.trim, thin);
    L.sides(p.hx, p.hz, (i, F, half) => { for (let t = -half + 0.6; t < half; t += 1.3) F(B(0.2, p.h - 1, 0.14), m.metal, t, p.h / 2 + 0.4, 0.02); if (!(p.f >> i & 1)) return;
      const w = Math.min(half - 0.6, 3.4); F(B(w * 2 + 0.7, 5.1, 0.3), m.trim, 0, 2.55, 0.06); F(B(w * 2, 4.7, 0.2), R() < 0.5 ? m.dark : m.shopB, 0, 2.35, 0.14); for (let y = 0.9; y < 4.6; y += 0.9) F(B(w * 2, 0.12, 0.1), m.metalD, 0, y, 0.24); for (const s of [-1, 1]) F(B(0.5, 1.2, 0.5), m.gold, s * (w + 0.8), 0.6, 0.6); F(B(1.6, 0.3, 0.4), m.shopB, 0, 5.5, 0.3); });
    for (let i = 0; i < 2; i++) S(C(0.7, 0.8, 1.6, (R() - 0.5) * p.hx, p.h + 0.8, (R() - 0.5) * p.hz, 10), m.metal);
  },
  stack(p, L){
    const R = rng(p.s), { m, K } = L; m.shopA ||= K.G(L.pal.shop1); m.shopC ||= K.G(L.pal.shop3); const skin = [m.red, m.tile, m.gold, m.impM, m.goldD, m.metal];
    for (const [x, y, z, hx, hz, c] of stackBoxes(p)){
      L.body(B(hx * 2, BOXH - 0.08, hz * 2, 0, BOXH / 2, 0), skin[c], p.x + x, y, p.z + z); const S = L.S;
      L.sides(hx, hz, (i, F, half) => { const end = (i < 2) === (hz < hx); for (let t = -half + 0.3; t < half; t += end ? 0.62 : 0.8) F(B(0.14, BOXH - 0.5, 0.07), skin[c], t, BOXH / 2, 0.01, thin);
        if (R() < (end ? 0.75 : 0.3)){ const t = end ? 0 : (R() - 0.5) * half; F(B(1, 1.9, 0.08), R() < 0.5 ? m.shopA : R() < 0.5 ? m.shopC : m.dark, t, 1.02, 0.06); F(B(1.2, 0.1, 0.14), m.metalD, t, 2.04, 0.08); if (y > 1) F(B(1.7, 0.08, 0.9), m.metalD, t, 0.02, 0.45, thin); } });
    }
    const S = L.S; if (S && R() < 0.7) S(C(0.04, 0.04, 2.6, 0, p.n > 2 ? BOXH + 1 : BOXH, 0, 4), m.metalD, flat);
  },
  pylon(p, L){
    const { m } = L; L.body(C(0.62, 0.78, p.h, 0, p.h / 2, 0, 10), m.impD, p.x, 0, p.z); const S = L.S, a = Math.atan2(p.dx, p.dz); S(C(1.05, 1.15, 0.9, 0, 0.45, 0, 10), m.stoneD); S(B(4.6, 0.7, 1.2).rotateY(a).translate(0, p.h, 0), m.metalD); for (const s of [-1, 1]) S(bar([Math.cos(a) * s * 0.4, p.h - 2.6, -Math.sin(a) * s * 0.4], [Math.cos(a) * s * 2, p.h - 0.3, -Math.sin(a) * s * 2], 0.34), m.metalD);
    for (const y of [2.4, 2.9]) S(C(0.76, 0.77, 0.2, 0, y, 0, 10), m.gold, flat);
  },
  bay(p, L){
    const { m, K } = L; m.shopB ||= K.G(L.pal.shop2); const w = PI * 2 * p.r / Math.round(p.r * 1.5) / 2 + 0.16;
    L.body(new THREE.CylinderGeometry(p.r - 2, p.r - 2, 0.06, 36).translate(0, 0.03, 0), m.metalD, p.x, 0, p.z); let S = L.S; S(new THREE.RingGeometry(p.r - 3.4, p.r - 3, 40).rotateX(-PI / 2).translate(0, 0.08, 0), m.gold, flat); S(new THREE.RingGeometry(p.r * 0.5, p.r * 0.5 + 0.3, 36).rotateX(-PI / 2).translate(0, 0.08, 0), m.shopB, flat);
    for (const [x, z, a] of bayWall(p)){ const T = g => g.rotateY(a); L.body(T(B(w * 2, p.h, 1.7, 0, p.h / 2, 0)), m.wallB || (m.wallB = K.M(L.pal.wallB)), x, 0, z); S = L.S; S(T(B(w * 2, 0.5, 2.1, 0, p.h, 0)), m.trim); S(T(B(w * 2, 0.9, 1.95, 0, 0.45, 0)), m.stoneD); S(T(B(w * 1.4, 0.24, 1.76, 0, p.h - 1, 0)), m.shopB, flat); S(T(B(0.3, p.h - 1, 1.95, w * 0.9, p.h / 2, 0)), m.metalD); }
  },
  crane(p, L){
    const { m, K } = L; L.body(B(0.9, p.h, 0.9, -p.hx, p.h / 2, 0), m.gold, p.x, 0, p.z); let S = L.S; S(B(0.9, p.h, 0.9, p.hx, p.h / 2, 0), m.gold); for (const s of [-1, 1]) for (let y = 3; y < p.h - 2; y += 4) S(B(1.1, 0.2, 1.1, s * p.hx, y, 0), m.metalD, flat);
    L.body(B(p.hx * 2 + 10, 1.5, 1.4, 0, p.h + 0.75, 0), m.gold, p.x, 0, p.z); S = L.S; S(B(3, 2, 2.4, 3, p.h - 0.6, 0), m.metalD); S(B(0.1, p.h * 0.45, 0.1, 3, p.h * 0.72, 0), m.dark, flat); S(B(2.8, 2.6, 6, 3, p.h * 0.5 - 1.3, 0), m.red); for (const s of [-1, 1]) S(B(0.5, 0.5, 0.5, s * (p.hx + 4.6), p.h + 1.8, 0), K.G(0xff4030), flat);
  },
  pump(p, L){
    const { m, K } = L; L.body(turned([[p.r, 0], [p.r, p.h * 0.7], [p.r * 0.94, p.h * 0.74], [p.r * 0.94, p.h * 0.8], [p.r * 0.5, p.h], [0, p.h * 1.03]], 26), m.tile, p.x, 0, p.z); const S = L.S;
    for (const y of [1, p.h * 0.36, p.h * 0.72]) S(C(p.r + 0.2, p.r + 0.2, 0.5, 0, y, 0, 26), m.metalD); for (let i = 0; i < 12; i++){ const a = i / 12 * PI * 2; S(B(0.4, p.h * 0.7, 0.4).rotateY(a).translate(Math.sin(a) * p.r, p.h * 0.35, Math.cos(a) * p.r), m.metalD); }
    for (const a of [0.8, 2.5, 4.1, 5.4]){ const x = Math.sin(a) * (p.r + 1.2), z = Math.cos(a) * (p.r + 1.2); S(C(2, 2.2, 5.2, x, 2.6, z, 14), m.metal); S(C(1.5, 1.5, 0.5, x, 5.4, z, 14), m.red); S(new THREE.TorusGeometry(1, 0.12, 5, 12).rotateX(PI / 2).translate(x, 5.9, z), m.gold, flat); }
    S(B(3, 3.4, 0.5, 0, 1.7, p.r - 0.05), m.metalD); S(B(2.2, 2.9, 0.4, 0, 1.45, p.r + 0.06), m.dark, flat); S(B(1.3, 0.9, 0.08, 0, 2.2, p.r + 0.32), m.pale, flat); for (let i = 0; i < 11; i++) S(C(0.05, 0.06, 0.22, -1.3 + i * 0.26, 0.22, p.r + 1 + (i % 3) * 0.2, 5), K.G(0xffb060), flat);
  },
  odds(p, L){
    const { m, K } = L; m.shopA ||= K.G(L.pal.shop1); m.shopC ||= K.G(L.pal.shop3); wide(L.body(turned([[p.r, 0], [p.r, p.h - 3], [p.r + 0.8, p.h - 2.4], [p.r + 0.8, p.h], [p.r * 0.7, p.h], [p.r * 0.66, p.h + 4], [p.r * 0.42, p.h + 8], [0, p.h + 9.5]], 40), K.M(L.pal.wallD), p.x, 0, p.z)); const S = L.S;
    for (let i = 0; i < 30; i++){ const a = i / 30 * PI * 2, T = g => g.rotateY(a).translate(Math.sin(a) * p.r, 0, Math.cos(a) * p.r); S(T(B(0.8, p.h - 3, 0.9, 0, (p.h - 3) / 2, 0)), m.goldD); if (i % 5 !== 2) S(T(archPanel(2.6, 5.4, 6).translate(0, 1.2, 0.2).rotateY(0)).rotateY(0), i % 2 ? m.shopA : m.shopC, flat); S(T(B(3.2, 1.4, 0.14, 0, 10.4, 0.16)), i % 3 ? m.shopC : m.dark, flat); }
    for (const [y, r] of [[8.2, p.r + 0.7], [p.h + 0.3, p.r + 1]]) S(new THREE.TorusGeometry(r, 0.34, 6, 48).rotateX(PI / 2).translate(0, y, 0), m.gold);
    // the way in, on the south-west: shut tonight to anybody who is not on the list
    const a = -PI / 4, T = g => g.rotateY(a).translate(Math.sin(a) * p.r, 0, Math.cos(a) * p.r); S(T(B(9, 7.4, 1.6, 0, 3.7, 0.6)), m.red); S(T(B(6, 5.6, 0.3, 0, 2.8, 1.4)), m.shopA, flat); for (const s of [-1, 0, 1]) S(T(B(0.24, 5.6, 0.3, s * 1.5, 2.8, 1.5)), m.goldD, flat); S(T(B(10, 0.5, 5, 0, 7.6, 2.4)), m.goldD); for (const s of [-1, 1]) S(T(C(0.24, 0.3, 7.6, s * 4.4, 3.8, 4.4, 8)), m.gold);
  },
  holo(p, L){ const { m, K } = L; L.body(turned([[p.r, 0], [p.r, 0.5], [p.r - 0.4, 0.55], [p.r - 0.5, 1.1], [0, 1.1]], 32), m.metalD, p.x, 0, p.z); const S = L.S; S(new THREE.RingGeometry(p.r - 1.6, p.r - 1.1, 36).rotateX(-PI / 2).translate(0, 1.13, 0), K.G(L.pal.holo), flat); for (let i = 0; i < 8; i++){ const a = i / 8 * PI * 2; S(B(0.5, 0.6, 0.9).rotateY(a).translate(Math.sin(a) * (p.r - 0.7), 1.2, Math.cos(a) * (p.r - 0.7)), m.metal); } },
  lampmast(p, L){ const { m } = L; L.body(C(0.16, 0.32, p.h, 0, p.h / 2, 0, 7), m.metalD, p.x, 0, p.z); const S = L.S; S(C(0.7, 0.8, 0.8, 0, 0.4, 0, 8), m.stoneD); for (const y of [0.72, 0.86, 1]) S(C(0.4, 0.4, 0.14, 0, p.h * y, 0, 8), m.gold, flat); S(new THREE.TorusGeometry(1.1, 0.1, 6, 16).translate(0, p.h - 1.4, 0), m.gold, flat); },
  floodmast(p, L){ const { m, K } = L; L.body(C(0.24, 0.4, p.h, 0, p.h / 2, 0, 7), m.impD, p.x, 0, p.z); const S = L.S; S(B(2.6, 1, 0.6, 0, p.h, 0.2), m.impD); for (const k of [-0.8, 0, 0.8]) S(B(0.62, 0.62, 0.2, k, p.h, 0.56), K.G(0xe8f4ff), flat); },
  parapet(p, L){ const { m, K } = L; L.body(B(0.7, p.h, p.hz * 2 + 0.02, 0, p.h / 2, 0), m.stone, p.x, 0, p.z); const S = L.S; S(B(1, 0.24, p.hz * 2 + 0.02, 0, p.h, 0), m.pale, thin); if (Math.round((p.z - 117) / 2.6) % 4 === 0){ S(B(1, 1.5, 0.9, 0, p.h + 0.6, 0), m.stoneD); S(B(0.6, 0.55, 0.6, 0, p.h + 1.5, 0), K.G(L.pal.lamp), flat); S(B(0.9, 0.16, 0.9, 0, p.h + 1.86, 0), m.trim, flat); } },
  punt(p, L){ const { m } = L, T = g => g.rotateY(p.yaw); L.body(T(B(1.3, 0.4, 4.2, 0, 0.3, 0)), p.s % 2 ? m.wood : m.tile, p.x, 0, p.z); const S = L.S; S(T(B(0.95, 0.3, 3.6, 0, 0.42, 0)), m.dark, flat); for (const s of [-1, 1]) S(T(B(1, 0.3, 0.8).rotateX(-s * 0.4).translate(0, 0.46, s * 2.2)), m.woodD); S(T(B(1.2, 0.1, 0.4, 0, 0.52, -0.6)), m.woodD, flat); if (p.s % 3 === 0){ S(T(C(0.04, 0.04, 1.7, 0, 1.2, 1.7, 4)), m.woodD, flat); S(T(C(0.16, 0.13, 0.34, 0, 1.9, 1.7, 6)), m.lamp, flat); } },
};
