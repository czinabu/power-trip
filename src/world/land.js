// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* LAND: backdrop pieces drawn with real shapes (world/shapes.js), for the worlds that have had their look redone. Listed in
   a theme's backdrop like any other kind (world/backdrop.js builds them, keeps them out of the play space, and bakes them).
     buttes  wind-cut tablelands: az (angles) or count, r (half-widths out), h, w (radius, m), slim, colors
     arch    one natural rock arch: az, r, span, h, thick, color
     souk    a desert town packed round the edge: soft-cornered houses, domes, wind towers, arched doors: gap, colors, domes, open (sides with no houses: 'n' −z, 's' +z, 'e' +x, 'w' −x)…
     saltworks, waymarks, litter   what lies just past the edge (world/salt.js)
     ranges, rulers, leviathan, pinnacles   how big the world is, in metres (world/scale.js, data/scale.js)
     palms   clumps of palms just past the edge: az, r, h, bark, leaf
     peaks   ridged mountains under snow: count, r, h, w, colors, snow, line (where the snow starts, 0..1)
     pines   a belt of conifers past the edge: count, r, h, bark, colors
     hulk    a wedge of a warship run aground, broadside on, sunk in the sand (a Republic
             cruiser, from the Clone Wars): az, r, len, color, color2, dark, mark (its paint), sand, flip */

import { qualityLevel } from '../engine/quality.js';
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roundBlock, archPanel, butte, rockArch, palm, peak, cedar } from './shapes.js';

import { SALT } from './salt.js';
import { SCALE } from './scale.js';
import { buildTythonVistas } from './tython-vistas.js';

