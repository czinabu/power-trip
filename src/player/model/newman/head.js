// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS FACE, HAIR, BEARD AND MARKS (man.js): the old hero's own, whichever are picked. His head is that one's laid on him whole down to the jaw, a little
// larger (tools/newman), so what sits on the one sits on the other: each of its pieces goes on where it lies on the old hero, on joints that move
// as his do. He blinks, talks, frowns and looks about as the hero under him does, with nothing new to keep in step.
//
// Two things are his own. Below the jaw he has his own neck, so the underside of a beard, a nape's hairline and a tattoo down the throat go where that
// skin went, and move with it. And loose hair hangs from his head over his shoulders and his shirt (hair.js, shell.js), not over the hero's.
// The shadow's veil sits on his face like the rest of these, without its two ties, which are cloth and hang loose from its knot (ends.js).

import * as THREE from 'three';
import { BODY, refit } from '../body.js';
import { JEDI_PARTS } from '../jedi.js';
import { FACE_BONES } from '../face.js';
import { headScale, headLift } from '../proportion.js';
import { refined } from '../refine.js';
import { HAIR, readStrands, makeStrands } from '../hair.js';
import { makeShell, poseShell, offShell } from '../shell.js';
import { overOf } from './clothes.js';

const ON_FACE = ['hair', 'beard', 'marks', 'neck'], NEAR = 4;       // the slots that sit on a head; how many points of his skin have a say in where a spot below the jaw goes
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const headAt = () => BODY.data.rest[BODY.data.joints.indexOf('head')];

/* how the file lays the old hero's head on him, and the skin round his jaw and below: where each point of it was on that one, how far from there it lies, what carries it */
let HIS = null;
function laid(rig, skin){
  if (HIS) return HIS;
  const m = rig.face.laid, M = new THREE.Matrix4().set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1), back = M.clone().invert(), turn = new THREE.Matrix3().getNormalMatrix(M);
  const [under, rise, chin, ease] = rig.face.jaw, over = (x, y, z) => (y - under + rise * (z + chin)) / ease + 1;      // (the old hero's frame: y up, z ahead. 1 and more: over the jaw)
  const at = [], shift = [], of = [], { P, shift: D, i, w } = skin, nj = rig.joints.length, J = BODY.data.joints, joint = k => k < nj ? J.length + k : J.indexOf(rig.face.joints[k - nj]);
  for (let v = 0; v < P.length / 3; v++){
    _v.set(P[v*3] - D[v*3], P[v*3+1] - D[v*3+1], P[v*3+2] - D[v*3+2]).applyMatrix4(back); const k = over(_v.x, _v.y, _v.z); if (k > 1.8 || k < -4) continue;
    at.push(_v.x, _v.y, _v.z); shift.push(D[v*3], D[v*3+1], D[v*3+2]); const ws = []; for (let q = v * 4; q < v * 4 + 4; q++) if (w[q] > 0) ws.push([joint(i[q]), w[q]]); of.push(ws);
  }
  return HIS = { M, turn, over, at, shift, of, pieces: {} };
}
/* under a raised hood his hair is pressed flat, by as much as it would stand out through the cloth that lies on it. drawn: the robe as it hangs on him in the modelling pose (clothes.js); c: the middle of his skull */
const HOOD = { over: 0.12, low: 0.1, cell: 0.14, near: 0.06, gap: [0.004, 0.016], soft: 0.007 };      // c over his head joint, and how far below c the hood still counts; how finely it is looked up (radians); how far inside it the hair stays, at his crown and at his ears, and how gently it is held there
function pressing(drawn, c){
  const p = new Float32Array(drawn.first, 0, drawn.nv * 3), cells = new Map(), key = (x, y, z) => (x + 9) * 400 + (y + 9) * 20 + z + 9, { cell, near, gap, soft } = HOOD;
  for (let i = 0; i < p.length; i += 3){ _v.fromArray(p, i).sub(c); const r = _v.length(); if (_v.y < -HOOD.low || r > 0.4) continue; _v.divideScalar(r); const k = key(Math.round(_v.x / cell), Math.round(_v.y / cell), Math.round(_v.z / cell)); (cells.get(k) || cells.set(k, []).get(k)).push([_v.x, _v.y, _v.z, r]); }
  return v => {
    _v.copy(v).sub(c); const r = _v.length(); _v.divideScalar(r); const x = Math.round(_v.x / cell), y = Math.round(_v.y / cell), z = Math.round(_v.z / cell); let far = 0, all = 0;
    for (let q = 0; q < 27; q++) for (const h of cells.get(key(x + q % 3 - 1, y + Math.floor(q / 3) % 3 - 1, z + Math.floor(q / 9) - 1)) || []){ const w = Math.exp(-2 * (1 - h[0] * _v.x - h[1] * _v.y - h[2] * _v.z) / near ** 2); far += h[3] * w; all += w; }
    if (all < 1e-3) return v; const most = far / all - gap[1] - (gap[0] - gap[1]) * Math.max(0, _v.y), from = most - soft; return r > from ? v.copy(c).addScaledVector(_v, most - soft * Math.exp((from - r) / soft)) : v;
  };
}
/* the four points of his skin nearest to a spot, the nearer the more: [which, share] */
function nearest(at, x, y, z){
  const best = []; for (let k = 0; k < NEAR; k++) best.push([-1, Infinity]);
  for (let i = 0; i < at.length; i += 3){ const d = (at[i] - x) ** 2 + (at[i+1] - y) ** 2 + (at[i+2] - z) ** 2; if (d < best[NEAR - 1][1]){ let k = NEAR - 1; while (k > 0 && best[k - 1][1] > d){ best[k] = best[k - 1]; k--; } best[k] = [i / 3, d]; } }
  let all = 0; for (const b of best) all += b[1] = 1 / (b[1] + 1e-7); for (const b of best) b[1] /= all; return best;
}
/* his loose hair ends on his shoulders, where it would lie on them with its ends turned up; and over a robe with its hood down, or in a guard round his neck, it is tucked in at the collar.
   worn: what it ends on, as it was drawn first (clothes.js), or the guard; ends: how far in. Returns what becomes of a spot of the hair (the old hero's frame) */
