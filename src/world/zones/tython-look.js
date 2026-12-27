// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* OPEN COUNTRY'S LOOK: how each kind in zones/tython-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose
   tools it uses). Pictures over the same collision: keep to a piece's own bounds. The colours are the zone's palette
   (data/worlds.js zoTython) */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { qualityLevel } from '../../engine/quality.js';
import { B, C, block, gem, hill, rubble } from './zone-look.js';
import { butte, cedar, archPanel, archFrame, turned, pleated, guardianStatue, agave, rng } from '../shapes.js';
import { remodelKit } from '../remodel-kit.js';
import { templeFront, FRONT, BRIDGE, DEN, HENGE } from './tython-kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const low = () => qualityLevel() === 'low';

/* a flat RIBBON along a line of points, `w` either side, wandering a little at its edges: what a river's bank, foam and water are */
function ribbon(pts, w, y, wob = 0, from = null, to = null){
  const P = [], I = [], n = pts.length;
  pts.forEach(([x, z], i) => {
    const a = pts[i - 1] || from || pts[i], b = pts[i + 1] || to || pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    const e = s => w + wob * Math.sin(x * 0.9 * s + z * 0.7);
    P.push(x + nx * e(1), y, z + nz * e(1), x - nx * e(-1.3), y, z - nz * e(-1.3));
    if (i < n - 1){ const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ g.setIndex(I.map((_, i) => I[i - i % 3 + 2 - i % 3])); g.computeVertexNormals(); }
  return g;
}
const oval = (a, b, y, wob, seed, n = 56) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++){ const t = i / n * PI * 2, k = 1 + wob * (Math.sin(t * 3 + seed) * 0.6 + Math.sin(t * 7 + seed * 2) * 0.4); s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * a * k, Math.sin(t) * b * k); } return new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(0, y, 0); };
const reeds = (S, mat, R, x, z, n) => { for (let i = 0; i < n; i++){ const h = 0.7 + R() * 0.8; S(new THREE.ConeGeometry(0.05, h, 3).rotateX((R() - 0.5) * 0.4).rotateZ((R() - 0.5) * 0.4).translate(x + (R() - 0.5) * 1.2, h / 2, z + (R() - 0.5) * 1.2), mat, flat); } };
const loose = (L, x, z, f) => { L.end(); L.S = L.K.sheaf(); L.at = [x, 0, z]; f(L.S); };   // (pieces with no body: nothing for the lens to steer round)

