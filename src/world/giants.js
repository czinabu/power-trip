// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GIANTS OF A PLACE: what stands so high over it that someone next to it looks small. A walker (parked on the map, or
// marching in the war beyond the walls), a warship in the sky or wrecked in the sand, the great statues. The picture a place
// opens on and a chapter's title shot go looking for one to tip the lens up at (game/first-picture.js giantPicture). In play
// nothing turns your view to them.
//
// Each is kept as points spread evenly over it, taken off its meshes as the map is built (they are merged into the map's own
// after that): enough to say how much of the sky it fills from any spot, and how much of it is in plain sight from there.

import * as THREE from 'three';

// what counts as one, by the name the maps build it under (data/landmarks.js, a world's `backdrop` in data/worlds.js)
export const GIANT_KINDS = new Set(['walker', 'statue', 'colossi', 'destroyer', 'hulk']);
const LOW = 14;       // m: anything shorter is no giant (a sand bank round a wreck, a foot of rubble)
const POINTS = 150;   // over each
const LOOKS = 24;     // how many of them a look for how much of it is in sight goes to
const UPPER = 0.35;   // ...all above this share of its height: what stands round its feet doesn't matter

const LIST = [], M = new THREE.Matrix4(), I = new THREE.Matrix4(), V = [0, 1, 2].map(() => new THREE.Vector3());
export const giants = () => LIST;
export function clearGiants(){ LIST.length = 0; }

/* something tall is up: `objs` are its meshes or groups. rides: the group it moves with, if it moves (a marching walker) */
export function addGiant(kind, objs, rides = null){
  const tris = [], size = []; let all = 0;
  if (rides){ rides.updateMatrixWorld(true); I.copy(rides.matrixWorld).invert(); }
  for (const o of objs){
    o.updateMatrixWorld(true);
    o.traverse(m => {
      const pos = m.isMesh && !m.isInstancedMesh && m.geometry.attributes.position, ix = m.isMesh && m.geometry.index;
      if (!pos) return;
      M.copy(m.matrixWorld); if (rides) M.premultiply(I);
      for (let t = 0, n = ix ? ix.count : pos.count; t + 2 < n; t += 3){
        for (let k = 0; k < 3; k++){ V[k].fromBufferAttribute(pos, ix ? ix.getX(t + k) : t + k).applyMatrix4(M); tris.push(V[k].x, V[k].y, V[k].z); }
        V[1].sub(V[0]); V[2].sub(V[0]); const a = V[1].cross(V[2]).length(); size.push(a); all += a;
      }
    });
  }
  if (!all) return;
  // its outermost points, and the rest so many to the square metre
  const at = [], ends = [];
  for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) for (const s of [1, -1]){ const e = k * 2 + (s > 0 ? 0 : 1); if (!ends[e] || tris[i + k] * s > ends[e][0]) ends[e] = [tris[i + k] * s, i]; }
  for (const [, i] of ends) at.push(tris[i], tris[i + 1], tris[i + 2]);
  for (let t = 0, run = 0, next = 0.5, n = 0; t < size.length; t++) for (run += size[t] / all * POINTS; next < run; next++, n++){
    let u = (n * 0.7549) % 1, v = (n * 0.5698) % 1; if (u + v > 1){ u = 1 - u; v = 1 - v; }
    for (let k = 0; k < 3; k++){ const a = tris[t * 9 + k]; at.push(a + (tris[t * 9 + 3 + k] - a) * u + (tris[t * 9 + 6 + k] - a) * v); }
  }
  const tall = (at[7] - at[10]) * (rides ? rides.scale.y : 1);   // (its highest point less its lowest)
  if (tall >= LOW) LIST.push({ kind, pts: new Float32Array(at), rides, tall });
}

/* its points where they stand now, in the world */
export function giantPoints(g){
  if (!g.rides) return g.pts;
  g.rides.updateMatrixWorld();
  const at = g.at || (g.at = new Float32Array(g.pts.length)), v = V[0];
  for (let i = 0; i < at.length; i += 3){ v.set(g.pts[i], g.pts[i + 1], g.pts[i + 2]).applyMatrix4(g.rides.matrixWorld); at[i] = v.x; at[i + 1] = v.y; at[i + 2] = v.z; }
  return at;
}

/* how points p look from (x, y, z). yaw: the way to the middle of them · half: how far they reach to either side of that · top, foot:
   how far over the level they reach, and from where · near: how far off the nearest is (m). Angles in radians */
export function lookOf(p, x, y, z){
  let sx = 0, sz = 0;
  for (let i = 0; i < p.length; i += 3){ const dx = p[i] - x, dz = p[i + 2] - z, d = Math.hypot(dx, dz) || 1; sx += dx / d; sz += dz / d; }
  const yaw = Math.atan2(sx, sz), v = { yaw, half: 0, top: -Infinity, foot: Infinity, near: Infinity };
  for (let i = 0; i < p.length; i += 3){
    const dx = p[i] - x, dz = p[i + 2] - z, d = Math.max(0.5, Math.hypot(dx, dz)), up = Math.atan2(p[i + 1] - y, d), a = Math.atan2(dx, dz) - yaw;
    v.half = Math.max(v.half, Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))); v.top = Math.max(v.top, up); v.foot = Math.min(v.foot, up); v.near = Math.min(v.near, d);
  }
  return v;
}

/* what is in plain sight of giant g from (x, y, z), past `scenery` (everything solid drawn, as meshes): those points of its upper
   part that are, and what share of the ones looked at. (A look that gets as far as the giant itself has seen it: its near side
   hides its far one) */
