// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Side mission arena: MARROWMERE, a village on the wrong side of the water, just after sunset (THE LAST FERRY: data/last-ferry.js).

import * as THREE from 'three';
import { hazardZones, shared, solids } from '../../state.js';
import { arenaKit, seeded } from './kit.js';
import { fieldKit, strike } from './field.js';
import { craftMesh } from '../craft/index.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, pennon } from '../shapes.js';
import { waterM } from './hub-kit.js';
import { spot } from '../spots.js';
import { remodelLongwater } from './longwater.js';

/* MARROWMERE (170 across, half 85). Terraces stepping down to a mere, and one boat. +z is yours:
     · THE LANDING (z +56 and back): a stone hard down to the water, and the ferry at the end of it: a flat barge on two ropes.
       Nothing pushes it. Each rope runs to a WINCH HOUSE along the shore, left and right, and somebody has to turn the wheel;
     · THE SHORE WALL (z +46) and THE LONG WALL (z +22): field walls, gapped for carts. The long wall is the line you hold;
     · THE TERRACES: low walls, hayricks, a cart lane straight up the middle;
     · THE MEETING HOUSE (up the lane, z −46), its lamp lit and its door shut on the last of them; and behind it their ships.
   Over the water, the FAR BANK: roofs, lamps, and whoever has got there already.
   FERRY is the boat: at(u) puts it u of the way over (0 here, 1 there), on every screen (game/last-ferry.js says where). */
const PLAN = {
  wall: [[-65, 20.4, 3.6, 1.2, 1], [-54.5, 19.2, 3, 1.15, 1], [-44, 20.4, 3.6, 1.25, 1], [-33.5, 19.4, 3, 1.15, 1],
         [-16, 20.2, 3.2, 1.2, 1], [-7.4, 19.2, 2.4, 1.15, 1], [7.4, 19.2, 2.4, 1.15, 1], [16, 20.2, 3.2, 1.2, 1],
         [33.5, 19.4, 3, 1.15, 1], [44, 20.4, 3.6, 1.25, 1], [54.5, 19.2, 3, 1.15, 1], [65, 20.4, 3.6, 1.2, 1]],
  shore: [[-62, 44, 4, 1.15, 1], [-49, 43, 3.4, 1.15, 1], [-20, 44, 3.4, 1.15, 1], [-10, 43.2, 2.6, 1.15, 1], [10, 43.2, 2.6, 1.15, 1], [20, 44, 3.4, 1.15, 1], [49, 43, 3.4, 1.15, 1], [62, 44, 4, 1.15, 1]],
  low: [[-58, -9, 3.4, 1.1, 1], [-46, -8, 3, 1.1, 1], [-34, -9.2, 3, 1.1, 1], [-15, -9, 3, 1.1, 1], [15, -9, 3, 1.1, 1], [34, -9.2, 3, 1.1, 1], [46, -8, 3, 1.1, 1], [58, -9, 3.4, 1.1, 1]],
  bars: [[-60, -36, 2.6, 1.15, 1], [-47, -34.8, 2.6, 1.15, 1], [-34, -36.2, 2.4, 1.15, 1], [-14, -35, 2.6, 1.15, 1], [14, -35, 2.6, 1.15, 1], [34, -36.2, 2.4, 1.15, 1], [47, -34.8, 2.6, 1.15, 1], [60, -36, 2.6, 1.15, 1]],
  ricks: [[-26, 6, 1.9, 2.6], [25, 4, 1.9, 2.6], [-27, -22, 1.8, 2.4], [27, -20, 1.8, 2.4], [-72, 4, 2, 2.7], [72, 2, 2, 2.7], [-26, 32, 1.7, 2.3], [26, 32, 1.7, 2.3]],
  rocks: [[-70, -24, 1.6, 2.2], [71, -26, 1.7, 2.4], [-29, -56, 1.6, 2.2], [31, -58, 1.6, 2.2]],
  craters: [[-50, 6, 3.4], [-11, 5, 3.2], [12, 7, 3.4], [48, 4, 3.6], [-42, -22, 3.4], [44, -23, 3.4], [-7, -22, 3.2]],
  swells: [[-56, 33, 8, 3.4], [36, 33, 7, 3.2], [-38, -2, 5, 3], [58, -18, 6, 3.6]],
  winches: [[-34, 52], [34, 52]],
  houses: [[-52, 66, 4.4, 3.2, 3.4], [-20, 67, 4, 3, 3.3], [21, 67, 4, 3, 3.3], [53, 66, 4.4, 3.2, 3.4]],
  meeting: [13.5, -49, 5, 6.4, 5],
  landers: [[-44, -76], [44, -76]],
  shoreZ: 58, dock: 68, far: 152,
};
export const MARROWMERE_SPOTS = {
  allyStart: [0, 34, Math.PI], dock: [0, PLAN.dock], hard: [0, 58], line: 22,
  winches: PLAN.winches.map(([x, z]) => [x, z - 3.4]),          // where you stand to turn it
  hall: [6.4, -45], walk: [[6.4, -45], [1, -40], [0, -24], [0, -2], [0, 14], [0, 30], [0, 46], [0, 59]],
  far: PLAN.far,
};
const DECK = { hx: 4.6, hz: 6, y: 0.5 };

