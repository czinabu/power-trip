// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TRANSPORTS (nose along +z): the troop gunship, the Imperial shuttle, and the two freighters that work the lanes. */

import * as THREE from 'three';
import { ball, band, bar, box, fin, lathe, loft, plate, rod, yard } from './kit.js';

const PI = Math.PI;

/* THE TROOP GUNSHIP (26 m, 24 m across): two bubble canopies one over the other, open doors lit from inside, drooped
   wings with a gun ball under each, two drums of engine on its back and a long boom of a tail. Its door guns fire from
   (±2.9, -0.6, 2.4), and its shadow is drawn to this plan (fx/strikes.js) */
export function gunship(){
  const Y = yard(31), S = [{ z: -7.4, w: 1.5, h: 1.6, y: 0.6 }, { z: -4.6, w: 2.4, h: 2.3, y: 0.1 }, { z: 5.2, w: 2.6, h: 2.4 }, { z: 8.4, w: 2.2, h: 2.1, y: -0.1 }, { z: 10.4, w: 1.5, h: 1.3, y: -0.5 }];
  Y.add(loft(S), 'hull');
  for (const [z, y, r, l] of [[8.7, 1.25, 1.35, 1.7], [11.0, -0.2, 1.3, 1.75]]){                       // the canopies, the pilot over the gunner
    Y.add(ball(r, 14, 9), 'glass', 0, y, z, { s: [1, 0.86, l / r] }); Y.fine(new THREE.TorusGeometry(r * 1.0, 0.09, 4, 16), 'hull', 0, y, z + 0.1, { s: [1, 0.88, 1] });
    Y.fine(new THREE.TorusGeometry(1, 0.07, 4, 16, PI).rotateY(PI / 2), 'hull', 0, y, z, { s: [1, r * 0.89, l * 1.02] }); }
  Y.add(box(1.0, 0.7, 2.4), 'dark', 0, -1.9, 9.8, { rx: 0.2 }); for (const s of [-1, 1]) Y.fine(rod(0.12, 0.1, 2.4, 6), 'dark', s * 0.4, -2.1, 11.6);   // the chin guns
  Y.fine(band(S, 5.4, 6.3, 0.05), 'mark'); Y.fine(band(S, -3.6, -3.1, 0.05), 'mark'); for (const z of [-1.4, 7.4]) Y.fine(band(S, z, z + 0.12, 0.04), 'dark');
  Y.add(loft([{ z: -11.6, w: 0.5, h: 0.6, y: 1.5 }, { z: -7.0, w: 1.4, h: 1.2, y: 1.0 }]), 'hull');      // the tail boom, its plane and its fins
  Y.add(plate([[-3.6, -11.9], [3.6, -11.9], [3.2, -10.2], [-3.2, -10.2]], 0.3), 'hull', 0, 1.7); Y.fine(box(6.8, 0.34, 0.4), 'mark', 0, 1.7, -11.5);
  for (const s of [-1, 1]){
    Y.add(fin([[-12.1, 0.8], [-10.2, 0.8], [-10.8, 3.6], [-12.3, 3.6]], 0.24), 'mark', s * 3.4);
    Y.add(box(0.12, 3.0, 6.4), 'deep', s * 2.58, -0.35, 1.2);                                          // an open door: dark, lit along the roof, people stood in it
    Y.fine(box(0.14, 0.22, 5.6), 'lamp', s * 2.62, 0.98, 1.2, { k: 1 }); for (const z of [-1.95, 4.35]) Y.add(box(0.36, 3.2, 0.34), 'hull', s * 2.6, -0.35, z);
    for (let i = 0; i < 4; i++){ const z = -0.9 + i * 1.35; Y.fine(box(0.3, 1.25, 0.62), 'crew', s * 2.6, -1.2, z); Y.fine(ball(0.3, 7, 5), 'crew', s * 2.62, -0.32, z); }
    Y.add(box(0.5, 0.36, 7.4), 'dark', s * 2.75, -2.05, 1.2); Y.add(box(0.2, 1.4, 2.4), 'hull', s * 2.72, -0.2, -3.5, { ry: -s * 0.05 });
    Y.add(plate([[0, 3.4], [2.4, 3.2], [9.4, -0.6], [9.6, -3.6], [2.4, -3.4], [0, -3.6]].map(([x, z]) => [x * s, z]), 0.42), 'hull', s * 1.8, 2.05, 0, { rz: -s * 0.15 });   // a wing
    const on = (d, z, w, l, role) => Y.fine(box(w, 0.5, l), role, s * (1.8 + d * 0.99), 2.05 - d * 0.15, z, { rz: -s * 0.15 });
    on(6.4, -0.4, 1.0, 3.6, 'mark'); on(3.6, -0.1, 0.12, 6.0, 'dark'); on(7.9, -1.5, 0.12, 3.6, 'dark');
    Y.add(ball(0.95, 10, 7), 'hull', s * 6.8, 0.75, 0.2); Y.fine(ball(0.6, 8, 6), 'glass', s * 6.8, 0.65, 0.75); Y.fine(rod(0.12, 0.1, 1.8, 6), 'dark', s * 6.8, 0.6, 1.9);   // the gun ball
    Y.add(rod(0.42, 0.42, 3.4, 8), 'dark', s * 10.2, 0.35, -1.5); Y.add(rod(0.42, 0.02, 1.0, 8), 'mark', s * 10.2, 0.35, 0.7);                                      // rockets at the tip and under the root
    for (const d of [3.7, 4.9]) Y.add(rod(0.26, 0.05, 3.0, 7), 'mark', s * d, 1.05, 0.4);
    Y.add(lathe([[-9.2, 0.95], [-8.4, 1.2], [-3.4, 1.3], [-2.6, 1.42], [-2.1, 1.42], [-2.1, 1.0]], 14), 'hull', s * 1.75, 3.35, 0); Y.fine(rod(1.05, 1.05, 0.1, 14), 'deep', s * 1.75, 3.35, -2.1);   // an engine
    Y.fine(rod(1.32, 1.32, 0.6, 14), 'mark', s * 1.75, 3.35, -4.6); Y.bell(s * 1.75, 3.35, -9.1, 1.0, 1.0, 'dark', 8);
  }
  Y.add(box(1.8, 1.0, 4.6), 'hull', 0, 2.9, 1.6); Y.add(ball(0.9, 10, 7), 'dark', 0, 3.5, 2.6); Y.fine(rod(0.1, 0.1, 2.0, 6), 'dark', 0, 3.7, 4.0);
  for (let i = 0; i < 5; i++) Y.fine(box(0.5 + Y.R() * 0.8, 0.3, 0.5 + Y.R()), 'dark', (Y.R() - 0.5) * 2, 2.45, -1.4 - i * 0.8);
  return Y;
}

