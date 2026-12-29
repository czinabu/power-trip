// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* OPEN COUNTRY'S LOOK: how each kind in zones/tython-kit.js is drawn with painted surfaces (as zones/zone-look.js ZONE_LOOKS, whose
   tools it uses). Pictures over the same collision: keep to a piece's own bounds. The colours are the zone's palette
   (data/worlds.js zoTython) */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { qualityLevel } from '../../engine/quality.js';
import { B, C, block, gem, hill, rubble } from './zone-look.js';
import { butte, cedar, archPanel, archFrame, turned, pleated, guardianStatue, agave, rng } from '../shapes.js';
import { remodelKit } from '../remodel-kit.js';
import { farHaze, toonUnique } from '../ink.js';
import { templeFront, FRONT, BRIDGE, DEN, DEN_K, HENGE, cliffTop, FALLS } from './tython-kit.js';
import { landY } from '../../data/zone-tython.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const low = () => qualityLevel() === 'low';

/* a flat RIBBON along a line of points, `w` either side, wandering a little at its edges: what a river's bank, foam and water are */
function ribbon(pts, w, y, wob = 0, from = null, to = null){
  const P = [], I = [], n = pts.length;
  pts.forEach(([x, z], i) => {
    const a = pts[i - 1] || from || pts[i], b = pts[i + 1] || to || pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    const e = s => w + wob * Math.sin(x * 0.9 * s + z * 0.7);
    P.push(x + nx * e(1), y, z + nz * e(1), x - nx * e(-1.3), y, z - nz * e(-1.3));
    if (i < n - 1){ const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0){ g.setIndex(I.map((_, i) => I[i - i % 3 + 2 - i % 3])); g.computeVertexNormals(); }
  return g;
}
const oval = (a, b, y, wob, seed, n = 56) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++){ const t = i / n * PI * 2, k = 1 + wob * (Math.sin(t * 3 + seed) * 0.6 + Math.sin(t * 7 + seed * 2) * 0.4); s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * a * k, Math.sin(t) * b * k); } return new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(0, y, 0); };
const reeds = (S, mat, R, x, z, n) => { for (let i = 0; i < n; i++){ const h = 0.7 + R() * 0.8; S(new THREE.ConeGeometry(0.05, h, 3).rotateX((R() - 0.5) * 0.4).rotateZ((R() - 0.5) * 0.4).translate(x + (R() - 0.5) * 1.2, h / 2, z + (R() - 0.5) * 1.2), mat, flat); } };
const loose = (L, x, z, f) => { L.end(); L.S = L.K.sheaf(); L.at = [x, 0, z]; f(L.S); };   // (pieces with no body: nothing for the lens to steer round)

// an elder tree's arms ([way round, how high it leaves the trunk, how long]) and its crown's shelves, the same close to and far off (zones/far.js)
export function elderArms(p){ const R = rng(p.s + 1); return Array.from({ length: 6 }, (_, i) => [i * 1.05 + R() * 0.6, p.h * (0.46 + (i % 3) * 0.1), p.h * (0.2 + R() * 0.07)]); }
export function elderCrown(p, d){
  const R = rng(p.s + 2), h = p.h, out = [];
  const cluster = (x, y, z, radius, turn) => {
    const g = new THREE.IcosahedronGeometry(radius, d), at = g.attributes.position;
    const f = 2 + R() * 6, sx = 1.02 + R() * .26, sy = .66 + R() * .23, sz = .82 + R() * .26;
    for (let k = 0; k < at.count; k++){
      const vx = at.getX(k), vy = at.getY(k), vz = at.getZ(k);
      // Shape broad overlapping boughs per tree, not every triangle. Nearby and
      // streamed canopies keep the same outline and seed at either detail level.
      const q = 1 + .12 * Math.sin(vx / radius * 6.2 + vz / radius * 2.8 + f)
                        * Math.cos(vy / radius * 5.6 - vz / radius * 3.1 + f);
      at.setXYZ(k, vx * q * sx, vy * q * sy, vz * q * sz);
    }
    g.computeVertexNormals(); out.push(g.rotateY(turn).translate(x, y, z));
  };
  for (const [i, [a, y, l]] of elderArms(p).entries()){
    const q = l * (.78 + R() * .17), k = h * (.132 + R() * .048);
    cluster(Math.sin(a) * q, y + l * (.55 + R() * .21), Math.cos(a) * q, k, -a);
    if (i % 2 === 0){
      const t = a + (R() - .5) * .82;
      cluster(Math.sin(t) * q * .77, y + l * .86, Math.cos(t) * q * .77, k * .67, -t);
    }
  }
  cluster(-h*.026, h*.88, h*.018, h*.149, .25);
  cluster(h*.063, h*.93, -h*.031, h*.104, -1.1);
  return out;
}
// a pine too far off to need more: three cones
export const farPine = (r, h, turn = 0) => mergeGeometries([0, 1, 2].map(i => new THREE.ConeGeometry(r * (1 - i * 0.27), h * 0.5, 7, 1, true).rotateY(turn + i).translate(0, h * (0.25 + i * 0.25), 0)));
/* the same tools for a piece drawn `k` times its model's size, about its own middle */
const larger = (L, p, k) => ({ ...L, body: (g, mt, x, y, z, o) => L.body(g.scale(k, k, k), mt, p.x + (x - p.x) * k, y, p.z + (z - p.z) * k, o), get S(){ return (g, mt, o) => L.S(g.scale(k, k, k), mt, o); } });

