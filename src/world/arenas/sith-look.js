// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SITH AMPHITHEATRE'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/sith.js): a throne in a fan
   of black thorns, hooded colossi with their hands on their blades, carved stands full of robed figures, cold fire. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, turned, pennon, flame, merlons } from '../shapes.js';

const PI = Math.PI;

export function remodelSith(group, at, T){
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, flat = { flat: true };
  const stone = M(pal.stone), stoneD = M(pal.stoneD), black = M(pal.dark), robe = M(pal.robe), metal = M(pal.metal), cloth = M(pal.cloth, THREE.DoubleSide), bone = M(pal.bone, THREE.DoubleSide);
  const glow = G(pal.voidGlow), eyes = G(pal.eyes), face = G(pal.face);

  // ---- the STANDS: a coping on every tier, piers and sunk panels on its riser ----
  for (const t of at.tiers || []) for (const b of t.parts){
    const S = K.sheaf(), len = size(b).width, n = Math.max(2, Math.round(len / 5.2)), step = len / n, rise = t.k ? 1.3 : t.h, y0 = t.h - rise, ry = t.ns ? (t.sz > 0 ? PI : 0) : (t.sz > 0 ? -PI / 2 : PI / 2); K.host = b;
    S(new THREE.BoxGeometry(len, 0.2, 0.34).translate(0, t.h - 0.04, 0.86), t.k % 2 ? stone : stoneD);
    for (let k = 0; k <= n; k++) S(roundBlock(0.3, rise - 0.12, 0.16, { r: 0.05, batter: 0.03, lip: 0.03, seg: 1 }).translate(-len / 2 + k * step, y0 + rise / 2 - 0.06, 0.86), t.k % 2 ? stone : stoneD);
    if (t.k < 3) for (let k = 0; k < n; k++) S(new THREE.PlaneGeometry(step * 0.6, 0.12).translate(-len / 2 + (k + 0.5) * step, y0 + rise * 0.5, 0.815), k % 3 === 1 ? glow : face, flat);
    S.done(b.position.x, 0, b.position.z, { ry });
  }
  K.host = null;
  const crowd = K.sheaf();
  for (const c of at.cult || []){   // the cult: hooded, their eyes lit, turned to the floor
    const [m] = c.parts, x = m.position.x, z = m.position.z, ry = Math.atan2(-x, -z), F = g => g.rotateY(ry).translate(x, c.h, z); drop(c.parts);
    crowd(F(turned([[0.52, 0], [0.42, 0.5], [0.34, 1.15], [0.42, 1.45], [0.2, 1.62], [0.27, 1.8], [0.24, 2.05], [0.04, 2.32]], 7)), robe);
    crowd(F(new THREE.CircleGeometry(0.17, 7).translate(0, 1.86, 0.27)), face, flat); crowd(F(new THREE.PlaneGeometry(0.2, 0.05).translate(0, 1.89, 0.285)), eyes, flat);
  }
  crowd.done();
  (at.braziers || []).forEach((l, i) => {
    const [bowl, fire] = l, x = bowl.position.x, z = bowl.position.z; K.host = bowl;
    redraw(bowl, turned([[0.5, -1.8], [0.5, -1.55], [0.2, -1.3], [0.17, -0.2], [0.55, 0.15], [0.78, 0.5], [0.66, 0.5], [0, 0.35]], 10), black); redraw(fire, flame(0.5, 1.5, i + 3)); fire.position.y = 3.0;
    const d = Math.max(Math.abs(x), Math.abs(z)), k = (d - 2.6) / d; K.pool(Math.abs(x) === d ? x * k : x, Math.abs(z) === d ? z * k : z, 5, pal.voidGlow, 0.3);
  });

  // ---- the CORNER TOWERS ----
  for (const m of at.corners || []){ const S = K.sheaf(); K.host = m; redraw(m, roundBlock(5.2, 6, 5.2, { r: 0.6, batter: 0.2, lip: 0.2, seg: 2 }), stoneD);
    S(turned([[4.0, 0], [3.7, 0.6], [3.3, 9], [3.9, 10], [3.9, 10.8], [0, 10.8]], 8), black); S(merlons(3.9, 1.1, 8, 3, 0).translate(0, 10.8, 0), black); S(new THREE.ConeGeometry(1.7, 9, 6).translate(0, 15, 0), black);
    for (let k = 0; k < 8; k++) S(new THREE.BoxGeometry(0.24, 3.4, 0.1).translate(0, 5.6, 3.42).rotateY((k + 0.5) / 8 * PI * 2), glow, flat); S.done(m.position.x, 6, m.position.z); }

  // ---- the THRONE: a black wall with a lit arch, red cloth, the thorns fanned out behind the seat ----
  if (at.throne){
    const off = at.throne.off, p = at.throne.parts, back = p[p.length - 1], S = K.sheaf(), z = -(off + 1); K.host = p[0]; drop([p[1], ...p.slice(2, -1).filter((m, i) => i % 3 < 2)]);
    for (const s of [-1, 1]) for (const [x, w, h] of [[10.6, 1.0, 18], [5.4, 0.7, 16.5]]){ S(roundBlock(w, h, 0.9, { r: 0.2, batter: 0.2, lip: 0.1, seg: 1 }).translate(s * x, h / 2, 0.2), stoneD); S(new THREE.ConeGeometry(w * 1.2, 4.5, 4).rotateY(PI / 4).translate(s * x, h + 2.2, 0.2), black); }
    S(archFrame(7.4, 13.5, 0.6, 0.5), stoneD); S(archPanel(7.4, 13.5).translate(0, 0, 0.05), face, flat); S(new THREE.TorusGeometry(3.0, 0.12, 5, 40).translate(0, 9.8, 0.3), glow, flat); S(new THREE.TorusGeometry(2.3, 0.07, 5, 6).translate(0, 9.8, 0.3), eyes, flat);
    S(new THREE.BoxGeometry(22.6, 0.8, 2.6).translate(0, 15.1, -1), stoneD);
    for (let k = -7; k <= 7; k++){ const a = k * 0.2, l = 9.5 - Math.abs(k) * 0.35 + (k % 2 ? 1.8 : 0); S(new THREE.ConeGeometry(0.42, l, 4).translate(0, l / 2 + 1.4, 0).rotateZ(-a).translate(0, 2.6, 1.0 + (k % 2 ? 0.2 : 0)), black); }   // the thorns
    for (const s of [-1, 1]){   // the COLOSSI: a robe in folds, a deep hood, both hands on the hilt
      const x = s * 8.5, F = g => g.translate(x, 1.2, 0.2), folds = [];
      S(F(turned([[2.5, 0], [2.3, 1.5], [1.75, 7], [1.7, 9.2], [2.1, 11], [1.5, 12.2], [0.8, 12.6]], 14)), stoneD); for (let k = 0; k < 9; k++) folds.push(k);
      for (const k of folds) S(F(new THREE.CylinderGeometry(0.12, 0.3, 9.4, 5).rotateX(-0.075).translate(0, 4.8, 2.08).rotateY((k - 4) * 0.36)), black);
      S(F(turned([[1.35, 12], [1.3, 13.4], [1.1, 14.6], [0.6, 15.7], [0, 16.4]], 10).translate(0, 0, 0.1)), stoneD); S(F(archPanel(1.5, 2.3).translate(0, 12.2, 1.5)), face, flat); for (const e of [-0.3, 0.3]) S(F(new THREE.PlaneGeometry(0.34, 0.13).translate(e, 13.5, 1.54)), eyes, flat);
      S(F(new THREE.BoxGeometry(1.5, 0.9, 1.0).translate(0, 8.4, 2.3)), stoneD); S(F(new THREE.BoxGeometry(2.4, 0.35, 0.5).translate(0, 7.6, 2.5)), metal); S(F(new THREE.BoxGeometry(0.7, 7.4, 0.24).translate(0, 3.8, 2.5)), metal); S(F(new THREE.BoxGeometry(0.12, 6.6, 0.28).translate(0, 3.8, 2.52)), eyes, flat);
      S(pennon(1.7, 8, 1).translate(s * 5.4, 10.4, 1.35), cloth, flat); S(new THREE.RingGeometry(0.42, 0.66, 6).translate(s * 5.4, 12.2, 1.39), bone, flat);
      K.pool(x, z + 5, 5, pal.eyes, 0.2);
    }
    S.done(0, 0, z); redraw(back, roundBlock(1.5, 6, 0.6, { r: 0.3, batter: 0.3, lip: 0.2, seg: 2 }), black); K.pool(0, -(off - 7.5), 6, pal.voidGlow, 0.24);
  }
  for (const m of at.dais || []){ const p = size(m); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.12, batter: 0.02, lip: 0.06, seg: 1 }), p.height > 1 ? black : p.height > 0.6 ? stone : stoneD); }

  // ---- the GREAT PILLARS: banded foot, a flared capital, cloth down the side that faces the floor ----
  for (const c of at.pillars || []){
    const S = K.sheaf(), s = c.x > 0 ? -1 : 1, r = c.r; K.host = c.m;
    S(turned([[r * 1.12, 0], [r * 1.14, 0.35], [r * 1.02, 0.5], [r * 1.06, 1.3], [r * 0.98, 1.4]], 14).translate(0, 0.5, 0), stoneD);
    if (c.live){ S.done(c.x, 0, c.z); continue; }   // (one that can come down wears the rest itself: world/arenas/great-pillar.js)
    S(turned([[r * 0.8, 0], [r * 0.9, 0.3], [r * 0.86, 0.5], [r * 1.3, 1.5], [r * 1.35, 1.9], [0, 1.9]], 14).translate(0, c.h - 1.7, 0), stoneD); S(pennon(1.2, 5.2, 0.7).rotateY(s * PI / 2).translate(s * r * 1.02, c.h - 4.6, 0), cloth, flat); S(new THREE.RingGeometry(0.28, 0.44, 6).rotateY(s * PI / 2).translate(s * r * 1.05, c.h - 3.4, 0), bone, flat); S(new THREE.BoxGeometry(0.16, 0.14, 1.5).translate(s * r * 1.0, c.h - 1.95, 0), metal);
    S.done(c.x, 0, c.z);
  }

  // ---- the LOW WALLS and the LIGHTNING RODS ----
  for (const m of at.walls || []){ const p = size(m); K.host = m; redraw(m, roundBlock(p.width / 2 + 0.04, p.height + 0.04, p.depth / 2 + 0.04, { r: 0.16, batter: 0.06, lip: 0.12, seg: 2 }), stone); }
  K.host = null; const rods = K.sheaf();
  for (const [x, z] of at.rods || []){ rods(turned([[0.5, 0], [0.46, 0.25], [0.24, 0.5], [0.2, 1.0]], 8).translate(x, 0, z), black); for (const y of [3.4, 4.3, 5.2]) rods(new THREE.TorusGeometry(0.42 - y * 0.03, 0.06, 5, 14).rotateX(PI / 2).translate(x, y, z), metal, flat); K.pool(x, z, 4, pal.voidGlow, 0.28); }
  rods.done();
}
