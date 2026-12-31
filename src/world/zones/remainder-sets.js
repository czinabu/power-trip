// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT THE REMAINDER IS DRAWN WITH (world/zone-stream.js SETS), once, with the arena. A cathedral of filing: green enamel, brass, and lamps with shades on.
     · the shell: floors, a strip of carpet from the dock to her desk, walls with drawers in them, and over it all a vault of glass with the stars behind;
     · the stacks: every carriage is one instance of the same four meshes, in its world's colour, moved by the hall's clock (stepRemainder);
     · the doors that open (poseDoor), the desks and their lamps, the shield over the mouth of the dock, her room and its round window.
   Its walls are zones/remainder-kit.js, and where everything stands is data/remainder.js. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { farHaze, toonUnique } from '../ink.js';
import { moveProps, propOwner } from '../camblock.js';
import { rng, turned } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { halos, lens, mass, picture, plain } from './thane-sets.js';
import { ARCH, BOOK, CHALK, CLOCK, DESK, DESKS, DOCK, HALL, LAMP, OFFICE, READING, ROWS, SHUTTER, STACK, STEPS_UP, WIDE, gapOf, standAt } from '../../data/remainder.js';
import { DOORWAYS, HER_DOOR, carriageAt, deskLay, doorSolids, shipSolids, stackSolids, stepLay, tableLay } from './remainder-kit.js';

const PI = Math.PI, B = (hx, h, hz, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(hx * 2, h, hz * 2).translate(x, y + h / 2, z);
const glowing = (G, list, hex, name) => { if (!list.length) return null; const g = picture(new THREE.Mesh(mergeGeometries(list.map(plain)), farHaze(new THREE.MeshBasicMaterial({ color: hex, toneMapped: false })))); g.name = name; G.add(g); return g; };
const paint = (list, hex, two) => { const m = picture(new THREE.Mesh(mergeGeometries(list.map(plain)), farHaze(toonUnique(hex)))); if (two) m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; return m; };
/* each world's own colour, on the spines of its stack and on the board over it */
export const TINT = { orvane: 0xc88048, kesh: 0xb4523c, kheldar: 0x6c5cae, thane: 0x4e8450, tessaril: 0xa8b0b0, vell: 0x3f7398, vorran: 0xc09a34, jakku: 0xd8c090 };
const NAMES = { orvane: 'ORVANE', kesh: 'KESH', kheldar: 'KHEL DAR', thane: 'THANE', tessaril: 'TESSARIL', vell: 'VELL', vorran: 'VORRAN', jakku: 'JAKKU' };

/* ---------------- three pictures: a shelf of files, a wall of drawers, and the boards with the names on ---------------- */
const TEX = {};
const canvasOf = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/* 5 m of shelf, two shelves high */
const spines = () => TEX.spines ||= wrap(canvasOf(512, 256, c => { const R = rng(1919); c.fillStyle = '#1a1512'; c.fillRect(0, 0, 512, 256);
  for (const y of [0, 128]){ let x = 0; while (x < 512){ const w = 7 + R() * 15 | 0, h = 92 + R() * 26 | 0, v = 150 + R() * 105 | 0, cream = R() < 0.24, col = cream ? [250, 240, 214] : [v, v, v]; if (R() < 0.05){ x += 8 + R() * 14 | 0; continue; }
    c.fillStyle = `rgb(${col})`; c.fillRect(x, y + 128 - h, w - 1.4, h); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x + w - 3.4, y + 128 - h, 2, h); if (w > 10){ c.fillStyle = cream ? '#6b2f28' : '#f3e6c4'; c.fillRect(x + 2, y + 128 - h * 0.76, w - 5.4, 16); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x + 4, y + 128 - h * 0.76 + 5, w - 9.4, 2); c.fillRect(x + 4, y + 128 - h * 0.76 + 10, w - 11, 2); } x += w; }
    const g = c.createLinearGradient(0, y, 0, y + 44); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, y, 512, 44); } }));
/* 4 m of drawers, six by six: each with a card in a brass holder, and a ring to pull it by */
const drawers = () => TEX.drawers ||= wrap(canvasOf(512, 512, c => { const R = rng(77), S = 512 / 6; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++){ const x = i * S, y = j * S, v = 205 + R() * 40 | 0; c.fillStyle = '#4a4a4a'; c.fillRect(x, y, S, S); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x + 3, y + 3, S - 6, S - 6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 3, y + 3, S - 6, 3); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + 3, y + S - 7, S - 6, 4);
  c.fillStyle = '#e2b460'; c.fillRect(x + S * 0.22, y + S * 0.24, S * 0.56, S * 0.26); c.fillStyle = '#fff6dc'; c.fillRect(x + S * 0.26, y + S * 0.28, S * 0.48, S * 0.18); c.fillStyle = 'rgba(60,40,30,.7)'; c.fillRect(x + S * 0.3, y + S * 0.35, S * (0.2 + R() * 0.2), 3); c.strokeStyle = '#e2b460'; c.lineWidth = 4; c.beginPath(); c.arc(x + S / 2, y + S * 0.62, S * 0.1, 0.2, PI - 0.2); c.stroke(); } }));
