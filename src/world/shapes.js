// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* SHAPES for the remodelled worlds (world/remodel.js, world/land.js): the forms a box can't give. Soft-cornered adobe
   blocks with leaning walls, arches, sagging cloth, turned pots, wind-cut buttes. Plain geometry, no materials: they go
   into the same Ink bake as everything else. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
export function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000; }

/* an ADOBE BLOCK in a box's bounds (hx, hz half-sizes, h tall, middle at the origin like a BoxGeometry): corners rounded
   to r, walls leaning in by `batter` toward the top, the top edge rolled over by `lip` */
export function roundBlock(hx, h, hz, { r = 0.5, batter = 0.12, lip = 0.18, seg = 4 } = {}){
  r = Math.min(r, hx * 0.95, hz * 0.95); lip = Math.min(lip, h * 0.3);
  const ring = [];
  for (let c = 0; c < 4; c++) for (let i = 0; i <= seg; i++){
    const a = (c + i / seg) * PI / 2, sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1;
    ring.push([sx * (hx - r), sz * (hz - r), Math.cos(a), Math.sin(a)]);
  }
  const rows = [[-h / 2, 0, 0], [h / 2 - lip, batter, 0.05]];
  for (let k = 1; k <= 2; k++){ const t = k / 2 * PI / 2; rows.push([h / 2 - lip + Math.sin(t) * lip, batter + (1 - Math.cos(t)) * lip, Math.sin(t)]); }
  const P = [], Nn = [], I = [], n = ring.length;
  for (const [y, inset, ny] of rows) for (const [cx, cz, nx, nz] of ring){
    const q = Math.max(0, r - inset), k = inset > r ? inset - r : 0;
    P.push(cx - Math.sign(cx) * k + nx * q, y, cz - Math.sign(cz) * k + nz * q);
    const f = Math.sqrt(Math.max(0, 1 - ny * ny)); Nn.push(nx * f, ny, nz * f);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++){
    const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n);
  }
  const mid = P.length / 3, top = (rows.length - 1) * n;
  P.push(0, h / 2, 0); Nn.push(0, 1, 0);
  for (let i = 0; i < n; i++) I.push(mid, top + (i + 1) % n, top + i);
  return geo(P, I, Nn);
}
function geo(P, I, Nn){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  if (Nn) g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); else g.computeVertexNormals();
  return g;
}
const facets = g => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };

/* an ARCH, its foot on y = 0, facing +z: the filled opening, and the raised band round it */
function archShape(w, h){ const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(r, 0); s.closePath(); return s; }
export const archPanel = (w, h, seg = 8) => new THREE.ShapeGeometry(archShape(w, h), seg);
export function archFrame(w, h, band = 0.22, depth = 0.16, seg = 8){
  const R = w / 2 + band, r = w / 2, s = new THREE.Shape(), y = h - r;
  s.moveTo(-R, 0); s.lineTo(-R, y); s.absarc(0, y, R, PI, 0, true); s.lineTo(R, 0); s.lineTo(r, 0); s.lineTo(r, y); s.absarc(0, y, r, 0, PI, false); s.lineTo(-r, 0); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
}

/* a CLOTH stretched over a w × d frame (flat in xz, middle at the origin), sagging by `sag`, with a scalloped valance hung
   off its +z and −z edges */
export function awning(w, d, sag = 0.25, drop = 0.35){
  const nx = 12, nz = 6, P = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++){
    const u = i / nx, v = j / nz; P.push((u - 0.5) * w, -sag * Math.sin(u * PI) ** 0.6 * Math.sin(v * PI) + 0.04 * Math.sin(u * PI * 6), (v - 0.5) * d);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++){ const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  for (const s of [-1, 1]){
    const m = nx * 2, b = P.length / 3;
    for (let i = 0; i <= m; i++){ const u = i / m, x = (u - 0.5) * w, y = 0.04 * Math.sin(u * PI * 6); P.push(x, y, s * d / 2, x, y - drop * (i % 4 === 0 ? 0.45 : i % 4 === 2 ? 1 : 0.85), s * (d / 2 + 0.05)); }
    for (let i = 0; i < m; i++){ const a = b + i * 2; if (s > 0) I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); else I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  }
  return geo(P, I);
}

/* a pot, a jar, a basket: a turned profile ([radius, height] pairs) */
export const turned = (pts, seg = 8) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const jar = (r, h) => turned([[0, 0], [r * 0.6, 0], [r, h * 0.4], [r * 0.85, h * 0.7], [r * 0.45, h * 0.86], [r * 0.6, h], [r * 0.35, h * 0.95]]);