export const WILD_LOOKS = {
  templeface(p, L){
    const { m, K } = L, F = FRONT, top = F.top;
    for (const s of templeFront()){
      if (s.k === 'step'){ L.body(B(s.hx * 2, 0.4, s.hz * 2, 0, s.h - 0.2, 0), s.h * 2.5 % 2 < 1 ? m.stone : m.pale, 0, 0, s.z, thin); L.S(B(s.hx * 2 + 0.02, 0.07, 0.1, 0, s.h - 0.05, -s.hz), m.trim, flat); continue; }
      if (s.r){
        L.body(pleated([[s.r, top, 0.07], [s.r * 0.95, 9, 0.07], [s.r * 0.84, s.h - 0.8, 0.07]], 14, 28), m.pale, s.x, 0, s.z); const S = L.S;
        S(turned([[1.5, top], [1.5, top + 0.4], [1.2, top + 0.6], [1.26, top + 0.9], [1, top + 1.1]], 18), m.stone); S(C(1.03, 1.03, 0.5, 0, top + 1.7, 0, 18), m.tile, flat); for (const y of [1.36, 2.02]) S(C(1.07, 1.07, 0.1, 0, top + y, 0, 18), m.gold, flat);
        S(turned([[0.84, s.h - 1.2], [1, s.h - 1], [0.9, s.h - 0.7], [1.3, s.h - 0.1]], 18), m.gold); S(block(1.35, 0.6, 1.35, { r: 0.1 }).translate(0, s.h - 0.1, 0), m.stone); continue;
      }
      if (s.k === 'terrace'){ L.body(block(s.hx, s.h, s.hz, { r: 0.1, batter: 0, lip: 0 }), m.stone, s.x, 0, s.z);
        L.sides(s.hx, s.hz, (i, W, half) => { for (const y of [0.35, 2.9]) W(B(half * 2, 0.22, 0.12), y > 1 ? m.trim : m.stoneD, 0, y); if (i !== 3) return; for (const e of [-1, 1]) for (let t = 10.4; t < half - 0.6; t += 3){ W(archPanel(1.7, 2.1), m.dark, e * t, 0.45, 0.03); W(archFrame(1.7, 2.1, 0.2, 0.14), m.pale, e * t, 0.45, 0); } }, [3]);
        L.S(new THREE.RingGeometry(3.4, 3.8, 48).rotateX(-PI / 2).translate(0, top + 0.02, -1.6), m.gold, flat); L.S(new THREE.RingGeometry(1.2, 3.4, 48).rotateX(-PI / 2).translate(0, top + 0.015, -1.6), m.tile, flat); continue; }
      if (s.k === 'rail'){ const al = s.hx > s.hz, half = al ? s.hx : s.hz, n = Math.round(half * 2 / 1.2); L.body(B(s.hx * 2, 0.24, s.hz * 2, 0, s.h - 0.12, 0), m.pale, s.x, 0, s.z); for (let i = 0; i < n; i++){ const t = -half + (i + 0.5) * half * 2 / n; L.S(turned([[0.2, top], [0.12, top + 0.25], [0.2, top + 0.5], [0.12, top + 0.8]], 7).translate(al ? t : 0, 0, al ? 0 : t), m.stone, thin); } continue; }
      if (s.k === 'cheek'){ L.body(block(s.hx, s.h, s.hz, { r: 0.12 }), m.stone, s.x, 0, s.z); L.S(B(s.hx * 2 + 0.1, 0.22, s.hz * 2 + 0.1, 0, s.h - 0.5, 0), m.trim, flat); L.sides(s.hx, s.hz, (i, W) => { W(gem(0.62), m.gold, 0, 2, 0.03); W(gem(0.4), m.tile, 0, 2, 0.05); }, [3]);
        const g = guardianStatue(0.95); for (const [k, q] of [['stone', m.statue], ['dark', m.statueD], ['gold', m.gold], ['blade', m.pale]]) if (g[k]) L.S(g[k].rotateY(PI).translate(0, s.h, -s.hz + 1.9), q, k === 'stone' ? {} : thin); continue; }
      // the great WALL and the two wings: buttresses, tall blind arches, bands of gold and blue
      L.body(block(s.hx, s.h, s.hz, { r: 0.2, batter: 0.02, lip: 0.12 }), m.stone, s.x, 0, s.z);
      L.sides(s.hx, s.hz, (i, W, half) => { const wing = s.k === 'wing', y0 = wing ? 1 : top + 0.4, hh = wing ? 9 : 13;
        W(B(half * 2 + 0.2, 0.5, 0.3), m.trim, 0, s.h - 1.6); W(B(half * 2 + 0.2, 1.1, 0.2), m.tile, 0, s.h - 2.6);
        for (let t = -half + 2.2; t <= half - 2; t += (half * 2 - 4.4) / Math.round((half * 2 - 4.4) / 4.6)){ if (!wing && Math.abs(t) < 6) continue; W(archPanel(2, hh), m.dark, t, y0, 0.04); W(archFrame(2, hh, 0.34, 0.34), m.pale, t, y0, 0); W(archPanel(0.9, hh * 0.5), m.lamp, t, y0 + hh * 0.2, 0.06); }
      }, [3]);
      if (s.k === 'wall'){ const at = -s.hz, D = F.door, S = L.S, T = g => g.rotateY(PI).translate(0, top, at - 0.05);
        S(T(archPanel(D.w, D.h, 20)), m.lamp, flat); S(T(archFrame(D.w, D.h, 1, 0.7, 20)), m.pale); S(T(archFrame(D.w + 2, D.h + 1, 0.3, 0.8, 20)), m.gold, thin); S(T(archFrame(D.w - 1, D.h - 0.5, 0.18, 0.2, 20)), m.goldD, flat);
        S(new THREE.RingGeometry(1.5, 1.9, 32).rotateY(PI).translate(0, 20.4, at - 0.2), m.gold, flat); S(gem(1.1).rotateY(PI).translate(0, 20.4, at - 0.22), m.kyber, flat); }
    }
    // the temple rising behind its front, past the edge of the ground: three tiers, a lantern tower, four spires
    for (const [hx, hz, y0, h] of [[34, 14, 0, 30], [24, 11, 30, 12], [14, 8, 42, 14]]){ L.body(block(hx, h, hz, { r: 0.4, batter: 0.05, lip: 0.2 }), m.stone, 0, y0, 136); L.S(B(hx * 2 + 0.4, 0.8, hz * 2 + 0.4, 0, h - 2, 0), m.gold, thin); L.S(B(hx * 2 + 0.3, 1.6, hz * 2 + 0.3, 0, h - 3.6, 0), m.tile, thin);
      L.sides(hx, hz, (i, W, half) => { for (let t = -half + 2.6; t < half - 2; t += 4.4){ W(archPanel(1.9, h * 0.5), m.dark, t, h * 0.2, 0.1); W(archFrame(1.9, h * 0.5, 0.3, 0.3), m.pale, t, h * 0.2, 0.05); } }, [3]); }
    L.body(turned([[6, 0], [5.4, 14], [6.2, 15], [6.2, 16], [4.6, 17], [4.2, 23], [0.2, 38]], 12), m.pale, 0, 56, 136); L.S(C(5.75, 5.75, 0.9, 0, 11, 0, 12), m.gold, thin); L.S(C(4.5, 4.6, 3.4, 0, 19.8, 0, 12), m.lamp, flat); L.S(new THREE.OctahedronGeometry(1.1).scale(1, 2.2, 1).translate(0, 39.5, 0), m.kyber, flat);
    for (const [x, z, k] of [[-29, 127, 1], [29, 127, 1], [-46, 132, 0.8], [46, 132, 0.8]]){ L.body(turned([[4, 0], [3.4, 40], [3.9, 41], [3.9, 42.4], [2.6, 43.4], [2.4, 47], [0.1, 60]], 10).scale(k, k, k), m.pale, x, 0, z); L.S(C(3.7, 3.7, 1, 0, 38, 0, 10).scale(k, k, k), m.gold, thin); L.S(C(3.75, 3.75, 2, 0, 35.6, 0, 10).scale(k, k, k), m.tile, thin); }
  },

  /* ---------------- water ---------------- */
  river(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal; loose(L, 0, 0, S => {
      const rb = (w, y, wob, mat) => S(ribbon(p.pts, w, y, wob, p.from, p.to), mat, flat);
      rb(p.w + 1.5, 0.035, 0.45, K.M(g.bank)); rb(p.w + 0.35, 0.06, 0.3, K.M(g.foam)); rb(p.w, 0.085, 0.3, K.M(g.water)); rb(p.w * 0.55, 0.11, 0.35, K.M(g.waterD));
      for (let i = 0; i < p.pts.length - 1; i++){ const [x, z] = p.pts[i], [x1, z1] = p.pts[i + 1], a = Math.atan2(x1 - x, z1 - z);
        for (let k = 0; k < 2; k++){ const o = (R() - 0.5) * p.w * 1.6, t = R(), l = 0.8 + R() * 1.6; S(new THREE.PlaneGeometry(0.1 + R() * 0.08, l).rotateX(-PI / 2).rotateY(a).translate(x + (x1 - x) * t + Math.cos(a) * o, 0.135, z + (z1 - z) * t - Math.sin(a) * o), K.M(g.foam), flat); }
        const s = R() < 0.5 ? 1 : -1, e = p.w + 0.9 + R() * 0.8, ex = x + Math.cos(a) * e * s, ez = z - Math.sin(a) * e * s; if (R() < 0.55) rubble(S, m.rock, R, ex, ez, 0.7, 3, 0, 1.1); else if (R() < 0.6) reeds(S, m.leaf, R, ex, ez, 7);
        if (R() < 0.3) rubble(S, m.rockD, R, x + (R() - 0.5) * 4, z + (R() - 0.5) * 3, 0.5, 2, 0.05, 1.3); }
    });
  },
  lake(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal; loose(L, p.x, p.z, S => {
      S(oval(p.a + 1.9, p.b + 1.9, 0.045, 0.02, 1), K.M(g.bank), flat); S(oval(p.a + 0.5, p.b + 0.5, 0.07, 0.02, 1), K.M(g.foam), flat); S(oval(p.a, p.b, 0.1, 0.02, 1), K.M(g.water), flat); S(oval(p.a * 0.8, p.b * 0.78, 0.125, 0.04, 2), K.M(g.waterD), flat);
      for (let i = 0; i < 46; i++){ const a = R() * 6.28, d = Math.sqrt(R()) * 0.92; S(new THREE.PlaneGeometry(1 + R() * 2.4, 0.1).rotateX(-PI / 2).translate(Math.cos(a) * p.a * d, 0.15, Math.sin(a) * p.b * d), K.M(g.foam), flat); }
      for (let i = 0; i < 26; i++){ const a = R() * 6.28; if (R() < 0.5) reeds(S, m.leaf, R, Math.cos(a) * (p.a + 0.6), Math.sin(a) * (p.b + 0.6), 9); else rubble(S, m.rock, R, Math.cos(a) * (p.a + 1), Math.sin(a) * (p.b + 1), 0.9, 4, 0, 1.4); }
      for (let i = 0; i < 16; i++){ const a = R() * 6.28, d = 0.7 + R() * 0.24, r = 0.3 + R() * 0.4; S(new THREE.CircleGeometry(r, 9, 0.3, 5.7).rotateX(-PI / 2).translate(Math.cos(a) * p.a * d, 0.16, Math.sin(a) * p.b * d), m.leaf, flat); }
    });
  },
  bridge(p, L){
    const { m } = L, R = rng(p.s); BRIDGE.forEach(([f, h], i) => { L.body(B(p.w * 2, 0.32, p.len * f, 0, h - 0.16, 0), i % 2 ? m.pale : m.stone, p.x, 0, p.z, thin); });
    const S = L.S; for (const s of [-1, 1]){ for (let i = 0; i < 9; i++){ const t = (i / 8 - 0.5) * (p.len - 1), h = 0.72 - Math.abs(i - 4) * 0.1; if (i === 6 && s > 0) continue; S(block(0.24, 0.5, 0.7, { r: 0.08 }).translate(s * (p.w - 0.12), h - 0.05, t), i % 3 ? m.stone : m.stoneD, thin); } for (const e of [-1, 1]){ S(block(0.45, 1.5, 0.45, { r: 0.1 }).translate(s * (p.w + 0.1), 0, e * (p.len / 2 - 0.3)), m.stoneD); S(new THREE.OctahedronGeometry(0.24).translate(s * (p.w + 0.1), 1.85, e * (p.len / 2 - 0.3)), m.kyber, flat); } }
    rubble(S, m.rock, R, 0, 0, 4, 9, 0, 1.4);
  },

  /* ---------------- what grows ---------------- */
  pine(p, L){
    const { m, K } = L, R = rng(p.s), t = low() ? 3 : 5, g = L.pal; L.body(C(0.12, 0.42, p.h * 0.85, 0, p.h * 0.42, 0, 7), m.bark, p.x, 0, p.z);
    L.S(cedar(p.r, p.h * 0.84, p.s % 9973, t).rotateY(R() * 6).translate(0, p.h * 0.2, 0), K.M([g.leaf, g.pine, g.pineD][R() * 3 | 0])); for (let i = 0; i < 4; i++){ const a = R() * 6.28; L.S(new THREE.ConeGeometry(0.16, 1, 4).rotateX(1.25).rotateY(a).translate(Math.sin(a) * 0.55, 0.1, Math.cos(a) * 0.55), m.bark, flat); }
  },
  broadleaf(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal, h = p.h; L.body(mergeGeometries([C(0.3, 0.5, h * 0.55, 0, h * 0.27, 0, 8), ...[0, 2.1, 4.2].map(a => C(0.1, 0.22, h * 0.36, 0, h * 0.18, 0, 6).rotateX(0.6).rotateY(a + R()).translate(0, h * 0.45, 0))]), m.bark, p.x, 0, p.z);
    const pick = [g.leaf, g.leafL, g.blossom][R() < 0.12 ? 2 : R() * 2 | 0]; for (let i = 0; i < 6; i++){ const a = i * 1.26 + R(), d = i ? p.r * 0.52 : 0, q = p.r * (i ? 0.5 + R() * 0.16 : 0.72); L.S(new THREE.IcosahedronGeometry(q, 1).scale(1, 0.78, 1).rotateY(R() * 3).translate(Math.cos(a) * d, h * (i ? 0.7 : 0.86) + R() * 0.7, Math.sin(a) * d), K.M(pick)); }
  },
  flowers(p, L){
    if (low()) return; const { K } = L, R = rng(p.s), g = L.pal, c = [g.flower1, g.flower2, g.flower3]; loose(L, p.x, p.z, S => { for (let i = 0; i < p.n; i++){ const a = R() * 6.28, d = p.r * Math.sqrt(R()), h = 0.26 + R() * 0.3, x = Math.cos(a) * d, z = Math.sin(a) * d; S(new THREE.ConeGeometry(0.03, h, 3).translate(x, h / 2, z), L.m.leaf, flat); S(new THREE.OctahedronGeometry(0.09 + R() * 0.05).scale(1, 0.6, 1).translate(x, h, z), K.M(c[(d * 0.7 + R()) % 3 | 0]), flat); } });
  },
  knoll(p, L){
    const { m, K } = L, R = rng(p.s); if (p.rock){ L.body(hill(p.a, p.h, p.b, p.s % 977), m.rock, p.x, 0, p.z); for (let i = 0; i < 6; i++){ const a = i * 1.05 + R(), s = 0.6 + R(); L.S(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 1).rotateY(R() * 3).translate(Math.cos(a) * p.a * 0.95, 0.2, Math.sin(a) * p.b * 0.95), m.rockD, thin); } return; }
    L.body(new THREE.SphereGeometry(1, 28, 9, 0, PI * 2, 0, PI / 2).scale(p.a, p.h, p.b), K.M(L.pal.grass), p.x, 0, p.z, flat); if (R() < 0.7){ const a = R() * 6.28; rubble(L.S, m.rock, R, Math.cos(a) * p.a * 0.9, Math.sin(a) * p.b * 0.9, 1.2, 5, 0.2, 1.8); }
  },

  /* ---------------- rock ---------------- */
  crag(p, L){
    const { m, K } = L, R = rng(p.s); L.body(butte(p.r * 0.98, p.h, p.s % 991, { slim: 0.35, seg: 16, flat: 1, skirt: 0.12 }), m.rock, p.x, 0, p.z); rubble(L.S, m.rockD, R, 0, 0, p.r * 1.4, 4, 0, 1.4); if (p.h > 2) L.S(new THREE.IcosahedronGeometry(p.r * 0.62, 1).scale(1, 0.16, 1).translate(0, p.h, 0), K.M(L.pal.grass), flat);
  },
  den(p, L){
    const { m } = L, R = rng(p.s); for (const [dx, dz, r, h] of DEN) L.body(butte(r * 1.02, h, (p.s + dx * 7 | 0) % 991, { slim: 0.5, seg: 22, flat: 1, skirt: 0.25 }), m.rock, p.x + dx, 0, p.z + dz);
    L.body(butte(8.5, 12, 77, { slim: 0.3, seg: 24, flat: 0.6, skirt: 0.1 }), m.rockD, p.x, 0, p.z - 6.6); L.body(mergeGeometries([[-3.4, 7, 2.6, 0.2], [0.4, 7.6, 3.1, -0.15], [4, 6.9, 2.5, 0.3]].map(([x, y, r, q]) => new THREE.DodecahedronGeometry(r, 0).scale(1.25, 0.72, 1).rotateY(q * 4).rotateZ(q).translate(x, y, 0.6))), m.rock, p.x, 0, p.z); L.S(archPanel(10.4, 7, 12).translate(0, 0, 0.2), m.dark, flat); for (let i = 0; i < 7; i++) L.S(new THREE.ConeGeometry(0.22 + R() * 0.2, 1 + R() * 1.3, 5).rotateX(PI).translate(-3.6 + i * 1.2, 5, 1.6 + R() * 0.8), m.rockD, thin);
    for (let i = 0; i < 9; i++){ const x = (R() - 0.5) * 9, z = 3 + R() * 5, a = R() * 3; L.S(C(0.06, 0.08, 0.8 + R(), 0, 0, 0, 5).rotateZ(PI / 2).rotateY(a).translate(x, 0.08, z), m.pale, flat); }   // old bones
    rubble(L.S, m.rockD, R, 0, 3, 7, 12, 0, 1.6);
  },
  // THE SEEING STONE as Tython has it: a low dome of worn rock, and a ring of tall stones curving in over it like fingers
  seeing(p, L){
    const { m, K } = L, R = rng(p.s); L.body(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2).scale(p.r * 1.05, 1, p.r * 1.05).translate(0, p.base - 0.08, 0), m.statue, p.x, 0, p.z);
    const S = L.S; S(new THREE.RingGeometry(p.r * 1.3, p.r * 1.42, 40).rotateX(-PI / 2).translate(0, p.base - 0.05, 0), K.M(L.pal.kyberD), flat); for (let i = 0; i < 8; i++) S(gem(0.13).rotateX(-0.75).translate(0, p.base + 0.62, p.r * 0.78).rotateY(i / 8 * PI * 2), K.M(L.pal.kyberD), flat);
    for (const [x, z, y, h] of HENGE){
      const a = Math.atan2(-x, -z), P = [], I = [], n = 7, N = 5;
      for (let k = 0; k <= N; k++){ const t = k / N, r = 0.95 - t * 0.62; for (let i = 0; i < n; i++){ const q = i / n * PI * 2; P.push(Math.cos(q) * r * 1.15 * (0.94 + R() * 0.12), t * h, t * t * 1.9 + Math.sin(q) * r * 0.62); } }
      for (let j = 0; j < N; j++) for (let i = 0; i < n; i++){ const c = j * n + i, d = j * n + (i + 1) % n; I.push(c, c + n, d, d, c + n, d + n); }
      for (let i = 1; i < n - 1; i++) I.push(N * n, N * n + i + 1, N * n + i);
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
      L.body(g.rotateY(a), m.stoneD, p.x + x, y - 0.25, p.z + z);
      for (let i = 0; i < 4; i++){ const yy = 1.6 + i * 0.75, t = yy / h; L.S(gem(0.2 - i * 0.02).rotateX(-t * 0.5).translate(0, yy, t * t * 1.9 + (0.95 - t * 0.62) * 0.62 + 0.03).rotateY(a), K.M(L.pal.kyberD), flat); }
      rubble(L.S, m.rock, R, 0, 0, 1.6, 3, 0.1, 1.2);
    }
  },
  waterfall(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal;
    const sheet = (w, z, mats, n, k) => { for (let i = 0; i < n; i++){ const x = -w + (i + 0.5) * w * 2 / n + (R() - 0.5) * 0.4, h = p.h * (0.985 + R() * 0.015), q = new THREE.PlaneGeometry(w * 2 / n * k * (0.6 + R() * 0.8), h, 1, 7), a = q.attributes.position;
      for (let j = 0; j < a.count; j++){ const t = 0.5 - a.getY(j) / h; a.setX(j, a.getX(j) * (0.55 + t * 0.75)); a.setZ(j, t * t * 1.6 - (t < 0.08 ? 1.6 : 0)); } q.computeVertexNormals(); L.S(q.translate(x, h / 2, z + R() * 0.25), mats[i % mats.length], flat); } };
    loose(L, p.x, p.z, () => {}); sheet(p.w, 0.6, [K.M(g.fall)], 5, 2); sheet(p.w, 1.0, [K.M(g.foam), K.M(g.fall), K.M(g.foam)], 11, 1.1); sheet(p.w * 0.95, 1.4, [K.M(g.water)], 6, 0.22);
    for (let i = 0; i < 30; i++) L.S(new THREE.IcosahedronGeometry(0.5 + R() * 1.0, 1).scale(1.3, 0.7, 1).translate((R() - 0.5) * p.w * 2.4, 0.15 + R() * 0.7, 2.2 + R() * 2.6), K.M(g.foam), flat);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.S(butte(1.4 + R(), p.h * (0.3 + R() * 0.5), i * 31 + 5 + s, { slim: 0.7, seg: 12, flat: 1, skirt: 0.2 }).translate(s * (p.w + 1.2 + i * 0.9), 0, 0.6 + (3 - i) * 0.5), m.rock, thin);
    rubble(L.S, m.rockD, R, 0, 4.5, 6, 14, 0, 2.4);
  },
  namestone(p, L){
    const { m } = L, w = 0.4, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, p.h - w); s.absarc(0, p.h - w, w, 0, PI, false); s.closePath(); L.body(new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.11).rotateY(-PI / 2), p.s & 1 ? m.stone : m.pale, p.x, 0, p.z);
    const S = L.S, T = g => g.translate(0, 0, 0.125).rotateY(-PI / 2); if (!p.blank){ S(T(new THREE.RingGeometry(0.12, 0.17, 12).translate(0, p.h - w, 0)), m.goldD, flat); for (let i = 0; i < 3; i++) S(T(new THREE.PlaneGeometry(0.5 - i * 0.1, 0.045).translate(0, p.h - 0.72 - i * 0.12, 0)), m.dark, flat); } S(B(0.5, 0.16, 1.05, 0, 0.08, 0), m.stoneD, flat);
  },
  hearth(p, L){
    const { m } = L, R = rng(p.s); L.body(C(p.r, p.r * 1.03, 0.5, 0, 0.25, 0, 20), m.stoneD, p.x, 0, p.z); const S = L.S, r = p.r * 0.55; S(turned([[r * 1.1, 0.5], [r, 0.9], [r * 1.08, 1.2], [r * 0.8, 1.2], [r * 0.7, 0.8], [0, 0.78]], 14), m.stone); S(C(r * 1.02, r * 1.02, 0.14, 0, 0.98, 0, 14), m.goldD, flat); rubble(S, m.dark, R, 0, 0, r * 0.6, 10, 0.8, 0.8); S(agave(0.5, 3, 9).translate(p.r * 0.8, 0.5, 0.4), m.leaf, flat);
  },
  plantring(p, L){
    const { m, K } = L, R = rng(p.s); loose(L, p.x, p.z, S => { S(new THREE.CircleGeometry(p.r, 18).rotateX(-PI / 2).translate(0, 0.03, 0), K.M(L.pal.soil), flat); const n = 11; for (let i = 0; i < n; i++){ const a = i / n * PI * 2; S(new THREE.DodecahedronGeometry(0.2 + R() * 0.08, 0).scale(1.2, 0.75, 0.9).rotateY(-a + PI / 2).translate(Math.cos(a) * p.r, 0.08, Math.sin(a) * p.r), i % 3 ? m.stone : m.pale, {}); } });
  },
};

