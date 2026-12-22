// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WARSHIP'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/destroyer.js): pale plated walls cut
   with tall bars of light, fighters racked on their cradles, the planet past the hangar's shield, the reactor lit through its deck. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, lattice, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelDestroyer(group, at, T){
  if (!T.surf || !at.racks) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(71);
  const wall = M(pal.wall), wallD = M(pal.wallD), metal = M(pal.metal), metalD = M(pal.metalD), dark = M(pal.recess), stripe = M(pal.stripe), red = M(pal.paint);
  const lamp = G(pal.lamp), screen = G(pal.screen), core = G(pal.core), warn = G(pal.warn), seal = G(pal.seal), pale = M(pal.lamp);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  /* a run of plated bulkhead in its own frame, facing +z: tall panels, a dark waist full of little lit slots, a bar of light between bays */
  const plate = (S, len, h, z, bay, light) => { const n = Math.max(1, Math.round(len / bay)), w = len / n;
    for (let i = 0; i < n; i++){ const t = -len / 2 + (i + 0.5) * w;
      S(roundBlock(w / 2 - 0.3, h * 0.52, 0.06, { r: 0.05, batter: 0, lip: 0.03, seg: 1 }).translate(t, h * 0.7, z), wall, flat); S(roundBlock(w / 2 - 0.3, h * 0.26, 0.06, { r: 0.05, batter: 0, lip: 0.03, seg: 1 }).translate(t, h * 0.2, z), wall, flat);
      for (let k = 0; k < 3; k++) S(B(0.3 + R() * 0.8, 0.09, 0.04, t + (R() - 0.5) * (w - 2), h * (0.355 + k * 0.028), z + 0.03), R() < 0.4 ? (light === lamp ? screen : stripe) : metalD, flat);
      S(roundBlock(0.16, h * 0.62, 0.05, { r: 0.05, batter: 0, lip: 0.02, seg: 1 }).translate(t - w / 2, h * 0.62, z + 0.02), light, flat); S(B(0.62, h, 0.14, t - w / 2, h / 2, z - 0.05), wallD, flat); }
    S(B(len, 0.34, 0.16, 0, 0.17, z), metalD, flat); };

  // ---- the HANGAR'S MOUTH: a plated frame, a lit edge, a faint shield, the landing lights ----
  { const [sheet, lip, j1, j2, ...lights] = at.mouth, [w, , ] = K.span(sheet), z = lip.position.z, x = Math.abs(j1.position.x), S = K.sheaf(); K.host = null; drop([sheet]); drop(lights);
    redraw(lip, roundBlock(size(lip).width / 2, 3, 1.1, { r: 0.4, batter: 0.02, lip: 0.08, seg: 2 }), wallD); for (const j of [j1, j2]) redraw(j, roundBlock(1.2, 16, 1.2, { r: 0.4, batter: 0.02, lip: 0.08, seg: 2 }), wallD);
    S(B(w, 0.18, 0.14, 0, 13.4, z + 1.1), core, both); for (const s of [-1, 1]) S(B(0.16, 13, 0.14, s * (x - 1.3), 6.8, z + 1.1), core, both);
    for (let i = 0; i < 16; i++) S(B(1.9, 0.9, 0.08, -30 + i * 4, 15, z + 1.14), i % 2 ? stripe : metalD, both);
    for (let i = -4; i <= 4; i++){ S(B(2.2, 0.1, 0.3, i * 7, 0.06, z + 1.6), core, flat); K.pool(i * 7, z + 2.4, 2.6, pal.core, 0.3); } S.done(0, 0, 0);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, 13.4), new THREE.MeshBasicMaterial({ color: pal.shield, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    g.position.set(0, 6.7, z + 0.2); Object.assign(g.userData, { noBake: true, noLens: true, passThrough: true, noOutline: true }); group.add(g); }

  // ---- the stolen SHUTTLE: a wedge of a hull, a wrapped canopy, a tall fin and folded wings ----
  { const [hull, roof, fin, w1, w2, ramp, scr] = at.shuttle, p = size(hull), x = hull.position.x, z = hull.position.z, hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(); K.host = hull; drop([scr]);
    redraw(hull, roundBlock(hx, p.height, hz, { r: 0.8, batter: 0.22, lip: 0.06, seg: 3 }), wall); redraw(roof, roundBlock(hx - 0.1, 0.5, hz + 0.1, { r: 0.8, batter: 0.16, lip: 0.08, seg: 3 }), wallD);
    { const s = new THREE.Shape(); s.moveTo(-2.4, 0); s.lineTo(2.2, 0); s.lineTo(1.2, 6.6); s.lineTo(-1.0, 7.4); s.closePath(); redraw(fin, new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false }).translate(0, -3.5, -0.18).rotateY(PI / 2), wall); }
    for (const w of [w1, w2]){ redraw(w, roundBlock(1.7, 0.28, 2.1, { r: 0.4, batter: 0.02, lip: 0.04, seg: 1 }), wall); K.put(B(0.5, 0.03, 3.4, 0, 0.16, 0), red, w.position.x, w.position.y, w.position.z, { ...both, rz: w.rotation.z }); }
    for (const s of [-1, 1]){ S(B(0.08, 0.6, hz * 1.5, s * (hx - 0.12), 2.45, 0), dark, flat); for (let i = 0; i < 4; i++) S(B(0.1, 0.36, 1.2, s * (hx - 0.1), 2.45, -2.4 + i * 1.6), screen, flat); S(B(0.06, 0.24, hz * 2 - 0.6, s * (hx + 0.01), 1.4, 0), red, flat); S(B(0.06, 0.2, hz * 2 - 0.4, s * (hx + 0.02), 0.3, 0), metalD, flat); }
    for (const s of [-1, 1]) S(new THREE.CylinderGeometry(0.6, 0.75, 0.5, 14).rotateX(PI / 2).translate(s * 1.6, 1.7, -hz), metalD, flat); for (const s of [-1, 1]) S(new THREE.CircleGeometry(0.5, 16).rotateY(PI).translate(s * 1.6, 1.7, -hz - 0.26), core, flat);
    S(B(4.6, 0.7, 0.08, 0, 2.5, hz - 0.06), dark, flat); for (const s of [-1, 0, 1]) S(B(1.3, 0.44, 0.1, s * 1.45, 2.5, hz - 0.04), screen, flat); S.done(x, 0, z);
    redraw(ramp, roundBlock(0.9, 0.5, 1.2, { r: 0.12, batter: 0.1, lip: 0.04, seg: 1 }), metalD); K.pool(x + hx + 2.4, z - 1, 4, pal.lamp, 0.3); }

  // ---- the FIGHTERS on their cradles: a ball between two six-sided wings ----
  for (const [post, ball, w1, w2] of at.racks){ const x = ball.position.x, z = ball.position.z, p = size(post), S = K.sheaf(); drop([w1, w2]);
    K.host = post; redraw(post, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.3, batter: 0.03, lip: 0.08, seg: 1 }), wallD); { const q = K.sheaf(); for (let i = 0; i < 4; i++) q(B(0.08, p.height - 1.4, 0.5, -p.width / 2 - 0.02, p.height / 2, -p.depth / 2 + 0.8 + i * (p.depth - 1.6) / 3), i % 2 ? metalD : pale, flat); q(B(0.1, 0.4, p.depth - 0.3, -p.width / 2 - 0.02, 0.6, 0), stripe, flat); q.done(post.position.x, 0, post.position.z); }
    K.host = ball; redraw(ball, turned([[1.5, -2.1], [1.5, -1.8], [0.9, -1.5], [0.7, -0.9], [1.1, -0.45], [1.42, 0.2], [1.5, 0.75], [1.3, 1.4], [0.8, 1.9], [0, 2.1]], 16), metal);
    S(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 8).rotateZ(PI / 2).translate(-1.42, 2.8, 0), dark, flat); S(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 8).rotateZ(PI / 2).translate(-1.44, 2.8, 0), screen, flat); for (let k = 0; k < 4; k++) S(new THREE.BoxGeometry(0.16, 1.4, 0.07).rotateX(k * PI / 4).translate(-1.45, 2.8, 0), dark, flat);
    for (const s of [-1, 1]){ S(new THREE.CylinderGeometry(0.3, 0.55, 1.1, 8).rotateX(s * PI / 2).translate(0, 2.8, s * 1.7), metal, flat); S(new THREE.CylinderGeometry(2.3, 2.3, 0.14, 6).rotateX(PI / 2).scale(0.8, 1, 1).translate(0, 2.9, s * 2.25), metalD); S(new THREE.TorusGeometry(2.25, 0.12, 4, 6).rotateZ(PI / 6).scale(0.8, 1, 1).translate(0, 2.9, s * 2.25), wall, flat);
      for (let k = 0; k < 3; k++) S(new THREE.BoxGeometry(0.12, 4.3, 0.2).rotateZ(k * PI / 3 + PI / 6).scale(0.8, 1, 1).translate(0, 2.9, s * 2.25), wall, flat); }
    S.done(x, 0, z); K.pool(x - 2.6, z, 3, pal.lamp, 0.24); }
  K.host = null;

  // ---- the CONTROL BOOTH ----
  { const [base, desk, ...scr] = at.booth, p = size(base), q = size(desk), S = K.sheaf(), D = K.sheaf(), hx = p.width / 2, hz = p.depth / 2; drop(scr); K.host = base; redraw(base, roundBlock(hx, p.height, hz, { r: 0.2, batter: 0.04, lip: 0.05, seg: 1 }), wallD);
    for (let i = 0; i < 14; i++) S(B(0.05, 0.18, p.depth / 14, hx + 0.01, p.height - 0.16, -hz + (i + 0.5) * p.depth / 14), i % 2 ? stripe : dark, flat); S.done(base.position.x, 0, base.position.z);
    K.host = desk; redraw(desk, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.12, batter: 0.1, lip: 0.05, seg: 1 }), metal); for (let i = 0; i < 4; i++){ D(new THREE.BoxGeometry(0.06, 0.6, 1.3).rotateZ(0.12).translate(q.width / 2 + 0.03, 2.0, -2.4 + i * 1.6), dark, flat); D(new THREE.BoxGeometry(0.08, 0.44, 1.12).rotateZ(0.12).translate(q.width / 2 + 0.04, 2.0, -2.4 + i * 1.6), screen, flat); }
    for (let i = 0; i < 12; i++) D(B(0.1, 0.1, 0.2, q.width / 2 + 0.02, 1.3, -2.8 + i * 0.5), i % 3 ? stripe : warn, flat); D.done(desk.position.x, 0, desk.position.z); K.host = null; K.pool(base.position.x + 2, base.position.z, 4, pal.screen, 0.3); }

  // ---- the BULKHEAD across the deck and its blast door ----
  for (const [m, band] of at.bulk){ const p = size(m); K.host = m; drop([band]); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.2, batter: 0, lip: 0.06, seg: 2 }), wallD);
    for (const ry of [0, PI]){ const S = K.sheaf(); plate(S, p.width - 0.6, p.height, p.depth / 2 + 0.03, 4.4, pale); S(B(p.width - 0.4, 0.2, 0.1, 0, p.height * 0.965, p.depth / 2 + 0.03), red, flat); S.done(m.position.x, 0, m.position.z, { ry }); } }
  { const [c1, l1, c2, l2, door, line] = at.gate, z = door.position.z, S = K.sheaf(); K.host = null; drop([line]);
    for (const c of [c1, c2]) redraw(c, turned([[0.75, -2.8], [0.75, -2.3], [0.55, -2.1], [0.55, 2.0], [0.75, 2.3], [0.75, 2.8], [0, 2.8]], 8), metalD); for (const l of [l1, l2]){ const p = size(l); redraw(l, roundBlock(p.width / 2, p.height, p.depth / 2 + 0.05, { r: 0.2, batter: 0, lip: 0.06, seg: 1 }), wallD); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) S(B(0.45, 0.26, 0.06, l.position.x - 1.6 + i * 0.53, 1.82, z + s * 0.68), i % 2 ? stripe : dark, both); }
    redraw(door, roundBlock(7.3, 1.3, 0.8, { r: 0.24, batter: 0, lip: 0.08, seg: 1 }), metalD);
    for (const s of [-1, 1]){ for (let i = 0; i < 18; i++) S(B(0.66, 0.34, 0.06, -5.9 + i * 0.694, 5.42, z + s * 0.82), i % 2 ? stripe : dark, both); S(B(3.2, 0.3, 0.08, 0, 6.0, z + s * 0.83), warn, both); } S.done(0, 0, 0); K.pool(0, z, 6, pal.warn, 0.2); }

  // ---- the REACTOR: a ribbed column burning through its slots, conduits run out to the housings ----
  { const [col, ...rings] = at.core, p = size(col), x = col.position.x, z = col.position.z, S = K.sheaf(), H = p.height, r0 = p.radiusBottom, r = y => r0 * (1 - 0.15 * y / H); drop(rings); K.host = col;
    redraw(col, turned([[r0, 0], [r0, 1.0], [r0 * 0.86, 1.4], [r0 * 0.84, 6.4], [r0 * 0.96, 6.9], [r0 * 0.96, 7.7], [r0 * 0.8, 8.2], [r0 * 0.78, 14], [r0 * 0.9, 14.5], [r0 * 0.9, 15.3], [r0 * 0.74, 15.8], [r0 * 0.7, H]], 24).translate(0, -H / 2, 0), metalD);
    for (let k = 0; k < 12; k++) for (const [y, h, q] of [[3.9, 4.2, 0.87], [11.1, 5, 0.81], [20, 7, 0.755]]) S(new THREE.BoxGeometry(0.34, h, 0.12).translate(0, y, r0 * q).rotateY(k * PI / 6), core, y > 5 ? both : flat);
    for (let k = 0; k < 6; k++) S(new THREE.BoxGeometry(0.5, 5.6, 0.5).translate(0, 3.6, r0 * 0.88).rotateY(k * PI / 3 + PI / 12), wallD, flat); for (const y of [7.3, 14.9]) S(new THREE.TorusGeometry(r(y) + 0.02, 0.16, 5, 32).rotateX(PI / 2).translate(0, y, 0), core, both); S.done(x, 0, z);
    K.host = null; K.pool(x, z, 8.5, pal.core, 0.4); }
  for (const [m, feed] of at.housings){ const p = size(m), hx = p.width / 2, h = p.height, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, h, hx, { r: 0.3, batter: 0.06, lip: 0.08, seg: 2 }), wall); S(B(p.width + 0.02, 0.24, p.width + 0.02, 0, h * 0.8, 0), wallD, flat); S(B(p.width + 0.04, 0.3, p.width + 0.04, 0, 0.15, 0), metalD, flat);
    for (let k = 0; k < 4; k++){ const T2 = g => g.rotateY(k * PI / 2); S(T2(B(1.2, 0.7, 0.05, 0, 1.0, hx - 0.03)), dark, flat); for (let i = 0; i < 3; i++) S(T2(B(1.0, 0.12, 0.07, 0, 0.8 + i * 0.2, hx - 0.02)), core, flat); } S(new THREE.CylinderGeometry(0.6, 0.75, 0.16, 12).translate(0, h + 0.06, 0), metalD, flat); S(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 12).translate(0, h + 0.08, 0), core, flat); S.done(m.position.x, 0, m.position.z);
    redraw(feed, roundBlock(0.34, 0.3, 2.25, { r: 0.12, batter: 0.06, lip: 0.04, seg: 1 }), metalD); K.put(B(0.2, 0.05, 4.3, 0, 0.16, 0), core, feed.position.x, feed.position.y, feed.position.z, { ...flat, ry: feed.rotation.y }); }

  // ---- the three COUPLINGS ----
  { const [m, ring] = at.seal, p = size(m), S = K.sheaf(), hx = p.width / 2, hz = p.depth / 2; K.host = m; redraw(m, roundBlock(hx, p.height, hz, { r: 0.24, batter: 0.05, lip: 0.08, seg: 1 }), metalD); ring.material = seal; for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.16, 2.6, 0.3).rotateX(s * 0.5).translate(hx - 0.02, 1.75, s * 1.0), wall, flat); S(new THREE.TorusGeometry(1.15, 0.1, 5, 20).rotateY(PI / 2).translate(hx + 0.02, 1.8, 0), wall, flat); S(new THREE.CircleGeometry(0.5, 6).rotateY(PI / 2).translate(hx + 0.03, 1.8, 0), seal, flat); S.done(m.position.x, 0, m.position.z); K.host = null; K.pool(m.position.x + 2, m.position.z, 3.4, pal.seal, 0.34); }
  { const [deck, s1, s2, rail, unit] = at.gantry, p = size(deck), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(); K.host = deck; redraw(deck, roundBlock(hx, h, hz, { r: 0.2, batter: 0.02, lip: 0.08, seg: 1 }), metal); for (const s of [s1, s2]){ const q = size(s); redraw(s, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.16, batter: 0.04, lip: 0.06, seg: 1 }), metalD); }
    for (let i = 0; i < 16; i++) S(B(p.width / 16, 0.22, 0.05, -hx + (i + 0.5) * p.width / 16, h - 0.2, -hz - 0.01), i % 2 ? stripe : dark, flat); for (let i = 0; i < 4; i++){ S(B(1.6, 1.4, 0.06, -3.1 + i * 2.07, 1.15, -hz - 0.01), wallD, flat); S(B(1.2, 0.1, 0.08, -3.1 + i * 2.07, 1.6, -hz - 0.02), pale, flat); } S.done(deck.position.x, 0, deck.position.z); K.host = null;
    const Q = K.sheaf(); for (let i = 0; i <= 5; i++) Q(B(0.09, 1.1, 0.09, -4.1 + i * 1.64, 0.55, 0), metalD, flat); Q.done(rail.position.x, h, rail.position.z); redraw(unit, roundBlock(0.7, 1.6, 0.3, { r: 0.1, batter: 0.06, lip: 0.05, seg: 1 }), wallD); const U = K.sheaf(); U(new THREE.TorusGeometry(0.42, 0.08, 5, 18).translate(0, 0.1, -0.32), core, flat); U(new THREE.CircleGeometry(0.24, 14).rotateY(PI).translate(0, 0.1, -0.33), core, flat); U.done(unit.position.x, unit.position.y, unit.position.z); K.pool(deck.position.x, deck.position.z - 3.4, 4, pal.core, 0.26); }
  { const [m, ...scr] = at.line, p = size(m), S = K.sheaf(), hx = p.width / 2, h = p.height; drop(scr); K.host = m; redraw(m, roundBlock(hx, h, p.depth / 2, { r: 0.14, batter: 0.06, lip: 0.05, seg: 1 }), wallD); for (let i = 0; i < 4; i++){ const u = -2.1 + i * 1.4; S(B(0.06, 0.62, 1.2, -hx - 0.01, 1.22, u), dark, flat); S(B(0.08, 0.46, 1.02, -hx - 0.02, 1.22, u), i === 2 ? warn : screen, flat); S(B(0.08, 0.1, 1.0, -hx - 0.02, 0.6, u), stripe, flat); } S.done(m.position.x, 0, m.position.z); K.host = null; K.pool(m.position.x - 2, m.position.z, 3.6, pal.screen, 0.3); }

  // ---- the ship's WALLS, the bridge lift, the frames overhead ----
  const run = (m, face, extra) => { const [w, h, d] = K.span(m), len = face === PI ? w : d, S = K.sheaf(); K.host = null; m.userData.noDetail = true; plate(S, len - 0.6, h, 0.55, 5.4, lamp); S(new THREE.CylinderGeometry(0.7, 0.7, len, 8).rotateZ(PI / 2).translate(0, h, 0), wallD); S(new THREE.CylinderGeometry(0.22, 0.22, len, 8).rotateZ(PI / 2).translate(0, h * 0.93, 0.8), metalD, flat); if (extra) extra(S); S.done(m.position.x, 0, m.position.z, { ry: face }); return len; };
  at.side.forEach(([m, ...lamps]) => { drop(lamps); const s = Math.sign(m.position.x), len = run(m, -s * PI / 2); for (let u = -len / 2 + 5.4; u < len / 2 - 3; u += 10.8) K.pool(m.position.x - s * 2.6, m.position.z + u, 4, pal.lamp, 0.2); });
  { const [m, door, line] = at.end; drop([line]); run(m, PI, S => { S(B(8.4, 8.2, 0.24, 0, 4.1, 0.6), metalD, flat); for (const s of [-1, 1]){ S(roundBlock(1.7, 6.6, 0.12, { r: 0.1, batter: 0, lip: 0.05, seg: 1 }).translate(s * 1.75, 3.4, 0.8), wall, flat); S(B(0.22, 6.8, 0.12, s * 3.75, 3.5, 0.78), lamp, flat); for (let i = 0; i < 3; i++) S(B(2.2, 0.16, 0.06, s * 1.75, 2 + i * 1.5, 0.94), wallD, flat); } S(B(7.7, 0.24, 0.12, 0, 7.1, 0.78), lamp, flat); S(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 6).rotateX(PI / 2).translate(0, 7.9, 0.8), red, flat); }); drop([door]); K.pool(0, m.position.z - 3.6, 6, pal.lamp, 0.3); }
  { const S = K.sheaf(); for (const m of at.ribs){ const w = K.span(m)[0], z = m.position.z; S(lattice(w, 1.8, 1.2, 0.2).translate(0, 13, z), metal, high); for (const u of [-0.32, 0, 0.32]) S(B(6, 0.16, 0.5, u * w, 12.0, z), lamp, both); } drop(at.ribs); S.done(); }
}
