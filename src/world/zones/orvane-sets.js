// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SALT FLATS' SET PIECES: what world/zone-stream.js puts down whole, once, with the arena, and never drops: the town, the wreck, the
   salt works, the mirror, the long bones and the loose stones. A town on open salt is seen from everywhere, so there is nothing to win by
   building it street by street.
     · SALT HOLLOW is the very town of the Mandalorian's story: the same builder (arenas/outpost.js), pulled apart to a size
       of its own (TOWN_WIDE), and the same look (arenas/outpost-look.js). Change it there and it changes here;
     · THE WRECK is the prologue's freighter by day (arenas/saltflats.js), built round the middle and carried out to where it lies;
     · THE SALT WORKS is the row of ponds past the town's edge in its missions (world/salt.js), solid here, and twice as long.
   buildOrvaneSets lays them and their collision; paintOrvaneSets (world/remodel.js) gives the first two their looks. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared, solids, pillars, barrels } from '../../state.js';
import { MISSION_WORLDS } from '../../data/worlds.js';
import { WRECK, WORKS, MIRROR, BONES, MESAS, ARCHES, ROADS, TOWN, saltY } from '../../data/zone-orvane.js';
import { qualityLevel } from '../../engine/quality.js';
import { spreadMark, spreadBuilt } from '../spread.js';
import { buildOutpostArena } from '../arenas/outpost.js';
import { remodelSaltHollow } from '../arenas/outpost-look.js';
import { buildSaltFlatsArena } from '../arenas/saltflats.js';
import { remodelSaltFlats } from '../arenas/saltflats-look.js';
import { SALT, brine } from '../salt.js';
import { addSails, steerRound } from '../folk.js';
import { bonesOf } from '../scale.js';
import { toonUnique } from '../ink.js';
import { agave, rng } from '../shapes.js';
import { offLine } from './orvane-plan.js';

const WRECK_PAL = () => ({ ...MISSION_WORLDS.saltflats.pal, salt: 0xf6ece2 });
const PI = Math.PI, AUTHORED = 60, TOWN_WIDE = 80;   // (m across: the flats' roads, pad and stones are laid round a town this wide, so it doesn't grow with the missions' own)
const SETS = { town: null, wreck: null };
const picture = m => { Object.assign(m.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); return m; };