/* the boards: a row for each stack, its name and its number; and three more for the ship */
const LINES = [...ROWS.map(r => NAMES[r.id]), 'THE REMAINDER', 'COUNTING ROOM', 'QUIET, PLEASE'];
const boards = () => TEX.boards ||= canvasOf(1024, LINES.length * 128, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; LINES.forEach((l, i) => { const y = i * 128; c.fillStyle = '#efe4c6'; c.fillRect(0, y, 1024, 128); c.strokeStyle = '#8a6830'; c.lineWidth = 6; c.strokeRect(9, y + 9, 1006, 110); c.fillStyle = '#3a2a22'; let px = 84; c.font = `600 ${px}px Georgia, serif`; const w = c.measureText(l).width * 1.12; if (w > 900){ px = px * 900 / w | 0; c.font = `600 ${px}px Georgia, serif`; } c.fillText([...l].join('\u200a'), 512, y + 68); }); });
const board = (i, w, h) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, n = LINES.length; for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + 1 - u.getY(k)) / n); return g; };
const uvBy = (g, w, h) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h); return g; };
const mapped = (map, hex = 0xffffff) => { const M = farHaze(toonUnique(hex)); M.map = map; return M; };
const lit = (list, M, name, G) => { const m = picture(new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), M)); m.name = name; m.receiveShadow = true; G.add(m); return m; };

