// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ROAD of the speeder chase. The riders stay where they are, near the middle of the world, and the road runs back under
   them: so everything that fights (blades, bolts, the crosshair, the camera, two players) works as it does on foot, and
   only the scenery moves. `ROAD.d` is how far the chase has come, `ROAD.v` how fast.
   The road bends for real. Its middle line is worked out every frame from the bends that lie ahead (kappa), and the
   scenery (scenery.js), which is built straight, is laid along that line on the graphics card (bent, below). at() is
   the same sum for whatever rides on it.
   Everything about the road comes out of one seed, so two players' roads are the same one. */

import * as THREE from 'three';
import { clamp } from '../utils.js';
import { RIDE, STRETCH, BLOCKS } from '../data/speeder.js';

export const CHUNK = 54;   // the scenery comes in lengths of this (scenery.js), so a new stretch begins on one
export const ROAD = { on: false, d: 0, v: 0, turn: 0, seed: 1, segs: [], rows: [], next: 0 };

/* ---------- the line it takes ---------- */
const STEP = 6, N0 = Math.ceil(RIDE.behind / STEP) + 2, N = N0 + Math.ceil(RIDE.view / STEP) + 3;
const LINE = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 1));   // x, z, sin and cos of its heading, every STEP metres
export const ROAD_U = { uLine: { value: LINE } };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// which stretch is it at s, and the one before it
export function segAt(s){ let q = ROAD.segs[0]; for (const g of ROAD.segs) if (g.from <= s) q = g; return q || { kind: 'canyon', from: 0 }; }
export function valueAt(s, key){
  const L = ROAD.segs;
  let v = STRETCH[L.length ? L[0].kind : 'canyon'][key];
  for (let i = 1; i < L.length; i++) v += (STRETCH[L[i].kind][key] - v) * smooth(L[i].from - 40, L[i].from + 40, s);
  return v;
}
export const halfAt = s => valueAt(s, 'half');
// how hard it bends at s (1/m, + to the riders' left)
export function kappa(s){
  const p = ROAD.seed * 1.7;
  return valueAt(s, 'bend') * (0.62 * Math.sin(s / 83 + p) + 0.38 * Math.sin(s / 37 + p * 2.3)) * smooth(30, 200, s);
}
/* lay the line out from where the riders are */
export function layLine(){
  const d = ROAD.d;
  for (const dir of [1, -1]){
    let x = 0, z = 0, th = 0;
    for (let i = 0; dir > 0 ? N0 + i < N : N0 - i >= 0; i++){
      if (i || dir > 0) LINE[N0 + dir * i].set(x, z, Math.sin(th), Math.cos(th));
      const k = kappa(d + dir * (i + 0.5) * STEP), th2 = th + dir * k * STEP, m = (th + th2) / 2;
      x += dir * Math.sin(m) * STEP; z += dir * Math.cos(m) * STEP; th = th2;
    }
  }
}
const _v = new THREE.Vector3();
/* where a place on the road is just now: `x` across it (+ the riders' left), `ahead` metres on from the middle. The heading
   there goes into out.yaw when `out` has one */
export function at(x, ahead, y = 0, out = _v){
  const q = clamp(ahead / STEP + N0, 0, N - 1.001), i = Math.floor(q), f = q - i, a = LINE[i], b = LINE[i + 1];
  const s = a.z + (b.z - a.z) * f, c = a.w + (b.w - a.w) * f;
  out.x = a.x + (b.x - a.x) * f + x * c; out.y = y; out.z = a.y + (b.y - a.y) * f - x * s;
  out.yaw = Math.atan2(s, c);
  return out;
}
// ...and back: which place on the road is nearest to a spot in the world (good for the fight round the middle)
export function placeOf(px, pz, out = {}){
  let a = pz;
  for (let k = 0; k < 3; k++){ at(0, a, 0, _v); a += (pz - _v.z) * Math.cos(_v.yaw) + (px - _v.x) * Math.sin(_v.yaw); }
  at(0, a, 0, _v);
  out.ahead = a; out.x = (px - _v.x) * Math.cos(_v.yaw) - (pz - _v.z) * Math.sin(_v.yaw);
  return out;
}
/* the same sum on the graphics card, laid over any of the game's own materials: a mesh's own z is metres along the road */
const PARS = `uniform vec4 uLine[${N}];
vec3 rideBend(vec3 p){
  float q = clamp(p.z / ${STEP.toFixed(1)} + ${N0.toFixed(1)}, 0.0, ${(N - 1.001).toFixed(3)}); int i = int(q); float f = q - float(i);
  vec4 l = mix(uLine[i], uLine[i + 1], f);
  return vec3(l.x + p.x * l.w, p.y, l.y - p.x * l.z);
}
`;
const bentCache = new Map();
export function bent(src){
  if (bentCache.has(src.uuid)) return bentCache.get(src.uuid);
  const m = src.clone(), prev = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(src, sh, r);
    sh.uniforms.uLine = ROAD_U.uLine;
    sh.vertexShader = PARS + sh.vertexShader
      .replace('#include <project_vertex>', `vec4 rideP = modelMatrix * vec4(transformed, 1.0); rideP.xyz = rideBend(rideP.xyz);
  vec4 mvPosition = viewMatrix * rideP; gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', `#if defined(USE_ENVMAP) || defined(DISTANCE) || defined(USE_SHADOWMAP) || defined(USE_TRANSMISSION) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = rideP;
#endif`);
  };
  m.customProgramCacheKey = () => key + '|ride';
  bentCache.set(src.uuid, m);
  return m;
}

