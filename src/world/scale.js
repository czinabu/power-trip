// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SCALE OF A WORLD: backdrop pieces measured in METRES past the edge (never in half-widths), so a small map still sits in a
   huge place. Three things make the eye believe it, and they only work together:
     ranges     rows of land one behind the other, each farther, far larger and paler than the last (with a long `haze`)
     rulers     things whose size everyone knows (a house, a mast, a tree) at the foot of the rock and up on its rim, tiny
     leviathan  a landmark that is a creature, not a hill: the bones of something that crossed the flats
     pinnacles  built giants for the worlds of steel: stepped towers whose storeys are lit
   Which world has which is in data/scale.js. All of it is to look at: no collision (docs/world-guidelines.md, "Scale"). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { butte, peak, rng, roundBlock, cedar } from './shapes.js';

const PI = Math.PI, one = (R, v) => Array.isArray(v) ? v[0] + R() * (v[1] - v[0]) : v;
const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const flat = g => { const f = g.index ? g.toNonIndexed() : g; if (f.attributes.uv) f.deleteAttribute('uv'); return f; };
// how far the edge of the play space is on a bearing
const edge = (a, [hx, hz]) => 1 / Math.max(Math.abs(Math.cos(a)) / hx, Math.abs(Math.sin(a)) / hz);

/* the small things, foot on y = 0, their front to +z: { role: geometry } */
const THINGS = {
  house(R){ const w = 7 + R() * 5, h = 5 + R() * 4, d = 7 + R() * 3, l = [roundBlock(w / 2, h, d / 2, { r: 0.8, batter: 0.3, seg: 1 }).translate(0, h / 2, 0)], t = R();
    if (t < 0.4) l.push(new THREE.SphereGeometry(w * 0.3, 8, 4, 0, PI * 2, 0, PI / 2).translate(0, h, 0)); else if (t < 0.6) l.push(new THREE.BoxGeometry(2.4, h, 2.4).translate(w * 0.25, h * 1.4, 0));
    return { body: l, lit: [new THREE.BoxGeometry(1.5, 2.6, 0.2).translate(w * 0.15, 1.3, d / 2 + 0.05), new THREE.BoxGeometry(1, 1.3, 0.2).translate(-w * 0.22, h * 0.6, d / 2 - 0.1)] }; },
  hut(R){ const w = 7 + R() * 4; return { body: [new THREE.BoxGeometry(w, 4.4, 6).translate(0, 2.2, 0)], dark: [new THREE.CylinderGeometry(0.01, w * 0.78, 4, 4, 1).rotateY(PI / 4).translate(0, 6.2, 0)], lit: [new THREE.BoxGeometry(1.6, 2.2, 0.2).translate(0, 1.4, 3.05)] }; },
  bunker(R){ const w = 12 + R() * 8; return { body: [new THREE.CylinderGeometry(w * 0.42, w * 0.6, 6, 6).translate(0, 3, 0), new THREE.BoxGeometry(1, 14 + R() * 8, 1).translate(w * 0.2, 10, 0)], lit: [new THREE.BoxGeometry(w * 0.5, 0.8, 0.3).translate(0, 3.6, w * 0.45)] }; },
  mast(R){ const h = 22 + R() * 16; return { dark: [new THREE.CylinderGeometry(0.35, 0.9, h, 5).translate(0, h / 2, 0), new THREE.BoxGeometry(5, 0.6, 0.6).translate(0, h * 0.8, 0), new THREE.BoxGeometry(3.4, 0.6, 0.6).translate(0, h * 0.9, 0)], lit: [new THREE.BoxGeometry(0.9, 0.9, 0.9).translate(0, h, 0)] }; },
  tree(R){ const h = 13 + R() * 10; return { leaf: [cedar(h * 0.24, h * 0.9, 1 + Math.floor(R() * 9), 3).translate(0, h * 0.1, 0)], dark: [new THREE.CylinderGeometry(h * 0.02, h * 0.03, h * 0.3, 5).translate(0, h * 0.12, 0)] }; },
  stone(R){ const h = 9 + R() * 9; return { body: [new THREE.BoxGeometry(h * 0.24, h, h * 0.18).translate(0, h / 2, 0)] }; },   // (a standing stone, a grave marker, a broken column)
};

// rock that always takes the painted beds, whatever its colour (world/surface.js; a world with no painted surfaces leaves it plain)
const rocks = new Map();
const rock = c => { if (!rocks.has(c)){ const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }); m.userData.surf = 'rock'; rocks.set(c, m); } return rocks.get(c); };

