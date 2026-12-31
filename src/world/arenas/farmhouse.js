// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Story mission arena: AN EMPTY FARMHOUSE (data/the-lamp.js, played by game/the-lamp.js). One room, 13 by 10 m under a pitched roof
// high enough for the lens, in the middle of fields; the door and the window look down the track (+z) to a gate.
//
// With `later` on the level it is eight years on (chapter 11, game/thirtieth-night.js): the door opens, you can walk round the house, and
// there is a second row of chalk on the outside of the back wall. The cell of that chapter stands behind it, and is never there with it.
//
// Otherwise nobody goes out of it: the doorway is shut to you, open or not. What the story moves in here is handed over as
// shared.farm: the door on its hinge, the lamp, the chalk on the wall, and whoever may be standing at the gate.

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { arenaKit, seeded } from './kit.js';
import { buildVaelCell } from './vael-cell.js';

const PI = Math.PI;
// (drawn up in real metres, and built U times that: everybody in this game stands head and shoulders over a real man)
export const U = 1.25;
export const HOUSE = {
  hx: 6.5, hz: 5, wall: 3.4, ridge: 6.4,
  door: { x: -3.4, w: 1.3, h: 2.35 }, window: { x: 2.4, w: 1.7, y0: 1.12, y1: 2.35 },
  lamp: [2.4, 0.86, 4.42],                // on the table under the window
  chalk: { x: -3.2, y: 1.5, w: 3.4, h: 1.5 },   // on the back wall (z = -hz)
  marks: { x: -1.6, y: 1.98 },              // (eight years on: the chalk outside, higher than a child can reach)
  bed: { x: 5.15, z: -3.1 },
  table: { x: -0.2, z: 0.1, h: 0.78 }, chairs: [[-0.2, -1.05, 0], [-0.2, 1.25, PI]], seat: 0.46,
  gate: 17.5,
};
const up = (v) => typeof v === 'number' ? v * U : Array.isArray(v) ? v.map(up) : Object.fromEntries(Object.entries(v).map(([k, q]) => [k, up(q)]));
export const FARM = { ...up(HOUSE), chairs: HOUSE.chairs.map(([x, z, yaw]) => [x * U, z * U, yaw]) };   // (...as it stands)

