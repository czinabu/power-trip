// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE OLD HOLDFAST'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/holdfast.js): the fort's old
   stones, a watchtower with a broken crown, cedars with real boughs, ferns along the walls, dawn light on the grass. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, cedar, merlons, agave, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelHoldfast(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(43);
  const stone = M(pal.stone), stoneD = M(pal.stoneD), moss = M(pal.moss), leaf = M(pal.leaf), leafL = M(pal.leafL), beskar = M(pal.beskar), dark = M(pal.recess), glow = G(pal.ember), wood = M(pal.wood);
  const cloth = pal.cloth.map(c => M(c, THREE.DoubleSide));

  // ---- the WALLS: weathered blocks, a cap of moss, ferns at the foot ----
  (at.walls || []).forEach((m, i) => {
    const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, x = m.position.x, z = m.position.z, alongX = hx > hz, long = Math.max(hx, hz);
    K.host = m;
    const ferns = [], caps = [];
    redraw(m, roundBlock(hx, h, hz, { r: 0.22, batter: 0.05, lip: 0.16, seg: 2 }));
    if (h > 1.5 && i % 3) caps.push(roundBlock(hx * 0.98, 0.3, hz * 1.02, { r: 0.3, batter: 0.02, lip: 0.2, seg: 2 }).translate(x, h - 0.05, z));
    if (h > 1.5 && i % 2){ const l = 0.5 + R() * 0.9; caps.push(new THREE.BoxGeometry(alongX ? long * 0.7 : hx * 2 + 0.08, l, alongX ? hz * 2 + 0.08 : long * 0.7).translate(x + (alongX ? (R() - 0.5) * long * 0.5 : 0), h - l / 2, z + (alongX ? 0 : (R() - 0.5) * long * 0.5))); }   // moss hanging down the face
    for (const s of [-1, 1]) if (R() < 0.55){ const t = (R() - 0.5) * long * 1.6, o = 0.75; ferns.push(agave(0.6 + R() * 0.35, i * 2 + s + 9, 9).translate(x + (alongX ? t : s * o), 0, z + (alongX ? s * o : t))); }
    for (const g of caps) put(g, moss, 0, 0, 0, { flat: true });
    for (const g of ferns) put(g, leafL, 0, 0, 0, { flat: true });
  });
  K.host = null;

  // ---- the GATE: posts with capstones, the clan's banners ----
  for (const m of at.posts || []){
    const { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z; K.host = m;
    redraw(m, roundBlock(r * 0.9, h, r * 0.9, { r: 0.2, batter: 0.08, lip: 0.1, seg: 2 }));
    put(roundBlock(r * 1.15, 0.5, r * 1.15, { r: 0.2, batter: 0.05, lip: 0.15, seg: 2 }), stone, x, h - 0.2, z);
    for (const s of [-1, 1]){ put(new THREE.PlaneGeometry(1.15, 2.8), cloth[0], x, 3.2, z + s * (r * 0.9 + 0.06), { ry: s > 0 ? 0 : PI, flat: true }); put(new THREE.RingGeometry(0.24, 0.38, 16), M(pal.bone, THREE.DoubleSide), x, 3.7, z + s * (r * 0.9 + 0.09), { ry: s > 0 ? 0 : PI, flat: true }); }
  }

  // ---- the WATCHTOWER ----
  if (at.tower){
    const m = at.tower, { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z; K.host = m;
    redraw(m, new THREE.LatheGeometry([[r, -h / 2], [r * 0.97, -h / 2 + 1], [r * 0.93, h * 0.28], [r * 0.99, h * 0.36], [r * 0.99, h / 2], [0, h / 2]].map(p => new THREE.Vector2(...p)), 20));
    put(merlons(r * 0.99, 1.3, 11, 6, 0.3), stone, x, h, z);
    drop([at.towerDoor]);
    put(archPanel(1.6, 2.9), dark, x, 0, z - r - 0.04, { ry: PI, flat: true }); put(archFrame(1.6, 2.9, 0.4, 0.4), stoneD, x, 0, z - r + 0.25, { ry: PI });
    for (const [a, y] of [[0.7, 5], [-0.8, 6.3], [2.3, 5.6], [-2.4, 4.6], [3.1, 6.8]]) put(archPanel(0.5, 1.3), a > 0 ? glow : dark, x - Math.sin(a) * r * 0.965, y, z - Math.cos(a) * r * 0.965, { ry: PI + a, flat: true });
    const ivy = []; for (let k = 0; k < 9; k++){ const a = 3.7 + k * 0.2, l = 1.2 + Math.pow(R(), 2) * 7; ivy.push(new THREE.PlaneGeometry(0.72, l).translate(0, h * 0.86 - l / 2, r + 0.05).rotateY(a)); }
    put(mergeGeometries(ivy), moss, x, 0, z, { flat: true });
  }

  // ---- the CEDARS ----
  (at.trees || []).forEach((t, i) => { redraw(t.low, cedar(t.r * 1.12, t.h, i * 3 + 1, 4), i % 3 ? leaf : leafL); t.low.position.y = t.y; t.low.rotation.y = i; drop([t.high]); });

  // ---- firelight ----
  for (const m of at.fires || []){ K.pool(m.position.x, m.position.z, 4.2, pal.fire, 0.3); K.host = m; put(new THREE.TorusGeometry(size(m).radiusTop * 1.02, 0.08, 4, 12).rotateX(PI / 2), beskar, m.position.x, size(m).height - 0.1, m.position.z); }
  K.host = null; void wood;
}
