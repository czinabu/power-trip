// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE IRON CITADEL'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/citadel.js): battlements on
   the walls, forged pillars, the furnace's gate behind the throne, long red banners, firelight on the flags. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { archFrame, turned } from '../shapes.js';

const PI = Math.PI;

export function remodelCitadel(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, size } = K;
  const iron = M(pal.iron), ironD = M(pal.ironD), rivet = M(pal.rivet), rust = M(pal.rust), gold = M(pal.gold), red = M(pal.cloth, THREE.DoubleSide), bone = M(pal.rivet, THREE.DoubleSide), fire = G(pal.fire);

  // ---- the WALLS: battlements along the top, a course of brass, tall slit windows with the furnace behind them ----
  (at.walls || []).forEach(w => {
    const p = size(w), long = p.width, turnY = w.rotation.y, x = w.position.x, z = w.position.z, l = [], slit = []; K.host = w;
    const inward = new THREE.Vector3(-x, 0, -z).normalize(), out = 1.03;
    for (let t = -long / 2 + 1; t < long / 2; t += 2.4) l.push(new THREE.BoxGeometry(1.4, 1.5, 0.7).translate(t, 13.3, 0));
    put(mergeGeometries(l), ironD, x + inward.x * 1.0, 0, z + inward.z * 1.0, { ry: turnY });
    put(new THREE.BoxGeometry(long, 0.35, 0.3), gold, x + inward.x * out, 10.6, z + inward.z * out, { ry: turnY }); put(new THREE.BoxGeometry(long, 0.9, 0.4), ironD, x + inward.x * out, 0.45, z + inward.z * out, { ry: turnY });
    if (z < -10 && Math.abs(x) < 5) return;                       // (the furnace's gate stands on the north wall)
    for (let t = -long / 2 + 6; t < long / 2 - 5; t += 8) slit.push(new THREE.PlaneGeometry(0.4, 2.8).rotateY(Math.atan2(inward.x, inward.z) - turnY).translate(t, 8.2, 0));
    put(mergeGeometries(slit), fire, x + inward.x * 1.05, 0, z + inward.z * 1.05, { ry: turnY, flat: true });
  });

  // ---- the FURNACE'S GATE: an iron arch round the eye, banners the height of the wall either side ----
  if (at.back && at.eye){
    const x = at.back.position.x, z = at.eye.position.z, y = at.eye.position.y; K.host = at.back;
    put(archFrame(9.2, 15.2, 1.1, 0.5), rust, x, 0, z - 0.1); put(archFrame(11.6, 16.6, 0.35, 0.6), gold, x, 0, z - 0.1);
    put(new THREE.TorusGeometry(4.35, 0.35, 5, 28), ironD, x, y, z + 0.1);
    const bars = []; for (let k = 0; k < 4; k++) bars.push(new THREE.BoxGeometry(8.6, 0.28, 0.2).rotateZ(k * PI / 4)); put(mergeGeometries(bars), ironD, x, y, z + 0.15); put(new THREE.CylinderGeometry(1.1, 1.1, 0.4, 8), gold, x, y, z + 0.2, { rx: PI / 2 });
    for (const s of [-1, 1]){ put(new THREE.PlaneGeometry(2.4, 13), red, x + s * 8.2, 10, z + 0.35, { flat: true }); put(new THREE.RingGeometry(0.6, 0.9, 6), bone, x + s * 8.2, 13, z + 0.4, { flat: true }); put(new THREE.BoxGeometry(2.8, 0.25, 0.3), gold, x + s * 8.2, 16.5, z + 0.35); }
    K.pool(x, z + 9, 13, pal.fire, 0.3);
  }

  // ---- the PILLARS: turned like cast iron, a banner on each one's inner face ----
  for (const m of at.pillars || []){
    const { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z, s = -Math.sign(x); K.host = m;
    redraw(m, turned([[r, -h / 2], [r, -h / 2 + 0.9], [r * 0.8, -h / 2 + 1.3], [r * 0.86, 0], [r * 0.78, h / 2 - 1.2], [r * 0.98, h / 2 - 0.5], [r * 0.98, h / 2], [0, h / 2]], 14));
    const fl = []; for (let k = 0; k < 8; k++) fl.push(new THREE.BoxGeometry(0.16, h - 3, 0.16).translate(0, 0, r * 0.84).rotateY(k / 8 * PI * 2)); put(mergeGeometries(fl), ironD, x, h / 2, z, { flat: true });
    put(new THREE.PlaneGeometry(1.2, 4.2), red, x + s * (r + 0.05), h * 0.6, z, { ry: s * PI / 2, flat: true }); put(new THREE.RingGeometry(0.28, 0.44, 6), bone, x + s * (r + 0.09), h * 0.6 + 0.9, z, { ry: s * PI / 2, flat: true }); put(new THREE.BoxGeometry(0.14, 0.16, 1.5), gold, x + s * (r + 0.05), h * 0.6 + 2.15, z);
    K.pool(x, z, 5, pal.fire, 0.24);
  }
  for (const m of at.fires || []) K.pool(m.position.x, m.position.z, 5, pal.fire, 0.34);
  for (const m of at.grates || []) for (const s of [-1, 1]){ put(new THREE.BoxGeometry(5.0, 0.1, 0.24), gold, m.position.x, 0.05, m.position.z + s * 2.4, { flat: true }); put(new THREE.BoxGeometry(0.24, 0.1, 5.0), gold, m.position.x + s * 2.4, 0.05, m.position.z, { flat: true }); }
  K.host = null; void iron; void rivet;
}