export function buildFarmhouseArena(L){
  const pal = L.pal || {}, mat = (c, r = 0.92, m = 0.04) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const plaster = mat(pal.plaster ?? 0xb8ab90), timber = mat(pal.timber ?? 0x6e5238), timberD = mat(pal.timberD ?? 0x46331f), board = mat(pal.board ?? 0x7c6146), boardD = mat(pal.boardD ?? 0x67503a), stone = mat(pal.stone ?? 0x7c7a74),
    stoneD = mat(pal.stoneD ?? 0x5a5954), thatch = mat(pal.thatch ?? 0x6a5c3a), cloth = mat(pal.cloth ?? 0x7a4a3c), sheet = mat(pal.sheet ?? 0xb0a890), tin = mat(pal.tin ?? 0x8a8f94, 0.5, 0.5), straw = mat(pal.straw ?? 0xa89058);
  const K0 = arenaKit(), R = seeded(29), F = HOUSE, K = { deco: (geo, m, x, y, z, ...r) => { const q = K0.deco(geo, m, x * U, y * U, z * U, ...r); q.scale.setScalar(U); return q; }, box: (x, z, hx, hz, h, ...r) => K0.box(x * U, z * U, hx * U, hz * U, h * U, ...r), column: (x, z, r, h, ...o) => K0.column(x * U, z * U, r * U, h * U, ...o) }, T = 0.16, W = F.wall, g = shared.arenaGroup, D = F.door, N = F.window;
  const B = (w, h, d, m, x, y, z, ry = 0, rx = 0, rz = 0) => K0.deco(new THREE.BoxGeometry(w * U, h * U, d * U), m, x * U, y * U, z * U, rx, ry, rz);

  // ---- the floor: wide boards, a hand's breadth off the field ----
  for (let x = -F.hx + 0.32, i = 0; x < F.hx; x += 0.65, i++) B(0.62, 0.05, F.hz * 2, i % 3 ? board : boardD, x, 0.025, 0);

  // ---- the walls: plaster between posts, the front one with a door and a window in it ----
  K.box(0, -F.hz - T, F.hx + T * 2, T, W, plaster);
  for (const s of [-1, 1]) K.box(s * (F.hx + T), 0, T, F.hz, W, plaster);
  const z = F.hz + T, seg = (x0, x1, y0 = 0, y1 = W) => { const m = B(x1 - x0, y1 - y0, T * 2, plaster, (x0 + x1) / 2, (y0 + y1) / 2, z); return m; };
  seg(-F.hx - T * 2, D.x - D.w / 2); seg(D.x - D.w / 2, D.x + D.w / 2, D.h); seg(D.x + D.w / 2, N.x - N.w / 2); seg(N.x - N.w / 2, N.x + N.w / 2, 0, N.y0); seg(N.x - N.w / 2, N.x + N.w / 2, N.y1); seg(N.x + N.w / 2, F.hx + T * 2);
  const front = (x0, x1) => { const q = { x: (x0 + x1) / 2 * U, z: z * U, hx: (x1 - x0) / 2 * U, hz: T * U, h: W * U, box: true }; solids.push(q); return q; };
  let shut = null; if (!L.later) front(-F.hx - T * 2, F.hx + T * 2);   // (the doorway too: nobody goes out of it)
  else { front(-F.hx - T * 2, D.x - D.w / 2); front(D.x + D.w / 2, F.hx + T * 2); shut = front(D.x - D.w / 2, D.x + D.w / 2); }
  for (const s of [-1, 1]){   // the gables
    const q = new THREE.Shape(); q.moveTo(-F.hz - T * 2, 0); q.lineTo(0, F.ridge - W); q.lineTo(F.hz + T * 2, 0); q.closePath();
    K.deco(new THREE.ExtrudeGeometry(q, { depth: T * 2, bevelEnabled: false }), plaster, s > 0 ? F.hx : -F.hx - T * 2, W, 0, 0, PI / 2, 0);
  }
  // posts, a rail and the wall plate; the frames of the door and the window
  for (const x of [-6.35, -1.4, 0.75, 4.4, 6.35]){ B(0.22, W, 0.12, timberD, x, W / 2, -F.hz + 0.05); if (Math.abs(x - D.x) > 0.9 && Math.abs(x - N.x) > 1.05) B(0.22, W, 0.12, timberD, x, W / 2, F.hz - 0.05); }
  for (const s of [-1, 1]){ for (const q of [-2.4, 1.6]) B(0.12, W, 0.22, timberD, s * (F.hx - 0.05), W / 2, q); B(F.hx * 2, 0.22, 0.2, timberD, 0, W - 0.1, s * (F.hz - 0.08)); }
  for (const s of [-1, 1]) B(0.14, D.h + 0.1, 0.44, timber, D.x + s * (D.w / 2 + 0.05), D.h / 2, z);
  B(D.w + 0.36, 0.16, 0.46, timber, D.x, D.h + 0.06, z);
  for (const s of [-1, 1]) B(0.12, N.y1 - N.y0 + 0.2, 0.42, timber, N.x + s * (N.w / 2 + 0.04), (N.y0 + N.y1) / 2, z);
  B(N.w + 0.4, 0.1, 0.56, timber, N.x, N.y0 - 0.02, z - 0.06); B(N.w + 0.3, 0.14, 0.42, timber, N.x, N.y1 + 0.06, z);
  B(0.05, N.y1 - N.y0, 0.05, timberD, N.x, (N.y0 + N.y1) / 2, z + 0.1); B(N.w, 0.05, 0.05, timberD, N.x, N.y0 + 0.78, z + 0.1);

  // ---- the roof: tie beams, a ridge, rafters and what is laid over them ----
  const rise = F.ridge - W, span = F.hz + 0.9, slope = Math.atan2(rise, F.hz + T * 2), len = span / Math.cos(slope);
  for (const x of [-3.9, 0, 3.9]){ B(0.24, 0.26, F.hz * 2 + 0.3, timberD, x, W + 0.08, 0); B(0.18, rise - 0.2, 0.18, timberD, x, W + rise / 2, 0); }
  B(F.hx * 2 + 0.8, 0.24, 0.22, timberD, 0, F.ridge - 0.12, 0);
  for (const s of [-1, 1]){
    const at = (k) => [F.ridge - Math.sin(slope) * len * k, s * Math.cos(slope) * len * k];
    { const [y, zz] = at(0.5); B(F.hx * 2 + 1.1, 0.2, len, thatch, 0, y + 0.12, zz, 0, s * slope); }
    for (let x = -6; x <= 6.1; x += 1.5){ const [y, zz] = at(0.47); B(0.12, 0.14, len * 0.94, timber, x, y - 0.06, zz, 0, s * slope); }
  }

  // ---- what the people who lived here left ----
  const t = F.table; K.box(t.x, t.z, 1.0, 0.52, t.h, timber, { solid: true }).visible = false;
  B(2.1, 0.07, 1.1, timber, t.x, t.h - 0.035, t.z); for (const a of [-1, 1]) for (const b of [-1, 1]) B(0.1, t.h - 0.07, 0.1, timberD, t.x + a * 0.92, (t.h - 0.07) / 2, t.z + b * 0.44);
  for (const [x, zz, ry] of F.chairs){ const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, zz - u * s + v * c];
    B(0.52, 0.06, 0.5, board, x, F.seat - 0.03, zz, ry); for (const a of [-1, 1]) for (const b of [-1, 1]){ const [px, pz] = at(a * 0.21, b * 0.2); B(0.06, b < 0 ? 1.02 : F.seat - 0.06, 0.06, timberD, px, b < 0 ? 0.51 : (F.seat - 0.06) / 2, pz, ry); }
    { const [px, pz] = at(0, -0.2); B(0.42, 0.12, 0.04, board, px, 0.92, pz, ry); B(0.42, 0.08, 0.04, board, px, 0.7, pz, ry); } }   // (no wall to walk into: somebody sits down on them)
  // the table under the window
  K.box(N.x, 4.42, 0.85, 0.36, F.lamp[1], timber).visible = false; B(1.7, 0.06, 0.74, timber, N.x, F.lamp[1] - 0.03, 4.42); for (const a of [-1, 1]) for (const b of [-1, 1]) B(0.08, F.lamp[1] - 0.06, 0.08, timberD, N.x + a * 0.76, (F.lamp[1] - 0.06) / 2, 4.42 + b * 0.28);
  // the bed, with a blanket somebody else folded
  { const { x, z: zz } = F.bed; K.box(x, zz, 0.62, 1.35, 0.42, timberD).visible = false; B(1.24, 0.2, 2.7, timberD, x, 0.28, zz); B(1.12, 0.18, 2.5, sheet, x, 0.44, zz); B(1.16, 0.1, 1.55, cloth, x, 0.51, zz + 0.45); B(0.8, 0.12, 0.42, sheet, x, 0.58, zz - 0.95); B(1.3, 0.95, 0.09, timber, x, 0.48, zz - 1.36); B(1.3, 0.6, 0.09, timber, x, 0.3, zz + 1.36); }
  // the hearth, cold: there is smoke if you light it
  K.box(2.4, -4.62, 1.05, 0.4, 1.35, stone); K.box(2.4, -4.75, 0.7, 0.26, W + 1.6, stoneD); B(1.2, 0.8, 0.3, mat(0x14110e), 2.4, 0.42, -4.3); B(2.5, 0.14, 1.0, timber, 2.4, 1.4, -4.58); B(1.5, 0.08, 0.5, stoneD, 2.4, 0.09, -3.98);
  for (const [x, r, h] of [[1.7, 0.09, 0.2], [2.1, 0.07, 0.26], [3.0, 0.1, 0.16]]) K.deco(new THREE.CylinderGeometry(r, r, h, 10), tin, x, 1.47 + h / 2, -4.5);
  // sacks, a barrel and a shelf by the door
  K.column(-5.85, 4.25, 0.36, 0.95, timberD, { wallKick: false, seg: 12, taper: 1 }); for (const y of [0.2, 0.75]) K.deco(new THREE.TorusGeometry(0.37, 0.025, 6, 16), tin, -5.85, y, 4.25, PI / 2);
  K.box(-5.95, 2.9, 0.4, 0.42, 0.55, cloth).visible = false; for (const [x, y, zz, s] of [[-5.95, 0.26, 3.12, 1], [-5.9, 0.24, 2.6, 0.9], [-5.95, 0.6, 2.86, 0.8]]){ const m = K.deco(new THREE.SphereGeometry(0.36, 10, 7), sheet, x, y, zz, 0, R() * 3); m.scale.multiply(m.position.clone().set(1.05 * s, 0.72 * s, 0.85 * s)); }
  B(0.3, 0.06, 1.9, timber, -6.33, 1.75, -0.4); for (const [zz, h] of [[-1.0, 0.24], [-0.7, 0.16], [-0.1, 0.3], [0.25, 0.18]]) K.deco(new THREE.CylinderGeometry(0.085, 0.095, h, 10), h > 0.2 ? tin : stoneD, -6.33, 1.78 + h / 2, zz);
  B(2.6, 0.02, 1.7, cloth, -0.2, 0.062, 0.1);   // (a rug under the table)

  // ---- outside: the fence down both sides of the track, the gate at the end of it, a tree and the grass nobody cut ----
  for (const s of [-1, 1]) for (let x = 1.6; x < 21; x += 2.6){ const px = D.x + s * x; if (Math.abs(px) > 21) continue; B(0.14, 1.1, 0.14, timberD, px, 0.55, F.gate); B(2.6, 0.09, 0.06, timber, px + s * 1.3, 0.85, F.gate); B(2.6, 0.09, 0.06, timber, px + s * 1.3, 0.45, F.gate); }
  { const x = 8.5, zz = 13; K.deco(new THREE.CylinderGeometry(0.16, 0.34, 4.6, 7), timberD, x, 2.3, zz, 0, 0, 0.08); for (const [a, l, r] of [[0.7, 2.6, 0.9], [2.6, 2.2, -0.8], [4.3, 2.0, 0.6]]) K.deco(new THREE.CylinderGeometry(0.04, 0.11, l, 5), timberD, x + Math.cos(a) * 0.8, 4.4 + l * 0.3, zz + Math.sin(a) * 0.8, 0, a, r); }
  { const p = [], q = seeded(5); for (let i = 0; i < 900; i++){ const x = (q() - 0.5) * 42, zz = 5.9 + q() * 15.5; if (Math.abs(x - D.x) < 1.5) continue; const h = 0.35 + q() * 0.6, a = q() * PI, w = 0.05, lx = (q() - 0.5) * 0.3; p.push(...[x - Math.cos(a) * w, 0, zz - Math.sin(a) * w, x + Math.cos(a) * w, 0, zz + Math.sin(a) * w, x + lx, h, zz + lx].map(v => v * U)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5c6040, roughness: 1, side: THREE.DoubleSide })); m.userData.noBake = m.userData.passThrough = true; m.frustumCulled = false; g.add(m); }

  // ---- what moves ----
  const live = (o) => { o.scale.multiplyScalar(U); o.position.multiplyScalar(U); o.traverse(m => { m.userData.noBake = m.userData.passThrough = true; }); g.add(o); return o; };
  const door = new THREE.Group(); { const put = (w, h, d, m, x, y, zz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, zz); q.castShadow = q.receiveShadow = true; door.add(q); };
    for (let i = 0; i < 5; i++) put(D.w / 5 - 0.015, D.h - 0.04, 0.07, i % 2 ? board : boardD, D.w / 5 * (i + 0.5), D.h / 2, 0); for (const y of [0.45, 1.8]) put(D.w - 0.1, 0.13, 0.05, timberD, D.w / 2, y, -0.055); put(0.05, 0.22, 0.09, tin, D.w - 0.14, 1.1, -0.07); }
  door.position.set(D.x - D.w / 2, 0.03, F.hz + 0.06); live(door);
  const chalk = chalkWall(); chalk.mesh.position.set(F.chalk.x, F.chalk.y, -F.hz + 0.012); live(chalk.mesh);
  const lamp = oilLamp(tin, stoneD); lamp.g.position.set(...F.lamp); live(lamp.g);
  // somebody at the gate, a long way off: a shape against the sky, no more
  const who = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: 0x0c131f }), body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.42, 1.62, 9), dark), hood = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), dark);
  body.position.y = 0.81; hood.position.y = 1.76; hood.scale.set(0.9, 1.15, 1); who.add(body, hood); who.position.set(4.6, 0, F.gate + 1.2); who.visible = false; live(who);
  shared.farm = { door, chalk, lamp, who, shut };
  if (L.later){   // whoever stood out here was taller than you, and counted from the third night
    const marks = chalkWall(); marks.mesh.position.set(F.marks.x, F.marks.y, -F.hz - T * 2 - 0.02); marks.mesh.rotation.y = PI; live(marks.mesh); shared.farm.marks = marks; shared.farm.cell = buildVaelCell(g);
    const p = [], q = seeded(9); for (let i = 0; i < 700; i++){ const x = (q() - 0.5) * 40, zz = -7.4 - q() * 13, h = 0.35 + q() * 0.6, a = q() * PI, w = 0.05, lx = (q() - 0.5) * 0.3; p.push(...[x - Math.cos(a) * w, 0, zz - Math.sin(a) * w, x + Math.cos(a) * w, 0, zz + Math.sin(a) * w, x + lx, h, zz + lx].map(v => v * U)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5c6040, roughness: 1, side: THREE.DoubleSide })); m.userData.noBake = m.userData.passThrough = true; m.frustumCulled = false; g.add(m); shared.farm.cell.over.push(m); return;
  }
  shared.room = { hx: FARM.hx - 0.3, hz: FARM.hz - 0.3 };   // (the lens stays in here with you: engine/camera.js)
}