/* A THO YOR: one of the nine great ships that brought the first Force users to Tython and never left. A stepped double
   pyramid of dark stone, a sigil lit on each face, hanging in the air. ~46 m across; its waist at the group's own zero
   (game/valley.js hangs it and turns it) */
export function thoYor(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), m = { a: K.M(pal.shipStone), b: K.M(pal.shipStoneD), gold: K.M(pal.goldD), lit: K.G(pal.shipLight) };
  const pyr = (top, foot, h, y) => new THREE.CylinderGeometry(top, foot, h, 4, 1).rotateY(PI / 4).translate(0, y + h / 2, 0);
  for (const [foot, top, h, y] of [[33, 24, 9, 1.4], [22.6, 14, 9, 10.8], [12.6, 5, 8.4, 20.2], [3.8, 0.1, 6, 29]]) S(pyr(top, foot, h, y), m.a, thin);
  for (const [foot, top, h, y] of [[19, 31, 13, -14.4], [6, 17.6, 13, -27.8], [0.1, 4.6, 9, -37.2]]) S(pyr(top, foot, h, y), m.b, thin);
  S(pyr(34, 34, 2.8, -1.4), m.b, thin); for (const [r, y] of [[34.3, -0.2], [23.4, 10.4], [13.2, 19.8], [4.2, 28.6], [18.4, -14.6], [5.2, -28]]) S(pyr(r, r, 0.45, y), y > 0 ? m.gold : m.lit, flat);
  const tilt = Math.atan2(9 * Math.SQRT1_2, 9);   // (how far a face leans back from upright)
  for (let i = 0; i < 4; i++){
    const T = (q, y, out) => S(q.rotateX(-tilt).translate(0, y, out).rotateY(i * PI / 2), m.lit, flat), o1 = (33 + 24) / 2 * Math.SQRT1_2 + 0.35, o2 = (22.6 + 14) / 2 * Math.SQRT1_2 + 0.35;
    T(new THREE.RingGeometry(3, 3.5, 32), 6, o1); T(new THREE.RingGeometry(1.4, 1.75, 24), 6, o1); T(new THREE.PlaneGeometry(0.4, 7), 15.3, o2);
    for (const s of [-1, 1]){ T(new THREE.PlaneGeometry(7, 0.34).translate(s * 8.4, 0, 0), 6, o1); T(new THREE.PlaneGeometry(0.34, 3).translate(s * 11.8, 1.2, 0), 6, o1); T(new THREE.PlaneGeometry(0.3, 4.4).translate(s * 3, -0.8, 0), 15.3, o2); }
  }
  S.done(0, 0, 0); return live(g, 'tho-yor');
}
/* the tower of rock it hangs over, temples built into its top: as far off as the peaks, so the valley's fog leaves it alone */
export function towerRock(pal, r, h){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), m = { rock: K.M(pal.towerRock), stone: K.M(pal.stoneD), gold: K.M(pal.goldD), lamp: K.G(pal.lamp) };
  S(butte(r, h, 41, { slim: 0.55, seg: 30, flat: 1, skirt: 0.4 }), m.rock); for (const [a, q, k] of [[0.6, 1.5, 0.55], [2.4, 1.7, 0.4], [4.4, 1.35, 0.7]]) S(butte(r * 0.6, h * k, a * 90 | 0, { slim: 0.6, seg: 18, flat: 1, skirt: 0.3 }).translate(Math.cos(a) * r * q, 0, Math.sin(a) * r * q), m.rock);
  for (const [q, y, t] of [[r * 0.72, h - 2, 5], [r * 0.52, h + 3, 4], [r * 0.3, h + 7, 4]]){ S(C(q * 0.92, q, t, 0, y + t / 2, 0, 9), m.stone); S(C(q * 0.96, q * 0.96, 0.6, 0, y + t, 0, 9), m.gold, flat); for (let i = 0; i < 9; i++) S(new THREE.PlaneGeometry(0.9, t * 0.5).translate(0, y + t * 0.5, q * 0.93).rotateY((i + 0.5) / 9 * PI * 2), m.lamp, flat); }
  S.done(0, 0, 0); return live(g, 'tower-rock');
}
function live(g, name){
  g.traverse(o => { if (o.material) o.material.fog = false; o.castShadow = o.receiveShadow = false; o.userData.noBake = o.userData.noLens = o.userData.passThrough = true; }); g.name = name;
  return g;
}
/* A TREE OF THE YOUNG GROVE, `k` how grown it is (1: head height and a half): everyone's is a little different (`seed`), a named
   stone at its foot; `ribbon` ties one round it, `iron` makes it the clan's ironwood. Its foot at the group's own zero (game/valley.js) */