export const WILD_LOOKS = {
  templeface(p, L){
    const { m, K } = L, F = FRONT, top = F.top, weather = rng(301);
    // Small painted lichen groups sit on sheltered horizontal stone, not on
    // the walk line. They use the static facade's sheaf and add no collision.
    const lichen = (x, y, z, r, n) => {
      for (let k = 0; k < n; k++){
        const a = weather() * 2 * PI, s = r * (.18 + .38 * weather()), pts = [];
        for (let i = 0; i < 9; i++){
          const t = i / 9 * PI * 2, rad = s * (.62 + .38 * weather());
          pts.push(new THREE.Vector2(Math.cos(t) * rad, Math.sin(t) * rad * .55));
        }
        L.S(new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-PI / 2)
          .translate(x + Math.cos(a) * s * .9, y + k * .011, z + Math.sin(a) * s * .9), K.M(L.pal.moss), flat);
      }
    };
    // Canvas strips are attached to the real facade. Crooked hems and rubbed
    // bars tie the two guardians and monumental doorway to the same place.
    const votive = (x, y, edge) => {
      const cloth = new THREE.Shape([new THREE.Vector2(-1.05, 0), new THREE.Vector2(-1.02, -5.45),
        new THREE.Vector2(-.34, -5.73), new THREE.Vector2(.17, -5.28), new THREE.Vector2(.86, -5.57),
        new THREE.Vector2(1.04, 0)]);
      const put = (g, mat, out) => L.S(g.rotateY(PI).translate(x, y, edge + out), mat, flat);
      put(new THREE.ShapeGeometry(cloth), m.cloth[2], -.50);
      put(B(2.62, .12, .14), m.goldD, -.51);
      put(B(.13, 4.93, .03, -.69, -2.48, 0), m.cloth[3], -.53);
      put(B(.13, 4.93, .03, .69, -2.48, 0), m.cloth[3], -.53);
      put(new THREE.RingGeometry(.36, .43, 12).translate(0, -2.08, .05), m.trim, -.54);
      put(gem(.35).translate(0, -2.08, .04), m.cloth[3], -.54);
    };
    for (const s of templeFront()){
      if (s.k === 'step'){ L.body(B(s.hx * 2, 0.4, s.hz * 2, 0, s.h - 0.2, 0), s.h * 2.5 % 2 < 1 ? m.stone : m.pale, 0, 0, s.z, thin); L.S(B(s.hx * 2 + 0.02, 0.04, 0.08, 0, s.h - 0.05, -s.hz), m.trim, flat);
        if (Math.round(s.h / .4) % 7 === 0) for (const side of [-1, 1]) lichen(side * 8.05, s.h + .024, -s.hz + .3, .48, 2); continue; }
      if (s.k === 'column'){
        const q = s.r / 0.95, h = s.h; L.body(pleated([[s.r, top, 0.07], [s.r * 0.95, top + 9, 0.07], [s.r * 0.84, h - 1.2, 0.07]], 16, 48), m.pale, s.x, 0, s.z); const S = L.S;
        S(turned([[1.5 * q, top], [1.5 * q, top + 0.7], [1.2 * q, top + 1], [1.26 * q, top + 1.5], [q, top + 1.8]], 20), m.stone); S(C(1.03 * q, 1.03 * q, 1, 0, top + 2.8, 0, 20), m.tile, flat); for (const y of [2.2, 3.4]) S(C(1.07 * q, 1.07 * q, 0.16, 0, top + y, 0, 20), m.gold, flat);
        S(turned([[0.84 * q, h - 2], [q, h - 1.7], [0.9 * q, h - 1.1], [1.3 * q, h - 0.2]], 20), m.gold); S(block(1.4 * q, 1, 1.4 * q, { r: 0.1 }).translate(0, h - 0.2, 0), m.stone); continue;
      }
      if (s.k === 'terrace'){ L.body(block(s.hx, s.h, s.hz, { r: 0.1, batter: 0, lip: 0 }), m.stone, s.x, 0, s.z);
        L.sides(s.hx, s.hz, (i, W, half) => { for (const y of [0.4, 6, 11.7, 17.2]) W(B(half * 2, 0.4, 0.2), y > 17 ? m.trim : m.stoneD, 0, y); if (i !== 3) return; for (const e of [-1, 1]) for (let t = 15; t < half - 1; t += 4.4) for (const [y, h] of [[0.7, 4.6], [6.4, 4.6], [12.1, 4.4]]){ W(archPanel(2.6, h), m.dark, e * t, y, 0.03); W(archFrame(2.6, h, 0.3, 0.2), m.pale, e * t, y, 0); if (y > 6) W(archPanel(1, h * 0.55), m.lamp, e * t, y + 0.5, 0.05); } }, [3]);
        L.S(new THREE.RingGeometry(5.4, 6, 64).rotateX(-PI / 2).translate(0, top + 0.02, -1), m.gold, flat); L.S(new THREE.RingGeometry(1.8, 5.4, 64).rotateX(-PI / 2).translate(0, top + 0.015, -1), m.tile, flat); continue; }
      if (s.k === 'rail'){ const al = s.hx > s.hz, half = al ? s.hx : s.hz, n = Math.round(half * 2 / 1.3); L.body(B(s.hx * 2, 0.26, s.hz * 2, 0, s.h - 0.13, 0), m.pale, s.x, 0, s.z); for (let i = 0; i < n; i++){ const t = -half + (i + 0.5) * half * 2 / n; L.S(turned([[0.22, top], [0.13, top + 0.28], [0.22, top + 0.55], [0.13, top + 0.9]], 7).translate(al ? t : 0, 0, al ? 0 : t), m.stone, thin); } continue; }
      if (s.k === 'cheek'){ L.body(block(s.hx, s.h, s.hz, { r: 0.12 }), m.stone, s.x, 0, s.z); L.S(B(s.hx * 2 + 0.1, 0.3, s.hz * 2 + 0.1, 0, s.h - 0.7, 0), m.trim, flat); L.sides(s.hx, s.hz, (i, W) => { W(gem(0.8), m.gold, 0, s.h - 2.4, 0.03); W(gem(0.52), m.tile, 0, s.h - 2.4, 0.05); }, [3]);
        L.S(turned([[0.7, s.h], [0.5, s.h + 0.3], [0.95, s.h + 0.9], [1, s.h + 1.1]], 12).translate(0, 0, -s.hz + 1.6), m.goldD); L.S(new THREE.OctahedronGeometry(0.55).scale(1, 1.6, 1).translate(0, s.h + 1.8, -s.hz + 1.6), m.lamp, flat); continue; }
      // the two GUARDIANS at the stair's foot, thirty metres tall on their plinths
      if (s.k === 'guard'){ L.body(block(s.hx, s.h, s.hz, { r: 0.3, batter: 0.04, lip: 0.2 }), m.stone, s.x, 0, s.z); L.S(B(s.hx * 2 + 0.2, 0.5, s.hz * 2 + 0.2, 0, s.h - 1.2, 0), m.gold, thin); L.S(B(s.hx * 2 + 0.5, 0.7, s.hz * 2 + 0.5, 0, 0.35, 0), m.stoneD, thin);
        L.sides(s.hx, s.hz, (i, W, half) => { for (const t of [-half * 0.6, 0, half * 0.6]){ W(gem(1), m.goldD, t, 2.2, 0.02); W(gem(0.7), m.tile, t, 2.2, 0.04); } });
        lichen(s.hx - 1.15, s.h + .026, 2.06, 1.05, 6);
        lichen(-s.hx + 1.21, s.h + .026, -2.82, 1.04, 5);
        // A few ferns rooted against the old plinth's outside corner, away
        // from the processional steps. Existing bakes handle the batch.
        for (let i = 0; i < 5; i++){
          const wall = Math.sign(s.x) * (s.hx - .55 + weather() * 2.6), z = -s.hz - .18 - weather() * 1.22;
          const f = .52 + weather() * .75, y = landY(s.x + wall, s.z + z);
          L.S(agave(.53, .78, 5).scale(f, f * .68, f).rotateY(weather() * 6.28).translate(wall, y, z), m.leaf, flat);
        }
        continue; }
      if (s.k === 'statue'){ const g = guardianStatue(F.guards.k); L.body(g.stone.rotateY(PI), m.statue, s.x, F.guards.h, s.z); for (const [k, q] of [['dark', m.statueD], ['gold', m.gold], ['blade', m.pale]]) if (g[k]) L.S(g[k].rotateY(PI), q, thin); continue; }
      // the great WALL and the two wings: buttresses, tall blind arches, bands of gold and blue
      L.body(block(s.hx, s.h, s.hz, { r: 0.3, batter: 0.02, lip: 0.2 }), m.stone, s.x, 0, s.z);
      L.sides(s.hx, s.hz, (i, W, half) => { const wing = s.k === 'wing', y0 = wing ? 1.5 : top + 0.6, hh = wing ? 25 : 29, n = Math.round((half * 2 - 7) / 7);
        W(B(half * 2 + 0.3, 0.8, 0.5), m.trim, 0, s.h - 2.6); W(B(half * 2 + 0.3, 1.8, 0.35), m.tile, 0, s.h - 4.2);
        for (let j = 0; j <= n; j++){ const t = -half + 3.5 + j * (half * 2 - 7) / n; if (!wing && Math.abs(t) < 9) continue; W(archPanel(3.2, hh), m.dark, t, y0, 0.04); W(archFrame(3.2, hh, 0.5, 0.5), m.pale, t, y0, 0); W(archPanel(1.4, hh * 0.5), m.lamp, t, y0 + hh * 0.2, 0.06); W(B(3.2, 0.3, 0.2), m.pale, t, y0 + hh * 0.5, 0.1); }
      }, [3]);
      if (s.k === 'wall'){ const at = -s.hz, D = F.door, S = L.S, T = g => g.rotateY(PI).translate(0, top, at - 0.05);
        S(T(archPanel(D.w, D.h, 24)), m.lamp, flat); S(T(archFrame(D.w, D.h, 1.5, 0.9, 24)), m.pale); S(T(archFrame(D.w + 3, D.h + 1.5, 0.45, 1.1, 24)), m.gold, thin); S(T(archFrame(D.w - 1.5, D.h - 0.75, 0.26, 0.25, 24)), m.goldD, flat);
        S(new THREE.RingGeometry(3, 3.8, 40).rotateY(PI).translate(0, 48, at - 0.3), m.gold, flat); S(gem(2.2).rotateY(PI).translate(0, 48, at - 0.34), m.kyber, flat);
        for (const side of [-1, 1]) votive(side * 10.8, top + 11.4, at); }
    }
    // the temple rising behind its front, past the edge of the ground: three tiers, a lantern tower, four spires; its light stands two hundred metres up
    const Z = 222; for (const [hx, hz, y0, h] of [[62, 26, 0, 66], [44, 20, 66, 28], [26, 15, 94, 30]]){ L.body(block(hx, h, hz, { r: 0.6, batter: 0.05, lip: 0.4 }), m.stone, 0, y0, Z); L.S(B(hx * 2 + 0.8, 1.2, hz * 2 + 0.8, 0, h - 3, 0), m.gold, thin); L.S(B(hx * 2 + 0.6, 2.4, hz * 2 + 0.6, 0, h - 5.4, 0), m.tile, thin);
      L.sides(hx, hz, (i, W, half) => { for (let t = -half + 4; t < half - 3; t += 6.4){ W(archPanel(2.8, h * 0.5), m.dark, t, h * 0.2, 0.1); W(archFrame(2.8, h * 0.5, 0.45, 0.45), m.pale, t, h * 0.2, 0.05); if ((t * 7 | 0) % 3) W(archPanel(1.1, h * 0.2), m.lamp, t, h * 0.28, 0.12); } }, [3]); }
    const k = 1.9, big = g => g.scale(k, k, k);
    L.body(big(turned([[6, 0], [5.4, 14], [6.2, 15], [6.2, 16], [4.6, 17], [4.2, 23], [0.2, 38]], 14)), m.pale, 0, 124, Z); L.S(big(C(5.75, 5.75, 0.9, 0, 11, 0, 14)), m.gold, thin); L.S(big(C(4.5, 4.6, 3.4, 0, 19.8, 0, 14)), m.lamp, flat); L.S(big(new THREE.OctahedronGeometry(1.1).scale(1, 2.2, 1).translate(0, 39.5, 0)), m.kyber, flat);
    for (const [x, z, q] of [[-54, 204, 1.9], [54, 204, 1.9], [-84, 212, 1.5], [84, 212, 1.5]]){ L.body(turned([[4, 0], [3.4, 40], [3.9, 41], [3.9, 42.4], [2.6, 43.4], [2.4, 47], [0.1, 60]], 12).scale(q, q, q), m.pale, x, 0, z); L.S(C(3.7, 3.7, 1, 0, 38, 0, 12).scale(q, q, q), m.gold, thin); L.S(C(3.75, 3.75, 2, 0, 35.6, 0, 12).scale(q, q, q), m.tile, thin); }
  },

  /* ---------------- water ---------------- */
  river(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal; loose(L, 0, 0, S => {
      const rb = (w, y, wob, mat) => S(ribbon(p.pts, w, y, wob, p.from, p.to), mat, flat);
      // Silt shallows rather than a continuous white lane along each bank.
      const shallow = new THREE.Color(g.water).lerp(new THREE.Color(g.bank), .22).getHex();
      const current = new THREE.Color(g.water).lerp(new THREE.Color(g.waterD), .58).getHex();
      const glint = new THREE.Color(g.water).lerp(new THREE.Color(g.foam), .51).getHex();
      rb(p.w + 1.5, 0.035, 0.45, K.M(g.bank)); rb(p.w + 0.23, 0.06, 0.42, K.M(shallow));
      rb(p.w * .92, 0.085, 0.34, K.M(g.water)); rb(p.w * .57, 0.11, .52, K.M(current));
      for (let i = 0; i < p.pts.length - 1; i++){ const [x, z] = p.pts[i], [x1, z1] = p.pts[i + 1], a = Math.atan2(x1 - x, z1 - z);
        for (let k = 0; k < 2; k++){ const o = (R() - 0.5) * p.w * 1.6, t = R(), l = .45 + R() * 1.06, w = .045 + R() * .095;
          const splice = Math.sin(i * 2.8 + k * 4) * .26;
          S(new THREE.PlaneGeometry(w, l).rotateX(-PI / 2).rotateY(a + splice).translate(x + (x1 - x) * t + Math.cos(a) * o, 0.135, z + (z1 - z) * t - Math.sin(a) * o), K.M(glint), flat); }
        const s = R() < 0.5 ? 1 : -1, e = p.w + 0.9 + R() * 0.8, ex = x + Math.cos(a) * e * s, ez = z - Math.sin(a) * e * s; if (R() < 0.55) rubble(S, m.rock, R, ex, ez, 0.7, 3, 0, 1.1); else if (R() < 0.6) reeds(S, m.leaf, R, ex, ez, 7);
        if (R() < 0.3) rubble(S, m.rockD, R, x + (R() - 0.5) * 4, z + (R() - 0.5) * 3, 0.5, 2, 0.05, 1.3); }
    });
  },
  lake(p, L){
    if (p.own) return;   // (the drowned library's: it moves)
    const { m, K } = L, R = rng(p.s), g = L.pal; loose(L, p.x, p.z, S => {
      S(oval(p.a + 1.9, p.b + 1.9, 0.045, 0.02, 1), K.M(g.bank), flat); S(oval(p.a + 0.5, p.b + 0.5, 0.07, 0.02, 1), K.M(g.foam), flat); S(oval(p.a, p.b, 0.1, 0.02, 1), K.M(g.water), flat); S(oval(p.a * 0.8, p.b * 0.78, 0.125, 0.04, 2), K.M(g.waterD), flat);
      for (let i = 0; i < 46; i++){ const a = R() * 6.28, d = Math.sqrt(R()) * 0.92; S(new THREE.PlaneGeometry(1 + R() * 2.4, 0.1).rotateX(-PI / 2).translate(Math.cos(a) * p.a * d, 0.15, Math.sin(a) * p.b * d), K.M(g.foam), flat); }
      for (let i = 0; i < 26; i++){ const a = R() * 6.28; if (R() < 0.5) reeds(S, m.leaf, R, Math.cos(a) * (p.a + 0.6), Math.sin(a) * (p.b + 0.6), 9); else rubble(S, m.rock, R, Math.cos(a) * (p.a + 1), Math.sin(a) * (p.b + 1), 0.9, 4, 0, 1.4); }
      for (let i = 0; i < 16; i++){ const a = R() * 6.28, d = 0.7 + R() * 0.24, r = 0.3 + R() * 0.4; S(new THREE.CircleGeometry(r, 9, 0.3, 5.7).rotateX(-PI / 2).translate(Math.cos(a) * p.a * d, 0.16, Math.sin(a) * p.b * d), m.leaf, flat); }
    });
  },
  bridge(p, L){
    const { m } = L, R = rng(p.s); BRIDGE.forEach(([f, h], i) => { L.body(B(p.w * 2, 0.44, p.len * f, 0, h - 0.22, 0), i % 2 ? m.pale : m.stone, p.x, 0, p.z, thin); });
    const S = L.S; for (const s of [-1, 1]){ for (let i = 0; i < 15; i++){ const t = (i / 14 - 0.5) * (p.len - 1), h = BRIDGE.reduce((y, [f, q]) => Math.abs(t) < p.len * f / 2 ? q : y, 0); if (i === 10 && s > 0) continue; S(block(0.24, 0.5, 0.7, { r: 0.08 }).translate(s * (p.w - 0.12), h - 0.05, t), i % 3 ? m.stone : m.stoneD, thin); } for (const e of [-1, 1]){ S(block(0.45, 1.5, 0.45, { r: 0.1 }).translate(s * (p.w + 0.1), 0, e * (p.len / 2 - 0.3)), m.stoneD); S(new THREE.OctahedronGeometry(0.24).translate(s * (p.w + 0.1), 1.85, e * (p.len / 2 - 0.3)), m.kyber, flat); } }
    rubble(S, m.rock, R, 0, 0, 4, 9, 0, 1.4);
  },

  /* ---------------- what grows ---------------- */
  pine(p, L){
    const { m, K } = L, R = rng(p.s), t = low() ? 3 : 5, g = L.pal; L.body(C(0.014 * p.h, 0.03 * p.h, p.h * 0.88, 0, p.h * 0.42, 0, 7), m.bark, p.x, p.y || 0, p.z);
    L.S(cedar(p.r, p.h * 0.84, p.s % 9973, t).rotateY(R() * 6).translate(0, p.h * 0.2, 0), K.M([g.leaf, g.pine, g.pineD][R() * 3 | 0])); for (let i = 0; i < 4; i++){ const a = R() * 6.28; L.S(new THREE.ConeGeometry(0.16, 1, 4).rotateX(1.25).rotateY(a).translate(Math.sin(a) * 0.55, 0.1, Math.cos(a) * 0.55), m.bark, flat); }
  },
  broadleaf(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal, h = p.h; L.body(mergeGeometries([C(0.36, 0.6, h * 0.58, 0, h * 0.27, 0, 8), ...[0, 2.1, 4.2].map(a => C(0.1, 0.22, h * 0.36, 0, h * 0.18, 0, 6).rotateX(0.6).rotateY(a + R()).translate(0, h * 0.45, 0))]), m.bark, p.x, p.y || 0, p.z);
    const pick = [g.leaf, g.leafL, g.blossom][R() < 0.12 ? 2 : R() * 2 | 0]; for (let i = 0; i < 6; i++){ const a = i * 1.26 + R(), d = i ? p.r * 0.52 : 0, q = p.r * (i ? 0.5 + R() * 0.16 : 0.72); L.S(new THREE.IcosahedronGeometry(q, 1).scale(1, 0.78, 1).rotateY(R() * 3).translate(Math.cos(a) * d, h * (i ? 0.7 : 0.86) + R() * 0.7, Math.sin(a) * d), K.M(pick)); }
  },
  // an ELDER: roots like buttresses, a trunk that forks high up, and irregular interlocking boughs
  elder(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal, h = p.h, r = p.r, lobes = 9;
    L.body(mergeGeometries([pleated([[r * 2.3, -0.3, 0.55], [r * 1.35, h * 0.035, 0.4], [r, h * 0.1, 0.22], [r * 0.8, h * 0.4, 0.12], [r * 0.62, h * 0.66, 0.08], [r * 0.3, h * 0.86, 0]], lobes, lobes * 4).toNonIndexed(), ...elderArms(p).map(([a, y, l]) => { const q = new THREE.CylinderGeometry(r * 0.14, r * 0.34, l, 7).translate(0, l / 2, 0).rotateX(0.95).rotateY(a).translate(0, y, 0).toNonIndexed(); q.deleteAttribute('uv'); return q; })]), m.bark, p.x, p.y || 0, p.z);
    for (const [i, q] of elderCrown(p, low() ? 1 : 2).entries()) L.S(q, K.M(i % 3 ? i % 3 > 1 ? g.leaf : g.pine : g.leafL), i % 3 ? {} : thin);
    for (let i = 0; i < 7; i++){ const a = R() * 6.28; L.S(new THREE.CylinderGeometry(0.05, 0.05, 1, 4).scale(1, 5 + R() * 7, 1).translate(Math.sin(a) * r * 3.4, h * 0.56 - R() * 3, Math.cos(a) * r * 3.4), m.leaf, flat); }   // (what hangs from it)
    rubble(L.S, m.rockD, R, 0, 0, r * 3, 7, 0, 1.6);
  },
  hill(){},   // (zones/far.js layHills)
  /* the valley's CLIFF, a length of it: three great steps of rock leaning back, grass on each, and full-grown pines on the rim that
     look like moss from below */
  scarp(p, L){
    const { m, K } = L, [fx, fz] = p.face, al = p.hx > p.hz, half = al ? p.hx : p.hz, d0 = al ? p.hz : p.hx, R = rng(p.s), nu = 14, sg = al ? fz : -fx, c = al ? p.x : p.z, ry = Math.atan2(fx, fz);
    const near = u => fz > 0 ? Math.min(1, Math.max(0, (Math.abs(u - FALLS.x) - 9) / 16)) : 1;   // (sheer where the river comes over)
    const w = (u, q) => Math.sin(u * 0.19 + q) * 0.5 + Math.sin(u * 0.53 + q * 2.3) * 0.32 + Math.sin(u * 1.3 + q * 4.1) * 0.18, rows = [[0, 1.4, 0], [0.1, 0.9, 0], [0.2, 0.5, 0], [0.31, 0.2, 0], [0.34, -4.5, 1], [0.45, -5.2, 0], [0.57, -5.8, 0], [0.65, -6.2, 0], [0.68, -12, 1], [0.8, -12.8, 0], [0.92, -13.4, 0], [1, -14, 0], [1.005, -19, 1], [0.97, -44, 1]];
    const P = [], rock = [], darkRock = [], turf = [], side = fx * 2 + fz;
    rows.forEach(([v, out], j) => { for (let i = 0; i <= nu; i++){ const lx = -half + i / nu * half * 2, u = c + lx * sg, H = cliffTop(fx, fz, u), k = near(u), crack = Math.pow(Math.abs(Math.sin(u * 0.33 + side * 2 + j * 0.07)), 0.4), jag = (w(u, side + (j >> 1) * 1.3) * 1.5 + (crack - 1) * 2.6) * (j < 12 ? 1 : 0.4), vv = v + (v > 0.3 && v < 0.7 ? w(u, 5 + side) * 0.05 : 0); P.push(lx, vv * H - (j ? 0 : 0.6), d0 + Math.max(j < 4 ? 0.05 : -60, (out > 0 ? out : out * (0.25 + 0.75 * k)) + jag * (j < 4 ? 0.8 : 1))); } });
    const n = nu + 1; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nu; i++){ const a = j * n + i; (rows[j + 1][2] ? turf : (j === 4 || j === 8) ? darkRock : rock).push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    const cut = I => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return g.rotateY(ry); }, at = (lx, v, out, g) => { const H = cliffTop(fx, fz, c + lx * sg); return g.translate(lx, v * H, d0 + out).rotateY(ry); };
    L.body(cut(rock), m.rock, p.x, 0, p.z); L.S(cut(darkRock), m.rockD, flat); L.S(cut(turf), K.M(L.pal.grass), flat);
    for (let i = 0; i < 5; i++){ const t = -half + (i + R()) * half / 2.5, s = 1 + R() * 1.8; L.S(at(t, 0, 1.6, new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 0.9).rotateY(R() * 3).translate(0, s * 0.3, 0)), m.rockD, thin); }
    const pine = (lx, v, out, h) => L.S(at(lx, v, out, farPine(h * 0.21, h, R() * 6)), K.M([L.pal.pine, L.pal.pineD, L.pal.leaf][R() * 3 | 0]), flat);
    for (let i = 0; i < 6; i++) pine(-half + (i + R()) * half / 3, 0.985, -19 - R() * 16, 9 + R() * 8);
    for (const [v, out] of [[0.335, -2.8], [0.675, -9.4]]) for (let i = 0; i < 2; i++){ const lx = (R() - 0.5) * half * 1.8; if (R() < 0.6 && near(c + lx * sg) >= 1) pine(lx, v, out, 5 + R() * 5); }
  },
  flowers(p, L){
    if (low()) return; const { K } = L, R = rng(p.s), g = L.pal, c = [g.flower1, g.flower2, g.flower3]; loose(L, p.x, p.z, S => { for (let i = 0; i < p.n; i++){ const a = R() * 6.28, d = p.r * Math.sqrt(R()), h = 0.26 + R() * 0.3, x = Math.cos(a) * d, z = Math.sin(a) * d; S(new THREE.ConeGeometry(0.03, h, 3).translate(x, h / 2 + landY(p.x + x, p.z + z), z), L.m.leaf, flat); S(new THREE.OctahedronGeometry(0.09 + R() * 0.05).scale(1, 0.6, 1).translate(x, h + landY(p.x + x, p.z + z), z), K.M(c[(d * 0.7 + R()) % 3 | 0]), flat); } });
  },
  knoll(p, L){
    const { m, K } = L, R = rng(p.s); if (p.rock){ L.body(hill(p.a, p.h, p.b, p.s % 977), m.rock, p.x, 0, p.z); for (let i = 0; i < 6; i++){ const a = i * 1.05 + R(), s = 0.6 + R(); L.S(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.8, 1).rotateY(R() * 3).translate(Math.cos(a) * p.a * 0.95, 0.2, Math.sin(a) * p.b * 0.95), m.rockD, thin); } return; }
    L.body(new THREE.SphereGeometry(1, 28, 9, 0, PI * 2, 0, PI / 2).scale(p.a, p.h, p.b), K.M(L.pal.grass), p.x, 0, p.z, flat); if (R() < 0.7){ const a = R() * 6.28; rubble(L.S, m.rock, R, Math.cos(a) * p.a * 0.9, Math.sin(a) * p.b * 0.9, 1.2, 5, 0.2, 1.8); }
  },

  /* ---------------- rock ---------------- */
  crag(p, L){
    const { m, K } = L, R = rng(p.s); L.body(butte(p.r * 0.98, p.h, p.s % 991, { slim: 0.35, seg: 16, flat: 1, skirt: 0.12 }), m.rock, p.x, p.y || 0, p.z); rubble(L.S, m.rockD, R, 0, 0, p.r * 1.4, 4, 0, 1.4); if (p.h > 2) L.S(new THREE.IcosahedronGeometry(p.r * 0.62, 1).scale(1, 0.16, 1).translate(0, p.h, 0), K.M(L.pal.grass), flat);
  },
  den(p, L0){
    const L = larger(L0, p, DEN_K);
    const { m } = L, R = rng(p.s); for (const [dx, dz, r, h] of DEN) L.body(butte(r * 1.02, h, (p.s + dx * 7 | 0) % 991, { slim: 0.5, seg: 22, flat: 1, skirt: 0.25 }), m.rock, p.x + dx, 0, p.z + dz);
    L.body(butte(8.5, 12, 77, { slim: 0.3, seg: 24, flat: 0.6, skirt: 0.1 }), m.rockD, p.x, 0, p.z - 6.6); L.body(mergeGeometries([[-3.4, 7, 2.6, 0.2], [0.4, 7.6, 3.1, -0.15], [4, 6.9, 2.5, 0.3]].map(([x, y, r, q]) => new THREE.DodecahedronGeometry(r, 0).scale(1.25, 0.72, 1).rotateY(q * 4).rotateZ(q).translate(x, y, 0.6))), m.rock, p.x, 0, p.z); L.S(archPanel(10.4, 7, 12).translate(0, 0, 0.2), m.dark, flat); for (let i = 0; i < 7; i++) L.S(new THREE.ConeGeometry(0.22 + R() * 0.2, 1 + R() * 1.3, 5).rotateX(PI).translate(-3.6 + i * 1.2, 5, 1.6 + R() * 0.8), m.rockD, thin);
    for (let i = 0; i < 9; i++){ const x = (R() - 0.5) * 9, z = 3 + R() * 5, a = R() * 3; L.S(C(0.06, 0.08, 0.8 + R(), 0, 0, 0, 5).rotateZ(PI / 2).rotateY(a).translate(x, 0.08, z), m.pale, flat); }   // old bones
    rubble(L.S, m.rockD, R, 0, 3, 7, 12, 0, 1.6);
  },
  // THE SEEING STONE as Tython has it: a low dome of worn rock, and a ring of tall stones curving in over it like fingers
  seeing(p0, L0){
    const k0 = 2, L = larger(L0, p0, k0), p = { ...p0, r: p0.r / k0, base: p0.base / k0 }, { m, K } = L, R = rng(p.s); L.body(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2).scale(p.r * 1.05, 1, p.r * 1.05).translate(0, p.base - 0.08, 0), m.statue, p.x, 0, p.z);
    const S = L.S; S(new THREE.RingGeometry(p.r * 1.3, p.r * 1.42, 40).rotateX(-PI / 2).translate(0, p.base - 0.05, 0), K.M(L.pal.kyberD), flat); for (let i = 0; i < 8; i++) S(gem(0.13).rotateX(-0.75).translate(0, p.base + 0.62, p.r * 0.78).rotateY(i / 8 * PI * 2), K.M(L.pal.kyberD), flat);
    for (const [x, z, y, h] of HENGE.map(([x, z, y, h]) => [x / k0, z / k0, y, h / k0])){
      const a = Math.atan2(-x, -z), P = [], I = [], n = 7, N = 5;
      for (let k = 0; k <= N; k++){ const t = k / N, r = 0.95 - t * 0.62; for (let i = 0; i < n; i++){ const q = i / n * PI * 2; P.push(Math.cos(q) * r * 1.15 * (0.94 + R() * 0.12), t * h, t * t * 1.9 + Math.sin(q) * r * 0.62); } }
      for (let j = 0; j < N; j++) for (let i = 0; i < n; i++){ const c = j * n + i, d = j * n + (i + 1) % n; I.push(c, c + n, d, d, c + n, d + n); }
      for (let i = 1; i < n - 1; i++) I.push(N * n, N * n + i + 1, N * n + i);
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
      L.body(g.rotateY(a), m.stoneD, p.x + x, y - 0.4, p.z + z);
      for (let i = 0; i < 4; i++){ const yy = 1.6 + i * 0.75, t = yy / h; L.S(gem(0.2 - i * 0.02).rotateX(-t * 0.5).translate(0, yy, t * t * 1.9 + (0.95 - t * 0.62) * 0.62 + 0.03).rotateY(a), K.M(L.pal.kyberD), flat); }
      rubble(L.S, m.rock, R, 0, 0, 1.6, 3, 0.1, 1.2);
    }
  },
  /* THE FALLS: one pale sheet, strands of white of every length on it, broken twice by a shelf of rock where it throws up spray */
  waterfall(p, L){
    const { m, K } = L, R = rng(p.s), g = L.pal, run = y => { const t = 1 - y / p.h; return t * t * 2.2 + (t > 0.36 ? 1.1 : 0) + (t > 0.7 ? 1.3 : 0) - (t < 0.04 ? 2.2 : 0); };   // (how far out from the rock it falls at a height)
    const strand = (x, w, y0, y1, out, mt) => { const n = Math.max(3, Math.round((y1 - y0) / 3)), P = [], I = []; for (let i = 0; i <= n; i++){ const t = i / n, y = y0 + (y1 - y0) * t, q = w * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2))) * (0.8 + R() * 0.4), c = x * (0.86 + 0.2 * (1 - y / p.h)) + Math.sin(y * 0.5 + x * 3) * 0.12; P.push(c - q, y, run(y) + out, c + q, y, run(y) + out); if (i < n){ const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); L.S(q, K.M(mt, THREE.DoubleSide), flat); };
    loose(L, p.x, p.z, () => {}); for (let i = 0; i < 7; i++) strand((i - 3) * p.w * 0.3, p.w * 0.24, 0, p.h, 0.4, g.fall);
    for (let i = 0; i < 46; i++){ const y = R() * p.h * 0.8; strand((R() * 2 - 1) * p.w * 1.02, 0.12 + R() * R() * 1.1, y, Math.min(p.h, y + p.h * (0.12 + R() * 0.5)), 0.7 + R() * 0.3, g.foam); }
    for (let i = 0; i < 9; i++){ const y = R() * p.h * 0.6; strand((R() * 2 - 1) * p.w * 0.9, 0.1 + R() * 0.16, y, y + p.h * (0.1 + R() * 0.25), 1.05, g.water); }
    const spray = (n, y, out, s0) => { for (let i = 0; i < n; i++) L.S(new THREE.IcosahedronGeometry(s0 * (0.6 + R() * 1.2), 1).scale(1.4, 0.7, 1).translate((R() * 2 - 1) * p.w * 1.1, y + R() * s0, run(Math.min(p.h, y)) + out + R() * s0), K.M(g.foam), flat); };
    spray(44, 0.2, 0.6, 1.5); spray(12, p.h * 0.3, -0.5, 0.6); spray(14, p.h * 0.64, -0.5, 0.55);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.S(butte(2.4 + R() * 2, p.h * (0.2 + R() * 0.45), i * 31 + 5 + s, { slim: 0.7, seg: 12, flat: 1, skirt: 0.2 }).translate(s * (p.w + 3 + i * 1.9), 0, 0.6 + (3 - i) * 0.5), m.rock, thin);
    rubble(L.S, m.rockD, R, 0, 6, 12, 26, 0, 4);
  },
  namestone(p, L){
    const { m } = L, w = 0.4, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, p.h - w); s.absarc(0, p.h - w, w, 0, PI, false); s.closePath(); L.body(new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.11).rotateY(-PI / 2), p.s & 1 ? m.stone : m.pale, p.x, p.y || 0, p.z);
    const S = L.S, T = g => g.translate(0, 0, 0.125).rotateY(-PI / 2); if (!p.blank){ S(T(new THREE.RingGeometry(0.12, 0.17, 12).translate(0, p.h - w, 0)), m.goldD, flat); for (let i = 0; i < 3; i++) S(T(new THREE.PlaneGeometry(0.5 - i * 0.1, 0.045).translate(0, p.h - 0.72 - i * 0.12, 0)), m.dark, flat); } S(B(0.5, 0.16, 1.05, 0, 0.08, 0), m.stoneD, flat);
  },
  hearth(p, L){
    const { m } = L, R = rng(p.s); L.body(C(p.r, p.r * 1.03, 0.5, 0, 0.25, 0, 20), m.stoneD, p.x, 0, p.z); const S = L.S, r = p.r * 0.55; S(turned([[r * 1.1, 0.5], [r, 0.9], [r * 1.08, 1.2], [r * 0.8, 1.2], [r * 0.7, 0.8], [0, 0.78]], 14), m.stone); S(C(r * 1.02, r * 1.02, 0.14, 0, 0.98, 0, 14), m.goldD, flat); rubble(S, m.dark, R, 0, 0, r * 0.6, 10, 0.8, 0.8); S(agave(0.5, 3, 9).translate(p.r * 0.8, 0.5, 0.4), m.leaf, flat);
  },
  plantring(p, L){
    const { m, K } = L, R = rng(p.s); loose(L, p.x, p.z, S => { S(new THREE.CircleGeometry(p.r, 18).rotateX(-PI / 2).translate(0, 0.03, 0), K.M(L.pal.soil), flat); const n = 11; for (let i = 0; i < n; i++){ const a = i / n * PI * 2; S(new THREE.DodecahedronGeometry(0.2 + R() * 0.08, 0).scale(1.2, 0.75, 0.9).rotateY(-a + PI / 2).translate(Math.cos(a) * p.r, 0.08, Math.sin(a) * p.r), i % 3 ? m.stone : m.pale, {}); } });
  },
};

