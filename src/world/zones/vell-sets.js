// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT VELL PUTS DOWN WHOLE (world/zone-stream.js SETS): once, with the arena, never dropped.
     · the sea and the Tollman (vell-sea.js);
     · every floor there is to stand on, cut from data/zone-vell.js, with its walls, its rails and its ramps, each faced as its place is faced;
     · THE GALLOWS: her hull, her cell blocks, her bridge, and the two chains that hold her;
     · the cliffs of the Crown, the rocks that stand alone, what is left of the Meridian Honour, and the Dark Light. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { farHaze } from '../ink.js';
import { lattice, rng, turned } from '../shapes.js';
import { bar, loft } from '../craft/kit.js';
import { halos, lens, mass, picture, plain } from './thane-sets.js';
import { CROWN, FLOORS, LADDERS, LIGHT, RAMPS, SEA, SHIP, STACKS, TEETH, crownY, dryY, harbour, homeward } from '../../data/zone-vell.js';
import { VOYAGE, pullAt } from '../../data/vell-quests.js';
import { zoneMemo } from '../../game/profile.js';
import { moveProps, propOwner } from '../camblock.js';
import { solidsChanged } from '../collision.js';
import { drawPieces } from '../zone-stream.js';
import { RAIL, railLay, rampSides, sideBox, sideLay, vellSolids } from './vell-kit.js';
import { buildSea, freshLee, stepSea } from './vell-sea.js';

