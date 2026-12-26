// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT THE SPEEDER CHASE GOES THROUGH: the canyon, the flats and the old mine, in straight lengths of CHUNK metres that are
   laid along the road as it bends (road.js bent). A few lengths of each are built once, coloured by the vertex and merged,
   so a whole view of road is about thirty draws. Along z every length ends the way it begins, so any may follow any. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared } from '../state.js';
import { toon, inkHull, hullGeo, farHaze, ARENA_INK_GROW } from '../world/ink.js';
import { rng, butte, rockArch, hullPlate } from '../world/shapes.js';
import { ROAD, CHUNK, segAt, bent, roll } from './road.js';
import { D } from './state.js';
import { RIDE, BLOCKS } from '../data/speeder.js';

const plate = (...a) => { const q = hullPlate(...a), l = [q.shell, q.frame].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; }); return mergeGeometries(l); };
const PI = Math.PI, C = new THREE.Color(), Q = new THREE.Color();
/* the colours of the place */
export const TINT = {
  rock: [0xd2794e, 0xc66c46, 0xd98a5c, 0xb9603f, 0xd4845a, 0xc2684a], rim: 0xf0c894, scree: 0xc08058, sand: 0xe6b482, sandD: 0xcc9264,
  salt: 0xf0d8b0, saltD: 0xd8b088, bone: 0xf4e8cc, steel: 0x5a5464, steelD: 0x38343f, rust: 0xa8543a, cloth: 0xb0342c, wood: 0x6e4a36,
  mine: [0x6a5260, 0x5c4654, 0x785e68, 0x4e3c4c], mineFloor: 0x7c6460, crystal: 0x6affe4, crystalD: 0x2a8a98, lamp: 0xffc878, hull: 0x9aa0a8, white: 0xe4e0d8, red: 0xff4a2a,
};

/* a pile of coloured shapes that becomes three meshes: what is lit, its ink, and what glows */
export function pile(){
  const lit = [], fine = [], glow = [];
  const plain = (g, col, vary, R) => {
    const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position') q.deleteAttribute(k);
    q.computeVertexNormals();
    const p = q.attributes.position, c = new Float32Array(p.count * 3), nn = q.attributes.normal;
    for (let i = 0; i < p.count; i += 3){
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      C.setHex(typeof col === 'function' ? col(cx, cy, cz, nn.getY(i), i / 3) : col); if (vary) C.multiplyScalar(1 + (R ? R() - 0.5 : Math.sin(cx * 12.9 + cy * 7.7 + cz * 3.1) * 0.5) * vary);
      for (let k = 0; k < 3; k++) c.set([C.r, C.g, C.b], (i + k) * 3);
    }
    q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return q;
  };
  const B = (g, col, o = {}) => { (o.glow ? glow : o.fine ? fine : lit).push(plain(g, col, o.vary ?? 0.07, o.R)); return B; };   // (fine: too small, or too flat, for an ink line)
  B.box = (w, h, d, x, y, z, col, o = {}) => { const g = new THREE.BoxGeometry(w, h, d); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); return B(g.translate(x, y, z), col, o); };
  B.rod = (r, h, x, y, z, col, o = {}) => { const g = new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 7); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); return B(g.translate(x, y, z), col, o); };
  B.done = () => ({ lit: lit.length ? mergeGeometries([...lit, ...fine]) : fine.length ? mergeGeometries(fine) : null, ink: lit.length ? hullGeo(mergeGeometries(lit.map(g => { const q = g.clone(); q.deleteAttribute('color'); q.deleteAttribute('normal'); return q; }))) : null, glow: glow.length ? mergeGeometries(glow) : null });
  return B;
}
let MATS = null;
function mats(){
  if (MATS) return MATS;
  const lit = toon(0xffffff).clone(); lit.vertexColors = true; lit.onBeforeCompile = () => {}; lit.customProgramCacheKey = () => 'ride-lit';
  // the ground: streaks and patches that run with the road, so the speed shows underneath you
  const ground = lit.clone();
  ground.onBeforeCompile = sh => {
    sh.uniforms.uD = GROUND.d;
    sh.vertexShader = 'varying vec2 vRide; uniform float uD;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRide = vec2(position.x, (modelMatrix * vec4(position, 1.0)).z + uD);');
    sh.fragmentShader = `varying vec2 vRide;
float rHash(vec2 p){ p = mod(p, 512.0); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), f.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float gA = rNoise(vec2(vRide.x * 0.9, vRide.y * 0.09)), gB = rNoise(vec2(vRide.x * 0.16, vRide.y * 0.05) + 9.0), gC = rNoise(vec2(vRide.x * 2.6, vRide.y * 0.35) + 31.0);
  diffuseColor.rgb *= 1.0 + 0.10 * (smoothstep(0.52, 0.58, gA) - smoothstep(0.38, 0.44, 1.0 - gA) * 0.6) + 0.12 * (gB - 0.5) - 0.12 * smoothstep(0.7, 0.74, gC);`);
  };
  ground.customProgramCacheKey = () => 'ride-ground';
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  return MATS = { lit: bent(lit), ground: bent(ground), glow: bent(glow), ink: bent(inkHull(0.07, ARENA_INK_GROW)), far: null };
}
const GROUND = { d: { value: 0 } };

