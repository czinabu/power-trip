// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Story mission arena: LONGWATER, the Hidden Path's last port, at first light (the Jedi's The Open Door: data/open-door.js, data/missions-jedi.js).

import * as THREE from 'three';
import { hazardZones, shared, solids } from '../../state.js';
import { arenaKit, seeded } from './kit.js';
import { fieldKit, strike } from './field.js';
import { craftMesh } from '../craft/index.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, lattice, pennon } from '../shapes.js';
import { waterM } from './hub-kit.js';
import { spot } from '../spots.js';
import { buildTransport } from './refuge.js';

/* LONGWATER (170 across, half 85). An open plain between a lake and the hills, and nowhere on it to hide. +z is yours:
     · THE QUAY (z +57 and back): three ships, one behind each stretch of the line, with families still going aboard; two net
       sheds, the lamp tower, and past the edge the water;
     · THE BACK DYKE (z +48) and THE DYKE (z +24): banks of turf the farmers threw up to keep the lake out, broken for the carts.
       The dyke is the line you hold (data/front.js longwaterHold);
     · THE PLAIN: grass to the knee, a few stones, craters, two old hulls the lake left behind;
     · THEIR LINES (z −4 and −32): barricades they have dropped on the grass, and behind those (z −62) the ground their landing
       ships are standing on. A walker comes from there, up the middle.
   Three ships: PORT.lift(i) takes the one behind a stretch up and away, on every screen (game/open-door.js says when). */
const PLAN = {
  // [x, z, half-length, height, alongX]
  dyke: [[-65, 24.4, 3.6, 1.2, 1], [-54.5, 23.2, 3, 1.15, 1], [-44, 24.4, 3.6, 1.25, 1], [-33.5, 23.4, 3, 1.15, 1],
         [-16, 24.2, 3.2, 1.2, 1], [-7.4, 23.2, 2.6, 1.15, 1], [7.4, 23.2, 2.6, 1.15, 1], [16, 24.2, 3.2, 1.2, 1],
         [33.5, 23.4, 3, 1.15, 1], [44, 24.4, 3.6, 1.25, 1], [54.5, 23.2, 3, 1.15, 1], [65, 24.4, 3.6, 1.2, 1]],
  back: [[-62, 48, 4, 1.15, 1], [-48, 46.8, 3.4, 1.15, 1], [-35, 48, 3.2, 1.15, 1], [-13, 48, 3.4, 1.15, 1], [13, 48, 3.4, 1.15, 1], [35, 48, 3.2, 1.15, 1], [48, 46.8, 3.4, 1.15, 1], [62, 48, 4, 1.15, 1]],
  bars: [[-63, -4.4, 2.6, 1.15, 1], [-52, -3.2, 2.4, 1.15, 1], [-41, -4.6, 2.6, 1.15, 1], [-31, -3.4, 2.2, 1.15, 1], [-15, -4.4, 2.6, 1.15, 1], [-5, -3.4, 2.2, 1.15, 1], [15, -4.4, 2.6, 1.15, 1],
         [31, -3.4, 2.2, 1.15, 1], [41, -4.6, 2.6, 1.15, 1], [52, -3.2, 2.4, 1.15, 1], [63, -4.4, 2.6, 1.15, 1],
         [-60, -32, 2.6, 1.15, 1], [-47, -30.8, 2.6, 1.15, 1], [-34, -32.2, 2.4, 1.15, 1], [-14, -32, 2.6, 1.15, 1], [-4, -31, 2.2, 1.15, 1], [17, -32, 2.4, 1.15, 1], [34, -32.2, 2.4, 1.15, 1], [47, -30.8, 2.6, 1.15, 1], [60, -32, 2.6, 1.15, 1]],
  rocks: [[-26, 12, 1.5, 2.1], [-24.4, 14, 0.9, 1.2], [25, 9, 1.6, 2.2], [-71, 8, 1.8, 2.6], [72, 11, 1.7, 2.4], [-24, -18, 1.5, 2], [26, -20, 1.6, 2.2], [27.8, -18.2, 0.9, 1.2], [-72, -20, 1.8, 2.6], [73, -24, 1.7, 2.3], [-25, 38, 1.4, 1.8], [25, 37, 1.4, 1.8], [-28, -52, 1.6, 2.2], [29, -54, 1.6, 2.2]],
  craters: [[-50, 10, 3.6], [-12, 9, 3.4], [13, 11, 3.6], [47, 8, 3.8], [-42, -17, 3.4], [-11, -19, 3.6], [44, -18, 3.4], [-55, -46, 3.4], [52, -47, 3.4]],
  swells: [[-58, 36, 8, 3.4], [22, 1, 5, 3], [-36, 3, 5, 3], [58, -12, 6, 3.6], [-18, -44, 7, 3.6], [38, 36, 7, 3.2], [6, 36, 6, 2.8]],
  hulls: [[-26, 26, 1.9, 5.2, 1.6], [26.4, 25, 1.8, 4.8, 1.5]],   // [x, z, half-width, half-length, height]: old boats, between one stretch and the next
  quay: 57,
  ships: [[-48, 68], [0, 64], [48, 68]],
  sheds: [[-24.5, 71, 5.4, 3.4, 3.6], [24.5, 71, 5.4, 3.4, 3.6]],
  tower: [-15.4, 73],
  landers: [[-46, -78], [46, -78]],
};
export const LONGWATER_SPOTS = {
  allyStart: [0, 36, Math.PI],
  ships: PLAN.ships, ramp: [0, 58.4], hatch: [0, 59.8],
  line: 26, dyke: PLAN.dyke, craters: PLAN.craters.map(([x, z]) => [x, z]),
};

