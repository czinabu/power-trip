// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A KEEPSAKE AS A THING (data/keepsakes.js says what each is): its model round its own middle, facing +z, about a third of
// a metre tall. The card at a chapter's close, the KEEPSAKES page (ui/keepsakes-ui.js) and the shelf in the trophy hall
// (world/arenas/keepsake-shelf.js) all draw it from here. Modelled in Blender (tools/blender/gear/keepsakes.py); the
// Jedi's own lightsaber and the helmet off the throne are the game's.
import * as THREE from 'three';
import { makeStyle } from '../player/model/styles.js';
import { addGear, hasGear } from '../player/model/gear.js';
import { buildSaberModel } from '../player/model/index.js';
import { smallHelm } from './small-helm.js';
import { still } from './find-props.js';

const lit = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
// what a role of the models is made of, whichever keepsake it is on; ONE below lays its own over it
function materials(S, o = {}){
  const m = (key, c, r = 0.9, extra = {}) => S.mat(key, { c, r, ...extra });
  const R = {
    metal: 'gunMetal', dark: 'gunDark', trim: m('trim', 0xb08a4a, 0.4), glint: m('trim', 0xe2c07a, 0.35), steel: m('beskar2', 0x7c8896, 0.3),
    paper: m('cloth', 0xd8c7a0), ink: m('leather', 0x1a1412), cloth: m('cloth', 0x8d8778), patch: m('cloth', 0x9a5f4c), mark: m('mark', 0xb23a2c, 0.6), leather: m('leather', 0x4a3020),
    wood: m('leather', 0x7a5334), bone: m('horn', 0xc9b48e, 0.6), strap: 'strap', sand: m('stone', 0x9c8468), plate: 'plate', grey: 'grey', salt: m('stone', 0xe8ecec),
    crumb: m('leather', 0xb58b58), foil: m('gunMetal', 0xc4ccd2, 0.25), wafer: m('beskar2', 0x4c5a56, 0.4), glass: m('visor', 0x0a1614, 0.2), crack: lit(0xcfe6e2), lens: m('visor', 0x2a1206, 0.15),
    kyber: S.mat('kyber', { c: 0xd2322e, r: 0.2, e: 0xff2418, ei: 0.55 }), kyber2: S.mat('kyber', { c: 0xa02420, r: 0.2, e: 0xff2418, ei: 0.35 }), clear: S.mat('kyber', { c: 0xf2f4ff, r: 0.15, e: 0xcfe0ff, ei: 0.55 }),
    glow: lit(0x7fe6ff),
  };
  for (const k in o) R[k] = typeof o[k] === 'function' ? o[k](S, m) : o[k];
  return R;
}
const ONE = {
  blade: { metal: (S, m) => m('gunMetal', 0x9aa2ac, 0.35) },
  corner: { paper: (S, m) => m('cloth', 0x6e5a3e), leather: (S, m) => m('leather', 0x3a1f1a) },
  clasp: { dark: (S, m) => m('leather', 0x3a2c1c, 0.6), mark: (S, m) => m('mark', 0x3f7fc0, 0.3) },
  plate: { steel: (S, m) => m('beskar2', 0x8a7f70, 0.55), mark: (S, m) => m('mark', 0xc7a13a, 0.6) },
  puck: { glow: () => lit(0xff5a3a), dark: 'gunDark' },
  eye: { glow: () => lit(0xffa030), mark: (S, m) => m('mark', 0xa8332a, 0.6), steel: (S, m) => m('beskar2', 0x4a5a6a, 0.35) },
  comm: { glow: () => lit(0xff6a4a), mark: 'mark' },
  ration: { mark: (S, m) => m('mark', 0x2f7f5a, 0.6) },
  file: { mark: (S, m) => m('mark', 0xc94a34, 0.6), glow: () => lit(0x79f0b4) },
  podplate: { glow: () => lit(0x7fd8ff) },
  cuffs: { glow: () => lit(0xff5040), mark: 'mark' },
  bars: { mark: (S, m) => m('mark', 0xb23a2c, 0.5), glint: (S, m) => m('mark', 0x3a78c8, 0.5) },
  chip: { glow: () => lit(0xff3a2a), mark: (S, m) => m('mark', 0xb23a2c, 0.5) },
  tag: { mark: (S, m) => m('trim', 0xd8d2c0, 0.4), grey: (S, m) => m('beskar2', 0x3a3f46, 0.4), metal: (S, m) => m('gunMetal', 0x9aa2ac, 0.3) },
};
// how each stands to be looked at: a lean toward you and a turn (radians), and how big next to the others
const POSE = {
  blade: { r: [0.10, 0.5, -0.42] }, saber: { r: [0.10, 0.5, -0.42] }, redhilt: { r: [0.06, 0.35, -0.36] }, page: { r: [-0.16, 0.24, 0.04] }, corner: { r: [-0.14, 0.30, 0] }, clasp: { r: [-0.18, 0.26, 0], k: 0.95 },
  puck: { r: [-0.62, 0.20, 0] }, plate: { r: [-0.16, 0.26, 0] }, hammer: { r: [0.05, 0.42, 0.36] }, mould: { r: [-0.12, 0.34, 0] }, horn: { r: [0.05, 0.18, 0], k: 0.9 }, eye: { r: [-0.10, 0.40, 0] }, podplate: { r: [-0.16, 0.24, 0] },
  smallhelm: { r: [0.06, 0.42, 0], k: 1 }, bars: { r: [-0.18, 0.26, 0] }, comm: { r: [-0.12, 0.34, 0.04] }, ration: { r: [-0.08, 0.42, -0.12] }, file: { r: [-0.14, 0.32, 0] }, tag: { r: [-0.08, 0.28, 0] }, cuffs: { r: [-0.25, 0.22, 0.06] },
};
// the hero's lightsaber, unlit and whole, as it is worn now (or as `look` has it)
function saber(look){
  const w = buildSaberModel(look), g = new THREE.Group();
  w.blade.visible = w.glow.visible = false; w.light.intensity = 0; w.staff.hilt.visible = false;
  w.light.removeFromParent();
  w.group.position.set(0, 0, 0); w.group.rotation.set(0, 0, 0); w.bladeRoot.rotation.set(0, 0, 0);
  g.add(w.group); return g;
}
// the box round what can be seen of it (the saber's model holds a blade, a staff's far end and a glow that can't)
function shown(q){
  const box = new THREE.Box3(), b = new THREE.Box3(); q.updateMatrixWorld(true);
  (function walk(o){ if (!o.visible) return; if (o.isMesh){ if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } o.children.forEach(walk); })(q);
  return box;
}
const SIZE = 0.36;   // m, the longest side of every one of them
/* gear: a keepsake's `gear` (data/keepsakes.js) → { g } a group centred on the origin, `lean` applied. look: whose saber.
   whole: in as few draws as it can (the shelf) */
