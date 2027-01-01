// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOOSE ENDS of what the new man has tied round his neck (man.js): the two of the traveller's scarf, let down from beneath its knot behind his left shoulder, and
// the two short ties of the shadow's veil, from the knot behind his head. (The scarf's turns and its knot are pieces of his own, tools/newman; the veil is the old hero's
// hero's, head.js.) They are the game's own small cloths (../cloth.js) and fall over whatever he wears there: his shirt and its strips, a back plate, a strap, a
// lowered hood. Under a raised hood they are tucked away: there is no room for them, and they would come through it at a run.
//
// What they lie on is cloth that moves as well, so where it is now is read off the points it is drawn by (surface), and they rest and drag on that.

import * as THREE from 'three';
import { makeCloth } from '../cloth.js';
import { offShell } from '../shell.js';
import { wearTrim } from '../trim.js';
import { overOf } from './clothes.js';

/* ends: how long and half how wide each is, how far to his left it comes out and how much further below, how its folds lie, and how far its middle lies off what is beneath it, the second on the first (his own units)
   net: points across and down; thick, and `deep` its folds; gathered: half how wide it is at the knot; opens: how soon it opens out (3: by a third of the way down)
   from: how far down beneath the knot they begin (0: its rim, 1: its lower end), over the rim of a lowered hood from further up; tucked: and how far in under it
   over: how hard they lead away from him there before they fall: so much, for the first so many units, none after so many
   firm, feels: how well it holds its width, and the most of his motion it feels (../cloth.js); pull: how much of the way back to how it was laid a point goes in a step, so that it lies flat again once he stands */
export const ENDS = {
  scarf: { of: 'tabard', trim: 'trim', ends: [{ long: 0.64, wide: 0.074, by: 0.012, lean: 0.035, turn: 0.6, gap: 0.016 }, { long: 0.45, wide: 0.062, by: -0.014, lean: -0.04, turn: 2.4, gap: 0.032 }],
    net: [8, 14], thick: 0.012, deep: 0.012, gathered: 0.018, opens: 2.2, from: { open: 0.95, down: 0.3 }, tucked: 0.012, over: [1.5, 0.07, 0.13], firm: 0.8, feels: { speed: 4.2, accel: 18, turn: 4, spin: 36 }, pull: 0.005 },
  veil: { of: 'robe', ends: [{ long: 0.155, wide: 0.025, by: 0.009, lean: 0.032, turn: 0.6, gap: 0.008 }, { long: 0.12, wide: 0.025, by: -0.009, lean: -0.042, turn: 2.4, gap: 0.010 }],
    net: [4, 8], thick: 0.006, deep: 0.003, gathered: 0.012, opens: 1, from: { open: 0, down: 0 }, tucked: 0, over: [0, 0.01, 0.02], firm: 0.8, feels: { speed: 3, accel: 14, turn: 3, spin: 30 }, pull: 0.012 },
};
const DRAG = 0.12;      // how much of its slide a point loses in a picture while it lies on something
const CELL = 0.045, FAR = [-0.24, 0.36, 1.12, 1.98, 0.06], COVERED = [0.006, 0.12, 0.0006];      // how far apart the points are that a surface is read by, and where they are looked for (his right, his left, from how low to how high, and how far ahead); what lies this far beneath another point and no further beside it than the last (squared) doesn't count
const EDGE = [0.07, 0.008], ROUND = 0.1, BEND = 0.09;      // a place this near another that faces elsewhere, and so far beneath it, is the side of something; wool bridges a hollow and the step down from a plate's edge: how far from a point others have their say, and the tightest it bends over them (a radius)
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _out = [0, 0, 0];

/* the outside of these skinned meshes behind him: a few hundred places on their faces with the way they face, as shell.js keeps an outfit's, but read off the points as they
   are drawn. pose(): where they are now, in the world */
