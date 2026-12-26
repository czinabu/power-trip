// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* CAPITAL SHIPS, 240 m from end to end (whoever hangs one in the sky scales it), nose along +z. They're seen whole and
   from below or side on, kilometres off, so what's drawn is what says size: a trench full of lights round the edge, decks
   stepped up to a bridge, and hundreds of small things against a big plain hull. */

import * as THREE from 'three';
import { ball, band, bar, box, cut, lathe, loft, rod, solid, yard } from './kit.js';

const PI = Math.PI;

/* THE STAR DESTROYER. wreck: as it lies in the sand, no lights or fires, its plates torn open to the ribs */
export function destroyer({ wreck = false } = {}){
  const Y = yard(101), R = Y.R, N = 119, B = -114, W = 57, ports = [];
  // the two halves of the dagger: a flank runs from the ridge down to the edge, a plain sheet of plate
  const half = (e, y1, w1, k = 1) => { const s = Math.sign(y1), n = [0, e, N], r = [W * k, e, B], l = [-W * k, e, B], tr = [w1, y1, B + 3], tl = [-w1, y1, B + 3], T = [[n, r, tr], [n, tr, tl], [n, tl, l], [r, l, tl], [r, tl, tr], [n, l, r]]; return solid(T.flatMap(t => (s > 0 ? t : [t[0], t[2], t[1]]).flat())); };
  Y.add(half(1.1, 14, 13), 'hull', 0, 0, 0, { k: 1 }); Y.add(half(-1.1, -13, 17), 'hull', 0, 0, 0, { k: 1 });
  Y.add(half(1.2, -1.2, W * 0.97, 0.97), 'deep');                                                                    // the trench between them
  // a point on a flank: v down its length (0 the nose), u out from the ridge (0) to the edge (1) · up: top or bottom
  const on = (u, v, s, up = 1, lift = 0) => { const y1 = up > 0 ? 14 : -13, w1 = up > 0 ? 13 : 17; return [s * v * (w1 + (W - w1) * u), up * 1.1 + (y1 - up * 1.1) * v * (1 - u) + up * lift, N + (B - N) * v]; };
  const tilt = 0.28;
  for (const up of [1, -1]) for (const s of [-1, 1]){
    for (const u of [0.32, 0.66]) Y.fine(bar(on(u, 0.12, s, up, 0.1), on(u, 0.99, s, up, 0.1), 0.5, 0.3), 'seam');                        // plate lines
    for (const v of [0.3, 0.44, 0.58, 0.72, 0.86]) Y.fine(bar(on(0.02, v, s, up, 0.1), on(0.98, v, s, up, 0.1), 0.5, 0.3), 'seam');
    for (let i = 0; i < (up > 0 ? 34 : 18); i++){ const v = 0.25 + 0.72 * Math.sqrt(R()), u = 0.06 + R() * 0.88, p = on(u, v, s, up, 0.2); Y.fine(box(1 + R() * 5, 0.8 + R() * 0.8, 1.5 + R() * 7), R() < 0.4 ? 'dark' : 'hull', ...p, { rz: -s * up * tilt, ry: s * 0.2 * u, k: 0.86 + R() * 0.2 }); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++){ const v = 0.16 + i / 26 * 0.82, x = s * W * v * 0.985, z = N + (B - N) * v; if (i % 3 === 0) Y.fine(box(1.6, 1.5, 3 + R() * 3), 'dark', x, 0, z, { ry: s * 0.24 }); ports.push([x + s * 0.5, (R() - 0.5) * 1.2, z, 0.7]); }
  // the decks, stepped up to the stern
  const D = [[{ z: -108, w: 31, h: 6, y: 13, t: 0.86 }, { z: -24, w: 14, h: 4.6, y: 9, t: 0.8 }, { z: 14, w: 4, h: 2.4, y: 6.6, t: 0.6 }],
    [{ z: -106, w: 23, h: 5, y: 21, t: 0.86 }, { z: -46, w: 11, h: 4.4, y: 16, t: 0.8 }, { z: -20, w: 5, h: 2.4, y: 13, t: 0.7 }],
    [{ z: -105, w: 15, h: 4.6, y: 28.5, t: 0.84 }, { z: -74, w: 9, h: 4.6, y: 25, t: 0.8 }, { z: -60, w: 5, h: 2.6, y: 21.5, t: 0.7 }]];
  D.forEach((S, i) => { Y.add(loft(S.map(s => ({ ...s, c: 0.15 }))), 'hull', 0, 0, 0, { k: 1 - i * 0.02 });
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]){ const z = S[0].z + 5 + (S[2].z - S[0].z - 12) * k / 9, q = cut(S, z); ports.push([s * (q.w * 0.95 + 0.3), q.y + q.h * (R() * 0.6 - 0.1), z, 0.55]);
      if (k % 2) Y.fine(box(2 + R() * 2, 1.6, 3 + R() * 4), 'dark', s * q.w * (0.35 + R() * 0.3), q.y + q.h, z); } });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++){ const z = -48 - i * 13, x = s * (24 + i * 4.4), y = 11.4 + i * 0.5; Y.add(new THREE.CylinderGeometry(2.6, 3.2, 2.4, 8), 'dark', x, y, z); for (const q of [-0.8, 0.8]) Y.fine(bar([x + q, y + 1, z], [x + q + s * 6, y + 2.6, z + 2], 0.6), 'dark'); }   // the heavy guns
  // the tower
  Y.add(loft([{ z: -103, w: 6.5, h: 7, y: 38, t: 0.8 }, { z: -92, w: 5.5, h: 7, y: 38, t: 0.75 }]), 'hull'); Y.fine(box(9, 1.2, 13), 'dark', 0, 40, -97.5);
  const T = [{ z: -103.5, w: 21, h: 3.4, y: 47, c: 0.5 }, { z: -97, w: 22, h: 3.6, y: 47, c: 0.45 }, { z: -91.5, w: 13, h: 2.6, y: 46.6, c: 0.4 }];
  Y.add(loft(T), 'hull'); Y.fine(band(T, -100.4, -99.6, 0.12), 'dark'); Y.fine(box(25, 0.9, 0.5), 'deep', 0, 47, -91.3); for (let i = 0; i < 9; i++) ports.push([(i - 4) * 2.6, 47, -91.0, 0.6]);
  for (const s of [-1, 1]){ Y.add(new THREE.CylinderGeometry(1.4, 2.2, 2, 8), 'dark', s * 13, 51.2, -99); Y.add(new THREE.IcosahedronGeometry(3.4, 1), 'hull', s * 13, 54.6, -99); Y.fine(new THREE.TorusGeometry(3.45, 0.22, 4, 10).rotateX(PI / 2), 'dark', s * 13, 54.6, -99); }
  Y.add(new THREE.CylinderGeometry(0.3, 0.5, 9, 5), 'dark', 0, 54.5, -99); Y.fine(box(5, 0.4, 0.4), 'dark', 0, 56.6, -99);
  // the belly: a hangar with its lights on, and the reactor's dome
  Y.fine(box(17, 2.4, 26), 'deep', 0, -8.2, -26, { rx: -0.05 }); Y.add(box(20, 2.6, 2), 'dark', 0, -8.8, -40); Y.add(box(16, 2.6, 2), 'dark', 0, -7.0, -12.5); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) ports.push([s * 7.6, -9.6 + i * 0.12, -36 + i * 4.4, 0.9]);
  Y.fine(box(6, 2, 9), 'deep', 0, -4.8, 34); Y.add(new THREE.IcosahedronGeometry(11, 2), 'dark', 0, -9.5, -70);
  // the stern
  Y.add(box(74, 9, 3), 'dark', 0, 0.8, B - 0.6); for (let i = 0; i < 12; i++) Y.fine(box(2 + R() * 4, 1 + R() * 3, 2), 'hull', -34 + i * 6.2, (R() - 0.5) * 7, B - 1.6, { k: 0.8 });
  for (const x of [-23, 0, 23]) Y.bell(x, 0.8, B - 1.4, 7, 6, 'hull', 46); for (const [x, y] of [[-11.5, 4.6], [11.5, 4.6], [-11.5, -3], [11.5, -3]]) Y.bell(x, y, B - 1.4, 2.6, 3, 'dark', 16);
  if (wreck){   // holes through to the ribs
    for (const [u, v, s, w, l] of [[0.35, 0.5, 1, 11, 22], [0.7, 0.78, 1, 14, 17], [0.4, 0.84, -1, 12, 24], [0.5, 0.36, -1, 7, 15]]){ const p = on(u, v, s, 1, 0.5); Y.fine(box(w, 0.9, l), 'deep', ...p, { rz: -s * tilt, ry: 0.3 * s }); for (let i = 0; i < 5; i++) Y.fine(box(w * (0.5 + R() * 0.6), 1.3, 0.8), 'dark', p[0], p[1] + 0.3, p[2] - l * 0.4 + i * l * 0.2, { rz: -s * tilt, ry: 0.3 * s }); } }
  Y.ports = wreck ? null : ports;
  // the gun batteries salvos leave from
  Y.guns = [[-28, 14, -61], [28, 14, -61], [-24, 13, -48], [24, 13, -48], [0, 12, 0]];
  return Y;
}

