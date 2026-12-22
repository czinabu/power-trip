// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE MELTWORKS' LOOK (world/remodel.js runs it over the finished layout of world/arenas/foundry.js, on Caldus only): a
   blast furnace under its hood, a crane rail from girder to girder with ladles and small helmets hung along it, snow and
   icicles on whatever the furnace doesn't warm, molten light on the deck. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, turned, lattice, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelMeltworks(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw } = K, R = rng(61);
  const metal = M(pal.metal), metalD = M(pal.metalD), rust = M(pal.rust), gold = M(pal.stripe), iron = M(pal.iron), beskar = M(pal.beskar), snow = M(pal.snow), ice = M(pal.ice), molten = G(pal.molten), hot = G(0xffd080), dark = G(0x241c28);
  const high = { high: true };

  // ---- the FURNACE: a hooped iron belly with fire in its ports, the melt open at the top, the hood drawing over it ----
  if (at.stack){
    const x = at.stack.position.x, z = at.stack.position.z; K.host = at.stack;
    redraw(at.stack, turned([[2, -3], [2, -1.6], [1.72, -1.3], [1.8, 0.2], [2, 1.0], [2, 2.3], [1.75, 2.7], [1.75, 3], [0, 3]], 18), iron);
    const ports = [], hoods = [], studs = [];
    for (let k = 0; k < 8; k++){ const a = (k + 0.5) / 8 * PI * 2;
      ports.push(archPanel(0.62, 1.15).translate(0, 1.95, 1.86).rotateY(a)); hoods.push(new THREE.BoxGeometry(0.95, 0.16, 0.3).translate(0, 3.18, 1.85).rotateY(a));
      studs.push(new THREE.BoxGeometry(0.16, 1.5, 0.18).translate(0, 4.6, 2.0).rotateY(a + PI / 8)); }
    put(mergeGeometries(ports), molten, x, 0, z, { flat: true }); put(mergeGeometries(hoods), gold, x, 0, z); put(mergeGeometries(studs), metalD, x, 0, z);
    put(new THREE.CircleGeometry(1.5, 20), molten, x, 6.03, z, { rx: -PI / 2, flat: true }); put(new THREE.CircleGeometry(0.95, 14), hot, x, 6.05, z, { rx: -PI / 2, flat: true });
    K.host = null;
    put(turned([[3.3, 0], [3.3, 0.5], [1.5, 2.6], [1.25, 3.0], [1.25, 14], [1.5, 14.2], [1.5, 14.8], [1.1, 14.8]], 16), iron, x, 11.4, z, high);
    put(new THREE.CylinderGeometry(3.05, 3.05, 0.1, 16), molten, x, 11.5, z, { flat: true, high: true });
    for (const y of [16, 19.5, 23]) put(new THREE.CylinderGeometry(1.38, 1.38, 0.35, 16), gold, x, y, z, high);
    K.shafts([[x, 11.4, z, 5]], pal.molten, 0.05);
    K.pool(x, z, 8, pal.molten, 0.32);
  }

  // ---- the CRANE RAIL: lattice beams from girder to girder, all but the span over the overwatch crane ----
  const g = at.girders || [], Y = 8.7, n = g.length, chain = [], hooks = [], helms = [], visors = [];
  for (let i = 0; i < n; i++){
    const a = g[i], b = g[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx); K.host = null;
    put(new THREE.BoxGeometry(2.0, 0.5, 2.0), gold, a.x, a.h + 0.2, a.z, high); put(roundBlock(1.1, 0.4, 1.1, { r: 0.4, batter: 0.15, lip: 0.2, seg: 2 }), snow, a.x, a.h + 0.6, a.z, { flat: true, high: true });
    const ic = []; for (let k = 0; k < 7; k++){ const l = 0.5 + R() * 1.1, q = k / 7 * PI * 2; ic.push(new THREE.ConeGeometry(0.09, l, 4).rotateX(PI).translate(Math.cos(q) * 0.9, a.h - 0.05 - l / 2, Math.sin(q) * 0.9)); }
    put(mergeGeometries(ic), ice, a.x, 0, a.z, { flat: true, high: true });
    if ((a.z + b.z) / 2 < -Math.abs((a.x + b.x) / 2)) continue;
    put(lattice(len, 0.9, 0.8, 0.1), rust, (a.x + b.x) / 2, Y, (a.z + b.z) / 2, { ry, high: true }).castShadow = false;
    const P = u => [a.x + dx * u, a.z + dz * u];
    if (i % 2){                                                    // a ladle of melt on its chains
      const [x, z] = P(0.5); put(turned([[0, 0], [0.7, 0], [0.95, 0.5], [1.05, 1.5], [1.15, 1.55], [1.15, 1.75], [0.95, 1.75]], 14), iron, x, 5.4, z, high); put(new THREE.CircleGeometry(0.98, 14), hot, x, 7.0, z, { rx: -PI / 2, flat: true, high: true });
      for (const s of [-0.95, 0.95]) chain.push(new THREE.BoxGeometry(0.08, 1.5, 0.08).translate(s, 0, 0).rotateY(ry).translate(x, 7.75, z)); K.pool(x, z, 4.5, pal.molten, 0.22);
    } else for (let k = 1; k < 12; k++){                           // the line of moulds: helmets, small ones
      const [x, z] = P(k / 12), put1 = (l, q) => l.push(q.rotateY(ry).translate(x, 7.05, z));
      put1(chain, new THREE.BoxGeometry(0.05, 0.9, 0.05).translate(0, 0.85, 0)); put1(hooks, new THREE.BoxGeometry(0.3, 0.08, 0.3).translate(0, 0.42, 0));
      put1(helms, turned([[0.24, -0.34], [0.3, -0.3], [0.31, 0.05], [0.25, 0.28], [0.12, 0.38], [0, 0.4]], 10)); put1(visors, new THREE.PlaneGeometry(0.4, 0.09).translate(0, 0.04, 0.32)); put1(visors, new THREE.PlaneGeometry(0.09, 0.32).translate(0, -0.14, 0.325));
    }
  }
  if (chain.length) put(mergeGeometries(chain), metalD, 0, 0, 0, { flat: true, high: true });
  if (helms.length){ put(mergeGeometries(helms), beskar, 0, 0, 0, high); put(mergeGeometries(hooks), gold, 0, 0, 0, { flat: true, high: true }); visors.length && put(mergeGeometries(visors), dark, 0, 0, 0, { flat: true, high: true }); }

  // ---- the MACHINES: snow on the tops, icicles off the lip, a gauge lit on the side toward the furnace ----
  for (const b of at.blocks || []){
    K.host = b.m;
    put(roundBlock(b.hx * 0.82, 0.24, b.hz * 0.86, { r: 0.45, batter: 0.12, lip: 0.16, seg: 2 }), snow, b.x, b.h + 0.06, b.z, { flat: true });
    const ic = [], s = Math.sign(b.z) || 1; for (let k = 0; k < 6; k++){ const l = 0.2 + R() * 0.45; ic.push(new THREE.ConeGeometry(0.06, l, 4).rotateX(PI).translate((R() - 0.5) * b.hx * 1.8, b.h - 0.06 - l / 2, s * (b.hz + 0.04))); }
    put(mergeGeometries(ic), ice, b.x, 0, b.z, { flat: true });
    if (b.h > 2) put(new THREE.PlaneGeometry(0.9, 0.28), molten, b.x, b.h * 0.72, b.z - s * (b.hz + 0.09), { ry: s > 0 ? PI : 0, flat: true });
  }
  K.host = null;

  // ---- molten light along the channels ----
  for (const c of at.channels || []) for (let u = -c.len / 2 + 1; u < c.len / 2; u += 2.2) K.pool(c.x + Math.cos(c.a) * u, c.z + Math.sin(c.a) * u, 2.1, pal.molten, 0.18);
  void metal;
}