const TUCK = { from: 0.05, in: 0.014, on: 0.006, cell: 0.03, round: 24, least: 0.3, slack: 0.03 };      // from how high over his head joint it is shortened, how far its ends go in, and into what they only lie on, how finely his collar is looked at, how short it may get, and how much further in it may go inside a guard, where nobody sees it
function tucking(L, pos, { worn, ends = TUCK.in }){
  const at = headAt(), y0 = at.y + TUCK.from, N = TUCK.round, top = new Map(), key = (x, z) => Math.round(x / TUCK.cell) * 1000 + Math.round(z / TUCK.cell), back = L.M.clone().invert(), turn = v => (Math.atan2(v.x, v.z - at.z) / Math.PI + 1) / 2 * N + N;
  for (const d of worn){ const p = new Float32Array(d.first, 0, d.nv * 3); for (let i = 0; i < p.length; i += 3){ _v.fromArray(p, i).applyMatrix4(back); const k = key(_v.x, _v.z); if (_v.y < y0 && !(top.get(k) > _v.y)) top.set(k, _v.y); } }
  const lies = new Float32Array(N), n = new Float32Array(N); let low = y0;
  for (let i = 0; i < pos.count; i++){ _v.fromBufferAttribute(pos, i); if (_v.y > at.y) continue; low = Math.min(low, _v.y); const y = top.get(key(_v.x, _v.z)), a = Math.floor(turn(_v)) % N; if (y !== undefined){ lies[a] += y; n[a]++; } }
  let by = lies.map((y, a) => n[a] ? Math.max(TUCK.least, Math.min(1, (y0 - y / n[a] + ends) / (y0 - low))) : 0);
  for (let k = 0; k < N; k++) by = by.map((b, a) => { const c = by[(a + 1) % N], d = by[(a + N - 1) % N], m = (c > 0) + (d > 0); return b && k > 1 ? b : m ? (b * 2 + c + d) / ((b > 0) * 2 + m) : b; });      // (evened out round him, and carried on to where he has none)
  return v => { if (v.y < y0){ const t = turn(v) - 0.5, a = Math.floor(t), f = t - a; v.y = y0 - (y0 - v.y) * (by[a % N] * (1 - f) + by[(a + 1) % N] * f); } return v; };
}
/* one of the old hero's pieces on him, once for every man: { geo, weigh } for styles.js addSkinned, in his frame; for loose hair also the strands it hangs on. robe: what his robe or his guard does to his hair, or none.
   Joints count as BODY.data.joints does, and his own after those */