/* ---------- the rock ---------- */
const strata = (seed) => (x, y, z, up) => up > 0.75 ? (y > 2 ? TINT.rim : TINT.scree) : TINT.rock[Math.abs(Math.floor(y / 6.5 + seed)) % 6];
// the canyon's wall in section, from the road out and up: [out, up, how far it may wander]. The tall faces are laid in beds
const WALL = (() => {
  const L = [[9.6, -0.2, 0.3], [10.6, 1.8, 0.7], [11.8, 8.8, 1.0], [14.8, 9.8, 1.4], [15.6, 20, 1.3], [19.4, 21.4, 2.0], [20.4, 34, 1.8], [25, 36, 2.6], [26.4, 50, 2.4], [62, 53, 0]], out = [];
  L.forEach((p, i) => { out.push([...p, i]); const q = L[i + 1]; if (q && q[1] - p[1] > 6){ const n = Math.round((q[1] - p[1]) / 3.4); for (let k = 1; k < n; k++){ const u = k / n; out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, i]); } } });
  return out;
})();
function wall(side, seed, { lift = 0, cut = null } = {}){
  const R = rng(seed), rows = 24, n = WALL.length, P = [], I = [], ph = [R() * 6, R() * 6, R() * 6], jag = WALL.map(() => Array.from({ length: rows + 1 }, () => R() - 0.5));
  for (let i = 0; i <= rows; i++){
    const u = i / rows, z = u * CHUNK, win = Math.pow(Math.sin(u * PI), 0.45);   // (0 at both ends, where the next length joins on)
    const col = Math.sin(i * 12.9 + seed) * 0.5;   // (each column of the face stands in or out as one)
    for (let k = 0; k < n; k++){
      const [ox, oy, a, o] = WALL[k], flute = Math.pow(Math.abs(Math.sin(u * PI * 5 + ph[0] + Math.sin(u * 9 + ph[1]))), 0.6);
      let x = ox + win * (a * (Math.sin(u * PI * 2 + ph[2]) * 0.8 + (flute - 0.5) * 1.1 + col * 0.8 + jag[k][i] * 0.35) + (o > 1 && o < 8 ? 0.6 : 0)), y = oy + win * (o > 0 ? jag[k][i] * 0.35 + lift * (o > 2 ? 1 : 0) : 0);
      if (cut) [x, y] = cut(x, y, z, k);
      P.push(side * Math.max(x, 9.4), y, z);
    }
  }
  for (let i = 0; i < rows; i++) for (let k = 0; k < n - 1; k++){ const a = i * n + k, b = a + 1, c = a + n, d = c + 1; side > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
// its beds of rock: one colour a course, all the way along, the ledges pale where the sun lies on them
const beds = () => (x, y, z, up, f) => { const k = Math.floor(f / 2) % (WALL.length - 1); return up > 0.7 ? (k ? TINT.rim : TINT.scree) : TINT.rock[(k * 5 + (k >> 2)) % 6]; };
function ground(col, w, edge, R){   // flat, in strips across it, so it can bend
  const g = new THREE.PlaneGeometry(w * 2, CHUNK, w > 40 ? 24 : 10, 9).rotateX(-PI / 2).translate(0, 0, CHUNK / 2);
  return [g, (x, y, z) => Math.abs(x) > edge ? (col[1]) : col[0]];
}
function stones(B, R, n, x0, x1, col, big = 1){
  for (let i = 0; i < n; i++){ const s = (0.25 + R() * R() * 1.1) * big, g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.7, 1); g.rotateY(R() * 6); g.translate((R() < 0.5 ? -1 : 1) * (x0 + R() * (x1 - x0)), s * 0.25, 2 + R() * (CHUNK - 4)); B(g, col, { fine: s < 0.5 }); }
}
// a beast's ribs, arched right over the road, dead a very long time
function ribs(B, R, z0, n, w, h){
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]){
    const pts = [], k = 0.78 + 0.22 * Math.sin((i + 0.5) / n * PI), broke = R() < 0.18;
    for (let j = 0; j <= 7; j++){ const a = j / 7 * PI * (broke ? 0.3 : 0.47); pts.push(new THREE.Vector3(sd * w * k * Math.cos(a) * (1 + 0.1 * Math.sin(a * 2)), h * k * Math.sin(a) - 0.6, z0 + i * 3.6 + Math.sin(a) * 1.6)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 9, 0.42, 6), p = g.attributes.position;
    B(g, TINT.bone);
  }
  for (let i = 0; i < n; i++) B.box(1.5, 1.2, 2.3, 0, h * (0.78 + 0.22 * Math.sin((i + 0.5) / n * PI)) - 0.4, z0 + i * 3.6 + 1.6, TINT.bone, { rx: 0.1 });
}
function mast(B, x, z, h, R){   // a moisture mast
  B.rod(0.32, h, x, h / 2, z, TINT.white, { r2: 0.2 }); B.rod(0.62, 1.4, x, 0.7, z, TINT.steel);
  for (let i = 0; i < 3; i++) B.box(1.7 - i * 0.3, 0.16, 0.5, x, h * 0.62 + i * 0.7, z, TINT.steel, { ry: i * 0.7 });
  B.rod(0.5, 0.9, x, h * 0.55, z, TINT.rust); B.box(0.12, 0.12, 0.12, x, h + 0.1, z, TINT.red, { glow: true, vary: 0 });
}

