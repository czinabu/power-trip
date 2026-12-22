// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE THRONE OF EXEGOL'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/plains.js, in the world that
   paints it): a black altar with a lit ring standing over it, cut Sith stone for cover, a watchtower with cold light in its
   slits, and avenues of monoliths past the edge fading into the fog. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, pennon } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelPlains(group, at, T){
  if (!T.surf || !at.altar) return;   // the older worlds that share this plan keep their own look
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K;
  const stone = M(pal.stone), stoneD = M(pal.stoneD), black = M(pal.dark), metal = M(pal.metal), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(pal.bone, THREE.DoubleSide), glow = G(pal.voidGlow), red = G(pal.eyes);

  // ---- the ALTAR ----
  { const [base, ...rest] = at.altar.parts, z = base.position.z, p = size(base), S = K.sheaf(); K.host = base; drop(rest);
    redraw(base, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.3, batter: 0.14, lip: 0.12, seg: 2 }), black);
    S(archFrame(1.5, 2.3, 0.2, 0.16).translate(0, 0.25, p.depth / 2 - 0.1), stoneD); S(archPanel(1.5, 2.3).translate(0, 0.25, p.depth / 2 - 0.03), glow, flat); for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.1, 1.9, 0.1).translate(s * 1.6, 1.4, p.depth / 2 - 0.02), red, flat);
    S(roundBlock(1.15, 9, 1.0, { r: 0.15, batter: 0.45, lip: 0.06, seg: 1 }).translate(0, 7.4, 0), black); S(new THREE.ConeGeometry(0.95, 3, 4).rotateY(PI / 4).translate(0, 13.3, 0), black);
    for (const [y, h] of [[5, 2.2], [8, 2.2], [10.6, 1.2]]) S(new THREE.BoxGeometry(0.22, h, 0.1).translate(0, y, 1.0 - (y - 3) * 0.045), glow, flat);
    S(new THREE.TorusGeometry(2.7, 0.2, 6, 40).translate(0, 9.6, -0.2), black, high); S(new THREE.TorusGeometry(2.42, 0.07, 5, 40).translate(0, 9.6, -0.1), glow, both);
    for (let k = -5; k <= 5; k++){ if (!k) continue; const l = 8.5 - Math.abs(k) * 0.55 + (k % 2 ? 1.4 : 0); S(new THREE.ConeGeometry(0.34, l, 4).translate(0, l / 2, 0).rotateZ(-k * 0.21).translate(0, 3.0, -1.3 - (k % 2 ? 0.25 : 0)), black, high); }   // the thorns, fanned out behind
    S.done(0, 0, z); K.pool(0, z + 4, 6, pal.voidGlow, 0.32); }
  K.host = null;
  for (const m of at.pillars || []){ const S = K.sheaf(), x = m.position.x; K.host = m; S(pennon(1.0, 2.7, 0.5).translate(0, 2.9, 0.86), cloth, flat); S(new THREE.RingGeometry(0.2, 0.32, 6).translate(0, 3.4, 0.88), bone, flat); S(new THREE.BoxGeometry(1.2, 0.12, 0.16).translate(0, 4.28, 0.84), metal, flat); S.done(x, 0, m.position.z); }

  // ---- the COVER: battered walls under a coping, a sunk panel or two and a red mark on the face to the middle ----
  const wall = (m, mat, i) => { const p = size(m); if (!p || !p.width) return; const hx = p.width / 2, hz = p.depth / 2, h = p.height, ax = hx > hz, l = Math.max(hx, hz), w = Math.min(hx, hz), x = m.position.x, z = m.position.z, S = K.sheaf(); K.host = m;
    redraw(m, roundBlock(hx, h, hz, { r: 0.12, batter: 0.05, lip: 0.08, seg: 1 }), mat); const ry = ax ? 0 : PI / 2, d = w - 0.02;
    S(new THREE.BoxGeometry(l * 2 + 0.04, 0.16, w * 2 + 0.1).translate(0, h - 0.1, 0), stoneD, flat); S(new THREE.BoxGeometry(l * 2 + 0.06, 0.2, w * 2 + 0.12).translate(0, 0.1, 0), stoneD, flat);
    for (const s of [-1, 1]){ for (const t of [-1, 1]) S(new THREE.BoxGeometry(l * 0.62, h * 0.42, 0.06).translate(t * l * 0.48, h * 0.5, s * d), stoneD, flat); if (i % 2) S(new THREE.BoxGeometry(0.12, h * 0.5, 0.08).translate(0, h * 0.5, s * d), red, flat); }
    S.done(x, 0, z, { ry }); };
  (at.pods || []).forEach((m, i) => wall(m, i % 3 ? stone : stoneD, i)); (at.walls || []).forEach((m, i) => wall(m, stone, i * 2)); for (const b of at.bastions || []) b.walls.forEach(m => wall(m, stone, 1));
  for (const m of [...(at.steps || []), ...(at.decks || []), ...(at.bastions || []).flatMap(b => b.steps)]){ const p = size(m); if (!p || !p.width) continue; K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.14, batter: 0.03, lip: 0.07, seg: 1 }), p.height > 0.8 ? stone : stoneD); }

  // ---- the WATCHTOWER: three black stages, ribbed, cold light in the slits ----
  for (const m of at.gantry || []){ if (m.geometry.type !== 'BoxGeometry') continue; const p = size(m); if (p.height < 2) continue; const h = p.height, S = K.sheaf(); K.host = m;
    redraw(m, roundBlock(p.width / 2, h, p.depth / 2, { r: 0.12, batter: 0.04, lip: 0.04, seg: 1 }), black);
    for (let q = 0; q < 4; q++){ const w = q % 2 ? p.depth : p.width, d = (q % 2 ? p.width : p.depth) / 2, F = g => g.translate(0, 0, d).rotateY(q * PI / 2);
      for (const t of [-1, 1]) S(F(new THREE.BoxGeometry(0.26, h - 0.3, 0.14).translate(t * (w / 2 - 0.2), h / 2 - 0.1, 0)), stoneD, flat); S(F(new THREE.BoxGeometry(w, 0.22, 0.16).translate(0, h - 0.13, 0)), stoneD, flat);
      for (const t of [-0.35, 0.35]) S(F(new THREE.BoxGeometry(0.1, h * 0.26, 0.08).translate(t, h * 0.76, 0)), glow, flat); if (h > 6) S(F(pennon(1.0, 3.2, 0.5).translate(0, 2.7, 0.06)), cloth, flat); }
    S.done(m.position.x, 0, m.position.z); }
  K.host = null;

  // ---- the MONOLITHS past the edge: two rows out from each side, lit down the face, going back into the fog ----
  const E = (T.half || 43), far = K.sheaf();
  for (let q = 0; q < 4; q++) for (let k = 0; k < 5; k++) for (const s of [-1, 1]){
    const x = s * (12 + k * 2.2), z = -(E + 9 + k * 9), h = 13 + k * 4.5, F = g => g.translate(x, 0, z).rotateY(q * PI / 2), c = q === 0 ? red : glow;
    far(F(roundBlock(2.3, 1.4, 2.3, { r: 0.2, batter: 0.2, lip: 0.1, seg: 1 }).translate(0, 0.6, 0)), stoneD); far(F(roundBlock(1.5, h, 1.2, { r: 0.15, batter: 0.5, lip: 0.1, seg: 1 }).translate(0, h / 2 + 1, 0)), black);
    far(F(new THREE.ConeGeometry(1.15, 3, 4).rotateY(PI / 4).translate(0, h + 2.4, 0)), black); far(F(new THREE.BoxGeometry(0.24, h * 0.6, 0.1).translate(0, h * 0.55, 1.26)), c, flat); for (const y of [0.35, 0.75]) far(F(new THREE.BoxGeometry(1.1, 0.16, 0.1).translate(0, h * y, 1.26)), c, flat);
  }
  far.done();
}
