// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT VORRAN PUTS DOWN WHOLE (world/zone-stream.js SETS): once, with the arena, never dropped.
     · HER: ribs at the open end, plates further back, five floors with their lamps, her heart burning in the middle, the house and the bridge;
     · what holds her: five gantries over the slip, the cables, the staging up her side;
     · the three cranes and the winch, whose loads never stop (stepVorran), and the welders' sparks;
     · what is left of the old cruiser on the breaking ground; the sea round the yard, and the dead ships standing in it. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { farHaze, toonUnique } from '../ink.js';
import { lattice, rng, turned } from '../shapes.js';
import { bar, loft } from '../craft/kit.js';
import { halos, lens, mass, picture, plain } from './thane-sets.js';
import { BRIDGE, CAGES, CRANES, CUT, DECK, DECKS, FLATS, FULL, GANTRY, HER, HOUSE, JIB, LIFT, LIFTS, OLD, SIZE, STAIRS, THICK, TOWER, WINCH, liftAt, pickOf, taper } from '../../data/zone-vorran.js';
import { ZONE_WORLDS } from '../../data/worlds.js';
import { BOWS, REST } from '../../data/vorran-quests.js';
import { zoneMemo } from '../../game/profile.js';
import { solidsChanged } from '../collision.js';
import { moveProps, propOwner } from '../camblock.js';
import { drawPieces } from '../zone-stream.js';
import { bulkLay, deckStrips, liftSolid, stepsOf, vorranSolids } from './vorran-kit.js';