/* ---------- the lengths ---------- */
const LENGTHS = {
  canyon: [0, 1, 2, 3, 4].map(n => () => {
    const R = rng(901 + n * 37), B = pile(), G = pile();
    G(...ground([TINT.sand, TINT.scree], 12, 7.4, R), { vary: 0.03, fine: true });
    B(wall(1, 11 + n * 7, { lift: n * 1.5 }), beds()); B(wall(-1, 57 + n * 5, { lift: 5 - n }), beds());
    stones(B, R, 9, 8.8, 10.2, TINT.scree);
    if (n === 1){   // a natural bridge, high over the road
      B(rockArch(34, 25, 4.6, 5).translate(0, 0, 27), strata(1));
    }
    if (n === 2){   // somebody lived here: doors and lit windows cut into the ledges, a rope bridge from one side to the other
      for (const sd of [-1, 1]) for (let i = 0; i < 6; i++){ const z = 6 + i * 8 + R() * 2, y = i % 2 ? 10.6 : 22.4, x = sd * (i % 2 ? 15.2 : 20.2); B.box(2.2, 3.4, 4.6, x, y + 1.4, z, TINT.rim); B.box(0.3, 1.9, 1.1, x - sd * 1.05, y + 1, z - 1, TINT.wood, { fine: true }); B.box(0.2, 0.8, 0.8, x - sd * 1.08, y + 1.7, z + 1, TINT.lamp, { glow: true, vary: 0 }); }
      for (let i = 0; i <= 16; i++){ const u = i / 16, x = -15 + 30 * u, y = 10.6 - 2.2 * 4 * u * (1 - u); B.box(1.7, 0.14, 1.9, x, y, 31, TINT.wood); for (const s of [-1, 1]) B.box(0.09, 1.1, 0.09, x, y + 0.55, 31 + s * 0.95, TINT.wood, { fine: true }); }
      for (const s of [-1, 1]) for (let i = 0; i < 16; i++){ const u = (i + 0.5) / 16, x = -15 + 30 * u, y = 11.75 - 2.2 * 4 * u * (1 - u); B.box(2, 0.08, 0.08, x, y, 31 + s * 0.95, TINT.cloth, { fine: true, rz: 2.2 * 4 * (2 * u - 1) / 30 }); }
    }
    if (n === 3){   // a freighter that never made it: its nose is in one wall and its engines hang out of the other
      const g = new THREE.CylinderGeometry(2.6, 3.4, 40, 10).rotateZ(PI / 2 - 0.16).translate(-1, 19.5, 30); B(g, TINT.hull);
      for (let i = -3; i <= 3; i++) B(new THREE.TorusGeometry(3.25 - i * 0.12, 0.28, 5, 12).rotateY(PI / 2).rotateZ(-0.16).translate(i * 4.6 - 1, 19.5 - i * 0.74, 30), i % 2 ? TINT.rust : TINT.steelD);
      B(plate(4, 3, 0.4, 3).rotateX(0.9).translate(4, 23, 30), TINT.rust); for (let i = 0; i < 4; i++) B.rod(0.06, 5 + i * 1.6, -6 + i * 4, 15 - i * 0.7, 28.4 + (i % 2) * 2, TINT.steelD, { fine: true });
    }
    if (n === 4){ for (let i = 0; i < 4; i++){ const z = 7 + i * 12, y = 15 + (i % 2) * 5; const c = [TINT.cloth, 0xe0a040, 0x3a6a8a, TINT.cloth][i];   // lines of cloth from wall to wall
      for (let k = 0; k < 18; k++){ const u = (k + 0.5) / 18, x = -15.5 + 31 * u, yy = y - 3 * 4 * u * (1 - u) * 0.5; B.box(1.76, 0.06, 0.06, x, yy, z, TINT.steelD, { fine: true, rz: 1.5 * 4 * (2 * u - 1) / 31 }); if (k % 2) B(new THREE.PlaneGeometry(0.9, 1.5).translate(x, yy - 0.8, z), c, { fine: true }), B(new THREE.PlaneGeometry(0.9, 1.5).rotateY(PI).translate(x, yy - 0.8, z), c, { fine: true }); } } }
    return [B, G];
  }),
  flats: [0, 1, 2, 3].map(n => () => {
    const R = rng(311 + n * 53), B = pile(), G = pile();
    G(...ground([TINT.salt, TINT.saltD], 330, 16, R), { vary: 0.03, fine: true });
    stones(B, R, 14, 17, 60, TINT.rock[1], 1.6); stones(B, R, 5, 60, 140, TINT.rock[0], 6);
    for (let i = 0; i < 2; i++){ const sd = i ? 1 : -1, r = 9 + R() * 16; B(butte(r, 18 + R() * 40, 70 + n * 9 + i, { slim: R() * 0.8, seg: 16 }).translate(sd * (62 + R() * 130), 0, 10 + R() * 34), strata(n + i)); }
    if (n === 0) for (const sd of [-1, 1]) mast(B, sd * (18.5 + R() * 3), 12 + R() * 28, 9, R);
    if (n === 1) ribs(B, R, 8, 10, 19, 15);
    if (n === 2){ const x = -30; B(new THREE.CylinderGeometry(6, 7.5, 34, 12, 1, false).rotateX(PI / 2).rotateY(0.5).rotateZ(0.06).translate(x, 2.6, 27), TINT.hull); for (let i = -2; i <= 2; i++) B(new THREE.TorusGeometry(7.1 - i * 0.3, 0.5, 5, 14).rotateY(0.5).translate(x + i * 3.4, 2.6, 27 + i * 6.2), i % 2 ? TINT.rust : TINT.steel); B(plate(7, 6, 0.6, 9).rotateX(0.6).rotateY(1).translate(-20, 2, 40), TINT.rust); mast(B, 21, 40, 7, R); }
    if (n === 3){ for (const sd of [-1, 1]) for (let i = 0; i < 3; i++){ const z = 9 + i * 18; B.box(0.5, 3.2, 0.5, sd * 17.4, 1.6, z, TINT.steel); B.box(0.3, 0.3, 0.3, sd * 17.4, 3.35, z, TINT.lamp, { glow: true, vary: 0 }); } B(rockArch(56, 34, 6, 12).translate(0, 0, 30), strata(4)); }
    return [B, G];
  }),
  mine: [0, 1, 2].map(n => () => {
    const R = rng(77 + n * 91), B = pile(), G = pile(), open = n === 2;
    G(...ground([TINT.mineFloor, TINT.mine[3]], open ? 8.8 : 9.4, 6.6, R), { vary: 0.05, fine: true });
    for (const x of [-1.1, 1.1]) B.box(0.16, 0.12, CHUNK, x * 2, 0.06, CHUNK / 2, TINT.steel, { fine: true, vary: 0 });
    for (let i = 0; i < 18; i++) B.box(5.4, 0.07, 0.5, 0, 0.04, 1.5 + i * 3, TINT.wood, { fine: true });
    const col = (x, y, z) => TINT.mine[Math.abs(Math.floor(z / 5 + y / 3 + x)) % 4];
    if (!open){
      const cols = 12, rows = 18, P = [], I = [], jag = Array.from({ length: rows + 1 }, () => Array.from({ length: cols + 1 }, () => R()));
      for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++){ const a = -0.12 + k / cols * (PI + 0.24), w = Math.pow(Math.sin(i / rows * PI), 0.4) * jag[i][k] * 1.1; P.push(Math.cos(a) * (9.2 + w), Math.sin(a) * (10 + w) + 0.6, i / rows * CHUNK); }
      for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++){ const a = i * (cols + 1) + k, c = a + cols + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); B(g, col, { fine: true });
    } else {   // the great gallery: a causeway over the dark, the working lit from below by what they were digging for
      for (const sd of [-1, 1]){ B.box(0.9, 5, CHUNK, sd * 9.1, -2.6, CHUNK / 2, TINT.mine[1]);
        const P = [], I = []; for (let i = 0; i <= 12; i++) for (let k = 0; k < 7; k++){ const win = Math.pow(Math.sin(i / 12 * PI), 0.35), q = [[9.2, 10.6], [30, 24], [46, 12], [52, -8], [44, -26], [24, -34], [9, -36]][k], base = [[9.2, 10.6], [9.4, 7], [9.5, 3], [9.5, 0], [9.5, -10], [9.3, -24], [9, -36]][k]; P.push(sd * (base[0] + (q[0] - base[0]) * win + R() * 2 * win), base[1] + (q[1] - base[1]) * win, i / 12 * CHUNK); }
        for (let i = 0; i < 12; i++) for (let k = 0; k < 6; k++){ const a = i * 7 + k, c = a + 7; sd > 0 ? I.push(a, a + 1, c, a + 1, c + 1, c) : I.push(a, c, a + 1, a + 1, c, c + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); B(g, col, { fine: true });
        for (let i = 0; i < 12; i++){ const h = 4 + R() * 12, x = sd * (17 + R() * 22), z = 8 + R() * 38, y = -30 + R() * 14; B(new THREE.CylinderGeometry(0.1, 0.9 + R(), h, 5).rotateZ(-sd * R() * 0.8).rotateX(R() - 0.5).translate(x, y, z), i % 3 ? TINT.crystal : 0xa8fff0, { glow: true, vary: 0.25 }); }
        for (let i = 0; i < 5; i++) B(new THREE.CylinderGeometry(0.05, 0.5 + R() * 0.4, 3 + R() * 4, 5).rotateZ(sd * (1.2 + R())).translate(sd * (30 + R() * 14), 2 + R() * 14, 14 + i * 6.5), TINT.crystal, { glow: true, vary: 0.25 }); }
      B(new THREE.TorusGeometry(7, 0.8, 6, 18).rotateY(PI / 2 - 0.3).translate(24, 4, 27), TINT.rust); for (let i = 0; i < 6; i++) B(new THREE.BoxGeometry(0.5, 13.4, 0.5).rotateX(i * PI / 6).rotateY(-0.3).translate(24, 4, 27), TINT.steel);   // the old wheel
      const roof = new THREE.PlaneGeometry(27, CHUNK, 4, 9).rotateX(PI / 2).translate(0, 10.7, CHUNK / 2); B(roof, TINT.mine[1], { fine: true });
      const cap = new THREE.Shape([[-14, -1], [14, -1], [14, 12], [-14, 12]].map(p => new THREE.Vector2(...p))), hole = new THREE.Path(); hole.absellipse(0, 0.6, 9.1, 9.9, -0.12, PI + 0.12); cap.holes.push(hole);
      for (const z of [0.1, CHUNK - 0.1]) for (const f of [0, PI]) B(new THREE.ShapeGeometry(cap, 14).rotateY(f).translate(0, 0, z), TINT.mine[1], { fine: true });   // (where it opens off the tunnel)
    }
    for (let i = 0; i < 6; i++){ const z = 4.5 + i * 9;   // the ribs that hold it up, a lamp on each
      for (const sd of [-1, 1]){ B.box(0.55, 8.4, 0.7, sd * 8.9, 4.2, z, TINT.steelD); B.box(0.6, 3.8, 0.75, sd * 7.7, 9.0, z, TINT.steelD, { rz: sd * 0.72 }); if (i % 2 === (sd > 0 ? 0 : 1)){ B.box(0.22, 1.5, 0.34, sd * 8.52, 4.4, z, TINT.lamp, { glow: true, vary: 0 }); } }
      B.box(13.4, 0.6, 0.7, 0, 10.1, z, TINT.steelD);
    }
    for (let i = 0; i < 12; i++) B.rod(0.24, 4.5, -8.4, 7.2, 2.25 + i * 4.5, TINT.rust, { rx: PI / 2, seg: 6 });
    if (n === 1){ for (let i = 0; i < 8; i++){ const sd = i % 2 ? 1 : -1; for (let k = 0; k < 3; k++) B(new THREE.CylinderGeometry(0.04, 0.3 + R() * 0.25, 1.2 + R() * 2, 5).rotateZ(sd * (0.6 + R() * 0.9)).translate(sd * (8.6 - R() * 0.4), 1 + R() * 5, 3 + i * 6 + k), k ? TINT.crystal : 0xb8fff2, { glow: true, vary: 0.2 }); } }
    return [B, G];
  }),
  out: [0, 1].map(n => () => {   // out of the far side of the mountain: a shelf high over the plain, at the end of the day
    const R = rng(501 + n * 17), B = pile(), G = pile();
    G(...ground([TINT.sand, TINT.sandD], 13.5, 12, R), { vary: 0.03, fine: true });
    G(new THREE.PlaneGeometry(700, CHUNK, 6, 6).rotateX(-PI / 2).translate(-364, -70, CHUNK / 2), TINT.saltD, { vary: 0.05, fine: true });
    B(wall(1, 211 + n * 7, { lift: n * 2, cut: (x, y) => [x + 3, y] }), beds());
    { const P = [], I = []; for (let i = 0; i <= 14; i++) for (let k = 0; k < 4; k++){ const win = Math.pow(Math.sin(i / 14 * PI), 0.4), q = [[13.2, 0], [14.2, -9], [17, -24], [24, -72]][k]; P.push(-(q[0] + win * R() * 2 * (k ? 1.4 : 0.25)), q[1], i / 14 * CHUNK); } for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++){ const a = i * 4 + k, c = a + 4; I.push(a, a + 1, c, a + 1, c + 1, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); B(g, strata(n)); }
    stones(B, R, 7, 12, 13, TINT.scree); if (!n) mast(B, -12.6, 30, 6, R);
    return [B, G];
  }),
};
/* what closes the join between two stretches: the canyon's mouth, and the mine's two doors */
const JOINS = {
  'canyon>flats': () => { const B = pile(); for (const [x, r, h, s] of [[34, 25, 64, 3], [-36, 26, 58, 8], [88, 34, 78, 14], [-92, 36, 70, 5]]) B(butte(r, h, s, { slim: 0.1, seg: 26, flat: 0.8, skirt: 0.12 }).translate(x, 0, 4), strata(s)); return B; },
  'flats>mine': () => cliff(-1), 'mine>out': () => cliff(1),
  'canyon>mine': () => cliff(-1), 'mine>flats': () => cliff(1),
};
function cliff(face){   // a mountain's side with the way in at its foot
  const B = pile(), R = rng(43), P = [], I = [], W = 15, hole = 9.6;
  const xs = [-190, -140, -100, -72, -50, -34, -22, -14, -hole, hole, 14, 22, 34, 50, 72, 100, 140, 190], ys = [-1, 6, 11.4, 18, 27, 38, 50, 64, 80, 96];
  for (const y of ys) for (const x of xs){ const far = Math.abs(x); P.push(x + (far > hole ? (R() - 0.5) * 5 : 0), y * (y > 12 ? 0.86 + 0.24 * Math.sin(x * 0.05 + 1) : 1) + (y > 12 ? (R() - 0.5) * 4 : 0), face * (Math.max(0, y - 11) * 0.42 * -1 + (far > hole + 1 ? 2 + R() * 5 : 0.4) - far * 0.06)); }
  const n = xs.length;
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n - 1; i++){ if (i === 8 && j < 2) continue; const a = j * n + i, b = a + 1, c = a + n, d = c + 1; face > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); B(g, strata(3));
  for (const sd of [-1, 1]){ B.box(2.2, 12, 2.6, sd * 9.9, 6, face * 1.5, TINT.steelD); B.box(1.2, 1.2, 0.3, sd * 9.9, 9.2, face * 2.95, TINT.lamp, { glow: true, vary: 0 }); for (let i = 0; i < 4; i++) B.box(2.4, 0.5, 2.8, sd * 9.9, 1.4 + i * 2.6, face * 1.5, i % 2 ? 0xe0a040 : TINT.steel); }
  B.box(23, 2.4, 3, 0, 12, face * 1.5, TINT.steelD); B.box(15, 0.4, 0.3, 0, 12.4, face * 3.1, TINT.lamp, { glow: true, vary: 0 });
  for (let i = -5; i <= 5; i++) B.box(0.9, 1.2, 0.3, i * 1.9, 11.4, face * 3.05, i % 2 ? 0xe0a040 : TINT.steel, { rz: 0.5 });
  return B;
}