/* the three ships, as they stand: { g, solids, t (s since it began to climb, or -1), y0 } */
let SHIPS = [];
export const PORT = {
  get ships(){ return SHIPS; },
  gone: (i) => !SHIPS[i] || SHIPS[i].t >= 0,
  // up and away. quiet: it had gone before you came
  lift(i, quiet = false){ const s = SHIPS[i]; if (!s || s.t >= 0) return false; s.t = quiet ? 99 : 0; for (const c of s.solids){ const k = solids.indexOf(c); if (k >= 0) solids.splice(k, 1); } if (quiet) s.g.visible = false; return true; },
  step(dt){
    for (const s of SHIPS) if (s.t >= 0 && s.g.visible){
      s.t += dt; const u = Math.max(0, s.t - 0.6), fly = Math.max(0, u - 3);
      if (s.g.userData.fire) s.g.userData.fire.visible = s.t > 0.3;
      if (s.ramp) s.ramp.rotation.x = -0.36 + Math.min(1, s.t / 0.9) * 1.7;
      s.g.position.y = s.y0 + Math.min(u * u * 0.8, 6 + u * 3.4) + fly * fly * 0.5; s.g.position.z = s.z0 + fly * fly * 3.4; s.g.position.x = s.x0 + Math.sin(u * 0.9) * 0.25;
      s.g.rotation.x = -Math.min(0.24, fly * 0.08); s.g.rotation.z = Math.sin(u * 1.1) * 0.02;
      if (s.t > 15) s.g.visible = false;
    }
  },
};

