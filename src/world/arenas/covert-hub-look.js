// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HIDDEN COVERT'S LOOK (world/remodel.js runs it over whichever wing of world/arenas/covert-hub.js you stand in): violet
   rock under a dead city, tall arches of warm stone let into it, beskar and gold on every pier, and firelight on it all. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { remodelHuntersShip } from './parked-ships-look.js';
import { roundBlock, turned, pleated, archPanel, archFrame, pennon, flame, sunburst, clanHelm, clanStatue, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true };

export function remodelCovertHub(group, at, T){
  if (!T.surf) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(47), each = (k, f) => (at[k] || []).forEach(f);
  const rockD = M(pal.rockD), stone = M(pal.stone), stoneD = M(pal.stoneD), beskar = M(pal.beskar), metal = M(pal.metal), metalD = M(pal.metalD), gold = M(pal.trim), wood = M(pal.wood), cloth = M(pal.cloth, THREE.DoubleSide), clothD = M(pal.clothD, THREE.DoubleSide), dark = M(pal.recess);
  const lamp = G(pal.lamp), hot = G(pal.hot), fire = G(pal.fire);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const gem = (r, x, y, z, d = 0.06) => new THREE.CylinderGeometry(r, r, d, 4).rotateX(PI / 2).translate(x, y, z);   // a lozenge facing +z
  const block = (m, mat, r = 0.1, batter = 0.02) => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r, batter, lip: 0.05, seg: 2 }), mat); return p; };
  const bar = m => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.04, batter: 0.06, lip: 0.02, seg: 1 }), beskar); };

  if (at.ship) remodelHuntersShip(K, at.ship, pal);

  // ---- the WALLS: an arch between every pair of piers, a lit slit window high in every other one, a frieze over the lot ----
  each('walls', w => { const S = K.sheaf(), f = -w.off, top = w.Wh * 0.8, clear = a => !w.dw || Math.abs(a) > w.dw / 2 + 2.4; K.host = w.bands[0];
    drop(w.heaps.filter((m, i) => i % 3));
    for (const { a, body, rings, cap } of w.piers){ redraw(body, roundBlock(1.2, w.Wh, 0.8, { r: 0.22, batter: 0.16, lip: 0.05, seg: 2 }), stoneD); redraw(cap, roundBlock(1.6, 1.0, 1.1, { r: 0.2, batter: -0.12, lip: 0.1, seg: 2 }), stone);
      for (const r of rings) redraw(r, roundBlock(1.3, 0.5, 0.9, { r: 0.24, batter: 0.02, lip: 0.08, seg: 2 }), beskar);
      const z = f + 1.02; S(roundBlock(1.65, 1.3, 0.6, { r: 0.2, batter: 0.2, lip: 0.15, seg: 2 }).translate(a, 0.65, f + 0.9), stone); S(B(0.16, w.Wh * 0.36, 0.08, a, w.Wh * 0.34, z), gold, flat); S(gem(0.5, a, w.Wh * 0.55, f + 1.14), gold, flat); }
    for (let k = 0; k * w.bay < w.off - 2; k++) for (const s of k ? [1, -1] : [1]){ const a = s * k * w.bay, open = w.bay - 2.9; if (!clear(a)) continue;
      S(archFrame(open, top - 0.8, 0.5, 0.55, 10).translate(a, 0, f), stone); S(archFrame(open - 0.1, top - 0.9, 0.12, 0.62, 10).translate(a, 0, f), gold, flat);
      if (!w.banners || k % 2 === 0){ const y = w.Wh * 0.4; for (const [o, h] of [[0, 1], [-1.05, 0.72], [1.05, 0.72]]){ S(archPanel(0.62, w.Wh * 0.2 * h).translate(a + o, y, f + 0.06), lamp, flat); S(archFrame(0.62, w.Wh * 0.2 * h, 0.14, 0.2, 6).translate(a + o, y, f), stoneD, flat); } } }
    const L = w.off * 2; S(B(L, 1.1, 0.5, 0, top + 0.5, f + 0.25), stoneD); for (const y of [top - 0.08, top + 1.08]) S(B(L, 0.14, 0.62, 0, y, f + 0.3), gold, flat);
    for (let a = 0.8; a < w.off; a += 1.6) for (const s of [1, -1]) S(gem(0.36, s * a, top + 0.5, f + 0.53), a % 3.2 < 1 ? beskar : gold, flat);
    // the GREAT DOOR: cut beskar jambs under a peaked head, the clan's mark on it, the hall beyond lit
    if (w.door){ const { jambs, leaves, lintel, line } = w.door, { dw, dh } = w, z = f + 1.25; drop([line]);
      for (const m of jambs) redraw(m, roundBlock(0.7, dh + 1.2, 1.1, { r: 0.25, batter: 0.06, lip: 0.05, seg: 2 }), beskar); for (const m of leaves) m.material = metal;
      const h = new THREE.Shape(); h.moveTo(-dw / 2 - 2.1, -0.8); h.lineTo(dw / 2 + 2.1, -0.8); h.lineTo(dw / 2 + 1.7, 0.7); h.lineTo(dw * 0.18, 2.3); h.lineTo(-dw * 0.18, 2.3); h.lineTo(-dw / 2 - 1.7, 0.7); h.closePath(); redraw(lintel, new THREE.ExtrudeGeometry(h, { depth: 2.4, bevelEnabled: false }).translate(0, 0, -1.2), beskar);
      for (const s of [-1, 1]){ S(B(0.22, dh - 1, 0.1, s * (dw / 2 + 0.7), dh / 2, z - 0.2), gold, flat); for (const y of [2.4, dh * 0.5, dh - 1.4]) S(gem(0.42, s * (dw / 2 + 0.7), y, z - 0.12, 0.12), gold, flat);
        const c = new THREE.Shape(); c.moveTo(-dw / 2, dh + 0.05); c.lineTo(-dw / 2, dh - 2.2); c.lineTo(-dw / 2 + 2.4, dh + 0.05); c.closePath(); S(new THREE.ExtrudeGeometry(c, { depth: 1.4, bevelEnabled: false }).translate(0, 0, f - 0.4).rotateY(0).scale(1, 1, 1).applyMatrix4(s > 0 ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationY(PI).setPosition(0, 0, 2 * (f + 0.3))), metalD); }
      S(new THREE.TorusGeometry(1.0, 0.16, 5, 24).translate(0, dh + 1.5, z), gold, flat); S(gem(0.34, 0, dh + 1.5, z).scale(1, 1, 1), gold, flat); S(B(0.2, 3.2, 0.1, 0, dh + 1.5, z), gold, flat);
      S(new THREE.PlaneGeometry(dw, dh).translate(0, dh / 2, f - 2.3), G(pal.hall), flat); }
    S.done(0, 0, 0, { ry: w.th }); K.host = null; });
  each('corners', m => { const h = size(m).height; redraw(m, turned([[2.7, -h / 2], [2.7, -h / 2 + 1.2], [2.2, -h / 2 + 1.7], [2.0, h / 2 - 2], [2.6, h / 2 - 1], [2.6, h / 2]], 10), stoneD); });
  each('beams', (m, i) => { const L = size(m).depth, x = m.position.x, y = m.position.y - 0.8, S = K.sheaf(); m.material = metalD; K.host = null; if (i % 2) return;   // iron lanterns on chains
    for (const z of [-L * 0.27, L * 0.27]){ const q = y - 5; S(new THREE.CylinderGeometry(0.05, 0.05, 5, 4).translate(0, q + 2.5, z), metalD, { ...flat, ...high }); S(turned([[0.12, 0.7], [0.75, 0.3], [0.7, 0.15], [0.1, 0.15]], 6).translate(0, q, z), gold, high); S(turned([[0.5, -0.75], [0.62, 0.15]], 6).translate(0, q, z), lamp, { ...flat, ...high }); S(turned([[0.02, -1.15], [0.4, -0.95], [0.62, -0.75], [0.1, -0.7]], 6).translate(0, q, z), metalD, high); K.pool(x, z, 6, pal.lamp, 0.16); }
    S.done(x, 0, 0); });
  each('banners', ({ grp, w, h }) => { const l = grp.children, [c, a, b, rod, hem, tail] = l; c.geometry = pennon(w, h * 1.12, h * 0.1).translate(0, -h * 0.06, 0); c.material = cloth; for (const m of [a, b]) m.material = clothD; rod.material = gold; hem.visible = true; tail.visible = false; grp.remove(tail); });

  // ---- FIRE: clawed bowls, real tongues of flame, their light on the floor ----
  each('braziers', ({ stem, bowl, fires, h }, i) => { const p = size(stem); redraw(stem, turned([[p.radiusBottom * 1.5, -p.height / 2], [p.radiusBottom * 1.3, -p.height / 2 + 0.16], [p.radiusBottom * 0.6, -p.height / 2 + 0.4], [p.radiusBottom * 0.55, p.height / 2 - 0.2], [p.radiusBottom * 1.2, p.height / 2]], 8), metalD);
    redraw(bowl, turned([[0.12, -0.3], [0.5, -0.16], [0.78, 0.12], [0.8, 0.26], [0.68, 0.24], [0.5, 0.02]], 12), beskar);
    fires.forEach((f, k) => { f.geometry.dispose(); f.geometry = flame(k === 1 ? 0.42 : 0.28, k === 1 ? 1.4 : 0.95, i * 3 + k); f.material = k === 1 ? hot : fire; }); K.pool(bowl.position.x, bowl.position.z, 4.6, pal.fire, 0.3); });
  each('fires', (f, i) => { f.geometry.dispose(); f.geometry = flame(0.55, 1.7 + R(), 60 + i); f.material = i % 2 ? hot : fire; });

  // ---- the FOUNDERS, and the clan's suits on their stands ----
  each('founders', ({ g, s, b, base }) => { const q = clanStatue(s * 0.98), x = g.position.x, z = g.position.z, p = size(base), W = p.width / 2, S = K.sheaf(); drop([...g.children]); K.host = base; block(base, stoneD, 0.2, 0.06);
    for (const [k, m] of [['stone', metal], ['plate', beskar], ['gold', gold], ['dark', metalD], ['cape', cloth]]) K.put(q[k], m, x, b + 0.15, z, { ry: g.rotation.y });   // (facing the way in)
    for (let k = 0; k < 4; k++){ const f = u => u.rotateY(k * PI / 2); for (const y of [0.5, b - 0.4]) S(f(B(p.width, 0.12, 0.1, 0, y, W - 0.02)), gold, flat); for (let i = -1; i < 2; i++) S(f(gem(i ? 0.34 : 0.55, i * 1.3, b / 2, W)), i ? beskar : gold, flat); }
    S(roundBlock(W + 0.2, 0.3, W + 0.2, { r: 0.2, batter: 0, lip: 0.1, seg: 2 }).translate(0, b, 0), gold); S.done(x, 0, z); K.host = null; K.pool(x, z, 7, pal.fire, 0.26); });
  each('suits', ({ chest, rest, y, ry, color }) => { const x = chest.position.x, z = chest.position.z, m = color == null ? beskar : M(color), S = K.sheaf(), h = clanHelm(0.78); drop([chest, ...rest]); const u = y;
    S(turned([[0.34, 0], [0.42, 0.25], [0.56, 0.95], [0.5, 1.2], [0.18, 1.32], [0.16, 1.42]], 10).scale(1.08, 1, 0.72).translate(0, u, 0), m); S(new THREE.CylinderGeometry(0.57, 0.44, 0.62, 8, 1, true, -1.15, 2.3).scale(1.08, 1, 0.8).translate(0, u + 0.78, 0.02), beskar, flat);
    for (const s of [-1, 1]) S(new THREE.SphereGeometry(0.34, 8, 5, 0, PI * 2, 0, PI * 0.55).rotateZ(-s * 0.5).translate(s * 0.62, u + 1.0, 0), beskar); S(new THREE.TorusGeometry(0.4, 0.05, 4, 14).rotateX(PI / 2).scale(1.05, 1, 0.75).translate(0, u + 0.2, 0), gold, flat);
    S(h.shell.translate(0, u + 1.36, 0), m); S(h.slit.translate(0, u + 1.36, 0), dark, flat); S(h.crest.translate(0, u + 1.36, 0), gold, flat); S.done(x, 0, z, { ry }); });

  // ---- floors with a pattern let in, tables, plinths, low cover ----
  each('daises', ([x, z, r, h, n]) => { const S = K.sheaf(), y = h + 0.012, ring = (a, b, q, m) => S(new THREE.RingGeometry(a, b, n).rotateX(-PI / 2).translate(0, q, 0), m, flat); ring(r - 1.5, r - 0.35, y, stone); ring(r - 1.62, r - 1.46, y + 0.006, gold); ring(r - 0.4, r - 0.24, y + 0.006, gold);
    for (let i = 0; i < n; i++) S(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 4).translate(0, y + 0.008, r * Math.cos(PI / n) - 0.92 + (r - r * Math.cos(PI / n)) * 0.5).rotateY((i + 0.5) / n * PI * 2), i % 2 ? beskar : gold, flat); S.done(x, 0, z); K.pool(x, z, r * 1.3, pal.lamp, 0.14); });
  if (at.table){ const m = at.table, p = size(m), h = p.height, r = p.radiusBottom, S = K.sheaf(); redraw(m, turned([[r, -h / 2], [r, -h / 2 + 0.14], [r * 0.8, -h / 2 + 0.3], [r * 0.76, h / 2 - 0.35], [r * 0.98, h / 2 - 0.06], [r * 0.98, h / 2]], 8), metalD); K.host = m; for (let i = 0; i < 8; i++) S(gem(h * 0.24, 0, h * 0.5, r * 0.8 * Math.cos(PI / 8)).rotateY((i + 0.5) / 8 * PI * 2), i % 2 ? hot : gold, flat); S.done(m.position.x, 0, m.position.z); K.host = null; }
  each('consoles', m => { const p = size(m), h = p.height, r = p.radiusBottom; redraw(m, turned([[r, -h / 2], [r, -h / 2 + 0.16], [r * 0.6, -h / 2 + 0.36], [r * 0.55, h / 2 - 0.3], [r * 0.95, h / 2]], 8), metalD); K.pool(m.position.x, m.position.z, 3.6, pal.lamp, 0.26); });
  each('stands', m => { const p = size(m), h = p.height, r = p.radiusBottom; redraw(m, turned([[r, -h / 2], [r, -h / 2 + 0.16], [r * 0.62, -h / 2 + 0.34], [r * 0.58, h / 2 - 0.28], [r * 0.95, h / 2 - 0.05], [r * 0.95, h / 2], [0, h / 2]], 8), stone); K.pool(m.position.x, m.position.z, 3.4, pal.lamp, 0.34); });
  each('seats', ({ seat, back, a }) => { block(seat, stoneD, 0.14, 0.1); const S = K.sheaf(), x = back.position.x, z = back.position.z; K.host = seat; redraw(back, roundBlock(0.9, 2.2, 0.15, { r: 0.12, batter: 0.02, lip: 0.05, seg: 2 }), wood); S(archPanel(1.2, 1.4).translate(0, 0.75, 0.18), cloth, flat); S(gem(0.26, 0, 1.55, 0.2), gold, flat); S(B(1.95, 0.16, 0.4, 0, 2.72, 0), gold, flat); S.done(x, 0, z, { ry: -a - PI / 2 }); K.host = null; });
  each('benches', m => { const p = block(m, wood, 0.08, 0.04), S = K.sheaf(), ax = p.width > p.depth, L = ax ? p.width : p.depth, W = (ax ? p.depth : p.width) / 2; K.host = m; for (const s of [-1, 1]) for (let u = -L / 2 + 0.6; u < L / 2; u += 1.2) S(B(0.14, 0.9, 0.08, u, 0.45, W).rotateY(s > 0 ? 0 : PI), metalD, flat); S.done(m.position.x, 0, m.position.z, { ry: ax ? 0 : PI / 2 }); K.host = null; });
  each('ingots', bar); each('stacks', ([a, b]) => { block(a, beskar, 0.06, 0.08); bar(b); }); each('chests', m => { const p = block(m, metalD, 0.08, 0.04), S = K.sheaf(); K.host = m; for (const u of [-0.7, 0.7]) S(B(0.16, p.height + 0.02, p.depth + 0.04, u, p.height / 2, 0), gold, flat); S.done(m.position.x, 0, m.position.z); K.host = null; });
  if (at.hearth){ const m = at.hearth, p = block(m, stoneD, 0.15, 0.03), S = K.sheaf(), z = m.position.z; K.host = null; for (let x = -8.4; x <= 8.4; x += 1.2) S(gem(0.24, x, 0.3, p.depth / 2), Math.round(x) % 2 ? beskar : gold, flat);
    for (const s of [-1, 1]) S(roundBlock(0.7, 6.2, 0.7, { r: 0.15, batter: 0.06, lip: 0.1, seg: 2 }).translate(s * 10.2, 3.1, -3.9), stone, high); S(roundBlock(11.4, 1.1, 0.9, { r: 0.2, batter: -0.06, lip: 0.12, seg: 2 }).translate(0, 6.5, -3.9), stone, high); S(B(22.4, 0.16, 1.9, 0, 6.0, -3.9), gold, { ...flat, ...high }); for (let x = -9; x <= 9; x += 3) S(gem(0.4, x, 6.55, -2.98), gold, flat);
    S.done(0, 0, z); for (const x of [-6, 0, 6]) K.pool(x, z + 2.4, 6, pal.fire, 0.34); }

  // ---- the GREAT FURNACE: a ribbed iron bell with fins of beskar, its mouth a cut arch full of fire, crucibles overhead ----
  each('furnace', ({ drum, hoops, ribs, hood, flue }) => { const S = K.sheaf(); drop(ribs); K.host = drum;
    redraw(drum, turned([[6.1, -6.5], [6.1, -5.6], [5.8, -5.2], [5.72, 0], [5.6, 4.6], [5.75, 5.2], [5.58, 6.5]], 20), metalD); redraw(hood, turned([[5.7, -2.5], [5.6, -1.9], [4.6, -0.6], [3.9, 1.0], [3.5, 2.5]], 20), metal); redraw(flue, pleated([[3.4, -size(flue).height / 2, 0.08], [2.7, size(flue).height / 2, 0.08]], 10, 30), metalD);
    for (const m of hoops) redraw(m, turned([[5.7, -0.35], [6.1, -0.28], [6.18, 0], [6.1, 0.28], [5.7, 0.35]], 24), beskar);
    for (let i = 1; i < 10; i++){ const a = i / 10 * PI * 2; S(roundBlock(0.26, 11.4, 0.34, { r: 0.08, batter: 0.1, lip: 0.1, seg: 1 }).translate(0, 6.6, 5.86).rotateY(a), beskar); S(gem(0.34, 0, 9.6, 6.22).rotateY(a), gold, flat); if (i % 2 === 0 && i !== 10) S(archPanel(1.0, 2.6).translate(0, 2.6, 5.98).rotateY(a + PI / 10), hot, flat); }
    S(turned([[4.7, 14.9], [4.95, 15.1], [4.7, 15.3]], 24), gold, flat); S(turned([[3.5, 18], [4.1, 18.3], [4.1, 18.7], [3.4, 19]], 20), gold, high);
    S.done(0, 0, 0); K.host = null; K.pool(0, 10.5, 9, pal.fire, 0.5); for (let i = 0; i < 6; i++) K.pool(Math.cos(i * 1.05) * 15, Math.sin(i * 1.05) * 15, 7, pal.fire, 0.26); });
  if (at.jaws){ const S = K.sheaf(), [arc, a, b] = at.jaws, z = arc.position.z; drop([arc]); for (const m of [a, b]) redraw(m, roundBlock(0.42, 6.3, 0.5, { r: 0.1, batter: 0.03, lip: 0.05, seg: 1 }), beskar); K.host = null;
    S(archFrame(5.4, 9.0, 0.75, 0.5, 14).translate(0, 0, 0), beskar); S(archFrame(5.3, 8.95, 0.16, 0.6, 14), gold, flat); for (let k = 1; k < 8; k++){ const q = k / 8 * PI; S(gem(0.22, Math.cos(q) * 3.08, 6.3 + Math.sin(q) * 3.08, 0.54), gold, flat); }
    { const c = at.core, one = (x, r, h) => flame(r, h, 9 + r * 10).scale(1, 1, 0.1).translate(x, h / 2 - 2, 0); c.geometry.dispose(); c.geometry = mergeGeometries([one(0, 1.05, 5.4), one(-1.5, 0.6, 3.4), one(1.5, 0.6, 3.0)]); }   // (it breathes)
    S.done(0, 0, z); }
  each('crucibles', m => redraw(m, turned([[0.3, -1.05], [0.9, -0.9], [1.35, -0.2], [1.3, 0.55], [1.5, 0.9], [1.25, 0.9]], 14), metalD));
  each('columns', ({ col, foot, rings, Wh }) => { const S = K.sheaf(), h = Wh; redraw(col, pleated([[2.36, -h / 2, 0.1], [2.1, h / 2 - 5, 0.1], [2.1, h / 2]], 8, 32), stone); redraw(foot, turned([[3.1, -0.6], [3.1, -0.1], [2.7, 0.2], [2.7, 0.6]], 8), stoneD); K.host = col;
    for (const m of rings) redraw(m, turned([[2.2, -0.4], [2.46, -0.3], [2.46, 0.3], [2.2, 0.4]], 16), beskar); S(turned([[2.1, h - 5], [3.3, h - 1.4], [3.3, h]], 8), stoneD, high); S(new THREE.TorusGeometry(2.2, 0.16, 4, 20).rotateX(PI / 2).translate(0, h - 5, 0), gold, { ...flat, ...high }); for (let i = 0; i < 8; i++) S(gem(0.4, 0, 4.0, 2.48).rotateY(i / 8 * PI * 2), gold, flat);
    S.done(col.position.x, 0, col.position.z); K.host = null; });

  // ---- the SPARRING PIT ----
  each('posts', m => { const h = size(m).height; redraw(m, turned([[0.5, -h / 2], [0.45, -h / 2 + 0.25], [0.3, -h / 2 + 0.45], [0.28, h / 2 - 0.3], [0.45, h / 2]], 8), beskar); });
  each('tiers', m => block(m, stone, 0.1, 0.02)); each('rails', m => { const p = block(m, metal, 0.08, 0.03), S = K.sheaf(); K.host = m; for (let u = -p.width / 2 + 0.7; u < p.width / 2; u += 1.4) S(gem(0.26, u, 0.5, p.depth / 2 + 0.02), gold, flat); S.done(m.position.x, 0, m.position.z); K.host = null; });
  each('targets', m => redraw(m, roundBlock(0.9, 2.2, 0.1, { r: 0.09, batter: 0.02, lip: 0.05, seg: 1 }), stone));
  each('steps', ([m, cap]) => { const p = size(m), h = p.height, r = p.radiusBottom; redraw(m, turned([[r, -h / 2], [r * 0.98, -h / 2 + 0.3], [r * 0.86, -h / 2 + 0.45], [r * 0.84, h / 2 - 0.3], [r * 0.95, h / 2]], 8), stoneD); redraw(cap, turned([[1.2, -0.12], [1.36, 0], [1.34, 0.1], [0, 0.1]], 8), gold); });
  each('dummies', ([m, pad, head]) => { const h = size(m).height, q = clanHelm(0.72), S = K.sheaf(); redraw(m, turned([[0.7, -h / 2], [0.6, -h / 2 + 0.2], [0.3, -h / 2 + 0.35], [0.28, h / 2]], 10), wood); redraw(pad, turned([[0.34, -0.5], [0.5, -0.3], [0.58, 0.15], [0.45, 0.4], [0.15, 0.5]], 10).scale(1.05, 1, 0.75), M(pal.sand)); drop([head]); K.host = m; S(q.shell.translate(0, 2.32, 0), metal); S(q.slit.translate(0, 2.32, 0), dark, flat); S(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6).rotateZ(PI / 2).translate(0, 2.05, 0), wood); S.done(m.position.x, 0, m.position.z, { ry: Math.atan2(-m.position.x, -m.position.z) }); K.host = null; });
  each('racks', m => { const p = block(m, wood, 0.06), S = K.sheaf(); K.host = m; S(B(p.width + 0.1, 0.12, p.depth + 0.1, 0, p.height, 0), gold, flat); S.done(m.position.x, 0, m.position.z); K.host = null; });
  if (at.tower) K.towers(at.tower, stoneD, beskar, gold);

  // ---- the TROPHY VAULT ----
  each('plates', m => { const p = size(m), ax = p.width > p.depth, L = ax ? p.width : p.depth, x = m.position.x, z = m.position.z, S = K.sheaf(); m.material = metal; K.host = m; for (let u = -L / 2 + 1.5; u < L / 2; u += 3){ S(B(0.22, 5, 0.12, u, 2.5, 0.24), beskar, flat); S(gem(0.3, u + 1.5, 3.9, 0.22), gold, flat); } S(B(L, 0.24, 0.2, 0, 5.0, 0.2), gold, flat); S.done(x, 0, z, { ry: ax ? (z < 0 ? 0 : PI) : x < 0 ? PI / 2 : -PI / 2 }); K.host = null; });
  if (at.round){ const m = at.round, S = K.sheaf(), { rays, disc } = sunburst(3.4, 16); K.host = null; for (let i = 0; i < 16; i++) S(B(1.2, 0.8, 1.3, 0, 6.1, 0).rotateZ(i / 16 * PI * 2), beskar); S(rays.translate(0, 0, 1.0), gold, flat); S(disc.translate(0, 0, 0.98), metalD, flat); S.done(m.position.x, m.position.y, m.position.z, { ry: -PI / 2 }); }
  each('cases', ({ ends, top, cx, hx, z, sz }) => { const S = K.sheaf(), f = sz < 0 ? 0 : PI; K.host = ends[0]; for (const m of ends) redraw(m, roundBlock(0.3, 7.6, 1.0, { r: 0.1, batter: 0.02, lip: 0.05, seg: 1 }), stone); redraw(top, roundBlock(hx + 0.5, 0.5, 1.05, { r: 0.12, batter: -0.05, lip: 0.1, seg: 1 }), gold);
    S(B(hx * 2, 0.9, 0.5, 0, 7.95, 0.4), stoneD); for (let u = -hx + 1; u < hx; u += 2) S(gem(0.32, u, 7.95, 0.68), gold, flat); for (let u = -hx + 4; u < hx - 2; u += 4) S(B(0.16, 7.1, 0.12, u, 3.55, 0.86), wood, flat); S.done(cx, 0, z, { ry: f }); K.host = null; for (let u = -hx + 3; u < hx; u += 6) K.pool(cx + u, z - sz * 2.2, 4, pal.lamp, 0.24); });

  // ---- the HANGAR: broken towers of the old city on the rim, tanks, crates, lamps ----
  each('ruins', ([low, up], i) => { const p = size(low), S = K.sheaf(), h = p.height + 7, r = Math.min(p.width, p.depth) * 0.62; K.host = null; const { x, z } = low.position, y = low.position.y - p.height / 2 - 1; drop([low, up]);
    S(roundBlock(p.width / 2, h * 0.62, p.depth / 2, { r: 0.4, batter: 0.35, lip: 0.2, seg: 2 }).translate(0, h * 0.31, 0), M(pal.ruin), high); S(turned([[r, 0], [r * 0.94, h * 0.7], [r * 1.08, h * 0.76], [r * 1.08, h * 0.84], [r * 0.9, h * 0.86], [r * 0.8, h * 1.02], [r * 0.45, h * 1.16], [r * 0.38, h * 1.12]], 14).translate(p.width * 0.18, h * 0.42, 0), M(i % 2 ? pal.ruinD : pal.ruin, THREE.DoubleSide), high);
    for (let k = 0; k < 3; k++) for (const t of [0, PI / 2, PI, -PI / 2]) S(archPanel(0.9, 2.4).translate((k - 1) * 2, h * 0.26, (t % PI ? p.width : p.depth) / 2 + 0.02).rotateY(t), k === i % 3 ? lamp : dark, { ...flat, ...high }); S.done(x, y, z, { ry: i * 0.4 }); });
  each('tanks', ([m, ring, cap]) => { const h = size(m).height; redraw(m, turned([[1.6, -h / 2], [1.6, -h / 2 + 0.3], [1.48, -h / 2 + 0.4], [1.48, h / 2 - 0.3], [1.6, h / 2 - 0.2], [1.6, h / 2]], 16), metal); redraw(ring, new THREE.CylinderGeometry(1.52, 1.52, 0.7, 16, 1, true), gold); redraw(cap, turned([[1.6, 0], [1.35, 0.55], [0.7, 0.95], [0.3, 1.05], [0.3, 1.4], [0, 1.4]], 16), metal); const S = K.sheaf(); K.host = m; for (let k = 0; k < 8; k++) S(B(0.12, h - 0.8, 0.12, 0, h / 2, 1.52).rotateY(k * PI / 4), beskar, flat); S.done(m.position.x, 0, m.position.z); K.host = null; });
  each('crates', ([m, band]) => { const p = block(m, wood, 0.08, 0.02), S = K.sheaf(), h = p.height; drop([band]); K.host = m; for (let k = 0; k < 4; k++){ const f = u => u.rotateY(k * PI / 2); S(f(B(0.16, h, 0.1, -1.06, h / 2, 1.13)), metalD, flat); S(f(B(2.2, 0.14, 0.1, 0, h - 0.12, 1.13)), metalD, flat); S(f(gem(0.3, 0, h * 0.5, 1.15)), gold, flat); } S.done(m.position.x, 0, m.position.z); K.host = null; });
  each('lamps', m => { const h = size(m).height; redraw(m, turned([[0.42, -h / 2], [0.4, -h / 2 + 0.2], [0.14, -h / 2 + 0.5], [0.11, h / 2]], 8), metalD); K.pool(m.position.x, m.position.z, 5, pal.lamp, 0.34); });
}
