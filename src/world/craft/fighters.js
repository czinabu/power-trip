// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* FIGHTERS (nose along +z, half as big again as in the films, like everything here): the TIE, its interceptor and the X-wing. */

import * as THREE from 'three';
import { ball, band, bar, box, fin, lathe, loft, plate, rod, yard } from './kit.js';

const PI = Math.PI;

/* TIE (11 m): a ball with a spoked window, two pylons, two tall six-sided panels in a pale frame. fast: the interceptor, whose
   panels are each two blades swept forward to a point, with a gun at every tip */
export const interceptor = () => tie(true);
export function tie(fast = false){
  const Y = yard(11), O = [[-2.0, 5.0], [2.0, 5.0], [4.3, 0], [2.0, -5.0], [-2.0, -5.0], [-4.3, 0]];   // the panel's corners [z, y]
  Y.add(ball(1.75, 16, 10), 'hull');
  Y.add(new THREE.TorusGeometry(1.12, 0.17, 5, 16), 'trim', 0, 0, 1.34);                              // the window's ring, its glass, its spokes
  Y.fine(rod(1.1, 0.95, 0.3, 16), 'glass', 0, 0, 1.38);
  for (let k = 0; k < 4; k++) Y.fine(box(0.1, 2.1, 0.12), 'hull', 0, 0, 1.55, { rz: k * PI / 4 });
  Y.fine(rod(0.42, 0.42, 0.14, 8), 'hull', 0, 0, 1.56);
  Y.fine(new THREE.CylinderGeometry(0.72, 0.8, 0.2, 12), 'trim', 0, 1.68, -0.1); Y.fine(new THREE.TorusGeometry(1.77, 0.05, 4, 20), 'dark', 0, 0, 0);
  Y.add(box(1.7, 1.0, 0.7), 'dark', 0, 0, -1.62); for (const s of [-1, 1]){ Y.burn(s * 0.48, 0, -1.98, 0.3, 3.2); Y.fine(rod(0.12, 0.12, 0.7, 6), 'dark', s * 0.42, -0.95, 1.5); }   // the engines, and the chin guns
  for (const s of [-1, 1]){
    Y.add(lathe([[0, 1.0], [0.5, 0.95], [1.6, 0.5], [2.4, 0.5], [2.8, 0.95], [3.0, 0.95]], 10), 'hull', s * 1.4, 0, 0, { ry: s * PI / 2 });   // a pylon
    Y.fine(box(1.5, 0.16, 1.5), 'trim', s * 2.5, 0.42, 0);
    const x = s * 4.4;
    if (fast){
      for (const u of [1, -1]){ const B = [[-3.6, 0.3 * u], [-3.0, 4.3 * u], [5.9, 2.5 * u], [1.5, 0.3 * u]];
        Y.add(fin(B, 0.16), 'panel', x); B.forEach((a, i) => { const b = B[(i + 1) % 4]; Y.add(bar([x, a[1], a[0]], [x, b[1], b[0]], 0.36, 0.36), 'trim'); });
        for (const k of [0.3, 0.6]) Y.fine(bar([x, 0.4 * u, -3.4 + 4.9 * k], [x, (4.3 - 1.8 * k) * u, -3.0 + 8.9 * k], 0.24, 0.07), 'rib'); Y.fine(rod(0.12, 0.09, 1.5, 6), 'dark', x, 2.5 * u, 6.3); }
      Y.add(lathe([[-0.4, 0.8], [-0.4, 1.25], [0, 1.4], [0.4, 1.25], [0.4, 0.8]], 6), 'hull', x, 0, 0, { ry: PI / 2 }); continue;
    }
    Y.add(fin(O, 0.16), 'panel', x);
    O.forEach((a, i) => { const b = O[(i + 1) % 6]; Y.add(bar([x, a[1], a[0]], [x, b[1], b[0]], 0.42, 0.42), 'trim'); Y.fine(bar([x, 0, 0], [x, a[1], a[0]], 0.34, 0.26), 'trim');
      for (const k of [0.45, 0.72]) Y.fine(bar([x, a[1] * k, a[0] * k], [x, b[1] * k, b[0] * k], 0.24, 0.07), 'rib'); });            // the collectors' grid
    Y.add(lathe([[-0.4, 0.8], [-0.4, 1.25], [0, 1.4], [0.4, 1.25], [0.4, 0.8]], 6), 'hull', x, 0, 0, { ry: PI / 2 });
  }
  return Y;
}