const PI = Math.PI, HALF = SIZE / 2, B = (hx, h, hz, x, y, z) => new THREE.BoxGeometry(hx * 2, h, hz * 2).translate(x, y + h / 2, z);
const geo = (P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
const uT = { value: 0 }, BOW = 'vorran-bow-half', hersLens = (x, y, z, ...h) => { if (z < CUT) propOwner(BOW); lens(x, y, z, ...h); propOwner(null); };
const glowing = (G, list, hex, name) => { if (!list.length) return null; const g = picture(new THREE.Mesh(mergeGeometries(list.map(plain)), farHaze(new THREE.MeshBasicMaterial({ color: hex, toneMapped: false })))); g.name = name; G.add(g); return g; };

const paint = (list, hex, two) => { const m = new THREE.Mesh(mergeGeometries(list.map(plain)), farHaze(toonUnique(hex))); if (two) m.material.side = THREE.DoubleSide; Object.assign(m.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); m.castShadow = true; m.receiveShadow = true; return m; };

/* ---------------- her outside ---------------- */
/* half of a slice through her at z, from the keel round to the edge of her back. Her keel comes up to meet the bow */
const slice = (z) => { const k = taper(z), u = Math.max(0, (-104 - z) / 90), y = 26.3 + u * u * 15; return [[0, y], [20 * k, y], [38.2 * k, 36 + u * u * 8], [38.4 * k, 47.6 + u * 2], [24 * k, 57.02]]; };
function skin(G, pal){
  const zs = []; for (let z = FULL; z > -104; z -= 4) zs.push(z); for (let z = -104; z >= -192; z -= 4) zs.push(z); const P = { skin: [], skinD: [], old1: [], old2: [] }, seam = [], R = rng(44), open = [];
  for (let i = 0; i + 1 < zs.length; i++){ const z0 = zs[i], z1 = zs[i + 1], a = slice(z0), b = slice(z1); for (const s of [-1, 1]) for (let j = 0; j + 1 < a.length; j++){
    if (j === 0 && z0 <= -40 && z1 >= -58) { const w = 7.4; for (const [p, q] of [[w, 20]]) P.skinD.push(...(s > 0 ? [s * p, a[0][1], z0, s * p, b[0][1], z1, s * q, a[0][1], z0, s * p, b[0][1], z1, s * q, b[0][1], z1, s * q, a[0][1], z0] : [s * p, a[0][1], z0, s * q, a[0][1], z0, s * p, b[0][1], z1, s * p, b[0][1], z1, s * q, a[0][1], z0, s * q, b[0][1], z1])); continue; }
    const gone = z0 > -34 && R() < (z0 + 34) / 38 * 0.62 && j > 0; if (gone){ open.push([z0, z1, j, s]); continue; }
    const n = j === 2 ? 2 : j === 3 ? 3 : 1; for (let q = 0; q < n; q++){ const mix = (l, t) => [s * (l[j][0] + (l[j + 1][0] - l[j][0]) * t), l[j][1] + (l[j + 1][1] - l[j][1]) * t], A = mix(a, q / n), C = mix(a, (q + 1) / n), D = mix(b, q / n), E = mix(b, (q + 1) / n), r = R(), T = P[r < 0.06 ? 'old1' : r < 0.1 ? 'old2' : r < 0.44 ? 'skinD' : 'skin']; T.push(...(s > 0 ? [...A, z0, ...D, z1, ...C, z0, ...D, z1, ...E, z1, ...C, z0] : [...A, z0, ...C, z0, ...D, z1, ...D, z1, ...C, z0, ...E, z1])); }
  } if (i % 2 === 0) for (const s of [-1, 1]) for (let j = 1; j + 1 < a.length; j++) seam.push(bar([s * (a[j][0] + 0.06), a[j][1], z0], [s * (a[j + 1][0] + 0.06), a[j + 1][1], z0], 0.2, 0.34)); }
  for (const k in P) if (P[k].length) mass(G, [geo(P[k])], pal[k], { two: true });
  // long lines down her: the edge of her back, the trench at her widest, the turn of her belly
  for (let i = 0; i + 1 < zs.length; i++) for (const s of [-1, 1]) for (const [j, w, h] of [[2, 0.5, 0.9], [3, 0.7, 0.8], [4, 0.6, 0.5]]){ if (j === 2 && zs[i] > -6) continue; const a = slice(zs[i])[j], b = slice(zs[i + 1])[j]; seam.push(bar([s * a[0], a[1], zs[i]], [s * b[0], b[1], zs[i + 1]], w, h)); }
  // gun ports in the trench, a row of them, with somebody's lamp on in a few
  const port = [], lit = [], at = []; for (let z = -44; z > -160; z -= 9) for (const s of [-1, 1]){ const x = s * (38.4 * taper(z) + 0.05); port.push(B(0.3, 2.2, 1.5, x, 40, z)); seam.push(new THREE.CylinderGeometry(0.26, 0.34, 3.4, 8).rotateZ(PI / 2).translate(x + s * 1.2, 41, z)); if (R() < 0.6){ lit.push(B(0.34, 0.4, 0.4, x, 44.6, z + 3)); at.push([x + s * 0.6, 44.8, z + 3, 1.2]); } }
  mass(G, seam, pal.rib); mass(G, port, pal.recess, { flat: true }); glowing(G, lit, pal.lamp, 'vorran-ports'); if (!shared.auditBuild) halos(G, at, pal.lamp, 1.3, 0.4);
  if (shared.auditBuild) return; for (let z = 0; z > -190; z -= 12){ const k = taper(z - 6); for (const s of [-1, 1]) hersLens(s * 37.4 * k, 42, z - 6, 0.8, 6, 6); hersLens(0, 34, Math.min(z - 6, -110), 30 * k, z < -104 ? 7 : 0.01, 6); }
}
/* the frames she hangs on, bare from FULL to the open end, and wherever a plate is not on yet */
function ribs(G, pal){
  const M = [], D = [], R = rng(8); for (let z = 47; z > -36; z -= 3.6){ const a = slice(Math.min(z, FULL)), top = z > 41.4 ? 2 : z > 34.4 ? 3 : 4; for (const s of [-1, 1]) for (let j = 0; j < top; j++){ const p = a[j], q = a[j + 1], cutAt = j === top - 1 && z > 27 ? 0.55 + R() * 0.45 : 1, in_ = 0.35; M.push(bar([s * Math.max(0, p[0] - in_), p[1] + (j ? 0 : 0.2), z], [s * (p[0] + (q[0] - p[0]) * cutAt - in_), p[1] + (q[1] - p[1]) * cutAt, z], 0.42, 0.95)); } }
  for (const s of [-1, 1]) for (const [j, z1] of [[1, 48], [2, 41], [3, 34], [4, 27]]){ const p = slice(FULL)[j]; D.push(bar([s * (p[0] - 0.5), p[1], z1 + R() * 2], [s * (p[0] - 0.5), p[1], -34], 0.6, 0.7)); } for (const s of [-1, 1]) for (const [x, y, z1] of [[29, 31.6, 44], [38, 41.8, 38], [31, 52.4, 30]]) D.push(bar([s * x, y, z1], [s * x, y, -34], 0.3, 0.4));
  mass(G, M, pal.rib); mass(G, D, pal.ribD);
}
/* ---------------- her inside ---------------- */
function decks(G, pal){
  const top = { a: [], b: [], c: [], t: [] }, under = [], kerb = [], wall = [], wallD = [], pipe = [], pipe2 = [], glow = [], at = [], strip = [], R = rng(71);
  for (const d of DECKS){
    for (const s of deckStrips(d)) top[d.id].push(B(s.hx - 0.02, THICK, s.hz - 0.02, s.x, d.y - THICK, s.z));
    const roof = d.id === 't' ? 0 : 1; if (d.y > 30) for (let z = d.z1 - 0.4; z > Math.max(d.z0, -104); z -= 4){ const w = d.w * taper(z) - 0.4, hole = d.holes.filter(h => z > h[1] - 0.4 && z < h[3] + 0.4); let runs = [[-w, w]]; for (const h of hole) runs = runs.flatMap(([l, r]) => h[2] <= l || h[0] >= r ? [[l, r]] : [[l, h[0]], [h[2], r]]); for (const [l, r] of runs) if (r - l > 0.4) under.push(B((r - l) / 2, 0.55, 0.16, (l + r) / 2, d.y - THICK - 0.55, z)); }
    // the edges you could walk off, painted so that you do not
    kerb.push(B(d.w * taper(d.z1) - 0.1, 0.09, 0.3, 0, d.y, d.z1 - 0.34)); for (const [x0, z0, x1, z1] of d.holes) kerb.push(B((x1 - x0) / 2 + 0.3, 0.09, 0.14, (x0 + x1) / 2, d.y, z0 - 0.16), B((x1 - x0) / 2 + 0.3, 0.09, 0.14, (x0 + x1) / 2, d.y, z1 + 0.16), B(0.14, 0.09, (z1 - z0) / 2, x0 - 0.16, d.y, (z0 + z1) / 2), B(0.14, 0.09, (z1 - z0) / 2, x1 + 0.16, d.y, (z0 + z1) / 2));
    // what was being run through her when they cut her in half: pipe ends and cable, out over the edge
    for (let i = 0; i < 16; i++){ const x = (R() * 2 - 1) * (d.w - 2), l = 0.6 + R() * 2.6; (R() < 0.3 ? pipe2 : pipe).push(new THREE.CylinderGeometry(0.1 + R() * 0.16, 0.1 + R() * 0.16, l + 5, 7).rotateX(PI / 2).translate(x, d.y - THICK - 0.75 - R() * 0.4, d.z1 + l / 2 - 2.4)); if (R() < 0.35) pipe2.push(bar([x + 0.6, d.y - 0.3, d.z1], [x + 0.6 + (R() - 0.5), d.y - 2 - R() * 3, d.z1 + 0.3], 0.07)); }
    if (roof){ const y1 = d.y + 10 - THICK, back = d.id === 'a' ? -84 : -104, long = (x, r, l) => l.push(new THREE.CylinderGeometry(r, r, d.z1 - 8 - back, 8).rotateX(PI / 2).translate(x, y1 - 1.1, (d.z1 - 8 + back) / 2)); for (const x of d.id === 'a' ? [-17, 17] : [-31, 31, -15.6, 15.6]){ long(x * 0.99, 0.34, pipe); long(x * 0.99 + 0.9, 0.2, pipe2); }
      // lamps along the ceiling, all the way back, so that she shines out of her own open end
      for (let z = d.z1 - 5; z > back + 3; z -= 8.4) for (const x of d.id === 'a' ? [-11, 11] : [-28, -14, 14, 28]){ const q = x * (z < -60 ? taper(z) : 1); strip.push(B(0.24, 0.12, 1.5, q, y1 - 0.72, z)); at.push([q, y1 - 0.9, z, 1.7]); }
      // the walls between her skin and her rooms, a post every two frames, a light low down
      const w0 = d.id === 'a' ? 20 : d.id === 'b' ? 38 : 32; for (let z = FULL - 4; z > back; z -= 8){ const k = taper(z); for (const s of [-1, 1]){ const x = s * (w0 * k - 0.5); (Math.round(z / 8) % 2 ? wall : wallD).push(B(0.12, y1 - d.y, 3.98, x, d.y, z)); wallD.push(B(0.3, y1 - d.y, 0.4, x - s * 0.2, d.y, z + 4)); if (R() < 0.75){ glow.push(B(0.06, 0.12, 1.4, x - s * 0.16, d.y + 0.5, z)); } } } wall.push(B(w0 * taper(back) - 0.4, y1 - d.y, 0.2, 0, d.y, back + 0.3)); }
  }
  for (const w of bulkLay){ wall.push(B(w.hx, w.y1 - w.y0, 0.36, w.x, w.y0, w.z)); wallD.push(B(w.hx, 0.5, 0.46, w.x, w.y0, w.z), B(w.hx, 0.4, 0.46, w.x, w.y0 + 3.2, w.z)); for (const s of [-1, 1]) kerb.push(B(0.16, 4.6, 0.52, w.x + s * (w.hx - 0.16), w.y0, w.z)); }
  // the slope of her shoulders, from inside, and the shapes of the stairs
  for (const s of STAIRS.slice(0, 4)) flight(s, wallD, kerb);
  mass(G, top.a, pal.deckA); mass(G, [...top.b, ...top.c], pal.deckB); mass(G, top.t, pal.skinD); mass(G, under, pal.ribD, { flat: true }); mass(G, kerb, pal.stripe, { flat: true }); mass(G, wall, pal.inner); mass(G, wallD, pal.innerD); mass(G, pipe, pal.metal, { flat: true }); mass(G, pipe2, pal.gold, { flat: true });
  glowing(G, strip, pal.lamp, 'vorran-deck-lamps'); glowing(G, glow, pal.glow, 'vorran-foot-lamps'); if (!shared.auditBuild) halos(G, at, pal.lamp, 2, 0.34);
}
const flight = (s, step, side) => { for (const q of stepsOf(s)) step.push(B(q.hx, 0.14, q.hz + 0.06, q.x, q.y - 0.14, q.z)); for (const o of [-1, 1]) side.push(bar([s.x + o * s.w, s.ya + 0.1, s.za], [s.x + o * s.w, s.yb + 0.1, s.zb], 0.16, 0.5)); };
/* her heart: lit for the first time last week, to see whether it would */
function heart(G, pal){
  const M = [], D = [], core = [], z = -17; core.push(new THREE.CylinderGeometry(1.5, 1.5, 27, 18, 1).translate(0, 42, z)); for (let y = 29; y < 56; y += 4.4){ core.push(new THREE.SphereGeometry(2.15, 16, 10).scale(1, 0.62, 1).translate(0, y + 1.4, z)); M.push(new THREE.TorusGeometry(2.7, 0.34, 7, 24).rotateX(PI / 2).translate(0, y + 1.4, z)); } for (let i = 0; i < 6; i++){ const a = i * PI / 3 + 0.3, x = Math.sin(a) * 3, q = z + Math.cos(a) * 3; D.push(B(0.28, 29, 0.28, x, 27.2, q)); }
  M.push(turned([[4.4, 0], [4.4, 0.7], [3.4, 1.4], [2.4, 1.6]], 20).translate(0, 27, z), turned([[2.4, -1.6], [3.4, -1.2], [4.6, 0]], 20).translate(0, 56.4, z)); for (const y of [36.4, 46.4]) for (const [x, q] of [[-8, 0], [8, 0], [0, -9], [0, 9]]) D.push(bar([x, y, z + q], [Math.sign(x) * 3, y - 0.4, z + Math.sign(q) * 3], 0.5, 0.4));
  mass(G, M, pal.metal); mass(G, D, pal.metalD); const g = glowing(G, core, pal.glow, 'vorran-heart'); if (shared.auditBuild) return;
  halos(G, [30.4, 34.8, 39.2, 43.6, 48, 52.4].map(y => [0, y, z, 5]), pal.glow, 2, 0.34, { uniforms: { uT }, head: 'uniform float uT;\n', k: '(0.82 + 0.18 * sin(uT * 1.6 - aAt.y * 0.35))' }); if (g) g.onBeforeRender = () => { uT.value = performance.now() / 1000 % 3600; };
}
function house(G, pal){
  const S = [], D = [], M = [], K = [], glow = [], at = [], H = HOUSE, W = BRIDGE, mz = (W.z0 + W.z1) / 2, hz = (W.z1 - W.z0) / 2; const cz = (H.z0 + H.z1) / 2, l = (H.z1 - H.z0) / 2; S.push(B(H.x, 9.9, l, 0, 57, cz)); D.push(B(H.x + 0.5, 0.6, l + 0.5, 0, 66.4, cz), B(H.x + 0.3, 1, l + 0.3, 0, 57, cz));
  for (const y of [59.4, 62.6]) for (const [nx, half, o] of [[0, H.x, l], [1, l, H.x]]) for (const s of [-1, 1]) for (let t = -half + 1.6; t < half - 1; t += 2.6){ const x = nx ? s * (o + 0.02) : t, z = nx ? cz + t : cz + s * (o + 0.02), lit = (t * 7 + y) % 3 < 1.4; (lit ? glow : K).push(nx ? B(0.06, 0.7, 0.7, x, y, z) : B(0.7, 0.7, 0.06, x, y, z)); }
  // the bridge: glass on three sides and nobody in it
  D.push(B(W.x + 0.6, 0.7, hz + 0.6, 0, W.y + W.h, mz)); S.push(B(W.x, 1.1, 0.35, 0, W.y, W.z0 + 0.35), B(W.x, 0.7, 0.35, 0, W.y + W.h - 0.7, W.z0 + 0.35)); for (const s of [-1, 1]){ S.push(B(0.35, 1.1, hz, s * (W.x - 0.35), W.y, mz), B(0.35, 0.7, hz, s * (W.x - 0.35), W.y + W.h - 0.7, mz), B((W.x - W.door) / 2, W.h, 0.35, s * (W.x + W.door) / 2, W.y, W.z1 - 0.35)); for (let z = W.z0; z <= W.z1; z += 3.2) M.push(B(0.2, W.h, 0.2, s * (W.x - 0.35), W.y, z)); glow.push(B(0.3, 0.1, 2.4, s * 5, W.y + W.h - 0.14, mz)); } for (let x = -W.x + 2; x < W.x; x += 2.7) M.push(B(0.2, W.h, 0.2, x, W.y, W.z0 + 0.35));
  for (const s of [-1, 1]){ D.push(new THREE.SphereGeometry(2.6, 16, 10).translate(s * 7, W.y + W.h + 3.4, mz - 2)); M.push(turned([[1.3, 0], [0.9, 1.4]], 10).translate(s * 7, W.y + W.h + 0.6, mz - 2)); } M.push(lattice(14, 1.3, 1.3, 0.12).rotateZ(PI / 2).translate(0, W.y + W.h + 7.6, mz + 3)); for (const k of [0.4, 0.7, 0.95]) M.push(B(3.4 - k * 2, 0.12, 0.12, 0, W.y + W.h + 14 * k, mz + 3)); at.push([0, W.y + W.h - 0.6, mz, 5]);
  mass(G, S, pal.skin); mass(G, D, pal.skinD); mass(G, M, pal.rib); mass(G, K, pal.recess, { flat: true }); glowing(G, glow, pal.lamp, 'vorran-house-lamps'); if (shared.auditBuild) return; halos(G, at, pal.lamp, 1.6, 0.24);
  const glass = picture(new THREE.Mesh(mergeGeometries([B(W.x - 0.3, W.h - 1.8, 0.04, 0, W.y + 1.1, W.z0 + 0.35), ...[-1, 1].map(s => B(0.04, W.h - 1.8, hz, s * (W.x - 0.35), W.y + 1.1, mz))].map(plain)), new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }))); glass.name = 'vorran-glass'; G.add(glass); hersLens(0, 62, cz, H.x, 4.6, l); hersLens(0, W.y + W.h + 0.4, mz, W.x + 0.4, 0.4, hz + 0.4);
}

