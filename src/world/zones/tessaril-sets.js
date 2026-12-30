// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT TESSARIL PUTS DOWN WHOLE (world/zone-stream.js SETS): once, with the arena, never dropped.
     · THE GROUND: the whole moon as one mesh, cut from data/zone-tessaril.js landY, and its coast going down into the sea;
     · THE FACES of the steps: every cell door, its white lamp, the covered walks and their screens, the ramps' walls, the chain lifts;
     · THE TOWER, its gallery and its lantern;
     · THE LIGHT: a sheet laid over all of it that is lit where the lamp points and nowhere else, with what stands in its way cut out of it
       (shadows), so the dark behind a blind on the ground is the dark that hides you; the beam in the air; the rain, which shows in it;
     · the sea, the black water, the leak, and the Warden's spire with nobody home.
   WELL is what turns it (game/tessaril-lamp.js). */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { farHaze } from '../ink.js';
import { rng, turned } from '../shapes.js';
import { bar } from '../craft/kit.js';
import { waterM } from '../arenas/hub-kit.js';
import { spot } from '../spots.js';
import { halos, lens, mass, picture, plain } from './thane-sets.js';
import { EDGES, FACE, LAMP, LEVELS, SEA, SIDES, SIZE, TOWER, WALK, landY, levelAt, liftLay, sideAt } from '../../data/zone-tessaril.js';
import { doorLay, faceLay, panelLay, rampWalls, walkLay, wellSolids } from './tessaril-kit.js';

const PI = Math.PI, HALF = SIZE / 2;
/* the lamp, as every shader here reads it: which way it points (0 is south, a quarter turn is east), how bright, and how much it has turned from white to red */
export const WELL = { a: { value: 0 }, on: { value: 1 }, hot: { value: 0 }, t: { value: 0 }, count: { value: 99 }, eye: null };
/* THE COUNT (game/tessaril-count.js): `count` is how long ago the horn went. Every lamp goes out, and then answers in its turn, once round the well */
export const COUNT = { out: 0.35, first: 1.2, round: 9, from: 1 };   // (from: which way round it starts, by the kitchen: the men who eat first are counted first)
export const answersAt = (x, z) => { const o = (Math.atan2(x, z) - COUNT.from) / (PI * 2); return COUNT.first + (o - Math.floor(o)) * COUNT.round; };
const ANSWER = `uniform float uCt; float answer(vec3 p){ if (uCt < ${COUNT.out.toFixed(2)}) return 1.0 - uCt / ${COUNT.out.toFixed(2)}; float u = uCt - ${COUNT.first.toFixed(2)} - fract((atan(p.x, p.z) - ${COUNT.from.toFixed(2)}) / 6.2831853) * ${COUNT.round.toFixed(1)}; return u < 0.0 ? 0.0 : 1.0 + 1.6 * exp(-u * 2.6); }\n`;
const answering = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uCt = WELL.count; sh.vertexShader = ANSWER + 'varying float vCt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCt = answer(instanceMatrix[3].xyz);'); sh.fragmentShader = 'varying float vCt;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= max(0.05, vCt);'); }; m.customProgramCacheKey = () => 'tessaril-answer'; return m; };
const B = (hx, h, hz, x, y, z) => new THREE.BoxGeometry(hx * 2, h, hz * 2).translate(x, y + h / 2, z);
const yawOf = (s) => ({ s: PI, n: 0, e: -PI / 2, w: PI / 2 })[s];   // (a face looks in at the middle)
const geo = (P, extra = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k], 2)); g.computeVertexNormals(); return g; };

