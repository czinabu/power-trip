// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN AS THE MANDALORIAN AND THE ARC TROOPER: every player's own, like the Jedi (man.js), in every mode. The body is the same man's, with his joints, his pose (pose.js) and his
// build (build.js). What they wear is the old hero's, laid on him (armour.js): suit, plates, straps and boots. His gloves are his own hands.
//
// What the outfits build in code (mando.js, trooper.js: the jetpack, the cape, the kama, pouches, lamps) hangs from the joints of a rig. So they are handed a rig of stand-ins: a
// stand-in hangs on one of his bones, where the old hero's joint would be on him, as wide and deep as he is there. index.js dresses that one, and leaves out what armour.js lays on.

import * as THREE from 'three';
import { DIM } from '../rig.js';
import { BODY } from '../body.js';
import { mergeSlowly, namedByTarget, MERGE, HIDDEN_LAYER } from '../merge.js';
import { makePose } from './pose.js';
import { makeFitting } from './armour.js';
import { buildOf } from './build.js';
import { shape } from './man.js';

const REST = 0.12, _m = new THREE.Matrix4();      // the old hero's arms lean in by so much at rest (rig.js)
const GLOVE = { thick: 0.0035, mat: { mando: 'strap', trooper: 'suit' } };
const BENDS = /^(suit|cloth|fur)$/;      // these bend all over, whatever they hung from
const PLATE = /^(plate|beskar|white|mark|grey)/;      // and cloth beneath these goes with them
let fitting = null, gloves = null;

/* the affine that lays one set of places on another best */
function laying(from, to){
  const N = new THREE.Matrix4(), e = new Array(16).fill(0), r = [new Array(4).fill(0), new Array(4).fill(0), new Array(4).fill(0)];
  from.forEach((p, k) => { const a = [p.x, p.y, p.z, 1], b = [to[k].x, to[k].y, to[k].z]; for (let i = 0; i < 4; i++){ for (let j = 0; j < 4; j++) e[j * 4 + i] += a[i] * a[j]; for (let c = 0; c < 3; c++) r[c][i] += a[i] * b[c]; } });
  N.fromArray(e).invert(); const q = r.map(v => new THREE.Vector4(...v).applyMatrix4(N)); return new THREE.Matrix4().set(q[0].x, q[0].y, q[0].z, q[0].w, q[1].x, q[1].y, q[1].z, q[1].w, q[2].x, q[2].y, q[2].z, q[2].w, 0, 0, 0, 1);
}
const box = (x, [y0, y1], z) => [-x, x].flatMap(a => [y0, (y0 + y1) / 2, y1].flatMap(y => [-z, z].map(c => new THREE.Vector3(a, y, c))));

