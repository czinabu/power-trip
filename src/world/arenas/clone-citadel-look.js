// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CLONE CITADEL'S LOOK (world/remodel.js runs it over whichever wing of world/arenas/clone-citadel.js you stand in):
   Tipoca's porcelain shells, windows with soft corners onto the storm, white ribs sweeping up the walls and over to the
   crown of the dome, warm lamplight in small round panes, and the army drawn as men in armour. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, lattice, pennon, notch, notchFrame, roundRect, rectFrame, pill, plate, cloneTrooper, trooperLeg } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true }, high = { high: true, thin: true }, both = { flat: true, high: true };
const TURN = { n: 0, s: PI, e: -PI / 2, w: PI / 2 };   // (a wall's own frame: its face toward +z, the room in front of it)

export function remodelCloneCitadel(group, at, T){
  if (!T.surf) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, drop } = K, was = new Map(), size = m => was.get(m) || K.size(m), redraw = (m, g, mat) => { was.set(m, size(m)); K.redraw(m, g, mat); }, each = (k, f) => (at[k] || []).forEach(f);
  const wall = M(pal.wall), wallD = M(pal.wallD), panel = M(pal.panel), trim = M(pal.trim), metal = M(pal.metal), metalD = M(pal.metalD), blue = M(pal.blue), red = M(pal.red), gold = M(pal.gold), crate = M(pal.crate), dark = M(pal.recess);
  const glow = G(pal.glow), warm = G(pal.lamp), holo = G(pal.holo);
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const block = (m, mat, r = 0.14, batter = 0.03) => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r, batter, lip: 0.06, seg: 2 }), mat); return p; };
  /* dress a box on all four sides (or its two long ones), in its own frame: f(S, len, face) */
  const sides = (m, f, long = false) => { const p = size(m), S = K.sheaf(); K.host = m;
    for (let k = 0; k < 4; k++){ const ax = k % 2 === 0, len = ax ? p.width : p.depth, out = (ax ? p.depth : p.width) / 2; if (long && len < Math.max(p.width, p.depth)) continue; f((g, mat, o = flat) => S(g.rotateY(k * PI / 2), mat, o), len, out); }
    S.done(m.position.x, m.position.y - p.height / 2, m.position.z, { ry: m.rotation.y }); K.host = null; };

  // ---- the WALLS: one smooth shell a side with its windows and doors cut through it ----
  const ends = [];   // where each rib leaves its wall: the dome's ribs go on from there
  each('walls', w => {
    const { off, len: L, Wh, dW, dH, mouthTop: top, door } = w, f = -w.off, S = K.sheaf(), th = TURN[w.side], y0 = w.w0, y1 = w.w1; K.host = null; drop(w.parts); drop(w.portal);
    const mid = door ? dW / 2 + 2.7 : 0, n = Math.max(1, Math.round((off - (mid || w.bay / 2)) / w.bay)), s0 = mid || off / (n + 0.5) / 2, bw = (off - s0) / n, bays = [[0, s0 * 2]], ribs = [];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]){ bays.push([s * (s0 + (i + 0.5) * bw), bw]); ribs.push(s * (s0 + i * bw)); }
    const s = new THREE.Shape(), m0 = s0 + 1.6, m1 = off - 2.2, wins = top ? [] : bays.filter(([a]) => !(door && a === 0 && y0 < dH + 1.5));
    s.moveTo(-L / 2, 0); if (top) notch(s, -m1, -m0, top, 5); if (door) notch(s, -dW / 2, dW / 2, dH, 2.4); if (top) notch(s, m0, m1, top, 5);
    s.lineTo(L / 2, 0); s.lineTo(L / 2, Wh); s.lineTo(-L / 2, Wh); s.closePath();
    const hi = top ? [top + 2.6, Wh - 2.4] : [y0, y1], r = Math.min(1.7, (hi[1] - hi[0]) / 2), gap = 2.2, cy = (hi[0] + hi[1]) / 2, ch = hi[1] - hi[0];
    for (const [a, b] of wins) s.holes.push(roundRect(b - gap, ch, r, THREE.Path, a, cy));
    S(new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, f - 1.6), wall, thin);
    for (const [a, b] of wins){ S(rectFrame(b - gap, ch, r, 0.28, 0.24).translate(a, cy, f), panel, thin); S(rectFrame(b - gap - 0.24, ch - 0.24, r - 0.12, 0.12, 0.1).translate(a, cy, f - 0.5), trim, flat); }
    if (wins.length){ const g = new THREE.PlaneGeometry(off * 2, ch), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * off / 4); const p = K.put(g.translate(0, cy, f - 0.7), w.rain, 0, 0, 0, { ry: th, ...both }); p.userData.noBake = true; p.receiveShadow = false; }
    // under each window: a raised panel, a blue line, a pair of warm panes or a round vent
    const lo = 1.3, up = (top ? 0 : y0) - 1.5;
    if (up - lo > 3) bays.forEach(([a, b], i) => { if (door && !a) return; const h = up - lo, c = (lo + up) / 2, v = Math.min(h * 0.42, 3.4);
      S(plate(b - 2.4, h, 1.1, 0.14).translate(a, c, f), panel, thin); S(pill(b - 3.4, 0.34).translate(a, lo + h * 0.2, f + 0.16), blue, flat);
      if (i % 3 === 2){ S(new THREE.TorusGeometry(v * 0.36, 0.16, 6, 22).translate(a, c + h * 0.12, f + 0.18), wallD, flat); S(new THREE.CircleGeometry(v * 0.34, 20).translate(a, c + h * 0.12, f + 0.16), metalD, flat); for (let k = -1; k < 2; k++) S(B(v * 0.6, 0.12, 0.08, a, c + h * 0.12 + k * v * 0.18, f + 0.2), wallD, flat); }
      else for (const q of [-1, 1]){ S(pill(0.8, v).translate(a + q * 0.85, c + h * 0.12, f + 0.17), warm, flat); S(rectFrame(0.8, v, 0.4, 0.14, 0.12, 4).translate(a + q * 0.85, c + h * 0.12, f + 0.14), wallD, flat); } });
    if (top){ for (const q of [-1, 1]){ S(notchFrame(m1 - m0, top, 5, 0.5, 0.5).translate(q * (m0 + m1) / 2, 0, f), wallD, thin); S(notchFrame(m1 - m0 - 0.2, top - 0.1, 4.9, 0.1, 0.12).translate(q * (m0 + m1) / 2, 0, f - 0.3), glow, flat); }
      S(B(L, 0.5, 0.1, 0, top + 1.6, f + 0.06), blue, flat); for (const [a, b] of bays) for (const q of [-1, 0, 1]) S(pill(b * 0.2, 1.1).translate(a + q * b * 0.26, cy, f + 0.06), a && q ? warm : glow, flat); }
    // the RIBS: a foot, a slim shaft, a sweep out under the dome
    const rs = new THREE.Shape(); rs.moveTo(-0.2, 0); rs.lineTo(1.5, 0); rs.lineTo(1.4, 0.35); rs.quadraticCurveTo(0.72, 0.8, 0.62, 2.6); rs.lineTo(0.55, Wh * 0.62); rs.quadraticCurveTo(0.75, Wh * 0.9, 2.7, Wh + 0.4); rs.lineTo(1.9, Wh + 0.9); rs.lineTo(-0.2, Wh); rs.closePath();
    const rib = new THREE.ExtrudeGeometry(rs, { depth: 0.8, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.4).rotateY(-PI / 2);
    // (over a hangar mouth they spring from its head, and leave the way out clear)
    const hs = new THREE.Shape(); if (top){ hs.moveTo(-0.2, top + 0.4); hs.quadraticCurveTo(0.75, top + 1.2, 0.6, top + 2.6); hs.quadraticCurveTo(0.75, Wh * 0.94, 2.7, Wh + 0.4); hs.lineTo(1.9, Wh + 0.9); hs.lineTo(-0.2, Wh); hs.closePath(); }
    const head = top && new THREE.ExtrudeGeometry(hs, { depth: 0.8, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.4).rotateY(-PI / 2);
    for (const a of ribs){ ends.push([a, f + 2.3, th, Wh + 0.6]); if (top && Math.abs(a) > m0){ S(head.clone().translate(a, 0, f), wall, thin); continue; } S(rib.clone().translate(a, 0, f), wall, thin); S(B(0.14, Math.min(Wh * 0.4, 9), 0.06, a, 2.9 + Math.min(Wh * 0.2, 4.5), f + 0.62), glow, flat); }
    rib.dispose(); if (head) head.dispose();
    const cuts = [...(door ? [[-dW / 2, dW / 2]] : []), ...(top ? [[-m1, -m0], [m0, m1]] : [])].sort((a, b) => a[0] - b[0]); let x = -L / 2;
    for (const [c, d] of [...cuts, [L / 2, 0]]){ const u = c - x; if (u > 0.4){ S(B(u, 0.5, 0.5, x + u / 2, 0.25, f + 0.2), wallD, flat); S(B(u, 0.09, 0.08, x + u / 2, 0.62, f + 0.1), glow, flat); } x = d; }
    S(new THREE.CylinderGeometry(0.6, 0.6, L, 8, 1).rotateZ(PI / 2).translate(0, Wh, f + 0.2), panel, thin); S(B(L, 0.12, 0.1, 0, Wh - 0.8, f + 0.08), glow, flat);
    // the DOOR: a swept white surround, a blue line, the lit hall beyond in hoops
    if (door){ S(notchFrame(dW, dH, 2.4, 1.25, 1.5).translate(0, 0, f - 0.5), wall, thin); S(notchFrame(dW + 0.9, dH + 0.45, 2.8, 0.26, 0.1).translate(0, 0, f + 0.98), blue, flat); S(notchFrame(dW - 0.2, dH - 0.1, 2.3, 0.1, 0.16).translate(0, 0, f + 0.6), glow, flat);
      S(notchFrame(dW, dH, 2.4, 0.5, 8).translate(0, 0, f - 9.6), wallD, flat); for (const z of [2.6, 5.2, 7.8]){ S(notchFrame(dW - 0.9, dH - 0.45, 2.1, 0.45, 0.6).translate(0, 0, f - z), wall, flat); S(notchFrame(dW - 1.06, dH - 0.53, 2.0, 0.08, 0.3).translate(0, 0, f - z + 0.2), glow, flat); }
      S(new THREE.PlaneGeometry(dW, dH).translate(0, dH / 2, f - 9.4), G(pal.hall), flat); }
    S.done(0, 0, 0, { ry: th }); });

  // ---- the DOME: a deep blue vault, every wall's ribs running up it to a ring of light ----
  each('dome', ({ cap, parts, R0, rise, Wh }) => { const [skin, ...rest] = parts, S = K.sheaf(), q = R0 * 0.27, dome = r => Wh - 0.2 + rise * Math.sqrt(Math.max(0, 1 - (r / R0) ** 2)); for (const m of rest){ cap.remove(m); m.geometry.dispose(); } skin.material = M(pal.dome, THREE.BackSide); skin.userData.noDetail = true;
    for (const [a, z, th, y] of ends){ const k = q / Math.hypot(a, z), P = Array.from({ length: 8 }, (_, i) => { const u = i / 7, px = a + (a * k - a) * u, pz = z + (z * k - z) * u, e = Math.min(1, u * 2.6), g = e * e * (3 - 2 * e); return new THREE.Vector3(px, y + (dome(Math.hypot(px, pz)) - 0.5 - y) * g, pz); });
      const c = new THREE.CatmullRomCurve3(P); S(new THREE.TubeGeometry(c, 12, 0.42, 5).rotateY(th), wall, high); }
    const y = dome(q) - 0.6, ring = (r, t, h, m, o) => S(new THREE.TorusGeometry(r, t, 6, 48).rotateX(PI / 2).translate(0, h, 0), m, o); ring(q, 0.8, y, wall, high); ring(q - 0.9, 0.14, y - 0.2, glow, both); ring(R0 * 0.62, 0.2, dome(R0 * 0.62) - 0.3, glow, both);
    for (let i = 0; i < 12; i++) S(B(q * 0.62, 0.3, 0.3, q * 0.69, y + 0.2, 0).rotateY(i / 12 * PI * 2), wall, both); ring(q * 0.38, 0.35, y + 0.2, wall, both); S.done(); });

  // ---- floors with a pattern let in, pedestals, beacons ----
  each('daises', ([x, z, r, h]) => { const S = K.sheaf(), y = h + 0.012, n = Math.round(r * 1.7), ring = (a, b, q, m) => S(new THREE.RingGeometry(a, b, 64).rotateX(-PI / 2).translate(0, q, 0), m, flat);
    const b = r - Math.min(0.95, r * 0.14), a = b - Math.min(1.5, r * 0.16); for (let k = 0; k < n; k++) S(new THREE.RingGeometry(a, b, 4, 1, k / n * PI * 2, PI * 2 / n * 0.9).rotateX(-PI / 2).translate(0, y, 0), k % 2 ? blue : wallD, flat);
    ring(a - 0.22, a - 0.1, y, trim); ring(a * 0.62, a * 0.62 + 0.1, y, trim); for (let k = 0; k < 8; k++) S(new THREE.PlaneGeometry(0.08, a * 0.36).rotateX(-PI / 2).translate(0, y, a * 0.81).rotateY((k + 0.5) / 8 * PI * 2), trim, flat); S(new THREE.TorusGeometry(r + 0.02, 0.05, 4, 64).rotateX(PI / 2).translate(0, h * 0.45, 0), glow, flat); S.done(x, 0, z); K.pool(x, z, r * 1.3, pal.holo, 0.2); });
  each('pedestals', m => { const p = size(m), h = p.height, r = p.radiusBottom, S = K.sheaf(); redraw(m, turned([[r, -h / 2], [r, -h / 2 + h * 0.12], [r * 0.82, -h / 2 + h * 0.26], [r * 0.76, h / 2 - h * 0.35], [r * 0.96, h / 2 - h * 0.1], [r * 0.96, h / 2], [0, h / 2]], 28), wall); K.host = m;
    const c = r * 0.83; S(new THREE.TorusGeometry(c, 0.05, 4, 32).rotateX(PI / 2).translate(0, h * 0.3, 0), glow, flat); if (h > 0.9){ const n = Math.max(8, Math.round(r * 5)); for (let i = 0; i < n; i++) S(pill(0.34, h * 0.26).translate(0, h * 0.5, r * 0.8 + 0.03).rotateY(i / n * PI * 2), i % 3 ? blue : warm, flat); } S.done(m.position.x, 0, m.position.z); K.host = null; });
  each('beacons', m => { const p = size(m), h = p.height, r = p.radiusBottom; redraw(m, turned([[r * 1.3, -h / 2], [r * 1.2, -h / 2 + 0.14], [r * 0.6, -h / 2 + 0.4], [r * 0.5, h / 2 - 0.35], [r * 1.2, h / 2]], 16), wall); K.pool(m.position.x, m.position.z, 3.4, pal.holo, 0.32); });

  // ---- low things: crates, benches, desks, rails, cover, the killhouse ----
  each('crates', (m, i) => { const p = block(m, i % 3 === 1 ? blue : crate, 0.12, 0.02), h = p.height; sides(m, (S, L, z) => { S(plate(L - 0.5, h - 0.46, 0.12, 0.05).translate(0, h * 0.48, z - 0.01), i % 3 === 1 ? crate : metal); for (const s of [-1, 1]) S(B(0.14, h - 0.06, 0.08, s * (L / 2 - 0.16), h * 0.49, z), metalD); S(pill(0.5, 0.16).translate(0, h * 0.62, z + 0.06), i % 2 ? gold : wall); }); });
  drop(at.tags);
  each('benches', m => { const p = block(m, wall, 0.16, 0.05); sides(m, (S, L, z) => { S(plate(L - 0.4, p.height * 0.5, 0.14, 0.06).translate(0, p.height * 0.46, z - 0.03), wallD); S(pill(L - 0.8, 0.1).translate(0, p.height * 0.46, z + 0.05), glow); }); });
  each('desks', m => { const p = block(m, wall, 0.2, 0.08); sides(m, (S, L, z) => { S(plate(L - 0.5, p.height * 0.42, 0.14, 0.06).translate(0, p.height * 0.44, z - 0.05), blue); }); K.pool(m.position.x, m.position.z, 2.8, pal.holo, 0.26); });
  each('rails', m => { const p = block(m, wall, 0.18, 0.04), n = Math.round(p.width / 2.2); sides(m, (S, L, z) => { for (let i = 0; i < n; i++) S(plate(L / n - 0.3, 0.6, 0.2, 0.05).translate((i + 0.5) / n * L - L / 2, 0.52, z - 0.03), i % 2 ? blue : wallD); S(B(L - 0.3, 0.07, 0.05, 0, 0.94, z), glow); }, true); });
  each('lockers', m => { const p = block(m, wall, 0.08, 0.01); K.host = m; const S = K.sheaf(); S(pill(0.9, 0.9, 0.2).translate(0, 1.7, p.depth / 2 + 0.01), panel, flat); for (let k = 0; k < 3; k++) S(B(0.5, 0.05, 0.03, 0, 1.55 + k * 0.14, p.depth / 2 + 0.01), metalD, flat); S(B(1.2, 0.16, 0.03, 0, 0.6, p.depth / 2 + 0.01), blue, flat); S.done(m.position.x, 0, m.position.z); K.host = null; });
  each('booths', m => { const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.1, batter: 0, lip: 0.08, seg: 1 }), wall); sides(m, (S, L, z) => { S(plate(L - 0.6, 1.3, 0.3, 0.05).translate(0, 1.2, z - 0.02), blue); S(pill(L - 1.2, 0.12).translate(0, 1.55, z + 0.04), warm); }, true); });
  each('blocks', m => { const p = block(m, wall, 0.14, 0.02), h = p.height; sides(m, (S, L, z) => { S(plate(L - 0.36, h - 0.5, 0.16, 0.04).translate(0, h / 2, z - 0.01), panel); if (L > 1) S(pill(L - 0.8, 0.14).translate(0, h * 0.7, z + 0.04), blue); }); });
  each('killhouse', m => { const p = block(m, panel, 0.12, 0.01), h = p.height; sides(m, (S, L, z) => { const n = Math.max(1, Math.round(L / 2.4)), w = L / n; for (let i = 0; i < n; i++) S(plate(w - 0.4, h - 1.3, 0.2, 0.05).translate((i + 0.5) * w - L / 2, h * 0.56, z - 0.01), wallD); S(B(L, 0.3, 0.04, 0, 0.35, z), red); for (let u = -L / 2 + 0.4; u < L / 2 - 0.3; u += 0.8) S(new THREE.PlaneGeometry(0.34, 0.3).translate(u, 0.35, z + 0.03), wall); }, true); });
  each('decks', m => { block(m, wall, 0.2, 0); }); each('carts', ([b, t]) => { block(b, gold, 0.16, 0.05); sides(b, (S, L, z) => { S(B(L - 0.3, 0.14, 0.05, 0, 0.3, z), metalD); S(pill(L * 0.5, 0.2).translate(0, 0.65, z + 0.01), wall); }); redraw(t, turned([[0.6, -0.95], [0.6, 0.55], [0.48, 0.8], [0.2, 0.9], [0.2, 0.95], [0, 0.95]], 14), red); });

  // ---- the ARMY ----
  { const kit = {}, of = (rest, officer) => kit[rest + '' + officer] ||= cloneTrooper({ rest, officer }), white = M(pal.armour), under = M(pal.under);
    each('clones', ({ g, rest, officer, cloth }) => { const q = of(rest, officer), p = g.position; drop([...g.children]);
      for (const [k, m, o] of [['white', white], ['under', under], ['cloth', M(cloth, THREE.DoubleSide)], ['gun', metalD], ['visor', dark, flat]]) K.put(q[k].clone(), m, p.x, p.y, p.z, { ry: g.rotation.y, ...o }); });
    for (const q of Object.values(kit)) for (const g of Object.values(q)) g.dispose();
    const tint = (parts, cols) => mergeGeometries(Object.entries(parts).map(([k, g]) => { const c = new THREE.Color(cols[k]), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }));
    each('squads', ({ bodies, legs, cloth }) => { const c = { white: pal.armour, under: pal.under, cloth, gun: pal.metalD, visor: pal.recess }; bodies.geometry.dispose(); legs.geometry.dispose(); bodies.geometry = tint(cloneTrooper({ legs: false }), c); legs.geometry = tint(trooperLeg(), c); }); }
  each('helmets', ([a, b]) => { redraw(a, turned([[0.17, -0.22], [0.215, -0.15], [0.21, 0.02], [0.18, 0.14], [0.1, 0.22], [0, 0.235]], 10), M(pal.armour)); redraw(b, new THREE.CylinderGeometry(0.222, 0.222, 0.07, 6, 1, true, PI - 0.85, 1.7).translate(0, -0.03, 0.22), dark); });
  each('racks', ({ g, n, frame }) => { const S = K.sheaf(), w = n * 0.3 + 0.36; drop(frame); K.host = null; S(roundBlock(w, 0.5, 0.36, { r: 0.12, batter: 0.03, lip: 0.05, seg: 2 }).translate(0, 0.25, 0), wall); S(plate(w * 2, 1.7, 0.3, 0.12).translate(0, 1.2, -0.36), wallD); S(rectFrame(w * 2 - 0.3, 1.4, 0.2, 0.1, 0.06).translate(0, 1.2, -0.26), blue, flat); S(pill(w * 2 - 0.8, 0.12).translate(0, 1.84, -0.18), glow, flat); S(B(w * 2 - 0.5, 0.08, 0.1, 0, 1.5, -0.1), trim, flat); S.done(g.position.x, 0, g.position.z, { ry: g.rotation.y }); });

  // ---- the HANGAR DECK: cranes, the gallery, the army's colours ----
  each('cranes', m => { const p = m.position; redraw(m, mergeGeometries([lattice(100, 1.7, 1.8, 0.16), new THREE.BoxGeometry(100, 0.3, 2.1).toNonIndexed().translate(0, -0.9, 0)].map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), wallD); m.userData.noLens = true; const S = K.sheaf(); S(B(100, 0.12, 0.08, 0, -1.02, 1.0), glow, both); for (let x = -46; x <= 46; x += 4) S(B(2, 0.32, 0.04, x, -0.9, 1.07), gold, both); S.done(p.x, p.y, p.z); });
  if (at.gallery && at.gallery.length){ const S = K.sheaf(); drop(at.gallery); K.host = null; const z = -48.4;
    S(plate(60, 3.4, 1.6, 0.5).rotateX(-PI / 2).translate(0, 9.5, z), wall, high); S(B(56, 0.14, 0.1, 0, 9.6, z + 1.7), glow, both); S(B(57, 0.26, 0.08, 0, 9.85, z + 1.68), blue, both); S(new THREE.CapsuleGeometry(0.09, 57, 2, 6).rotateZ(PI / 2).translate(0, 11.1, z + 1.5), wall, high);
    for (let x = -27; x <= 27; x += 3) S(plate(2.5, 0.7, 0.2, 0.05).translate(x, 10.55, z + 1.5), x % 2 ? wallD : panel, both);
    for (const x of [-28, -14, 14, 28]){ const q = new THREE.Shape(); q.moveTo(-0.2, 0); q.lineTo(0.9, 0); q.quadraticCurveTo(0.4, 0.6, 0.4, 3); q.quadraticCurveTo(0.5, 7.5, 3.0, 9.5); q.lineTo(-0.2, 9.5); q.closePath(); S(new THREE.ExtrudeGeometry(q, { depth: 0.8, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.4).rotateY(-PI / 2).translate(x, 0, -49.8), wall, thin); }
    S.done(); }
  each('banners', ({ grp, w, h }) => { const o = grp.position, S = K.sheaf(), y = -h * 0.02; drop([...grp.children]); S(pennon(w, h, h * 0.08).translate(0, y, 0), M(pal.blue, THREE.DoubleSide), thin); for (const s of [-1, 1]) S(new THREE.PlaneGeometry(w * 0.07, h * 0.86).translate(s * w * 0.41, y + h * 0.05, 0.03), wall, flat); S(new THREE.CylinderGeometry(0.12, 0.12, w * 1.14, 8).rotateZ(PI / 2).translate(0, h * 0.49, 0), gold, thin);
    const c = h * 0.14, r = w * 0.27; S(new THREE.RingGeometry(r * 0.78, r, 28).translate(0, c, 0.03), wall, flat); for (let i = 0; i < 6; i++) S(new THREE.CircleGeometry(r * 0.24, 3).scale(0.6, 1.4, 1).rotateZ(-PI / 2 + PI / 2).translate(0, r * 0.42, 0).rotateZ(i / 6 * PI * 2).translate(0, c, 0.03), wall, flat); S(new THREE.CircleGeometry(r * 0.2, 16).translate(0, c, 0.04), gold, flat); for (const [k, q] of [[0.52, 0.2], [0.36, 0.26], [0.2, 0.32]]) S(new THREE.PlaneGeometry(w * k, h * 0.022).translate(0, c - h * q, 0.03), wall, flat);
    S.done(o.x, o.y, o.z, { ry: grp.rotation.y }); });

  // ---- the COMBAT SIM's frame: four white arms bowing in to the ring ----
  each('simPosts', m => { const x = m.position.x - 14, z = m.position.z, r = Math.hypot(x, z), S = K.sheaf(); drop([m]); K.host = null; const c = new THREE.CatmullRomCurve3([[r + 0.4, 0], [r + 0.9, 3], [r + 0.8, 6.5], [r, 9]].map(([a, y]) => new THREE.Vector3(0, y, a))); S(new THREE.TubeGeometry(c, 14, 0.26, 7), wall, high); S(turned([[0.7, 0], [0.62, 0.25], [0.34, 0.5]], 14).translate(0, 0, r + 0.4), wallD, high); for (const y of [2.2, 4.4, 6.6]){ const p = c.getPoint(y / 9); S(new THREE.TorusGeometry(0.31, 0.06, 4, 14).rotateX(PI / 2).translate(0, p.y, p.z), y > 4 && y < 5 ? glow : blue, both); } S.done(14, 0, 0, { ry: Math.atan2(x, z) }); });

  // ---- the CLONING HALLS: a sleeper in every tube, racks hung on white arms ----
  if (at.pods){ const S = K.sheaf(), fluid = [], glass = []; K.host = null; drop(at.podParts);
    for (const [x, z, y, s] of at.pods){ const F = g => g.scale(s, s, s).translate(x, y, z), big = y < 1, n = big ? 14 : 8, o = big ? {} : high;
      S(F(turned([[0.88, 0], [0.88, 0.14], [0.74, 0.3], [0.78, 0.5], [0, 0.5]], n)), wall, o); S(F(turned([[0.78, 2.9], [0.8, 3.05], [0.62, 3.3], [0.24, 3.42], [0.2, 3.7], [0, 3.7]], n)), wall, o); S(F(new THREE.TorusGeometry(0.79, 0.045, 3, n).rotateX(PI / 2).translate(0, 0.42, 0)), warm, { ...flat, ...o });
      S(F(turned([[0.02, 0.72], [0.13, 0.95], [0.17, 1.35], [0.15, 1.55], [0.27, 1.95], [0.25, 2.12], [0.08, 2.2], [0.14, 2.32], [0.13, 2.5], [0, 2.6]], big ? 8 : 5).scale(1, 1, 0.75)), G(pal.pod), { ...flat, ...o });
      fluid.push(F(new THREE.CylinderGeometry(0.66, 0.66, 2.35, n, 1, false).translate(0, 1.7, 0))); glass.push(F(new THREE.CylinderGeometry(0.75, 0.75, 2.45, n, 1, true).translate(0, 1.7, 0)));
      if (big){ for (let k = 0; k < 3; k++) S(F(B(0.09, 2.45, 0.05, 0, 1.7, 0.76).rotateY(k / 3 * PI * 2 + 0.5)), wallD, flat); } }
    S.done(); (at.tubes || []).forEach((m, i) => { m.geometry.dispose(); m.geometry = mergeGeometries(i ? glass : fluid); });
    for (const z of new Set(at.pods.filter(p => !p[2]).map(p => p[1]))) for (let x = -26; x <= 22; x += 8) K.pool(x, z, 5, pal.podFluid, 0.26); }
  each('tiers', ({ m, side }) => { const p = m.position, S = K.sheaf(), z = -side * 1.24, L = 66; redraw(m, roundBlock(L / 2, 0.5, 1.2, { r: 0.2, batter: 0, lip: 0.15, seg: 2 }), wall); m.userData.noLens = true; S(B(L - 0.6, 0.04, 2.2, 0, -0.25, 0), wallD, both); const f = g => side > 0 ? g.rotateY(PI) : g; for (let x = -L / 2 + 1.5; x < L / 2; x += 3) S(f(pill(2.3, 0.24).translate(x, 0, 1.23)), (x + L) % 9 < 3 ? warm : blue, both); S.done(p.x, p.y, p.z); });
  each('rackPosts', m => { const x = m.position.x, z = m.position.z, s = Math.sign(z), S = K.sheaf(); drop([m]); K.host = null; const c = [[0, 0], [0.3, 6], [0.1, 12], [-1.4, 18.6]].map(([d, y]) => new THREE.Vector3(x, y, z + s * d)); S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 16, 0.42, 7), wall, high); S(turned([[0.95, 0], [0.85, 0.3], [0.45, 0.8]], 14).translate(x, 0, z), wallD, high); S.done(); });
}