/* a clump of spiky desert leaves */
export function agave(r, seed = 1, n = 11){
  const R = rng(seed), list = [];
  for (let i = 0; i < n; i++){
    const g = new THREE.ConeGeometry(r * 0.13, r * (0.9 + R() * 0.5), 4); g.scale(1, 1, 0.45); g.translate(0, r * 0.5, 0);
    g.rotateX(0.25 + (i % 3) * 0.32 + R() * 0.15); g.rotateY(i / n * PI * 2 + R() * 0.3); list.push(g);
  }
  return mergeGeometries(list, false);
}
/* a PALM h tall: { trunk, crown } */
export function palm(h, seed = 1){
  const R = rng(seed), lean = (R() - 0.5) * 0.24, P = [], I = [], seg = 7, rows = 9, bend = t => lean * h * t * t;
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++){ const t = j / rows, a = i / seg * PI * 2, r = h * 0.035 * (1.25 - t * 0.55) * (j % 2 ? 1.14 : 0.94); P.push(bend(t) + Math.cos(a) * r, t * h, Math.sin(a) * r); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++){ const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  const cp = [], ci = [], top = bend(1), n = 11;
  for (let f = 0; f < n; f++){
    const a = f / n * PI * 2 + R() * 0.4, L = h * (0.34 + R() * 0.12), up = 0.35 + (f % 3) * 0.3, ca = Math.cos(a), sa = Math.sin(a), b0 = cp.length / 3;
    for (let k = 0; k <= 6; k++){ const t = k / 6, out = L * t, y = h + L * (up * t - (0.85 + up * 0.6) * t * t), w = L * 0.17 * Math.sin(PI * (0.12 + t * 0.86));
      for (const [s, dy] of [[-1, -w * 0.55], [0, 0], [1, -w * 0.55]]) cp.push(top + ca * out - sa * s * w, y + dy, sa * out + ca * s * w); }
    for (let k = 0; k < 6; k++) for (let s = 0; s < 2; s++){ const p = b0 + k * 3 + s; ci.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); }
  }
  return { trunk: facets(geo(P, I)), crown: facets(geo(cp, ci)) };
}

/* a BUTTE: a wind-cut tableland, foot on y = 0. A skirt of scree, sheer fluted walls between ledges, a flat broken top.
   r its radius, h its height; `slim` 0 (a wide mesa) → 1 (a needle), `flat` squashes it in z */