/* ---------------- the shell ---------------- */
const ROOMS = [{ ...DOCK, x: WIDE, up: 13, n: 7 }, { ...HALL, x: WIDE, up: 17, n: 24 }, { ...READING, x: WIDE, up: 15, n: 6 }, { ...OFFICE, x: OFFICE.x, up: 8, n: 5 }];
/* how high the vault is, x from the middle */
const vaultY = (r, x) => r.h + r.up * Math.sqrt(Math.max(0, 1 - (x / (r.x + 1)) ** 2));
const WINDOWS = [-141.5, -127, -112.5];   // (down both sides of the reading room)
function shell(G, pal){
  const E = [], D = [], L = [], R = [], Br = [], Bd = [], cab = [], glass = [];
  // floors: enamel, let in with brass; and the carpet
  for (const [z0, z1, x, y] of [[-150, 191, WIDE + 1, 0], [-187, -150, OFFICE.x, OFFICE.y]]) D.push(B(x, 1, (z1 - z0) / 2, 0, y - 1, (z0 + z1) / 2));
  const tiles = [[], []]; for (let z = -146; z < 188; z += 8) for (let x = -36; x <= 36; x += 8){ const q = ((x + 36) / 8 + (z + 146) / 8) & 1; if (Math.abs(x) < 4.1) continue; tiles[q].push(B(3.88, 0.02, 3.88, x, 0, z)); }
  mass(G, tiles[0], pal.floor, { flat: true }); mass(G, tiles[1], pal.floorD, { flat: true });
  const rug = [B(3.4, 0.05, (187 + 150) / 2, 0, 0, 18.5)], hem = [-1, 1].map(s => B(0.16, 0.056, 168.5, s * 3.1, 0, 18.5)); for (const s of stepLay) rug.push(B(3.4, 0.04, s.hz, 0, s.h, s.z)); rug.push(B(3.4, 0.04, 9.4, 0, OFFICE.y, -160.4), new THREE.CylinderGeometry(6.6, 6.6, 0.05, 36).translate(0, OFFICE.y + 0.025, -174)); hem.push(new THREE.TorusGeometry(6.2, 0.1, 4, 44).rotateX(PI / 2).translate(0, OFFICE.y + 0.03, -174)); mass(G, rug, pal.runner, { flat: true }); mass(G, hem, pal.brass, { flat: true });
  for (const s of stepLay) L.push(B(s.hx, s.h, s.hz, 0, 0, s.z)), Bd.push(B(s.hx, 0.06, 0.05, 0, s.h - 0.06, s.z + s.hz)); for (const x of [-1, 1]) for (const k of [0, 1]) Br.push(turned([[0.2, 0], [0.14, 0.3], [0.12, 1.5], [0.24, 1.6], [0.24, 1.8], [0, 2]], 10).translate(x * (STEPS_UP.x + 0.4), 0, STEPS_UP.z + 1 + k * STEPS_UP.n * STEPS_UP.deep));
  // the side walls: a dark foot, enamel, drawers between the ribs, a brass rail
  for (const r of ROOMS) for (const s of [-1, 1]){
    const X = r.x, y0 = r.z0 === OFFICE.z0 ? OFFICE.y : 0, len = r.z1 - r.z0, mid = (r.z0 + r.z1) / 2, read = r.h === READING.h;
    if (read){ const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, r.h); sh.lineTo(-len / 2, r.h); sh.closePath(); for (const z of WINDOWS){ const q = new THREE.Path(), a = z - mid; q.moveTo(a - 4.6, 7); q.lineTo(a + 4.6, 7); q.lineTo(a + 4.6, 17); q.absarc(a, 17, 4.6, 0, PI, false); q.lineTo(a - 4.6, 7); sh.holes.push(q);
        for (const o of [-1.55, 1.55]) R.push(B(0.12, 14.4, 0.12, s * (X + 0.6), 7, z + o)); for (const y of [10.4, 13.8, 17.2]) R.push(B(0.1, 0.16, 4.6, s * (X + 0.6), y, z)); Br.push(B(0.7, 0.4, 5, s * (X + 0.2), 6.6, z)); }
      E.push(new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }).rotateY(-PI / 2).translate(s > 0 ? X + 1.4 : X * s, 0, mid)); }
    else E.push(B(0.6, r.h - y0, len / 2, s * (X + 0.6), y0, mid));
    D.push(B(0.24, 1.3, len / 2, s * (X - 0.1), y0, mid)); Br.push(B(0.3, 0.16, len / 2, s * (X - 0.1), y0 + 1.3, mid), B(0.7, 0.5, len / 2, s * (X - 0.2), r.h - 0.5, mid));
    if (r.h === HALL.h){ for (const w of ROWS){ for (const e of [-1, 1]) Bd.push(B(0.3, STACK.h + 1, 0.36, s * (X - 0.1), 0, w.z + e * (STACK.deep + 0.46))); Bd.push(B(0.3, 0.6, STACK.deep + 0.8, s * (X - 0.1), STACK.h + 0.5, w.z)); R.push(B(0.05, STACK.h + 0.5, STACK.deep + 0.2, s * (X - 0.02), 0, w.z)); }   // (the slot that each of them rolls into)
      for (let i = -1; i < ROWS.length; i++){ const z = i < 0 ? 89.5 : ROWS[i].z - 12, w = i < 0 ? 5.6 : 7.6; cab.push(uvBy(new THREE.PlaneGeometry(w * 2, 11.5), w / 2, 11.5 / 4).rotateY(-s * PI / 2).translate(s * (X - 0.13), 7.4, z)); } cab.push(uvBy(new THREE.PlaneGeometry(len - 1, 15), (len - 1) / 4, 15 / 4).rotateY(-s * PI / 2).translate(s * (X - 0.03), 25, mid)); L.push(B(1.2, 0.3, len / 2, s * (X - 1.1), 16.8, mid)); for (let z = r.z0 + 2; z < r.z1; z += 2.6) Br.push(B(0.04, 1.1, 0.04, s * (X - 2.2), 17.1, z)); Br.push(B(0.06, 0.08, len / 2, s * (X - 2.2), 18.2, mid)); }
    else if (r.x === OFFICE.x) R.push(B(0.05, 9, 12, s * (X - 0.06), y0, -170)); else if (!read) cab.push(uvBy(new THREE.PlaneGeometry(len - 6, 9), (len - 6) / 4, 9 / 4).rotateY(-s * PI / 2).translate(s * (X - 0.04), 12.6, mid));
  }
  // the vault: a rib every few metres, brass along it, and glass between
  for (const r of ROOMS){
    const N = 14, step = (r.z1 - r.z0) / r.n; for (let i = 0; i <= r.n; i++){ const z = Math.min(r.z1 - 0.4, Math.max(r.z0 + 0.4, r.z0 + i * step)), big = i % 3 === 0; let was = null; for (let k = 0; k <= N; k++){ const x = -Math.cos(k / N * PI) * (r.x + 0.4), p = [x, vaultY(r, x), z]; if (was) (big ? E : R).push(bar(was, p, big ? 0.9 : 0.4, big ? 1.2 : 0.7)); was = p; } if (big) for (const s of [-1, 1]) E.push(B(0.7, r.h, 0.6, s * (r.x - 0.3), 0, z)); }
    for (let k = 1; k < 8; k++){ const x = -Math.cos(k / 8 * PI) * (r.x + 0.4); (k === 4 ? Br : R).push(B(k === 4 ? 0.36 : 0.16, k === 4 ? 0.6 : 0.3, (r.z1 - r.z0) / 2, x, vaultY(r, x) - 0.2, (r.z0 + r.z1) / 2)); }
    const P = [], n = 12, v = (k, z) => { const x = -Math.cos(k / n * PI) * (r.x + 0.8); return [x, vaultY(r, x) + 0.3, z]; }; for (let k = 0; k < n; k++) P.push(...v(k, r.z0), ...v(k + 1, r.z0), ...v(k, r.z1), ...v(k + 1, r.z0), ...v(k + 1, r.z1), ...v(k, r.z1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); glass.push(g);
  }
  // the walls across her, with an arch over each way through, and the half moon up to the glass
  const cross = (z, r, doors, y0 = 0, hex = E) => { const X = r.x + 1, sh = new THREE.Shape(); sh.moveTo(-X, y0); for (const [x, w, h, arch] of doors){ sh.lineTo(x - w, y0); if (arch){ sh.lineTo(x - w, h - w * 0.5); sh.absellipse(x, h - w * 0.5, w, w * 0.5, PI, 0, true); } else { sh.lineTo(x - w, h); sh.lineTo(x + w, h); } sh.lineTo(x + w, y0); } sh.lineTo(X, y0); for (let k = 0; k <= 16; k++){ const x = Math.cos(k / 16 * PI) * X; sh.lineTo(x, vaultY(r, x)); }
    for (const p of r.holes || []) sh.holes.push(p); hex.push(new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, z - 0.95)); };
  const H = ROOMS[1], O = ROOMS[3];
  cross(DOCK.z0, ROOMS[0], [[CHALK.x, CHALK.w, CHALK.h], [SHUTTER.x, SHUTTER.w, SHUTTER.h]]); cross(DESKS.z0, H, [[0, ARCH.w, ARCH.h, 1]]); cross(HALL.z0, H, [[0, ARCH.w, ARCH.h, 1]]); cross(OFFICE.z1, ROOMS[2], [[0, HER_DOOR.w, HER_DOOR.h]]);
  { const q = new THREE.Path(); q.absarc(0, 11.6, 6.4, 0, PI * 2, true); cross(OFFICE.z0, { ...O, holes: [q] }, [], OFFICE.y); Br.push(new THREE.TorusGeometry(6.5, 0.42, 8, 48).translate(0, 11.6, OFFICE.z0 + 1.1)); for (let i = 0; i < 8; i++){ const a = i / 8 * PI * 2; R.push(bar([Math.cos(a) * 2, 11.6 + Math.sin(a) * 2, OFFICE.z0], [Math.cos(a) * 6.4, 11.6 + Math.sin(a) * 6.4, OFFICE.z0], 0.16)); } R.push(new THREE.TorusGeometry(2, 0.12, 6, 28).translate(0, 11.6, OFFICE.z0)); }
  for (const [z, w, h, e] of [[DOCK.z0, SHUTTER.w, SHUTTER.h, 1.1], [DESKS.z0, ARCH.w, ARCH.h, 1.1], [HALL.z0, ARCH.w, ARCH.h, 1.1], [OFFICE.z1, HER_DOOR.w, HER_DOOR.h, 1.1]]) for (const s of [-1, 1]){ const arch = w === ARCH.w; for (const k of [-1, 1]) Br.push(B(0.34, arch ? h - w * 0.5 : h, 0.2, s * (w + 0.34), 0, z + k * e)); if (!arch && s > 0) for (const k of [-1, 1]) Br.push(B(w + 0.7, 0.5, 0.24, 0, h, z + k * e)); if (arch) Br.push(new THREE.TorusGeometry(w + 0.34, 0.34, 6, 26, PI).scale(1, 0.5, 0.7).translate(0, h - w * 0.5, z + s * e)); }
  // the counting room has a ceiling, low, in squares
  mass(G, [B(WIDE + 1, 0.5, 15.5, 0, DESKS.h, 112.5)], pal.enamelD, { flat: true }); for (let x = -40; x <= 40; x += 8) R.push(B(0.22, 0.7, 15, x, DESKS.h - 0.7, 112.5)); for (let z = 99; z < 128; z += 6.6) R.push(B(WIDE, 0.7, 0.22, 0, DESKS.h - 0.7, z)); for (const s of [-1, 1]){ E.push(B(0.6, DESKS.h, 15.5, s * (WIDE + 0.6), 0, 112.5)); cab.push(uvBy(new THREE.PlaneGeometry(28, 8), 7, 2).rotateY(-s * PI / 2).translate(s * (WIDE - 0.04), 5.6, 112.5)); D.push(B(0.24, 1.3, 15.5, s * (WIDE - 0.1), 0, 112.5)); }
  // the mouth of the dock: her stern, with teeth, and what is painted on the deck to land by
  for (const s of [-1, 1]){ E.push(B(1.4, DOCK.h + 4, 1.6, s * (WIDE + 0.6), 0, DOCK.z1 + 1)); for (let y = 2; y < DOCK.h; y += 3) Bd.push(B(0.5, 0.8, 0.5, s * (WIDE - 1), y, DOCK.z1)); } E.push(B(WIDE + 2, 1.4, 1.8, 0, -0.9, DOCK.z1 + 1));
  mass(G, E, pal.enamel); mass(G, D, pal.enamelD); mass(G, L, pal.enamelL); mass(G, R, pal.rib); mass(G, Br, pal.brass); mass(G, Bd, pal.brassD); const cabs = lit(cab, mapped(drawers(), 0x74a096), 'remainder-drawers', G); cabs.castShadow = false;
  if (shared.auditBuild) return;
  const gl = picture(new THREE.Mesh(mergeGeometries(glass), new THREE.MeshBasicMaterial({ color: pal.glass, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide }))); gl.name = 'remainder-glass'; G.add(gl);
  for (const r of [DOCK, HALL, READING]) for (const s of [-1, 1]) lens(s * (WIDE + 1), r.h / 2, (r.z0 + r.z1) / 2, 0.7, r.h / 2, (r.z1 - r.z0) / 2); for (const s of [-1, 1]){ lens(s * (WIDE + 1), 6, 112.5, 0.7, 6, 15); lens(s * (OFFICE.x + 1), 9, -168, 0.7, 9, 18); }
  for (const [z, x, w, h] of [[DOCK.z0, 0, SHUTTER.w, 40], [DESKS.z0, 0, ARCH.w, 50], [HALL.z0, 0, ARCH.w, 50], [OFFICE.z1, 0, HER_DOOR.w, 40]]) for (const s of [-1, 1]) lens(s * (w + WIDE) / 2, h / 2, z, (WIDE - w) / 2, h / 2, 0.7); lens(0, DESKS.h + 0.4, 112.5, WIDE, 0.3, 15);
}

