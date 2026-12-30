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

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();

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
  const went = [], side = sorter(o.cuts, plane, went), pieces = [], undo = [], hits = [];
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
  const pts = pieces.flatMap(q => q.pts || []);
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
  if (g.userData.shares) for (const k of Object.keys(g.attributes)) g.deleteAttribute(k);
  g.dispose();
}

// every way out from the middle, some 15 degrees apart
const OUT = Array.from({ length: 90 }, (_, i) => { const y = 1 - (i + 0.5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
/* one mesh's triangles, sorted by the plane: index buffers for the two sides, and the crossed ones cut in two */
function split(m, plane, side, collar, hits){
  const g = m.geometry, A = g.attributes, pos = A.position, n = pos.count, skinned = m.isSkinnedMesh;
  const back = m.material.side === THREE.BackSide;   // (an ink hull: the triangles the plane crosses are left out of it)
  // the plane in the space each joint holds its vertices in: a vertex's distance is then a few products
  const rows = [], mats = [], cls = [];
  const row = M => { const e = M.elements, N = plane.normal; return [N.x * e[0] + N.y * e[1] + N.z * e[2], N.x * e[4] + N.y * e[5] + N.z * e[6], N.x * e[8] + N.y * e[9] + N.z * e[10], N.x * e[12] + N.y * e[13] + N.z * e[14] + plane.constant]; };
  if (skinned){
    const sk = m.skeleton;
    sk.bones.forEach((b, i) => {
      const M = new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).multiply(m.bindMatrix);
      mats.push(M); rows.push(row(M)); cls.push(side(b));
    });
  } else { mats.push(m.matrixWorld); rows.push(row(m.matrixWorld)); }
  const X = pos.array, st = pos.isInterleavedBufferAttribute ? 0 : 3, si = skinned && A.skinIndex, sw = skinned && A.skinWeight;
  const world = (i, out) => {
    _q.fromBufferAttribute(pos, i);
    if (!skinned) return out.copy(_q).applyMatrix4(mats[0]);
    out.set(0, 0, 0);
    for (let j = 0; j < 4; j++){ const w = sw.getComponent(i, j); if (w) out.addScaledVector(_t.copy(_q).applyMatrix4(mats[si.getComponent(i, j)]), w); }
    return out;
  };
  const F = new Float32Array(n).fill(NaN);
  const EPS = 1e-4, UP = 0.004;
  const at = i => {
    let f = F[i];
    if (f === f) return f;
    const x = st ? X[i * 3] : pos.getX(i), y = st ? X[i * 3 + 1] : pos.getY(i), z = st ? X[i * 3 + 2] : pos.getZ(i);
    if (!skinned){ const r = rows[0]; f = r[0] * x + r[1] * y + r[2] * z + r[3]; }
    else {
      let far = 0, near = 0; f = 0;
      for (let j = 0; j < 4; j++){
        const w = sw.getComponent(i, j); if (!w) continue;
        const b = si.getComponent(i, j), r = rows[b], c = cls[b];
        f += w * (r[0] * x + r[1] * y + r[2] * z + r[3]);
        if (c === FAR) far += w; else if (c === NEAR) near += w;
      }
      if (far > 0.5) f = Math.max(f, UP);
      else if (near > 0.5 && !(collar && f > 0 && world(i, _w).distanceToSquared(collar.at) < collar.r * collar.r)) f = Math.min(f, -UP);
    }
    if (Math.abs(f) < EPS) f = f < 0 ? -EPS : EPS;
    return F[i] = f;
  };
  const I = g.index, nt = (I ? I.count : n) / 3 | 0;
  const near = new Uint32Array(nt * 3), far = new Uint32Array(nt * 3);
  let a = 0, b = 0; const cross = [];
  for (let t = 0; t < nt; t++){
    const i0 = I ? I.getX(t * 3) : t * 3, i1 = I ? I.getX(t * 3 + 1) : t * 3 + 1, i2 = I ? I.getX(t * 3 + 2) : t * 3 + 2;
    const s = (at(i0) > 0) + (at(i1) > 0) + (at(i2) > 0);
    if (s === 0){ near[a++] = i0; near[a++] = i1; near[a++] = i2; }
    else if (s === 3){ far[b++] = i0; far[b++] = i1; far[b++] = i2; }
    else if (!back) cross.push(i0, i1, i2);
  }
  if (!b && !cross.length) return { far: null };
  // a handful of its vertices, for its middle and for how it lies on the ground (an ink hull's are its body's again)
  const pts = [];
  if (!back && (b || cross.length)){   // (the ones furthest out each way, picked evenly, a robe's hem was missed and sank into the ground)
    const top = OUT.map(() => -Infinity), who = OUT.map(() => null);
    const see = p => { let mine = null; for (let k = 0; k < OUT.length; k++){ const d = p.dot(OUT[k]); if (d > top[k]){ top[k] = d; who[k] = mine || (mine = p.clone()); } } };
    const met = new Uint8Array(n); for (let i = 0; i < b; i++) if (!met[far[i]]){ met[far[i]] = 1; see(world(far[i], _w)); }
    for (let i = 0; i < cross.length; i++){   // the triangles cut through: their corners on this side, and where the blade parted them
      const v = cross[i], n = cross[i % 3 === 2 ? i - 2 : i + 1], f = at(v), h = at(n); if (f > 0) see(world(v, _w));
      if (f > 0 !== h > 0) see(world(v, _w).lerp(world(n, _u), f / (f - h)));
    }
    pts.push(...new Set(who.filter(Boolean)));
  }
  const part = (arr, c) => {
    const q = new THREE.BufferGeometry();
    for (const key of Object.keys(A)) q.setAttribute(key, A[key]);
    q.setIndex(new THREE.BufferAttribute(n > 65535 ? arr.slice(0, c) : Uint16Array.from(arr.subarray(0, c)), 1));
    q.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null;
    q.userData.shares = true;
    return q;
  };
  const out = { near: part(near, a), far: part(far, b), pts, edgeNear: null, edgeFar: null };
  if (cross.length) edges(A, cross, at, world, out, hits);
  return out;
}

/* the crossed triangles, each made into a corner on one side and a quad on the other */
function edges(A, cross, at, world, out, hits){
  const keys = Object.keys(A), sides = [{}, {}];
  for (const s of sides) for (const k of keys) s[k] = [];
  const val = i => { const v = {}; for (const k of keys){ const c = A[k], a = []; for (let j = 0; j < c.itemSize; j++) a.push(c.getComponent(i, j)); v[k] = a; } return v; };
  const mix = (x, y, t) => {
    const v = {};
    for (const k of keys){ if (k === 'skinIndex' || k === 'skinWeight') continue; v[k] = x[k].map((q, j) => q + (y[k][j] - q) * t); }
    if (x.skinIndex){   // the joints of both ends, the four that hold it most
      const w = new Map();
      for (const [e, s] of [[x, 1 - t], [y, t]]) e.skinIndex.forEach((b, j) => { const q = e.skinWeight[j] * s; if (q > 0) w.set(b, (w.get(b) || 0) + q); });
      const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4); let sum = 0; for (const q of top) sum += q[1];
      while (top.length < 4) top.push([0, 0]);
      v.skinIndex = top.map(q => q[0]); v.skinWeight = top.map(q => q[1] / (sum || 1));
    }
    return v;
  };
  const put = (s, ...vs) => { for (const v of vs) for (const k of keys) for (const x of v[k]) sides[s][k].push(x); };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let t = 0; t < cross.length; t += 3){
    let i = [cross[t], cross[t + 1], cross[t + 2]];
    const up = i.map(q => at(q) > 0), odd = up[0] === up[1] ? 2 : up[0] === up[2] ? 1 : 0;   // the corner alone on its side
    i = [i[odd], i[(odd + 1) % 3], i[(odd + 2) % 3]];
    const f = i.map(at), t1 = f[0] / (f[0] - f[1]), t2 = f[0] / (f[0] - f[2]);
    const v = i.map(val), p = mix(v[0], v[1], t1), q = mix(v[0], v[2], t2), s = up[odd] ? 1 : 0;
    put(s, v[0], p, q); put(1 - s, p, v[1], v[2]); put(1 - s, p, v[2], q);
    const w0 = world(i[0], new THREE.Vector3());
    hits.push(a.copy(w0).lerp(world(i[1], _w), t1).clone(), b.copy(w0).lerp(world(i[2], _w), t2).clone());
  }
  const geo = s => {
    const q = new THREE.BufferGeometry();
    for (const k of keys) q.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(s[k], 4) : new THREE.Float32BufferAttribute(s[k], A[k].itemSize));
    return q;
  };
  out.edgeNear = geo(sides[0]); out.edgeFar = geo(sides[1]);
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
  for (let i = 0; i < hits.length; i += 2){
    const ax = _n.subVectors(hits[i], C).dot(U), ay = _n.dot(V), bx = _n.subVectors(hits[i + 1], C).dot(U), by = _n.dot(V);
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