export function groveTree(pal, seed, k, { ribbon, iron } = {}){
  const g = new THREE.Group(), top = new THREE.Group(), K = remodelKit(top, pal), R = rng(seed * 131 + 7), S = K.sheaf(), h = 2.2 * k, bark = K.M(iron ? pal.shipStoneD : pal.bark);
  const [a, b] = iron ? [pal.pine, pal.pineD] : [[pal.leafL, pal.leaf], [pal.blossom, pal.blossomL ?? pal.blossom], [pal.amber, pal.leafL]][seed % 3];
  S(C(0.07 * k, 0.15 * k, h, 0, h / 2, 0, 7), bark, thin); for (let i = 0; i < 4; i++) S(C(0.03 * k, 0.06 * k, 0.9 * k, 0, 0.45 * k, 0, 5).rotateX(0.8).rotateY(i * 1.6 + R()).translate(0, h * 0.62, 0), bark, flat);
  // one crown of clumps that sit in each other, the lit ones on top
  for (let i = 0; i < 9; i++){ const t = i / 9, q = i * 2.4 + R(), r = 0.72 * (1 - t * 0.55) * k; S(new THREE.IcosahedronGeometry((0.62 - t * 0.12 + R() * 0.1) * k, 1).scale(1.12, 0.78, 1.12).rotateY(R() * 3).translate(Math.sin(q) * r, h + (0.02 + t * 0.95) * k, Math.cos(q) * r), K.M(i < 3 ? b : a), i < 6 ? thin : flat); }
  if (ribbon){ S(C(0.13 * k, 0.14 * k, 0.12, 0, h * 0.36, 0, 8), K.M(pal.red), flat); for (const s of [-1, 1]) S(new THREE.PlaneGeometry(0.1, 0.5).rotateZ(s * 0.3).translate(s * 0.1, h * 0.36 - 0.26, 0.15 * k), K.M(pal.red, THREE.DoubleSide), flat); }
  S.done(0, 0, 0);
  const F = new THREE.Group(), Q = remodelKit(F, pal), T = Q.sheaf(); T(block(0.32, 0.34, 0.16, { r: 0.05 }).rotateX(-0.25).translate(0, 0, 0.82), Q.M(pal.stoneD), thin); T(new THREE.PlaneGeometry(0.42, 0.05).rotateX(-0.25).translate(0, 0.22, 0.95), Q.M(pal.goldD), flat); T.done(0, 0, 0);
  g.add(top, F); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); g.userData.top = top; return g;
}
// what the ridgebacks left in the soft ground: a run of prints heading `a`, `hand` the last ones, too long for a paw
export function prints(pal, a, hand){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), m = K.M(pal.print);
  for (let i = 0; i < 7; i++){ const x = (i % 2 ? 0.32 : -0.32), z = -2.4 + i * 0.8, w = hand ? 0.34 : 0.17; S(new THREE.CircleGeometry(w, 9).rotateX(-PI / 2).scale(0.8, 1, hand ? 1.5 : 1).translate(x, 0.05, z), m, flat); for (let k = 0; k < 4; k++){ const q = (k - 1.5) * 0.42; S(new THREE.CircleGeometry(w * 0.34, 6).rotateX(-PI / 2).scale(0.7, 1, hand ? 2.6 : 1.1).translate(x + Math.sin(q) * w * 1.7, 0.055, z + Math.cos(q) * w * (hand ? 2.4 : 1.6)), m, flat); } }
  S.done(0, 0, 0); g.rotation.y = a; g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return g;
}
// the old blade: a broken hilt and a hand of dark steel, its point at the group's own zero
export function oldBlade(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(); S(B(0.12, 1.1, 0.035, 0, 0.55, 0), K.M(pal.metal), thin); S(B(0.46, 0.09, 0.12, 0, 1.12, 0), K.M(pal.goldD), thin); S(C(0.045, 0.05, 0.42, 0, 1.36, 0, 7), K.M(pal.woodD), thin); S(new THREE.OctahedronGeometry(0.08).translate(0, 1.6, 0), K.M(pal.goldD), flat);
  S.done(0, 0, 0); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return g;
}
// where a beast lies that you put down: stones heaped, its blade set in them
export function cairn(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), R = rng(5); for (let i = 0; i < 26; i++){ const t = i / 26, a = i * 2.4, r = 1.5 * (1 - t); S(new THREE.DodecahedronGeometry(0.42 - t * 0.12, 0).scale(1.2, 0.75, 1).rotateY(R() * 3).translate(Math.cos(a) * r, 0.15 + t * 1.1, Math.sin(a) * r), K.M(i % 3 ? pal.rock : pal.rockD), thin); }
  S.done(0, 0, 0); const b = oldBlade(pal); b.position.set(0, 2.5, 0); b.rotation.x = PI - 0.16; g.add(b); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return g;
}
/* A FORCE STORM's cloud, standing over one place: Tython's weather breaks where the balance does */
export function stormCloud(pal){
  const g = new THREE.Group(), R = rng(9), parts = [], lo = new THREE.Color(pal.stormD), mid = new THREE.Color(pal.storm), hi = new THREE.Color(pal.stormL), c = new THREE.Color();
  for (let i = 0; i < 64; i++){
    const t = i / 64, a = i * 2.4 + R(), r = 40 * Math.sqrt(t), s = (9 + R() * 6) * (1.15 - t * 0.7), y = (1 - t) * 13 * R() + R() * 4, P = new THREE.IcosahedronGeometry(s, 2).scale(1.25, 0.72, 1.1).rotateY(R() * 6).translate(Math.cos(a) * r, y, Math.sin(a) * r).toNonIndexed(), at = P.attributes.position, col = new Float32Array(at.count * 3);
    for (let k = 0; k < at.count; k++){ const h = (at.getY(k) + 7) / 26; c.copy(lo).lerp(mid, Math.min(1, Math.max(0, h * 2))).lerp(hi, Math.min(1, Math.max(0, h * 2 - 1))); c.toArray(col, k * 3); }
    P.setAttribute('color', new THREE.BufferAttribute(col, 3)); P.deleteAttribute('uv'); parts.push(P);
  }
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.name = 'force-storm'; g.add(m);
  // the rain under it, a grey-violet veil down to the ridge
  const v = new THREE.CylinderGeometry(26, 34, 50, 28, 1, true).translate(0, -25, 0), n = v.attributes.position, vc = new Float32Array(n.count * 4);
  for (let k = 0; k < n.count; k++){ mid.toArray(vc, k * 4); vc[k * 4 + 3] = n.getY(k) > -1 ? 0.42 : 0; }
  v.setAttribute('color', new THREE.BufferAttribute(vc, 4)); g.add(new THREE.Mesh(v, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; o.castShadow = false; }); return g;
}
// ASHLA AND BOGAN, the two moons the first Jedi took for the light and the dark: pale in the day sky, one lit, one nearly not
export function moons(){
  const g = new THREE.Group();
  for (const [r, x, y, z, lit, dark, o] of [[42, 135, 250, -480, 0xfffaf0, 0xb8c4d0, 1], [22, 258, 262, -450, 0x8c84a4, 0x6c7488, 0.85]]){
    const s = new THREE.SphereGeometry(r, 32, 20), n = s.attributes.normal, c = new Float32Array(n.count * 4), A = new THREE.Color(lit), D = new THREE.Color(dark), q = new THREE.Color(), R = rng(r);
    const sea = Array.from({ length: 7 }, () => new THREE.Vector3(R() - 0.5, R() - 0.5, R() * 0.8 + 0.2).normalize());
    for (let i = 0; i < n.count; i++){ const v = new THREE.Vector3().fromBufferAttribute(n, i), l = Math.min(1, Math.max(0, v.x * -0.75 + v.y * 0.45 + v.z * 0.2 + 0.35)); let k = l; for (const m of sea) if (v.dot(m) > 0.93) k *= 0.72; q.copy(D).lerp(A, k).toArray(c, i * 4); c[i * 4 + 3] = o * (0.12 + 0.88 * l); }
    s.setAttribute('color', new THREE.BufferAttribute(c, 4)); const m = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false })); m.position.set(x, y, z); g.add(m);
  }
  g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; o.castShadow = false; }); return g;
}
/* the ground a Force storm has stood over: burnt patches, soft at the edge. `k` 1 → 0 as the grass comes back (its material's opacity) */
export function burnt(pal, spots){
  const c = new THREE.Color(pal.burnt), parts = spots.map(([x, z, r], i) => { const R = rng(i * 7 + 3), p = new THREE.RingGeometry(0.01, r, 26, 4).rotateX(-PI / 2), at = p.attributes.position, col = new Float32Array(at.count * 4), wob = Array.from({ length: 27 }, () => 0.74 + R() * 0.4);
    wob[26] = wob[0]; for (let k = 0; k < at.count; k++){ const w = wob[k % 27], q = Math.floor(k / 27); at.setX(k, at.getX(k) * w); at.setZ(k, at.getZ(k) * w); c.toArray(col, k * 4); col[k * 4 + 3] = [0.92, 0.9, 0.8, 0.45, 0][q]; }
    p.setAttribute('color', new THREE.BufferAttribute(col, 4)); return p.translate(x, 0.035 + i * 0.004, z); });
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; m.userData.noBake = m.userData.passThrough = true; return m;
}
