// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE PARKED SHIPS' LOOK: the hero's own ship as you see it from outside, on its pad in the hub. The clan's gunship is built
   afresh over its old collision (remodelHuntersShip, called by world/arenas/covert-hub-look.js); the temple shuttle and the
   Republic gunships keep their hulls (world/arenas/tython.js, clone-citadel.js) and get their markings and plating here. All
   of it is a picture: nothing here is ever solid. */

import * as THREE from 'three';
import { put, plan } from './ship-kit.js';
import { roundBlock, turned, plate, sunburst, clanHelm } from '../shapes.js';

const PI = Math.PI, B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/* a faceted hull through `rings` of [z, half width, bottom, top, corner], aft first */
function loft(rings){
  const pts = rings.map(([z, w, a, b, c]) => [[w, a + c], [w, b - c], [w - c, b], [c - w, b], [-w, b - c], [-w, a + c], [c - w, a], [w - c, a]].map(([x, y]) => [x, y, z])), v = [];
  const tri = (...t) => t.forEach(p => v.push(...p));
  for (let i = 1; i < pts.length; i++) for (let k = 0; k < 8; k++){ const j = (k + 1) % 8, p = pts[i - 1], q = pts[i]; tri(p[k], p[j], q[j]); tri(p[k], q[j], q[k]); }
  const f = pts[pts.length - 1], b = pts[0]; for (let k = 1; k < 7; k++){ tri(f[0], f[k], f[k + 1]); tri(b[0], b[k + 1], b[k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

/* THE CLAN'S GUNSHIP, nose toward local +z like the one it replaces (`ship`: { g, x, z, ry }): a faceted wedge in bare
   beskar plate, tusks painted along its jaw, gull wings with a great engine at each tip, the clan's helm on the fin */
export function remodelHuntersShip(K, ship, pal){
  const { M, G } = K, S = K.sheaf(), air = { high: true }, skin = { high: true, flat: true };
  if (ship.g) ship.g.parent.remove(ship.g);   // (ship.fly: a shot of it in the air, its legs and ramp up: world/flight.js)
  const hull = M(pal.hull), hullD = M(pal.metal), bes = M(pal.beskar), dark = M(pal.metalD), gold = M(pal.trim), red = M(pal.cloth), bone = M(0xf0dcc0), glass = M(0x2c4c74), lamp = G(pal.lamp), jet = G(0x8ad8ff), jetW = G(0xe4f8ff);
  const side = (s, x, y, z) => g => g.rotateY(s * PI / 2).translate(s * x, y, z);   // (a panel's local +z out of the flank; its x runs along the ship)

  // the HULL, a keel under it, the jaw and the collar of heavy plate over the shoulders
  S(loft([[-10.4, 2.1, 2.3, 4.6, 0.6], [-8.4, 2.7, 1.5, 5.3, 0.8], [2.6, 2.8, 1.1, 5.4, 0.8], [6.0, 2.5, 1.2, 4.8, 0.8], [9.4, 1.5, 1.8, 3.9, 0.55], [11.4, 0.6, 2.4, 3.3, 0.25]]), hull, air);
  S(loft([[-8.0, 1.4, 0.9, 1.5, 0.15], [6.4, 1.3, 0.85, 1.4, 0.15], [9.0, 0.6, 1.4, 1.9, 0.1]]), dark, air);
  S(loft([[-7.6, 2.0, 5.1, 5.95, 0.35], [1.6, 2.0, 5.1, 5.95, 0.35], [2.8, 1.6, 5.0, 5.5, 0.2]]), hullD, air);
  S(loft([[3.4, 2.98, 2.4, 4.9, 0.7], [5.8, 2.68, 2.4, 4.6, 0.7], [6.3, 2.5, 2.5, 4.4, 0.6]]), bes, air);
  S(loft([[9.9, 1.5, 2.15, 3.72, 0.4], [11.62, 0.68, 2.36, 3.4, 0.25]]), bes, air);
  for (const s of [-1, 1]){
    // plates down the flank, every one riveted, the red band and its gold line over them
    [[-7.0, 2.4, 1.7, hullD], [-4.4, 2.3, 1.7, bes], [-1.9, 2.2, 1.7, hullD], [0.8, 2.6, 1.7, bes]].forEach(([z, w, h, m], i) => { const f = side(s, 2.74, 2.85, z); S(f(plate(w, h, 0.12, 0.12, 1)), m, skin);
      for (const u of [-1, 1]) for (const v of [-1, 1]) S(side(s, 2.74, 2.85, z)(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 5).rotateX(PI / 2).translate(u * (w / 2 - 0.16), v * (h / 2 - 0.16), 0.06)), dark, skin);
      if (i % 2) for (let k = 0; k < 4; k++) S(side(s, 2.74, 2.85, z)(B(w * 0.5, 0.08, 0.2, 0, -0.36 + k * 0.2, 0.06)), dark, skin); });
    S(side(s, 2.78, 4.2, -3.0)(B(11.4, 0.5, 0.1, 0, 0, 0)), red, skin); S(side(s, 2.8, 3.86, -3.0)(B(11.4, 0.1, 0.12, 0, 0, 0)), gold, skin);
    for (let k = 0; k < 5; k++) S(side(s, 2.84, 4.2, -7.6 + k * 0.5)(B(0.16, 0.5, 0.04, 0, 0, 0)), bone, skin);   // (one stroke a hunt)
    // the TUSKS along the jaw, longest at the front
    for (let k = 0; k < 6; k++){ const t = k / 5, z = 6.9 + t * 3.0, x = 2.24 - t * 0.98, l = 0.55 + t * 0.35; S(new THREE.ConeGeometry(0.2, l, 4).rotateX(PI).translate(s * x, 2.62 - l / 2 + t * 0.2, z), bone, skin); }
    S(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 6).rotateZ(PI / 2).translate(s * 2.3, 3.7, 7.1), gold, skin); S(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 6).rotateZ(PI / 2).translate(s * 2.32, 3.7, 7.1), lamp, skin);   // the eye: a landing lamp
    // the CANNONS under the chin
    S(roundBlock(0.32, 0.62, 0.8, { r: 0.1, batter: 0.05, lip: 0.04, seg: 1 }).translate(s * 1.0, 1.1, 7.4), hullD, air); S(new THREE.CylinderGeometry(0.13, 0.16, 3.2, 8).rotateX(PI / 2).translate(s * 1.0, 1.42, 9.6), dark, air);
    for (const z of [9.6, 11.1]) S(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 8).rotateX(PI / 2).translate(s * 1.0, 1.42, z), bes, skin);

    // the WING: up from the shoulder, then down to the engine (the old wing's own angles, so its collision still fits)
    const P = (l, a, b, w) => [[0, -a / 2], [l, -b / 2 - w], [l, b / 2 - w], [0, a / 2]].map(([x, z]) => [x * s, z]), W1 = g => g.rotateZ(s * 0.42).translate(s * 2.6, 3.4, -2.4), ox = 2.6 + 3.4 * Math.cos(0.42), oy = 3.4 + 3.4 * Math.sin(0.42), W2 = g => g.rotateZ(-s * 0.62).translate(s * ox, oy, -3.4);
    S(W1(plan(P(3.4, 7.2, 5.4, 1.2), 0.62, 0.14)), hull, air); S(W2(plan(P(3.2, 5.4, 3.8, 1.0), 0.56, 0.14)), hull, air);
    S(W1(plan([[0.5, 1.9], [3.3, 0.7], [3.3, 1.35], [0.5, 2.9]].map(([x, z]) => [x * s, z]), 0.72, 0.05)), bes, skin); S(W2(plan([[0.2, 1.6], [3.0, 0.25], [3.0, 0.85], [0.2, 2.35]].map(([x, z]) => [x * s, z]), 0.66, 0.05)), bes, skin);   // the leading edge in beskar
    S(W1(plan([[1.6, -3.1], [2.5, -3.35], [2.5, 0.7], [1.6, 1.1]].map(([x, z]) => [x * s, z]), 0.7, 0.03)), red, skin); S(W2(plan([[1.0, -2.6], [2.4, -2.7], [2.4, -0.6], [1.0, -0.3]].map(([x, z]) => [x * s, z]), 0.64, 0.03)), hullD, skin);
    S(new THREE.CylinderGeometry(0.42, 0.42, 5.2, 7).rotateX(PI / 2).translate(s * ox, oy + 0.02, -3.5), dark, air);   // the hinge
    // the ENGINE: an open intake with its fan, bands, ribs, and petals round the flame
    const ex = s * (ox + 3.2 * Math.cos(0.62)), ey = oy - 3.2 * Math.sin(0.62), ez = -4.6, lathe = (p, n) => turned([...p].reverse(), n), E = g => g.rotateX(PI / 2).translate(ex, ey, ez);
    S(E(lathe([[0.8, 3.0], [0.98, 3.4], [1.16, 3.3], [1.24, 2.8], [1.2, 1.6], [1.28, 1.5], [1.28, 0.6], [1.18, 0.5], [1.12, -2.2], [1.2, -2.3], [1.2, -2.8], [0.86, -3.4], [0.7, -3.2]], 14)), hull, air);
    S(E(lathe([[0.86, 3.36], [1.0, 3.52], [1.2, 3.36], [1.28, 2.9], [1.24, 2.8]], 14)), bes, skin); S(E(lathe([[1.24, 1.5], [1.34, 1.45], [1.34, 0.65], [1.24, 0.6]], 14)), red, skin); for (const y of [1.6, 0.5]) S(E(lathe([[1.24, y + 0.07], [1.36, y], [1.24, y - 0.07]], 14)), gold, skin);
    S(E(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 14).translate(0, 2.5, 0)), dark, skin); for (let k = 0; k < 9; k++) S(E(B(0.16, 0.05, 0.8, 0, 0, 0.46).rotateZ(0.5).rotateY(k / 9 * PI * 2).translate(0, 2.72, 0)), bes, skin); S(E(new THREE.ConeGeometry(0.3, 0.7, 8).translate(0, 2.95, 0)), gold, skin);
    for (let k = 0; k < 10; k++){ const a = k / 10 * PI * 2; S(E(B(0.12, 2.3, 0.14, 0, -0.85, 1.16).rotateY(a)), dark, skin); S(E(B(0.42, 0.8, 0.08, 0, -3.1, 0.98).rotateY(a)), hullD, skin); }
    S(new THREE.CircleGeometry(0.76, 14).rotateY(PI).translate(ex, ey, ez - 3.3), jet, skin); S(new THREE.CircleGeometry(0.42, 12).rotateY(PI).translate(ex, ey, ez - 3.34), jetW, skin);
    S(new THREE.SphereGeometry(0.16, 6, 5).translate(ex, ey + 1.36, ez + 2.3), G(s < 0 ? 0xff5a40 : 0x5aff8a), skin);
    // the main LEGS
    if (!ship.fly) leg(s * 2.4, -6.0, -0.9, 1);
    // the FIN pair's low outboard strake
    S(loft([[-11.2, 0.12, 0, 2.0, 0.04], [-10.2, 0.14, 0, 1.9, 0.04], [-7.4, 0.14, 0, 0.3, 0.04]]).rotateZ(-s * 0.5).translate(s * 1.7, 5.0, 0), hullD, air);
  }
  if (!ship.fly) leg(0, 7.5, 0.9, 0.9);
  function leg(x, z, brace, k){
    S(new THREE.CylinderGeometry(0.26, 0.3, 1.1, 8).translate(x, 1.5, z), dark, air); S(new THREE.CylinderGeometry(0.15, 0.15, 1.1, 8).translate(x, 0.6, z), bes, skin); S(turned([[0.85 * k, 0], [0.8 * k, 0.16], [0.3, 0.32], [0.2, 0.5]], 8).translate(x, 0, z), hullD, air);
    S(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 5).rotateX(Math.atan2(brace, 1)).translate(x, 1.1, z + brace / 2), dark, skin);
  }
  // the COCKPIT: a faceted canopy over the shoulders, framed in beskar
  S(loft([[2.2, 1.35, 5.1, 6.7, 0.5], [3.6, 1.4, 4.9, 6.65, 0.55], [6.2, 1.0, 4.4, 5.25, 0.4], [7.1, 0.6, 4.2, 4.6, 0.2]]), glass, air);
  for (const [z, w, a, b, c] of [[2.2, 1.35, 5.1, 6.7, 0.5], [3.6, 1.4, 4.9, 6.65, 0.55], [4.9, 1.2, 4.66, 5.95, 0.48], [6.2, 1.0, 4.4, 5.25, 0.4]]) S(loft([[z - 0.09, w + 0.07, a, b + 0.07, c], [z + 0.09, w + 0.05, a, b + 0.05, c]]), bes, skin);
  S(B(0.14, 0.1, 2.95, 0, 0, 0).rotateX(0.49).translate(0, 5.98, 4.92), bes, skin); S(B(0.14, 0.12, 1.5, 0, 6.72, 2.9), bes, skin); S(roundBlock(1.3, 1.45, 0.9, { r: 0.4, batter: 0.1, lip: 0.2, seg: 2 }).translate(0, 5.1, 1.5), hull, air);
  // the SPINE: a hatch, vents, pipes, a dish and its aerials
  S(plate(1.5, 1.5, 0.2, 0.16, 2).rotateX(-PI / 2).translate(0, 5.9, -0.9), bes, skin); S(new THREE.TorusGeometry(0.42, 0.07, 4, 10).rotateX(PI / 2).translate(0, 6.12, -0.9), gold, skin);
  for (let k = 0; k < 5; k++) S(B(2.3, 0.18, 0.2, 0, 5.98, -2.5 - k * 0.42), dark, skin); for (const x of [-1.45, 1.45]) S(new THREE.CylinderGeometry(0.13, 0.13, 7.6, 6).rotateX(PI / 2).translate(x, 6.0, -3.6), bes, skin);
  S(new THREE.CylinderGeometry(0.1, 0.16, 0.7, 6).translate(0.75, 6.2, -5.4), dark, skin); S(new THREE.SphereGeometry(0.62, 10, 5, 0, PI * 2, 0, PI * 0.42).rotateX(PI - 0.7).translate(0.75, 7.1, -5.4), bes, air); for (const [x, z, l] of [[-0.8, -5.4, 1.8], [-1.0, -5.9, 1.1]]) S(new THREE.CylinderGeometry(0.03, 0.05, l, 4).translate(x, 5.9 + l / 2, z), dark, skin);
  // the FIN, edged in red, the clan's helm on both its faces
  { const s = new THREE.Shape(); [[-4.6, 0], [-8.0, 3.7], [-10.0, 3.7], [-9.2, 0]].forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath();
    const cut = (shape, w) => new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-PI / 2).translate(0, 5.4, 0); S(cut(s, 0.44), hull, air);
    const e = new THREE.Shape(); [[-4.5, 0], [-7.95, 3.78], [-8.5, 3.78], [-5.3, 0]].forEach(([z, y], i) => i ? e.lineTo(z, y) : e.moveTo(z, y)); S(cut(e, 0.54), bes, skin); const t = new THREE.Shape(); [[-7.9, 3.1], [-8.5, 3.78], [-10.08, 3.78], [-9.9, 3.1]].forEach(([z, y], i) => i ? t.lineTo(z, y) : t.moveTo(z, y)); S(cut(t, 0.5), red, skin);
    for (const q of [-1, 1]){ const h = clanHelm(1.25), f = g => g.scale(1, 1, 0.3).rotateY(q * PI / 2).translate(q * 0.2, 6.6, -8.25); S(f(h.shell), gold, skin); S(f(h.slit), dark, skin); } S(new THREE.SphereGeometry(0.12, 6, 5).translate(0, 9.25, -9.4), G(0xffffff), skin); }
  // the TAIL: a cowl of plates round three nozzles
  S(loft([[-12.0, 2.0, 2.5, 4.3, 0.5], [-10.2, 2.3, 2.1, 4.8, 0.6]]), dark, air); for (const y of [2.42, 4.55]) S(B(3.4, 0.24, 1.7, 0, y, -11.2), hullD, air); for (const s of [-1, 1]) S(roundBlock(0.2, 2.4, 1.1, { r: 0.08, batter: 0.02, lip: 0.04, seg: 1 }).translate(s * 2.2, 2.2, -11.2), hullD, air);
  for (const x of [-1.25, 0, 1.25]){ S(turned([[0.5, -0.5], [0.6, 0], [0.66, 0.5], [0.52, 0.52], [0.46, 0.1]], 10).rotateX(-PI / 2).translate(x, 3.4, -12.1), bes, air); S(new THREE.CircleGeometry(0.5, 12).rotateY(PI).translate(x, 3.4, -12.3), jet, skin); S(new THREE.CircleGeometry(0.26, 10).rotateY(PI).translate(x, 3.4, -12.33), jetW, skin); }
  // the RAMP down from the belly, the hold lit beyond it
  if (!ship.fly){ const y0 = 1.1, L = 4.6, a = Math.asin(0.85 / L), R = g => g.rotateX(-a).translate(0, y0, -8.2); S(R(B(2.8, 0.18, L, 0, 0, -L / 2)), hullD, air); for (let k = 0; k < 7; k++) S(R(B(2.4, 0.06, 0.14, 0, 0.11, -0.5 - k * 0.6)), dark, skin); for (const s of [-1, 1]){ S(R(B(0.14, 0.3, L, s * 1.4, 0.1, -L / 2)), gold, skin); S(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 5).rotateX(0.75).translate(s * 1.25, 1.5, -9.2), bes, skin); }
    S(new THREE.PlaneGeometry(2.6, 2.6).rotateX(PI / 2).translate(0, 0.98, -9.5), lamp, skin); K.pool(...at(0, -10.6), 4, pal.lamp, 0.5); }
  function at(lx, lz){ const c = Math.cos(ship.ry), n = Math.sin(ship.ry); return [ship.x + lx * c + lz * n, ship.z - lx * n + lz * c]; }
  S.done(ship.x, 0, ship.z, { ry: ship.ry });
}