/* ---------------- what holds her ---------------- */
function gantries(G, pal){
  const L = [], D = [], Y = [], C = [], red = [], at = [], N = GANTRY, top = N.y + N.h, cut = !shared.auditBuild; BP.wires = [];
  N.at.forEach((z, i) => {
    for (const s of [-1, 1]){ const x = s * N.x; for (const a of [-1, 1]) for (const b of [-1, 1]) L.push(B(0.55, N.y, 0.55, x + a * 1.9, 0, z + b * 1.9)); for (let y = 2, k = 0; y < N.y - 3; y += 7.4, k++){ for (const b of [-1, 1]) D.push(bar([x - 1.9, y, z + b * 1.9], [x + 1.9, y + 7.4, z + b * 1.9], 0.3)); for (const a of [-1, 1]) D.push(bar([x + a * 1.9, y + (k % 2 ? 7.4 : 0), z - 1.9], [x + a * 1.9, y + (k % 2 ? 0 : 7.4), z + 1.9], 0.3)); D.push(B(2.3, 0.4, 2.3, x, y + 7.2, z)); } Y.push(B(2.6, 5, 2.6, x, 0, z)); L.push(bar([x, N.y - 16, z], [x - s * 17, N.y + 0.6, z], 1, 1.4)); }
    for (const b of [-1, 1]) L.push(B(N.x + 2.6, 1, 0.45, 0, N.y, z + b * 1.8), B(N.x + 2.6, 0.8, 0.45, 0, top - 0.8, z + b * 1.8)); for (let x = -N.x, k = 0; x < N.x - 1; x += 6.4, k++) for (const b of [-1, 1]) D.push(bar([x, N.y + (k % 2 ? 0.6 : N.h - 0.4), z + b * 1.8], [x + 6.4, N.y + (k % 2 ? N.h - 0.4 : 0.6), z + b * 1.8], 0.34));
    for (const x of [-30, -14, 14, 30]){ const k = taper(z), q = Math.abs(x) * k, y = z > FULL ? 0 : q < 24 * k + 0.1 ? 57 : 57 - (q - 24 * k) / (14 * k) * 9.4; Y.push(B(1.3, 1.5, 2.1, x, N.y - 1.4, z)); if (!y) continue; const slack = cut && z < CUT, W = slack ? BP.wires[i] ||= [] : C; if (slack) BP.feet.push(B(0.9, 0.8, 0.9, Math.sign(x) * q, y, z)); for (const o of [-0.5, 0.5]) W.push(bar([x + o, N.y - 1, z], [Math.sign(x) * q + o, y, z], 0.16)); if (!slack) D.push(B(0.9, 0.8, 0.9, Math.sign(x) * q, y, z)); }
    for (const s of [-1, 1]){ red.push(B(0.4, 0.5, 0.4, s * N.x, top, z)); at.push([s * N.x, top + 0.4, z, 3]); } for (const x of [-40, -20, 20, 40]) red.push(B(1.1, 0.2, 0.5, x, N.y - 0.2, z + 1.8));
  });
  for (const s of [-1, 1]) for (const y of [N.y + 1.4, N.y - 26]) L.push(B(0.6, 1, 116, s * N.x, y, -58));   // (tied to one another, end to end)
  mass(G, L, pal.gantry); mass(G, D, pal.gantryD); mass(G, Y, pal.stripe); mass(G, C, pal.recess, { flat: true }); if (shared.auditBuild) return; glowing(G, red.filter((_, i) => i % 6 < 2), pal.beacon, 'vorran-beacons'); glowing(G, red.filter((_, i) => i % 6 > 1), pal.lamp, 'vorran-gantry-lamps'); halos(G, at, pal.beacon, 2, 0.6, { uniforms: { uT }, head: 'uniform float uT;\n', k: '(0.35 + 0.65 * step(0.5, fract(uT * 0.4 + aAt.z * 0.013)))' });
}
function staging(G, pal){
  const W = [], P = [], Y = [], net = [], T = TOWER; for (const x of [T.x0, -47, T.x1]) for (const z of [T.z0, 10.6, 17, 23.9, T.z1]) if (x !== -47 || z < 11 || z > 23) P.push(B(0.11, 41, 0.11, x, 0, z)); for (let y = 4.5; y < 41; y += 4.5){ for (const x of [T.x0, T.x1]) P.push(B(0.08, 0.16, 11, x, y, 17)); for (const z of [T.z0, T.z1]) P.push(B(3, 0.16, 0.08, -47, y, z)); } for (let y = 0; y < 38; y += 9) for (const x of [T.x0, T.x1]) P.push(bar([x, y, T.z0], [x, y + 9, T.z1], 0.12));
  for (const f of FLATS){ const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2, hx = (f.x1 - f.x0) / 2, hz = (f.z1 - f.z0) / 2, n = Math.round(hx * 2 / 0.5); for (let i = 0; i < n; i++) W.push(B(0.22, 0.12, hz, f.x0 + (i + 0.5) * hx * 2 / n, f.y - 0.12, z)); for (const s of [-1, 1]) Y.push(B(hx, 0.24, 0.1, x, f.y - 0.4, z + s * (hz - 0.1))); if (hx > 3.2 && f.y < 60) for (const s of [-1, 1]){ for (let q = f.x0 + 1; q < f.x1; q += 2.9) P.push(B(0.05, 1.1, 0.05, q, f.y, z + s * hz)); Y.push(B(hx - 0.8, 0.07, 0.05, x, f.y + 1.05, z + s * hz)); } if (f.y > 60 && f.y < 80) for (const a of [f.z0 + 0.4, f.z1 - 0.4]) P.push(bar([f.x0 + 0.3, f.y - 0.2, a], [f.x1, f.y - 4.4, a], 0.2)); if (f.y > 80){ for (const a of [f.x0 + 0.3, f.x1 - 0.3]) for (const b of [f.z0 + 0.3, f.z1 - 0.3]) P.push(B(0.16, GANTRY.y - f.y + 0.4, 0.16, a, f.y, b)); for (const b of [f.z0, f.z1]) Y.push(B(hx, 0.08, 0.05, x, f.y + 1.05, b)); } }
  for (const s of STAIRS.slice(4, 8)) flight(s, W, Y); for (const [y, z] of [[29, 17], [11, 17], [38, 12]]) net.push(new THREE.PlaneGeometry(13, 7, 6, 1).rotateY(PI / 2).translate(T.x0 - 0.2, y + 3, z));
  mass(G, W, pal.wood); mass(G, P, pal.metalD); mass(G, Y, pal.stripe, { flat: true }); mass(G, net, pal.cloth1, { two: true });
}