export function buildLongwaterArena(L){
  const pal = L.pal || {}, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, ...o });
  const turf = std(pal.turf ?? 0x7c8650), turfD = std(pal.turfD ?? 0x64683e), stone = std(pal.stone ?? 0xa09c90), stoneD = std(pal.stoneD ?? 0x78766e), timber = std(pal.timber ?? 0x8a7256), timberD = std(pal.timberD ?? 0x5c4c3c);
  const imp = std(pal.imperial ?? 0x565e70), stripe = std(pal.stripe ?? 0xe0a83c), crate = std(pal.crate ?? 0x8a7050), hull = std(pal.hull ?? 0x6a8078);
  const scorch = new THREE.MeshBasicMaterial({ color: pal.scorch ?? 0x3c3a30, transparent: true, opacity: 0.66, depthWrite: false }), lamp = new THREE.MeshBasicMaterial({ color: pal.lamp ?? 0xffd08a });
  crate.userData.dressSet = 'cargo';
  const K = arenaKit(), R = seeded(173), F = fieldKit(K, R);
  const at = shared.anchors = { field: [], needles: [], hulks: [], dykes: [], bars: [], boats: [], sheds: [], quay: null, tower: null };

  // ---- the QUAY: a stone shelf the length of the shore, and the lake past it ----
  at.quay = K.box(0, (PLAN.quay + 87) / 2, 84, (87 - PLAN.quay) / 2, 0.22, stone, { climbable: true });
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1500, 620), waterM(pal.water ?? 0x5c96a4, { deep: pal.waterD ?? 0x2c5c74, crest: 0xffe8c4, r0: 40, r1: 1400 }));
    w.rotation.x = -Math.PI / 2; w.position.set(0, 0.03, 87 + 310); w.userData.noBake = w.userData.passThrough = w.userData.noOutline = true; w.onBeforeRender = () => { w.material.userData.water.uT.value = performance.now() / 1000; }; shared.arenaGroup.add(w); }
  for (let x = -78; x <= 78; x += 12) K.column(x, 84, 0.34, 1.5, timberD, { wallKick: false, seg: 8, taper: 0.9 });
  for (const [x, z, hx, hz, h] of PLAN.sheds){ at.sheds.push(K.box(x, z, hx, hz, h, timber)); solids.push({ x, z, hx: hx * 0.96, hz: hz * 0.5, h: h + 1.5, box: true }); }
  { const [x, z] = PLAN.tower; at.tower = K.column(x, z, 1.5, 15, stone, { seg: 14, taper: 0.72 }); spot('flag', x, 14, z, 0.8); }
  for (const [x, z] of [[-60.5, 61], [-36, 60.4], [-11, 60.6], [11.4, 60.2], [36, 60.6], [60.8, 61.2], [-31, 78], [31, 78], [-8, 79]]){ K.box(x, z, 1.2, 0.9, 1.1, crate, { y: 0.22 }); if (R() < 0.6) K.box(x + 2.3, z + 0.3, 0.8, 0.8, 0.9, crate, { y: 0.22 }); }

  // ---- the SHIPS: one behind each stretch. The middle one is the transport with the ramp ----
  SHIPS = [];
  PLAN.ships.forEach(([x, z], i) => {
    if (i === 1){ buildTransport([x, z]); const s = shared.refugeShip; SHIPS.push({ g: s.group, ramp: s.ramp, solids: s.solids, t: -1, x0: s.group.position.x, y0: s.group.position.y, z0: s.group.position.z }); return; }
    const g = craftMesh('freighter', { color: i ? 0xb4a68c : 0x9caea6, color2: i ? 0x6c5c4c : 0x4c6460 }, true), box = new THREE.Box3().setFromObject(g), y = 0.3 - box.min.y;
    if (g.userData.fire) g.userData.fire.visible = false;   // (cold on the quay: PORT.step lights them)
    g.position.set(x, y, z); g.userData.noBake = g.userData.noSolid = true; shared.arenaGroup.add(g);
    const c = { x, z: z + (box.max.z + box.min.z) / 2, hx: (box.max.x - box.min.x) * 0.36, hz: (box.max.z - box.min.z) * 0.46, h: box.max.y - box.min.y, box: true, live: true, matter: 'metal' }; solids.push(c);
    SHIPS.push({ g, ramp: null, solids: [c], t: -1, x0: x, y0: y, z0: z });
  });

  // ---- the DYKES: banks of turf on a foot of stones ----
  for (const w of [...PLAN.dyke, ...PLAN.back]){ const [x, z, hl, h] = w; at.dykes.push(K.box(x, z, hl, 0.7, h, turf)); }
  // ---- the PLAIN ----
  for (const [x, z, r, h] of PLAN.rocks) F.rock(x, z, r, h, stoneD, stone);
  for (const [x, z, hx, hz] of PLAN.swells) F.drift(x, z, hx, hz, turfD);
  shared.grassMounds = PLAN.swells.map(([x, z, hx, hz]) => ({ x, z, rx: hx * 1.15, rz: hz * 1.15, h: 0.46 }));
  shared.grassClear = [[-90, PLAN.quay - 1, 90, 200], [-60, -90, 60, -68]];
  PLAN.craters.forEach(([x, z, r], i) => { F.crater(x, z, r, scorch); if (i % 2 && z < 20) hazardZones.push(strike(x, z, r * 0.8, 3 + i * 2.6, pal.blast ?? 0xff7a40, { period: 15, walker: true })); });
  for (const [x, z, hx, hz, h] of PLAN.hulls){ at.boats.push(K.box(x, z, hx, hz, h, hull)); solids.push({ x, z: z - hz * 0.3, hx: hx * 0.7, hz: hz * 0.24, h: h + 1.1, box: true }); }

  // ---- THEIR LINES, and the ships that brought them ----
  for (const w of PLAN.bars) at.bars.push(K.box(w[0], w[1], w[2], 0.5, w[3], imp));
  for (const [x, z] of PLAN.landers){ const g = craftMesh('dropship', { color: 0x8a909c, color2: 0x4c525e }, true), b = new THREE.Box3().setFromObject(g); g.position.set(x, 0.1 - b.min.y, z); g.userData.noBake = g.userData.noSolid = true; shared.arenaGroup.add(g);
    solids.push({ x, z, hx: (b.max.x - b.min.x) * 0.34, hz: (b.max.z - b.min.z) * 0.44, h: b.max.y - b.min.y, box: true }); }
  for (const s of [-1, 1]) for (const [dx, dz] of [[12, 2], [16, 5]]) K.box(s * (18 + dx), -72 + dz, 1.4, 1, 1.4, crate);
  spot('fire', -42, 1, -17, 1.2);
  shared.templeBrazier = null;
}