function surface(meshes){
  const cells = new Map(), bones = [], of = new Map(), bone = (sk, j) => { const b = sk.bones[j]; if (!of.has(b)){ of.set(b, bones.length); bones.push({ b, inv: sk.boneInverses[j], M: new THREE.Matrix4() }); } return of.get(b); };
  meshes.forEach(({ geometry: { index, attributes: { position: P, normal: N, skinIndex: J, skinWeight: W, still } }, skeleton: sk }, m) => {
    const add = (ids, part) => {
      _v.set(0, 0, 0); _n.set(0, 0, 0); ids.forEach((i, k) => { const s = part[k]; _v.x += P.getX(i) * s; _v.y += P.getY(i) * s; _v.z += P.getZ(i) * s; }); if (_v.x < FAR[0] || _v.x > FAR[1] || _v.y < FAR[2] || _v.y > FAR[3] || _v.z > FAR[4]) return;
      ids.forEach((i, k) => { const s = part[k]; _n.x += N.getX(i) * s; _n.y += N.getY(i) * s; _n.z += N.getZ(i) * s; }); if (_n.lengthSq() < 0.2) return; _n.normalize(); if (_n.z > 0.35 && _n.y < 0.5 || _n.y < -0.6) return;
      const id = `${Math.round(_v.x / CELL)},${Math.round(_v.y / CELL)},${Math.round(_v.z / CELL)}${_n.y > 0.7 ? 't' : ''}`, has = cells.get(id); if (has && has.p.dot(has.n) >= _v.dot(has.n)) return;      // (the outermost there)
      const w = new Map(); ids.forEach((i, k) => { for (let c = 0; c < 4; c++){ const s = W.getComponent(i, c) * part[k]; if (s > 0.01){ const j = bone(sk, J.getComponent(i, c)); w.set(j, (w.get(j) || 0) + s); } } }); cells.set(id, { m, ids, part, p: _v.clone(), n: _n.clone(), w: [...w] });
    };
    for (let i = 0; i < P.count; i++) add([i], [1]);
    if (!still) for (let t = 0; t < (index || P).count; t += 3){      // (a plate's big faces: places across them too. Those of his cloth are small)
      const T = [0, 1, 2].map(k => index ? index.getX(t + k) : t + k), far = (a, b) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), n = Math.min(8, Math.ceil(Math.max(far(T[0], T[1]), far(T[1], T[2]), far(T[2], T[0])) / CELL));
      if (n > 1) for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) add(T, [i / n, j / n, (n - i - j) / n]);
    }
  });
  // what lies under another place is left out, and the sides of what stands proud (a plate's edge, a pouch): only the outside counts
  const got = [...cells.values()], S = got.filter(({ p, n }) => !got.some(q => {
    const x = q.p.x - p.x, y = q.p.y - p.y, z = q.p.z - p.z, d = x * x + y * y + z * z, up = x * n.x + y * n.y + z * n.z; if (up < 0 && d > EDGE[0] * EDGE[0]) return false; const turn = q.n.dot(n);
    return up > COVERED[0] && up < COVERED[1] && d - up * up < COVERED[2] && turn > 0.2 || d < EDGE[0] * EDGE[0] && turn < 0.5 && x * q.n.x + y * q.n.y + z * q.n.z > EDGE[1];
  })), n = S.length, k = n * 3, X = new Float32Array(k), N = new Float32Array(k), pos = new Float32Array(k), nrm = new Float32Array(k);
  // all of it in plain rows of numbers, for this is done each picture. ids, part: the corners of the face a place is on (or one point) and each one's say; J, W: its joints, from[place] on; near, its, down: the places round it, begin[place] on, the say of each, and how much further beneath it counts for being beside it
  const ids = new Uint32Array(k), part = new Float32Array(k), from = [0], J = [], W = [], begin = [0], near = [], its = [], down = [];
  S.forEach((s, o) => {
    ids.set(s.ids, o * 3); part.set(s.part, o * 3); for (const [j, w] of s.w){ J.push(j); W.push(w); } from.push(J.length);
    S.forEach((q, i) => { const d = q.p.distanceToSquared(s.p), by = 1 - d / (ROUND * ROUND); if (by > 0 && q.n.dot(s.n) > -0.2){ near.push(i * 3); its.push(by * by); down.push(d / (2 * BEND)); } }); begin.push(near.length);
  });
  const numbers = a => a.isInterleavedBufferAttribute ? { a: a.data.array, by: a.data.stride, o: a.offset } : { a: a.array, by: a.itemSize, o: 0 };      // (a cloth's are other ones each picture)
  return { n, pos, nrm, pose(){
    let size = 1; for (const { b, inv, M } of bones){ M.multiplyMatrices(b.matrixWorld, inv); size = Math.cbrt(Math.abs(M.determinant())); }
    const now = meshes.map(({ geometry: { attributes: A } }) => [numbers(A.position), numbers(A.normal)]);
    for (let s = 0, o = 0; s < n; s++, o += 3){
      const [P, Q] = now[S[s].m]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0, x = 0, y = 0, z = 0, a = 0, b = 0, c = 0;
      for (let k = o; k < o + 3; k++){ const w = part[k]; if (!w) continue; const i = ids[k] * P.by + P.o, j = ids[k] * Q.by + Q.o; px += P.a[i] * w; py += P.a[i+1] * w; pz += P.a[i+2] * w; nx += Q.a[j] * w; ny += Q.a[j+1] * w; nz += Q.a[j+2] * w; }
      for (let k = from[s]; k < from[s+1]; k++){ const e = bones[J[k]].M.elements, w = W[k]; x += (e[0] * px + e[4] * py + e[8] * pz + e[12]) * w; y += (e[1] * px + e[5] * py + e[9] * pz + e[13]) * w; z += (e[2] * px + e[6] * py + e[10] * pz + e[14]) * w; a += (e[0] * nx + e[4] * ny + e[8] * nz) * w; b += (e[1] * nx + e[5] * ny + e[9] * nz) * w; c += (e[2] * nx + e[6] * ny + e[10] * nz) * w; }
      const l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1); X[o] = x; X[o+1] = y; X[o+2] = z; N[o] = a * l; N[o+1] = b * l; N[o+2] = c * l;
    }
    for (let s = 0, o = 0; s < n; s++, o += 3){
      let a = 0, b = 0, c = 0, up = 0; for (let k = begin[s]; k < begin[s+1]; k++){ const j = near[k], w = its[k]; a += N[j] * w; b += N[j+1] * w; c += N[j+2] * w; } const l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1), x = X[o], y = X[o+1], z = X[o+2]; a *= l; b *= l; c *= l;
      for (let k = begin[s]; k < begin[s+1]; k++){ const j = near[k], u = (X[j] - x) * a + (X[j+1] - y) * b + (X[j+2] - z) * c - down[k] * size; if (u > up) up = u; }
      pos[o] = x + a * up; pos[o+1] = y + b * up; pos[o+2] = z + c * up; nrm[o] = a; nrm[o+1] = b; nrm[o+2] = c;
    }
    return this;
  } };
}

