// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HOTH HANGAR'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/hangar.js): banded ice walls under
   an ice vault, braced steel trusses with lamps hung from them, a proper blast door, speeders with some shape to them, and
   the sunrise on the snowfield outside. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, turned, lattice, pennon, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelHangar(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(19), flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };
  const iceD = M(pal.iceD), metal = M(pal.metal), metalD = M(pal.metalD), orange = M(pal.stripe), pod = M(pal.pod), snow = M(pal.snow), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(0xf4e8d4, THREE.DoubleSide);
  const lamp = G(pal.lamp), glass = M(pal.glass), dark = G(pal.recess), W = 22, H = at.door ? at.door.off - 1 : 30;

  // ---- the CAVE: leaning buttresses of ice, snow on their shoulders, and the vault closing over ----
  for (const m of at.slabs || []){ const p = size(m), h = p.height; redraw(m, roundBlock(p.width / 2 + 0.35, h, 0.95, { r: 0.7, batter: 0.5, lip: 0.5, seg: 2 })); }
  { const g = new THREE.SphereGeometry(1, 22, 7, 0, PI * 2, 0, PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 / Math.max(0.72, Math.abs(x), Math.abs(z)), j = 1 + 0.05 * Math.sin(x * 17 + z * 11) * (y > 0.05 ? 1 : 0); p.setXYZ(i, x * k * j, y * (0.9 + 0.12 * Math.sin(x * 9 + z * 13)), z * k * j); }
    const q = g.toNonIndexed(); q.computeVertexNormals(); put(q, M(pal.iceD, THREE.BackSide), 0, W - 1.5, 0, { s: [H + 3.5, 11, H + 2.6], ...both }).receiveShadow = false; }

  // ---- the TRUSSES: posts up the walls, a lattice across the roof, knees between, lamps on long cords ----
  const steel = K.sheaf(), lamps = [];
  for (const a of at.arches || []){
    const [post, trim] = a.parts, ry = a.ns ? (a.sz > 0 ? PI : 0) : (a.sz > 0 ? -PI / 2 : PI / 2), x = post.position.x, z = post.position.z, F = g => g.rotateY(ry).translate(x, 0, z); K.host = post;
    redraw(post, roundBlock(0.5, W, 0.5, { r: 0.12, batter: 0.02, lip: 0.05, seg: 1 }), metalD); drop([trim]);
    steel(F(new THREE.BoxGeometry(1.5, 0.9, 1.3).translate(0, 0.45, 0.1)), metalD); steel(F(new THREE.BoxGeometry(0.4, 2.2, 0.08).translate(0, 2.4, 0.56)), orange, flat);
    for (const y of [5.5, 10, 15]) steel(F(new THREE.BoxGeometry(1.25, 0.3, 1.2).translate(0, y, 0)), metal);
    steel(F(new THREE.BoxGeometry(0.4, 7.5, 0.5).rotateX(0.75).translate(0, W - 3.2, 2.5)), metalD, high);
    K.pool(x + Math.sin(ry) * 2.4, z + Math.cos(ry) * 2.4, 3.6, pal.lamp, 0.26);
  }
  K.host = null;
  for (const m of at.ribs || []){ const p = size(m), z = m.position.z; redraw(m, lattice(p.width, 1.7, 1.0, 0.16), metalD); m.position.y = W + 0.55; m.userData.noLens = true;
    for (const x of [-15, 0, 15]){ const y = 12.5; lamps.push([x, y, z, 5.5]); steel(new THREE.CylinderGeometry(0.04, 0.04, W - y, 4).translate(x, (W + y) / 2, z), metalD, both); steel(turned([[0.75, 0], [0.7, 0.1], [0.3, 0.5], [0.14, 0.8], [0, 0.8]], 12).translate(x, y, z), orange, high); steel(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 12).translate(x, y - 0.02, z), lamp, both); K.pool(x, z, 5, pal.lamp, 0.16); } }
  steel.done();
  if (lamps.length) K.shafts(lamps, pal.lamp, 0.045);

  // ---- the MOUTH: a steel frame round the shield, snow drifted in over the sill; the painted sky does the rest ----
  if (at.mouth){
    const m = at.mouth, off = m.off, half = H - 8, S = K.sheaf(), [l, r, , shield, sky] = m.parts; drop([sky]); shield.material.opacity = 0.06;
    for (const b of [l, r]){ const p = size(b); K.host = b; redraw(b, roundBlock(p.width / 2 + 0.2, p.height, p.depth / 2, { r: 0.8, batter: 0.3, lip: 0.3, seg: 2 }), iceD); } K.host = null;
    for (const s of [-1, 1]){ S(new THREE.BoxGeometry(0.8, W - 2.5, 1.0).translate(s * half, (W - 2.5) / 2, 0), metalD); S(new THREE.BoxGeometry(0.24, W - 4, 0.1).translate(s * (half - 0.1), (W - 3) / 2, -0.55), G(pal.shield), flat);
      for (let y = 1; y < W - 4; y += 2.4) S(new THREE.BoxGeometry(0.84, 0.7, 1.04).translate(s * half, y + 0.4, 0), orange); }
    S(new THREE.BoxGeometry(half * 2 + 0.8, 0.9, 1.0).translate(0, W - 2.7, 0), metalD);
    for (let k = 0; k < 7; k++) S(new THREE.SphereGeometry(1, 10, 4, 0, PI * 2, 0, PI / 2).scale(3 + R() * 2.5, 0.35 + R() * 0.3, 1.5).translate(-half + 3 + k * (half * 2 - 6) / 6, -0.05, 1.8 + R()), snow, flat);
    S.done(0, 0, off); K.pool(0, off - 6, 11, pal.shield, 0.16);
  }

  // ---- the BLAST DOOR into the base ----
  if (at.door){
    const S = K.sheaf(), z = -at.door.off; K.host = at.door.parts[0]; drop(at.door.parts.slice(1));
    S(archFrame(9, 8.4, 0.9, 1.0).translate(0, 0, 0.3), metalD); S(archPanel(9, 8.4).translate(0, 0, 0.62), metal, flat); S(new THREE.BoxGeometry(0.2, 8.2, 0.12).translate(0, 4.1, 0.68), dark, flat);
    for (const s of [-1, 1]){ for (const y of [1.3, 3.2, 5.1]) S(new THREE.BoxGeometry(3.2, 1.3, 0.16).translate(s * 2.1, y, 0.68), metalD); for (let y = 0.8; y < 7; y += 0.9) S(new THREE.BoxGeometry(0.5, 0.32, 0.1).rotateZ(s * 0.6).translate(s * 0.4, y, 0.74), orange, flat);
      S(new THREE.BoxGeometry(0.4, 1.6, 0.3).translate(s * 5.9, 3.4, 1.0), lamp, flat); S(pennon(1.9, 6.2, 0.9).translate(s * 8, 7.4, 1.2), cloth, flat); S(new THREE.RingGeometry(0.42, 0.66, 20).translate(s * 8, 8.6, 1.24), bone, flat); S(new THREE.BoxGeometry(2.3, 0.18, 0.22).translate(s * 8, 10.6, 1.18), metalD); K.pool(s * 5.9, z + 3.5, 5, pal.lamp, 0.32); }
    S.done(0, 0, z);
  }

  // ---- the SNOWSPEEDERS: a wedge of a hull, a canopy, orange flashes, vents at the tail ----
  for (const s of at.speeders || []){
    const [hull, wings, nose, back] = s.parts, S = K.sheaf(); K.host = hull; drop([nose, back]);
    redraw(hull, roundBlock(1.32, 1.2, 2.62, { r: 0.55, batter: 0.3, lip: 0.35, seg: 3 }), pod); redraw(wings, roundBlock(2.35, 0.24, 0.85, { r: 0.2, batter: 0.06, lip: 0.08, seg: 2 }), pod);
    S(new THREE.SphereGeometry(1, 14, 7, 0, PI * 2, 0, PI / 2).scale(0.72, 0.62, 1.15).translate(0, 1.12, -0.5), glass); for (const z of [-1.0, -0.2]) S(new THREE.TorusGeometry(0.7, 0.05, 4, 12, PI).scale(1, 0.88, 1).translate(0, 1.13, z), pod);
    S(roundBlock(0.85, 0.42, 0.7, { r: 0.2, batter: 0.12, lip: 0.12, seg: 1 }).translate(0, 1.32, 1.5), metalD); for (const q of [-0.5, 0, 0.5]) S(new THREE.BoxGeometry(0.3, 0.3, 0.12).translate(q, 0.75, 2.6), dark, flat);
    for (const q of [-1, 1]){ S(new THREE.BoxGeometry(0.5, 0.05, 1.5).translate(q * 1.75, 1.09, 0.4), orange, flat); S(new THREE.BoxGeometry(0.06, 0.34, 1.5).translate(q * 1.24, 0.72, -1.0), orange, flat); }
    S.done(s.x, 0, s.z, { ry: s.f > 0 ? 0 : PI }); K.pool(s.x, s.z, 4.5, pal.lamp, 0.16);
  }

  // ---- the CARGO PODS and the COOLANT TANK ----
  (at.pods || []).forEach((c, i) => {
    const b = c.parts[0], S = K.sheaf(); K.host = b; drop(c.parts.slice(1)); redraw(b, roundBlock(c.hx, c.h, c.hz, { r: 0.3, batter: 0.04, lip: 0.14, seg: 2 }), i % 3 === 1 ? metal : pod);
    for (const y of [0.45, 1.95]) S(roundBlock(c.hx + 0.05, 0.22, c.hz + 0.05, { r: 0.3, batter: 0.01, lip: 0.04, seg: 2 }).translate(0, y, 0), y > 1 ? orange : metalD);
    for (const s of [-1, 1]){ S(new THREE.PlaneGeometry(1.0, 0.8).rotateY(s > 0 ? 0 : PI).translate(0, 1.2, s * (c.hz + 0.03)), metalD, flat); S(new THREE.RingGeometry(0.16, 0.28, 16).rotateY(s > 0 ? 0 : PI).translate(0, 1.2, s * (c.hz + 0.045)), bone, flat); }
    if (!at.pods.some(o => o.y > c.y && Math.hypot(o.x - c.x, o.z - c.z) < 1)) S(roundBlock(c.hx * 0.85, 0.16, c.hz * 0.85, { r: 0.4, batter: 0.1, lip: 0.1, seg: 2 }).translate(0, c.h + 0.04, 0), snow, flat);
    S.done(c.x, c.y, c.z);
  });
  if (at.tank){ const m = at.tank, h = size(m).height, S = K.sheaf(); K.host = m; redraw(m, turned([[1.25, -h / 2], [1.4, -h / 2 + 0.3], [1.4, h / 2 - 0.5], [1.15, h / 2 - 0.1], [0.7, h / 2], [0, h / 2]], 20), pod);
    for (const y of [0.9, 2.2]) S(new THREE.TorusGeometry(1.41, 0.09, 5, 20).rotateX(PI / 2).translate(0, y, 0), metalD); for (let k = 0; k < 4; k++) S(new THREE.BoxGeometry(0.22, 1.0, 0.1).translate(0, 1.5, 1.42).rotateY(k * PI / 2), G(pal.shield), flat); S.done(m.position.x, 0, m.position.z); }
  K.host = null;
}
