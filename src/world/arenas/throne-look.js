// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE THRONE ROOM'S LOOK (world/remodel.js runs it over the finished room of world/arenas/throne.js): the domed city in a gold
   afternoon past every window, jade panels and brass, long banners under a coffered roof, the throne before its wall of
   amber glass. Nothing stands further in than the face the wall-run uses (0.4 m off the wall's line). */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, pennon, flame, lattice, rng } from '../shapes.js';

const fire = (r, h, seed) => flame(r, h, seed).translate(0, h / 2, 0);   // (stood on its foot)
const PI = Math.PI, flat = { flat: true }, both = { flat: true, high: true };

export function remodelThrone(group, at, T){
  if (!T.surf || !at.bays) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(73), { H, off, W } = at;
  const green = M(pal.green), greenD = M(pal.greenD), frame = M(pal.frame), brass = M(pal.brass), red = M(pal.throne), cushion = M(pal.cushion), cut = M(pal.recess), cloth = [M(pal.cloth, THREE.DoubleSide), M(pal.clothB, THREE.DoubleSide)], thread = M(pal.brass, THREE.DoubleSide);
  const sky = pal.day.map(c => G(c)), town = pal.city.map(c => G(c)), lamp = G(pal.lamp), glow = G(pal.glow), hot = G(pal.hot);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), P = (w, h, x, y, z) => new THREE.PlaneGeometry(w, h).translate(x, y, z);
  const TURN = { n: PI, s: 0, e: -PI / 2, w: PI / 2 }, along = (side, a) => side === 'n' || side === 'w' ? -a : a;   // (t runs along a wall seen from the room, z out from it)

  // ---- the CITY past the glass: three rows of domes and towers, one skyline running from window to window ----
  const rows = [0, 1, 2].map(k => { const l = []; for (let t = -H - 4; t < H + 4;){ const w = 1.4 + R() * (3.2 - k * 0.4), h = [9, 6, 3.4][k] + R() * [6.5, 4.5, 2.6][k]; l.push({ t, w, h, dome: R() < 0.5, lit: R() }); t += w * (0.8 + R() * 0.3); } return l; });
  const top = (l, t) => { let y = 0; for (const b of l){ const u = (t - b.t) / b.w * 2 - 1; if (u < -1 || u > 1) continue; y = Math.max(y, b.dome ? b.h + Math.sqrt(1 - u * u) * b.w * 0.42 : Math.abs(u) < 0.12 ? b.h + 1.6 : b.h - Math.abs(u) * 0.3); } return y; };
  const S = {}; for (const s in TURN) S[s] = K.sheaf();
  for (const l of at.windows) drop(l);
  for (const [side, a] of at.bays){ const s = S[side], t = along(side, a), y0 = 0.8, y1 = W - 1.4, w = 4.0, z = -0.27;
    for (let i = 0; i < 5; i++) s(P(w, (y1 - y0) / 5 + 0.02, t, y0 + (i + 0.5) * (y1 - y0) / 5, z), sky[i], flat);
    rows.forEach((l, k) => { const sh = new THREE.Shape(); sh.moveTo(t - 2, y0); for (let i = 0; i <= 32; i++){ const u = t - 2 + i / 8; sh.lineTo(u, Math.min(y1, y0 + top(l, u + (side === 'e' || side === 'w' ? 7.3 : 0)))); } sh.lineTo(t + 2, y0); s(new THREE.ShapeGeometry(sh).translate(0, 0, z + 0.015 * (k + 1)), town[k], flat); });
    for (let i = 0; i < 7; i++) s(P(0.09, 0.2, t - 1.7 + R() * 3.4, y0 + 0.6 + R() * 3, z + 0.055), lamp, flat);
    // brass mullions: a tall lozenge at the middle, chamfered corners, a sill
    for (const x of [-2, 2]) s(B(0.24, y1 - y0, 0.26, t + x, (y0 + y1) / 2, -0.14), brass, flat); for (const x of [-0.7, 0.7]) s(B(0.1, y1 - y0, 0.14, t + x, (y0 + y1) / 2, -0.18), frame, flat);
    for (const y of [y0 + 2.4, y0 + 8.4, y0 + 14.2]) s(B(4, 0.14, 0.16, t, y, -0.17), frame, flat); for (const [y, d] of [[y0, 1], [y1, -1]]) for (const x of [-1, 1]){ const c = new THREE.Shape(); c.moveTo(0, 0); c.lineTo(-x * 1.2, 0); c.lineTo(0, d * 1.2); c.closePath(); s(new THREE.ShapeGeometry(c).translate(t + x * 2, y, -0.12), green, flat); }
    s(roundBlock(2.3, 0.22, 0.22, { r: 0.05, batter: 0, lip: 0.03, seg: 1 }).translate(t, y0, 0.0), brass, flat); s(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 4).rotateX(PI / 2).translate(t, y0 + 8.4, -0.12), brass, flat);
  }
  // ---- the PILASTERS: jade with a brass spine, a lamp in each ----
  const spots = []; for (const l of at.pilasters){ const m = l.at(-3), x = m.position.x, z = m.position.z, side = Math.abs(z) > H + 0.5 && Math.abs(x) <= H + 0.1 ? (z > 0 ? 'n' : 's') : x > 0 ? 'e' : 'w', t = along(side, side === 'n' || side === 's' ? x : z), s = S[side]; drop(l.slice(-2)); drop(l.slice(0, -3)); spots.push([side, t]);
    redraw(m, roundBlock(0.8, W, 0.33, { r: 0.1, batter: 0, lip: 0.03, seg: 1 }), green); s(B(0.2, W - 7, 0.05, t, W / 2 + 1.4, 0.4), brass, flat); s(B(1.7, 0.3, 0.72, t, 0.95, 0.03), brass, flat); s(B(1.3, 2.4, 0.04, t, 2.6, 0.39), greenD, flat); s(B(0.34, 1.5, 0.05, t, 2.6, 0.4), lamp, flat); s(roundBlock(1.05, 0.9, 0.5, { r: 0.1, batter: -0.1, lip: 0.06, seg: 1 }).translate(t, W - 2.0, 0.1), brass, both); }
  for (const l of at.wall){ const [back, plinth, cornice] = l; back.userData.noDetail = true; for (const m of [plinth, cornice]){ m.userData.noDetail = true; } }
  for (const s in S) for (let i = 0; i < 40; i++){ const t = -H + (i + 0.5) * H / 20; S[s](B(0.7, 0.12, 0.04, t, W - 0.7, 0.72), i % 2 ? brass : cut, both); }
  for (const s in S){ const ry = TURN[s]; S[s].done(-Math.sin(ry) * off, 0, -Math.cos(ry) * off, { ry }); }

  // ---- the ROOF: coffers between the girders, long banners hung from them ----
  { const Q = K.sheaf(); for (const m of at.girders){ const w = K.span(m)[0], z = m.position.z; Q(lattice(w, 1.5, 0.9, 0.16).translate(0, W + 0.3, z), brass, { high: true });
      for (const x of [-H * 0.62, H * 0.62]){ const k = Math.abs(Math.round(z / 5)) % 2, h = 7.5; Q(pennon(2.6, h, 1.1).translate(x, W - 0.7 - h / 2, z), cloth[k], both); for (const s of [-1, 1]){ const f = g => s > 0 ? g : g.rotateY(PI); Q(f(pennon(2.1, h - 0.7, 0.95)).translate(x, W - 0.75 - h / 2, z + s * 0.02), thread, both); Q(f(pennon(1.9, h - 0.9, 0.9)).translate(x, W - 0.75 - h / 2, z + s * 0.035), cloth[k], both); Q(f(new THREE.CircleGeometry(0.62, 6)).translate(x, W - 3.6, z + s * 0.05), thread, both); Q(f(new THREE.CircleGeometry(0.4, 6)).translate(x, W - 3.6, z + s * 0.06), cloth[1 - k], both); } Q(B(3, 0.16, 0.16, x, W - 0.65, z), brass, both); }
      Q(B(0.5, 0.2, 0.5, 0, W - 1.6, z), brass, both); Q(turned([[0, -0.7], [0.5, -0.3], [0.62, 0.1], [0.3, 0.6], [0, 0.6]], 8).translate(0, W - 2.3, z), lamp, both); }
    Q(new THREE.PlaneGeometry(H * 2 + 2, H * 2 + 2).rotateX(PI / 2).translate(0, W + 1.6, 0), greenD, both); for (let x = -H + 5; x < H; x += 10) Q(B(0.7, 0.8, H * 2 + 2, x, W + 1.0, 0), green, both); drop(at.girders); Q.done(); }

  // ---- the THRONE ----
  { const [tower, ...lines] = at.alcove, zb = H, Q = K.sheaf(); tower.userData.noDetail = true; drop(lines); K.host = tower; redraw(tower, roundBlock(size(tower).width / 2, W, 0.6, { r: 0.12, batter: 0, lip: 0.03, seg: 1 }), greenD); K.host = null;
    const q = (g, m, o = flat) => Q(g, m, o);   // (seen from the room it faces -z: built turned about below)
    for (const s of [-1, 1]){ q(B(0.7, W, 0.3, s * 5.2, W / 2, 0), green); q(B(0.18, W - 2, 0.34, s * 5.2, W / 2, 0), brass); for (let k = 0; k < 3; k++) q(B(0.1, W - 4 - k * 2, 0.1, s * (2.7 + k * 0.5), W / 2 + k, 0.1), brass); q(roundBlock(0.55, 3.4, 0.06, { r: 0.05, batter: 0, lip: 0.02, seg: 1 }).translate(s * 4.2, 3.6, 0.1), green); }
    const old = at.panel; drop(old); const top0 = at.steps.length / 4 * 0.32, py = top0 + 5.6, oct = (w, h, c) => { const s = new THREE.Shape(); s.moveTo(-w, -h + c); s.lineTo(-w + c, -h); s.lineTo(w - c, -h); s.lineTo(w, -h + c); s.lineTo(w, h - c); s.lineTo(w - c, h); s.lineTo(-w + c, h); s.lineTo(-w, h - c); s.closePath(); return new THREE.ShapeGeometry(s); };
    q(oct(2.35, 4.75, 1.0).translate(0, py, 0.16), brass); q(oct(2.1, 4.5, 0.9).translate(0, py, 0.17), glow); q(oct(1.2, 3.2, 0.7).translate(0, py + 0.3, 0.18), hot); for (const x of [-1.05, 0, 1.05]) q(B(0.1, 9, 0.08, x, py, 0.2), frame); for (const y of [-3, -1.5, 0, 1.5, 3]) q(B(4.2, 0.1, 0.08, 0, py + y, 0.2), frame);
    q(new THREE.CylinderGeometry(1.0, 1.0, 0.16, 6).rotateX(PI / 2).translate(0, py + 1.6, 0.26), brass); q(new THREE.CylinderGeometry(0.72, 0.72, 0.18, 6).rotateX(PI / 2).translate(0, py + 1.6, 0.28), cushion); q(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 3).rotateX(PI / 2).translate(0, py + 1.6, 0.3), brass);
    Q.done(0, 0, zb, { ry: PI });
    const steps = at.steps.filter(m => size(m).height > 0.1), lights = at.steps.filter(m => size(m).height <= 0.1); steps.forEach((m, i) => { const p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, D = K.sheaf(); K.host = null; redraw(m, roundBlock(hx, h, hz, { r: 0.1, batter: 0, lip: 0.03, seg: 1 }), i % 2 ? green : greenD); D(B(p.width - 0.3, 0.05, 0.03, 0, h - 0.24, -hz - 0.01), lamp, flat); D(B(p.width - 0.1, 0.06, 0.03, 0, h - 0.05, -hz - 0.01), brass, flat); D(B(2.2, 0.02, p.depth, 0, h + 0.005, -0.01), cushion, flat); for (const s of [-1, 1]) D(B(0.1, 0.022, p.depth, s * 1.15, h + 0.006, -0.01), brass, flat); D.done(m.position.x, 0, m.position.z); }); drop(lights);
    const [seat, a1, a2, back, line] = at.seat, p = size(seat), D = K.sheaf(), x = seat.position.x, z = seat.position.z, y = p.height; K.host = seat; drop([line, back]); redraw(seat, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.12, batter: 0.02, lip: 0.05, seg: 1 }), red); for (const a of [a1, a2]) redraw(a, roundBlock(0.2, 1.0, 0.62, { r: 0.1, batter: 0.04, lip: 0.06, seg: 2 }), red);
    D(oct(0.95, 1.6, 0.45).rotateY(PI).translate(0, y + 1.35, 0.44), brass, flat); D(roundBlock(0.82, 2.9, 0.12, { r: 0.1, batter: 0.06, lip: 0.05, seg: 1 }).translate(0, y + 1.3, 0.34), red); D(roundBlock(0.55, 2.0, 0.05, { r: 0.1, batter: 0.04, lip: 0.05, seg: 1 }).translate(0, y + 1.2, 0.2), cushion, flat); D(roundBlock(0.7, 0.14, 0.42, { r: 0.12, batter: 0.02, lip: 0.05, seg: 2 }).translate(0, y + 0.02, -0.08), cushion, flat); for (const s of [-1, 1]) D(B(0.44, 0.08, 1.28, s * 1.05, y + 0.48, 0), brass, flat); D.done(x, 0, z); K.host = null;
    for (const s of [-1, 1]){ const F = K.sheaf(); F(turned([[0.5, 0], [0.5, 0.14], [0.16, 0.3], [0.12, 2.2], [0.5, 2.5], [0.58, 2.75], [0, 2.6]], 10).translate(0, 0, 0), brass, flat); F(fire(0.4, 1.0, 5 + s).translate(0, 2.6, 0), lamp, flat); F(fire(0.2, 0.6, 3).translate(0, 2.62, -0.05), hot, flat); F.done(s * 3.1, top0 - 0.64, zb - 0.62); K.pool(s * 4, zb - 5.4, 4.4, pal.lamp, 0.3); }
    K.pool(0, zb - 6.5, 6.5, pal.glow, 0.34); }

  // ---- the PLANTERS: jade troughs with a brass lip, clipped shrubs on the low ones ----
  for (const l of at.planters){ const [m, rim, b1, b2] = l, p = size(m), hx = p.width / 2, hz = p.depth / 2, h = p.height, D = K.sheaf(), s = -Math.sign(m.position.x); K.host = m; redraw(m, roundBlock(hx, h, hz, { r: 0.12, batter: 0.02, lip: 0.05, seg: 1 }), green); redraw(rim, roundBlock(hx + 0.08, 0.14, hz + 0.08, { r: 0.12, batter: 0, lip: 0.04, seg: 1 }), brass); drop([b1, b2]);
    for (const k of [-1, 1]){ D(B(0.05, 0.09, hz * 2 - 0.3, k * (hx + 0.02), h - 0.24, 0), lamp, flat); D(B(0.05, 0.16, hz * 2 - 0.1, k * (hx + 0.02), 0.14, 0), greenD, flat); if (h > 1) for (let u = -hz + 0.5; u < hz - 0.2; u += 0.75) D(B(0.05, h - 0.9, 0.4, k * (hx + 0.01), h / 2, u), greenD, flat); } D.done(m.position.x, 0, m.position.z); K.pool(m.position.x + s * 2, m.position.z, 2.8, pal.lamp, 0.2); }
  K.host = null;
  // ---- daylight laid across the floor from the west windows ----
  for (let z = -H + 3; z < H; z += 6) for (let i = 0; i < 3; i++) K.pool(H - 4 - i * 3.6, z - i * 1.6, 2.5, pal.sun, 0.22 - i * 0.05);
}
