// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE TEMPLE DOJO'S LOOK (world/remodel.js runs it over the finished room of world/arenas/dojo.js): tall arched windows on
   the holy city by moonlight, paper screens glowing under the eaves, lanterns hung round a woven mat, the Order's crest in
   gold on blue. Everything on the walls below a hero's reach stays behind the face the wall-run uses (0.4 m off the panels). */

import * as THREE from 'three';
import { shared } from '../../state.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, archPanel, archFrame, turned, pennon, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { flat: true, high: true };

export function remodelDojo(group, at, T){
  if (!T.surf || !at.walls) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(29);
  const wood = M(pal.wood), woodD = M(pal.woodD), gold = M(pal.gold), metal = M(pal.metal), blue = M(pal.blue), red = M(pal.inlay), panel = M(pal.panel),
    cloth = [M(pal.inlay, THREE.DoubleSide), M(pal.blue, THREE.DoubleSide)], goldC = M(pal.gold, THREE.DoubleSide);
  const open = !!shared.roomDoor, peaks = pal.peaks && pal.peaks.map(c => G(c)), snow = pal.peaks && G(pal.snow), beyond = G(pal.sunlit ?? pal.lamp);   // (by day on Tython; the door open on the training wing)
  const moon = G(pal.moon), city = G(pal.city), cityD = G(pal.cityD), paper = G(pal.paper), lamp = G(pal.lamp);
  const H = size(at.walls[0][0]).width / 2 - 1.2, W = size(at.walls[0][0]).height, face = H + 0.9;

  // ---- what stands in a bay of the wall (S: the wall's own sheaf, t along it, z out into the room) ----
  const bays = {
    // a tall window: the city's domes and towers under the moon, dark mullions across them
    window(S, t, k){
      const w = 5.2, h = 7.2, y = 1.35, P = (g, m, dx, dy, z) => S(g.translate(t + dx, y + dy, z), m, flat);
      P(archPanel(w, h), moon, 0, 0, 0.02);
      if (peaks) peaks.forEach((m, n) => {   // range behind range of mountains, snow on the farthest, the woods nearest
        const top = [4.6, 3.1, 1.7][n], N = [4, 5, 9][n], pts = [[-w / 2, 0]], z = 0.03 + n * 0.012, caps = [];
        for (let i = 0; i <= N; i++){ const x = -w / 2 + i * w / N, y = top * (0.72 + R() * 0.28); pts.push([x, y]); if (i < N) pts.push([x + w / N / 2, y * (n === 2 ? 0.8 : 0.62)]); if (!n && i && i < N) caps.push([x, y]); }
        pts.push([w / 2, 0]); const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); P(new THREE.ShapeGeometry(s), m, 0, 0, z);
        for (const [x, y] of caps){ const c = new THREE.Shape(); c.moveTo(x, y); c.lineTo(x + 0.24, y - 0.62); c.lineTo(x + 0.06, y - 0.44); c.lineTo(x - 0.08, y - 0.66); c.lineTo(x - 0.24, y - 0.6); c.closePath(); P(new THREE.ShapeGeometry(c), snow, 0, 0, z + 0.004); } });
      else { if (k % 3 === 0) P(new THREE.CircleGeometry(0.62, 22), lamp, 1.0, 4.9, 0.03);
      for (const [n, m, z, lo, up] of [[5, city, 0.035, 1.6, 1.9], [4, cityD, 0.05, 0.7, 1.3]]) for (let i = 0; i < n; i++){
        const bw = w / n * (0.7 + R() * 0.3), x = -w / 2 + (i + 0.5) * w / n, bh = lo + R() * up; P(new THREE.PlaneGeometry(bw, bh), m, x, bh / 2, z);
        if (R() < 0.6) P(new THREE.CircleGeometry(bw * 0.42, 14, 0, PI), m, x, bh, z); else P(new THREE.PlaneGeometry(bw * 0.3, bh * 0.7), m, x, bh * 1.3, z);
        if (R() < 0.7) P(new THREE.PlaneGeometry(0.12, 0.2), lamp, x + (R() - 0.5) * bw * 0.5, bh * (0.4 + R() * 0.4), z + 0.006); } }
      S(archFrame(w, h, 0.34, 0.34).translate(t, y, 0), wood);
      for (const x of [-w / 6, w / 6]) P(new THREE.BoxGeometry(0.12, h - 0.7, 0.12), woodD, x, (h - 0.7) / 2, 0.12);
      for (const v of [1.7, 3.4, 5.0]) P(new THREE.BoxGeometry(w - 0.1, 0.1, 0.12), woodD, 0, v, 0.12);
      S(roundBlock(w / 2 + 0.5, 0.26, 0.17, { r: 0.05, batter: 0, lip: 0.03, seg: 1 }).translate(t, y - 0.13, 0.18), wood);
    },
    // a long cloth on a gold rod, the Order's star on it
    banner(S, t, k){
      S(pennon(2.2, 6.2, 0.9).translate(t, 5.0, 0.12), cloth[k % 2], flat); S(pennon(1.7, 5.6, 0.75).translate(t, 5.05, 0.135), goldC, flat); S(pennon(1.58, 5.44, 0.7).translate(t, 5.05, 0.15), cloth[k % 2], flat);
      S(star(0.62, 0.16).translate(t, 5.9, 0.17), goldC, flat); S(new THREE.RingGeometry(0.72, 0.8, 24).translate(t, 5.9, 0.17), goldC, flat); S(new THREE.BoxGeometry(2.7, 0.12, 0.14).translate(t, 8.1, 0.14), gold);
      for (const s of [-1, 1]) lattice(S, t + s * 3.05, 1.5, 6.8, 1.5);
    },
    // a rack of training blades and staves
    rack(S, t){
      S(roundBlock(2.6, 3.0, 0.08, { r: 0.05, batter: 0, lip: 0.02, seg: 1 }).translate(t, 3.1, 0.06), woodD); for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.16, 3.3, 0.26).translate(t + s * 2.5, 3.1, 0.13), wood);
      for (let i = 0; i < 4; i++){ const y = 2.1 + i * 0.66; S(new THREE.BoxGeometry(4.9, 0.09, 0.2).translate(t, y - 0.14, 0.18), wood, flat);
        for (let j = 0; j < 4; j++){ const x = t - 1.75 + j * 1.17; S(new THREE.CylinderGeometry(0.055, 0.065, 0.74, 7).rotateZ(PI / 2).translate(x, y, 0.24), metal, flat); S(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 7).rotateZ(PI / 2).translate(x + 0.22, y, 0.24), gold, flat); } }
      for (const s of [-1, 1]) for (const d of [3.2, 3.5, 3.8]) S(new THREE.CylinderGeometry(0.045, 0.045, 3.6, 6).translate(t + s * d, 3.0, 0.2), wood, flat);
      for (const s of [-1, 1]) S(new THREE.BoxGeometry(1.0, 0.12, 0.24).translate(t + s * 3.5, 3.9, 0.16), woodD, flat);
      S(new THREE.RingGeometry(0.62, 0.74, 28).translate(t, 6.4, 0.05), goldC, flat); S(star(0.56, 0.15).translate(t, 6.4, 0.05), goldC, flat);
    },
    // the crest: gold on a blue roundel in a deep arch
    crest(S, t){
      S(archPanel(8.2, 8.3).translate(t, 0.7, 0.02), woodD, flat); S(archFrame(8.2, 8.3, 0.42, 0.36).translate(t, 0.7, 0), wood);
      const y = 5.0; S(new THREE.CylinderGeometry(3.25, 3.25, 0.14, 44).rotateX(PI / 2).translate(t, y, 0.09), gold); S(new THREE.CircleGeometry(3.02, 44).translate(t, y, 0.17), blue, flat); S(new THREE.RingGeometry(2.72, 2.8, 44).translate(t, y, 0.18), goldC, flat);
      const ex = s => new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }).scale(1.12, 1.12, 1).translate(t, y - 0.1, 0.19);
      const b = new THREE.Shape(); b.moveTo(0, 2.2); b.lineTo(0.2, -0.3); b.lineTo(0, -1.9); b.lineTo(-0.2, -0.3); b.closePath(); S(ex(b), goldC, flat);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++){ const f = new THREE.Shape(), x = 0.62 + k * 0.5, top = 1.5 - k * 0.42;   // three swept feathers a side
        f.moveTo(s * 0.26, -1.15 - k * 0.12); f.quadraticCurveTo(s * (x + 0.75), -0.85, s * (x + 0.35), top); f.quadraticCurveTo(s * (x + 0.3), -0.45, s * 0.26, -0.8 - k * 0.12); f.closePath(); S(ex(f), goldC, flat); }
    },
    // the door: two carved leaves under a round arch
    door(S, t){
      if (open){   // standing open: the training wing's daylight beyond, its stone floor running off, the leaves swung in
        S(archPanel(4.4, 6.2).translate(t, 0, 0.02), beyond, flat); S(archFrame(4.4, 6.2, 0.4, 0.36).translate(t, 0, 0), wood); S(archFrame(4.0, 6.0, 0.08, 0.1).translate(t, 0, 0.05), gold, flat);
        { const f = new THREE.Shape(); f.moveTo(-2.1, 0); f.lineTo(2.1, 0); f.lineTo(0.9, 1.5); f.lineTo(-0.9, 1.5); f.closePath(); S(new THREE.ShapeGeometry(f).translate(t, 0, 0.03), panel, flat); }
        for (const s of [-1, 1]){ const leaf = g => g.rotateY(-s * 1.15).translate(t + s * 2.15, 0, 0.1); S(leaf(new THREE.BoxGeometry(1.9, 4.7, 0.12).translate(s * 0.95, 2.35, 0)), wood); for (const y of [1.2, 3.3]) S(leaf(new THREE.BoxGeometry(1.4, 1.5, 0.2).translate(s * 0.95, y, 0)), woodD, flat); }
        return; }
      S(archPanel(4.4, 6.2).translate(t, 0, 0.03), woodD, flat); S(archFrame(4.4, 6.2, 0.4, 0.36).translate(t, 0, 0), wood); S(archFrame(4.0, 6.0, 0.08, 0.1).translate(t, 0, 0.05), gold, flat);
      for (const s of [-1, 1]){ for (const [y, h] of [[0.4, 1.5], [2.15, 1.5]]) S(new THREE.BoxGeometry(1.5, h, 0.08).translate(t + s * 1.02, y + h / 2, 0.08), wood, flat); S(new THREE.TorusGeometry(0.2, 0.035, 5, 16).translate(t + s * 0.36, 2.0, 0.16), gold, flat); }
      S(new THREE.BoxGeometry(0.07, 5.6, 0.1).translate(t, 2.8, 0.07), gold, flat); S(new THREE.CircleGeometry(0.7, 26).translate(t, 4.6, 0.12), blue, flat); S(star(0.56, 0.15).translate(t, 4.6, 0.14), goldC, flat);
    },
  };
  /* a timber lattice over a paper screen, lit from behind */
  function lattice(S, x, w, h, y){ if (h <= 0) return;
    S(new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, 0.03), panel, flat); for (const s of [-1, 1]) S(new THREE.BoxGeometry(0.14, h + 0.14, 0.16).translate(x + s * w / 2, y + h / 2, 0.06), wood, flat);
    for (let v = 0; v <= 4; v++) S(new THREE.BoxGeometry(w, 0.09, 0.12).translate(x, y + v * h / 4, 0.06), wood, flat); S(new THREE.BoxGeometry(0.06, h, 0.08).translate(x, y + h / 2, 0.05), wood, flat); }

  // ---- the WALLS: n, s, e, w as the builder made them ----
  const plan = [['window', 'rack', 'crest', 'door', 'window'], ['window', 'banner', 'window', 'banner', 'window'], ['rack', 'window', 'banner', 'window', 'rack'], ['rack', 'window', 'banner', 'window', 'rack']];
  at.walls.forEach((l, i) => {
    const [back] = l, S = K.sheaf(), [dx, dz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][i], len = H * 2 + 0.6; drop(l.slice(1)); back.material = panel; back.userData.noDetail = true;   // (no lit window slots drawn on it)
    S(new THREE.BoxGeometry(len, 1.0, 0.16).translate(0, 0.5, 0.08), woodD, flat); S(new THREE.BoxGeometry(len, 0.14, 0.26).translate(0, 1.04, 0.13), wood, flat);
    // the paper screens under the eaves, one long lit band
    S(new THREE.PlaneGeometry(len, 1.9).translate(0, W - 1.75, 0.04), paper, flat);
    S(new THREE.BoxGeometry(len, 0.42, 0.62).translate(0, W - 2.85, 0.31), wood); S(new THREE.BoxGeometry(len, 0.2, 0.74).translate(0, W - 2.62, 0.37), gold, flat); S(new THREE.BoxGeometry(len, 0.8, 1.2).translate(0, W - 0.4, 0.6), woodD);
    for (let t = -H; t <= H; t += 1) S(new THREE.BoxGeometry(t % 5 ? 0.07 : 0.2, 1.9, t % 5 ? 0.1 : 0.2).translate(t, W - 1.75, 0.09), woodD, flat); for (const y of [2.15, 1.35]) S(new THREE.BoxGeometry(len, 0.06, 0.09).translate(0, W - y, 0.08), woodD, flat);
    plan[i].forEach((k, j) => bays[k](S, (j - 2) * 10 * (dz < 0 || dx > 0 ? 1 : -1), i + j));   // (a wall's own t runs the other way seen from outside: the door stays east of the crest)
    for (let t = -25; t <= 25; t += 10){   // the posts between the bays, on carved feet, a bracket under the eaves
      S(roundBlock(0.42, W - 3, 0.19, { r: 0.08, batter: 0, lip: 0.04, seg: 1 }).translate(t, (W - 3) / 2, 0.19), woodD); S(roundBlock(0.6, 0.8, 0.2, { r: 0.08, batter: 0.03, lip: 0.05, seg: 1 }).translate(t, 0.4, 0.2), wood);
      S(roundBlock(0.3, 0.9, 0.55, { r: 0.1, batter: 0.1, lip: 0.05, seg: 1 }).rotateX(PI).translate(t, W - 3.3, 0.5), wood); S(new THREE.BoxGeometry(0.9, 0.12, 0.42).translate(t, 7.9, 0.21), gold, flat);
    }
    S.done(dx * face, 0, dz * face, { ry: Math.atan2(-dx, -dz) });
    plan[i].forEach((k, j) => { if (k !== 'window') return; const u = (j - 2) * 10 * (dz < 0 || dx > 0 ? 1 : -1), a = Math.atan2(-dx, -dz), q = face - 5.5; K.pool(dx * q + Math.cos(a) * u, dz * q - Math.sin(a) * u, 4.2, pal.sunlit ?? pal.moon, 0.34); });
  });
  drop(at.crest); drop(at.door);
  for (const m of at.corners) redraw(m, roundBlock(0.8, W, 0.8, { r: 0.2, batter: 0, lip: 0.04, seg: 1 }), woodD);

  // ---- the ROOF: boards over the beams, joists across them ----
  for (const m of at.beams){ m.material = wood; m.castShadow = false; }
  { const S = K.sheaf(); S(new THREE.PlaneGeometry(face * 2, face * 2).rotateX(PI / 2).translate(0, W + 0.85, 0), M(pal.boards), high); for (let z = -H + 2.5; z < H; z += 5) S(new THREE.BoxGeometry(face * 2, 0.34, 0.34).translate(0, W + 0.68, z), wood, high); S.done(); }

  // ---- the MAT: woven panels in a ring, a star at the heart of it ----
  { const S = K.sheaf(), r = size(at.mat[0]).radius, ring = (a, b, m, y) => S(new THREE.RingGeometry(a, b, 72).rotateX(-PI / 2).translate(0, y, 0), m, flat), mat = M(pal.mat), hi = M(pal.matHi), lo = M(pal.matLo); drop(at.mat);
    ring(r - 0.3, r, woodD, 0.018); ring(3.3, r - 0.3, mat, 0.018); for (let k = 0; k < 24; k += 2) S(new THREE.RingGeometry(9.8, r - 1.0, 6, 1, k / 24 * PI * 2, PI / 12).rotateX(-PI / 2).translate(0, 0.024, 0), lo, flat);
    for (let k = 0; k < 24; k++) S(new THREE.PlaneGeometry(r - 1.0 - 9.8, 0.07).rotateX(-PI / 2).translate((r - 1.0 + 9.8) / 2, 0.03, 0).rotateY(k / 24 * PI * 2), woodD, flat);
    ring(r - 1.0, r - 0.72, red, 0.032); ring(r - 0.62, r - 0.5, gold, 0.032); ring(9.2, 9.8, red, 0.032); ring(8.94, 9.06, gold, 0.032); ring(0, 3.3, hi, 0.024); ring(3.0, 3.3, red, 0.032);
    for (let k = 0; k < 8; k++) S(blade(k % 2 ? 1.5 : 2.6, k % 2 ? 0.3 : 0.42).rotateX(-PI / 2).rotateY(k / 8 * PI * 2).translate(0, k % 2 ? 0.034 : 0.04, 0), k % 2 ? gold : red, flat);
    S.done(); }

  // ---- the BENCHES: rounded timber, a row of cushions on the low seat ----
  for (const m of [...at.seats, ...at.backs]){ const p = size(m); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.08, batter: 0.01, lip: 0.03, seg: 1 }), p.height > 0.6 ? woodD : wood); }
  for (const m of at.slats){ const S = K.sheaf(), x = m.position.x, z = m.position.z; K.host = null; for (let k = 0; k < 7; k++) S(roundBlock(0.42, 0.1, 0.56, { r: 0.14, batter: 0.02, lip: 0.05, seg: 2 }).translate(0, 0.5, -4.8 + k * 1.6), k % 2 ? blue : red, flat); drop([m]); S.done(x, 0, z); }

  // ---- the LANTERNS: paper and dark hoops on long cords, in a ring outside the mat ----
  { const S = K.sheaf(); for (let k = 0; k < 8; k++){ const a = (k + 0.5) / 8 * PI * 2, x = Math.cos(a) * 20.5, z = Math.sin(a) * 20.5, y = 8.5 + (k % 2) * 0.5, F = g => g.translate(x, y, z);
      S(F(turned([[0.34, 0], [0.62, 0.25], [0.7, 0.7], [0.62, 1.15], [0.34, 1.4]], 12)), lamp, high); for (const [v, r] of [[0.25, 0.63], [0.7, 0.71], [1.15, 0.63]]) S(F(new THREE.TorusGeometry(r, 0.03, 4, 14).rotateX(PI / 2).translate(0, v, 0)), red, high);
      for (const v of [-0.06, 1.46]) S(F(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 10).translate(0, v, 0)), woodD, high); S(F(new THREE.CylinderGeometry(0.02, 0.02, W + 0.8 - y - 1.5, 4).translate(0, 1.5 + (W + 0.8 - y - 1.5) / 2, 0)), woodD, high); S(F(new THREE.ConeGeometry(0.09, 0.6, 5).translate(0, -0.4, 0)), gold, high);
      K.pool(x, z, 5.2, pal.lamp, 0.26); } S.done(); }
}
/* a four-pointed star, and one long point of a floor star */
function star(r, k){ const s = new THREE.Shape(); for (let i = 0; i < 8; i++){ const a = i / 8 * PI * 2 + PI / 2, q = i % 2 ? r * k * 1.4 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ShapeGeometry(s); }
function blade(l, w){ const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, l * 0.3); s.lineTo(0, l); s.lineTo(-w, l * 0.3); s.closePath(); return new THREE.ShapeGeometry(s); }