export function buildOrvaneSets(L){
  const G = shared.arenaGroup, half = shared.arenaHalf, halfZ = shared.arenaHalfZ;
  // ---- SALT HOLLOW, in the middle ----
  { const P = MISSION_WORLDS.outpost.pal, mark = spreadMark(); shared.arenaHalf = shared.arenaHalfZ = AUTHORED / 2;
    buildOutpostArena({ ...L, layout: 'outpost', arena: AUTHORED, pal: P }); SETS.town = shared.anchors;
    spreadBuilt(TOWN_WIDE / AUTHORED, AUTHORED, mark); }
  // ---- THE FREIGHTER, built round the middle and carried out ----
  { const P = WRECK_PAL(), g = new THREE.Group(), s0 = solids.length, p0 = pillars.length, b0 = barrels.length, k0 = shared.spots.length, [x, z] = WRECK.at;
    g.name = 'orvane-wreck'; shared.arenaGroup = g; shared.arenaHalf = shared.arenaHalfZ = WRECK.half;
    try { buildSaltFlatsArena({ ...L, layout: 'saltflats', arena: WRECK.half * 2, pal: P, ship: false }); } finally { shared.arenaGroup = G; }
    SETS.wreck = { at: shared.anchors, g }; shared.wreck = null;
    for (const [list, from] of [[solids, s0], [pillars, p0], [shared.spots, k0]]) for (let i = from; i < list.length; i++){ list[i].x += x; list[i].z += z; }
    for (let i = b0; i < barrels.length; i++){ const p = barrels[i].mesh.position; p.x += x; p.z += z; }
    g.position.set(x, 0, z); G.add(g); }
  shared.arenaHalf = half; shared.arenaHalfZ = halfZ; shared.anchors = null; shared.spreadAt = null;

  // ---- THE SALT WORKS ----
  const mats = new Map(), mat = (c, side) => { const id = c + (side ? 'd' : ''); if (!mats.has(id)) mats.set(id, new THREE.MeshStandardMaterial({ color: c, side: side ? THREE.DoubleSide : THREE.FrontSide })); return mats.get(id); };
  const K = { mat, lim: () => [TOWN, TOWN], put(grp, geo, m, x, y, z, rx = 0, ry = 0, rz = 0){ const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; q.userData.dressed = q.userData.noDetail = true; grp.add(q); return q; } };
  { const o = MISSION_WORLDS.outpost.backdrop.find(b => b.kind === 'saltworks'), g = new THREE.Group(); g.name = 'orvane-works';
    SALT.saltworks(g, { ...o, cols: WORKS.cols, rows: WORKS.rows, mills: WORKS.mills, sheds: WORKS.sheds, heap: 52, cones: 30, solid: solids }, TOWN, rng(41), K);
    g.userData.noSolid = true; g.traverse(q => { q.userData.noSolid = true; }); G.add(g); addSails(g.userData.sails); }

  // ---- THE MIRROR: brine a finger deep, its edge wandering ----
  { const n = 96, P = [], C = [], A = [], I = [], c = new THREE.Color(0x9cc8d0), { x, z, a, b } = MIRROR;
    for (const [k, d] of [[0, 40], [0.93, 6], [1, 0]]) for (let i = 0; i <= n; i++){ const t = i / n * PI * 2, w = 1 + 0.045 * Math.sin(t * 5 + 1) + 0.03 * Math.sin(t * 11 + 4) + 0.05 * Math.sin(t * 2 + 0.6); P.push(x + Math.cos(t) * a * k * w, 0.03, z + Math.sin(t) * b * k * w); C.push(c.r, c.g, c.b); A.push(d, 5e3, 1e4, 1e4); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++){ const q = r * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aPond', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeVertexNormals();
    const m = picture(new THREE.Mesh(g, brine())); m.name = 'orvane-mirror'; m.material.side = THREE.DoubleSide; G.add(m); }

  // ---- THE LONG BONES ----
  { const B = bonesOf(BONES), g = new THREE.Group(), s = Math.sin(BONES.turn), c = Math.cos(BONES.turn); g.name = 'orvane-bones';
    for (const [geo, col] of [[B.bone, 0xeee2cc], [B.old, 0xcdb698], [B.eye, 0x5a3038]]) K.put(g, geo, mat(col), 0, 0, 0);
    g.traverse(q => { Object.assign(q.userData, { noSolid: true, noLens: true, passThrough: true }); });
    g.position.set(BONES.x, -B.H * 0.04, BONES.z); g.rotation.y = BONES.turn; G.add(g);
    for (const [x, z, r, y0, h] of B.posts) solids.push({ x: BONES.x + x * c + z * s, z: BONES.z - x * s + z * c, r: Math.max(0.5, r), h, ...(y0 > 1.8 ? { y0 } : null) }); }

  steerRound([...MESAS.map(([x, z, r]) => ({ x, z, r: r * 1.2 })), ...ARCHES.map(([x, z, w]) => ({ x, z, r: w + 10 })), { x: WRECK.at[0], z: WRECK.at[1], r: WRECK.half }, { x: BONES.x, z: BONES.z, r: BONES.len * 0.5 }, { x: -120, z: 0, r: 96 }, { x: -340, z: -236, r: 44 }]);
  if (!shared.auditBuild) litter(G);
}

/* loose stones, blocks of salt that grew in cubes, and scrub, over the whole of the flats: three draws, too low to be in anybody's way */
function litter(G){
  const R = rng(907), low = qualityLevel() === 'low', n = low ? 700 : 1700, half = shared.arenaHalf - 6, D = new THREE.Object3D(), c = new THREE.Color();
  const cubes = mergeGeometries([[0, 0, 0, 1, 0.3], [0.8, 0, 0.4, 0.6, 0.9], [-0.5, 0, 0.7, 0.7, 1.4]].map(([x, y, z, s, t]) => new THREE.BoxGeometry(s, s * 1.3, s).rotateX(t * 0.4).rotateY(t).translate(x, y + s * 0.3, z)));
  const kinds = [[new THREE.IcosahedronGeometry(1, 0).scale(1, 0.62, 0.8), [0xa4523c, 0x94463a, 0xb87a5a], 0.42], [cubes, [0xf2eae4, 0xe8dcd6], 0.8], [agave(1, 5, 8), [0x7c8a5a, 0x8c8a58], 1]], lots = kinds.map(() => []);
  for (let i = 0; i < n * 2 && lots.reduce((a, l) => a + l.length, 0) < n; i++){
    // bunched: most of it lies near something tall, or in drifts of its own
    let x = (R() * 2 - 1) * half, z = (R() * 2 - 1) * half; if (R() < 0.45){ const [mx, mz, r] = MESAS[R() * MESAS.length | 0], a = R() * PI * 2, d = r * (1.25 + R() * R() * 2.2); x = mx + Math.cos(a) * d; z = mz + Math.sin(a) * d; }
    if (Math.abs(x) > half || Math.abs(z) > half || Math.max(Math.abs(x), Math.abs(z)) < TOWN + 4 || (x < -40 && x > -192 && Math.abs(z) < 54) || ((x - MIRROR.x) / MIRROR.a) ** 2 + ((z - MIRROR.z) / MIRROR.b) ** 2 < 1.1 || ROADS.some(([l, w]) => offLine(l, x, z) < w + 1) || MESAS.some(([mx, mz, r]) => Math.hypot(x - mx, z - mz) < r * 1.16) || Math.hypot(x - WRECK.at[0], z - WRECK.at[1]) < 40) continue;
    const t = R(), k = kinds.findIndex(q => t < q[2]); D.position.set(x, saltY(x, z), z); D.rotation.set(0, R() * 6.3, 0); D.scale.setScalar(k === 2 ? 0.6 + R() * 0.8 : 0.16 + R() * R() * 0.55); D.updateMatrix(); lots[k].push([D.matrix.clone(), kinds[k][1][R() * kinds[k][1].length | 0]]);
  }
  kinds.forEach(([geo], k) => { const m = picture(new THREE.InstancedMesh(geo, toonUnique(0xffffff), lots[k].length)); if (k === 2) m.material.side = THREE.DoubleSide; m.frustumCulled = false; m.receiveShadow = true; m.name = 'orvane-litter'; lots[k].forEach(([M, hex], i) => { m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(hex)); }); G.add(m); });
}

/* the town's and the wreck's own looks, over the finished layout */
export function paintOrvaneSets(){
  const { town, wreck } = SETS; SETS.town = SETS.wreck = null;
  if (town) remodelSaltHollow(shared.arenaGroup, town, MISSION_WORLDS.outpost);
  if (wreck) remodelSaltFlats(wreck.g, wreck.at, { ...MISSION_WORLDS.saltflats, pal: WRECK_PAL() });
}
