// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN, every player's Jedi and Sith (index.js `own`; ?body=before in the address shows the old hero): Blender Studio's anatomical body (CC0) made a
// hero by tools/newman, with joints of his own, in clothes cut to his size that hang on him as cloth does. So he stands for the player, for co-op
// partners and on every stand in the menus, in what they picked and in its colours: the tabards, the plain tunic or one of the four armours, bracers or wraps, the outer robe
// with its hood up or down, and the hood alone, the patterns along their hems (../trim.js), the battlemaster's shoulder guard, the traveller's scarf and the
// shadow's veil (what hangs loose of those two: ends.js), with the face, hair, beard and marks picked for them (head.js).
//
// The woman, the customizer's other body (files.js, ../newwoman), is put on by the same code, from files of the same kind; only her head is her own.
//
// The game keeps moving its own hero underneath, unseen: every pose, blend and hold is still worked out on him (rig.js), and as a picture is drawn the
// new man is laid into that pose (pose.js). So nothing in the game needs to know about him but model/index.js, which puts him on, and cloth.js, which
// passes the time on to his clothes (clothes.js).

import * as THREE from 'three';
import { mergeHero, HIDDEN_LAYER, MERGE } from '../merge.js';
import { makePose } from './pose.js';
import { CLOTH, makeClothes, outfitOf, overOf, strapped } from './clothes.js';
import { makeBelt } from './belt.js';
import { ROAD } from '../../../speeder/road.js';
import { makeHead } from './head.js';
import { makeHerHead } from '../newwoman/head.js';
import { herFrame, HER_BACK } from '../newwoman/frame.js';
import { looseEnds } from './ends.js';
import { buildOf } from './build.js';

/* in the saddle of a speeder his clothes lie on it, so far below his hips (world units), and take so long to get there (seconds) */
const SADDLE = { below: 0.35, takes: 0.35 };

/* a piece's shape, made once, and what each of its points hangs on: found again by its place, since the ink's shape has points of its own */
const CELL = 2e4, spot = (x, y, z) => x * 73856093 + y * 19349663 * 4096 + z * 83492791 * 65536;
export function shape(q){
  if (q.geo) return q;
  const { P, i, w } = q, geo = new THREE.BufferGeometry(), at = new Map(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(q.T, 1));
  if (q.N){ geo.setAttribute('normal', new THREE.BufferAttribute(q.N, 3)); geo.userData.ownNormals = true; } else geo.computeVertexNormals();
  for (const [name, k] of [['color', 3], ['inkWide', 1], ['inkBias', 1]]) if (q[name]) geo.setAttribute(name, new THREE.BufferAttribute(q[name], k));
  for (let v = 0; v < P.length / 3; v++){ const x = Math.floor(P[v*3] * CELL), y = Math.floor(P[v*3+1] * CELL), z = Math.floor(P[v*3+2] * CELL); for (let c = 0; c < 8; c++){ const k = spot(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2)); if (!at.has(k)) at.set(k, v); } }
  q.weigh = (x, y, z) => { const v = at.get(spot(Math.round(x * CELL), Math.round(y * CELL), Math.round(z * CELL))), out = []; if (v === undefined) return [[0, 1]]; for (let k = v * 4; k < v * 4 + 4; k++) if (w[k] > 0) out.push([i[k], w[k]]); return out; };
  q.geo = geo; return q;
}

/* some pieces go with one pick of his look only (wraps or bracers), tagged as the old hero's are (index.js): slot-pick, or !slot-pick for all others, joined by & */
const worn = (when, parts) => !when || when.split('&').every(t => { const no = t[0] === '!', [slot, picks] = t.slice(no).split('-'); return picks.split('+').includes(parts[slot]) !== no; });

/* the wear (model/wear.js) paints pale patches and stains: on his cloth and leather, never on his face and hands */
function unworn(m, where = 'step(-0.5, vInkS.w)'){
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), all = 'float clean = step(dust, 0.05);';
  m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace(all, all.replace(';', ` * ${where};`)); }; m.customProgramCacheKey = () => key + '-unworn'; m.needsUpdate = true;
}