const PI = Math.PI, B = (hx, h, hz, x, y, z) => new THREE.BoxGeometry(hx * 2, h, hz * 2).translate(x, y + h / 2, z), box = (b, y0, y1) => B(b.hx, y1 - y0, b.hz, b.x, y0, b.z);
const geo = (P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
const rect = (P, x0, z0, x1, z1, y00, y10, y01, y11) => P.push(x0, y00, z0, x0, y01, z1, x1, y10, z0, x1, y10, z0, x0, y01, z1, x1, y11, z1);

/* ---------------- floors, walls, rails ---------------- */
/* each floor less whatever is cut into it or built on it: squares of up to 8 m, down to half a metre along an edge */
function floors(G, pal, is){
  const by = {}, FL = FLOORS.filter(is), RA = RAMPS.filter(is), tone = { stone: pal.quay, wood: pal.wood, hull: pal.deck, deck: pal.metalD, imp: pal.plate, wreck: pal.rust, rock: pal.sand };
  for (const f of FL){ const P = by[f.face] ||= [], own = (x, z) => Math.abs(dryY(x, z) - f.y) < 0.01 && !RAMPS.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
    const cut = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0; let n = 0, all = 0; const e = 0.08; for (const [a, b] of [[x0 + e, z0 + e], [x1 - e, z0 + e], [x0 + e, z1 - e], [x1 - e, z1 - e], [(x0 + x1) / 2, (z0 + z1) / 2]]){ all++; if (own(a, b)) n++; }
      let split = n > 0 && n < all; if (!split && (w > 1.1 || d > 1.1)) for (let x = x0 + 0.25; !split && x < x1; x += 1) for (let z = z0 + 0.25; z < z1; z += 1) if (own(x, z) !== (n > 0)){ split = true; break; }
      if (!split){ if (n) rect(P, x0, z0, x1, z1, f.y, f.y, f.y, f.y); return; } if (w <= 0.55 && d <= 0.55){ if (n > 2) rect(P, x0, z0, x1, z1, f.y, f.y, f.y, f.y); return; }
      const mx = w > 0.55 ? Math.round((x0 + x1)) / 2 : x1, mz = d > 0.55 ? Math.round((z0 + z1)) / 2 : z1; for (const [a, b] of [[x0, mx], [mx, x1]]) for (const [c, q] of [[z0, mz], [mz, z1]]) if (b - a > 0.01 && q - c > 0.01) cut(a, c, b, q); };
    for (let x = f.x0; x < f.x1; x += 8) for (let z = f.z0; z < f.z1; z += 8) cut(x, z, Math.min(f.x1, x + 8), Math.min(f.z1, z + 8)); }
  const slope = []; for (const r of RA){ const h = (x, z) => r.d === 's' || r.d === 'n' ? (Math.abs(z - (r.d === 's' ? r.z1 : r.z0)) < 0.01 ? r.y0 : r.y1) : (Math.abs(x - (r.d === 'e' ? r.x1 : r.x0)) < 0.01 ? r.y0 : r.y1); rect(slope, r.x0, r.z0, r.x1, r.z1, h(r.x0, r.z0), h(r.x1, r.z0), h(r.x0, r.z1), h(r.x1, r.z1)); }
  for (const k in by) mass(G, [geo(by[k])], tone[k], { two: k === 'deck' || k === 'wood' }).castShadow = k === 'deck' || k === 'wood'; mass(G, [geo(slope)], pal.metalD);
  // treads across every ramp, so it reads as one
  const treads = []; for (const r of RA){ const al = r.d === 's' || r.d === 'n', len = al ? r.z1 - r.z0 : r.x1 - r.x0, n = Math.round(len / 0.9), m = al ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2, w = (al ? r.x1 - r.x0 : r.z1 - r.z0) / 2 - 0.42; for (let i = 0; i < n; i++){ const k = (i + 0.5) / n, y = r.y1 + (r.y0 - r.y1) * k, a = r.d === 's' ? r.z0 + len * k : r.d === 'n' ? r.z1 - len * k : r.d === 'e' ? r.x0 + len * k : r.x1 - len * k; treads.push(al ? B(w, 0.07, 0.09, m, y, a) : B(0.09, 0.07, w, a, y, m)); } } mass(G, treads, pal.metal, { flat: true });
}
/* a side, faced as its place is */
function walls(G, pal, is){
  const l = { stone: [], stoneD: [], imp: [], impD: [], stripe: [], metal: [], metalD: [], rust: [], rock: [], rockD: [], wood: [], woodD: [], tide: [], hull: [], hullD: [] }, R = rng(17), glow = [], glowAt = [];
  const along = (r, t, u) => r.al ? [t, r.at + r.o * u] : [r.at + r.o * u, t], bit = (r, t, w, y0, y1, u0, u1) => box(sideBox(r, u0, u1, t - w, t + w), y0, y1);
  for (const r of sideLay.filter(is)){
    const f = r.key === 'down', out = f ? 0.02 : -0.02, q = f ? 1 : -1, b = sideBox(r, f ? -0.7 : 0, f ? 0 : 0.7), len = r.b - r.a, lo = Math.max(r.low - 0.3, 3), h = r.top - lo; if (r.face === 'hull' && r.key === 'down' && r.top < 22) continue;   // (her own hull has those)
    const u = (d) => f ? d : -d;   // (which way the face looks)
    if (r.face === 'stone'){ l.stone.push(box(b, lo, r.top)); for (let y = lo + 0.8, i = 0; y < r.top - 0.4; y += 1.25, i++) l.stoneD.push(box(sideBox(r, u(0), u(0.06)), y, y + 0.1)); for (let t = r.a + 3; t < r.b - 1; t += 5.5 + R() * 3){ const w = 0.6 + R() * 0.5; l.stoneD.push(bit(r, t, w, lo, r.top - 0.7 - R(), u(0), u(0.42))); } l.stone.push(box(sideBox(r, u(-0.3), u(0.14)), r.top - 0.42, r.top + 0.02)); if (r.sea) l.tide.push(box(sideBox(r, u(0), u(0.09)), lo, 11.6)); }
    else if (r.face === 'imp'){ l.imp.push(box(b, lo, r.top)); for (let t = r.a + 1; t < r.b; t += 4) l.impD.push(bit(r, t, 0.34, lo, r.top - 0.5, u(0), u(0.4))); l.impD.push(box(sideBox(r, u(-0.1), u(0.5)), r.top - 0.5, r.top + 0.03)); if (h > 6){ l.impD.push(box(sideBox(r, u(0), u(0.22)), lo + h * 0.52, lo + h * 0.52 + 0.5)); l.stripe.push(box(sideBox(r, u(0), u(0.05)), r.top - 1.5, r.top - 0.9)); if (!r.sea || h > 9) for (let t = r.a + 5; t < r.b - 2; t += 8){ glow.push(bit(r, t, 0.6, r.top - 2.5, r.top - 2.2, u(0), u(0.12))); const p = along(r, t, u(0.5)); glowAt.push([p[0], r.top - 2.4, p[1], 1]); } } if (r.sea) l.tide.push(box(sideBox(r, u(0), u(0.46)), lo, 11.4)); }
    else if (r.face === 'wreck'){ l.rust.push(box(b, lo, r.top)); for (let t = r.a + 0.8; t < r.b; t += 2.2) l.hullD.push(bit(r, t, 0.12, lo, r.top, u(0), u(0.16))); for (let t = r.a + 1.5; t < r.b - 1; t += 3.4 + R() * 3) l.metalD.push(bit(r, t, 0.6 + R() * 0.6, lo + R() * h * 0.5, lo + h * (0.6 + R() * 0.3), u(0), u(0.06))); }
    else if (r.face === 'rock'){ for (let t = r.a; t < r.b; t += 2.4){ const w = 1.6 + R() * 1.4; l.rock.push(new THREE.DodecahedronGeometry(w, 0).scale(1, h / w / 1.7, 0.8).rotateY(R() * 6).translate(...((p) => [p[0], lo + h * 0.42, p[1]])(along(r, t, u(-0.7))))); } l.rock.push(box(b, lo, r.top - 0.1)); }
    else if (r.face === 'hull'){ l.hull.push(box(b, lo, r.top)); l.hullD.push(box(sideBox(r, u(0), u(0.12)), r.top - 0.6, r.top - 0.3)); for (let t = r.a + 1.6; t < r.b - 1; t += 2.4){ glow.push(bit(r, t, 0.5, lo + h * 0.55, lo + h * 0.55 + 0.7, u(0), u(0.05))); } }
    else if (r.face === 'deck') l.metalD.push(box(sideBox(r, -0.3, 0), r.top - 0.5, r.top)); else l.wood.push(box(sideBox(r, -0.2, 0), r.top - 0.3, r.top));
  }
  // piles under what stands on legs
  for (const f of FLOORS.filter(is)) if (f.face === 'wood' || f.face === 'deck'){ const L = f.face === 'wood' ? l.woodD : l.metalD, w = f.face === 'wood' ? 0.2 : 0.26; for (let x = f.x0 + 0.4; x <= f.x1 - 0.3; x += (f.x1 - f.x0 - 0.8) / Math.max(1, Math.round((f.x1 - f.x0) / 5))) for (let z = f.z0 + 0.4; z <= f.z1 - 0.3; z += (f.z1 - f.z0 - 0.8) / Math.max(1, Math.round((f.z1 - f.z0) / 4.6))) L.push(B(w, f.y - 1.6, w, x, 1.2, z)); }
  for (const w of rampSides.filter(w => is(w.r))){ const F = FLOORS.find(f => f.place === w.r.place).face; (F === 'stone' ? l.stoneD : F === 'imp' ? l.impD : F === 'wreck' ? l.hullD : l.metalD).push(B(w.hx, w.r.y1 - w.r.y0 + 0.5, w.hz, w.x, w.r.y0 - 0.4, w.z)); }
  // the rails: chain and post where people live, plate on the ship, bar and plate on the Empire's
  for (const r of railLay.filter(is)){ const len = r.b - r.a, m = (r.a + r.b) / 2, P = (t, y0, y1, w = 0.05) => bit(r, t, w, y0, y1, -0.3, -0.18), n = Math.max(1, Math.round(len / 2.4)); if (r.face === 'hull'){ l.hull.push(bit(r, m, len / 2, r.y - 0.1, r.y + RAIL - 0.1, -0.3, -0.12)); l.hullD.push(bit(r, m, len / 2, r.y + RAIL - 0.12, r.y + RAIL, -0.36, -0.06)); continue; }
    const post = r.face === 'stone' || r.face === 'wood' || r.face === 'rock' ? l.woodD : l.metalD, top = post === l.woodD ? l.wood : l.metal; for (let i = 0; i <= n; i++) post.push(P(r.a + 0.08 + (len - 0.16) * i / n, r.y, r.y + RAIL, 0.07)); for (const y of [0.5, 0.98]) top.push(bit(r, m, len / 2, r.y + y, r.y + y + 0.07, -0.27, -0.2)); }
  const C = { ...pal, tide: pal.weed }; for (const k in l) mass(G, l[k], C[k], { flat: ['stripe', 'metal', 'tide'].includes(k) });
  if (glow.length && !shared.auditBuild){ const g = picture(new THREE.Mesh(mergeGeometries(glow.map(plain)), farHaze(new THREE.MeshBasicMaterial({ color: pal.lamp, toneMapped: false })))); g.name = 'vell-lamps'; G.add(g); halos(G, glowAt, pal.lamp, 1.3, 0.3); }
  for (const r of sideLay.filter(is)) if (r.key === 'up' && !shared.auditBuild){ const b = sideBox(r, 0.1, 1.1); lens(b.x, (r.low + r.top) / 2 - 0.2, b.z, b.hx, (r.top - r.low) / 2 - 0.2, b.hz); }
}