/* ---------------- the stacks ---------------- */
const ST = { m: [], solids: [], at: [], lean: [], g: null }, M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), M6 = new THREE.Matrix4(), out = {};
/* how far over a burning stack has gone: slowly, and then all at once, on to its face to the south */
const DOWN = 1.47, leanOf = (i) => { const t = CLOCK.fell[i] == null ? 0 : CLOCK.t - CLOCK.fell[i]; return t <= 0 ? 0 : Math.min(DOWN, 0.03 * t + 0.42 * t * t * t); };
const about = (z, a) => M5.makeTranslation(0, 0, z).multiply(M6.makeRotationX(a)).multiply(M6.makeTranslation(0, 0, -z));
/* one carriage, its end with the board on it at x = +half (k 0 stands to the west of the way through; the other is this one turned about) */
function carriage(pal){
  const W = [], Br = [], files = [], ends = [], h = STACK.h, H = STACK.half, d = STACK.deep; W.push(B(H, 0.5, d, 0, 0.24, 0), B(H, 0.4, d, 0, h - 0.4, 0), B(0.3, h - 0.6, d, H - 0.3, 0.4, 0), B(0.3, h - 0.6, d, -H + 0.3, 0.4, 0), B(H, h - 1, 0.1, 0, 0.5, 0));
  for (let y = 2.5; y < h - 1; y += 1.76) W.push(B(H, 0.13, d - 0.04, 0, y, 0)); for (let x = -H + 5; x < H; x += 5) W.push(B(0.12, h - 0.8, d - 0.02, x, 0.5, 0));
  for (const s of [-1, 1]) files.push(uvBy(new THREE.PlaneGeometry(H * 2 - 1, h - 1.2), H * 2 / 5, (h - 1.2) / 3.52).rotateY(s > 0 ? 0 : PI).translate(0, h / 2 + 0.1, s * (d - 0.42)));
  for (const s of [-1, 1]){ Br.push(B(H, 0.18, 0.05, 0, 0.5, s * d), B(H, 0.12, 0.06, 0, h - 0.24, s * d), B(H, 0.07, 0.07, 0, 9.4, s * (d + 0.24))); for (let x = -H + 5; x < H; x += 10) Br.push(bar([x, 9.4, s * d], [x, 9.4, s * (d + 0.24)], 0.06)); }
  for (const z of [-1, 1]) for (const y of [0.4, h - 0.6]) Br.push(B(0.06, 0.4, d, H + 0.03, y, 0)); for (const z of [-1, 1]) Br.push(B(0.07, h - 0.8, 0.16, H + 0.03, 0.4, z * (d - 0.16))); for (let x = -H + 2; x < H; x += 4) for (const s of [-1, 1]) Br.push(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12).rotateX(PI / 2).translate(x, 0.3, s * (d - 0.5)));
  Br.push(new THREE.TorusGeometry(0.62, 0.07, 6, 20).rotateY(PI / 2).translate(H + 0.3, 1.9, 0), B(0.16, 0.12, 0.12, H + 0.16, 1.84, 0), ...[0, 1, 2].map(i => bar([H + 0.3, 1.9 - Math.cos(i * 2.09) * 0.6, -Math.sin(i * 2.09) * 0.6], [H + 0.3, 1.9, 0], 0.05)));   // (the wheel that somebody used to turn)
  return { W, Br, files, ends };
}
function stacks(G, pal){
  ST.m = []; ST.at = []; ST.lean = []; ST.solids = stackSolids(); solids.push(...ST.solids); const c = carriage(pal), n = ROWS.length * 2, col = new THREE.Color(), rail = [], sign = [], hang = [];
  for (const r of ROWS){ for (const s of [-1, 1]) rail.push(B(WIDE, 0.05, 0.1, 0, 0, r.z + s * (STACK.deep - 0.5))); rail.push(B(WIDE, 0.045, 0.06, 0, 0, r.z)); for (const s of [-1, 1]) sign.push(board(r.i, 11, 1.4).rotateY(s > 0 ? 0 : PI).translate(0, 17.1, r.z + s * 0.16)); hang.push(B(5.7, 1.7, 0.13, 0, 16.25, r.z)); for (const x of [-4.6, 4.6]) hang.push(B(0.05, 30, 0.05, x, 17.8, r.z)); }
  mass(G, rail, pal.brass, { flat: true }); mass(G, hang, pal.brassD, { flat: true });
  const add = (geo, M, tint) => { const I = picture(new THREE.InstancedMesh(geo, M, n)); I.name = 'remainder-stacks'; I.frustumCulled = false; I.castShadow = I.receiveShadow = true; for (let i = 0; i < n; i++) if (tint) I.setColorAt(i, tint(i)); G.add(I); ST.m.push(I); return I; }, flat = (l) => mergeGeometries(l.map(plain));
  add(flat(c.W), farHaze(toonUnique(pal.board))); add(flat(c.Br), farHaze(toonUnique(pal.brass))); add(mergeGeometries(c.files.map(g => g.toNonIndexed())), mapped(spines()), i => col.setHex(TINT[ROWS[i >> 1].id]).lerp(new THREE.Color(0xffffff), 0.12));
  add(flat([B(0.03, STACK.h - 1.2, STACK.deep - 0.3, STACK.half + 0.01, 0.6, 0)]), farHaze(toonUnique(0xffffff)), i => col.setHex(TINT[ROWS[i >> 1].id]).multiplyScalar(0.72));
  if (shared.auditBuild) return; lit(sign, mapped(boards()), 'remainder-boards', G);
  // what the picture leaves to the lens: each carriage is one block of its own
  for (let i = 0; i < n; i++){ propOwner('stack' + i); lens(0, STACK.h / 2, 0, STACK.half - 0.1, STACK.h / 2, STACK.deep - 0.1); } propOwner(null); rolled(true);
}
/* every carriage to where the clock has it. Returns true while anything is on the move */
function rolled(all){
  let any = false; for (const r of ROWS){ const g = gapOf(r.i, undefined, out), a = leanOf(r.i); for (const k of [0, 1]){ const j = r.i * 2 + k, x = carriageAt(r.i, k, g), s = ST.solids[j]; if (s){ s.x = x; if (a > 0.25){ s.y0 = 900; s.h = 901; } else { s.y0 = 0; s.h = STACK.h; } } if (!all && Math.abs((ST.at[j] ?? 1e9) - x) < 1e-4 && ST.lean[j] === a) continue; ST.lean[j] = a; ST.at[j] = x; any = true; M4.makeRotationY(k ? PI : 0).setPosition(x, 0, r.z); if (a) M4.premultiply(about(r.z + STACK.deep, a)); for (const I of ST.m){ I.setMatrixAt(j, M4); I.instanceMatrix.needsUpdate = true; } moveProps('stack' + j, M4); } }
  return any;
}
export const carriageSolids = () => ST.solids;

