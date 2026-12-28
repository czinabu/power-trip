// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE THIN SALT OF ORVANE (data/zone-orvane.js CRUST), as it is seen: a stretch of flats gone dull and cracked, with the red mine under it,
   and the holes in it once the pirates' skiffs have gone through (game/salt-crust.js says when).
     A hole is a real one: the floor is laid again without that piece, and under it are red walls going down, the crust's own slabs hanging
   off the rim, and a skiff at the bottom. Its rim is a low solid, so nobody walks or rides into it. */

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { CRUST } from '../../data/zone-orvane.js';
import { toonUnique } from '../ink.js';
import { rng } from '../shapes.js';
import { makeBike } from '../../speeder/bikes.js';
import { wipeAll } from '../../fx/trails.js';
import { burst } from '../../fx/particles.js';
import { V3 } from '../../utils.js';

const T = { root: null, look: null, holes: new Map(), floor: null, mats: null }, PI = Math.PI, N = 22, DEEP = 13;
const wob = (k, a) => 1 + 0.07 * Math.sin(a * 3 + k * 2.1) + 0.05 * Math.sin(a * 5 + k) + 0.035 * Math.sin(a * 11 + k * 4);
const rim = (k, i, q = 1) => { const [x, z, r] = CRUST.pits[k], a = i / N * PI * 2, d = r * wob(k, a) * q; return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };
const flat = m => { Object.assign(m.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); return m; };
// a flat shape with the holes cut out of it, its corners given as [x, z]
function sheet(points, uv){
  const s = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z))); for (const k of T.holes.keys()) s.holes.push(new THREE.Path(Array.from({ length: N }, (_, i) => { const [x, z] = rim(k, i); return new THREE.Vector2(x, -z); })));
  const g = new THREE.ShapeGeometry(s), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, ...uv(P.getX(i), P.getY(i))); return g;
}
// the look of it: thinner toward the middle, red showing through, and a net of cracks
function crackMap(){
  const S = 512, c = document.createElement('canvas'), x = c.getContext('2d'), R = rng(611); c.width = c.height = S;
  const g = x.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.5); g.addColorStop(0, 'rgba(176,112,98,.34)'); g.addColorStop(0.7, 'rgba(190,132,116,.24)'); g.addColorStop(1, 'rgba(200,150,130,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const at = Array.from({ length: 13 * 13 }, (_, i) => [((i % 13) + 0.5 + (R() - 0.5) * 0.8) / 13 * S, ((i / 13 | 0) + 0.5 + (R() - 0.5) * 0.8) / 13 * S]);
  const line = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(mx - S / 2, my - S / 2) / (S / 2); if (d > 0.95 || R() < 0.12) return; x.strokeStyle = `rgba(120,48,38,${0.62 * (1 - d ** 3)})`; x.lineWidth = 0.8 + R() * 1.6 * (1 - d); x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(mx + (R() - 0.5) * 12, my + (R() - 0.5) * 12, ...b); x.stroke(); };
  at.forEach((p, i) => { if (i % 13 < 12) line(p, at[i + 1]); if (i < 12 * 13) line(p, at[i + 13]); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const edge = () => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * PI * 2; return [CRUST.x + Math.cos(a) * CRUST.a, CRUST.z + Math.sin(a) * CRUST.b]; });
const laid = () => { T.look.geometry.dispose(); T.look.geometry = sheet(edge(), (x, y) => [(x - CRUST.x) / CRUST.a / 2 + 0.5, (y + CRUST.z) / CRUST.b / 2 + 0.5]); };

