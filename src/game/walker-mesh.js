// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WALKER'S BODY (game/walker.js walks it): armour plate drawn the way everything else on the map is, cel bands and an
// ink line, in one mesh a moving part (hull, neck, head, each gun, and four legs of thigh, knee, shin and foot). Its
// shapes are LOFTS: eight-sided sections joined end to end, so every block has the walker's cut corners.
//
// A leg standing between the lens and the hero thins out to a screen of dots (seeLegs), so running a cable round it is
// never done blind. Metres at scale 1.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hullGeo, toonUnique, INK } from '../world/ink.js';
import { part } from '../world/warfront.js';
import { CABLE } from '../data/handwork.js';

const PI = Math.PI;
/* ---------- the body plan ---------- */
export const BODY = {
  bodyY: 19, kneelY: 8.6, len: 16, wide: 7, tall: 6.5,
  hipX: 3.1, hipZ: 5.6, hipDrop: 3.0,    // hips: under the body's corners
  upper: 8.4, lower: 8.6,                // leg bones (a hip 16 up stands with its knee a little bent)
  neckZ: 8, headZ: 12.6, headY: -0.6,
};
// the legs: left front, right front, left hind, right hind. off: where its step comes in the walk (a lateral walk:
// one foot in the air at a time) · knee: which way its knee bends (front legs forward, hind legs back)
export const LEGS = [
  { sx: -1, sz: 1, off: 0, knee: 1 }, { sx: 1, sz: 1, off: 0.5, knee: 1 },
  { sx: -1, sz: -1, off: 0.75, knee: -1 }, { sx: 1, sz: -1, off: 0.25, knee: -1 },
];
const B = BODY;
const C = { hull: 0x9aa6b6, plate: 0xb4bfcc, dark: 0x59636f, deep: 0x414b57, trim: 0x7d8998 };
const COIL = { n: 6, y0: 0.79, y1: 0.42, r: 0.88 };   // the cable round a shin: turns, how far down the bone it starts and ends, how wide