/* ---------------- the Gallows ---------------- */
const wide = (z) => z > -76 ? 17.4 : 17.4 * Math.max(0, 1 - Math.pow((-76 - z) / 36, 1.9)), rows = [[2, 0.66, 9], [7, 0.78, 6], [11, 0.87, 3.6], [16, 0.95, 1.4], [20.9, 1, 0]];
function gallows(G, pal){
  const zs = []; for (let z = 18.1; z > -76; z -= 7.84) zs.push(z); for (let z = -76; z > -111.6; z -= 3) zs.push(z); zs.push(-112); const side = (s) => rows.map(([y, k, back]) => zs.map(z => { const q = Math.min(z, 18.1), t = (18.1 - q) / 130.1, zz = q + back * t * t; return [s * wide(q) * (k + (1 - k) * 0.4 * (z > -60 ? 1 : 0)), y, zz]; })), P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...b, ...d, ...c);
  for (const s of [-1, 1]){ const g = side(s); for (let j = 0; j + 1 < g.length; j++) for (let i = 0; i + 1 < zs.length; i++) s > 0 ? quad(g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]) : quad(g[j][i], g[j + 1][i], g[j][i + 1], g[j + 1][i + 1]); }
  { const a = side(-1).map(r => r[0]), b = side(1).map(r => r[0]); for (let j = 0; j + 1 < a.length; j++) quad(a[j], b[j], a[j + 1], b[j + 1]); }
  mass(G, [geo(P)], pal.hullB, { two: true }); const cap = []; for (let i = 0; i + 1 < zs.length; i++){ const w0 = wide(zs[i]), w1 = wide(zs[i + 1]); cap.push(-w0, 20.96, zs[i], w0, 20.96, zs[i], -w1, 20.96, zs[i + 1], w0, 20.96, zs[i], w1, 20.96, zs[i + 1], -w1, 20.96, zs[i + 1]); } mass(G, [geo(cap)], pal.metalD);
  const D = [], M = [], K = [], glow = [], at = [], red = [], S = SHIP, R = rng(5);
  // strakes down her sides, a port to every cell, and the rust that runs from it
  const on = (s, z, y) => { const r = side(s); let j = 0; while (j < rows.length - 2 && rows[j + 1][0] < y) j++; const k = (y - rows[j][0]) / (rows[j + 1][0] - rows[j][0]); let i = 0; while (i < zs.length - 2 && zs[i + 1] > z) i++; const t = (zs[i] - z) / (zs[i] - zs[i + 1]), mix = (a, b, q) => a.map((v, n) => v + (b[n] - v) * q); return mix(mix(r[j][i], r[j][i + 1], t), mix(r[j + 1][i], r[j + 1][i + 1], t), k); };
  for (const s of [-1, 1]){ for (const y of [12.6, 17.4, 20.6]) for (let i = 0; i + 1 < zs.length; i++){ const a = on(s, zs[i], y), b = on(s, zs[i + 1] + 0.01, y); D.push(bar([a[0] + s * 0.1, a[1], a[2]], [b[0] + s * 0.1, b[1], b[2]], 0.5, y > 20 ? 0.7 : 0.34)); }
    for (const y of [14.6, 18.8]) for (let z = 14; z > -88; z -= 3.6){ if (Math.abs(z + 6) < 11 && y < 15) continue; const p = on(s, z, y); K.push(B(0.12, 0.62, 0.62, p[0], p[1] - 0.3, p[2])); if (R() < 0.62){ glow.push(B(0.16, 0.34, 0.34, p[0] + s * 0.02, p[1] - 0.16, p[2])); at.push([p[0] + s * 0.5, p[1], p[2], 0.6]); } if (R() < 0.5){ const q = on(s, z, y - 1.6); red.push(bar([p[0] + s * 0.02, p[1] - 0.3, p[2]], [q[0] + s * 0.03, q[1] - R(), q[2]], 0.04, 0.3)); } } }
  // the cell blocks: two long houses either side of the deck, a hatch to each cell
  for (const [x, z, hx, hz, h] of S.blocks){ const y = S.deck; D.push(B(hx - 0.1, h - 0.6, hz - 0.1, x, y, z)); M.push(B(hx + 0.06, 0.5, hz + 0.06, x, y, z), B(hx + 0.2, 0.7, hz + 0.2, x, y + h - 0.7, z)); for (let t = -hz + 2; t < hz; t += 4) for (const s of [-1, 1]){ M.push(B(0.16, h - 0.4, 0.3, x + s * hx, y, z + t)); K.push(B(0.1, 2.3, 0.7, x + s * (hx - 0.06), y + 0.6, z + t + 2)); M.push(B(0.12, 0.2, 0.86, x + s * (hx - 0.02), y + 3, z + t + 2)); if (Math.abs(t + 2) < hz - 1){ glow.push(B(0.1, 0.16, 0.5, x + s * hx, y + 3.3, z + t + 2)); at.push([x + s * (hx + 0.3), y + 3.3, z + t + 2, 0.8]); } } for (let t = -hz + 3; t < hz; t += 6.4) M.push(turned([[0.7, 0], [0.7, 1.1], [1, 1.2], [1, 1.7], [0, 1.8]], 10).translate(x, y + h, z + t)); }
  // her bridge, right aft: glass all the way round, two funnels behind it, and her name on the front of it in letters you could stand in
  { const [x, z, hx, hz, h] = S.house, y = 26; D.push(B(hx - 0.1, h, hz - 0.1, x, y, z)); M.push(B(hx + 0.3, 0.4, hz + 0.3, x, y + h - 0.3, z), B(hx, 0.4, hz, x, y, z)); K.push(B(hx + 0.02, 1.7, hz + 0.02, x, y + 2.3, z)); for (let t = -hx + 1; t <= hx - 0.9; t += 2) M.push(B(0.12, 1.8, hz + 0.08, x + t, y + 2.2, z)); glow.push(B(hx - 0.4, 0.2, 0.05, x, y + 4.4, z - hz - 0.04)); at.push([x, y + 4.4, z - hz - 0.6, 3]);
    for (const s of [-1, 1]) M.push(turned([[1.7, 0], [1.5, 7], [1.7, 7.2], [1.7, 8.4], [1.2, 8.4], [1.2, 7.6]], 14).translate(12.2, y, z + s * 0)); const q = lattice(17, 1.5, 1.5, 0.12).rotateZ(PI / 2).translate(x - 3, y + h + 8.4, z); M.push(q); for (const k of [0.45, 0.75]) M.push(B(3.6 - k * 2, 0.12, 0.12, x - 3, y + h + 17 * k, z)); K.push(new THREE.CylinderGeometry(0.2, 0.2, 9, 5).translate(x + 4, y + h + 4.5, z)); }
  // the wheel, by itself out in the weather
  { const [x, z] = S.helm, y = 26; M.push(B(0.3, 1.3, 0.3, x, y, z - 0.7), new THREE.TorusGeometry(1.35, 0.1, 6, 22).translate(x, y + 1.7, z - 0.9)); for (let i = 0; i < 4; i++) M.push(B(0.06, 3.3, 0.06, 0, -1.65, 0).rotateZ(i * PI / 4).translate(x, y + 1.7, z - 0.9)); D.push(B(1.4, 0.14, 1.1, x, y, z)); }
  for (const s of [-1, 1]) for (const z of [-62, -46, -30]){ const x = s * 16.4; M.push(bar([x, 21, z - 2], [x + s * 0.9, 25, z - 2], 0.22), bar([x, 21, z + 2], [x + s * 0.9, 25, z + 2], 0.22)); K.push(loft([{ z: z - 2.6, w: 0.3, h: 0.3, y: 23, x: x + s * 1.6 }, { z: z - 1.4, w: 0.9, h: 0.6, y: 22.9, x: x + s * 1.6 }, { z: z + 1.4, w: 0.9, h: 0.6, y: 22.9, x: x + s * 1.6 }, { z: z + 2.6, w: 0.3, h: 0.3, y: 23, x: x + s * 1.6 }])); }   // boats, and not one of them for a prisoner
  mass(G, D, pal.hull); mass(G, M, pal.metal); mass(G, K, pal.impD, { flat: true }); mass(G, red, pal.rust, { flat: true }); if (shared.auditBuild) return;
  for (const [x, z, hx, hz, h] of [...S.blocks, S.house]) lens(x, dryY(x, z) + h / 2, z, hx, h / 2, hz); const g = picture(new THREE.Mesh(mergeGeometries(glow.map(plain)), farHaze(new THREE.MeshBasicMaterial({ color: pal.lamp, toneMapped: false })))); g.name = 'vell-ship-lamps'; G.add(g); halos(G, at, pal.lamp, 1.2, 0.34);
}
/* her chains, from the two capstans on her bow out through the wall: they lift and they fall with the sea under her (stepVell) */
const CH = { m: null, n: 34, ends: [-1, 1].map(s => [[s * 6.4, 20.4, -101], [s * 5, 15.4, -157]]) }, _o = new THREE.Object3D();
function chains(G, pal){
  const link = mergeGeometries([new THREE.TorusGeometry(0.62, 0.2, 6, 10).scale(1, 1.7, 1).rotateX(PI / 2)]); CH.m = new THREE.InstancedMesh(link, farHaze(new THREE.MeshLambertMaterial({ color: pal.metalD, flatShading: true })), CH.n * 2); picture(CH.m); CH.m.castShadow = true; CH.m.frustumCulled = false; CH.m.name = 'vell-chains'; G.add(CH.m); hang(0);
}
const line = (e, k, sag) => { const [a, b] = CH.ends[e]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]; };
function hang(t){ const sag = Math.max(0.5, 3.6 - pullAt(t) * 3.4); for (let e = 0; e < 2; e++) for (let i = 0; i < CH.n; i++){ const p = line(e, (i + 0.5) / CH.n, sag), q = line(e, (i + 0.6) / CH.n, sag); _o.position.set(...p); _o.up.set(0, 1, 0); _o.lookAt(...q); _o.rotateZ(i % 2 ? PI / 2 : 0); _o.updateMatrix(); CH.m.setMatrixAt(e * CH.n + i, _o.matrix); } CH.m.instanceMatrix.needsUpdate = true; }