export function butte(r, h, seed = 1, { slim = 0.3, seg = 26, flat = 0.75, skirt = 0.35 } = {}){
  const R = rng(seed), ph = Array.from({ length: 6 }, () => R() * PI * 2);
  const lobes = a => 1 + 0.12 * Math.sin(a * 2 + ph[0]) + 0.09 * Math.sin(a * 3 + ph[1]) + 0.05 * Math.sin(a * 5 + ph[2]);
  const flute = a => Math.pow(Math.abs(Math.sin(a * 5.5 + ph[3] + Math.sin(a * 2 + ph[4]))), 0.5) * 0.11 + Math.pow(Math.abs(Math.sin(a * 11 + ph[5])), 0.6) * 0.045 - 0.1;
  const l1 = 0.42 + R() * 0.14, l2 = 0.74 + R() * 0.08, in1 = 0.8 - slim * 0.1, in2 = in1 * (0.8 - slim * 0.12);
  // [height, radius, how fluted, how ragged]
  const rows = [[0, 1 + skirt, 0, 0], [0.07, 1 + skirt * 0.5, 0.2, 0.2], [0.17, 1.0, 0.7, 0.3], [l1 * 0.6, 0.96, 1, 0.2], [l1, 0.93, 1, 0.5], [l1 + 0.025, in1 + 0.03, 0.5, 0.5],
    [l1 + 0.07, in1, 1, 0.2], [l2, in1 * 0.96, 1, 0.5], [l2 + 0.02, in2 + 0.03, 0.4, 0.5], [l2 + 0.05, in2, 1, 0.2], [0.965, in2 * 0.97, 1, 0.6], [0.99, in2 * 0.86, 0.3, 0.8]];
  const P = [], I = [];
  rows.forEach(([y, q, fl, rag]) => { for (let i = 0; i < seg; i++){
    const a = i / seg * PI * 2, f = q * lobes(a) * (1 + flute(a) * fl), up = y + rag * (Math.floor((Math.sin(a * 4 + ph[2]) + 1) * 2) / 4 - 0.25) * 0.05;
    P.push(Math.cos(a) * r * f, up * h, Math.sin(a) * r * f * flat);
  } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++){ const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  const mid = P.length / 3, t0 = (rows.length - 1) * seg; P.push(0, h, 0);
  for (let i = 0; i < seg; i++) I.push(mid, t0 + (i + 1) % seg, t0 + i);
  return facets(geo(P, I));
}
/* a MOUNTAIN r wide and h tall, its foot on y = 0: { rock, snow }. Ridges run down from a broken summit; the snow lies above
   `line` (0..1), reaching lower in the gullies */
export function peak(r, h, seed = 1, line = 0.5){
  const R = rng(seed), n = 26, us = [0, 0.14, 0.28, 0.42, 0.55, 0.67, 0.78, 0.88, 0.95], ph = [R() * 6, R() * 6, R() * 6], jag = us.map(() => Array.from({ length: n }, () => R() - 0.5));
  const lean = [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3], ridge = a => 0.6 * Math.abs(Math.sin(a * 2.5 + ph[0])) + 0.4 * Math.abs(Math.sin(a * 5.5 + ph[1])), at = (u, i, j, k) => { const a = i / n * PI * 2 + Math.sin(u * 5 + ph[2]) * 0.12, q = Math.pow(1 - u, 1.15) * r * (0.68 + 0.5 * ridge(a)) * (1 + jag[j][i] * 0.16) * k;
    return [Math.cos(a) * q + lean[0] * u * r, u * h * (1 + jag[j][(i * 7) % n] * 0.05 * (u > 0 ? 1 : 0)), Math.sin(a) * q + lean[1] * u * r]; };
  const shell = (from, k, low) => { const P = [], I = [], rows = us.length - from; for (let j = from; j < us.length; j++) for (let i = 0; i < n; i++){ const a = i / n * PI * 2; P.push(...at(j === from && low ? us[j] - (1 - ridge(a)) * 0.13 + jag[j][i] * 0.05 : us[j], i, j, k)); }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++){ const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
    const t = P.length / 3, t0 = (rows - 1) * n; P.push(lean[0] * r, h * 1.02, lean[1] * r); for (let i = 0; i < n; i++) I.push(t, t0 + (i + 1) % n, t0 + i); return facets(geo(P, I)); };
  return { rock: shell(0, 1, false), snow: shell(us.findIndex(u => u >= line), 1.035, true) };
}
/* a natural ROCK ARCH, span wide and h high, facing z */
export function rockArch(span, h, thick, seed = 1){
  const R = rng(seed), g = new THREE.TorusGeometry(1, 1, 8, 22, PI), p = g.attributes.position, ph = [R() * 6, R() * 6, R() * 6];
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 22; i++){
    const a = i / 22 * PI, b = j / 8 * PI * 2, foot = Math.pow(Math.abs(Math.cos(a)), 3), t = thick * (0.72 + foot * 0.95) * (1 + 0.13 * Math.sin(a * 7 + ph[0]) + 0.1 * Math.sin(a * 13 + b * 2 + ph[1]) + 0.08 * Math.sin(b * 3 + ph[2]));
    const c = Math.cos(b), s = Math.sin(b), k = j * 23 + i;
    p.setXYZ(k, Math.cos(a) * (span / 2 + c * t), Math.pow(Math.sin(a), 0.75) * (h - thick * 0.6) + Math.sin(a) * c * t * 0.75, s * t * 0.8);
  }
  return facets(g);
}

/* a CEDAR's crown h tall and r wide, its foot on y = 0: drooping skirts of boughs, ragged round the hem */
export function cedar(r, h, seed = 1, tiers = 4){
  const R = rng(seed), P = [], I = [], n = 18;
  for (let t = 0; t < tiers; t++){
    const u = t / tiers, y0 = u * h * 0.86, y1 = y0 + h / tiers * 1.55, q = r * (1 - u * 0.8), b = P.length / 3, turn = R() * 6;
    P.push(0, Math.min(h, y1), 0);
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++){
      const a = i / n * PI * 2 + turn, tip = i % 2 ? 0.72 : 0.92 + R() * 0.16, f = k ? tip : 0.45;
      P.push(Math.cos(a) * q * f, k ? y0 - (i % 2 ? 0 : q * 0.16) : y0 + (y1 - y0) * 0.42, Math.sin(a) * q * f);
    }
    for (let i = 0; i < n; i++){ const j = (i + 1) % n, c = b + 1 + i, d = b + 1 + j; I.push(b, d, c, c, d, c + n, d, d + n, c + n); }
    const m = P.length / 3; P.push(0, y0 + h * 0.03, 0); for (let i = 0; i < n; i++) I.push(m, b + 1 + n + i, b + 1 + n + (i + 1) % n);   // the underside
  }
  return facets(geo(P, I));
}
/* BATTLEMENTS round a tower r wide: n merlons h tall on y = 0, some fallen */
export function merlons(r, h, n = 12, seed = 1, gone = 0.2){
  const R = rng(seed), l = [];
  for (let i = 0; i < n; i++){ const a = i / n * PI * 2, k = R() < gone ? 0.35 : 1; l.push(new THREE.BoxGeometry(r * PI / n * 1.05, h * k, 0.55).translate(0, h * k / 2, r - 0.28).rotateY(a)); }
  return mergeGeometries(l);
}
/* a LATTICE beam len long (along x, middle at the origin), h deep and w wide: four chords and the zigzag between them */
export function lattice(len, h, w, t = 0.1){
  const l = [], n = Math.max(2, Math.round(len / h)), bar = (x0, y0, x1, y1, z) => { const d = Math.hypot(x1 - x0, y1 - y0); l.push(new THREE.BoxGeometry(d, t, t).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z)); };
  for (const z of [-w / 2, w / 2]){
    for (const y of [-h / 2, h / 2]) l.push(new THREE.BoxGeometry(len, t * 1.6, t * 1.6).translate(0, y, z));
    for (let i = 0; i < n; i++){ const a = -len / 2 + i / n * len, b = a + len / n; bar(a, i % 2 ? h / 2 : -h / 2, b, i % 2 ? -h / 2 : h / 2, z); }
  }
  return mergeGeometries(l);
}
/* a torn HULL PLATE hl half-long (along x), h tall and t half-thick, standing on y = 0: { shell, frame }. The skin of a
   starship on its +z side, ragged along the top, and the ribs that held it, bare on the other */
