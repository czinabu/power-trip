// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Saber damage that stays. A blade that lands burns a cut into the armour where it crossed (glowing at first, then
// cooling to a black char that the unit wears for the rest of the fight), and a killing cut can take a foe's limbs
// off (whatever the blade went through: severLimbs below). Called from the hero's blades: the Jedi saber (player/jedi/combat.js, aerial.js) and the
// Mandalorian's darksaber (player/mando/darksaber.js). Visual only: nothing here touches health or the AI.
//
// A cut is drawn by the unit's own armour material (enemies/kit.js wearArmor, up to SCARS of them). It is stored in
// the body's REST pose, pinned to the bone under it (chest, head, a thigh, a shin...), so it rides the plate it landed
// on however the body then bends.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { rand, clamp } from '../utils.js';
import { SCARS } from './kit.js';
import { toRest, boneAt, markHit, scarClock, updatePlates, clearPlates } from './marks.js';
export { markHit, scarClock };
import { bladePointNear } from '../player/jedi/clash.js';
import { bladeSegment } from '../player/jedi/bladehit.js';
import { sparks, embers } from '../fx/ink.js';
import { cutDefeat } from './defeat.js';
import { DEFEAT } from '../data/defeats.js';
import { groundAt } from '../world/collision.js';
import { burst, SWEEP } from '../fx/particles.js';
import { enemies } from '../state.js';
import { chestPos, bodyRadius } from './bodyshape.js';
import { solidOn } from '../game/wood.js';
import { slice, letGo } from './slice.js';
import { S } from '../audio/sfx.js';
import { CUTS } from '../data/cuts.js';
import { SWING } from '../fx/swing-way.js';

const _p = new THREE.Vector3(), _q = new THREE.Vector3();
const _c = new THREE.Vector3(), _b = new THREE.Vector3(), _w = new THREE.Vector3(), _dir = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const _s = new THREE.Vector3(), _qq = new THREE.Quaternion();

/* burn a cut where the hero's blade crossed `group`'s body. f: the blow's direction (the hero's facing); dirKey: the
   cut's line ('left' / 'right' sweep across, else a diagonal); heavy: a finisher or a heavy form, more upright.
   hit: where the blade really met the body and which way its tip was going (player/jedi/bladehit.js sw.hitAt), when
   the swing traced it; without it the cut is placed from the blade's line and the swing */
export function scarBody(group, f, dirKey, heavy, hit){
  const u = group.userData, sm = u.bodySkin, W = u.bodyMat && u.bodyMat.userData.wear;
  if (!sm || !W || solidOn()) return;   // (a wooden saber, or a steel one, leaves no burn: game/wood.js)
  group.updateMatrixWorld(true);
  const H = group.scale.x * (u.vis ? u.vis.scale.y : 1) * (u.legScale || 1), gp = group.position;
  // the height: where your blade passes the body (else somewhere on the torso), on the plate facing the blow
  _c.set(gp.x, gp.y + 1.4 * H, gp.z);
  let y = gp.y + rand(1.05, 1.65) * H;
  if (bladePointNear(_c, _b)) y = clamp(_b.y, gp.y + 0.45 * H, gp.y + 1.85 * H);
  const side = rand(-0.09, 0.09) * H;
  _w.set(gp.x - f.x * 0.2 * H + f.z * side, y, gp.z - f.z * 0.2 * H - f.x * side);
  // the line of the cut: a sweep goes across, a plain cut runs on a slant, a heavy blow comes down near upright
  _dir.set(f.z, 0, -f.x);
  if (heavy) _dir.multiplyScalar(0.35).addScaledVector(UP, Math.random() < 0.5 ? 1 : -1);
  else if (dirKey !== 'left' && dirKey !== 'right') _dir.addScaledVector(UP, rand(0.6, 1.1) * (Math.random() < 0.5 ? 1 : -1));
  else _dir.addScaledVector(UP, rand(-0.25, 0.25));
  // the traced contact wins: the very spot, and the tip's own line across the plate (flattened onto the body's face)
  if (hit && hit.at){
    _w.copy(hit.at);
    if (hit.cut && hit.cut.lengthSq() > 1e-6){ _b.copy(hit.cut).addScaledVector(f, -hit.cut.dot(f)); if (_b.lengthSq() > 1e-6) _dir.copy(_b); }
  }
  _dir.normalize();
  const bi = boneAt(sm, _w);
  const rp = toRest(sm, bi, _w, _p);
  if (rp.y < 0.25 * (u.legScale || 1)) return;   // (the boots: below where a sword arm's own rest pose lives, see kit.js)
  const rd = toRest(sm, bi, _dir, _q, true);
  const k = (W.scarNext || 0) % SCARS; W.scarNext = k + 1; (W.scarBone || (W.scarBone = []))[k] = bi;
  W.uScar.value[k].set(rp.x, rp.y, rp.z, scarClock());
  W.uScarDir.value[k].set(rd.x, rd.y, rd.z, rand(0.15, 0.22) * (u.legScale || 1) * (heavy ? 1.2 : 1));
}