/* ---------------- the wall's own ---------------- */
function breakwater(G, pal){
  const M = [], D = [], red = []; for (const s of [-1, 1]){ const [x, y, z] = CH.ends[(s + 1) / 2][1]; D.push(new THREE.TorusGeometry(2, 0.7, 8, 16).translate(x, y, z - 0.6)); }
  // teeth of concrete all along its foot, to break what comes at it
  const R = rng(23), arm = []; for (let x = -100; x <= 100; x += 5.2) for (const k of [0, 1]){ const z = (Math.abs(x) < 36 ? -195 : -185) - k * 4.4 - R() * 1.4, g = mergeGeometries([0, 1, 2, 3].map(i => { const c = new THREE.CylinderGeometry(0.7, 1.05, 4.4, 6).translate(0, 2.2, 0); return i ? c.rotateX(1.91).rotateY(i * PI * 2 / 3) : c; })); arm.push(g.rotateX(R() * 6).rotateY(R() * 6).translate(x + R() * 2, 9.6 - k * 2.2 + R(), z)); } mass(G, arm, pal.stoneD);
  for (const s of [-1, 1]){ const x = s * 96; M.push(lattice(22, 2, 2, 0.16).rotateZ(PI / 2).translate(x, 34, -174)); red.push(B(0.5, 0.5, 0.5, x, 45.2, -174)); D.push(B(1.6, 1.4, 1.6, x, 23, -174)); } mass(G, M, pal.metal); mass(G, D, pal.impD);
  if (!shared.auditBuild){ const g = picture(new THREE.Mesh(mergeGeometries(red.map(plain)), farHaze(new THREE.MeshBasicMaterial({ color: pal.beacon, toneMapped: false })))); G.add(g); halos(G, red.map((_, i) => [(i ? 1 : -1) * 96, 45.4, -174, 3]), pal.beacon, 2, 0.7); }
}