/* ---------------- the ground ---------------- */
/* squares of 2 m, or of up to 16 where it is all one height. A corner is read a hair inside its own square, so a step stays a step */
let sheet = null;
function groundSheet(){
  if (sheet) return sheet; const P = [], U = [], e = 0.02;
  const quad = (x, z, s) => {
    const at = (a, b) => landY(x + (a ? s - e : e), z + (b ? s - e : e)), h = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
    if (s > 2){ let same = Math.max(...h) - Math.min(...h) < 0.002 && levelAt(x + e, z + e) === levelAt(x + s - e, z + s - e); for (let i = 0.5; same && i < s / 2; i++) for (let j = 0.5; same && j < s / 2; j++) same = Math.abs(landY(x + i * 2, z + j * 2) - h[0]) < 0.002; if (!same){ const q = s / 2; quad(x, z, q); quad(x + q, z, q); quad(x, z + q, q); quad(x + q, z + q, q); return; } }
    const v = [[x, h[0], z], [x + s, h[1], z], [x, h[2], z + s], [x + s, h[3], z + s]]; for (const i of [0, 2, 1, 1, 2, 3]){ P.push(...v[i]); U.push(v[i][0] / SIZE + 0.5, 0.5 - v[i][2] / SIZE); }
  };
  for (let z = -HALF; z < HALF; z += 16) for (let x = -HALF; x < HALF; x += 16) quad(x, z, 16);
  sheet = geo(P, { uv: U }); return sheet;
}
function ground(G, pal){
  const floor = shared.floorMesh; if (floor){ const m = new THREE.Mesh(groundSheet().clone(), floor.material); m.name = 'tessaril-ground'; m.receiveShadow = true; Object.assign(m.userData, { noBake: true, passThrough: true, noLens: true, noOutline: true, noSolid: true }); G.add(m); floor.visible = false; }
  // the coast: down into the sea in broken steps, all the way round
  const R = rng(77), n = 176, rows = [[0, 0, 0], [3, -1.2, 1.4], [6, -7, 2.4], [11, -12, 3], [17, -20, 4], [26, -30, 5]], ring = rows.map(([o, y, k]) => Array.from({ length: n }, (_, i) => { const t = i / n * 4, s = t | 0, u = (t - s) * 2 - 1, c = [[u, 1], [1, -u], [-u, -1], [-1, u]][s], j = k * (R() - 0.35), b = landY(c[0] * 239.9, c[1] * 239.9); return [c[0] * (HALF + o + j), b + y + (k ? (R() - 0.5) * k : 0), c[1] * (HALF + o + j)]; })), P = [];
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++){ const a = ring[k][i], b = ring[k][(i + 1) % n], c = ring[k + 1][i], d = ring[k + 1][(i + 1) % n]; P.push(...a, ...b, ...c, ...b, ...d, ...c); }
  mass(G, [geo(P)], pal.rockD, { two: true });
  const stacks = []; for (let i = 0; i < 34; i++){ const a = R() * PI * 2, d = 285 + R() * R() * 420, h = 14 + R() * 38, r = 5 + R() * 12; stacks.push(new THREE.CylinderGeometry(r * 0.45, r, h, 7, 3).rotateY(R() * 3).translate(Math.sin(a) * d * 1.1, h * 0.4, Math.cos(a) * d * 1.1)); } const st = picture(new THREE.Mesh(mergeGeometries(stacks.map(plain)), farHaze(new THREE.MeshLambertMaterial({ color: pal.rockD, flatShading: true })))); st.name = 'tessaril-stacks'; G.add(st);
}

