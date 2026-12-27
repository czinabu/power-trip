// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Story mission arena: SALLOW REACH, a ferry landing nobody uses, on a tidal flat at night (data/after-you.js, data/missions-jedi.js).
//
// (half-size 36.) The house at the south end with its one door, a yard behind a low sea wall, sixty metres of wet mud, and the landing
// at the north end with the missing transport on it, dark. The fight is over the ground between the two (data/front.js sallowYard and
// sallowLanding: the sea wall is your line, the landing's own crates are theirs), so both stand on open ground with cover along them.
//
// The lamps are out when you come. sallowLamps(k) brings them up; the scene that does it is game/after-you.js.

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { arenaKit, seeded } from './kit.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, lattice } from '../shapes.js';
import { spot } from '../spots.js';
import { buildTransport } from './refuge.js';

const PI = Math.PI;
export const SALLOW_SPOTS = {
  pad: [0, 22], ramp: [0, 14.6], hatch: [0, 17.6],
  door: [0, -23.6],                                   // the house's, facing north (+z)
  wall: -8.6,                                         // the sea wall: your line
  lamps: [[-5.2, -21.9, 2.7], [5.2, -21.9, 2.7], [-19, -10.6, 3.3], [19, -10.6, 3.3], [-8.4, 14.6, 3.1], [8.4, 14.6, 3.1], [-27, 4, 3.3], [27, 3, 3.3]],
};
// [x, half width] along the sea wall, with ways through it; and what is in front of the landing, and behind that
const SEA_WALL = [[-24.5, 3.2], [-16, 3], [-8.2, 2.4], [8.2, 2.4], [16, 3], [24.5, 3.2]];
const STACKS = [[-23, 10.4, 1.5, 0.8, 1.2], [-17.4, 9.2, 1.3, 0.8, 1.0], [-11.4, 10.2, 1.5, 0.8, 1.3], [11.4, 10.2, 1.5, 0.8, 1.3], [17.4, 9.2, 1.3, 0.8, 1.0], [23, 10.4, 1.5, 0.8, 1.2],
  [-24, 22.4, 1.6, 0.9, 1.3], [-17.6, 21.4, 1.3, 0.9, 1.1], [-12, 23, 1.2, 0.9, 1.3], [12, 23, 1.2, 0.9, 1.3], [17.6, 21.4, 1.3, 0.9, 1.1], [24, 22.4, 1.6, 0.9, 1.3]];

let LAMPS = null;
// the lamps of the place: 0 out, 1 lit
export function sallowLamps(k){
  if (!LAMPS || LAMPS.k === k) return; LAMPS.k = k;
  LAMPS.bulb.color.setHex(LAMPS.unlit).lerp(LAMPS.lit, k); LAMPS.pane.color.setHex(LAMPS.dark).lerp(LAMPS.lit, k * 0.92);
  LAMPS.pool.opacity = 0.42 * k; for (const m of LAMPS.discs) m.visible = k > 0.01;
}