/* the boat: { g, u } and what it is tied to */
let F = null;
export const FERRY = {
  get g(){ return F && F.g; }, get u(){ return F ? F.u : 0; }, get z(){ return F ? F.g.position.z : PLAN.dock; }, deck: DECK, get wheels(){ return F ? F.wheels : []; }, get lamps(){ return F ? F.lamps : []; },
  // nudge: m out from where it lies, for as long as somebody is stood on it
  at(u, nudge = 0){
    if (!F) return; F.u = u; F.g.position.z = PLAN.dock + (PLAN.far - DECK.hz - 2 - PLAN.dock) * u + nudge; const here = u < 0.002;
    if (here !== F.here){ F.here = here; const k = solids.indexOf(F.solid); if (here && k < 0) solids.push(F.solid); else if (!here && k >= 0) solids.splice(k, 1); const c = solids.indexOf(F.chain); if (!here && c < 0) solids.push(F.chain); else if (here && c >= 0) solids.splice(c, 1); }
    F.solid.z = F.g.position.z;
  },
  // turned by d (rad): the wheel in the i-th winch house
  turn(i, d){ if (F && F.wheels[i]) F.wheels[i].rotation.x += d; },
  bob(t){ if (F){ F.g.position.y = Math.sin(t * 0.9) * 0.03; F.g.rotation.z = Math.sin(t * 0.7) * 0.006; } },
};