/* p brought straight back, away from him, till it is `gap` off all that: over the furthest back of the places round it, as wool bends over them (never sideways, or a
   cloth along a plate's edge would be laid in a crumple) */
function lifted({ pos: X }, p, gap){
  let back = -p.z; for (let i = 0; i < X.length; i += 3){ const x = p.x - X[i], y = p.y - X[i+1], d = x * x + y * y; if (d < ROUND * ROUND) back = Math.max(back, gap - X[i+2] - d / (2 * BEND)); }
  p.z = -back; return p;
}

/* the way an end falls from `at` over all that: places so far apart, down along what is beneath it and straight down where that falls away. out: away from him */
function falls(on, at, out, [hard, near, none], long, n, gap){
  const way = [at.clone()], ds = long / (n - 1), p = at.clone(), q = new THREE.Vector3(), pull = new THREE.Vector3();
  for (let i = 1, gone = 0; i < n; i++, gone += ds){
    pull.set(0, -1, 0).addScaledVector(out, hard * Math.min(1, Math.max(0, (none - gone) / (none - near)))).normalize(); q.copy(p).addScaledVector(pull, ds);
    for (let k = 0; k < 4; k++) lifted(on, q, gap).sub(p).setLength(ds).add(p);
    way.push(p.copy(q).clone());
  }
  return way;
}