/* ---------------- rock ---------------- */
function rocks(G, pal){
  const C = CROWN, n = 168, m = 20, P = [], at = (i, j) => { const a = i / n * PI * 2, r = C.in - 9 + (C.out - C.in + 18) * j / m, x = C.x + Math.sin(a) * r, z = C.z - Math.cos(a) * r; return [x, Math.max(crownY(x, z), 3), z]; };
  const g = Array.from({ length: n }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i, j))); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++){ const a = g[i][j], b = g[(i + 1) % n][j], c = g[i][j + 1], d = g[(i + 1) % n][j + 1]; if (Math.max(a[1], b[1], c[1], d[1]) <= 3) continue; P.push(...a, ...b, ...c, ...b, ...d, ...c); } mass(G, [geo(P)], pal.rock);
  const S = [], R = rng(9), tops = []; for (const [x, z, r, h] of [...TEETH, ...STACKS]){ const q = new THREE.CylinderGeometry(r * (0.34 + R() * 0.2), r * 1.06, h + 9, 9, 6).toNonIndexed(), p = q.attributes.position, a = R() * 6, b = 0.12 + R() * 0.1; for (let i = 0; i < p.count; i++){ const y = p.getY(i) / (h + 9) + 0.5, t = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + b * Math.sin(t * 3 + a) + 0.09 * Math.sin(t * 5 + y * 7 + a * 2) + 0.12 * Math.sin(y * 13 + a); p.setX(i, p.getX(i) * k + Math.sin(a) * y * y * r * 0.4); p.setZ(i, p.getZ(i) * k + Math.cos(a) * y * y * r * 0.4); } q.computeVertexNormals(); S.push(q.translate(x, 1 + (h + 9) / 2, z)); tops.push([x, z, r, h]); if (r > 5) for (let i = 0; i < 3; i++){ const c = R() * 6.28, w = r * (0.24 + R() * 0.2); S.push(new THREE.DodecahedronGeometry(w, 0).scale(1, 0.9, 1).translate(x + Math.sin(c) * r * 1.15, 9.6 + R(), z + Math.cos(c) * r * 1.15).toNonIndexed()); } }
  mass(G, S, pal.rockD); if (shared.auditBuild) return;
  // …and the last of the land, a long way off, with nobody on it
  const F = []; for (let i = 0; i < 30; i++){ const a = R() * PI * 2, d = 640 + R() * 1100, h = 24 + R() * R() * 120, r = 12 + R() * 22; for (let k = 0; k < 2; k++) F.push(new THREE.CylinderGeometry(r * (0.2 + R() * 0.3), r * (1 - k * 0.3), h * (1 - k * 0.42), 7, 2).rotateY(R() * 3).translate(Math.sin(a) * d + k * r * 1.3, h * (1 - k * 0.42) / 2 - 2, Math.cos(a) * d + k * 9)); } const far = picture(new THREE.Mesh(mergeGeometries(F.map(plain)), farHaze(new THREE.MeshLambertMaterial({ color: pal.rockD, flatShading: true })))); far.name = 'vell-far'; G.add(far);
}

