// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ICE FRONT'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/icefront.js): the glacier as sheer
   banded ice under caps of snow, wind-cut seracs, the shield generator ribbed and lit, snow lying on what men left out. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, butte, turned, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelIceFront(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(71);
  const snow = M(pal.snow), ice = M(pal.ice), glac = M(pal.glacier), glacD = M(pal.glacierD), cap = M(pal.glacierCap), metal = M(pal.metal), metalD = M(pal.metalD), gold = M(pal.stripe), paint = M(pal.paint), rock = M(pal.rock), shield = G(pal.shield), lamp = G(pal.lamp);
  // icicles along a lip: n of them over `len`, hung from y
  const icicles = (len, n) => { const l = []; for (let k = 0; k < n; k++){ const h = 0.25 + R() * 0.7; l.push(new THREE.ConeGeometry(0.08, h, 4).rotateX(PI).translate((R() - 0.5) * len, -h / 2, 0)); } return mergeGeometries(l); };

  // ---- the GLACIER ----
  (at.glacier || []).forEach((g, i) => {
    const p = g.parts[0].position, x = p.x, z = p.z; drop(g.parts);
    const m = put(butte(1, g.h, i * 7 + 3, { slim: 0.15, flat: 1, skirt: 0.12, seg: 22 }), i % 3 ? glac : glacD, x, -1, z, { ry: g.ry, s: [g.r * 0.92, 1, g.w * 0.92] }); m.castShadow = false;
    const c = put(roundBlock(g.r * 0.62, 2.2, g.w * 0.62, { r: 5, batter: 1.2, lip: 0.9, seg: 3 }), cap, x, g.h - 0.6, z, { ry: g.ry, flat: true }); c.castShadow = false;
  });
  // ---- the SERACS ----
  (at.needles || []).forEach((n, i) => { const f = n.parts[0].position, x = f.x, z = f.z, y = f.y - n.h / 2; drop(n.parts); put(butte(n.r, n.h * 1.1, i * 13 + 9, { slim: 0.95, flat: 1, skirt: 0.32, seg: 16 }), i % 2 ? ice : glac, x, y, z); put(roundBlock(n.r * 0.5, 0.5, n.r * 0.5, { r: 0.6, batter: 0.15, lip: 0.2, seg: 2 }), cap, x, y + n.h * 1.09, z, { flat: true }); });

  // ---- the BERMS and barricades: packed snow rounded off (the bags stay), snow on the metal ----
  for (const w of at.field || []){
    const b = w.body, p = size(b); if (w.kind === 'bags' || !p || p.width == null) continue;
    const hx = p.width / 2, hz = p.depth / 2, h = p.height, x = b.position.x, z = b.position.z, plate = b.material.color.getHex() === pal.imperial; K.host = b;
    if (plate){ put(roundBlock(hx * 0.9, 0.2, hz * 0.8, { r: 0.3, batter: 0.1, lip: 0.14, seg: 2 }), snow, x, h + 0.2, z, { flat: true }); put(icicles(hx * 1.9, Math.round(hx * 3)), ice, x, h + 0.02, z + hz + 0.08, { flat: true }); continue; }
    drop(w.parts.slice(1)); redraw(b, roundBlock(hx + 0.06, h + 0.12, hz + 0.08, { r: 0.4, batter: 0.16, lip: 0.3, seg: 3 }), ice);
    put(roundBlock(hx - 0.02, 0.3, hz - 0.02, { r: 0.4, batter: 0.12, lip: 0.2, seg: 3 }), cap, x, h, z, { flat: true });
  }

  // ---- the SHIELD GENERATOR ----
  if (at.gen){
    const m = at.gen, { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z, fins = [], hoops = [], coils = []; K.host = m;
    redraw(m, turned([[r, -h / 2], [r, -h / 2 + 1.6], [r * 0.86, -h / 2 + 2.0], [r * 0.84, h * 0.18], [r * 0.94, h * 0.34], [r * 0.94, h / 2], [0, h / 2]], 20), metalD);
    for (let k = 0; k < 10; k++) fins.push(new THREE.BoxGeometry(0.22, h - 3.2, 0.42).translate(0, h / 2 + 0.6, r * 0.88).rotateY((k + 0.5) / 10 * PI * 2));
    for (const y of [2.9, 4.9, 6.7]) hoops.push(new THREE.TorusGeometry(r * 0.93, 0.13, 5, 24).rotateX(PI / 2).translate(0, y, 0));
    for (const [y, q] of [[h + 3.3, 0.85], [h + 4.2, 0.65], [h + 5.0, 0.48]]) coils.push(new THREE.TorusGeometry(q, 0.1, 5, 18).rotateX(PI / 2).translate(0, y, 0));
    put(mergeGeometries(fins), metal, x, 0, z); put(mergeGeometries(hoops), gold, x, 0, z); put(mergeGeometries(coils), shield, x, 0, z, { flat: true });
    const ribs = []; for (let k = 0; k < 5; k++) ribs.push(new THREE.TorusGeometry(3.03, 0.09, 4, 16, PI).rotateY(k / 5 * PI)); put(mergeGeometries(ribs), metalD, x, h, z, { flat: true });
    put(new THREE.SphereGeometry(3.06, 14, 4, 0, PI * 2, 0, PI * 0.2), snow, x, h, z, { flat: true });
    K.pool(x, z - r - 3, 8, pal.shield, 0.2);
  }
  // ---- the ION CANNON and the hangar's BLAST WALL ----
  if (at.cannon){ const m = at.cannon, { radiusBottom: r, height: h } = size(m), x = m.position.x, z = m.position.z, y = h + 2.2, band = []; K.host = m;
    for (const a of [-0.5, 0.5]) band.push(new THREE.TorusGeometry(3.3, 0.13, 5, 26).rotateY(PI / 2).translate(a, 0, 0)); band.push(new THREE.TorusGeometry(3.44, 0.12, 5, 26).rotateX(PI / 2)); put(mergeGeometries(band), paint, x, y, z);
    put(new THREE.SphereGeometry(3.46, 14, 4, 0, PI * 2, 0, PI * 0.17), snow, x, y, z, { flat: true }); put(new THREE.CylinderGeometry(r * 1.08, r * 1.12, 0.6, 14), gold, x, h * 0.55, z); }
  if (at.blast){ const m = at.blast, p = size(m), x = m.position.x, z = m.position.z, h = p.height, hx = p.width / 2, F = K.face(x, z, 0, -1, p.depth / 2), ribs = [], slats = []; K.host = m;
    for (let t = -hx + 0.6; t <= hx; t += 2.6) if (Math.abs(t) > 5.2) ribs.push(new THREE.BoxGeometry(0.5, h + 0.2, 0.5).translate(t, h / 2, 0)); F(mergeGeometries(ribs), metalD, 0, 0, 0.05);
    for (const s of [-1, 1]) F(new THREE.BoxGeometry(0.6, h, 0.7), gold, s * 5.3, h / 2, 0.05); F(new THREE.BoxGeometry(11.2, 0.5, 0.7), gold, 0, h - 1.2, 0.05);
    for (let t = -4; t <= 4; t += 2) slats.push(new THREE.BoxGeometry(0.16, 2.6, 0.1).translate(t, 0, 0)); F(mergeGeometries(slats), metalD, 0, 2.75, 0.06, { flat: true });
    put(roundBlock(hx * 0.98, 0.6, p.depth * 0.48, { r: 0.6, batter: 0.15, lip: 0.35, seg: 3 }), cap, x, h + 0.2, z, { flat: true }); F(icicles(hx * 1.9, 34), ice, 0, h, 0.12, { flat: true });
    K.pool(x, z - 4, 7, pal.lamp, 0.3); }
  // ---- the DOWNED WALKER, snowed over ----
  for (const w of at.hulks || []){ const b = w.parts[0], p = size(b); if (!p || !p.width) continue; K.host = b; redraw(b, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.7, batter: 0.32, lip: 0.5, seg: 3 }), metal);
    put(roundBlock(p.width * 0.34, 0.3, p.depth * 0.42, { r: 0.7, batter: 0.2, lip: 0.2, seg: 3 }), snow, b.position.x, p.height + 0.78, b.position.z, { flat: true }); }
  K.host = null; void rock; void lamp;
}
