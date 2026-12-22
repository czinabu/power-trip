// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* KHEL DAR'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/pursuit.js): the port town in soft
   plaster with painted footings, arched doors and shutters, striped awnings, wind towers over the roofs, pennants and
   lamps strung across the run, palms in the plaza. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, awning, turned, palm, agave, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelKhelDar(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(57);
  const wall = M(pal.wall), wallD = M(pal.wallD), rose = M(pal.rose), wood = M(pal.trim), teal = M(pal.teal), tealD = M(pal.tealD), dark = M(pal.recess), clay = M(pal.clay), gold = M(pal.stripe), leaf = M(pal.leaf), bark = M(pal.bark), glow = G(pal.lamp);
  const cloth = pal.cloth.map(c => M(c, THREE.DoubleSide));

  // ---- the HOUSES: soft plaster, a painted footing on some, beam ends under the parapet, ribbed teal domes ----
  (at.houses || []).forEach((o, i) => {
    const m = o.m, p = size(m), hx = p.width / 2, hz = p.depth / 2, x = m.position.x, z = m.position.z, c = i % 5; K.host = m;
    redraw(m, roundBlock(hx, o.h, hz, { r: 0.45, batter: 0.05, lip: 0.05, seg: 2 }), c === 1 ? rose : c === 3 ? wallD : wall);
    redraw(o.cap, roundBlock(hx + 0.15, 0.35, hz + 0.15, { r: 0.5, batter: 0.02, lip: 0.14, seg: 2 }), c === 1 ? wall : clay);
    for (const [fx, fz, len] of o.faces){
      const F = K.face(x, z, fx, fz, fx ? hx : hz), beams = [];
      for (let t = -len / 2 + 0.9; t < len / 2 - 0.6; t += 1.15) beams.push(new THREE.BoxGeometry(0.2, 0.2, 0.5).translate(t, 0, 0));
      if (beams.length && i % 3) F(mergeGeometries(beams), wood, 0, o.h - 0.65, 0.08, { flat: true });
      if (i % 4 < 2 && len > 2){ const q = c === 1 ? tealD : i % 4 ? teal : rose; F(new THREE.BoxGeometry(len - 0.9, 1.05, 0.05), q, 0, 0.52, 0.0, { flat: true }); F(new THREE.BoxGeometry(len - 0.9, 0.1, 0.09), clay, 0, 1.1, 0.0, { flat: true }); }
    }
    if (o.dome){ const r = o.dome.geometry.parameters.radius, y = o.dome.position.y, ribs = []; o.dome.material = teal; Object.assign(o.dome.userData, { dressed: true, noEdge: true, noDetail: true });
      for (let k = 0; k < 5; k++) ribs.push(new THREE.TorusGeometry(r, 0.06, 3, 9, PI).rotateY(k / 5 * PI)); put(mergeGeometries(ribs), tealD, x, y, z, { flat: true }); put(new THREE.CylinderGeometry(r * 1.03, r * 1.06, 0.3, 18), wallD, x, y + 0.12, z); put(new THREE.ConeGeometry(0.1, 1.1, 6), gold, x, y + r + 0.45, z); }
  });

  // ---- windows and doors ----
  (at.wins || []).forEach((o, i) => {
    const { x, y, z } = o.m.position, F = K.face(x, z, o.fx, o.fz, -0.04), lit = i % 4 === 0; drop([o.m]); K.host = o.of;
    F(archPanel(0.85, 1.4), lit ? glow : dark, 0, y - 0.7, 0.03, { flat: true }); F(archFrame(0.85, 1.4, 0.14, 0.14, 4), wallD, 0, y - 0.7, -0.02, { flat: true }); F(new THREE.BoxGeometry(1.4, 0.12, 0.28), wood, 0, y - 0.76, 0.1, { flat: true });
    if (i % 3) for (const s of [-1, 1]) F(new THREE.BoxGeometry(0.4, 1.12, 0.07), i % 2 ? teal : clay, s * 0.76, y - 0.12, 0.04);
  });
  for (const o of at.doors || []){
    const { x, z } = o.m.position, F = K.face(x, z, o.fx, o.fz, -0.04); drop([o.m]); K.host = o.of;
    F(archPanel(1.35, 2.5), o.lit ? glow : tealD, 0, 0, 0.07, { flat: true }); F(archFrame(1.35, 2.5, 0.28, 0.2, 5), clay, 0, 0, -0.02);
    if (o.lit) K.pool(x + o.fx * 1.2, z + o.fz * 1.2, 2.4, pal.lamp, 0.34); else for (const y of [0.7, 1.4]) F(new THREE.BoxGeometry(1.3, 0.1, 0.06), gold, 0, y, 0.08, { flat: true });
  }
  K.host = null;
  // ---- cloth: awnings over doors and stalls, banners as strings of pennants ----
  for (const m of [...(at.awnings || []), ...(at.stalls || [])]){ const p = size(m); redraw(m, awning(p.width, p.depth, 0.08, 0.26)); m.userData.noOutline = true; }
  const lines = [];
  for (const m of at.banners || []){ const w = size(m).width / 2, { x, y, z } = m.position; drop([m]); lines.push([new THREE.Vector3(x - w, y + 0.6, z - 1.5), new THREE.Vector3(x + w, y + 0.6, z + 1.5)], [new THREE.Vector3(x - w, y + 0.9, z + 5), new THREE.Vector3(x + w, y + 0.4, z + 2.5)]); }
  if (at.statue){ const s = at.statue.position, top = new THREE.Vector3(s.x, 6.9, s.z); for (const [x, z] of [[-25, 8], [25, 12], [25, 24], [-6, 30], [4, -6]]) lines.push([top, new THREE.Vector3(x, 5.4, z)]); }
  if (lines.length) K.strings(lines, { cloth, dark, glow });
  for (const m of at.lamps || []){ const { x, z } = m.position; K.host = m; put(new THREE.ConeGeometry(0.42, 0.3, 8), tealD, x, 3.72, z); put(turned([[0.26, 0], [0.22, 0.35], [0.13, 0.6]]), wood, x, 0, z); K.pool(x, z, 3.6, pal.lamp, 0.26); }
  K.host = null;

  // ---- the PLAZA: a tiled basin, the old captain's statue in a travelling cloak, palms in the planters ----
  if (at.basin){ const { radiusBottom: r, height: h } = size(at.basin), p = at.basin.position; redraw(at.basin, turned([[r, -h / 2], [r, -h / 2 + 0.15], [r * 0.93, -h / 2 + 0.25], [r * 0.93, h / 2 - 0.2], [r, h / 2 - 0.12], [r, h / 2], [r * 0.9, h / 2], [0, h / 2 - 0.02]], 24), teal); put(new THREE.TorusGeometry(r * 0.96, 0.1, 5, 24).rotateX(PI / 2), wall, p.x, h, p.z); }
  if (at.statue){
    const s = at.statue, p = s.position, h = size(s).height; K.host = s; drop([at.head]);
    redraw(s, turned([[0.7, -h / 2], [0.7, -h / 2 + 1.5], [0.55, -h / 2 + 1.6], [0.66, -h / 2 + 1.75], [0.5, 0.4], [0.42, h / 2 - 0.9], [0.62, h / 2 - 0.35], [0.5, h / 2 - 0.05], [0.18, h / 2 + 0.08], [0, h / 2 + 0.1]], 12), wallD);
    put(new THREE.SphereGeometry(0.33, 10, 8), wallD, p.x, h + 0.42, p.z); put(new THREE.ConeGeometry(0.5, 0.85, 10), wallD, p.x, h + 0.62, p.z + 0.08, { rx: 0.12 });
    put(new THREE.CylinderGeometry(0.045, 0.06, 4.4, 6), gold, p.x - 0.62, h - 1.0, p.z - 0.3); put(new THREE.OctahedronGeometry(0.24), glow, p.x - 0.62, h + 1.35, p.z - 0.3, { flat: true });
    K.pool(p.x, p.z, 6, pal.lamp, 0.16); K.host = null;
  }
  (at.shrubs || []).forEach((m, i) => { const { x, z } = m.position; redraw(m, agave(1.0, i * 7 + 3, 14), leaf); m.position.y = 0.85; m.scale.set(1, 1, 1); if (i !== 2){ const t = palm(6.6 + R() * 1.6, i * 11 + 4); put(t.trunk, bark, x, 0.7, z, { high: true }); put(t.crown, leaf, x, 0.7, z, { high: true }); } });
  if (at.arch){ const p = size(at.arch), q = at.arch.position, l = []; redraw(at.arch, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.4, batter: 0.05, lip: 0.2, seg: 3 }), wallD);
    for (let t = -p.width / 2 + 0.9; t < p.width / 2; t += 1.8) l.push(new THREE.BoxGeometry(0.9, 0.55, 0.8).translate(t, 0, 0)); put(mergeGeometries(l), clay, q.x, q.y + p.height / 2 + 0.25, q.z); put(new THREE.BoxGeometry(p.width - 1, 0.22, 0.1), teal, q.x, q.y, q.z - p.depth / 2 - 0.02); }

  // ---- the SKYLINE: wind towers with open arches at the top, and the port's control spire ----
  (at.towers || []).forEach((o, i) => {
    const { x, z } = o.m.position, { r, h } = o;
    redraw(o.m, turned([[r, -h / 2], [r * 0.86, -h * 0.1], [r * 0.78, h * 0.3], [r * 0.95, h * 0.33], [r * 0.95, h * 0.36], [r * 0.76, h * 0.38], [r * 0.74, h / 2]], 14), [wall, rose, wallD][i % 3]);
    drop([o.cap]); put(turned([[r * 0.74, -0.2], [r * 1.12, 0.3], [r * 1.12, 0.9], [r * 0.9, 1.1], [0, 1.15]], 14), clay, x, h, z);
    if (o.dome) o.dome.material = teal; else put(turned([[r * 0.85, 0], [r * 0.7, r * 0.7], [r * 0.25, r * 1.6], [0, r * 2.3]], 12), teal, x, h + 1.1, z);
    const slots = []; for (let k = 0; k < 6; k++) slots.push(archPanel(r * 0.42, h * 0.085).translate(0, h * 0.885, r * 0.785).rotateY(k / 6 * PI * 2)); put(mergeGeometries(slots), i % 3 ? dark : glow, x, 0, z, { flat: true });
  });
  if (at.spire){ const { x, z } = at.spire.position; redraw(at.spire, turned([[4.4, -20], [3.0, -15], [2.3, -4], [2.0, 12], [2.6, 18], [4.4, 20]], 18), wall); for (const y of [8, 16, 24, 32]) put(new THREE.CylinderGeometry(2.75, 2.85, 0.5, 18), y % 16 ? teal : clay, x, y, z); put(turned([[4.6, 0], [3.8, 1.4], [1.2, 2.2], [0.3, 5], [0, 10]], 18), teal, x, 43.2, z); }
}