/* ---------------- what opens ---------------- */
const DR = { g: {}, solids: [], k: {} };
function doors(G, pal){
  DR.g = {}; DR.k = {}; DR.solids = doorSolids(); solids.push(...DR.solids); if (shared.auditBuild) return; const put = (id, x, y, z, ...ms) => { const g = new THREE.Group(); g.userData.noBake = true; g.name = 'remainder-' + id; g.position.set(x, y, z); g.add(...ms); G.add(g); return g; };
  { const W = SHUTTER.w, H = SHUTTER.h, A = [], b = []; for (let y = 0; y < H - 0.1; y += 0.75) A.push(B(W, 0.68, 0.22 + (y / 0.75 % 2) * 0.05, 0, y, 0)); for (const y of [0, H * 0.5]) b.push(B(W, 0.3, 0.36, 0, y, 0)); for (const x of [-3.4, 3.4]) b.push(B(0.7, 0.14, 0.5, x, 0.75, 0)); DR.g.shutter = put('shutter', 0, 0, SHUTTER.z, paint(A, pal.enamelL), paint(b, pal.brass)); }
  { const { w, h } = CHALK, line = []; for (const s of [-1, 1]) line.push(B(0.05, h - 0.5, 0.03, s * (w - 0.24), 0.1, 0.97)); line.push(B(w - 0.2, 0.09, 0.03, 0, h - 0.45, 0.97), bar([-0.5, 1.9, 0.98], [0, 1.3, 0.98], 0.07), bar([0, 1.3, 0.98], [1, 2.6, 0.98], 0.07)); const g = put('chalk', CHALK.x, 0, CHALK.z, paint([B(w, h, 0.95)], pal.enamel), paint(line, pal.chalk)); DR.g.chalk = g; g.children[1].visible = false; }
  { const { w, h } = HER_DOOR, leaf = (s) => { const g = new THREE.Group(), x = -s * w / 2; g.add(paint([B(w / 2, h, 0.2, x, 0, 0), ...[0.6, 4.2].flatMap(y => [-1, 1].map(e => B(w / 2 - 0.4, y > 1 ? h - 5 : 3, 0.06, x, y, e * 0.2)))], pal.board), paint([B(w / 2 - 0.1, 0.5, 0.24, x, 0, 0), ...[-1, 1].map(e => new THREE.TorusGeometry(0.2, 0.05, 6, 14).translate(-s * (w - 0.5), 3.9, e * 0.32))], pal.brass)); g.position.x = s * w; return g; }; DR.g.hers = put('door', 0, 0, HER_DOOR.z + 0.2, leaf(-1), leaf(1)); }
  for (const d of DOORWAYS) poseDoor(d.id, 0);
}
/* k: how far it has gone, 0 shut, 1 open. A door that is most of the way open is not in anybody's way */
export function poseDoor(id, k){
  DR.k[id] = k; const s = DR.solids.find(q => q.door === id), d = DOORWAYS.find(q => q.id === id), g = DR.g[id]; if (s){ const off = k > 0.55; s.y0 = off ? 900 : id === 'shutter' ? k * d.h : 0; s.h = off ? 901 : d.h; }
  if (!g) return; if (id === 'shutter') g.position.y = k * (d.h - 0.4); else if (id === 'chalk'){ g.rotation.x = -k * PI / 2; g.position.z = d.z - k * 0.9; g.position.y = k * 0.95; } else { g.children[0].rotation.y = k * 1.75; g.children[1].rotation.y = -k * 1.75; }
}
export const doorAt = (id) => DR.k[id] || 0;
export const chalked = (on) => { const g = DR.g.chalk; if (g) g.children[1].visible = on; };