/* ---------- what stands in the road ---------- */
const SORTS = {
  mine: () => { const B = pile(); B.rod(0.62, 0.3, 0, 0.2, 0, TINT.steelD, { seg: 10, r2: 0.5 }); B.rod(0.3, 0.14, 0, 0.42, 0, 0xff5a2a, { seg: 10, glow: true, vary: 0 }); for (let i = 0; i < 5; i++) B.rod(0.05, 0.5, Math.sin(i * 1.257) * 0.6, 0.2, Math.cos(i * 1.257) * 0.6, TINT.steel); return B; },
  spire: (R, k) => { const B = pile(); B(butte(1.5, k === 'flats' ? 7 : 13, 5 + Math.floor(R() * 90), { slim: 0.55, seg: 14, flat: 1, skirt: 0.3 }), strata(R() * 5)); return B; },
  boulder: (R) => { const B = pile(), g = new THREE.DodecahedronGeometry(1.55, 0); g.scale(1.05, 0.72, 0.85); g.rotateY(R() * 6); B(g.translate(0, 0.35, 0), TINT.rock[Math.floor(R() * 4)], { vary: 0.16 }); return B; },
  ledge: (R) => { const B = pile(); for (let i = 0; i < 6; i++){ const g = new THREE.DodecahedronGeometry(1, 0); g.scale(0.95, 0.55 + R() * 0.12, 0.75); g.rotateY(R() * 0.8); B(g.translate(-3.5 + i * 1.4, 0.3, (R() - 0.5) * 0.4), TINT.rock[Math.floor(R() * 5)], { vary: 0.14 }); } B.box(8, 0.5, 1.1, 0, 0.2, 0, TINT.scree); return B; },
  arch: () => { const B = pile(); B(rockArch(12.8, 10.5, 1.9, 7), strata(2)); return B; },
  wreck: (R) => { const B = pile(); B(new THREE.CylinderGeometry(1.1, 1.5, 4.4, 9).rotateX(PI / 2).rotateY(0.5).translate(0, 0.9, 0), TINT.hull); B(new THREE.TorusGeometry(1.45, 0.2, 5, 10).rotateY(0.5).translate(0.5, 0.9, 1), TINT.rust); B(plate(1.6, 2, 0.2, 4).rotateY(1).rotateX(0.4).translate(-1.3, 0.6, -1), TINT.rust); B.box(0.2, 1.6, 0.2, 1.2, 1.3, -1.2, TINT.steelD, { rz: 0.4 }); return B; },
  cart: () => { const B = pile(); B.box(2.3, 1.2, 3.4, 0, 1.15, 0, TINT.rust); B.box(2.6, 0.24, 3.7, 0, 1.75, 0, TINT.steel); B.box(1.9, 0.3, 3, 0, 0.45, 0, TINT.steelD); for (let i = 0; i < 5; i++) B(new THREE.IcosahedronGeometry(0.6, 0).translate(-0.6 + (i % 2) * 1.1, 1.9, -1.2 + i * 0.6), i % 2 ? TINT.mine[2] : TINT.mine[0]); B(new THREE.CylinderGeometry(0.02, 0.24, 1.1, 5).rotateZ(0.4).translate(0.3, 2.3, 0.2), TINT.crystal, { glow: true }); for (const z of [-1.75, 1.75]) B.box(1.6, 0.22, 0.06, 0, 1.2, z, 0xe0a040, { fine: true, vary: 0 }); return B; },
  prop: () => { const B = pile(); B.box(1.1, 10.4, 1.1, 0, 5.2, 0, TINT.steelD); for (let i = 0; i < 5; i++) B.box(1.2, 0.5, 1.2, 0, 0.5 + i * 0.95, 0, i % 2 ? TINT.steel : 0xe0a040); B.box(1.7, 0.5, 1.7, 0, 0.25, 0, TINT.steel); B.box(0.5, 0.24, 0.1, 0, 3.2, -0.6, TINT.red, { glow: true, vary: 0 }); return B; },
  gate: () => { const B = pile(); for (const x of [-3.8, 0, 3.8]) B.box(0.4, 1.0, 0.5, x, 0.5, 0, TINT.steelD); for (let i = 0; i < 8; i++) B.box(0.95, 0.34, 0.26, -3.4 + i * 0.97, 0.76, 0, i % 2 ? 0xe0a040 : TINT.steel, { vary: 0 }); for (const x of [-3.8, 3.8]) B.box(0.34, 0.24, 0.34, x, 1.12, 0, TINT.red, { glow: true, vary: 0 }); return B; },
};

