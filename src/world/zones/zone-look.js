// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE OPEN ZONES' LOOK: how each kind of piece in a zone's plan is drawn when its world has painted surfaces (`surf` in
   data/worlds.js ZONE_WORLDS). world/zone-stream.js draws a piece with ZONE_LOOKS[p.t] in place of KINDS[p.t].mesh; a kind not
   listed here keeps its plain mesh. The solids, and the auto colliders read off the plain meshes, never change: everything here
   is a picture drawn over the same collision (world/zones/zone-kit.js), so keep to a piece's own bounds.
     lookKit(group, pal)   the tools for one chunk (world/remodel-kit.js, with a few shorthands)
     zoneGround(plan, pal) the pools of lamplight on the ground plan */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { remodelKit } from '../remodel-kit.js';
import { ruinWalls, awning as awnAt, crateList, guardianParts, garrisonParts, cisternParts, templeParts } from './zone-kit.js';
import { roundBlock, archPanel, archFrame, awning, flame, turned, jar, agave, palm, butte, merlons, pennon, pleated, guardianStatue, sunburst, plate, rectFrame, rng } from '../shapes.js';

let LITE = false;   // (the Low setting: the smallest repeated details are left off. Set as each chunk's kit is made)
const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
export const B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const C = (r0, r1, h, x = 0, y = 0, z = 0, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
export const block = (hx, h, hz, o = {}) => roundBlock(hx, h, hz, { r: 0.2, batter: 0.03, lip: 0.08, seg: 2, ...o }).translate(0, h / 2, 0);   // (its foot on y = 0)
export const gem = (r, d = 0.05) => new THREE.CircleGeometry(r, 4).translate(0, 0, d / 2);   // a lozenge facing +z

export function lookKit(group, pal){
  LITE = qualityLevel() === 'low';
  const K = remodelKit(group, pal), { M, G } = K, two = THREE.DoubleSide;
  const m = { clay: [M(pal.clay1), M(pal.clay2), M(pal.clay3)], stone: M(pal.stone), stoneD: M(pal.stoneD), pale: M(pal.pale), trim: M(pal.trim), tile: M(pal.tile), red: M(pal.red), gold: M(pal.gold), goldD: M(pal.goldD), dark: M(pal.recess), wood: M(pal.wood), woodD: M(pal.woodD),
    rock: M(pal.rock), rockD: M(pal.rockD), leaf: M(pal.leaf), leaf2: M(pal.leaf, two), bark: M(pal.bark), statue: M(pal.statue), statueD: M(pal.statueD), metal: M(pal.metal), metalD: M(pal.metalD), imp: M(pal.imp), impD: M(pal.impD), impM: M(pal.impM), hull: M(pal.hull),
    cloth: [pal.cloth1, pal.cloth2, pal.cloth3, pal.cloth4].map(c => M(c, two)), lamp: G(pal.window ?? pal.lamp), camp: G(pal.lamp), kyber: G(pal.kyber), crystal: G(pal.crystal ?? pal.kyber), fire: G(pal.fire ?? pal.lamp), hot: G(pal.hot ?? pal.lamp), gate: G(pal.gate ?? pal.kyber), deep: G(pal.deep ?? pal.recess), mid: G(pal.void ?? pal.recess), beacon: G(pal.beacon), spice: (pal.spice || [pal.cloth1, pal.cloth2]).map(c => M(c)) };
  /* a piece's body: the mesh the lens fades and steers round; everything sheaved after it hangs on it until the next */
  const L = { K, m, pal, S: null,
    body(geo, mat, x, y, z, o){ L.end(); const b = K.put(geo, mat, x, y, z, o); b.userData.passThrough = false; K.host = b; L.S = K.sheaf(); L.at = [x, y, z]; return b; },
    end(){ if (L.S) L.S.done(...L.at); L.S = null; K.host = null; },
    /* the four sides of a box hx × hz at the body's foot: f(i, F, half) with F(geo, mat, t, y, out, o): t along the side, `out` off it */
    sides(hx, hz, f, only){ const S = L.S; for (let i = 0; i < 4; i++){ if (only && !only.includes(i)) continue; const [nx, nz] = SIDES[i], half = nx ? hz : hx, off = nx ? hx : hz, a = Math.atan2(nx, nz);
      f(i, (g, mat, t, y, out = 0, o = flat) => S(front(g).translate(t, y, off + out).rotateY(a), mat, o), half); } },
  };
  return L;
}
// what lies against a wall is never seen from behind: leave out the triangles that face back into it
function front(g){
  if (g.index) g = g.toNonIndexed(); const n = g.attributes.normal, p = g.attributes.position, P = [], N = [];
  for (let i = 0; i < p.count; i += 3) if (n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2) > -2.4) for (let k = i; k < i + 3; k++){ P.push(p.getX(k), p.getY(k), p.getZ(k)); N.push(n.getX(k), n.getY(k), n.getZ(k)); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return q;
}
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/* ---------------- shared details ---------------- */
// a ribbed DOME r wide on its drum, foot at y (in the body's frame): gold, tile or bare plaster, a finial over it
function domeOn(L, r, x, y, z, skin, rib, lit = true){
  const { S, m } = L, prof = [[r, 0], [r * 1.06, r * 0.22], [r * 0.97, r * 0.52], [r * 0.7, r * 0.8], [r * 0.34, r * 0.96], [0.01, r * 1.04]];
  S(C(r * 1.02, r * 1.08, 0.6, x, y + 0.3, z, 18), m.pale); S(C(r * 1.12, r * 1.12, 0.12, x, y + 0.62, z, 18), m.trim, flat);
  const n = Math.max(6, Math.round(r * 2.4)); for (let i = 0; i < n; i++) S(new THREE.PlaneGeometry(r * 0.2, 0.34).translate(0, y + 0.3, r * 1.075).rotateY(i / n * PI * 2).translate(x, 0, z), lit ? m.lamp : m.dark, flat);
  S(turned(prof, 16).translate(x, y + 0.6, z), skin);
  for (let i = 0; i < 8; i++){ const a = i / 8 * PI * 2; for (let k = 1; k < prof.length - 1; k++){ const [r0, y0] = prof[k - 1], [r1, y1] = prof[k], l = Math.hypot(r1 - r0, y1 - y0); S(B(0.07 * Math.sqrt(r), l * 1.06, 0.07).rotateX(Math.atan2(r1 - r0, y1 - y0)).translate(0, (y0 + y1) / 2, (r0 + r1) / 2 + 0.01).rotateY(a).translate(x, y + 0.6, z), rib, flat); } }
  S(turned([[r * 0.12, 0], [r * 0.03, r * 0.1], [r * 0.09, r * 0.2], [r * 0.02, r * 0.3], [0, r * 0.6]], 6).translate(x, y + 0.56 + r * 1.02, z), m.goldD, flat);
}
// a pilgrim LANTERN hung at (x, y, z): cap, cage, light
function lantern(S, m, x, y, z, k = 1, lit = m.lamp){
  S(turned([[0.02, 0.34], [0.2, 0.2], [0.17, 0.17]], 6).scale(k, k, k).translate(x, y, z), m.goldD, flat); S(C(0.13 * k, 0.1 * k, 0.32 * k, x, y, z, 6), lit, flat); S(C(0.15 * k, 0.09 * k, 0.07 * k, x, y - 0.18 * k, z, 6), m.goldD, flat);
}
// a run of lozenge tiles, two colours turn about
function tiles(F, m, half, y, r, out, step = r * 2.3, a = m.tile, b = m.gold){ if (LITE && r < 0.2) return; const n = Math.max(1, Math.floor((half * 2 - 0.5) / step)), w = (n - 1) * step / 2; for (let i = 0; i < n; i++) F(gem(r), i % 2 ? b : a, -w + i * step, y, out); }
// a broken WALL hx × hz, h tall, its top fallen away in steps: the outline pressed out through its short side
function brokenWall(hx, h, hz, R, holes = true){
  const al = hx > hz, half = al ? hx : hz, t = al ? hz : hx, s = new THREE.Shape(), n = Math.max(3, Math.round(half * 1.3)), top = i => h * (0.66 + 0.4 * Math.abs(Math.sin(i * 1.7 + ph))) , ph = R() * 6;
  s.moveTo(-half, 0); for (let i = 0; i < n; i++){ const x0 = -half + i / n * half * 2, x1 = -half + (i + 1) / n * half * 2, y = Math.min(h + 0.25, top(i)); s.lineTo(x0 + (i ? 0.08 : 0), y); s.lineTo(x1 - 0.1, y - 0.1 - R() * 0.25); } s.lineTo(half, 0); s.closePath();
  if (holes && half > 2 && h > 2.6) for (const x of [-half * 0.45, half * 0.45]) if (R() < 0.7){ const p = new THREE.Path(), w = 0.42; p.moveTo(x - w, 1.1); p.lineTo(x + w, 1.1); p.lineTo(x + w, 1.75); p.absarc(x, 1.75, w * 0.98, 0, PI, false); p.closePath(); if (h * 0.66 > 2.4) s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: t * 2, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -t); return al ? g : g.rotateY(PI / 2);
}
// a mask of the CHOIR, k its half-width, on a face looking +z: a pale plate, two slits lit from behind, a line down the brow
function mask(F, m, x, y, k){
  F(new THREE.CircleGeometry(k, 12).scale(0.86, 1.25, 1).translate(x, y, 0.01), m.metalD); F(new THREE.CircleGeometry(k * 0.86, 12).scale(0.86, 1.25, 1).translate(x, y, 0.025), m.pale);
  for (const s of [-1, 1]){ F(new THREE.CircleGeometry(k * 0.3, 3).scale(1.1, 0.7, 1).rotateZ(s > 0 ? PI + 0.35 : -0.35).translate(x + s * k * 0.4, y + k * 0.12, 0.04), m.dark); F(B(k * 0.26, k * 0.08, 0.02).rotateZ(s * 0.35).translate(x + s * k * 0.4, y + k * 0.16, 0.05), m.gate); }
  for (const s of [-1, 0, 1]) F(B(k * 0.08, k * (s ? 0.3 : 0.4), 0.02, x + s * k * 0.2, y - k * 0.68, 0.035), m.dark); F(new THREE.CircleGeometry(k * 0.24, 3).rotateZ(-PI / 2).translate(x, y + k * 0.86, 0.035), m.red);
}
// cut RUNES up a face looking +z: n of them from y0, step apart, each a stroke and two or three marks across it
function runes(F, m, R, x, y0, n, step, k, z = 0.02){
  for (let i = 0; i < n; i++){ const y = y0 + i * step, q = i % 4 === 3 ? m.hot : m.gate; F(B(0.08 * k, 0.8 * k, 0.03, x, y, z), q); for (let j = 0; j < 2 + (R() * 2 | 0); j++) F(B(0.46 * k, 0.08 * k, 0.03).rotateZ((R() - 0.5) * 2).translate(x + (R() - 0.5) * 0.2 * k, y + (R() - 0.5) * 0.7 * k, z), q); }
}
// one round-shouldered MERLON of a battlement, hx × h × hz about its middle, in a dozen faces
function merlon(hx, h, hz, along = true){
  const w = along ? hx : hz, d = along ? hz : hx, s = new THREE.Shape(); s.moveTo(-w, -h / 2); s.lineTo(w, -h / 2); s.lineTo(w * 0.96, h * 0.22); s.lineTo(w * 0.55, h / 2); s.lineTo(-w * 0.55, h / 2); s.lineTo(-w * 0.96, h * 0.22); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d * 2, bevelEnabled: false }).translate(0, 0, -d); return along ? g : g.rotateY(PI / 2);
}
// a heap of fallen stones
export const rubble = (S, mat, R, x, z, r, n, y = 0, k = 1) => { for (let i = 0; i < n; i++){ const a = R() * 6.28, d = r * Math.sqrt(R()), s = (0.16 + R() * 0.26) * k; S(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.7, 1).rotateY(R() * 3).translate(x + Math.cos(a) * d, y + s * 0.4, z + Math.sin(a) * d), mat, R() < 0.5 ? flat : {}); } };
// a natural ROCK hill, hugging the mound a hero walks on
export function hill(a, h, b, seed, seg = 20){
  const R = rng(seed), P = [], I = [], rows = 7, ph = [R() * 6, R() * 6, R() * 6];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++){ const t = j / rows * PI / 2, q = i / seg * PI * 2, f = 1 + (0.035 * Math.sin(q * 3 + ph[0]) + 0.03 * Math.sin(q * 7 + ph[1] + j)) * Math.cos(t), step = Math.round(Math.sin(t) * 6) / 6 * 0.35 + Math.sin(t) * 0.65;
    P.push(Math.cos(q) * Math.cos(t) * a * f, step * h - (j === 0 ? 0.3 : 0), Math.sin(q) * Math.cos(t) * b * f); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++){ const c = j * seg + i, d = j * seg + (i + 1) % seg; I.push(c, c + seg, d, d, c + seg, d + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
// a carved COLUMN r wide and h tall on its foot, fluted, collared in tile and gold
function columnAt(L, x, z, r, h, y0, R, { broken = false, cap = true, host = true } = {}){
  const { m } = L; if (host) L.body(pleated([[r * 0.98, 0.75, 0.09], [r * 0.95, h * 0.5, 0.09], [r * (broken ? 0.92 : 0.86), h - (broken ? 0.1 : 0.45), 0.09]], 12, 24), m.pale, x, y0, z);
  const S = L.S, o = host ? [0, 0] : [x, z], up = g => g.translate(o[0], 0, o[1]);
  S(up(turned([[r * 1.25, 0], [r * 1.25, 0.34], [r * 1.12, 0.42], [r * 1.18, 0.6], [r * 1.0, 0.8]], 16)), m.stone); S(up(C(r * 1.02, r * 1.02, 0.42, 0, 1.25, 0, 16)), m.tile, flat); for (const y of [1.0, 1.5]) S(up(C(r * 1.06, r * 1.06, 0.09, 0, y, 0, 16)), m.gold, flat);
  if (broken){ const n = 7; for (let i = 0; i < n; i++){ const a = i / n * PI * 2, q = 0.15 + R() * 0.5; S(up(B(r * 0.55, q, r * 0.5, 0, h - 0.15 + q / 2, r * 0.52).rotateY(a)), m.pale); } }
  else if (cap){ S(up(turned([[r * 0.86, h - 0.95], [r * 0.98, h - 0.8], [r * 0.9, h - 0.62], [r * 1.18, h - 0.1]], 16)), m.gold); S(up(block(r * 1.25, 0.6, r * 1.25, { r: 0.1 }).translate(0, h - 0.1, 0)), m.stone); }
}
// a striped CLOTH w × d sagging over its frame, the hem cut in scallops: whole panels in two colours, so one thin mesh each.
// The cloth is the body the poles hang on: it's two-sided, so the lens fades it and never shies from it (world/camblock.js)
function striped(L, at, w, d, cl, put){
  const { m } = L;
  const n = Math.max(3, Math.round(w / 0.85) | 1), nz = 4, V = [[], []], y = (u, v) => -0.16 * Math.sin(u * PI) ** 0.6 * Math.sin(v * PI);
  for (let i = 0; i < n; i++){ const o = V[i % 2], q = (a, b, c, e) => o.push(...a, ...b, ...c, ...c, ...b, ...e), P = (u, v) => [(u - 0.5) * w, y(u, v), (v - 0.5) * d], u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2;
    for (let k = 0; k < nz; k++) q(P(u0, k / nz), P(u0, (k + 1) / nz), P(u1, k / nz), P(u1, (k + 1) / nz));
    for (const z of [-1, 1]){ const e = (u, h) => [(u - 0.5) * w, -h, z * (d / 2 + (h ? 0.05 : 0))], f = (a, b, c, g) => z > 0 ? q(a, b, c, g) : q(c, g, a, b); f(e(u0, 0), e(u0, 0.16), e(um, 0), e(um, 0.34)); f(e(um, 0), e(um, 0.34), e(u1, 0), e(u1, 0.16)); } }
  V.forEach((v, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); if (i) L.S(put(g), m.cloth[3]); else L.body(put(g), cl, ...at); });
}

/* ---------------- the kinds ----------------
   (the great compounds are generators: each `yield` is a place world/zone-stream.js may stop and go on in the next frame) */
export const ZONE_LOOKS = {
  waystone(p, L){
    const { m } = L; L.body(turned([[0.56, 0.4], [0.42, 0.7], [0.38, 1.3], [0.52, 1.6]], 8), m.pale, p.x, 0, p.z); const S = L.S;
    S(turned([[0.78, 0], [0.76, 0.22], [0.6, 0.3], [0.58, 0.42]], 8), m.stone); S(C(0.47, 0.47, 0.16, 0, 0.95, 0), m.tile, flat); S(turned([[0.5, 1.58], [0.76, 1.68], [0.7, 1.78], [0.3, 1.8]], 8), m.gold);
    for (let i = 0; i < 4; i++) S(new THREE.ConeGeometry(0.07, 0.75, 4).rotateX(0.28).translate(0, 2.05, 0.6).rotateY(i / 4 * PI * 2), m.gold, flat);   // four gold claws round the shard
    S(new THREE.OctahedronGeometry(0.34).scale(1, 1.6, 1).translate(0, 2.35, 0), m.kyber, flat);
    for (const [a, b] of [[1.9, 2.15], [2.4, 2.46]]) S(new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2).translate(0, 0.04, 0), p.gate ? m.lamp : m.kyber, flat);
  },

  house(p, L){
    const R = rng(p.s), { m, K, pal } = L, wall = m.clay[p.tone % 3], other = m.clay[(p.tone + 1) % 3];
    if (p.ruined){
      ruinWalls(p).forEach((w, i) => { L.body(brokenWall(w.hx, w.h, w.hz, R), wall, w.x, 0, w.z); const al = w.hx > w.hz, S = L.S;
        S(block(w.hx + 0.1, 0.5, w.hz + 0.1, { r: 0.08 }), m.stoneD, thin); if (i % 2) rubble(S, m.stone, R, al ? (R() - 0.5) * w.hx : 0.7, al ? 0.7 : (R() - 0.5) * w.hz, 0.8, 4); if (R() < 0.5) S(agave(0.5 + R() * 0.3, R() * 99 | 0, 8).translate(al ? w.hx * 0.7 : -0.6, 0, al ? -0.6 : w.hz * 0.7), m.leaf, flat); });
      const hx = Math.max(0.5, p.hx - 1.6), hz = Math.max(0.5, p.hz - 1.6); L.body(block(hx, 0.45, hz, { r: 0.35, lip: 0.2 }), m.stoneD, p.x, 0, p.z);
      rubble(L.S, wall, R, 0, 0, Math.min(hx, hz) * 0.8, 9, 0.4, 0.8); for (let i = 0; i < 3; i++) L.S(C(0.1, 0.1, Math.min(hx, hz) * 1.7, 0, 0, 0, 5).rotateZ(PI / 2 - 0.12).rotateY(R() * 3).translate((R() - 0.5) * hx, 0.6, (R() - 0.5) * hz), m.woodD, flat);
      return;
    }
    const { hx, hz, h } = p, H = h + 0.77; L.body(roundBlock(hx, H, hz, { r: 0.45, batter: 0.1, lip: 0.24, seg: 2 }), wall, p.x, H / 2, p.z); L.at = [p.x, 0, p.z]; const S = L.S;
    S(block(hx + 0.13, 0.75, hz + 0.13, { r: 0.4, lip: 0.14 }), m.stone, thin);
    const two = h > 6.5, door = R() * 4 | 0, back = R() * 4 | 0, live = R() < (pal.dead ? 0.2 : 0.65), paint = R() < 0.5 ? m.tile : m.red, shut = R() < 0.5 ? m.tile : m.wood;
    if (two) S(block(hx + 0.05, 0.24, hz + 0.05, { r: 0.4, lip: 0.05 }).translate(0, h * 0.5, 0), m.trim, thin);
    L.sides(hx, hz, (i, F, half) => {
      const lean = y => -0.1 * y / H, dt = i === door ? (R() - 0.5) * half : 99;
      // the parapet: a painted band under the lip, beam ends jutting below it
      F(B(half * 2 - 0.7, 0.34, 0.05), paint, 0, h + 0.18, -0.09); if (i !== back) tiles(F, m, half - 0.3, h + 0.18, 0.15, -0.06, 0.72, m.gold, m.pale);
      if (!LITE && i % 2 === (p.tone & 1)) for (let t = -half + 0.9; t < half - 0.6; t += 1.7) F(C(0.13, 0.13, 0.7, 0, 0, 0, 5).rotateX(PI / 2), m.woodD, t, h - 0.4, 0.05);
      if (i === door){   // the DOOR: an arch of stone, planks studded in brass, a step, a lantern on its bracket
        F(archFrame(1.75, 2.8, 0.26, 0.2, 6), m.stone, dt, 0, -0.02, thin); F(archPanel(1.75, 2.8), shut, dt, 0, 0.03); for (const u of [-0.45, 0, 0.45]) F(B(0.05, 2.3, 0.05), m.woodD, dt + u, 1.15, 0.05); for (const y of [0.7, 1.7]) F(B(1.6, 0.12, 0.05), m.goldD, dt, y, 0.06);
        F(B(2.3, 0.14, 0.5), m.stoneD, dt, 0.07, 0.2); F(B(0.06, 0.06, 0.5), m.woodD, dt + 1.4, 2.62, 0.2); lantern((g, a, o) => F(g, a, dt + 1.4, 2.3, 0.42, o), m, 0, 0, 0, 1.1, live ? m.lamp : m.dark);
      }
      for (let y = 3.55, row = 0; y < h - 1.5; y += 3.0, row++) for (let t = -half + 1.5; t < half - 1.1; t += 2.6){ const q = R(); if (q > 0.6) continue; const lit = live && R() < 0.45, o = lean(y);
        F(archPanel(0.8, 1.35, 4), lit ? m.lamp : m.dark, t, y, o + 0.05); F(archFrame(0.8, 1.35, 0.14, 0.13, 3), m.pale, t, y, o);
        if (q < 0.17){ for (const s of [-1, 1]) F(B(0.42, 1.0, 0.07).translate(s * 0.21, 0, 0).rotateY(s * -0.6).translate(s * 0.5, 0, 0), shut, t, y + 0.5, o + 0.12); }   // shutters thrown open
        else if (q < 0.3){ F(B(1.5, 0.1, 0.62), m.wood, t, y - 0.1, o + 0.32); for (const u of [-0.65, -0.32, 0, 0.32, 0.65]) F(B(0.06, 0.55, 0.06), m.wood, t + u, y + 0.2, o + 0.58); F(B(1.5, 0.08, 0.1), m.wood, t, y + 0.5, o + 0.58); if (q < 0.24) F(new THREE.PlaneGeometry(0.8, 0.95), m.cloth[(R() * 4) | 0], t, y - 0.02, o + 0.65); }   // a balcony, a rug hung out to air
        else { F(B(1.05, 0.1, 0.22), m.stone, t, y - 0.05, o + 0.08); if (lit && !LITE) for (const u of [-0.14, 0.14]) F(B(0.05, 1.2, 0.04), m.woodD, t + u, y + 0.6, o + 0.07); } }
      if (i !== door && R() < 0.4){ const t = (R() - 0.5) * half; F(archFrame(1.3, 2.1, 0.2, 0.14, 5), m.stone, t, 0.7, -0.03); F(archPanel(1.3, 2.1), m.dark, t, 0.7, 0.02); for (let u = -0.45; u < 0.5; u += 0.3) F(B(0.06, 1.9, 0.05), m.woodD, t + u, 1.65, 0.05); for (const y of [1.2, 1.8, 2.3]) F(B(1.2, 0.06, 0.05), m.woodD, t, y, 0.06); }   // a lattice onto a court
      if (R() < 0.3) F(jar(0.3, 0.85), R() < 0.5 ? m.tile : m.rock, half - 0.5, 0, 0.35, {}); else if (R() < 0.3) F(agave(0.5, R() * 99 | 0, 9), m.leaf, -half + 0.4, 0, 0.3);
    });
    if (p.dome) domeOn(L, p.dome, 0, h + 0.55, 0, R() < 0.45 ? m.gold : R() < 0.6 ? m.tile : m.pale, m.goldD, live);
    (p.bits || []).forEach(([dx, dz, s, bh], i) => { if (i % 2) S(jar(s * 0.8, bh + 0.2).translate(dx, h + 0.6, dz), m.tile); else { S(block(s, bh + 0.2, s, { r: 0.12 }).translate(dx, h, dz), other); for (const [nx, nz] of SIDES) S(B(nx ? 0.05 : s * 0.9, bh * 0.4, nz ? 0.05 : s * 0.9, dx + nx * s, h + bh * 0.72, dz + nz * s), m.dark, flat); } });
    if (p.annex){ const a = p.annex; L.body(block(a.hx, a.h, a.hz, { r: 0.3, batter: 0.05, lip: 0.16 }), other, a.x, 0, a.z); L.S(block(a.hx + 0.1, 0.4, a.hz + 0.1, { r: 0.3 }), m.stone, thin); L.sides(a.hx, a.hz, (i, F, half) => { F(B(half * 2 - 0.5, 0.16, 0.05), paint, 0, a.h - 0.36, 0); if (i === (p.s & 3)) F(new THREE.PlaneGeometry(Math.min(1.3, half), a.h * 0.6), m.cloth[p.s % 4], 0, a.h * 0.68, 0.06); }); }
    if (p.awn){ const a = awnAt(p), w = (a.alongX ? a.hx : a.hz) * 2, side = SIDES[p.awn.side], ry = Math.atan2(side[0], side[1]); 
      striped(L, [0, 0, 0], w, 1.8, m.cloth[p.awn.cloth % 3], g => g.rotateX(0.08).rotateY(ry).translate(a.x, 2.72, a.z)); for (const s of [-1, 1]) L.S(C(0.06, 0.08, 2.65, a.alongX ? a.x + s * (a.hx - 0.1) : a.ox, 1.32, a.alongX ? a.oz : a.z + s * (a.hz - 0.1), 5), m.wood, thin); }
  },

  wall(p, L){
    const R = rng(p.s), { m } = L, al = p.hx > p.hz, half = al ? p.hx : p.hz, side = p.face[0] ? (p.face[0] > 0 ? 0 : 1) : p.face[1] > 0 ? 2 : 3;
    L.body(B(p.hx * 2, p.h, p.hz * 2), m.stone, p.x, p.h / 2, p.z); L.at = [p.x, 0, p.z]; const S = L.S;
    S(B(p.hx * 2 + (al ? 0 : 0.5), 1.6, p.hz * 2 + (al ? 0.5 : 0), 0, 0.8, 0), m.stoneD, thin);
    L.sides(p.hx, p.hz, (i, F) => {
      for (let t = -half + 4; t < half; t += 8){   // a blind arcade, a pier between each arch
        F(archPanel(5.2, 8.6, 6), m.stoneD, t, 1.6, 0.03); F(archFrame(5.2, 8.6, 0.42, 0.3, 6), m.pale, t, 1.6, 0); F(archPanel(0.7, 2.6, 4), m.dark, t, 5.2, 0.07); F(archFrame(0.7, 2.6, 0.16, 0.12, 3), m.stone, t, 5.2, 0.03);
        if (R() < 0.34){ F(pennon(1.7, 5.2, 0.6), m.cloth[R() < 0.6 ? 0 : 2], t + 4, 7.2, 0.72); F(new THREE.RingGeometry(0.32, 0.46, 14), m.gold, t + 4, 8.4, 0.76); } else F(gem(0.4), m.gold, t + 4, 6.4, 0.7);
        F(block(0.7, p.h - 1.2, 0.35, { r: 0.12, batter: 0.06 }), m.pale, t + 4, 0, 0.3, thin); if (R() < 0.4) F(agave(0.8, R() * 99 | 0, 9), m.leaf, t - 1.8, 0, 0.7);
      }
      F(B(half * 2, 0.7, 0.12), m.tile, 0, p.h - 1.25, 0.02); tiles(F, m, half, p.h - 1.25, 0.3, 0.1, 1.2, m.gold, m.pale); for (const y of [p.h - 1.7, p.h - 0.78]) F(B(half * 2, 0.16, 0.3), m.trim, 0, y, 0.1);
    }, [side]);
    for (let t = -half + 1.1; t < half - 0.4; t += 2.2) S(merlon(al ? 0.62 : p.hx, 1.25, al ? p.hz : 0.62, al).translate(al ? t : 0, p.h + 0.6, al ? 0 : t), m.stone, thin);
  },
  tower(p, L){
    const { m } = L, r = p.r, h = p.h; L.body(turned([[r, 0], [r * 0.95, h * 0.5], [r * 0.92, h - 2.4], [r * 1.08, h - 1.4], [r * 1.08, h]], 20), m.stone, p.x, 0, p.z); const S = L.S;
    S(turned([[r * 1.1, 0], [r * 1.08, 1.8], [r * 0.98, 2.1]], 20), m.stoneD, thin); S(C(r * 1.1, r * 1.1, 0.7, 0, h - 0.95, 0, 20), m.tile, flat); for (const y of [h - 1.4, h - 0.5]) S(C(r * 1.13, r * 1.13, 0.16, 0, y, 0, 20), m.gold, flat);
    for (let i = 0; i < 8; i++) for (const y of [h * 0.34, h * 0.62]) if ((i + (y > h / 2)) % 2){ const f = g => g.translate(0, y, r * 0.95).rotateY(i / 8 * PI * 2); S(f(archPanel(0.7, 1.9, 4).translate(0, 0, 0.06)), i % 3 ? m.dark : m.lamp, flat); S(f(archFrame(0.7, 1.9, 0.16, 0.16, 3)), m.pale, flat); }
    S(merlons(r * 1.08, 0.9, 12, p.s & 63, 0.08).translate(0, h - 0.05, 0), m.stone, thin); if (p.cap) domeOn(L, r * 0.72, 0, h, 0, (p.s & 1) ? m.gold : m.tile, m.goldD);
  },
  gatehouse(p, L){
    const { m } = L;
    for (const s of [-1, 1]){ const x = p.x + s * (p.half + 3), h = p.h; L.body(roundBlock(3.4, h, 3.8, { r: 0.5, batter: 0.25, lip: 0.2, seg: 2 }), m.stone, x, h / 2, p.z); L.at = [x, 0, p.z]; const S = L.S; S(block(3.6, 2, 4, { r: 0.5, batter: 0.1, lip: 0.2 }), m.stoneD, thin);
      L.sides(3.3, 3.7, (i, F, half) => { F(archPanel(2.6, 4.6), m.stoneD, 0, 2.4, 0.03); F(archFrame(2.6, 4.6, 0.3, 0.25), m.pale, 0, 2.4, -0.06); F(archPanel(1.2, 2.6), m.lamp, 0, 10.5, -0.05); F(archFrame(1.2, 2.6, 0.22, 0.2), m.pale, 0, 10.5, -0.14); F(B(half * 2 - 0.4, 0.8, 0.12), m.tile, 0, h - 1.7, -0.14); tiles(F, m, half - 0.2, h - 1.7, 0.32, -0.05, 1.1, m.gold, m.pale);
        if (i > 1){ F(pennon(1.9, 6.4, 0.8), m.cloth[0], 0, 7.0, 0.3); F(new THREE.RingGeometry(0.4, 0.58, 18), m.gold, 0, 8.4, 0.34); } });
      S(block(3.6, 0.5, 4, { r: 0.4 }).translate(0, h - 0.3, 0), m.trim); domeOn(L, 2.5, 0, h + 0.1, 0, m.gold, m.goldD); }
    const s = new THREE.Shape(), a = p.half, y0 = 8.8; s.moveTo(-a, p.h - 0.4); s.lineTo(a, p.h - 0.4); s.lineTo(a, y0 - 2.4); s.quadraticCurveTo(a * 0.72, y0 + 0.5, 0, y0 + 0.7); s.quadraticCurveTo(-a * 0.72, y0 + 0.5, -a, y0 - 2.4); s.closePath();
    L.body(new THREE.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -2.4), m.stone, p.x, 0, p.z);
    L.sides(a, 2.4, (i, F) => { F(B(a * 2, 0.9, 0.14), m.tile, 0, p.h - 1.4, 0); tiles(F, m, a, p.h - 1.4, 0.36, 0.1, 1.3, m.gold, m.pale); for (const y of [p.h - 1.95, p.h - 0.85]) F(B(a * 2, 0.16, 0.34), m.trim, 0, y, 0.1); const q = sunburst(2.0, 20); for (const [k, mt] of [['rays', m.gold], ['disc', m.tile], ['gem', m.lamp]]) F(q[k], mt, 0, y0 + 3.6, 0.14); for (const t of [-7.5, 7.5]){ F(archPanel(1.2, 2.4), m.dark, t, y0 + 1.9, 0.04); F(archFrame(1.2, 2.4, 0.22, 0.2), m.pale, t, y0 + 1.9, 0); } }, [2, 3]);
    for (let t = -a + 1; t < a; t += 2) L.S(merlon(0.6, 1.2, 2.4).translate(t, p.h + 0.2, 0), m.stone, thin);
  },
  pad(p, L){
    const { m } = L, r = p.r; L.body(turned([[r, 0], [r, 0.26], [r - 0.12, 0.35], [0, 0.35]], 48), m.stone, p.x, 0, p.z); const S = L.S, ring = (a, b, mt, y = 0.36, n = 48) => S(new THREE.RingGeometry(a, b, n).rotateX(-PI / 2).translate(0, y, 0), mt, flat);
    ring(r - 0.9, r - 0.4, m.tile); ring(r - 1.1, r - 0.95, m.lamp, 0.365); for (let i = 0; i < 32; i++) S(new THREE.RingGeometry(r - 2.6, r - 1.4, 2, 1, i / 32 * PI * 2, PI / 16 * 0.9).rotateX(-PI / 2).translate(0, 0.36, 0), i % 2 ? m.stoneD : m.pale, flat);
    for (let i = 0; i < 12; i++) S(new THREE.RingGeometry(2.1, r - 2.9, 1, 1, i / 12 * PI * 2, 0.05).rotateX(-PI / 2).translate(0, 0.36, 0), m.gold, flat); ring(1.6, 2.0, m.lamp, 0.365); ring(0, 1.4, m.tile, 0.36); for (let i = 0; i < 12; i++) S(C(0.14, 0.18, 0.1, 0, 0.38, r - 0.65, 6).rotateY((i + 0.5) / 12 * PI * 2), m.gold, flat);
  },
  shuttle(p, L){
    const { m } = L, P = [[0.06, -4.9], [0.9, -4.6], [1.7, -3.6], [2.3, -2.0], [2.55, 0.3], [2.4, 2.6], [1.9, 4.2], [1.7, 4.55], [0.06, 4.6]], tz = (l, n = 24) => turned(l, n).rotateX(PI / 2), up = g => g.scale(1.2, 0.72, 1).translate(0, 2.75, 0), at = z => { for (let i = 1; i < P.length; i++) if (z <= P[i][1]) return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * (z - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return 0; };
    L.body(up(tz(P)), m.hull, p.x, 0, p.z); const S = L.S, band = (z, w, mt) => S(up(tz([[at(z) + 0.05, z], [at(z + w) + 0.05, z + w]])), mt, flat);
    band(-3.5, 0.6, m.tile); for (const z of [-3.62, -2.88, 2.2]) band(z, 0.1, m.gold); band(1.6, 0.5, m.tile);
    S(new THREE.SphereGeometry(1.25, 16, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1.5).translate(0, 3.75, -2.4), m.dark); for (const z of [-3.4, -2.4, -1.4]) S(new THREE.TorusGeometry(1.27 * Math.sqrt(1 - ((z + 2.4) / 1.9) ** 2), 0.05, 4, 14, PI).scale(1, 0.62, 1).translate(0, 3.75, z), m.gold, flat);
    S(block(0.7, 0.5, 2.4, { r: 0.3 }).translate(0, 4.2, 1.6), m.stoneD); S(B(0.22, 1.5, 1.5).rotateX(-0.35).translate(0, 5.1, 3.5), m.hull); S(B(0.26, 0.4, 1.4).rotateX(-0.35).translate(0, 5.7, 3.7), m.tile, flat);
    for (const s of [-1, 1]){
      S(block(2.5, 0.34, 1.5, { r: 0.4 }).rotateZ(s * -0.03).translate(s * 4.6, 1.75, 0.6), m.hull); S(B(4.6, 0.06, 0.4).rotateZ(s * -0.03).translate(s * 4.5, 2.1, -0.3), m.tile, flat); S(B(4.8, 0.1, 0.12).translate(s * 4.6, 1.95, -0.92), m.gold, flat);
      S(tz([[0.5, -1.4], [0.62, -1.2], [0.62, 0.9], [0.46, 1.4]], 12).translate(s * 6.6, 1.95, 0.6), m.metal); S(tz([[0.56, -1.5], [0.68, -1.35], [0.62, -1.1]], 12).translate(s * 6.6, 1.95, 0.6), m.gold, flat); S(new THREE.CircleGeometry(0.42, 12).translate(s * 6.6, 1.95, 2.02), m.lamp, flat);
      for (const t of [-1, 1]){ S(C(0.12, 0.16, 1.3, s * 1.9, 0.75, t * 2.6, 6), m.metal, thin); S(turned([[0.45, 0], [0.4, 0.12], [0.15, 0.2]], 8).translate(s * 1.9, 0, t * 2.6), m.metalD, flat); }
      for (let k = 0; k < 4; k++) S(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10).rotateZ(PI / 2).translate(s * at(-0.8 + k * 0.8) * 1.2, 2.85, -0.8 + k * 0.8), m.lamp, flat);
      const q = sunburst(0.7, 12); for (const [k, mt] of [['rays', m.gold], ['disc', m.tile]]) S(q[k].rotateX(-PI / 2).translate(s * 4.6, 2.12, 0.9), mt, flat);
    }
  },
  tent(p, L){
    const R = rng(p.s), { m, K } = L, c = R() * 3 | 0, cl = m.cloth[c], { hx, hz, h } = p; const n = 24, tops = [[], []];
    { L.body(block(0.55, 0.8, 0.8, { r: 0.1 }).translate(0.35, 0, 1), m.wood, p.x, 0, p.z); const S = L.S;   // its rugs and bundles stay when the cloth over them fades
    S(new THREE.PlaneGeometry(hx * 1.5, hz * 1.3).rotateX(-PI / 2).translate(0, 0.05, 0), m.cloth[(c + 1) % 3], flat); S(new THREE.PlaneGeometry(hx * 1.3, hz * 1.08).rotateX(-PI / 2).translate(0, 0.06, 0), m.gold, flat); S(new THREE.PlaneGeometry(hx * 1.24, hz * 1.0).rotateX(-PI / 2).translate(0, 0.07, 0), m.cloth[c], flat);
    for (const [x, w] of [[-0.9, 0.62], [1.2, 0.4]]) S(turned([[0, 0], [w, 0.1], [w * 1.08, 0.45], [w * 0.6, 0.78], [w * 0.25, 0.85], [w * 0.4, 0.98]], 9).translate(x, 0, 1), m.spice[1]); }
    // a peaked canopy, striped in panels, its hem scalloped
    for (let i = 0; i < n; i++){ const pt = (k, q, y) => { const a = k / n * PI * 2, cx = Math.cos(a), cz = Math.sin(a), f = 1 / Math.max(Math.abs(cx), Math.abs(cz)); return [cx * f * hx * q, y, cz * f * hz * q]; }, v = [], quad = (a, b, d, e) => v.push(...a, ...d, ...b, ...b, ...d, ...e);
      const rows = [[0.02, h + 1.5], [0.3, h + 0.72], [0.66, h + 0.32], [1.03, h + 0.1]]; for (let j = 1; j < 4; j++) quad(pt(i, ...rows[j - 1]), pt(i + 1, ...rows[j - 1]), pt(i, ...rows[j]), pt(i + 1, ...rows[j]));
      const lo = i % 2 ? 0.16 : 0.42; quad(pt(i, 1.03, h + 0.1), pt(i + 1, 1.03, h + 0.1), pt(i, 1.05, h - 0.42 + lo * 0.4), pt(i + 1, 1.05, h - 0.42 + (0.58 - lo) * 0.4)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); tops[(i >> 1) % 2].push(g); }
    L.body(mergeGeometries(tops[0]), cl, p.x, 0, p.z); const S = L.S; S(mergeGeometries(tops[1]), m.cloth[3]);
    S(turned([[0.14, 0], [0.05, 0.2], [0.1, 0.32], [0, 0.6]], 6).translate(0, h + 1.45, 0), m.gold, flat);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){ S(C(0.1, 0.14, h + 0.1, sx * (hx - 0.2), h / 2, sz * (hz - 0.2), 6), m.wood, thin); S(C(0.02, 0.02, 1.9).rotateZ(sx * 0.75).translate(sx * (hx + 0.3), h * 0.6, sz * (hz - 0.2)), m.woodD, flat); }
    lantern(S, m, 0, h - 0.1, 0, 1.4, m.camp);
  },
  well(p, L){
    const { m } = L, r = p.r; L.body(turned([[r * 0.78, 0.8], [r * 0.8, 1.02], [r, 1.02], [r, 0.8], [r * 0.94, 0.7], [r * 1.0, 0]].reverse(), 24), m.stone, p.x, 0, p.z); const S = L.S; S(C(r * 0.97, r * 0.99, 0.3, 0, 0.45, 0, 24), m.tile, flat); S(new THREE.CircleGeometry(r * 0.8, 20).rotateX(-PI / 2).translate(0, 0.72, 0), m.dark, flat);
    for (const s of [-1, 1]) S(C(0.1, 0.13, 2.1, s * r * 0.9, 1.95, 0, 6), m.wood); S(C(0.09, 0.09, r * 1.9, 0, 0, 0, 6).rotateZ(PI / 2).translate(0, 2.7, 0), m.woodD, flat); S(awning(r * 2.5, 2.0, 0.1, 0.3).translate(0, 3.05, 0), m.cloth[0], thin); S(C(0.02, 0.02, 1.2, 0.3, 2.1, 0, 4), m.woodD, flat); S(C(0.24, 0.18, 0.36, 0.3, 1.4, 0, 8), m.wood, flat);
  },
  crates(p, L){
    const R = rng(p.s), { m } = L; crateList(p).forEach((c, i) => { const { s, h } = c, t = R();
      if (t < 0.6){ L.body(block(s, h, s, { r: 0.05, batter: 0 }), m.wood, c.x, 0, c.z); L.sides(s, s, (k, F) => { for (const y of [0.09, h - 0.09]) F(B(s * 2, 0.15, 0.07), m.woodD, 0, y, 0); for (const u of [-1, 1]) F(B(0.15, h, 0.07), m.woodD, u * (s - 0.08), h / 2, 0.01); if (k === (p.s + i) % 4) F(gem(0.2), m.gold, 0, h / 2, 0.02); }); }
      else { L.body(turned([[s * 0.8, 0], [s * 0.98, h * 0.3], [s * 0.98, h * 0.7], [s * 0.84, h], [0, h]], 12), t < 0.8 ? m.rock : m.wood, c.x, 0, c.z); for (const y of [0.22, 0.78]) L.S(C(s * 1.0, s * 1.0, 0.1, 0, h * y, 0, 12), m.goldD, flat); L.S(C(s * 0.8, s * 0.8, 0.06, 0, h + 0.02, 0, 12), t < 0.8 ? m.spice[p.s % m.spice.length] : m.woodD, flat); } });
  },
  lamp(p, L){
    const { m } = L, h = p.h, lit = p.pilgrim ? m.kyber : m.camp; L.body(turned([[0.3, 0], [0.26, 0.3], [0.13, 0.5], [0.1, h * 0.55], [0.14, h * 0.58], [0.09, h * 0.62], [0.08, h]], 8), m.metalD, p.x, 0, p.z); const S = L.S;
    S(turned([[0.36, 0], [0.34, 0.16], [0.24, 0.24]], 8), m.stone, flat); S(C(0.2, 0.2, 0.1, 0, 0.42, 0), m.gold, flat); S(turned([[0.16, h - 0.05], [0.34, h + 0.12], [0.3, h + 0.16]], 6), m.gold); S(C(0.26, 0.2, 0.55, 0, h + 0.44, 0, 6), lit, flat); for (let i = 0; i < 6; i++) S(B(0.045, 0.6, 0.045, 0, h + 0.44, 0.27).rotateY(i / 6 * PI * 2), m.metalD, flat); S(turned([[0.4, h + 0.72], [0.22, h + 0.92], [0.05, h + 1.05], [0.07, h + 1.13], [0, h + 1.3]], 6), m.gold);
  },
  arch(p, L){
    const { m } = L, a = p.span, h = p.h, ry = p.alongX ? 0 : PI / 2, s = new THREE.Shape(), sp = h * 0.62;
    // two piers and the span over them, three bodies: the lens may stand in the opening
    for (const u of [-1, 1]) L.body(B(2, sp, 2.6, u * (a + 1), sp / 2, 0).rotateY(ry), m.stone, p.x, 0, p.z);
    s.moveTo(-a - 2, sp); s.lineTo(-a - 2, h + 1); s.lineTo(a + 2, h + 1); s.lineTo(a + 2, sp); s.lineTo(a, sp); s.bezierCurveTo(a * 0.98, h * 0.86, a * 0.5, h - 0.7, 0, h - 0.5); s.bezierCurveTo(-a * 0.5, h - 0.7, -a * 0.98, h * 0.86, -a, sp); s.closePath();
    L.body(new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -1.3).rotateY(ry), m.stone, p.x, 0, p.z); const S = L.S, T = (g, mt, o = flat) => S(g.rotateY(ry), mt, o);
    for (const u of [-1, 1]){ const x = u * (a + 1); T(block(1.16, 1.2, 1.56, { r: 0.14 }).translate(x, 0, 0), m.stoneD, thin); T(block(1.14, 0.3, 1.5, { r: 0.1 }).translate(x, sp - 0.1, 0), m.trim, thin); }
    T(block(a + 2.2, 0.5, 1.6, { r: 0.12 }).translate(0, h + 0.9, 0), m.trim, {}); for (let t = -a - 1.4; t < a + 1.6; t += 1.4) T(merlon(0.42, 0.7, 1.3).translate(t, h + 1.6, 0), m.stone, thin);
    for (const q of [0, PI]){ const F = (g, mt, o) => T(g.translate(0, 0, 1.3).rotateY(q), mt, o), b = new THREE.Shape(), up = 0.5;
      b.moveTo(a, sp); b.bezierCurveTo(a * 0.98, h * 0.86, a * 0.5, h - 0.7, 0, h - 0.5); b.bezierCurveTo(-a * 0.5, h - 0.7, -a * 0.98, h * 0.86, -a, sp); b.lineTo(-a - 0.4, sp); b.bezierCurveTo(-a - 0.38, h * 0.9 + up, -a * 0.5, h - 0.7 + up, 0, h - 0.5 + up); b.bezierCurveTo(a * 0.5, h - 0.7 + up, a + 0.38, h * 0.9 + up, a + 0.4, sp); b.closePath();
      F(new THREE.ExtrudeGeometry(b, { depth: 0.14, bevelEnabled: false, curveSegments: 10 }), m.tile); F(B(a * 2 + 4, 0.12, 0.12, 0, h + 0.5, 0.02), m.gold); for (let i = 0; i < 13; i++) F(gem(0.17).translate(-a - 1 + i * (a + 1) / 6, h + 0.75, 0.04), i % 2 ? m.red : m.gold);
      for (const u of [-1, 1]){ F(archFrame(1.1, 2.4, 0.16, 0.12, 5).translate(u * (a + 1), 1.9, -0.02), m.pale); F(archPanel(1.1, 2.4).translate(u * (a + 1), 1.9, 0.02), m.dark); lantern((g, mt) => F(g, mt), m, u * (a + 1), 2.5, 0.12, 1.5); } }
    const c = m.cloth[0]; T(pennon(1.9, 2.7, 0.7).translate(0, h - 2.0, 0), c, thin); T(new THREE.RingGeometry(0.34, 0.5, 18).translate(0, h - 1.6, 0.03), m.gold); T(new THREE.RingGeometry(0.34, 0.5, 18).rotateY(PI).translate(0, h - 1.6, -0.03), m.gold);
    if (!L.pal.dead) for (const u of [-1, 1]) for (let i = 1; i < 6; i++){ const t = i / 6, x = u * (1 + (a - 1.2) * t), y = h - 0.85 - Math.sin(t * PI) * 0.5 - t * t * 1.9; T(new THREE.ConeGeometry(0.2, 0.42, 3).rotateX(PI).scale(1, 1, 0.1).translate(x, y - 0.2, 0), m.cloth[i % 4], flat); }
  },
  column(p, L){
    const R = rng(p.s); columnAt(L, p.x, p.z, p.r, p.h, 0, R, p); if (R() < 0.5) L.S(agave(0.7, R() * 99 | 0, 9).translate(p.r * 1.2, 0, 0.5), L.m.leaf, flat);
  },
  stall(p, L){
    const R = rng(p.s), { m, K } = L, { hx, hz } = p, c = p.cloth % 3, f = p.face; L.body(block(hx, 1.0, hz * 0.45, { r: 0.06, batter: 0 }), m.wood, p.x, 0, p.z); const S = L.S;
    S(B(hx * 2 + 0.2, 0.08, hz * 0.9 + 0.24, 0, 1.0, 0), m.woodD, flat); for (const s of [-1, 1]) S(new THREE.PlaneGeometry(hx * 1.8, 0.66).rotateY(s > 0 ? 0 : PI).translate(0, 0.6, s * (hz * 0.45 + 0.04)), m.cloth[(c + 1) % 4], flat);
    for (let i = 0; i < 5; i++){ const x = -hx + (i + 0.5) * hx * 0.4, k = R(), mt = m.spice[(R() * m.spice.length) | 0];   // heaps of spice in bowls, fruit, jars, bolts of cloth
      if (k < 0.45){ S(turned([[0.2, 0], [0.36, 0.16]], 9).translate(x, 1.04, 0), m.rock, flat); S(new THREE.ConeGeometry(0.33, 0.34, 9).translate(x, 1.35, 0), mt, flat); }
      else if (k < 0.7) for (let q = 0; q < 6; q++) S(new THREE.OctahedronGeometry(0.15, 0).translate(x - 0.18 + (q % 3) * 0.18, 1.14 + (q > 4 ? 0.16 : 0), (q / 3 | 0) * 0.2 - 0.1), mt, flat);
      else if (k < 0.85) S(turned([[0.12, 0], [0.22, 0.26], [0.1, 0.46], [0.15, 0.56]], 8).translate(x, 1.04, 0), m.tile, flat); else for (const q of [-0.16, 0, 0.16]) S(C(0.09, 0.09, 0.7, 0, 0, 0, 7).rotateX(PI / 2).translate(x + q, 1.13, 0), m.cloth[(q * 10 + 5 | 0) % 4], flat); }
    striped(L, [p.x, 0, p.z], hx * 2 + 0.5, hz * 2 + 0.5, m.cloth[c], g => g.rotateX(f * 0.12).translate(0, 2.74, 0)); const Q = L.S;
    for (const s of [-1, 1]){ Q(C(0.07, 0.09, 2.65, s * hx, 1.32, -f * hz * 0.8, 4), m.woodD, flat); Q(C(0.06, 0.07, 2.6, s * hx, 1.3, f * hz * 0.7, 4), m.woodD, flat); } if (R() < 0.6) lantern(Q, m, (R() - 0.5) * hx, 2.2, f * hz * 0.6, 1.1);
  },
  planter(p, L){
    const { m } = L, R = rng(p.s), h = 4.4 + R() * 2; L.body(turned([[p.r * 0.8, 0], [p.r * 0.98, 0.5], [p.r, 0.9], [p.r * 0.84, 0.9], [p.r * 0.8, 0.72], [0, 0.72]], 18), m.stone, p.x, 0, p.z); const S = L.S; S(C(p.r * 0.99, p.r * 0.95, 0.22, 0, 0.56, 0, 18), m.tile, flat);
    const t = palm(h, p.s % 97); S(t.trunk.translate(0, 0.6, 0), m.bark); S(t.crown.translate(0, 0.6, 0), m.leaf2, thin); for (let i = 0; i < 3; i++) S(agave(0.6, i * 7 + 3, 9).translate(Math.cos(i * 2.1) * p.r * 0.5, 0.7, Math.sin(i * 2.1) * p.r * 0.5), m.leaf, flat);
  },
  outcrop(p, L){
    const R = rng(p.s), { m } = L; L.body(hill(p.a, p.h, p.b, p.s % 977), m.rock, p.x, 0, p.z); const S = L.S;
    for (let i = 0; i < 7; i++){ const a = i / 7 * PI * 2 + R() * 0.5, d = 0.94, s = 0.5 + R() * 0.7; S(new THREE.DodecahedronGeometry(s, 0).scale(1.25, 0.8, 1).rotateY(R() * 3).translate(Math.cos(a) * p.a * d, 0.2, Math.sin(a) * p.b * d), m.rockD, thin); if (R() < 0.4) S(agave(0.6, R() * 99 | 0, 9).translate(Math.cos(a + 0.4) * (p.a + 0.3), 0, Math.sin(a + 0.4) * (p.b + 0.3)), m.leaf, flat); }
    for (let i = 0; i < 4; i++){ const a = R() * 6.28, d = 0.75, y = p.h * Math.sqrt(1 - d * d); for (let k = 0; k < 3; k++) S(new THREE.OctahedronGeometry(0.16 + R() * 0.1).scale(1, 2.4, 1).rotateZ((k - 1) * 0.5).translate(Math.cos(a) * p.a * d + (k - 1) * 0.2, y + 0.05, Math.sin(a) * p.b * d), m.crystal, flat); }   // seams of kyber left in it
  },
  spire(p, L){ const { m } = L; L.body(butte(p.r * 0.98, p.h, p.s % 991, { slim: 0.95, seg: 18, flat: 1, skirt: 0.2 }), m.rock, p.x, 0, p.z); rubble(L.S, m.rockD, rng(p.s), 0, 0, p.r * 1.5, 7, 0, 2); },
  crystal(p, L){
    const R = rng(p.s), { m } = L, r = p.r; L.body(new THREE.DodecahedronGeometry(r, 0).scale(1.05, 0.5, 1.05).rotateY(R() * 3), m.rockD, p.x, 0.15, p.z); L.at = [p.x, 0, p.z]; const S = L.S;
    for (let i = 0; i < 7; i++){ const a = i / 7 * PI * 2 + R(), k = i ? 0.55 + R() * 0.5 : 1.35, t = i ? 0.35 + R() * 0.3 : 0.08; S(mergeGeometries([new THREE.CylinderGeometry(0.17, 0.12, 0.8, 5).translate(0, 0.4, 0), new THREE.ConeGeometry(0.17, 0.34, 5).translate(0, 0.97, 0)]).scale(k, k, k).rotateX(t).rotateY(a).translate(Math.sin(a) * r * 0.35, 0.3, Math.cos(a) * r * 0.35), m.crystal, flat); }
  },
  rails(p, L){ const { m, K } = L, R = rng(p.s); L.S = K.sheaf(); L.at = [p.x, 0, p.z]; const T = g => p.alongX ? g : g.rotateY(PI / 2); for (const s of [-1, 1]) L.S(T(B(p.len, 0.1, 0.1, 0, 0.12, s * 0.6)), m.metal, flat); for (let t = -p.len / 2; t < p.len / 2; t += 1.1) L.S(T(B(0.3, 0.09, 1.9).rotateY((R() - 0.5) * 0.12).translate(t, 0.045, 0)), m.woodD, flat); },
  mouth(p, L){
    const { m } = L, f = p.face[1]; L.body(block(7, 9, 1.6, { r: 0.8, batter: 0.4, lip: 0.6 }), m.rock, p.x, 0, p.z); const T = (g, mt, o = flat) => L.S(g.translate(0, 0, 1.6).rotateY(f > 0 ? 0 : PI), mt, o);
    T(archFrame(3.4, 4.6, 0.6, 0.36, 9), m.stone, {}); T(archPanel(3.4, 4.6).translate(0, 0, 0.05), m.dark); T(archFrame(4.7, 5.35, 0.12, 0.4, 9), m.gold); T(B(9.4, 0.7, 0.5, 0, 6.3, -0.1), m.stone, thin); for (let i = 0; i < 9; i++) T(gem(0.24).translate(-4 + i, 6.3, 0.18), i % 2 ? m.tile : m.gold);
    for (const s of [-1, 1]){ T(turned([[0.55, 0], [0.5, 0.4], [0.38, 0.5], [0.34, 5], [0.55, 5.6], [0.55, 5.95]], 12).translate(s * 3.6, 0, 0.05), m.pale, thin); lantern((g, mt) => T(g, mt), m, s * 2.5, 2.7, 0.35, 1.5); T(new THREE.OctahedronGeometry(0.3).scale(1, 2.2, 1).translate(s * 5.4, 1.0, 0.1), m.crystal); }
  },
  dome(p, L){
    const { m } = L, r = p.r, y = p.y, prof = [[r, 0], [r * 1.03, r * 0.16], [r * 0.95, r * 0.42], [r * 0.7, r * 0.68], [r * 0.36, r * 0.83], [0.01, r * 0.88]];
    L.body(C(r * 1.02, r * 1.05, 3.2, 0, 0, 0, 28), m.stone, p.x, y - 1.5, p.z); L.at = [p.x, y, p.z]; const S = L.S; S(C(r * 1.09, r * 1.09, 0.5, 0, 0, 0, 28), m.trim, thin); S(turned(prof, 32), m.gold);
    for (let i = 0; i < 16; i++){ const f = g => g.rotateY(i / 16 * PI * 2); S(f(archPanel(1.3, 2.1).translate(0, -2.6, r * 1.06)), i % 5 ? m.lamp : m.dark, flat); S(f(archFrame(1.3, 2.1, 0.2, 0.16, 5).translate(0, -2.6, r * 1.03)), m.pale, flat);
      for (let k = 1; k < prof.length - 1; k++){ const [r0, y0] = prof[k - 1], [r1, y1] = prof[k]; S(f(B(0.24, Math.hypot(r1 - r0, y1 - y0) * 1.05, 0.2).rotateX(Math.atan2(r1 - r0, y1 - y0)).translate(0, (y0 + y1) / 2, (r0 + r1) / 2 + 0.02)), m.goldD, flat); } }
    S(turned([[0.9, r * 0.84], [0.25, r * 0.95], [0.7, r * 1.02], [0.2, r * 1.1], [0.36, r * 1.16], [0, r * 1.5]], 8), m.goldD);
  },
  minaret(p, L){
    const { m } = L, r = p.r, h = p.h, R = rng(p.s); L.body(pleated([[r, 2.9, 0.06], [r * 0.95, h * 0.58, 0.06], [r * 0.84, h, 0.06]], 10, 20), m.pale, p.x, 0, p.z); const S = L.S;
    S(turned([[r * 1.2, 0], [r * 1.2, 2.4], [r * 1.05, 3]], 16), m.stone); for (const y of [3.4, h * 0.36]) S(C(r * 1.0, r * 1.0, 0.7, 0, y, 0, 20), m.tile, flat);
    S(turned([[r * 0.92, h * 0.6 - 1.2], [r * 1.35, h * 0.6], [r * 1.35, h * 0.6 + 0.2]], 16), m.stone); for (let i = 0; i < 16; i++) S(B(0.1, 0.9, 0.1, 0, h * 0.6 + 0.6, r * 1.27).rotateY(i / 16 * PI * 2), m.goldD, flat); S(new THREE.TorusGeometry(r * 1.27, 0.08, 4, 24).rotateX(PI / 2).translate(0, h * 0.6 + 1.05, 0), m.gold, flat);
    for (let i = 0; i < 4; i++) for (const y of [h * 0.44, h * 0.66, h * 0.84]) if (y < h - 2){ const f = g => g.translate(0, y, r * 0.9).rotateY(i * PI / 2 + y); S(f(archPanel(0.7, 1.7).translate(0, 0, 0.1)), m.dark, flat); S(f(archFrame(0.7, 1.7, 0.14, 0.18, 5)), m.stone, flat); }
    if (p.broken) for (let i = 0; i < 8; i++){ const q = 0.4 + R() * 1.6; S(B(r * 0.6, q, 0.5, 0, h + q / 2 - 0.2, r * 0.6).rotateY(i / 8 * PI * 2), m.pale); }
    else { S(C(r * 1.1, r * 1.1, 0.4, 0, h, 0, 16), m.trim); for (let i = 0; i < 6; i++) S(C(0.14, 0.14, 1.8, 0, h + 1.1, r * 0.72, 6).rotateY(i / 6 * PI * 2), m.pale, flat); S(C(r * 0.4, r * 0.4, 1.6, 0, h + 1, 0), m.lamp, flat); domeOn(L, r * 0.86, 0, h + 1.9, 0, m.gold, m.goldD); }
  },
  shrine(p, L){
    const { m } = L, w = p.w / 2, h = p.h; L.body(block(w, h, w, { r: 0.3, batter: 0.06, lip: 0.1 }), m.clay[1], p.x, 0, p.z); const S = L.S; S(block(w + 0.2, 0.5, w + 0.2, { r: 0.3 }), m.stone, thin); S(block(w + 0.18, 0.4, w + 0.18, { r: 0.25 }).translate(0, h, 0), m.trim); domeOn(L, w * 0.82, 0, h + 0.3, 0, (p.s & 1) ? m.tile : m.gold, m.goldD);
    L.sides(w, w, (i, F) => { const y = 0.5, q = Math.min(2.6, h - 1.1), a = Math.min(1.7, w * 0.9); F(archPanel(a, q), i === 2 ? m.wood : m.dark, 0, y, 0.03); F(archFrame(a, q, 0.24, 0.2, 7), m.pale, 0, y, -0.03, thin); F(B(w * 2 - 0.5, 0.34, 0.06), m.tile, 0, h - 0.34, -0.03); tiles(F, m, w - 0.2, h - 0.34, 0.14, 0, 0.6, m.gold, m.pale); if (i === 2){ F(new THREE.RingGeometry(0.2, 0.3, 14), m.gold, 0, y + q * 0.55, 0.06); for (const u of [-0.3, 0.3]) F(B(0.05, q * 0.8, 0.05), m.goldD, u, y + q * 0.4, 0.05); } });
    S(turned([[0.5, 0], [0.42, 0.15], [0.26, 0.3], [0.26, 0.85], [0.5, 1.05], [0.42, 1.1], [0, 1.02]], 10).translate(0, 0, w + 0.7), m.stone); lantern(S, m, 0, 1.3, w + 0.7, 1.2, m.kyber); for (let i = 0; i < 7; i++){ const x = (i - 3) * 0.42, q = 0.12 + (i * 37 % 5) * 0.05; if (Math.abs(x) < 0.5) continue; S(C(0.06, 0.07, q, x, q / 2, w + 0.55, 6), m.pale, flat); S(new THREE.ConeGeometry(0.04, 0.13, 5).translate(x, q + 0.07, w + 0.55), m.lamp, flat); }
  },
  ruin(p, L){
    const R = rng(p.s), { m } = L, w = p.w / 2, wall = (x, z, hx, hz, h, mt) => { L.body(brokenWall(hx, h, hz, R, false), mt, p.x + x, 0, p.z + z); const S = L.S; S(block(hx + 0.2, 1.6, hz + 0.2, { r: 0.2 }), m.stoneD, thin);
      for (const y of [0.3, 0.58]) S(B(hx * 2 + 0.16, 0.5, hz * 2 + 0.16, 0, h * y, 0), y < 0.5 ? m.tile : m.trim, thin); L.sides(hx, hz, (i, F, half) => { if (half < 1) return; for (const y of [0.14, 0.38, 0.5]) for (const t of [-1.6, 1.6]){ F(archPanel(1.0, 2.4), m.dark, t, h * y, 0.03); F(archFrame(1.0, 2.4, 0.2, 0.16, 5), m.pale, t, h * y, 0); } }); };
    wall(-w + 0.6, 0, 0.6, w, p.h, m.stone); wall(w - 0.6, 0, 0.6, w, p.h * 0.7, m.stone); wall(0, -w + 0.6, w, 0.6, p.h * 0.85, m.stone); rubble(L.S, m.stone, R, 0, w, 3, 14, 0, 2);
  },
  stone(p, L){   // a pilgrim's STONE: a carved slab, round-headed, a kyber chip or a ring of gold let into it, candles at its foot
    const R = rng(p.s), { m } = L, w = p.w / 2, h = p.h, ry = p.alongX ? 0 : PI / 2, kind = R() * 3 | 0, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); if (kind === 0){ s.lineTo(w * 0.92, h - w); s.absarc(0, h - w * 0.95, w * 0.92, 0, PI, false); } else if (kind === 1){ s.lineTo(w * 0.9, h * 0.86); s.lineTo(0, h); s.lineTo(-w * 0.9, h * 0.86); } else { s.lineTo(w * 0.8, h * 0.95); s.lineTo(-w * 0.2, h); s.lineTo(-w * 0.86, h * 0.88); } s.closePath();
    const mt = R() < 0.5 ? m.stoneD : m.pale, T = (g, q, o = flat) => L.S(g.rotateY(ry), q, o); L.body(new THREE.ExtrudeGeometry(s, { depth: p.d * 0.8, bevelEnabled: true, bevelThickness: p.d * 0.1, bevelSize: 0.05, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -p.d * 0.4).rotateY(ry), mt, p.x, 0, p.z);
    T(block(w + 0.2, 0.3, p.d / 2 + 0.2, { r: 0.12 }), m.stone, thin); for (const q of [0, PI]){ const F = (g, a) => T(g.translate(0, 0, p.d / 2 + 0.02).rotateY(q), a); if (L.pal.dead) mask(F, m, 0, h * 0.68, w * 0.62); else { F(new THREE.RingGeometry(w * 0.4, w * 0.56, 16).translate(0, h * 0.7, 0), m.goldD); F(gem(w * 0.2).translate(0, h * 0.7, 0), kind ? m.kyber : m.tile); } for (let i = 0; i < 3; i++) F(new THREE.PlaneGeometry(w * (1.1 - i * 0.2), 0.05).translate(0, h * 0.44 - i * 0.18, 0), m.dark); }
    for (let i = 0; i < 3; i++) if (R() < 0.6){ const x = (R() - 0.5) * w * 2, q = 0.12 + R() * 0.22; T(C(0.05, 0.06, q, x, q / 2, p.d / 2 + 0.42, 6), m.pale); T(new THREE.ConeGeometry(0.035, 0.12, 5).translate(x, q + 0.06, p.d / 2 + 0.42), m.lamp); } if (R() < 0.35) T(agave(0.4, R() * 99 | 0, 8).translate(w + 0.2, 0, 0), m.leaf);
  },
  fountain(p, L){
    const { m } = L, r = p.r; L.body(turned([[r * 0.98, 0], [r * 0.95, 0.3], [r, 0.58], [r, 0.7], [r - 0.5, 0.7], [r - 0.55, 0.62], [0, 0.62]], 28), m.stone, p.x, 0, p.z); const S = L.S; for (let i = 0; i < 24; i++) S(gem(0.17).translate(0, 0.36, r * 0.965).rotateY(i / 24 * PI * 2), i % 2 ? m.tile : m.gold, flat);
    for (let i = 0; i < 20; i++) S(new THREE.RingGeometry(1.3, r - 0.6, 2, 1, i / 20 * PI * 2, PI / 10 * 0.92).rotateX(-PI / 2).translate(0, 0.64, 0), i % 2 ? m.tile : m.pale, flat);
    S(turned([[0.9, 0.6], [0.7, 0.9], [0.42, 1.2], [0.4, 1.9], [0.95, 2.35], [0.88, 2.42], [0, 2.3]], 14), m.pale); const g = guardianStatue(0.26); S(g.stone.translate(0, 2.3, 0), m.statue, thin); S(g.dark.translate(0, 2.3, 0), m.dark, flat); S(g.gold.translate(0, 2.3, 0), m.goldD, flat); for (let i = 0; i < 3; i++) S(agave(0.5, i * 5 + 2, 8).translate(Math.cos(i * 2.4) * (r - 1.1), 0.62, Math.sin(i * 2.4) * (r - 1.1)), m.leaf, flat);
  },

  /* THE FALLEN GUARDIAN: the same figure that stands over the city's skyline, broken off at the shins and lying along the square */
  guardian(p, L){
    const { m, K } = L, parts = guardianParts(p), { x, z } = p, R = rng(p.s), tx = x + 15, tz = z + 3;
    parts.slice(0, 3).forEach((q, i) => { L.body(block(q.hx, q.h, q.hz, { r: 0.3, batter: 0.04, lip: 0.08 }), i % 2 ? m.stoneD : m.stone, q.x, 0, q.z); L.sides(q.hx, q.hz, (k, F, half) => { const n = Math.round(half * 1.4); for (let j = 0; j < n; j++) F(B(half * 2 / n * 0.78, 0.24, 0.04), j % 2 ? m.tile : m.red, -half + (j + 0.5) * half * 2 / n, q.h - 0.24, 0); }); });
    for (const s of [-1, 1]){ const sx = x + s * 1.6; L.body(pleated([[1.32, 0, 0.14], [1.2, 1.4, 0.14], [1.1, 4.4, 0.12]], 9, 18), m.statue, sx, 1.35, z + 0.6); const S = L.S; S(new THREE.TorusGeometry(1.26, 0.12, 4, 18).rotateX(PI / 2).translate(0, 0.3, 0), m.goldD, flat); for (let i = 0; i < 7; i++){ const q = 0.3 + R() * 1.1; S(B(0.7, q, 0.5, 0, 4.2 + q / 2, 0.72).rotateY(i / 7 * PI * 2), m.statue); } S(roundBlock(1.0, 0.9, 1.5, { r: 0.7, lip: 0.4, seg: 3 }).translate(0, 0.45, -1.3), m.statueD); }
    // the robed body on its side, drawn in at the waist, the mantle over the shoulders, the cowl and the dark in it
    const lay = g => g.rotateZ(-PI / 2).scale(1, 0.94, 1), along = (pts, n) => lay(pleated(pts, n));
    L.body(along([[3.0, -8.6, 0.2], [3.3, -7, 0.2], [3.1, -2, 0.18], [2.7, 3, 0.16], [3.0, 6.4, 0.1], [3.9, 8.2, 0.04], [4.0, 9.8, 0.03], [3.2, 11.2], [1.6, 11.9]], 14), m.statue, tx, 1.35, tz); let S = L.S;
    S(along([[3.05, 1.9, 0.1], [2.86, 2.4, 0.1], [2.86, 3.3, 0.1], [3.05, 3.7, 0.1]], 14), m.goldD, {}); S(along([[4.0, 5.6, 0.12], [4.15, 7.4, 0.08], [4.12, 9.4, 0.04], [3.4, 11.0]], 12), m.statueD); S(along([[3.36, -8.0, 0.2], [3.4, -7.5, 0.2]], 14), m.goldD, flat); S(along([[3.4, -8.75], [2.6, -8.5], [0.01, -8.3]].map(q => q), 7), m.dark, flat);
    { const c = sunburst(1.5, 14); for (const [k, mt] of [['rays', m.gold], ['disc', m.tile]]) S(c[k].rotateX(-PI / 2).translate(7.6, 2.55, 0), mt, flat); }
    L.body(new THREE.SphereGeometry(3.2, 18, 12), m.statue, tx + 14, 3.0, tz); S = L.S; S(new THREE.ConeGeometry(1.7, 3.0, 10).rotateZ(PI / 2 - 0.5).translate(-2.4, 1.7, 0), m.statue); S(new THREE.TorusGeometry(2.35, 0.42, 6, 22).rotateY(PI / 2).translate(2.0, 0, 0), m.statueD); S(new THREE.SphereGeometry(2.25, 14, 8).scale(0.55, 1, 1).translate(1.65, 0, 0), m.dark, flat); for (const s of [-1, 1]) S(B(0.1, 0.24, 0.8, 2.75, 0.3, s * 0.85), m.kyber, flat);
    L.body(pleated([[1.35, -4.6, 0.12], [1.3, 0, 0.12], [0.95, 3.4, 0.08], [0.8, 4.6]], 8, 16).rotateX(PI / 2).scale(1, 0.9, 1), m.statue, tx + 7, 1.2, tz + 7.5); S = L.S; S(new THREE.TorusGeometry(1.0, 0.16, 4, 16).translate(0, 0, 3.4), m.goldD, flat); S(roundBlock(1.3, 1.5, 0.9, { r: 0.5, lip: 0.4, seg: 3 }).translate(0, -0.4, 4.9), m.statueD); for (let i = 0; i < 4; i++) S(roundBlock(0.24, 0.5, 0.75, { r: 0.18, lip: 0.15, seg: 2 }).rotateX(0.35).translate(-0.95 + i * 0.62, -0.5, 6.1), m.statueD);
    // the blade where it fell
    L.body(mergeGeometries([B(17.6, 0.5, 0.9), new THREE.CylinderGeometry(0.02, 0.55, 1.6, 4).rotateZ(PI / 2).scale(1, 0.5, 0.95).translate(-9.5, 0, 0)].map(g => g.toNonIndexed())), m.metal, tx - 2, 0.28, tz + 13.5); S = L.S; S(B(16.6, 0.54, 0.24), m.metalD, flat); S(roundBlock(0.45, 0.85, 2.2, { r: 0.2, lip: 0.2 }).translate(9.6, 0.15, 0), m.gold); S(C(0.32, 0.32, 3.0, 0, 0, 0, 10).rotateZ(PI / 2).translate(11.4, 0.15, 0), m.woodD); S(new THREE.SphereGeometry(0.5, 10, 7).translate(13, 0.15, 0), m.gold);
    // the pilgrims still come: candles, bowls and flowers along its side
    L.end(); L.S = K.sheaf(); L.at = [0, 0, 0]; S = L.S; for (let i = 0; i < 26; i++){ const a = R(), px = tx - 8 + a * 15, pz = tz - 3.8 - R() * 0.7, q = 0.14 + R() * 0.4; S(C(0.06, 0.08, q, px, q / 2, pz, 6), m.pale, flat); S(new THREE.ConeGeometry(0.045, 0.16, 5).translate(px, q + 0.08, pz), m.lamp, flat); } for (let i = 0; i < 6; i++) S(agave(0.7, i * 9 + 4, 10).translate(tx - 9 + i * 4.4, 0, tz + (i % 2 ? 3.7 : -3.5)), m.leaf, flat); rubble(S, m.statue, R, x + 5, z + 5, 3, 16, 0, 2);
  },

  *garrison(p, L){
    const { m, K } = L, R = rng(p.s), W = 0.8;
    for (const q of garrisonParts(p)){ yield; const { x, z, hx, hz, h } = q, al = hx > hz;
      if (!q.k){ L.end(); continue; }
      if (q.k === 'wall'){ const half = al ? hx : hz; L.body(block(hx, h, hz, { r: 0.12, batter: 0.06 }), m.imp, x, 0, z); const S = L.S; S(block(hx + 0.1, 1.0, hz + 0.1, { r: 0.12, lip: 0.2 }), m.impD, thin); S(block(hx + 0.16, 0.34, hz + 0.16, { r: 0.1 }).translate(0, h - 0.28, 0), m.impD, thin);
        L.sides(hx, hz, (i, F) => { const n = Math.max(1, Math.round(half * 2 / 5)), w = half * 2 / n; for (let k = 0; k < n; k++){ const t = -half + (k + 0.5) * w; F(plate(w - 0.7, 3.9, 0.3, 0.07, 2), k % 3 === 1 ? m.impM : m.imp, t, 3.3, -0.04, thin); F(B(w - 1.3, 0.12, 0.05), k % 3 === 1 ? m.beacon : m.impD, t, 4.7, 0.05); if (k % 2) for (let j = 0; j < 3; j++) F(B(1.1, 0.1, 0.05), m.impD, t, 1.9 + j * 0.24, 0.05); F(B(0.34, h - 0.9, 0.24), m.impD, -half + k * w, (h + 0.6) / 2, 0.02, thin); } F(B(half * 2, 0.24, 0.06), m.red, 0, h - 0.62, 0); }, al ? [2, 3] : [0, 1]); }
      else if (q.k === 'tower'){ const t = h - 0.4; L.body(block(2.2, t, 2.2, { r: 0.35, batter: 0.2, lip: 0.2 }), m.imp, x, 0, z); const S = L.S; S(block(2.5, 1.4, 2.5, { r: 0.3, lip: 0.4 }), m.impD, thin); S(block(2.5, 1.7, 2.5, { r: 0.3, lip: 0.2 }).translate(0, t - 1.9, 0), m.impD); S(block(2.35, 0.3, 2.35, { r: 0.3 }).translate(0, t - 0.25, 0), m.imp); S(C(0.3, 0.42, 0.5, 0, t + 0.2, 0), m.beacon, flat); S(C(0.04, 0.05, 2.6, 1.6, t + 1.2, 1.6, 5), m.impD, flat);
        L.sides(2.2, 2.2, (i, F) => { F(B(3.6, 0.5, 0.06), m.lamp, 0, t - 1.0, 0.3); F(plate(2.6, 4.6, 0.3, 0.07, 2), m.impM, 0, 4.4, -0.08, thin); if (L.pal.dead) mask((g, q) => F(g, q, 0, 0, 0.02), m, 0, 5.0, 0.95); else { const d = 0.85; F(new THREE.RingGeometry(d * 0.72, d, 6), m.red, 0, 5.2, 0.02); F(new THREE.CircleGeometry(d * 0.3, 6), m.red, 0, 5.2, 0.02); for (let k = 0; k < 6; k++) F(B(0.12, 0.5, 0.02).translate(0, d * 0.55, 0).rotateZ(k / 6 * PI * 2), m.red, 0, 5.2, 0.02); } for (let k = 0; k < 4; k++) F(B(1.6, 0.1, 0.05), m.impD, 0, 2.7 + k * 0.25, 0.0); }); }
      else if (q.k === 'block'){ L.body(block(hx, h, hz, { r: 0.4, batter: 0.22, lip: 0.3 }), m.imp, x, 0, z); const S = L.S, front = z < 0 ? 2 : 3; S(block(hx + 0.12, 0.8, hz + 0.12, { r: 0.35, lip: 0.2 }), m.impD, thin); S(block(hx + 0.12, 0.4, hz + 0.12, { r: 0.35 }).translate(0, h - 0.35, 0), m.impD, thin);
        L.sides(hx, hz, (i, F, half) => { const n = Math.max(1, Math.round(half * 2 / 2.7)), w = half * 2 / n; for (let k = 0; k < n; k++){ const t = -half + (k + 0.5) * w; if (i === front && Math.abs(t) < 1.8) continue; F(rectFrame(1.3, 0.55, 0.16, 0.12, 0.1, 2), m.impD, t, h * 0.62, -0.13); F(plate(1.3, 0.55, 0.16, 0.05, 2), R() < 0.6 ? m.lamp : m.dark, t, h * 0.62, -0.13); F(plate(w - 0.7, 1.7, 0.16, 0.07, 2), k % 2 ? m.impM : m.imp, t, h * 0.28, -0.05, thin); } F(B(half * 2 - 0.6, 0.2, 0.06), m.red, 0, h - 0.75, -0.15);
          if (i === front){ F(rectFrame(2.2, 2.9, 0.3, 0.3, 0.24, 2), m.impD, 0, 1.45, -0.04, thin); F(plate(2.2, 2.9, 0.3, 0.1, 2), m.metalD, 0, 1.45, -0.02); F(B(0.08, 2.7, 0.03), m.dark, 0, 1.4, 0.09); F(B(1.9, 0.14, 0.12), m.lamp, 0, 3.35, 0.1); } });
        for (let k = 0; k < 3; k++) S(k % 2 ? C(0.6, 0.6, 0.5, (k - 1) * hx * 0.5, h + 0.2, 0, 12) : block(0.8, 0.6, 0.7, { r: 0.1 }).translate((k - 1) * hx * 0.5, h - 0.05, 0), m.impM, thin); }
      else if (q.k === 'mast'){ L.body(C(0.24, 0.5, 13, 0, 6.5, 0, 6), m.impD, x, 9, z); const S = L.S; for (const [y, w] of [[8, 1.6], [9.6, 2.4], [11.2, 1.6]]) for (const a of [0, PI / 2]) S(B(w * 2, 0.14, 0.14).rotateY(a).translate(0, y, 0), m.impD, flat); S(new THREE.SphereGeometry(1.5, 14, 6, 0, PI * 2, 0, PI * 0.36).rotateX(PI / 2 + 0.4).translate(0, 5.2, -0.6), m.imp); S(new THREE.OctahedronGeometry(0.42).translate(0, 13.3, 0), m.beacon, flat); }
      else if (q.k === 'deck'){ L.body(block(hx, h, hz, { r: 0.2, batter: 0 }), h > 1.6 || h < 0.6 ? m.imp : m.impM, x, 0, z); const S = L.S; S(B(0.12, 0.05, hz * 2 - 0.3, -hx + 0.14, h, 0), m.beacon, flat); if (h > 1.6){ for (const [a, b, mt] of [[3.6, 4.1, m.red], [4.3, 4.4, m.impD], [1.2, 1.4, m.red]]) S(new THREE.RingGeometry(a, b, 32).rotateX(-PI / 2).translate(-0.5, h + 0.02, 0), mt, flat); for (let k = 0; k < 4; k++) S(B(1.4, 0.02, 0.3).translate(2.6, 0, 0).rotateY(k * PI / 2).translate(-0.5, h + 0.02, 0), m.impD, flat); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S(C(0.16, 0.2, 0.12, u * (hx - 0.5), h + 0.05, v * (hz - 0.5), 8), m.lamp, flat); } }
      else if (q.k === 'barrier'){ L.body(block(hx, h, hz, { r: 0.12, batter: 0.12, lip: 0.1 }), m.imp, x, 0, z); L.S(block(hx + 0.08, 0.34, hz + 0.08, { r: 0.12 }), m.impD, thin); L.S(B(hx * 2 - 0.3, 0.06, hz * 2 - 0.3, 0, h, 0), m.red, flat); L.sides(hx, hz, (i, F, half) => { if (half > 1) for (const t of [-1.5, 0, 1.5]) F(plate(1.2, 0.62, 0.1, 0.05, 1), t ? m.impM : m.red, t, 0.78, -0.08); }); }
      else if (q.k === 'crate'){ L.body(block(hx, h, hz, { r: 0.12, batter: 0 }), m.metal, x, 0, z); L.sides(hx, hz, (i, F) => { F(plate(1.1, 1.0, 0.1, 0.05, 1), m.metalD, 0, 0.8, -0.01); F(B(0.5, 0.1, 0.05), m.lamp, 0, 1.36, 0.0); }); L.S(block(hx + 0.05, 0.16, hz + 0.05, { r: 0.12 }).translate(0, h - 0.16, 0), m.impD, thin); }
      else if (q.k === 'gantry'){ L.body(block(hx, h, hz, { r: 0.08, batter: 0 }), m.metalD, x, 0, z); const S = L.S; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S(B(0.24, h, 0.24, u * hx, h / 2, v * hz), m.imp, thin); S(block(hx + 0.12, 0.2, hz + 0.12, { r: 0.08 }).translate(0, h - 0.2, 0), m.red, thin); L.sides(hx, hz, (i, F, half) => { for (let y = 1; y < h - 0.6; y += 1.3) F(B(half * 2.6, 0.1, 0.06).rotateZ((y / 1.3 | 0) % 2 ? 0.45 : -0.45), m.impM, 0, y, 0.04); }); }
    }
    L.end(); L.S = K.sheaf(); L.at = [0, 0, 0]; for (const bz of [-24, 24]){ const f = g => g.rotateY(PI / 2).translate(p.x0 + W + 0.2, 3.3, bz); L.S(f(new THREE.PlaneGeometry(2.4, 4.6)), m.cloth[0], flat); if (L.pal.dead) mask((g, q) => L.S(f(g), q, flat), m, 0, 0.5, 0.6); else { L.S(f(new THREE.RingGeometry(0.5, 0.72, 6).translate(0, 0.5, 0.03)), m.pale, flat); L.S(f(new THREE.CircleGeometry(0.2, 6).translate(0, 0.5, 0.03)), m.pale, flat); } }
  },

  *cistern(p, L){
    const { m, K } = L, R = rng(p.s), parts = cisternParts(p); L.end();
    for (const q of parts){ yield; const { x, z, hx, hz, h, r } = q;
      if (!q.k) q.draw({ add: (geo, mat, ax, ay, az, rx = 0, ry = 0, rz = 0) => { const w = new THREE.Mesh(geo, mat); w.position.set(ax, ay, az); w.rotation.set(rx, ry, rz); K.host = null; w.receiveShadow = true; L.group.add(w); return w; } }, L.raw);   // (the water is the plain kit's own)
      else if (q.k === 'rim'){ L.body(block(hx, 0.5, hz, { r: 0.15 }), m.stone, x, 0, z); L.S(B(hx * 2 - 0.3, 0.03, hz * 2 - 0.3, 0, 0.51, 0), m.tile, flat); L.sides(hx, hz, (i, F, half) => { if (half > 1) tiles(F, m, half, 0.26, 0.15, 0, 0.75, m.tile, m.gold); }); }
      else if (q.k === 'column') columnAt(L, x, z, 1.0, h - (h > 5 ? 0.4 : 0), 0, R, { broken: h < 5, cap: h > 5 });
      else if (q.k === 'fallen'){ L.body(pleated([[0.8, -6, 0.1], [0.8, -2.1, 0.1]], 10, 20).rotateZ(PI / 2), m.pale, x, 0.8, z); for (const [a, b, o] of [[-1.9, 2.0, 0.06], [2.2, 6, -0.08]]) L.S(pleated([[0.8, a, 0.1], [0.78, b, 0.1]], 10, 20).rotateZ(PI / 2).translate(0, o - 0.06, o), m.pale); for (const u of [-6, 5.9]) L.S(C(0.86, 0.86, 0.3, 0, 0, 0, 16).rotateZ(PI / 2).translate(u, 0, 0), m.gold, flat); }
      else if (q.k === 'dam'){ L.body(block(hx, h, hz, { r: 0.3, batter: 0.1 }), m.stone, x, 0, z); L.S(block(hx + 0.2, 0.5, hz + 0.2, { r: 0.2 }).translate(0, h - 0.4, 0), m.trim); L.sides(hx, hz, (i, F, half) => { for (let t = -half + 4; t < half - 1; t += 8){ F(archPanel(3.4, 6.6), m.stoneD, t, 0.6, 0.0); F(archFrame(3.4, 6.6, 0.4, 0.3, 8), m.pale, t, 0.6, -0.04, thin); F(turned([[0.5, 0], [0.62, 0.2], [0.3, 0.6]], 8).rotateX(PI / 2), m.goldD, t, 5.6, 0.1); } F(B(half * 2, 0.6, 0.08), m.tile, 0, h - 0.95, -0.06); tiles(F, m, half, h - 0.95, 0.24, 0.0, 1.1, m.gold, m.pale); }, [1]); }
      else if (q.k === 'shelf'){ const o = q.mound; L.body(hill(o.a, o.h, o.b, 77), m.rock, o.x, 0, o.z); rubble(L.S, m.rockD, R, 0, 0, 5.5, 8, 0, 2); }
    }
    L.end(); L.S = K.sheaf(); L.at = [0, 0, 0]; for (let i = 0; i < 16; i++){ const x = p.x0 + 2 + R() * (p.x1 - p.x0 - 4), z = p.z0 + 2 + R() * (p.z1 - p.z0 - 4); for (let k = 0; k < 4; k++) L.S(new THREE.CircleGeometry(0.28 + R() * 0.22, 9, 0.3, 5.6).rotateX(-PI / 2).translate(x + (R() - 0.5) * 1.6, 0.15, z + (R() - 0.5) * 1.6), m.leaf, flat); if (i % 3 === 0){ L.S(new THREE.ConeGeometry(0.2, 0.26, 6).rotateX(PI).translate(x, 0.3, z), m.cloth[3], flat); } }   // lilies
  },

  *temple(p, L){
    const { m, K } = L, R = rng(p.s), F0 = 1.2, X = p.x, Z = p.z;
    for (const q of templeParts(p)){ yield; const { x, z, hx, hz, h, r } = q;
      if (!q.k){ L.end(); continue; }
      if (q.k === 'step'){ L.body(block(hx, h, hz, { r: 0.3, batter: 0.02, lip: 0.06 }), h > 0.7 && h < 1 ? m.stoneD : m.stone, x, 0, z); L.sides(hx, hz, (i, F, half) => { const n = Math.round(half * 0.9), w = half * 2 / n; for (let k = 0; k < n; k++) F(B(w * 0.8, 0.18, 0.04), k % 2 ? m.tile : m.red, -half + (k + 0.5) * w, h - 0.2, 0); });
        if (h > 1.1){ for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++) L.S(new THREE.PlaneGeometry(4.1, 3.8).rotateX(-PI / 2).translate(u * 4.25, h + 0.012, v * 3.95), (u + v) & 1 ? m.pale : m.stone, flat); L.S(new THREE.PlaneGeometry(3.4, 24).rotateX(-PI / 2).translate(0, h + 0.025, 9.5), m.cloth[0], flat); for (const s of [-1, 1]) L.S(new THREE.PlaneGeometry(0.22, 24).rotateX(-PI / 2).translate(s * 1.5, h + 0.035, 9.5), m.gold, flat); } }
      else if (q.k === 'column') columnAt(L, x, z, 0.9, 10.2, F0, R);
      else if (q.k === 'lintel'){ L.body(block(hx, 1.9, hz, { r: 0.1, batter: 0 }), m.stone, x, F0 + 10.35, z); L.at = [x, F0 + 10.35, z]; L.S(block(hx + 0.3, 0.35, hz + 0.3, { r: 0.1 }).translate(0, 1.75, 0), m.trim); L.sides(hx, hz, (i, F, half) => { if (half < 3) return; F(B(half * 2, 0.8, 0.08), m.tile, 0, 1.0, 0); tiles(F, m, half, 1.0, 0.34, 0.05, 1.25, m.gold, m.pale); if (i === 2) for (let t = -18; t <= 18; t += 4) if (t){ F(pennon(1.2, 3.6, 0.6), m.cloth[Math.abs(t) % 8 ? 2 : 0], t, -1.9, -0.6, thin); F(new THREE.RingGeometry(0.24, 0.36, 14), m.gold, t, -1.2, -0.56); } });
        const c = sunburst(2.3, 24), s = new THREE.Shape(); s.moveTo(-9, 2.05); s.lineTo(9, 2.05); s.lineTo(0, 6.2); s.closePath(); L.S(new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: false }).translate(0, 0, -0.9), m.stone); for (const [k, mt] of [['rays', m.gold], ['disc', m.tile], ['gem', m.lamp]]) L.S(c[k].translate(0, 3.6, 0.96), mt, flat); for (const s2 of [-1, 1]) L.S(B(9.9, 0.4, 2.3).rotateZ(-s2 * 0.432).translate(s2 * 4.5, 4.2, 0), m.trim); }
      else if (q.k === 'hall'){ L.body(brokenWall(hx, h - F0, hz, R, false), m.clay[1], x, F0, z); const S = L.S; S(block(hx + 0.14, 1.2, hz + 0.14, { r: 0.12 }), m.stoneD, thin); S(B(hx * 2 + 0.14, 0.5, hz * 2 + 0.14, 0, 7.2, 0), m.tile, thin); for (const y of [6.9, 7.5]) S(B(hx * 2 + 0.24, 0.1, hz * 2 + 0.24, 0, y, 0), m.gold, flat);
        L.sides(hx, hz, (i, F, half) => { if (half < 3) return; const n = Math.max(1, Math.floor(half * 2 / 5)), w = half * 2 / n; for (let k = 0; k < n; k++){ const t = -half + (k + 0.5) * w; F(archPanel(1.5, 5.0), k % 2 ? m.dark : m.lamp, t, 1.6, 0.03); F(archFrame(1.5, 5.0, 0.26, 0.24, 7), m.pale, t, 1.6, 0, thin); for (const u of [-0.35, 0, 0.35]) F(B(0.07, 4.4, 0.06), m.woodD, t + u, 3.9, 0.06); for (const y of [2.6, 3.8, 5.0]) F(B(1.4, 0.07, 0.06), m.woodD, t, y, 0.07); if (h > 12) F(gem(0.5), k % 2 ? m.gold : m.red, t, 8.9, 0.02); } }); }
      else if (q.k === 'over'){ const y0 = 7.8, s = new THREE.Shape(); s.moveTo(-hx, h - F0 - 0.6); s.lineTo(-1.5, h - F0); s.lineTo(1.2, h - F0 - 0.9); s.lineTo(hx, h - F0 - 0.4); s.lineTo(hx, 6.2); s.absarc(0, 6.2, hx * 0.98, 0, PI, false); s.closePath(); L.body(new THREE.ExtrudeGeometry(s, { depth: hz * 2, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -hz), m.clay[1], x, F0, z); void y0;
        for (const g of [0, PI]) L.S(archFrame(hx * 1.96, 6.2 + hx, 0.4, 0.2, 12).translate(0, 0, hz).rotateY(g), m.gold, thin); }
      else if (q.k === 'dais'){ L.body(C(r, r + 0.06, h - F0, 0, 0, 0, 36), m.stone, x, F0 + (h - F0) / 2, z); L.at = [x, h, z]; if (r < 4.5){ const ring = (a, b, mt, y = 0.015) => L.S(new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2).translate(0, y, 0), mt, flat); ring(3.3, 3.8, m.tile); ring(2.9, 3.0, m.gold, 0.02); for (let k = 0; k < 16; k++) L.S(new THREE.CircleGeometry(0.4, 4).scale(0.45, 1.6, 1).translate(0, 2.1, 0).rotateZ(k / 16 * PI * 2).rotateX(-PI / 2).translate(0, 0.02, 0), k % 2 ? m.gold : m.red, flat); } else L.S(new THREE.RingGeometry(4.2, 4.6, 40).rotateX(-PI / 2).translate(0, 0.02, 0), m.lamp, flat); }
      else if (q.k === 'beam'){ L.body(block(hx, 0.7, hz, { r: 0.14, batter: 0 }).rotateY(0), m.wood, x, F0, z); const al = hx > hz; for (const t of [-0.7, 0, 0.7]) L.S(al ? B(0.3, 0.76, hz * 2 + 0.1, t * hx, 0.36, 0) : B(hx * 2 + 0.1, 0.76, 0.3, 0, 0.36, t * hz), m.goldD, flat); }
      else if (q.k === 'statue'){ const g = guardianStatue(0.9); L.body(g.stone, m.statue, x, F0 + 0.75, z); L.S(g.dark, m.dark, flat); L.S(g.gold, m.gold, thin); L.S(g.blade, m.metal, thin); L.S(turned([[1.42, -0.75], [1.4, -0.3], [1.2, -0.18], [1.24, 0], [0, 0]], 12), m.stoneD); for (let k = 0; k < 7; k++){ const a = k / 7 * PI - PI / 2, e = 0.14 + R() * 0.26, cx = Math.sin(a) * 1.9, cz = Math.cos(a) * 1.9; L.S(C(0.07, 0.08, e, cx, e / 2 - 0.75, cz, 6), m.pale, flat); L.S(new THREE.ConeGeometry(0.05, 0.16, 5).translate(cx, e - 0.67, cz), m.lamp, flat); } }
    }
    // braziers' light and garlands down the colonnade
    L.end(); if (!L.pal.dead) K.strings([-1, 1].flatMap(s => [1, 2, 3, 4].map(i => [new THREE.Vector3(X + s * i * 4, F0 + 9.1, Z + 19), new THREE.Vector3(X + s * (i + 1) * 4, F0 + 9.1, Z + 19)])), { cloth: m.cloth, dark: m.woodD, glow: m.lamp, size: 0.9 });
  },

  /* ---------------- the ruins of the Sith Gate ---------------- */
  // the GATE: a ring of carved wedges, the void turning slowly in it (painted: arms of light round a pale eye)
  gatering(p, L){
    const { m, K } = L, R = rng(77), { x, z, r } = p, t = 1.1, F0 = 0.8, cy = F0 + r + t * 0.4;
    for (const [hx, hz, h] of [[r + 4, 4.4, 0.4], [r + 3, 3.6, 0.8]]){ L.body(block(hx, h, hz, { r: 0.3, batter: 0.02, lip: 0.06 }), h > 0.5 ? m.stone : m.stoneD, x, 0, z); L.S(B(hx * 2 - 0.5, 0.02, 0.14, 0, h + 0.005, hz - 0.4), m.gate, flat); L.S(B(hx * 2 - 0.5, 0.02, 0.14, 0, h + 0.005, -hz + 0.4), m.gate, flat); }
    for (const s of [-1, 1]){ const h = r * 0.9; L.body(block(t * 1.3, h, t * 1.6, { r: 0.24, batter: 0.12, lip: 0.12 }), m.stone, x + s * r, F0, z); L.S(block(t * 1.45, 1.1, t * 1.75, { r: 0.24 }), m.stoneD, thin); for (const q of [0, PI]) runes((g, a) => L.S(g.translate(0, 0, t * 1.55).rotateY(q), a, flat), m, R, 0, 2.2, 4, 1.4, 1.3); }
    L.body(new THREE.TorusGeometry(r, t, 8, 40), m.statueD, x, cy, z); const S = L.S;
    for (let i = 0; i < 24; i++){ const a = i / 24 * PI * 2; S(roundBlock(1.08, i % 2 ? 2.7 : 2.4, t * 1.3, { r: 0.2, batter: 0.04, lip: 0.08, seg: 1 }).translate(0, r + 0.25, 0).rotateZ(a - PI / 2), i % 2 ? m.stone : m.stoneD); for (const q of [-1, 1]) runes((g, mt) => { if (q < 0) g.rotateY(PI); S(g.rotateZ(a - PI / 2), mt, flat); }, m, R, 0, r + 0.35, 1, 1, 1.5, t * 1.34); }
    for (const q of [0, PI]){ const f = g => g.rotateY(q); S(f(new THREE.CircleGeometry(r - t * 0.9, 48).translate(0, 0, 0.1)), m.deep, flat); S(f(new THREE.TorusGeometry(r - t * 0.9, 0.16, 5, 48).translate(0, 0, 0.5)), m.hot, flat);
      for (let k = 0; k < 7; k++){ const s = new THREE.Shape(), n = 16, P = (i, o) => { const u = i / n, a = k * PI * 2 / 7 + u * 3.4 + o * (0.34 - u * 0.2), d = 0.5 + u * (r - 1.8); return [Math.cos(a) * d, Math.sin(a) * d]; }; s.moveTo(...P(0, 0)); for (let i = 1; i <= n; i++) s.lineTo(...P(i, 0)); for (let i = n; i >= 0; i--) s.lineTo(...P(i, 1)); s.closePath(); S(f(new THREE.ShapeGeometry(s).translate(0, 0, 0.14 + (k % 2) * 0.03)), k % 2 ? m.gate : m.mid, flat); }
      S(f(new THREE.CircleGeometry(1.5, 28).translate(0, 0, 0.2)), m.gate, flat); S(f(new THREE.CircleGeometry(0.85, 24).translate(0, 0, 0.23)), m.hot, flat); }
  },
  obelisk(p, L){
    const { m } = L, r = p.r, h = p.h, R = rng(p.s || 9); L.body(block(r * 1.6, 1.2, r * 1.6, { r: 0.24, batter: 0.06 }), m.stoneD, p.x, 0, p.z); L.S(block(r * 1.25, 1.1, r * 1.25, { r: 0.2, batter: 0.08 }).translate(0, 1.2, 0), m.stone);
    L.body(new THREE.CylinderGeometry(r * 0.62, r * 1.38, h - 5, 4).rotateY(PI / 4).translate(0, 2.3 + (h - 5) / 2, 0), m.statueD, p.x, 0, p.z); const S = L.S; S(new THREE.ConeGeometry(r * 0.66, 2.9, 4).rotateY(PI / 4).translate(0, h - 1.3, 0), m.gold);
    for (const y of [2.6, h * 0.62, h - 3]) { const q = r * (0.98 - 0.54 * (y - 2.3) / (h - 5)) + 0.06; S(B(q * 2, 0.5, q * 2, 0, y, 0), m.metalD, thin); }
    for (let i = 0; i < 4; i++) runes((g, mt) => S(g.rotateX(-r * 0.54 / (h - 5)).translate(0, 0, r * 1.02).rotateY(i * PI / 2), mt, flat), m, R, 0, 4.2, Math.floor((h * 0.6 - 4) / 1.9), 1.9, 1.7, 0.02);
  },
  // a lord of the Sith in black stone, the same robed figure as the Order's guardians, its eyes still lit
  sithstatue(p, L){
    const { m } = L, y = 1.4, k = p.h / 6.5, g = guardianStatue(k), ry = g2 => g2.rotateY(p.face || 0); L.body(block(1.5, y, 1.5, { r: 0.18, batter: 0.1, lip: 0.1 }), m.stoneD, p.x, 0, p.z);
    L.S(block(1.6, 0.4, 1.6, { r: 0.18 }), m.stone, thin); L.S(block(1.52, 0.24, 1.52, { r: 0.18 }).translate(0, y - 0.24, 0), m.metalD, thin); L.sides(1.5, 1.5, (i, F) => { F(plate(1.7, 0.6, 0.1, 0.04, 1), m.dark, 0, 0.8, -0.06); F(B(1.2, 0.06, 0.03), m.gate, 0, 0.8, -0.01); });
    L.body(ry(g.stone), m.statue, p.x, y, p.z); const S = L.S; S(ry(g.dark), m.dark, flat); S(ry(g.gold), m.gold, thin); S(ry(g.blade), m.red, thin); for (const s of [-1, 1]) S(ry(B(0.2, 0.07, 0.05).rotateZ(s * 0.3).translate(s * 0.17, 5.98, 0.52).scale(k, k, k)), m.hot, flat);
  },
  brazier(p, L){
    const { m } = L, n = Math.abs(Math.round(p.x * 7 + p.z * 3)) % 97 + 1; L.body(turned([[0.52, 0], [0.5, 0.14], [0.26, 0.3], [0.2, 0.8], [0.34, 0.95], [0.66, 1.16], [0.74, 1.4], [0.62, 1.4], [0, 1.24]], 12), m.metalD, p.x, 0, p.z); const S = L.S; S(C(0.71, 0.66, 0.1, 0, 1.24, 0, 12), m.gold, flat);
    S(flame(0.4, 1.2, n).translate(0, 1.95, 0), m.fire, flat); S(flame(0.22, 0.75, n + 5).translate(0, 1.72, 0.03), m.hot, flat); for (let i = 0; i < 3; i++) S(B(0.08, 0.5, 0.12, 0, 0.24, 0.5).rotateY(i / 3 * PI * 2), m.metal, flat);
  },
  // the CLIFFS: strata of black rock, broken back in steps, its line running on from one stretch to the next
  cliff(p, L){
    const { m } = L, al = p.hx > p.hz, [fx, fz] = p.face, half = al ? p.hx : p.hz, d0 = al ? p.hz : p.hx, c = al ? p.x : p.z, side = fx + fz, P = [], I = [], nu = 16, rows = [0, 0.1, 0.22, 0.3, 0.46, 0.52, 0.7, 0.76, 0.93, 1], R = rng(p.s);
    const w = (u, q) => Math.sin(u * 0.31 + q) * 0.5 + Math.sin(u * 0.83 + q * 2.3) * 0.32 + Math.sin(u * 1.9 + q * 4.1) * 0.18, top = u => 17.5 + w(u, 9 + side) * 2.4;
    rows.forEach((v, j) => { for (let i = 0; i <= nu; i++){ const u = c - half + i / nu * half * 2, crack = Math.pow(Math.abs(Math.sin(u * 0.62 + side * 2 + j * 0.05)), 0.35), out = 1.5 - v * 1.5 + w(u, (j >> 1) * 1.7 + side) * 0.7 + (crack - 1) * 1.3 * (v < 0.95 ? 1 : 0.3) + (j % 2 ? 0 : 0.25); P.push(u - c, v * top(u) - (j ? 0 : 0.3), d0 + Math.max(0.05, out)); } });
    for (let i = 0; i <= nu; i++){ const u = c - half + i / nu * half * 2; P.push(u - c, top(u) - 0.6, -d0); } const n = nu + 1, R0 = rows.length;
    for (let j = 0; j < R0; j++) for (let i = 0; i < nu; i++){ const a = j * n + i; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); const ry = Math.atan2(fx, fz), mir = al ? (fz > 0 ? 1 : -1) : (fx > 0 ? -1 : 1); if (mir < 0){ const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, -q.getX(i)); for (let i = 0; i < q.count; i += 3){ const a = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, ...a); } g.computeVertexNormals(); }
    L.body(g.rotateY(ry), m.rock, p.x, 0, p.z); const S = L.S, T = (q, mt, o) => S(q.rotateY(ry), mt, o);
    for (let i = 0; i < 6; i++){ const t = -half + (i + R()) * half / 3, s = 0.6 + R() * 1.1; T(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 0.9).rotateY(R() * 3).translate(t, s * 0.3, d0 + 1.4), m.rockD, thin); if (R() < 0.3) T(agave(0.9, R() * 99 | 0, 9).translate(t + 1.4, 0, d0 + 1.7), m.leaf, flat); }
    if (p.x < -48 && p.z < -48){ const t = (R() - 0.5) * half * 1.4, y = 3 + R() * 5;   // (the quarry's red seams run up into the rock)
      for (let k = 0; k < 4; k++) T(new THREE.OctahedronGeometry(0.32 + R() * 0.2).scale(1, 2.6, 1).rotateX(0.9).rotateZ((k - 1.5) * 0.45).translate(t + (k - 1.5) * 0.5, y + R() * 0.5, d0 + 0.6), m.crystal, flat); }
  },
  barricade(p, L){
    const { m } = L, al = p.hx > p.hz, half = al ? p.hx : p.hz; L.body(block(p.hx, 1.3, p.hz, { r: 0.1, batter: 0.06, lip: 0.06 }), m.hull, p.x, 0, p.z);
    L.sides(p.hx, p.hz, (i, F, h2) => { if (h2 < 1) return; const n = Math.round(half / 0.9), w = half * 2 / n; for (let k = 0; k < n; k++){ F(plate(w - 0.18, 0.86, 0.1, 0.05, 1), k % 3 === 1 ? m.cloth[1] : m.hull, -half + (k + 0.5) * w, 0.66, -0.02); } F(B(half * 2, 0.12, 0.06), m.metalD, 0, 1.2, -0.02); for (const s of [-1, 1]) F(B(0.16, 1.5, 0.16).rotateX(-0.25), m.metal, s * (half - 0.4), 0.7, 0.2); }, al ? [2, 3] : [0, 1]);
  },
};