/* a blast at `pos` scorches every foe in reach on the side facing it, and the nearer ones lose a plate */
const _bp = new THREE.Vector3(), _bd = new THREE.Vector3();
export function blastMarks(pos, radius){
  for (const e of enemies){
    if (!e.group || e.converted) continue;
    chestPos(e, _bp); _bd.subVectors(_bp, pos); _bd.y = 0;
    const d = _bd.length();
    if (d > radius * 1.15) continue;
    if (d > 1e-3) _bd.divideScalar(d); else _bd.set(1, 0, 0);
    _bp.addScaledVector(_bd, -bodyRadius(e) * 0.8);   // the near side of the body
    markHit(e.group, _bp, _bd, 'scorch', { size: 1.6 });
    if (d < radius * 0.75) markHit(e.group, _bp.addScaledVector(new THREE.Vector3(0, 1, 0), rand(-0.3, 0.2) * e.group.scale.x), _bd, 'tear', { heavy: true });
  }
}

/* ---------- severed limbs ----------
   A killing saber cut goes through WHERE THE BLADE WENT THROUGH. The swing traces where the blade met the body, its line
   and which way it was travelling (player/jedi/bladehit.js sw.hitAt): that is the plane it sliced along, and how much of that
   plane the blade reached. The parts it swept through come off at the very spot and slant it crossed them: a forearm half way
   down, a chest from the shoulder to the ribs. The body is cut for real there (enemies/slice.js). Tunables: data/cuts.js.

   The piece flies the way the blade was going. The wound glows in the shape of the limb on both faces, and in the plates round
   it, then cools to char while it smokes (a droid's sparks). */
const pieces = [];   // { o, v, spin, t, rest, floor, kind }
const burns = [];    // { cap, t, droid } — a cut face still hot: it glows, then smokes (or sparks) a moment

/* The parts a unit can lose, one bit each (e.cut is the mask; the host sends it in every snapshot so a co-op guest sees the
   same cuts). key: the joint in userData; fore: the elbow of that arm (its first bone). r: how thick it is (for a blade
   that only grazes), mid: its middle along the bone, from the joint (the piece spins about it), cap: the wound's size */
const LIMBS = [
  { bit: 1,     key: 'weaponArm', kind: 'arm' }, { bit: 2, key: 'offArm', kind: 'arm' }, { bit: 4, key: 'offArmR', kind: 'arm' },
  { bit: 4096,  key: 'arm:L', kind: 'arm' },     { bit: 8192, key: 'arm:R', kind: 'arm' },   // (a rifleman's arms: enemies/mesh.js reachArm)
  { bit: 256,   fore: 'weaponArm', kind: 'fore' }, { bit: 512, fore: 'offArm', kind: 'fore' }, { bit: 1024, fore: 'offArmR', kind: 'fore' },
  { bit: 16384, fore: 'arm:L', kind: 'fore' },   { bit: 32768, fore: 'arm:R', kind: 'fore' },
  { bit: 8,     key: 'head', kind: 'head' },
  { bit: 2048,  key: 'chest', kind: 'waist' },
  { bit: 16,    key: 'thighL', kind: 'leg', foot: 'shinL' }, { bit: 32, key: 'thighR', kind: 'leg', foot: 'shinR' },
  { bit: 64,    key: 'shinL', kind: 'shin', foot: 'footL' },  { bit: 128, key: 'shinR', kind: 'shin', foot: 'footR' },
];
// per kind: thickness, the far end (bone space, when no child bone marks it), the piece's middle, the wound's radius
const PART = {
  arm:   { r: 0.085, end: [0, -0.41, 0], mid: -0.38, cap: 0.08,  floor: 0.08 },
  fore:  { r: 0.075, end: [0, -0.4, 0],  mid: -0.2,  cap: 0.068, floor: 0.07 },
  head:  { r: 0.17,  end: [0, 0.32, 0],  mid: 0.16,  cap: 0.075, floor: 0.17, from: -0.14 },
  waist: { r: 0.25,  end: [0, 0.66, 0],  mid: 0.42,  cap: 0.2,   floor: 0.17 },
  leg:   { r: 0.12,  end: [0, -0.48, 0], mid: -0.45, cap: 0.11,  floor: 0.11 },
  shin:  { r: 0.095, end: [0, -0.45, 0], mid: -0.22, cap: 0.088, floor: 0.09 },
  rifle: { mid: 0, floor: 0.05 },
};
const DROID = { magna: 1, b1: 1 };   // models built of metal: their wounds spark, not smoke
export const isMetal = e => !!DROID[e.group.userData.model];