/* ---------------- the Meridian Honour, in three pieces ---------------- */
function wreck(G, pal){
  const H = [], M = [], R = rng(61); const rib = (x, z, w, y0, y1, s) => M.push(bar([x, y0, z + s * w], [x, y1, z + s * w * 1.12], 0.34, 0.5));
  for (let x = -330; x < -300; x += 3){ rib(x, -299, 9.6, 4, 22 + R() * 4, -1); rib(x, -299, 9.6, 4, 20 + R() * 2, 1); } for (let x = -298; x < -270; x += 3.4){ rib(x, -295, 9.6, 3, 14 + R() * 7, -1); if (R() < 0.6) rib(x, -295, 9.6, 3, 14 + R() * 3, 1); } for (let x = -260; x < -236; x += 3) rib(x, -291, 9.6, 3, 21 + R() * 5, -1);
  // her bow, up on the reef, and her name still on it; her stern gone over on its side
  H.push(loft([{ z: 0, w: 9.2, h: 8.5, t: 1, b: 0.7 }, { z: 9, w: 6.6, h: 9.4, y: 1, t: 1, b: 0.5 }, { z: 17, w: 2.4, h: 10.6, y: 2.4, t: 1, b: 0.3 }, { z: 20, w: 0.3, h: 11, y: 3, t: 1, b: 0.3 }]).rotateY(PI / 2).rotateZ(0.06).translate(-236, 13, -291)); H.push(loft([{ z: 0, w: 9.4, h: 8, t: 1, b: 0.8 }, { z: 10, w: 8.6, h: 8.4, t: 1, b: 0.6 }, { z: 15, w: 6, h: 6, y: 2, t: 1, b: 0.5 }]).rotateY(-PI / 2).rotateZ(-0.12).translate(-332, 12.4, -299));
  M.push(lattice(26, 1.4, 1.4, 0.14).rotateZ(1.2).translate(-316, 31, -304), new THREE.TorusGeometry(2.6, 0.3, 6, 14).rotateY(PI / 2).rotateX(0.4).translate(-348.6, 8.6, -299)); H.push(turned([[2.4, 0], [2.2, 9], [2.5, 9.4], [2.5, 11], [1.8, 11]], 14).rotateZ(-0.5).translate(-309, 19, -303)); mass(G, H, pal.rust, { two: true }); mass(G, M, pal.hullD);
}