/* ---------------- the faces, and two thousand doors ---------------- */
function faces(G, pal){
  const wall = [], dark = [], trim = [], metal = [], door = [], roof = [], lamps = [], small = [];
  for (const f of faceLay){
    const E = EDGES[f.i], c = (a, b, u, d, y, h) => { const [x, z] = sideAt(f.s, u + d / 2, (a + b) / 2), l = (b - a) / 2; return SIDES[f.s][0] ? B(d / 2, h, l, x, y, z) : B(l, h, d / 2, x, y, z); }, T = (g, t, y, out = 0) => { const [x, z] = sideAt(f.s, E - out, t); return g.rotateY(yawOf(f.s)).translate(x, y, z); };
    wall.push(c(f.a, f.b, E, FACE, f.low - 0.6, f.top - f.low + 0.6)); if (f.broken) continue;
    trim.push(c(f.a, f.b, E - 0.16, FACE + 0.2, f.top - 0.42, 0.44), c(f.a, f.b, E - 0.1, 0.12, f.low + WALK.y + 0.1, 0.24)); dark.push(c(f.a, f.b, E - 0.12, 0.14, f.low, 0.5));
    for (const D of doorLay) if (D.f === f){ const { t, k: i, dead } = D;
      door.push(T(B(0.62, 2.2, 0.05, 0, 0, 0), t, f.low + 0.06, 0.02), T(B(0.52, 1.9, 0.05, 0, 0, 0), t, f.low + WALK.y + WALK.t, 0.02)); metal.push(T(B(0.12, 2.5, 0.12, -0.78, 0, 0), t, f.low, 0.04), T(B(0.12, 2.5, 0.12, 0.78, 0, 0), t, f.low, 0.04), T(B(0.9, 0.16, 0.16, 0, 0, 0), t, f.low + 2.42, 0.06), T(B(0.26, 0.09, 0.05, 0, 0, 0), t, f.low + 1.62, 0.08));
      if (i % 2) trim.push(T(B(0.24, f.top - f.low - 0.4, 0.22, 2, 0, 0), t, f.low, 0.1));
      for (const [y, k] of [[f.low + 2.76, 1], [f.low + WALK.y + 2.5, 0.8]]){ if (D.cell && k === 1) continue; const [x, z] = sideAt(f.s, E - 0.16, t); (dead && k === 1 ? small : lamps).push([x, y, z, k, yawOf(f.s)]); } }
  }
  for (const w of rampWalls){ wall.push(B(w.hx, w.top - w.low + 0.5, w.hz, w.x, w.low - 0.5, w.z)); trim.push(B(w.hx + 0.1, 0.36, w.hz + 0.1, w.x, w.top - 0.35, w.z)); }
  for (const w of walkLay){ roof.push(B(w.hx, WALK.t, w.hz, w.x, w.y, w.z)); const n = Math.round((w.b - w.a) / 4.6); for (let i = 0; i <= n; i++){ const t = w.a + 0.2 + (w.b - w.a - 0.4) * i / n, [x, z] = sideAt(w.s, EDGES[w.i] - WALK.deep + 0.16, t); metal.push(B(0.1, WALK.y, 0.1, x, LEVELS[w.i], z), B(0.05, 1, 0.05, x, w.y + WALK.t, z)); if (i % 2 === 0){ const [q, r] = sideAt(w.s, EDGES[w.i] - WALK.deep * 0.5, t); trim.push(SIDES[w.s][0] ? B(WALK.deep / 2, 0.16, 0.09, q, w.y - 0.16, r) : B(0.09, 0.16, WALK.deep / 2, q, w.y - 0.16, r)); } }
    for (const y of [0.55, 1]){ const [x, z] = sideAt(w.s, EDGES[w.i] - WALK.deep + 0.1, (w.a + w.b) / 2), l = (w.b - w.a) / 2; metal.push(SIDES[w.s][0] ? B(0.04, 0.05, l, x, w.y + WALK.t + y, z) : B(l, 0.05, 0.04, x, w.y + WALK.t + y, z)); } }
  for (const p of panelLay){ dark.push(B(p.hx, WALK.panel, p.hz, p.x, LEVELS[p.i], p.z)); trim.push(B(p.hx + 0.05, 0.14, p.hz + 0.05, p.x, LEVELS[p.i] + WALK.panel - 0.1, p.z), B(p.hx + 0.04, 0.3, p.hz + 0.04, p.x, LEVELS[p.i], p.z)); }
  mass(G, wall, pal.wall); mass(G, trim, pal.wallD); mass(G, dark, pal.impD); mass(G, metal, pal.metal, { flat: true }); mass(G, door, pal.spire, { flat: true }); mass(G, roof, pal.metalD);
  if (shared.auditBuild) return;
  // the lens stops at the rock, never at a panel or a post
  for (const f of faceLay) if (!f.broken){ const [x, z] = sideAt(f.s, EDGES[f.i] + FACE / 2 + 0.1, (f.a + f.b) / 2), l = (f.b - f.a) / 2; lens(x, (f.low + f.top) / 2 - 0.1, z, SIDES[f.s][0] ? FACE / 2 : l, (f.top - f.low) / 2 - 0.1, SIDES[f.s][0] ? l : FACE / 2); }
  const I = picture(new THREE.InstancedMesh(new THREE.BoxGeometry(0.86, 0.17, 0.16), farHaze(answering(new THREE.MeshBasicMaterial({ color: pal.cell, toneMapped: false }))), lamps.length)), D = new THREE.Object3D(); lamps.forEach(([x, y, z, k, a], i) => { D.position.set(x, y, z); D.rotation.set(0, a, 0); D.scale.setScalar(k); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.frustumCulled = false; I.name = 'tessaril-lamps'; G.add(I);
  halos(G, lamps.map(([x, y, z, k, a]) => [x + Math.sin(a) * 0.3, y - 0.1, z + Math.cos(a) * 0.3, k]), pal.cell, 1.25, 0.34, { uniforms: { uCt: WELL.count }, head: ANSWER, k: 'answer(aAt.xyz)' });
}

/* ---------------- the lifts ---------------- */
function lifts(G, pal){
  const metal = [], dark = [], glow = [];
  for (const l of liftLay){
    if (l.tower){ const [x, z] = l.foot; metal.push(bar([x - 0.5, 1, z - 1.4], [x - 0.5, TOWER.deck + 3, z - 1.4], 0.14), bar([x + 0.5, 1, z - 1.4], [x + 0.5, TOWER.deck + 3, z - 1.4], 0.14)); for (let y = 3; y < TOWER.deck; y += 2.4) dark.push(B(0.6, 0.12, 0.08, x, y, z - 1.4)); dark.push(B(1.1, 0.14, 1.1, x, 1, z)); glow.push([x, 1.6, z + 0.9, 1]); continue; }
    const [ox, oz] = SIDES[l.s], [nx, nz] = ox ? [0, 1] : [1, 0], [tx, tz] = l.top, [fx, fz] = l.foot, t = l.y1 + 3.4; for (const k of [-1, 1]) metal.push(bar([tx - ox * 0.7 + nx * k * 1.5, l.y1, tz - oz * 0.7 + nz * k * 1.5], [tx - ox * 0.7 + nx * k * 1.5, t, tz - oz * 0.7 + nz * k * 1.5], 0.24));
    dark.push(bar([tx - ox * 0.7 - nx * 1.7, t, tz - oz * 0.7 - nz * 1.7], [tx - ox * 0.7 + nx * 1.7, t, tz - oz * 0.7 + nz * 1.7], 0.32), bar([tx, t + 0.1, tz], [fx - ox * 0.4, t + 0.1, fz - oz * 0.4], 0.28)); metal.push(bar([fx, t, fz], [fx, l.y0 + 1, fz], 0.08)); dark.push(new THREE.TorusGeometry(0.32, 0.07, 5, 10).translate(fx, l.y0 + 0.7, fz), B(1, 0.08, 1, fx, l.y0, fz)); glow.push([fx, t - 0.3, fz, 0.8]);
  }
  mass(G, metal, pal.metal, { flat: true }); mass(G, dark, pal.metalD); if (!shared.auditBuild){ const g = picture(new THREE.Mesh(mergeGeometries(glow.map(([x, y, z]) => new THREE.OctahedronGeometry(0.16).translate(x, y, z))), farHaze(new THREE.MeshBasicMaterial({ color: pal.guide, toneMapped: false })))); G.add(g); halos(G, glow, pal.guide, 1.4, 0.5); }
}

/* ---------------- the tower ---------------- */
function tower(G, pal){
  const T = TOWER, body = [], dark = [], metal = [], lit = [], b = T.base;
  dark.push(B(b, 0.5, b, 0, 0, 0), B(b - 1.6, 0.5, b - 1.6, 0, 0.5, 0)); body.push(turned([[T.r + 0.5, 0.9], [T.r + 0.5, 4], [T.r, 5], [T.r - 0.5, 20], [T.r - 1, 40], [T.r - 0.6, T.deck - 3], [T.deckR - 0.4, T.deck - 0.7], [T.deckR, T.deck - 0.6], [T.deckR, T.deck], [0, T.deck]], 24));
  for (let i = 0; i < 8; i++){ const a = i / 8 * PI * 2 + PI / 8, s = Math.sin(a), c = Math.cos(a); dark.push(bar([s * (T.r + 1.6), 0.9, c * (T.r + 1.6)], [s * (T.r - 0.6), 34, c * (T.r - 0.6)], 0.9)); for (let y = 9; y < 44; y += 5.4) lit.push(B(0.12, 1.5, 0.12, 0, 0, 0).translate(0, 0, T.r - 0.02 - (y - 5) * 0.034).rotateY(a + PI / 8).translate(0, y, 0)); }
  for (const y of [5, 20, 38]) dark.push(new THREE.CylinderGeometry(T.r + 0.3 - y * 0.02, T.r + 0.3 - y * 0.02, 0.5, 24).translate(0, y, 0));
  body.push(turned([[5.6, T.deck], [5.6, T.deck + 3], [4.2, T.deck + 3.4]], 20)); for (let i = 0; i < 12; i++){ const a = i / 12 * PI * 2; metal.push(bar([Math.sin(a) * 4.1, T.deck + 3.2, Math.cos(a) * 4.1], [Math.sin(a) * 4.1, 61, Math.cos(a) * 4.1], 0.18)); }
  body.push(turned([[0, 61], [5.4, 61], [5.6, 61.6], [3.4, 64], [0.6, T.h], [0.3, T.h + 7], [0, T.h + 7.2]], 20)); metal.push(new THREE.TorusGeometry(4.15, 0.12, 5, 24).rotateX(PI / 2).translate(0, 56, 0));
  const n = 30; for (let i = 0; i < n; i++){ const a = i / n * PI * 2, r = T.deckR - 0.14; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.16) continue; const p = (k, y) => [Math.sin(k) * r, T.deck + y, Math.cos(k) * r]; metal.push(bar(p(a, 0), p(a, 1.1), 0.08)); for (const y of [0.6, 1.1]) if (i < n - 1) metal.push(bar(p(a, y), p(a + PI * 2 / n, y), 0.06)); }
  mass(G, body, pal.spire); mass(G, dark, pal.wallD); mass(G, metal, pal.metal, { flat: true }); if (shared.auditBuild) return; lens(0, 24, 0, 5.2, 24, 5.2); lens(0, 57, 0, 4.6, 8.4, 4.6);
  const w = picture(new THREE.Mesh(mergeGeometries(lit), farHaze(new THREE.MeshBasicMaterial({ color: pal.red, toneMapped: false })))); w.name = 'tessaril-slits'; G.add(w);
  // the lantern itself: a drum with two eyes, and the bright one is the one that is looking
  const e = new THREE.Group(); e.position.y = LAMP.y; const M = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false }); e.add(picture(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.6, 18), new THREE.MeshStandardMaterial({ color: pal.metalD })))); const eye = picture(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 1.1, 18).rotateX(PI / 2).translate(0, 0, 2.3), M)); e.add(eye); e.userData.noBake = true; e.name = 'tessaril-eye'; G.add(e); WELL.eye = e;
}