/* gather many small geometries into one mesh a colour */
function pour(grp, K, bins, colour){
  for (const [role, l] of Object.entries(bins)) if (l.length){
    const m = role === 'lit' ? colour.night ? K.glowMat(colour.lit) : K.mat(colour.lit) : K.mat(colour[role] ?? colour.body), q = K.put(grp, mergeGeometries(l.map(flat)), m, 0, 0, 0);
    q.userData.noDetail = true; if (role === 'lit') q.userData.noOutline = true;
  }
}

/* the bones themselves, lying along x with the skull at −x: three geometries, and `posts`, what of them stands in the way on the ground
   ([x, z, r, from, to]: the open flats of Orvane have one you can ride through, zones/orvane-sets.js) */
export function bonesOf(o){
  const R = rng(o.seed || 3), len = o.len ?? 300, H = o.h ?? 62, bone = [], old = [], posts = [];
  const curl = t => Math.sin(t * 2.4 - 0.5) * len * 0.09, size = t => Math.pow(Math.sin(PI * Math.min(1, 0.16 + t * 0.84)), 0.8);   // t: 0 the neck … 1 the tail
  const n = 15;
  for (let i = 0; i < n; i++){
    const t = i / (n - 1), x = (t - 0.4) * len, z = curl(t), s = size(t), rh = H * s, rw = H * 0.62 * s;
    if (rh < 6) continue;
    for (const q of [-1, 1]){
      const gone = R() < 0.16 ? 0.35 + R() * 0.3 : 1, pts = [];
      for (let k = 0; k <= 9; k++){ const u = k / 9 * gone; pts.push(new THREE.Vector3(x + (u * u) * H * 0.16, rh * (1.04 * Math.cos(u * PI * 0.5) - 0.04), z + q * rw * Math.pow(Math.sin(u * PI * 0.8), 0.8) * (1 + 0.1 * Math.sin(i)))); }
      const c = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(c, 14, H * 0.034 * (0.6 + s * 0.6), 6), p = tube.attributes.position, v = new THREE.Vector3();
      for (let j = 0; j <= 14; j++){ const m = c.getPointAt(j / 14), thin = 1.25 - Math.pow(j / 14, 2) * 1.05; for (let e = 0; e <= 6; e++){ const id = j * 7 + e; v.fromBufferAttribute(p, id).sub(m).multiplyScalar(thin).add(m); p.setXYZ(id, v.x, v.y, v.z); } }
      (i % 3 ? bone : old).push(tube);
      for (let j = 5; j <= 14; j++){ const m = c.getPointAt(j / 14); if (m.y < 9) posts.push([m.x, m.z, H * 0.034 * (0.6 + s * 0.6) * (1.25 - Math.pow(j / 14, 2) * 1.05), Math.max(0, m.y - 2.2), m.y + 1.6]); }
    }
  }
  for (let i = 0; i < 34; i++){   // the backbone, a fin on every joint
    const t = i / 33, s = size(t), x = (t - 0.4) * len, z = curl(t), y = H * s, r = H * 0.07 * (0.35 + s);
    bone.push(new THREE.CylinderGeometry(r, r * 1.15, len / 33 * 0.72, 7).rotateZ(PI / 2).translate(x, y, z)); old.push(new THREE.ConeGeometry(r * 0.62, r * 3.4, 4).scale(1, 1, 0.4).rotateZ(-0.35).translate(x, y + r * 1.9, z));
  }
  // the skull, jaw in the salt: a long wedge, horns swept back, the hollow of an eye
  const S = H * 0.62, sx = -0.4 * len - S * 1.0, sy = H * size(0) * 0.5, sz = curl(0), skull = new THREE.IcosahedronGeometry(1, 2), sp = skull.attributes.position;
  for (let i = 0; i < sp.count; i++){ const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), f = (1 - x) / 2; sp.setXYZ(i, x * S * 1.35, y * S * (0.62 - f * 0.3) - f * f * S * 0.35, z * S * (0.66 - f * 0.36)); }
  bone.push(skull.translate(sx, sy + S * 0.25, sz));
  for (const q of [-1, 1]){
    for (let k = 0; k < 3; k++) old.push(new THREE.ConeGeometry(S * 0.12, S * (1.3 - k * 0.25), 6).rotateZ(-1.05 - k * 0.12).rotateY(q * (0.3 + k * 0.25)).translate(sx + S * (1.2 - k * 0.2), sy + S * (0.85 - k * 0.32), sz + q * S * (0.35 + k * 0.14)));
    for (let k = 0; k < 7; k++) old.push(new THREE.ConeGeometry(S * 0.05, S * 0.34, 5).rotateX(PI).translate(sx - S * (0.15 + k * 0.15), sy - S * (0.12 + k * 0.045), sz + q * S * (0.42 - k * 0.035)));
  }
  const eye = [-1, 1].map(q => new THREE.SphereGeometry(S * 0.17, 9, 6).scale(1.2, 0.8, 0.5).translate(sx - S * 0.12, sy + S * 0.42, sz + q * S * 0.36));
  for (const [k, r] of [[-1.05, 0.2], [-0.62, 0.34], [-0.1, 0.52], [0.42, 0.5]]) posts.push([sx + S * k, sz, S * r, 0, sy + S * 0.7]);
  return { bone: mergeGeometries(bone.map(flat)), old: mergeGeometries(old.map(flat)), eye: mergeGeometries(eye.map(flat)), posts, H };
}