/* THE PILGRIM SHUTTLE's gilding, in its own group: lit portholes down each flank, the Order's sunburst on fin and wing, gold
   along every leading edge, a fan in each intake. m: { gold, stripe, hullD, panel, dark, lit }; cy the fuselage's axis, gy its belly */
export function dressShuttle(g, m, { cy, gy, radius }){
  const flat = q => { q.userData.noOutline = true; return q; };
  for (const s of [-1, 1]){
    for (let k = 0; k < 6; k++){ const z = -3.0 + k * 1.25, y = 0.62, x = radius(z) * Math.sqrt(1 - (y / (radius(z) * 0.66)) ** 2);
      flat(put(g, new THREE.CylinderGeometry(0.27, 0.27, 0.12, 14), m.gold, s * x, cy + y, z, 0, 0, s * PI / 2 - s * 0.45)); flat(put(g, new THREE.CylinderGeometry(0.19, 0.19, 0.16, 14), m.lit, s * x, cy + y, z, 0, 0, s * PI / 2 - s * 0.45)); }
    { const q = sunburst(0.95, 16); for (const [k, mat] of [['rays', m.gold], ['disc', m.stripe], ['gem', m.gold]]) flat(put(g, q[k], mat, s * 0.2, cy + 3.35, 5.35, 0, s * PI / 2, 0)); }
    const w = new THREE.Group(); w.position.set(0, gy + 1.05, 0); w.rotation.z = s * -0.05; g.add(w);
    const P = l => l.map(([a, b]) => [a * s, b]);
    flat(put(w, plan(P([[2.2, -1.86], [8.8, 2.54], [8.85, 2.86], [2.2, -1.5]]), 0.46, 0.05), m.gold)); flat(put(w, plan(P([[2.8, 1.72], [8.2, 3.36], [8.2, 3.46], [2.8, 1.84]]), 0.43, 0.01), m.gold));
    { const q = sunburst(0.9, 16); for (const [k, mat] of [['rays', m.gold], ['disc', m.stripe], ['gem', m.gold]]) flat(put(w, q[k], mat, s * 5.0, 0.22, 2.0, -PI / 2, 0, 0)); }
    for (let k = 0; k < 4; k++) flat(put(w, new THREE.BoxGeometry(0.05, 0.42, 1.5 - k * 0.14), m.dark, s * (3.9 + k * 1.0), 0, 3.35 + k * 0.12));
    // the engines: a gold lip, blades, a spinner
    const E = [s * 3.05, gy + 1.15, 4.4]; for (const z of [-2.0, -0.7, 1.3]) flat(put(g, new THREE.TorusGeometry(z < -1.5 ? 1.02 : 1.05, 0.06, 5, 24), m.gold, E[0], E[1], E[2] + z));
    for (let k = 0; k < 9; k++) flat(put(g, new THREE.BoxGeometry(0.12, 0.72, 0.05).translate(0, 0.46, 0).rotateZ(k / 9 * PI * 2), m.panel, E[0], E[1], E[2] - 2.06)); flat(put(g, new THREE.ConeGeometry(0.24, 0.5, 10), m.gold, E[0], E[1], E[2] - 2.2, -PI / 2));
  }
  // the spine's stripe, the ring round the nose
  flat(put(g, new THREE.BoxGeometry(0.5, 0.06, 6.2), m.stripe, 0, cy + 2.6 * 0.66 + 0.33, 1.2)); for (const z of [-8.36, -7.54]) { const t = put(g, new THREE.TorusGeometry(radius(z) + 0.05, 0.05, 4, 32), m.gold, 0, cy, z); t.scale.set(1, 0.66, 1); flat(t); }
}

