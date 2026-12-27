// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE RELAY'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/relay.js): a finned spire strung with light
   on a storm-lit headland, sandbagged guns, dish masts, and the old ring of runes and standing stones waking under it all. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, lattice, rng } from '../shapes.js';
import { shared } from '../../state.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelRelay(group, at, T){
  if (!T.surf || !at.pylons) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(131);
  const stone = M(pal.stone), stoneD = M(pal.stoneD), metal = M(pal.metal), metalD = M(pal.metalD), stripe = M(pal.stripe), dark = M(pal.recess);
  const glow = G(pal.glow), pale = G(pal.pale), red = G(pal.red), old = G(pal.old);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const boulder = m => { const p = size(m), r = p.radiusBottom; K.host = m; redraw(m, roundBlock(r * 0.86, p.height, r * 0.82, { r: r * 0.45, batter: 0.26, lip: 0.1, seg: 2 }), stone); };

  // ---- TANK TRAPS: braced steel with a hazard lip ----
  for (const m of at.traps){ const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, ax = hx > hz, L = ax ? hx : hz, W = ax ? hz : hx, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.12, batter: 0.03, lip: 0.05, seg: 1 }), metalD);
    for (const s of [-1, 1]){ for (let i = 0; i < 9; i++) S(B(L * 1.88 / 9, 0.18, 0.05, ((i + 0.5) / 9 * 2 - 1) * L * 0.94, h * 0.84, s * (W + 0.01)), i % 2 ? stripe : dark, flat); for (const u of [-0.55, 0.55]) for (const a of [-0.7, 0.7]) S(new THREE.BoxGeometry(0.16, 1.25, 0.08).rotateZ(a).translate(u * L, 0.6, s * (W + 0.01)), metal, flat); }
    S.done(m.position.x, 0, m.position.z, { ry: ax ? 0 : PI / 2 }); }
  at.rocks.forEach(boulder);

  // ---- the GUNS: heaped bags, a shielded twin barrel ----
  for (const l of at.guns){ const [, , , post, barrel, eye] = l, x = post.position.x, z = post.position.z, S = K.sheaf(); drop([barrel, eye]);
    K.host = null;
    redraw(post, turned([[0.6, -0.65], [0.6, -0.5], [0.3, -0.3], [0.28, 0.4], [0.45, 0.65], [0, 0.65]], 10), metalD);
    for (const s of [-1, 1]){ S(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 8).rotateX(PI / 2).translate(s * 0.22, 1.62, -1.2), metal, flat); S(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 8).rotateX(PI / 2).translate(s * 0.22, 1.62, -2.3), metalD, flat); S(new THREE.BoxGeometry(0.75, 0.95, 0.08).rotateY(s * 0.35).translate(s * 0.62, 1.65, -0.35), metalD, flat); S(new THREE.BoxGeometry(0.55, 0.1, 0.1).rotateY(s * 0.35).translate(s * 0.62, 1.95, -0.37), stripe, flat); }
    S(B(0.8, 0.5, 0.9, 0, 1.6, 0.2), metal, flat); S(B(0.3, 0.12, 0.06, 0, 1.78, 0.67), red, flat); S.done(x, 0, z); K.pool(x, z + 0.6, 3.4, pal.red, 0.3); }

  // ---- the SPIRE: four fins, ribs, rings of light, a crown ----
  if (at.spire.length){ const [plinth, shaft, ...rest] = at.spire, p = size(plinth), h = p.height, hx = p.width / 2, hz = p.depth / 2, x = shaft.position.x, z = shaft.position.z, S = K.sheaf(), H = 32; if (shared.signalMast) Object.assign(shared.signalMast, { x, z }); drop(rest); K.host = null;
    redraw(plinth, roundBlock(hx, h, hz, { r: 0.5, batter: 0.06, lip: 0.08, seg: 2 }), stone); K.host = shaft; redraw(shaft, turned([[2.6, -16], [2.6, -14.8], [2.2, -14.2], [1.95, -8], [2.15, -7.7], [2.15, -7], [1.75, -6.6], [1.45, 4], [1.65, 4.3], [1.65, 5], [1.25, 5.4], [0.9, 14], [0, 16]], 14), metal);
    const rad = y => y < 2 ? 2.4 : 2.2 - (y - 2) / 28 * 1.3;
    for (let k = 0; k < 4; k++){ const a = k * PI / 2 + PI / 4, fin = new THREE.Shape(); fin.moveTo(1.7, 0); fin.lineTo(3.7, 0); fin.lineTo(3.5, 1.6); fin.lineTo(2.3, 9); fin.lineTo(1.5, 20); fin.lineTo(1.1, 20); fin.closePath(); S(new THREE.ExtrudeGeometry(fin, { depth: 0.4, bevelEnabled: false }).translate(0, 1.15, -0.2).rotateY(a), metalD); 
      const c = k * PI / 2; for (let y = 4.6; y < 28; y += 1.5) S(B(0.36, 0.8, 0.1, 0, y, rad(y) + 0.03).rotateY(c), y % 3 < 1.5 ? glow : pale, both); }
    for (const y of [8.3, 20.6, 27]) S(new THREE.TorusGeometry(rad(y) + 0.5, 0.13, 6, 26).rotateX(PI / 2).translate(0, y, 0), glow, both); S(new THREE.TorusGeometry(2.6, 0.2, 6, 28).rotateX(PI / 2).translate(0, 30, 0), metalD, high); for (let k = 0; k < 6; k++) S(new THREE.ConeGeometry(0.18, 3.4, 5).translate(0, 31.2, 2.6).rotateY(k * PI / 3), metalD, high); S(new THREE.OctahedronGeometry(0.9, 0).scale(1, 1.7, 1).translate(0, H + 1.8, 0), pale, both);
    S(B(3.1, 3.3, 0.5, 0, 2.75, -2.45), metalD, flat); S(B(2.1, 2.7, 0.1, 0, 2.55, -2.72), glow, flat); S(B(0.08, 2.7, 0.14, 0, 2.55, -2.73), dark, flat); for (const s of [-1, 1]) S(B(0.14, 2.9, 0.16, s * 1.2, 2.6, -2.73), pale, flat); S(B(3.3, 0.24, 0.8, 0, 4.4, -2.6), stripe, flat);
    for (let i = 0; i < 20; i++) S(B(p.width / 20, 0.16, 0.05, -hx + (i + 0.5) * p.width / 20, h - 0.2, -hz - 0.01), i % 2 ? stripe : dark, flat);
    S.done(x, 0, z); K.pool(x, z - hz - 2.2, 7, pal.glow, 0.36); K.host = null; }
  // ---- the OLD RING: runes cut in the ground, standing stones only as low stubs ----
  if (at.ring.length){ const m = at.ring[0], x = m.position.x, z = m.position.z, S = K.sheaf(); drop(at.ring); for (let k = 0; k < 36; k++) if (k % 4) S(new THREE.RingGeometry(10.5, 10.75, 4, 1, k / 36 * PI * 2, PI / 20).rotateX(-PI / 2).translate(0, 0.03, 0), old, flat); S(new THREE.RingGeometry(9.0, 9.1, 64).rotateX(-PI / 2).translate(0, 0.03, 0), old, flat);
    for (let k = 0; k < 9; k++){ const F = g => g.rotateX(-PI / 2).translate(0, 0.032, 9.8).rotateY(k / 9 * PI * 2); S(F(new THREE.RingGeometry(0.3, 0.42, 3 + k % 4)), old, flat); S(F(new THREE.PlaneGeometry(0.1, 1.1)), old, flat); S(F(new THREE.PlaneGeometry(0.7, 0.1).translate(0, (k % 3 - 1) * 0.35, 0)), old, flat); } S.done(x, 0, z); for (let k = 0; k < 6; k++){ const a = k / 6 * PI * 2; K.pool(x + Math.cos(a) * 10, z + Math.sin(a) * 10, 3.6, pal.old, 0.24); } }
  // ---- the UPLINK PYLONS ----
  for (const l of at.pylons){ const [base, mast, dish, scr] = l, p = size(base), h = p.height, hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(), x = base.position.x, z = base.position.z; K.host = base; drop([dish, scr]); redraw(base, roundBlock(hx, h, hz, { r: 0.18, batter: 0.05, lip: 0.06, seg: 1 }), metal); S(B(1.7, 0.95, 0.1, 0, 1.35, -hz), dark, flat); S(B(1.4, 0.62, 0.12, 0, 1.4, -hz - 0.01), glow, flat); for (let i = -2; i <= 2; i++) S(B(0.18, 0.1, 0.13, i * 0.3, 0.75, -hz - 0.01), i % 2 ? red : pale, flat); S(B(p.width + 0.02, 0.12, p.depth + 0.02, 0, 1.85, 0), stripe, flat); S.done(x, 0, z);
    K.host = mast; const L = K.sheaf(); for (const a of [0, PI / 2]) L(lattice(6.6, 0.7, 0.7, 0.06).rotateZ(PI / 2).rotateY(a).translate(0, 5.4, 0), metalD, high); L(turned([[0, 0], [1.0, 0.16], [1.8, 0.62], [1.7, 0.66], [0, 0.2]], 18).rotateX(-0.7).translate(0, 9.0, 0), metal, high); L(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 5).translate(0, 0.9, 0).rotateX(-0.7).translate(0, 9.0, 0), metalD, both); L(new THREE.SphereGeometry(0.2, 8, 6).translate(0, 1.6, 0).rotateX(-0.7).translate(0, 9.0, 0), pale, both); for (const y of [4, 6.6]) L(new THREE.TorusGeometry(0.5, 0.06, 5, 16).rotateX(PI / 2).translate(0, y, 0), glow, both); L.done(x, 0, z); K.host = null; K.pool(x, z - 2.4, 4.2, pal.glow, 0.36); }
  for (const m of at.blocks){ const p = size(m); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.2, batter: 0.08, lip: 0.08, seg: 2 }), stone); const S = K.sheaf(), ax = p.width > p.depth; for (const s of [-1, 1]) for (let k = -1; k <= 1; k++){ const g = new THREE.RingGeometry(0.2, 0.28, 3 + (k + 1)); if (s < 0) g.rotateY(PI); g.translate(k * 1.1, 0.95, s * ((ax ? p.depth : p.width) / 2 + 0.02)); S(ax ? g : g.rotateY(PI / 2), old, flat); } S.done(m.position.x, 0, m.position.z); }
  K.host = null;
  // ---- the headland's EDGE: broken basalt over the sea ----
  { for (const m of at.rim){ const S = K.sheaf(), [w, , d] = K.span(m), ax = w > d, L = ax ? w : d, x = m.position.x, z = m.position.z, s = ax ? Math.sign(z) : Math.sign(x); for (let u = -L / 2; u < L / 2; u += 2.3){ const r = 1.2 + R() * 0.6, h = 0.8 + R() * 2.4 + (Math.floor(u) % 5 === 0 ? 2.6 : 0), o = s * R() * 2; S(new THREE.CylinderGeometry(r * 0.94, r, h, 6).rotateY(R()).translate(x + (ax ? u : o), h / 2 - 0.2, z + (ax ? o : u)), R() < 0.5 ? stone : stoneD); } S.done(); } drop(at.rim); }
  drop(at.patches);
}