export function buildSallowArena(L){
  const pal = L.pal || {}, mat = (c, r = 0.9, m = 0.08) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const stone = mat(pal.stone ?? 0x8f948c), stoneD = mat(pal.stoneD ?? 0x666e6e), timber = mat(pal.timber ?? 0x7c6a56), timberD = mat(pal.timberD ?? 0x54483e), metal = mat(pal.metal ?? 0x7e8a92, 0.55, 0.6), crate = mat(pal.crate ?? 0x8a7050), hull = mat(pal.hull ?? 0x5a8078, 0.7, 0.3);
  crate.userData.dressSet = 'cargo';
  const K = arenaKit(), R = seeded(61), S = SALLOW_SPOTS;
  const at = shared.anchors = { house: null, loft: null, walls: [], posts: [], lamps: [], boats: [], piles: [], pal };

  // ---- the FERRY HOUSE: long and low, a loft on one end, a deep porch the length of its front ----
  at.house = K.box(0, -28.2, 9, 4.2, 3.8, timber);
  K.slab(0, -27.2, 9.9, 5.9, 3.8, 4.25);                                  // the roof's edge, out over the porch
  at.loft = K.box(-4.4, -28.4, 4, 3.2, 6.6, timber);
  solids.push({ x: 0, z: -28.2, hx: 8.6, hz: 2.4, h: 5.2, box: true });    // the ridge of it
  at.porch = K.box(0, -22.6, 8.6, 1.5, 0.2, timberD, { climbable: true });
  for (const x of [-8.2, -2.9, 2.9, 8.2]) at.posts.push(K.column(x, -21.5, 0.17, 3.9, timberD, { wallKick: false, seg: 8, taper: 1 }));
  for (const s of [-1, 1]){ at.walls.push({ m: K.box(s * 17.2, -27.4, 7.2, 0.4, 1.9, stoneD), end: true }); at.walls.push({ m: K.box(s * 24.4, -23, 0.4, 4.8, 1.5, stoneD), end: true }); }
  K.box(6.6, -20.6, 1.1, 0.8, 0.95, crate); K.box(-7, -19.6, 0.9, 0.9, 1.0, crate);   // (in the yard, by the porch)
  K.box(-13.4, -17.4, 1.3, 0.8, 1.1, crate); K.box(13.8, -16.8, 1.3, 0.8, 1.1, crate);

  // ---- the SEA WALL, broken where the carts went through ----
  for (const [x, hx] of SEA_WALL) at.walls.push({ m: K.box(x, S.wall, hx, 0.5, 1.15, stone) });

  // ---- the LANDING, the transport on it, and what was being loaded the day the ferries stopped ----
  at.pad = K.box(S.pad[0], S.pad[1], 8.8, 7.2, 0.22, metal, { climbable: true });
  buildTransport(S.pad);
  for (const [x, z, hx, hz, h] of STACKS) K.box(x, z, hx, hz, h, crate);
  for (const s of [-1, 1]) for (const z of [15.4, 28.4]) at.posts.push(K.column(s * 9.6, z, 0.3, 1.5, timberD, { wallKick: false, seg: 8, taper: 0.9 }));

  // ---- between them: a ferry the tide left, mooring piles, a net frame ----
  at.boats.push(K.box(-29.4, 6.4, 2, 5.4, 1.7, hull)); at.boats.push(K.box(29.6, -2, 1.7, 4.4, 1.5, hull));
  for (const b of at.boats){ const { width: w, height: h, depth: d } = b.geometry.parameters; solids.push({ x: b.position.x, z: b.position.z - d * 0.2, hx: w * 0.33, hz: d * 0.13, h: h + 1.15, box: true }); }   // (its wheelhouse)
  for (const [x, z, h] of [[-20.6, 0.6, 2.6], [-21.8, 1.6, 1.8], [20.4, 1.4, 2.4], [4.4, 1.9, 2.2], [-5.4, -0.8, 1.7], [31, 13, 3], [-31.4, 16, 2.6], [30, -14, 2.2], [-31, -12, 2.8], [31.6, 24, 2.4]]) at.piles.push(K.column(x, z, 0.3 + R() * 0.08, h, timberD, { wallKick: false, seg: 8, taper: 0.85 }));
  K.box(-1.6, 1.4, 1.2, 0.7, 0.85, crate); K.box(12.2, 0.2, 1.1, 0.8, 1.0, crate); K.box(-12.8, 0.8, 1.1, 0.8, 0.95, crate);
  for (const [x, z, h] of S.lamps) at.lamps.push({ m: K.column(x, z, 0.12, h, timberD, { wallKick: false, seg: 6, taper: 0.8 }), x, z, h });
  spot('flag', 9.4, 5, -27.5, 0.7);
  shared.templeBrazier = null;
}