/* THE CRUISER: grown more than built, all long curves and blisters, with pods slung along its sides */
export function cruiser(){
  const Y = yard(131), R = Y.R, ports = [], P = [[-104, 9], [-98, 14], [-70, 19], [-30, 20.5], [10, 17], [46, 15], [78, 16.5], [100, 13], [113, 6.5], [118, 0]];
  const rad = z => { for (let i = 1; i < P.length; i++) if (z <= P[i][0]){ const [a, b] = [P[i - 1], P[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return 0; };
  const SX = 1.25, SY = 0.72, on = (z, a, k = 1) => [Math.cos(a) * rad(z) * SX * k, Math.sin(a) * rad(z) * SY * k, z];
  Y.add(lathe(P, 20, SX, SY), 'hull', 0, 0, 0, { k: 1 });
  for (const z of [-84, -52, -14, 24, 60, 92]) Y.fine(lathe([[z - 0.7, rad(z) * 0.9], [z - 0.7, rad(z) + 0.35], [z + 0.7, rad(z) + 0.35], [z + 0.7, rad(z) * 0.9]], 20, SX, SY), 'seam');
  for (let i = 0; i < 46; i++){ const z = -90 + R() * 185, a = R() * PI * 2; Y.fine(box(2 + R() * 6, 1.2 + R(), 3 + R() * 9), R() < 0.35 ? 'mark' : R() < 0.6 ? 'dark' : 'hull', ...on(z, a, 0.985), { rz: Math.atan2(Math.sin(a) / SY, Math.cos(a) / SX) - PI / 2, k: 0.85 + R() * 0.2 }); }
  for (const [x, y, z, r, l] of [[0, 12, -34, 9, 34], [0, 11, 30, 7, 26], [0, -12, -20, 8, 38], [14, 7, 0, 6, 24], [-15, 6, -56, 7, 22], [16, -5, 62, 5, 18], [-14, -6, 40, 6, 26]]) Y.add(lathe([[-l, 0], [-l * 0.8, r * 0.7], [0, r], [l * 0.7, r * 0.75], [l, 0]], 12, 1, 0.7), 'hull', x, y, z);   // blisters
  Y.add(new THREE.CylinderGeometry(2.4, 4.4, 9, 10), 'hull', 0, 19, -58); Y.add(ball(4.6, 12, 8), 'hull', 0, 25, -58, { s: [1.3, 0.7, 1.5] }); Y.fine(new THREE.TorusGeometry(4.7, 0.5, 4, 16).rotateX(PI / 2), 'deep', 0, 25, -58, { s: [1.3, 1, 1.5] });   // the bridge on its stalk
  for (const s of [-1, 1]){
    for (const [y, z, l] of [[-2, -52, 34], [6, -8, 24]]){ const x = s * (y > 0 ? 30 : 33); Y.add(lathe([[-l, 4.2], [-l * 0.8, 6.4], [0, 7], [l * 0.7, 5.6], [l, 1.6]], 12, 1, 0.8), 'hull', x, y, z); Y.fine(lathe([[-1.4, 6], [-1.4, 7.3], [1.4, 7.3], [1.4, 6]], 12, 1, 0.8), 'mark', x, y, z); Y.add(box(14, 2.4, l * 0.9), 'dark', s * 23, y * 0.7, z); Y.bell(x, y, z - l, 4, 4, 'dark', 22); }
    for (let i = 0; i < 30; i++){ const z = -92 + i * 6.4, a = 0.1 + (i % 3) * 0.16; const p = on(z, a, 1.02); ports.push([p[0] * s, p[1], z, 0.65]); }
    for (let i = 0; i < 5; i++){ const z = 74 - i * 30, p = on(z, 0.9, 1); Y.add(ball(2.6, 8, 5), 'dark', s * p[0], p[1], z); Y.fine(bar([s * p[0], p[1] + 1, z], [s * (p[0] + 5), p[1] + 4, z + 4], 0.6), 'dark'); }
  }
  Y.add(rod(11, 13, 6, 14), 'dark', 0, 0, -103, { s: [1.2, 0.75, 1] }); for (const [x, y, r] of [[0, 0, 5], [-9, 0, 3.6], [9, 0, 3.6]]) Y.bell(x, y, -105, r, r, 'dark', r * 6);
  Y.ports = ports; Y.guns = [[-20, 13, 14], [20, 13, 14], [0, 18, 40], [-22, 13, -46], [22, 13, -46]];
  return Y;
}

/* a ship's lit ports as one geometry: [x, y, z, half size] */
export const portGeo = (list, s = 1) => { const v = []; for (const [x, y, z, r] of list){ const g = new THREE.BoxGeometry(r * 2, r * 1.2, r * 2.6).toNonIndexed().translate(x, y, z).scale(s, s, s); v.push(...g.attributes.position.array); } return solid(v); };