// Ilsa's practice blade's hilt, in the hand: in the saber's own frame (the fist at the middle of it, the blade up out of it)
export function practiceHilt(){
  const g = new THREE.Group(), S = makeStyle('ink'); if (hasGear('keep-blade')) addGear(S, 'keep-blade', g, materials(S, ONE.blade)); g.traverse(o => { o.userData.noBake = true; }); return g;
}
export function keepsakeModel(gear, { look = null, whole = false } = {}){
  const g = new THREE.Group(), q = new THREE.Group();
  if (gear === 'saber') q.add(saber(look));
  else if (gear === 'smallhelm') q.add(smallHelm());
  else if (hasGear('keep-' + gear)){ const S = makeStyle('ink'); addGear(S, 'keep-' + gear, q, materials(S, ONE[gear])); }
  else q.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: 0x8a8070 })));   // (the gear file missing: a plain box on the shelf)
  const box = shown(q), at = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), P = POSE[gear] || { r: [-0.1, 0.3, 0] };
  const k = SIZE / Math.max(s.x, s.y, s.z) * (P.k || 1);
  q.position.copy(at).multiplyScalar(-k); q.scale.setScalar(k);
  const lean = new THREE.Group(); lean.add(q); lean.rotation.set(...P.r);
  g.add(whole && gear !== 'smallhelm' ? still(lean) : lean);
  g.traverse(o => { o.userData.noBake = true; });
  return g;
}