/* THE SHUTTLE (40 m): a blunt head on a short neck, a hull you could march a company into, a fin twice its height and
   two wings held out and down */
export function dropship(){
  const Y = yard(43), S = [{ z: -13, w: 4.4, h: 2.7, t: 0.85 }, { z: -11, w: 5.2, h: 3.2, t: 0.8 }, { z: 5.5, w: 5.0, h: 3.1, t: 0.72 }, { z: 9.5, w: 3.4, h: 2.1, y: -0.4, t: 0.7 }];
  const H = [{ z: 9.0, w: 2.5, h: 1.6, y: -0.3, t: 0.8 }, { z: 12.4, w: 2.9, h: 1.9, y: -0.3, t: 0.75 }, { z: 16.5, w: 2.5, h: 1.5, y: -0.7, t: 0.6 }, { z: 20.5, w: 1.2, h: 0.55, y: -1.5, t: 0.7 }];
  Y.add(loft(S), 'hull'); Y.add(loft(H), 'hull');
  for (const z of [-8.6, -3.4, 1.8]) Y.fine(band(S, z, z + 0.24, 0.05), 'dark'); Y.fine(band(S, 5.0, 5.9, 0.05), 'dark'); Y.fine(band(H, 12.1, 12.5, 0.05), 'dark');
  Y.add(loft([{ z: 15.2, w: 2.15, h: 0.42, y: 0.72, t: 0.8 }, { z: 17.6, w: 1.75, h: 0.42, y: 0.12, t: 0.8 }]), 'glass'); for (const x of [-0.7, 0.7]) Y.fine(bar([x, 1.2, 15.1], [x, 0.56, 17.7], 0.16), 'hull');   // the windows across its brow
  for (const s of [-1, 1]){ Y.fine(rod(0.2, 0.16, 3.4, 6), 'dark', s * 1.7, -1.9, 18.2); Y.fine(rod(0.2, 0.16, 3.4, 6), 'dark', s * 1.2, -1.9, 18.4); }
  Y.add(fin([[-13.4, 2.6], [4.2, 2.6], [-1.6, 7.6], [-7.4, 17.4], [-11.4, 17.4]], 0.7), 'hull'); Y.fine(fin([[-11.4, 4.0], [0.6, 4.0], [-3.2, 7.4], [-8.2, 15.6], [-10.4, 15.6]], 0.8), 'dark');      // the fin
  for (const k of [0.3, 0.6, 0.85]) Y.fine(bar([0, 3 + 13 * k, -11.8 + k * 1.2], [0, 3 + 13 * k, 0.8 - k * 8.6], 0.9, 0.24), 'hull'); Y.fine(box(0.9, 0.7, 4.2), 'mark', 0, 17.0, -9.4);
  for (const s of [-1, 1]){
    const rz = -s * 0.5, X = s * 4.4, on = (d, z, w, l, role, h) => Y.fine(box(w, h, l), role, X + s * d * Math.cos(0.5), 1.4 - d * Math.sin(0.5), z, { rz });
    Y.add(plate([[0, 4.6], [3, 4.6], [15, -2.6], [15.6, -8.4], [13, -11.4], [0, -10.6]].map(([x, z]) => [x * s, z]), 0.66), 'hull', X, 1.4, 0, { rz });                             // a wing, its dark inset, its ribs
    Y.fine(plate([[2.6, 2.8], [3.6, 2.8], [13.4, -3.2], [13.9, -8.0], [12.2, -9.8], [2.6, -9.2]].map(([x, z]) => [x * s, z]), 0.78), 'dark', X, 1.4, 0, { rz });
    for (const d of [5.2, 8.2, 11.2]) on(d, -3.8 - d * 0.18, 0.3, 11.6 - d * 0.55, 'hull', 0.92); on(14.6, -6.2, 0.7, 4.6, 'mark', 0.9);
    Y.add(rod(1.1, 1.1, 10.4, 10), 'dark', s * 4.7, 1.4, -3.2); Y.add(rod(0.26, 0.2, 7.0, 7), 'dark', X + s * 13.4, -5.0, -1.4);                                                   // its hinge, and the gun near its tip
    Y.add(box(0.5, 1.6, 9), 'dark', s * 4.9, -1.7, -3.4); for (let i = 0; i < 5; i++) Y.fine(box(0.54, 0.5, 0.9), 'lamp', s * 4.93, -1.5, -6.6 + i * 1.6, { k: 0.8 });
  }
  Y.add(box(7.6, 3.0, 0.8), 'deep', 0, 0, -13.1); for (const x of [-2.6, 0, 2.6]) Y.bell(x, 0, -13.2, 1.15, 1.2, 'dark', 9);
  for (let i = 0; i < 9; i++) Y.fine(box(0.6 + Y.R() * 1.6, 0.4, 0.6 + Y.R() * 1.4), 'dark', (i % 2 ? 1 : -1) * (1.2 + Y.R() * 1.6), 3.2, -10 + i * 1.7);
  return Y;
}