export function hullPlate(hl, h, t, seed = 1){
  const R = rng(seed), s = new THREE.Shape(), n = Math.max(4, Math.round(hl * 1.6)), low = h < 2;
  s.moveTo(-hl, 0);
  for (let i = 0; i <= n; i++){ const x = -hl + i / n * hl * 2, y = h * (low ? 0.9 : 0.86) + R() * (low ? 0.24 : h * 0.2); s.lineTo(x, y); if (i < n && R() < 0.6) s.lineTo(x + hl * 2 / n * 0.75, y - R() * (low ? 0.14 : h * 0.1)); }   // (torn, not cut)
  s.lineTo(hl, 0); s.closePath();
  const shell = [new THREE.ExtrudeGeometry(s, { depth: t * 0.7, bevelEnabled: false }).translate(0, 0, t * 0.3)], frame = [], bar = (w, hh, d, x, y, z, rz = 0) => frame.push(new THREE.BoxGeometry(w, hh, d).rotateZ(rz).translate(x, y, z));
  const ribs = Math.max(2, Math.round(hl / 1.1));
  for (let i = 0; i <= ribs; i++){ const x = -hl + 0.15 + i / ribs * (hl * 2 - 0.3), q = h * (0.82 + R() * 0.24); bar(0.2, q, t * 1.0, x, q / 2, -t * 0.2); }
  for (let y = low ? 0.55 : 1.2; y < h * 0.85; y += low ? 0.6 : 1.5) bar(hl * 2, 0.12, t * 0.35, 0, y, t * 0.12);
  for (let i = 0; i < ribs; i++) if (R() < 0.45){ const w = hl * 2 / ribs, q = Math.min(h * 0.6, w * 1.4); bar(Math.hypot(w, q), 0.1, 0.1, -hl + (i + 0.5) * w, 0.2 + q / 2 + R() * (h * 0.3), 0, (i % 2 ? 1 : -1) * Math.atan2(q, w)); }   // a brace here and there
  for (let i = 0; i < Math.round(hl * (low ? 0.4 : 0.9)); i++){ const w = 0.6 + R() * 1.0, q = 0.4 + R() * (low ? 0.2 : 0.8); shell.push(new THREE.BoxGeometry(w, q, 0.12).toNonIndexed().translate((R() - 0.5) * (hl * 2 - w), q / 2 + 0.15 + R() * (h * 0.7 - q), t * 1.02)); }   // plating bolted over plating
  return { shell: mergeGeometries(shell), frame: mergeGeometries(frame) };
}
/* a swallow-tailed BANNER w wide and h long, flat in xy with its middle at the origin, its tails `cut` deep */
export function pennon(w, h, cut = 0.5){ const s = new THREE.Shape(); s.moveTo(-w / 2, h / 2); s.lineTo(w / 2, h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(0, -h / 2 + cut); s.lineTo(-w / 2, -h / 2); s.closePath(); return new THREE.ShapeGeometry(s); }
/* a tongue of FLAME r wide and h tall, its middle at the origin: a fat foot drawn up into a leaning point, two licks beside it */
export function flame(r, h, seed = 1){
  const R = rng(seed * 31), one = (k, x, z) => { const g = new THREE.LatheGeometry([[0, -0.5], [0.7, -0.46], [1, -0.3], [0.86, -0.12], [0.5, 0.06], [0.26, 0.24], [0.1, 0.4], [0, 0.5]].map(([q, y]) => new THREE.Vector2(q * r * k, y * h * k)), 7), p = g.attributes.position, a = R() * 6.28;
    for (let i = 0; i < p.count; i++){ const t = Math.max(0, p.getY(i) / (h * k) + 0.2); p.setX(i, p.getX(i) + Math.cos(a) * t * t * r * 0.9); p.setZ(i, p.getZ(i) + Math.sin(a) * t * t * r * 0.9); }
    return g.translate(x, -h * (1 - k) / 2, z); };
  const a = R() * 6.28; return mergeGeometries([one(1, 0, 0), one(0.62, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7), one(0.5, -Math.cos(a) * r * 0.75, -Math.sin(a) * r * 0.6)]);
}

/* a FLUTED column or a DRAPED robe: a turned profile ([radius, height, how deep the folds] each) with n folds round it */
export function pleated(pts, n, seg = n * 3){
  const P = [], I = [];
  for (const [r, y, d = 0] of pts) for (let i = 0; i < seg; i++){ const a = i / seg * PI * 2, q = r * (1 - d * (0.5 + 0.5 * Math.cos(a * n))); P.push(Math.cos(a) * q, y, Math.sin(a) * q); }
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++){ const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  return geo(P, I);
}
/* a GUARDIAN of the Order in carved stone, 6.6 tall at s = 1, its feet on y = 0, facing +z: a draped robe and mantle, an open cowl,
   both hands on the hilt of a blade planted point-down. The parts by material: { stone, dark, gold, blade } */
export function guardianStatue(s = 1){
  const all = l => mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; })).scale(s, s, s);
  const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); return new THREE.CylinderGeometry(r1, r0, l, 8).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); };
  const stone = [pleated([[1.34, 0.28, 0.17], [1.2, 0.8, 0.2], [0.94, 2.3, 0.2], [0.76, 3.7, 0.12], [0.9, 4.6, 0.04], [0.84, 5.05], [0.45, 5.45], [0.01, 5.5]], 11, 22),
    pleated([[1.08, 4.0, 0.12], [1.04, 4.6, 0.06], [0.82, 5.2], [0.42, 5.6]], 11, 22),
    new THREE.SphereGeometry(0.64, 11, 7, PI / 2 + 0.75, PI * 2 - 1.5).scale(1, 1.2, 1.08).translate(0, 5.95, 0), new THREE.ConeGeometry(0.34, 0.7, 8).rotateX(-0.9).translate(0, 6.35, -0.42),
    new THREE.BoxGeometry(0.44, 0.36, 0.36).translate(0, 3.62, 1.12)];
  for (const x of [-1, 1]) stone.push(limb([x * 0.84, 4.75, 0], [x * 0.7, 3.75, 0.55], 0.36, 0.4), limb([x * 0.72, 3.72, 0.5], [x * 0.2, 3.62, 1.05], 0.4, 0.24));
  return { stone: all(stone), dark: all([new THREE.SphereGeometry(0.5, 8, 6).translate(0, 5.9, 0.02)]),
    gold: all([pleated([[1.36, 0.0, 0.17], [1.37, 0.28, 0.17]], 11, 22), new THREE.TorusGeometry(0.8, 0.07, 3, 16).rotateX(PI / 2).translate(0, 3.6, 0), new THREE.CylinderGeometry(0.09, 0.11, 1.1, 8).translate(0, 3.7, 1.18), new THREE.SphereGeometry(0.15, 8, 6).translate(0, 4.3, 1.18), new THREE.BoxGeometry(0.95, 0.14, 0.2).translate(0, 3.12, 1.18)]),
    blade: all([new THREE.BoxGeometry(0.24, 3.1, 0.1).translate(0, 1.55, 1.18), new THREE.BoxGeometry(0.08, 2.9, 0.16).translate(0, 1.6, 1.18)]) };
}
/* a SUNBURST r wide, facing +z: { rays (with its ring), disc, gem } */
export function sunburst(r, n = 16){
  const rays = [new THREE.TorusGeometry(r * 0.4, r * 0.05, 3, 20)];
  for (let k = 0; k < n; k++){ const l = k % 2 ? 0.36 : 0.52; rays.push(new THREE.ConeGeometry(r * 0.06, r * l, 3, 1, true).translate(0, r * (0.46 + l / 2), 0).rotateZ(k / n * PI * 2)); }
  return { rays: mergeGeometries(rays), disc: new THREE.CylinderGeometry(r * 0.36, r * 0.36, 0.05, 20).rotateX(PI / 2), gem: new THREE.CylinderGeometry(r * 0.13, r * 0.13, 0.12, 4).rotateX(PI / 2) };
}
/* a clan HELM s tall, its rim on y = 0, facing +z: { shell, slit, crest } (a domed crown, one narrow slit, a fin down the middle) */
export function clanHelm(s = 1){
  const f = g => g.scale(s, s, s);
  return { shell: f(new THREE.LatheGeometry([[0.36, 0], [0.4, 0.1], [0.4, 0.5], [0.37, 0.7], [0.24, 0.9], [0.01, 0.97]].map(p => new THREE.Vector2(...p)), 12)),
    slit: f(new THREE.CylinderGeometry(0.41, 0.41, 0.09, 8, 1, true, -0.85, 1.7).translate(0, 0.46, 0)), crest: f(new THREE.BoxGeometry(0.06, 0.2, 0.62).translate(0, 0.92, -0.04)) };
}
/* an ARMOURED WARRIOR, about 8 tall at s = 1, facing +z, a spear planted at their right hand: { stone, plate, gold, dark, cape } */
export function clanStatue(s = 1){
  const all = l => mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; })).scale(s, s, s);
  const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); return new THREE.CylinderGeometry(r1, r0, l, 7).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); };
  const lathe = (p, n = 9) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), helm = clanHelm(1.7), up = g => g.translate(0, 6.55, 0.05);
  const stone = [lathe([[0.62, 3.1], [0.78, 3.6], [0.95, 5.2], [0.9, 6.1], [0.34, 6.5], [0.32, 6.8]]).scale(1.05, 1, 0.72)], plate = [up(helm.shell)], gold = [up(helm.crest)], dark = [up(helm.slit)];
  for (const x of [-1, 1]){
    stone.push(limb([x * 0.62, 0.9, 0], [x * 0.42, 3.4, 0], 0.4, 0.5));
    plate.push(lathe([[0.5, 0], [0.52, 0.3], [0.36, 0.7], [0.5, 1.55], [0.4, 1.7]], 8).scale(1, 1, 1.25).translate(x * 0.64, 0, 0.08), new THREE.SphereGeometry(0.42, 7, 5).scale(1, 1, 0.6).translate(x * 0.55, 1.95, 0.32),
      new THREE.SphereGeometry(0.72, 9, 5, 0, PI * 2, 0, PI * 0.55).scale(1, 0.85, 1).rotateZ(-x * 0.5).translate(x * 1.12, 5.75, 0), new THREE.BoxGeometry(0.62, 1.25, 0.12).rotateX(-0.12).translate(x * 0.42, 2.85, 0.62));
    gold.push(new THREE.TorusGeometry(0.62, 0.06, 3, 12).scale(1, 1, 1).rotateX(PI / 2).rotateZ(-x * 0.5).translate(x * 1.16, 5.66, 0));
  }
  stone.push(limb([1.2, 5.6, 0], [1.5, 4.35, 0.35], 0.32, 0.28), limb([1.5, 4.35, 0.35], [1.62, 4.75, 1.1], 0.3, 0.24), limb([-1.2, 5.6, 0], [-1.45, 4.3, 0.1], 0.32, 0.28), limb([-1.45, 4.3, 0.1], [-0.95, 3.6, 0.72], 0.3, 0.24));
  plate.push(lathe([[0.86, 4.35], [0.98, 4.75], [1.16, 5.4], [1.08, 5.95], [0.5, 6.35]], 10).scale(1, 1, 0.82), lathe([[0.86, 3.75], [0.9, 4.05], [0.84, 4.3]], 10).scale(1, 1, 0.8), new THREE.ConeGeometry(0.26, 1.3, 4).translate(1.62, 9.6, 1.15));
  gold.push(lathe([[0.86, 3.3], [0.9, 3.42], [0.86, 3.66]], 10).scale(1.02, 1, 0.8), new THREE.CylinderGeometry(0.24, 0.24, 0.1, 4).rotateX(PI / 2).translate(0, 5.3, 0.95), new THREE.CylinderGeometry(0.17, 0.17, 0.3, 6).translate(1.62, 8.85, 1.15));
  dark.push(new THREE.CylinderGeometry(0.09, 0.09, 8.9, 6).translate(1.62, 4.45, 1.15));
  return { stone: all(stone), plate: all(plate), gold: all(gold), dark: all(dark), cape: all([pleated([[1.5, 0.15, 0.2], [1.3, 2.2, 0.2], [1.12, 4.6, 0.12], [0.98, 6.1, 0]], 9, 18).scale(1, 1, 0.55).translate(0, 0, -0.42)]) };
}
/* an OPENING standing on y = 0, its top corners rounded to r, traced from x0 to x1 into a wall's outline */
export function notch(s, x0, x1, h, r){ s.lineTo(x0, 0); s.lineTo(x0, h - r); s.absarc(x0 + r, h - r, r, PI, PI / 2, true); s.lineTo(x1 - r, h); s.absarc(x1 - r, h - r, r, PI / 2, 0, true); s.lineTo(x1, 0); }
/* the raised band round such an opening, w wide and h high, facing +z */
export function notchFrame(w, h, r, band, depth, seg = 6){
  const s = new THREE.Shape(), R = r + band, W = w / 2 + band, H = h + band;
  s.moveTo(-W, 0); s.lineTo(-W, H - R); s.absarc(-W + R, H - R, R, PI, PI / 2, true); s.lineTo(W - R, H); s.absarc(W - R, H - R, R, PI / 2, 0, true); s.lineTo(W, 0);
  s.lineTo(w / 2, 0); s.lineTo(w / 2, h - r); s.absarc(w / 2 - r, h - r, r, 0, PI / 2, false); s.lineTo(-w / 2 + r, h); s.absarc(-w / 2 + r, h - r, r, PI / 2, PI, false); s.lineTo(-w / 2, 0); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
}
/* a ROUNDED RECTANGLE round its own middle: the outline (a Shape or a hole's Path), a flat plate, a raised frame */
export function roundRect(w, h, r, S = THREE.Shape, x = 0, y = 0){
  const s = new S(), a = w / 2, b = h / 2; r = Math.min(r, a, b);
  s.moveTo(x - a + r, y - b); s.lineTo(x + a - r, y - b); s.absarc(x + a - r, y - b + r, r, -PI / 2, 0, false); s.lineTo(x + a, y + b - r); s.absarc(x + a - r, y + b - r, r, 0, PI / 2, false);
  s.lineTo(x - a + r, y + b); s.absarc(x - a + r, y + b - r, r, PI / 2, PI, false); s.lineTo(x - a, y - b + r); s.absarc(x - a + r, y - b + r, r, PI, PI * 1.5, false); return s;
}
export const pill = (w, h, r = Math.min(w, h) / 2, seg = 5) => new THREE.ShapeGeometry(roundRect(w, h, r), seg);
export const plate = (w, h, r, depth, seg = 4) => new THREE.ExtrudeGeometry(roundRect(w, h, r), { depth, bevelEnabled: false, curveSegments: seg });
export function rectFrame(w, h, r, band, depth, seg = 5){ const s = roundRect(w + band * 2, h + band * 2, r + band); s.holes.push(roundRect(w, h, r, THREE.Path)); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg }); }

