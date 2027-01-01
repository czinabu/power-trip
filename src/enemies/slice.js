// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SLICE: a body cut in two along a real plane, wherever the blade went through it (enemies/scars.js says where).
//
// What is drawn of a unit is a few meshes that follow its joints. A cut belongs to ONE joint R (an upper arm, a shin, the chest):
//   · what follows R is split by the plane, triangle by triangle
//   · what hangs from the joint below it goes with the piece, and so does whatever else R carries on that side (the head
//     and the arms, for the chest); everything else stays
// No vertex is copied: each side draws the unit's own buffers through an index of its own triangles, and only the few triangles the
// plane crosses are made new, in a small mesh beside it. The face of the cut is closed with a cap in the shape of the
// limb there, its rim molten (the materials are the caller's).
// The body goes on moving on what is left; the piece is held as it stood at the cut and moves as one thing.
// Looks only. Generic: it knows meshes and joints, not enemies.

import * as THREE from 'three';

const HIDDEN = 1 << 31;   // (player/model/merge.js HIDDEN_LAYER: in the tree, never drawn)
const drawn = o => o.visible && (o.layers.mask & ~HIDDEN) !== 0;
const NEAR = 0, SPLIT = 1, FAR = 2;
const BINS = 28;          // how finely the cap follows the limb's outline

const _p = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4();

/* which side each joint and part falls on. cuts: [{ R, split: Set (R, and joints under it that are cut through with it), next: Set
   (always goes with the piece), whole: Set (joints that go whole, to the side they stand on) }], one per skeleton the unit
   is drawn on */
function sorter(cuts, plane, went){
  const memo = new Map();
  const side = o => {
    if (!o) return NEAR;
    if (memo.has(o)) return memo.get(o);
    let s;
    const C = cuts.find(c => c.split.has(o));
    if (C) s = SPLIT;
    else {
      const up = side(o.parent);
      s = up;
      if (up === SPLIT){
        const D = cuts.find(c => c.next.has(o) || c.whole.has(o));
        if (D) s = D.next.has(o) || plane.distanceToPoint(_p.setFromMatrixPosition(o.matrixWorld)) > 0 ? FAR : NEAR;
        if (D && s === FAR) went.push(o);
      }
    }
    memo.set(o, s);
    return s;
  };
  side.set = (o, s) => memo.set(o, s);
  return side;
}

/* cut everything drawn under `root` along `plane` (world; its normal toward the piece).
   o.cuts: see sorter · o.collar: { at, r }: skin of the joint above R this close to `at` is cut too (the neck under a
   head) · o.outline: { c, r }: the cap's centre on the plane (world), and the furthest it may reach
   o.loose: [[cloth mesh, the joint it hangs from]]
   Returns null when nothing lies beyond it, else { piece (a Group in the world, about its own middle), cap, ring(side): geometries in the
   world's frame, went: the joints that left, pts: points on it, about its middle, undo: [what puts the body back] } */