/* what is drawn over it once it stands (world/remodel.js) */
export function remodelSallow(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, put, redraw } = K, flat = { flat: true };
  const stone = M(pal.stone), stoneD = M(pal.stoneD), timber = M(pal.timber), timberD = M(pal.timberD), roof = M(pal.roof), metal = M(pal.metal), metalD = M(pal.metalD), stripe = M(pal.stripe), rope = M(pal.rope), rust = M(pal.rust), hull = M(pal.hull), weed = M(pal.weed), dark = G(pal.recess);
  const own = (m) => { m.userData.ownGlow = true; return m; };
  const bulb = own(new THREE.MeshBasicMaterial({ color: pal.unlit, toneMapped: false })), pane = own(new THREE.MeshBasicMaterial({ color: pal.recess })), pool = own(new THREE.MeshBasicMaterial({ color: pal.lamp, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex() }));
  const discs = [];

  // the house: board walls on a stone footing, a steep roof in sheets, a loft with a round window that looks up the reach
  if (at.house){
    const S = K.sheaf(); K.host = at.house;
    S(new THREE.BoxGeometry(18.4, 0.7, 8.8).translate(0, 0.35, 0), stoneD);
    for (let x = -8.6; x <= 8.7; x += 0.86) S(new THREE.BoxGeometry(0.09, 3.1, 0.1).translate(x, 2.2, 4.24), timberD, flat);
    for (const x of [-9, 9]) S(new THREE.BoxGeometry(0.34, 3.8, 0.34).translate(x, 1.9, 4.2), timberD);
    S(gable(9.9, 1.55, 5.9, 0.16).translate(0, 4.2, 1.0), roof);
    for (let x = -9.4; x <= 9.5; x += 1.18) for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.07, 0.07, 6.1).rotateX(s * 0.257).translate(x, 5.03, 1.0 + s * 2.95), metalD, flat);
    // the door, half open, and the light behind it
    S(new THREE.BoxGeometry(2.3, 3.0, 0.24).translate(0, 1.6, 4.24), timberD); S(new THREE.PlaneGeometry(1.7, 2.6).translate(0, 1.42, 4.38), pane, flat);
    S(new THREE.BoxGeometry(0.95, 2.55, 0.09).translate(0.475, 0, 0).rotateY(-1.05).translate(-0.86, 1.42, 4.42), rust);
    for (const x of [-6.4, -4, 4, 6.4]){ S(new THREE.BoxGeometry(1.3, 1.1, 0.14).translate(x, 2.25, 4.26), timberD); S(new THREE.PlaneGeometry(1.0, 0.82).translate(x, 2.25, 4.35), pane, flat); S(new THREE.BoxGeometry(0.06, 0.84, 0.05).translate(x, 2.25, 4.37), timberD, flat); }
    S(new THREE.BoxGeometry(3.4, 0.62, 0.12).translate(0, 3.55, 5.9), timberD);   // (the ferry's board, its name long gone)
    S(new THREE.BoxGeometry(2.6, 0.08, 0.04).translate(0, 3.55, 5.98), rope, flat);
    S(lattice(4.8, 0.7, 0.7, 0.08).rotateZ(PI / 2).translate(8.7, 6.4, -1), metalD); S(new THREE.SphereGeometry(0.28, 10, 8).translate(8.7, 9.1, -1), bulb, flat);
    S.done(0, 0, -28.2);
  }
  if (at.loft){
    const S = K.sheaf(); K.host = at.loft;
    S(gable(4.5, 1.7, 3.8, 0.14).translate(0, 6.6, 0), roof); S(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 18).rotateX(PI / 2).translate(0, 5.7, 3.22), timberD); S(new THREE.CircleGeometry(0.48, 18).translate(0, 5.7, 3.31), pane, flat);
    for (let x = -3.8; x <= 3.9; x += 0.84) S(new THREE.BoxGeometry(0.08, 1.7, 0.08).translate(x, 5.7, 3.22), timberD, flat);
    S.done(-4.4, 0, -28.4);
  }
  K.host = null;
  // the sea wall and the yard's: set stone with a coping, weed up to where the tide comes
  (at.walls || []).forEach((w, i) => {
    const p = K.size(w.m), long = p.width > p.depth, len = (long ? p.width : p.depth) / 2, th = (long ? p.depth : p.width) / 2, S = K.sheaf(); K.host = w.m;
    redraw(w.m, roundBlock(long ? len : th, p.height, long ? th : len, { r: 0.16, batter: 0.09, lip: 0.08, seg: 2 }), w.end ? stoneD : stone);
    for (let u = -len + 0.45; u < len - 0.2; u += 0.92) S(new THREE.BoxGeometry(long ? 0.86 : th * 2 + 0.24, 0.16, long ? th * 2 + 0.24 : 0.86).translate(long ? u : 0, p.height + 0.02, long ? 0 : u), (Math.round(u * 7) + i) % 3 ? stoneD : stone);
    if (!w.end) S(new THREE.BoxGeometry(p.width + 0.1, 0.34, 0.1).translate(0, 0.17, p.depth / 2 + 0.06), weed, flat);
    S.done(w.m.position.x, 0, w.m.position.z);
  });
  K.host = null;
  // the landing: planks over a steel frame, a yellow edge worn to nothing
  if (at.pad){
    const S = K.sheaf(), [px, pz] = SALLOW_SPOTS.pad;
    for (let z = -6.9; z <= 7; z += 0.62) S(new THREE.BoxGeometry(17.2, 0.03, 0.54).translate(0, 0.235, z), Math.round(z * 10) % 4 ? timber : timberD, flat);
    for (const s of [-1, 1]) for (let z = -6.4; z < 7; z += 1.7) S(new THREE.BoxGeometry(0.3, 0.035, 1.0).translate(s * 8.45, 0.24, z), stripe, flat);
    S.done(px, 0, pz);
  }
  // two boats on their keels, higher at the bow
  (at.boats || []).forEach((b, i) => { const p = K.size(b); K.host = b; redraw(b, boat(p.width / 2, p.height, p.depth / 2), hull); const S = K.sheaf(), x = b.position.x, z = b.position.z;
    S(new THREE.BoxGeometry(p.width * 0.62, 1.1, p.depth * 0.24).translate(0, p.height + 0.5, -p.depth * 0.2), i ? rust : timber); S(new THREE.BoxGeometry(p.width * 0.7, 0.12, p.depth * 0.28).translate(0, p.height + 1.1, -p.depth * 0.2), roof);
    S(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 6).translate(0, p.height + 2.2, p.depth * 0.12), timberD); S.done(x, 0, z); });
  K.host = null;
  { const S = K.sheaf(); for (const q of at.piles || []){ const p = K.size(q); S(new THREE.TorusGeometry(0.36, 0.07, 6, 12).rotateX(PI / 2).translate(q.position.x, p.height * 0.72, q.position.z), rope); S(new THREE.CylinderGeometry(0.37, 0.4, 0.4, 8).translate(q.position.x, 0.2, q.position.z), weed, flat); } S.done(); }
  // the lamps: a hooded lantern on each post, and the light it will throw on the mud
  for (const l of at.lamps || []){
    const S = K.sheaf(); K.host = l.m; S(new THREE.ConeGeometry(0.36, 0.26, 8).translate(0, l.h + 0.42, 0), metalD); S(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 8).translate(0, l.h + 0.14, 0), bulb, flat); S.done(l.x, 0, l.z); K.host = null;
    const d = put(new THREE.PlaneGeometry(11, 11).rotateX(-PI / 2), pool, l.x, 0.05, l.z, flat); d.castShadow = d.receiveShadow = false; d.visible = false; d.renderOrder = 1; d.userData.noBake = true; discs.push(d);
  }
  LAMPS = { bulb, pane, pool, discs, unlit: pal.unlit, dark: pal.recess, lit: new THREE.Color(pal.lamp), k: 0 };
}

