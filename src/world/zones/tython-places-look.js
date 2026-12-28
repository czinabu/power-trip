// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW THE VALLEY'S LAST THREE PLACES LOOK (game/valley-names.js, valley-library.js, valley-seeing.js move them; data/tython-places.js has
   their numbers). Pictures only, in the zone's own palette, hung on the valley's group and never baked:
     · lakeWater      the lake: flat until it is lifted, then a wall of standing water round a dry floor, with a way in from the shore
     · libraryFloor   what was under it: the star map in the floor, the slab, the narrow place, the lamp stand
     · roofLamp       the light on the temple's tower
     · nameStone, nameLights      your own stones, and the lights over all of them
     · seeingLight, spirit        the light that comes up out of the seeing stone, and whoever stands in it */
import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { block, gem, rubble } from './zone-look.js';
import { turned, rng } from '../shapes.js';
import { LAKE } from '../../data/zone-tython.js';
import { LIBRARY } from '../../data/tython-places.js';

const PI = Math.PI, flat = { flat: true }, thin = { thin: true };
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const done = (o) => { o.traverse(q => { q.userData.noBake = q.userData.passThrough = q.userData.noLens = true; }); return o; };
const disc = (r, y, n = 48) => new THREE.CircleGeometry(r, n).rotateX(-PI / 2).translate(0, y, 0), hoop = (r0, r1, y, n = 64) => new THREE.RingGeometry(r0, r1, n).rotateX(-PI / 2).translate(0, y, 0);
const oval = (a, b, y) => { const s = new THREE.Shape(); for (let i = 0; i < 64; i++){ const t = i / 64 * PI * 2, k = edge(t); s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * a * k, Math.sin(t) * b * k); } return new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(0, y, 0); };
const edge = (t) => 1 + 0.02 * (Math.sin(t * 3 + 1) * 0.6 + Math.sin(t * 7 + 2) * 0.4);

let haloTex = null;
export function halo(color, size, o = {}){
  if (!haloTex){ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.72)'); g.addColorStop(0.45, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); haloTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, depthWrite: false, fog: false, opacity: o.opacity ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.scale.setScalar(size); return s;
}

/* ---------------- THE LAKE ---------------- */
const N = 112, SIDE = 6, TOP = 3, M = SIDE * 2 + TOP;   // steps round it · up a wall, over the top
export function lakeWater(pal){
  const g = new THREE.Group(), still = new THREE.Group(), K = remodelKit(g, pal), Q = remodelKit(still, pal), R = rng(77), S = K.sheaf(), T = Q.sheaf(), { a, b } = LAKE;
  S(oval(a + 1.9, b + 1.9, 0.045), K.M(pal.bank), flat); S(oval(a + 0.5, b + 0.5, 0.07), K.M(pal.foam), flat);
  for (let i = 0; i < 30; i++){ const t = R() * 6.28; if (Math.abs(Math.cos(t) * a) < 7 && Math.sin(t) > 0) continue; if (R() < 0.5) for (let k = 0; k < 9; k++){ const h = 0.7 + R() * 0.8; S(new THREE.ConeGeometry(0.05, h, 3).rotateX((R() - 0.5) * 0.4).translate(Math.cos(t) * (a + 0.6) + (R() - 0.5) * 1.2, h / 2, Math.sin(t) * (b + 0.6) + (R() - 0.5) * 1.2), K.M(pal.leaf), flat); } else rubble(S, K.M(pal.rock), R, Math.cos(t) * (a + 1), Math.sin(t) * (b + 1), 0.9, 4, 0, 1.4); }
  S.done(0, 0, 0);
  T(oval(a, b, 0.1), Q.M(pal.water), flat); T(oval(a * 0.8, b * 0.78, 0.125), Q.M(pal.waterD), flat);
  for (let i = 0; i < 46; i++){ const t = R() * 6.28, d = Math.sqrt(R()) * 0.92; T(new THREE.PlaneGeometry(1 + R() * 2.4, 0.1).rotateX(-PI / 2).translate(Math.cos(t) * a * d, 0.15, Math.sin(t) * b * d), Q.M(pal.foam), flat); }
  for (let i = 0; i < 16; i++){ const t = R() * 6.28, d = 0.7 + R() * 0.24; T(new THREE.CircleGeometry(0.3 + R() * 0.4, 9, 0.3, 5.7).rotateX(-PI / 2).translate(Math.cos(t) * a * d, 0.16, Math.sin(t) * b * d), Q.M(pal.leaf), flat); }
  T.done(0, 0, 0); g.add(still);

  // the wall: a ring of standing water with one gap in it. Its points are laid again while it rises; after that the shader moves it
  const n = N + 1, P = new Float32Array(n * M * 3), C = new Float32Array(n * M * 4), I = [], deep = new THREE.Color(pal.waterD).multiplyScalar(0.62), mid = new THREE.Color(pal.water), pale = new THREE.Color(pal.foam), q = new THREE.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++){ const p = i * M + j; I.push(p, p + M, p + 1, p + 1, p + M, p + M + 1); }
  for (const i of [0, N]) for (let j = 0; j < M / 2 - 1; j++){ const u = i * M + j, v = i * M + M - 1 - j; I.push(u, u + 1, v, v, u + 1, v - 1); }   // (the two ends, either side of the way in)
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++){ const v = j < SIDE ? j / (SIDE - 1) : j < SIDE + TOP ? 1 : (M - 1 - j) / (SIDE - 1); q.copy(deep).lerp(mid, Math.min(1, v * 1.3)); if (v >= 1) q.lerp(pale, 0.55); q.toArray(C, (i * M + j) * 4); C[(i * M + j) * 4 + 3] = v >= 1 ? 0.94 : 0.86 - v * 0.14; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 4)); geo.setIndex(I);
  const time = { value: 0 }, clear = { value: 1 }, mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = time; sh.uniforms.uClear = clear;
    sh.vertexShader = 'uniform float uWT;\nvarying vec3 vWat;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float up = clamp(position.y / 9.0, 0.0, 1.0);
  transformed.xz += normalize(position.xz + 0.001) * up * (sin(uWT * 0.9 + position.x * 0.35 + position.y * 0.5) * 0.22 + sin(uWT * 1.7 + position.z * 0.6) * 0.1);
  transformed.y += up * (sin(uWT * 1.1 + position.x * 0.5 + position.z * 0.4) * 0.22);
  vWat = position;`);
    sh.fragmentShader = `uniform float uWT, uClear;\nvarying vec3 vWat;