/* a LOFT along z. secs: [z, half width, bottom, top, corner cut (, cut at the bottom)], flat faces, ends closed */
function loft(secs){
  const ring = ([z, w, y0, y1, c, d = c]) => { c = Math.min(c, w * 0.9); d = Math.min(d, w * 0.9);
    return [[w, y0 + d], [w, y1 - c], [w - c, y1], [c - w, y1], [-w, y1 - c], [-w, y0 + d], [d - w, y0], [w - d, y0]].map(([x, y]) => [x, y, z]); };
  const P = [], tri = (a, b, c) => P.push(...a, ...b, ...c), R = secs.map(ring);
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < 8; i++){
    const j = (i + 1) % 8, a = R[k][i], b = R[k][j], c = R[k + 1][i], d = R[k + 1][j];
    tri(a, b, c); tri(b, d, c);
  }
  const A = R[0], Z = R[R.length - 1];
  for (let i = 1; i < 7; i++){ tri(A[0], A[i + 1], A[i]); tri(Z[0], Z[i], Z[i + 1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
// a loft stood on end: its z runs down from the top (a leg bone hangs from its joint)
const hang = (secs) => loft(secs).rotateX(PI / 2);

/* ---------- the parts, built once ---------- */
let G = null;
function shapes(){
  if (G) return G;
  const make = (fn) => { const L = []; fn((g, col, ...at) => part(L, g, col, ...at)); const g = mergeGeometries(L, false); return { g, ink: hullGeo(g) }; };
  const S = [-1, 1];
  G = {
    body: make(add => {
      add(loft([[-8.3, 2.7, -2.3, 2.0, 0.9], [-7.3, 3.45, -3.25, 3.0, 1.2], [6.3, 3.45, -3.25, 3.0, 1.2], [8.4, 2.5, -2.2, 1.5, 0.9]]), C.hull);
      add(loft([[-6.9, 1.7, 2.7, 3.7, 0.5], [-6.1, 2.2, 2.7, 4.1, 0.6], [4.6, 2.2, 2.7, 4.1, 0.6], [6.2, 1.5, 2.7, 3.2, 0.3]]), C.plate);   // the spine
      add(loft([[-6.6, 2.7, -4.1, -3, 0.5], [6.6, 2.7, -4.1, -3, 0.5]]), C.dark);   // the belly
      for (const s of S){
        // the armour skirt: three plates a side, the gaps between them dark
        add(box(0.12, 3.5, 13), C.deep, s * 3.46, -0.35, -0.5);
        for (const z of [-4.9, -0.5, 3.9]) add(loft([[-2.05, 0.2, -2.0, 1.5, 0.12], [2.05, 0.2, -2.0, 1.5, 0.12]]), C.plate, s * 3.55, -0.2, z);
        add(box(0.2, 1.5, 1.1), C.deep, s * 3.75, -0.5, -0.5); add(box(0.24, 0.14, 1.4), C.trim, s * 3.76, 0.36, -0.5);   // a hatch
        for (let k = 0; k < 4; k++) add(box(0.3, 0.2, 0.62), C.deep, s * 2.95, 2.45, -5.6 + k * 0.95, 0, 0, s * -0.8);   // vents along the shoulder
        // the hips: a drum on each corner, a cap over it
        for (const z of S){ add(cyl(1.75, 1.75, 1.5, 18), C.dark, s * 3.35, -2.9, z * B.hipZ, 0, 0, PI / 2); add(cyl(1.15, 1.35, 0.4, 14), C.plate, s * 4.2, -2.9, z * B.hipZ, 0, 0, s * -PI / 2); add(cyl(0.45, 0.45, 0.3, 8), C.deep, s * 4.45, -2.9, z * B.hipZ, 0, 0, PI / 2); }
      }
      for (const y of [-0.9, 0, 0.9]) add(box(3.6, 0.42, 0.3), C.deep, 0, y, -8.35);   // the exhausts, astern
      for (const z of [-4, -1, 2]) add(box(3.6, 0.16, 0.24), C.trim, 0, 4.12, z);
      add(cyl(0.5, 0.6, 0.6, 10), C.dark, 0.9, 4.3, -4.8); add(cyl(0.05, 0.05, 2.2, 5), C.deep, -1.1, 5.1, -5.2);
      add(cyl(1.7, 1.7, 0.7, 14), C.dark, 0, -0.6, 8.3, PI / 2);   // the collar the neck comes out of
    }),
    neck: make(add => {
      add(cyl(0.95, 0.95, 4.4, 12), C.deep, 0, -0.15, 2.0, PI / 2);
      for (let k = 0; k < 4; k++) add(cyl(1.32 - k * 0.05, 1.32 - k * 0.05, 0.6, 14), k % 2 ? C.trim : C.hull, 0, -0.1 * k, 0.7 + k * 0.88, PI / 2);
    }),
    head: make(add => {
      add(loft([[-2.9, 1.55, -1.3, 1.35, 0.6], [-2.2, 2.05, -1.8, 1.85, 0.7], [1.4, 2.0, -1.8, 1.8, 0.7], [4.4, 1.25, -1.35, 0.75, 0.35]]), C.hull);
      add(loft([[-2.0, 1.4, 1.7, 2.15, 0.25], [0.9, 1.3, 1.7, 2.1, 0.25]]), C.plate);   // the crown
      add(box(2.3, 0.72, 0.16), C.deep, 0, 0.12, 4.42);   // the brow the viewport sits in
      add(loft([[-0.6, 1.0, -2.6, -1.6, 0.25], [3.4, 0.8, -2.3, -1.3, 0.25]]), C.dark);   // the chin
      for (const s of S){
        add(loft([[-1.3, 0.34, -0.75, 0.75, 0.2], [1.5, 0.28, -0.55, 0.5, 0.18]]), C.plate, s * 2.2, -0.15, 0.2);
        add(cyl(0.2, 0.24, 2.5, 8), C.dark, s * 2.25, -0.2, 2.7, PI / 2); add(cyl(0.28, 0.28, 0.4, 8), C.deep, s * 2.25, -0.2, 3.9, PI / 2);   // the cheek guns
        add(box(0.1, 0.7, 1.5), C.deep, s * 2.03, 0.55, -1.2);
      }
    }),
    gun: make(add => { add(cyl(0.42, 0.46, 1.5, 10), C.dark, 0, 0, 0, PI / 2); add(cyl(0.24, 0.24, 2.6, 8), C.trim, 0, 0, 1.7, PI / 2); add(cyl(0.36, 0.36, 0.6, 10), C.deep, 0, 0, 2.9, PI / 2); }),
    up: make(add => {
      add(hang([[0, 0.8, -0.9, 0.9, 0.3], [B.upper, 0.66, -0.72, 0.72, 0.25]]), C.hull);
      for (const s of S) add(hang([[1.3, 0.14, -0.62, 0.62, 0.1], [B.upper * 0.8, 0.14, -0.5, 0.5, 0.1]]), C.plate, s * 0.82, 0, 0);
      for (const s of S) add(cyl(0.16, 0.16, B.upper * 0.62, 6), C.deep, s * 0.38, -B.upper * 0.42, 1.0);   // the rams down its face
      add(cyl(1.05, 1.05, 2.1, 14), C.dark, 0, 0, 0, 0, 0, PI / 2);
    }),
    low: make(add => {
      add(hang([[0, 0.6, -0.68, 0.68, 0.22], [B.lower * 0.72, 0.55, -0.6, 0.6, 0.2], [B.lower * 0.9, 0.78, -0.8, 0.8, 0.25], [B.lower, 0.7, -0.7, 0.7, 0.25]]), C.hull);
      add(hang([[1.0, 0.5, -0.14, 0.14, 0.1], [B.lower * 0.36, 0.46, -0.14, 0.14, 0.1]]), C.plate, 0, 0, 0.74); add(hang([[1.0, 0.5, -0.14, 0.14, 0.1], [B.lower * 0.36, 0.46, -0.14, 0.14, 0.1]]), C.plate, 0, 0, -0.74);
    }),
    knee: make(add => { add(cyl(1.2, 1.2, 1.9, 16), C.dark, 0, 0, 0, 0, 0, PI / 2); for (const s of S){ add(cyl(0.85, 0.95, 0.3, 14), C.plate, s * 1.05, 0, 0, 0, 0, s * -PI / 2); add(cyl(0.32, 0.32, 0.25, 8), C.deep, s * 1.24, 0, 0, 0, 0, PI / 2); } }),
    foot: make(add => {
      const dome = new THREE.LatheGeometry([[0, 0], [1.95, 0], [2.05, 0.18], [2.0, 0.55], [1.5, 1.05], [1.0, 1.4], [0.95, 1.9], [0, 1.95]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
      add(dome, C.hull); add(cyl(2.08, 2.08, 0.22, 18), C.deep, 0, 0.16, 0); add(cyl(0.7, 0.7, 1.7, 12), C.dark, 0, 1.75, 0, 0, 0, PI / 2);
      for (let k = 0; k < 4; k++){ const a = k * PI / 2 + PI / 4; add(loft([[0, 0.62, 0, 0.85, 0.18], [1.05, 0.42, 0, 0.35, 0.12]]), C.plate, Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55, 0, a); }
    }),
  };
  // the cable round a shin, wound from the bottom up: as much of it is drawn as has been run (coilShown)
  class Helix extends THREE.Curve { getPoint(t, out = new THREE.Vector3()){ const a = t * COIL.n * PI * 2, r = COIL.r + Math.sin(t * 47) * 0.03; return out.set(Math.sin(a) * r, -B.lower * (COIL.y0 + (COIL.y1 - COIL.y0) * t) + Math.sin(a * 1.7) * 0.05, Math.cos(a) * r); } }
  G.coil = new THREE.TubeGeometry(new Helix(), COIL.n * 26, 0.12, 6); G.coilInk = new THREE.TubeGeometry(new Helix(), COIL.n * 26, 0.17, 6);
  return G;
}
/* how much of the coil is on (0..1), and where the cable leaves it, in the shin's own space */
export function coilShown(leg, k){
  for (const m of leg.coil){ m.visible = k > 0.01; if (m.visible) m.geometry.setDrawRange(0, Math.round(k * COIL.n * 26) * 36); }
}
export const coilEnd = (k, out) => out.set(0, -B.lower * (COIL.y0 + (COIL.y1 - COIL.y0) * k), 0);

/* ---------- its skin: cel bands and an ink line that can both thin out to dots together ---------- */
const DOTS = `
  float wB = fract(dot(floor(gl_FragCoord.xy), vec2(0.7548777, 0.5698403)));
  if (wB < uThin) discard;`;
function skin(){
  const thin = { value: 0 }, m = toonUnique(0xffffff), ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.vertexColors = true;
  m.onBeforeCompile = sh => { sh.uniforms.uThin = thin; sh.fragmentShader = 'uniform float uThin;\n' + sh.fragmentShader.replace('void main() {', 'void main() {' + DOTS); };
  ink.onBeforeCompile = sh => {
    sh.uniforms.uThin = thin;
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.05 * max(1.0, distance((modelMatrix * vec4(position, 1.0)).xyz, cameraPosition) / 26.0);');
    sh.fragmentShader = 'uniform float uThin;\n' + sh.fragmentShader.replace('void main() {', 'void main() {' + DOTS);
  };
  m.customProgramCacheKey = () => 'walker-skin'; ink.customProgramCacheKey = () => 'walker-ink';
  return { m, ink, thin };
}

export function buildMesh(scale){
  const S = shapes(), root = new THREE.Group(), own = skin(), mats = [own.m, own.ink];
  const piece = (shape, sk = own) => {
    const g = new THREE.Group(), a = new THREE.Mesh(shape.g, sk.m), b = new THREE.Mesh(shape.ink, sk.ink);
    a.castShadow = a.receiveShadow = true; g.add(a, b); return g;
  };
  const basic = (color) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); mats.push(m); return m; };
  const body = piece(S.body); root.add(body); body.position.y = B.bodyY;
  const neck = piece(S.neck); body.add(neck); neck.position.set(0, -0.6, B.neckZ);
  const head = piece(S.head); body.add(head); head.position.set(0, B.headY, B.headZ);
  const eye = basic(0xff3a2a), slit = new THREE.Mesh(box(1.9, 0.26, 0.1), eye); slit.position.set(0, 0.12, 4.52); head.add(slit);
  const guns = [], tips = [];
  for (const s of [-1, 1]){ const g = piece(S.gun), tip = new THREE.Object3D(); g.position.set(s * 0.95, -2.15, 2.9); tip.position.z = 3.2; g.add(tip); head.add(g); guns.push(g); tips.push(tip); }
  // the charge on its neck (lit once it is set)
  const lampMat = basic(0xff3a2a), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), lampMat); lamp.position.set(0, 1.25, 1.8); lamp.visible = false; neck.add(lamp);
  // the legs: each a hip-to-knee bone, a knee-to-foot bone and a broad foot. They live in the root, posed every frame
  const coilMat = toonUnique(CABLE.color), coilInk = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); mats.push(coilMat, coilInk);
  const legs = LEGS.map((L, i) => {
    const sk = skin(); mats.push(sk.m, sk.ink);
    const up = piece(S.up, sk), low = piece(S.low, sk), knee = piece(S.knee, sk), foot = piece(S.foot, sk);
    const coil = [new THREE.Mesh(S.coil.clone(), coilMat), new THREE.Mesh(S.coilInk.clone(), coilInk)]; for (const m of coil){ m.visible = false; low.add(m); }
    root.add(up, low, knee, foot);
    return { L, i, up, low, knee, foot, coil, thin: sk.thin, pos: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), inn: new THREE.Vector3(),   // (inn: how far a cable has dragged it in)
             swing: false, t: 0, dur: 1, kneeL: new THREE.Vector3(), footL: new THREE.Vector3(), solid: null };
  });
  root.scale.setScalar(scale);
  // (its shapes are kept for the next one: only what is this one's own goes)
  const free = () => { for (const m of mats) m.dispose(); for (const g of legs) for (const m of g.coil) m.geometry.dispose(); slit.geometry.dispose(); lamp.geometry.dispose(); };
  return { root, body, head, neck, guns, tips, lamp, eye, legs, free };
}

/* a leg between the lens and the hero thins out; every frame, each screen for itself */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), SEE = { near: 1.7, most: 0.72, rate: 7 };
export function seeLegs(legs, lens, hero, dt, off){
  _a.copy(lens); _b.set(hero.x, hero.y + 1.4, hero.z).sub(_a);
  const len2 = _b.x * _b.x + _b.z * _b.z || 1;
  for (const g of legs){
    const p = g.pos; _c.set(p.x, 0, p.z);
    g.low.getWorldPosition(_d); const kx = _d.x - p.x, kz = _d.z - p.z;   // (it leans: the sight line's height picks the point on it)
    let near = 99;
    for (const h of [0, 0.5, 1]){
      const x = p.x + kx * h, z = p.z + kz * h, t = ((x - _a.x) * _b.x + (z - _a.z) * _b.z) / len2;
      if (t > 0 && t < 0.93) near = Math.min(near, Math.hypot(_a.x + _b.x * t - x, _a.z + _b.z * t - z));
    }
    g.thin.value += ((!off && near < SEE.near + 0.4 ? SEE.most : 0) - g.thin.value) * Math.min(1, dt * SEE.rate);
  }
}