/* his bones and the rig of stand-ins on them. file, suit: the opened bin/jedi.bin and bin/suit.bin; R: the hero's rig. { root, bones, rig: to dress, fit } */
export function standIns(R, file, suit){
  const { rig } = file, root = new THREE.Group(), bones = rig.joints.map(() => new THREE.Group()), fit = fitting && fitting.file === suit ? fitting.fit : (fitting = { file: suit, fit: makeFitting(suit, rig) }).fit;
  rig.joints.forEach((j, i) => { bones[i].name = j.n; bones[i].position.fromArray(j.t); (j.p < 0 ? root : bones[j.p]).add(bones[i]); }); root.name = 'new man'; root.scale.x = -1; R.vis.add(root); root.updateMatrixWorld(true);
  const still = (parent, m, o = new THREE.Group()) => { o.matrixAutoUpdate = false; o.matrix.copy(m); parent.add(o); return o; }, at = {};
  for (const [n, p] of [['hips', DIM.hipY], ['torso', DIM.hipY + DIM.torsoY], ['chest', DIM.hipY + DIM.torsoY + DIM.chestY], ['head', DIM.hipY + DIM.torsoY + DIM.chestY + DIM.headY]]) at[n] = new THREE.Matrix4().makeTranslation(0, p, 0);
  for (const s of ['L', 'R']){
    const m = s === 'L' ? -1 : 1, down = (from, y) => from.clone().multiply(new THREE.Matrix4().makeTranslation(0, -y, 0)); at['sh' + s] = at.chest.clone().multiply(new THREE.Matrix4().makeTranslation(DIM.shX * m, DIM.shY, 0)).multiply(new THREE.Matrix4().makeRotationZ(-REST * m)); at['el' + s] = down(at['sh' + s], DIM.upper); at['wr' + s] = down(at['el' + s], DIM.fore);
    at['hip' + s] = at.hips.clone().multiply(new THREE.Matrix4().makeTranslation(DIM.hipX * m, -0.06, 0)); at['knee' + s] = down(at['hip' + s], DIM.thigh); at['ank' + s] = down(at['knee' + s], DIM.shin);
  }
  /* on a bone: where a place of his as he stands at rest is on it */
  const onBone = (j, M) => { const [a, b, c, x, d, e, f, y, g, h, i, z] = fit.S[j]; return new THREE.Matrix4().makeTranslation(-fit.own[j].x, -fit.own[j].y, -fit.own[j].z).multiply(new THREE.Matrix4().set(a, b, c, x, d, e, f, y, g, h, i, z, 0, 0, 0, 1).invert()).multiply(M); };
  const v = new THREE.Vector3(), lain = (from, part, places) => {
    const M = laying(places, places.map(p => fit.at(v.copy(p).applyMatrix4(from), part))), e = M.elements, mid = places.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(places.length), was = mid.clone().applyMatrix4(M), long = Math.hypot(e[4], e[5], e[6]);
    for (let k = 4; k < 7; k++) e[k] /= long; was.sub(mid.applyMatrix4(M)); e[12] += was.x; e[13] += was.y; e[14] += was.z; return M;
  };
  /* as wide and as deep as he is there, and no longer: places about the joint, out where things lie on him */
  const wide = (n, bone, part, places) => still(bones[fit.J[bone]], onBone(fit.J[bone], lain(at[n], part, places)));
  /* the size it was: moved with one place on him, and turned as he is there */
  const whole = (n, bone, part, place) => { const q = new THREE.Quaternion(), to = fit.at(v.copy(place).applyMatrix4(at[n]), part, new THREE.Vector3(), q), M = new THREE.Matrix4().makeTranslation(to.x, to.y, to.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(_m.extractRotation(at[n])).multiply(new THREE.Matrix4().makeTranslation(-place.x, -place.y, -place.z)); return still(bones[fit.J[bone]], onBone(fit.J[bone], M)); };
  const H = fit.onHead, head = new THREE.Matrix4().set(-H[0], H[1], H[2], H[3], -H[4], H[5], H[6], H[7], -H[8], H[9], H[10], H[11], 0, 0, 0, 1).multiply(at.head);
  const P = { ...R, vis: root, hips: wide('hips', 'hips', 0, box(0.17, [-0.02, 0.1], 0.14)), torso: wide('torso', 'spine', 0, box(0.16, [-0.03, 0.12], 0.13)), chest: wide('chest', 'chest', 0, box(0.16, [0.02, 0.28], 0.14)), head: still(bones[fit.J.head], onBone(fit.J.head, head)), legL: null, legR: null, armL: null, armR: null };
  P.waist = P.hips; for (const n of ['hips', 'torso', 'chest']) P[n].userData = R[n].userData;
  const sub = (parent, of) => { const g = new THREE.Group(); g.position.copy(of.position); g.quaternion.copy(of.quaternion); parent.add(g); return g; };
  P.back = sub(whole('chest', 'chest', 0, new THREE.Vector3(0, 0.16, -0.16)), R.back); P.cape = sub(P.chest, R.cape); P.cape.userData = R.cape.userData;
  for (const s of ['L', 'R']){
    const A = R['arm' + s], L = R['leg' + s], m = s === 'L' ? -1 : 1, hand = fit.J['hand.' + s], a = s === 'L' ? 1 : 2, w = new THREE.Matrix4().set(-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1).multiply(at['wr' + s]), x = fit.S[hand], o = new THREE.Vector3().setFromMatrixPosition(w);
    const wr = new THREE.Vector3(...fit.own[hand]).applyMatrix4(_m.set(x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7], x[8], x[9], x[10], x[11], 0, 0, 0, 1)); w.premultiply(_m.makeTranslation(wr.x - o.x, wr.y - o.y, wr.z - o.z));
    P['arm' + s] = { side: A.side, sh: wide('sh' + s, 'upperarm.' + s, a, box(0.06, [-0.3, -0.05], 0.06)), el: wide('el' + s, 'forearm.' + s, a, box(0.05, [-0.27, -0.04], 0.05)), wr: still(bones[hand], onBone(hand, w)) };
    P['leg' + s] = { side: L.side, hip: wide('hip' + s, 'thigh.' + s, a + 2, box(0.08, [-0.45, -0.12], 0.08)), knee: wide('knee' + s, 'shin.' + s, a + 2, box(0.06, [-0.42, -0.06], 0.06)), ank: wide('ank' + s, 'foot.' + s, a + 2, box(0.04, [-0.07, 0.03], 0.08)) };
    for (const [k, n] of [['sh', 'arm'], ['el', 'arm'], ['hip', 'leg'], ['knee', 'leg']]) P[n + s][k].userData = {};
    P['socket' + s] = sub(whole('hip' + s, 'thigh.' + s, a + 2, new THREE.Vector3(0.1 * m, -0.2, 0.02)), R.sockets['hip' + s]);
  }
  P.sockets = { ...R.sockets, back: P.back, hipL: P.socketL, hipR: P.socketR, belt: sub(whole('hips', 'hips', 0, new THREE.Vector3(-0.17, 0.05, 0.04)), R.sockets.belt) };
  /* how much thicker than the old hero each part of him is, for the solids his cloth keeps off (bodyshape.js) */
  const size = (o, k) => _w.setFromMatrixColumn(o.matrix, k).length(), _w = new THREE.Vector3();
  P.fuller = S => { if (S) for (const [n, c] of Object.entries(S)){ const l = /^(upper|fore|thigh|shin)([LR])$/.exec(n), o = l ? P[(l[1] === 'upper' || l[1] === 'fore' ? 'arm' : 'leg') + l[2]][{ upper: 'sh', fore: 'el', thigh: 'hip', shin: 'knee' }[l[1]]] : /^(hips|waist)$/.test(n) ? P.hips : /^(ribs|chest|shoulders)$/.test(n) ? P.chest : null, k = o ? l ? (size(o, 0) + size(o, 2)) / 2 : size(o, 2) : 1; c[2] *= k; c[3] *= k; } return S; };
  root.updateMatrixWorld(true); return { root, bones, rig: P, fit, file, joints: rig };
}

