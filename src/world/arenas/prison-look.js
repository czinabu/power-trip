// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE PRISON YARD'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/prison.js): the cell blocks as
   buttressed Imperial walls with arched cells below and lit slits above, banners, a proper gatehouse, glazed searchlight
   towers with their beams on the yard, containers with some weight to them. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, pennon, turned } from '../shapes.js';

const PI = Math.PI;

export function remodelPrison(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop } = K;
  const wall = M(pal.wall), wallD = M(pal.wallD), imp = M(pal.imperial), gold = M(pal.stripe), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(pal.bone, THREE.DoubleSide);
  const red = G(pal.red), lamp = G(pal.lamp), slit = G(pal.slit), dark = G(pal.recess);

  // ---- the CELL BLOCKS, in each wall's own frame: x along it, z out into the yard ----
  for (const s of at.sides || []){
    const [body, ...rest] = s.parts, H = s.half, W = s.h, S = K.sheaf(), flat = { flat: true }; drop(rest); K.host = body; body.material = wallD;
    const len = H * 2 + 2.6;
    S(new THREE.BoxGeometry(len, 0.9, 0.7).translate(0, 0.45, 0.1), imp);
    S(new THREE.BoxGeometry(len, 0.36, 0.7).translate(0, 4.5, 0.1), wall);                                  // the string course between the tiers
    S(new THREE.BoxGeometry(len, 0.45, 1.9).translate(0, W - 0.2, 0.3), imp); S(new THREE.BoxGeometry(len, 0.2, 1.2).translate(0, W - 0.55, 0.1), wall);   // the guard walk on its corbel
    S(new THREE.BoxGeometry(len, 0.14, 0.18).translate(0, W + 1.05, 1.1), wall); S(new THREE.BoxGeometry(len, 0.5, 0.1).translate(0, W + 0.4, 1.12), wallD);
    for (let a = -H; a <= H + 0.01; a += 4){
      S(new THREE.BoxGeometry(0.16, 1.1, 0.22).translate(a + 2, W + 0.5, 1.1), wall);
      if (s.gate && Math.abs(a) < 5.5) continue;
      S(roundBlock(0.5, W - 0.6, 0.55, { r: 0.12, batter: 0.16, lip: 0.08, seg: 1 }).translate(a, (W - 0.6) / 2, 0.25), wall);   // a buttress between the cells
      if (Math.round((a + H) / 4) % 3 === 1){ S(pennon(0.95, 3.4, 0.5).translate(a, 5.1, 0.86), cloth, flat); S(new THREE.RingGeometry(0.24, 0.38, 6).translate(a, 5.7, 0.89), bone, flat); S(new THREE.BoxGeometry(1.15, 0.12, 0.14).translate(a, 6.85, 0.86), gold); }
    }
    for (let a = -H + 2; a <= H - 2 + 0.01; a += 4){
      if (s.gate && Math.abs(a) < 5) continue;
      S(archFrame(1.8, 3.2, 0.3, 0.35).translate(a, 0.5, 0), wall); S(archPanel(1.8, 3.2).translate(a, 0.5, -0.1), dark, flat);
      for (let k = -0.6; k <= 0.61; k += 0.4) S(new THREE.BoxGeometry(0.09, 3.0, 0.09).translate(a + k, 1.95, 0.02), imp, flat);   // its bars
      S(new THREE.BoxGeometry(1.8, 0.14, 0.12).translate(a, 2.0, 0.04), imp, flat);
      S(new THREE.BoxGeometry(0.5, 0.16, 0.1).translate(a, 3.95, 0.42), red, flat);
      for (const q of [-0.75, 0, 0.75]){ S(new THREE.BoxGeometry(0.46, 1.6, 0.14).translate(a + q, 5.9, -0.12), imp, flat); S(new THREE.PlaneGeometry(0.22, 1.3).translate(a + q, 5.9, -0.03), slit, flat); }
    }
    if (s.gate){   // the GATEHOUSE: two leaves under a heavy arch, hazard teeth where they meet
      S(archFrame(8, 6.6, 0.7, 0.9), wall); S(archPanel(8, 6.6).translate(0, 0, 0.1), imp, flat);
      S(new THREE.BoxGeometry(0.16, 6.5, 0.1).translate(0, 3.25, 0.16), dark, flat);
      for (const q of [-1, 1]){ for (const y of [1.2, 2.7, 4.2]) S(new THREE.BoxGeometry(2.6, 0.9, 0.14).translate(q * 1.75, y, 0.16), wallD); for (let y = 0.7; y < 5.8; y += 0.8) S(new THREE.BoxGeometry(0.42, 0.3, 0.08).rotateZ(q * 0.6).translate(q * 0.32, y, 0.2), gold, flat);
        S(new THREE.BoxGeometry(0.3, 0.9, 0.2).translate(q * 5.1, 3, 0.3), red, flat); }
      K.pool(0, s.off - 3, 5, pal.red, 0.16);
    }
    S.done(-s.nx * s.off, 0, -s.nz * s.off, { ry: Math.atan2(s.nx, s.nz) });
  }

  // ---- the SEARCHLIGHT TOWERS: a battered shaft, a lit cabin under a wide cap, the beam laid across the yard ----
  for (const t of at.towers || []){
    const [shaft, cab] = t.parts, { x, z, h } = t, S = K.sheaf(); K.host = shaft;
    redraw(shaft, roundBlock(1.9, h, 1.9, { r: 0.4, batter: 0.4, lip: 0.1, seg: 2 }), wallD); redraw(cab, turned([[1.5, -0.8], [2.1, -0.4], [2.1, 0.2], [1.95, 0.3], [1.95, 1.3], [0, 1.3]], 8), imp);
    S(turned([[2.0, 0], [2.0, 0.75]], 8).translate(0, h + 1.15, 0), lamp, { flat: true, high: true }); S(turned([[2.6, 0], [2.6, 0.16], [0.9, 0.9], [0.5, 1.0], [0, 1.0]], 8).translate(0, h + 2.05, 0), wall, { high: true });
    S(new THREE.CylinderGeometry(0.05, 0.08, 3, 5).translate(0, h + 4.4, 0), imp, { flat: true, high: true }); S(new THREE.SphereGeometry(0.2, 8, 6).translate(0, h + 5.9, 0), red, { flat: true, high: true });
    for (let k = 0; k < 8; k++) S(new THREE.BoxGeometry(0.14, 0.8, 0.14).translate(0, h + 1.55, 2.02).rotateY((k + 0.5) / 8 * PI * 2), imp, { flat: true, high: true });
    for (const y of [3, 6.5, 9.5]) S(new THREE.BoxGeometry(3.8 - y * 0.05, 0.3, 3.8 - y * 0.05).translate(0, y, 0), wall);
    S.done(x, 0, z); K.pool(x - t.sx * 13, z - t.sz * 13, 4.6, pal.lamp, 0.24);
  }

  // ---- the CONTAINERS: corner posts, two bands of paint, locking bars on the doors ----
  for (const c of at.containers || []){
    const b = c.parts[0], S = K.sheaf(); K.host = b; drop(c.parts.slice(-2));
    for (const s of [-1, 1]){
      S(new THREE.BoxGeometry(c.hl * 2 + 0.12, 0.2, 0.2).translate(0, c.h - 0.08, s * 1.22), imp); S(new THREE.BoxGeometry(c.hl * 2 + 0.12, 0.22, 0.2).translate(0, 0.11, s * 1.22), imp);
      for (const e of [-1, 1]) S(new THREE.BoxGeometry(0.24, c.h, 0.24).translate(e * (c.hl - 0.06), c.h / 2, s * 1.2), imp);
      S(new THREE.PlaneGeometry(1.5, 0.8).rotateY(s > 0 ? 0 : PI).translate(-c.hl * 0.45, c.h * 0.6, s * 1.36), bone, { flat: true }); S(new THREE.RingGeometry(0.16, 0.28, 6).rotateY(s > 0 ? 0 : PI).translate(-c.hl * 0.45, c.h * 0.6, s * 1.375), imp, { flat: true });
      for (const q of [-0.75, -0.25, 0.25, 0.75]) S(new THREE.BoxGeometry(0.07, c.h - 0.5, 0.08).translate(s * (c.hl + 0.05), c.h / 2, q), gold, { flat: true });
      S(new THREE.BoxGeometry(0.2, 0.2, 2.4).translate(s * (c.hl - 0.04), c.h - 0.08, 0), imp);
    }
    S.done(c.x, c.y, c.z, { ry: c.ax ? 0 : PI / 2 });
  }

  // ---- the HOLDING PENS: footed partitions with a barred panel ----
  for (const p of at.pens || []){
    const b = p.parts[0], S = K.sheaf(); K.host = b; redraw(b, roundBlock(3.02, 1.3, 0.32, { r: 0.1, batter: 0.06, lip: 0.06, seg: 1 }), wall);
    for (let u = -2.7; u <= 2.71; u += 1.8) S(roundBlock(0.2, 1.36, 0.42, { r: 0.06, batter: 0.08, lip: 0.04, seg: 1 }).translate(u, 0.68, 0), imp);
    for (const s of [-1, 1]) for (const u of [-1.8, 0, 1.8]) S(new THREE.PlaneGeometry(1.1, 0.14).rotateY(s > 0 ? 0 : PI).translate(u, 0.9, s * 0.34), red, { flat: true });
    S.done(p.x, 0, p.z);
  }
  K.host = null;

  // ---- light on the deck: under the lamp posts, round the grates ----
  for (const [x, z] of at.posts || []) K.pool(x, z, 4.4, pal.lamp, 0.34);
  if (at.posts && at.posts.length) K.shafts(at.posts.map(([x, z]) => [x, 4.5, z, 2.6]), pal.lamp, 0.06);
  for (const [x, z] of at.grates || []) K.pool(x, z, 3.2, pal.shock, 0.3);
}