/* A THO YOR: one of the nine great ships that brought the first Force users to Tython and never left. A stepped double
   pyramid of dark stone, a sigil lit on each face, hanging in the air. ~46 m across; its waist at the group's own zero
   (game/valley.js hangs it and turns it) */
export function thoYor(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), m = { a: K.M(pal.shipStone), b: K.M(pal.shipStoneD), gold: K.M(pal.goldD), lit: K.G(pal.shipLight) };
  const pyr = (top, foot, h, y) => new THREE.CylinderGeometry(top, foot, h, 4, 1).rotateY(PI / 4).translate(0, y + h / 2, 0);
  for (const [foot, top, h, y] of [[33, 24, 9, 1.4], [22.6, 14, 9, 10.8], [12.6, 5, 8.4, 20.2], [3.8, 0.1, 6, 29]]) S(pyr(top, foot, h, y), m.a, thin);
  for (const [foot, top, h, y] of [[19, 31, 13, -14.4], [6, 17.6, 13, -27.8], [0.1, 4.6, 9, -37.2]]) S(pyr(top, foot, h, y), m.b, thin);
  S(pyr(34, 34, 2.8, -1.4), m.b, thin); for (const [r, y] of [[34.3, -0.2], [23.4, 10.4], [13.2, 19.8], [4.2, 28.6], [18.4, -14.6], [5.2, -28]]) S(pyr(r, r, 0.45, y), y > 0 ? m.gold : m.lit, flat);
  const tilt = Math.atan2(9 * Math.SQRT1_2, 9);   // (how far a face leans back from upright)
  for (let i = 0; i < 4; i++){
    const T = (q, y, out) => S(q.rotateX(-tilt).translate(0, y, out).rotateY(i * PI / 2), m.lit, flat), o1 = (33 + 24) / 2 * Math.SQRT1_2 + 0.35, o2 = (22.6 + 14) / 2 * Math.SQRT1_2 + 0.35;
    T(new THREE.RingGeometry(3, 3.5, 32), 6, o1); T(new THREE.RingGeometry(1.4, 1.75, 24), 6, o1); T(new THREE.PlaneGeometry(0.4, 7), 15.3, o2);
    for (const s of [-1, 1]){ T(new THREE.PlaneGeometry(7, 0.34).translate(s * 8.4, 0, 0), 6, o1); T(new THREE.PlaneGeometry(0.34, 3).translate(s * 11.8, 1.2, 0), 6, o1); T(new THREE.PlaneGeometry(0.3, 4.4).translate(s * 3, -0.8, 0), 15.3, o2); }
  }
  S.done(0, 0, 0); return live(g, 'tho-yor');
}
/* the tower of rock it hangs over, temples built into its top: as far off as the peaks, so the valley's fog leaves it alone */
export function towerRock(pal, r, h){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), m = { rock: K.M(pal.towerRock), stone: K.M(pal.stoneD), gold: K.M(pal.goldD), lamp: K.G(pal.lamp) };
  S(butte(r, h, 41, { slim: 0.55, seg: 30, flat: 1, skirt: 0.4 }), m.rock); for (const [a, q, k] of [[0.6, 1.5, 0.55], [2.4, 1.7, 0.4], [4.4, 1.35, 0.7]]) S(butte(r * 0.6, h * k, a * 90 | 0, { slim: 0.6, seg: 18, flat: 1, skirt: 0.3 }).translate(Math.cos(a) * r * q, 0, Math.sin(a) * r * q), m.rock);
  for (const [q, y, t] of [[r * 0.72, h - 2, 5], [r * 0.52, h + 3, 4], [r * 0.3, h + 7, 4]]){ S(C(q * 0.92, q, t, 0, y + t / 2, 0, 9), m.stone); S(C(q * 0.96, q * 0.96, 0.6, 0, y + t, 0, 9), m.gold, flat); for (let i = 0; i < 9; i++) S(new THREE.PlaneGeometry(0.9, t * 0.5).translate(0, y + t * 0.5, q * 0.93).rotateY((i + 0.5) / 9 * PI * 2), m.lamp, flat); }
  S.done(0, 0, 0); return live(g, 'tower-rock');
}
function live(g, name){
  const far = {};
  // (far past the zone's fog: they take the mountains' haze instead)
  g.traverse(o => { if (o.material) o.material = farHaze(o.material.isMeshBasicMaterial ? o.material : far[o.material.uuid] ||= toonUnique(o.material.color.getHex())); o.castShadow = o.receiveShadow = false; o.userData.noBake = o.userData.noLens = o.userData.passThrough = true; }); g.name = name;
  return g;
}
/* A TREE OF THE YOUNG GROVE, `k` how grown it is (1: head height and a half): everyone's is a little different (`seed`), a named
   stone at its foot; `ribbon` ties one round it, `iron` makes it the clan's ironwood. Its foot at the group's own zero (game/valley.js) */