export function buildMarrowmereArena(L){
  const pal = L.pal || {}, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, ...o }), PI = Math.PI;
  const stone = std(pal.stone ?? 0x8c8a94), stoneD = std(pal.stoneD ?? 0x625f6c), timber = std(pal.timber ?? 0x86684c), timberD = std(pal.timberD ?? 0x4e3c32), imp = std(pal.imperial ?? 0x4c5264), crate = std(pal.crate ?? 0x8a6a48), hay = std(pal.hay ?? 0xb09450), roof = std(pal.roof ?? 0x54465c), rope = std(pal.rope ?? 0xb89c70), turf = std(pal.turf ?? 0x5e6644);
  const scorch = new THREE.MeshBasicMaterial({ color: pal.scorch ?? 0x2c2830, transparent: true, opacity: 0.62, depthWrite: false }), lamp = new THREE.MeshBasicMaterial({ color: pal.lamp ?? 0xffc878 });
  crate.userData.dressSet = 'cargo';
  const K = arenaKit(), R = seeded(211), G = fieldKit(K, R);
  const at = shared.anchors = { field: [], needles: [], hulks: [], walls: [], bars: [], sheds: [], hall: null, winches: [], hard: null };
  const loose = (g) => { g.userData.noBake = g.userData.noSolid = true; shared.arenaGroup.add(g); return g; };

  // ---- the HARD, the shore, and the mere ----
  at.hard = K.box(0, PLAN.shoreZ + 0.5, 6.4, 3.6, 0.2, stone, { climbable: true });
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1500, 620), waterM(pal.water ?? 0x6c6c94, { deep: pal.waterD ?? 0x2a3058, crest: 0xffc8a0, r0: 30, r1: 1400 }));
    w.rotation.x = -PI / 2; w.position.set(0, 0.03, PLAN.shoreZ + 3.8 + 310); w.userData.noBake = w.userData.passThrough = w.userData.noOutline = true; w.onBeforeRender = () => { w.material.userData.water.uT.value = performance.now() / 1000; }; shared.arenaGroup.add(w); }
  for (let x = -80; x <= 80; x += 8) if (Math.abs(x) > 6) K.column(x, 61.6, 0.3, 1.2, timberD, { wallKick: false, seg: 8, taper: 0.9 });

  // ---- the FERRY, on its two ropes ----
  const boat = new THREE.Group(), B = (hx, h, hz, m, x, y, z) => { const b = new THREE.Mesh(roundBlock(hx, h, hz, { r: Math.min(hx, hz) * 0.3, batter: 0.02, lip: 0.02, seg: 2 }), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; boat.add(b); return b; };
  B(DECK.hx, DECK.y + 0.25, DECK.hz, timberD, 0, -0.25, 0); for (let i = 0; i < 12; i++){ const p = new THREE.Mesh(new THREE.BoxGeometry(DECK.hx * 2 - 0.3, 0.05, 0.92), i % 3 ? timber : crate); p.position.set(0, DECK.y + 0.01, -5.5 + i); p.receiveShadow = true; boat.add(p); }
  for (const s of [-1, 1]){ for (let z = -5.2; z <= 5.3; z += 2.1) B(0.09, 1.0, 0.09, timberD, s * (DECK.hx - 0.2), DECK.y, z); B(0.07, 0.12, 5.4, timber, s * (DECK.hx - 0.2), DECK.y + 0.95, 0); B(0.05, 0.08, 5.4, rope, s * (DECK.hx - 0.2), DECK.y + 0.5, 0);
    for (const z of [-4.2, 4.2]){ B(0.16, 2.2, 0.16, timberD, s * (DECK.hx + 0.25), 0, z); const c = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 8, 16).rotateY(PI / 2), timber); c.position.set(s * (DECK.hx + 0.42), 1.9, z); boat.add(c); } }
  B(0.12, 4.2, 0.12, timberD, -3.6, DECK.y, 4.6); { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), lamp); l.position.set(-3.6, 4.9, 4.6); boat.add(l); }
  for (const [x, z] of [[3.2, 4.4], [3.3, 3.1]]) B(0.6, 0.85, 0.5, crate, x, DECK.y, z);
  loose(boat); const solid = { x: 0, z: PLAN.dock, hx: DECK.hx, hz: DECK.hz, h: DECK.y, box: true, climbable: true }, chain = { x: 0, z: 62.4, hx: 6, hz: 0.3, h: 1.1, box: true };
  F = { g: boat, u: -1, here: null, solid, chain, wheels: [], lamps: [] };
  const line = (a, b, r = 0.05) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 6), rope); m.userData.passThrough = true; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.userData.noOutline = true; loose(m); };
  PLAN.winches.forEach(([x, z], i) => {
    const s = i ? 1 : -1, px = s * (DECK.hx + 0.42);
    // the winch house: four posts, a roof, and the wheel between them, taller than a man
    for (const dx of [-2.3, 2.3]) for (const dz of [-1.7, 1.7]) K.box(x + dx, z + dz, 0.16, 0.16, 3.1, timberD); at.winches.push([x, z]);
    solids.push({ x, z: z + 0.3, hx: 1.1, hz: 1.2, h: 2.3, box: true });
    const w = new THREE.Group(); { const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 16).rotateZ(PI / 2), rope), rim = (dx) => { const t = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.09, 8, 28).rotateY(PI / 2), timber); t.position.x = dx; w.add(t); }; w.add(drum); rim(-0.85); rim(0.85); for (let k = 0; k < 4; k++) for (const dx of [-0.85, 0.85]){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.7, 0.14), timberD); b.position.x = dx; b.rotation.x = k * PI / 4; w.add(b); } for (const o of w.children) o.castShadow = true; }
    w.position.set(x, 1.45, z + 0.3); loose(w); F.wheels.push(w);
    { const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: pal.lamp ?? 0xffc878, toneMapped: false })); l.position.set(x, 2.75, z - 1.75); loose(l); F.lamps.push(l); }
    K.column(px, 61.2, 0.3, 2.3, timberD, { wallKick: false, seg: 10, taper: 0.9 }); line([x - s * 0.4, 1.9, z + 0.5], [px, 1.95, 61.2]); line([px, 1.95, 61.2], [px, 1.9, PLAN.far], 0.06);
  });
  FERRY.at(0);
  spot('flag', 0, 5, 63, 0.6);

  // ---- the village on this side ----
  for (const [x, z, hx, hz, h] of PLAN.houses){ at.sheds.push(K.box(x, z, hx, hz, h, timber)); solids.push({ x, z, hx: hx * 0.96, hz: hz * 0.5, h: h + 1.5, box: true }); }
  { const [x, z, hx, hz, h] = PLAN.meeting; at.hall = K.box(x, z, hx, hz, h, stone); solids.push({ x, z, hx: hx * 0.5, hz: hz * 0.96, h: h + 2, box: true }); }
  for (const [x, z] of [[-9, 55], [9.4, 55.4], [-41, 56], [41, 56], [-28, 57], [28, 57]]){ K.box(x, z, 1.1, 0.9, 1, crate); if (R() < 0.6) K.box(x + 2.1, z + 0.3, 0.7, 0.7, 0.85, crate); }
  // ---- walls, ricks, ground ----
  for (const w of [...PLAN.wall, ...PLAN.shore, ...PLAN.low]){ const [x, z, hl, h] = w; at.walls.push(K.box(x, z, hl, 0.62, h, stone)); }
  for (const w of PLAN.bars) at.bars.push(K.box(w[0], w[1], w[2], 0.5, w[3], imp));
  for (const [x, z, r, h] of PLAN.ricks){ const c = K.column(x, z, r, h, hay, { seg: 14, taper: 0.86, wallKick: false }); K.deco(new THREE.ConeGeometry(r * 1.06, r * 0.9, 14), hay, x, h + r * 0.42, z); c.userData.rick = true; }
  for (const [x, z, r, h] of PLAN.rocks) G.rock(x, z, r, h, stoneD, stone);
  for (const [x, z, hx, hz] of PLAN.swells) G.drift(x, z, hx, hz, turf);
  shared.grassMounds = PLAN.swells.map(([x, z, hx, hz]) => ({ x, z, rx: hx * 1.15, rz: hz * 1.15, h: 0.46 }));
  shared.grassClear = [[-90, 55, 90, 200], [-60, -90, 60, -68], [-2.6, -60, 2.6, 60]];
  PLAN.craters.forEach(([x, z, r], i) => { G.crater(x, z, r, scorch); if (i % 2) hazardZones.push(strike(x, z, r * 0.8, 3 + i * 2.6, pal.blast ?? 0xff7a40, { period: 15, walker: true })); });
  for (const [x, z] of PLAN.landers){ const g = craftMesh('dropship', { color: 0x7c8090, color2: 0x444a58 }, true), b = new THREE.Box3().setFromObject(g); g.position.set(x, 0.1 - b.min.y, z); loose(g);
    solids.push({ x, z, hx: (b.max.x - b.min.x) * 0.34, hz: (b.max.z - b.min.z) * 0.44, h: b.max.y - b.min.y, box: true }); }

  // ---- the FAR BANK: a strip of land, roofs one behind another, and their windows ----
  { const land = std(pal.farland ?? 0x3c3c50), wallM = std(pal.farwall ?? 0x5a5468), n = 26, body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallM, n), top = new THREE.InstancedMesh(new THREE.ConeGeometry(0.78, 1, 4).rotateY(PI / 4), roof, n), win = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 1.1).rotateY(PI), lamp, n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const strip = new THREE.Mesh(new THREE.BoxGeometry(420, 1.6, 90), land); strip.position.set(0, -0.2, PLAN.far + 45); loose(strip);
    for (let i = 0; i < n; i++){ const x = -78 + i * 6.3 + (R() - 0.5) * 3, z = PLAN.far + 16 + (i * 7 % 5) * 6, w = 4.4 + R() * 2.2, h = 3.4 + R() * 2.6;
      m.compose(new THREE.Vector3(x, 0.6 + h / 2, z), q, new THREE.Vector3(w, h, w)); body.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, 0.6 + h + 1.3, z), q, new THREE.Vector3(w * 1.05, 2.6, w * 1.05)); top.setMatrixAt(i, m);
      for (const s of [0, 1]){ m.compose(new THREE.Vector3(x + (s ? 1 : -1) * w * 0.22, 0.6 + h * 0.52, z - w / 2 - 0.05), q, new THREE.Vector3(1, 1, 1)); win.setMatrixAt(i * 2 + s, m); } }
    for (const o of [body, top, win]){ o.frustumCulled = false; loose(o); }
    for (const x of [-6.5, 6.5]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.4, 8), timberD); p.position.set(x, 2.7, PLAN.far - 1); loose(p); const l = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), lamp); l.position.set(x, 5.1, PLAN.far - 1); loose(l); } }
  shared.templeBrazier = null;
}

