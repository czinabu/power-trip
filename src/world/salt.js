// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A LIVED-IN EDGE: backdrop pieces for the ground just past a map, where you walk along it and look out (world/land.js lists
   them with the rest; a theme places them in its backdrop).
     saltworks  brine ponds, raked cones of salt, windmills and sheds, off one side: side, cols, rows, pond, colors, salt, wood, wall (the open
                flats of Orvane build it with solids and walk among it: zones/orvane-sets.js)
     waymarks   posts with cloth down both sides of each road out, and a rope across it at the edge: cloth, wood, stone
     litter     stones, salt crystals, scrub, jars and moisture masts, thick by the edge and thinning out: n, rock, salt, leaf, clay, metal
   What moves is only noted here (the windmills' sails: grp.userData.sails) and turned by world/folk.js. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOOK_PARS } from '../engine/render-look.js';
import { turned, jar, agave, roundBlock, pennon } from './shapes.js';

const PI = Math.PI;
// a side of the map → its own frame: u along the edge, d metres out from it
const frame = (side, lx, lz) => ({ e: (u, d) => [lx + d, u], w: (u, d) => [-lx - d, u], s: (u, d) => [u, lz + d], n: (u, d) => [u, -lz - d] })[side];
const flat = q => { q.userData.noOutline = q.userData.noDetail = true; return q; };
const cone = (r, h) => turned([[r * 1.08, 0], [r * 0.93, h * 0.08], [r * 0.5, h * 0.52], [r * 0.16, h * 0.9], [0, h]], 9);

/* ---------- brine: still water a hand deep, tinted by what grows in it, with the sky lying on it ---------- */
export const BRINE = { uBrineT: { value: 0 }, uBrineTop: { value: new THREE.Color(0x5fb4d0) }, uBrineLow: { value: new THREE.Color(0xf7dfba) }, uBrineSalt: { value: new THREE.Color(0xf4ece6) } };
let brineMat = null;
export function brine(){
  if (brineMat) return brineMat;
  const m = brineMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, BRINE);
    sh.vertexShader = 'attribute vec4 aPond;\nvarying vec4 vPond;\nvarying vec3 vPW;\n' + sh.vertexShader
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vPond = aPond; vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `${LOOK_PARS}
varying vec4 vPond; varying vec3 vPW; uniform float uBrineT; uniform vec3 uBrineTop, uBrineLow, uBrineSalt;
float bH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(bH(i), bH(i+vec2(1,0)), f.x), mix(bH(i+vec2(0,1)), bH(i+vec2(1,1)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float edge = min(min(vPond.x, vPond.z - vPond.x), min(vPond.y, vPond.w - vPond.y));
  vec3 ray = normalize(vPW - cameraPosition);
  float calm = 1.0 / (1.0 + 0.02 * distance(vPW, cameraPosition));
  vec2 rp = vPW.xz * vec2(0.55, 1.1) + vec2(uBrineT * 0.35, uBrineT * 0.12);
  vec3 n = normalize(vec3((bN(rp) - 0.5) * 0.09 * calm, 1.0, (bN(rp * 1.7 + 4.0) - 0.5) * 0.09 * calm)), up = reflect(ray, n);
  float bN1 = bN(vPW.xz * 0.35);
  vec3 water = diffuseColor.rgb * (0.86 + 0.28 * smoothstep(0.42, 0.58, bN(vPW.xz * 0.13 + 3.0)));
  vec3 air = mix(uBrineLow, uBrineTop, smoothstep(0.02, 0.5, up.y + (bN(vPW.xz * 0.06) - 0.5) * 0.12));
  float open = step(9000.0, vPond.w);                                           // (a whole sheet of it, a finger deep: a mirror)
  float f = mix(0.06 + 0.5 * pow(1.0 - clamp(-ray.y, 0.0, 1.0), 3.0), 0.35 + 0.6 * pow(1.0 - clamp(-ray.y, 0.0, 1.0), 2.0), open);
  water = mix(water, air * mix(vec3(1.0), normalize(diffuseColor.rgb + 0.12) * 1.6, 0.6 * (1.0 - open)), f);
  float g = max(dot(up, vec3(uLook[8], uLook[9], uLook[10])), 0.0);
  water += vec3(1.0, 0.9, 0.7) * (smoothstep(0.985, 0.995, g + (bN(vPW.xz * vec2(1.3, 4.0) + uBrineT * 0.7) - 0.6) * 0.03) * 1.1 + pow(g, 14.0) * 0.12);
  float crust = 1.0 - smoothstep(0.35, 0.75, edge + (bN1 - 0.5) * 1.5);          // salt grown in from the bank, and in rafts
  crust = max(crust, smoothstep(0.8, 0.84, bN(vPW.xz * 0.42 + 9.0)) * 0.7);
  diffuseColor.rgb = mix(water, uBrineSalt * 0.9, crust);`);
  };
  m.customProgramCacheKey = () => 'brine';
  return m;
}
function pond(x0, z0, w, d, hex){
  const g = new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = g.attributes.position, c = new THREE.Color(hex), col = [], at = [];
  for (let i = 0; i < p.count; i++){ col.push(c.r, c.g, c.b); at.push(p.getX(i) - x0, p.getZ(i) - z0, w, d); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPond', new THREE.Float32BufferAttribute(at, 4));
  return g;
}

export const SALT = {
  saltworks(grp, o, half, R, K){
    const [lx, lz] = K.lim(), at = frame(o.side, lx, lz), [pw, pd] = o.pond || [19, 12], bund = 2.2, ew = o.side === 'e' || o.side === 'w', ponds = [];
    const salt = K.mat(o.salt), earth = K.mat(o.earth ?? o.salt), wood = K.mat(o.wood), wall = K.mat(o.wall), put = (g, m, u, d, y = 0, ry = 0) => { const [x, z] = at(u, d); return K.put(grp, g, m, x, y, z, 0, ry, 0); };
    const from = o.from ?? 5.5, road = 6, block = (u, d, r, h) => { if (o.solid){ const [x, z] = at(u, d); o.solid.push({ x, z, r, h }); } };   // (`solid`: the list its collision goes on, where you can walk among it)
    for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows * 2; r++){
      const s = r % 2 ? 1 : -1, n = r >> 1, d0 = from + c * (pw + bund), u0 = s > 0 ? road + n * (pd + bund) : -road - n * (pd + bund) - pd;
      if (c && R() < 0.08) continue;                                                          // one let go dry
      const [ax, az] = at(u0, d0), [bx, bz] = at(u0 + pd, d0 + pw);
      ponds.push(pond(Math.min(ax, bx), Math.min(az, bz), Math.abs(ax - bx), Math.abs(az - bz), o.colors[(c + n * 2 + (R() < 0.3 ? 1 : 0)) % o.colors.length]));
      // the banks: low walls of cut salt, one along and one across
      const L = (len, wide, u, d, turn) => put(roundBlock((ew !== turn ? wide : len) / 2, 0.34, (ew !== turn ? len : wide) / 2, { r: 0.1, batter: 0.12, lip: 0.05, seg: 1 }), R() < 0.4 ? earth : salt, u, d, 0.13);
      L(pd + bund, 0.9, u0 + pd / 2, d0 + pw + bund / 2, false); L(pw, 0.9, u0 + (s > 0 ? pd + bund / 2 : -bund / 2), d0 + pw / 2, true);
      if (c && R() < 0.3) flat(put(new THREE.BoxGeometry(ew ? 0.12 : 1.1, 0.8, ew ? 1.1 : 0.12), wood, u0 + pd / 2, d0 - bund / 2 + 0.6, 0.4));   // a sluice
      // what has been raked out of it, drying on the bank
      for (let k = 0, m = R() < 0.55 ? 2 + Math.floor(R() * 3) : 0; k < m; k++){ const q = 0.7 + R() * 0.5; put(cone(q, q * 1.15), salt, u0 + 1.5 + k * 2.3, d0 + pw + bund / 2, 0.2); }
    }
    { const m = new THREE.Mesh(mergeGeometries(ponds), brine()); m.position.y = 0.02; m.userData.noBake = m.userData.noOutline = m.userData.noDetail = m.userData.noSolid = true; m.name = 'brine'; grp.add(m); }
    // THE HARVEST: the big cones, in rows at both ends of the first ponds
    for (let i = 0; i < (o.cones ?? 26); i++){
      const s = i % 2 ? 1 : -1, n = i >> 1, r = 1.25 + R() * 0.75; if (R() < 0.12) continue;
      const u = s * ((o.heap ?? 30) + (n % 5) * 4.3 + R()), d = 4.6 + Math.floor(n / 5) * 4.2 + R() * 0.8; put(cone(r, r * (1.05 + R() * 0.25)), salt, u, d, 0, R() * 3); block(u, d, r * 0.8, r * 1.1);
    }
    // THE WINDMILLS: a whitewashed tower, a tiled cap, six cloth sails (turned by world/folk.js)
    for (const [u, d, k = 1] of o.mills || []){
      block(u, d, 2.8 * k, 9.4 * k); const [x, z] = at(u, d), h = 8.5 * k, ry = o.wind ?? 0.5, m = K.mat(o.wall);
      K.put(grp, turned([[3 * k, 0], [2.7 * k, h * 0.3], [2.1 * k, h], [2.3 * k, h + 0.25 * k], [2.3 * k, h + 0.6 * k]], 14), m, x, -0.1, z);
      K.put(grp, turned([[2.7 * k, 0], [1.2 * k, 1.5 * k], [0, 2.3 * k]], 14), K.mat(o.cap), x, h + 0.45 * k, z);
      const hx = Math.sin(ry), hz = Math.cos(ry);
      flat(K.put(grp, new THREE.CylinderGeometry(0.2 * k, 0.26 * k, 3.4 * k, 8), wood, x + hx * 1.7 * k, h + 1.1 * k, z + hz * 1.7 * k, PI / 2, 0, -ry));
      flat(K.put(grp, new THREE.BoxGeometry(1.2 * k, 2.2 * k, 0.3), K.mat(o.door), x + hx * 2.75 * k, 1.1 * k, z + hz * 2.75 * k, 0, ry, 0));
      (grp.userData.sails ||= []).push({ x: x + hx * 3.3 * k, y: h + 1.1 * k, z: z + hz * 3.3 * k, ry, r: 6.4 * k });
    }
    for (const [u, d, w = 5, l = 9] of o.sheds || []){                                      // a store: thick walls, a round roof
      const a = ew ? l : w, b = ew ? w : l; if (o.solid){ const [x, z] = at(u, d); o.solid.push({ x, z, hx: b / 2, hz: a / 2, h: 3.4, box: true }); } put(roundBlock(b / 2, 2.4, a / 2, { r: 0.4, batter: 0.2, lip: 0.2, seg: 2 }), wall, u, d, 1.2);
      put(new THREE.CylinderGeometry(w / 2 - 0.2, w / 2 - 0.2, l - 0.4, 14, 1, false, 0, PI).rotateZ(PI / 2).rotateY(ew ? PI / 2 : 0).scale(1, 0.55, 1), K.mat(o.cap), u, d, 2.4);
    }
  },
  waymarks(grp, o, half, R, K){
    const [lx, lz] = K.lim(), wood = K.mat(o.wood), stone = K.mat(o.stone), rope = K.mat(o.rope ?? o.wood), cloth = o.cloth.map(c => K.mat(c)), w = o.width ?? 4.6;
    for (const side of o.sides || ['n', 'e', 's', 'w']){
      const at = frame(side, lx, lz), ew = side === 'e' || side === 'w', put = (g, m, u, d, y = 0, ry = 0) => { const [x, z] = at(u, d); return K.put(grp, g, m, x, y, z, 0, ry, 0); };
      // the rope across: a sag between two stout posts, rags along it
      for (const s of [-1, 1]){ put(turned([[0.42, 0], [0.36, 0.5], [0.3, 0.55]], 7), stone, s * w, 1.3); put(new THREE.CylinderGeometry(0.11, 0.15, 1.9, 7), wood, s * w, 1.3, 0.95); }
      const sag = t => 1.55 - 0.62 * (1 - t * t), pts = []; for (let i = 0; i <= 12; i++){ const t = i / 6 - 1, [x, z] = at(t * w, 1.3); pts.push(new THREE.Vector3(x, sag(t), z)); }
      flat(K.put(grp, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.045, 4), rope, 0, 0, 0));
      for (let i = 0; i < 9; i++){ const t = (i + 0.5) / 4.5 - 1, h = 0.4 + R() * 0.25; flat(put(new THREE.BoxGeometry(ew ? 0.03 : 0.3, h, ew ? 0.3 : 0.03), cloth[i % cloth.length], t * w, 1.3, sag(t) - h / 2, (R() - 0.5) * 0.4)); }
      // the posts out along it, closer to the ground the further they are from town
      for (let d = 13, i = 0; d < (o.to ?? 150); d += 13, i++) for (const s of [-1, 1]){
        if ((i + (s > 0 ? 1 : 0)) % 2) continue;
        const h = 3.1 + R() * 0.7, bend = Math.sin(d * 0.021) * 8 * Math.min(1, Math.max(0, (d - 60) / 130)) * 0;
        put(new THREE.CylinderGeometry(0.07, 0.11, h, 6), wood, s * w + bend, d, h / 2); put(turned([[0.55, 0], [0.4, 0.3], [0.1, 0.55]], 6), stone, s * w + bend, d, -0.05, R() * 3);
        const p = flat(put(pennon(0.55, 1.5, 0.35), cloth[i % cloth.length], s * w + bend + (ew ? 0 : 0.32), d, h - 0.85, ew ? PI / 2 : 0)); p.position[ew ? 'z' : 'x'] += ew ? 0.32 : 0;
        const q = p.clone(); q.rotation.y += PI; q.userData = { ...p.userData }; grp.add(q);   // (its other face)
      }
    }
  },
  litter(grp, o, half, R, K){
    const [lx, lz] = K.lim(), M = c => K.mat(c), keep = o.keep || [], put = (g, m, x, z, y = 0, rx = 0, rz = 0) => K.put(grp, g, m, x, y, z, rx, R() * 6, rz);
    for (let i = 0; i < o.n; i++){
      const side = 'nesw'[i % 4]; if (keep.includes(side)) continue;
      const near = R() < 0.6, d = near ? 1.2 + R() * 7 : 8 + R() * R() * 130, u = (R() * 2 - 1) * ((side === 'e' || side === 'w' ? lz : lx) + d * 0.8);
      if (Math.abs(u) < 6.5) continue;
      const [x, z] = frame(side, lx, lz)(u, d), t = R(), k = near ? 1 : 1 + d / 60;
      if (t < 0.4){ const r = (0.25 + R() * 0.75) * k; put(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.62, 0.8), M(o.rock[i % o.rock.length]), x, z, r * 0.2); if (R() < 0.5) put(new THREE.IcosahedronGeometry(r * 0.5, 0).scale(1, 0.7, 1), M(o.rock[0]), x + r * 1.2, z + r * 0.4, r * 0.1); }
      else if (t < 0.72) for (let q = 0; q < 3; q++){ const r = (0.2 + R() * 0.45) * k; put(new THREE.BoxGeometry(r, r * (1 + R()), r), M(o.salt), x + (R() - 0.5) * 1.3 * k, z + (R() - 0.5) * 1.3 * k, r * 0.3, (R() - 0.5) * 0.9, (R() - 0.5) * 0.9); }   // halite grows in cubes
      else if (t < 0.9) put(agave(0.7 * k + R() * 0.4, i, 8), M(o.leaf), x, z);
      else if (near) put(jar(0.34, 0.75), M(o.clay), x, z, 0, R() < 0.4 ? 1.35 : 0);
    }
    for (let i = 0; i < (o.masts ?? 0); i++){   // moisture masts, standing in fields of their own
      const a = R() * PI * 2, d = 24 + R() * 90, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), f = c / (lx + d) > s / (lz + d) ? (lx + d) / c : (lz + d) / s, x = Math.cos(a) * f, z = Math.sin(a) * f, h = 6 + R() * 3;
      if (Math.abs(x) < 9 || Math.abs(z) < 9 || (keep.includes('w') && x < -lx && Math.abs(z) < lz * 1.5)) continue;
      K.put(grp, turned([[0.9, 0], [0.8, 0.5], [0.3, 0.8], [0.26, h * 0.62], [0.5, h * 0.66], [0.5, h * 0.8], [0.22, h * 0.84], [0.16, h]], 8), M(o.metal), x, -0.1, z);
      for (const y of [0.42, 0.52]) flat(K.put(grp, new THREE.CylinderGeometry(0.95, 0.95, 0.12, 8), M(o.metal), x, h * y, z));
    }
  },
};