export function slice(root, plane, o){
  const went = [], side = sorter(o.cuts, plane, went), pieces = [], undo = [], hits = [];   // (hits: where the blade parted a triangle's sides, two spots each, x y z after one another)
  seen = 0;
  const P0 = new THREE.Matrix4(), mid = new THREE.Vector3();
  const skels = new Map();
  const list = [];
  root.traverseVisible(m => { if (m.isMesh && !m.isInstancedMesh && drawn(m) && !Array.isArray(m.material) && m.geometry.attributes.position) list.push(m); });
  for (const [m, on] of o.loose || []){ const s = side(on); side.set(m, s === SPLIT ? (plane.distanceToPoint(_p.setFromMatrixPosition(on.matrixWorld)) > 0 ? FAR : NEAR) : s); }
  for (const m of list){
    if (m.userData.woundOf){   // (an earlier cut's cap: it goes with what it is on)
      const s = side(m.parent);
      if (s === FAR || s === SPLIT && plane.distanceToPoint(m.getWorldPosition(_p)) > 0) pieces.push({ m, all: true });
      continue;
    }
    if (!m.isSkinnedMesh){
      const s = side(m);
      if (s === NEAR) continue;
      if (s === FAR){ pieces.push({ m, all: true }); continue; }
    } else if (!m.skeleton.bones.some(b => side(b) !== NEAR)) continue;
    const r = split(m, plane, side, o.collar, hits);
    if (r.far) pieces.push({ m, ...r });
  }
  if (!pieces.length) return null;
  // the piece turns about the middle of what it is made of
  for (let i = 0; i < hits.length; i += 3) see(hits[i], hits[i + 1], hits[i + 2]);
  const pts = furthest();
  if (!pts.length) for (const { m } of pieces) pts.push(m.getWorldPosition(new THREE.Vector3()));
  new THREE.Box3().setFromPoints(pts).getCenter(mid);
  const piece = new THREE.Group(); piece.position.copy(mid); piece.updateMatrixWorld(true);
  P0.copy(piece.matrixWorld).invert();
  const add = (src, geo) => {
    let c;
    if (src.isSkinnedMesh){
      // held as it stood: the joints' places at the cut never change, and the piece's own place is laid over them
      let sk = skels.get(src.skeleton);
      if (!sk) skels.set(src.skeleton, sk = new THREE.Skeleton(src.skeleton.bones.map(b => ({ matrixWorld: b.matrixWorld.clone() })), src.skeleton.boneInverses));
      c = new THREE.SkinnedMesh(geo, src.material);
      c.skeleton = sk; c.bindMatrix.copy(src.bindMatrix); c.bindMatrixInverse.copy(P0);
      // (the players' new body on a foe is its own mirror image, newman/man.js: the piece has to be one too, or it shows its insides)
      if (src.matrixWorld.determinant() < 0){ c.scale.x = -1; c.bindMatrixInverse.premultiply(_m.makeScale(-1, 1, 1)); }
      c.updateMatrixWorld = THREE.Mesh.prototype.updateMatrixWorld;   // (a skinned mesh's own would write over bindMatrixInverse)
    } else {
      c = new THREE.Mesh(geo, src.material);
      c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(P0, src.matrixWorld);
    }
    c.castShadow = src.userData.cs ?? src.castShadow; c.renderOrder = src.renderOrder; c.layers.mask = src.layers.mask;
    c.frustumCulled = false;
    piece.add(c);
    return c;
  };
  for (const { m, all, far, near, edgeFar, edgeNear } of pieces){
    if (all){
      const was = m.layers.mask, vis = m.visible;
      const live = m.geometry.attributes.position.usage === THREE.DynamicDrawUsage;   // (cloth and loose hair: as it hung at that moment)
      const c = add(m, live ? m.geometry.clone() : m.geometry); if (live) c.userData.own = true; if (m.userData.woundOf) c.userData.woundOf = m.userData.woundOf;
      m.layers.mask = 0; m.visible = false; undo.push(() => { m.layers.mask = was; m.visible = vis; });
      continue;
    }
    add(m, far).userData.sliced = true;
    if (edgeFar) add(m, edgeFar).userData.sliced = true;
    const was = m.geometry;
    m.geometry = near;
    let e = null;
    if (edgeNear){
      if (m.isSkinnedMesh){ e = new THREE.SkinnedMesh(edgeNear, m.material); e.bind(m.skeleton, m.bindMatrix); } else e = new THREE.Mesh(edgeNear, m.material);
      e.castShadow = m.castShadow; e.frustumCulled = false; e.layers.mask = m.layers.mask;
      m.add(e);
    }
    undo.push(() => { m.geometry = was; if (e){ e.removeFromParent(); letGo(edgeNear); } letGo(near); });
  }
  // (every joint below the cut is asked for once, so all that went is known)
  root.traverse(x => { if (!x.isMesh) side(x); });
  const C = caps(hits, plane, o.outline), rim = C.cap && C.cap.attributes.position;
  if (rim) for (let i = rim.count - BINS; i < rim.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(rim, i));   // (the wound's own face can be wider than the limb: it lies on the ground too)
  return { piece, undo, went, pts: pts.map(p => p.sub(mid)), ...C };
}
// free what a sliced geometry has of its own. The unit's buffers it shares are unhooked first, or they would be deleted for everybody
export function letGo(g){
  if (g.userData.shares) for (const k of Object.keys(g.attributes)) if (!(g.userData.own || []).includes(k)) g.deleteAttribute(k);
  g.dispose();
}

/* ---------- which spots of a piece stand furthest out: for its middle, and for how it lies on the ground ----------
   Every spot met is written down (x y z, in the world), in one list that is kept from cut to cut */