/* ---------------- where to stand ---------------- */
/* a painted square on the ground under each load, and one on the deck it comes to; and the cages, foot and head */
function marks(G, pal){
  const Y = [], D = [], M = [], glow = [], sq = (x, y, z, hx, hz) => { for (const s of [-1, 1]) Y.push(B(hx, 0.04, 0.22, x, y, z + s * hz), B(0.22, 0.04, hz, x + s * hx, y, z)); for (const a of [-1, 1]) for (const b of [-1, 1]) glow.push(B(0.16, 0.3, 0.16, x + a * (hx + 0.3), y, z + b * (hz + 0.3))); };
  for (const c of LIFTS){ const [x, z] = pickOf(c); sq(x, 0.02, z, (c.hx || LIFT.hx) + 0.8, (c.hz || LIFT.hz) + 0.8); }
  for (const c of CAGES) for (const [[x, z], y, up] of [[c.foot, c.y0, 0], [c.top, c.y1, 1]]){ const h = up ? 3 : 2.7; for (const a of [-1, 1]) for (const b of [-1, 1]) M.push(B(0.07, h, 0.07, x + a * 1.1, y, z + b * 1.1)); for (const e of up ? [h] : [0.02, h]) D.push(B(1.2, 0.1, 1.2, x, y + e, z)); for (const a of [-1, 1]) Y.push(B(1.12, 0.08, 0.05, x, y + 1.1, z + a * 1.1)); Y.push(B(0.05, 0.08, 1.12, x - 1.1, y + 1.1, z), B(1.14, 0.3, 0.05, x, y + h - 0.3, z - 1.12), B(1.14, 0.3, 0.05, x, y + h - 0.3, z + 1.12)); glow.push(B(0.3, 0.12, 0.3, x, y + h - 0.12, z)); if (!up) for (const a of [-0.4, 0.4]) M.push(bar([x + a, y + h, z], [x + a, c.y1 + 3, z], 0.05)); else if (Math.abs(c.foot[0] - x) > 5) D.push(bar([c.foot[0], y + h + 0.1, c.foot[1]], [x, y + h + 0.1, z], 0.3, 0.4)); }
  mass(G, Y, pal.stripe, { flat: true }); mass(G, D, pal.metalD); mass(G, M, pal.metal, { flat: true }); glowing(G, glow, pal.lamp, 'vorran-marks');
}

