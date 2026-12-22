// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* SALT HOLLOW'S LOOK (world/remodel.js runs it over the finished layout of world/arenas/outpost.js): the cantina, the guild
   hall, the shacks, the stalls and the condenser redrawn as an old adobe town with teal domes, inside the bounds of the
   boxes that carry their collision. What sticks out past a wall is thin, or over head height. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roundBlock, archPanel, archFrame, awning, jar, agave, butte, rng } from '../shapes.js';

const PI = Math.PI;

export function remodelSaltHollow(group, at, T){
  const pal = T.pal, R = rng(97), mats = new Map();
  const M = (c, side) => { const id = c + '|' + (side || 0); if (!mats.has(id)) mats.set(id, new THREE.MeshStandardMaterial({ color: c, side: side || THREE.FrontSide })); return mats.get(id); };
  const G = c => { const id = 'g' + c; if (!mats.has(id)) mats.set(id, new THREE.MeshBasicMaterial({ color: c })); return mats.get(id); };
  const wall = M(pal.adobe), wallD = M(pal.adobeD), pink = M(pal.rose), wood = M(pal.trim), teal = M(pal.teal), tealD = M(pal.tealD), dark = M(pal.recess),
    metal = M(pal.metal), rust = M(pal.rust), leaf = M(pal.leaf), clay = M(pal.clay), glow = G(pal.lamp), aqua = G(pal.aqua);
  const cloth = pal.cloth.map(c => M(c, THREE.DoubleSide));

  let host = null;   // the wall the pieces being added hang on (they fade with it when it stands before the lens)
  /* add a piece to the group; o: { ry, rx, rz, flat (no ink line of its own), s (scale) } */
  const put = (geo, mat, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.s) m.scale.set(...o.s);
    m.castShadow = !o.flat; m.receiveShadow = true;
    Object.assign(m.userData, { passThrough: true, dressed: true, noEdge: true, noDetail: true, noOutline: !!o.flat, propOf: host, noLens: !!o.high });
    group.add(m); return m;
  };
  // redraw an anchored mesh: a new shape (and material) in the same place
  const redraw = (m, geo, mat) => { if (!m) return; m.geometry.dispose(); m.geometry = geo; if (mat) m.material = mat; Object.assign(m.userData, { dressed: true, noEdge: true, noDetail: true }); };
  const drop = list => { for (const m of list || []) if (m.parent){ m.parent.remove(m); m.geometry.dispose(); } };
  const size = m => m.geometry.parameters;
  /* a wall's own frame: t along it, y up, out from it. (nx, nz) is the way it faces, d how far it stands from (cx, cz) */
  const face = (cx, cz, nx, nz, d) => { const ry = Math.atan2(nx, nz);
    return (geo, mat, t, y, out = 0, o = {}) => put(geo, mat, cx + nx * (d + out) + nz * t, y, cz + nz * (d + out) - nx * t, { ...o, ry: ry + (o.ry || 0) }); };

  const window_ = (F, t, y, w, h, lean, lit) => {
    F(archPanel(w, h), lit ? glow : dark, t, y, 0.03 - lean, { flat: true });
    F(archFrame(w, h, 0.14, 0.16), wallD, t, y, -lean);
    F(new THREE.BoxGeometry(w + 0.5, 0.14, 0.3), wood, t, y - 0.07, 0.08 - lean);
    for (const s of [-1, 1]) F(new THREE.BoxGeometry(w * 0.46, h * 0.82, 0.07), teal, t + s * (w * 0.5 + w * 0.3), y + h * 0.42, 0.06 - lean);   // shutters, folded back
  };
  const door = (F, t, w, h, lit) => {
    F(archPanel(w, h), lit ? glow : teal, t, 0, 0.05, { flat: true });
    F(archFrame(w, h, 0.32, 0.26), clay, t, 0, -0.02);
    F(archFrame(w + 0.64, h + 0.32, 0.12, 0.2), teal, t, 0, -0.02);
    if (!lit) for (const y of [0.3, 0.6]) F(new THREE.BoxGeometry(w, 0.12, 0.08), tealD, t, h * y, 0.08, { flat: true });
  };
  const beams = (F, half, y, step = 1.25, len = 0.75) => { const l = []; for (let t = -half + 1; t <= half - 1 + 0.01; t += step) l.push(new THREE.CylinderGeometry(0.11, 0.12, len, 6).rotateX(PI / 2).translate(t, 0, 0)); F(mergeGeometries(l), wood, 0, y, 0.1); };
  const lamp = (x, y, z) => { put(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), dark, x, y + 0.42, z, { flat: true }); put(new THREE.SphereGeometry(0.17, 8, 6), glow, x, y + 0.08, z, { flat: true }); put(new THREE.ConeGeometry(0.2, 0.16, 8), rust, x, y + 0.27, z); };
  const potted = (x, z, k = 1) => { put(jar(0.34 * k, 0.62 * k), clay, x, 0, z); put(agave(0.75 * k, Math.floor(R() * 99)), leaf, x, 0.5 * k, z); };

  // ---- THE CANTINA ----
  const can = at.cantina;
  if (can){
    host = can;
    const { width: w, height: h, depth: d } = size(can), cx = can.position.x, cz = can.position.z, hx = w / 2, hz = d / 2, lean = y => 0.22 * y / h;
    redraw(can, roundBlock(hx, h, hz, { r: 1.3, batter: 0.22, lip: 0.4, seg: 5 }));
    const f = face(cx, cz, 0, 1, hz), b = face(cx, cz, 0, -1, hz), e = face(cx, cz, 1, 0, hx), v = face(cx, cz, -1, 0, hx);
    drop(at.cantinaFront);
    door(f, 0, 2.3, 3.0, true);
    for (const s of [-1, 1]){ window_(f, s * 4.7, 1.3, 1.0, 1.5, lean(1.6), s < 0); beams(s < 0 ? f : b, hx - 0.6, h - 0.75); }
    if (at.dome){ at.dome.material = teal; at.dome.userData.noDetail = true; const r = 4.2; put(new THREE.CylinderGeometry(r * 0.99, r * 1.03, 0.4, 24), wallD, at.dome.position.x, h + 0.1, at.dome.position.z);
      const ribs = []; for (let i = 0; i < 6; i++) ribs.push(new THREE.TorusGeometry(r, 0.09, 5, 16, PI).rotateY(i / 6 * PI)); put(mergeGeometries(ribs), tealD, at.dome.position.x, at.dome.position.y, at.dome.position.z, { s: [1.005, 0.5, 1.005] });
      put(new THREE.SphereGeometry(0.3, 8, 6), M(pal.stripe), at.dome.position.x, h + 2.4, at.dome.position.z); put(new THREE.ConeGeometry(0.09, 1.3, 6), M(pal.stripe), at.dome.position.x, h + 3.2, at.dome.position.z); }
    if (at.cantinaAwning) redraw(at.cantinaAwning, awning(7.0, 3.2, 0.12, 0.45), cloth[0]);
    for (const t of [-1.9, 1.9]) lamp(cx + t, 2.45, cz + hz + 2.6);
    // round the back, where it was one long blank wall: a mural of the red mesas under the sun, a back door, the cold store's plant
    { const mx = -2.6, y0 = 0.45, out = 0.0, disc = (r, c, y, k) => b(new THREE.CircleGeometry(r, 28, 0, PI), c, mx, y, out + k - lean(y0), { flat: true });
      disc(2.75, M(pal.mural[0]), y0, 0.02); disc(2.2, M(pal.mural[1]), y0, 0.035); disc(1.55, M(pal.mural[2]), y0, 0.05);
      const mesa = (x0, x1, hh, c, k) => { const s = new THREE.Shape(); s.moveTo(x0, 0); s.lineTo(x0 + 0.25, hh * 0.55); s.lineTo(x0 + 0.45, hh * 0.6); s.lineTo(x0 + 0.55, hh); s.lineTo(x1 - 0.5, hh * 0.96); s.lineTo(x1 - 0.4, hh * 0.5); s.lineTo(x1, 0); s.closePath(); b(new THREE.ShapeGeometry(s), c, mx, y0, out + k - lean(y0), { flat: true }); };
      mesa(-2.9, -0.7, 1.35, M(pal.mural[3]), 0.065); mesa(0.3, 2.9, 1.0, M(pal.mural[3]), 0.065); mesa(-1.4, 1.1, 0.6, tealD, 0.08);
      door(b, 2.4, 1.5, 2.5, false);
      window_(b, 5.0, 1.5, 0.8, 1.2, lean(1.6), true);
      b(roundBlock(0.55, 0.9, 0.3, { r: 0.12, batter: 0.02, seg: 2 }), metal, 4.0, 3.3, 0.12);
      for (const o of [0, 0.22]) b(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6), rust, 3.75 + o, 1.5, 0.1);
      put(awning(2.4, 1.2, 0.08, 0.3), cloth[2], cx - 2.4, 3.0, cz - hz - 0.55); }
    window_(e, 1.6, 1.3, 1.0, 1.5, lean(1.6), true); window_(e, -1.4, 1.3, 1.0, 1.5, lean(1.6), false);
    window_(v, 0, 1.3, 1.0, 1.5, lean(1.6), true); beams(e, hz - 0.4, h - 0.75); beams(v, hz - 0.4, h - 0.75);
    for (const [x, z, k] of [[hx - 0.2, hz + 0.3, 1.1], [-hx + 0.4, hz + 0.3, 1], [hx + 0.25, -hz + 0.7, 0.9]]) potted(cx + x, cz + z, k);
    for (const [x, r, hh] of [[-5.6, 0.24, 1.6], [-5.0, 0.17, 1.1]]){ put(new THREE.CylinderGeometry(r, r, hh, 8), rust, cx + x, h + hh / 2 - 0.1, cz - 2.9); put(new THREE.ConeGeometry(r * 1.7, r * 1.5, 8), rust, cx + x, h + hh + 0.1, cz - 2.9); }
  }

  // ---- THE GUILD HALL ----
  const lo = at.guild, hi = at.guildUp;
  if (lo && hi){
    host = lo;
    const a = size(lo), c = size(hi), x = lo.position.x, z = lo.position.z, X = hi.position.x, Z = hi.position.z;
    redraw(lo, roundBlock(a.width / 2, a.height, a.depth / 2, { r: 0.7, batter: 0.1, lip: 0.25 }), pink);
    redraw(hi, roundBlock(c.width / 2, c.height, c.depth / 2, { r: 1.0, batter: 0.2, lip: 0.35, seg: 5 }));
    drop(at.guildFront);
    const w = face(x, z, -1, 0, a.width / 2), W = face(X, Z, -1, 0, c.width / 2), sN = face(x, z, 0, 1, a.depth / 2), sS = face(x, z, 0, -1, a.depth / 2), e = face(x, z, 1, 0, a.width / 2);
    door(w, 0, 1.9, 2.7, true);
    for (const t of [-3.6, 3.6]) window_(w, t, 1.1, 1.0, 1.5, 0.04, t > 0);
    for (const t of [-2.7, 2.7]) window_(W, t, 4.2, 1.0, 1.4, 0.13, true);
    for (const F of [sN, sS]) for (const t of [-2.4, 1.6]) window_(F, t, 1.1, 0.9, 1.4, 0.04, t > 0);
    for (const t of [-3.4, 0, 3.4]) window_(e, t, 1.1, 0.9, 1.4, 0.04, t === 0);
    beams(W, c.depth / 2 - 0.4, c.height - 0.75); for (const nz of [-1, 1]) beams(face(X, Z, 0, nz, c.depth / 2), c.width / 2 - 0.4, c.height - 0.75);
    if (at.rail){   // the balcony's rail: a top bar and turned spindles
      const r = at.rail, n = []; n.push(new THREE.BoxGeometry(0.16, 0.12, 9.6).translate(0, 0.34, 0));
      for (let t = -4.6; t <= 4.61; t += 0.46) n.push(new THREE.CylinderGeometry(0.045, 0.07, 0.74, 5).translate(0, -0.03, t));
      redraw(r, mergeGeometries(n)); put(new THREE.BoxGeometry(0.05, 1.0, 2.0), cloth[1], r.position.x - 0.13, r.position.y - 0.25, r.position.z + 2.6, { flat: true }); }
    put(new THREE.CylinderGeometry(0.05, 0.09, 4.6, 6), dark, X + 2.0, c.height + 2.2, Z - 2.8); put(new THREE.SphereGeometry(0.2, 8, 6), G(0xff4a2a), X + 2.0, c.height + 4.6, Z - 2.8, { flat: true });
    potted(x - a.width / 2 - 0.3, z + 1.9); potted(x - a.width / 2 - 0.3, z - 1.9);
  }

  // ---- THE CONDENSER: the town's landmark. Swept fins, glowing tanks, a collar of dishes, a mast ----
  const cd = at.condenser;
  if (cd){
    host = cd;
    const x = cd.position.x, z = cd.position.z;
    drop(at.fins);
    redraw(at.condenserFoot, roundBlock(1, 1, 1, { r: 0.95, batter: 0.12, lip: 0.15, seg: 5 }), teal);
    const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.7, 0.9); fin.lineTo(1.15, 3.2); fin.lineTo(0.95, 4.4); fin.lineTo(0, 3.5); fin.closePath();
    for (let k = 0; k < 6; k++){ const a = k / 6 * PI * 2 + 0.3, q = new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: false }).translate(0.36, 0, -0.05); put(q, k % 2 ? teal : metal, x, 2.7, z, { ry: a }); }
    for (const y of [1.55, 3.2, 4.8, 6.4]) put(new THREE.CylinderGeometry(0.58, 0.58, 0.3, 12), aqua, x, y, z, { flat: true });
    for (const [y, r] of [[8.1, 1.5], [9.0, 1.1], [9.8, 0.7]]){ put(new THREE.CylinderGeometry(r, r * 0.55, 0.26, 16), y > 8.5 ? metal : teal, x, y, z); put(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.07, 16), aqua, x, y + 0.02, z, { flat: true }); }
    put(new THREE.CylinderGeometry(0.06, 0.16, 5, 6), dark, x, 10.6, z); put(new THREE.SphereGeometry(0.24, 8, 6), aqua, x, 13.2, z, { flat: true });
  }

  // ---- THE SHACKS: beehive huts ----
  for (const s of at.shacks || []){
    const { radiusBottom: r, height: h } = size(s.hut), x = s.hut.position.x, z = s.hut.position.z, a = s.a, i = at.shacks.indexOf(s);
    host = s.hut;
    redraw(s.hut, new THREE.LatheGeometry([[r * 0.995, -h / 2], [r * 0.985, 0], [r * 0.95, h * 0.36], [r * 0.93, h / 2]].map(p => new THREE.Vector2(...p)), 22), [wall, pink, wall, wallD, pink, wall][i % 6]);
    s.dome.material = i % 2 ? M(pal.dome) : teal; drop([s.door]);
    const F = face(x, z, Math.cos(a), Math.sin(a), r * Math.cos(0.36) - 0.04);
    F(archFrame(1.15, 2.0, 0.34, 0.5), clay, 0, 0, 0); F(archPanel(1.15, 2.0), i % 2 ? glow : tealD, 0, 0, 0.3, { flat: true });
    for (const o of [1.25, -1.25, 2.6]){ const g = face(x, z, Math.cos(a + o), Math.sin(a + o), r * 0.975); g(new THREE.CircleGeometry(0.28, 14), dark, 0, 1.6, 0.03, { flat: true }); g(new THREE.TorusGeometry(0.33, 0.09, 4, 10), clay, 0, 1.6, 0); }
    put(new THREE.TorusGeometry(r * 0.94, 0.12, 4, 22).rotateX(PI / 2), wood, x, h, z);
    const p = a + 0.75; put(jar(0.36, 0.95), clay, x + Math.cos(p) * (r + 0.25), 0, z + Math.sin(p) * (r + 0.25)); potted(x + Math.cos(a - 0.7) * (r + 0.25), z + Math.sin(a - 0.7) * (r + 0.25), 0.9);
  }

  // ---- THE STALLS ----
  (at.stalls || []).forEach((s, i) => {
    host = s.counter;
    const c = cloth[(i + 1) % cloth.length], m = s.cloth;
    redraw(m, awning(3.4, 5.4, 0.22, 0.4).rotateY(0), c);
    const k = s.counter, x = k.position.x, z = k.position.z, y = k.position.y + size(k).height / 2;
    drop(s.goods);
    for (let n = 0; n < 6; n++){ const o = -1.9 + n * 0.75, q = R(); if (q < 0.45) put(jar(0.17, 0.42), n % 2 ? clay : teal, x, y, z + o); else if (q < 0.75) put(new THREE.CylinderGeometry(0.26, 0.2, 0.2, 9), wood, x, y + 0.1, z + o); else put(new THREE.IcosahedronGeometry(0.2, 0), cloth[n % 4], x, y + 0.15, z + o); }
    put(new THREE.PlaneGeometry(4.2, 0.72), cloth[(i + 2) % cloth.length], x + 0.52, 0.58, z, { ry: PI / 2, flat: true });   // a cloth over the counter's front
    for (const o of [-1.5, 0.3, 1.7]) lamp(x - 0.4, 2.0, z + o);
  });

  host = null;

  // ---- the town's low outer walls, and the red mesa standing in it ----
  for (const m of at.edge || []){ const p = size(m); redraw(m, roundBlock(p.width / 2, p.height, p.depth / 2, { r: 0.5, batter: 0.15, lip: 0.2, seg: 3 }), R() < 0.35 ? pink : null); }
  { const rocks = group.children.filter(o => o.isMesh && o.geometry.type === 'DodecahedronGeometry' && o.scale.y > 4);
    if (rocks.length){ const f = rocks[0], x = f.position.x, z = f.position.z, r = Math.max(f.scale.x, f.scale.z), top = Math.max(...rocks.map(o => o.position.y + o.scale.y * 0.9));
      drop(rocks); put(butte(r * 0.94, top, 11, { slim: 0.75, flat: 1, skirt: 0.1, seg: 26 }), M(pal.mesa), x, 0, z); } }

  // ---- STRINGS of pennants and lamps from the condenser out over the square, well over head height ----
  if (cd){
    const from = new THREE.Vector3(cd.position.x, 7.4, cd.position.z), to = [];
    if (can) for (const s of [-1, 1]) to.push([can.position.x + s * 5.6, 4.5, can.position.z + 3.6]);
    if (hi) to.push([hi.position.x - 2.9, 6.6, hi.position.z + 3.2], [hi.position.x - 2.9, 6.6, hi.position.z - 3.2]);
    for (const s of at.stalls || []) to.push([s.counter.position.x + 0.4, 3.1, s.counter.position.z + 2.4]);
    const flags = cloth.map(() => []), line = [], bulbs = [], up = new THREE.Vector3(0, 1, 0);
    to.forEach((t, j) => {
      const b = new THREE.Vector3(...t), len = from.distanceTo(b), n = Math.round(len / 1.15), sag = len * 0.075, P = u => new THREE.Vector3().lerpVectors(from, b, u).addScaledVector(up, -sag * 4 * u * (1 - u));
      const ry = Math.atan2(-(b.z - from.z), b.x - from.x);
      line.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => P(i / 8))), 16, 0.025, 3).toNonIndexed());
      for (let i = 1; i < n; i++){ const p = P(i / n);
        if (i % 4 === 0){ bulbs.push(new THREE.SphereGeometry(0.12, 6, 5).toNonIndexed().translate(p.x, p.y - 0.14, p.z)); continue; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.27, 0, 0, 0.27, 0, 0, 0, -0.62, 0.05], 3)); g.computeVertexNormals(); g.rotateY(ry); g.translate(p.x, p.y, p.z); flags[(i + j) % flags.length].push(g); }
    });
    put(mergeGeometries(line), dark, 0, 0, 0, { flat: true, high: true }); put(mergeGeometries(bulbs), glow, 0, 0, 0, { flat: true, high: true });
    flags.forEach((l, i) => l.length && put(mergeGeometries(l), cloth[i], 0, 0, 0, { flat: true, high: true }));
  }
}