export function layThinSalt(broken = []){
  dropThinSalt(); T.root = new THREE.Group(); T.root.name = 'thin-salt'; T.home = shared.arenaGroup; T.floor = shared.floorMesh; shared.arenaGroup.add(T.root);
  const m = new THREE.MeshBasicMaterial({ map: crackMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  T.look = flat(new THREE.Mesh(new THREE.BufferGeometry(), m)); T.look.rotation.x = -PI / 2; T.look.position.y = 0.012; T.look.renderOrder = 0.5; T.root.add(T.look); laid();
  for (const k of broken) breakPit(k, true);
}
export function dropThinSalt(){
  for (const H of T.holes.values()){ const i = solids.indexOf(H.solid); if (i >= 0) solids.splice(i, 1); H.wreck.drop(); }
  if (T.root){ T.root.removeFromParent(); T.look.material.map.dispose(); T.look.material.dispose(); T.root.traverse(o => o.geometry && !o.userData.keepGeo && o.geometry.dispose()); }
  T.root = T.look = T.floor = null; T.holes.clear();
}
export const pitsOpen = () => [...T.holes.keys()];
export const holeAt = (x, z, pad = 0) => pitsOpen().find(k => { const [a, b, r] = CRUST.pits[k]; return Math.hypot(x - a, z - b) < r + pad; });

/* one of them goes. old: it went long ago, and is only being shown */
export function breakPit(k, old = false){
  if (!T.root || T.holes.has(k)) return false; const [x, z, r] = CRUST.pits[k], R = rng(70 + k * 13), g = new THREE.Group(), H = { t: old ? 99 : 0, plates: [], g };
  T.holes.set(k, H); T.root.add(g); wipeAll(x, z, r + 1);
  // the floor and the cracked skin of it, without this piece
  const W = shared.arenaHalf, D = shared.arenaHalfZ || W; T.floor.geometry.dispose(); T.floor.geometry = sheet([[-W, -D], [W, -D], [W, D], [-W, D]], (a, b) => [a / W / 2 + 0.5, b / D / 2 + 0.5]); laid();
  // down into the red
  const M = T.mats || (T.mats = { wall: Object.assign(toonUnique(0xffffff), { vertexColors: true, side: THREE.DoubleSide }), salt: Object.assign(toonUnique(0xf0e4da), { side: THREE.DoubleSide }) });
  const P = [], C = [], I = [], c = new THREE.Color(), rings = [[1, 0, 0xf4eae2], [1.01, -0.45, 0xf0dcd0], [0.99, -0.5, 0xb04a36], [1.04, -3, 0xa03c2c], [0.93, -5, 0x8c3226], [0.97, -8.5, 0x6e241e], [0.8, -DEEP, 0x4a1614], [0, -DEEP - 0.6, 0x3a100f]];
  rings.forEach(([q, y, hex], j) => { for (let i = 0; i <= N; i++){ const [a, b] = rim(k, i % N, q * (j > 2 && q ? 1 + 0.05 * Math.sin(i * 2.7 + j * 1.9) : 1)); P.push(a, y + (j > 2 && q ? Math.sin(i * 1.7 + j) * 0.5 : 0), b); c.setHex(hex).multiplyScalar(j > 1 ? 0.88 + 0.24 * (Math.sin(i * 4.1 + j * 2.3) * 0.5 + 0.5) : 1); C.push(c.r, c.g, c.b); if (j < rings.length - 1 && i < N){ const o = j * (N + 1) + i; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } } });
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); w.setIndex(I); w.computeVertexNormals(); const wall = flat(new THREE.Mesh(w, M.wall)); wall.receiveShadow = true; g.add(wall);
  // the crust over it, in slabs: they were lying flat a moment ago
  const nr = 11, slab = (pts, inner) => {
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, mz = pts.reduce((s, p) => s + p[1], 0) / pts.length, s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a - mx, -(b - mz)))), e = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -0.42, 0);
    const m = flat(new THREE.Mesh(e, M.salt)); m.castShadow = true; g.add(m); const a = Math.atan2(mz - z, mx - x), d = Math.hypot(mx - x, mz - z), hang = !inner && R() < 0.7;
    H.plates.push({ m, x: mx, z: mz, a, d, hang, wait: 0.05 + d / r * 0.35 + R() * 0.25, tilt: hang ? 0.45 + R() * 0.7 : 0.5 + R() * 1.2, spin: (R() - 0.5) * 1.6, down: hang ? 0.3 + R() * 1.6 : DEEP - 1 - R() * 2, arm: r * wob(k, a) - d });
  };
  for (let i = 0; i < nr; i++){ const u = i / nr * N, v = (i + 1) / nr * N, m = (u + v) / 2; slab([rim(k, u, 0.99), rim(k, m, 0.99), rim(k, v, 0.99), rim(k, v, 0.5), rim(k, u, 0.5)], false); slab([rim(k, u, 0.5), rim(k, v, 0.5), rim(k, m, 0.02)], true); }
  // what fell through, and a rim nobody rides over
  H.wreck = makeBike('skiff'); H.wreck.step(0, -0.32); H.wreck.g.position.set(x + 1, -DEEP + 1.6, z - 1); H.wreck.g.rotation.set(0.5, k * 2.2 + 0.6, 0.42); H.wreck.g.visible = old; g.add(H.wreck.g);
  H.solid = { x, z, r: r * 0.97, h: 1.1, thin: true, hole: true }; solids.push(H.solid); pose(H);
  if (!old) for (let i = 0; i < 9; i++){ const [a, b] = rim(k, i / 9 * N); burst(V3(a, 0.4, b), i % 2 ? 0xf2e6da : 0xb4604a, 14, 7, 9, 1.8); }
  return true;
}
const _q = new THREE.Quaternion(), _s = new THREE.Quaternion(), _a = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function pose(H){
  for (const p of H.plates){
    const t = Math.max(0, H.t - p.wait), u = Math.min(1, t * t * 0.8), ang = p.tilt * (p.hang ? u : Math.min(1, t * 0.9)), y = p.hang ? p.down * u : Math.min(p.down, t * t * 6), c = Math.cos(p.a), s = Math.sin(p.a);
    // (one that hangs turns about the rim it is still held by; the inner edge goes down)
    _a.set(s, 0, -c); _q.setFromAxisAngle(_a, -ang); const arm = p.hang ? p.arm : 0, out = arm * (1 - Math.cos(ang));
    p.m.position.set(p.x + c * out, -y - Math.sin(ang) * arm - (H.t ? 0.03 : 0), p.z + s * out); p.m.quaternion.copy(_q); if (!p.hang) p.m.quaternion.multiply(_s.setFromAxisAngle(UP, p.spin * Math.min(1, t)));
  }
}
/* once a frame, while any of it is still falling */
export function updateThinSalt(dt){
  if (T.root && T.home !== shared.arenaGroup){ T.holes.clear(); T.root = T.look = T.floor = null; return; }
  for (const H of T.holes.values()) if (H.t < 6){ H.t += dt; pose(H); if (H.t > 1.4) H.wreck.g.visible = true; }
}