/* ---------------- the cranes ---------------- */
const CR = { arms: [], loads: [], solids: [], out: {} };
function cranes(G, pal){
  CR.arms = []; CR.loads = []; CR.solids = []; const L = [], D = [], Y = [], red = [], at = [];
  for (const c of CRANES){ L.push(B(3.4, 3.2, 3.4, c.x, 0, c.z)); for (const a of [-1, 1]) for (const b of [-1, 1]) Y.push(B(0.34, JIB - 5, 0.34, c.x + a * 1.5, 3, c.z + b * 1.5)); for (let y = 3, k = 0; y < JIB - 5; y += 3.6, k++) for (const b of [-1, 1]){ D.push(bar([c.x + (k % 2 ? -1.5 : 1.5), y, c.z + b * 1.5], [c.x + (k % 2 ? 1.5 : -1.5), y + 3.6, c.z + b * 1.5], 0.17), bar([c.x + b * 1.5, y, c.z + (k % 2 ? 1.5 : -1.5)], [c.x + b * 1.5, y + 3.6, c.z + (k % 2 ? -1.5 : 1.5)], 0.17)); } }
  mass(G, L, pal.stoneD); mass(G, Y, pal.crane); mass(G, D, pal.crane); for (const c of LIFTS){ const s = liftSolid(c), o = liftAt(c, 0); s.x = o.x; s.z = o.z; s.h = o.y; s.y0 = o.y - 0.3; solids.push(s); CR.solids.push(s); }
  if (shared.auditBuild) return; 
  for (const c of CRANES){ const g = new THREE.Group(), r = c.r + 5; g.userData.noBake = true; g.name = 'vorran-jib'; g.position.set(c.x, JIB, c.z); g.add(paint([lattice(r + 14, 2.4, 2, 0.24).rotateY(-PI / 2).translate(0, 0, (r - 14) / 2), bar([0, 9, 0], [0, 1, r * 0.72], 0.16), bar([0, 9, 0], [0, 1, -13], 0.16), B(0.4, 9, 0.4, 0, 0, 0), B(1.4, 1, 1.4, 0, -1.8, 0)], pal.crane)); g.add(paint([B(2, 3.2, 2.2, 0, -2.6, -11), B(1.5, 2.6, 1.6, 2.4, -3.4, 2.6), B(1.1, 0.8, 1.4, 0, -2, c.r)], pal.metalD)); const b = glowing(g, [B(0.3, 0.4, 0.3, 0, 9.2, 0), B(0.3, 0.4, 0.3, 0, 1.4, r)], pal.beacon, 'vorran-jib-lamps'); void b; G.add(g); CR.arms.push(g); }
  for (const c of LIFTS){ const w = c === WINCH, hx = c.hx || LIFT.hx, hz = c.hz || LIFT.hz, g = new THREE.Group(), y1 = w ? 9 : 6; g.userData.noBake = true; g.name = 'vorran-load'; g.add(paint([B(hx, 0.3, hz, 0, -0.3, 0), ...[-0.62, 0, 0.62].map(k => B(0.14, 0.12, hz * 0.96, hx * k, -0.42, 0))], w ? pal.metal : pal.newplate));
    g.add(paint([...[-1, 1].flatMap(a => [-1, 1].map(b => bar([a * hx * 0.9, 0, b * hz * 0.9], [0, y1, 0], 0.09))), B(0.5, 1.1, 0.5, 0, y1, 0)], pal.metalD)); g.add(paint([...[-1, 1].flatMap(a => [B(0.16, 0.05, hz, a * (hx - 0.16), 0, 0), B(hx, 0.05, 0.16, 0, 0, a * (hz - 0.16))]), B(0.62, 0.3, 0.62, 0, y1 + 1.1, 0)], pal.stripe)); const cable = paint([B(0.09, 1, 0.09, -0.24, 0, 0), B(0.09, 1, 0.09, 0.24, 0, 0)], pal.recess); cable.position.y = y1 + 1.3; g.add(cable); g.traverse(o => { o.frustumCulled = false; if (o.isMesh && o !== g.children[0]) o.castShadow = false; }); G.add(g); CR.loads.push({ g, cable, y1, top: w ? 56.4 : JIB - 2 }); }
}
export const liftSolids = () => CR.solids;
/* the plate off that hook, for somebody to drop (game/vorran-launch.js): a copy, at the middle of itself */
export function plateOf(id){ const l = CR.loads[LIFTS.findIndex(c => c.id === id)], g = new THREE.Group(); g.userData.noBake = true; if (l) for (const i of [0, 2]) g.add(l.g.children[i].clone()); return g; }
/* once a frame (game/vorran.js), after the clock has moved: every load where it is, the solid under it as well */
export function stepVorran(t){
  LIFTS.forEach((c, i) => { const o = liftAt(c, t, CR.out), s = CR.solids[i], bare = t < c.bare || c === WINCH && HER.at !== 'whole'; if (s){ s.x = o.x; s.z = o.z; s.h = bare ? 901 : o.y; s.y0 = bare ? 900 : Math.max(0.05, o.y - 0.3); } const l = CR.loads[i]; if (!l || !l.g.parent) return; l.g.children[0].visible = l.g.children[2].visible = !bare; l.g.position.set(o.x, o.y, o.z); l.cable.scale.y = Math.max(0.1, l.top - o.y - l.y1 - 1.3); if (CR.arms[i]) CR.arms[i].rotation.y = o.a; });
}

/* ---------------- the welders ---------------- */
/* where somebody is working on her: [x, y, z]. A white point that stutters, and what falls off it */
const WELD = [[-38, 44, 12], [36, 40, 26], [-31, 52, 20], [22, 30, 40], [-24, 34, 38], [38, 46.5, -10], [28, 54, 6], [-37, 38, -18], [8, 57, 25], [-12, 37, 40], [30, 47, 33], [-38, 47, -28]];
function welders(G){
  if (shared.auditBuild) return; const N = 16, n = WELD.length * N, at = new Float32Array(n * 4), sd = new Float32Array(n * 2), R = rng(12); WELD.forEach(([x, y, z], i) => { for (let j = 0; j < N; j++){ const k = i * N + j; at.set([x, y, z, i * 1.7], k * 4); sd.set([R(), R()], k * 2); } });
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); q.setAttribute('aSd', new THREE.InstancedBufferAttribute(sd, 2)); q.instanceCount = n; const on = 'step(0.42, fract(sin(floor(uT * 0.5 + aAt.w) * 12.9 + aAt.w) * 437.5))';
  const m = picture(new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uT }, vertexShader: 'uniform float uT; attribute vec4 aAt; attribute vec2 aSd; varying vec2 vP; varying float vK; void main(){ vP = position.xy; float l = 1.5 + aSd.x * 1.3, u = fract(uT / l + aSd.y) * l, a = aSd.x * 40.0; vec3 v = vec3(sin(a) * 1.7, 1.2 * aSd.y, cos(a) * 1.7), p = aAt.xyz + v * u + vec3(0.0, -4.9 * u * u, 0.0), w = v + vec3(0.0, -9.8 * u, 0.0); vec4 c = viewMatrix * vec4(p, 1.0), d = viewMatrix * vec4(p - normalize(w) * (0.25 + 0.07 * length(w)), 1.0); vec2 s = normalize(c.xy - d.xy + vec2(0.001, 0.0)); vec4 r = mix(c, d, position.y); r.xy += vec2(-s.y, s.x) * position.x * (0.03 - 0.0011 * c.z); vK = (1.0 - u / l) * ' + on + ' * (1.0 - smoothstep(150.0, 260.0, -c.z)); gl_Position = projectionMatrix * r; }', fragmentShader: 'varying vec2 vP; varying float vK; void main(){ float e = 1.0 - abs(vP.x); gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.92, 0.7), vK) * e * (1.0 - vP.y) * vK * 1.5, 1.0); }' }))); m.frustumCulled = false; m.renderOrder = 5; m.name = 'vorran-sparks'; G.add(m);
  halos(G, WELD.map(([x, y, z], i) => [x, y, z, 0.7 + (i % 3) * 0.25]), 0xcfe8ff, 1.5, 0.7, { uniforms: { uT }, head: 'uniform float uT;\n', k: 'step(0.42, fract(sin(floor(uT * 0.5 + floor((aAt.x + aAt.z) * 3.0) * 0.17) * 12.9) * 437.5)) * (0.5 + 0.5 * fract(sin(floor(uT * 24.0) * 7.7 + aAt.x) * 91.3))' });
}