const elbowOf = a => a && a.children.find(c => !c.isMesh && c.name && !c.userData.cap) || null;
const jointOf = (u, L) => L.key ? u[L.key] || null : elbowOf(u[L.fore]);
// a part that can't be cut (again): it was, or it went with a part above it. (`cut`: it is cut through, and nothing poses it any
// more; `off`: it left the body)
function gone(o){ if (o && o.userData.cut) return true; for (; o; o = o.parent) if (o.userData.off) return true; return false; }

/* ---- the wound: a charred face, and over it the heat of the rim and of the plates beside it, cooling ---- */
const CHAR = new THREE.MeshBasicMaterial({ color: 0x140b07, side: THREE.DoubleSide });
const hotMat = droid => new THREE.MeshBasicMaterial({ color: droid ? 0xffe2c4 : 0xffffff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
  depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const woundLooks = () => [CHAR, hotMat(false)];   // (built ahead of the fight: engine/prewarm.js)
// the wound of a cut (`cap`, `ring`: slice.js caps, in the world) on `parent`, which it then moves with
function woundOn(parent, at, cap, ring, droid){
  const w = new THREE.Group(), hot = hotMat(droid); w.userData.cap = true;
  parent.updateWorldMatrix(true, false);
  w.matrixAutoUpdate = false; w.matrix.copy(parent.matrixWorld).invert();
  for (const [g, m] of [[cap, CHAR], [cap, hot], [ring, hot]]){ const o = new THREE.Mesh(g, m); o.userData.noAO = o.userData.woundOf = true; o.frustumCulled = false; w.add(o); }
  parent.add(w);
  burns.push({ cap: w, hot, at: at.clone().applyMatrix4(w.matrix), t: 0, droid, puff: rand(0, 0.1), geos: [cap, ring] });
}

/* ---- what a hand lets go of (a blaster): the part below joint R as a free body of its own ---- */
function makePiece(e, R, kind){
  const root = e.group, P = PART[kind];
  root.updateMatrixWorld(true);
  const piece = new THREE.Group(), inner = new THREE.Group();
  R.matrixWorld.decompose(piece.position, piece.quaternion, piece.scale);
  // pivot about its middle, not the joint
  _p.set(0, P.mid, 0).multiply(piece.scale).applyQuaternion(piece.quaternion);
  piece.position.add(_p); inner.position.set(0, -P.mid, 0);
  piece.add(inner);
  const zero = new THREE.Group(); zero.scale.setScalar(1e-4); inner.add(zero);   // the bones above the cut, folded into the wound
  const map = new Map([[R, inner]]);
  const copy = (src, dst) => {
    for (const c of src.children){
      if (c.userData.cap || c.isSkinnedMesh) continue;
      if (c.isMesh){
        const m = new THREE.Mesh(c.geometry, c.material);
        m.position.copy(c.position); m.quaternion.copy(c.quaternion); m.scale.copy(c.scale);
        m.castShadow = c.userData.cs ?? c.castShadow; m.visible = c.visible;   // (cs: its own setting, if a far foe's shadow was off: engine/far-shadow.js)
        m.renderOrder = c.renderOrder;
        dst.add(m);
        if (c.children.length) copy(c, m);
      } else if (c.isGroup || c.type === 'Object3D' || c.isBone){
        const g = new THREE.Group();
        g.position.copy(c.position); g.quaternion.copy(c.quaternion); g.scale.copy(c.scale); g.visible = c.visible; g.name = c.name;
        dst.add(g); map.set(c, g);
        copy(c, g);
      }
    }
  };
  copy(R, inner);
  // every skinned mesh of the unit with skin below the cut (the body's plates, an arm's sleeve) is drawn again on the
  // piece's bones; whatever of it lies above the cut folds into the wound
  root.traverse(o => {
    if (!o.isSkinnedMesh || !o.visible) return;
    const bones = o.skeleton.bones;
    if (!bones.some(b => map.has(b))) return;
    const sm = new THREE.SkinnedMesh(o.geometry, o.material);
    sm.bind(new THREE.Skeleton(bones.map(b => map.get(b) || zero), o.skeleton.boneInverses), o.bindMatrix);
    sm.castShadow = o.userData.cs ?? o.castShadow; sm.frustumCulled = false;
    inner.add(sm);
  });
  scene.add(piece);
  return piece;
}
// a piece flies: v its launch, spin its tumble
function launch(piece, kind, v, spin){
  pieces.push({ o: piece, v, spin, t: 0, rest: false, floor: PART[kind].floor * piece.scale.x, kind });
}

/* the joints a cut through R splits, on the body or (fig) on the figure it is drawn as */
function around(e, L, R, fig){
  const u = e.group.userData, whole = new Set(), next = new Set(), split = new Set();
  if (fig){
    const rig = u.figure.rig, f = u.figJoint(R); split.add(f);
    if (L.kind === 'waist') split.add(rig.chest);
    const look = (v, d) => { if (!v || typeof v !== 'object' || d > 2) return; if (v.isObject3D){ if (!split.has(v)) whole.add(v); return; } for (const x of Object.values(v)) look(x, d + 1); };
    look(rig, 0);
    const n = nextOf(u, L, R); if (n && u.figJoint(n)) next.add(u.figJoint(n));
    return { split, next, whole };
  }
  split.add(R);
  for (const v of Object.values(u)) if (v && v.isObject3D && !v.isMesh && v !== R) whole.add(v);
  const n = nextOf(u, L, R); if (n) next.add(n);
  return { split, next, whole };
}
/* the same on the players' new body, whose joints are his own (player/model/newman): b the one that is cut through, and with it the helpers that keep its
   skin smooth (`name~1` on it, `name^1` beside it). What hangs from it goes; above the waist all go that stand beyond the cut */
function aroundHis(L, man, b){
  const of = n => man.bones.filter(o => o.name === n || o.name.startsWith(n + '~') || o.name.startsWith(n + '^')), split = new Set(of(b.name)), next = new Set(), whole = new Set();
  if (L.kind === 'waist'){ split.add(man.joint('chest')); for (const n of ['neck', 'clavicle.L', 'clavicle.R']) whole.add(man.joint(n)); }
  else for (const c of b.children) if (!c.isMesh && !split.has(c)) next.add(c);
  return { split, next, whole };
}
const nextOf = (u, L, R) => L.foot ? u[L.foot] : L.kind === 'arm' ? elbowOf(R) : null;

/* where a cut crosses part L of `e`: C its line (partsFor), s how far down it, n the plane's normal. Kept off the joints and
   square enough to the limb (data/cuts.js). Returns { bit, s, n: the normal in the joint's own frame }: the same cut on any screen */
const _qi = new THREE.Quaternion();
function placeCut(L, C, s, n){
  const [lo, hi] = CUTS.along[L.kind], sq = CUTS.square[L.kind];
  _ax.subVectors(C.b, C.a).normalize();
  _nw.copy(n || _ax); if (_nw.dot(_ax) < 0) _nw.negate();
  const k = _nw.dot(_ax);
  if (k < sq){   // lean it back toward square, in the same slant
    _nw.addScaledVector(_ax, -k); if (_nw.lengthSq() < 1e-8) _nw.set(_ax.y, -_ax.x, 0);
    _nw.normalize().multiplyScalar(Math.sqrt(1 - sq * sq)).addScaledVector(_ax, sq);
  }
  C.R.getWorldQuaternion(_qi).invert();
  return { bit: L.bit, s: clamp(s, lo, hi), n: _nw.clone().applyQuaternion(_qi) };
}
// one part's cut, asked for by hand (tests and tools): s how far down it, n the plane's normal in the world
export function placeAt(e, bit, s, n){ const L = LIMBS.find(l => l.bit === bit), C = partsFor(e, L)[0]; return C ? placeCut(L, C, s, n) : null; }
/* take part L off unit `e` where `at` says ({ s, n }: placeCut; none: straight across its middle). dir: where the blow was going.
   Returns false when it isn't there to take */
function cutPart(e, L, at, dir){
  const u = e.group.userData, R = jointOf(u, L), P = PART[L.kind];
  if (!R || gone(R)) return false;
  const droid = !!DROID[u.model], C = partsFor(e, L)[0];
  if (!C) return false;
  if (!at) at = placeCut(L, C, L.kind === 'head' ? 0.3 : rand(0.3, 0.6), null);
  const H = heightOf(e), X = new THREE.Vector3().lerpVectors(C.a, C.b, at.s), n = at.n.clone().applyQuaternion(R.getWorldQuaternion(_qi)).normalize();
  const fig = u.figJoint ? u.figJoint(R) : null;
  const cuts = [around(e, L, R, null)]; if (fig) cuts.push(around(e, L, R, fig));
  const man = fig && u.figure.man, his = man && u.figBone(R); if (his) cuts.push(aroundHis(L, man, his));
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, X);
  const Q = slice(e.group, plane, {
    cuts, outline: { c: X, r: P.cap * (L.kind === 'waist' ? 1.5 : 1.9) * H },
    collar: L.kind === 'head' ? { at: X, r: 0.17 * H } : null,
    loose: (u.figure && u.figure.cloth || []).filter(c => c.mesh && c.anchor).map(c => [c.mesh, c.anchor]),
  });
  if (!Q) return false;
  // what went with it is gone from the body; what is left of the part keeps the pose it was cut in
  R.userData.cut = true;
  for (const o of Q.went) o.userData.off = o.userData.cut = true;
  sliced.push({ g: e.group, undo: Q.undo });
  if (u.figure) (u.figure.mend || (u.figure.mend = [])).push(Q.undo);
  woundOn(his || fig || R, Q.centre, Q.cap, Q.ring(-1), droid);
  Q.piece.updateMatrixWorld(true);
  woundOn(Q.piece, Q.centre, Q.cap, Q.ring(1), droid);
  scene.add(Q.piece);
  // it goes the way the blade went, turning over that way
  const F = CUTS.fly[L.kind] || CUTS.fly.small, v = new THREE.Vector3(dir.x, 0, dir.z).normalize();
  const spin = new THREE.Vector3(v.z, 0, -v.x).multiplyScalar(rand(...F.turn)).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(F.stray));
  v.multiplyScalar(rand(...F.go)); v.y = rand(...F.up);
  pieces.push({ o: Q.piece, v, spin, t: 0, rest: false, floor: P.floor * H, kind: L.kind, pts: Q.pts });
  if (droid) sparks(Q.centre, 0xbfe4ff, 7, 7, { dir: n, cone: 1.1, life: 0.3, size: 0.34 });
  embers(Q.centre, 0xff8a2a, L.kind === 'waist' ? 9 : 5, 2.4);
  return true;
}
/* the same on a body nobody sees, and put right again: behind the loader, so that the first real one isn't slow (engine/rehearse.js) */
export function practiseCuts(e){
  try { for (const kind of ['waist', 'head', 'leg']) cutPart(e, LIMBS.find(L => L.kind === kind), null, { x: 0, z: 1 }); }
  finally { clearSevered(); }
}
const sliced = [];   // { g: a body that was cut, undo }: what its cuts made is freed when it leaves the field
const mend = undo => { while (undo.length) undo.pop()(); };
const _ax = new THREE.Vector3(), _nw = new THREE.Vector3();
const heightOf = e => e.group.scale.x * (e.group.userData.vis ? e.group.userData.vis.scale.y : 1);