/* THE LIGHT FREIGHTER (52 m): a saucer split by two mandibles, its cockpit out on an arm, a dish on its shoulder */
export function freighter(){
  const Y = yard(57), rim = 17, top = r => 2.9 - (r / rim) ** 1.6 * 1.7;                                          // (how high its back stands at r)
  const disc = [[0, 2.9], [5, 2.75], [11, 2.0], [16.6, 1.2], [17.2, 0.6], [17.2, -0.6], [16.6, -1.2], [11, -2.0], [5, -2.6], [0, -2.7]];
  Y.add(new THREE.LatheGeometry([...disc].reverse().map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), 28), 'hull');
  Y.fine(new THREE.CylinderGeometry(17.3, 17.3, 0.9, 28, 1, true), 'dark');
  for (let k = 0; k < 14; k++){ const a = k / 14 * PI * 2 + 0.1, P = r => [Math.cos(a) * r, top(r) + 0.06, Math.sin(a) * r]; if (Math.sin(a) > 0.93) continue; Y.fine(bar(P(5.4), P(11), 0.16, 0.12), 'dark'); Y.fine(bar(P(11), P(16.6), 0.16, 0.12), 'dark'); }
  for (let k = 0; k < 26; k++){ const a = Y.R() * PI * 2, r = 6 + Y.R() * 9.5; Y.fine(box(0.8 + Y.R() * 2.6, 0.24, 0.8 + Y.R() * 2.2), Y.R() < 0.22 ? 'mark' : Y.R() < 0.5 ? 'dark' : 'trim', Math.cos(a) * r, top(r) - 0.02, Math.sin(a) * r, { ry: -a }); }   // patched plates
  for (const s of [-1, 1]){
    const M = [{ z: 12, w: 3.4, h: 1.5, x: s * 5.6, c: 0.2 }, { z: 23, w: 2.5, h: 1.15, x: s * 4.6, c: 0.25 }, { z: 28.6, w: 1.5, h: 0.7, x: s * 3.8, c: 0.3 }];
    Y.add(loft(M), 'hull'); for (const z of [17, 22.4]) Y.fine(band(M, z, z + 0.3, 0.05), 'dark'); Y.fine(band(M, 25.4, 26.3, 0.05), 'mark'); Y.fine(box(0.3, 1.0, 12), 'deep', s * 2.5, 0, 20);
    Y.add(new THREE.CylinderGeometry(3.2, 3.2, 3.0, 14).rotateZ(PI / 2), 'hull', s * 16.6, 0, 0, { s: [1, 0.55, 1] }); Y.fine(new THREE.CylinderGeometry(2.2, 2.2, 0.3, 14).rotateZ(PI / 2), 'dark', s * 18.2, 0, 0, { s: [1, 0.6, 1] });   // a docking ring
  }
  Y.add(box(4.6, 1.8, 9), 'dark', 0, 0, 16.5); Y.fine(box(2.2, 0.5, 0.3), 'lamp', 0, 0, 21.1, { k: 1 });
  Y.add(bar([12.5, 0.2, 7.5], [19.2, 0.2, 10.5], 3.2, 2.6), 'hull'); Y.add(rod(1.9, 1.9, 6, 12), 'hull', 19.6, 0.2, 12.4);                                                       // the arm and the cockpit on it
  Y.add(rod(1.9, 0.85, 3.2, 12), 'glass', 19.6, 0.2, 17.0); for (let k = 0; k < 6; k++){ const a = k * PI / 3; Y.fine(bar([19.6 + Math.cos(a) * 1.92, 0.2 + Math.sin(a) * 1.92, 15.4], [19.6 + Math.cos(a) * 0.88, 0.2 + Math.sin(a) * 0.88, 18.6], 0.16), 'hull'); } Y.fine(rod(1.96, 1.96, 0.5, 12), 'dark', 19.6, 0.2, 13.2);
  for (const s of [-1, 1]){ Y.add(new THREE.CylinderGeometry(3.4, 3.9, 0.6, 14), 'trim', 0, s * 2.85, 0); Y.add(new THREE.CylinderGeometry(1.7, 2.1, 1.1, 10), 'dark', 0, s * 3.6, 0); for (const x of [-0.9, -0.45, 0.45, 0.9]) Y.fine(rod(0.13, 0.1, 4.2, 6), 'dark', x, s * 3.8, 2.6); }   // the turrets
  Y.add(new THREE.CylinderGeometry(0.3, 0.5, 1.6, 7), 'dark', -9.4, 2.9, 8.6); Y.add(lathe([[0, 0.3], [0.25, 1.4], [0.9, 2.5], [1.0, 2.5], [0.5, 1.3]], 14), 'trim', -9.4, 3.9, 8.8, { rx: -0.5 });       // the dish
  for (let i = 0; i < 6; i++){ const a = -PI / 2 + (i - 2.5) * 0.2; Y.add(new THREE.CylinderGeometry(1.25, 1.25, 0.3, 10), 'deep', Math.cos(a) * 11.6, 2.0, Math.sin(a) * 11.6); }                                    // the vents
  for (let i = -5; i <= 5; i++){ const a = -PI / 2 + i * 0.105; Y.burn(Math.cos(a) * 17.4, 0, Math.sin(a) * 17.4, 0.62, 7, 1.5); }                                                                             // one long burner round its stern
  return Y;
}

