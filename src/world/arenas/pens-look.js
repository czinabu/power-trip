// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TESSARIL'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/pens.js): fluted wet rock in the canyon,
   the prison wall in heavy plate with lit slits, banners and battlements, cells you can see into, lamplight in the rain. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, butte, pennon } from '../shapes.js';

const PI = Math.PI;

export function remodelPens(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop } = K, flat = { flat: true };
  const rock = M(pal.rock), rockD = M(pal.rockD), wall = M(pal.wall), wallD = M(pal.wallD), iron = M(pal.spire), stripe = M(pal.stripe), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(pal.bone, THREE.DoubleSide);
  const red = G(pal.red), cell = G(pal.cell), dark = G(pal.recess);

  // ---- the CRAGS of the canyon ----
  (at.crags || []).forEach((c, i) => { drop(c.parts); put(butte(c.r * 1.02, c.h, i * 19 + 7, { slim: 0.95, flat: 1, skirt: 0.22, seg: 22 }), i % 3 === 1 ? rockD : rock, c.x, 0, c.z); });

  // ---- the PRISON WALL: a dark footing, plated bays, a row of lit slits, teeth along the walk, the Inquisitors' banners ----
  for (const w of at.walls || []){
    const S = K.sheaf(), body = w.parts[0], { hx, h } = w, n = Math.round(hx * 2 / 4.3), step = hx * 2 / n; K.host = body; drop(w.parts.slice(2));
    S(new THREE.BoxGeometry(hx * 2, 1.3, 0.5).translate(0, 0.65, 0.95), wallD); S(new THREE.BoxGeometry(hx * 2, 0.5, 0.4).translate(0, h - 3.6, 0.95), wallD); S(new THREE.BoxGeometry(hx * 2, 0.16, 0.44).translate(0, 3.3, 0.94), stripe);
    for (let k = 0; k < n; k++){
      const u = -hx + (k + 0.5) * step;
      S(roundBlock(step * 0.42, 3.9, 0.2, { r: 0.12, batter: 0.03, lip: 0.05, seg: 1 }).translate(u, 5.6, 0.95), wall);
      S(roundBlock(step * 0.42, 1.7, 0.2, { r: 0.12, batter: 0.03, lip: 0.05, seg: 1 }).translate(u, 2.2, 0.95), wall);
      for (const q of [-0.9, 0, 0.9]) S(new THREE.BoxGeometry(0.26, 1.5, 0.08).translate(u + q, h - 5.2, 0.92), k % 3 === 1 ? cell : dark, flat);
      S(new THREE.BoxGeometry(step * 0.55, 1.0, 0.5).translate(u, h + 1.1, 1.0), wallD); S(roundBlock(0.3, 1.1, 0.5, { r: 0.1, batter: 0.1, lip: 0.05, seg: 1 }).translate(u, h - 0.5, 1.1), wallD);
    }
    S.done(w.x, 0, w.z);
  }
  (at.towers || []).forEach((t, i) => {
    const p = K.size(t), S = K.sheaf(), h = p.height; K.host = t; redraw(t, roundBlock(1.15, h, 0.75, { r: 0.2, batter: 0.2, lip: 0.1, seg: 1 }), wallD);
    S(roundBlock(1.35, 0.7, 0.95, { r: 0.15, batter: 0.02, lip: 0.15, seg: 1 }).translate(0, h, 0), wall); S(new THREE.ConeGeometry(0.75, 2.6, 4).rotateY(PI / 4).translate(0, h + 1.6, 0), iron);
    if (i % 2 === 0){ S(pennon(1.5, 5.6, 0.8).translate(0, 10.6, 0.82), cloth, flat); S(new THREE.RingGeometry(0.34, 0.54, 6).translate(0, 11.8, 0.85), bone, flat); S(new THREE.BoxGeometry(1.8, 0.16, 0.2).translate(0, 13.5, 0.8), iron); }
    S.done(t.position.x, 0, t.position.z);
  });
  for (const p of at.posts || []){ const q = K.size(p), S = K.sheaf(); K.host = p; redraw(p, roundBlock(1.0, q.height, 1.55, { r: 0.25, batter: 0.15, lip: 0.15, seg: 2 }), wallD); for (let y = 2; y < q.height - 3; y += 3.2) S(new THREE.BoxGeometry(0.16, 1.7, 0.08).translate(0, y + 0.8, 1.56), red, flat); S.done(p.position.x, 0, p.position.z); K.pool(p.position.x, p.position.z + 3, 4, pal.red, 0.24); }
  if (at.lintel){ const q = K.size(at.lintel); K.host = null; redraw(at.lintel, roundBlock(q.width / 2, q.height, q.depth / 2, { r: 0.2, batter: 0.04, lip: 0.2, seg: 1 }), wallD); }

  // ---- the CELL STACKS: a hood over each lit cell and bars across it, ribs up the face, a heavy arched door ----
  for (const s of at.stacks || []){
    const S = K.sheaf(), z = s.hz; K.host = s.body;
    for (let y = 5.5; y < s.h - 1.5; y += 2.6) for (let c = -2; c <= 2; c++){
      const u = c * 1.9; S(archFrame(0.95, 1.45, 0.13, 0.2).translate(u, y - 0.65, z), wallD); S(new THREE.PlaneGeometry(0.9, 1.1).translate(u, y - 0.05, z + 0.02), dark, flat);
      for (const b of [-0.2, 0, 0.2]) S(new THREE.BoxGeometry(0.05, 1.1, 0.05).translate(u + b, y, z + 0.12), iron, flat);
    }
    for (const e of [-1, 1]){ S(roundBlock(0.45, s.h, 0.45, { r: 0.1, batter: 0.06, lip: 0.05, seg: 1 }).translate(e * (s.hx - 0.1), s.h / 2, z - 0.05), wallD); S(new THREE.ConeGeometry(0.5, 2.4, 4).rotateY(PI / 4).translate(e * (s.hx - 0.1), s.h + 1.6, z - 0.2), iron); }
    S(archFrame(3.2, 4.3, 0.45, 0.35).translate(0, 0, z), wallD); S.done(s.x, 0, s.z);
    K.pool(s.x, s.z + z + 2, 4.5, pal.red, 0.26); K.pool(s.x, s.z + z + 6, 6, pal.cell, 0.2);
  }
  K.host = null;

  // ---- LIGHT: under the floodlights, round the pylons, along the droid's causeway ----
  for (const [x, z] of at.poles || []) K.pool(x, z, 6, pal.lamp, 0.36);
  if (at.poles && at.poles.length) K.shafts(at.poles.map(([x, z]) => [x, 8.4, z, 4.2]), pal.lamp, 0.07);
  for (const [x, z] of at.pylons || []) K.pool(x, z, 3.4, pal.shock, 0.3);
  const way = at.way || []; for (let i = 0; i < way.length - 1; i++) for (const t of [0.25, 0.75]) K.pool(way[i][0] + (way[i + 1][0] - way[i][0]) * t, way[i][1] + (way[i + 1][1] - way[i][1]) * t, 3.6, pal.guide, 0.14);
}