/* what is drawn over it once it stands (world/remodel.js) */
export function remodelLongwater(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G } = K, flat = { flat: true }, PI = Math.PI;
  const turf = M(pal.turf), turfD = M(pal.turfD), stone = M(pal.stone), stoneD = M(pal.stoneD), timber = M(pal.timber), timberD = M(pal.timberD), roof = M(pal.roof), plate = M(pal.plate), imp = M(pal.imperial), stripe = M(pal.stripe), hull = M(pal.hull), glow = G(pal.lamp), red = G(pal.red), cloth = M(pal.cloth, THREE.DoubleSide);
  // the dykes: a rounded bank, stones along its foot, stakes driven in where it was slipping
  (at.dykes || []).forEach((m, i) => {
    const p = K.size(m), hl = p.width / 2, h = p.height, S = K.sheaf(); K.host = m;
    K.redraw(m, roundBlock(hl + 0.1, h, 0.72, { r: 0.55, batter: 0.3, lip: 0.34, seg: 3 }), i % 3 ? turf : turfD);
    for (let u = -hl + 0.3, k = i; u < hl; u += 0.62 + (k++ % 3) * 0.13) for (const s of [-1, 1]) S(new THREE.DodecahedronGeometry(0.26 + (k % 4) * 0.045, 0).scale(1.25, 0.8, 0.9).rotateY(k).translate(u, 0.14, s * 0.92), k % 3 ? stone : stoneD);
    for (const u of [-hl * 0.7, hl * 0.62]) S(new THREE.CylinderGeometry(0.07, 0.09, h + 0.75, 6).rotateX(0.1).translate(u, h / 2 + 0.26, 0.84), timberD);
    S(new THREE.BoxGeometry(hl * 1.34, 0.12, 0.06).translate(-hl * 0.04, h * 0.72, 0.9), timber, flat);
    S.done(m.position.x, 0, m.position.z);
  });
  // what the Empire dropped on the grass: plates leaning on their struts, a stripe, a lamp
  (at.bars || []).forEach((m, i) => {
    const p = K.size(m), hl = p.width / 2, h = p.height, S = K.sheaf(); K.host = m;
    K.redraw(m, roundBlock(hl, h, 0.46, { r: 0.12, batter: 0.12, lip: 0.06, seg: 1 }), imp);
    const n = Math.round(hl), w = hl * 2 / n;
    for (let k = 0; k < n; k++){ const u = -hl + (k + 0.5) * w; S(new THREE.BoxGeometry(w - 0.14, h - 0.22, 0.12).rotateX(-0.1).translate(u, h / 2, 0.52), plate); S(new THREE.BoxGeometry(0.12, h * 0.95, 0.12).rotateX(0.5).translate(u, h * 0.42, -0.72), plate); }
    S(new THREE.BoxGeometry(hl * 2 - 0.2, 0.09, 0.03).translate(0, h - 0.2, 0.56), stripe, flat); for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.16, 0.12, 0.16).translate(s * (hl - 0.2), h + 0.06, 0), i % 2 ? red : glow, flat);
    S.done(m.position.x, 0, m.position.z);
  });
  // two old boats, keel down in the grass
  (at.boats || []).forEach((m, i) => { const p = K.size(m), S = K.sheaf(); K.host = m;
    K.redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: p.width * 0.4, batter: -0.18, lip: 0.05, seg: 3 }), hull);
    for (const y of [0.45, 0.85, 1.2]) for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.05, 0.06, p.depth * 0.78).translate(s * (p.width / 2 + 0.06), y, 0), timberD, flat);
    S(roundBlock(p.width * 0.33, 1.1, p.depth * 0.12, { r: 0.14, batter: 0.06, lip: 0.06, seg: 2 }).translate(0, p.height, -p.depth * 0.15), timber); S(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 6).rotateZ(i ? 0.12 : -0.16).translate(0, p.height + 2.5, p.depth * 0.14), timberD);
    S.done(m.position.x, 0, m.position.z); });
  // the net sheds: boards on a stone foot, a steep roof, a door left open on the light, and the yellow line down the edge of it
  (at.sheds || []).forEach((m, i) => { const p = K.size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, S = K.sheaf(); K.host = m;
    S(new THREE.BoxGeometry(p.width + 0.3, 0.6, p.depth + 0.3).translate(0, 0.3, 0), stoneD); for (let x = -hx + 0.3; x < hx; x += 0.7) for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.08, h - 0.6, 0.08).translate(x, h / 2 + 0.3, s * (hz + 0.03)), timberD, flat);
    const g = new THREE.Shape(); g.moveTo(-hz - 0.6, 0); g.lineTo(0, 1.9); g.lineTo(hz + 0.6, 0); g.lineTo(hz + 0.6, -0.16); g.lineTo(-hz - 0.6, -0.16); g.closePath(); S(new THREE.ExtrudeGeometry(g, { depth: p.width + 1, bevelEnabled: false }).translate(0, 0, -hx - 0.5).rotateY(PI / 2).translate(0, h, 0), roof);
    S(new THREE.BoxGeometry(2.6, 2.9, 0.16).translate(0, 1.6, -hz - 0.08), timberD); S(new THREE.PlaneGeometry(2.1, 2.5).rotateY(PI).translate(0, 1.5, -hz - 0.18), glow, flat); S(new THREE.BoxGeometry(1.15, 2.5, 0.08).translate(0.575, 0, 0).rotateY(PI + (i ? 0.9 : -0.9) * -1).translate(-1.05, 1.5, -hz - 0.24), timber); S(new THREE.BoxGeometry(0.1, 2.5, 0.05).translate(1.1, 1.5, -hz - 0.2), stripe, flat);
    S.done(m.position.x, 0, m.position.z); K.pool(m.position.x, m.position.z - hz - 2.4, 5, pal.lamp, 0.3); });
  // the lamp tower: bands of set stone, a gallery, the lamp, and the long pennon of the port
  if (at.tower){ const t = at.tower, x = t.position.x, z = t.position.z, S = K.sheaf(); K.host = t;
    for (let y = 1; y < 14; y += 1.6){ const r = 1.5 - y / 15 * 0.42; S(new THREE.CylinderGeometry(r + 0.06, r + 0.09, 0.22, 16).translate(0, y, 0), stoneD); } S(new THREE.CylinderGeometry(1.75, 1.3, 0.5, 16).translate(0, 15, 0), stoneD); S(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 12).translate(0, 16, 0), glow, flat); S(new THREE.ConeGeometry(1.35, 1.3, 12).translate(0, 17.4, 0), roof);
    for (let a = 0; a < 6; a++) S(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5).translate(Math.cos(a * PI / 3) * 1.15, 16, Math.sin(a * PI / 3) * 1.15), timberD); S(new THREE.BoxGeometry(1.1, 2.3, 0.2).translate(0, 1.35, -1.48), timberD); S(new THREE.BoxGeometry(0.09, 2.3, 0.05).translate(0.5, 1.35, -1.6), stripe, flat); S(pennon(1.1, 6.4, 1).rotateY(PI).translate(0, 9.6, -1.42), cloth, flat);
    S.done(x, 0, z); }
  // the quay's edge and its paving, a line round each ship's stand
  if (at.quay){ const S = K.sheaf(); K.host = null; const z0 = LONGWATER_SPOTS.ramp[1] - 1.4;
    for (let x = -83; x < 84; x += 2.3) S(new THREE.BoxGeometry(2.16, 0.3, 0.7).translate(x, 0.12, z0 + 0.3), Math.round(x) % 3 ? stone : stoneD);
    for (let x = -80; x < 82; x += 8) S(new THREE.BoxGeometry(0.07, 0.02, 27).translate(x, 0.235, z0 + 15), stoneD, flat); for (const z of [64, 71, 78]) S(new THREE.BoxGeometry(166, 0.02, 0.07).translate(0, 0.235, z), stoneD, flat);
    for (const [x, z] of LONGWATER_SPOTS.ships) S(new THREE.RingGeometry(8.6, 8.95, 40).rotateX(-PI / 2).translate(x, 0.25, z), stripe, flat);
    for (const s of [-1, 1]) for (const x of [36, 60]) S(lattice(7, 0.5, 0.5, 0.07).rotateZ(PI / 2).translate(s * x, 3.6, 80), timberD);
    S.done(); }
  K.host = null;
}