/* THE HAULER (56 m): a cab, a spine, eight containers clamped to it and a block of engines: whatever is in them, it's late */
export function lighter(){
  const Y = yard(71), C = [{ z: 17, w: 3.2, h: 2.6, y: 0.6 }, { z: 22, w: 3.6, h: 3.0, y: 0.6, t: 0.85 }, { z: 26.6, w: 2.6, h: 1.7, y: -0.2, t: 0.7 }];
  Y.add(box(2.6, 2.6, 40), 'dark', 0, 0.6, -2); Y.add(loft(C), 'hull'); Y.fine(band(C, 18.4, 19.4, 0.06), 'mark');
  Y.add(loft([{ z: 23.0, w: 2.8, h: 0.55, y: 2.35, t: 0.85 }, { z: 25.4, w: 2.35, h: 0.5, y: 1.35, t: 0.85 }]), 'glass'); for (const x of [-0.9, 0.9]) Y.fine(bar([x, 2.95, 22.9], [x, 1.8, 25.5], 0.18), 'hull');
  Y.add(new THREE.CylinderGeometry(0.12, 0.12, 4, 5), 'dark', 1.6, 5.2, 19.4); Y.add(box(2.4, 0.9, 2.6), 'dark', -0.6, 3.9, 19.6);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]){
    const z = 11.8 - i * 8, role = ['box', 'mark', 'trim', 'box', 'trim', 'box', 'mark', 'box'][i * 2 + (s > 0 ? 1 : 0)];
    if (i === 2 && s > 0){ Y.add(box(4.6, 0.5, 6.8), 'dark', s * 4.2, -1.8, z); continue; }                          // (an empty berth)
    Y.add(box(5.0, 4.8, 7.0), role, s * 4.2, 0.6, z); for (let k = -2; k <= 2; k++){ Y.fine(box(0.14, 4.4, 0.3), role, s * 6.74, 0.6, z + k * 1.3, { k: 0.72 }); Y.fine(box(4.6, 0.14, 0.3), role, s * 4.2, 3.04, z + k * 1.3, { k: 0.78 }); }
    for (const q of [-3.55, 3.55]) Y.fine(box(5.3, 5.1, 0.3), 'dark', s * 4.2, 0.6, z + q);
  }
  const E = [{ z: -29, w: 4.4, h: 3.2, y: 0.6 }, { z: -27, w: 5.4, h: 3.9, y: 0.6 }, { z: -19, w: 5.0, h: 3.6, y: 0.6 }];
  Y.add(loft(E), 'hull'); Y.fine(band(E, -23.4, -22.4, 0.06), 'mark'); Y.fine(band(E, -25.6, -25.2, 0.05), 'dark');
  for (const s of [-1, 1]) for (const y of [-1.2, 2.4]) Y.bell(s * 2.3, y, -29, 1.35, 1.6, 'dark', 9);
  for (let i = 0; i < 8; i++) Y.fine(box(0.8 + Y.R() * 2, 0.5, 0.7 + Y.R()), 'dark', (Y.R() - 0.5) * 6, 4.5, -26 + Y.R() * 6);
  return Y;
}