/* the light lying on the ground, painted into the zone's ground plan once (world/remodel.js runs it over the whole zone) */
export function zoneGround(plan, pal){
  const out = shared.groundPools = shared.groundPools || [], pool = (x, z, r, color, a) => out.push({ x, z, r, color, a });
  for (const p of plan.pieces){
    if (p.t === 'lamp') pool(p.x, p.z, 4.2, p.pilgrim ? pal.kyber : pal.lamp, 0.34); else if (p.t === 'waystone') pool(p.x, p.z, 4.5, p.gate ? pal.lamp : pal.kyber, 0.34);
    else if (p.t === 'crystal') pool(p.x, p.z, 2.8, pal.crystal ?? pal.kyber, 0.4); else if (p.t === 'brazier') pool(p.x, p.z, 4.4, pal.fire, 0.36); else if (p.t === 'gatering') pool(p.x, p.z - 6, 14, pal.gate, 0.4); else if (p.t === 'shrine') pool(p.x, p.z + p.w / 2 + 1, 3, pal.kyber, 0.3); else if (p.t === 'stall' && (p.s & 3) === 0) pool(p.x, p.z, 3, pal.lamp, 0.3); else if (p.t === 'tent') pool(p.x, p.z, 4.6, pal.lamp, 0.26);
  }
}