/* the parts the cut could have gone through, each as a line in the world (joint → its far end) */
function partsFor(e, only){
  const u = e.group.userData, out = [];
  e.group.updateMatrixWorld(true);
  const sc = heightOf(e);
  for (const L of only ? [only] : LIMBS){
    const R = jointOf(u, L);
    if (!R || gone(R)) continue;
    const P = PART[L.kind], a = new THREE.Vector3(0, P.from || 0, 0), b = new THREE.Vector3();
    R.localToWorld(a);
    const far = nextOf(u, L, R);
    if (far) far.getWorldPosition(b); else { b.set(...P.end); R.localToWorld(b); }
    out.push({ L, R, a, b, r: P.r * sc });
  }
  return out;
}
const _seg = new THREE.Vector3();
function distSeg(p, a, b){
  _seg.subVectors(b, a);
  const l2 = _seg.lengthSq() || 1, t = clamp(_p.subVectors(p, a).dot(_seg) / l2, 0, 1);
  return _q.copy(a).addScaledVector(_seg, t).distanceTo(p);
}
const spotOn = (p, a, b) => { _seg.subVectors(b, a); return clamp(_p.subVectors(p, a).dot(_seg) / (_seg.lengthSq() || 1), 0, 1); };

/* where and how the blade went through: the contact point, the cut plane's normal, the blow's way and the blade itself (base, its line
   and length). From the swing's trace when it has one; else from the hero's blade where it is now (a darksaber sweep, a falling
   cut, a finisher), with `travel` the way that blow moves (null: the way the blade is really turning past it: fx/swing-way.js) */