/* ---------------- what the light cannot get to ---------------- */
/* the whole moon from above, half a metre to a dot: lit where somebody standing there has their chest in the light when it comes round. Every solid throws its
   outline outward from the lamp onto the step it stands on, and no further than that step goes */
const DOTS = 1024;
function shadows(){
  const cv = document.createElement('canvas'); cv.width = cv.height = DOTS; const c = cv.getContext('2d'), k = DOTS / SIZE; c.fillStyle = '#000'; c.fillRect(0, 0, DOTS, DOTS); c.setTransform(k, 0, 0, k, DOTS / 2, DOTS / 2); c.fillStyle = '#fff'; c.strokeStyle = '#fff';
  const sq = (r) => c.rect(-r, -r, r * 2, r * 2), by = [[], [], [], [], []];
  for (const s of solids){ if (s.mound || s.climbable || s.thin || s.soft || !(s.h > 0)) continue; const u = Math.hypot(s.x, s.z); if (u < 10) continue; const i = levelAt(s.x, s.z), g = landY(s.x, s.z); if (s.h - g < 1.5 || s.h >= LAMP.y - 2) continue; if (!s.y0 && s.box && s.matter === 'metal' && Math.abs(s.h - LEVELS[Math.min(4, i)]) < 0.6) continue; by[i].push([s, g + 1.1]); }
  by.forEach((l, i) => { c.save(); c.beginPath(); sq(i < 4 ? EDGES[i] : HALF); if (i) sq(EDGES[i - 1]); c.clip('evenodd');
    for (const [s, y] of l){
      const foot = s.box ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [s.x + a * s.hx, s.z + b * s.hz]) : Array.from({ length: 10 }, (_, j) => [s.x + Math.sin(j * PI / 5) * s.r, s.z + Math.cos(j * PI / 5) * s.r]);
      const far = (h) => { const t = (LAMP.y - y) / (LAMP.y - Math.min(h, LAMP.y - 3)); return foot.map(([a, b]) => [a * t, b * t]); }, pts = s.y0 && s.y0 > y ? [...far(s.y0), ...far(s.h)] : [...foot, ...far(s.h)];
      const H = hull(pts); c.beginPath(); H.forEach(([a, b], j) => c[j ? 'lineTo' : 'moveTo'](a, b)); c.closePath(); c.fill(); } c.restore(); });
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; WELL.map = cv; return t;
}
function hull(P){ P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L) => { const o = []; for (const p of L){ while (o.length > 1 && x(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(P), ...half(P.slice().reverse())]; }

/* ---------------- the light ---------------- */
const BEAM = `uniform float uA, uOn, uHot; float beamAt(vec2 p, float soft){ float a = atan(p.x, p.y) - uA; a = abs(a - 6.2831853 * floor(a / 6.2831853 + 0.5)); return 1.0 - smoothstep(${(LAMP.half - LAMP.soft).toFixed(3)} - soft, ${LAMP.half.toFixed(3)} + soft, a); } vec3 lampCol(){ return mix(vec3(0.82, 0.92, 1.0), vec3(1.0, 0.5, 0.4), uHot * 0.75); }\n`;
const U = () => ({ uA: WELL.a, uOn: WELL.on, uHot: WELL.hot, uT: WELL.t });
function light(G){
  const P = [...groundSheet().attributes.position.array];
  for (const f of faceLay){ const p = (t, y) => { const [x, z] = sideAt(f.s, EDGES[f.i] - 0.18, t); return [x, y, z]; }, a = p(f.a, f.low), b = p(f.b, f.low), c = p(f.a, f.top), d = p(f.b, f.top); P.push(...a, ...b, ...c, ...b, ...d, ...c); }
  for (const w of walkLay){ const x0 = w.x - w.hx, x1 = w.x + w.hx, z0 = w.z - w.hz, z1 = w.z + w.hz, y = w.y + WALK.t + 0.02; P.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1); }
  for (const q of panelLay){ const [x0, z0] = sideAt(q.s, EDGES[q.i] - WALK.deep - 0.05, q.a), [x1, z1] = sideAt(q.s, EDGES[q.i] - WALK.deep - 0.05, q.b), y0 = LEVELS[q.i], y1 = y0 + WALK.panel; P.push(x0, y0, z0, x1, y0, z1, x0, y1, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0); }
  const n = P.length / 3, F = new Float32Array(n), nG = groundSheet().attributes.position.count; F.fill(1, nG); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aUp', new THREE.BufferAttribute(F, 1));
  const m = picture(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { ...U(), uSh: { value: shadows() } },
    vertexShader: 'attribute float aUp; varying vec3 vW; varying float vUp, vD; void main(){ vW = position; vUp = aUp; vec4 c = viewMatrix * vec4(position, 1.0); vD = -c.z; gl_Position = projectionMatrix * c; }',
    fragmentShader: BEAM + `uniform sampler2D uSh; uniform float uT; varying vec3 vW; varying float vUp, vD; void main(){ float r = length(vW.xz), k = beamAt(vW.xz, 0.0); if (k * uOn < 0.004) discard; float sh = texture2D(uSh, vW.xz / ${SIZE.toFixed(1)} + 0.5).r * (1.0 - vUp); float wet = 0.85 + 0.15 * sin(vW.x * 1.7 + sin(vW.z * 1.3) * 2.0) * sin(vW.z * 2.1); k *= smoothstep(${LAMP.near.toFixed(1)}, ${(LAMP.near + 9).toFixed(1)}, r) * (1.0 - sh) * mix(5.2 * wet, 3.4, vUp) * (1.0 - 0.35 * smoothstep(80.0, 240.0, r)); gl_FragColor = vec4(lampCol() * k * uOn * (1.0 - smoothstep(240.0, 520.0, vD)), 1.0); }` })));
  m.frustumCulled = false; m.renderOrder = 3; m.name = 'tessaril-light'; G.add(m);
  // (it multiplies what is under it, so rock lit by it is still rock)
  // the beam in the air: seven thin leaves of it, fanned across its width, each from the lamp down to the ground under it
  const V = [], S = [], leaf = 7; for (let i = 0; i < leaf; i++){ const o = (i / (leaf - 1) * 2 - 1) * 0.86; for (const [r0, r1] of [[4, 40], [40, 90], [90, 160], [160, 262]]){ const top = (r) => LAMP.y + 1.4 + r * 0.004, low = (r) => r < 40 ? LAMP.y - 1.6 - (LAMP.y - 4) * (r - 4) / 36 : Math.max(0, [0, 7, 14, 21, 28][levelAt(0, r)] - 1), a = [o, r0, low(r0)], b = [o, r1, low(r1)], c = [o, r0, top(r0)], d = [o, r1, top(r1)]; for (const q of [a, b, c, b, d, c]) V.push(...q); for (const q of [0, 0, 1, 0, 1, 1]) S.push(q); } }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); f.setAttribute('aTop', new THREE.Float32BufferAttribute(S, 1));
  const air = picture(new THREE.Mesh(f, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U(), vertexShader: `uniform float uA; attribute float aTop; varying float vR, vTop, vN; void main(){ float a = uA + position.x * ${LAMP.half.toFixed(3)}, r = position.y; vR = r; vTop = aTop; vec3 w = vec3(sin(a) * r, position.z, cos(a) * r); vec4 c = viewMatrix * vec4(w, 1.0); vN = smoothstep(2.0, 16.0, -c.z); gl_Position = projectionMatrix * c; }`,
    fragmentShader: BEAM + 'varying float vR, vTop, vN; void main(){ float k = (0.03 + 0.05 * exp(-vR / 60.0)) * vN * (0.35 + 0.65 * smoothstep(0.0, 0.5, vTop)) * (1.0 - smoothstep(0.86, 1.0, vTop)) * (1.0 - smoothstep(150.0, 262.0, vR)); gl_FragColor = vec4(lampCol() * k * uOn, 1.0); }' }))); air.frustumCulled = false; air.renderOrder = 5; air.name = 'tessaril-beam'; G.add(air);
  // …and the glare when it looks straight at you
  const q = new THREE.PlaneGeometry(2, 2), flare = picture(new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U(), vertexShader: BEAM + `varying vec2 vP; varying float vK; void main(){ vP = position.xy; vec4 c = viewMatrix * vec4(sin(uA) * 4.0, ${LAMP.y.toFixed(1)}, cos(uA) * 4.0, 1.0); float d = max(1.0, -c.z); vec2 to = cameraPosition.xz; vK = 0.25 + 0.75 * beamAt(to, 0.16); c.xy += position.xy * (3.5 + d * 0.05) * (0.6 + vK); gl_Position = projectionMatrix * c; }`, fragmentShader: BEAM + 'varying vec2 vP; varying float vK; void main(){ float r = 1.0 - min(1.0, length(vP)); gl_FragColor = vec4(lampCol() * (pow(r, 3.0) * 0.55 + pow(r, 12.0)) * vK * uOn, 1.0); }' }))); flare.frustumCulled = false; flare.renderOrder = 6; flare.name = 'tessaril-flare'; G.add(flare);
}

