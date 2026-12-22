// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GRASS SEA'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/grassland.js, on Lothal only):
   Lothal's great cones of banded rock, soft-cornered ridges, the outpost in cold Imperial plate with its lights and banners,
   the gunship on its pad with a proper hull. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, pennon } from '../shapes.js';
import { plainRocks, walkerHull } from './ironroad-look.js';

const PI = Math.PI;

export function remodelGrassSea(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K;
  const stone = M(pal.stone), stoneD = M(pal.stoneD), imp = M(pal.imperial), plate = M(pal.plate), metal = M(pal.metal), red = M(pal.cloth, THREE.DoubleSide), bone = M(pal.ship, THREE.DoubleSide), mark = M(pal.shipMark), glow = G(pal.strip), dark = G(0x2a2c40);

  plainRocks(K, at, stone, stoneD);
  walkerHull(K, at, metal);

  // ---- the OUTPOST'S WALLS: plate over a dark footing, a strip of light under the coping, a banner on every other bay ----
  for (const w of at.field || []){
    const b = w.body, p = size(b); if (w.kind !== 'buttress' || !p || p.width == null || p.height < 2.4) continue;
    const x = b.position.x, z = b.position.z, h = p.height, long = (w.ax ? p.width : p.depth) / 2, t = (w.ax ? p.depth : p.width) / 2, turn = w.ax ? 0 : PI / 2, S = K.sheaf(); K.host = b;
    drop(w.parts.slice(1)); redraw(b, new THREE.BoxGeometry(p.width, h, p.depth), imp);
    S(roundBlock(long + 0.1, 0.4, t + 0.16, { r: 0.12, batter: 0.04, lip: 0.1, seg: 1 }).translate(0, h - 0.04, 0), plate);
    S(new THREE.BoxGeometry(long * 2 + 0.1, 0.45, t * 2 + 0.24).translate(0, 0.22, 0), plate);
    const n = Math.max(2, Math.round(long * 2 / 3.2)), step = long * 2 / n;
    for (let k = 0; k <= n; k++) S(roundBlock(0.3, h - 0.1, t + 0.2, { r: 0.08, batter: 0.12, lip: 0.05, seg: 1 }).translate(-long + 0.28 + k / n * (long * 2 - 0.56), h / 2 - 0.05, 0), plate);
    for (let k = 0; k < n; k++) for (const s of [-1, 1]){
      const u = -long + (k + 0.5) * step, F = (g, y, out) => g.rotateY(s > 0 ? 0 : PI).translate(u, y, s * (t + out));
      S(F(new THREE.PlaneGeometry(step - 1.0, 0.1), h - 0.42, 0.03), glow, { flat: true });
      if (k % 2 === 0 && w.ax){ S(F(pennon(0.95, 1.45, 0.3), 1.4, 0.07), red, { flat: true }); S(F(new THREE.RingGeometry(0.19, 0.3, 6), 1.62, 0.09), bone, { flat: true }); }
      else S(F(new THREE.BoxGeometry(step - 1.3, 0.8, 0.1), 1.2, 0.03), plate);
    }
    S.done(x, 0, z, { ry: turn });
  }

  // ---- the command BUNKER ----
  if (at.bunker){
    const b = at.bunker, p = size(b), x = b.position.x, z = b.position.z, hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(); K.host = b;
    redraw(b, roundBlock(hx, h, hz, { r: 0.7, batter: 0.14, lip: 0.2, seg: 3 }), imp);
    S(archFrame(3.0, 2.9, 0.35, 0.3), plate); S(archPanel(3.0, 2.9).translate(0, 0, 0.14), dark, { flat: true }); S(new THREE.PlaneGeometry(1.5, 0.14).translate(0, 2.2, 0.16), glow, { flat: true });
    for (const s of [-1, 1]){ S(pennon(1.3, 2.4, 0.45).translate(s * 3.8, 1.9, 0.16), red, { flat: true }); S(new THREE.RingGeometry(0.27, 0.43, 6).translate(s * 3.8, 2.25, 0.19), bone, { flat: true }); }
    S.done(x, 0, z + hz); K.pool(x, z + hz + 3, 6, pal.lamp, 0.26);
  }

  // ---- the GUNSHIP: rounded hull and wings, a canopy, a swept fin ----
  if (at.ship){
    const [bay, nose, glass, spine] = at.ship; K.host = bay;
    const soft = (m, r, mat) => { const p = size(m); if (p && p.width) redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r, batter: 0.24, lip: 0.4, seg: 3 }), mat); };
    soft(bay, 0.6); soft(nose, 0.7);
    redraw(glass, new THREE.SphereGeometry(1, 14, 8).scale(1.15, 0.55, 1.0));
    redraw(spine, roundBlock(0.7, 0.34, 4.5, { r: 0.3, batter: 0.1, lip: 0.14, seg: 2 }));
    const x = bay.position.x, z = bay.position.z, S = K.sheaf();
    for (const s of [-1, 1]){ S(archFrame(1.8, 1.9, 0.14, 0.1).rotateY(s * PI / 2).translate(s * 2.12, 0.3, 0.6), mark); S(archPanel(1.8, 1.9).rotateY(s * PI / 2).translate(s * 2.2, 0.3, 0.6), dark, { flat: true });
      S(new THREE.TorusGeometry(0.52, 0.09, 5, 14).translate(s * 5.6, 1.5, 2.4), mark); S(new THREE.CylinderGeometry(0.4, 0.58, 0.6, 12).rotateX(-PI / 2).translate(s * 5.6, 1.5, -0.8), metal); }
    S.done(x, 0, z);
    for (const s of [-1, 1]) K.pool(x + s * 9, z, 4, pal.lamp, 0.2);
  }
  K.host = null;
}
