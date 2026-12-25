// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A HELMET FOR A CHILD — what the Magistrate has the smiths pour out of the coverts' beskar (the shelf in the meltworks:
   game/trail-marks.js, the ones on your back on the way out: game/endings.js). Built the way Rook's bucket is (game/rook.js
   bucketMesh): round a head joint, its mouth down and its face to +z, so it sits on a head, on a shelf or in two hands. It is
   hollow, and you can look up into it: `inside` is a group on the underside of its crown, for whatever somebody has cut there
   (its own x and y are across the crown and up it, as you see them with the mouth turned to you and its face to the ground). */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonUnique, inkify } from './ink.js';

export const SMALL_HELM = { rim: -0.19, top: 0.25, crown: 0.155, r: 0.128 };   // m in its own space: its mouth · its crown · the plate inside the crown, and how wide that is
const STEEL = { color: 0x8794a4, trim: 0x657282 };
const WALL = [[0.2, -0.19], [0.206, -0.165], [0.207, -0.04], [0.2, 0.07], [0.176, 0.155], [0.126, 0.214], [0.062, 0.243], [0.0005, 0.25]];
const band = (r, y0, y1, a0, a1, seg = 10) => new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1, true, a0, a1 - a0).translate(0, (y0 + y1) / 2, 0);
let G = null;
function shapes(){
  if (G) return G;
  const V = WALL.map(q => new THREE.Vector2(...q)), inn = WALL.slice(0, 5).map(([r, y]) => new THREE.Vector2(r * 0.93, y)), slim = g => g.scale(0.95, 1, 1.04);
  return G = {
    shell: slim(new THREE.LatheGeometry(V, 22)), inner: slim(new THREE.LatheGeometry(inn, 22)), rim: slim(new THREE.TorusGeometry(0.2, 0.0085, 6, 24).rotateX(Math.PI / 2).translate(0, -0.19, 0)),
    crown: slim(new THREE.CircleGeometry(0.17, 22).rotateX(Math.PI / 2).translate(0, SMALL_HELM.crown, 0)),
    // the T of the visor, a brow over it, and the cheeks either side
    slit: slim(band(0.2085, 0.0, 0.05, -0.86, 0.86)), slot: slim(band(0.2095, -0.172, 0.004, -0.125, 0.125, 3)), brow: slim(band(0.2135, 0.05, 0.068, -0.9, 0.9)),
    cheekL: slim(band(0.2125, -0.172, -0.012, 0.16, 0.92, 6)), cheekR: slim(band(0.2125, -0.172, -0.012, -0.92, -0.16, 6)),
    ear: new THREE.CylinderGeometry(0.034, 0.038, 0.022, 10).rotateZ(Math.PI / 2),
  };
}
// the same helmet for a place that has a great many of them (the Magistrate's throne: world/arenas/citadel.js), in fewer
// faces, solid, as three shapes to share: { shell, trim, dark }
let few = null;
export function helmShapes(){
  if (few) return few;
  const slim = g => g.scale(0.95, 1, 1.04), ear = (s) => new THREE.CylinderGeometry(0.034, 0.038, 0.022, 6).rotateZ(Math.PI / 2).translate(s * 0.197, 0.02, 0);
  return few = { shell: slim(new THREE.LatheGeometry([0, 2, 3, 4, 5, 7].map(i => new THREE.Vector2(...WALL[i])), 14)),
    trim: mergeGeometries([slim(band(0.2135, 0.05, 0.07, -0.9, 0.9, 6)), slim(band(0.2125, -0.172, -0.012, 0.16, 0.92, 4)), slim(band(0.2125, -0.172, -0.012, -0.92, -0.16, 4)), ear(-1), ear(1)]),
    dark: mergeGeometries([slim(band(0.2085, 0.0, 0.05, -0.86, 0.86, 6)), slim(band(0.2095, -0.172, 0.004, -0.125, 0.125, 2))]) };
}
// a row of them with nothing cut in them and nobody to pick them up: one mesh to a material, however many
export function helmRow(at, { color = STEEL.color, trim = STEEL.trim } = {}){
  const S = shapes(), g = new THREE.Group(), ear = (s) => S.ear.clone().translate(s * 0.197, 0.02, 0), dark = new THREE.MeshBasicMaterial({ color: 0x0c1016, side: THREE.DoubleSide });
  const put = (list, m, ink) => { const q = new THREE.Mesh(mergeGeometries(at.flatMap(M => list.map(c => c.clone().applyMatrix4(M)))), m); q.userData.noBake = true; q.castShadow = !!ink; if (ink) inkify(q, ink); g.add(q); };
  put([S.shell], toonUnique(color), 0.009); put([S.rim, S.brow, S.cheekL, S.cheekR, ear(-1), ear(1)], toonUnique(trim)); put([S.slit, S.slot, S.crown], dark); g.userData.noBake = true; return g;
}
export function smallHelm({ color = STEEL.color, trim = STEEL.trim } = {}){
  const S = shapes(), g = new THREE.Group(), steel = toonUnique(color), plate = toonUnique(trim), dark = new THREE.MeshBasicMaterial({ color: 0x0c1016, side: THREE.DoubleSide });
  const raw = toonUnique(0x4c5762); raw.side = THREE.BackSide; const under = new THREE.MeshBasicMaterial({ color: 0x39434e });
  const add = (geo, m) => { const q = new THREE.Mesh(geo, m); g.add(q); return q; };
  const shell = inkify(add(S.shell, steel), 0.009); add(S.inner, raw); add(S.crown, under); add(S.rim, plate); add(S.slit, dark); add(S.slot, dark); add(S.brow, plate); add(S.cheekL, plate); add(S.cheekR, plate);
  for (const s of [-1, 1]){ const e = add(S.ear, plate); e.position.set(s * 0.197, 0.02, 0); }
  const inside = new THREE.Group(); inside.position.y = SMALL_HELM.crown - 0.002; inside.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0))); g.add(inside);
  g.traverse(o => { o.userData.noBake = true; if (o.isMesh) o.castShadow = o === shell; });
  g.userData.inside = inside; return g;
}
