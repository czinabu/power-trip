// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HALCYON'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/frigate.js): white ward panels with the
   Republic's red, tanks still glowing green, the records column lit through every deck, and curved frames open to the stars. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelFrigate(group, at, T){
  if (!T.surf || !at.tanks) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(57);
  const wall = M(pal.wall), wallD = M(pal.wallD), metal = M(pal.metal), metalD = M(pal.metalD), red = M(pal.redPaint), dark = M(pal.recess), linen = M(pal.linen);
  const lamp = G(pal.lamp), screen = G(pal.screen), bacta = G(pal.bacta), pale = G(pal.pale), work = G(pal.work);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const cross = (S, x, y, z, k, m = red) => { S(new THREE.PlaneGeometry(k, k * 0.32).translate(x, y, z), m, flat); S(new THREE.PlaneGeometry(k * 0.32, k).translate(x, y, z + 0.002), m, flat); };
  /* a run of ward wall in its own frame: tall panels, a red band, a rail of light at the foot */
  const ward = (S, len, h, z, step = 4) => { const n = Math.max(1, Math.round(len / step)), w = len / n;
    for (let i = 0; i < n; i++){ const t = -len / 2 + (i + 0.5) * w; S(roundBlock(w / 2 - 0.16, h * 0.42, 0.05, { r: 0.04, batter: 0, lip: 0.02, seg: 1 }).translate(t, h * 0.76, z), wall, flat); S(roundBlock(w / 2 - 0.16, h * 0.34, 0.05, { r: 0.04, batter: 0, lip: 0.02, seg: 1 }).translate(t, h * 0.26, z), wall, flat); S(roundBlock(0.09, h - 0.2, 0.1, { r: 0.04, batter: 0, lip: 0.02, seg: 1 }).translate(t - w / 2 + 0.09, h / 2, z), wallD, flat); }
    S(B(len, h * 0.075, 0.08, 0, h * 0.49, z), red, flat); S(B(len, 0.3, 0.12, 0, 0.15, z), metalD, flat); S(B(len, 0.06, 0.1, 0, 0.38, z + 0.02), work, flat); };

  // ---- the BULKHEAD and its arch ----
  for (const l of at.bulk){ const [m, band, ...lamps] = l, p = size(m), S = K.sheaf(), q = K.sheaf(); K.host = m; drop([band]); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.2, batter: 0, lip: 0.05, seg: 2 }), wallD);
    ward(S, p.width - 0.4, p.height, p.depth / 2); ward(q, p.width - 0.4, p.height, p.depth / 2); cross(S, 0, 2.95, p.depth / 2 + 0.08, 0.9); cross(q, 0, 2.95, p.depth / 2 + 0.08, 0.9); S.done(m.position.x, 0, m.position.z); q.done(m.position.x, 0, m.position.z, { ry: PI });
    for (const b of lamps) K.pool(b.position.x, b.position.z - 2, 3.4, pal.lamp, 0.26); }
  if (at.frame.length > 2){ const [a, b, l] = at.frame, z = a.position.z, x = Math.abs(a.position.x), S = K.sheaf(); K.host = null; drop([l]); for (const m of [a, b]) redraw(m, turned([[0.7, -2.3], [0.7, -1.8], [0.5, -1.5], [0.5, 1.5], [0.7, 1.9], [0.7, 2.3], [0, 2.3]], 12), metalD);
    const P = [[-x, 4.4], [-x * 0.94, 5.5], [-x * 0.7, 6.3], [0, 6.6], [x * 0.7, 6.3], [x * 0.94, 5.5], [x, 4.4]], arc = (r, dy, dz) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([u, y]) => new THREE.Vector3(u, y + dy, dz))), 28, r, 7);
    S(arc(0.45, 0, 0), wall, high); for (const s of [-1, 1]){ S(arc(0.08, -0.42, s * 0.24), lamp, both); } S.done(0, 0, z); K.pool(0, z, 6, pal.work, 0.22); }

  // ---- the SHUTTLE: a rounded hull, a wrapped canopy, folded wings with lit tips ----
  if (at.shuttle.length){ const [hull, roof, w1, w2, ramp, scr] = at.shuttle, p = size(hull), x = hull.position.x, z = hull.position.z, hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(); K.host = hull; drop([scr]);
    redraw(hull, roundBlock(hx, p.height, hz, { r: 0.9, batter: 0.2, lip: 0.05, seg: 3 }), metal); redraw(roof, roundBlock(hx - 0.1, 0.4, hz - 0.1, { r: 0.9, batter: 0.1, lip: 0.06, seg: 3 }), wall);
    for (const w of [w1, w2]){ const q = size(w); redraw(w, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.12, batter: 0.02, lip: 0.02, seg: 1 }), wall); K.put(B(0.5, 0.03, q.depth - 0.4, 0, q.height / 2 + 0.01, 0), red, w.position.x, w.position.y, w.position.z, { ...both, rz: w.rotation.z }); }
    for (const s of [-1, 1]){ S(B(hx * 1.5, 0.45, 0.06, 0.3, 2.15, s * (hz - 0.05)), dark, flat); for (let i = 0; i < 4; i++) S(B(1.1, 0.3, 0.08, -1.7 + i * 1.35, 2.15, s * (hz - 0.04)), screen, flat); S(B(hx * 2 - 1, 0.26, 0.06, 0, 1.3, s * (hz + 0.01)), red, flat); for (const u of [-2.6, 2.6]) S(new THREE.CylinderGeometry(0.42, 0.55, 0.5, 12).rotateX(PI / 2).translate(u, 0.6, s * (hz - 0.1)), metalD, flat); }
    S(B(0.08, 2.1, 1.9, hx - 0.02, 1.1, -1.5), dark, flat); S(B(0.1, 0.12, 2.1, hx, 2.25, -1.5), work, flat); for (const s of [-1, 1]) S(B(0.1, 2.1, 0.1, hx, 1.1, -1.5 + s * 1), work, flat); S.done(x, 0, z);
    redraw(ramp, roundBlock(0.9, 0.5, 1.0, { r: 0.12, batter: 0.12, lip: 0.04, seg: 1 }), metalD); K.pool(x + hx + 2.4, z - 1.5, 4, pal.work, 0.34); K.host = null; }
  if (at.lift){ const m = at.lift, p = size(m), S = K.sheaf(), y = p.height, q = p.width / 2; K.host = m; redraw(m, roundBlock(q, y, p.depth / 2, { r: 0.2, batter: 0.03, lip: 0.05, seg: 1 }), metalD); for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) S(new THREE.PlaneGeometry(0.42, 0.26).rotateX(-PI / 2).translate(-q + 0.6 + i * 0.72, y + 0.012, q - 0.28).rotateY(k * PI / 2), i % 2 ? red : linen, flat); S(new THREE.RingGeometry(1.1, 1.25, 24).rotateX(-PI / 2).translate(0, y + 0.012, 0), red, flat); S.done(m.position.x, 0, m.position.z); }

  // ---- the BACTA TANKS: four still lit to the brim, the rest drained to a third ----
  for (const { full, parts } of at.tanks){ const [glass, liquid, base, top] = parts, x = glass.position.x, z = glass.position.z, S = K.sheaf(), H = full ? 2.9 : 1.1; K.host = glass; drop([liquid]);
    redraw(glass, new THREE.CylinderGeometry(0.95, 0.95, H, 18).translate(0, 0.3 + H / 2 - glass.position.y, 0), bacta); if (!full) S(new THREE.CylinderGeometry(0.9, 0.9, 3.2 - H, 18).translate(0, H + (3.4 - H) / 2, 0), dark, flat); S(new THREE.TorusGeometry(0.95, 0.045, 5, 24).rotateX(PI / 2).translate(0, H + 0.3, 0), pale, flat);
    redraw(base, turned([[1.15, -0.2], [1.15, 0], [1.02, 0.2], [0, 0.2]], 18), wall); redraw(top, turned([[0, -0.22], [1.0, -0.22], [1.15, -0.05], [1.1, 0.2], [0.6, 0.42], [0.35, 0.9], [0, 0.9]], 18), wall);
    for (let k = 0; k < 3; k++) S(B(0.12, 2.9, 0.12, 0, 1.8, 0.96).rotateY(k / 3 * PI * 2 + 0.4), wallD, flat); if (full) for (let k = 0; k < 14; k++) S(new THREE.CircleGeometry(0.03 + R() * 0.05, 7).translate(0, 0.7 + R() * 2.3, 0.97).rotateY(R() * 6.28), pale, flat);
    S(B(0.5, 0.3, 0.1, 0, 3.4, 1.12).rotateY(x > 0 ? -PI / 2 : PI / 2), full ? work : lamp, flat); S.done(x, 0, z); if (full) K.pool(x, z, 3.6, pal.bacta, 0.36); else K.pool(x, z, 2.4, pal.lamp, 0.16); }
  // ---- COTS: a mattress, a pillow, a folded red blanket ----
  for (const m of at.cots){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.16, batter: 0.1, lip: 0.05, seg: 2 }), wallD); S(roundBlock(hx - 0.08, 0.12, hz - 0.1, { r: 0.14, batter: 0.02, lip: 0.05, seg: 2 }).translate(0, h, 0), linen, flat); S(roundBlock(hx - 0.3, 0.14, 0.26, { r: 0.1, batter: 0.04, lip: 0.05, seg: 2 }).translate(0, h + 0.1, hz - 0.45), wall, flat); S(roundBlock(hx - 0.05, 0.08, 0.6, { r: 0.08, batter: 0.02, lip: 0.02, seg: 1 }).translate(0, h + 0.06, -hz * 0.4), red, flat); S(B(p.width + 0.02, 0.08, p.depth + 0.02, 0, 0.36, 0), work, flat); S.done(m.position.x, 0, m.position.z); }

  // ---- the RECORDS CORE ----
  if (at.core.length){ const c = at.core[0], x = c.position.x, z = c.position.z, S = K.sheaf(), rows = K.sheaf(); K.host = c;
    for (const y of [0.3, 3.2, 5.6]) S(turned([[1.0, 0], [1.4, 0.12], [1.4, 0.4], [1.0, 0.55]], 16).translate(0, y, 0), metal, y > 3 ? high : {}); for (let k = 0; k < 8; k++) for (let y = 1.1; y < 3; y += 0.32) S(new THREE.PlaneGeometry(0.42, 0.2).translate(0, y, 1.03).rotateY(k * PI / 4), R() < 0.6 ? screen : R() < 0.5 ? pale : dark, flat); S.done(x, 0, z);
    for (let y = 11; y < 25; y += 5) rows(new THREE.TorusGeometry(1.9, 0.12, 5, 26).rotateX(PI / 2).translate(0, y, 0), metal, high); rows.done(x, 0, z); K.pool(x, z, 6.5, pal.screen, 0.3); }
  for (const m of at.desks){ const p = size(m), S = K.sheaf(), h = p.height; K.host = m; redraw(m, roundBlock(p.width / 2, h, p.depth / 2, { r: 0.14, batter: 0.08, lip: 0.06, seg: 1 }), wall); S(B(p.width + 0.02, 0.12, p.depth + 0.02, 0, h * 0.68, 0), red, flat); S(B(p.width + 0.02, 0.2, p.depth + 0.02, 0, 0.1, 0), metalD, flat); S.done(m.position.x, 0, m.position.z); }
  for (const { s, parts: [m] } of at.breakers){ const p = size(m), S = K.sheaf(), F = g => g.rotateY(-s * PI / 2).translate(-s * (p.width / 2 + 0.03), 0, 0); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.12, batter: 0.04, lip: 0.05, seg: 1 }), metalD); for (let k = 0; k < 5; k++) S(F(B(0.3, 0.45, 0.08, -1 + k * 0.5, 1.2, 0)), k % 2 ? red : linen, flat); S(F(B(2.4, 0.12, 0.06, 0, 0.75, 0)), red, flat); S.done(m.position.x, 0, m.position.z); K.pool(m.position.x - s * 2, m.position.z, 3.4, pal.lamp, 0.34); }

  // ---- the GALLERY, the side walls, the great doors, the frames overhead ----
  if (at.gallery.length){ const m = at.gallery[0], [w, h, d] = K.span(m), S = K.sheaf(), n = Math.round(w / 2.4); K.host = null; redraw(m, roundBlock(size(m).width / 2, h, d / 2, { r: 0.14, batter: 0.03, lip: 0.05, seg: 1 }), wall); for (let i = 0; i < n; i++) S(B(w / n - 0.3, 0.55, 0.06, -w / 2 + (i + 0.5) * w / n, 0.6, -d / 2 - 0.02), i % 2 ? wallD : metal, flat); S(B(w, 0.07, 0.08, 0, 1.0, -d / 2 - 0.03), work, flat); S.done(m.position.x, 0, m.position.z); }
  for (const { side, parts: [m, ...rest] } of at.side){ const [w, h, d] = K.span(m), len = side ? d : w, S = K.sheaf(), z = 0.52; K.host = null; m.userData.noDetail = true; drop(side ? [] : rest); ward(S, len - 0.4, h, z, 5); S(new THREE.CylinderGeometry(0.6, 0.6, len, 10).rotateZ(PI / 2).translate(0, h, 0), wallD);
    if (side) for (let u = -len / 2 + 7.5; u < len / 2 - 5; u += 15){ S(new THREE.CircleGeometry(1.15, 24).translate(u, 5.9, z + 0.07), dark, flat); S(new THREE.TorusGeometry(1.2, 0.17, 6, 26).translate(u, 5.9, z + 0.05), metal, flat); for (let k = 0; k < 9; k++) S(new THREE.CircleGeometry(0.03 + R() * 0.03, 5).translate(u + (R() - 0.5) * 1.5, 5.9 + (R() - 0.5) * 1.5, z + 0.08), pale, flat); }
    else { for (const s of [-1, 1]) S(roundBlock(1.95, 6, 0.1, { r: 0.08, batter: 0, lip: 0.05, seg: 1 }).translate(s * 2, 3, z + 0.08), red, flat); S(B(9, 0.5, 0.4, 0, 6.2, z), metalD, flat); for (const s of [-1, 1]) S(B(0.5, 6.2, 0.4, s * 4.3, 3.1, z), metalD, flat); cross(S, 0, 3.5, z + 0.24, 2.4, linen); S(B(8, 0.1, 0.1, 0, 5.85, z + 0.2), lamp, flat); K.pool(0, m.position.z - 3.5, 7, pal.lamp, 0.26); }
    S.done(m.position.x, 0, m.position.z, { ry: side ? -side * PI / 2 : PI }); }
  if (at.ribs.length){ const S = K.sheaf(), W = Math.max(...at.side.filter(s => s.side).map(s => Math.abs(s.parts[0].position.x))) - 0.2;
    for (const m of at.ribs){ const z = m.position.z, P = k => [[-W, 7.4], [-W * 0.93, 10], [-W * 0.72, 12], [-W * 0.35, 13.2], [0, 13.6], [W * 0.35, 13.2], [W * 0.72, 12], [W * 0.93, 10], [W, 7.4]].map(([u, y]) => new THREE.Vector3(u * (1 - k * 0.012), y - k * 0.5, z)); S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P(0)), 32, 0.5, 5), wallD, high); S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P(1)), 32, 0.07, 4), lamp, both); }
    for (const u of [-0.72, 0, 0.72]) S(B(0.5, 0.5, Math.abs(at.ribs.at(-1).position.z - at.ribs[0].position.z), W * u, u ? 12 : 13.6, (at.ribs.at(-1).position.z + at.ribs[0].position.z) / 2), metalD, high);
    drop(at.ribs); S.done(); }
}
