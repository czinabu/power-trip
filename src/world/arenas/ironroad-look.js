// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE IRON ROAD'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/grassland.js, on Duren only):
   needles and mesas of wind-cut slag, tumbled ridges, the outpost's walls with battlements, banners and firelight. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, butte } from '../shapes.js';

const PI = Math.PI;

/* the plan's wild ground (the Grass Sea's own look uses it too): the needles, giants and mesas as wind-cut rock, the broken
   ridges heaved up in soft-cornered blocks */
export function plainRocks(K, at, stone, stoneD, slim = 0.95){
  const { put, redraw, drop, size } = K;
  (at.needles || []).forEach((n, i) => {
    const f = n.parts[0], x = f.position.x, z = f.position.z; drop(n.parts); K.host = null;
    if (n.mesa) put(butte(n.r * 1.05, n.h, i * 17 + 3, { slim: 0.25, flat: 0.85, skirt: 0.5 }), i % 2 ? stone : stoneD, x, -0.5, z);
    else put(butte(n.r * 1.0, n.h * 1.1, i * 13 + 5, { slim: n.r > 3 ? slim - 0.15 : slim, flat: 1, skirt: 0.32, seg: n.r > 3 ? 28 : 18 }), i % 3 === 1 ? stoneD : stone, x, 0, z);
  });
  (at.field || []).forEach((w, i) => {
    const b = w.body, p = size(b); if (w.kind !== 'jag' || !p || p.width == null) return;
    const [cap, ...bits] = w.parts.slice(1); drop([cap]); K.host = b;
    redraw(b, roundBlock(p.width / 2 + 0.08, p.height + 0.14, p.depth / 2 + 0.1, { r: 0.4, batter: 0.16, lip: 0.24, seg: 2 }), i % 3 ? stone : stoneD);
    for (const m of bits){ const q = size(m); redraw(m, roundBlock(q.width / 2, q.height + 0.12, q.depth / 2, { r: 0.24, batter: 0.1, lip: 0.14, seg: 2 }), stone); }
  });
  K.host = null;
}
/* the DOWNED WALKER's hull */
export function walkerHull(K, at, metal){
  for (const w of at.hulks || []){ const b = w.parts[0], p = K.size(b); if (p && p.width) K.redraw(b, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.7, batter: 0.32, lip: 0.5, seg: 3 }), metal); }
}

export function remodelIronRoad(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, size } = K;
  const stone = M(pal.stone), stoneD = M(pal.stoneD), imp = M(pal.imperial), metal = M(pal.metal), gold = M(pal.stripe), red = M(pal.cloth, THREE.DoubleSide), bone = M(0xd8ccc4, THREE.DoubleSide), fire = G(pal.fire);

  // ---- the needles, the giants, the mesas and the ridges of heaved slag ----
  plainRocks(K, at, stone, stoneD);

  (at.field || []).forEach(w => {
    const b = w.body, x = b.position.x, z = b.position.z, p = size(b); if (!p || p.width == null) return;
    const hx = p.width / 2, hz = p.depth / 2, h = p.height; K.host = b;
    // the OUTPOST'S WALLS: battlements, fire behind the slits, a banner on every other bay
    if (w.kind === 'buttress' && h > 2.4 && hx + hz > 5){
      const long = w.ax ? hx : hz, turn = w.ax ? 0 : PI / 2, m = [], slit = [], n = Math.floor(long * 2 / 1.7);
      for (let k = 0; k < n; k++) m.push(new THREE.BoxGeometry(0.95, 0.55, 0.5).translate(-long + (k + 0.5) * long * 2 / n, h + 0.4, 0));
      put(mergeGeometries(m), imp, x, 0, z, { ry: turn });
      for (let t = -long + 3.2; t < long - 2; t += 3.2) for (const s of [-1, 1]) slit.push(new THREE.PlaneGeometry(1.5, 0.2).rotateY(s > 0 ? 0 : PI).translate(t, h * 0.74, s * 0.57));
      if (slit.length) put(mergeGeometries(slit), fire, x, 0, z, { ry: turn, flat: true });
      if (w.ax) for (let t = -long + 3.2, k = 0; t < long - 2; t += 3.2, k++) if (k % 2 === 0){ put(new THREE.PlaneGeometry(1.0, 1.9), red, x + t, h - 0.75, z + 0.78, { flat: true }); put(new THREE.RingGeometry(0.2, 0.31, 6), bone, x + t, h - 0.55, z + 0.8, { flat: true }); put(new THREE.BoxGeometry(1.25, 0.12, 0.16), gold, x + t, h + 0.2, z + 0.76); }
      if (w.ax) for (const s of [-1, 1]) K.pool(x + s * (long - 0.8), z + 2, 4, pal.fire, 0.26);
    }
  });

  // ---- the BUNKER at the end of the road ----
  if (at.bunker){
    const b = at.bunker, p = size(b), x = b.position.x, z = b.position.z, hx = p.width / 2, hz = p.depth / 2, h = p.height; K.host = b;
    redraw(b, roundBlock(hx, h, hz, { r: 0.7, batter: 0.14, lip: 0.2, seg: 3 }));
    const F = K.face(x, z, 0, 1, hz); F(archFrame(3.2, 3.0, 0.35, 0.3), gold, 0, 0, -0.08); F(archPanel(3.2, 3.0), G(0x2c1c26), 0, 0, 0.06, { flat: true }); F(new THREE.BoxGeometry(1.5, 0.14, 0.1), fire, 0, 2.2, 0.06, { flat: true });
    for (const s of [-1, 1]){ F(new THREE.PlaneGeometry(1.3, 2.6), red, s * 3.7, 1.9, 0.14, { flat: true }); F(new THREE.RingGeometry(0.28, 0.44, 6), bone, s * 3.7, 2.3, 0.17, { flat: true }); }
    K.pool(x, z + hz + 3, 7, pal.fire, 0.3);
  }

  K.host = null;
  walkerHull(K, at, metal);
}