let spots = new Float32Array(3 * 8192), seen = 0;
function see(x, y, z){
  const k = seen++ * 3;
  if (k + 3 > spots.length){ const was = spots; spots = new Float32Array(was.length * 2); spots.set(was); }
  spots[k] = x; spots[k + 1] = y; spots[k + 2] = z;
}
// every way out from the middle, some 15 degrees apart
const WAYS = 90, OUT = new Float32Array(WAYS * 3);
for (let i = 0; i < WAYS; i++){ const y = 1 - (i + 0.5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996; OUT[i * 3] = Math.cos(a) * r; OUT[i * 3 + 1] = y; OUT[i * 3 + 2] = Math.sin(a) * r; }
const SQ = 7, PATCH = 6 * SQ * SQ, far2 = new Float32Array(PATCH), whose = new Int32Array(PATCH);   // (the world round the middle in small patches: six faces of a box, SQ squares a side)
/* the ones furthest along each way out. (Picked evenly, a robe's hem was missed and sank into the ground.) The furthest from the middle
   in each patch comes first: there are thousands of spots, and only what is left of them is held against every way */
function furthest(){
  if (!seen) return [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < seen * 3; i += 3){
    const x = spots[i], y = spots[i + 1], z = spots[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, half = SQ / 2;
  far2.fill(-1);
  for (let i = 0; i < seen * 3; i += 3){
    const x = spots[i] - cx, y = spots[i + 1] - cy, z = spots[i + 2] - cz, ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), d = x * x + y * y + z * z;
    let f, u, v, m;
    if (ax >= ay && ax >= az){ f = x > 0 ? 0 : 1; m = ax; u = y; v = z; } else if (ay >= az){ f = y > 0 ? 2 : 3; m = ay; u = x; v = z; } else { f = z > 0 ? 4 : 5; m = az; u = x; v = y; }
    m = half / (m || 1);
    const k = (f * SQ + Math.min(SQ - 1, u * m + half | 0)) * SQ + Math.min(SQ - 1, v * m + half | 0);
    if (d > far2[k]){ far2[k] = d; whose[k] = i; }
  }
  const pick = new Set();
  for (let w = 0; w < WAYS * 3; w += 3){
    let top = -Infinity, who = 0;
    for (let k = 0; k < PATCH; k++) if (far2[k] >= 0){ const i = whose[k], d = spots[i] * OUT[w] + spots[i + 1] * OUT[w + 1] + spots[i + 2] * OUT[w + 2]; if (d > top){ top = d; who = i; } }
    pick.add(who);
  }
  return [...pick].map(i => new THREE.Vector3(spots[i], spots[i + 1], spots[i + 2]));
}

/* an attribute's numbers as they lie in memory, for a loop over ten thousand of them: [numbers, how far apart, the first, what one is worth] */
const WORTH = { Uint8Array: 1 / 255, Uint16Array: 1 / 65535 };
const lie = a => { const d = a.isInterleavedBufferAttribute ? a.data : a, l = d.array; return [l, d.stride || a.itemSize, a.offset || 0, a.normalized ? WORTH[l.constructor.name] || 1 : 1]; };
const MANY = 3000;   // spots of one mesh looked at, at the most: its vertices stand far closer together than anyone could see
/* one mesh's triangles, sorted by the plane: index buffers for the two sides, and the crossed ones cut in two */
function split(m, plane, side, collar, hits){
  const g = m.geometry, A = g.attributes, n = A.position.count, skinned = m.isSkinnedMesh;
  const back = m.material.side === THREE.BackSide;   // (an ink hull: the triangles the plane crosses are left out of it)
  // each joint's own way into the world (M: 12 numbers), and the plane in the space it holds its vertices in (R: 4): a vertex's distance is then a few products
  const bones = skinned ? m.skeleton.bones : [m], M = new Float64Array(bones.length * 12), R = new Float64Array(bones.length * 4), cls = new Uint8Array(bones.length), N = plane.normal;
  for (let i = 0; i < bones.length; i++){
    _m.copy(bones[i].matrixWorld); if (skinned) _m.multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix);
    const e = _m.elements;
    for (let c = 0; c < 4; c++){ const x = e[c * 4], y = e[c * 4 + 1], z = e[c * 4 + 2], k = i * 12 + c * 3; M[k] = x; M[k + 1] = y; M[k + 2] = z; R[i * 4 + c] = N.x * x + N.y * y + N.z * z; }
    R[i * 4 + 3] += plane.constant;
    cls[i] = skinned ? side(bones[i]) : SPLIT;
  }
  const [X, xs, x0] = lie(A.position), [J, js, j0] = skinned ? lie(A.skinIndex) : [null, 0, 0], [W, ws, w0, wu] = skinned ? lie(A.skinWeight) : [null, 0, 0, 1], held = skinned ? 4 : 1;
  const world = (i, out) => {
    const p = i * xs + x0, x = X[p], y = X[p + 1], z = X[p + 2]; let a = 0, b = 0, c = 0;
    for (let j = 0; j < held; j++){
      const w = skinned ? W[i * ws + w0 + j] * wu : 1; if (!w) continue;
      const k = skinned ? J[i * js + j0 + j] * 12 : 0;
      a += w * (M[k] * x + M[k + 3] * y + M[k + 6] * z + M[k + 9]); b += w * (M[k + 1] * x + M[k + 4] * y + M[k + 7] * z + M[k + 10]); c += w * (M[k + 2] * x + M[k + 5] * y + M[k + 8] * z + M[k + 11]);
    }
    return out.set(a, b, c);
  };
  const EPS = 1e-4, UP = 0.004;
  // how far past the plane a vertex stands (under 0: on the body's side). What a joint that goes holds goes, what one that stays holds stays
  const past = i => {
    const p = i * xs + x0, x = X[p], y = X[p + 1], z = X[p + 2]; let f = 0, far = 0, near = 0;
    for (let j = 0; j < held; j++){
      const w = skinned ? W[i * ws + w0 + j] * wu : 1; if (!w) continue;
      const b = skinned ? J[i * js + j0 + j] : 0, r = b * 4, c = cls[b];
      f += w * (R[r] * x + R[r + 1] * y + R[r + 2] * z + R[r + 3]);
      if (c === FAR) far += w; else if (c === NEAR) near += w;
    }
    if (far > 0.5) f = Math.max(f, UP);
    else if (near > 0.5 && !(collar && f > 0 && world(i, _w).distanceToSquared(collar.at) < collar.r * collar.r)) f = Math.min(f, -UP);
    return Math.abs(f) < EPS ? (f < 0 ? -EPS : EPS) : f;
  };
  // the side each vertex is on (1: past the plane). Most hang from joints that all stay, or all go, and need no sum
  const S = new Uint8Array(n); let gone = 0;
  for (let i = 0; i < n; i++){
    if (skinned){
      let c = 0; for (let j = 0, w = i * ws + w0, k = i * js + j0; j < 4; j++) if (W[w + j]) c |= 1 << cls[J[k + j]];
      if (c === 1 << NEAR && !collar) continue;
      if (c === 1 << FAR){ S[i] = 1; gone++; continue; }
    }
    if (past(i) > 0){ S[i] = 1; gone++; }
  }
  if (!gone) return { far: null };
  const I = g.index && g.index.array, end = Math.min(I ? I.length : n, g.drawRange.count) / 3 | 0;
  let a = 0, b = 0, c = 0;
  for (let t = 0, k = 0; t < end; t++, k += 3){ const s = I ? S[I[k]] + S[I[k + 1]] + S[I[k + 2]] : S[k] + S[k + 1] + S[k + 2]; if (s === 0) a += 3; else if (s === 3) b += 3; else c += 3; }
  if (back) c = 0;
  if (!b && !c) return { far: null };
  const Index = n > 65535 ? Uint32Array : Uint16Array, near = new Index(a), far = new Index(b), cross = new Uint32Array(c);
  a = b = c = 0;
  for (let t = 0, k = 0; t < end; t++, k += 3){
    const i0 = I ? I[k] : k, i1 = I ? I[k + 1] : k + 1, i2 = I ? I[k + 2] : k + 2, s = S[i0] + S[i1] + S[i2];
    if (s === 0){ near[a++] = i0; near[a++] = i1; near[a++] = i2; }
    else if (s === 3){ far[b++] = i0; far[b++] = i1; far[b++] = i2; }
    else if (!back){ cross[c++] = i0; cross[c++] = i1; cross[c++] = i2; }
  }
  if (!back){ const skip = Math.ceil(gone / MANY); for (let i = 0, k = 0; i < n; i++) if (S[i] && k++ % skip === 0){ world(i, _w); see(_w.x, _w.y, _w.z); } }   // (an ink hull's are its body's again)
  const live = A.position.usage === THREE.DynamicDrawUsage;
  // (gone: the piece that goes. Cloth that moves on is held there as it hung: those numbers are the piece's own)
  const part = (arr, gone) => {
    const q = new THREE.BufferGeometry(), held = new Map();
    for (const key of Object.keys(A)){
      let a = A[key];
      if (gone && live && (a.isInterleavedBufferAttribute || a.usage === THREE.DynamicDrawUsage)){
        (q.userData.own ||= []).push(key);
        if (!a.isInterleavedBufferAttribute) a = new THREE.BufferAttribute(a.array.slice(), a.itemSize, a.normalized);
        else { let d = held.get(a.data); if (!d) held.set(a.data, d = new THREE.InterleavedBuffer(a.data.array.slice(), a.data.stride)); a = new THREE.InterleavedBufferAttribute(d, a.itemSize, a.offset, a.normalized); }
      }
      q.setAttribute(key, a);
    }
    q.setIndex(new THREE.BufferAttribute(arr, 1));
    q.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null;
    q.userData.shares = true;
    return q;
  };
  const out = { near: part(near), far: part(far, true), edgeNear: null, edgeFar: null };
  if (cross.length) edges(A, cross, S, past, world, out, hits);
  return out;
}

/* the crossed triangles, each made into a corner on one side and a quad on the other */
function edges(A, cross, S, past, world, out, hits){
  const keys = Object.keys(A), size = [0, 0], at = [0, 0], from = keys.map(k => lie(A[k])), wide = keys.map(k => A[k].itemSize), J = keys.indexOf('skinIndex'), W = keys.indexOf('skinWeight');
  for (let t = 0; t < cross.length; t += 3){ const s = S[cross[t]] + S[cross[t + 1]] + S[cross[t + 2]] === 1 ? 1 : 0; size[s] += 3; size[1 - s] += 6; }   // (s: the side with the one corner)
  const sides = size.map(n => wide.map((w, q) => q === J ? new Uint16Array(n * w) : new Float32Array(n * w)));
  // one more corner on side s: the body's own vertex i, or the spot a share u of the way from i to j
  const put = (s, i, j, u) => {
    const o = at[s]++, to = sides[s];
    for (let q = 0; q < keys.length; q++){
      if (u && (q === J || q === W)) continue;
      const [d, apart, first, worth] = from[q], T = to[q], w = wide[q], x = i * apart + first, y = j * apart + first;
      for (let k = 0; k < w; k++) T[o * w + k] = u ? (d[x + k] + (d[y + k] - d[x + k]) * u) * worth : d[x + k] * worth;
    }
    if (u && J >= 0) hold(from[J], from[W], i, j, u, to[J], to[W], o * 4);
  };
  for (let t = 0; t < cross.length; t += 3){
    const s0 = S[cross[t]], s1 = S[cross[t + 1]], s2 = S[cross[t + 2]], odd = s0 === s1 ? 2 : s0 === s2 ? 1 : 0, s = s0 + s1 + s2 === 1 ? 1 : 0;   // odd: the corner alone on its side
    const i = cross[t + odd], j = cross[t + (odd + 1) % 3], k = cross[t + (odd + 2) % 3], f = past(i), u = f / (f - past(j)), v = f / (f - past(k));
    put(s, i, i, 0); put(s, i, j, u); put(s, i, k, v);
    put(1 - s, i, j, u); put(1 - s, j, j, 0); put(1 - s, k, k, 0);
    put(1 - s, i, j, u); put(1 - s, k, k, 0); put(1 - s, i, k, v);
    world(i, _u); _v.copy(_u).lerp(world(j, _w), u); hits.push(_v.x, _v.y, _v.z); _v.copy(_u).lerp(world(k, _w), v); hits.push(_v.x, _v.y, _v.z);
  }
  const geo = s => {
    const q = new THREE.BufferGeometry();
    keys.forEach((k, x) => q.setAttribute(k, new THREE.BufferAttribute(sides[s][x], wide[x])));
    return q;
  };
  out.edgeNear = geo(0); out.edgeFar = geo(1);
}
// the joints that hold a spot between two vertices: those of both, the four that hold it most
const _b = new Int32Array(8), _h = new Float32Array(8);
function hold([J, js, j0], [W, ws, w0, wu], i, j, u, toJ, toW, o){
  let n = 0, sum = 0;
  for (let e = 0; e < 2; e++) for (let k = 0, v = e ? j : i, share = (e ? u : 1 - u) * wu; k < 4; k++){
    const w = W[v * ws + w0 + k] * share, b = J[v * js + j0 + k]; if (!(w > 0)) continue;
    let q = 0; while (q < n && _b[q] !== b) q++;
    if (q === n){ _b[n] = b; _h[n++] = 0; }
    _h[q] += w;
  }
  for (let k = 0; k < 4; k++){
    let top = -1; for (let q = 0; q < n; q++) if (_h[q] > 0 && (top < 0 || _h[q] > _h[top])) top = q;
    if (top < 0) break;
    toJ[o + k] = _b[top]; toW[o + k] = _h[top]; sum += _h[top]; _h[top] = 0;
  }
  for (let k = 0; k < 4; k++) toW[o + k] /= sum || 1;
}

/* THE CAP: the cut's outline, found by going round its centre and taking the furthest the plane met the body each way. cap: the
   face, charred in the middle and burning at the rim; ring: the heat in the plates either side of the cut. Both in the world's
   frame, coloured per vertex */
const HOT = [1, 0.62, 0.24], WARM = [0.8, 0.2, 0.03], COLD = [0.1, 0.02, 0.005];
function caps(hits, plane, { c, r }){
  const N = plane.normal, R = new Float32Array(BINS);
  _u.set(Math.abs(N.y) < 0.9 ? 0 : 1, Math.abs(N.y) < 0.9 ? 1 : 0, 0).cross(N).normalize();
  const U = _u.clone(), V = new THREE.Vector3().crossVectors(N, U), C = plane.projectPoint(c, new THREE.Vector3());
  const mark = (x, y) => { const d = Math.hypot(x, y); if (d > r) return; const b = Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 1) * BINS) % BINS; if (d > R[b]) R[b] = d; };
  for (let i = 0; i < hits.length; i += 6){
    const ax = _w.fromArray(hits, i).sub(C).dot(U), ay = _w.dot(V), bx = _w.fromArray(hits, i + 3).sub(C).dot(U), by = _w.dot(V);
    for (let k = 0; k <= 4; k++) mark(ax + (bx - ax) * k / 4, ay + (by - ay) * k / 4);
  }
  const met = R.reduce((s, x) => s + (x > 0), 0);
  if (met < 5) R.fill(r * 0.5);
  else for (let i = 0; i < BINS; i++) if (!R[i]){   // (nothing that way: between its neighbours)
    let a = 1, b = 1; while (!R[(i - a + BINS) % BINS]) a++; while (!R[(i + b) % BINS]) b++;
    R[i] = (R[(i - a + BINS) % BINS] * b + R[(i + b) % BINS] * a) / (a + b);
  }
  const spot = (i, k, up, out) => { const a = (i + 0.5) / BINS * 2 * Math.PI; return out.copy(C).addScaledVector(U, Math.cos(a) * R[i] * k).addScaledVector(V, Math.sin(a) * R[i] * k).addScaledVector(N, up); };
  const make = rings => {
    const P = [], K = [], I = [];
    for (const [k, up, col] of rings) for (let i = 0; i < BINS; i++){ spot(i, k, up, _p); P.push(_p.x, _p.y, _p.z); K.push(...col); }
    for (let q = 0; q + 1 < rings.length; q++) for (let i = 0; i < BINS; i++){ const j = (i + 1) % BINS, a = q * BINS; I.push(a + i, a + j, a + BINS + i, a + j, a + BINS + j, a + BINS + i); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
    return g;
  };
  const band = Math.min(0.045, Math.max(...R) * 0.4);
  return {
    centre: C, radius: Math.max(...R),
    cap: make([[0.001, 0, COLD], [0.6, 0, COLD], [0.86, 0, WARM], [0.99, 0, HOT]]),
    ring: s => make([[1.02, 0, HOT], [1.035, s * band * 0.35, WARM], [1.02, s * band, [0, 0, 0]]]),
  };
}