function traceOf(e, f, hit){
  const g = e.group, H = heightOf(e);
  if (hit && hit.at && hit.cut && hit.blade){
    const n = new THREE.Vector3().crossVectors(hit.blade, hit.cut);
    if (n.lengthSq() > 1e-8) return { p: hit.at.clone(), n: n.normalize(), dir: hit.cut.clone().normalize(), base: hit.base ? hit.base.clone() : null, line: hit.blade.clone(), zone: hit.zone };
  }
  if (hit === false) return null;   // (nothing to trace: the co-op partner's blow)
  if (hit && hit.flat) return { p: new THREE.Vector3(g.position.x, clamp(hit.at.y, g.position.y + 0.3 * H, g.position.y + 1.78 * H), g.position.z), n: new THREE.Vector3(0, 1, 0), dir: hit.travel.clone().normalize(), base: null, line: null };   // (a thrown blade: a spinning disc, right through him at the height it flies)
  // the blow is struck on the middle of the body, wherever the blade is as it is judged
  _c.set(g.position.x, g.position.y + 1.32 * H, g.position.z);
  if (!bladeSegment(_bb, _bt)) return null;
  const travel = new THREE.Vector3();
  if (hit && hit.travel) travel.copy(hit.travel); else if (!SWING.way || !SWING.way(_c, f, travel)) travel.copy(f).setY(-0.8);
  travel.normalize();
  // its plane holds the way it goes, and the line from the hilt to what it hits
  const n = new THREE.Vector3().crossVectors(_bt.subVectors(_c, _bb), travel);
  if (n.lengthSq() < 1e-6) return null;
  return { p: _c.clone(), n: n.normalize(), dir: travel, base: null, line: null };
}
const _bb = new THREE.Vector3(), _bt = new THREE.Vector3();

/* what the blade went through: every part its plane crosses, where the blade itself reached (the torso only when the cut is level
   enough to part it), nearest the contact first; when it crosses none, the part it touched. Each with the cut's place on it */