/* ---------------- the rain: it is only grey until the lamp goes through it ---------------- */
function rain(G){
  const n = { low: 600, medium: 1300, high: 2000 }[qualityLevel()] || 1300, R = rng(8), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++){ const a = [R() * 60, R() * 28, R() * 60]; p.set([...a, ...a], i * 6); e.set([0, 0.6 + R() * 0.8], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1));
  const m = picture(new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: U(), vertexShader: BEAM + `attribute float aEnd; uniform float uT; varying float vA; varying vec3 vC; void main(){ vec3 q = position; q.y -= uT * (21.0 + fract(position.x * 7.0) * 7.0); q.x += uT * 3.4; vec3 o = cameraPosition - vec3(30.0, 12.0, 30.0); q = o + mod(q - o, vec3(60.0, 28.0, 60.0)); float k = beamAt(q.xz, 0.02) * uOn; q.y += aEnd; q.x -= aEnd * 0.16; float d = distance(q, cameraPosition); vA = smoothstep(1.2, 4.0, d) * smoothstep(30.0, 15.0, d) * (aEnd > 0.0 ? 0.08 : 0.4) * (1.0 + k); vC = mix(vec3(0.56, 0.64, 0.86), vec3(1.3) * lampCol(), k); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`, fragmentShader: 'varying float vA; varying vec3 vC; void main(){ if (vA < 0.01) discard; gl_FragColor = vec4(vC, vA); }' }))); m.frustumCulled = false; m.renderOrder = 7; m.name = 'tessaril-rain'; G.add(m);
}

