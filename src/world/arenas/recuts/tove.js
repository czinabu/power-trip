// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TOVE's own plan (data/recuts.js CUT_SPOTS.tove), chapter 6 of CROSSED OUT: a corner of the starship graveyard on Jakku at sundown.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture, toLine } from './kit.js';

/* THREE FORKS AND A HOUSE (half-size 52), south to north.
     · the FIELD (z 44…−4): wrecks standing in the sand with open ground wound between them, and at three places in it
       tracks part: hers, and the ones she laid for whoever comes;
     · the YARD (z −4…−17): open ground before the mouth of a hull, where the Empire catches up;
     · the HULL (z −17…−44), 22 m wide under its ribs: her home. A cot, a cold stove, a round window at the back, and a lamp in it, out.
   What the mission moves is handed over as shared.tove: { trails: [[{ foot, mesh, way }]], lamp: { at, set(on) } }. */

/* ---------- a print in the sand ---------- */
function printTex(kind){
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.clearRect(0, 0, 128, 256);
  const rag = (cx, cy, rx, ry, a, rgb = '40,20,24') => { x.fillStyle = 'rgba(' + rgb + ',' + a + ')'; x.beginPath(); for (let i = 0; i <= 30; i++){ const t = i / 30 * Math.PI * 2, k = 1 + 0.07 * Math.sin(i * 2.3 + rx) + 0.05 * Math.sin(i * 4.9); x.lineTo(cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k); } x.fill(); };
  if (kind === 'swept'){   // a broom's long strokes, paler than the crust they broke
    for (let i = 0; i < 90; i++){ const u = (i * 0.618) % 1, y0 = 10 + (i * 37 % 120), l = 60 + (i * 53 % 90), soft = 1 - Math.abs(u * 2 - 1) ** 3, y1 = Math.min(246, y0 + l), q = x.createLinearGradient(0, y0, 0, y1), rgb = i % 3 ? '255,222,182' : '96,52,40', a = (0.12 + 0.2 * Math.abs(Math.sin(i * 12.9))) * soft;
      q.addColorStop(0, 'rgba(' + rgb + ',0)'); q.addColorStop(0.5, 'rgba(' + rgb + ',' + a + ')'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); x.strokeStyle = q; x.lineWidth = 2 + i % 4; const w = 8 + u * 112, k = 10 * Math.sin(i); x.beginPath(); x.moveTo(w, y0); x.quadraticCurveTo(w + k, (y0 + y1) / 2, w + k * 0.4, y1); x.stroke(); }
  } else if (kind === 'drag'){   // a boot pulled along behind the other one
    const g = x.createLinearGradient(0, 40, 0, 256); g.addColorStop(0, 'rgba(40,20,24,.85)'); g.addColorStop(1, 'rgba(40,20,24,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(44, 70); x.lineTo(84, 70); x.lineTo(76, 256); x.lineTo(54, 256); x.fill();
    rag(64, 40, 27, 38, 0.5); rag(64, 40, 21, 31, 0.8);
  } else { rag(64, 84, 34, 56, 0.4); rag(64, 194, 28, 32, 0.4); rag(64, 84, 27, 48, 0.8); rag(64, 194, 21, 25, 0.8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// points along a line of corners, every `gap` metres, with which way it runs there
function along(pts, gap){
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.4), n = Math.floor(curve.getLength() / gap), out = [];
  for (let i = 0; i <= n; i++){ const p = curve.getPointAt(i / n), d = curve.getTangentAt(i / n); out.push({ x: p.x, z: p.z, yaw: Math.atan2(d.x, d.z) }); } return out;
}
function tracks(g, foot, way, R, tex){
  const swept = foot === 'swept', neat = foot === 'neat', bad = foot === 'left' || neat ? 1 : foot === 'right' ? -1 : 0, grp = new THREE.Group();
  const lay = (map, w, l, list) => {
    if (!list.length) return; const geo = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
    list.forEach((p, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, 0.02, p.z), Q.setFromAxisAngle(UP, p.yaw + Math.PI), new THREE.Vector3(1, 1, 1)))); m.renderOrder = 1; m.frustumCulled = false; m.userData.noBake = m.userData.passThrough = m.userData.noAO = true; grp.add(m);
  };
  if (swept) lay(tex.swept, 1.9, 2.5, along(way, 0.95).map((p, i) => ({ ...p, x: p.x + (R() - 0.5) * 0.25, yaw: p.yaw + (i % 2 ? 0.16 : -0.16) })));
  else {
    const J = neat ? 0 : 0.11, a = [], b = [];
    along(way, 0.78).forEach((p, i) => { const s = i % 2 ? 1 : -1, off = 0.2 * s + (R() - 0.5) * J, yaw = p.yaw + (R() - 0.5) * J * 2, q = { x: p.x + Math.cos(p.yaw) * off, z: p.z - Math.sin(p.yaw) * off, yaw }; (s === bad ? b : a).push(q); });   // (your left as you walk along them is +x across)
    lay(tex.boot, 0.3, 0.56, a); lay(tex.drag, 0.42, 0.98, b);
  }
  g.add(grp); return { foot, mesh: grp, way };
}

export function buildToveWreck(L){
  const pal = L.pal || {}, S = CUT_SPOTS.tove, { K, R, F } = recutKit(L, 613), PI = Math.PI, W = S.hall, Z0 = S.mouth[1], Z1 = -44;
  const hull = mat(pal.hull ?? 0xb4b8b4), hullD = mat(pal.hullD ?? 0x7e8288), rust = mat(pal.rust ?? 0xa85c38), sand = mat(pal.sand ?? 0xd4a878, 1), cloth = mat(pal.cloth ?? 0xb8503c, 1, 0, { side: THREE.DoubleSide }), dark = mat(pal.dark ?? 0x3a2c38), wood = mat(0x7a5a44, 0.9), straw = mat(0xd0a860, 1);
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), pic = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => picture(K.deco(geo, m, x, y, z, rx, ry, rz)), blind = (m) => { m.userData.noWindows = true; return m; };
  shared.anchors = { field: [], tents: [], ship: null, shipTop: null, bell: null };
  const ways = S.forks.flatMap(f => f.ways.map(w => w.slice(1))), clear = (x, z, d) => ways.every(w => toLine(w, x, z) > d) && S.forks.every(f => Math.hypot(f.at[0] - x, f.at[1] - z) > d + 1.5) && toLine([[0, 45], [0, 33]], x, z) > d && !(Math.abs(x) < 17 && z < -2 && z > Z0 - 1);

  // ---- the FIELD: plates and drums off the same old battle, never across anybody's tracks ----
  for (const [x, z, l, h, ax] of [[-9, 37, 3.4, 5, 0], [10, 38, 3.2, 4.4, 0], [0, 24, 3.6, 5.4, 1], [9, 19, 3.2, 4.6, 1], [-8, 17, 2.4, 5, 1], [-27, 25, 3.4, 5.4, 1], [33, 27, 3.2, 5, 0], [30, 13, 3.6, 4.6, 1], [15, 11, 3, 5.2, 1], [-22, 3, 3, 4.8, 0], [-40, 4, 3.4, 5, 0],
    [-9, 1.5, 0, 0, 0], [24, -9, 3.4, 4.6, 1], [40, 0, 3.4, 5, 0], [-30, -16, 3.4, 4.8, 1], [-40, -20, 3, 5, 0], [39, -19, 3.4, 5.2, 1], [-42, 30, 3.4, 4.6, 0], [43, 38, 3, 4.6, 1], [-24, 40, 3.6, 4.8, 1], [25, 42, 3.4, 5, 1], [22, -20, 3, 4.2, 0], [-22, -22, 3, 4.4, 0]])
    if (l && clear(x, z, ax ? l * 0.75 + 1 : 2.2)) F.wall([x, z, l, h, ax], { body: R() < 0.35 ? rust : hull, cap: hullD }, { plate: true });
  for (const [x, z, r, h] of [[-13, 31, 1.3, 3.2], [17, 33, 1.5, 3.8], [-34, 14, 1.7, 4.4], [34, 6, 1.6, 4], [-4, 12, 1.2, 3], [20, 4.5, 1.1, 2.6], [-25, -4, 1.4, 3.4], [12, -11, 1.1, 2.8]])
    if (clear(x, z, r + 1.3)){ K.column(x, z, r, h, hullD, { seg: 14, taper: 0.94 }); for (const y of [0.3, 0.62, 0.92]) pic(new THREE.TorusGeometry(r * 1.01, 0.09, 6, 22), rust, x, h * y, z, PI / 2); }
  for (const [x, z, hx, hz] of [[-3, 29, 2.2, 1.6], [28, 34, 3, 2.2], [-34, 34, 3, 2.4], [38, 14, 2.6, 2], [-12, 22, 2, 1.4], [12, 14.6, 2.2, 1.4], [-40, -4, 2.8, 2.2], [-12, 8, 1.8, 1.2], [27, -14, 2.8, 2], [-28, -8, 2, 2.4], [42, -10, 2.4, 2.4], [-36, -30, 3, 2.4], [34, -32, 3.4, 2.4], [-20, -34, 2.4, 3], [20, -38, 2.4, 3]])
    if (clear(x, z, Math.max(hx, hz) + 1)) F.drift(x, z, hx, hz, sand);
  // ribs of the ship these came off, standing right over the first fork, and a fighter with its nose in the ground
  const rib = (x, z, w, h, r, m) => { const pts = []; for (let i = 0; i <= 12; i++){ const u = PI * i / 12; pts.push(new THREE.Vector3(Math.cos(u) * w, Math.sin(u) * h, 0)); } const q = pic(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, r, 7), m, x, 0, z); q.castShadow = true; for (const s of [-1, 1]) solids.push({ x: x + s * w, z, r: r + 0.15, h: 4 }); return q; };
  rib(0, 38.5, 13, 13, 0.6, hullD); rib(1, 31, 15.5, 15, 0.7, hullD); rib(0.5, 14.5, 17.5, 11, 0.55, rust);
  pic(new THREE.CylinderGeometry(0.4, 1.5, 8, 10), hull, 34, 2.4, 19.5, 0.9, 0.4, 0); pic(B(9, 0.2, 2.4), rust, 34.8, 2.6, 18.4, 0.5, 0.4, 0.34); solids.push({ x: 34.4, z: 19, r: 1.7, h: 3.4 });
  for (const f of S.forks.slice(1)) for (const w of f.ways) spot('wreck', w[2][0], 0.2, w[2][1]);

  // ---- the TRACKS ----
  const tex = { boot: printTex('boot'), drag: printTex('drag'), swept: printTex('swept') }, g = shared.arenaGroup;
  const trails = S.forks.map(f => f.ways.map(([foot, ...way]) => tracks(g, foot, way, R, tex)));
  tracks(g, 'left', [[0.6, 45], [-0.4, 40], [0.3, 36], [0, 33.6]], R, tex);

  // ---- the HULL: plate walls under ribs, and enough of a roof to be dark in ----
  const D = (Z0 - Z1) / 2, ZC = (Z0 + Z1) / 2, HIGH = 5.4, body = (x, z, hx, hz, h, m, o) => blind(K.box(x, z, hx, hz, h, m, o));
  for (const s of [-1, 1]){
    body(s * (W + 0.6), ZC, 0.6, D, HIGH, hullD); body(s * (W + 4.2) / 2 + s * 1.2, Z0 + 0.4, (W - 3.2) / 2, 0.5, HIGH, hull);
    for (let z = Z1 + 2; z < Z0; z += 4){ pic(B(0.5, HIGH, 0.6), rust, s * (W - 0.1), HIGH / 2, z); pic(B(0.14, 1.5, 2.9), hull, s * (W - 0.04), 2.1, z + 2); }
    pic(B(0.8, 0.5, D * 2), dark, s * (W - 0.2), 0.25, ZC);
  }
  // the back, with a round window in it
  const [wx, wz] = S.window, SILL = 1.42; body(wx, Z1 - 0.2, W + 1, 0.7, HIGH, hullD);
  const face = Z1 + 0.52, ring = pic(new THREE.TorusGeometry(1.05, 0.16, 8, 32), rust, wx, 2.5, face); ring.castShadow = true;
  pic(new THREE.CircleGeometry(1.0, 32), glow(0xff9a64), wx, 2.5, face + 0.01); pic(new THREE.CircleGeometry(1.0, 32, 0.25, PI - 0.5), glow(0xb0688a), wx, 2.5, face + 0.03); for (const r of [0, PI / 2]) pic(B(0.07, 2, 0.07), dark, wx, 2.5, face + 0.08, 0, 0, r);
  pic(B(2.3, 0.12, 0.62), wood, wx, SILL - 0.06, face + 0.3); for (const s of [-1, 1]) pic(B(0.1, 0.34, 0.4), dark, wx + s * 0.9, SILL - 0.26, face + 0.2);
  // the roof: arches the whole way, plate over half of it
  for (let z = Z1 + 1; z <= Z0 + 0.5; z += 5.2){ const pts = []; for (let i = 0; i <= 12; i++){ const u = PI * i / 12; pts.push(new THREE.Vector3(Math.cos(u) * (W + 0.3), HIGH - 0.4 + Math.sin(u) * 4.4, z)); } pic(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.32, 6), hullD, 0, 0, 0); }
  const shell = mat(pal.hull ?? 0xb4b8b4, 0.9, 0, { side: THREE.DoubleSide }); for (const [z, d, a0, a1] of [[Z1 + 5, 11.5, 0, PI], [Z1 + 15.5, 9, 0.1, 1.15], [Z1 + 15.5, 9, 2.15, PI - 0.05], [Z1 + 23.4, 6.6, 1.3, PI]]){ const q = pic(new THREE.CylinderGeometry(W + 0.5, W + 0.5, d, 20, 1, true, a0 - PI / 2, a1 - a0), shell, 0, HIGH - 0.4, z, PI / 2); q.scale.set(1, 1, 4.6 / (W + 0.5)); q.rotation.set(-PI / 2, 0, 0); q.castShadow = true; }
  // what she lives with: a cot, a stove gone cold, two crates and a bowl, a line of washing, and the broom by the way in
  body(-8.6, -39, 1.1, 2.0, 0.62, wood, { climbable: true }); pic(B(2, 0.2, 3.7), cloth, -8.6, 0.72, -39); pic(B(1.6, 0.22, 0.8), mat(0xd8ccb0, 1), -8.6, 0.88, -40.4);
  K.column(8.4, -40.6, 0.7, 1.3, dark, { wallKick: false, seg: 12 }); pic(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 8), dark, 8.4, 3.5, -40.6); pic(new THREE.CylinderGeometry(0.4, 0.28, 0.24, 14), rust, 8.4, 1.42, -40.6);
  body(5.2, -41.6, 0.7, 0.6, 1.0, wood); pic(new THREE.CylinderGeometry(0.2, 0.12, 0.12, 14), straw, 5.2, 1.06, -41.5); pic(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 10), hullD, 5.6, 1.1, -41.7);
  F.crates(9, -24.5, rust, hullD, -1); F.crates(-9.4, -30.5, hull, rust, 1); body(9.6, -33, 0.8, 1.6, 1.2, rust);
  pic(new THREE.CylinderGeometry(0.02, 0.02, 8, 5), dark, -6.8, 3.2, -33.4, 0, 0, PI / 2); for (const [x, w, h, m] of [[-9, 0.9, 1.4, cloth], [-7.4, 1.1, 1.0, sand], [-5.6, 0.7, 1.2, straw]]) pic(new THREE.PlaneGeometry(w, h), mat(m.color.getHex(), 1, 0, { side: THREE.DoubleSide }), x, 3.2 - h / 2, -33.4);
  pic(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6), wood, 3.9, 1.25, Z0 - 0.5, 0.2, 0, 0.06); pic(new THREE.ConeGeometry(0.34, 0.7, 10), straw, 3.93, 0.36, Z0 - 0.72, 0.2, 0, 0);
  // the YARD: something to stand behind when they come
  for (const [x, z, l, ax] of [[-9.5, -10.5, 2.4, 1], [10, -9, 2.2, 1], [-13.5, -3.5, 2, 0], [15.5, -14.5, 2.2, 1]]) if (ways.every(w => toLine(w, x, z) > 2.6)) F.wall([x, z, l, 1.5, ax], { body: rust, cap: hullD }, { jag: true });

  // ---- the lamp on the sill, out ----
  const lamp = new THREE.Group(), brass = mat(0xb08a48, 0.45, 0.6), cold = mat(0x5a5048, 0.4), lit = glow(0xffdca0); lamp.position.set(wx, SILL, face + 0.34); lamp.userData.noBake = true;
  const part = (geo, m, y) => { const q = picture(new THREE.Mesh(geo, m)); q.position.y = y; q.userData.noBake = true; lamp.add(q); return q; };
  part(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 14), brass, 0.06); const wick = part(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 12), cold, 0.25); part(new THREE.CylinderGeometry(0.06, 0.16, 0.12, 14), brass, 0.44); part(new THREE.TorusGeometry(0.12, 0.016, 6, 18), brass, 0.58); g.add(lamp);
  const set = (on) => { wick.material = on ? lit : cold; };
  shared.tove = { trails, lamp: { at: [wx, SILL + 0.25, face + 0.34], set } };
}