/* his hands in gloves: his own, a little thicker, as far as the cuff */
function gloved(file){
  if (gloves && gloves.of === file) return gloves.q; const h = file.pieces.find(q => q.name === 'hands'), N = h.N || (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(h.P, 3)); g.setIndex(new THREE.BufferAttribute(h.T, 1)); g.computeVertexNormals(); return g.attributes.normal.array; })();
  const P = h.P.map((x, k) => x + N[k] * GLOVE.thick); gloves = { of: file, q: shape({ name: 'gloves', P, T: h.T, N: h.N, i: h.i, w: h.w, ink: true }) }; return gloves.q;
}

/* ON: what standIns gave; worn: what index.js dress made of the outfit on it ({ parts, gear, look, matOf, S }); hero: 'mando' or 'trooper'. All of it goes onto worn.parts, so whoever shows and hides that hero's outfit shows and hides him */
export function* gunnerSlowly(target, R, ON, worn, hero){
  const { root, bones, fit, joints } = ON, { S, look } = worn, build = buildOf(joints, look.build), sized = m => { if (build && m.isSkinnedMesh) build.on(m, bones); return m; }, mine = [];
  const put = (q, mat, ink) => { shape(q); const m = sized(S.addSkinned(q.geo, mat, root, root, bones, q.weigh, { outline: ink })); mine.push(m); return m; };
  const gear = worn.gear.filter(g => !/^glove[LR]$/.test(g.piece)), laidOn = []; for (const g of gear){ laidOn.push(fit.piece(g, BENDS.test(g.mat) && !/^(earpit|slot|vent|stalk)/.test(g.piece))); yield; }
  const lain = fit.beneath(laidOn, laidOn.filter(q => PLATE.test(q.mat))); yield; for (let k = 0; k < gear.length; k++){ put(lain[k], worn.matOf(gear[k]), gear[k].ink && !/film$/.test(gear[k].piece)); yield; }
  put(gloved(ON.file), worn.gear.some(g => /^glove/.test(g.piece)) ? worn.matOf(worn.gear.find(g => /^glove/.test(g.piece))) : GLOVE.mat[hero], true);
  if (build) build.shoulders(bones); const parts = worn.parts; parts.push(...mine);
  if (MERGE.on) yield* mergeSlowly(target, root, parts, namedByTarget(target)); for (const m of mine) if (m.layers.mask === 1 << HIDDEN_LAYER) m.removeFromParent();
  const pose = makePose(joints, bones, R, target, build ? build.thigh : 1, 1, true); parts.push(root); root.visible = false;
  const laid = () => { if (pose.solve()) { ON.rig.cape.rotation.copy(R.cape.rotation); return true; } return false; };
  root.updateMatrixWorld = function(force){ if (this.visible && laid()) force = true; THREE.Object3D.prototype.updateMatrixWorld.call(this, force); };
  root.updateWorldMatrix = function(up, down){ if (down && this.visible){ if (up && this.parent) this.parent.updateWorldMatrix(true, false); this.updateMatrixWorld(true); } else THREE.Object3D.prototype.updateWorldMatrix.call(this, up, false); };      // (his cape and his kama ask where they hang: cloth.js)
  return { root, hero, rig: joints, parts, bones, pose, sockets: ON.rig.sockets, hips: ON.rig.hips, chest: ON.rig.chest, foreR: ON.rig.armR.el, again(){ pose.again(); }, tick(dt, by = target){ if (root.visible) pose.pass(dt), pose.solve(by) && ON.rig.cape.rotation.copy(R.cape.rotation); } };
}

/* where what a hero carries hangs on him: on the new man's own back, belt and thighs while he is the one seen, else on the hero's rig. who: which hero, or the only one there is (a co-op partner's) */
export const socketOf = (hero, name, who) => { const g = hero.gunners && (who ? hero.gunners.find(g => g.hero === who) : hero.gunners[0]); return g && !/^hand/.test(name) ? g.sockets[name] : hero.rig.sockets[name]; };
/* his hips, chest or right forearm, for what is strapped there: the new man's while he is the one seen, else the rig's */
export const jointOf = (hero, name, who) => { const g = hero.gunners && (who ? hero.gunners.find(g => g.hero === who) : hero.gunners[0]); return g ? g[name] : name === 'foreR' ? hero.rig.armR.el : hero.rig[name]; };