const PI = Math.PI, one = (R, v) => Array.isArray(v) ? v[0] + R() * (v[1] - v[0]) : v;
export const LAND = {
  ...SALT, ...SCALE,
  tythonVistas(grp, o, half, R, K){ buildTythonVistas(grp, o, half, K.lim()[1]); },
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
      if ((o.open || []).includes(nx > 0 ? 'e' : nx < 0 ? 'w' : nz > 0 ? 's' : 'n')) continue;   // (a side left open: you see out across the land)
      const along = nz ? lx : lz, edge = nz ? lz : lx, ry = Math.atan2(-nx, -nz);
      for (let u = -along - gap - 6 - row * 8; u < along + gap + 6 + row * 8;){
        const w = one(R, o.w), d = one(R, o.d ?? o.w), h = one(R, o.h) * (1 + row * 0.35);
        if (Math.abs(u + w / 2) < street / 2 + w / 2 || R() < 0.08){ u += w * 0.6; continue; }
        const c = u + w / 2, off = edge + gap + d / 2 + row * 12 + R() * 2.5;
        const h0 = new THREE.Group(); h0.position.set(nz ? c : nx * off, 0, nz ? nz * off : c); h0.rotation.y = ry; grp.add(h0);
        const m = K.mat(pick(o.colors)), put = (g, mt, x, y, z, ro) => { const q = K.put(h0, g, mt, x, y, z); if (ro) q.rotation.y = ro; return q; };
        const flat = q => { q.userData.noOutline = true; return q; };
        put(roundBlock(w / 2, h, d / 2, { r: 0.9, batter: 0.3, lip: 0.35, seg: o.backs ? 2 : 3 }), m, 0, h / 2, 0);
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
          for (let y = h > 5 ? 1.6 : 2; y < h - 1.4; y += 3) for (let q = -w / 2 + 1.6; q < w / 2 - 1.2; q += 2.4) if ((y > 3.4 || Math.abs(q - dx) > 1.7) && R() < 0.6 && !(o.backs && y < 6)) flat(put(archPanel(0.8, 1.3, o.backs ? 3 : undefined), rec, q, y, face - 0.3 * y / h + 0.05));
          if (!o.backs) for (let q = -w / 2 + 1.3; q < w / 2 - 1; q += 1.3) flat(put(new THREE.BoxGeometry(0.22, 0.22, 0.7), beam, q, h - 0.75, face - 0.05));
        }
        else if (o.backs && qualityLevel() !== 'low') for (let y = h * 0.5; y < h - 2; y += 3.4) for (let q = -w / 2 + 2; q < w / 2 - 1.4; q += 3.1) flat(put(archPanel(1.0, 1.7, 3), rec, q, y, d / 2 - 0.3 * y / h + 0.03));   // (over a wide map the row behind shows its upper floors)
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
  peaks(grp, o, half, R, K){
    (o.az || K.angles(o.count, R, o.skip)).forEach((a, i) => {
      const [x, z] = K.P(a, half * one(R, o.r)), w = one(R, o.w), h = one(R, o.h), p = peak(w, h, i * 41 + (o.seed || 3), o.line ?? 0.5), ry = R() * PI * 2, n0 = grp.children.length;
      K.put(grp, p.rock, K.mat(o.colors[i % o.colors.length]), x, -1, z, 0, ry, 0); K.put(grp, p.snow, K.mat(o.snow), x, -1, z, 0, ry, 0);
      K.keepOut(K.since(grp, n0));
    });
  },
  pines(grp, o, half, R, K){   // (one mesh a colour: a belt is a couple of draw calls)
    const [lx, lz] = K.lim(), crowns = o.colors.map(() => []), trunks = [];
    for (let i = 0; i < o.count; i++){
      const a = (i + R() * 0.8) / o.count * PI * 2, h = one(R, o.h), w = h * (0.2 + R() * 0.05), f = Math.max(Math.abs(Math.cos(a)) / (lx + w + 3), Math.abs(Math.sin(a)) / (lz + w + 3));   // (clear of the square's sides, crowns and all)
      if ((o.skip || []).some(([q, d]) => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < d)) continue;
      const d = 1 / f + R() * R() * half * (o.deep ?? 0.8), x = Math.cos(a) * d, z = Math.sin(a) * d;
      crowns[i % crowns.length].push(cedar(w, h * 0.88, i + 5, h > 13 ? 5 : 4).rotateY(R() * 6).translate(x, h * 0.12, z)); trunks.push(new THREE.CylinderGeometry(w * 0.09, w * 0.14, h * 0.4, 6).toNonIndexed().translate(x, h * 0.2 - 0.3, z));
    }
    crowns.forEach((l, i) => l.length && K.put(grp, mergeGeometries(l), K.mat(o.colors[i]), 0, 0, 0)); const t = mergeGeometries(trunks); t.deleteAttribute('uv'); K.put(grp, t, K.mat(o.bark), 0, 0, 0);
  },
  hulk(grp, o, half, R, K){
    const [x, z] = K.P(o.az, half * o.r), L = o.len, W = L * 0.24, H = L * 0.085, g = new THREE.Group(), h = new THREE.Group(), n0 = grp.children.length;
    g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z) + (o.flip ? PI : 0); grp.add(g); g.add(h);
    h.position.y = L * 0.045; h.rotation.set(o.flip ? -0.2 : 0.2, 0, o.pitch ?? -0.1);            // the bow dug in, the near side down
    const m = K.mat(o.color), m2 = K.mat(o.color2), dk = K.mat(o.dark), V = (a, b, c) => new THREE.Vector3(a * L, b, c), solid = l => { const q = new ConvexGeometry(l); q.deleteAttribute('uv'); return q; };
    // one wedge in plan, `a` its stern, `b` its bow, from y0 up to y1, drawn in toward the top
    const wedge = (a, b, w, y0, y1, k = 0.8) => solid([V(b, y0, 0), V(a, y0, w), V(a, y0, -w), V(a + (b - a) * (1 - k) * 0.4, y1, w * k), V(a + (b - a) * (1 - k) * 0.4, y1, -w * k), V(a + (b - a) * k, y1, 0)]);
    K.put(h, wedge(-0.5, 0.5, W, 0, H, 0.72), m, 0, 0, 0); K.put(h, wedge(-0.49, 0.48, W * 0.98, -H * 0.18, 0, 1.0), dk, 0, 0, 0); K.put(h, wedge(-0.5, 0.5, W, -H, -H * 0.18, 1.0), m2, 0, 0, 0);
    // the Republic's: a flight deck down the spine, open to the dark, painted along both sides, and two towers side by side aft
    const red = K.mat(o.mark ?? o.color2), slab = (len, high, wide) => new THREE.BoxGeometry(L * len, H * high, W * wide);
    K.put(h, wedge(-0.46, 0.34, W * 0.5, H * 0.7, H * 1.3, 0.85), m2, 0, 0, 0);
    K.put(h, slab(0.5, 0.12, 0.13), dk, -L * 0.12, H * 1.3, 0);
    for (const s of [-1, 1]){
      K.put(h, slab(0.5, 0.2, 0.05), red, -L * 0.12, H * 1.34, s * W * 0.1);
      K.put(h, slab(0.2, 0.5, 0.2), m, -L * 0.33, H * 1.5, s * W * 0.24);                         // the block a tower stands on
      K.put(h, slab(0.036, 1.7, 0.1), m2, -L * 0.36, H * 2.4, s * W * 0.24);
      K.put(h, slab(0.075, 0.5, 0.28), m, -L * 0.352, H * 3.4, s * W * 0.24); K.put(h, slab(0.077, 0.14, 0.285), red, -L * 0.352, H * 3.72, s * W * 0.24);
    }
    for (const s of [-0.55, 0, 0.55]) K.put(h, new THREE.CylinderGeometry(H * 0.62, H * 0.5, L * 0.05, 12, 1), dk, -L * 0.52, 0, s * W, 0, 0, PI / 2);
    // the sand it ploughed up, along both sides
    for (let i = 0; i < 7; i++) K.put(grp, new THREE.SphereGeometry(1, 12, 5, 0, PI * 2, 0, PI / 2), K.mat(o.sand), x + Math.cos(g.rotation.y) * (i / 6 - 0.45) * L * 1.05, -0.4, z - Math.sin(g.rotation.y) * (i / 6 - 0.45) * L * 1.05, 0, R() * 3, 0, [L * (0.13 + R() * 0.05), L * (0.035 + R() * 0.035), L * (0.12 + R() * 0.04)]);
    K.keepOut(K.since(grp, n0));
  },
};
