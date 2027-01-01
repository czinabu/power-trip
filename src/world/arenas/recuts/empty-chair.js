// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE EMPTY CHAIR (data/empty-chair.js): the amphitheatre of world/arenas/sith.js the morning after. The storm has stopped, there are people on the
   stands with nobody to tell them anything, and nothing is loose on the floor. What is added: the CHAIR, in two halves that can come apart, and what
   is under it, seen through the crack; the CHAINS that Master Vael was held by, cut; and where something came down hard in the middle of the floor.
   Handed over as shared.chair: { set(k): how lit it is, part(k): how far apart it has come (0..1), at } */
import * as THREE from 'three';
import { shared } from '../../../state.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { buildSithArena } from '../sith.js';
import { arenaKit } from '../kit.js';

const LIT = 0x9a3bff;
export function buildEmptyChair(L){
  buildSithArena({ ...L, night: true, watched: true });
  const S = CUT_SPOTS.chair, pal = L.pal || {}, K = arenaKit(), PI = Math.PI, M = (c, r = 0.9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const black = M(0x4a4e66, 0.6, 0.2), edge = M(0x7a80a0, 0.7, 0.15), iron = M(0x4a4e5c, 0.5, 0.6), stoneD = M(pal.stoneD ?? 0x505a6c, 0.95), scorch = new THREE.MeshBasicMaterial({ color: 0x0a0a10, transparent: true, opacity: 0.55, depthWrite: false }), glow = new THREE.MeshBasicMaterial({ color: LIT, toneMapped: false });
  const live = (m) => { m.traverse(o => { o.userData.noBake = o.userData.passThrough = true; if (o.isMesh) o.castShadow = true; }); shared.arenaGroup.add(m); return m; }, pic = (...a) => { const m = K.deco(...a); m.userData.passThrough = true; return m; };

  // ---- the chair: two halves with a crack down the middle that is not straight ----
  const [cx, cz] = S.seat, crack = [[0.05, 0], [-0.09, 0.7], [0.12, 1.3], [-0.05, 2.1], [0.14, 2.9], [-0.1, 3.7], [0.06, 4.5], [0, 5.6]];
  const halves = [-1, 1].map(s => {
    const g = new THREE.Group(), back = new THREE.Shape(), put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); g.add(q); return q; };
    back.moveTo(crack[0][0] + s * 0.012, 0); for (const [x, y] of crack.slice(1)) back.lineTo(x + s * 0.012, y); for (const [x, y] of [[0.45, 5.15], [0.62, 6.3], [0.95, 4.7], [1.3, 5.2], [1.42, 3.4], [1.5, 0]]) back.lineTo(s * x, y);
    put(new THREE.ExtrudeGeometry(back, { depth: 0.5, bevelEnabled: false }), black, 0, 0, -1.15);
    put(B(1.42, 1.0, 1.75), black, s * 0.725, 0.5, 0.2); put(B(1.46, 0.14, 1.85), edge, s * 0.735, 1.02, 0.22);        // the seat
    put(B(0.42, 0.7, 1.7), black, s * 1.36, 1.4, 0.15); put(B(0.5, 0.14, 1.95), edge, s * 1.36, 1.8, 0.2); put(new THREE.ConeGeometry(0.2, 0.55, 4), edge, s * 1.36, 1.9, 1.2, PI / 2 + 0.25, 0, 0);   // an arm of it
    for (const [y, w] of [[2.6, 0.9], [3.5, 0.75], [4.3, 0.55]]) put(B(w, 0.09, 0.08), edge, s * (0.28 + w / 2), y, -0.62, 0, 0, s * 0.16);
    return live(g);
  });
  for (const g of halves) g.position.set(cx, S.top, cz);
  // ...and what shows through it
  const seam = live(new THREE.Mesh(new THREE.PlaneGeometry(0.34, 5.3), glow)); seam.position.set(cx, S.top + 2.65, cz - 0.92); seam.castShadow = false; seam.userData.noOutline = true;
  const under = live(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.1), glow)); under.position.set(cx, S.top + 0.06, cz + 1.12); under.castShadow = false; under.userData.noOutline = true;
  const base = new THREE.Color(LIT), rest = halves.map(g => g.position.clone());
  shared.chair = {
    at: S.seat, halves,
    set(k){ glow.color.copy(base).multiplyScalar(Math.max(0.02, k)); seam.visible = under.visible = k > 0.03; },
    part(k){ halves.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.z = -s * 0.34 * k; g.rotation.y = s * 0.22 * k; g.position.set(rest[i].x + s * 0.55 * k, rest[i].y - 0.12 * k, rest[i].z + 0.1 * k * (i ? 1 : -0.6)); }); },
  };

  // ---- the chains ----
  const [hx, hz] = S.chains; K.box(hx, hz, 0.55, 0.55, 0.45, stoneD); pic(new THREE.TorusGeometry(0.24, 0.05, 6, 14), iron, hx, 0.62, hz);
  for (const [a, n] of [[0.7, 9], [2.6, 11], [4.6, 8]]) for (let i = 0; i < n; i++){ const r = 0.7 + i * 0.17, b = a + Math.sin(i * 0.9 + a) * 0.22; pic(new THREE.TorusGeometry(0.085, 0.024, 5, 9), iron, hx + Math.sin(b) * r, 0.05, hz + Math.cos(b) * r, i % 2 ? PI / 2 : PI / 2 - 0.9, 0, b); if (i === n - 1) pic(new THREE.TorusGeometry(0.14, 0.035, 6, 12, 5.2), iron, hx + Math.sin(b) * (r + 0.24), 0.05, hz + Math.cos(b) * (r + 0.24), PI / 2, 0, b); }

  // ---- where it ended ----
  const [fx, fz] = S.floor, flat = (m) => { m.renderOrder = 2; m.castShadow = false; return m; };
  flat(pic(new THREE.CircleGeometry(2.4, 22), scorch, fx, 0.04, fz, -PI / 2)); for (let i = 0; i < 11; i++){ const a = i * 0.571 + 0.3 * Math.sin(i * 7), l = 2.6 + 1.9 * Math.abs(Math.sin(i * 3.7)); flat(pic(new THREE.PlaneGeometry(0.16 + 0.1 * (i % 3), l), scorch, fx + Math.sin(a) * (1.9 + l / 2), 0.045, fz + Math.cos(a) * (1.9 + l / 2), -PI / 2, 0, a)); }
  for (const [x, z, s, r] of [[1.5, 1.2, 0.34, 0.4], [-1.9, 0.7, 0.26, 1.2], [0.6, -2.0, 0.3, 2.1], [-0.9, -1.4, 0.18, 0.2], [2.4, -0.6, 0.2, 1.7]]) pic(B(s * 1.6, s, s * 1.2), stoneD, fx + x, s * 0.42, fz + z, 0.2, r, 0.12);
}