/* ---------- laying it out ---------- */
const lib = new Map();   // every built length, join and block: { ground, lit, ink, glow }
function built(id, make){
  if (lib.has(id)) return lib.get(id);
  const r = make(), [B, G] = Array.isArray(r) ? r : [r, null];
  const q = B.done(); if (G) q.ground = G.done().lit;
  lib.set(id, q); return q;
}
const S = { root: null, tiles: new Map(), joins: new Map(), blocks: new Map(), far: null, spare: new Map() };
function stand(q){
  const g = new THREE.Group(), M = mats();
  const add = (geo, mat, rec) => { if (!geo) return; const m = new THREE.Mesh(geo, mat); m.receiveShadow = !!rec; m.castShadow = false; m.frustumCulled = false; m.userData.noBake = m.userData.keepGeo = true; g.add(m); };
  add(q.ground, M.ground, true); add(q.lit, M.lit, true); add(q.ink, M.ink); add(q.glow, M.glow);
  return g;
}
const take = (id, make) => { const L = S.spare.get(id); const g = L && L.length ? L.pop() : stand(built(id, make)); g.userData.id = id; g.visible = true; S.root.add(g); return g; };
const give = g => { S.root.remove(g); const id = g.userData.id; if (!S.spare.has(id)) S.spare.set(id, []); S.spare.get(id).push(g); };