function choose(e, T, champ){
  const H = heightOf(e), W = CUTS.reach, out = [], len = T.line ? T.line.length() : 0, along = T.line ? T.line.clone().normalize() : null;
  for (const C of partsFor(e)){
    const k = C.L.kind;
    if (champ && (k === 'head' || k === 'waist')) continue;
    const da = T.n.dot(_p.subVectors(C.a, T.p)), db = T.n.dot(_p.subVectors(C.b, T.p));
    let d, s;
    if (k === 'waist'){   // a blade coming down the length of the body, inside it: it parts the trunk on the steepest slant there is
      _ax.subVectors(C.b, C.a).normalize();
      if (Math.abs(T.n.dot(_ax)) < 0.35){
        if (Math.abs(da + db) / 2 < C.r) out.push({ L: C.L, R: C.R, d: 0.3 * H, cut: placeCut(C.L, C, 0.5, T.n) });
        continue;
      }
    }
    if (da * db <= 0 && da !== db){
      s = da / (da - db);
      _q.lerpVectors(C.a, C.b, s);
      d = _q.distanceTo(T.p);
      const v = _seg.subVectors(_q, T.p).dot(T.dir);
      if (v < -W.behind * H || v > W.ahead * H) continue;
      if (T.base && along){ const x = _seg.subVectors(_q, T.base).dot(along); if (x < -W.ends || x > len + W.ends + C.r) continue; }
      else if (d > 0.95 * H) continue;
    } else {
      if (k === 'waist') continue;   // (a glancing touch never halves anyone)
      d = distSeg(T.p, C.a, C.b) - C.r;
      if (k === 'head' && T.zone === 2) d = Math.min(d, 0.1 * H);   // (it met the head: a helmet or a hood stands further out than the bone)
      if (d > 0.12 * H) continue;
      s = spotOn(T.p, C.a, C.b);
      d += 0.5 * H;   // a touch ranks behind a clean pass through
    }
    if (k === 'waist') d = Math.max(0, d - C.r);
    out.push({ L: C.L, R: C.R, d, cut: placeCut(C.L, C, s, T.n) });
  }
  return out.sort((x, y) => x.d - y.d);
}

// the old way, for a blow there is nothing to trace for: any part is fair, the legs and arms likelier than the head
function anyPart(e, champ){
  const out = [];
  for (const C of partsFor(e)){
    const k = C.L.kind;
    if (k === 'waist' || champ && k === 'head') continue;
    out.push({ L: C.L, R: C.R, cut: placeCut(C.L, C, rand(0.25, 0.75), null), d: Math.random() * (k === 'head' ? 1.6 : k === 'fore' ? 1.2 : 1) });
  }
  return out.sort((x, y) => x.d - y.d);
}

/* A killing saber cut (never a guarded one: those turn aside before they reach here) may take off what it went through.
   chance: the odds it goes clean through (data/cuts.js odds); a blow with weight behind it carries on through all its blade
   reaches. hit: the swing's trace (player/jedi/bladehit.js), or { travel } for a blow without one (the hero's blade is read where it
   is), { flat, at, travel } for a thrown one, or false for a blow there is nothing to trace for (the co-op partner's). Returns the mask taken.
   A boss is never cut (they aren't in the enemy list); a champion loses one part at most, and keeps its head. */
export function severLimbs(e, f, chance, hit){
  if (e.net) return 0;
  const P = pickCuts(e, f, chance, hit);
  if (!P) return 0;
  applyCuts(e, P.mask, P.dir, P.at);
  return P.mask;
}
/* which parts a killing cut would take, without taking them: { mask, dir, at: [where each is cut] } or null. severLimbs takes them at once; a
   co-op guest picks them off its own blade (its trace, its puppet as it sees it) and sends them with the blow, so
   the host takes those same parts if the blow kills (net/foes.js) and the snapshot shows them on every screen */
