// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GARRISON'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/garrison.js): an Imperial cell block of
   pale ribbed slabs under floodlights in the rain, banners on its front, blast doors with teeth, red light on the wet yard. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, lattice, pennon, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelGarrison(group, at, T){
  if (!T.surf || !at.walls) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(29);
  const wall = M(pal.wall), wallD = M(pal.wallD), metal = M(pal.metal), metalD = M(pal.metalD), stripe = M(pal.stripe), dark = M(pal.recess), door = M(pal.door), paint = M(pal.paint), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(0xd8dce0, THREE.DoubleSide);
  const lamp = G(pal.lamp), red = G(pal.red), screen = G(pal.screen);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  // ---- the CELL BLOCK: ribbed slabs, a dark foot, a thin red line along every wall (paint, not light: it has to fade with its wall when the camera is behind it) ----
  for (const m of at.walls){ const [w, h, d] = K.span(m), ax = w > d, len = ax ? w : d, t = ax ? d / 2 : w / 2, S = K.sheaf(), n = Math.max(1, Math.round(len / 2.6)), step = len / n; K.host = m;
    const P = (g, u, y, out) => ax ? g.translate(u, y, out) : g.translate(u, y, out).rotateY(PI / 2);
    for (const s of [-1, 1]){
      S(P(new THREE.BoxGeometry(len, 0.7, 0.1), 0, 0.35, s * (t + 0.02)), wallD, flat); S(P(new THREE.BoxGeometry(len, 0.045, 0.06), 0, 3.05, s * (t + 0.03)), paint, flat); S(P(new THREE.BoxGeometry(len, 0.5, 0.07), 0, h - 0.4, s * (t + 0.02)), wallD, flat);
      for (let i = 0; i <= n; i++) S(P(roundBlock(0.13, h - 0.1, 0.11, { r: 0.05, batter: 0, lip: 0.02, seg: 1 }), Math.max(-len / 2 + 0.14, Math.min(len / 2 - 0.14, -len / 2 + i * step)), h / 2, s * (t + 0.04)), wallD, flat);
      if (step > 1.6) for (let i = 0; i < n; i++) for (const y of [1.0, 2.7]) S(P(new THREE.BoxGeometry(step - 0.6, 0.06, 0.05), -len / 2 + (i + 0.5) * step, y, s * (t + 0.02)), wallD, flat);   // (the panels' edges only: a whole panel laid over the wall is a second wall to draw)
    }
    S.done(m.position.x, 0, m.position.z); }
  // the front: banners between the ribs, hooded floodlights at the wall head
  if (at.front.length){ const [band, ...lamps] = at.front, x0 = band.position.x, z = band.position.z, S = K.sheaf(); K.host = null; drop(at.front);
    for (const m of lamps){ const x = m.position.x - x0; S(new THREE.CylinderGeometry(0.16, 0.42, 0.5, 8).rotateX(0.6).translate(x, 4.55, -0.42), metalD, high); S(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10).rotateX(0.6).translate(x, 4.34, -0.57), lamp, both); K.pool(m.position.x, z - 2.6, 4.2, pal.lamp, 0.34); }
    for (const x of [-4.6, 4.6]){ S(pennon(1.5, 3.1, 0.5).rotateY(PI).translate(x, 2.45, -0.16), cloth, flat); S(new THREE.RingGeometry(0.3, 0.46, 6).rotateY(PI).translate(x, 2.9, -0.2), bone, flat); S(new THREE.CircleGeometry(0.14, 6).rotateY(PI).translate(x, 2.9, -0.2), bone, flat); }
    S.done(x0, 0, z); }
  // the blast doors: two leaves with a toothed seam, hazard chevrons, a lit lintel
  at.doors.forEach(({ g, alongX, dh }) => { const t = 0.25, D = K.sheaf(), add = (geo, mat) => D(alongX ? geo : geo.rotateY(PI / 2), mat);
    const [leaf, ...old] = g.children; for (const o of old) o.visible = false; redraw(leaf, alongX ? roundBlock(1.3, dh, 0.22, { r: 0.08, batter: 0, lip: 0.03, seg: 1 }) : roundBlock(0.22, dh, 1.3, { r: 0.08, batter: 0, lip: 0.03, seg: 1 }), door);
    for (const s of [-1, 1]){ for (let k = 0; k < 6; k++) add(B(0.34, 0.3, 0.05, (k % 2 ? 1 : -1) * 0.12, 0.35 + k * 0.52, s * t), k % 2 ? stripe : dark);
      for (const u of [-0.8, 0.8]){ add(B(0.62, 0.9, 0.05, u, 0.85, s * t), metalD); add(B(0.62, 0.9, 0.05, u, 2.35, s * t), metalD); add(B(0.3, 0.1, 0.07, u, 1.6, s * t), red); } }
    D.into(g); });
  for (const m of at.lintels){ const p = size(m), ax = p.width > p.depth, S = K.sheaf(); K.host = m; for (const s of [-1, 1]){ const q = (ax ? p.depth : p.width) / 2 + 0.03, g = B(2.5, 0.2, 0.06, 0, -p.height / 2 + 0.3, s * q), g2 = B(2.6, 0.16, 0.08, 0, -p.height / 2 + 0.06, s * q); S(ax ? g : g.rotateY(PI / 2), paint, flat); S(ax ? g2 : g2.rotateY(PI / 2), stripe, flat); } S.done(m.position.x, m.position.y, m.position.z); K.pool(m.position.x + (ax ? 0 : 1), m.position.z - (ax ? 1.6 : 0), 2.8, pal.red, 0.24); }

  // ---- inside: desks, lockers, console banks, strip lights ----
  for (const m of at.desks){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.12, batter: 0.08, lip: 0.06, seg: 1 }), metal); S(B(p.width + 0.02, 0.1, p.depth + 0.02, 0, h * 0.7, 0), stripe, flat); S(new THREE.PlaneGeometry(p.width * 0.7, p.depth * 0.6).rotateX(-PI / 2).translate(0, h + 0.012, 0), dark, flat); for (let i = -1; i <= 1; i++) S(new THREE.PlaneGeometry(p.width * 0.16, p.depth * 0.3).rotateX(-PI / 2).translate(i * p.width * 0.22, h + 0.02, 0), i ? screen : red, flat); S.done(m.position.x, 0, m.position.z); }
  for (const m of at.lockers){ const p = size(m), S = K.sheaf(); K.host = m; const n = 5, q = p.depth / n; for (let i = 0; i < n; i++){ const z = -p.depth / 2 + (i + 0.5) * q; S(B(0.06, p.height - 0.3, q - 0.1, p.width / 2 + 0.01, p.height / 2, z), metal, flat); for (let k = 0; k < 3; k++) S(B(0.05, 0.05, q * 0.5, p.width / 2 + 0.05, p.height - 0.5 - k * 0.13, z), dark, flat); } S.done(m.position.x, 0, m.position.z); }
  for (const m of at.banks){ const p = size(m), S = K.sheaf(); K.host = m; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) S(new THREE.PlaneGeometry(0.2, 0.1).rotateY(PI).translate(-0.4 + i * 0.27, 0.6 + j * 0.2, -p.depth / 2 - 0.02), [screen, red, dark, lamp][Math.floor(R() * 4)], flat); S.done(m.position.x, 0, m.position.z); K.pool(m.position.x, m.position.z - 1.5, 2.4, pal.screen, 0.26); }
  for (const m of at.strips) K.pool(m.position.x, m.position.z, 4.4, pal.lamp, 0.26);
  if (at.bars) K.pool(at.bars.position.x, at.bars.position.z, 2.4, pal.red, 0.2);

  // ---- the YARD: barricades, the gate, the carrier, the towers, the pad, the masts ----
  for (const w of at.field) if (w.body){ const p = size(w.body); if (!p || !p.width) continue; const hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(), ax = hx > hz, n = Math.round((ax ? hx : hz) * 2 / 0.5), e = 0.012, m = w.body; K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.08, batter: 0.02, lip: 0.03, seg: 1 }), metal);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++){ const u = ((i + 0.5) / n * 2 - 1) * 0.94, g = B((ax ? hx : hz) * 1.88 / n, 0.2, 0.05, 0, 0, 0); S(ax ? g.translate(u * hx, h * 0.8, s * (hz + e)) : g.rotateY(PI / 2).translate(s * (hx + e), h * 0.8, u * hz), i % 2 ? stripe : dark, flat); } S.done(m.position.x, 0, m.position.z); }
  for (const m of at.gate){ const p = size(m); K.host = m; if (p.width){ redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.16, batter: 0.06, lip: 0.08, seg: 1 }), wall); const S = K.sheaf(); S(B(p.width + 0.04, 0.09, p.depth + 0.06, 0, 2.7, 0), red, flat); S(B(p.width + 0.04, 0.6, p.depth + 0.06, 0, 0.3, 0), wallD, flat); S.done(m.position.x, 0, m.position.z); } else redraw(m, turned([[0.6, -2.5], [0.6, -2], [0.42, -1.7], [0.42, 1.6], [0.6, 1.9], [0.6, 2.5], [0, 2.5]], 8), metalD); }
  K.host = null; for (const m of at.gateLamps) K.pool(m.position.x, m.position.z + 1.6, 3.4, pal.red, 0.3);
  if (at.carrier.length){ const [hull, roof, step, band] = at.carrier, p = size(hull), x = hull.position.x, z = hull.position.z, hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(); K.host = hull; drop([band]);
    redraw(hull, roundBlock(hx, p.height, hz, { r: 0.5, batter: 0.16, lip: 0.05, seg: 2 }), metal); redraw(roof, roundBlock(hx + 0.05, 0.3, hz + 0.05, { r: 0.4, batter: 0.04, lip: 0.06, seg: 2 }), metalD);
    for (const s of [-1, 1]){ for (let i = 0; i < 4; i++){ const u = -hx + 1.3 + i * 1.95; S(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12).rotateX(PI / 2).translate(u, 0.55, s * (hz + 0.02)), metalD, flat); S(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 8).rotateX(PI / 2).translate(u, 0.55, s * (hz + 0.03)), stripe, flat); S(B(1.2, 0.28, 0.06, u, 1.95, s * (hz - 0.06)), dark, flat); } S(B(hx * 2 - 0.6, 0.16, 0.08, 0, 1.45, s * (hz - 0.02)), red, flat); }
    S(B(0.08, 0.5, 2.2, hx - 0.02, 1.9, 0), lamp, flat); S.done(x, 0, z); redraw(step, roundBlock(0.7, 1.4, 1.2, { r: 0.15, batter: 0.1, lip: 0.05, seg: 1 }), metalD); K.pool(x + hx + 2, z, 3.6, pal.lamp, 0.36); K.host = null; }
  K.towers(at.gantry, metal, metalD, stripe);
  if (at.pad.length){ const m = at.pad[0], p = size(m), x = m.position.x, z = m.position.z, y = p.height, S = K.sheaf(); drop(at.pad.slice(1, 3)); redraw(m, roundBlock(p.width / 2, y, p.depth / 2, { r: 0.5, batter: 0.03, lip: 0.04, seg: 2 }), metalD);
    S(new THREE.RingGeometry(3.3, 3.65, 36).rotateX(-PI / 2).translate(0, y + 0.015, 0), stripe, flat); for (let k = 0; k < 4; k++) S(new THREE.PlaneGeometry(0.4, 1.2).rotateX(-PI / 2).translate(0, y + 0.015, 2.5).rotateY(k * PI / 2), stripe, flat); for (let i = -1; i <= 1; i++) S(new THREE.PlaneGeometry(p.width - 0.5, 0.05).rotateX(-PI / 2).translate(0, y + 0.008, i * 2.4), dark, flat);
    S.done(x, 0, z); for (const s of [-1, 1]) K.pool(x + s * 5.8, z, 4, pal.lamp, 0.24); }
  { const S = K.sheaf(); for (const m of at.masts){ const x = m.position.x, z = m.position.z, y = m.position.y; S(lattice(6.4, 0.5, 0.5, 0.05).rotateZ(PI / 2).translate(x, 3.6, z), metalD, high); for (const s of [-1, 1]){ S(new THREE.BoxGeometry(1.0, 0.62, 0.34).rotateX(s * 0.35).translate(x + s * 0.6, y, z), metalD, high); S(new THREE.PlaneGeometry(0.84, 0.46).rotateX(0.35).translate(x + s * 0.6, y - 0.06, z + 0.22), lamp, both); S(new THREE.PlaneGeometry(0.84, 0.46).rotateY(PI).rotateX(-0.35).translate(x + s * 0.6, y - 0.06, z - 0.22), lamp, both); } K.pool(x, z, 7, pal.lamp, 0.3); } S.done(); }
}