/* ---------- the chalk: a row of strokes, every fifth across the four before it ---------- */
export function chalkWall(){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 452; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(HOUSE.chalk.w, HOUSE.chalk.h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false })); mesh.receiveShadow = true;
  let shown = -1;
  const stroke = (R, x0, y0, x1, y1, k) => { for (let p = 0; p < 3; p++){ x.beginPath(); x.lineWidth = 6 + R() * 5; x.strokeStyle = 'rgba(244,240,228,' + (0.6 + R() * 0.3) + ')'; const j = () => (R() - 0.5) * 5; x.moveTo(x0 + j(), y0 + j()); x.quadraticCurveTo((x0 + x1) / 2 + j() * 1.6, (y0 + y1) / 2 + j(), x0 + (x1 - x0) * k + j(), y0 + (y1 - y0) * k + j()); x.stroke(); } };
  // n: how many are on it, the last of them as far as it has got (12.4: twelve, and a thirteenth begun)
  return { mesh, get n(){ return shown; }, set(n){
    if (Math.abs(n - shown) < 0.02) return; shown = n; x.clearRect(0, 0, c.width, c.height); x.lineCap = 'round';
    for (let i = 0; i < Math.ceil(n); i++){ const R = seeded(i * 77 + 5), k = Math.min(1, n - i), group = Math.floor(i / 5), row = Math.floor(group / 5), col = group % 5, X = 40 + col * 196, Y = 30 + row * 220, q = i % 5;
      if (q < 4) stroke(R, X + q * 34 + R() * 6, Y + R() * 10, X + q * 34 + R() * 10 - 4, Y + 146 + R() * 16, k); else stroke(R, X - 20, Y + 128, X + 128, Y + 26, k); }
    tex.needsUpdate = true;
  } };
}

