// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HIDDEN TEMPLE'S LOOK (world/remodel.js runs it over whichever wing of world/arenas/tython.js you stand in): ivory stone,
   gold and blue mosaic. Fluted columns, draped founders, tiled daises, trees in full leaf, carved ends on the stacks, gold domes
   over the landing platform, and under it all the kyber cave. The halls' own walls are world/sanctum.js (`mosaic`). */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, pleated, archPanel, archFrame, guardianStatue, sunburst, butte, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true };

export function remodelTython(group,at,T){const it=remodelTythonSteps(group,at,T);while(!it.next().done){}}
export function* remodelTythonSteps(group, at, T){
  if (!T.surf) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(73), each = function* (k,f){const a=at[k]||[];for(let i=0;i<a.length;i++){f(a[i],i,a);yield;}};
  const stone = M(pal.stone), stoneD = M(pal.stoneD), ivory = M(pal.rib), gold = M(pal.trim), blue = M(pal.tile), wood = M(pal.wood), woodD = M(pal.woodD), cloth = M(pal.cloth), dark = M(pal.recess), leaf = [M(pal.leaf), M(pal.leafD), M(pal.leafL)];
  const kyber = G(pal.kyber), lamp = G(pal.lamp);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const block = (m, mat, r = 0.1, batter = 0.02) => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r, batter, lip: 0.05, seg: 2 }), mat); return p; };
  const sun = (S, r, x, y, z, turn = 0, n = 16) => { const q = sunburst(r, n); for (const [k, m] of [['rays', gold], ['disc', blue], ['gem', kyber]]) S(q[k].translate(x, y, z).rotateY(turn), m, flat); };

  // ---- the DAISES: rings of tile let into the top, ivory and blue wedges between gold lines ----
  yield* each('daises', ([x, z, r, h]) => { const S = K.sheaf(), r0 = r - Math.min(1.9, r * 0.22), r1 = r - 0.3, n = Math.round(r * 2.8), y = h + 0.012, ring = (a, b, q) => new THREE.RingGeometry(a, b, 72).rotateX(-PI / 2).translate(0, q, 0);
    for (let k = 0; k < n; k++) S(new THREE.RingGeometry(r0, r1, 3, 1, k / n * PI * 2, PI * 2 / n * 0.94).rotateX(-PI / 2).translate(0, y, 0), k % 2 ? ivory : blue, flat);
    S(ring(r0 - 0.14, r0, y + 0.004), gold, flat); S(ring(r1, r1 + 0.12, y + 0.004), gold, flat); S.done(x, 0, z); K.pool(x, z, r * 1.25, pal.kyber, 0.14); });

  // ---- the FOUNDERS ----
  yield* each('colossi', ({ g, s, b, base }) => { const q = guardianStatue(s * 1.47), x = g.position.x, z = g.position.z, ry = g.rotation.y + PI, p = size(base), S = K.sheaf(), hx = p.width / 2, W = hx + 0.03;
    drop([...g.children]); K.host = base; block(base, stoneD, 0.16, 0.05);
    for (const [k, m] of [['stone', M(pal.stone, THREE.DoubleSide)], ['dark', dark], ['gold', gold], ['blade', ivory]]) K.put(q[k], m, x, b + 0.1, z, { ry });
    for (let k = 0; k < 4; k++){ const f = u => u.rotateY(k * PI / 2); S(f(B(p.width - 0.5, 0.9, 0.05, 0, b * 0.5, W - 0.03)), blue, flat); for (const y of [b * 0.24, b * 0.77]) S(f(B(p.width + 0.02, 0.1, 0.1, 0, y, W - 0.04)), gold, flat); for (let i = 0; i < 5; i++) S(f(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 4).rotateX(PI / 2).translate((i - 2) * (p.width - 1) / 5, b * 0.5, W)), i % 2 ? ivory : gold, flat); }
    S(roundBlock(hx + 0.3, 0.34, hx + 0.3, { r: 0.2, batter: 0, lip: 0.1, seg: 2 }).translate(0, b, 0), gold); S.done(x, 0, z); K.host = null; });

  // ---- the TREES: a turned bowl with a tiled band, a leaning trunk, a crown of sprays ----
  yield* each('trees', ({ base, trunk, crown, r, h, big }) => { const x = base.position.x, z = base.position.z, S = K.sheaf(), k = big; drop(crown); K.host = null;
    redraw(base, turned([[r * 0.8, -0.475], [r * 0.86, -0.3], [r, 0.2], [r, 0.475], [r * 0.9, 0.475], [r * 0.88, 0.4], [0, 0.4]], 24), stone);
    S(new THREE.TorusGeometry(r * 0.98, 0.08, 5, 32).rotateX(PI / 2).translate(0, 0.62, 0), gold, flat); for (let i = 0; i < 22; i++) if (i % 2) S(B(r * 0.2, 0.26, 0.06, 0, 0.4, r * 0.93).rotateY(i / 22 * PI * 2), blue, flat);
    redraw(trunk, turned([[0.62 * k, -h / 2], [0.42 * k, -h / 2 + 0.7], [0.3 * k, 0], [0.24 * k, h / 2], [0, h / 2]], 8), wood);
    for (const [a, y] of [[0.4, 0.62], [2.4, 0.7], [4.5, 0.58]]) S(new THREE.CylinderGeometry(0.1 * k, 0.2 * k, 2.6 * k, 5).translate(0, 1.3 * k, 0).rotateZ(-0.85).rotateY(a).translate(0, 0.95 + h * y, 0), wood, high);
    for (let i = 0; i < 17; i++){ const a = i * 2.4, d = (i < 4 ? 0.6 : 1.3 + R() * 1.7) * k, q = (1.0 + R() * 0.75) * k; S(new THREE.IcosahedronGeometry(q, 1).scale(1.2, 0.7, 1.2).translate(Math.cos(a) * d, 0.95 + h * 0.84 + (R() * 1.9 - 0.4) * k - d * 0.22, Math.sin(a) * d), leaf[i % 5 === 0 ? 2 : i % 2], high); }
    S.done(x, 0, z); });

  // ---- the PROCESSIONAL: fluted shafts, a tiled collar, a flaring capital ----
  yield* each('columns', ({ col, foot, cap, bands }) => { const x = col.position.x, z = col.position.z, h = size(col).height, S = K.sheaf(); drop(bands); K.host = col;
    redraw(col, pleated([[1.72, -h / 2], [1.72, -h / 2 + 3.4], [1.7, -h / 2 + 3.6, 0.2], [1.5, h / 2 - 4.4, 0.2], [1.5, h / 2 - 4.2], [1.62, h / 2 - 2.6], [1.62, h / 2]], 12, 36), stone); S(turned([[1.62, h - 2.7], [2.1, h - 1.2]], 20), stone, high);
    redraw(foot, turned([[2.5, -0.55], [2.5, -0.1], [2.25, 0.1], [2.3, 0.35], [2.0, 0.55], [0, 0.55]], 24), stoneD); redraw(cap, roundBlock(2.1, 1.2, 2.1, { r: 0.2, batter: -0.1, lip: 0.1, seg: 2 }), gold);
    S(new THREE.CylinderGeometry(1.76, 1.76, 1.3, 28, 1, true).translate(0, 2.35, 0), blue, flat); for (const y of [1.65, 3.05]) S(new THREE.TorusGeometry(1.76, 0.1, 5, 28).rotateX(PI / 2).translate(0, y, 0), gold, flat);
    for (let i = 0; i < 12; i++) S(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 4).rotateX(PI / 2).translate(0, 2.35, 1.77).rotateY(i / 12 * PI * 2), i % 2 ? ivory : gold, flat);
    S.done(x, 0, z); K.host = null; });

  // ---- low things: benches, steps, waystones, lamps, busts ----
  yield* each('benches', m => { block(m, stone, 0.12, 0.03); });
  yield* each('posts', m => { const p = size(m), h = p.height, r = p.radiusBottom; redraw(m, turned([[r * 1.25, -h / 2], [r * 1.25, -h / 2 + 0.16], [r * 0.8, -h / 2 + 0.34], [r * 0.7, h / 2 - 0.3], [r * 1.1, h / 2], [0, h / 2]], 14), stone); K.pool(m.position.x, m.position.z, 2.8, pal.kyber, 0.24); });
  yield* each('lamps', m => { const p = size(m), h = p.height, r = p.radiusBottom; redraw(m, turned([[r * 2.6, -h / 2], [r * 2.4, -h / 2 + 0.2], [r, -h / 2 + 0.5], [r * 0.8, 0], [r * 1.5, 0.1], [r * 0.8, 0.25], [r * 0.8, h / 2 - 0.2], [r * 2, h / 2], [0, h / 2]], 10), gold); K.pool(m.position.x, m.position.z, 4, pal.lamp, 0.3); });
  yield* each('busts', ([b, chest, head]) => { block(b, stoneD, 0.06, 0.05); const x = b.position.x, z = b.position.z, ry = Math.atan2(-x, -z), S = K.sheaf(); K.host = b; redraw(chest, turned([[0.3, -0.3], [0.34, -0.15], [0.56, 0.12], [0.4, 0.3], [0.15, 0.36], [0, 0.36]], 14), stone); redraw(head, new THREE.SphereGeometry(0.25, 12, 9).scale(0.9, 1.3, 1), stone);
    S(new THREE.SphereGeometry(0.33, 12, 8, PI / 2 + 0.8, PI * 2 - 1.6).scale(1, 1.25, 1.1).translate(0, 2.42, -0.02), M(pal.stone, THREE.DoubleSide)); S(B(0.62, 0.2, 0.05, 0, 0.95, 0.5), gold, flat); S.done(x, 0, z, { ry }); K.host = null; });

  // ---- the COUNCIL: twelve carved seats, a turned table ----
  yield* each('seats', ({ base, back, pad, x, z, a }) => { const ry = -a - PI / 2, S = K.sheaf(); K.host = base; block(base, woodD, 0.12, 0.04); drop([back]); pad.material = cloth;
    S(archPanel(1.7, 3.2).translate(0, 0, 0.11), cloth, flat); S(archFrame(1.7, 3.2, 0.2, 0.26, 10).translate(0, 0, -0.06), wood); S(new THREE.ExtrudeGeometry(new THREE.Shape(archPanel(1.8, 3.3).attributes.position.array.reduce((l, v, i, q) => (i % 3 === 0 && l.push(new THREE.Vector2(v, q[i + 1])), l), [])), { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.06), woodD);
    sun(S, 0.42, 0, 2.35, 0.14, 0, 12); for (const s of [-1, 1]) S(roundBlock(0.16, 0.24, 0.75, { r: 0.08, batter: 0, lip: 0.05, seg: 1 }).translate(s * 0.86, 1.5, 0.8), wood); S.done(x + Math.cos(a) * 0.95, 0, z + Math.sin(a) * 0.95, { ry }); K.host = null; });
  if (at.table){ const m = at.table, p = size(m), h = p.height, r = p.radiusBottom, S = K.sheaf(); redraw(m, turned([[r * 0.72, -h / 2], [r * 0.72, -h / 2 + 0.15], [r * 0.6, -h / 2 + 0.35], [r * 0.62, h / 2 - 0.45], [r, h / 2 - 0.12], [r, h / 2], [0, h / 2]], 36), r > 3 ? stone : wood);
    K.host = m; for (let i = 0; i < 12; i++) S(archPanel(r * 0.2, h * 0.5).translate(0, 0.24, r * 0.63).rotateY(i / 12 * PI * 2), i % 2 ? gold : blue, flat); S.done(m.position.x, 0, m.position.z); K.host = null; }

  // ---- the LANDING PLATFORM: arched mosaics along the temple's face, its gold domes standing up behind ----
  if (at.front){ const { z, H, doorW, doorH, wallH, linkedDoor } = at.front, S = K.sheaf(), D = K.sheaf(), f = z + 1.54, ry = PI, turn = g => g.rotateY(PI);
    for (const s of [-1, 1]) for (let a = doorW / 2 + 9.5, i = 0; a < H; a += 9, i++){ S(turn(archPanel(4.6, 11).translate(s * a, 1.6, 0)), blue, flat); S(turn(archFrame(4.6, 11, 0.34, 0.24, 12).translate(s * a, 1.6, 0)), gold); sun(S, 1.6, s * a, 10.2, 0.14, PI); for (const y of [2.2, 3.4, 7]) S(turn(B(4.5, 0.14, 0.08, s * a, y, 0.04)), gold, flat); for (let k = 0; k < 6; k++) S(turn(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 4).rotateX(PI / 2).translate(s * a - 1.9 + k * 0.76, 2.8, 0.05)), k % 2 ? ivory : gold, flat); }
    for (let x = -H - 4; x <= H + 4; x += 2.4) S(roundBlock(0.7, 1.4, 0.5, { r: 0.12, batter: 0.08, lip: 0.1, seg: 1 }).translate(x, wallH + 1.2, -0.4), stone); 
    { const r = doorW / 2 - 0.1, y = doorH - doorW / 2 + 0.2, sh = new THREE.Shape([new THREE.Vector2(-doorW / 2 - 0.1, doorH + 0.1), new THREE.Vector2(-doorW / 2 - 0.1, y), ...Array.from({ length: 21 }, (_, i) => new THREE.Vector2(-Math.cos(i / 20 * PI) * r, y + Math.sin(i / 20 * PI) * r)), new THREE.Vector2(doorW / 2 + 0.1, y), new THREE.Vector2(doorW / 2 + 0.1, doorH + 0.1)]);   // the doorway's round head, the lit hall beyond it
      S(turn(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.7)), stone); if(!linkedDoor)S(turn(new THREE.PlaneGeometry(doorW, doorH).translate(0, doorH / 2, -2.6)), G(pal.hall), flat); }
    S.done(0, 0, f, { ry });   // (drawn facing north, turned: the wall stands along the terrace's north edge)
    const dome = (x, y, d, r, drum) => { D(turned([[r * 0.98, 0], [r * 0.98, drum], [r * 1.08, drum + 0.4], [r * 1.08, drum + 1], [0, drum + 1]], 28).translate(x, y, d), stone, high); D(pleated([[r, 0], [r * 1.04, r * 0.3], [r * 0.9, r * 0.75], [r * 0.55, r * 1.12], [r * 0.16, r * 1.32], [0.12, r * 1.6], [0.01, r * 1.9]], 16, 48).translate(x, y + drum + 1, d), gold, high); for (let k = 0; k < 12; k++) D(archPanel(r * 0.3, drum * 0.72).translate(0, drum * 0.12, r).rotateY(k / 12 * PI * 2).translate(x, y, d), blue, { flat: true, high: true }); };
    dome(0, wallH, 16, 11, 7); for (const s of [-1, 1]){ dome(s * 24, wallH - 2, 12, 6, 5); D(turned([[2.6, 0], [2.3, 26], [3.0, 27], [3.0, 28.4], [0, 28.4]], 18).translate(s * 15, wallH - 4, 20), stone, high); D(turned([[2.4, 0], [2.3, 1.4], [1.1, 3.6], [0, 7]], 18).translate(s * 15, wallH + 24.4, 20), gold, high); } D.done(0, 0, z, { ry }); }

  // ---- the TRAINING WING: bound pells, panelled racks ----
  yield* each('dummies', ([m, pad]) => { const h = size(m).height, S = K.sheaf(); redraw(m, turned([[0.7, -h / 2], [0.6, -h / 2 + 0.2], [0.34, -h / 2 + 0.35], [0.3, h / 2 - 0.25], [0.4, h / 2 - 0.1], [0.2, h / 2 + 0.1], [0, h / 2 + 0.12]], 10), wood); redraw(pad, turned([[0.4, -0.45], [0.55, -0.35], [0.5, -0.2], [0.56, 0], [0.5, 0.2], [0.55, 0.35], [0.4, 0.45]], 12), M(pal.mat)); K.host = m; S(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 6).rotateZ(PI / 2).rotateY(m.position.x).translate(0, 2.0, 0), woodD); S(new THREE.TorusGeometry(0.55, 0.05, 4, 14).rotateX(PI / 2).translate(0, 1.6, 0), M(pal.red), flat); S.done(m.position.x, 0, m.position.z); K.host = null; });
  yield* each('racks', m => { const p = block(m, wood, 0.08), S = K.sheaf(); K.host = m; for (const s of [-1, 1]) for (let u = -p.depth / 2 + 0.7; u < p.depth / 2 - 0.3; u += 1.15) S(B(0.05, p.height * 0.55, 0.85, s * p.width / 2, p.height * 0.48, u), woodD, flat); S(B(p.width + 0.1, 0.12, p.depth + 0.1, 0, p.height - 0.1, 0), gold, flat); S.done(m.position.x, 0, m.position.z); K.host = null; });

  // ---- the ARCHIVES' stacks: carved ends with a lamp in the arch, uprights down the shelves, urns on the cornice ----
  yield* each('stacks', ({ body, cap, hx, h }) => { const x = body.position.x, z = body.position.z, S = K.sheaf(); K.host = body; redraw(cap, roundBlock(hx + 0.25, 0.42, 0.95, { r: 0.12, batter: -0.08, lip: 0.1, seg: 2 }), gold); body.material = woodD;
    for (const s of [-1, 1]){ const f = g => g.translate(0, 0, hx + 0.02).rotateY(s * PI / 2); S(f(B(1.5, h, 0.12, 0, h / 2, 0)), wood); S(f(archPanel(0.84, 4.6).translate(0, 0.8, 0.09)), blue, flat); S(f(archFrame(0.84, 4.6, 0.12, 0.12, 8).translate(0, 0.8, 0.05)), gold, flat); S(f(new THREE.SphereGeometry(0.17, 10, 8).translate(0, 3.6, 0.28)), lamp, flat); S(f(new THREE.TorusGeometry(0.24, 0.035, 4, 14).rotateX(PI / 2).translate(0, 3.6, 0.28)), gold, flat); S(turned([[0.3, 0], [0.16, 0.2], [0.36, 0.7], [0.14, 1.0], [0, 1.25]], 10).translate(s * (hx - 0.4), h + 0.34, 0), stone); K.pool(x + s * (hx + 1.6), z, 3, pal.lamp, 0.34); }
    for (let u = -hx + 2; u < hx - 1; u += 2.25) for (const s of [-1, 1]) S(B(0.18, h - 0.2, 0.14, u, h / 2, s * 0.76), wood, flat); S.done(x, 0, z); K.host = null; });

  // ---- the TROPHY HALL's screens: a tiled dado, a carved lip ----
  yield* each('screens', m => { const p = size(m), ax = p.width > p.depth, L = ax ? p.width : p.depth, W = (ax ? p.depth : p.width) / 2, S = K.sheaf(); m.material = stone; K.host = m; for (let u = -L / 2 + 0.7, i = 0; u < L / 2; u += 1.2, i++) S(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 4).rotateX(PI / 2).translate(u, 1.5, W + 0.03), i % 2 ? gold : blue, flat); for (const y of [0.7, 2.3]) S(B(L, 0.14, 0.12, 0, y, W + 0.03), gold, flat); S.done(m.position.x, 0, m.position.z, { ry: ax ? (m.position.z > 0 ? PI : 0) : PI / 2 }); K.host = null; });

  // ---- the SABER FORGE: wind-cut crags for the cave, rock under the crystals, a carved arch ----
  yield* each('crags', (m, i) => { if (i % 2) return; const { x, z } = m.position, w = m.scale.x; K.host = null; K.put(butte(w * 0.8, m.scale.y * 1.5, 40 + i, { slim: 0.9, flat: 0.9, skirt: 0.3 }), M(i % 4 ? pal.rock : pal.rockL), x * 1.02, -0.5, z * 1.02, { ry: i }); drop([m]); });
  yield* each('stumps', (m, i) => { const p = size(m), h = p.height; redraw(m, butte(1.05, h, 90 + i, { slim: 0.5, flat: 1, skirt: 0.2, seg: 18 }).translate(0, -h / 2, 0), M(pal.rockL)); K.pool(m.position.x, m.position.z, 4.5, [pal.kyber, 0x9a7aff][i % 2], 0.36); });
  yield* each('arches', ({ x, z, ry, ox, oz }) => { const S = K.sheaf(); S(archFrame(9.8, 13.4, 1.3, 0.7, 14).translate(0, 0, 1.4), stone); S(archFrame(9.9, 13.4, 0.3, 0.5, 14).translate(0, 0, 1.8), gold, flat); sun(S, 1.5, 0, 15.6, 1.7); S.done(x, 0, z, { ry }); K.pool(x - ox * 6, z - oz * 6, 7, pal.lamp, 0.35); });
  if (at.bench){ const p = block(at.bench, stone, 0.14, 0.05), S = K.sheaf(); K.host = at.bench; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) S(archPanel(0.5, 0.72).translate(-1.4 + i * 0.7, 0.1, p.depth / 2 + 0.02).rotateY(s > 0 ? 0 : PI), i % 2 ? gold : blue, flat); S.done(at.bench.position.x, 0, at.bench.position.z); K.host = null; }
}
