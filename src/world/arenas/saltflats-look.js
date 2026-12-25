// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SALT FLATS' LOOK (world/remodel.js runs it over the finished layout of world/arenas/saltflats.js): the freighter's hull
   as plate on ribs, torn open where it broke, its engine and its bells, salt banked against all of it. By night the torn
   edges still glow and the fires light the ground; by day it is rusted through, with a child's chalk on one of its plates. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { hullPlate, roundBlock, turned, rng } from '../shapes.js';
import { plan } from './ship-kit.js';
import { FLATS_SPOTS } from './saltflats.js';
import { HEIGHTS } from '../../data/rook.js';

const PI = Math.PI, B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/* a ragged strip of torn plate: `n` teeth along x from x0 to x1, standing up from y = 0 (rotate it into place) */
function teeth(x0, x1, h, n, R, t = 0.12){
  const s = new THREE.Shape(); s.moveTo(x0, 0);
  for (let i = 0; i < n; i++){ const a = x0 + (x1 - x0) * i / n, w = (x1 - x0) / n; s.lineTo(a + w * (0.2 + R() * 0.5), h * (0.35 + R() * 0.65)); s.lineTo(a + w * 0.96, h * R() * 0.25); }
  s.lineTo(x1, 0); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
}

export function remodelSaltFlats(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(57), night = at.night;
  const hull = M(pal.hull), hullD = M(pal.hullD), rust = M(pal.rust), band = M(pal.band), salt = M(pal.salt), gold = M(pal.stripe), dark = M(pal.recess), inside = M(pal.inside), hot = G(pal.hot);
  const flat = { flat: true }, edge = night ? hot : rust;

  // ---- the standing PLATES and the low scrap: torn hull, ribs bare behind, the freighter's band across the tall ones ----
  (at.field || []).forEach((w, i) => {
    const b = w.body, p = size(b); if (!p || p.width == null) return;
    const x = b.position.x, z = b.position.z, hl = (w.ax ? p.width : p.depth) / 2, t = (w.ax ? p.depth : p.width) / 2, h = p.height, turn = (w.ax ? 0 : PI / 2) + (i % 2 ? PI : 0), mine = !night && Math.hypot(x - FLATS_SPOTS.notches[0], z - FLATS_SPOTS.notches[1]) < 2;
    const g = hullPlate(hl, h + 0.1, t, i * 23 + 5), ry = mine ? 0 : turn; K.host = b;
    drop(w.parts.slice(1));
    redraw(b, g.shell.translate(0, -h / 2, 0), i % 4 === 3 ? hullD : i % 3 === 2 ? rust : hull); b.rotation.y = ry;
    put(g.frame, i % 3 ? hullD : rust, x, 0, z, { ry });
    if (h > 3){ put(B(hl * 1.3, 0.55, 0.05), band, x + Math.sin(ry) * (t + 0.01), h * 0.62, z + Math.cos(ry) * (t + 0.01), { ry, ...flat });
      if (night) put(teeth(-hl * 0.9, hl * 0.9, 0.5, 7, R, 0.08), hot, x, h * 0.86, z, { ry, ...flat }); }
    put(new THREE.SphereGeometry(1, 12, 4, 0, PI * 2, 0, PI / 2), salt, x + (w.ax ? (R() - 0.5) * hl * 0.5 : -t), -0.02, z + (w.ax ? -t : (R() - 0.5) * hl * 0.5), { s: w.ax ? [hl * 0.9, 0.36, 1.1] : [1.1, 0.36, hl * 0.9], ...flat });
    if (mine) chalk(x, z + t + 0.03);
  });

  // HIS HEIGHTS, cut into the plate a line a year, and two figures in chalk: one tall, one small, both with the same face
  function chalk(x, z){
    const c = G(pal.chalk), S = K.sheaf(), q = (w, h, px, py, rz = 0) => S(B(w, h, 0.02).rotateZ(rz).translate(px, py, 0), c, flat);
    // (four of them: the fifth he has cut today, game/finding.js)
    HEIGHTS.slice(0, 4).forEach((y, i) => { q(0.5 + (i % 2) * 0.12, 0.035, 0.9, y, (R() - 0.5) * 0.06); for (let k = 0; k <= i; k++) q(0.03, 0.09, 1.28 + k * 0.07, y); });
    const man = (px, k) => { S(new THREE.RingGeometry(0.17 * k, 0.2 * k, 14).translate(px, 1.62 * k, 0), c, flat); q(0.24 * k, 0.05 * k, px, 1.64 * k); q(0.05 * k, 0.18 * k, px, 1.55 * k); q(0.035, 0.72 * k, px, 1.06 * k); q(0.6 * k, 0.035, px, 1.2 * k, 0.2); q(0.035, 0.56 * k, px - 0.12 * k, 0.45 * k, -0.24); q(0.035, 0.56 * k, px + 0.12 * k, 0.45 * k, 0.24); };
    man(-0.9, 1.0); man(-0.25, 0.62);
    S.done(x, 0, z);
  }

  // ---- the HOLD: plate outside, ribs within, both ends of the break torn ----
  const skin = (b, out) => {   // one long wall: seams and bolted plate on its outer face, ribs and stringers on the inner
    const { width: w, height: h, depth: d } = size(b), x = b.position.x, z = b.position.z, S = K.sheaf(); K.host = b;
    b.material = hull; Object.assign(b.userData, { dressed: true, noDetail: true });
    for (let t = -w / 2 + 1.1; t < w / 2 - 0.4; t += 2.2) S(B(0.24, h - 0.1, 0.34, t, h / 2, -out * (d / 2 + 0.1)), hullD, flat);
    for (const y of [1.4, 3.0, 4.6]) S(B(w - 0.1, 0.14, 0.12, 0, y, -out * (d / 2 + 0.05)), hullD, flat);
    for (let t = -w / 2 + 0.2; t < w / 2 - 1; t += 1.9 + R() * 0.5) S(B(1.5 + R() * 0.3, 1.2 + R() * 1.4, 0.1, t + 0.9, 1.0 + R() * 3.2, out * (d / 2 + 0.03)), R() < 0.3 ? rust : R() < 0.5 ? hullD : hull, flat);
    S(B(w - 0.06, 0.7, 0.06, 0, 4.4, out * (d / 2 + 0.1)), band, flat); S(B(w - 0.06, 0.1, 0.07, 0, 3.98, out * (d / 2 + 0.1)), gold, flat);
    S.done(x, 0, z);
    put(new THREE.SphereGeometry(1, 14, 4, 0, PI * 2, 0, PI / 2), salt, x, -0.02, z + out * 0.6, { s: [w / 2, 0.42, 1.2], ...flat });
  };
  if (at.walls.length >= 4){ const [n, s1, s2, bulk] = at.walls; skin(n, -1); skin(s1, 1); skin(s2, 1);
    K.host = bulk; bulk.material = hullD; Object.assign(bulk.userData, { dressed: true, noDetail: true });
    const S = K.sheaf(); for (const z of [-3.4, -1.8, 1.8, 3.4]) S(B(0.16, 5.4, 0.3, -0.46, 2.75, z), inside, flat); for (const y of [3.0, 4.6]) S(B(0.12, 0.16, 9.6, -0.46, y, 0), inside, flat);
    // (the alarm lamp by the door, on its plate, behind its guard)
    S(B(0.1, 0.7, 0.7, -0.44, 3.72, 2.6), hullD, flat); S(new THREE.CylinderGeometry(0.2, 0.23, 0.12, 18).rotateZ(PI / 2).translate(-0.53, 3.72, 2.6), night ? hot : dark, flat);
    for (const [h, w] of [[0.62, 0.05], [0.05, 0.62]]) S(B(0.05, h, w, -0.63, 3.72, 2.6), inside, flat);
    S.done(bulk.position.x, 0, bulk.position.z);
    // the torn mouths: the break itself, and the tear in the south wall
    K.host = n; for (const z of [-31.7, -22.3]) put(teeth(0, 5.6, 0.8, 7, R).rotateZ(PI / 2), hullD, 4.0, 0, z, flat);
    K.host = s1; put(teeth(0, 5.6, 0.7, 6, R).rotateZ(-PI / 2).translate(0, 5.6, 0), edge, 8.8, 0, -22.3, flat); K.host = s2; put(teeth(0, 5.6, 0.7, 6, R).rotateZ(PI / 2), edge, 12.4, 0, -22.3, flat); }
  // the frames overhead, one every couple of metres, bare at the break
  K.host = null;
  { const S = K.sheaf(), arch = (x, m) => { S(B(0.26, 0.4, 9.2, x, 5.36, -27), m, { flat: true, high: true }); };
    for (const x of [6, 8.6, 13.8, 16, 18.2, 20.4, 22.6]) arch(x, hullD);
    for (const [x, a] of [[2.6, 0.16], [0.6, -0.24], [-2.4, 0.2]]){ S(new THREE.TorusGeometry(4.9, 0.17, 5, 16, PI * (0.62 + a)).scale(1, 1.08, 1).rotateY(PI / 2).translate(x, 0.6, -27), hullD, { high: true }); }   // ribs of the missing middle, still standing over the gap
    for (const [x, z, l, y] of [[7, -28.4, 4.4, 4.9], [15, -25.4, 6, 4.8], [19, -28.8, 5, 5.0]]) S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-l / 2, 0.2, 0], [-l / 5, -0.7, 0.3], [l / 4, -0.4, -0.2], [l / 2, 0.2, 0]].map(q => new THREE.Vector3(...q))), 12, 0.05, 4).translate(x, y, z), dark, { flat: true, high: true });   // cable hanging
    S.done(); }
  for (const m of at.roof){ const { width: w, depth: d } = size(m); K.host = m; m.material = hull; Object.assign(m.userData, { dressed: true, noDetail: true }); const S = K.sheaf(); for (let t = -w / 2 + 1; t < w / 2; t += 2.2) S(B(0.12, 0.1, d - 0.1, t, 0.22, 0), hullD, flat); S.done(m.position.x, m.position.y, m.position.z); }
  K.host = at.roof[0] || null;
  for (const [x, z, ry, l] of [[9, -27.7, PI / 2, 2.2], [13.5, -27.7, -PI / 2, 2.2], [11.2, -30.1, 0, 2.2], [11.2, -25.4, PI, 2.2]]) put(teeth(-l, l, 0.6, 7, R).rotateX(-PI / 2 - 0.5), edge, x, 5.7, z, { ry: ry + PI, ...flat, high: true });

  // ---- the LOCKER: hollow, dark inside, its door is live (saltflats.js) ----
  if (at.locker){ const b = at.locker, { width: w, height: h, depth: d } = size(b); K.host = b; const g = [B(0.1, h, d, w / 2 - 0.05), B(w, h, 0.1, 0, 0, d / 2 - 0.05), B(w, h, 0.1, 0, 0, -d / 2 + 0.05), B(w, 0.1, d, 0, h / 2 - 0.05)];
    const S = K.sheaf(); for (const q of g) S(q.translate(b.position.x, b.position.y, b.position.z), hullD); S(B(0.02, h - 0.2, d - 0.2, b.position.x + w / 2 - 0.12, h / 2, b.position.z), dark, flat); S.done(); drop([b]); }

  // ---- the FRONT HALF: a rounded hull under its spine, the cockpit's nose in the salt ----
  const [body, neck, nose, spine] = at.hulk;
  if (body){
    const { width: w, height: h, depth: d } = size(body), x = body.position.x, z = body.position.z; K.host = body;
    redraw(body, roundBlock(w / 2, h, d / 2, { r: 1.0, batter: 0.16, lip: 0.35, seg: 4 }), hull);
    const S = K.sheaf();
    for (const s of [-1, 1]){ const o = s * (d / 2 - 0.02);
      S(B(w - 1.6, 0.7, 0.1, 0, 3.0, o), band, flat); S(B(w - 1.6, 0.1, 0.12, 0, 2.58, o), gold, flat);
      for (let t = -w / 2 + 1.4; t < w / 2 - 1; t += 2.4){ S(B(0.18, h - 0.7, 0.14, t, h / 2 - 0.1, o), hullD, flat); if (R() < 0.6) S(B(1.3, 0.9 + R() * 0.7, 0.1, t + 1.1, 0.9 + R() * 0.8, o), R() < 0.4 ? rust : hullD, flat); }
      for (let t = -w / 2 + 2.6; t < w / 2 - 1.4; t += 1.2) S(new THREE.CircleGeometry(0.2, 10).rotateY(s > 0 ? 0 : PI).translate(t, 3.78, o + s * 0.02), dark, flat); }
    S.done(x, 0, z);
    // the broken end: decks and ribs open to the gap
    const E = K.sheaf(), ex = x + w / 2; for (const y of [0.35, 2.2, 4.0]) E(B(0.7, 0.16, d - 0.7, 0.1, y, 0), hullD, flat); for (const zz of [-3.6, -1.2, 1.2, 3.6]) E(B(0.5, h - 0.4, 0.16, 0.1, h / 2, zz), rust, flat); E(teeth(-d / 2 + 0.3, d / 2 - 0.3, 0.9, 9, R).rotateX(-0.1).rotateY(PI / 2).translate(0.1, h - 0.5, 0), edge, flat); E.done(ex, 0, z);
    put(B(0.06, h - 0.9, d - 1.2), dark, ex + 0.03, h / 2, z, flat);
  }
  if (neck){ const p = size(neck); K.host = neck; redraw(neck, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.9, batter: 0.2, lip: 0.4, seg: 4 }), hullD); }
  if (nose){ K.host = neck; const x = nose.position.x, z = nose.position.z; redraw(nose, turned([[0, 3.2], [0.8, 3.0], [1.7, 2.2], [2.4, 0.9], [2.7, -0.6], [2.6, -1.6]], 18).rotateZ(PI / 2 + 0.12), hull); nose.position.set(x + 0.9, 1.5, z);
    const S = K.sheaf(); for (const s of [-1, 0, 1]) S(B(0.1, 0.8, 0.95, 0, 0, s * 1.05).rotateZ(-0.7), dark, flat); S.done(x - 0.72, 2.62, z); }
  if (spine){ const p = size(spine); K.host = spine; redraw(spine, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.7, batter: 0.14, lip: 0.3, seg: 3 }), hullD); put(turned([[1.2, 0], [1.25, 0.3], [0.9, 0.55], [0, 0.6]], 14), rust, spine.position.x + 2, p.height - 0.02, spine.position.z); }

  // ---- the STERN: the engine room and its two bells ----
  if (at.stern){ const p = size(at.stern), x = at.stern.position.x, z = at.stern.position.z; K.host = at.stern;
    redraw(at.stern, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.8, batter: 0.1, lip: 0.3, seg: 3 }), hull);
    const S = K.sheaf(); for (const s of [-1, 1]){ S(turned([[0.7, 0], [0.9, 0.3], [1.35, 1.2], [1.7, 1.9], [1.62, 1.95], [1.1, 0.9], [0, 0.5]], 18).rotateZ(-PI / 2).translate(p.width / 2 - 0.1, 2.1, s * 2.05), hullD); S(new THREE.CircleGeometry(1.0, 14).rotateY(PI / 2).translate(p.width / 2 + 0.7, 2.1, s * 2.05), night ? hot : dark, flat);
      S(B(p.width - 0.8, 0.5, 0.1, 0, 3.4, s * p.depth / 2), band, flat); for (let k = 0; k < 4; k++) S(B(0.3, 0.9, 0.12, -1.6 + k * 1.0, 1.5, s * p.depth / 2), rust, flat); }
    S.done(x, 0, z); }

  // ---- the torn-off ENGINE: a nacelle on its side ----
  if (at.engine){ const b = at.engine, p = size(b), x = b.position.x, z = b.position.z, r = p.height / 2, l = p.depth; K.host = b;
    redraw(b, turned([[0, -l / 2 + 0.5], [r * 0.72, -l / 2 + 0.4], [r * 0.86, -l / 2], [r, -l / 2 + 0.5], [r * 1.02, -l * 0.1], [r, l * 0.2], [r * 0.86, l * 0.38], [r * 0.7, l / 2], [r * 0.5, l / 2 - 0.3], [0, l / 2 - 0.6]], 22).rotateX(PI / 2), hull);
    const S = K.sheaf(); for (const [q, w, m] of [[-l * 0.28, 0.5, band], [-l * 0.18, 0.12, gold], [l * 0.12, 0.16, hullD], [l * 0.3, 0.16, hullD]]) S(new THREE.CylinderGeometry(r * 1.05, r * 1.05, w, 22, 1, true).rotateX(PI / 2).translate(0, r, q), m, flat);
    for (let k = 0; k < 9; k++) S(B(0.3, 0.06, r * 0.78, 0, 0, r * 0.4).rotateX(-PI / 2).rotateZ(k / 9 * PI * 2).translate(0, r, -l / 2 + 0.42), hullD, flat);
    S(B(0.5, 1.6, 2.2, r * 0.72, r * 1.75, 0.6).rotateZ(-0.2), rust); S(new THREE.CircleGeometry(r * 0.44, 14).translate(0, r, l / 2 - 0.2), night ? hot : dark, flat); S.done(x, 0, z);
    put(new THREE.SphereGeometry(1, 12, 4, 0, PI * 2, 0, PI / 2), salt, x - 1.6, -0.02, z, { s: [1.3, 0.6, l * 0.5], ...flat }); }

  // ---- the WING: swept, ribbed, torn at the root ----
  if (at.wing){ const p = size(at.wing), x = at.wing.position.x, z = at.wing.position.z, hx = p.width / 2, hz = p.depth / 2; K.host = at.wing;
    redraw(at.wing, plan([[-hx, -hz], [-hx, hz * 0.7], [-hx * 0.3, hz], [hx, hz * 0.8], [hx, -hz * 0.2], [hx * 0.2, -hz]], 0.42, 0.1), hull);
    const S = K.sheaf(); for (let k = -3; k <= 3; k++) S(B(0.14, 0.12, p.depth * 0.72, k * 1.45, -0.26, 0), hullD, flat); S(B(p.width * 0.7, 0.06, 0.6, 0, 0.23, 0.6), band, flat); S(teeth(-hz, hz * 0.6, 0.8, 6, R, 0.3).rotateX(PI / 2).rotateY(-PI / 2).translate(-hx + 0.1, 0, 0), edge, flat); S.done(x, at.wing.position.y, z); }

  // ---- light on the ground: the fires by night; the shade under the wing and the hold's hole by day ----
  K.host = null;
  if (night){ for (const [x, , z, k] of [[-18.5, 0, 2.6, 7], [27, 0, -21, 6], [-10, 0, -20.6, 5], [2.8, 0, -29, 5], [-3.4, 0, -20.4, 4.4], [11.2, 0, -27.6, 4], [22, 0, 13, 4.4], [-4.6, 0, 20.4, 3], [16, 0, -11, 3.4]]) K.pool(x, z, k, pal.fire, 0.34); }
  else K.shafts([[11.2, 5.7, -27.6, 3.4]], pal.shaft, 0.09);
}