/* ---------- the lamp ---------- */
export function oilLamp(tin, dark){
  const g = new THREE.Group(), put = (geo, m, y) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.castShadow = !m.transparent; g.add(q); return q; };
  put(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 16), dark, 0.025); put(new THREE.CylinderGeometry(0.075, 0.1, 0.12, 16), tin, 0.11); put(new THREE.CylinderGeometry(0.045, 0.06, 0.05, 12), dark, 0.19);
  put(new THREE.CylinderGeometry(0.05, 0.07, 0.2, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0.31); put(new THREE.CylinderGeometry(0.03, 0.052, 0.05, 12), tin, 0.43);
  const ring = put(new THREE.TorusGeometry(0.075, 0.008, 6, 20), tin, 0.5); ring.rotation.y = 0.5;
  const core = put(new THREE.ConeGeometry(0.022, 0.1, 8), new THREE.MeshBasicMaterial({ color: 0xffe9b0, toneMapped: false }), 0.27), c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(255,214,140,1)'); f.addColorStop(0.25, 'rgba(255,170,80,.45)'); f.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = f; x.fillRect(0, 0, 64, 64);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 })); halo.position.y = 0.28; halo.scale.setScalar(1.1); g.add(halo);
  core.userData.ownGlow = true;
  // k: how high it burns, 0 out to 1
  return { g, set(k){ core.visible = halo.visible = k > 0.01; core.scale.set(0.6 + k * 0.4, 0.2 + k * 0.9, 0.6 + k * 0.4); halo.material.opacity = Math.min(1, k * 0.7); halo.scale.setScalar(0.35 + k * 0.5); } };
}