function onHim(L, g, robe){
  const kept = L.pieces[robe ? robe.is : 'bare'] ??= new WeakMap(); let q = kept.get(g); if (q) return q;
  const press = robe && robe.press, hangs = !!HAIR[g.piece], tuck = hangs && robe && robe.worn ? tucking(L, g.geo.attributes.position, robe) : null; let cut = g.geo;
  if (tuck){ cut = g.geo.clone(); const p = cut.attributes.position; for (let i = 0; i < p.count; i++){ tuck(_v.fromBufferAttribute(p, i)); p.setXYZ(i, _v.x, _v.y, _v.z); } }
  const loose = hangs ? readStrands(cut, g.piece, headAt()) : null;
  q = refit(g.geo, g.W, (v, ws) => {
    if (tuck) tuck(v);
    if (loose) ws = loose.weigh(v.x, v.y, v.z);
    else if (L.over(v.x, v.y, v.z) < 0.98){
      _w.set(0, 0, 0); const by = new Map();
      for (const [i, s] of nearest(L.at, v.x, v.y, v.z)){ _w.x += L.shift[i*3] * s; _w.y += L.shift[i*3+1] * s; _w.z += L.shift[i*3+2] * s; for (const [j, k] of L.of[i]) by.set(j, (by.get(j) || 0) + k * s); }
      const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, e) => s + e[1], 0); v.applyMatrix4(L.M).add(_w); if (press) press(v); return top.map(([j, k]) => [j, k / all]);
    }
    v.applyMatrix4(L.M); if (press) press(v); return ws;
  }, L.turn);
  q.loose = loose; kept.set(g, q); return q;
}

/* his picks as they tell on his head: under a raised hood long hair is swept back and tucked in, and a beard under a veil (as index.js dress does it). The hood itself, and a scarf, are not of the head */
const tucked = parts => { const hooded = parts.head === 'hood', veiled = parts.neck === 'veil'; return { ...parts, neck: veiled ? 'veil' : 'none', beard: veiled && parts.beard !== 'stubble' ? 'none' : parts.beard, head: hooded ? 'hood' : 'bald', hair: hooded && ['long', 'waves', 'locs'].includes(parts.hair) ? 'swept' : parts.hair }; };

/* the veil's knot behind his head, as ends.js takes it: its two ties hang from inside it (they are cloth, and the old hero's stay off) */
function tied(geo){ geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()), low = geo.boundingBox.min.y; return { under: [[c.x, c.y, c.z], [c.x, low, c.z]], side: [1, 0, 0], out: [0, 0, -1], on: 'head' }; }

/* R: the hero's rig; jedi: what index.js dress made of him; root, bones: the new man at rest; skin: his file's. What he wears: `worn`, the meshes his hair lies on (clothes, robe, plates); `first`, his clothes, and the robe, as they were drawn first; and as those his `plates`, his `scarf`, and the `guard` that stands round his neck.
   Returns { parts, hair, knot: the veil's, if he wears one, skin: what carries his skin, follow() } */
