// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CRAFT YARD'S TOOLS: what every ship that flies past is put together from (fighters.js, transports.js, capital.js,
   traffic.js). A craft is a list of plain pieces, each painted in a ROLE (hull, dark, mark, trim, glass, deep…), nose
   along +z, and comes out one of two ways:
     bake(roles)   one mesh in vertex colours, its outline, and its burners, for a ship that moves (index.js craftMesh)
     split()       a geometry per role, for one that's baked into the backdrop in the map's own colours
   Pieces are flat faced and unlit by anything but the toon ramp, so the shading a hull needs to read from far off is
   painted in: undersides in shade, and each plate a touch lighter or darker than the next. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hullGeo } from '../ink.js';

const PI = Math.PI;
const flat = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; };
export const dice = seed => { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0; return (s % 100000) / 100000; }; };

/* ---------- shapes ---------- */
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rod = (r0, r1, len, seg = 10) => new THREE.CylinderGeometry(r1, r0, len, seg).rotateX(PI / 2);   // along z: r0 aft, r1 forward
export const ball = (r, w = 14, h = 9) => new THREE.SphereGeometry(r, w, h);
/* a turned body along z: [[z, r], …] from the tail forward */
export const lathe = (prof, seg = 16, sx = 1, sy = 1) => new THREE.LatheGeometry([...prof].reverse().map(([z, r]) => new THREE.Vector2(Math.max(r, 0.001), -z)), seg).rotateX(-PI / 2).scale(sx, sy, 1);
/* a hull drawn through cross sections, tail first: { z, w, h } half width and half height, y its middle, c how much of the
   corner is cut away (0..1), t the roof's width and b the floor's as a share of w */
export function loft(S){
  const ring = s => { const y = s.y || 0, wt = s.w * (s.t ?? 1), wb = s.w * (s.b ?? 1), m = Math.min(s.w, s.h) * (s.c ?? 0.35), x = s.x || 0;
    return [[wb - Math.min(m, wb), -s.h], [wb, m - s.h], [wt, s.h - m], [wt - Math.min(m, wt), s.h], [Math.min(m, wt) - wt, s.h], [-wt, s.h - m], [-wb, m - s.h], [Math.min(m, wb) - wb, -s.h]].map(([a, b]) => [a + x, b + y, s.z]); };
  const R = S.map(ring), v = [];
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 8; j++){ const a = R[i][j], b = R[i][(j + 1) % 8], c = R[i + 1][(j + 1) % 8], d = R[i + 1][j]; v.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const A = R[0], B = R[R.length - 1];
  for (let j = 1; j < 7; j++){ v.push(...A[0], ...A[j + 1], ...A[j]); v.push(...B[0], ...B[j], ...B[j + 1]); }
  return solid(v);
}
// the cross section of a loft at z, grown by g: for bands and seams that wrap it
export function cut(S, z, g = 0){
  for (let i = 0; i + 1 < S.length; i++){ const a = S[i], b = S[i + 1]; if (z < a.z || z > b.z) continue;
    const k = (z - a.z) / (b.z - a.z || 1), q = (n, d) => (a[n] ?? d) + ((b[n] ?? d) - (a[n] ?? d)) * k;
    return { z, w: q('w', 0) + g, h: q('h', 0) + g, y: q('y', 0), x: q('x', 0), c: q('c', 0.35), t: q('t', 1), b: q('b', 1) }; }
  return { ...S[z < S[0].z ? 0 : S.length - 1], z };
}
export const band = (S, z0, z1, g = 0.05) => loft([cut(S, z0, g), ...S.filter(s => s.z > z0 && s.z < z1).map(s => cut(S, s.z, g)), cut(S, z1, g)]);
/* a flat plate cut to a plan [[x, z], …], t thick, lying at y = 0 */
export function plate(pts, t = 0.3){
  let a = 0; pts.forEach(([x0, z0], i) => { const [x1, z1] = pts[(i + 1) % pts.length]; a += x0 * z1 - x1 * z0; });
  const P = a < 0 ? pts : [...pts].reverse(), sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
  return new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -t / 2, 0);
}
/* the same plate stood on edge: a plan of [[z, y], …], t thick across x (fins, a fighter's wing panels) */
export const fin = (pts, t = 0.3) => plate(pts.map(([z, y]) => [y, z]), t).rotateZ(PI / 2);   // (its x becomes up)
/* a straight bar from a to b, w wide and h deep */
export function bar(a, b, w = 0.2, h = w){
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), up = Math.abs(d.y) > L * 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4().lookAt(B, A, up).setPosition(A.add(B).multiplyScalar(0.5));
  return new THREE.BoxGeometry(w, h, L).applyMatrix4(m);
}
/* a solid from a bare list of triangle corners */
export function solid(v){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }

/* ---------- the yard ---------- */
export function yard(seed = 7){
  const R = dice(seed), parts = [], burns = [];
  const Y = {
    R,
    /* a piece in a role · o: rx, ry, rz, s (scale, a number or [x, y, z]), k (its tone; left out, a small roll of the dice) */
    add(geo, role, x = 0, y = 0, z = 0, o = {}){
      const s = Array.isArray(o.s) ? o.s : [o.s ?? 1, o.s ?? 1, o.s ?? 1];
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(...s));
      parts.push({ geo: flat(geo).applyMatrix4(m), role, k: o.k ?? 0.95 + R() * 0.1, line: o.line !== false }); return Y;
    },
    // fine work that takes no outline of its own (seams, ribs, ports): ink round it would close it up from far off
    fine: (geo, role, x, y, z, o = {}) => Y.add(geo, role, x, y, z, { ...o, line: false }),
    /* a burner: its mouth at (x, y, z), r across, and a flame len behind it */
    burn(x, y, z, r, len = r * 6, sx = 1){ burns.push({ x, y, z, r, len, sx }); return Y; },
    /* a nozzle standing on the tail, with its burner in it */
    bell(x, y, z, r, len = r * 1.2, role = 'dark', flame = r * 6){
      Y.add(new THREE.CylinderGeometry(r * 0.86, r * 1.08, len, 14, 1, true).rotateX(-PI / 2), role, x, y, z - len / 2);
      Y.fine(new THREE.TorusGeometry(r * 1.04, r * 0.1, 4, 14), 'trim', x, y, z - len);
      return Y.burn(x, y, z - len * 0.72, r * 0.8, flame);
    },
    /* one merged mesh in vertex colours, its outline and its burners. roles: { hull: colour, … }, glow: the flame's */
    bake(roles, glow){
      const c = new THREE.Color(), all = parts.map(p => {
        const g = p.geo.clone(), n = g.attributes.normal, a = new Float32Array(n.count * 3); c.set(roles[p.role] ?? roles.hull);
        for (let i = 0; i < n.count; i++){ const ny = n.getY(i), q = p.k * (ny < -0.35 ? 0.7 : ny < 0.1 ? 0.9 : 1); a[i * 3] = c.r * q; a[i * 3 + 1] = c.g * q; a[i * 3 + 2] = c.b * q; }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
      const lines = parts.filter(p => p.line).map(p => p.geo);
      return { geo: mergeGeometries(all, false), ink: hullGeo(mergeGeometries(lines, false)), eng: burns.length ? flames(burns, glow) : null };
    },
    /* a geometry per role, s times the size */
    split(s = 1){
      const by = new Map(); for (const p of parts){ if (!by.has(p.role)) by.set(p.role, []); by.get(p.role).push(p.geo); }
      return new Map([...by].map(([r, l]) => [r, mergeGeometries(l, false).scale(s, s, s)]));
    },
    burns,
  };
  return Y;
}

/* the burners as one mesh: a white-hot mouth in each, and a flame off it that thins away to nothing (vertex alpha) */
export function flames(list, glow = 0x9ad8ff){
  const hot = new THREE.Color(glow).lerp(new THREE.Color(0xffffff), 0.65), col = new THREE.Color(glow), p = [], a = [], put = (x, y, z, c, k) => { p.push(x, y, z); a.push(c.r, c.g, c.b, k); };
  const N = 10;
  for (const b of list) for (let i = 0; i < N; i++){
    const t0 = i / N * PI * 2, t1 = (i + 1) / N * PI * 2, at = (t, r) => [b.x + Math.cos(t) * r * b.sx, b.y + Math.sin(t) * r];
    const [x0, y0] = at(t0, b.r), [x1, y1] = at(t1, b.r), [u0, v0] = at(t0, b.r * 0.5), [u1, v1] = at(t1, b.r * 0.5), zm = b.z - b.len * 0.3;
    put(b.x, b.y, b.z - 0.02, hot, 1); put(x1, y1, b.z, hot, 1); put(x0, y0, b.z, hot, 1);                // the mouth, facing aft
    put(x0, y0, b.z, col, 0.75); put(x1, y1, b.z, col, 0.75); put(u1, v1, zm, col, 0.4); put(x0, y0, b.z, col, 0.75); put(u1, v1, zm, col, 0.4); put(u0, v0, zm, col, 0.4);
    put(u0, v0, zm, col, 0.4); put(u1, v1, zm, col, 0.4); put(b.x, b.y, b.z - b.len, col, 0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 4)); g.computeVertexNormals();
  return g;
}