/* ---------------- the sea, the black water, the leak and the spire ---------------- */
function waters(G, pal){
  const ring = new THREE.RingGeometry(HALF * 0.98, 2600, 4, 24, PI / 4).rotateX(-PI / 2); ring.scale(Math.SQRT2, 1, Math.SQRT2); const sea = picture(new THREE.Mesh(ring.translate(0, SEA, 0), waterM(pal.sea, { deep: pal.seaD, crest: 0x8c9cd0, z: 0, r0: 700, r1: 2400 }))); sea.name = 'tessaril-sea'; G.add(sea);
  const black = picture(new THREE.Mesh(new THREE.PlaneGeometry(EDGES[0] * 2, EDGES[0] * 2).rotateX(-PI / 2).translate(0, 0.16, 0), new THREE.MeshStandardMaterial({ color: pal.waterD, roughness: 0.42, metalness: 0, transparent: true, opacity: 0.8 }))); black.name = 'tessaril-water'; G.add(black);
  // THE LEAK: the sea coming in over the north-east corner, a step at a time
  const L = [[3, 'n', 104, 3.4], [2, 'n', 98, 4.2], [1, 'n', 66, 4], [0, 'n', 32, 4.4]], P = [], Q = []; for (const [i, s, t, w] of L){ const p = (o, u, y) => { const [x, z] = sideAt(s, EDGES[i] - u, t + o); return [x, y, z]; }, y1 = LEVELS[i + 1] + 0.12, y0 = LEVELS[i]; for (const [a, b, c, d] of [[0.2, y1, 0.7, y1 - 1.4], [0.7, y1 - 1.4, 1, y0]]){ const k = (y) => (y1 - y) / 7; const v = [p(-w, a, b), p(w, a, b), p(-w, c, d), p(w, c, d)], u = [[-1, k(b)], [1, k(b)], [-1, k(d)], [1, k(d)]]; for (const j of [0, 2, 1, 1, 2, 3]){ P.push(...v[j]); Q.push(...u[j]); } } spot('stream', ...p(0, 2, y0 + 1), 2.4); }
  const fall = picture(new THREE.Mesh(geo(P, { uv: Q }), farHaze(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: WELL.t }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } void main(){ float s = 0.0; for (float i = 1.0; i < 4.0; i++){ vec2 q = vec2(vU.x * 9.0 * i, vU.y * 2.0 * i - uT * (1.6 + i * 0.4)); vec2 f = floor(q); s += mix(h(f), h(f + vec2(0.0, 1.0)), fract(q.y)) / i; } float a = smoothstep(1.0, 0.72, abs(vU.x)) * (0.35 + 0.4 * smoothstep(0.7, 1.3, s)); gl_FragColor = vec4(mix(vec3(0.42, 0.52, 0.76), vec3(0.86, 0.92, 1.0), smoothstep(0.8, 1.5, s)), a); }' })))); fall.name = 'tessaril-leak'; fall.renderOrder = 2; G.add(fall);
  // THE WARDEN'S SPIRE, out in the sea to the north: black glass, and for the first time in its life no light in it
  const x = -96, z = -470, sp = [], r = rng(12); for (const [a, b, h, w] of [[0, 0, 190, 15], [-17, 6, 110, 9], [16, 8, 84, 8], [6, 18, 58, 8]]) sp.push(new THREE.CylinderGeometry(0.4, w, h, 4, 1).rotateY(PI / 4 + r() * 0.3).translate(x + a, SEA + h / 2 - 2, z + b)); sp.push(new THREE.CylinderGeometry(26, 40, 26, 9).translate(x, SEA + 4, z + 4)); const S = picture(new THREE.Mesh(mergeGeometries(sp.map(plain)), farHaze(new THREE.MeshLambertMaterial({ color: pal.spire, flatShading: true })))); S.name = 'tessaril-spire'; G.add(S);
}

export function buildTessarilSets(L){
  const G = shared.arenaGroup, pal = L.pal; WELL.eye = null; for (const s of wellSolids()) solids.push(s);
  ground(G, pal); faces(G, pal); lifts(G, pal); tower(G, pal); if (shared.auditBuild) return;
  waters(G, pal); rain(G);
}
/* the light, once everything that can stand in its way is down (game/tessaril-lamp.js) */
export function lightWell(){ if (!shared.arenaGroup.getObjectByName('tessaril-light')) light(shared.arenaGroup); }
export function stepWell(t){ WELL.t.value = t % 3600; if (WELL.eye) WELL.eye.rotation.y = WELL.a.value; }