/* THE GUNSHIP's plating and markings, in its own group: armour down the flanks, the unit's wing in red on each door, hazard
   chevrons at the ramp, rockets under the wings, seats and a rail in the open bay. m: { hullD, mark, dark, chrome, seam, lit } */
export function dressGunship(g, m){
  const flat = q => { q.userData.noOutline = true; return q; }, wing = r => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.5 * r, 0.55 * r); s.lineTo(1.15 * r, 0.2 * r); s.lineTo(1.3 * r, 0.16 * r); s.lineTo(0.8 * r, -0.1 * r); s.lineTo(0.9 * r, -0.18 * r); s.lineTo(0.3 * r, -0.34 * r); s.lineTo(0, -0.7 * r); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); };
  for (const s of [-1, 1]){
    const on = (geo, mat, x, y, z) => flat(put(g, geo, mat, s * x, y, z, 0, s * PI / 2, 0));
    // the armour: a skirt along the belly, plates fore and aft, a line of rivets
    on(plate(3.3, 1.9, 0.2, 0.08), m.hullD, 1.7, 2.45, -3.95 + 0.05); on(plate(2.6, 0.7, 0.14, 0.09), m.mark, 1.72, 1.75, -3.9); on(plate(6.0, 0.36, 0.12, 0.1), m.hullD, 1.68, 1.26, 0.8);
    for (let k = 0; k < 8; k++) on(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 6).rotateX(PI / 2), m.dark, 1.78, 1.26, -1.9 + k * 0.77);
    for (let k = 0; k < 3; k++) on(new THREE.BoxGeometry(1.5, 0.08, 0.06), m.dark, 1.82, 2.7 + k * 0.2, -4.0);
    // the kestrel on the door
    on(wing(0.62), m.mark, 1.86, 2.75, 2.6); on(wing(0.62).scale(-1, 1, 1).toNonIndexed(), m.mark, 1.86, 2.75, 2.6); on(new THREE.CircleGeometry(0.16, 10), m.mark, 1.9, 2.9, 2.6);
    // the open bay: a bench, its red pads, a grab rail
    on(new THREE.BoxGeometry(3.0, 0.16, 0.12), m.chrome, 1.72, 2.05, -0.4); for (let k = 0; k < 4; k++) on(plate(0.52, 0.8, 0.12, 0.08), m.mark, 1.71, 2.6, -1.5 + k * 0.74); on(new THREE.BoxGeometry(3.2, 0.06, 0.06), m.lit, 1.74, 3.42, -0.4);
    // the roof's red edge, the wing's rocket pod and hazard tip
    const w = new THREE.Group(); w.position.set(0, 4.35, 0); w.rotation.z = s * -0.08; g.add(w);
    flat(put(w, new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), m.dark, s * 3.7, -0.35, 0.6)); put(w, new THREE.CylinderGeometry(0.36, 0.36, 1.9, 12), m.hullD, s * 3.7, -0.72, 0.5, PI / 2); flat(put(w, new THREE.CylinderGeometry(0.38, 0.38, 0.24, 12), m.mark, s * 3.7, -0.72, -0.2, PI / 2));
    for (let k = 0; k < 6; k++) flat(put(w, new THREE.CylinderGeometry(0.08, 0.08, 0.06, 6), m.dark, s * 3.7 + Math.cos(k / 6 * PI * 2) * 0.21, -0.72 + Math.sin(k / 6 * PI * 2) * 0.21, -0.47, PI / 2));
    flat(put(w, plan([[1.6, 0.4], [4.4, 0.7], [4.4, 1.3], [1.6, 1.4]].map(([a, b]) => [a * s, b]), 0.46, 0.03), m.hullD)); for (let k = 0; k < 8; k++) flat(put(w, new THREE.BoxGeometry(0.1, 0.6, 0.05).translate(0, 0.32, 0).rotateZ(k / 8 * PI * 2), m.dark, s * 6.45, -0.15, -0.66));
  }
  // the ramp's surround in chevrons, a plate over it, the nose's stripes
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) flat(put(g, new THREE.BoxGeometry(0.2, 0.3, 0.05), k % 2 ? m.dark : m.mark, s * 1.32, 1.35 + k * 0.42, 5.0, 0, 0, s * 0.5));
  flat(put(g, plate(2.4, 0.4, 0.12, 0.06), m.hullD, 0, 3.5, 4.98)); for (const s of [-1, 1]) flat(put(g, new THREE.BoxGeometry(0.16, 0.06, 2.6), m.mark, s * 0.95, 4.0, -4.6, -0.42));
  flat(put(g, new THREE.CylinderGeometry(0.55, 0.62, 0.16, 14), m.hullD, 0, 4.92, -0.9)); flat(put(g, new THREE.TorusGeometry(0.4, 0.05, 4, 14), m.mark, 0, 5.02, -0.9, PI / 2));
}