let _glow = null;
function glowTex(){ if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); _glow = new THREE.CanvasTexture(c); return _glow; }
// a pitched roof, its ridge along x: half length, rise, half depth, thickness
function gable(hx, rise, hz, t){ const s = new THREE.Shape(); s.moveTo(-hz, 0); s.lineTo(0, rise); s.lineTo(hz, 0); s.lineTo(hz, -t); s.lineTo(-hz, -t); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: hx * 2, bevelEnabled: false }).translate(0, 0, -hx).rotateY(PI / 2); }
// a flat-bottomed ferry: broad, a blunt bow (+z), sides that lean out
function boat(hx, h, hz){
  const p = [], q = (z, k, y0) => [[-hx * k * 0.78, y0, z], [hx * k * 0.78, y0, z], [hx * k, h * (1 + (z > hz * 0.6 ? 0.16 : 0)), z], [-hx * k, h * (1 + (z > hz * 0.6 ? 0.16 : 0)), z]];
  const L = [q(-hz, 0.86, 0.1), q(-hz * 0.6, 1, 0), q(hz * 0.55, 1, 0), q(hz * 0.98, 0.62, 0.5)], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++){ const m = (k + 1) % 4; quad(L[i][k], L[i][m], L[i + 1][m], L[i + 1][k]); }
  quad(L[0][3], L[0][2], L[0][1], L[0][0]); quad(L[3][0], L[3][1], L[3][2], L[3][3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  g.translate(0, -h / 2, 0); return g;
}