export function inSight(g, x, y, z, scenery){
  const p = giantPoints(g), v = lookOf(p, x, y, z), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], up = [], seen = [];
  for (let i = 0; i < p.length; i += 3){
    for (let k = 0; k < 3; k++){ lo[k] = Math.min(lo[k], p[i + k]); hi[k] = Math.max(hi[k], p[i + k]); }
    if (Math.atan2(p[i + 1] - y, Math.max(0.5, Math.hypot(p[i] - x, p[i + 2] - z))) > v.foot + (v.top - v.foot) * UPPER) up.push(i);
  }
  const n = Math.min(LOOKS, up.length), eye = [x, y, z], looks = Array.from({ length: n }, (_, j) => { const i = up[Math.floor(j * up.length / n)]; return [p[i] - x, p[i + 1] - y, p[i + 2] - z]; });
  const tris = between(eye, looks, scenery);
  for (const d of looks){ const k = firstHit(tris, d); if (k > 0.97 || d.every((l, a) => eye[a] + l * k > lo[a] - 1 && eye[a] + l * k < hi[a] + 1)) seen.push(x + d[0], y + d[1], z + d[2]); }
  return { pts: seen, share: n ? seen.length / 3 / n : 0 };
}
// the triangles of the scenery that could stand in the way of those looks: the ones inside a four-sided beam round them all. Once
// through the map for the lot of them (a ray at a time through its merged meshes is a hitch). Nine numbers each from the eye, and the
// side it is drawn on
const _s = new THREE.Sphere(), _m = new THREE.Matrix4();
function between(eye, looks, scenery){
  const out = [], ax = new THREE.Vector3(), d = new THREE.Vector3();
  for (const l of looks) ax.add(d.fromArray(l).normalize());
  ax.normalize(); const right = new THREE.Vector3(-ax.z, 0, ax.x).normalize(), up = right.clone().cross(ax);
  let w = 0, h = 0; for (const l of looks){ const f = Math.max(0.2, d.fromArray(l).normalize().dot(ax)); w = Math.max(w, Math.abs(d.dot(right)) / f + 0.02); h = Math.max(h, Math.abs(d.dot(up)) / f + 0.02); }
  const sides = [ax.clone().multiplyScalar(w).sub(right), ax.clone().multiplyScalar(w).add(right), ax.clone().multiplyScalar(h).sub(up), ax.clone().multiplyScalar(h).add(up)].map(n => n.normalize());
  const P = new Float64Array(16);
  for (const o of scenery){
    const g = o.geometry, pos = g.attributes.position, ix = g.index, from = g.drawRange.start, to = Math.min(ix ? ix.count : pos.count, from + g.drawRange.count), side = [].concat(o.material)[0].side;
    if (!g.boundingSphere) g.computeBoundingSphere();
    for (let k = 0, K = o.isInstancedMesh ? o.count : 1; k < K; k++){
      M.copy(o.matrixWorld); if (o.isInstancedMesh){ o.getMatrixAt(k, _m); M.multiply(_m); }
      M.elements[12] -= eye[0]; M.elements[13] -= eye[1]; M.elements[14] -= eye[2];
      _s.copy(g.boundingSphere).applyMatrix4(M); if (sides.some(n => n.dot(_s.center) < -_s.radius)) continue;
      const e = M.elements, flip = (side === THREE.DoubleSide ? 0 : side === THREE.BackSide ? -1 : 1) * (M.determinant() < 0 ? -1 : 1);
      sides.forEach((n, i) => { for (let c = 0; c < 4; c++) P[i * 4 + c] = n.x * e[c * 4] + n.y * e[c * 4 + 1] + n.z * e[c * 4 + 2]; });   // (the beam as the mesh sees it)
      for (let t = from; t + 2 < to; t += 3){
        const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, c = ix ? ix.getX(t + 2) : t + 2;
        const x0 = pos.getX(a), y0 = pos.getY(a), z0 = pos.getZ(a), x1 = pos.getX(b), y1 = pos.getY(b), z1 = pos.getZ(b), x2 = pos.getX(c), y2 = pos.getY(c), z2 = pos.getZ(c);
        let off = false;
        for (let i = 0; i < 16 && !off; i += 4) off = P[i] * x0 + P[i + 1] * y0 + P[i + 2] * z0 + P[i + 3] < 0 && P[i] * x1 + P[i + 1] * y1 + P[i + 2] * z1 + P[i + 3] < 0 && P[i] * x2 + P[i + 1] * y2 + P[i + 2] * z2 + P[i + 3] < 0;
        if (off) continue;
        V[0].set(x0, y0, z0).applyMatrix4(M); V[1].set(x1, y1, z1).applyMatrix4(M).sub(V[0]); V[2].set(x2, y2, z2).applyMatrix4(M).sub(V[0]);
        out.push(V[0].x, V[0].y, V[0].z, V[1].x, V[1].y, V[1].z, V[2].x, V[2].y, V[2].z, flip);
      }
    }
  }
  return out;
}
// how far along a look the first of them stands, 0..1 (Moller-Trumbore, as in rayClear)
function firstHit(T, [dx, dy, dz]){
  let best = 1;
  for (let i = 0; i < T.length; i += 10){
    const ux = T[i + 3], uy = T[i + 4], uz = T[i + 5], vx = T[i + 6], vy = T[i + 7], vz = T[i + 8], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-9 || det * T[i + 9] < 0) continue;
    const sx = -T[i], sy = -T[i + 1], sz = -T[i + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
    const t = (vx * qx + vy * qy + vz * qz) / det; if (t > 0.0005 && t < best) best = t;
  }
  return best;
}