/* knot: where he has it, and what carries it (`under`: from its rim down to where they hang from, `side`, `out`, `on`); parts: his look's picks; S: the look's style; on: the meshes the ends may lie on. Returns those cloths, or none */
export function looseEnds({ knot, parts, S, root, bones, joint, on }){
  const over = overOf(parts), K = ENDS[parts.neck]; if (!K || !knot || over && over !== 'down') return [];
  root.updateMatrixWorld(true); const skin = surface(on).pose(), J = name => bones[joint(name)], chest = J('chest'), held = J(knot.on), rest = held.getWorldPosition(new THREE.Vector3()), mark = (b, p) => { const g = new THREE.Group(); g.position.set(...p); b.add(g); return g; };
  const [W, H] = K.net, t = K.from[over || 'open'] * (knot.under.length - 1), a = Math.min(knot.under.length - 2, Math.floor(t)), at = new THREE.Vector3(...knot.under[a]).lerp(_v.set(...knot.under[a + 1]), t - a), side = new THREE.Vector3(...knot.side), out = new THREE.Vector3(...knot.out); if (side.x < 0) side.negate();
  const capsules = [[mark(chest, [0, 0.2, -0.02]), mark(J('hips'), [0, 0.02, -0.01]), 0.15], [mark(chest, [-0.17, 0.24, -0.03]), mark(chest, [0.17, 0.24, -0.03]), 0.095], [J('neck'), J('head'), 0.06], [J('upperarm.L'), J('forearm.L'), 0.07]], kit = { parts, mat: (key, more) => S.mat(key, more) };
  at.addScaledVector(out, -K.tucked);
  return K.ends.map(({ long, wide, by, lean, turn, gap }, k) => {
    const from = at.clone().addScaledVector(side, by), way = falls(skin, from, over === 'down' ? out : new THREE.Vector3(), K.over, long, H, gap), fold = (u, v) => Math.cos(u * 4.2 + turn + v * 1.1);      // (gathered at the knot, it opens out in long soft folds)
    const C = makeCloth({ anchor: mark(held, from.clone().sub(rest).toArray()), W, Hn: H, thick: K.thick, slack: 0.62, loose: 1.4, pull: K.pull, firm: K.firm, steady: K.feels, capsules, axis: chest, root, material: S.mat(K.of, { paint: 1 }), outlineMaterial: S.outline(),
      paint: (u, v) => (0.7 + 0.3 * Math.min(1, v * 6)) * (0.90 + 0.30 * fold(u, v)) * (v > 0.97 ? 1.2 : 1),
      rest: (u, v) => {
        const open = Math.min(1, v * K.opens), half = K.gathered + (wide - K.gathered) * open * (2 - open), p = way[Math.round(v * (H - 1))].clone().addScaledVector(side, u * half + lean * v); if (v) lifted(skin, p, gap);
        return p.addScaledVector(out, K.deep * (1 + fold(u, v)) * Math.min(1, v * 8) * (0.3 + 0.7 * open)).sub(from).toArray();
      } });
    C.lies = dt => { if (!k) skin.pose(); rests(C, skin, gap, dt); }; return K.trim ? wearTrim(kit, C, 'neck', K.of, K.trim, { sides: false }) : C;
  });
}

/* a cloth on that surface, as it is now: each of its points that is under it, or nearer than the cloth is thick, is brought out the way it faces, and from then on moves with it, dragging a little */
function rests(C, skin, gap, dt){
  const { pos: P, prev: Q, scale: s, seen = C.seen = Array.from({ length: C.n }, () => ({})) } = C, was = C.lain, part = dt > 0 ? Math.min(1, C.h / dt) : 0;      // (was: where that surface lay a picture ago)
  for (let i = C.W * 3, k = C.W; k < C.n; i += 3, k++){
    const by = gap * s - offShell(skin, s, P[i], P[i+1], P[i+2], _out, seen[k]); if (!(by > 0)) continue;
    const j = seen[k].at, [x, y, z] = _out, u = [0, 1, 2].map(c => was ? (skin.pos[j+c] - was[j+c]) * part : 0), v = [0, 1, 2].map(c => P[i+c] - Q[i+c] - u[c]), into = Math.min(0, v[0] * x + v[1] * y + v[2] * z);
    for (let c = 0; c < 3; c++){ P[i+c] += _out[c] * by; Q[i+c] = P[i+c] - u[c] - (v[c] - _out[c] * into) * (1 - DRAG); }
  }
  if (was) was.set(skin.pos); else C.lain = skin.pos.slice();
}