export function groveTree(pal, seed, k, { ribbon, iron } = {}){
  const g = new THREE.Group(), top = new THREE.Group(), K = remodelKit(top, pal), R = rng(seed * 131 + 7), S = K.sheaf(), h = 2.2 * k, bark = K.M(iron ? pal.shipStoneD : pal.bark);
  const [a, b] = iron ? [pal.pine, pal.pineD] : [[pal.leafL, pal.leaf], [pal.blossom, pal.blossomL ?? pal.blossom], [pal.amber, pal.leafL]][seed % 3];
  S(C(0.07 * k, 0.15 * k, h, 0, h / 2, 0, 7), bark, thin); for (let i = 0; i < 4; i++) S(C(0.03 * k, 0.06 * k, 0.9 * k, 0, 0.45 * k, 0, 5).rotateX(0.8).rotateY(i * 1.6 + R()).translate(0, h * 0.62, 0), bark, flat);
  // one crown of clumps that sit in each other, the lit ones on top
  for (let i = 0; i < 9; i++){ const t = i / 9, q = i * 2.4 + R(), r = 0.72 * (1 - t * 0.55) * k; S(new THREE.IcosahedronGeometry((0.62 - t * 0.12 + R() * 0.1) * k, 1).scale(1.12, 0.78, 1.12).rotateY(R() * 3).translate(Math.sin(q) * r, h + (0.02 + t * 0.95) * k, Math.cos(q) * r), K.M(i < 3 ? b : a), i < 6 ? thin : flat); }
  if (ribbon){ S(C(0.13 * k, 0.14 * k, 0.12, 0, h * 0.36, 0, 8), K.M(pal.red), flat); for (const s of [-1, 1]) S(new THREE.PlaneGeometry(0.1, 0.5).rotateZ(s * 0.3).translate(s * 0.1, h * 0.36 - 0.26, 0.15 * k), K.M(pal.red, THREE.DoubleSide), flat); }
  S.done(0, 0, 0);
  const F = new THREE.Group(), Q = remodelKit(F, pal), T = Q.sheaf(); T(block(0.32, 0.34, 0.16, { r: 0.05 }).rotateX(-0.25).translate(0, 0, 0.82), Q.M(pal.stoneD), thin); T(new THREE.PlaneGeometry(0.42, 0.05).rotateX(-0.25).translate(0, 0.22, 0.95), Q.M(pal.goldD), flat); T.done(0, 0, 0);
  g.add(top, F); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); g.userData.top = top; return g;
}
// what the ridgebacks left in the soft ground: a run of prints heading `a`, `hand` the last ones, too long for a paw
export function prints(pal, a, hand){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), m = K.M(pal.print);
  for (let i = 0; i < 7; i++){ const x = (i % 2 ? 0.32 : -0.32), z = -2.4 + i * 0.8, w = hand ? 0.34 : 0.17; S(new THREE.CircleGeometry(w, 9).rotateX(-PI / 2).scale(0.8, 1, hand ? 1.5 : 1).translate(x, 0.05, z), m, flat); for (let k = 0; k < 4; k++){ const q = (k - 1.5) * 0.42; S(new THREE.CircleGeometry(w * 0.34, 6).rotateX(-PI / 2).scale(0.7, 1, hand ? 2.6 : 1.1).translate(x + Math.sin(q) * w * 1.7, 0.055, z + Math.cos(q) * w * (hand ? 2.4 : 1.6)), m, flat); } }
  S.done(0, 0, 0); g.rotation.y = a; g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return g;
}
// the old blade: a broken hilt and a hand of dark steel, its point at the group's own zero
export function oldBlade(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(); S(B(0.12, 1.1, 0.035, 0, 0.55, 0), K.M(pal.metal), thin); S(B(0.46, 0.09, 0.12, 0, 1.12, 0), K.M(pal.goldD), thin); S(C(0.045, 0.05, 0.42, 0, 1.36, 0, 7), K.M(pal.woodD), thin); S(new THREE.OctahedronGeometry(0.08).translate(0, 1.6, 0), K.M(pal.goldD), flat);
  S.done(0, 0, 0); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return g;
}
// where a beast lies that you put down: stones heaped, its blade set in them
export function cairn(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), R = rng(5); for (let i = 0; i < 26; i++){ const t = i / 26, a = i * 2.4, r = 1.5 * (1 - t); S(new THREE.DodecahedronGeometry(0.42 - t * 0.12, 0).scale(1.2, 0.75, 1).rotateY(R() * 3).translate(Math.cos(a) * r, 0.15 + t * 1.1, Math.sin(a) * r), K.M(i % 3 ? pal.rock : pal.rockD), thin); }
  S.done(0, 0, 0); const b = oldBlade(pal); b.position.set(0, 2.5, 0); b.rotation.x = PI - 0.16; g.add(b); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return g;
}
/* A FORCE STORM's cloud, standing over one place: Tython's weather breaks where the balance does */
export function stormCloud(pal){
  const g = new THREE.Group(), R = rng(9), parts = [], lo = new THREE.Color(pal.stormD), mid = new THREE.Color(pal.storm), hi = new THREE.Color(pal.stormL), c = new THREE.Color();
  // One weather bank with a ragged underside, not a string of shiny balls.
  // Preserve the footprint and weather cues over the ridge, at half the triangles.
  const puffs = 32;
  for (let i = 0; i < puffs; i++){
    const t = i / puffs, a = i * 2.399 + R(), r = 43 * Math.sqrt(t), s = (12 + R() * 6) * (1.12 - t * 0.74);
    const x = Math.cos(a) * r * 1.13, z = Math.sin(a) * r * 0.8, y = (1 - t) ** 1.7 * (5 + R() * 13) + R() * 4;
    const P = new THREE.IcosahedronGeometry(s, 2), at = P.attributes.position, col = new Float32Array(at.count * 3);
    for (let k = 0; k < at.count; k++){
      const px = at.getX(k), py = at.getY(k), pz = at.getZ(k);
      const grain = Math.sin(px * 0.46 + py * 0.31 + i) * Math.sin(pz * 0.54 - py * 0.26);
      const q = 1 + grain * .075, h = y + py * q * (py > 0 ? .62 : .36);
      const v = Math.min(1, Math.max(0, (h + 5) / 27));
      c.copy(lo).lerp(mid, Math.min(1, v * 1.75)).lerp(hi, Math.max(0, (v - 0.38) * 1.48));
      c.multiplyScalar(.97 + grain * .077); c.toArray(col, k * 3);
      at.setXYZ(k, x + px * 1.15 * q, h, z + pz * q * .92);
    }
    P.setAttribute('color', new THREE.BufferAttribute(col, 3)); P.deleteAttribute('uv'); parts.push(P);
  }
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = 'force-storm'; g.add(m);
  // the rain under it, a grey-violet veil down to the ridge
  const v = new THREE.CylinderGeometry(26, 34, 50, 28, 1, true).translate(0, -25, 0), n = v.attributes.position, vc = new Float32Array(n.count * 4);
  for (let k = 0; k < n.count; k++){ mid.toArray(vc, k * 4); vc[k * 4 + 3] = n.getY(k) > -1 ? 0.31 : 0; }
  v.setAttribute('color', new THREE.BufferAttribute(vc, 4)); g.add(new THREE.Mesh(v, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; o.castShadow = false; }); return g;
}
// ASHLA AND BOGAN, the two moons the first Jedi took for the light and the dark: pale in the day sky, one lit, one nearly not
export function moons(){
  const g = new THREE.Group();
  for (const [r, x, y, z, lit, dark, o] of [[42, 135, 250, -480, 0xfffaf0, 0xb8c4d0, 1], [22, 258, 262, -450, 0x8c84a4, 0x6c7488, 0.85]]){
    const s = new THREE.SphereGeometry(r, 32, 20), n = s.attributes.normal, c = new Float32Array(n.count * 4), A = new THREE.Color(lit), D = new THREE.Color(dark), q = new THREE.Color(), R = rng(r);
    const sea = Array.from({ length: 7 }, () => new THREE.Vector3(R() - 0.5, R() - 0.5, R() * 0.8 + 0.2).normalize());
    for (let i = 0; i < n.count; i++){ const v = new THREE.Vector3().fromBufferAttribute(n, i), l = Math.min(1, Math.max(0, v.x * -0.75 + v.y * 0.45 + v.z * 0.2 + 0.35)); let k = l; for (const m of sea) if (v.dot(m) > 0.93) k *= 0.72; q.copy(D).lerp(A, k).toArray(c, i * 4); c[i * 4 + 3] = o * (0.12 + 0.88 * l); }
    s.setAttribute('color', new THREE.BufferAttribute(c, 4)); const m = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false })); m.position.set(x, y, z); g.add(m);
  }
  g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; o.castShadow = false; }); return g;
}
/* the ground a Force storm has stood over: burnt patches, soft at the edge. `k` 1 → 0 as the grass comes back (its material's opacity) */
export function burnt(pal, spots){
  const c = new THREE.Color(pal.burnt), parts = spots.map(([x, z, r], i) => { const R = rng(i * 7 + 3), p = new THREE.RingGeometry(0.01, r, 26, 4).rotateX(-PI / 2), at = p.attributes.position, col = new Float32Array(at.count * 4), wob = Array.from({ length: 27 }, () => 0.74 + R() * 0.4);
    wob[26] = wob[0]; for (let k = 0; k < at.count; k++){ const w = wob[k % 27], q = Math.floor(k / 27); at.setX(k, at.getX(k) * w); at.setZ(k, at.getZ(k) * w); c.toArray(col, k * 4); col[k * 4 + 3] = [0.92, 0.9, 0.8, 0.45, 0][q]; }
    p.setAttribute('color', new THREE.BufferAttribute(col, 4)); return p.translate(x, 0.035 + i * 0.004, z); });
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; m.userData.noBake = m.userData.passThrough = true; return m;
}
