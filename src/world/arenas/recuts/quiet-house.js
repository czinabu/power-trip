// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET HOUSE's own plan (data/recuts.js CUT_SPOTS.house), chapter 7 of CROSSED OUT: the cedar forest of Thane, at the end of spring.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { solidsChanged } from '../../collision.js';
import { skin } from '../../dress.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture, toLine } from './kit.js';

/* TWO PLACES AND A HEDGE BETWEEN THEM (half-size 48), north to south.
     · the HOUSE (z −44…−10, on a step 2.7 high): a walled garden with a spring, a ring of raked gravel and a long low house. A gate in its
       south wall, a shelf beside it, and over the wall a gallery whose shutters are closed;
     · the PATH along the outside of the wall, from the west, and a hedge along the edge of the step, let grow;
     · the VILLAGE (z 9…47), down six stairs through a hurdle in the hedge: seven houses, burned last winter. Chimneys, and one cellar.
   What the mission moves is handed over as shared.house: { gate, hurdle, shutters, hatch: { open(k) }, bowl, hilt, shelf: at, bar(on) }. */
export function buildQuietHouse(L){
  const took = L.cut === 'keeper';   // (chapter 8: the first hilt is off the shelf, and the ring's stones are moved for a duel)
  const pal = L.pal || {}, S = CUT_SPOTS.house, Y = S.top, E = S.edge, [, GZ] = S.gate;
  const stone = mat(0xb8b4a4, 0.95, 0, { flatShading: true }), stoneD = mat(0x8c8a7e, 0.97, 0, { flatShading: true }), lime = mat(0xdcd6c6, 0.96), wood = mat(0x8a6a4a), woodD = mat(0x5c4634), shingle = mat(0x6c6a5e, 1, 0, { flatShading: true });
  const bark = mat(pal.bark ?? 0x8e705c, 1), leaf = mat(0x3e6c50, 1, 0, { flatShading: true }), leafL = mat(0x4e6e4c, 1, 0, { flatShading: true }), hedge = mat(0x46663e, 1, 0, { flatShading: true }), hedgeL = mat(0x5e7e4c, 1, 0, { flatShading: true });
  const char = mat(0x2c2826, 1), charL = mat(0x4a4440, 1, 0, { flatShading: true }), soot = mat(0x6e6862, 1, 0, { flatShading: true }), steel = mat(0xa8adb2, 0.4, 0.8), brass = mat(0xa8884c, 0.5, 0.6), gravel = mat(0xd6d0be, 1), water = mat(0x7a9aa0, 0.2, 0.1), paper = mat(0xd8ccae, 0.95), dark = glow(0x1c1814), paleIn = glow(0xe8dcc0);
  const { K, R, H, terrace, edging, stairs } = recutKit(L, 733);
  const at = shared.anchors = { walls: [], posts: [], fires: [], trees: [] }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
  const pic = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => picture(K.deco(geo, m, x, y, z, rx, ry, rz));
  const on = (x, z, hx, hz, h, m, o) => { const b = K.box(x, z, hx, hz, h, m, { y: Y, ...o }); if (m === wood || m === woodD) solids.at(-1).matter = 'wood'; return b; };   // (limewash: none of the holdfast's moss on it)
  // something that opens: a leaf on a hinge and the solid that goes with it
  const door = (leaves, solid) => { solids.push(solid); for (const l of leaves) l.m.userData.noBake = true; return { k: 0, open(k){ this.k = k; for (const l of leaves){ l.m.rotation[l.axis || 'y'] = l.by * k; l.m.updateMatrix(); l.m.updateMatrixWorld(true); } const i = solids.indexOf(solid); if (k > 0.5 && i >= 0) solids.splice(i, 1); else if (k <= 0.5 && i < 0) solids.push(solid); else return; solidsChanged(); } }; };

  // ---- the STEP, and the stairs down from the hurdle ----
  terrace(-H, H, -H, E, Y, stoneD); edging(-H, H, -H, E, Y, stone, { sides: 's', len: 2.4 }); stairs(0, E, 0, 1, 2.6, Y, 0, stone);
  const lay = (x0, x1, z0, z1, m, y = 0.012) => { const p = pic(box(x1 - x0, 0.04, z1 - z0), m, (x0 + x1) / 2, Y + y, (z0 + z1) / 2); p.receiveShadow = true; return p; };
  lay(-H, H, -H, E - 0.5, mat(0x7c8c54, 1)); const earth = mat(0xa89a7c, 1);
  // the path along the wall, and the short one in: flags with the grass between them
  for (let x = -45; x < 3; x += 1.7) for (let k = 0; k < 2; k++) if (R() > 0.12) pic(new THREE.CylinderGeometry(0.62 + R() * 0.2, 0.66, 0.06, 6 + (R() * 3 | 0)), R() < 0.5 ? stone : stoneD, x + R() * 0.5, Y + 0.03, -5.2 + k * 1.5 + R() * 0.4, 0, R() * 3, 0).receiveShadow = true;
  for (let z = -30; z < 1.6; z += 1.5) for (const k of [-0.7, 0.7]) pic(cyl(0.6, 0.64, 0.06, 7), R() < 0.5 ? stone : stoneD, k + R() * 0.3, Y + 0.035, z, 0, R() * 3, 0).receiveShadow = true;

  // ---- the garden WALL, its gate and the shelf ----
  const wall = (x0, x1, z0, z1, h = 3.4) => { on((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, h, lime); pic(box(x1 - x0 + 0.36, 0.2, z1 - z0 + 0.36), shingle, (x0 + x1) / 2, Y + h + 0.08, (z0 + z1) / 2); };
  wall(-20, -1.9, GZ - 0.35, GZ + 0.35); wall(1.9, S.gallery.x[0], GZ - 0.35, GZ + 0.35); wall(S.gallery.x[1], 20, GZ - 0.35, GZ + 0.35);
  for (const s of [-1, 1]) wall(s * 20 - 0.35, s * 20 + 0.35, -44, GZ - 0.35); wall(-20, 20, -44.7, -44);
  for (const s of [-1, 1]){ on(s * 2.1, GZ, 0.34, 0.5, 4.3, woodD); } pic(box(6.4, 0.34, 1.6), woodD, 0, Y + 4.4, GZ); pic(box(7.0, 0.22, 2.4), shingle, 0, Y + 4.68, GZ);
  const leafG = (s) => { const g = new THREE.Group(); g.position.set(s * 1.76, Y, GZ - 0.05); const l = new THREE.Mesh(box(1.74, 3.9, 0.16), wood); l.position.set(-s * 0.87, 1.97, 0); l.castShadow = l.receiveShadow = true; g.add(l);
    for (const y of [0.7, 2.0, 3.3]){ const b = new THREE.Mesh(box(1.7, 0.16, 0.24), woodD); b.position.set(-s * 0.87, y, 0); g.add(b); } g.traverse(o => { o.userData.noBake = true; }); shared.arenaGroup.add(g); return { m: g, by: -s * 1.75 }; };
  const gate = door([leafG(-1), leafG(1)], { x: 0, z: GZ, hx: 1.8, hz: 0.24, y0: Y, h: Y + 4.2, box: true });
  // what the winter left on the outside of it: hands, in soot, as high as people reach and as low as children do
  { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
    for (let i = 0; i < 34; i++){ const u = 40 + (i * 0.618 % 1) * 432, child = i % 5 === 3, v = child ? 330 + R() * 90 : 120 + R() * 170, r = child ? 9 : 15, a = 0.34 + R() * 0.4, t = (R() - 0.5) * 0.9; x.save(); x.translate(u, v); x.rotate(t); x.fillStyle = x.strokeStyle = 'rgba(28,22,20,' + a + ')'; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 0, r * 0.82, r, 0, 0, 7); x.fill();
      for (let f = 0; f < 5; f++){ const b = f === 4 ? (i % 2 ? 1.5 : -1.5) : (f - 1.5) * 0.27; x.lineWidth = r * 0.36; x.beginPath(); x.moveTo(Math.sin(b) * r * 0.7, -Math.cos(b) * r * 0.7); x.lineTo(Math.sin(b) * r * (f === 4 ? 1.5 : 2), -Math.cos(b) * r * (f === 4 ? 1.5 : 2)); x.stroke(); }
      if (i % 3 === 0){ const q = x.createLinearGradient(0, 0, 0, r * 4); q.addColorStop(0, 'rgba(28,22,20,' + a * 0.7 + ')'); q.addColorStop(1, 'rgba(28,22,20,0)'); x.fillStyle = q; x.fillRect(-r * 0.7, 0, r * 1.4, r * 4); } x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    [-1, 1].forEach((s, i) => { const geo = new THREE.PlaneGeometry(1.72, 3.6), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * 0.5 + (i ? 0.5 : 0)); const h = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); h.position.set(-s * 0.87, 1.95, 0.135); h.userData.noBake = h.userData.passThrough = true; h.renderOrder = 1; gateLeaf(i).add(h); }); }
  function gateLeaf(i){ return shared.arenaGroup.children.filter(o => o.isGroup && Math.abs(o.position.z - (GZ - 0.05)) < 0.01 && Math.abs(Math.abs(o.position.x) - 1.76) < 0.01)[i]; }
  // the shelf: eleven hilts nobody came back for, and room for one more
  const [sx, sz] = S.shelf; pic(box(3.4, 0.12, 0.5), wood, sx, Y + 1.62, sz - 0.5); for (const s of [-1.5, 0, 1.5]) pic(box(0.1, 0.4, 0.4), woodD, sx + s, Y + 1.42, sz - 0.55); pic(box(3.8, 0.12, 1.1), shingle, sx, Y + 3.0, sz - 0.55, 0.2);
  for (let i = took ? 1 : 0; i < 11; i++){ const x = sx - 1.5 + i * 0.26, h = 0.26 + (i * 7 % 5) * 0.025; pic(cyl(0.035, 0.045, h, 8), i % 3 ? steel : brass, x, Y + 1.68 + h / 2, sz - 0.48, 0.03, 0, (R() - 0.5) * 0.1); pic(cyl(0.052, 0.052, 0.05, 8), i % 2 ? woodD : brass, x, Y + 1.72, sz - 0.48); }
  const hilt = pic(cyl(0.05, 0.06, 0.42, 10), steel, sx + 1.42, Y + 1.89, sz - 0.44); hilt.userData.noBake = true; hilt.visible = false;

  // ---- the GALLERY over the wall: a floor to stand on, a roof, and three shutters ----
  { const [x0, x1] = S.gallery.x, [z0] = S.gallery.z, U = S.gallery.up, m = (x0 + x1) / 2, w = (x1 - x0) / 2, F = Y + U;
    on(m, (z0 + GZ - 0.35) / 2, w, (GZ - 0.35 - z0) / 2, U, wood, { climbable: true, step: true }); for (let i = 0; i < 10; i++) on(x1 - 0.8 - i * 1.15, z0 - 0.9, 0.58, 0.9, U - 0.44 * i - 0.04, wood, { climbable: true, step: true });   // (up its garden side, from the west)
    K.box(m, GZ, w, 0.35, U + 1.3, lime, { y: Y }); K.slab(m, GZ, w, 0.3, F + 1.3, F + 3.6);   // (the wall below the sills; the openings are looked through, not climbed through)
    const n = 3, bay = (x1 - x0) / n; for (let i = 0; i <= n; i++) pic(box(0.7, 2.3, 0.7), lime, x0 + i * bay, F + 2.4, GZ); pic(box(x1 - x0 + 0.7, 0.6, 0.7), lime, m, F + 3.4, GZ); pic(box(x1 - x0 + 1.6, 0.22, 4.6), shingle, m, F + 3.9, GZ - 1.3, -0.12);
    for (const x of [x0 + 0.2, x1 - 0.2]) on(x, z0 + 0.2, 0.14, 0.14, U + 3.4, woodD);
    const lids = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]){ const x = x0 + (i + 0.5) * bay, hw = bay / 2 - 0.35, geo = box(hw, 1.8, 0.1).translate(-s * hw / 2, 0, 0), l = K.deco(geo, wood, x + s * hw, F + 2.2, GZ - 0.36); l.castShadow = false; lids.push({ m: l, by: -s * 2.6 }); }
    const all = lids.map((l, i) => ({ l, i })), one = (n) => all.filter(q => (q.i >> 1) === n).map(q => q.l); shared.house = { shutters: [0, 1, 2].map(n => ({ k: 0, open(k){ this.k = k; for (const l of one(n)){ l.m.userData.noBake = true; l.m.rotation.y = l.by * k; l.m.updateMatrix(); l.m.updateMatrixWorld(true); } } })) }; for (const l of lids) l.m.userData.noBake = true;
    at.gallery = [m, F]; }

  // ---- the GARDEN: a spring, a ring, rows of something green, and nobody hurrying ----
  const [px, pz] = S.spring; K.column(px, pz, 1.25, Y + 0.95, stone, { seg: 12, taper: 1, wallKick: false }); pic(cyl(1.02, 1.02, 0.05, 14), water, px, Y + 0.97, pz); pic(box(0.5, 1.9, 0.5), stoneD, px + 1.5, Y + 0.95, pz); pic(box(1.1, 0.1, 0.24), woodD, px + 1.0, Y + 1.66, pz, 0, 0, 0.12); spot('drip', px, Y + 1, pz);
  const [rx, rz] = S.ring; pic(cyl(5.3, 5.3, 0.05, 40), gravel, rx, Y + 0.05, rz).receiveShadow = true; for (let i = 1; i < 6; i++) pic(new THREE.TorusGeometry(i * 0.92, 0.035, 4, 48).rotateX(Math.PI / 2), stoneD, rx, Y + 0.085, rz); const [ox, oz] = took ? [-6.6, 2.6] : [0, 0]; pic(new THREE.IcosahedronGeometry(0.62, 1), stoneD, rx + ox, Y + 0.3, rz + oz); pic(new THREE.IcosahedronGeometry(0.34, 1), stone, rx + ox + 0.7, Y + 0.18, rz + oz + 0.3);
  pic(cyl(0.5, 0.56, 0.5, 9), stoneD, S.seat[0], Y + 0.25, S.seat[1]);   // (the seat that is always left empty)
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++){ const x = 5.4 + i * 1.35, z = -18 - r * 1.7; if (Math.hypot(x - 10, z + 29) < 3.4 || x > 18) continue; pic(new THREE.IcosahedronGeometry(0.3 + R() * 0.14, 0), R() < 0.6 ? leafL : leaf, x, Y + 0.18, z, R() * 3, R() * 3, 0); }
  for (let r = 0; r < 5; r++) lay(4.8, 17.4, -18.4 - r * 1.7, -17.6 - r * 1.7, earth, 0.03);
  for (const [x, z] of [[-16, -14.5], [16.6, -36]]){ skin(K.column(x, z, 0.42, Y + 5, bark, { seg: 8, taper: 0.7 }), 'set-trunk'); for (let i = 0; i < 6; i++) pic(new THREE.IcosahedronGeometry(1.3 + R() * 0.5, 1), i % 2 ? leafL : leaf, x + (R() - 0.5) * 2.8, Y + 5 + R() * 1.6, z + (R() - 0.5) * 2.8).castShadow = true; }   // two old fruit trees
  // the HOUSE: long and low, deep eaves, every blind half down
  on(0, -38.6, 13, 4.2, 3.6, lime, {}); pic(box(29, 0.3, 11.4), shingle, 0, Y + 3.86, -38.4); pic(new THREE.CylinderGeometry(0.4, 6.3, 2.4, 4, 1).rotateY(Math.PI / 4).scale(2.7, 1, 0.92), shingle, 0, Y + 5.1, -38.4).castShadow = true;
  lay(-14, 14, -34.4, -32.2, wood, 0.12); for (let i = -4; i <= 4; i++) if (i) pic(box(0.2, 3.6, 0.2), woodD, i * 3.2, Y + 1.8, -32.6);
  pic(box(2.2, 2.9, 0.1), woodD, 0, Y + 1.5, -34.36); pic(box(1.9, 2.7, 0.06), paleIn, 0, Y + 1.42, -34.3); for (const s of [-1, 1]) for (const x of [3.4, 6.4, 9.6]){ pic(box(1.9, 1.5, 0.08), dark, s * x, Y + 1.9, -34.36); pic(box(1.8, 0.8, 0.08), paper, s * x, Y + 2.2, -34.3); }

  // ---- the HEDGE along the edge, let grow, and the hurdle in it ----
  for (const s of [-1, 1]){ K.box(s * 25.2, 2.2, 22.8, 0.8, 1.9, hedge, { y: Y }); for (let x = 3; x < H; x += 1.05) for (let k = 0; k < 2; k++) pic(new THREE.IcosahedronGeometry(0.62 + R() * 0.26, 0), R() < 0.5 ? hedge : hedgeL, s * x, Y + 0.6 + k * 0.9 + R() * 0.2, 2.2 + (R() - 0.5) * 0.7, R() * 3, R() * 3, 0).castShadow = k > 0; }
  K.slab(-25.2, 2.2, 22.8, 0.7, Y + 1.9, Y + 9); K.slab(25.2, 2.2, 22.8, 0.7, Y + 1.9, Y + 9);   // (nobody jumps it: it is opened)
  { const g = new THREE.Group(); g.position.set(-2.3, Y, 2.2); for (let i = 0; i < 9; i++){ const p = new THREE.Mesh(cyl(0.05, 0.06, 2.1 + (i % 3) * 0.1, 6), woodD); p.position.set(0.2 + i * 0.52, 1.05, 0); g.add(p); } for (let i = 0; i < 6; i++){ const b = new THREE.Mesh(box(4.5, 0.12, 0.09), i % 2 ? wood : bark); b.position.set(2.3, 0.35 + i * 0.3, i % 2 ? 0.05 : -0.05); g.add(b); } g.traverse(o => { o.userData.noBake = true; o.castShadow = true; }); shared.arenaGroup.add(g);
    shared.house.hurdle = door([{ m: g, by: 1.5 }], { x: 0, z: 2.2, hx: 2.4, hz: 0.3, y0: Y, h: Y + 9, box: true }); }

  // ---- the VILLAGE. Footings, black beams, and chimneys, because stone doesn't burn ----
  const keep = [[[[0, 6], [0, 47]], 4.2], [[[0, 23], S.hatch], 2.4], [[[0, 31], [-13, 32]], 2.2]];
  const ruin = (x, z, hw, hd, side, o = {}) => {   // side: which way its door is, -1 west, 1 east
    const part = (cx, cz, hx, hz, h) => at.walls.push(K.box(cx, cz, hx, hz, h, R() < 0.5 ? soot : charL)), run = (alongX, fixed, a, b, gap) => { const n = Math.max(2, Math.round((b - a) / 1.9)), l = (b - a) / n; for (let i = 0; i < n; i++){ const t = a + (i + 0.5) * l; if (gap && Math.abs(t - gap) < 1.5) continue; const h = 0.7 + R() * 1.5; alongX ? part(t, fixed, l / 2, 0.3, h) : part(fixed, t, 0.3, l / 2, h); } };
    run(true, z - hd, x - hw, x + hw); run(true, z + hd, x - hw, x + hw); run(false, x + side * hw, z - hd, z + hd, z); run(false, x - side * hw, z - hd, z + hd);
    const cx = x - side * (hw - 0.8), cz = z + (o.chim ?? 0.4) * hd; K.box(cx, cz, 0.7, 0.8, 4.6 + R() * 1.6, stoneD); pic(box(1.0, 0.7, 0.5), dark, cx + side * 0.62, 0.55, cz, 0, Math.PI / 2, 0);
    pic(box(hw * 2 - 0.6, 0.05, hd * 2 - 0.6), char, x, 0.03, z).receiveShadow = true;
    for (let i = 0; i < 4; i++) pic(box(0.26, 0.26, 2.6 + R() * 2.4), char, x + (R() - 0.5) * hw * 1.2, 0.5 + R() * 0.8, z + (R() - 0.5) * hd * 1.1, 0.3 + R() * 0.5, R() * 3, 0).castShadow = true;
    for (const s of [-1, 1]) if (R() > 0.3) pic(box(0.24, 2.8 + R(), 0.24), char, x + side * hw, 1.5, z + s * (hd - 0.3), 0, 0, (R() - 0.5) * 0.2).castShadow = true;
    for (let i = 0; i < 5; i++) pic(new THREE.ConeGeometry(0.1, 0.5 + R() * 0.3, 4), leafL, x + (R() - 0.5) * hw * 1.7, 0.25, z + (R() - 0.5) * hd * 1.7, 0.1, R() * 3, 0);   // (and what comes up through it in spring)
  };
  ruin(-12.6, 14.6, 4.4, 3.6, 1); ruin(12, 14.4, 4.2, 3.4, -1, { chim: -0.4 }); ruin(-24.6, 24, 4.6, 4, 1); ruin(-14.4, 41, 4.2, 3.4, 1); ruin(14, 41.4, 4.4, 3.4, -1); ruin(29, 15.5, 4, 3.8, -1); ruin(32, 37, 4.4, 4, -1);
  // a door by itself, still shut, with the nights chalked beside it
  { const [x, z] = S.signs[0]; pic(box(0.2, 2.7, 1.3), char, x - 0.62, 1.35, z); for (const s of [-1, 1]) pic(box(0.34, 3.0, 0.22), charL, x - 0.62, 1.5, z + s * 0.78); pic(box(0.36, 0.28, 1.9), charL, x - 0.62, 3.0, z); solids.push({ x: x - 0.62, z, hx: 0.2, hz: 0.9, h: 3, box: true });
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.strokeStyle = 'rgba(240,236,224,.9)'; q.lineWidth = 5; q.lineCap = 'round'; for (let i = 0; i < 9; i++){ const u = 16 + (i % 5) * 21, v = i < 5 ? 14 : 72; q.beginPath(); q.moveTo(u, v); q.lineTo(u + (i % 2 ? 3 : -2), v + 40); q.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    pic(new THREE.PlaneGeometry(0.9, 0.9).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), x - 0.505, 1.7, z); }
  // the well, and a line of buckets that stops before it gets anywhere
  { const [x, z] = S.signs[1]; K.column(-17.6, 33, 1.2, 0.95, stoneD, { seg: 10, taper: 1, wallKick: false }); pic(cyl(0.9, 0.9, 0.05, 10), dark, -17.6, 0.96, 33); for (let i = 0; i < 6; i++){ const k = i / 5, bx = -15.8 + (x + 0.6 + 15.8) * k, bz = 32.7 + (z - 32.7) * k, down = i === 2 || i === 5; pic(cyl(0.3, 0.24, 0.46, 9), i % 2 ? wood : steel, bx, down ? 0.24 : 0.23, bz + (R() - 0.5) * 0.3, down ? 1.5 : 0, R() * 3, 0).castShadow = true; } }
  // what the Empire nailed up
  { const [x, z] = S.signs[2]; for (const s of [-0.6, 0.6]) pic(box(0.14, 2.7, 0.14), woodD, x + 0.5, 1.35, z + s); pic(box(0.1, 1.5, 1.5), wood, x + 0.46, 1.9, z).castShadow = true; solids.push({ x: x + 0.5, z, hx: 0.12, hz: 0.75, h: 2.7, box: true });
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#e2dccb'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#23262c'; q.fillRect(0, 0, 256, 40); q.fillStyle = '#e2dccb'; q.beginPath(); q.arc(128, 20, 13, 0, 7); q.fill(); q.fillStyle = '#23262c'; for (let i = 0; i < 4; i++) q.fillRect(28, 64 + i * 20, 200 - (i * 37 % 60), 9); q.fillStyle = '#9c2a22'; q.fillRect(28, 158, 130, 24); q.fillStyle = '#23262c'; for (let i = 0; i < 7; i++) q.fillRect(16 + i * 33, 206, 2, 50);   // (the strips to tear off, all seven of them)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; pic(new THREE.PlaneGeometry(1.25, 1.3).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, color: 0xd8d4cc }), x + 0.4, 1.92, z); }
  // the MILL: the biggest of them, and a hatch down to its cellar on the lane side
  { const [x, z] = S.mill, [hx, hz] = S.hatch; ruin(x + 2.6, z, 4.6, 4.4, -1, { chim: 0.5 }); pic(new THREE.TorusGeometry(2.3, 0.2, 5, 18), char, x + 7.7, 2.2, z, 0, Math.PI / 2, 0); for (let i = 0; i < 4; i++) pic(box(0.16, 4.4, 0.2), char, x + 7.7, 2.2, z, i * Math.PI / 4, 0, 0);
    for (const s of [-1, 1]) K.box(hx + 1.6, hz + s * 1.35, 1.2, 0.22, 0.5, stoneD); pic(box(2.3, 0.04, 2.4), dark, hx + 1.6, 0.05, hz); solids.push({ x: hx + 1.6, z: hz, hx: 1.2, hz: 1.13, h: 0.48, box: true, climbable: true, step: true }); const lid = new THREE.Group(); lid.position.set(hx + 2.8, 0.42, hz); const l = new THREE.Mesh(box(2.4, 0.14, 2.4), charL); l.position.set(-1.2, 0, 0); l.castShadow = true; lid.add(l); lid.traverse(o => { o.userData.noBake = true; }); shared.arenaGroup.add(lid); lid.rotation.z = 0;
    shared.house.hatch = { k: 0, open(k){ this.k = k; lid.rotation.z = -1.9 * k; lid.updateMatrix(); lid.updateMatrixWorld(true); } }; }
  // low walls and heaps to fight round, clear of the lane
  for (const [x, z, hx, hz] of [[-5.6, 21.6, 1.6, 0.35], [6.2, 20.6, 1.3, 0.35], [-6, 37, 0.35, 1.5], [6.4, 33.4, 1.4, 0.35], [-20, 15, 0.35, 1.8], [22, 23, 1.7, 0.35], [-26, 34, 1.7, 0.35], [24, 43, 0.35, 1.6]]) at.walls.push(K.box(x, z, hx, hz, 1.0 + R() * 0.3, R() < 0.5 ? soot : stoneD));
  spot('wreck', 14, 1.5, 28); spot('wreck', -14, 1.5, 41);

  // ---- the CEDARS, on the step and below it ----
  const open = (x, z) => z < E ? z > -9.6 && z < 1.4 || Math.abs(x) < 22.4 && z < 0 : keep.some(([pts, w]) => toLine(pts, x, z) < w + 0.8);
  let n = 0; for (let i = 0; i < 520 && n < 34; i++){
    const x = (R() * 2 - 1) * (H - 1.6), z = (R() * 2 - 1) * (H - 1.6), up = z < E; if (open(x, z) || !up && Math.abs(x) < 34 && z < 46 && n % 3 || solids.some(c => c.h > (up ? Y : 0) + 0.5 && (c.box ? Math.abs(x - c.x) < c.hx + 1.9 && Math.abs(z - c.z) < c.hz + 1.9 : Math.hypot(x - c.x, z - c.z) < c.r + 2.6))) continue;
    const r = 0.5 + R() * 0.3, base = up ? Y : 0, h = base + 14 + R() * 6, cr = 2.3 + R(); skin(K.column(x, z, r, h, bark, { seg: 8, taper: 0.7 }), 'set-trunk');
    at.trees.push({ low: K.deco(new THREE.ConeGeometry(cr, 4.8, 8), R() < 0.5 ? leaf : leafL, x, h + 1, z), high: K.deco(new THREE.ConeGeometry(cr * 0.74, 3.6, 8), leafL, x, h + 3.4, z), r: cr, y: h - 1.4, h: 7.4 }); n++; if (n % 3 === 0) spot('tree', x, base + 8, z, 1.2);
  }
  for (let a = 0; a < Math.PI * 2; a += 0.15){
    const d = (H + 3 + R() * 4) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 13 + R() * 7, r = 3.4 + R(); if (Math.abs(x) < 7 && z > 0) continue;
    K.deco(cyl(0.6, 0.8, h, 7), bark, x, h / 2, z); at.trees.push({ low: K.deco(new THREE.ConeGeometry(r, 7, 8), R() < 0.5 ? leaf : leafL, x, h + 1.5, z), r, y: h - 4, h: 10 });
  }
  Object.assign(shared.house, { gate, hilt, shelf: [sx + 1.42, Y + 1.89, sz - 0.44], top: Y });
}