export function makeHead(rig, R, S, jedi, root, bones, skin, { worn, first, plates, guard, scarf }){
  const L = laid(rig, skin), parts = [], hair = [], look = jedi.look, J = BODY.data.joints, picks = tucked(look.parts), group = (parent, p = [0, 0, 0], r = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); parent.add(g); return g; };
  const n = N => rig.joints.findIndex(j => j.n === N), b = N => bones[n(N)], place = N => b(N).getWorldPosition(new THREE.Vector3()).applyMatrix4(_inv.copy(root.matrixWorld).invert());

  /* the old hero's head joint on him, and on it what index.js hangs on that: the root his face's joints, his knot and his braid are built on */
  const H = new THREE.Group(), from = place('head'); L.M.decompose(H.position, H.quaternion, H.scale); H.position.copy(headAt()).applyMatrix4(L.M).sub(from); b('head').add(H);
  const headRoot = group(H, [0, headLift('jedi'), 0]); headRoot.scale.setScalar(look.build.head * headScale('jedi'));
  /* what loose hair hangs from and keeps off: his skull, his neck, and the shoulders and back between them (index.js hairOn), but for what a guard round his neck hides */
  const sh = place('upperarm.L').sub(place('chest')), by = 1 / H.scale.y, hangsOn = joint => ({ joint, root, shown: root, group, capsules: [
    [group(H, [0, 0.1, 0.01]), group(H, [0, 0.16, -0.01]), 0.115], [H, group(b('chest'), [0, sh.y + 0.05, sh.z]), 0.085 * by], [group(b('chest'), [-0.05, sh.y + 0.03, sh.z]), group(b('chest'), [0.05, sh.y + 0.03, sh.z]), 0.12 * by],
    [group(b('chest'), [-sh.x * 0.85, sh.y - 0.03, sh.z]), group(b('chest'), [sh.x * 0.85, sh.y - 0.03, sh.z]), 0.115 * by], [group(b('chest'), [0, sh.y - 0.08, sh.z]), group(b('chest'), [0, 0, sh.z]), 0.17 * by]].slice(0, guard ? 2 : 5) });
  /* the little kit jedi.js builds with (index.js dress), for the few things of a head that are built in code: the joints of the face, teeth and tongue, a knot, a braid */
  let on = true;
  const kit = { bodyHead: true, headBy: look.build.head, bodyFit: {}, style: S, parts: picks, group, mat: (key, over) => S.mat(key, over),
    add(geo, mat, parent, p, r, o){ if (!on) return new THREE.Group(); const m = S.add(refined(geo, mat), mat, parent, p, r, o); parts.push(m); return m; }, keep(f){ on = true; f(); on = false; },
    strands(kind, lines){ const A = makeStrands({ ...hangsOn(headRoot), kind, strands: lines.map(l => l.map(p => new THREE.Vector3(...p))) }); hair.push(A); return A.bones; } };
  JEDI_PARTS.head.bald({ ...R, head: headRoot }, kit); on = false; (JEDI_PARTS.hair[picks.hair] || JEDI_PARTS.hair.bald)({ ...R, head: headRoot }, kit);
  const U = headRoot.userData, face = U.faceJoints, carry = [...J.map(name => face[name] || H), ...bones];

  /* the pieces from Blender */
  const over = overOf(look.parts), { torso, plate, neck } = look.parts, robe = first.length > 1 ? over === 'down' ? { is: `${over} ${neck}`, worn: [...first, ...scarf] } : { is: over, press: pressing(first[1], place('head').add(new THREE.Vector3(0, HOOD.over, 0))) } : guard ? { is: 'guard', worn: [guard] } : { is: `on ${torso} ${plate} ${look.parts.guard} ${neck}`, worn: [...first, ...plates, ...scarf], ends: scarf.length ? TUCK.in : TUCK.on };
  let knot = null;
  for (const g of jedi.choose(picks)) if (/^veilend/.test(g.piece)) continue; else if (g.slot ? ON_FACE.includes(g.slot) : /^(iris|eye|glint|lid|brow)[LR]$|^maw$/.test(g.piece)){
    const q = onHim(L, g, g.slot === 'hair' ? robe : null), film = /film$/.test(g.piece); if (g.piece === 'veilknot') knot = tied(q.geo);
    if (q.loose){ const A = makeStrands({ ...hangsOn(H), strands: q.loose.strands, kind: g.piece }); A.gap.set(q.loose.gaps); hair.push(A); parts.push(A.mesh = S.addSkinned(q.geo, jedi.matOf(g), root, root, [H, ...A.bones], q.weigh, { outline: g.ink })); }
    else parts.push(S.addSkinned(q.geo, jedi.matOf(g), root, root, carry, q.weigh, { outline: g.ink && !film }));
  }
  if (hair.length){
    const shell = makeShell(worn, b('head')); for (const A of hair){ A.shell = shell; A.over = worn; }
    if (robe){ poseShell(shell); for (const A of hair) A.rest.forEach((r, i) => { _v.copy(r).applyMatrix4(A.joint.matrixWorld); A.gap[i] = Math.min(A.gap[i], offShell(shell, 1, _v.x, _v.y, _v.z, [0, 0, 0], {}) - (guard ? TUCK.slack : 0.004)); }); }      // (what is tucked in stays in)
  }

  /* as the hero's face is now. His own root is found by its joints; without one (a head built in code) his face rests */
  const src = R.head.children.map(o => o.userData).find(u => u.faceJoints && u !== U), same = (a, b) => { a.position.copy(b.position); a.quaternion.copy(b.quaternion); a.scale.copy(b.scale); };
  const pairs = src ? [...FACE_BONES.filter(k => face[k] && src.faceJoints[k]).map(k => [face[k], src.faceJoints[k]]), [U.teeth, src.teeth], ...(U.hairs || []).map((g, i) => [g, (src.hairs || [])[i]])].filter(p => p[0] && p[1]) : [];
  return { parts, hair, knot, H, headRoot, skin: [...bones, ...rig.face.joints.map(k => face[k])], follow(){ for (const [a, b] of pairs) same(a, b); } };
}
const _inv = new THREE.Matrix4();
