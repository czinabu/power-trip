// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BURNING ARCHIVE'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/archive.js): carved ends and
   cornices on the stacks, real tongues of flame, the holocron in its rings, lamps hung from the vault over the hall. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, turned, flame, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelArchive(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, size, face } = K, R = rng(61);
  const trim = M(pal.trim), wood = M(pal.wood), woodD = M(pal.woodD), dark = M(pal.recess), scroll = M(pal.scroll), red = M(pal.banner), blue = M(pal.cloth[1]), char = M(pal.char),
    lamp = G(pal.lamp), ember = G(pal.ember), fire = G(pal.fire), holo = G(pal.holo);

  // ---- the READING DAIS: tile in the risers, the holocron turning in gold rings ----
  if (at.steps.length){ const l = []; let y0 = 0;
    for (const m of at.steps){ const p = size(m), r = p.width / 2, h = p.height, n = Math.round(r * 2.2), w = r * 2 / n;
      for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) l.push(new THREE.BoxGeometry(w * 0.55, (h - y0) * 0.45, 0.03).translate(-r + (i + 0.5) * w, (h + y0) / 2 - 0.02, r).rotateY(s * PI / 2));
      y0 = h; }
    K.host = at.steps[0]; put(mergeGeometries(l), blue, 0, 0, 0, { flat: true });
    if (at.plinth){ const p = size(at.plinth), h = p.height; redraw(at.plinth, turned([[0.45, -h / 2], [0.45, -h / 2 + 1.2], [0.3, -h / 2 + 1.35], [0.26, h * 0.3], [0.44, h * 0.42], [0.44, h / 2], [0, h / 2]], 12)); }
    if (at.cube){ const c = at.cube.position; for (const [r, rx, rz] of [[0.52, 0.5, 0], [0.62, PI / 2 + 0.3, 0.4]]) put(new THREE.TorusGeometry(r, 0.035, 5, 24), trim, c.x, c.y, c.z, { rx, rz, flat: true }); }
    K.pool(0, 0, 6, pal.holo, 0.16); }

  // ---- the STACKS ----
  for (const s of at.stacks){
    const { x, z, hl, ax, burn, h } = s, W = 0.55; K.host = s.body;
    if (s.cap){ const l = [roundBlock(hl + 0.12, 0.3, W + 0.14, { r: 0.1, batter: -0.06, lip: 0.08, seg: 2 }).translate(0, 0, 0)]; if (!burn) for (const t of [-1, 1]) l.push(turned([[0.13, 0], [0.05, 0.12], [0.16, 0.3], [0, 0.52]], 8).translate(t * (hl - 0.16), 0.13, 0));
      const g = l.length > 1 ? merged(l) : l[0]; if (!ax) g.rotateY(PI / 2); redraw(s.cap, g, burn ? char : null); }
    // the ends: a carved arch, a lamp burning in it (out, on the runs that have caught)
    for (const d of [-1, 1]){ const F = ax ? face(x, z, d, 0, hl + 0.05) : face(x, z, 0, d, hl + 0.05);
      F(archPanel(0.66, 2.4), burn ? dark : red, 0, 0.5, 0.035, { flat: true }); F(archFrame(0.66, 2.4, 0.1, 0.1, 6), burn ? char : wood, 0, 0.5, 0, { flat: true });
      F(new THREE.SphereGeometry(0.13, 8, 6), burn ? ember : lamp, 0, 2.05, 0.12, { flat: true }); F(new THREE.TorusGeometry(0.17, 0.025, 4, 12).rotateX(PI / 2), burn ? dark : trim, 0, 2.05, 0.12, { flat: true }); }
    // slim uprights breaking the long shelves into bays
    const up = []; for (let t = -hl + 1.1; t < hl - 0.6; t += 1.15) for (const d of [-1, 1]) up.push(new THREE.BoxGeometry(0.1, h - 0.25, 0.1).translate(t, h / 2, d * (W + 0.03)));
    if (up.length) put(mergeGeometries(up), burn ? char : woodD, x, 0, z, { ry: ax ? 0 : PI / 2, flat: true });
    if (burn){
      s.flames.forEach((f, i) => { const p = size(f); f.position.y += p.height * 0.05; redraw(f, flame(p.radius * 1.25, p.height * 1.5, i + 2)); });
      // the fire in the shelves: glowing ledges, a few licks of flame out between them
      const e = [], q = []; for (let k = 0; k < 4; k++) for (const d of [-1, 1]) for (let t = -hl + 0.5; t < hl - 0.4; t += 0.5) if (R() < 0.5) e.push(new THREE.BoxGeometry(0.3 + R() * 0.3, 0.05, 0.06).translate(t, 0.5 + k * 0.8, d * (W + 0.05)));
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) q.push(flame(0.2, 0.7 + R() * 0.4, i + 7).translate((R() - 0.5) * hl * 1.6, 0.85 + Math.floor(R() * 3) * 0.8, d * (W + 0.02)));
      put(mergeGeometries(e), ember, x, 0, z, { ry: ax ? 0 : PI / 2, flat: true }); put(mergeGeometries(q), fire, x, 0, z, { ry: ax ? 0 : PI / 2, flat: true });
      for (const d of [-1, 1]) K.pool(x + (ax ? 0 : d * 1.6), z + (ax ? d * 1.6 : 0), 4.6, pal.fire, 0.5);
    } else for (const d of [-1, 1]) K.pool(x + (ax ? 0 : d * 1.3), z + (ax ? d * 1.3 : 0), 2.8, pal.holo, 0.12);
  }

  // ---- the FALLEN SHELVES: on their backs, dividers and a spill of cards and scrolls ----
  at.fallen.forEach((s, i) => {
    const { x, z, hl, ax } = s, l = [], c = [], b = []; K.host = s.body;
    for (const d of [-1, 1]){ for (const y of [0.12, 0.98]) l.push(new THREE.BoxGeometry(hl * 2, 0.14, 0.08).translate(0, y, d * 0.5)); for (let t = -hl + 0.06; t <= hl; t += (hl * 2 - 0.12) / 4) l.push(new THREE.BoxGeometry(0.12, 1.06, 0.08).translate(t, 0.55, d * 0.5)); }
    for (let k = 0; k < 9; k++) (k % 3 ? c : b).push(new THREE.BoxGeometry(0.16, 0.05, 0.42).rotateY(R() * 3).translate((R() - 0.5) * hl * 2.2, 0.03 + (k % 2) * 0.03, (R() < 0.5 ? -1 : 1) * (0.75 + R() * 0.5)));
    const o = { ry: ax ? 0 : PI / 2, flat: true }; put(mergeGeometries(l), wood, x, 0, z, o); put(mergeGeometries(c), scroll, x, 0, z, o); put(mergeGeometries(b), i % 2 ? holo : blue, x, 0, z, o);
  });

  // ---- the archivists' LIFT: panelled timber ----
  for (const m of at.gantry){ const p = size(m); if (!p || !p.width) continue; K.host = m; const hx = p.width / 2, hz = p.depth / 2, h = p.height, l = [];
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const w = nx ? hz : hx, d = nx ? hx : hz, ry = Math.atan2(nx, nz), add = g => l.push(g.translate(0, 0, d + 0.02).rotateY(ry));
      for (const t of [-1, 1]) add(new THREE.BoxGeometry(0.2, h, 0.1).translate(t * (w - 0.1), h / 2, 0)); for (let y = 0.1; y < h; y += (h - 0.2) / Math.max(1, Math.round(h / 1.3))) add(new THREE.BoxGeometry(w * 2, 0.16, 0.1).translate(0, y, 0)); }
    put(mergeGeometries(l), trim, m.position.x, 0, m.position.z, { flat: true }); }
  K.host = null;

  // ---- the LAMPS: great rings of light on long chains from the vault, far over head height ----
  { const ring = [], bulb = [], H = 13.5; for (const [x, z] of [[-13, 0], [13, 0], [0, -14], [0, 14]]){
      for (const [r, y] of [[2.1, 0], [1.2, 0.9]]){ ring.push(new THREE.TorusGeometry(r, 0.09, 5, 28).rotateX(PI / 2).translate(x, H + y, z)); for (let k = 0, n = r > 2 ? 10 : 6; k < n; k++){ const a = k / n * PI * 2; bulb.push(new THREE.SphereGeometry(0.17, 7, 5).translate(x + Math.cos(a) * r, H + y + 0.24, z + Math.sin(a) * r)); } }
      for (let k = 0; k < 3; k++){ const a = k / 3 * PI * 2; ring.push(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 4).translate(0, 0, 0).rotateZ(0.66).translate(1.05, 1.35, 0).rotateY(a).translate(x, H, z)); }
      const top = at.vault - 3; ring.push(new THREE.CylinderGeometry(0.05, 0.05, top - H - 2.6, 5).translate(x, (top + H + 2.6) / 2, z)); K.pool(x, z, 4.5, pal.lamp, 0.14); }
    put(mergeGeometries(ring), trim, 0, 0, 0, { flat: true, high: true }); put(mergeGeometries(bulb), lamp, 0, 0, 0, { flat: true, high: true }); }

  // the hall's own fires, up on the wall shelves
  for (const m of group.children) if (m.isMesh && m.geometry.type === 'ConeGeometry' && m.userData.noBake && m.material.isMeshBasicMaterial){ const p = size(m); if (p.radius > 0.3) redraw(m, flame(p.radius * 1.3, p.height * 1.5, 4)); }
}
// (roundBlock and turned shapes together: one may carry an index where the other doesn't)
function merged(l){ return mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; })); }