/* ---------------- the old one, on the breaking ground ---------------- */
function oldShip(G, pal){
  const H = [], D = [], R1 = [], M = [], O = OLD, y = O.y, R = rng(77); H.push(B(O.hx - 0.7, 8.4, O.hz - 0.2, O.x, 2, O.z)); D.push(B(O.hx - 0.02, 0.4, O.hz, O.x, y - 0.4, O.z), B(O.hx - 2.6, 2.2, O.hz - 1, O.x, 0, O.z)); for (const s of [-1, 1]){ for (let z = O.z - O.hz + 1; z < O.z + O.hz; z += 3.6){ D.push(B(0.24, 8.6, 0.3, O.x + s * (O.hx - 0.5), 2, z)); } R1.push(B(0.12, 1.5, O.hz - 0.4, O.x + s * (O.hx - 0.66), 7.6, O.z)); for (let z = O.z - O.hz + 3; z < O.z + O.hz - 2; z += 7.2) M.push(B(0.3, 1, 1.4, O.x + s * (O.hx - 0.6), 4.4, z)); }
  R1.push(B(2.4, 0.06, O.hz - 7, O.x - 7, y, O.z + 5), B(2.4, 0.06, O.hz - 7, O.x + 7, y, O.z + 5)); for (const z of [O.z - O.hz, O.z + O.hz]) for (let i = 0; i < 12; i++){ const x = O.x + (R() * 2 - 1) * (O.hx - 1), s = Math.sign(z - O.z); if (s > 0 && Math.abs(x - O.x) < 3.4) continue; M.push(bar([x, 1 + R() * 8, z], [x + (R() - 0.5), 1 + R() * 9, z + s * (0.6 + R() * 2)], 0.24)); }
  // her bridge, and somebody's broom
  H.push(B(9, 6, 4.4, O.x, y, 104.6), B(9, 0.6, 7.2, O.x, y + 5.4, 107.4)); for (const s of [-1, 1]) H.push(B(0.5, 6, 2.6, O.x + s * 8.5, y, 111.4)); R1.push(B(9.06, 0.7, 7.3, O.x, y + 6, 107.4)); M.push(B(6, 1, 0.5, O.x, y, 109.6), bar([O.x + 7.6, y, 110.2], [O.x + 7.9, y + 1.7, 109.5], 0.06)); const glass = [B(7.6, 1.6, 0.08, O.x, y + 2.2, 109.06)];
  for (const s of [-1, 1]) M.push(turned([[1.5, 0], [1.2, 5]], 10).translate(O.x + s * 5, y + 6, 103.4)); flight(STAIRS[8], M, R1); mass(G, H, pal.old3); mass(G, D, pal.metalD); mass(G, R1, pal.old1, { flat: true }); mass(G, M, pal.metal); mass(G, glass, pal.recess, { flat: true }); if (!shared.auditBuild){ lens(O.x, 5, O.z, O.hx - 0.6, 5, O.hz - 0.4); lens(O.x, y + 5.7, 107.4, 9, 0.3, 7); }
}

/* ---------------- the sea, and what stands in it ---------------- */
function sea(G, L){
  const pal = L.pal, W0 = ZONE_WORLDS.zoVorran, E = HALF + 2, W = []; for (const [x, z, hx, hz] of [[0, -E - 1.5, E + 3, 1.5], [0, E + 1.5, E + 3, 1.5], [-E - 1.5, 0, 1.5, E], [E + 1.5, 0, 1.5, E]]) W.push(B(hx, 9, hz, x, -8.96, z)); mass(G, W, pal.stoneD, { flat: true });
  if (shared.auditBuild) return; for (const o of G.children) if (o.geometry && o.geometry.type === 'RingGeometry') o.visible = false;
  const sh = new THREE.Shape(); sh.moveTo(-2600, -2600); sh.lineTo(2600, -2600); sh.lineTo(2600, 2600); sh.lineTo(-2600, 2600); const h = new THREE.Path(); h.moveTo(-E, -E); h.lineTo(-E, E); h.lineTo(E, E); h.lineTo(E, -E); sh.holes.push(h); const sun = new THREE.Vector3(...W0.light.dir).normalize();
  const m = picture(new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, -4.4, 0), new THREE.ShaderMaterial({ fog: false, uniforms: { uT, uA: { value: new THREE.Color(pal.sea) }, uB: { value: new THREE.Color(pal.seaD) }, uF: { value: new THREE.Color(W0.fog) }, uG: { value: new THREE.Color(W0.light.sun) }, uS: { value: sun } }, vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: 'uniform float uT; uniform vec3 uA, uB, uF, uG, uS; varying vec3 vW; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); } void main(){ vec3 v = vW - cameraPosition; float d = length(v); vec2 p = vW.xz * 0.06; float a = ns(p + vec2(uT * 0.09, uT * 0.05)) * 0.6 + ns(p * 2.7 - vec2(uT * 0.12, 0.0)) * 0.4, b = ns(p * 7.0 + vec2(0.0, uT * 0.5)); vec3 c = mix(uB, uA, smoothstep(0.3, 0.7, a)); float g = pow(max(0.0, dot(normalize(v.xz), -normalize(uS.xz)) * -1.0), 26.0); c += uG * g * (0.22 + 0.9 * step(0.62, b)) * smoothstep(30.0, 200.0, d) * 0.7; gl_FragColor = vec4(mix(c, uF, smoothstep(180.0, 1500.0, d) * 0.92), 1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }' }))); m.name = 'vorran-sea'; m.onBeforeRender = () => { uT.value = performance.now() / 1000 % 3600; }; G.add(m);
  // the ships that are waiting their turn, up to their necks in it, and the lines of other yards behind them
  const F = [], R = rng(202), wedge = (l, w, t) => loft([{ z: -l, w: w, h: t, t: 0.6, b: 0.8 }, { z: l * 0.2, w: w * 0.62, h: t * 0.9, t: 0.5, b: 0.8 }, { z: l, w: w * 0.05, h: t * 0.3, t: 0.6, b: 0.8 }]); for (const [x, z, l, ya, pi, ro] of [[-330, -430, 170, 2.5, 0.5, 0.35], [110, -620, 270, 0.5, 0.62, -0.5], [430, -430, 190, -1.9, 0.34, 0.55], [600, -40, 230, -0.6, 0.55, -0.4], [-640, -100, 260, 0.8, 0.45, 0.5], [-520, 360, 180, 2.1, 0.3, -0.6], [480, 400, 190, -2.6, 0.42, 0.45], [-60, 660, 230, 1.9, 0.36, -0.45]]){ const t = l * 0.13, g = mergeGeometries([wedge(l, l * 0.52, t), loft([{ z: -l * 0.92, w: l * 0.24, h: l * 0.05, y: t, t: 0.7 }, { z: l * 0.25, w: l * 0.05, h: l * 0.03, y: t * 0.86, t: 0.7 }]), B(l * 0.1, l * 0.17, l * 0.09, 0, t * 0.8, -l * 0.62), B(l * 0.24, l * 0.06, l * 0.05, 0, t * 0.8 + l * 0.17, -l * 0.62), ...[-1, 0, 1].map(s => new THREE.CylinderGeometry(l * 0.07, l * 0.09, l * 0.12, 12).rotateX(PI / 2).translate(s * l * 0.26, 0, -l * 1.03)), ...[0.1, 0.35, 0.6].flatMap(k => [-1, 1].map(s => B(l * 0.02, l * 0.03, l * 0.05, s * l * 0.3 * (1 - k), t * 0.85, -l * 0.6 + k * l)))].map(plain)); F.push(g.rotateZ(ro).rotateX(-pi).rotateY(ya).translate(x, l * 0.12, z)); }
  for (let i = 0; i < 26; i++){ const a = R() * PI * 2, d = 560 + R() * 900, x = Math.sin(a) * d, z = Math.cos(a) * d, h = 40 + R() * 90, w = 26 + R() * 30; for (const s of [-1, 1]) F.push(plain(B(1.8, h, 1.8, x + s * w, -4, z))); F.push(plain(B(w + 6, 4, 2, x, h - 4, z))); if (R() < 0.5) F.push(plain(bar([x, h, z], [x + 50, h + 16, z + 20], 2))); }
  const far = picture(new THREE.Mesh(mergeGeometries(F.map(plain)), farHaze(toonUnique(pal.far)))); far.name = 'vorran-far'; G.add(far);
}