/* called by the arena's builder (world/arenas/run.js): everything there is, built before the ride begins */
export function buildScenery(root){
  Object.assign(S, { root, tiles: new Map(), joins: new Map(), blocks: new Map(), spare: new Map() });
  // far off, all round, turning as the road does
  const B = pile(), R = rng(9); for (let i = 0; i < 26; i++){ const a = i / 26 * PI * 2 + R() * 0.12, d = 640 + R() * 520, r = 50 + R() * 110; B(butte(r, 60 + R() * 150, 300 + i, { slim: R() * 0.7, seg: 18 }).translate(Math.sin(a) * d, -12, Math.cos(a) * d), strata(i)); }
  const q = B.done(), lit = toon(0xffffff).clone(); lit.vertexColors = true;
  S.far = new THREE.Group(); const m = new THREE.Mesh(q.lit, farHaze(lit)), k = new THREE.Mesh(q.ink, farHaze(inkHull(0.16, ARENA_INK_GROW))), fl = new THREE.Mesh(new THREE.RingGeometry(200, 1500, 48, 1).rotateX(-PI / 2).translate(0, -13, 0), farHaze(toon(TINT.saltD)));
  for (const o of [m, k, fl]){ o.userData.noBake = true; o.castShadow = false; o.frustumCulled = false; S.far.add(o); }
  root.add(S.far);
}
export function warmScenery(){ for (const k in LENGTHS) LENGTHS[k].forEach((f, i) => built(k + i, f)); for (const k in JOINS) built(k, JOINS[k]); }
const lengthAt = c => { const kind = segAt(c * CHUNK).kind, L = LENGTHS[kind], n = L.length; if (n < 2) return [kind, 0]; let i = Math.floor(roll(c * 3 + 5)() * n); const before = Math.floor(roll((c - 1) * 3 + 5)() * n); if (i === before) i = (i + 1) % n; return [kind, i]; };
export function layScenery(){
  if (!S.root) return;
  GROUND.d.value = ROAD.d % 5120;
  const c0 = Math.floor((ROAD.d - RIDE.behind) / CHUNK), c1 = Math.floor((ROAD.d + RIDE.view) / CHUNK);
  for (const [c, g] of S.tiles) if (c < c0 || c > c1){ give(g); S.tiles.delete(c); }
  for (let c = c0; c <= c1; c++){
    let g = S.tiles.get(c);
    if (!g){ const [kind, i] = lengthAt(c); S.tiles.set(c, g = take(kind + i, LENGTHS[kind][i])); }
    g.position.z = c * CHUNK - ROAD.d;
  }
  for (let i = 1; i < ROAD.segs.length; i++){
    const q = ROAD.segs[i], id = ROAD.segs[i - 1].kind + '>' + q.kind;
    if (JOINS[id] && !S.joins.has(q)) S.joins.set(q, take(id, JOINS[id]));
  }
  for (const [q, g] of S.joins){ if (!ROAD.segs.includes(q)){ give(g); S.joins.delete(q); } else { g.position.z = q.from - ROAD.d; g.visible = g.position.z < RIDE.view + 120; } }
  for (const [o, g] of S.blocks) if (o.gone || !ROAD.rows.includes(o)){ give(g); S.blocks.delete(o); }
  for (const o of ROAD.rows){
    if (o.gone) continue;
    if (o.sort === 'arch' && o.x > o.arch) continue;   // (both its legs are one piece)
    let g = S.blocks.get(o);
    if (!g){ const v = o.id % 3, id = 'b' + o.sort + o.kind + v; S.blocks.set(o, g = take(id, () => SORTS[o.sort](rng(o.id * 13 + 7), o.kind))); g.position.x = o.sort === 'arch' ? o.arch : o.x; }
    g.position.z = o.s - ROAD.d;
    // what he has just gone by would fill the view on its way past the lens behind him
    if (g.visible && g.position.z < D.a - 1.4 - o.long * 0.5) for (const x of o.sort === 'arch' ? [o.arch - 6.4, o.arch + 6.4] : [o.x]) if (Math.abs(x - D.x) < o.r + 2.6) g.visible = false;
  }
  if (S.far) S.far.rotation.y = -ROAD.turn;
}
export const sceneryRoot = () => S.root;
export function dropScenery(){ S.root = null; S.tiles.clear(); S.joins.clear(); S.blocks.clear(); S.spare.clear(); }