/* X-WING (19 m): a long nose, a canopy, four foils held open with an engine at each root and a cannon at each tip */
export function xwing(){
  const Y = yard(23), S = [{ z: -6.2, w: 1.0, h: 0.85 }, { z: -5.4, w: 1.25, h: 1.05 }, { z: 0.4, w: 1.2, h: 1.0 }, { z: 3.2, w: 0.95, h: 0.8, y: -0.05 }, { z: 9.0, w: 0.62, h: 0.5, y: -0.18 }, { z: 12.0, w: 0.36, h: 0.26, y: -0.25 }];
  Y.add(loft(S), 'hull'); Y.add(band(S, 10.6, 11.95, 0.03), 'mark'); Y.fine(band(S, 5.4, 5.5, 0.03), 'dark'); Y.fine(band(S, 0.5, 0.62, 0.03), 'dark');
  for (const s of [-1, 1]){ Y.fine(bar([s * 1.0, 0.2, 2.9], [s * 0.66, -0.1, 8.6], 0.12, 0.34), 'mark'); Y.fine(box(0.1, 0.9, 3.4), 'dark', s * 1.24, 0, -2.6); }
  Y.add(loft([{ z: -0.4, w: 0.72, h: 0.35, y: 1.05, t: 0.7 }, { z: 0.6, w: 0.72, h: 0.62, y: 1.15, t: 0.6 }, { z: 2.0, w: 0.62, h: 0.48, y: 0.95, t: 0.6 }, { z: 3.9, w: 0.42, h: 0.12, y: 0.66 }]), 'glass');   // the canopy, framed
  for (const z of [0.6, 1.9]) Y.fine(box(1.1, 0.1, 0.12), 'hull', 0, z < 1 ? 1.78 : 1.46, z); Y.fine(bar([0, 1.8, 0.6], [0, 0.82, 3.9], 0.12), 'hull');
  Y.add(lathe([[0, 0.5], [0.3, 0.5], [0.62, 0.3], [0.72, 0]], 10), 'droid', 0, 1.0, -1.3, { rx: -PI / 2 });                            // its droid
  for (const z of [-2.6, -3.6, -4.6]) Y.fine(box(1.5, 0.14, 0.4), 'dark', 0, 1.08, z);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]){
    const t = sx * sy * 0.235, at = (d, up = 0) => [sx * (1.0 + d * Math.cos(t)), sy * (0.35 + d * Math.abs(Math.sin(t))) + up], W = [[0, 0.3], [2.6, 0.2], [8.4, -1.4], [8.4, -3.6], [2.6, -4.6], [0, -4.6]];
    const [x0, y0] = at(0); Y.add(plate(W.map(([x, z]) => [x * sx, z]), 0.24), 'hull', x0, y0, 0, { rz: t });
    const on = (d, z, w, l, role, h = 0.3) => { const [x, y] = at(d); Y.fine(box(w, h, l), role, x, y, z, { rz: t }); };
    on(5.0, -2.45, 0.7, 2.7, 'mark'); on(6.1, -2.5, 0.35, 2.4, 'mark'); on(3.4, -2.2, 0.1, 4.0, 'dark'); on(7.4, -2.5, 0.08, 2.0, 'dark');
    { const [x, y] = at(1.35, sy * 0.75); Y.add(lathe([[-6.4, 0.42], [-4.6, 0.5], [-4.4, 0.82], [-0.8, 0.9], [-0.4, 0.98], [0.1, 0.98], [0.1, 0.7]], 12), 'hull', x, y, 0);     // an engine: its mouth, its drum, its pipe
      Y.fine(rod(0.72, 0.72, 0.1, 12), 'deep', x, y, 0.08); Y.fine(rod(0.93, 0.93, 0.5, 12), 'mark', x, y, -1.4); Y.fine(rod(0.56, 0.56, 0.3, 10), 'dark', x, y, -5.6); Y.burn(x, y, -6.42, 0.4, 3.8); }
    { const [x, y] = at(8.4); Y.add(rod(0.3, 0.3, 3.0, 8), 'hull', x, y, -2.4); Y.add(rod(0.13, 0.1, 6.2, 6), 'dark', x, y, 2.0); Y.fine(rod(0.24, 0.24, 0.3, 8), 'trim', x, y, 3.9); }   // a cannon
  }
  return Y;
}
