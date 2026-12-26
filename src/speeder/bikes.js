// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SPEEDERS: each hero's own, the riders' scout, the courier's swoop and the war skiff. Hulls are lofted through a row of
   rounded sections (loft), everything is coloured by the vertex, and each is one lit mesh, its ink and its glows. A speeder
   points along +z with its keel over the origin; `seat` is where the rider's hips go, `peg` the feet, `grip` the hands. */

import * as THREE from 'three';
import { toon, inkHull } from '../world/ink.js';
import { engine } from '../audio/sky.js';
import { pile } from './scenery.js';

const PI = Math.PI;
/* a hull through its sections: [z, half its width, half its height, its middle's height, how square (2 round → 5 boxy)] */
function loft(rows, seg = 12, x = 0){
  const P = [], I = [];
  for (const [z, w, h, y, n = 2.6] of rows) for (let i = 0; i < seg; i++){ const a = (i + 0.5) / seg * PI * 2, c = Math.cos(a), s = Math.sin(a), q = 2 / n; P.push(x + Math.sign(c) * Math.pow(Math.abs(c), q) * w, y + Math.sign(s) * Math.pow(Math.abs(s), q) * h, z); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++){ const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [j, flip] of [[0, false], [rows.length - 1, true]]){ const m = P.length / 3, [z, , , y] = rows[j]; P.push(x, y, z); for (let i = 0; i < seg; i++){ const a = j * seg + i, b = j * seg + (i + 1) % seg; flip ? I.push(m, a, b) : I.push(m, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
const tube = (pts, r, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 6);
const both = f => { f(-1); f(1); };
const DARK = 0x2c2a34, STEEL = 0x6c6878, STEEL2 = 0x8c8a98, HOT = 0x3aa8ff, LEATHER = 0x5a3626;
function burner(B, x, y, z, r, col = HOT){ B.rod(r, r * 0.9, x, y, z, DARK, { rx: PI / 2, r2: r * 0.86, seg: 12 }); B(new THREE.CircleGeometry(r * 0.72, 12).rotateY(PI).translate(x, y, z - r * 0.47), col, { glow: true, vary: 0 }); }
function bars(B, y, z, w, col = DARK){ both(s => { B(tube([[s * 0.05, y - 0.16, z + 0.16], [s * w * 0.6, y - 0.02, z + 0.1], [s * w, y, z - 0.06]], 0.032), STEEL); B.rod(0.045, 0.2, s * (w + 0.04), y, z - 0.1, col, { rz: PI / 2, seg: 8 }); }); }
function pegs(B, x, y, z){ both(s => { B.box(0.26, 0.05, 0.34, s * x, y, z, DARK); B.box(0.05, 0.3, 0.06, s * (x - 0.1), y + 0.14, z - 0.05, STEEL, { rz: s * 0.3 }); }); }

const KINDS = {
  /* the Jedi's: a long clean courier's speeder, cream and temple blue, two vanes reaching ahead of a drawn-out nose */
  jedi: { engine: 'speeder', seat: [0, 0.92, -0.35], peg: [0.36, 0.28, -0.05], grip: [0.34, 1.2, 0.42], burn: [[0, 0.62, -2.02, 0.3], [0.42, 0.42, -1.78, 0.17], [-0.42, 0.42, -1.78, 0.17]], glow: HOT, make(B){
    const W = 0xeadfc8, BL = 0x2c5c94, GO = 0xd8a84c;
    B(loft([[-1.9, 0.2, 0.2, 0.62], [-1.5, 0.36, 0.3, 0.6], [-0.9, 0.33, 0.27, 0.55, 3], [-0.2, 0.25, 0.25, 0.52, 3], [0.5, 0.31, 0.3, 0.58], [1.1, 0.26, 0.24, 0.6], [1.9, 0.15, 0.13, 0.54], [2.7, 0.05, 0.05, 0.47]]), W);
    B(loft([[0.35, 0.2, 0.08, 0.92], [0.75, 0.24, 0.2, 0.9], [1.25, 0.17, 0.12, 0.78], [1.7, 0.08, 0.05, 0.68]]), BL);                       // the cowl
    B(loft([[-1.95, 0.05, 0.1, 0.95], [-1.4, 0.13, 0.16, 0.92], [-0.85, 0.1, 0.06, 0.86]], 8), BL);                                             // the tail fairing
    B(loft([[-0.95, 0.17, 0.05, 0.86], [-0.5, 0.21, 0.075, 0.84], [0.1, 0.16, 0.07, 0.85], [0.35, 0.1, 0.05, 0.9]], 10), LEATHER);
    both(s => { B(loft([[-1.75, 0.13, 0.13, 0.42], [-1.0, 0.16, 0.15, 0.42], [-0.45, 0.07, 0.08, 0.42]], 10, s * 0.42), W); B.box(0.34, 0.06, 0.5, s * 0.3, 0.44, -1.2, STEEL);
      B(tube([[s * 0.2, 0.42, 0.7], [s * 0.42, 0.34, 1.5], [s * 0.36, 0.3, 2.5]], 0.045, 12), GO); B.box(0.05, 0.3, 0.75, s * 0.37, 0.3, 2.65, BL, { rz: s * 0.25 }); B.box(0.055, 0.31, 0.12, s * 0.37, 0.3, 2.62, GO, { rz: s * 0.25 }); });
    for (const z of [-1.62, 0.12, 0.95]) B(new THREE.TorusGeometry(z < 0 ? 0.335 : 0.275, 0.022, 4, 14).scale(1, z < 0 ? 0.85 : 1, 1).translate(0, 0.59, z), GO, { fine: true });
    pegs(B, 0.36, 0.24, -0.05); bars(B, 1.13, 0.5, 0.33); B.box(0.12, 0.05, 0.04, 0, 0.66, 1.98, 0xfff2c0, { glow: true, vary: 0 }); } },
  /* the Mandalorian's: a swoop, all engine: a great bare turbine between his knees, patched, with somebody else's paint on it */
  mando: { engine: 'swoop', seat: [0, 0.98, -0.5], peg: [0.42, 0.3, -0.1], grip: [0.4, 1.36, 0.3], burn: [[0, 0.62, -1.98, 0.36]], glow: 0xffb060, make(B){
    const M = 0x7c8c88, R = 0xb0342c, Y = 0xe0a040, BR = 0x5c4a40;
    B(loft([[-1.9, 0.34, 0.34, 0.6], [-1.5, 0.42, 0.42, 0.6], [-0.7, 0.4, 0.4, 0.6], [0.3, 0.36, 0.36, 0.6], [0.95, 0.42, 0.42, 0.62], [1.2, 0.44, 0.44, 0.62]], 14), M);
    B(new THREE.TorusGeometry(0.42, 0.07, 6, 16).translate(0, 0.62, 1.22), Y); B.rod(0.34, 0.06, 0, 0.62, 1.2, DARK, { rx: PI / 2, seg: 14 }); for (let i = 0; i < 7; i++) B.box(0.04, 0.32, 0.03, Math.sin(i / 7 * PI * 2) * 0.17, 0.62 + Math.cos(i / 7 * PI * 2) * 0.17, 1.25, STEEL2, { fine: true, rz: -i / 7 * PI * 2 });
    B(new THREE.SphereGeometry(0.1, 8, 6).translate(0, 0.62, 1.27), STEEL);
    for (const z of [-1.2, -0.35, 0.55]) B(new THREE.TorusGeometry(z > 0 ? 0.4 : 0.435, 0.035, 5, 16).translate(0, 0.6, z), z < -1 ? R : STEEL, { fine: true });
    B(loft([[0.05, 0.16, 0.1, 1.02], [0.5, 0.24, 0.17, 1.06], [0.95, 0.18, 0.1, 1.02]], 10), R); B.box(0.1, 0.14, 0.4, 0, 1.22, 0.62, Y);
    B(loft([[-1.35, 0.2, 0.05, 1.12], [-0.95, 0.24, 0.07, 1.0], [-0.4, 0.21, 0.07, 0.98], [0.05, 0.14, 0.06, 1.04]], 10), LEATHER);
    both(s => { B(tube([[s * 0.3, 0.5, 0.9], [s * 0.6, 0.42, 1.6], [s * 0.5, 0.34, 2.5]], 0.055, 12), STEEL); B(loft([[2.0, 0.05, 0.14, 0.34, 4], [2.5, 0.06, 0.22, 0.34, 4], [2.95, 0.02, 0.1, 0.36, 4]], 8, s * 0.5), s > 0 ? R : M);
      B(tube([[s * 0.36, 0.4, 0.7], [s * 0.52, 0.32, -0.3], [s * 0.5, 0.36, -1.5]], 0.07, 12), DARK); B.rod(0.09, 0.3, s * 0.5, 0.37, -1.62, BR, { rx: PI / 2 });
      B.box(0.22, 0.4, 0.55, s * 0.4, 0.98, -1.28, BR, { rz: s * 0.14 }); B.box(0.24, 0.06, 0.57, s * 0.42, 1.12, -1.28, LEATHER, { rz: s * 0.14 }); });
    B(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 9).rotateZ(PI / 2).translate(0, 1.26, -1.45), 0x6c7850);                                    // the bedroll
    B.rod(0.018, 1.5, -0.34, 1.75, -1.62, STEEL, { rx: -0.16 }); B.box(0.02, 0.32, 0.62, -0.34, 2.24, -2.05, R, { fine: true });                 // a rag on a whip of an aerial
    pegs(B, 0.45, 0.26, -0.1); bars(B, 1.3, 0.42, 0.38, LEATHER); B.rod(0.09, 0.1, 0, 0.98, 1.18, STEEL, { rx: PI / 2, seg: 10 }); B(new THREE.CircleGeometry(0.07, 10).translate(0, 0.98, 1.24), 0xffe0a0, { glow: true, vary: 0 }); } },
  /* the clone's: the Republic's own, wide armoured cowls either side of the rider's knees, white over grey, the batch's stripe */
  trooper: { engine: 'speeder', seat: [0, 0.94, -0.4], peg: [0.34, 0.3, 0.0], grip: [0.33, 1.24, 0.4], burn: [[0.26, 0.58, -1.92, 0.21], [-0.26, 0.58, -1.92, 0.21]], glow: HOT, make(B){
    const W = 0xe4e4e0, U = 0x2c5cb0, G = 0x565c6a;
    B(loft([[-1.8, 0.42, 0.2, 0.58, 4], [-1.3, 0.46, 0.27, 0.6, 4], [-0.7, 0.28, 0.24, 0.56, 4], [0.2, 0.25, 0.22, 0.55, 4], [0.9, 0.36, 0.26, 0.58, 4], [1.5, 0.3, 0.2, 0.54, 4], [2.1, 0.14, 0.09, 0.46, 3]]), G);
    B(loft([[-1.86, 0.36, 0.08, 0.82, 4], [-1.3, 0.42, 0.12, 0.84, 4], [-0.85, 0.24, 0.07, 0.82, 4]]), W); B.box(0.16, 0.03, 0.95, 0, 0.965, -1.36, U, { fine: true, vary: 0 });
    B(loft([[0.5, 0.22, 0.1, 0.86, 3.6], [0.95, 0.31, 0.19, 0.84, 3.6], [1.6, 0.25, 0.14, 0.72, 3.6], [2.25, 0.09, 0.05, 0.55, 3]]), W); B.box(0.14, 0.03, 0.75, 0, 0.965, 1.2, U, { fine: true, vary: 0, rx: 0.17 });
    B(loft([[-0.92, 0.18, 0.05, 0.86], [-0.45, 0.22, 0.07, 0.86], [0.2, 0.16, 0.06, 0.87]], 10), DARK);
    both(s => { B(loft([[-0.35, 0.03, 0.16, 0.5, 5], [0.3, 0.07, 0.31, 0.56, 5], [1.1, 0.08, 0.33, 0.56, 5], [1.75, 0.05, 0.2, 0.5, 5]], 10, s * 0.62), W); B.box(0.03, 0.12, 1.15, s * 0.7, 0.7, 0.78, U, { fine: true, vary: 0 }); B.box(0.34, 0.08, 0.3, s * 0.42, 0.56, 0.95, G); B.box(0.34, 0.08, 0.3, s * 0.42, 0.5, 0.2, G);
      B.rod(0.05, 1.5, s * 0.2, 0.33, 1.9, DARK, { rx: PI / 2 }); B.rod(0.075, 0.24, s * 0.2, 0.33, 2.6, STEEL, { rx: PI / 2 });
      B.box(0.06, 0.42, 0.42, s * 0.4, 0.94, -1.7, W, { rz: -s * 0.2 }); B.box(0.065, 0.1, 0.43, s * 0.43, 1.08, -1.7, U, { rz: -s * 0.2, vary: 0 }); });
    B.rod(0.014, 1.1, 0.3, 1.5, -1.6, DARK, { rx: -0.12, fine: true }); pegs(B, 0.32, 0.26, 0.0); bars(B, 1.17, 0.48, 0.31); both(s => B.box(0.16, 0.05, 0.04, s * 0.14, 0.62, 2.0, 0xd8f0ff, { glow: true, vary: 0 })); } },
  /* the riders': the garrison's scout, all rails and rust: a bare engine, two long rods and the steering vanes out at the end of them */
  scout: { engine: 'speeder', seat: [0, 0.9, -0.4], peg: [0.33, 0.32, -0.15], grip: [0.32, 1.16, 0.36], burn: [[0, 0.56, -1.66, 0.24]], glow: 0xff9a5a, make(B){
    const BR = 0x7a5040, D = 0x4a3a40, T = 0xa88468;
    B(loft([[-1.6, 0.24, 0.24, 0.56, 3], [-1.2, 0.34, 0.31, 0.57, 3], [-0.6, 0.27, 0.24, 0.55, 3], [0.3, 0.2, 0.17, 0.55, 3], [0.85, 0.24, 0.2, 0.58, 3], [1.2, 0.12, 0.1, 0.56, 3]]), BR);
    B(loft([[-1.5, 0.19, 0.06, 0.88], [-1.0, 0.2, 0.09, 0.86], [-0.45, 0.2, 0.065, 0.83], [0.1, 0.13, 0.05, 0.84]], 10), DARK); B.box(0.5, 0.2, 0.55, 0, 0.4, -1.1, D);
    both(s => { B.box(0.07, 0.3, 0.5, s * 0.33, 0.56, -1.05, T); B.rod(0.04, 2.0, s * 0.13, 0.52, 1.95, STEEL, { rx: PI / 2 }); B(tube([[s * 0.13, 0.52, 2.7], [s * 0.3, 0.5, 2.9], [s * 0.33, 0.46, 3.05]], 0.035, 6), D);
      B.box(0.035, 0.52, 0.62, s * 0.36, 0.44, 3.1, T, { rz: s * 0.12 }); B.box(0.04, 0.12, 0.63, s * 0.375, 0.6, 3.1, 0xa83a30, { rz: s * 0.12, vary: 0 }); });
    B.box(0.3, 0.05, 0.14, 0, 0.52, 2.3, D); B.box(0.12, 0.1, 0.5, 0, 0.3, 0.9, D); B.rod(0.035, 0.7, 0, 0.27, 1.4, DARK, { rx: PI / 2 });
    pegs(B, 0.33, 0.28, -0.15); bars(B, 1.1, 0.42, 0.3); B.box(0.08, 0.05, 0.04, 0, 0.7, 1.12, 0xff4a2a, { glow: true, vary: 0 }); } },
  /* the courier's: black, low and much too fast, a blade for a nose and three burners */
  courier: { engine: 'swoop', seat: [0, 0.88, -0.45], peg: [0.36, 0.26, -0.2], grip: [0.34, 1.1, 0.4], burn: [[0, 0.7, -2.1, 0.27], [0.36, 0.42, -2.0, 0.2], [-0.36, 0.42, -2.0, 0.2]], glow: 0xff5a4a, make(B){
    const K = 0x2a2834, K2 = 0x3c3a4a, R = 0xd0382c, S = 0xa8a4b4;
    B(loft([[-1.95, 0.3, 0.24, 0.62, 3], [-1.4, 0.42, 0.3, 0.58, 3], [-0.6, 0.28, 0.24, 0.52, 3], [0.3, 0.25, 0.22, 0.52, 3], [1.0, 0.33, 0.22, 0.56, 3], [2.0, 0.2, 0.1, 0.5, 3], [3.2, 0.03, 0.03, 0.42, 3]]), K);
    B(loft([[0.35, 0.19, 0.07, 0.88], [0.9, 0.27, 0.17, 0.82], [1.7, 0.16, 0.09, 0.68], [2.5, 0.05, 0.03, 0.55]]), K2); B.box(0.06, 0.03, 1.5, 0, 0.88, 1.45, R, { fine: true, vary: 0, rx: 0.19 });
    B(loft([[-0.95, 0.18, 0.05, 0.84], [-0.5, 0.21, 0.07, 0.81], [0.15, 0.15, 0.06, 0.82]], 10), DARK);
    both(s => { B(loft([[-2.0, 0.17, 0.17, 0.42], [-1.2, 0.2, 0.19, 0.42], [-0.5, 0.05, 0.06, 0.42]], 10, s * 0.36), K2); B.box(0.05, 0.62, 0.7, s * 0.5, 0.95, -1.72, K, { rz: -s * 0.45, rx: -0.25 }); B.box(0.055, 0.1, 0.72, s * 0.6, 1.18, -1.8, R, { rz: -s * 0.45, rx: -0.25, vary: 0 });
      B.box(0.75, 0.05, 0.42, s * 0.5, 0.42, 1.75, K2, { ry: s * 0.5 }); B.box(0.3, 0.055, 0.12, s * 0.76, 0.42, 1.62, R, { ry: s * 0.5, vary: 0 }); });
    B.box(0.5, 0.34, 0.42, 0, 1.02, -1.35, S); B.box(0.52, 0.08, 0.1, 0, 1.02, -1.35, R, { vary: 0 }); B.box(0.1, 0.08, 0.02, 0, 1.12, -1.57, 0x7affc8, { glow: true, vary: 0 });     // the case
    pegs(B, 0.34, 0.24, -0.2); bars(B, 1.04, 0.46, 0.31); both(s => B.box(0.16, 0.035, 0.05, s * 0.13, 0.62, 2.0, 0xff4a3a, { glow: true, vary: 0 })); } },
  /* the garrison's war skiff: an open deck on six pods, a shield along each rail, a man at the wheel and a gun on the bow */
  skiff: { engine: 'gunship', seat: [0, 0, 0], peg: [0, 0, 0], grip: [0, 0, 0], burn: [[1.25, 0.95, -5.3, 0.5], [-1.25, 0.95, -5.3, 0.5], [0, 0.85, -5.35, 0.38]], glow: 0xff9a5a, ink: 0.035, make(B){
    const H = 0x7c7470, D = 0x46404c, T = 0xb08a62, R = 0xa8342c;
    B(loft([[-5.0, 1.5, 0.45, 0.95, 5], [-4.2, 2.05, 0.55, 0.92, 5], [0, 2.15, 0.52, 0.9, 5], [3.0, 1.9, 0.5, 0.92, 5], [4.6, 1.1, 0.36, 1.0, 4], [5.5, 0.35, 0.16, 1.1, 4]], 16), H);
    B.box(3.6, 0.1, 7.4, 0, 1.45, -0.6, D); for (let i = 0; i < 9; i++) B.box(3.5, 0.03, 0.06, 0, 1.51, -4 + i * 0.86, H, { fine: true });
    both(s => { for (const z of [-3.6, -0.6, 2.2]){ B(loft([[z - 0.95, 0.2, 0.2, 0.55], [z - 0.4, 0.4, 0.36, 0.55], [z + 0.5, 0.4, 0.36, 0.55], [z + 1.0, 0.16, 0.16, 0.55]], 10, s * 2.35), T); B(new THREE.TorusGeometry(0.4, 0.05, 5, 12).translate(s * 2.35, 0.55, z), R, { fine: true }); B(new THREE.CircleGeometry(0.3, 10).rotateX(PI / 2).translate(s * 2.35, 0.17, z), 0x9ae4ff, { glow: true, vary: 0 }); }
      for (const z of [-2.9, -1.0, 0.9]){ B.box(0.1, 0.72, 1.6, s * 1.95, 1.84, z, z === -1.0 ? R : H, { rz: -s * 0.08 }); B.box(0.13, 0.09, 1.66, s * 1.93, 2.2, z, D, { rz: -s * 0.08 }); } });
    B.rod(0.55, 0.5, 0, 1.75, 3.1, D, { seg: 10 }); B.box(1.0, 0.7, 0.16, 0, 2.3, 3.05, R); B.box(1.2, 0.1, 0.2, 0, 2.66, 3.05, D); both(s => { B.rod(0.09, 2.2, s * 0.2, 2.2, 4.1, DARK, { rx: PI / 2 }); B.rod(0.14, 0.3, s * 0.2, 2.2, 5.1, STEEL, { rx: PI / 2 }); });
    B.box(0.9, 0.85, 0.35, 0, 1.9, -3.05, D); B(new THREE.TorusGeometry(0.3, 0.04, 5, 14).rotateX(-0.6).translate(0, 2.38, -3.25), STEEL); B.rod(0.05, 3.4, 1.4, 3.1, -4.3, D); B.box(0.04, 0.8, 1.5, 1.4, 4.2, -5.05, R, { fine: true }); B.box(0.9, 0.6, 0.7, -1.0, 1.8, -4.1, T); B.box(0.7, 0.5, 0.6, 0.2, 1.75, -4.25, 0x6c7850); } },
};
export const bikeOf = hero => (KINDS[hero] ? hero : 'jedi');
export const seatOf = kind => KINDS[kind] || KINDS.scout;

let lit = null; const geos = new Map(), cone = new THREE.ConeGeometry(1, 1, 12, 1, true).translate(0, -0.5, 0).rotateX(PI / 2);
const material = () => lit || (lit = Object.assign(toon(0xffffff).clone(), { vertexColors: true }));
/* one speeder: { g, kind, step(t, power 0..1): its burners, drop() } */
export function makeBike(kind, { quiet = false } = {}){
  const K = KINDS[kind] || KINDS.scout;
  if (!geos.has(kind)){ const B = pile(); K.make(B); geos.set(kind, B.done()); }
  const q = geos.get(kind), g = new THREE.Group(), body = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(body);
  const add = (geo, mat, cast) => { if (!geo) return; const m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = !!cast; m.userData.keepGeo = true; body.add(m); return m; };
  add(q.lit, material(), true); add(q.ink, inkHull(K.ink || 0.016)); add(q.glow, glowMat());
  const flame = new THREE.MeshBasicMaterial({ color: K.glow, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), core = new THREE.MeshBasicMaterial({ color: 0xf4fcff, toneMapped: false }), jets = [];
  for (const [x, y, z, r] of K.burn) for (const [mat, w, l] of [[flame, 0.66, 5.4], [core, 0.36, 2.2]]){ const m = new THREE.Mesh(cone, mat); m.position.set(x, y, z - r * 0.3); m.scale.set(r * w, r * w, r * l); m.userData.l = r * l; m.userData.keepGeo = true; body.add(m); jets.push(m); }
  if (!quiet) engine(g, K.engine, { size: 0.6, bus: 'sfx' });
  return { g, body, kind, seat: K.seat, peg: K.peg, grip: K.grip,
    step(t, power = 0.4){ jets.forEach((m, i) => { m.scale.z = m.userData.l * (0.35 + power * 1.1) * (1 + Math.sin(t * 47 + i * 2.1) * 0.12 + Math.sin(t * 29 + i) * 0.08); }); },
    drop(){ g.removeFromParent(); flame.dispose(); core.dispose(); } };
}
let glowM = null; const glowMat = () => glowM || (glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
export function warmBikes(){ return Object.keys(KINDS).map(k => makeBike(k, { quiet: true })); }