float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float round_ = atan(vWat.z / 0.66, vWat.x) * 34.0;
  float run = wn(vec2(round_ * 1.1, vWat.y * 0.22 - uWT * 0.35)) * 0.65 + wn(vec2(round_ * 2.7, vWat.y * 0.5 - uWT * 0.7)) * 0.35;
  float lace = wn(vec2(round_ * 0.8 + uWT * 0.15, vWat.y * 0.7 - uWT * 0.5)) * wn(vec2(round_ * 2.3, vWat.y * 1.9 - uWT * 0.9));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72, smoothstep(0.42, 0.3, run));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.95, 0.95), max(smoothstep(0.66, 0.72, run) * 0.55, smoothstep(0.5, 0.56, lace) * 0.4));
  diffuseColor.a *= uClear;`);
  };
  const wall = new THREE.Mesh(geo, mat); wall.frustumCulled = false; wall.visible = false; wall.renderOrder = 2; g.add(wall);
  function lay(k){
    const L = LIBRARY, open = smooth(k * 1.5), h = 0.12 + L.high * smooth(k), way = L.wide * smooth((k - 0.45) * 2.2), ai = L.dry[0] * open, bi = L.dry[1] * open;
    const t0 = (r) => PI / 2 + Math.asin(Math.min(0.98, way / Math.max(way + 0.001, r))), A = t0(a), B = t0(ai);
    for (let i = 0; i < n; i++){
      const u = i / N, to = A + (PI * 2 - (A - PI / 2) * 2) * u, ti = B + (PI * 2 - (B - PI / 2) * 2) * u, e = edge(to), top = h * (1 + 0.1 * Math.sin(u * 40) + 0.07 * Math.sin(u * 91 + 1));
      const xo = Math.cos(to) * a * e, zo = Math.sin(to) * b * e, xi = Math.cos(ti) * ai, zi = Math.sin(ti) * bi, dx = xi - xo, dz = zi - zo, l = Math.hypot(dx, dz) || 1, cx = dx / l, cz = dz / l;
      for (let j = 0; j < M; j++){
        const outer = j < SIDE, inner = j >= SIDE + TOP, v = outer ? j / (SIDE - 1) : inner ? (M - 1 - j) / (SIDE - 1) : 1, m = (j - SIDE + 1) / (TOP + 1);
        const curl = outer ? v * v * 0.8 : v * v * v * 1.7 * smooth(k), x = outer ? xo + cx * curl : inner ? xi + cx * curl : xo + dx * m, z = outer ? zo + cz * curl : inner ? zi + cz * curl : zo + dz * m;   // (it leans in over the floor, as a wave does)
        const p = (i * M + j) * 3; P[p] = x; P[p + 1] = outer || inner ? v * top : top + Math.sin(m * PI) * 0.5 * smooth(k); P[p + 2] = z;
      }
    }
    geo.attributes.position.needsUpdate = true;
  }
  // what swims in it: a shoal, and one that is a good deal bigger
  const swim = new THREE.Group(), fish = []; swim.visible = false; g.add(swim);
  const body = (s, c, tail) => { const f = new THREE.Group(), F = remodelKit(f, pal), W = F.sheaf(); W(new THREE.SphereGeometry(0.5 * s, 10, 7).scale(0.42, 0.62, 1.35), F.M(c), flat); W(new THREE.ConeGeometry(0.42 * s, 0.8 * s, 5).scale(0.25, 1, 1).rotateX(PI / 2).translate(0, 0, -0.95 * s), F.M(c), flat); W(new THREE.ConeGeometry(0.2 * s, 0.5 * s, 4).scale(0.3, 1, 1).translate(0, 0.38 * s, -0.1 * s), F.M(tail), flat); W.done(0, 0, 0); swim.add(f); return f; };
  for (let i = 0; i < 16; i++) fish.push({ g: body(0.8 + R() * 0.7, i % 3 ? pal.flower2 : pal.red, pal.amber), t: R() * 0.6 + (i > 8 ? 3 : 0), y: 1.6 + R() * 5.6, v: 0.035 + R() * 0.02, d: 0.25 + R() * 0.5, p: R() * 6 });
  fish.push({ g: body(5.2, pal.towerRock, pal.shipStoneD), t: 1.8, y: 4.4, v: -0.022, d: 0.5, p: 0 });
  let was = -1;
  done(g); g.position.set(LAKE.x, 0, LAKE.z);
  return { g, near: clear,
    // k: 0 the lake as it lay, 1 stood up on end
    set(k, dt){
      time.value += dt;
      if (k !== was){ was = k; still.visible = k <= 0.001; wall.visible = !still.visible; if (wall.visible) lay(k); swim.visible = k > 0.7; }
      if (swim.visible) for (const f of fish){ f.t += f.v * dt; f.p += dt; let t = ((f.t % 1) + 1) % 1; const u = PI / 2 + 0.22 + t * (PI * 2 - 0.44), e = 1 - f.d, x = Math.cos(u) * (LIBRARY.dry[0] + (a - LIBRARY.dry[0]) * e), z = Math.sin(u) * (LIBRARY.dry[1] + (b - LIBRARY.dry[1]) * e), s = Math.sign(f.v);
        f.g.position.set(x, f.y + Math.sin(f.p * 0.7) * 0.4, z); f.g.rotation.y = Math.atan2(-Math.sin(u) * LAKE.a * s, Math.cos(u) * LAKE.b * s) + Math.sin(f.p * 3) * 0.12; const edgeFade = Math.min(1, Math.min(t, 1 - t) * 14); f.g.scale.setScalar(Math.max(0.01, edgeFade)); }
    } };
}
// is a spot out in the standing water, or on the dry floor?
export const inLake = (x, z, pad = 0) => ((x - LAKE.x) / (LAKE.a + pad)) ** 2 + ((z - LAKE.z) / (LAKE.b + pad)) ** 2 < 1;
export const onFloor = (x, z) => ((x - LAKE.x) / LIBRARY.dry[0]) ** 2 + ((z - LAKE.z) / LIBRARY.dry[1]) ** 2 < 1 || (Math.abs(x - LAKE.x) < LIBRARY.wide && z > LAKE.z && z < LAKE.z + LAKE.b + 2);

/* ---------------- WHAT WAS UNDER IT ---------------- */
// the first Jedi's sky, let into the floor: rings for the worlds they knew, gold for the way between them
const STARS = [[-6.2, -3.4, 3], [-3.2, -6.1, 2], [0.4, -4.2, 4], [4.6, -5.4, 2], [6.6, -0.8, 3], [3.2, 0.8, 2], [5.1, 4.6, 3], [0.6, 6.7, 2], [-2.6, 3.6, 4], [-6.6, 3.1, 2], [-4.2, 0.2, 2]], WAYS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0], [2, 5], [8, 10]];
export function libraryFloor(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), R = rng(31), [mx, mz] = LIBRARY.stand, at = (q, x, z) => q.translate(x, 0, z);
  S(oval(LIBRARY.dry[0] + 2, LIBRARY.dry[1] + 2, 0.08).translate(LAKE.x, 0, LAKE.z), K.M(pal.bank), flat); S(new THREE.PlaneGeometry(LIBRARY.wide * 2 + 1.4, 12).rotateX(-PI / 2).translate(LAKE.x, 0.082, LAKE.z + LAKE.b - 4), K.M(pal.bank), flat);
  // paving, what is left of it, and the damp lying in the low places
  for (let i = 0; i < 210; i++){ const t = R() * 6.28, d = Math.sqrt(R()) * 0.95, x = LAKE.x + Math.cos(t) * LIBRARY.dry[0] * d, z = LAKE.z + Math.sin(t) * LIBRARY.dry[1] * d; if (Math.hypot(x - mx, z - mz) < 10.4) continue; const w = 0.8 + R() * 1.1; S(at(block(w / 2, 0.06, w * 0.36 + R() * 0.3, { r: 0.05 }).rotateY((R() * 4 | 0) * PI / 2 + (R() - 0.5) * 0.16).translate(0, 0.06, 0), x, z), K.M([pal.stoneD, pal.stone2, pal.statueD][R() * 3 | 0]), flat); }
  for (let i = 0; i < 22; i++){ const t = R() * 6.28, d = Math.sqrt(R()) * 0.88; S(at(new THREE.CircleGeometry(0.8 + R() * 1.6, 14).scale(1.5, 1, 1).rotateX(-PI / 2).translate(0, 0.1, 0), LAKE.x + Math.cos(t) * LIBRARY.dry[0] * d, LAKE.z + Math.sin(t) * LIBRARY.dry[1] * d), K.M(R() < 0.5 ? pal.water : pal.waterD), flat); }
  for (let i = 0; i < 26; i++){ const t = R() * 6.28, x = LAKE.x + Math.cos(t) * LIBRARY.dry[0] * 0.9, z = LAKE.z + Math.sin(t) * LIBRARY.dry[1] * 0.88; if (Math.abs(x - LAKE.x) < 6 && z > LAKE.z) continue; for (let k = 0; k < 5; k++){ const h = 0.8 + R() * 1.6; S(at(new THREE.ConeGeometry(0.09, h, 4).rotateZ((R() - 0.5) * 0.9).translate((R() - 0.5), h / 2, (R() - 0.5)), x, z), K.M(k % 2 ? pal.leaf : pal.pineD), flat); } }
  // THE SKY IN THE FLOOR
  const F = (q, c) => S(q.translate(mx, 0, mz), K.M(c), flat), G = (q, c) => S(q.translate(mx, 0, mz), K.G(c), flat);
  F(disc(10, 0.11, 72), pal.stone3); F(disc(9.3, 0.125, 72), pal.tile); F(hoop(9.3, 9.6, 0.13, 96), pal.gold); F(hoop(7.9, 8.02, 0.135, 96), pal.goldD); F(hoop(4.9, 5, 0.135, 72), pal.goldD); F(hoop(2.2, 2.4, 0.135, 48), pal.gold);
  for (let i = 0; i < 48; i++){ const t = i / 48 * PI * 2, l = i % 4 ? 0.35 : 0.8; F(new THREE.PlaneGeometry(0.09, l).rotateX(-PI / 2).translate(0, 0.137, 8.5).rotateY(t), i % 4 ? pal.stone : pal.gold); }
  for (const [i, j] of WAYS){ const [x0, z0] = STARS[i], [x1, z1] = STARS[j], l = Math.hypot(x1 - x0, z1 - z0); F(new THREE.PlaneGeometry(0.07, l).rotateX(-PI / 2).rotateY(Math.atan2(x1 - x0, z1 - z0)).translate((x0 + x1) / 2, 0.138, (z0 + z1) / 2), pal.gold); }
  for (const [x, z, k] of STARS){ F(hoop(0.16 * k, 0.2 * k, 0.142, 20).translate(x, 0, z), pal.gold); G(new THREE.CircleGeometry(0.1 * k, 4).rotateX(-PI / 2).translate(x, 0.144, z), k > 3 ? 0xfff0c0 : 0x9fe4ff); }
  for (let i = 0; i < 90; i++){ const t = R() * 6.28, d = Math.sqrt(R()) * 9; G(new THREE.CircleGeometry(0.04 + R() * 0.05, 4).rotateX(-PI / 2).translate(Math.cos(t) * d, 0.14, Math.sin(t) * d), 0xc8dcf0); }
  // THE NARROW PLACE: the east wall's own stones, come down against it with a gap behind them no wider than a child
  const [gx, gz] = LIBRARY.gap; for (const [x, z, w, h, d, r] of [[0.6, -1.7, 1.1, 2.6, 0.9, 0.1], [0.7, 1.8, 1.2, 2.2, 0.9, -0.14], [0.5, 0, 1.3, 1, 2.6, 0.03]]) S(block(w, h, d, { r: 0.12 }).rotateX(r).rotateZ(-r).translate(gx + x, h > 2 ? 0 : 1.75, gz + z), K.M(h > 2 ? pal.stoneD : pal.stone), {});
  S(new THREE.PlaneGeometry(1.5, 1.8).rotateY(-PI / 2).translate(gx + 0.45, 0.9, gz), K.M(0x182430), flat); rubble(S, K.M(pal.stoneD), R, gx - 0.6, gz + 3, 1.4, 8, 0, 1.8);
  // shelves: stone, all along the walls, and what the water left of what was on them
  for (const [x, z, ry] of [[108, 26, PI / 2], [108, 31, PI / 2], [126, 26, -PI / 2], [111, 23.6, 0], [117, 23.6, 0], [123, 23.6, 0]]){ const P = (q, c) => S(q.rotateY(ry).translate(x, 0, z), K.M(c), {}); for (const y of [0.2, 1.5, 2.8]) P(block(2, 0.16, 0.5, { r: 0.04 }).translate(0, y, 0), pal.stone2); for (const e of [-2, 2]) P(block(0.14, 3.6, 0.55, { r: 0.05 }).translate(e, 0, 0), pal.stoneD); for (let i = 0; i < 13; i++){ if (R() < 0.35) continue; const h = 0.5 + R() * 0.4; P(new THREE.BoxGeometry(0.16, h, 0.5).rotateZ((R() - 0.5) * 0.5).translate(-1.7 + (i % 7) * 0.54, (i < 7 ? 0.36 : 1.66) + h / 2, 0), [pal.tile, pal.red, pal.goldD, pal.pineD][R() * 4 | 0]); } }
  S.done(0, 0, 0);
  // THE SLAB, and what is under it
  const slab = new THREE.Group(), Q = remodelKit(slab, pal), W = Q.sheaf(); W(block(1.5, 0.34, 1.05, { r: 0.1 }), Q.M(pal.statue), {}); W(hoop(0.5, 0.62, 0.35, 28), Q.M(pal.goldD), flat); W(disc(0.2, 0.352, 6), Q.M(pal.kyberD), flat); W.done(0, 0, 0); slab.position.set(LIBRARY.slab[0], 0.1, LIBRARY.slab[1]); slab.rotation.y = 0.4; g.add(slab);
  g.add(Object.assign(lampStand(pal), { name: 'stand' })); done(g); return { g, slab, stand: g.getObjectByName('stand') };
}
export function lens(pal){ const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(); S(new THREE.SphereGeometry(0.42, 18, 12).scale(1, 1, 0.34), K.G(0xbff0ff), flat); S(new THREE.TorusGeometry(0.46, 0.06, 8, 28), K.M(pal.gold), thin); for (let i = 0; i < 4; i++) S(gem(0.09).translate(0.55, 0, 0).rotateZ(i * PI / 2), K.M(pal.goldD), flat); S.done(0, 0, 0); g.add(halo(0xaee8ff, 2.2, { opacity: 0.55 })); return done(g); }
function lampStand(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(); S(turned([[0.9, 0.12], [0.8, 0.35], [0.34, 0.5], [0.22, 1.1], [0.3, 1.2], [0.2, 1.3]], 16), K.M(pal.goldD), {}); for (const s of [-1, 1]) S(new THREE.TorusGeometry(0.55, 0.055, 8, 24, PI * 1.25).rotateZ(PI * 0.875 + PI / 2).translate(s * 0.62, 1.95, 0), K.M(pal.gold), thin); S(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6).rotateZ(PI / 2).translate(0, 1.36, 0), K.M(pal.gold), thin); S.done(0, 0, 0); g.position.set(LIBRARY.stand[0], 0, LIBRARY.stand[1]); return g;
}
// the ring on the shore: older than the lake, as tall as two men
export function shoreRing(pal){
  const g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), R = rng(9), ring = new THREE.Group(), Q = remodelKit(ring, pal), W = Q.sheaf();
  for (const s of [-1, 1]){ S(block(0.42, 3.6, 0.5, { r: 0.12, batter: 0.05 }).translate(s * 2.15, 0, 0), K.M(pal.stoneD), {}); S(block(0.55, 0.3, 0.62, { r: 0.08 }).translate(s * 2.15, 3.55, 0), K.M(pal.stone), {}); for (const y of [0.9, 1.9, 2.9]) for (const f of [-1, 1]) S(gem(0.15).translate(0, 0, 0.5).rotateY(f > 0 ? 0 : PI).translate(s * 2.15, y, 0), K.M(pal.kyberD), flat); }
  S(block(3, 0.18, 1.5, { r: 0.1 }), K.M(pal.stone2), {}); rubble(S, K.M(pal.rock), R, 2.8, 0.6, 1, 6, 0, 1.3); S.done(0, 0, 0);
  W(new THREE.TorusGeometry(1.45, 0.16, 10, 40), Q.M(pal.goldD), {}); for (let i = 0; i < 12; i++) W(gem(0.13).translate(0, 1.45, 0.17).rotateZ(i / 12 * PI * 2), Q.M(i % 3 ? pal.gold : pal.kyberD), flat); for (const s of [-1, 1]) W(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8).rotateZ(PI / 2).translate(s * 1.65, 0, 0), Q.M(pal.gold), thin); W.done(0, 0, 0);
  ring.position.y = 2; g.add(ring); g.userData.ring = ring; g.position.set(LIBRARY.ring[0], 0, LIBRARY.ring[1]); return done(g);
}
// a line of light between two points
export function beam(a, b, color, r = 0.08){ const d = b.clone().sub(a), l = d.length(), g = new THREE.Group(); for (const [k, o] of [[1, 0.95], [3.2, 0.28]]){ const m = new THREE.Mesh(new THREE.CylinderGeometry(r * k, r * k, l, 8, 1, true).translate(0, l / 2, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })); g.add(m); } g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return done(g); }

/* ---------------- THE LAMP ON THE ROOF ---------------- */
const fade = (geo, axis, at) => { const p = geo.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++){ c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = 1; c[i * 4 + 3] = at(p['get' + axis](i)); } geo.setAttribute('color', new THREE.BufferAttribute(c, 4)); return geo; };
// light with a soft edge: thinnest where a shaft of it is seen side on
function glass(color, o = 1){
  const m = new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vGN, vGV;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vGV = -mvPosition.xyz; vGN = normalMatrix * normal;'); sh.fragmentShader = 'varying vec3 vGN, vGV;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '  float gk = abs(dot(normalize(vGN), normalize(vGV)));\n  diffuseColor.a *= smoothstep(0.0, 0.85, gk);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'tython-glass'; return m;
}
export function roofLamp(){
  const g = new THREE.Group(), turn = new THREE.Group(), warm = 0x48b0f0;
  const core = new THREE.Mesh(new THREE.SphereGeometry(4.2, 18, 12), new THREE.MeshBasicMaterial({ color: 0xeafaff, fog: false })); g.add(core, halo(0x4cb8f4, 72, { opacity: 0.9 }));
  for (const s of [0, PI]){ const L = 420, q = fade(new THREE.CylinderGeometry(26, 3, L, 20, 6, true).translate(0, L / 2, 0), 'Y', y => 0.8 * (1 - y / L)); turn.add(new THREE.Mesh(q.rotateX(PI / 2 + 0.16).rotateY(s), glass(warm))); }
  g.add(turn, new THREE.Mesh(fade(new THREE.CylinderGeometry(5, 2.6, 260, 16, 4, true).translate(0, 130, 0), 'Y', y => 0.6 * (1 - y / 260)), glass(warm))); g.position.set(0, 200, 222); g.userData.turn = turn; g.traverse(o => { o.frustumCulled = false; }); return done(g);
}

/* ---------------- YOUR STONES ---------------- */
const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';
function wrap(x, text, w){ const out = []; let l = ''; for (const t of text.split(' ')){ const n = l ? l + ' ' + t : t; if (l && x.measureText(n).width > w){ out.push(l); l = t; } else l = n; } if (l) out.push(l); return out; }
// h: how tall · name, line: cut into it already · cutIn(words): what you said, in gold under them
export function nameStone(pal, { h = 3, name, line, words = null, seed = 1 }){
  const k = h / 3, g = new THREE.Group(), K = remodelKit(g, pal), S = K.sheaf(), R = rng(seed * 17 + 3), w = 0.92 * k, s = new THREE.Shape(), kind = seed % 3;
  s.moveTo(-w, 0); s.lineTo(w, 0); if (kind === 0){ s.lineTo(w, h - w); s.absarc(0, h - w, w, 0, PI, false); } else if (kind === 1){ s.lineTo(w, h * 0.86); s.lineTo(0, h * 1.03); s.lineTo(-w, h * 0.86); } else { s.lineTo(w * 0.94, h * 0.9); s.quadraticCurveTo(0, h * 1.06, -w * 0.94, h * 0.9); } s.closePath();
  S(new THREE.ExtrudeGeometry(s, { depth: 0.3 * k, bevelEnabled: true, bevelThickness: 0.06 * k, bevelSize: 0.05 * k, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.15 * k), K.M(seed % 2 ? pal.pale : pal.stone), {});
  S(block(w + 0.22 * k, 0.26 * k, 0.42 * k, { r: 0.08 }), K.M(pal.stoneD), {}); S(hoop(0.2 * k, 0.26 * k, 0, 24).rotateX(PI / 2).translate(0, h * 0.86, 0.225 * k), K.M(pal.goldD), flat); S(gem(0.11 * k).translate(0, h * 0.86, 0.23 * k), K.M(pal.kyberD), flat);
  for (let i = 0; i < 4; i++) S(new THREE.IcosahedronGeometry((0.1 + R() * 0.12) * k, 0).scale(1.4, 0.7, 0.8).translate((R() * 2 - 1) * w, 0.24 * k + R() * 0.1, 0.32 * k), K.M(pal.leaf), flat);
  S.done(0, 0, 0);
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const cut = (t, y, col) => { x.fillStyle = 'rgba(255,250,236,0.75)'; x.fillText(t, 256, y + 2.5); x.fillStyle = col; x.fillText(t, 256, y); };
  const draw = (said) => {
    x.clearRect(0, 0, 512, 640); x.textAlign = 'center'; x.textBaseline = 'middle'; let size = 88, l; do { x.font = '700 ' + size + 'px ' + FONT; l = wrap(x, name, 476); size -= 4; } while ((l.length > 2 || l.some(t => x.measureText(t).width > 476)) && size > 34);
    let y = 96; for (const t of l){ cut(t, y, '#3a3f58'); y += size + 6; }
    x.font = '600 40px ' + FONT; y += 8; for (const t of wrap(x, line, 470)){ cut(t, y, '#4c4c60'); y += 44; }
    x.fillStyle = '#a8783c'; x.fillRect(150, y, 212, 5); y += 54;
    if (said){ x.font = '700 60px ' + FONT; for (const t of wrap(x, said, 440)){ cut(t, y, '#8c5210'); y += 64; } }
    tex.needsUpdate = true;
  };
  draw(words); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.76 * k, 2.2 * k), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); face.position.set(0, 1.4 * k, 0.222 * k); g.add(face);
  g.userData.cutIn = draw; done(g); return g;
}
// one small light over every stone in the field: at: [[x, y, z]…]. set(k): how many of them are up, 0..1, from the clearing out
export function nameLights(at, from){
  const n = at.length, order = at.map(p => Math.hypot(p[0] - from[0], p[2] - from[1])), mx = Math.max(...order, 1), P = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  halo(0xffffff, 1); const g = new THREE.Group(); for (const [color, size, o] of [[0xffb84a, 1.9, 0.75], [0xfffae4, 0.62, 1]]){ const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: haloTex, color, size, transparent: true, opacity: o, depthWrite: false, fog: false })); p.frustumCulled = false; g.add(p); }
  g.userData.set = (k, t) => { for (let i = 0; i < n; i++){ const q = smooth((k * 1.5 - order[i] / mx) * 2.4); P[i * 3] = at[i][0] + Math.sin(t * 0.7 + i) * 0.12; P[i * 3 + 1] = q <= 0 ? -20 : at[i][1] + 0.15 + q * 0.75 + (1 - q) * -0.4 + Math.sin(t * 0.9 + i * 1.7) * 0.12; P[i * 3 + 2] = at[i][2] + Math.cos(t * 0.6 + i) * 0.12; } geo.attributes.position.needsUpdate = true; };
  return done(g);
}

/* ---------------- THE LIGHT OUT OF THE STONE ---------------- */
export function seeingLight(henge){
  const g = new THREE.Group(), blue = 0x9fe4ff, col = new THREE.Group(); g.add(col);
  for (const [r0, r1, h, o] of [[2.9, 4.4, 150, 0.36], [1.4, 1.8, 190, 0.3]]) col.add(new THREE.Mesh(fade(new THREE.CylinderGeometry(r1, r0, h, 48, 8, true).translate(0, h / 2, 0), 'Y', y => o * (1 - y / h) ** 1.4), glass(blue)));
  const rings = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.05, 6, 56).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, depthWrite: false, fog: false })); m.userData.o = i / 5; g.add(m); return m; });
  const tips = henge.map(([x, y, z]) => { const s = halo(blue, 5); s.position.set(x, y, z); g.add(s); return s; }), base = halo(0xe8faff, 15, { opacity: 0.55 }); base.position.y = 0.8; g.add(base);
  g.userData.set = (k, t) => { g.visible = k > 0.01; col.scale.set(0.4 + 0.6 * k, Math.max(0.01, smooth(k)), 0.4 + 0.6 * k); col.rotation.y = t * 0.1; for (const m of rings){ const u = (m.userData.o + t * 0.09) % 1; m.position.y = u * 22; m.scale.setScalar(1 + u * 1.5); m.material.opacity = Math.sin(u * PI) * 0.8 * k; } tips.forEach((s, i) => { s.material.opacity = Math.max(0, Math.min(1, k * 2.4 - i * 0.16)) * (0.75 + 0.25 * Math.sin(t * 2 + i)); }); base.material.opacity = 0.55 * k; };
  g.userData.set(0, 0); g.traverse(o => { o.frustumCulled = false; }); return done(g);
}
// somebody who is not there: every part keeps its own light and dark, in the stone's blue, and glows at its edges
// (the light and dark come from each part's own colour, or off the vertices where a hero's parts are merged into one: player/model/merge.js)
export function spirit(root){
  const k = { value: 0 }, mats = new Map();
  const skin = (c, side, ink) => { const id = c.getHex() + '|' + side + ink; if (mats.has(id)) return mats.get(id);
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, side, fog: false }); mats.set(id, m); m.customProgramCacheKey = () => 'tython-spirit' + ink;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uK = k; const vary = 'varying vec3 vSN, vSV, vSC;\n';
      sh.vertexShader = vary + (ink ? 'attribute vec3 inkCol;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vSV = -mvPosition.xyz; vSC = ${ink ? 'inkCol' : 'vec3(1.0)'};
  #ifdef USE_SKINNING
  vSN = transformedNormal;
  #else
  vSN = normalMatrix * normal;
  #endif`);
      sh.fragmentShader = vary + 'uniform float uK;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
  vec3 sn = normalize(vSN); float e = 1.0 - abs(dot(sn, normalize(vSV))), l = pow(dot(diffuse * vSC, vec3(0.21, 0.72, 0.07)), 0.62);
  outgoingLight = mix(vec3(0.006, 0.05, 0.19), vec3(0.24, 0.6, 0.9), min(l * 1.1, 1.0)) * (0.6 + 0.5 * clamp(sn.y * 0.6 + 0.4 + sn.x * 0.3, 0.0, 1.0)) + vec3(0.3, 0.5, 0.56) * e * e * e;
  diffuseColor.a = uK * 0.97;
#include <opaque_fragment>`);
    }; return m; };
  root.traverse(o => {
    if (!o.isMesh || !o.material) return; const was = Array.isArray(o.material) ? o.material[0] : o.material; o.castShadow = false;
    if (was.side === THREE.BackSide || (was.transparent && was.opacity < 0.9)){ o.visible = false; return; }
    const ink = !!o.geometry.attributes.inkCol; o.renderOrder = 6; o.material = skin(ink || !was.color ? new THREE.Color(1, 1, 1) : was.color.clone(), was.side, ink);
  });
  return { set(v){ k.value = v; root.visible = v > 0.01; } };
}