/* ---------------- the desks, the lamps, her room ---------------- */
/* a lamp on a desk: a brass foot, and a green shade like a loaf */
const lampFoot = (x, y, z, k = 1) => [turned([[0.17, 0], [0.16, 0.04], [0.04, 0.08], [0.03, 0.42], [0, 0.43]], 8).scale(k, k, k).translate(x, y, z)];
const lampShade = (x, y, z, k = 1) => new THREE.CylinderGeometry(0.12, 0.12, 0.62, 10, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2).scale(1, 1, 1.25).scale(k, k, k).translate(x, y + 0.4 * k, z);
const LM = { list: [], halo: null };
function furniture(G, pal){
  const W = [], Wd = [], Br = [], Sh = [], P = [], glow = [], at = [], R = rng(4), book = [[], [], []];
  for (const d of deskLay){ W.push(B(1.25, 0.09, 0.6, d.x, 0.92, d.z)); Wd.push(B(0.34, 0.92, 0.54, d.x - 0.86, 0, d.z), B(0.05, 0.92, 0.5, d.x + 1.16, 0, d.z), B(1.1, 0.5, 0.04, d.x, 0.4, d.z - 0.5)); Br.push(...lampFoot(d.x + 0.7, 1.01, d.z - 0.2)); Sh.push(lampShade(d.x + 0.7, 1.01, d.z - 0.2)); glow.push(B(0.27, 0.05, 0.08, d.x + 0.7, 1.36, d.z - 0.2)); at.push([d.x + 0.7, 1.34, d.z - 0.2, 0.62]); const n = 2 + R() * 9 | 0; for (let i = 0; i < n; i++) P.push(B(0.17, 0.035, 0.12, 0, 0, 0).rotateY((R() - 0.5) * 0.4).translate(d.x - 0.7 + (i % 2) * 0.04, 1.01 + i * 0.035, d.z)); P.push(B(0.2, 0.01, 0.15, d.x + 0.05, 1.01, d.z + 0.16)); Wd.push(B(0.24, 0.07, 0.24, d.x, 0.46, d.z + 1.05), B(0.24, 0.6, 0.04, d.x, 0.5, d.z + 1.27)); for (const s of [-1, 1]) Br.push(B(0.03, 0.46, 0.03, d.x + s * 0.2, 0, d.z + 1.05)); }
  for (const t of tableLay){ W.push(B(t.hx, 0.12, t.hz, t.x, 0.93, t.z)); for (const s of [-1, 1]) Wd.push(B(0.24, 0.93, t.hz * 0.7, t.x + s * (t.hx - 1), 0, t.z)); Wd.push(B(t.hx - 1.2, 0.2, 0.16, t.x, 0.3, t.z)); for (let i = -1; i <= 1; i++){ const x = t.x + i * 5; Br.push(...lampFoot(x, 1.05, t.z, 1.35)); Sh.push(lampShade(x, 1.05, t.z, 1.35)); glow.push(B(0.36, 0.06, 0.1, x, 1.5, t.z)); at.push([x, 1.5, t.z, 1]); }
    for (let i = 0; i < 9; i++){ const x = t.x + (R() * 2 - 1) * (t.hx - 0.8), n = 1 + R() * 5 | 0; for (let k = 0; k < n; k++) book[(i + k) % 3].push(B(0.24, 0.075, 0.17, 0, 0, 0).rotateY((R() - 0.5) * 0.7).translate(x, 1.05 + k * 0.08, t.z + (R() - 0.5) * 1.2)); } }
  // a stand in front of each stack, with its shelf-list open on it
  for (const r of ROWS){ const [x, z] = standAt(r.i); Wd.push(B(0.05, 1.05, 0.05, x, 0, z), B(0.3, 0.06, 0.26, x, 0, z), B(0.4, 0.05, 0.3, 0, 0, 0).rotateX(0.45).translate(x, 1.08, z)); P.push(B(0.32, 0.03, 0.22, 0, 0, 0).rotateX(0.45).translate(x, 1.13, z)); Br.push(bar([x, 1.2, z - 0.26], [x, 1.62, z - 0.1], 0.04)); Sh.push(lampShade(x, 1.24, z - 0.06, 0.8)); glow.push(B(0.22, 0.04, 0.06, x, 1.52, z - 0.04)); at.push([x, 1.5, z, 0.7]); }
  // the long lamps of the hall, two and two between the stacks, let down from the glass on brass rods
  const pend = (x, y, z, k, top) => { Br.push(B(0.05, top - y, 0.05, x, y, z)); Sh.push(turned([[0.16, 0.9], [0.34, 0.8], [0.9, 0.36], [1.5, 0]], 16).scale(k, k, k).translate(x, y - 0.9 * k, z)); glow.push(new THREE.SphereGeometry(0.42 * k, 12, 8).translate(x, y - 0.72 * k, z)); at.push([x, y - 0.8 * k, z, 3.2 * k]); };
  for (let i = -1; i < ROWS.length; i++){ const z = i < 0 ? 89.5 : ROWS[i].z - 12; for (const x of i % 2 ? [-24, 0, 24] : [-13, 13]) pend(x, x ? 11 : 13, z, 1.15, vaultY(ROOMS[1], x)); } for (const x of [-25, 0, 25]) for (const z of [-114, -140]) pend(x, 10.5, z, 1.3, vaultY(ROOMS[2], x)); for (const x of [-24, 24]) for (const z of [140, 178]) pend(x, 12, z, 1.5, vaultY(ROOMS[0], x)); for (const x of [-26, -9, 9, 26]) for (const z of [105, 119]) pend(x, 9.6, z, 0.7, 12.6);
  // her room: one desk, one chair on each side of it, a stand with her coat on it, books to the ceiling
  const y = OFFICE.y, z = DESK.z; W.push(B(2, 0.12, 0.85, 0, y + 0.93, z)); for (const s of [-1, 1]) Wd.push(B(0.5, 0.93, 0.72, s * 1.36, y, z)); Wd.push(B(1.6, 0.6, 0.05, 0, y + 0.3, z + 0.6), B(0.32, 0.09, 0.3, 0, y + 0.5, z - 1.7), B(0.32, 1.1, 0.05, 0, y + 0.6, z - 2), B(0.3, 0.09, 0.28, 0, y + 0.48, z + 2.1), B(0.3, 0.7, 0.05, 0, y + 0.56, z + 2.38)); for (const [cx, cz] of [[0, z - 1.7], [0, z + 2.1]]) for (const a of [-1, 1]) for (const b of [-1, 1]) Br.push(B(0.03, 0.5, 0.03, cx + a * 0.25, y, cz + b * 0.23)); Br.push(...lampFoot(LAMP[0], y + 1.05, LAMP[1], 1.3)); Sh.push(lampShade(LAMP[0], y + 1.05, LAMP[1], 1.3)); glow.push(B(0.34, 0.06, 0.1, LAMP[0], y + 1.49, LAMP[1])); at.push([LAMP[0], y + 1.5, LAMP[1], 1.5]);
  for (const s of [-1, 1]){ Wd.push(B(0.8, 9, 0.1, s * (OFFICE.x - 0.8), y, -182), B(0.8, 9, 0.1, s * (OFFICE.x - 0.8), y, -158), B(0.8, 0.24, 12, s * (OFFICE.x - 0.8), y + 9, -170)); for (let k = 0; k < 5; k++) Wd.push(B(0.8, 0.1, 12, s * (OFFICE.x - 0.8), y + 0.1 + k * 1.76, -170)); for (const q of [-176, -170, -164]) Wd.push(B(0.8, 9, 0.08, s * (OFFICE.x - 0.8), y, q)); pend(s * 9, 11, -160, 0.9, vaultY(ROOMS[3], 9)); }
  Br.push(B(0.05, 2, 0.05, -6, y, -179), turned([[0.4, 0], [0.36, 0.06], [0.05, 0.12]], 10).translate(-6, y, -179), bar([-6.4, y + 1.95, -179], [-5.6, y + 1.95, -179], 0.05));
  mass(G, W, pal.board); mass(G, Wd, pal.boardD); mass(G, Br, pal.brass, { flat: true }); mass(G, Sh, pal.shade, { two: true, flat: true }); mass(G, P, pal.paper, { flat: true }); [0x8c3a34, 0x3f7398, 0xc09a34].forEach((h, i) => mass(G, book[i], h, { flat: true })); if (shared.auditBuild) return;
  lit([-1, 1].map(s => uvBy(new THREE.PlaneGeometry(23.8, 8.8), 5, 2.5).rotateY(-s * PI / 2).translate(s * (OFFICE.x - 1.3), y + 4.6, -170)), mapped(spines(), 0xb49070), 'remainder-her-books', G); LM.list = [glowing(G, glow, pal.lamp, 'remainder-lamps')]; LM.halo = halos(G, at, pal.lamp, 1.5, 0.4);
  // the light of each long lamp on the floor under it
  const pool = at.filter(a => a[3] > 2), q = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(0xffd48c) }, uA: { value: 0.16 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vP; void main(){ float r = 1.0 - length(vP); gl_FragColor = vec4(uC * uA * smoothstep(0.0, 1.0, r) , 1.0); }' }), pool.length); pool.forEach(([x, , zz, k], i) => { M4.makeScale(k * 2.6, 1, k * 2.6).setPosition(x, (zz < -150 ? OFFICE.y : 0) + 0.075, zz); q.setMatrixAt(i, M4); }); q.frustumCulled = false; q.renderOrder = 2; q.name = 'remainder-pools'; G.add(picture(q)); LM.pool = q;
}
/* her lamps: 1 as they are, 0 out (the storm, and the fire) */
export function lampsAt(k){ for (const m of LM.list) if (m) m.material.color.setHex(0xffe0a0).multiplyScalar(0.06 + 0.94 * k); if (LM.halo) LM.halo.material.uniforms.uA.value = 0.4 * k; if (LM.pool) LM.pool.material.uniforms.uA.value = 0.16 * k; }