export function pickCuts(e, f, chance, hit){
  if (e.fin || e.spar || e.test || e.whole || !e.group || !e.group.userData || solidOn()) return null;   // (nothing comes off to a wooden saber or a vibrosword: game/wood.js)
  const champ = !!(e.champion || e.warbringer);
  if (Math.random() >= (champ ? chance * 0.5 : chance)) return null;
  const T = traceOf(e, f, hit);
  const list = T ? choose(e, T, champ) : anyPart(e, champ);
  if (!list.length) return null;
  // the first it meets; with weight behind it, on through the rest (never two on one limb, nor one the first takes with it: only the
  // body in two may follow an arm it went through on the way)
  const took = [list[0]], on = (a, b) => { for (let o = b.R; o; o = o.parent) if (o === a.R) return true; return false; };
  if (!champ && chance >= CUTS.through) for (const c of list.slice(1)){
    if (took.length >= CUTS.most) break;
    if (took.every(t => !on(t, c) && !on(c, t) || (t.L.kind === 'waist' || c.L.kind === 'waist') && t.L.kind !== 'head' && c.L.kind !== 'head')) took.push(c);
  }
  // the pieces go off the way the blade was going, and a little away from the hero
  const dir = T ? new THREE.Vector3(T.dir.x, 0, T.dir.z).multiplyScalar(1.4).addScaledVector(f, 0.6) : f.clone();
  return { mask: took.reduce((m, c) => m | c.L.bit, 0), dir, at: took.map(c => c.cut) };
}
/* where the cuts fell, small enough to send (net/foes.js), and back */
const r2 = x => Math.round(x * 100) / 100;
export const packCuts = at => at && at.flatMap(c => [c.bit, r2(c.s), r2(c.n.x), r2(c.n.y), r2(c.n.z)]);
export function openCuts(a){
  const out = [];
  if (Array.isArray(a)) for (let i = 0; i + 4 < a.length; i += 5){
    const n = new THREE.Vector3(+a[i + 2], +a[i + 3], +a[i + 4]);
    if (n.lengthSq() > 0.25 && a[i + 1] >= 0 && a[i + 1] <= 1) out.push({ bit: a[i], s: +a[i + 1], n: n.normalize() });
  }
  return out;
}
// a champion loses one part at most, and keeps its head and its middle (a mask picked on a guest's screen, which may not
// know the foe for one: net/foes.js)
export function champCuts(e, mask){
  if (!(e.champion || e.warbringer)) return mask;
  mask &= ~(8 | 2048);
  return mask & -mask;
}

/* put the cuts in `mask` on `e` (the ones it doesn't wear yet). The guest calls this from the host's snapshot.
   dir: the way the blow went (else away from where it faces); at: where each part is cut (pickCuts; else straight across it).
   The arms go before the body in two, so an arm the blade met on the way falls by itself */
export function applyCuts(e, mask, dir, at){
  const fresh = mask & ~(e.cut || 0);
  if (!fresh) return;
  e.cut = (e.cut || 0) | fresh;
  if (at) e.cutAt = [...(e.cutAt || []), ...at.filter(c => c.bit & fresh)];   // (the host sends it on: net/foes.js)
  if (!dir) dir = _dir.set(-Math.sin(e.group.rotation.y), 0, -Math.cos(e.group.rotation.y));
  const kinds = [];
  for (const L of LIMBS) if (fresh & L.bit && cutPart(e, L, at && at.find(c => c.bit === L.bit), dir)) kinds.push([L.kind, sideOf(e, L)]);
  if (kinds.length) S.sever(chestPos(e, _w), kinds.some(k => k[0] === 'waist' || k[0] === 'head'), e);
  if (kinds.length) cutDefeat(e, kinds, dir);   // the body answers what it lost (enemies/defeat.js)
}
// which side of the body a part hangs on: -1 its left, +1 its right, 0 the middle
function sideOf(e, L){
  const R = jointOf(e.group.userData, L);
  if (!R || L.kind === 'head' || L.kind === 'waist') return 0;
  R.getWorldPosition(_p); _p.sub(e.group.position);
  const y = e.group.rotation.y, x = _p.x * Math.cos(y) - _p.z * Math.sin(y);
  return x < 0 ? -1 : 1;
}

/* a felled trooper lets go of its blaster: it drops from the hands and clatters down (enemies/defeat.js) */
export function dropRifle(e, dir){
  const u = e.group.userData, R = u.rifle;
  if (!R || gone(R)) return;
  const piece = makePiece(e, R, 'rifle');
  R.userData.cut = true; R.scale.setScalar(1e-4);
  const v = new THREE.Vector3(dir ? dir.x : 0, 0, dir ? dir.z : 0).multiplyScalar(rand(...DEFEAT.drop.push));
  v.y = rand(...DEFEAT.drop.lift);
  launch(piece, 'rifle', v, new THREE.Vector3(rand(-4, 4), rand(-5, 5), rand(-4, 4)));
}