export const SCALE = {
  /* rows: [{ d: metres past the edge, h, w, n, shape: butte | peak | needle, colors, snow, line, slim, skip: [[az, half-angle]] }] */
  ranges(grp, o, half, R0, K){
    const R = rng(o.seed || 7), lim = K.lim();
    o.rows.forEach((row, j) => {
      const az = row.az || Array.from({ length: row.n }, (_, i) => (i + 0.5 + (R() - 0.5) * 0.7) / row.n * PI * 2 + j * 0.7), cols = row.colors || o.colors;
      az.forEach((a, i) => {
        if ((row.skip || o.skip || []).some(([q, s]) => apart(a, q) < s)) return;
        const h = one(R, row.h), w = one(R, row.w), dist = edge(a, lim) + w * 1.3 + one(R, row.d), x = Math.cos(a) * dist, z = Math.sin(a) * dist, m = rock(cols[i % cols.length]), shape = row.shape || o.shape || 'butte', ry = R() * PI * 2;
        let q; const n0 = grp.children.length;
        if (shape === 'peak'){ const p = peak(w, h, i * 41 + j * 7 + (o.seed || 3), row.line ?? o.line ?? 0.5); q = K.put(grp, p.rock, m, x, -h * 0.02, z, 0, ry); if (o.snow) K.put(grp, p.snow, K.mat(o.snow), x, -h * 0.02, z, 0, ry); }
        else q = K.put(grp, butte(w, h, i * 37 + j * 11 + (o.seed || 5), { slim: one(R, row.slim ?? (shape === 'needle' ? 0.9 : [0, 0.35])), flat: 0.6 + R() * 0.35 }), m, x, -h * 0.01, z, 0, ry);
        K.keepOut(K.since(grp, n0));   // (a wide foot must not reach in over the play space)
        const px = q.position.x, pz = q.position.z; q.userData.land = { x: px, z: pz, w, h, a: Math.atan2(pz, px), dist: Math.hypot(px, pz) };
      });
    });
  },
  /* put THINGS on the land built so far: at its foot on the side you see, and along its rim. foot, rim: how many a hill;
     within: only on hills nearer than this (m from the middle). lit: their doors and windows, glowing when `night` */
  rulers(grp, o, half, R0, K){
    const R = rng(o.seed || 19), bins = { body: [], dark: [], leaf: [], lit: [] }, ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), at = new THREE.Vector3(), M = new THREE.Matrix4();
    const [hx, hz] = K.lim(), pick = l => l[Math.floor(R() * l.length)], set = (kind, x, y, z, k = 1) => {
      const T = THINGS[kind](R); M.makeRotationY(Math.atan2(-x, -z) + (R() - 0.5) * 0.8).scale(at.set(k, k, k)).setPosition(x, y, z);
      for (const r in T) for (const g of T[r]) bins[r].push(g.applyMatrix4(M));
    };
    for (const q of [...grp.children]){
      const L = q.userData.land; if (!L || L.dist > (o.within ?? 900)) continue;
      q.updateMatrixWorld(true);
      const cast = (x, z) => { ray.set(at.set(x, L.h * 1.5, z), down); const hit = ray.intersectObject(q, false)[0]; return hit; };
      const back = L.a + PI, foot = o.foot ?? 5, rim = o.rim ?? 4, lead = R() * 1.2 - 0.6;
      for (let i = 0; i < foot; i++){   // a hamlet at its foot, bunched
        const a = back + lead + (R() - 0.5) * 0.9, r = L.w * (1.42 + R() * 0.3) + R() * 14;
        const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
        if (Math.abs(x) > hx + 16 || Math.abs(z) > hz + 16) set(pick(o.at || ['house']), x, 0, z);   // (never in the play space, nor right behind its edge)
      }
      for (let i = 0, got = 0; i < rim * 6 && got < rim; i++){   // and the first flat ground in from the brow
        const a = back + (R() - 0.5) * 2; let y0 = 0;
        for (let r = L.w * 1.05; r > L.w * 0.3; r -= L.w * 0.04){
          const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r, hit = cast(x, z); if (!hit) continue;
          if (hit.point.y > L.h * 0.38 && Math.abs(hit.point.y - y0) < L.w * 0.035){ set(pick(o.top || o.at || ['house']), x, hit.point.y - 0.6, z); got++; break; }
          y0 = hit.point.y;
        }
      }
    }
    pour(grp, K, bins, { body: o.body, dark: o.dark ?? o.body, leaf: o.leaf ?? o.body, lit: o.lit ?? 0x3a2830, night: o.night });
  },
  /* THE LEVIATHAN: ribs, backbone and a skull sunk in the ground, lying across the bearing `az`, `d` metres out. After the krayt
     skeleton C-3PO walks past on the Dune Sea, at the size of a thing that ate them */
  leviathan(grp, o, half, R0, K){
    const g = new THREE.Group(), B = bonesOf(o), dist = edge(o.az, K.lim()) + (o.d ?? 260);
    K.put(g, B.bone, K.mat(o.color ?? 0xeadfca), 0, 0, 0); K.put(g, B.old, K.mat(o.color2 ?? 0xcbb79c), 0, 0, 0); K.put(g, B.eye, K.mat(o.dark ?? 0x4a3038), 0, 0, 0);
    g.traverse(q => { q.userData.noDetail = true; });
    g.position.set(Math.cos(o.az) * dist, -B.H * 0.04, Math.sin(o.az) * dist); g.rotation.y = -o.az - PI / 2 + (o.turn || 0); grp.add(g); g.updateMatrixWorld(true);
  },
  /* rows like `ranges`, of stepped towers: bands of lit storeys, a beacon on the crown */
  pinnacles(grp, o, half, R0, K){
    const R = rng(o.seed || 11), lim = K.lim(), body = o.colors.map(() => []), lit = [], red = [];
    o.rows.forEach((row, j) => { for (let i = 0; i < row.n; i++){
      const a = (i + 0.5 + (R() - 0.5) * 0.8) / row.n * PI * 2 + j * 0.5; if ((row.skip || o.skip || []).some(([q, s]) => apart(a, q) < s)) continue;
      const h = one(R, row.h), w = one(R, row.w), dist = edge(a, lim) + w + one(R, row.d), sides = o.sides ? o.sides[Math.floor(R() * o.sides.length)] : 4, x = Math.cos(a) * dist, z = Math.sin(a) * dist, ry = -a + PI / 4 + (R() - 0.5) * 0.3;
      let y = 0, r = w * 0.7; const steps = 2 + Math.floor(R() * 3), add = (l, g) => l.push(g.rotateY(ry).translate(x, 0, z));
      for (let k = 0; k < steps; k++){
        const sh = h * (k ? 0.6 / (steps - 1 || 1) : 0.4) * (0.85 + R() * 0.3), b = body[(i + k) % body.length];
        add(b, new THREE.CylinderGeometry(r * 0.94, r, sh, sides).translate(0, y + sh / 2, 0));
        if (o.lit) for (let q = 0; q < sh / (o.band ?? 26); q++) if (R() < 0.6){ const by = y + (q + 0.5) * (o.band ?? 26), rr = r * (1 - 0.06 * (by - y) / sh); add(lit, new THREE.CylinderGeometry(rr * 1.004, rr * 1.004, 1.6, sides, 1, true, R() * PI, PI * (0.4 + R()))); lit[lit.length - 1].translate(0, by, 0); }
        y += sh; r *= 0.6 + R() * 0.22;
      }
      add(body[0], new THREE.CylinderGeometry(w * 0.02, w * 0.05, h * 0.18, 5).translate(0, y + h * 0.09, 0));
      if (o.beacon) add(red, new THREE.BoxGeometry(w * 0.07, w * 0.07, w * 0.07).translate(0, y + h * 0.18, 0));
    } });
    body.forEach((l, i) => { if (l.length) K.put(grp, mergeGeometries(l.map(flat)), K.mat(o.colors[i]), 0, 0, 0).userData.noDetail = true; });
    for (const [l, c] of [[lit, o.lit], [red, o.beacon]]) if (l.length) Object.assign(K.put(grp, mergeGeometries(l.map(flat)), K.glowMat(c), 0, 0, 0).userData, { noDetail: true, noOutline: true });
  },
};
