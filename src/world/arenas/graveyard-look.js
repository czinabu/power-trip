// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE STARSHIP GRAVEYARD'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/graveyard.js): the
   standing plates as torn hull with their ribs bare, sand banked against them, a proper engine bell, a camp of patched
   tents and pennants round the old freighter. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { hullPlate, turned, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelGraveyard(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw, drop, size } = K, R = rng(83);
  const hull = M(pal.hull), hullD = M(pal.hullD), rust = M(pal.rust), paint = M(pal.paint), sand = M(pal.sand), gold = M(pal.stripe), cloth = M(pal.cloth, THREE.DoubleSide), lamp = G(pal.lamp), dark = M(pal.dark);

  // ---- the PLATES and the scrap: torn hull, ribs behind, a stripe of old paint, sand up the windward side ----
  (at.field || []).forEach((w, i) => {
    if (w.kind === 'buttress' || w.kind === 'bags') return;
    const b = w.body, p = size(b); if (!p || p.width == null) return;
    const x = b.position.x, z = b.position.z, hl = (w.ax ? p.width : p.depth) / 2, t = (w.ax ? p.depth : p.width) / 2, h = p.height, turn = (w.ax ? 0 : PI / 2) + (i % 2 ? PI : 0);
    const old = b.material.color.getHex() === pal.rust, g = hullPlate(hl, h + 0.1, t, i * 19 + 7); K.host = b;
    drop(w.parts.slice(1));
    redraw(b, g.shell.translate(0, -h / 2, 0), old ? rust : i % 4 === 3 ? hullD : hull); b.rotation.y = turn;
    put(g.frame, old || i % 3 ? hullD : rust, x, 0, z, { ry: turn });
    if (h > 3) put(new THREE.BoxGeometry(hl * 1.2, 0.5, 0.05), paint, x + Math.sin(turn) * (t + 0.01), h * 0.62, z + Math.cos(turn) * (t + 0.01), { ry: turn, flat: true });
    const s = -1, bank = new THREE.SphereGeometry(1, 12, 4, 0, PI * 2, 0, PI / 2), o = (R() - 0.5) * hl * 0.6;
    put(bank, sand, x + (w.ax ? o : s * t * 0.8), -0.02, z + (w.ax ? s * t * 0.8 : o), { s: w.ax ? [hl * 0.85, 0.34 + R() * 0.12, 1.1] : [1.1, 0.34 + R() * 0.12, hl * 0.85], flat: true });
  });

  // ---- the ENGINE BELL ----
  if (at.bell){
    const { radiusBottom: r, height: h } = size(at.bell), x = at.bell.position.x, z = at.bell.position.z; K.host = at.bell;
    redraw(at.bell, turned([[r, -h / 2], [r * 0.98, -h * 0.36], [r * 0.86, -h * 0.2], [r * 0.8, 0], [r * 0.82, h * 0.2], [r * 0.9, h * 0.38], [r * 0.96, h / 2], [0, h / 2]], 28), hull);
    const vanes = [], hoops = [];
    for (let k = 0; k < 14; k++) vanes.push(new THREE.BoxGeometry(0.18, h * 0.72, 0.3).translate(0, h * 0.5, r * 0.86).rotateY(k / 14 * PI * 2));
    for (const [y, q] of [[0.7, 0.985], [1.6, 0.86], [3.2, 0.83], [4.3, 0.9]]) hoops.push(new THREE.TorusGeometry(r * q, 0.12, 5, 28).rotateX(PI / 2).translate(0, y, 0));
    put(mergeGeometries(vanes), hullD, x, 0, z); put(mergeGeometries(hoops), rust, x, 0, z);
    K.pool(x, z - r - 2, 5, pal.plasma, 0.2);
  }

  // ---- the CAMP: the freighter's saucer, patched tents with their cloth hung slack, pennants strung between ----
  if (at.ship){
    const { radiusBottom: r, height: h } = size(at.ship), x = at.ship.position.x, z = at.ship.position.z; K.host = at.ship;
    redraw(at.ship, turned([[r * 0.8, -h / 2], [r * 0.98, -h * 0.12], [r, -h * 0.05], [r, h * 0.1], [r * 0.97, h * 0.16], [r * 0.93, h / 2], [0, h / 2]], 32), hull);
    drop([at.shipTop]);
    put(turned([[r * 0.93, 0], [r * 0.7, 0.55], [r * 0.34, 0.82], [r * 0.32, 1.1], [r * 0.2, 1.2], [0, 1.2]], 32), hull, x, h - 0.02, z);
    const seams = [], bits = [];
    for (let k = 0; k < 12; k++) seams.push(new THREE.BoxGeometry(0.1, 0.1, r * 0.56).rotateX(0.24).translate(0, h + 0.42, r * 0.64).rotateY(k / 12 * PI * 2 + 0.13));
    for (let k = 0; k < 18; k++) bits.push(new THREE.BoxGeometry(0.5 + R() * 0.9, 0.22, 0.3 + R() * 0.3).translate(0, h * 0.52, r * 0.98).rotateY(k / 18 * PI * 2));
    put(mergeGeometries(seams), hullD, x, 0, z, { flat: true }); put(mergeGeometries(bits), hullD, x, 0, z);
    put(new THREE.RingGeometry(r * 0.42, r * 0.56, 24, 1, 0.4, 1.9), paint, x, h + 0.86, z, { rx: -PI / 2, flat: true });
    K.pool(x, z - r - 2, 5.5, pal.lamp, 0.3);
  }
  const tops = [];
  for (const m of at.tents || []){
    const { radius: r, height: h } = size(m), x = m.position.x, z = m.position.z, y = m.position.y; K.host = m;
    redraw(m, turned([[r, -h / 2 - 0.28], [r * 0.99, -h / 2], [r * 0.62, -h * 0.24], [r * 0.3, h * 0.12], [0.1, h * 0.62]], 4), cloth);
    put(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 5), dark, x, y + h * 0.8, z, { flat: true }); put(new THREE.SphereGeometry(0.16, 8, 6), lamp, x, y + h * 0.8 + 0.9, z, { flat: true, high: true });
    K.pool(x, z - r - 0.4, 3.6, pal.lamp, 0.3); tops.push(new THREE.Vector3(x, y + h * 0.8 + 0.7, z));
  }
  K.host = null;
  if (at.ship && tops.length > 2){ const s = at.ship.position, a = new THREE.Vector3(s.x, 6.4, s.z); put(new THREE.CylinderGeometry(0.07, 0.1, 2.9, 6), dark, s.x, 5.1, s.z, { flat: true, high: true });
    tops.sort((p, q) => p.x - q.x); K.strings(tops.map(t => [t, a]).concat([[tops[0], tops[1]], [tops[2], tops[tops.length - 1]]].filter(([p, q]) => p !== q)), { cloth: pal.flag.map(c => M(c, THREE.DoubleSide)), dark, glow: lamp }); }
  void gold;
}