/* ---------------- she comes in two ---------------- */
/* Everything of HER is built in one piece and then parted at CUT: what is north of it goes in a group of its own, which is drawn where it hangs
   until the day it does not (poseBow). A long piece is cut through; a short one goes whole, to whichever side has more of it, so the edge is torn */
const BP = { g: null, wires: [], feet: [], lines: [], torn: null, scar: null, home: null, pieces: [] };
function part(geom){
  const g = geom.index ? geom.toNonIndexed() : geom, names = Object.keys(g.attributes), out = [0, 1].map(() => Object.fromEntries(names.map(n => [n, []]))), A = names.map(n => [n, g.attributes[n].array, g.attributes[n].itemSize]), P = g.attributes.position.array;
  const put = (o, vs) => { for (let k = 1; k + 1 < vs.length; k++) for (const v of [vs[0], vs[k], vs[k + 1]]) for (const [n] of A) out[o][n].push(...v[n]); }, vert = (i) => Object.fromEntries(A.map(([n, a, w]) => [n, Array.from(a.subarray(i * w, i * w + w))])), mix = (a, b, t) => Object.fromEntries(A.map(([n]) => [n, a[n].map((x, i) => x + (b[n][i] - x) * t)]));
  for (let i = 0; i < P.length / 3; i += 3){
    const z = [P[i * 3 + 2], P[i * 3 + 5], P[i * 3 + 8]], lo = Math.min(...z), hi = Math.max(...z); if (hi <= CUT || lo >= CUT || hi - lo < 5){ const o = hi <= CUT || (lo < CUT && (z[0] + z[1] + z[2]) / 3 < CUT) ? 1 : 0; for (const [n, a, w] of A) for (let k = i * w; k < (i + 3) * w; k++) out[o][n].push(a[k]); continue; }
    const V = [vert(i), vert(i + 1), vert(i + 2)], S = [[], []]; for (let k = 0; k < 3; k++){ const a = V[k], b = V[(k + 1) % 3], za = z[k], zb = z[(k + 1) % 3]; S[za < CUT ? 1 : 0].push(a); if ((za < CUT) !== (zb < CUT)){ const m = mix(a, b, (CUT - za) / (zb - za)); S[0].push(m); S[1].push(m); } } put(0, S[0]); put(1, S[1]);
  }
  return out.map(o => { if (!o.position.length) return null; const q = new THREE.BufferGeometry(); for (const [n, , w] of A) q.setAttribute(n, new THREE.Float32BufferAttribute(o[n], w)); return q; });
}
function parted(T, G, S){
  for (const m of [...T.children]){ T.remove(m); const at = m.geometry.attributes.aAt;
    if (at){ for (const [side, to] of [[0, G], [1, S]]){ const idx = []; for (let i = 0; i < at.count; i++) if ((at.getZ(i) < CUT ? 1 : 0) === side) idx.push(i); if (!idx.length) continue; const q = m.geometry.clone(), a = new Float32Array(idx.length * 4); idx.forEach((k, i) => { for (let c = 0; c < 4; c++) a[i * 4 + c] = at.array[k * 4 + c]; }); q.setAttribute('aAt', new THREE.InstancedBufferAttribute(a, 4)); q.instanceCount = idx.length; const o = new THREE.Mesh(q, m.material); o.userData = { ...m.userData }; o.frustumCulled = false; o.renderOrder = m.renderOrder; o.name = m.name; to.add(o); if (side) BP.lamps.push(o); } continue; }
    part(m.geometry).forEach((q, side) => { if (!q) return; const o = new THREE.Mesh(q, m.material); o.userData = { ...m.userData }; o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.name = m.name; o.onBeforeRender = m.onBeforeRender; o.renderOrder = m.renderOrder; (side ? S : G).add(o); if (side && m.material.isMeshBasicMaterial) BP.lamps.push(o); });
  }
}
/* the bow, t seconds after she parts: how far north, up, nose up, heeled and slewed round */
const _p = [0, 0, 0, 0, 0, 0];
export function bowPose(t){
  const L = BOWS; let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), h = b[0] - a[0], s = (k, j) => { const p = L[Math.max(0, k - 1)], q = L[Math.min(L.length - 1, k + 1)]; return q === p ? 0 : (q[j] - p[j]) / (q[0] - p[0]); };
  for (let j = 1; j < 6; j++){ const m0 = i === 0 ? 0 : s(i, j), m1 = i + 1 === L.length - 1 ? 0 : s(i + 1, j), u2 = u * u, u3 = u2 * u; _p[j] = (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * h * m1; } return _p;
}
const MID = [0, 42, -116], _m = new THREE.Matrix4(), _q = new THREE.Matrix4();
export const bowMatrix = (p) => _m.makeTranslation(MID[0], MID[1] + p[2], MID[2] - p[1]).multiply(_q.makeRotationY(p[5])).multiply(_q.makeRotationX(p[3])).multiply(_q.makeRotationZ(p[4])).multiply(_q.makeTranslation(-MID[0], -MID[1], -MID[2]));
export function poseBow(p){ if (!BP.g) return; BP.g.matrix.copy(bowMatrix(p)); BP.g.matrixWorldNeedsUpdate = true; moveProps(BOW, BP.g.matrix); }
export const bowGroup = () => BP.g;
/* the wires that held her up: `n` of the three gantries have let go of theirs */
export function snapWires(n){ BP.lines.forEach((m, i) => { m.scale.y = i < n ? 0.24 + i * 0.05 : 1; }); }
/* the lamps in the front of her: on, off, or not sure */
export const bowLamps = (on) => { for (const m of BP.lamps) m.visible = on; };
/* where she is ('whole', 'going', 'gone'), her walls and all that is on her with her; and with her front gone, what is there instead */
export function berthBow(at){
  HER.at = at; const whole = at === 'whole', home = at === 'gone'; for (const c of solids) if (c.ship === 'bow' || c.ship === 'home'){ const H = c.at0 ||= { y0: c.y0, h: c.h }, here = c.ship === 'bow' ? whole : home; c.y0 = here ? H.y0 : 900; c.h = here ? H.h : 901; } solidsChanged();
  if (at !== 'going'){ poseBow(whole ? BOWS[0] : REST); snapWires(whole ? 0 : 3); bowLamps(whole); }
  const north = CRANES[2]; if (whole) north.stop = WINCH.stop = undefined; else { north.stop ??= -1; WINCH.stop ??= -1; } const w = CR.loads[LIFTS.indexOf(WINCH)]; if (w) w.g.visible = whole;
  if (!BP.g) return; if (!whole) torn(); if (BP.torn) BP.torn.visible = !whole; if (home) moveIn(); if (BP.home) BP.home.visible = home; if (BP.scar) BP.scar.visible = home;
}
/* what the break left: pipe and cable out of both ends, and the ribs bent after her */
function torn(){
  if (BP.torn || shared.auditBuild) return; const G = BP.torn = new THREE.Group(), pal = BP.pal, R = rng(505); G.name = 'vorran-torn'; G.userData.noBake = true;
  for (const [to, s] of [[G, -1], [BP.g, 1]]){ const P = [], M = []; for (const d of DECKS){ const w = d.w - 1; for (let i = 0; i < 15; i++){ const x = (R() * 2 - 1) * w, l = 1 + R() * 3.4; P.push(bar([x, d.y - 0.9 - R() * 0.4, CUT - s * 2], [x + (R() - 0.5) * 1.4, d.y - 1.4 - R() * 2.4, CUT + s * l], 0.14 + R() * 0.22)); if (i % 3 === 0) P.push(bar([x + 0.8, d.y - 0.5, CUT], [x + 0.8 + (R() - 0.5), d.y - 4 - R() * 4, CUT + s * 0.7], 0.08)); if (i % 2) M.push(B(1 + R() * 1.6, 0.16, 0.8 + R() * 1.6, 0, 0, 0).rotateX(s * (0.3 + R() * 0.9)).translate(x, d.y - 0.6, CUT + s * 0.7)); } } for (const x of [-37.4, -30, 30, 37.4]) for (const y of [33, 41, 49]) P.push(bar([x, y, CUT - s * 3], [x * (0.97 + R() * 0.08), y - 1 + R() * 2, CUT + s * (2 + R() * 4)], 0.4, 0.6)); to.add(paint(P, pal.ribD), paint(M, pal.skinD, true)); }
  // …and down in the slip, what she did on her way out
  const D = [], S = [], g = BP.scar = new THREE.Group(); g.userData.noBake = true; for (const s of [-1, 1]) for (let z = CUT - 8; z > -HALF + 2; z -= 6){ const w = 1.2 + R() * 1.6; D.push(new THREE.PlaneGeometry(w, 6.2).rotateX(-PI / 2).translate(s * (13 + R() * 0.8), 0.035, z)); if (R() < 0.7) D.push(new THREE.PlaneGeometry(0.5 + R(), 6.4).rotateX(-PI / 2).translate(s * (4 + R() * 6), 0.035, z)); if (R() < 0.6) S.push(new THREE.BoxGeometry(1 + R() * 2.4, 0.1, 0.8 + R() * 1.8).rotateY(R() * 6).translate(s * (17 + R() * 17), 0.06, z)); } const a = paint(D, pal.recess), b = paint(S, pal.skinD); a.castShadow = b.castShadow = false; g.add(a, b); BP.root.add(g); BP.root.add(G);
  // the driver's cage, let down as far as the ground
  const C = [], [x, z] = [16, -47.4], Y = []; for (const i of [-1, 1]) for (const j of [-1, 1]) C.push(B(0.07, 2.7, 0.07, x + i * 1.1, 0, z + j * 1.1)); C.push(B(1.2, 0.1, 1.2, x, 0.02, z), B(1.2, 0.1, 1.2, x, 2.7, z)); for (const i of [-0.4, 0.4]) C.push(bar([x + i, 2.7, z], [x + i, 95, z], 0.05)); for (const i of [-1, 1]) Y.push(B(1.12, 0.08, 0.05, x, 1.1, z + i * 1.1)); G.add(paint(C, pal.metal), paint(Y, pal.stripe));
}
function moveIn(){ if (BP.home || shared.auditBuild) return; const g = BP.home = new THREE.Group(); g.name = 'vorran-home'; g.userData.noBake = true; BP.root.add(g); drawPieces(BP.pieces.filter(p => p.own === 'home'), g, null); halos(g, BP.pieces.filter(p => p.own === 'home' && p.t !== 'campfire').map(p => [p.x, p.gy + 2, p.z + 1.6 * (p.f || 1), 2.4]), BP.pal.lamp, 1.6, 0.3); }
/* the last thing of the build (world/zone-stream.js): is she still in one piece? */
export function settleBow(){ berthBow(!shared.auditBuild && (zoneMemo('vorran').quests || {}).weigh ? 'gone' : 'whole'); }

