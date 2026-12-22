// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE DROWNED LEVELS' LOOK (world/remodel.js runs it over the finished layout of world/arenas/kamino.js): Tipoca's smooth white
   halls: shell panels between slim fins, round lit windows, hoops of white bone over the cloning hall, growth pods with
   their light still on, and the sea lying on the floor. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock, turned, rng } from '../shapes.js';

const PI = Math.PI, flat = { flat: true }, high = { high: true }, both = { flat: true, high: true };

export function remodelKamino(group, at, T){
  if (!T.surf || !at.pods) return;
  const pal = T.pal, K = remodelKit(group, pal), { M, G, redraw, drop, size } = K, R = rng(73);
  const wall = M(pal.wall), wallD = M(pal.wallD), metalD = M(pal.metalD), blue = M(pal.stripe), gold = M(pal.gold), dark = M(pal.recess);
  const lamp = G(pal.lamp), screen = G(pal.screen), fluid = G(pal.fluid);
  const oval = (S, x, y, z, r, m) => { S(new THREE.CircleGeometry(r, 22).scale(1, 1.25, 1).translate(x, y, z), m, flat); S(new THREE.TorusGeometry(r * 1.06, r * 0.13, 6, 24).scale(1, 1.25, 1).translate(x, y, z), wallD, flat); };
  /* one long white wall face in its own frame, len wide and h tall: shell panels, fins, windows, a lit cove at the foot */
  const shell = (S, len, h, z, { step = 5, win = 0.62, y = 2.6 } = {}) => {
    const n = Math.max(1, Math.round(len / step)), w = len / n;
    for (let i = 0; i < n; i++){ const t = -len / 2 + (i + 0.5) * w; S(roundBlock(w / 2 - 0.22, h - 1.1, 0.05, { r: 0.04, batter: 0, lip: 0.02, seg: 1 }).translate(t, h / 2 + 0.05, z), wall, flat); oval(S, t, y, z + 0.07, win, screen); S(new THREE.PlaneGeometry(w - 0.7, 0.1).translate(t, y + win * 1.25 + 0.42, z + 0.07), blue, flat); }
    for (let i = 0; i <= n; i++) S(roundBlock(0.11, h - 0.3, 0.13, { r: 0.05, batter: 0, lip: 0.03, seg: 1 }).translate(-len / 2 + i * w, h / 2, z), wallD, flat);
    S(new THREE.BoxGeometry(len, 0.34, 0.14).translate(0, 0.17, z), metalD, flat); S(new THREE.PlaneGeometry(len, 0.07).translate(0, 0.42, z + 0.07), lamp, flat); };

  // ---- the HALL WALL and its gate ----
  drop(at.windows);
  for (const m of at.walls){ const p = size(m), S = K.sheaf(), q = K.sheaf(); K.host = m; redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.2, batter: 0, lip: 0.06, seg: 2 }), wall);
    shell(S, p.width - 0.3, p.height, p.depth / 2 - 0.02); shell(q, p.width - 0.3, p.height, p.depth / 2 - 0.02); S.done(m.position.x, 0, m.position.z); q.done(m.position.x, 0, m.position.z, { ry: PI }); }
  if (at.gate.length > 2){ const [a, b, l] = at.gate, S = K.sheaf(), z = a.position.z, x = Math.abs(a.position.x); K.host = null; drop([l]);
    for (const m of [a, b]) redraw(m, turned([[0.7, -2.6], [0.7, -2.1], [0.5, -1.7], [0.46, 1.4], [0.66, 2.2], [0.7, 2.6], [0, 2.6]], 14), wallD);
    const arc = r => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const u = PI - i / 12 * PI; return new THREE.Vector3(Math.cos(u) * x, 5.0 + Math.sin(u) * 3.0, 0); })), 28, r, 7);
    S(arc(0.5).scale(1, 1, 1.3), wall, high); S(arc(0.1).translate(0, -0.52, 0.2), lamp, both); S(arc(0.1).translate(0, -0.52, -0.2), lamp, both); S.done(0, 0, z); K.pool(0, z, 7, pal.lamp, 0.2); }

  // ---- the GROWTH PODS ----
  for (const l of at.pods){ const [glass, base, top, line] = l, x = glass.position.x, z = glass.position.z, S = K.sheaf(); K.host = glass; drop([line]);
    redraw(base, turned([[1.15, -0.22], [1.15, -0.05], [1.0, 0.12], [1.02, 0.23], [0, 0.23]], 18), wall); redraw(top, turned([[0, -0.25], [1.02, -0.25], [1.1, -0.1], [1.05, 0.12], [0.5, 0.32], [0.3, 0.8], [0, 0.8]], 18), wall);
    redraw(glass, new THREE.CylinderGeometry(0.93, 0.93, 3.3, 18), fluid);
    for (let k = 0; k < 12; k++){ const a = R() * 6.28; S(new THREE.CircleGeometry(0.03 + R() * 0.05, 8).translate(0, 0.7 + R() * 2.4, 0.95).rotateY(a), lamp, flat); }   // bubbles
    for (const y of [0.5, 3.3]) S(new THREE.TorusGeometry(0.98, 0.06, 5, 24).rotateX(PI / 2).translate(0, y, 0), lamp, flat);
    for (let k = 0; k < 3; k++) S(new THREE.BoxGeometry(0.1, 2.9, 0.12).translate(0, 1.9, 0.96).rotateY(k / 3 * PI * 2 + 0.5), wallD, flat);
    S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 4.2, 0], [0, 6, 0], [0.25, 8, 0.1], [0.1, 10.4, 0]].map(v => new THREE.Vector3(...v))), 10, 0.09, 5), wallD, high);
    S.done(x, 0, z); K.pool(x, z, 3.2, pal.fluid, 0.36); }

  // ---- the ARCHIVE stacks ----
  for (const l of at.stacks){ const [cab, con, ...rest] = l, x = cab.position.x, z = cab.position.z, p = size(cab), S = K.sheaf(), f = -(p.depth / 2 + 0.01); K.host = cab; drop(rest.slice(1));
    redraw(cab, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.2, batter: 0.02, lip: 0.06, seg: 2 }), gold); redraw(con, roundBlock(1.0, 1.1, 0.4, { r: 0.12, batter: 0.06, lip: 0.05, seg: 1 }), wall);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) S(new THREE.PlaneGeometry(0.4, 0.34).rotateY(s < 0 ? PI : 0).translate(-1.12 + i * 0.56, 0.95 + j * 0.5, s * (p.depth / 2 + 0.02)), R() < 0.55 ? screen : R() < 0.5 ? lamp : dark, flat);
    S(new THREE.TorusGeometry(0.75, 0.07, 5, 26).translate(0, p.height + 0.35, 0), gold, flat); S.done(x, 0, z); K.pool(x, z + f - 2, 3.6, pal.screen, 0.3); }

  // ---- low cover: the block before the gate, the drill walls ----
  const block = (m, c) => { if (!m) return; const p = size(m); if (!p || !p.width) return; const hx = p.width / 2, hz = p.depth / 2, S = K.sheaf(); K.host = m; redraw(m, roundBlock(hx, p.height, hz, { r: 0.16, batter: 0.03, lip: 0.07, seg: 2 }), wall); S(new THREE.BoxGeometry(hx * 2 + 0.03, 0.2, hz * 2 + 0.03).translate(0, p.height * 0.72, 0), c, flat); S(new THREE.BoxGeometry(hx * 2 + 0.03, 0.24, hz * 2 + 0.03).translate(0, 0.12, 0), metalD, flat); S.done(m.position.x, 0, m.position.z); };
  block(at.low, blue); drop(at.drillMarks); at.drill.forEach(m => block(m, M(pal.drill)));

  // ---- the CITY WALLS past the edge, and the HOOPS over the hall ----
  for (const c of at.city){ const [m, ...w] = c.parts, p = size(m), q = K.span(m), S = K.sheaf(), side = c.side, len = side ? q[2] : q[0]; K.host = null; drop(w); m.userData.noDetail = true; shell(S, len - 0.4, p.height, 0.5, { step: 7, win: 1.05, y: 4.3 });
    S(new THREE.CylinderGeometry(0.75, 0.75, len, 10).rotateZ(PI / 2).translate(0, p.height, 0), wall); S.done(m.position.x, 0, m.position.z, { ry: side ? -side * PI / 2 : PI }); }
  if (at.ribs.length){ const S = K.sheaf(), W = Math.max(...at.city.filter(c => c.side).map(c => Math.abs(c.parts[0].position.x))) - 0.3;
    for (const m of at.ribs){ const z = m.position.z, P = Array.from({ length: 15 }, (_, i) => { const u = PI - i / 14 * PI; return new THREE.Vector3(Math.cos(u) * W, 8.2 + Math.sin(u) * 6.5, z); }); S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 34, 0.42, 6), wall, high); S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(v => new THREE.Vector3(v.x * 0.985, v.y - 0.45, z))), 34, 0.07, 4), lamp, both); }
    drop(at.ribs); S.done(); }

  // ---- the LAMPS and the PAD ----
  { const S = K.sheaf(); for (const m of at.lamps){ const x = m.position.x, z = m.position.z, F = g => g.translate(x, 0, z); S(F(turned([[0.34, 0], [0.3, 0.2], [0.14, 0.5], [0, 0.5]], 10)), wall, flat); S(F(new THREE.TorusGeometry(0.55, 0.09, 6, 20).rotateX(PI / 2).translate(0, 4.55, 0)), lamp, flat); S(F(turned([[0.14, 0], [0.62, 0.2], [0.66, 0.3], [0, 0.42]], 14).translate(0, 4.6, 0)), wall, flat); K.pool(x, z, 4.6, pal.lamp, 0.3); } drop(at.lamps); S.done(); }
  if (at.ring){ const x = at.ring.position.x, z = at.ring.position.z, S = K.sheaf(), ring = (a, b, m, t0 = 0, t = PI * 2) => S(new THREE.RingGeometry(a, b, 48, 1, t0, t).rotateX(-PI / 2).translate(0, 0.03, 0), m, flat); drop([at.ring]);
    ring(5.2, 5.5, lamp); for (let k = 0; k < 4; k++) ring(5.8, 6.5, blue, k * PI / 2 + 0.25, PI / 2 - 0.5); ring(3.0, 3.14, wallD); for (let k = 0; k < 12; k++) S(new THREE.PlaneGeometry(0.16, k % 3 ? 0.6 : 1.4).rotateX(-PI / 2).translate(0, 0.03, k % 3 ? 4.6 : 4.2).rotateY(k / 12 * PI * 2), k % 3 ? wallD : blue, flat); S.done(x, 0, z); }
}
