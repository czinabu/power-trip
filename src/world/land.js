// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* LAND: backdrop pieces drawn with real shapes (world/shapes.js), for the worlds that have had their look redone. Listed in
   a theme's backdrop like any other kind (world/backdrop.js builds them, keeps them out of the play space, and bakes them).
     buttes  wind-cut tablelands: az (angles) or count, r (half-widths out), h, w (radius, m), slim, colors
     arch    one natural rock arch: az, r, span, h, thick, color
     souk    a desert town packed round the edge: soft-cornered houses, domes, wind towers, arched doors: gap, colors, domes…
     palms   clumps of palms just past the edge: az, r, h, bark, leaf */

import * as THREE from 'three';
import { roundBlock, archPanel, butte, rockArch, palm } from './shapes.js';

const PI = Math.PI, one = (R, v) => Array.isArray(v) ? v[0] + R() * (v[1] - v[0]) : v;
export const LAND = {
  buttes(grp, o, half, R, K){
    (o.az || K.angles(o.count, R, o.skip)).forEach((a, i) => {
      const [x, z] = K.P(a, half * one(R, o.r)), w = one(R, o.w), h = one(R, o.h), n0 = grp.children.length;
      const m = K.mat(o.colors[i % o.colors.length]);
      K.put(grp, butte(w, h, i * 37 + (o.seed || 5), { slim: one(R, o.slim ?? 0.3), flat: 0.65 + R() * 0.3 }), m, x, -0.5, z, 0, R() * PI, 0);
      if (o.spur && R() < o.spur) K.put(grp, butte(w * 0.35, h * (0.5 + R() * 0.3), i * 53 + 2, { slim: 0.9, seg: 18 }), m, x + (R() - 0.5) * w * 2.6, -0.5, z + (R() - 0.5) * w * 1.6);
      K.keepOut(K.since(grp, n0));
    });
  },
  arch(grp, o, half, R, K){
    const [x, z] = K.P(o.az, half * o.r);
    K.put(grp, rockArch(o.span, o.h, o.thick, o.seed || 3), K.mat(o.color), x, -1, z, 0, Math.atan2(-Math.cos(o.az), -Math.sin(o.az)) + (o.turn || 0), 0);
  },
  souk(grp, o, half, R, K){
    const [lx, lz] = K.lim(), gap = o.gap ?? 7, street = o.streets ?? 10, pick = l => l[Math.floor(R() * l.length)];
    const rec = K.mat(o.recess ?? 0x3a2430), beam = K.mat(o.beam ?? 0x6a4028);
    for (let row = 0; row < (o.rows ?? 2); row++) for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]){
      const along = nz ? lx : lz, edge = nz ? lz : lx, ry = Math.atan2(-nx, -nz);
      for (let u = -along - gap - 6 - row * 8; u < along + gap + 6 + row * 8;){
        const w = one(R, o.w), d = one(R, o.d ?? o.w), h = one(R, o.h) * (1 + row * 0.35);
        if (Math.abs(u + w / 2) < street / 2 + w / 2 || R() < 0.08){ u += w * 0.6; continue; }
        const c = u + w / 2, off = edge + gap + d / 2 + row * 12 + R() * 2.5;
        const h0 = new THREE.Group(); h0.position.set(nz ? c : nx * off, 0, nz ? nz * off : c); h0.rotation.y = ry; grp.add(h0);
        const m = K.mat(pick(o.colors)), put = (g, mt, x, y, z, ro) => { const q = K.put(h0, g, mt, x, y, z); if (ro) q.rotation.y = ro; return q; };
        const flat = q => { q.userData.noOutline = true; return q; };
        put(roundBlock(w / 2, h, d / 2, { r: 0.9, batter: 0.3, lip: 0.35, seg: 3 }), m, 0, h / 2, 0);
        const t = R();
        if (t < o.domes){ const r = Math.min(w, d) * 0.36; put(new THREE.CylinderGeometry(r * 1.04, r * 1.1, 0.7, 14), m, 0, h + 0.3, 0); put(new THREE.SphereGeometry(r, 14, 6, 0, PI * 2, 0, PI / 2), K.mat(pick(o.domeColors)), 0, h + 0.6, 0).scale.y = 0.9; }
        else if (t < o.domes + (o.towers ?? 0.2)){   // a wind tower: slots near its top to catch the breeze
          const th = h * (0.7 + R() * 0.6), tw = 1.1 + R() * 0.5, tx = (R() - 0.5) * (w - 3);
          put(roundBlock(tw, th, tw, { r: 0.35, batter: 0.15, seg: 2 }), m, tx, h + th / 2, 0);
          for (const s of [-0.4, 0.4]) flat(put(new THREE.BoxGeometry(0.4, th * 0.34, 0.1), rec, tx + s * tw, h + th * 0.7, tw - 0.08));
        } else if (t < 0.85) put(roundBlock(w * 0.3, h * 0.55, d * 0.32, { r: 0.6, batter: 0.2, seg: 3 }), K.mat(pick(o.colors)), (R() - 0.5) * w * 0.3, h * 1.27, 0);
        // the face toward the square: a door, windows, a line of beam ends
        if (row === 0){
          const dx = (R() - 0.5) * w * 0.4, face = d / 2 - 0.02;
          flat(put(archPanel(1.7, 3.0), R() < 0.5 ? K.mat(pick(o.doors)) : rec, dx, 0, face + 0.03));
          for (let y = h > 5 ? 1.6 : 2; y < h - 1.4; y += 3) for (let q = -w / 2 + 1.6; q < w / 2 - 1.2; q += 2.4) if ((y > 3.4 || Math.abs(q - dx) > 1.7) && R() < 0.6) flat(put(archPanel(0.8, 1.3), rec, q, y, face - 0.3 * y / h + 0.05));
          for (let q = -w / 2 + 1.3; q < w / 2 - 1; q += 1.3) flat(put(new THREE.BoxGeometry(0.22, 0.22, 0.7), beam, q, h - 0.75, face - 0.05));
        }
        h0.updateMatrixWorld(true); K.keepOut([h0]);
        u += w + R() * 1.2;
      }
    }
  },
  palms(grp, o, half, R, K){
    for (const a of o.az){
      const [x, z] = K.P(a, half * o.r), k = Math.max(1, (half + 9.5) / Math.max(Math.abs(x), Math.abs(z)));   // (off the corner of the square, the crowns clear of the play space)
      for (let i = 0; i < 2 + R() * 2; i++){
        const h = one(R, o.h), p = palm(h, Math.floor(a * 90) + i * 7 + 50), px = x * k + (R() - 0.5) * 5, pz = z * k + (R() - 0.5) * 5;
        K.put(grp, p.trunk, K.mat(o.bark), px, 0, pz); K.put(grp, p.crown, K.mat(o.leaf), px, 0, pz);
      }
    }
  },
};