/* ---------- what stands in it ---------- */
export function roll(n){ let s = (Math.imul(n + 11, 2654435761) ^ Math.imul(ROAD.seed + 7, 40503)) >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000; }
const pickOf = (table, r) => { let sum = 0; for (const k in table) sum += table[k]; let q = r * sum; for (const k in table) if ((q -= table[k]) <= 0) return k; return Object.keys(table)[0]; };
/* one row across the road at s: always with a way through at least as wide as two speeders */
function rowAt(s, R){
  const g = segAt(s), S = STRETCH[g.kind], h = halfAt(s), k = pickOf(S.sorts, R()), side = R() < 0.5 ? -1 : 1, out = [];
  const put = (sort, x, o = {}) => out.push({ sort, x, s: s + (o.s || 0), r: BLOCKS[sort].r, h: BLOCKS[sort].h, long: BLOCKS[sort].long, turn: R() * 6.28, big: 0.85 + R() * 0.4, side: Math.sign(x) || 1 });
  if (k === 'pair'){ const sort = g.kind === 'mine' ? 'cart' : 'spire', gap = 3.2 + R() * 1.4, c = (R() - 0.5) * h * 0.5; put(sort, c - gap - 1.2); put(sort, c + gap + 1.2, { s: 5 + R() * 9 }); }
  else if (k === 'arch'){ const c = (R() - 0.5) * 3; out.arch = c; put('arch', c - 6.4); put('arch', c + 6.4); }
  else if (k === 'ledge' || k === 'gate') put(k, side * (h - BLOCKS[k].r - 0.2 - R() * 2));
  else put(k, side * R() * (h - 2.6));
  for (const o of out){ o.kind = g.kind; if (out.arch != null) o.arch = out.arch; }
  return out;
}
/* a row to every SLOT metres of road, each out of its own number: so two players' rows are the same however late one of them came */
const SLOT = 76;
export function growRows(){
  while (ROAD.next * SLOT < ROAD.d + RIDE.view + 40){
    const n = ROAD.next++, R = roll(n), s = n * SLOT + R() * 26, g = segAt(s);
    if (n < 2 || g.kind === 'out' || s < g.from + 60 || ROAD.segs.some(q => Math.abs(q.from - s) < 60)) continue;
    rowAt(s, R).forEach((o, i) => { o.id = n * 8 + i; ROAD.rows.push(o); });
  }
  if (ROAD.rows.length && ROAD.rows[0].s < ROAD.d - RIDE.behind) ROAD.rows = ROAD.rows.filter(o => o.s >= ROAD.d - RIDE.behind);
}
// the first thing in the way of something `wide` riding at x, between two places on the road (and under y)
export function blockIn(x, s0, s1, wide, y = 0){
  for (const o of ROAD.rows){ if (o.gone || o.s - o.long > s1 || o.s + o.long < s0 || y > o.h || Math.abs(o.x - x) > o.r + wide) continue; return o; }
  return null;
}

export function startRoad(seed, kind = 'canyon'){
  Object.assign(ROAD, { on: true, d: 0, v: RIDE.speed, turn: 0, seed, segs: [{ kind, from: -1e4 }], rows: [], next: 0 });
  layLine(); growRows();
}
// the road ahead turns into another stretch, past what is already in sight
export function turnInto(kind, from = ROAD.d + RIDE.view + 60){
  const L = ROAD.segs, last = L[L.length - 1];
  if (last.kind === kind) return last.from;
  from = Math.ceil(from / CHUNK) * CHUNK;
  L.push({ kind, from });
  ROAD.rows = ROAD.rows.filter(o => o.mine || o.s < from - 60);   // (nothing standing in the join, and what comes after it is of its own kind)
  ROAD.next = Math.min(ROAD.next, Math.floor(from / SLOT));
  return from;
}
export function runRoad(dt, want, now = false){   // (now: at that speed at once, a co-op guest keeping up with the host's)
  ROAD.v += (want - ROAD.v) * (now ? 1 : 1 - Math.exp(-RIDE.ease * dt));
  ROAD.turn += kappa(ROAD.d) * ROAD.v * dt;
  ROAD.d += ROAD.v * dt;
  while (ROAD.segs.length > 1 && ROAD.segs[1].from < ROAD.d - RIDE.behind - 60) ROAD.segs.shift();
  layLine(); growRows();
}
export function stopRoad(){ ROAD.on = false; ROAD.v = 0; ROAD.rows = []; }