/* ---------------- the file: a thin book in a brown cover ---------------- */
const BK = { g: null };
export function bookMesh(){ const g = new THREE.Group(); g.userData.noBake = true; g.add(paint([B(0.23, 0.014, 0.16, 0, 0, 0), B(0.23, 0.014, 0.16, 0, 0.05, 0), B(0.014, 0.05, 0.16, -0.22, 0, 0)], 0x5c3a28), paint([B(0.21, 0.04, 0.145, 0.01, 0.012, 0)], 0xf2e8cc)); return g; }
export const bookShow = (on) => { if (BK.g) BK.g.visible = on; };

/* ---------------- the dock ---------------- */
function dock(G, pal){
  const Y = [], glow = [], at = []; for (let z = 134; z < 188; z += 6) for (const s of [-1, 1]){ glow.push(B(0.5, 0.04, 0.12, s * 5.4, 0.02, z)); if (z % 12 < 6) at.push([s * 5.4, 0.1, z, 0.7]); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) Y.push(B(1.6, 0.03, 0.4, 0, 0, 0).rotateY(0.7).translate(s * 9 + i * 2.6 * s, 0, 187));
  mass(G, Y, pal.brass, { flat: true }); if (shared.auditBuild) return; glowing(G, glow, 0xffc070, 'remainder-landing'); halos(G, at, 0xffc070, 1.2, 0.5);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(WIDE * 2, DOCK.h + 13, 1, 1).translate(0, (DOCK.h + 13) / 2, DOCK.z1 + 0.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(pal.shield) } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec3 vP; void main(){ float e = smoothstep(33.0, 40.0, abs(vP.x)) + smoothstep(4.0, 0.0, vP.y); float w = sin(vP.y * 1.6 - uT * 2.0) * sin(vP.x * 0.22 + uT * 0.6); gl_FragColor = vec4(uC * (0.016 + 0.012 * w + 0.2 * e), 1.0); }' })); picture(s); s.name = 'remainder-shield'; s.onBeforeRender = () => { s.material.uniforms.uT.value = performance.now() / 1000 % 3600; }; G.add(s);
  lit([board(8, 17, 2.1).translate(0, SHUTTER.h + 2.4, DOCK.z0 + 1.06), board(9, 11, 1.4).translate(0, 10.6, DESKS.z0 + 1.02), board(10, 9, 1.12).rotateY(PI).translate(0, 11, HALL.z0 - 1.02), board(10, 9, 1.12).translate(0, 11, HALL.z0 + 1.02)], mapped(boards()), 'remainder-names', G);
}

export function buildRemainderSets(L, plan){
  const G = shared.arenaGroup, pal = L.pal; for (const s of shipSolids()) solids.push(s); if (shared.floorMesh) shared.floorMesh.visible = false; for (const o of G.children) if (o.geometry && o.geometry.type === 'RingGeometry') o.visible = false;   // (there is nothing under her)
  shell(G, pal); stacks(G, pal); doors(G, pal); furniture(G, pal); dock(G, pal); if (shared.auditBuild) return; const b = bookMesh(); b.position.set(BOOK[0], OFFICE.y + 1.05, BOOK[1]); b.rotation.y = 0.16; G.add(b); BK.g = b;
}
/* once a frame (game/remainder.js), after the clock has moved */
export const stepRemainder = () => rolled(false);