/* ---------------- the Dark Light ---------------- */
function light(G, pal){
  const L = LIGHT, y0 = dryY(L.x, L.z + L.r + 3), A = [], D = [], M = []; A.push(turned([[L.r + 1.3, 0], [L.r + 1.1, 1.6], [L.r, 2.2], [L.r - 0.5, 14], [L.r - 1.1, 28], [L.r - 1.2, L.deck - y0 - 3], [L.deckR - 1.4, L.deck - y0 - 0.9], [L.deckR, L.deck - y0 - 0.5], [L.deckR, L.deck - y0], [0, L.deck - y0]], 26).translate(L.x, y0, L.z));
  for (const [a, b] of [[6, 10.4], [17, 21.4]]) D.push(turned([[L.r - a * 0.045 + 0.06, a], [L.r - b * 0.045 + 0.06, b]], 26).translate(L.x, y0, L.z)); for (let i = 0; i < 9; i++){ const a = 0.7 + i * 0.86, y = y0 + 4 + i * 3.2; D.push(B(0.42, 1.3, 0.2, 0, 0, 0).translate(0, 0, L.r - (y - y0) * 0.042 - 0.02).rotateY(a).translate(L.x, y, L.z)); }
  // the lantern room: glass, and nothing behind it but where the lamp was
  for (let i = 0; i < 12; i++){ const a = i / 12 * PI * 2; M.push(bar([L.x + Math.sin(a) * 4, L.deck, L.z + Math.cos(a) * 4], [L.x + Math.sin(a) * 4, L.deck + 5, L.z + Math.cos(a) * 4], 0.16)); } A.push(turned([[4.2, 0], [4.2, 0.9], [3.9, 1]], 20).translate(L.x, L.deck, L.z)); D.push(turned([[0, 5], [4.7, 5], [4.8, 5.4], [3, 7.6], [0.5, 9], [0.3, 11.4], [0, 11.6]], 20).translate(L.x, L.deck, L.z)); M.push(turned([[0.8, 0], [0.7, 1.6], [1.7, 1.8], [1.7, 2.1], [0, 2.1]], 12).translate(L.x, L.deck, L.z));
  const n = 34, r = L.deckR - 0.2; for (let i = 0; i < n; i++){ const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, p = (q, y) => [L.x + Math.sin(q) * r, L.deck + y, L.z + Math.cos(q) * r]; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.14) continue; M.push(bar(p(a, 0), p(a, 1.05), 0.08)); for (const y of [0.55, 1.05]) if (Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) >= 0.14) M.push(bar(p(a, y), p(b, y), 0.06)); }
  mass(G, A, pal.pale); mass(G, D, pal.red); mass(G, M, pal.metalD, { flat: true }); if (shared.auditBuild) return; lens(L.x, 40, L.z, L.r - 0.6, 17, L.r - 0.6); lens(L.x, L.deck + 3, L.z, 3.6, 3, 3.6);
  const glass = picture(new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.95, 4, 24, 1, true).translate(L.x, L.deck + 3, L.z), new THREE.MeshBasicMaterial({ color: 0xa8c4c8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }))); glass.name = 'vell-glass'; G.add(glass);
}
function ladders(G, pal, L){ const M = []; for (const l of L){ const al = Math.abs(l.top[0] - l.foot[0]) > 1, s = al ? Math.sign(l.foot[0] - l.top[0]) : 0, x = l.tower ? l.foot[0] : s * 17.75, z = l.tower ? l.foot[1] - 0.9 : l.foot[1], y1 = l.y1 + 1; for (const k of [-0.36, 0.36]) M.push(al ? bar([x, l.y0 - 0.4, z + k], [x, y1, z + k], 0.09) : bar([x + k, l.y0, z], [x + k, y1, z], 0.09)); for (let y = l.y0 + 0.3; y < l.y1; y += 0.42) M.push(al ? B(0.04, 0.05, 0.36, x, y, z) : B(0.36, 0.05, 0.04, x, y, z)); } mass(G, M, pal.stripe, { flat: true }); }

