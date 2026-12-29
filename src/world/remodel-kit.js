// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE REMODELLERS' TOOLS (world/remodel.js): hang a piece on a finished layout, swap a mesh's shape for a better one in the
   same place, work in a wall's own frame. Everything put up here is a picture: no solids, nothing the camera stops at. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared } from '../state.js';
import { butte, roundBlock } from './shapes.js';

const PLAIN = { dressed: true, noEdge: true, noDetail: true };

export function remodelKit(group, pal){
  const mats = new Map(), dim = shared.wingDim ?? 1;   // (a hub's wing still waiting for its lights: growth-kit.js)
  const make = (id, f) => { if (!mats.has(id)) mats.set(id, f()); return mats.get(id); };
  const K = {
    host: null,   // the wall the pieces being added hang on (they fade with it when it stands before the lens)
    M: (c, side) => make(c + '|' + (side || 0), () => new THREE.MeshStandardMaterial({ color: c, side: side || THREE.FrontSide })),
    G: c => make('g' + c, () => { const m = new THREE.MeshBasicMaterial({ color: c }); if (dim < 1) m.color.multiplyScalar(Math.max(dim * 0.6, 0.06)); return m; }),
    /* add a piece to the group; o: { ry, rx, rz, flat (no ink line or shadow), noOutline (keep shadows without ink), thin (casts no shadow), high (strung overhead), s (scale) } */
    put(geo, mat, x, y, z, o = {}){
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.s) m.scale.set(...o.s);
      m.castShadow = !o.flat && !o.thin; m.receiveShadow = true;
      Object.assign(m.userData, PLAIN, { passThrough: true, noOutline: !!(o.flat || o.noOutline), propOf: K.host, noLens: !!o.high });
      group.add(m); return m;
    },
    // redraw an anchored mesh: a new shape (and material) in the same place
    redraw(m, geo, mat){ if (!m) return; m.geometry.dispose(); m.geometry = geo; if (mat) m.material = mat; Object.assign(m.userData, PLAIN); },
    /* many small pieces drawn as one mesh a material: b = K.sheaf(); b(geo, mat, { flat, high })…; b.done(x, y, z, { ry }) */
    sheaf(){
      const lots = new Map(), plain = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; };
      const b = (geo, mat, o = {}) => { const id = mat.uuid + (o.flat ? 'f' : '') + (o.noOutline ? 'n' : '') + (o.high ? 'h' : '') + (o.thin ? 't' : ''); if (!lots.has(id)) lots.set(id, { mat, o, l: [] }); lots.get(id).l.push(plain(geo)); };
      b.done = (x = 0, y = 0, z = 0, o = {}) => {
        for (const q of lots.values()){
          const g = mergeGeometries(q.l); g.computeBoundingBox(); const { min, max } = g.boundingBox;
          // (scattered right across the map, one box round it all would hold every spot the lens wants: it never turns the camera)
          const wide = !K.host && max.x - min.x > 24 && max.z - min.z > 24;
          K.put(g, q.mat, x, y, z, { ...q.o, ...o, ...(wide ? { high: true } : null) });
        }
        lots.clear();
      };
      b.into = parent => { for (const q of lots.values()){ const m = new THREE.Mesh(mergeGeometries(q.l), q.mat); Object.assign(m.userData, PLAIN, { passThrough: true, noOutline: true }); m.receiveShadow = true; parent.add(m); } lots.clear(); };   // (inside a live piece: a door that vanishes)
      return b;
    },
    drop(list){ for (const m of list || []) if (m && m.parent){ m.parent.remove(m); m.geometry.dispose(); } },
    size: m => m.geometry.parameters,
    // a box's true [width, height, depth]: a piece along the room's edge is stretched when the room is spread (world/spread.js)
    span: m => { const p = m.geometry.parameters; return [p.width * m.scale.x, p.height * m.scale.y, p.depth * m.scale.z]; },
    /* the steps of a climbable tower (arenas/kit.js gantry): soft-edged blocks with corner posts, ribs and a painted lip */
    towers(list, body, trim, stripe){
      for (const m of list){ if (m.geometry.type !== 'BoxGeometry') continue; const { width: w, height: h, depth: d } = K.size(m); if (h < 2) continue; const hx = w / 2, hz = d / 2, S = K.sheaf(), F = { flat: true }; K.host = m;
        K.redraw(m, roundBlock(hx, h, hz, { r: 0.18, batter: 0.03, lip: 0.06, seg: 2 }), body);
        for (const a of [-1, 1]) for (const b of [-1, 1]) S(new THREE.BoxGeometry(0.28, h - 0.1, 0.28).translate(a * (hx - 0.1), h / 2 - 0.05, b * (hz - 0.1)), trim, F);
        for (let y = 1.3; y < h - 0.5; y += 1.3) S(new THREE.BoxGeometry(w + 0.04, 0.12, d + 0.04).translate(0, y, 0), trim, F);
        S(new THREE.BoxGeometry(w + 0.08, 0.16, d + 0.08).translate(0, h - 0.24, 0), stripe, F); S.done(m.position.x, 0, m.position.z); }
      K.host = null; },
    /* a wall's own frame: t along it, y up, out from it. (nx, nz) is the way it faces, d how far it stands from (cx, cz) */
    face(cx, cz, nx, nz, d){ const ry = Math.atan2(nx, nz);
      return (geo, mat, t, y, out = 0, o = {}) => K.put(geo, mat, cx + nx * (d + out) + nz * t, y, cz + nz * (d + out) - nx * t, { ...o, ry: ry + (o.ry || 0) }); },
    /* the landmark rocks (world/landmarks.js stone: a stack of rough tiers) redrawn as one wind-cut butte each */
    buttes(mat, seed = 11, slim = 0.75){
      const rocks = group.children.filter(o => o.isMesh && o.geometry.type === 'DodecahedronGeometry' && o.scale.y > 3.5), stacks = [];
      for (const o of rocks){ const s = stacks.find(l => Math.hypot(l[0].position.x - o.position.x, l[0].position.z - o.position.z) < 2); if (s) s.push(o); else stacks.push([o]); }
      stacks.forEach((l, i) => { const f = l[0], x = f.position.x, z = f.position.z, r = Math.max(f.scale.x, f.scale.z), top = Math.max(...l.map(o => o.position.y + o.scale.y * 0.9));
        K.drop(l); K.put(butte(r * 0.94, top, seed + i * 7, { slim, flat: 1, skirt: 0.1, seg: 26 }), mat, x, 0, z); });
    },
    /* STRINGS of pennants and lamps, each from a to b, sagging between them, well over head height */
    strings(lines, { cloth, dark, glow, size: k = 1 }){
      const flags = cloth.map(() => []), line = [], bulbs = [], up = new THREE.Vector3(0, 1, 0);
      lines.forEach(([a, b], j) => {
        const len = a.distanceTo(b), n = Math.round(len / 1.15), sag = len * 0.075, P = u => new THREE.Vector3().lerpVectors(a, b, u).addScaledVector(up, -sag * 4 * u * (1 - u));
        const ry = Math.atan2(-(b.z - a.z), b.x - a.x);
        line.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => P(i / 8))), 16, 0.025, 3).toNonIndexed());
        for (let i = 1; i < n; i++){ const p = P(i / n);
          if (i % 4 === 0){ bulbs.push(new THREE.SphereGeometry(0.12, 6, 5).toNonIndexed().translate(p.x, p.y - 0.14, p.z)); continue; }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.27 * k, 0, 0, 0.27 * k, 0, 0, 0, -0.62 * k, 0.05], 3)); g.computeVertexNormals(); g.rotateY(ry); g.translate(p.x, p.y, p.z); flags[(i + j) % flags.length].push(g); }
      });
      const o = { flat: true, high: true };
      K.put(mergeGeometries(line), dark, 0, 0, 0, o); if (bulbs.length) K.put(mergeGeometries(bulbs), glow, 0, 0, 0, o);
      flags.forEach((l, i) => l.length && K.put(mergeGeometries(l), cloth[i], 0, 0, 0, o));
    },
    /* a pool of lamplight or firelight painted on the floor (world/groundplan.js) */
    pool(x, z, r, color, a = 0.3){ (shared.groundPools = shared.groundPools || []).push({ x, z, r, color, a: a * dim }); },
    /* faint shafts of light under lamps: [x, y, z, foot radius] each, all in one see-through mesh */
    shafts(list, color, opacity = 0.07){
      const cone = ([x, y, z, r]) => { const g = new THREE.CylinderGeometry(r * 0.09, r, y, 18, 3, true), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++){ const k = Math.pow(Math.max(0, p.getY(i) / y + 0.5), 1.6); c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g.translate(x, y / 2, z); };   // (fading out toward the floor)
      const m = new THREE.Mesh(mergeGeometries(list.map(cone)), new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      Object.assign(m.userData, PLAIN, { passThrough: true, noBake: true, noLens: true }); m.castShadow = m.receiveShadow = false; group.add(m);
    },
  };
  return K;
}