/* put him on in place of the Jedi just built. jedi: his parts (index.js dress), S: the look's style; of: whose body it is, his or the woman's (files.js). Before the wear and the auras are handed out; dressed() after the wear */
export function newMan(target, R, S, jedi, of){
  const { jedi: man, armour, prizes } = of.files, { rig, unit } = man, pieces = [man, armour, prizes].flatMap(f => f ? f.pieces : []), root = new THREE.Group(), bones = rig.joints.map(() => new THREE.Group()), parts = [], straps = [];
  rig.joints.forEach((j, i) => { bones[i].name = j.n; bones[i].position.fromArray(j.t); (j.p < 0 ? root : bones[j.p]).add(bones[i]); }); root.updateMatrixWorld(true);
  const build = buildOf(rig, jedi.look.build), sized = m => { if (build && m.isSkinnedMesh) build.on(m, bones); return m; };
  const clothes = makeClothes(outfitOf(of.closet, jedi.look.parts), S, bones, root), skin = pieces.find(q => q.name === 'body'), plates = [], solid = [], scarf = []; let guard = null;      // (guard: what stands round his neck. His hair lies on the other plates and his scarf, and goes inside it)
  const put = (q, on) => { const m = sized(S.addSkinned(q.geo, jedi.matOf({ piece: q.name, mat: q.mat }), root, root, on, q.weigh, { outline: q.ink && !/film$/.test(q.name) })); (clothes.robed && /^guard/.test(q.when) ? straps : parts).push(m); const p = { first: q.P, nv: q.P.length / 3, T: q.T }; if (/throat/.test(q.name)) guard = p; else if (/^neck-scarf/.test(q.when)) scarf.push([m, p]); else if (/^(torso-armour|guard-battle)/.test(q.when)){ plates.push(m); solid.push(p); } };
  sized(clothes.mesh); for (const q of pieces) if (q !== skin && worn(q.when, jedi.look.parts)) put(shape(q), bones);
  const head = man.head ? makeHerHead(man, R, S, jedi, root, bones, { first: clothes.first, plates: solid, guard }) : makeHead(rig, R, S, jedi, root, bones, skin, { worn: [...clothes.outer, ...plates, ...scarf.map(q => q[0])], first: clothes.first, plates: solid, guard, scarf: scarf.map(q => q[1]) }); head.parts.forEach(sized); if (skin) put(shape(skin), head.skin);
  const tied = prizes && prizes.knot[jedi.look.parts.torso === 'armour' ? 'armour' : 'tunic'], ends = looseEnds({ knot: head.knot ? !guard && head.knot : tied && { ...tied, under: build ? tied.under.map(p => build.to('chest', p)) : tied.under, on: 'chest' }, parts: jedi.look.parts, S, root, bones, joint: n => rig.joints.findIndex(j => j.n === n), on: [...head.knot ? clothes.outer.slice(0, 1) : clothes.outer, ...plates] }), loose = ends.map(C => C.mesh); parts.push(...head.parts, ...clothes.meshes, ...loose);
  if (MERGE.on){ mergeHero(target, root, parts, new Set([...clothes.meshes, ...loose, ...head.apart || []])); if (straps.length) mergeHero(target, root, straps); }
  if (clothes.robed && !head.knot) straps.push(...loose, ...loose.flatMap(m => m.children)); for (const p of straps) if ((p.userData.mergedHero || !p.isSkinnedMesh) && p.material.side === THREE.BackSide) p.material = strapped(p.material, clothes.pressed);      // (what lies on his robe: its ink here, its surface once the wear is on, below)
  parts.push(...straps); if (MERGE.on){ for (const p of parts) if (p.isSkinnedMesh && p.layers.mask === 1 << HIDDEN_LAYER) p.removeFromParent(); }      // (a merged piece that is one of the joints, a knot, stays)

  // the old hero goes on moving, undrawn; his cloth and hair rest
  const unseen = o => { if (o.isMesh) o.layers.set(HIDDEN_LAYER); }; for (const p of jedi.parts) p.traverse(unseen); R.skirt.traverse(unseen);
  const his = new Set(jedi.parts), ofHis = o => { while (o && !his.has(o)) o = o.parent; return !!o; }; target.cloth = target.cloth.filter(C => !his.has(C.mesh)).concat(ends); target.hair = target.hair.filter(A => !ofHis(A.shown)).concat(head.hair);

  if (build) build.shoulders(bones); const size = man.head ? herFrame(R, bones, n => rig.joints.findIndex(j => j.n === n), root) : 1, pose = makePose(rig, bones, R, target, build ? build.thigh : 1, size); root.scale.x = -1; root.name = 'new man'; R.vis.add(root); jedi.parts.push(root);
  root.updateMatrixWorld = function(force){ if (this.visible){ if (pose.solve()) force = true; head.follow(); } THREE.Object3D.prototype.updateMatrixWorld.call(this, force); };
  root.updateWorldMatrix = function(up, down){ if (up || !down) THREE.Object3D.prototype.updateWorldMatrix.call(this, up, false); };      // (nobody asks for his joints but the draw)

  /* A foe's figure isn't drawn mirrored as the player is (rig.js MIRROR: a foe has its weapon at the other side), so there he is a mirror image of himself. His clothes and her hair know nothing of
     that: for them the whole world is seen in a mirror as well, where he is himself again, and only what comes from outside, the wind, has to be turned round with it */
  const turned = !!target.unmirrored, GLASS = new THREE.Matrix4().makeScale(-1, 1, 1), _w4 = new THREE.Matrix4();
  /* his joints: in his own frame, then for the cloth program: in the world, metres, z up, facing -y, counted from `from` */
  const nj = bones.length, Wq = bones.map(() => new THREE.Quaternion()), Wp = bones.map(() => new THREE.Vector3()), q0 = new THREE.Quaternion(), p0 = new THREE.Vector3(), s0 = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(); let scale = 1, seat = 0;
  const stand = () => { for (let i = 0; i < nj; i++){ const p = rig.joints[i].p, b = bones[i]; if (p < 0){ Wq[i].copy(b.quaternion); Wp[i].copy(b.position); } else { Wq[i].multiplyQuaternions(Wq[p], b.quaternion); Wp[i].copy(b.position).applyQuaternion(Wq[p]).add(Wp[p]); } } };
  const where = (turns, places, from) => {
    for (let i = 0; i < nj; i++){
      _q.multiplyQuaternions(q0, Wq[i]); _p.copy(Wp[i]).applyQuaternion(q0).multiplyScalar(unit);
      turns[i*4] = _q.w; turns[i*4+1] = _q.x; turns[i*4+2] = -_q.z; turns[i*4+3] = _q.y; places[i*3] = _p.x + p0.x * scale - from.x; places[i*3+1] = -(_p.z + p0.z * scale) - from.y; places[i*3+2] = _p.y + p0.y * scale - from.z;
    }
  };
  const legs = pieces.find(q => q.name === 'trousers'), cloth = clothes.mesh.geometry, belt = makeBelt(rig, R, [[() => cloth.attributes.position.array, clothes.drawn.joint, clothes.drawn.part, 65535], [legs.P, legs.i, legs.w, 1]], clothes.robed && [() => clothes.outer[1].geometry.attributes.position.array, clothes.over.joint, clothes.over.part, 65535], build); pose.state.hilts = belt.sides;
  return {
    root, rig, parts, bones, joint: n => bones[rig.joints.findIndex(j => j.n === n)], pose, clothes, belt, head, her: !!man.head, again(k){ pose.again(); clothes.again(k); if (head.again) head.again(); },
    slung: (man.head ? HER_BACK : { up: 0.06, down: 0.09, hood: 0.045 })[overOf(jedi.look.parts)] || (man.head ? HER_BACK.none : 0),      // (how much further out a blade across his back hangs, for what he wears over his clothes: holster.js)
    dressed(){ clothes.wornOver(); for (const p of parts) if (p.userData.mergedHero && p.material.userData.heroWear) unworn(p.material); for (const p of head.apart || []) unworn(p.material, '0.0'); for (const p of straps) if ((p.userData.mergedHero || !p.isSkinnedMesh) && p.material.side !== THREE.BackSide) strapped(p.material, clothes.pressed); },
    /* time goes on for his clothes (cloth.js stepCloth, which says by whose record he goes: pose.js solve) */
    tick(dt, floor, by = target){
      if (!root.visible) return; R.vis.updateWorldMatrix(true, false); root.updateWorldMatrix(false, false); (turned ? _w4.multiplyMatrices(GLASS, root.matrixWorld) : root.matrixWorld).decompose(p0, q0, s0); scale = unit / s0.y;
      pose.pass(dt); pose.solve(by); stand(); belt.hang(dt, Wq, Wp);
      const rides = by.astride || !!by.ride && by.ride.kind === 'bike'; seat = Math.min(1, Math.max(0, seat + (rides ? dt : -dt) / SADDLE.takes));
      if (seat){ const hips = _p.copy(Wp[0]).applyQuaternion(q0).y * s0.y + p0.y, from = Math.max(floor, hips - 1.6); floor = from + (Math.max(from, hips - SADDLE.below) - from) * seat; }
      const road = ROAD.on ? Math.min(ROAD.v, CLOTH.gale) : 0; for (const C of ends) C.road = road;      // (on the road of the chase he stays where he is and the world runs back under him: its air blows all the same)
      clothes.tick(dt, floor, scale, where, belt.worn, road, turned); this.placed(dt, road);
    },
    /* his joints in the world, for his loose hair and his scarf's ends, which are stepped with the hero's cloth (cloth.js); hers is stepped here (../newwoman/tail.js) */
    placed(dt = 0, road = 0){ if (head.hair.length || ends.length || head.step) root.updateMatrixWorld(true); if (head.step) head.step(dt, road, turned); },
  };
}