export function buildVellSets(L, plan){
  const G = shared.arenaGroup, pal = L.pal; for (const s of vellSolids()) solids.push(s);
  if (shared.floorMesh) shared.floorMesh.visible = false; for (const o of G.children) if (o.geometry && o.geometry.type === 'RingGeometry') o.visible = false;   // (nobody has ever seen the bottom)
  const hers = (f) => f.place === 'gallows', land = (f) => !hers(f); harbour('anchor'); SG.g = null;
  floors(G, pal, land); walls(G, pal, land); breakwater(G, pal); rocks(G, pal); wreck(G, pal); light(G, pal); ladders(G, pal, LADDERS.slice(2));
  // the Gallows is all in one group, baked by itself as she lies at anchor, so that she can go somewhere else
  const S = shared.auditBuild ? G : new THREE.Group(); if (S !== G){ S.name = 'vell-ship'; S.userData.noBake = true; S.matrixAutoUpdate = false; G.add(S); propOwner(OWN); }
  floors(S, pal, hers); walls(S, pal, hers); gallows(S, pal); ladders(S, pal, LADDERS.slice(0, 2)); propOwner(null); if (shared.auditBuild) return;
  drawPieces(plan.pieces.filter(p => p.own), S, OWN); SG.g = S; chains(G, pal); buildSea(G, L);
}
const OWN = 'vell-ship', SG = { g: null }, _m = new THREE.Matrix4(), _q = new THREE.Matrix4();
export const shipGroup = () => SG.g;
/* she lies with her middle at x, z and her bow toward yaw (0 is south), lifted, pitched (bow up) and heeled about where the water is */
export const shipMatrix = (x, z, yaw, y = 0, pitch = 0, roll = 0) => _m.makeTranslation(x, SEA + y, z).multiply(_q.makeRotationY(yaw - PI)).multiply(_q.makeRotationX(pitch)).multiply(_q.makeRotationZ(roll)).multiply(_q.makeTranslation(-VOYAGE.mid[0], -SEA, -VOYAGE.mid[1]));
export function poseShip(x, z, yaw, y, pitch, roll){ if (!SG.g) return; SG.g.matrix.copy(shipMatrix(x, z, yaw, y, pitch, roll)); SG.g.matrixWorldNeedsUpdate = true; moveProps(OWN, SG.g.matrix); }
/* where she is: 'anchor', 'sea' (gone from there: poseShip has her) or 'home' (in the Crown). Her walls and everything on her go with it */
export function berthShip(at){
  harbour(at); const home = at === 'home'; for (const c of solids) if (c.ship){ const H = c.at0 ||= { x: c.x, z: c.z, y0: c.y0, h: c.h }; [c.x, c.z] = home ? homeward(H.x, H.z) : [H.x, H.z]; c.y0 = at === 'sea' ? 900 : H.y0; c.h = at === 'sea' ? 901 : H.h; } solidsChanged();
  if (at !== 'sea') poseShip(...(home ? VOYAGE.end : VOYAGE.start)); if (CH.m) CH.m.visible = at === 'anchor'; freshLee();
}
export const chainsShow = (on) => { if (CH.m) CH.m.visible = on; };   // (she is being held by them, or they have parted)
/* the last thing of the build (world/zone-stream.js), before anybody works out a path: is she still there? */
export function settleShip(){ if ((zoneMemo('vell').quests || {}).over) berthShip('home'); }
/* once a frame (game/vell.js), after the clock has moved */
export function stepVell(t){ stepSea(); if (CH.m && CH.m.parent && CH.m.visible) hang(t); }
