// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HERO SHIPS' LOOK (world/remodel.js runs it over whichever cabin of world/arenas/hero-ship.js you stand in): one hull,
   three hands. Every hold has windows onto the stars between its frames; the Jedi's is ivory and wood under a night-blue
   vault, the trooper's the citadel's white shell with the unit's red, the Mando's patched plate, rust and warm lamps. */

import * as THREE from 'three';
import { shared } from '../../state.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, notch, notchFrame, roundRect, rectFrame, pill, plate, archPanel, archFrame, sunburst, clanHelm } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true }, high = { high: true, thin: true }, both = { flat: true, high: true };
const H = 13, OFF = 13.7, WH = 3.5, TOP = 7.2, NOSE = -6.2, NW = 5.2;   // the cabin's own measures (hero-ship.js)
const FRAMES = [-4.6, -1.4, 1.8, 5, 8.2, 11.4], BAYS = [-3, 0.2, 3.4, 6.6, 9.8];

export function remodelHeroShip(group, at, T){
  if (!T.surf || !at.kind) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G } = K, kind = at.kind, jedi = kind === 'jedi', mando = kind === 'mando', rich = !at.low;
  const was = new Map(), size = m => was.get(m) || K.size(m), redraw = (m, g, mat) => { was.set(m, size(m)); K.redraw(m, g, mat); };
  const wall = M(pal.wall), wallD = M(pal.wallD), dado = M(pal.dado), rib = M(pal.rib), trim = M(pal.trim), accent = M(pal.accent), seat = M(pal.seat), metal = M(pal.metal), dark = M(pal.dark), lamp = G(pal.lamp), holo = G(pal.holo);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cs = mando ? 1 : 6;   // (the Mando's corners are cut, not rounded)
  const moving = new Set((shared.hubAnim || []).map(a => a.obj)), clear = k => K.drop((at[k] ? at[k].rest : []).filter(m => !moving.has(m) && m.isMesh));
  const block = (m, mat, r = 0.12, batter = 0.03) => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: mando ? r * 0.5 : r, batter, lip: 0.05, seg: mando ? 1 : 2 }), mat); return p; };
  const sides = (m, f, long = false) => { const p = size(m), S = K.sheaf(); K.host = m;
    for (let k = 0; k < 4; k++){ const ax = k % 2 === 0, len = ax ? p.width : p.depth, out = (ax ? p.depth : p.width) / 2; if (long && len < Math.max(p.width, p.depth)) continue; f((g, mat, o = flat) => S(g.rotateY(k * PI / 2), mat, o), len, out); }
    S.done(m.position.x, m.position.y - p.height / 2, m.position.z); K.host = null; };
  const panelled = (m, body, inset, line) => { const p = block(m, body), h = p.height; sides(m, (S, L, z) => { S(plate(L - 0.36, h - 0.44, 0.14, 0.05, cs).translate(0, h * 0.48, z - 0.02), inset); S(pill(Math.max(0.3, L - 0.8), 0.09).translate(0, h * 0.72, z + 0.05), line); }); return p; };
  for (const k of ['shell', 'cockpit', 'hold', 'ramp']) clear(k);

  // ---- the SIDE WALLS: a window in every bay (none behind the locker), a dado, a rail ----
  for (const sx of [-1, 1]){ const S = K.sheaf(), f = -OFF, L = OFF * 2, A = z => sx * z, s = new THREE.Shape(), wy = 2.35, ww = 2.0, wh = 1.5, wins = BAYS.filter(z => !(sx < 0 && z === 3.4)); K.host = null;
    s.moveTo(-L / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, WH + 0.2); s.lineTo(-L / 2, WH + 0.2); s.closePath();
    const arch = (x, w, h, y) => { const p = new THREE.Path(), r = w / 2; p.moveTo(x - r, y); p.lineTo(x + r, y); p.lineTo(x + r, y + h - r); p.absarc(x, y + h - r, r, 0, PI, false); p.closePath(); return p; };
    for (const z of wins) if (jedi) for (const d of [-0.62, 0.62]) s.holes.push(arch(A(z) + d, 0.9, 1.75, 1.55)); else s.holes.push(roundRect(ww, wh, mando ? 0.45 : 0.6, THREE.Path, A(z), wy));
    S(new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: false, curveSegments: cs }).translate(0, 0, f - 0.45), wall, thin);
    for (const z of BAYS){ const a = A(z), open = wins.includes(z);
      if (open && jedi) for (const d of [-0.62, 0.62]) S(archFrame(0.9, 1.75, 0.12, 0.14, 7).translate(a + d, 1.55, f), trim, flat);
      if (open && !jedi){ S(rectFrame(ww, wh, mando ? 0.45 : 0.6, 0.2, 0.2, cs).translate(a, wy, f), mando ? dado : wallD, thin); if (mando) for (const [u, v] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) S(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 6).rotateX(PI / 2).translate(a + u * 1.0, wy + v * 0.76, f + 0.22), trim, flat); else S(pill(1.5, 0.12).translate(a, wy - 1.12, f + 0.05), lamp, flat); }
      if (!open) S(plate(2.4, 2.2, 0.3, 0.1, cs).translate(a, 2.2, f), wallD, flat);
      S(plate(2.5, 0.95, 0.16, 0.12, cs).translate(a, 0.62, f), jedi ? dado : mando ? wallD : dado, flat); if (jedi){ S(rectFrame(2.0, 0.5, 0.08, 0.06, 0.05).translate(a, 0.62, f + 0.12), trim, flat); } else if (mando) S(B(2.5, 0.14, 0.03, a, 0.95, f + 0.13), trim, flat); else S(B(2.5, 0.16, 0.03, a, 0.8, f + 0.13), accent, flat); }
    S(B(L, 0.12, 0.26, 0, 1.24, f + 0.1), jedi ? trim : metal, flat); S(B(L, 0.05, 0.05, 0, 1.15, f + 0.2), lamp, flat); S(B(L, 0.2, 0.36, 0, 0.1, f + 0.14), dark, flat);
    S(roundBlock(L / 2, 0.36, 0.3, { r: 0.12, batter: 0, lip: 0.08, seg: 2 }).translate(0, WH, f + 0.1), jedi ? trim : mando ? accent : wallD, thin);
    if (mando) for (const [y, r, m] of [[3.22, 0.09, metal], [3.02, 0.06, accent]]) S(new THREE.CylinderGeometry(r, r, L, 6).rotateZ(PI / 2).translate(0, y, f + 0.3), m, flat);
    S.done(0, 0, 0, { ry: sx > 0 ? -PI / 2 : PI / 2 }); }

  // ---- the VAULT and its FRAMES ----
  { const S = K.sheaf(), span = (t, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [Math.cos(a) * (OFF - t), WH + Math.sin(a) * (TOP - WH - t * 0.8)]; });
    const skin = K.put(new THREE.CylinderGeometry(OFF, OFF, OFF * 2 + 0.6, 28, 1, true, -PI / 2, PI).rotateX(-PI / 2).scale(1, (TOP - WH) / OFF, 1).translate(0, WH, 0), M(pal.vault, THREE.BackSide), 0, 0, 0, both); skin.receiveShadow = false;
    const ringOf = (t0, t1, d) => { const s = new THREE.Shape(), o = span(t0), i = span(t1); s.moveTo(OFF - t0, 0); for (const [x, y] of o) s.lineTo(x, y); s.lineTo(-(OFF - t0), 0); s.lineTo(-(OFF - t1), 0); for (const [x, y] of [...i].reverse()) s.lineTo(x, y); s.lineTo(OFF - t1, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
    for (const z of [...FRAMES, -9.4]){ S(ringOf(-0.1, 0.5, 0.42).translate(0, 0, z), rib, high); S(ringOf(0.44, 0.56, jedi ? 0.16 : 0.1).translate(0, 0, z), jedi ? trim : mando ? trim : lamp, both); if (mando) S(ringOf(-0.1, 0.3, 0.8).translate(0, 0, z), dark, both); }
    for (const a of [0.24, 0.38, 0.62, 0.76]){ const x = Math.cos(a * PI) * (OFF - 0.06), y = WH + Math.sin(a * PI) * (TOP - WH - 0.05); S(B(jedi ? 0.12 : 0.2, 0.1, OFF * 2, x, y, 0), jedi ? trim : mando ? metal : wall, both); }
    if (jedi) for (const z of BAYS){ const q = sunburst(1.3, 16); for (const [k, m] of [['rays', trim], ['disc', M(pal.wall)], ['gem', lamp]]) S(q[k].rotateX(PI / 2).translate(0, TOP - 0.16, z), m, both); for (const sx of [-1, 1]) for (const [u, v] of [[4.4, 0.7], [5.6, -0.6], [8.9, 0.5], [7.4, -0.2]]){ const y = WH + Math.sqrt(1 - (u / OFF) ** 2) * (TOP - WH) - 0.09; S(new THREE.CircleGeometry(0.13, 4).rotateX(PI / 2).translate(sx * u, y, z + v), trim, both); } }
    // the lamps: a gold lantern, a lit pill, a caged work light
    BAYS.forEach((z, i) => { for (const sx of [-1, 1]){ const x = sx * 6.2, y = WH + Math.sqrt(1 - (x / OFF) ** 2) * (TOP - WH) - 0.12;
      if (jedi){ if (i % 2) continue; S(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4).translate(x, y - 0.4, z), trim, both); S(turned([[0.06, 0.25], [0.34, 0.05], [0.3, 0], [0.05, 0]], 8).translate(x, y - 1.0, z), trim, both); S(turned([[0.03, -0.5], [0.2, -0.36], [0.28, 0]], 8).translate(x, y - 1.0, z), lamp, both); }
      else if (mando){ S(roundBlock(0.55, 0.22, 0.32, { r: 0.08, batter: 0, lip: 0.04, seg: 1 }).translate(x, y - 0.1, z), dark, both); S(B(0.9, 0.12, 0.46, x, y - 0.24, z), lamp, both); for (const u of [-0.3, 0, 0.3]) S(B(0.05, 0.16, 0.56, x + u, y - 0.26, z), trim, both); }
      else { S(plate(2.3, 0.8, 0.4, 0.1).rotateX(PI / 2).rotateZ(-sx * 0.12).translate(x, y, z), wall, both); S(pill(1.9, 0.42).rotateX(PI / 2).rotateZ(-sx * 0.12).translate(x, y - 0.12, z), lamp, both); }
      if (rich) K.pool(x, z, 3.6, pal.lamp, 0.2); } });
    if (mando) for (const [x, r, m] of [[-0.5, 0.16, metal], [0, 0.1, accent], [0.45, 0.2, dark], [1.0, 0.08, trim]]) S(new THREE.CylinderGeometry(r, r, OFF * 2, 7).rotateX(PI / 2).translate(x, TOP - 0.7, 0), m, both);
    if (kind === 'trooper'){ S(roundBlock(0.7, 0.24, OFF, { r: 0.2, batter: 0, lip: 0.05, seg: 2 }).translate(0, TOP - 0.42, 0), wall, both); S(B(0.7, 0.05, OFF * 2 - 1, 0, TOP - 0.57, 0), lamp, both); }
    S.done(); }

  // ---- the END WALLS: the doorway to the cockpit, the canopy, the mouth of the ramp ----
  const profileWall = holes => { const s = new THREE.Shape(); s.moveTo(-OFF, 0); holes(s); s.lineTo(OFF, 0); for (let i = 0; i <= 24; i++){ const a = i / 24 * PI; s.lineTo(Math.cos(a) * OFF, WH + Math.sin(a) * (TOP - WH)); } s.closePath(); return s; };
  const cut = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: cs });
  { const S = K.sheaf(), dw = NW * 2, dh = 4.7, r = 1.5; K.host = null; S(cut(profileWall(s => notch(s, -NW, NW, dh, r)), 0.3).translate(0, 0, NOSE), wall, high);
    S(notchFrame(dw, dh, r, 0.5, 0.75, cs).translate(0, 0, NOSE - 0.15), rib, high); S(notchFrame(dw + 0.3, dh + 0.15, r + 0.15, 0.13, 0.08, cs).translate(0, 0, NOSE + 0.6), jedi || mando ? trim : accent, both); S(notchFrame(dw - 0.1, dh - 0.05, r, 0.05, 0.1, cs).translate(0, 0, NOSE + 0.4), lamp, both);
    for (const sx of [-1, 1]){ const x = sx * 9.15, z = NOSE + 0.32; S(plate(5.6, 1.9, 0.24, 0.1, cs).translate(x, 2.25, z), dark, flat); S(rectFrame(5.6, 1.9, 0.24, 0.16, 0.2, cs).translate(x, 2.25, z), jedi ? trim : mando ? accent : wallD, flat); S(plate(5.9, 0.7, 0.12, 0.12, cs).translate(x, 0.6, z), dado, flat); S(B(6.4, 0.1, 0.12, x, 1.08, z + 0.05), jedi || mando ? trim : accent, flat);
      if (jedi){ const q = sunburst(0.75, 14); for (const [k, m] of [['rays', trim], ['disc', accent], ['gem', lamp]]) S(q[k].translate(x - sx * 0.6, 4.15, z + 0.04), m, flat); } else for (let k = -2; k < 3; k++) S(pill(0.7, 0.2).translate(x + k * 0.95 - sx * 0.3, 3.75, z + 0.03), k % 2 ? trim : lamp, flat); }
    S.done(); for (const m of at.cockpit.rest) if (moving.has(m) && m.position.z > NOSE - 0.5) m.position.z = NOSE + 0.46; }
  { const S = K.sheaf(), z = -OFF; K.host = null;   // three tall panes across the nose
    const s = profileWall(() => {}); for (const [x, w] of [[-3.45, 2.7], [0, 3.6], [3.45, 2.7]]){ const h = x ? 3.7 : 4.3, y = 1.35 + h / 2; s.holes.push(roundRect(w, h, x ? 0.7 : 0.9, THREE.Path, x, y)); S(rectFrame(w, h, x ? 0.7 : 0.9, 0.16, 0.3, cs).translate(x, y, z), jedi || mando ? trim : wallD, both); S(rectFrame(w - 0.1, h - 0.1, 0.7, 0.05, 0.08, cs).translate(x, y, z - 0.15), lamp, both); }
    S(cut(s, 0.4).translate(0, 0, z - 0.4), wall, high); S.done(); }
  { const S = K.sheaf(), z = OFF; K.host = null; S(cut(profileWall(s => notch(s, -5.5, 5.5, 3.5, 0.9)), 0.4), wall, thin); const F = (g, m, o) => S(g.rotateY(PI), m, o);
    F(notchFrame(11, 3.5, 0.9, 0.55, 0.6, cs).translate(0, 0, 0), rib, high); F(notchFrame(11.3, 3.65, 1.05, 0.14, 0.1, cs).translate(0, 0, 0.6), jedi || mando ? trim : accent, both); F(notchFrame(10.9, 3.45, 0.9, 0.06, 0.1, cs).translate(0, 0, 0.4), lamp, both);
    for (const sx of [-1, 1]){ F(plate(5.4, 1.9, 0.24, 0.12, cs).translate(sx * 9.4, 2.3, 0), jedi ? accent : wallD, flat); F(plate(5.4, 0.8, 0.14, 0.14, cs).translate(sx * 9.4, 0.65, 0), dado, flat); F(B(5.8, 0.1, 0.18, sx * 9.4, 1.18, 0), jedi || mando ? trim : metal, flat); if (jedi){ const q = sunburst(0.8, 16); F(q.rays.translate(sx * 9.4, 2.3, 0.16), trim, flat); F(q.gem.translate(sx * 9.4, 2.3, 0.16), lamp, flat); } else for (let k = 0; k < 3; k++) F(B(4.6, 0.16, 0.05, sx * 9.4, 1.8 + k * 0.45, 0.14), k === 1 ? accent : dark, flat); }
    S.done(0, 0, z); }

  // ---- the RAMP: a gangway out into the hub's own light ----
  { const S = K.sheaf(), l = 6.6; K.host = null; const R0 = g => g.translate(0, -0.05, H + 3.1);
    S(R0(B(10.8, 0.2, l, 0, 0, 0)), M(pal.walk), flat); for (let i = 0; i < 12; i++) S(R0(B(10, 0.05, 0.12, 0, 0.12, -l / 2 + 0.4 + i * 0.56)), metal, flat); for (const sx of [-1, 1]) S(R0(B(0.14, 0.14, l, sx * 5.2, 0.14, 0)), lamp, flat);
    S(new THREE.PlaneGeometry(12.4, 7).rotateY(PI).translate(0, 0.6, H + 6.4), G(pal.day), both); for (const sx of [-1, 1]) S(B(0.3, 5.6, 6, sx * 5.75, 1.0, H + 3.6), wallD, both); S(B(11.8, 0.3, 6, 0, 3.7, H + 3.6), wallD, both); S.done(); K.pool(0, H - 1.6, 6.5, pal.day, 0.4);
    for (const m of at.ramp.solid){ const p = size(m); redraw(m, turned([[0.5, -p.height / 2], [0.46, -p.height / 2 + 0.3], [0.32, -p.height / 2 + 0.55], [0.32, p.height / 2 - 0.5], [0.46, p.height / 2]], mando ? 6 : 12), jedi || mando ? trim : wallD); } }

  // ---- the DECK: boards or plates, a runner from the ramp to the helm, a ring round the map ----
  { const S = K.sheaf(), y = 0.05, deck = M(pal.deck), walk = M(pal.walk), P = (w, d, x, z, q, m) => S(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(x, y + q, z), m, flat); K.host = null;
    if (rich) P(H * 2, H * 2, 0, 0, 0, deck);   // (on Low the arena's own deck floor shows: one coat, not two)
    const step = jedi ? 0.95 : 2.6; for (let x = -H + step; x < H; x += step) P(0.05, H * 2, x, 0, 0.006, dark); if (jedi) for (let i = 0; i < 27; i++) for (const o of [0, 1]) P(0.95, 0.05, -H + (i + 0.5) * 0.95, -H + ((i * 5 + o * 13) % 26) + 0.5, 0.006, dark); else for (let z = -H + 2.6; z < H; z += 2.6) P(H * 2, 0.05, 0, z, 0.006, dark);
    P(2.5, 19, 0, 3.4, 0.014, walk); P(2.5, 6.4, 0, -8.4, 0.013, walk); for (const sx of [-1, 1]){ P(0.14, 25.6, sx * 1.32, 0.1, 0.018, jedi || mando ? trim : lamp); if (kind === 'trooper') P(0.4, 19, sx * 2.1, 3.4, 0.014, accent); }
    if (!jedi) for (let z = -11; z < 12.6; z += 0.62) P(2.1, 0.12, 0, z, 0.02, metal); else for (let z = -10.4; z < 12; z += 1.6) S(new THREE.CircleGeometry(0.34, 4).rotateX(-PI / 2).translate(0, y + 0.02, z), trim, flat);
    const ring = (a, b, m, q = 0.024) => S(new THREE.RingGeometry(a, b, 56).rotateX(-PI / 2).translate(0, y + q, -0.5), m, flat); ring(2.2, 4.3, jedi ? M(pal.wall) : walk); ring(4.2, 4.36, trim, 0.03); ring(2.5, 2.6, trim, 0.03); for (let k = 0; k < 16; k++) S(new THREE.RingGeometry(3.45, 4.1, 3, 1, k / 16 * PI * 2, PI / 8 * 0.84).rotateX(-PI / 2).translate(0, y + 0.028, -0.5), k % 2 ? accent : jedi ? M(pal.wallD) : metal, flat);
    for (let i = 0; i < 14; i++) S(new THREE.PlaneGeometry(0.5, 0.7).rotateX(-PI / 2).rotateY(0.6).translate(-5.2 + i * 0.8, y + 0.01, H - 0.45), i % 2 ? dark : trim, flat);
    S.done(); }

  // ---- the COCKPIT: padded bulkheads, a swept dash, two proper seats ----
  { const [b0, c0, b1, c1, dash, ...seats] = at.cockpit.solid; K.drop([c0, c1]);
    for (const [m, sx] of [[b0, -1], [b1, 1]]){ const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.1, batter: 0, lip: 0.05, seg: 1 }), wall); const S = K.sheaf(), z = p.width / 2 + 0.01, L = p.depth; K.host = m;   // (its face to the pilots)
      S(plate(L - 0.8, 0.9, 0.16, 0.08, cs).translate(0, 0.65, z), dado, flat); S(B(L - 0.4, 0.1, 0.14, 0, 1.25, z), jedi || mando ? trim : accent, flat); for (let i = 0; i < 3; i++){ const u = (i - 1) * 2.0; S(plate(1.7, 1.7, 0.3, 0.08, cs).translate(u, 2.4, z), wallD, flat); if (i === 1){ S(plate(1.3, 1.1, 0.16, 0.04, cs).translate(u, 2.5, z + 0.08), dark, flat); for (let k = 0; k < 3; k++) S(pill(0.3 + (k * 37 % 5) * 0.16, 0.12).translate(u - 0.1, 2.8 - k * 0.3, z + 0.13), k ? holo : lamp, flat); } else for (let k = 0; k < 4; k++) S(pill(0.9, 0.12).translate(u, 1.95 + k * 0.3, z + 0.09), k === 3 ? lamp : dark, flat); }
      S(B(L, 0.06, 0.06, 0, 3.6, z), lamp, flat); S.done(m.position.x, 0, m.position.z, { ry: -sx * PI / 2 }); K.host = null; }
    const p = block(dash, dark, 0.3, 0.12), S = K.sheaf(), z = p.depth / 2, W = p.width; K.host = dash; S(plate(W - 0.5, 0.56, 0.2, 0.12, cs).translate(0, 0.5, z - 0.1), jedi ? dado : wall, flat); S(B(W - 0.3, 0.07, 0.08, 0, 0.9, z), lamp, flat); S(roundBlock(W / 2 + 0.3, 0.12, 0.85, { r: 0.4, batter: 0, lip: 0.05, seg: cs }).translate(0, 1.04, 0), jedi || mando ? trim : wall);
    for (let i = -2; i <= 2; i++) S(rectFrame(1.7, 0.6, 0.12, 0.07, 0.06, cs).rotateX(-PI / 2 + 0.55).translate(i * 2.1, 1.17, 0.1), dark, flat); if (rich) for (let i = 0; i < 26; i++) S(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 6).translate(-4.2 + i * 0.336, 1.13, -0.45 - (i % 2) * 0.18), i % 3 ? holo : lamp, flat);
    for (const u of [-2.4, 2.4]){ S(new THREE.TorusGeometry(0.3, 0.05, 5, 14, PI * 1.3).rotateZ(-PI * 0.15 + PI).rotateX(-0.5).translate(u, 1.36, 0.75), dark, flat); S(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 6).rotateX(0.9).translate(u, 1.2, 0.6), metal, flat); } S.done(dash.position.x, 0, dash.position.z); K.host = null; K.pool(0, -9.4, 4.5, pal.holo, 0.34);
    for (const m of seats){ const S = K.sheaf(), x = m.position.x, z = m.position.z; redraw(m, turned([[0.62, -0.275], [0.55, -0.15], [0.22, -0.05], [0.22, 0.275]], mando ? 6 : 12), metal); K.host = m; const Q = (w, h, d, y, zz, rx, mat, r = 0.2) => S(roundBlock(w / 2, h, d / 2, { r, batter: 0.02, lip: 0.1, seg: 3 }).rotateX(rx).translate(0, y, zz), mat);
      Q(1.15, 0.3, 1.1, 0.68, 0, 0, seat); Q(1.1, 1.35, 0.3, 1.42, 0.56, 0.15, seat, 0.14); Q(0.62, 0.42, 0.26, 2.28, 0.7, 0.15, jedi || mando ? trim : wall, 0.12); for (const s of [-1, 1]){ S(roundBlock(0.1, 0.12, 0.42, { r: 0.08, batter: 0, lip: 0.04, seg: 2 }).translate(s * 0.68, 1.06, 0.02), jedi || mando ? trim : wall); S(B(0.08, 0.34, 0.1, s * 0.66, 0.86, 0.3), metal, flat); S(B(0.1, 1.1, 0.05, s * 0.3, 1.44, 0.41).rotateX(0), accent, flat); } S.done(x, 0, z); K.host = null; } }

  // ---- the GALAXY TABLE, the post by the ramp ----
  { const [m] = at.table.solid, h = size(m).height, S = K.sheaf(); const top = at.table.rest.find(q => q.isMesh && q.geometry.type === 'CylinderGeometry' && q.position.y === 1.0);
    redraw(m, turned([[2.1, -h / 2], [2.05, -h / 2 + 0.12], [1.5, -h / 2 + 0.3], [1.42, h / 2 - 0.3], [2.0, h / 2]], jedi ? 24 : mando ? 8 : 32), jedi ? dado : mando ? M(pal.wallD) : wall); if (top) redraw(top, turned([[2.1, -0.08], [2.34, 0], [2.3, 0.06], [2.05, 0.06], [1.98, 0.02], [0, 0.02]], mando ? 8 : 32), jedi || mando ? trim : wallD); K.host = m;
    const n = mando ? 8 : 12; for (let i = 0; i < n; i++) S(pill(0.34, 0.3).translate(0, 0.5, mando ? 1.42 : 1.52).rotateY((i + 0.5) / n * PI * 2), i % 2 ? holo : jedi || mando ? trim : accent, flat); S(new THREE.TorusGeometry(2.08, 0.05, 4, 32).rotateX(PI / 2).translate(0, 0.14, 0), holo, flat); S.done(m.position.x, 0, m.position.z); K.host = null; K.pool(0, -0.5, 6.5, pal.holo, 0.4); }
  if (at.post) for (const m of at.post.solid){ const h = size(m).height; redraw(m, turned([[0.5, -h / 2], [0.45, -h / 2 + 0.15], [0.2, -h / 2 + 0.35], [0.18, h / 2 - 0.25], [0.42, h / 2]], mando ? 6 : 14), jedi || mando ? trim : wall); K.pool(m.position.x, m.position.z, 2.6, pal.holo, 0.3); }

  // ---- the CALLS FOR AID board: a framed screen on a foot, the petitions lit on its face ----
  { const c = at.callStone; if (c && c.slab){ const m = c.slab, S = K.sheaf(), y0 = m.position.y - size(m).height / 2; K.drop([c.cap]); redraw(m, roundBlock(1.5, 2.1, 0.35, { r: mando ? 0.1 : 0.22, batter: 0, lip: 0.06, seg: mando ? 1 : 3 }), jedi ? dado : mando ? M(pal.wallD) : wall); K.host = m;
    for (const q of [1, -1]){ const f = g => g.rotateY(q > 0 ? 0 : PI); S(f(plate(2.9, 1.62, mando ? 0.12 : 0.2, 0.03, cs).translate(0, 1.1, 0.33)), dark, flat); S(f(rectFrame(2.84, 1.56, mando ? 0.12 : 0.2, 0.08, 0.07, cs).translate(0, 1.1, 0.34)), jedi || mando ? trim : accent, flat); }
    S(roundBlock(1.62, 0.18, 0.46, { r: 0.12, batter: 0, lip: 0.05, seg: 2 }).translate(0, 0, 0), dark); S(roundBlock(1.6, 0.16, 0.42, { r: 0.14, batter: 0, lip: 0.06, seg: 2 }).translate(0, 2.08, 0), jedi || mando ? trim : wallD); S.done(m.position.x, y0, m.position.z); K.host = null; } }

  // ---- the HOLD, each hero's own ----
  const hold = at.hold.solid, comms = m => { const p = panelled(m, jedi ? dado : mando ? M(pal.wallD) : wall, jedi ? wall : dark, lamp), S = K.sheaf(), x = m.position.x - 0.18; K.host = m; S(plate(3.6, 1.3, 0.24, 0.16, cs).rotateY(-PI / 2).translate(0.1, 2.0, 0), dark); S(rectFrame(3.5, 1.2, 0.2, 0.1, 0.1, cs).rotateY(-PI / 2).translate(-0.06, 2.0, 0), jedi || mando ? trim : accent, flat); S(new THREE.CylinderGeometry(0.02, 0.03, 1.2, 5).translate(0.1, 3.2, 1.4), metal, flat); S.done(x, 0, m.position.z); K.host = null; K.pool(m.position.x - 1.4, m.position.z, 2.8, pal.holo, 0.32); return p; };
  if (jedi){ const [saber, com, ...rest] = hold; panelled(saber, dado, M(pal.wall), trim); comms(com); const S = K.sheaf(), x = saber.position.x; K.host = saber;
    S(roundBlock(0.9, 0.12, 1.6, { r: 0.2, batter: 0, lip: 0.05, seg: 2 }).translate(0, 0.98, 0), trim); S(turned([[0.16, 0], [0.12, 0.08], [0.05, 0.14], [0.05, 0.2]], 8).translate(0.2, 1.03, -0.6), metal, flat); S(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 8).rotateX(PI / 2).translate(0.2, 1.1, 0.5), metal, flat); for (const u of [-0.12, 0.1, 0.22]) S(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 8).rotateX(PI / 2).translate(0.2, 1.1, 0.5 + u), dark, flat);
    S(archFrame(2.2, 1.9, 0.14, 0.12, 8).rotateY(PI / 2).translate(-0.72, 1.35, 0), trim, flat); S(archPanel(2.2, 1.9).rotateY(PI / 2).translate(-0.7, 1.35, 0), accent, flat); { const q = sunburst(0.6, 14); S(q.rays.rotateY(PI / 2).translate(-0.62, 2.3, 0), trim, flat); S(q.gem.rotateY(PI / 2).translate(-0.6, 2.3, 0), lamp, flat); } S.done(x, 0, saber.position.z); K.host = null; K.pool(x + 1.4, 3, 2.8, pal.lamp, 0.3);
    for (const m of rest){ if (m.geometry.type === 'CylinderGeometry' ){ const h = size(m).height; redraw(m, turned([[0.34, -h / 2], [0.28, -h / 2 + 0.12], [0.08, -h / 2 + 0.3], [0.07, h / 2 - 0.15], [0.26, h / 2]], 10), trim); const l = K.sheaf(); l(turned([[0.1, 0], [0.3, 0.16], [0.26, 0.46], [0.06, 0.62]], 8).translate(0, h, 0), lamp, flat); l.done(m.position.x, 0, m.position.z); K.pool(m.position.x, m.position.z, 2.6, pal.lamp, 0.32); continue; }
      const p = block(m, dado, 0.14, 0.02), s = K.sheaf(); K.host = m; for (const d of [-0.8, 0.8]){ s(turned([[0.36, 0], [0.5, 0.06], [0.52, 0.14], [0.4, 0.22], [0, 0.24]], 14).translate(0, p.height, d), seat); s(new THREE.TorusGeometry(0.5, 0.03, 4, 18).rotateX(PI / 2).translate(0, p.height + 0.1, d), trim, flat); } s.done(m.position.x, 0, m.position.z); K.host = null; sides(m, (q, L, z) => q(B(L - 0.2, 0.06, 0.04, 0, 0.36, z), trim)); } }
  else if (mando){ const [guns, com, ...crates] = hold; comms(com); block(guns, dark, 0.1, 0); const S = K.sheaf(), x = guns.position.x, face = 0.42; K.host = guns; const Fx = g => g.rotateY(PI / 2);
    S(Fx(rectFrame(3.4, 2.3, 0.2, 0.12, 0.12, 1).translate(0, 1.32, face - 0.04)), trim, flat); S(Fx(plate(3.3, 2.2, 0.2, 0.04, 1).translate(0, 1.32, face - 0.02)), wallD, flat); for (const y of [0.75, 1.75]) S(Fx(B(3.1, 0.09, 0.14, 0, y, face + 0.05)), dark, flat);
    for (let i = 0; i < 5; i++){ const u = -1.3 + i * 0.52, G1 = (g, m) => S(Fx(g.translate(u, 1.25, face + 0.14)), m, flat); G1(B(0.09, 0.7, 0.12, 0, -0.1, 0), dark); G1(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6).translate(0, 0.62, 0.02), metal); G1(B(0.08, 0.4, 0.2, 0, -0.55, 0.02), M(pal.crate)); G1(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6).translate(0, 0.12, 0.12), trim); }
    { const h = clanHelm(0.62); for (const [k, m] of [['shell', metal], ['slit', dark], ['crest', trim]]) S(Fx(h[k].translate(1.4, 1.82, face + 0.12)), m, k === 'slit' ? flat : {}); } S.done(x, 0, guns.position.z); K.host = null; K.pool(x + 1.6, 3, 2.8, pal.lamp, 0.34);
    crates.forEach((m, i) => { const p = block(m, i % 3 === 1 ? dado : M(pal.crate), 0.08, 0.01); sides(m, (q, L, z) => { for (const y of [0.1, p.height - 0.1]) q(B(L + 0.02, 0.14, 0.06, 0, y, z), dark); for (const s of [-1, 1]) q(B(0.13, p.height, 0.06, s * (L / 2 - 0.08), p.height / 2, z), metal); q(plate(0.5, 0.3, 0.06, 0.03, 1).translate(0, p.height * 0.55, z), i % 2 ? trim : wall); }); const s = K.sheaf(); K.host = m; s(B(p.width + 0.06, p.height + 0.04, 0.14, 0, p.height / 2, 0.28), trim, flat); s.done(m.position.x, m.position.y - p.height / 2, m.position.z); K.host = null; }); }
  else { const lockers = hold.slice(0, 3), com = hold[3], benches = hold.slice(4); comms(com);
    for (const m of lockers){ const p = block(m, wall, 0.08, 0.01), S = K.sheaf(), f = p.width / 2, Fx = g => g.rotateY(PI / 2); K.host = m; S(Fx(plate(0.78, 1.5, 0.18, 0.04).translate(0, 1.5, f)), wallD, flat); S(Fx(plate(0.6, 0.62, 0.14, 0.02).translate(0, 1.82, f + 0.04)), dark, flat); S(Fx(B(0.98, 0.18, 0.05, 0, 0.55, f)), accent, flat); for (let k = 0; k < 3; k++) S(Fx(B(0.46, 0.04, 0.03, 0, 1.0 + k * 0.1, f + 0.05)), dark, flat); S(Fx(pill(0.4, 0.09).translate(0, 2.32, f + 0.02)), lamp, flat);
      const h = turned([[0.13, 0], [0.17, 0.06], [0.165, 0.2], [0.14, 0.3], [0.08, 0.36], [0, 0.375]], 10); S(h.translate(f + 0.06, 1.62, 0), wall, flat); S(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 6, 1, true, PI / 2 - 0.8, 1.6).translate(f + 0.06, 1.79, 0), dark, flat); S.done(m.position.x, 0, m.position.z); K.host = null; }
    for (const m of benches){ const p = block(m, metal, 0.1, 0.02), sx = Math.sign(m.position.x), n = Math.floor(p.depth / 1.1 + 0.2), S = K.sheaf(); K.host = m; const Fx = g => g.rotateY(-sx * PI / 2);
      for (let i = 0; i < n; i++){ const u = -p.depth / 2 + 0.55 + i * 1.1 + (p.depth - n * 1.1) / 2, Q = (g, mat, o) => S(Fx(g.translate(u, 0, 0)), mat, o); Q(roundBlock(0.46, 0.16, 0.46, { r: 0.14, batter: 0, lip: 0.08, seg: 2 }).translate(0, 0.63, 0.02), seat); Q(roundBlock(0.44, 1.15, 0.1, { r: 0.09, batter: 0.02, lip: 0.08, seg: 2 }).translate(0, 1.25, -0.42), seat); Q(roundBlock(0.24, 0.26, 0.1, { r: 0.09, batter: 0, lip: 0.06, seg: 2 }).translate(0, 1.98, -0.4), wall);
        Q(new THREE.TorusGeometry(0.3, 0.05, 5, 12, PI).translate(0, 1.6, -0.24), accent, flat); for (const s of [-1, 1]) Q(B(0.07, 0.85, 0.06, s * 0.3, 1.18, -0.24), accent, flat); Q(B(0.5, 0.1, 0.05, 0, 0.98, -0.23), accent, flat); }
      S(new THREE.CylinderGeometry(0.05, 0.05, p.depth, 6).rotateX(PI / 2).translate(-sx * 0.75, 2.95, 0), metal, both); S.done(m.position.x, 0, m.position.z); K.host = null; } }
}