// a piece that lands lies down along the ground, on the side it was falling to (its long way: up and down, as it was cut)
function settleTo(P){
  if (P.kind === 'head') return P.o.quaternion.clone();   // (a head stays as it fell)
  const up = _s.copy(UP).applyQuaternion(P.o.quaternion), flat = _w.set(up.x, 0, up.z);
  if (flat.lengthSq() < 1e-4) flat.set(P.v.x || 1, 0, P.v.z); flat.normalize();
  return new THREE.Quaternion().setFromUnitVectors(up, flat).multiply(P.o.quaternion);
}
// how far the lowest of a piece is under its middle, as it is turned now
function lowOf(P){ let y = 0; for (const p of P.pts) y = Math.min(y, _s.copy(p).applyQuaternion(P.o.quaternion).y); return -y; }
const HOLD = 7, SINK = 1.2;   // seconds a piece lies there, then how long it takes to sink away
export function updateSevered(dt){
  updatePlates(dt);   // the torn-off plates (enemies/marks.js)
  for (let i = pieces.length - 1; i >= 0; i--){
    const P = pieces[i], o = P.o;
    P.t += dt; if (SWEEP.v){ o.position.z -= (P.rest ? SWEEP.ground : SWEEP.v) * dt; if (o.position.z < -60) P.t = 99; }
    if (!P.rest){
      P.v.y -= 22 * dt;
      o.position.addScaledVector(P.v, dt);
      if (P.pts){ const w = P.spin.length(); if (w > 1e-3) o.quaternion.premultiply(_qq.setFromAxisAngle(_s.copy(P.spin).divideScalar(w), w * dt)); }
      else { o.rotation.x += P.spin.x * dt; o.rotation.y += P.spin.y * dt; o.rotation.z += P.spin.z * dt; }
      const floor = groundAt(o.position.x, o.position.z, o.position.y + 0.5) + (P.pts ? lowOf(P) : P.floor);
      if (o.position.y <= floor && P.v.y < 0){
        o.position.y = floor;
        if (Math.abs(P.v.y) > 3){ P.v.y *= -0.3; P.v.x *= 0.5; P.v.z *= 0.5; P.spin.multiplyScalar(0.4); if (P.kind === 'rifle') burst(o.position, 0x9a9a9a, 2, 2, 1.5, 0.4); }   // one bounce
        else {
          P.rest = true;
          if (P.kind === 'rifle'){ o.rotation.x = 0; o.rotation.z = Math.PI / 2 * Math.sign(o.rotation.z || 1); }   // on its side
          else if (P.pts){ P.lie = settleTo(P); P.on = floor - lowOf(P); }
          else if (P.kind !== 'head'){ o.rotation.x = Math.PI / 2 * Math.sign(o.rotation.x || 1); o.rotation.z = 0; }   // lies flat
        }
      }
    }
    if (P.lie){   // it rolls over onto its side, whatever of it is lowest on the ground
      o.quaternion.slerp(P.lie, 1 - Math.exp(-14 * dt)); o.position.y = P.on + lowOf(P);
      if (o.quaternion.angleTo(P.lie) < 0.01) P.lie = null;
    }
    if (P.t > HOLD) o.position.y -= dt * 0.5 / SINK;
    if (P.t > HOLD + SINK){ dropPiece(P); pieces.splice(i, 1); }
  }
  for (let i = sliced.length - 1; i >= 0; i--) if (!sliced[i].g.parent || !sliced[i].undo.length){ mend(sliced[i].undo); sliced.splice(i, 1); }
  // the wounds: hot, then cooling to char, smoking (a droid's sparking) as they go
  for (let i = burns.length - 1; i >= 0; i--){
    const B = burns[i];
    B.t += dt;
    const k = Math.min(1, B.t / CUTS.cool);
    B.hot.color.setScalar(CUTS.heat * (1 - k) ** 1.6); if (B.droid) B.hot.color.b *= 1.2;
    if (B.t < CUTS.smoke && B.cap.parent && (B.puff -= dt) <= 0){
      B.puff = B.droid ? rand(0.05, 0.14) : rand(0.09, 0.16);
      _w.copy(B.at).applyMatrix4(B.cap.matrixWorld);
      if (B.droid){ if (Math.random() < 0.6) sparks(_w, Math.random() < 0.5 ? 0xbfe4ff : 0xffd080, 2, 4, { cone: 1.6, life: 0.22, size: 0.28 }); }
      else burst(_w, Math.random() < 0.3 ? 0xff8a3a : 0x5a5652, 1, 0.4, 1.6, rand(0.35, 0.6));
    }
    if (B.t > CUTS.cool || !B.cap.parent){ B.hot.visible = false; B.hot.dispose(); burns.splice(i, 1); }
  }
}
function dropPiece(P){
  P.o.traverse(m => { if (m.isSkinnedMesh) m.skeleton.dispose(); if (m.userData.woundOf || m.userData.own) m.geometry.dispose(); else if (m.userData.sliced) letGo(m.geometry); });
  if (P.o.parent) P.o.parent.remove(P.o);
}
/* a new arena: clear them all */
/* a Force shove takes the pieces and dropped blasters lying in its way too: way(x, z) → [dx, dz, speed] or null */
export function shovePieces(way){
  for (const P of pieces){
    if (P.t > HOLD) continue;
    const w = way(P.o.position.x, P.o.position.z);
    if (!w) continue;
    P.v.set(w[0] * w[2], rand(2.5, 4.5), w[1] * w[2]); P.spin.set(rand(-7, 7), rand(-7, 7), rand(-7, 7)); P.rest = false; P.lie = null; P.o.position.y += 0.05;
  }
}
export function clearSevered(){
  for (const P of pieces) dropPiece(P); pieces.length = 0;
  for (const B of burns) B.hot.dispose(); burns.length = 0;
  for (const S of sliced) mend(S.undo); sliced.length = 0;
  clearPlates();
}