/* a CLONE TROOPER on parade, life size, his boots on y = 0, facing +z: { white, under, cloth, gun, visor }, each part one mesh.
   rest: his rifle grounded; officer: a cloth kama and a pauldron; legs: false leaves them off, and trooperLeg() is one alone,
   hung from the hip (a squad on the march swings them) */
const joined = l => mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; }));
const strut = (a, b, r0, r1, n = 6) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); return new THREE.CylinderGeometry(r1, r0, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); };
const legParts = x => ({ white: [strut([x, 0.94, 0], [x * 1.05, 0.62, 0.02], 0.11, 0.085), strut([x * 1.05, 0.54, 0.02], [x * 1.08, 0.13, -0.01], 0.075, 0.1), new THREE.SphereGeometry(0.075, 6, 4).translate(x * 1.05, 0.58, 0.05)],
  under: [strut([x, 1.0, 0], [x * 1.08, 0.12, 0], 0.075, 0.065, 5), roundBlock(0.075, 0.13, 0.15, { r: 0.05, batter: 0.01, lip: 0.04, seg: 1 }).translate(x * 1.08, 0.065, 0.04)] });
export function trooperLeg(){ const l = legParts(0.0001); return { white: joined(l.white).translate(0, -0.99, 0), under: joined(l.under).translate(0, -0.99, 0) }; }
export function cloneTrooper({ rest = false, officer = false, legs = true } = {}){
  const L = (p, n = 9) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
  const white = [L([[0.17, 1.08], [0.18, 1.2], [0.23, 1.26], [0.265, 1.42], [0.24, 1.55], [0.1, 1.61]]).scale(1, 1, 0.72), roundBlock(0.16, 0.3, 0.07, { r: 0.04, batter: 0.01, lip: 0.03, seg: 1 }).translate(0, 1.42, -0.23),
    L([[0.125, 1.63], [0.16, 1.68], [0.158, 1.82], [0.14, 1.91], [0.08, 1.975], [0.001, 1.99]], 11).scale(1, 1, 1.08)];
  const under = [L([[0.17, 0.96], [0.19, 1.0], [0.17, 1.1]]).scale(1, 1, 0.78), new THREE.CylinderGeometry(0.09, 0.09, 0.12, 7).translate(0, 1.6, 0)];
  const cloth = [new THREE.BoxGeometry(0.035, 0.05, 0.3).translate(0, 1.985, -0.01), new THREE.BoxGeometry(0.3, 0.05, 0.02).translate(0, 1.47, 0.186)];
  const visor = [new THREE.CylinderGeometry(0.168, 0.168, 0.055, 8, 1, true, -0.85, 1.7).translate(0, 1.795, 0.006), new THREE.BoxGeometry(0.045, 0.12, 0.03).translate(0, 1.73, 0.166)], gun = [];
  for (const s of [-1, 1]){
    cloth.push(new THREE.SphereGeometry(0.115, 7, 4, 0, PI * 2, 0, PI * 0.55).rotateZ(-s * 0.55).translate(s * 0.29, 1.5, 0));
    const hand = rest ? [s * 0.34, 0.98, 0.06] : [s * 0.09, s < 0 ? 1.14 : 1.24, 0.29], elbow = [s * 0.33, 1.23, rest ? 0 : 0.03];
    white.push(strut([s * 0.3, 1.47, 0], elbow, 0.075, 0.062), strut(elbow, hand, 0.068, 0.055)); under.push(new THREE.SphereGeometry(0.055, 5, 4).translate(...hand));
    if (legs){ const l = legParts(s * 0.115); white.push(...l.white); under.push(...l.under); }
  }
  const rifle = [new THREE.BoxGeometry(0.05, 0.09, 0.42).translate(0, 0, 0), new THREE.CylinderGeometry(0.018, 0.018, 0.36, 5).rotateX(PI / 2).translate(0, 0.015, 0.36), new THREE.BoxGeometry(0.04, 0.12, 0.16).translate(0, -0.03, -0.27), new THREE.BoxGeometry(0.035, 0.04, 0.16).translate(0, 0.075, 0.02)];
  for (const g of rifle) gun.push(rest ? g.rotateX(-PI / 2).translate(0.4, 0.5, 0.1) : g.rotateX(0.25).rotateY(-1.05).translate(-0.02, 1.2, 0.31));
  if (officer){ cloth.push(new THREE.CylinderGeometry(0.2, 0.3, 0.42, 10, 1, true, 0.7, PI * 2 - 1.4).translate(0, 0.82, 0), new THREE.SphereGeometry(0.19, 8, 5, 0, PI * 2, 0, PI * 0.5).scale(1.1, 0.7, 1).translate(0.24, 1.48, 0)); }
  return { white: joined(white), under: joined(under), cloth: joined(cloth), gun: joined(gun), visor: joined(visor) };
}