export function buildVorranSets(L, plan){
  const G = shared.arenaGroup, pal = L.pal, whole = shared.auditBuild; for (const s of vorranSolids()) solids.push(s);
  Object.assign(BP, { g: null, wires: [], feet: [], lines: [], lamps: [], torn: null, scar: null, home: null, pieces: plan.pieces.filter(p => p.own), pal, root: G }); CRANES[2].stop = WINCH.stop = undefined; for (const c of LIFTS) c.bare = undefined;
  const T = whole ? G : new THREE.Group(); skin(T, pal); ribs(T, pal); decks(T, pal); heart(T, pal); house(T, pal); gantries(G, pal); staging(G, pal); marks(G, pal); cranes(G, pal); welders(G); oldShip(G, pal); sea(G, L); stepVorran(0); if (whole) return;
  mass(T, BP.feet, pal.gantryD); const S = new THREE.Group(); S.name = 'vorran-bow'; S.userData.noBake = true; S.matrixAutoUpdate = false; parted(T, G, S); G.add(S); drawPieces(BP.pieces.filter(p => p.own === 'bow'), S, BOW); BP.g = S;
  const y0 = GANTRY.y - 1; BP.lines = BP.wires.filter(Boolean).map(w => { const m = paint(w.map(q => q.translate(0, -y0, 0)), pal.recess); m.position.y = y0; m.name = 'vorran-wires'; G.add(m); return m; });
}