/* what is drawn over it once it stands (world/remodel.js) */
export function remodelMarrowmere(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G } = K, flat = { flat: true }, PI = Math.PI;
  remodelLongwater(group, { bars: at.bars, sheds: at.sheds }, T);   // (their barricades, and the boarded houses with a yellow edge to the door, are the same make here)
  const stone = M(pal.stone), stoneD = M(pal.stoneD), moss = M(pal.turf), timber = M(pal.timber), timberD = M(pal.timberD), roof = M(pal.roof), glow = G(pal.lamp), stripe = M(pal.stripe), cloth = M(pal.cloth, THREE.DoubleSide);
  // field walls: flat stones laid dry, a row of them on edge along the top
  (at.walls || []).forEach((m, i) => { const p = K.size(m), hl = p.width / 2, h = p.height, S = K.sheaf(); K.host = m;
    K.redraw(m, roundBlock(hl, h - 0.16, 0.5, { r: 0.12, batter: 0.1, lip: 0.04, seg: 1 }), i % 2 ? stone : stoneD);
    for (let y = 0.16, r = 0; y < h - 0.24; y += 0.25, r++) for (let u = -hl + 0.3 + (r % 2) * 0.32, k = i + r; u < hl - 0.1; u += 0.66 + (k++ % 3) * 0.12) for (const s of [-1, 1]) S(roundBlock(0.27 + (k % 3) * 0.04, 0.2, 0.09, { r: 0.05, batter: 0.02, lip: 0.02, seg: 1 }).translate(u, y - 0.1, s * (0.54 - y * 0.05)), (k + r) % 4 ? stone : k % 2 ? stoneD : moss);
    for (let u = -hl + 0.12, k = i; u < hl; u += 0.24 + (k++ % 3) * 0.04) S(new THREE.BoxGeometry(0.15, 0.3 + (k % 4) * 0.04, 0.74).rotateZ(((k * 7) % 5 - 2) * 0.07).translate(u, h - 0.06, 0), k % 3 ? stone : stoneD);
    S.done(m.position.x, 0, m.position.z); });
  // the meeting house: buttressed stone, a steep roof, a tall window lit from inside, and the door onto the lane
  if (at.hall){ const m = at.hall, p = K.size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(); K.host = m;
    for (let z = -hz + 1; z < hz; z += 2.8) for (const s of [-1, 1]) S(roundBlock(0.34, h - 0.8, 0.4, { r: 0.1, batter: 0.22, lip: 0.08, seg: 1 }).translate(s * (hx + 0.1), 0, z), stoneD);
    const g = new THREE.Shape(); g.moveTo(-hx - 0.7, 0); g.lineTo(0, 4.2); g.lineTo(hx + 0.7, 0); g.lineTo(hx + 0.7, -0.22); g.lineTo(-hx - 0.7, -0.22); g.closePath(); S(new THREE.ExtrudeGeometry(g, { depth: p.depth + 1.2, bevelEnabled: false }).translate(0, h, -hz - 0.6), roof);
    for (const z of [-2.6, 0.4]) { S(new THREE.PlaneGeometry(0.9, 2.5).rotateY(-PI / 2).translate(-hx - 0.04, 2.6, z), glow, flat); S(new THREE.BoxGeometry(0.1, 2.7, 0.08).translate(-hx - 0.06, 2.6, z), timberD, flat); }
    S(new THREE.BoxGeometry(0.16, 3, 2.1).translate(-hx - 0.06, 1.5, 4), timberD); S(new THREE.PlaneGeometry(1.7, 2.6).rotateY(-PI / 2).translate(-hx - 0.16, 1.35, 4), glow, flat); S(new THREE.BoxGeometry(0.08, 2.6, 0.1).translate(-hx - 0.18, 1.35, 4.95), stripe, flat);
    S(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8).translate(0, h + 5.2, hz - 0.6), timberD); S(new THREE.SphereGeometry(0.34, 12, 10).translate(0, h + 6.6, hz - 0.6), glow, flat);
    S.done(m.position.x, 0, m.position.z); K.pool(m.position.x - hx - 2.4, m.position.z + 4, 4.6, pal.lamp, 0.34); }
  // the winch houses: a roof of split boards on the four posts, and what they are called
  { const S = K.sheaf(); K.host = null;
    for (const [x, z] of at.winches || []){
      const g = new THREE.Shape(); g.moveTo(-2.5, 0); g.lineTo(0, 1.35); g.lineTo(2.5, 0); g.lineTo(2.5, -0.14); g.lineTo(-2.5, -0.14); g.closePath(); S(new THREE.ExtrudeGeometry(g, { depth: 5.8, bevelEnabled: false }).rotateY(PI / 2).translate(x - 2.9, 3.2, z), roof);
      for (const dz of [-1.7, 1.7]) S(new THREE.BoxGeometry(5, 0.2, 0.2).translate(x, 3.02, z + dz), timberD); for (const dx of [-1.15, 1.15]) S(roundBlock(0.14, 1.5, 0.5, { r: 0.05, batter: 0.2, lip: 0.02, seg: 1 }).translate(x + dx, 0, z + 0.3), timberD);
      S(new THREE.BoxGeometry(4.4, 0.06, 1.2).translate(x, 0.05, z - 2.6), timber, flat); S(pennon(0.6, 1.7, 0.4).rotateY(PI).translate(x + 2.3, 2.1, z - 1.9), cloth, flat); K.pool(x, z - 3, 4.2, pal.lamp, 0.36); }
    // the hard: setts, and a line of lamps down each side of it
    for (let r = 0; r < 8; r++) for (let x = -6; x < 6.2; x += 0.92) S(new THREE.BoxGeometry(0.84, 0.06, 0.82).translate(x + (r % 2) * 0.4, 0.21, 55.4 + r * 0.9), (r + Math.round(x)) % 3 ? stone : stoneD);
    for (const s of [-1, 1]) for (const z of [49, 54]){ S(new THREE.CylinderGeometry(0.07, 0.09, 2.5, 7).translate(s * 7.4, 1.25, z), timberD); S(new THREE.SphereGeometry(0.17, 10, 8).translate(s * 7.4, 2.62, z), glow, flat); }
    S.done(); K.pool(0, 57, 8, pal.lamp, 0.3); }
  K.host = null;
}
