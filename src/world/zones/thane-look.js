// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THANE'S LOOK: how each kind in zones/thane-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose tools it uses).
   Pictures over the same collision: keep to a piece's own bounds. The cedars and the rope roads are zones/thane-sets.js. */

import * as THREE from 'three';
import { B, C, block, rubble } from './zone-look.js';
import { archPanel, turned, merlons, agave, rng } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { FELLER } from './thane-kit.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const loose = (L, x, z, f) => { L.end(); L.S = L.K.sheaf(); L.at = [x, 0, z]; f(L.S); };
const hull = (r, seed, n = 14) => { const R = rng(seed), P = []; for (let i = 0; i < n; i++){ const a = i / n * PI * 2, k = r * (0.93 + 0.14 * R()); P.push([Math.cos(a) * k, Math.sin(a) * k]); } return P; };
/* a prism of a ragged round, stood on its end: h tall, its foot spread */
function trunkBit(r, h, seed, foot = 1.3){
  const o = hull(r, seed), n = o.length, P = [], row = (y, k) => o.map(([x, z]) => [x * k, y, z * k]), rows = [row(0, foot), row(h * 0.32, 1.1), row(h, 1)];
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++){ const a = rows[j][i], b = rows[j][(i + 1) % n], c = rows[j + 1][i], d = rows[j + 1][(i + 1) % n]; P.push(...a, ...c, ...b, ...b, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const disc = (r, seed, y) => { const s = new THREE.Shape(hull(r, seed).map(([x, z]) => new THREE.Vector2(x, -z))); return new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(0, y, 0); };
// a sheet of roof from the ridge down one side: w half the span, l half as long
const pitch = (s, w, l, y, rise, t = 0.18) => { const d = Math.hypot(w, rise); return new THREE.BoxGeometry(d, t, l * 2).rotateZ(-s * Math.atan2(rise, w)).translate(s * w / 2, y + rise / 2, 0); };
const gable = (w, y, rise, z) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(0, rise); s.closePath(); return new THREE.ShapeGeometry(s).translate(0, y, z); };

export const THANE_LOOKS = {
  stump(p, L){
    const { m, K } = L, M = K.M, g = L.pal; L.body(trunkBit(p.r, p.h, p.s), m.bark, p.x, 0, p.z); const S = L.S, n = p.r > 6 ? 9 : 4;
    for (let i = 0; i < n; i++) S(disc(p.r * (1 - i / n), p.s, p.h + 0.01 + i * 0.012), M(i % 2 ? g.heartD : g.heart), flat);
    const R = rng(p.s); for (let i = 0; i < 5; i++){ const a = R() * 6.28, d = p.r * 1.3 + R() * 1.4; S(B(0.2 + R() * 0.5, 0.1, 0.5 + R() * 0.8).rotateY(R() * 3).translate(Math.cos(a) * d, 0.06, Math.sin(a) * d), M(g.heart), flat); }   // chips
  },
  log(p, L){
    const { m, K } = L, g = L.pal, T = q => q.rotateY(p.yaw), r = p.r; L.body(T(new THREE.CylinderGeometry(r * 0.88, r, p.len, 12, 3, true).rotateX(PI / 2).translate(0, r * 0.92, 0)), m.bark, p.x, 0, p.z); const S = L.S;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S(T(new THREE.CircleGeometry(r * (s > 0 ? 0.88 : 1) * (1 - i * 0.3), 12).rotateY(s > 0 ? 0 : PI).translate(0, r * 0.92, s * (p.len / 2 + i * 0.012))), K.M(i % 2 ? g.heartD : g.heart), flat);
    if (p.old){ const R = rng(p.s); S(T(new THREE.CylinderGeometry(r * 0.97, r * 1.02, p.len * 0.8, 9, 1, true, -1, 2).rotateX(-PI / 2).translate(0, r * 0.95, 0)), K.M(g.moss, THREE.DoubleSide), flat); for (let i = 0; i < 3; i++) S(T(agave(0.7, p.s % 97 + i, 7).translate((R() - 0.5) * r, r * 1.75, (R() - 0.5) * p.len * 0.7)), K.M(g.fern, THREE.DoubleSide), flat); }
  },
  boulder(p, L){
    const { m, K } = L, R = rng(p.s); L.body(new THREE.DodecahedronGeometry(p.r, 1).scale(1, 0.72, 1).rotateY(R() * 6).translate(0, p.r * 0.36, 0), m.rock, p.x, 0, p.z); if (p.r > 1) L.S(new THREE.SphereGeometry(p.r * 0.8, 9, 4, 0, PI * 2, 0, 1).scale(1, 0.72, 1).translate(0, p.r * 0.5, 0), K.M(L.pal.moss), flat); rubble(L.S, m.rockD, R, 0, 0, p.r * 1.3, 4);
  },
  fort(p, L){
    const { m, K } = L, R = rng(p.s), al = p.hx > p.hz; L.body(block(p.hx, p.h, p.hz, { r: 0.24, batter: 0.06, lip: 0.14 }), m.stoneD, p.x, 0, p.z); const S = L.S, l = al ? p.hx : p.hz, w = al ? p.hz : p.hx;
    for (let i = 0; i < 6; i++){ const t = (R() * 2 - 1) * l * 0.8, y = 0.6 + R() * (p.h - 1.4), k = 0.5 + R() * 0.8; for (const s of [-1, 1]) S(al ? B(k * 2, 0.7, 0.16, t, y, s * w) : B(0.16, 0.7, k * 2, s * w, y, t), i % 2 ? m.stone : m.stoneD, flat); }
    S(al ? B(l * 1.9, 0.22, w * 2.05, 0, p.h + 0.02, 0) : B(w * 2.05, 0.22, l * 1.9, 0, p.h + 0.02, 0), K.M(L.pal.moss), flat); for (let i = 0; i < 2; i++){ const t = (R() * 2 - 1) * l * 0.8, h = 0.8 + R() * p.h * 0.5, s = R() < 0.5 ? -1 : 1; S(al ? B(0.9, h, 0.12, t, p.h - h / 2, s * (w + 0.02)) : B(0.12, h, 0.9, s * (w + 0.02), p.h - h / 2, t), K.M(L.pal.moss), flat); }
    rubble(S, m.stone, R, 0, 0, l, 7, 0, 1.6);
  },
  keep(p, L){
    const { m, K } = L, { r, h } = p; L.body(turned([[r, 0], [r * 0.97, 1.2], [r * 0.93, h * 0.62], [r * 0.99, h * 0.72], [r * 0.99, h], [0, h]], 20), m.stoneD, p.x, 0, p.z); const S = L.S; S(merlons(r * 0.99, 1.4, 11, 6, 0.4).translate(0, h, 0), m.stone);
    for (const y of [h * 0.3, h * 0.6]) S(C(r * 0.99, r * 1.0, 0.34, 0, y, 0, 20), m.stone, flat); S(archPanel(1.8, 3).rotateY(PI / 2).translate(r + 0.03, 0, 0), m.dark, flat); for (const [a, y] of [[0.7, 6], [2.3, 8], [-1.4, 9.4], [3.6, 6.6], [1.6, 13.6]]) S(archPanel(0.5, 1.4).translate(0, y, r * 0.955).rotateY(a), m.dark, flat);
    const v = rng(9); for (let k = 0; k < 11; k++){ const l = 2 + v() * v() * 9; S(new THREE.PlaneGeometry(0.9, l).translate(0, h * 0.9 - l / 2, r + 0.03).rotateY(2.2 + k * 0.17), K.M(L.pal.moss, THREE.DoubleSide), flat); } rubble(S, m.stone, v, 0, 0, r + 1.4, 12, 0, 1.8);
  },
  cairn(p, L){ const { m } = L, R = rng(p.s); L.body(C(0.95, 1.25, 1.4, 0, 0.7, 0, 8), m.stoneD, p.x, 0, p.z); for (let i = 0; i < 4; i++) L.S(new THREE.DodecahedronGeometry(0.74 - i * 0.08, 0).scale(1.2, 0.5, 1).rotateY(R() * 3).translate(0, 1.5 + i * 0.4, 0), i % 2 ? m.stone : m.stoneD); L.S(C(0.8, 0.5, 0.3, 0, 2.95, 0, 9), m.metal); },
  cabin(p, L){
    const { m, K } = L, g = L.pal, al = p.hx > p.hz, w = al ? p.hz : p.hx, l = al ? p.hx : p.hz, T = q => al ? q.rotateY(PI / 2) : q, rise = w * 0.95, F = p.face; L.body(block(p.hx, p.h, p.hz, { r: 0.1, batter: 0, lip: 0.02 }), m.wood, p.x, 0, p.z); const S = L.S;
    for (const s of [-1, 1]) S(T(pitch(s, w + 0.7, l + 0.7, p.h - 0.62, rise + 0.7, 0.34)), K.M(p.roof ? g.thatchD : g.thatch)); for (const s of [-1, 1]) S(T(gable(w, p.h, rise, 0).rotateY(s > 0 ? 0 : PI).translate(0, 0, s * l)), m.woodD, flat); S(T(B(0.5, 0.36, l * 2 + 1.7, 0, p.h + rise + 0.18, 0)), m.woodD);
    for (let y = 0.45; y < p.h; y += 0.62) for (const s of [-1, 1]){ S(B(p.hx * 2 + 0.1, 0.09, 0.07, 0, y, s * p.hz), m.woodD, flat); S(B(0.07, 0.09, p.hz * 2 + 0.1, s * p.hx, y, 0), m.woodD, flat); } for (const a of [-1, 1]) for (const b of [-1, 1]) S(B(0.44, p.h + 0.1, 0.44, a * p.hx, p.h / 2, b * p.hz), m.woodD);
    S(B(1.7, 2.6, 0.16, 0, 1.3, F * (p.hz + 0.04)), m.dark, flat); S(B(0.62, 2.5, 0.1, 0.52, 1.25, F * (p.hz + 0.12)), m.woodD, flat); for (const s of [-1, 1]){ S(B(0.26, 2.9, 0.3, s * 0.98, 1.45, F * (p.hz + 0.06)), m.woodD); if (p.hx > 5){ S(B(1.4, 1.1, 0.1, s * 3.6, 1.95, F * (p.hz + 0.05)), m.dark, flat); S(B(1.7, 0.16, 0.24, s * 3.6, 1.32, F * (p.hz + 0.08)), m.woodD); } } S(B(2.3, 0.3, 0.34, 0, 2.95, F * (p.hz + 0.06)), m.woodD);
    if (p.porch){ S(B(p.hx * 2, 0.3, 2.6, 0, 0.15, F * (p.hz + 1.3)), m.wood); for (const s of [-1, 1]) S(B(0.22, 2.9, 0.22, s * (p.hx - 0.3), 1.5, F * (p.hz + 2.3)), m.woodD, thin); S(B(p.hx * 2 + 0.6, 0.18, 2.9, 0, 0, 0).rotateX(F * 0.2).translate(0, 3.15, F * (p.hz + 1.4)), K.M(g.thatch), { high: true }); S(B(1.8, 0.5, 0.5, -3.4, 0.55, F * (p.hz + 0.6)), m.woodD); S(C(0.8, 0.95, p.h + 4.4, p.hx * 0.6, (p.h + 4.4) / 2, -p.hz * 0.5, 7), m.stoneD); }
  },
  fence(p, L){ const { m } = L, al = p.hx > p.hz, l = al ? p.hx : p.hz; L.body(al ? B(l * 2, 0.12, 0.1, 0, 0.95, 0) : B(0.1, 0.12, l * 2, 0, 0.95, 0), m.wood, p.x, 0, p.z, thin); const S = L.S; S(al ? B(l * 2, 0.12, 0.1, 0, 0.5, 0) : B(0.1, 0.12, l * 2, 0, 0.5, 0), m.wood, thin); for (let t = -l; t <= l + 0.1; t += 2) S(al ? B(0.18, 1.25, 0.18, t, 0.62, 0) : B(0.18, 1.25, 0.18, 0, 0.62, t), m.woodD, thin); },
  furrow(p, L){ const { K } = L, g = L.pal, R = rng(p.s); loose(L, p.x, p.z, S => { S(B(p.len, 0.24, 0.9, 0, 0.08, 0), K.M(g.bank), flat); for (let t = -p.len / 2 + 0.4; t < p.len / 2; t += 0.62) S(new THREE.ConeGeometry(0.3 + R() * 0.14, 0.7 + R() * 0.5, 5).rotateX((R() - 0.5) * 0.4).translate(t, 0.5, (R() - 0.5) * 0.2), K.M(p.k % 3 ? g.crop : g.leafL), flat); }); },
  pavilion(p, L){
    const { m, K } = L, g = L.pal, al = p.hx > p.hz, w = al ? p.hz : p.hx, l = al ? p.hx : p.hz, T = q => al ? q.rotateY(PI / 2) : q, c = K.M(p.s % 2 ? g.hide : g.hideD, THREE.DoubleSide), y = 1.5, rise = p.h - y; L.body(B(p.hx * 1.94, y, p.hz * 1.94, 0, y / 2, 0), c, p.x, 0, p.z); const S = L.S;
    for (const s of [-1, 1]){ S(T(pitch(s, w + 0.25, l + 0.3, y - 0.1, rise, 0.1)), c); S(T(gable(w * 0.97, y, rise, 0).rotateY(s > 0 ? 0 : PI).translate(0, 0, s * l * 0.97)), c, flat); S(T(bar([0.9, 0, s * (l + 0.2)], [-0.4, p.h + 0.9, s * (l + 0.2)], 0.14)), m.woodD, thin); S(T(bar([-0.9, 0, s * (l + 0.2)], [0.4, p.h + 0.9, s * (l + 0.2)], 0.14)), m.woodD, thin); }
    S(T(B(1.3, 2, 0.1, 0, 1, l * 0.98)), m.dark, flat); for (let i = -1; i < 2; i++) S(T(bar([-w - 0.3, y - 0.2, i * l * 0.7], [0, p.h + 0.05, i * l * 0.7], 0.09)), m.woodD, flat), S(T(bar([w + 0.3, y - 0.2, i * l * 0.7], [0, p.h + 0.05, i * l * 0.7], 0.09)), m.woodD, flat);
  },
  rack(p, L){ const { m, K } = L, g = L.pal; L.body(bar([-p.hx, 0, 0], [-p.hx, 2.7, 0], 0.16), m.woodD, p.x, 0, p.z, thin); const S = L.S; S(bar([p.hx, 0, 0], [p.hx, 2.7, 0], 0.16), m.woodD, thin); S(B(p.hx * 2 + 0.6, 0.14, 0.14, 0, 2.55, 0), m.woodD, thin); for (let i = 0; i < 3; i++) S(new THREE.PlaneGeometry(p.hx * 0.56, 1.7 - (i % 2) * 0.3, 2, 3).translate((i - 1) * p.hx * 0.64, 1.62, 0.04), K.M([g.hide, g.hideD, g.barkD][(p.s + i) % 3], THREE.DoubleSide), thin); },
  cage(p, L){
    const { m } = L, { hx, hz, h } = p; L.body(B(hx * 2, 0.34, hz * 2, 0, 0.36, 0), m.woodD, p.x, 0, p.z); const S = L.S; for (const s of [-1, 1]) S(B(hx * 2.3, 0.24, 0.26, 0, 0.12, s * hz * 0.7), m.metalD);
    S(B(hx * 2.04, 0.2, hz * 2.04, 0, h, 0), m.metalD, thin); for (const a of [-1, 1]) for (const b of [-1, 1]) S(B(0.22, h, 0.22, a * hx, h / 2 + 0.2, b * hz), m.metalD, thin); const n = Math.round(hx * 2 / 0.62), q = Math.round(hz * 2 / 0.62);
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) S(B(0.08, h - 0.4, 0.08, -hx + i * hx * 2 / n, h / 2 + 0.3, s * hz), m.metal, thin); for (let i = 1; i < q; i++) for (const s of [-1, 1]) S(B(0.08, h - 0.4, 0.08, s * hx, h / 2 + 0.3, -hz + i * hz * 2 / q), m.metal, thin); S(B(hx * 2, 0.12, 0.14, 0, h * 0.55, hz), m.metalD, thin); S(B(0.5, 0.6, 0.24, 0, h * 0.55, hz + 0.06), m.gold);
  },
  campfire(p, L){ const { m } = L, R = rng(p.s); L.body(C(0.5, 0.7, 0.2, 0, 0.08, 0, 9), m.dark, p.x, 0, p.z); const S = L.S; for (let i = 0; i < 9; i++){ const a = i / 9 * PI * 2; S(new THREE.DodecahedronGeometry(0.2 + R() * 0.08, 0).translate(Math.cos(a) * 0.78, 0.1, Math.sin(a) * 0.78), m.rockD); } for (const a of [0.3, 1.4, 2.5]) S(C(0.08, 0.1, 1.2, 0, 0, 0, 6).rotateX(PI / 2 - 0.25).rotateY(a).translate(0, 0.24, 0), m.woodD); for (const [r, h, x] of [[0.34, 1.2, 0], [0.2, 0.8, 0.2]]) S(turned([[0, 0], [r, h * 0.25], [r * 0.6, h * 0.6], [0, h]], 6).translate(x, 0.2, 0), m.fire, flat); for (let i = 0; i < 4; i++) S(C(0.3, 0.34, 2, 0, 0, 0, 8).rotateZ(PI / 2).rotateY(i * PI / 2 + 0.4).translate(Math.sin(i * PI / 2 + 0.4) * 3, 0.28, Math.cos(i * PI / 2 + 0.4) * 3), m.wood); },
  feller(p, L){
    const { m, K } = L, g = L.pal, [tl, tr, body, cab, mast] = FELLER, bx = ([x, y, z, hx, h, hz], k = 0) => block(hx + k, h, hz + k, { r: 0.4, batter: 0.12, lip: 0.1 }).translate(x, y, z);
    L.body(bx(body), m.imp, p.x, 0, p.z); const S = L.S; for (const t of [tl, tr]){ S(bx(t), m.impD); for (let z = -8; z <= 8; z += 1.3) S(B(3.7, 0.3, 0.5, t[0], 3.45, z), m.metalD, flat); for (let z = -7; z <= 7; z += 3.5) for (const s of [-1, 1]) S(C(1.2, 1.2, 0.3, 0, 0, 0, 12).rotateZ(PI / 2).translate(t[0] + s * 1.75, 1.6, z), m.metal, flat); }
    S(bx(cab), m.impM); S(B(8.6, 1.5, 0.3, 0, 10.6, -0.7), m.lamp, flat); S(bx(mast), m.metalD); S(bar([-3.2, 15.6, -4], [0, 15, -3], 1.4), m.metalD); S(bar([0, 14.8, -2], [0, 14.6, -21], 2, 1.6), m.imp); S(bar([-3.2, 16.6, -4], [0, 15.4, -20], 0.3), m.metal, flat);
    // the saw: a disc as tall as a house, held out in front on its edge
    const T = q => q.translate(0, 7.4, -22); S(T(C(6.6, 6.6, 0.24, 0, 0, 0, 40).rotateX(PI / 2)), m.metal); for (let i = 0; i < 30; i++) S(T(new THREE.ConeGeometry(0.5, 1.1, 3).translate(0, 7, 0).rotateZ(i / 30 * PI * 2)), m.metal, flat); S(T(C(1.6, 1.6, 0.9, 0, 0, 0, 16).rotateX(PI / 2)), m.red); for (const s of [-1, 1]) S(bar([s * 0.9, 14.6, -21], [s * 0.9, 7.4, -22], 0.6), m.impD);
    for (const s of [-1, 1]){ S(C(0.7, 0.8, 5, s * 3.4, 10.2, 6, 9), m.metalD); S(C(0.86, 0.86, 0.5, s * 3.4, 12.6, 6, 9), m.metal); for (let i = 0; i < 4; i++) S(B(0.2, 1.4, 2.4, s * 5.72, 5.2, -4.6 + i * 3), i % 2 ? m.red : m.impD, flat); } void K; void g;
  },
  rootarch(p, L){
    const { m, K } = L, R = rng(p.s), n = 13, pts = Array.from({ length: n }, (_, i) => { const a = -0.24 + i / (n - 1) * (PI + 0.48); return new THREE.Vector3(Math.sin(i * 1.7 + p.s) * p.r * 0.5, Math.sin(a) * p.R * (0.72 + 0.2 * R()), Math.cos(a) * p.R); }), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, p.r, 8).rotateY(p.yaw); L.body(g, m.bark, p.x, 0, p.z); const S = L.S;
    S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v => v.clone().multiplyScalar(1.02).add(new THREE.Vector3(p.r * 0.7, -0.4, 0)))), 16, p.r * 0.4, 5).rotateY(p.yaw), K.M(L.pal.barkD)); S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(3, -3).map(v => v.clone().add(new THREE.Vector3(0, p.r * 0.34, 0)))), 12, p.r * 0.78, 6).rotateY(p.yaw), K.M(L.pal.moss), flat);
  },
  saltstone(p, L){ const { m, K } = L; L.body(turned([[p.r, 0], [p.r * 1.02, 0.5], [p.r * 0.92, 1.06], [p.r * 0.7, 1.05], [p.r * 0.3, 0.6], [0, 0.54]], 14), K.M(L.pal.pale), p.x, 0, p.z); rubble(L.S, m.stone, rng(p.s), 0, 0, p.r + 1, 7); },
  hollow(){}, glowcap(){},   // (zones/thane-sets.js)
};
