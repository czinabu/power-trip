// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE TEMPLE COURTYARD'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/temple.js): tiled steps on
   the ziggurat, collars and long banners on the grand columns, garlands strung between them, and the temple itself: gold
   domes standing up behind the great front, niches and lit lattice windows along it. Jedha at night (jedha-night.js) is the same court, burned
   (`pal.ruin`): no garlands or domes, the banners torn, the windows dark, the gate's violet on the stone. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, turned, agave, jar, pennon, flame, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelTemple(group, at, T){
  const pal = T.pal, ruin = !!pal.ruin; if (!pal.tile || !at.front) return;   // (the other world directions keep the plain look)
  const K = remodelKit(group, pal), { M, G, put, redraw, drop, size, face } = K, R = rng(53);
  const stone = M(pal.stone), stoneD = M(pal.stoneD), trim = M(pal.trim), tile = M(pal.tile), gold = M(pal.dome), goldD = M(pal.domeD), red = M(pal.banner), dark = M(pal.recess),
    leaf = M(pal.leaf), clay = M(pal.clay), wood = M(pal.wood), glow = G(pal.lamp), cloth = pal.cloth.map(c => M(c, THREE.DoubleSide)), cream = M(pal.cloth[2]);

  // ---- the ZIGGURAT: a course of tile let into every riser ----
  { const a = [], b = [];
    let y0 = 0;
    for (const m of at.steps){ const p = size(m), r = p.width / 2, h = p.height, n = Math.round(r * 2.4), w = r * 2 / n;
      for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) (i % 2 ? a : b).push(new THREE.BoxGeometry(w * 0.8, (h - y0) * 0.5, 0.03).translate(-r + (i + 0.5) * w, (h + y0) / 2 - 0.02, r).rotateY(s * PI / 2));
      y0 = h; }
    if (a.length){ K.host = at.steps[0]; put(mergeGeometries(a), tile, 0, 0, 0, { flat: true }); put(mergeGeometries(b), red, 0, 0, 0, { flat: true }); }
    K.pool(0, 0, ruin ? 9 : 6.5, pal.brazier, ruin ? 0.3 : 0.22); }

  // ---- the GRAND COLUMNS: painted collars, a long swallow-tailed banner on every other one, garlands from head to head ----
  for (const c of at.columns){
    K.host = c.m; const w = y => c.rad * (1 - 0.16 * y / c.h);
    for (const [y, h, m, k] of [[1.05, 0.5, tile, 1.03], [1.36, 0.12, gold, 1.07], [0.74, 0.12, gold, 1.07], [c.h - 1.0, 0.4, red, 1.04], [c.h - 1.27, 0.12, gold, 1.08]]) put(new THREE.CylinderGeometry(w(y) * k, w(y) * k, h, 16), m, c.x, y, c.z, { flat: m !== gold });
    if (ruin){ const l = [], f = []; for (let i = 0; i < 7; i++){ const a = Math.atan2(-c.z, -c.x) + (R() - 0.5) * 1.7, q = 1.2 + R() * 0.45, h = 0.15 + R() * 0.4, x = Math.cos(a) * q, z = Math.sin(a) * q; l.push(new THREE.CylinderGeometry(0.06, 0.08, h, 6).translate(x, h / 2, z)); f.push(new THREE.ConeGeometry(0.05, 0.17, 5).translate(x, h + 0.09, z)); }   // vigil candles, still lit
      put(mergeGeometries(l), cream, c.x, 0, c.z, { flat: true }); put(mergeGeometries(f), glow, c.x, 0, c.z, { flat: true }); const d = Math.hypot(c.x, c.z) || 1; K.pool(c.x - c.x / d * 1.4, c.z - c.z / d * 1.4, 3.4, pal.lamp, 0.42); }
    if (R() < 0.6) put(agave(0.7 + R() * 0.3, Math.floor(R() * 99)), leaf, c.x + (R() < 0.5 ? 1 : -1) * 1.2, 0, c.z + 0.9, { flat: true });
  }
  drop(at.hems);
  for (const b of at.banners){ K.host = null; redraw(b, pennon(1.3, ruin ? 3.2 : 4.4, ruin ? 1.5 : 0.6), cloth[0]); b.position.y -= ruin ? -0.1 : 0.5;
    const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rotation.y);
    for (const s of [-1, 1]){ const x = b.position.x + n.x * 0.03 * s, z = b.position.z + n.z * 0.03 * s, o = { ry: b.rotation.y + (s < 0 ? PI : 0), flat: true };
      put(new THREE.RingGeometry(0.26, 0.38, 20), gold, x, b.position.y + 0.7, z, o); put(new THREE.PlaneGeometry(1.1, 0.14), gold, x, b.position.y - 0.7, z, o); }
    put(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6).rotateZ(PI / 2), wood, b.position.x, b.position.y + 2.2, b.position.z, { ry: b.rotation.y }); }
  K.host = null;
  if (at.columns.length === 8 && !ruin) K.strings([0, 1, 2, 3, 4, 5, 6, 7].filter(i => i !== 1 && i !== 5).map(i => { const a = at.columns[i], b = at.columns[(i + 1) % 8]; return [new THREE.Vector3(a.x, a.h - 0.7, a.z), new THREE.Vector3(b.x, b.h - 0.7, b.z)]; }), { cloth, dark: wood, glow, size: 1.15 });

  // ---- the RUINS: weeds at the foot, a jar or two in the lee ----
  for (const m of at.walls){ const p = m.geometry.parameters || {}, b = new THREE.Box3().setFromObject(m), hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2, x = m.position.x, z = m.position.z, ax = hx > hz; K.host = m; void p;
    for (const s of [-1, 1]) if (R() < 0.7){ const t = (R() - 0.5) * 1.5; put(agave(0.5 + R() * 0.35, Math.floor(R() * 99), 9), leaf, x + (ax ? t * hx : s * (hx + 0.25)), 0, z + (ax ? s * (hz + 0.25) : t * hz), { flat: true }); } }

  // ---- the BASTIONS: rounded steps with a tiled lip, capped walls, a bowl of fire-lilies on the post ----
  for (const b of at.bastions){
    b.steps.forEach((m, i) => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.25, batter: 0.05, lip: 0.1, seg: 2 })); K.host = m;
      put(new THREE.BoxGeometry(p.width * 0.72, 0.04, p.depth * 0.72), i ? tile : stone, m.position.x, p.height + 0.005, m.position.z, { flat: true }); });
    for (const m of b.walls){ const p = size(m); if (!p || !p.width) continue; K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.16, batter: 0.04, lip: 0.1, seg: 2 }));
      put(new THREE.BoxGeometry(p.width + 0.08, 0.16, p.depth + 0.08), trim, m.position.x, p.height * 0.82, m.position.z); }
    const q = size(b.post), x = b.post.position.x, z = b.post.position.z; K.host = b.post;
    if (q) { put(turned([[0.2, 0], [0.62, 0.3], [0.68, 0.45], [0, 0.4]], 12), gold, x, q.height - 0.02, z); put(agave(0.7, 5, 10), leaf, x, q.height + 0.3, z, { flat: true }); }
  }
  // ---- the OVERWATCH: a stepped watch-house, arched windows on every face ----
  at.gantry.forEach((m, i) => { const p = size(m); if (!p || !p.width) return; K.host = m; const hx = p.width / 2, hz = p.depth / 2, h = p.height, x = m.position.x, z = m.position.z;
    redraw(m, roundBlock(hx, h, hz, { r: 0.22, batter: 0.06, lip: 0.14, seg: 2 }));
    put(new THREE.BoxGeometry(hx * 2 + 0.1, 0.22, hz * 2 + 0.1), i % 2 ? tile : trim, x, h - 0.45, z);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const F = face(x, z, nx, nz, nx ? hx : hz);
      for (let y = h - 1.95; y > 0; y -= 2.5){ F(archPanel(0.8, 1.25), R() < 0.5 && !ruin ? glow : dark, 0, y, 0.03, { flat: true }); F(archFrame(0.8, 1.25, 0.14, 0.14, 6), stoneD, 0, y, 0, { flat: true }); } } });
  K.host = null;

  // ---- the TEMPLE: gold domes behind the front, niches and lattice windows between its pilasters, a painted frieze ----
  const { F: Z, DW, WH, len, banners } = at.front, quiet = m => { m.castShadow = false; return m; };
  const dome = (x, z, r, y) => {   // a drum with windows round it, an onion of ribbed gold, a tall finial
    quiet(put(new THREE.CylinderGeometry(r * 1.02, r * 1.1, r * 0.62, 24), stone, x, y + r * 0.31, z)); quiet(put(new THREE.CylinderGeometry(r * 1.12, r * 1.12, r * 0.09, 24), trim, x, y + r * 0.64, z));
    const w = [], rib = [], prof = [[r, 0], [r * 1.07, r * 0.24], [r * 0.98, r * 0.55], [r * 0.7, r * 0.88], [r * 0.32, r * 1.12], [r * 0.1, r * 1.3], [0, r * 1.42]];
    for (let i = 0; i < 12; i++) w.push(archPanel(r * 0.2, r * 0.4).translate(0, y + r * 0.1, r * 1.085).rotateY(i / 12 * PI * 2));
    put(mergeGeometries(w), glow, x, 0, z, { flat: true });
    quiet(put(turned(prof, 28), gold, x, y + r * 0.66, z));
    const curve = new THREE.CatmullRomCurve3(prof.map(([q, h]) => new THREE.Vector3(q * 1.005, h, 0)));
    for (let i = 0; i < 12; i++) rib.push(new THREE.TubeGeometry(curve, 10, r * 0.022, 4).rotateY((i + 0.5) / 12 * PI * 2));
    put(mergeGeometries(rib), goldD, x, y + r * 0.66, z, { flat: true });
    quiet(put(turned([[0.12 * r, 0], [0.02 * r, 0.12 * r], [0.09 * r, 0.24 * r], [0.02 * r, 0.36 * r], [0, 0.7 * r]], 8), goldD, x, y + r * 2.0, z));
  };
  if (!ruin){
  quiet(put(new THREE.BoxGeometry(21, 5, 15), stoneD, 0, WH + 2.0, Z + 10.3)); quiet(put(new THREE.BoxGeometry(21.6, 0.5, 15.6), trim, 0, WH + 4.5, Z + 10.3));
  dome(0, Z + 10.4, 7.4, WH + 4.6);
  for (const s of [-1, 1]){
    dome(s * 17, Z + 6.5, 3.6, WH - 0.4);
    const x = s * (len / 2 - 3.4);   // a tall slim tower on each end of the front
    quiet(put(roundBlock(2.2, 25, 2.2, { r: 0.6, batter: 0.35, lip: 0.2, seg: 3 }), stone, x, 12.5, Z + 3.6)); quiet(put(new THREE.CylinderGeometry(2.7, 2.0, 1.1, 12), trim, x, 25.2, Z + 3.6)); dome(x, Z + 3.6, 1.7, 25.6);
    for (const y of [15.5, 19.8]) put(archPanel(0.8, 2.2), dark, x, y, Z + 1.55, { ry: PI, flat: true });
  }
  }
  const front = face(0, Z, 0, -1, 0), tiles = [[], []];
  for (let x = DW / 2 + 7; x < len / 2 - 3; x += 6) for (const s of [-1, 1]){
    front(archPanel(2.3, 5.2), dark, s * x, 1.0, 0.04, { flat: true }); front(archFrame(2.3, 5.2, 0.3, 0.24), trim, s * x, 1.0, 0);
    front(jar(0.62, 1.9), s > 0 ? tile : clay, s * x, 1.0, 0.45); front(new THREE.BoxGeometry(2.6, 1.0, 1.2), stone, s * x, 0.5, 0.5);
    front(archPanel(1.5, 2.6), ruin ? dark : glow, s * x, 8.0, 0.04, { flat: true }); front(archFrame(1.5, 2.6, 0.22, 0.2), stone, s * x, 8.0, 0);
    const bars = []; for (const t of [-0.4, 0, 0.4]) bars.push(new THREE.BoxGeometry(0.09, 2.3, 0.08).translate(t, 1.15, 0)); for (const y of [0.6, 1.2, 1.8]) bars.push(new THREE.BoxGeometry(1.45, 0.09, 0.08).translate(0, y, 0));
    front(mergeGeometries(bars), wood, s * x, 8.0, 0.08, { flat: true });
  }
  for (let t = -len / 2 + 0.8, i = 0; t < len / 2; t += 1.15, i++) if (Math.abs(t) > 5.8) tiles[i % 2].push(new THREE.BoxGeometry(0.72, 0.72, 0.08).rotateZ(PI / 4).translate(t, 0, 0));
  tiles.forEach((l, i) => front(mergeGeometries(l), i ? tile : red, 0, WH - 1.2, 0.52, { flat: true }));
  for (const b of banners){ redraw(b, pennon(1.7, 7.4, ruin ? 2.6 : 0.8), cloth[0]); b.position.z = Z - 0.75; b.rotation.y = PI;
    for (const [g, y] of [[new THREE.RingGeometry(0.38, 0.54, 22), 1.6], [new THREE.PlaneGeometry(1.5, 0.18), -1.2], [new THREE.PlaneGeometry(1.5, 0.18), -1.6]]) put(g, gold, b.position.x, b.position.y + y, Z - 0.8, { ry: PI, flat: true }); }
  for (const s of [-1, 1]){ K.pool(s * (DW / 2 + 3.6), Z - 2.4, 4, pal.brazier, 0.3); for (const t of [6.6, 11.6]) put(agave(1.1, t | 0, 12), leaf, s * (DW / 2 + t), 0, Z - 1.2, { flat: true }); }
  // the fires: tongues of flame for cones
  for (const m of group.children) if (m.isMesh && m.geometry.type === 'ConeGeometry' && m.material.isMeshBasicMaterial && m.material.color.getHex() === pal.brazier){ const p = size(m); redraw(m, flame(p.radius * 1.1, p.height * 1.35, 3)); }
}
